import {profiles,operations,pendingStatus} from './client/src/scenarios.js'
import {quote,stages} from './client/src/menu.js'

// Three orders for each of eight fictional shoppers. Exercise every transition
// by posting the same requests used by the storefront.
const flows=[
  'cash pack dispatch deliver','approve pack dispatch deliver','decline retry approve pack dispatch deliver',
  'cash cancel','approve refund','expire','decline retry cancel','cash pack dispatch deliver',
  'approve pack dispatch','cash pack','decline retry approve pack','cash pack dispatch',
  'approve','cash','decline','',
  'approve pack dispatch deliver','cash pack dispatch deliver','approve pack','cash pack dispatch',
  'decline retry approve','cash','decline',''
]
export function samples(){
  return flows.map((flow,i)=>{
    const profile=i%profiles.length, {cart:usual}=profiles[profile]
    const actions=flow.split(' ').filter(Boolean)
    const method=actions[0]==='cash'?'sim-cod':'sim-upi'
    if(method==='sim-cod')actions.shift()
    const cart=i<8?usual:i<16?[{...profiles[(profile+3)%8].cart[0],skip:['Salt'],people:1+profile}]:
      [...usual,{id:profiles[(profile+1)%8].cart[0].id,people:2,skip:['Salt']}]
    const states=[method==='sim-cod'?stages[0]:pendingStatus,...actions.map(a=>operations[a][1])]
    return {input:{request:(i+1).toString(16).padStart(32,'0'),method,mode:'test',profile,cart,total:quote(cart).total},states,actions}
  })
}

export async function populate(send) {
  const jobs=samples()
  // Each guest is independent. Reuse the same request ID on retry and
  // never rewind an order someone has already advanced in the admin desk.
  const run=async({input,states,actions})=>{
    const api=(route,data)=>send(input.profile,route,data)
    let order=await api('orders',input)
    if(order.mode!=='test'||order.payment?.method!==input.method)throw Error('Unexpected checkout mode.')
    for(let step=order.payment.events.length-1;step<actions.length;step++){
      if(order.status!==states[step])break
      order=await api('simulate',{id:order.id,revision:step+1,action:actions[step]})
      if(order.status!==states[step+1])throw Error('Unexpected simulation transition')
    }
    return order
  }
  for(let i=0;i<jobs.length;i+=4)await Promise.all(jobs.slice(i,i+4).map(run))
  const histories=await Promise.all(profiles.map((_,i)=>send(i,'orders')))
  if(histories.some((rows,i)=>rows.length!==3||rows.some(r=>r.customer.phone!==profiles[i].customer.phone)))throw Error('Guest history mismatch')
  return histories.flat()
}
