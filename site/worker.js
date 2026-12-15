import {areas, stages, quote} from './client/src/menu.js'

const assets = WEB_ASSETS
function reply(value,status=200) {
  return Response.json(value,{status,headers:{'Cache-Control':'no-store'}})
}
function details(row) {
  return {id:row.id,created:row.created,status:row.status,...JSON.parse(row.details)}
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

async function handle(request,db,url) {
  // Both customer and kitchen views are limited to the current tester's orders.
  const owner = await orderOwner(request)
  if (!owner) return reply({error:'Refresh the demo to start a new guest session.'},401)
  const path = url.pathname
  const list = async () => {
    const rows = await db.prepare('SELECT * FROM orders WHERE owner=? ORDER BY created DESC').bind(owner).all()
    return reply(rows.results.map(details))
  }
  if (request.method === 'GET' && ['/api/orders','/api/kitchen'].includes(path)) return list()
  if (request.method !== 'POST' || !request.headers.get('content-type')?.startsWith('application/json') ||
      request.headers.get('sec-fetch-site') === 'cross-site') return reply({error:'Invalid request.'},403)
  const raw = await request.text()
  if (raw.length > 32768) return reply({error:'Order too large.'},413)
  let input
  try {input=JSON.parse(raw)} catch {return reply({error:'Invalid request.'},400)}
  if (path === '/api/orders') {
    if (typeof input?.request !== 'string' || !/^[a-f0-9]{32}$/.test(input.request)) return reply({error:'Invalid order key.'},400)
    let order
    try { order=checkout(input) } catch (err) {
      return reply({error:err instanceof TypeError ? 'Check your order.' : err.message},400)
    }
    const id = crypto.randomUUID().replaceAll('-','').slice(0,12).toUpperCase()
    const [,record] = await db.batch([
      db.prepare('INSERT INTO orders (id,owner,request,created,status,details) VALUES (?,?,?,?,?,?) ON CONFLICT(owner,request) DO NOTHING')
        .bind(id,owner,input.request,Date.now(),stages[0],JSON.stringify(order)),
      db.prepare('SELECT * FROM orders WHERE owner=? AND request=?').bind(owner,input.request)
    ])
    return reply(details(record.results[0]),201)
  }
  if (!['/api/cancel','/api/kitchen'].includes(path)) return reply({error:'Unknown route.'},404)
  const cancel = path === '/api/cancel'
  const idx = cancel ? 0 : stages.indexOf(input?.status)
  if (idx<0 || idx>=stages.length-1 || typeof input?.id !== 'string') return reply({error:'Invalid status.'},400)
  const result = await db.prepare('UPDATE orders SET status=? WHERE id=? AND owner=? AND status=?')
    .bind(cancel?'Cancelled':stages[idx+1],input.id,owner,stages[idx]).run()
  if (!result.meta.changes) return reply({error:'Order unavailable or already updated. Refresh and try again.'},409)
  return list()
}

export default {
  async fetch(request,env) {
    const url = new URL(request.url)
    if (url.pathname.startsWith('/api/')) {
      try {return await handle(request,env.DB,url)}
      catch {return reply({error:'Could not load order data. Please retry.'},500)}
    }
    const path = ['/','/kitchen'].includes(url.pathname) ? '/index.html' : url.pathname
    const asset = assets[path]
    if (!asset) return new Response('Not found',{status:404})
    const [type,body] = asset
    return new Response(request.method==='HEAD' ? null : Uint8Array.from(atob(body),c=>c.charCodeAt(0)),{
      headers:{'Content-Type':type,'Cache-Control':path==='/index.html'?'private, no-cache':'private, max-age=3600','X-Content-Type-Options':'nosniff'}
    })
  }
}
