import test from 'node:test'
import assert from 'node:assert/strict'
import worker from './dist/server/index.js'
import {localDB} from './local-db.js'

const DB=localDB()
const api=async (path,payload,owner='tester',guest)=>{
  const headers={'content-type':'application/json'}
  if (owner) headers['oai-authenticated-user-id']=owner
  if (guest) headers['x-tadka-guest']=guest
  const req=new Request('https://localhost/api/'+path,{headers,method:payload?'POST':'GET',body:JSON.stringify(payload)})
  const response=await worker.fetch(req,{DB})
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
  assert.equal((await api('kitchen')).data.length,1)
  assert.deepEqual((await api('kitchen',undefined,'second')).data,[])
  assert.equal((await api('kitchen',data,'second')).code,409)
  let order=data
  for(const next of ['Packing ingredients','Out for delivery','Delivered']){
    const result=await api('kitchen',order)
    assert.equal(result.data[0].status,next)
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
  assert.equal((await api('kitchen',undefined,null,one)).data.length,1)
  assert.deepEqual((await api('orders',undefined,null,two)).data,[])
  assert.deepEqual((await api('kitchen',undefined,null,two)).data,[])
  assert.equal((await api('kitchen',order.data,null,two)).code,409)
  assert.equal((await api('cancel',order.data,null,two)).code,409)
  assert.equal((await api('kitchen',order.data,'tester',one)).code,409)
  assert.equal((await api('kitchen',order.data,null,one)).data[0].status,'Packing ingredients')
  assert.equal((await api('orders',undefined,null,one)).data[0].status,'Packing ingredients')
})

test('server quotes only the missing amount, stores it and rejects invalid stock',async()=>{
  const input={request:'4'.repeat(32),customer:{name:'Demo Cook',phone:'9000000000',street:'Demo Apartments',area:'Indiranagar'},cart:[{id:'pav',people:1,stock:{Butter:10}}],total:110}
  assert.equal((await api('orders',{...input,total:109},'pantry')).code,400)
  const {data,code}=await api('orders',input,'pantry')
  assert.equal(code,201)
  assert.equal(data.kits[0].ingredients.find(i=>i.name==='Butter').amount,5)
  assert.equal((await api('kitchen',undefined,'pantry')).data[0].kits[0].home[0].amount,10)
  input.cart[0].stock.Butter=-5
  assert.equal((await api('orders',input,'pantry')).code,400)
})
