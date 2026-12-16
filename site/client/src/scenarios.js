import {areas,stages} from './menu.js'

// These are fictional people. No phone number is generated or dialled.
export const profiles=[
  ['Asha Nair','Koramangala','pav',1,{Butter:10}],
  ['Arjun Rao','Indiranagar','paneer',2,{Paneer:60}],
  ['Meera Shah','HSR Layout','biryani',4],
  ['Kabir Das','Jayanagar','kofta',3],
  ['Sara Khan','Whitefield','dosa',2],
  ['Rohan Iyer','Koramangala','chana',1],
  ['Diya Bose','Indiranagar','pulao',5],
  ['Vikram Jain','HSR Layout','poha',8]
].map(([name,area,id,people,stock={}],i)=>({
  customer:{name,area,pin:areas[area],street:'Sample Apartments, Test Flat '+(101+i),phone:'SIM-00'+(i+1)},
  cart:[{id,people,stock}]
}))
export const simulated=o=>o.mode==='test'&&['sim-upi','sim-cod'].includes(o.payment.method)
export const pendingStatus='Awaiting payment'
export const failedStatus='Payment failed'
export const operations={
  approve:['Approve UPI',stages[0]], decline:['Decline',failedStatus], retry:['Retry payment',pendingStatus],
  expire:['Let it expire','Expired'], cancel:['Cancel order','Cancelled'], refund:['Simulate refund','Refunded'],
  pack:['Start packing',stages[1]], dispatch:['Send for delivery',stages[2]], deliver:['Mark delivered',stages[3]]
}
export function allowed(o) {
  if(!simulated(o))return []
  const upi=o.payment.method==='sim-upi'
  switch(o.status){
    case pendingStatus:return upi?['approve','decline','expire','cancel']:[]
    case failedStatus:return upi?['retry','cancel']:[]
    case stages[0]:return upi?(o.payment.paidAt?['pack','refund']:[]):['pack','cancel']
    case stages[1]:return ['dispatch']
    case stages[2]:return ['deliver']
    default:return []
  }
}
export function label(o) {
  if(o.payment.method==='sim-cod')return o.status==='Delivered'?'Simulated cash collected':'Simulated COD'
  return 'Simulated UPI · '+(o.status==='Refunded'?'refunded':o.payment.paidAt?'paid':o.status===failedStatus?'declined':'unpaid')
}
