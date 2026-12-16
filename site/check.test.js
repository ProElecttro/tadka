import test from 'node:test'
import assert from 'node:assert/strict'
import worker from './dist/server/index.js'
import {localDB} from './local-db.js'

import {randomBytes,createHmac} from 'node:crypto'
const DB=localDB()
const env={DB,TADKA_OWNER_EMAIL:'owner@example.test',TADKA_KEY:randomBytes(32).toString('base64')}
const admin=(path,payload)=>api('admin/'+path,payload,'boss')
const api=async (path,payload,owner='tester',guest)=>{
  const headers={'content-type':'application/json'}
  if (owner) headers['oai-authenticated-user-id']=owner
  if(owner==='boss')headers['oai-authenticated-user-email']=env.TADKA_OWNER_EMAIL
  if (guest) headers['x-tadka-guest']=guest
  const req=new Request('https://localhost/api/'+path,{headers,method:payload?'POST':'GET',body:JSON.stringify(payload)})
  const response=await worker.fetch(req,env)
  return {code:response.status,data:await response.json()}
}
test('signed-in order flow with packing, delivery, and per-account isolation',async()=>{
  assert.equal((await api('orders',undefined,null)).code,401)
  const input={request:'1'.repeat(32),customer:{name:'Test Order',phone:'9000000000',street:'Demo Apartments',area:'Indiranagar'},cart:[{id:'paneer',people:3,skip:['Salt']}],total:326}
  assert.equal((await api('orders',{...input,total:1})).code,400)
  const {data,code}=await api('orders',input)
  assert.equal(code,201)
  assert.equal(data.id,(await api('orders',input)).data.id)
  assert.equal(data.kits[0].ingredients[0].amount,240)
  assert.equal(data.kits[0].ingredients.length,12)
  assert.equal((await admin('list',{})).data.count,1)
  assert.equal((await api('admin/list',{},'second')).code,403)
  assert.equal((await api('admin/update',{...data,action:'advance'})).code,403)
  let order=data
  for(const next of ['Packing ingredients','Out for delivery','Delivered']){
    const result=await admin('update',{...order,action:'advance'})
    assert.equal(result.data.status,next)
    assert.equal((await api('cancel',data)).code,409)
    order=(await api('orders')).data[0]
    assert.equal(order.status,next)
  }
  const other=(await api('orders',{...input,request:'2'.repeat(32)})).data
  assert.equal((await api('cancel',other)).data.find(o=>o.id===other.id).status,'Cancelled')
})

test('guests can order and manage only their own kits without a ChatGPT identity',async()=>{
  const one='a'.repeat(64)
  const two='b'.repeat(64)
  const input={request:'3'.repeat(32),customer:{name:'Demo Cook',phone:'9000000000',street:'Demo Apartments',area:'Indiranagar'},cart:[{id:'paneer',people:3,skip:['Salt']}],total:326}
  assert.equal((await api('orders',input,null,'short')).code,401)
  const order=await api('orders',input,null,one)
  assert.equal(order.code,201)
  assert.equal((await api('orders',input,null,one)).data.id,order.data.id)
  assert.equal((await api('admin/list',{},null,one)).code,401)
  assert.equal((await api('admin/update',order.data,null,one)).code,401)
  assert.deepEqual((await api('orders',undefined,null,two)).data,[])
  assert.equal((await api('cancel',order.data,null,two)).code,404)
  assert.equal((await api('kitchen',order.data,null,one)).code,404)
  assert.equal((await admin('update',{...order.data,action:'advance'})).data.status,'Packing ingredients')
  assert.equal((await admin('update',{...order.data,action:'advance'})).code,409)
  assert.equal((await admin('list',{q:'demo cook'})).data.count,1)
  assert.equal((await admin('list',{})).data.count,3)
  assert.equal((await api('orders',undefined,null,one)).data[0].status,'Packing ingredients')
})

test('server quotes only the missing amount, stores it and rejects invalid stock',async()=>{
  const input={request:'4'.repeat(32),customer:{name:'Demo Cook',phone:'9000000000',street:'Demo Apartments',area:'Indiranagar'},cart:[{id:'pav',people:1,stock:{Butter:10}}],total:110}
  assert.equal((await api('orders',{...input,total:109},'pantry')).code,400)
  const {data,code}=await api('orders',input,'pantry')
  assert.equal(code,201)
  assert.equal(data.kits[0].ingredients.find(i=>i.name==='Butter').amount,5)
  assert.equal((await admin('list',{q:data.id})).data.orders[0].kits[0].home[0].amount,10)
  input.cart[0].stock.Butter=-5
  assert.equal((await api('orders',input,'pantry')).code,400)
})

