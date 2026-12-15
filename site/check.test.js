import test from 'node:test'
import assert from 'node:assert/strict'
import worker from './dist/server/index.js'
import {localDB} from './local-db.js'

const DB=localDB()
const api=async (path,payload,owner='tester')=>{
  const headers={'content-type':'application/json'}
  if (owner) headers['oai-authenticated-user-id']=owner
  const req=new Request('https://localhost/api/'+path,{headers,method:payload?'POST':'GET',body:JSON.stringify(payload)})
  const response=await worker.fetch(req,{DB})
  return {code:response.status,data:await response.json()}
}
test('private order flow with packing, delivery, and per-account isolation',async()=>{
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
