import React,{useState,useEffect} from 'react'
import {FlaskConical,Play,Pause,CheckCircle2} from 'lucide-react'
import {profiles,operations,allowed,label} from './scenarios'
import {quote} from './menu'
import './simulation.css'

export function TryOrder({cart,config,place,error,pending}) {
  const [profile,choose]=useState(0)
  const [own,custom]=useState(cart.length>0)
  const [method,pay]=useState('sim-upi')
  const {customer,cart:sample}=profiles[profile]
  const items=own?cart:sample
  const bill=quote(items)
  if(config?.mode!=='test')return <p className="pad">{config?'The simulator is closed while the store is live.':'Checking test availability…'}</p>
  return <>
    <div className="pad scroll practice">
      <div className="practice-head"><FlaskConical size={21}/>Test mode</div>
      <h2>Try an order</h2>
      <p>Pick a fictional customer and control the payment and delivery. No money moves. Your cart stays as it is.</p>
      <label>Test customer
        <select value={profile} onChange={e=>choose(Number(e.target.value))}>
          {profiles.map(({customer:c},i)=><option key={i} value={i}>{c.name} · {c.area}</option>)}
        </select>
      </label>
      {cart.length>0&&<div className="tabs"><button aria-pressed={own} onClick={()=>custom(true)}>My cart</button><button aria-pressed={!own} onClick={()=>custom(false)}>Sample meal</button></div>}
      {bill.kits.map((kit,i)=><div className="sample-kit" key={i}>
        <img src={'/images/'+kit.id+'.webp'} alt=""/>
        <div><h3>{kit.name}</h3><small>Serves {kit.people} · {kit.ingredients.length} items</small>
        {kit.home.map(h=><small key={h.name}>At home · {h.amount} {h.unit} {h.name}</small>)}</div>
        <b>₹{kit.price}</b>
      </div>)}
      <div className="row"><span>Delivery to {customer.area}</span><b>₹{bill.delivery}</b></div>
      <h4>Payment simulation</h4>
      <div className="pay-options">
        {['sim-upi','sim-cod'].map((m,i)=><label key={m}><input type="radio" checked={method===m} onChange={()=>pay(m)}/>
          <span>{i?'Cash on delivery':'UPI'}<small>{i?'Collect test cash at the door':'Approve, decline, retry or let it expire'}</small></span>
        </label>)}
      </div>
    </div>
    {error&&<div className="error" role="alert">{error}</div>}
    <div className="action"><button className="primary" disabled={pending} onClick={()=>place({},method,'test',{profile,items})}>Start simulation <span>₹{bill.total}</span></button></div>
  </>
}

export function Simulation({order,run,busy,again,enabled=true}) {
  const [playing,play]=useState(false)
  const choices=allowed(order)
  const next=choices[0]
  const events=order.payment.events
  useEffect(()=>{
    if(!playing||busy||!enabled||!next)return
    const timer=setTimeout(async()=>{if(!await run(next))play(false)},1400)
    return ()=>clearTimeout(timer)
  },[playing,busy,enabled,next,order.id,events.length])
  return <div className="sandbox">
    <div className="practice-head"><FlaskConical size={18}/>{label(order)}</div>
    <strong aria-live="polite">{order.status}</strong>
    {enabled&&next&&<>
      <div className="simulation-buttons">
        {choices.map((key,i)=><button key={key} className={i===0?'dark':'secondary'} disabled={busy||playing} onClick={()=>run(key)}>{key==='deliver'&&order.payment.method==='sim-cod'?'Collect cash & deliver':operations[key][0]}</button>)}
      </div>
      <button className="play-demo" disabled={busy} onClick={()=>play(!playing)}>{playing?<Pause size={16}/>:<Play size={16}/>}{playing?'Pause simulation':'Auto-play to delivery'}</button>
    </>}
    <ol>{events.map((e,i)=><li key={i}><CheckCircle2 size={15}/>{e.status}<time>{new Date(e.at).toLocaleTimeString('en-IN',{hour12:false,timeZone:'Asia/Kolkata'})}</time></li>)}</ol>
    {enabled&&again&&<button className="link" disabled={busy} onClick={again}>Try another order</button>}
  </div>
}
