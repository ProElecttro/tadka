import {advanceTest} from './simulate.js'
import {profiles,simulated} from './client/src/scenarios.js'
import {waiting,problem,first,modeInfo,configure,connections,processPayment,webhook} from './payments.js'
import {areas, stages, quote} from './client/src/menu.js'

const assets = WEB_ASSETS
function reply(value,status=200) {
  return Response.json(value,{status,headers:{'Cache-Control':'no-store'}})
}
function details(row) {
  return {id:row.id,created:row.created,updated:row.updated,mode:row.mode,status:row.status,payment:JSON.parse(row.payment)||{method:"cod"},...JSON.parse(row.details)}
}
function checkout(input) {
  function field(name,min,max) {
    const value = input.customer?.[name]
    if (typeof value !== 'string' || value.trim().length < min || value.trim().length > max || /[\x00-\x1f]/.test(value)) {
      throw Error('Check your '+name+'.')
    }
    return value.trim()
  }
  const area = field('area',2,40)
  const phone = field('phone',10,10)
  if (!Object.hasOwn(areas,area) || !/^[6-9]\d{9}$/.test(phone)) throw Error('Check your area or mobile number.')
  const bill = quote(input.cart)
  if (bill.total !== input.total) throw Error('Your total changed. Check your cart.')
  return {...bill,customer:{name:field('name',2,70),street:field('street',6,180),phone,area,pin:areas[area]}}
}
async function orderOwner(request) {
  const account = request.headers.get('oai-authenticated-user-id')
  if (account) return account
  const guest = request.headers.get('x-tadka-guest')
  if (!guest || !/^[a-f0-9]{64}$/.test(guest)) return null
  const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(guest))
  return 'guest:' + Array.from(new Uint8Array(digest), n => n.toString(16).padStart(2,'0')).join('')
}

