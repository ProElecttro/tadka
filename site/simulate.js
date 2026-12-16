import {allowed,operations,simulated} from './client/src/scenarios.js'
import {first,problem,modeInfo} from './payments.js'

export async function advanceTest(db,row,input){
  const payment=JSON.parse(row.payment)
  const order={mode:row.mode,status:row.status,payment}
  if(!simulated(order)||(await modeInfo(db)).mode!=='test')problem('Simulation is only available for simulated orders in test mode.',409)
  const {action,revision}=input
  if(revision!==payment.events.length||!allowed(order).includes(action))problem('Order changed. Refresh and try again.',409)
  const next=operations[action][1],now=Date.now()
  if(action==='approve'||(action==='deliver'&&payment.method==='sim-cod'))payment.paidAt=now
  if(action==='refund'){payment.refundedAt=now;delete payment.paidAt}
  if(payment.events.length>=40&&action==='retry')problem('Retry limit reached. Cancel and start again.',409)
  payment.events.push({status:next,at:now})
  const update=await db.prepare("UPDATE orders SET status=?,updated=?,payment=? WHERE id=? AND mode='test' AND status=? AND payment=? AND coalesce((SELECT value FROM settings WHERE name='mode'),'test')='test'")
    .bind(next,now,JSON.stringify(payment),row.id,row.status,row.payment).run()
  if(!update.meta.changes)problem('Order changed. Refresh and try again.',409)
  return first(db,'SELECT * FROM orders WHERE id=?',row.id)
}