test('Razorpay test and live isolation, amount checks, signed callbacks, secret protection and idempotent payment',async t=>{
  const input={request:'7'.repeat(32),customer:{name:'Online Test',phone:'9000000000',street:'Demo Apartments',area:'Indiranagar'},cart:[{id:'pav',people:1}],total:118,method:'razorpay',mode:'test'}
  assert.equal((await api('orders',input)).code,400)
  const keys={action:'connect',mode:'test',id:'rzp_test_12345678',secret:'test-key-fixture',webhook:'webhook-fixture-only'}
  assert.equal((await api('admin/settings',keys)).code,403)
  let link=null,created=0
  t.mock.method(globalThis,'fetch',async(url,init)=>{
    assert.match(url,/^https:\/\/api\.razorpay\.com\/v1\/payment_links/)
    if(init.method==='POST'){
      created++
      const data=JSON.parse(init.body)
      assert.equal(data.amount,11800)
      link={...data,id:'plink_Abc123',status:'created',short_url:'https://rzp.io/test',amount_paid:0}
      return Response.json(link)
    }
    if(url.includes('?'))return Response.json({payment_links:link?[link]:[]})
    return Response.json(link)
  })
  assert.equal((await admin('settings',keys)).code,200)
  const stored=DB.prepare('SELECT value FROM settings WHERE name=?').bind('keys-test').all().results[0]
  assert.ok(!stored.value.includes(keys.secret))
  assert.ok(!JSON.stringify((await admin('list',{})).data).includes(keys.secret))
  const {data:order}=await api('orders',input)
  assert.equal(order.status,'Awaiting payment')
  const pay={id:order.id,action:'pay'}
  assert.equal((await api('payment',pay,'other')).code,404)
  assert.equal((await api('payment',pay)).data.payment.url,'https://rzp.io/test')
  assert.equal((await api('payment',pay)).data.status,'Awaiting payment')
  assert.equal(created,1)
  assert.equal((await admin('update',{...order,action:'advance'})).code,409)
  assert.equal((await api('payment',{...pay,action:'check',paid:true})).data.status,'Awaiting payment')
  link.status='paid';link.amount_paid=1
  assert.equal((await api('payment',pay)).code,409)
  link.amount_paid=11800
  const body=JSON.stringify({event:'payment_link.paid',payload:{payment_link:{entity:link}}})
  const notify=secret=>worker.fetch(new Request('https://localhost/api/razorpay/test',{method:'POST',body,headers:{
    'x-razorpay-signature':createHmac('sha256',secret).update(body).digest('hex')
  }}),env)
  assert.equal((await notify('wrong')).status,403)
  assert.equal((await notify(keys.webhook)).status,200)
  assert.equal((await notify(keys.webhook)).status,200)
  assert.ok((await api('payment',pay)).data.payment.paidAt)
  assert.equal((await api('cancel',pay)).code,409)
  assert.equal((await admin('update',{id:order.id,status:'Order placed',action:'advance'})).code,200)
  const go={action:'switch',mode:'live',confirm:'GO LIVE'}
  assert.equal((await admin('settings',go)).code,400)
  assert.equal((await admin('settings',{...keys,mode:'live',id:'rzp_live_12345678'})).code,200)
  assert.equal((await api('config')).data.mode,'test')
  assert.equal((await admin('settings',{...go,confirm:''})).code,400)
  assert.equal((await admin('settings',go)).code,200)
  assert.equal((await api('orders',input)).code,409)
  assert.equal((await admin('list',{mode:'live'})).data.count,0)
})

import {populate,samples} from './sample-orders.js'
test('eight isolated customers, repeatable sample orders, test reporting and safe state transitions',async t=>{
  const previous=env.DB
  env.DB=localDB()
  t.after(()=>{env.DB=previous})
  const network=t.mock.method(globalThis,'fetch',()=>{throw Error('unexpected gateway')})
  const guest=i=>(i+1).toString(16).padStart(64,'0')
  const send=async(i,path,payload)=>{
    const r=await api(path,payload,null,guest(i))
    assert.ok(r.code<300,JSON.stringify(r.data))
    return r.data
  }
  const rows=await populate(send)
  assert.deepEqual(await populate(send),rows)
  assert.equal(new Set(rows.map(r=>r.id)).size,24)
  assert.equal(new Set(rows.map(o=>o.customer.name)).size,8)
  assert.equal(new Set(rows.map(o=>o.customer.area)).size,5)
  assert.equal(new Set(rows.flatMap(o=>o.kits.map(k=>k.id))).size,8)
  const list=(await admin('list',{mode:'test',simulations:true})).data
  assert.equal(list.count,24)
  assert.equal(list.summary.reduce((n,row)=>n+row.collected,0),rows.reduce((n,row)=>n+(row.payment.paidAt?row.total:0),0))
  assert.equal((await admin('list',{mode:'live'})).data.count,0)
  assert.equal((await admin('list',{mode:'test',simulations:true,q:'Asha'})).data.count,3)
  const waiting=rows.find(o=>o.status==='Awaiting payment')
  const step={id:waiting.id,revision:1,action:'approve'}
  assert.equal((await api('simulate',step,null,'f'.repeat(64))).code,404)
  assert.equal((await api('admin/simulate',step,null,guest(7))).code,401)
  assert.equal((await admin('simulate',{...step,action:'deliver'})).code,409)
  assert.equal((await admin('simulate',step)).data.status,'Order placed')
  assert.equal((await admin('simulate',step)).code,409)
  const cod=(await api('orders',{...samples()[0].input,method:'cod',customer:{name:'Guest',phone:'9000000000',area:'Whitefield',street:'Test sample'}})).data
  assert.equal((await admin('simulate',{id:cod.id,action:'pack',revision:1})).code,409)
  assert.equal((await admin('list',{simulations:true})).data.count,24)
  assert.equal((await admin('list',{})).data.count,25)
  await env.DB.prepare('INSERT INTO settings (name,value) VALUES (?,?)').bind('mode','live').run()
  assert.equal((await api('orders',{...samples()[0].input,mode:'live'})).code,400)
  assert.equal((await admin('simulate',{...step,action:'pack',revision:2})).code,409)
  assert.equal(network.mock.callCount(),0)
})