function isOwner(request,env){
  const email=request.headers.get('oai-authenticated-user-email')
  return !!(request.headers.get('oai-authenticated-user-id') && email && env.TADKA_OWNER_EMAIL &&
    email.toLowerCase()===env.TADKA_OWNER_EMAIL.toLowerCase())
}
async function dashboard(env,input) {
  const db=env.DB
  const config=await modeInfo(db)
  const mode=['test','live'].includes(input.mode)?input.mode:config.mode
  const where=['mode=?'],args=[mode]
  const examples=mode==='test'&&input.simulations===true
  const simulatedOnly="json_extract(payment,'$.method') IN ('sim-upi','sim-cod')"
  if(examples)where.push(simulatedOnly)
  if(input.status){where.push('status=?');args.push(String(input.status))}
  const q=String(input.q||'').toLowerCase().trim().slice(0,80)
  if(q) {
    where.push("instr(lower(id || ' ' || json_extract(details,'$.customer.name') || ' ' || json_extract(details,'$.customer.phone') || ' ' || json_extract(details,'$.customer.area')),?)>0")
    args.push(q)
  }
  const match=where.join(' AND ')
  const offset=Number.isSafeInteger(input.offset)&&input.offset>=0?input.offset:0
  const [summary,count,list]=await db.batch([
    db.prepare("SELECT status, count(*) AS n, sum(CASE WHEN json_extract(payment,'$.paidAt') IS NOT NULL OR (status='Delivered' AND coalesce(json_extract(payment,'$.method'),'cod')='cod') THEN json_extract(details,'$.total') ELSE 0 END) AS collected FROM orders WHERE mode=?"+(examples?' AND '+simulatedOnly:"")+" GROUP BY status").bind(mode),
    db.prepare('SELECT count(*) AS n FROM orders WHERE '+match).bind(...args),
    db.prepare('SELECT * FROM orders WHERE '+match+' ORDER BY created DESC,id DESC LIMIT 25 OFFSET ?').bind(...args,offset)
  ])
  return reply({simulations:examples,config,connections:await connections(env),mode,summary:summary.results,count:count.results[0].n,orders:list.results.map(details)})
}
async function handle(request,env,url) {
  const db=env.DB,path=url.pathname
  if(request.method==='POST' && /^\/api\/razorpay\/(test|live)$/.test(path)){
    await webhook(request,env,path.split('/').pop())
    return reply({ok:true})
  }
  if(path==='/api/config' && request.method==='GET')return reply(await modeInfo(db))
  const admin=path.startsWith('/api/admin/')
  if(admin&&!isOwner(request,env))return reply({error:'Sign in with the site owner account.'},request.headers.has('oai-authenticated-user-id')?403:401)
  const owner=await orderOwner(request)
  if(!owner)return reply({error:'Refresh to start a guest session.'},401)
  const list=async()=>{
    const rows=await db.prepare('SELECT * FROM orders WHERE owner=? ORDER BY created DESC').bind(owner).all()
    return reply(rows.results.map(details))
  }
  if(request.method==='GET'&&path==='/api/orders')return list()
  if(request.method!=='POST'||!request.headers.get('content-type')?.startsWith('application/json')||
    (request.headers.has('origin')&&request.headers.get('origin')!==url.origin)||
    request.headers.get('sec-fetch-site')==='cross-site')return reply({error:'Invalid request.'},403)
  const raw=await request.text()
  if(raw.length>32768)return reply({error:'Request too large.'},413)
  let input
  try {input=JSON.parse(raw)}catch{return reply({error:'Invalid request.'},400)}
  if(!input||typeof input!=='object')problem('Invalid request.')
  if(path==='/api/admin/list')return dashboard(env,input)
  if(path==='/api/admin/settings')return reply(await configure(env,input))
  if(path==='/api/orders'){
    if(typeof input.request!=='string'||!/^[a-f0-9]{32}$/.test(input.request))problem('Invalid order key.')
    const {mode,razorpay}=await modeInfo(db)
    if((input.mode??'test')!==mode)problem('The store mode changed. Refresh and review checkout.',409)
    const method=input.method??'cod'
    const simulation=mode==='test'&&['sim-upi','sim-cod'].includes(method)
    const profile=Number.isInteger(input.profile)&&profiles[input.profile]
    if(simulation&&!profile)problem('Choose a sample customer.')
    if((!simulation&&!['cod','razorpay'].includes(method))||(method==='razorpay'&&!razorpay))problem('This payment option is unavailable.')
    let order
    try {
      if(simulation){
        const bill=quote(input.cart)
        if(bill.total!==input.total)problem('Your total changed. Check the cart.')
        order={...bill,customer:profile.customer}
      }else order=checkout(input)
    }catch(err){problem(err instanceof TypeError?'Check your order.':err.message)}
    const id=crypto.randomUUID().replaceAll('-','').slice(0,16).toUpperCase()
    const status=['cod','sim-cod'].includes(method)?stages[0]:waiting
    const now=Date.now()
    const payment=simulation?{method,events:[{status,at:now}]}:{method}
    const [,record]=await db.batch([
      db.prepare("INSERT INTO orders (id,owner,request,created,status,details,mode,payment) SELECT ?,?,?,?,?,?,?,? WHERE coalesce((SELECT value FROM settings WHERE name='mode'),'test')=? ON CONFLICT(owner,request) DO NOTHING")
        .bind(id,owner,input.request,now,status,JSON.stringify(order),mode,JSON.stringify(payment),mode),
      db.prepare('SELECT * FROM orders WHERE owner=? AND request=?').bind(owner,input.request)
    ])
    const row=record.results[0]
    if(!row||row.mode!==mode||row.details!==JSON.stringify(order)||JSON.parse(row.payment)?.method!==method)problem('Order changed. Review your order history before retrying.',409)
    return reply(details(row),201)
  }
  if(!['/api/simulate','/api/admin/simulate','/api/cancel','/api/payment','/api/admin/payment','/api/admin/update'].includes(path))problem('Unknown route.',404)
  if(typeof input.id!=='string')problem('Invalid order.')
  const row=await first(db,'SELECT * FROM orders WHERE id=?',input.id)
  if(!row||(!admin&&row.owner!==owner))problem('Order not available.',404)
  const order=details(row)
  if(path.endsWith('/simulate'))return reply(details(await advanceTest(db,row,input)))
  if(simulated(order))problem('Use the simulation controls for this order.',409)
  if(path.endsWith('/payment')){
    if(order.payment.method!=='razorpay')problem('Not an online order.')
    const action=admin?(input.action==='void'?'void':'check'):(input.action==='pay'?'pay':'check')
    return reply(details(await processPayment(env,row,action,url.origin)))
  }
  const cancel=!admin||input.action==='cancel'
  const idx=stages.indexOf(row.status)
  if((admin&&input.status!==row.status)||idx<0||idx>=stages.length-1||
     (cancel&&(idx!==0||order.payment.method!=='cod'))||
     (!cancel&&(input.action!=='advance'||(order.payment.method==='razorpay'&&!order.payment.paidAt))))problem('Order cannot be changed. Refresh and try again.',409)
  const next=cancel?'Cancelled':stages[idx+1]
  const result=await db.prepare('UPDATE orders SET status=?, updated=? WHERE id=? AND owner=? AND status=?')
    .bind(next,Date.now(),row.id,row.owner,row.status).run()
  if(!result.meta.changes)problem('Order already updated. Refresh and try again.',409)
  return admin?reply({status:next}):list()
}

export default {
  async fetch(request,env) {
    const url=new URL(request.url)
    if(url.pathname.startsWith('/api/')){
      try{return await handle(request,env,url)}
      catch(err){return err.httpStatus?reply({error:err.message},err.httpStatus):reply({error:'Unable to process this request. Please retry.'},500)}
    }
    const path=['/','/kitchen','/admin','/simulate'].includes(url.pathname)||/^\/pay\/[A-F0-9]{16}$/.test(url.pathname)?'/index.html':url.pathname
    const asset=assets[path]
    if(!asset)return new Response('Not found',{status:404})
    const [type,body]=asset
    return new Response(request.method==='HEAD'?null:Uint8Array.from(atob(body),c=>c.charCodeAt(0)),{
      headers:{'Content-Type':type,'Cache-Control':path==='/index.html'?'private, no-cache':'private, max-age=3600','X-Content-Type-Options':'nosniff','Referrer-Policy':'no-referrer',
        ...(url.pathname==='/admin'||url.pathname==='/kitchen'?{'Content-Security-Policy':"frame-ancestors 'none'; default-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data:; base-uri 'none'; form-action 'self'"}:{})}
    })
  }
}
