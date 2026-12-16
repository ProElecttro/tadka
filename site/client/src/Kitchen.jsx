import {Simulation} from './Simulation'
import {simulated,label as simLabel} from './scenarios'
import React,{useState,useEffect,useRef} from 'react'
import {Settings2,Printer,RefreshCw,Search,PackageCheck,ShieldCheck,Phone,Store,LogOut,ChevronLeft,ChevronRight} from 'lucide-react'
import {apiFetch} from './session'
import {stages} from './menu'
import './admin.css'

const money=n=>'₹'+n.toLocaleString('en-IN')
const date=n=>new Date(n).toLocaleString('en-IN',{timeZone:'Asia/Kolkata',day:'numeric',month:'short',year:'numeric',hour:'numeric',minute:'2-digit'})
const waiting='Awaiting payment'
const states=[waiting,...stages,'Cancelled','Expired','Payment failed','Refunded']
const payment=o=>simulated(o)?simLabel(o):o.payment.method==='cod'?(o.status==='Delivered'?'Cash collected':'Cash on delivery'):(o.payment.paidAt?'Paid via Razorpay':'Razorpay · unpaid')
async function api(path,body){
  const r=await apiFetch('admin/'+path,body)
  const data=await r.json()
  if(!r.ok)throw Object.assign(Error(data.error||'Unable to update orders.'),{status:r.status})
  return data
}

function Settings({data,act,busy}) {
  const live=data.config.mode==='live'
  const [mode,set]=useState('test')
  const [confirm,enter]=useState('')
  const current=data.connections[mode]
  return <div className="admin-config">
    <section>
      <h2>Razorpay</h2>
      <p>Connect your merchant account for hosted checkout. Enable UPI in Razorpay. Test and live keys are separate.</p>
      <div className="choices">{['test','live'].map(m=><button key={m} className="pill" aria-pressed={mode===m} onClick={()=>set(m)}>{m==='live'?'Live':'Test'} keys</button>)}</div>
      <p className="notice">{current?'Connected · ending '+current.suffix+(current.webhook?' · Webhook secret set':' · No webhook secret'):'No '+mode+' keys connected'}</p>
      <form key={mode} autoComplete="off" onSubmit={async e=>{
        e.preventDefault()
        const form=e.currentTarget
        const values=Object.fromEntries(new FormData(form))
        if(await act('settings',{action:'connect',mode,...values}))form.reset()
      }}>
        <label>Key ID<input required name="id" autoComplete="off" placeholder={'rzp_'+mode+'_…'}/></label>
        <label>Key secret<input type="password" name="secret" autoComplete="new-password" required/></label>
        <label>Webhook secret (optional)<input type="password" name="webhook" autoComplete="new-password" minLength={12}/></label>
        <p>Use a separate secret. Configure payment_link.paid, payment_link.cancelled and payment_link.expired in Razorpay at</p>
        <code>{location.origin}/api/razorpay/{mode}</code>
        <p>Without a webhook, verify from the order screen. Saving replaces all keys for this mode, including the webhook secret.</p>
        <button className="dark" disabled={busy}>Verify and save {mode} keys</button>
      </form>
    </section>
    <section>
      <h2>Store mode</h2>
      <h3>{live?'Accepting real orders':'Test orders only'}</h3>
      <p>{live?'Switching to test stops new live orders. Fulfil any outstanding orders and check active payment links in Razorpay.':'Test orders use sample details. Connecting live keys alone won’t enable sales.'}</p>
      {!live&&<>
        <p>Confirm that prices, ingredients and the five Bengaluru delivery areas are ready. You handle packing, dispatch, refunds and cash collection.</p>
        {!data.connections.live?<p className="notice">Connect live keys to unlock live orders.</p>:<label>Type GO LIVE to accept real orders<input value={confirm} onChange={e=>enter(e.target.value)}/></label>}
      </>}
      <button className="dark" disabled={busy||(!live&&(!data.connections.live||confirm!=='GO LIVE'))} onClick={async()=>{
        if(await act('settings',{action:'switch',mode:live?'test':'live',confirm}))enter('')
      }}>{live?'Return to test mode':'Enable live orders'}</button>
      <p><a href="https://dashboard.razorpay.com/" target="_blank" rel="noreferrer">Open Razorpay dashboard</a></p>
    </section>
  </div>
}
function Ticket({order:o,act,busy,enabled}){
  const idx=stages.indexOf(o.status)
  const [confirm,ask]=useState('')
  const update=action=>act('update',{id:o.id,status:o.status,action})
  const check=action=>act('payment',{id:o.id,action})
  const cod=o.payment.method==='cod'
  const canCancel=idx===0&&cod||o.status===waiting&&o.payment.link
  const label=['Start packing','Mark out for delivery',cod?'Confirm cash & delivery':'Mark delivered'][idx]
  return <section className="ticket">
    <div className="row"><h3>#{o.id}</h3><button className="icon" aria-label="Print order" onClick={()=>window.print()}><Printer size={19}/></button></div>
    <p>{date(o.created)} IST · {o.mode.toUpperCase()}</p>
    <div className="row summarybox"><div><b>{o.status}</b><p>{payment(o)}</p></div><h2>{money(o.total)}</h2></div>
    {o.payment.link&&<p>{o.payment.link} {o.payment.transaction}</p>}
    <div className="row"><h3>{o.customer.name}</h3>{simulated(o)?<b>{o.customer.phone}</b>:<a href={'tel:'+o.customer.phone}><Phone size={14}/> {o.customer.phone}</a>}</div>
    <p>{o.customer.street}, {o.customer.area}, Bengaluru {o.customer.pin}</p>
    {simulated(o)?<Simulation enabled={enabled} busy={busy} order={o} key={o.id} run={action=>act('simulate',{action,id:o.id,revision:o.payment.events.length})}/>:<div className="commands">
      {label&&<button disabled={busy} className="dark" onClick={()=>update('advance')}>{label}</button>}
      {o.status===waiting&&<button className="dark" disabled={busy} onClick={()=>check('check')}>Verify payment</button>}
      {canCancel&&<button className="link" disabled={busy} onClick={()=>confirm? (cod?update('cancel'):check('void')):ask('yes')}>{confirm?'Confirm cancellation':'Cancel order'}</button>}
    </div>}
    {o.kits.map((kit,i)=><div key={i} className="packing">
      <h4>{kit.name} · Serves {kit.people}</h4>
      {kit.skip.length>0&&<p>Leave out — {kit.skip.join(', ')}</p>}
      {kit.home?.filter(r=>!kit.skip.includes(r.name)).map(r=><p key={r.name}>Customer supplies {r.amount} {r.unit} of {r.name}.</p>)}
      {kit.ingredients.map(r=><div className="row pack-line" key={r.name}><span>{r.name}</span><b>{r.amount} {r.unit}</b></div>)}
    </div>)}
    <p>Packing included · Delivery {money(o.delivery)}</p>
  </section>
}

export default function Kitchen(){
  const [data,set]=useState(null),[error,fail]=useState(''),[note,tell]=useState('')
  const [denied,deny]=useState(0),[busy,lock]=useState(false),[settings,open]=useState(false)
  const samples=new URLSearchParams(location.search).get('simulations')==='1'
  const [q,search]=useState(''),[filter,change]=useState({mode:samples?'test':'',simulations:samples,offset:0,status:'',q:''})
  const [selected,pick]=useState('')
  const current=useRef(0),ticket=useRef(null)
  function report(e){
    if([401,403].includes(e.status)){set(null);deny(e.status)}
    fail(e.message)
  }
  function reset(part){pick('');change({...filter,offset:0,...part})}
  async function load(){
    const id=++current.current
    try{
      const result=await api('list',filter)
      if(id===current.current){set(result);fail('')}
    }catch(e){if(id===current.current)report(e)}
  }
  useEffect(()=>{
    if(denied||busy)return
    load()
    const timer=setInterval(()=>{if(!document.hidden&&!settings)load()},12000)
    return ()=>clearInterval(timer)
  },[filter,busy,settings,denied])
  async function act(path,input){
    ++current.current
    lock(true);tell('');fail('')
    try{
      const r=await api(path,input)
      tell(path==='settings'?r.connected?'Razorpay keys verified and saved.':'Store mode updated.':r.status||'Order updated.')
      if(path==='settings'&&r.mode)reset({mode:r.mode,simulations:false})
      await load()
      return true
    }catch(e){tell(e.message);if(e.status===401||e.status===403)report(e);return false}
    finally{lock(false)}
  }
  if(!data)return <main className="gate"><img src="/tadka.svg" width="66" alt=""/><h2>Tadka admin</h2>
    <p>{error||'Checking access…'}</p>
    {denied?<a target="_top" className="dark" href={denied===401?'/signin-with-chatgpt?return_to='+encodeURIComponent(samples?'/admin?simulations=1':'/admin'):'/signout-with-chatgpt?return_to=%2Fadmin'}>{denied===401?'Sign in with ChatGPT':'Switch account'}</a>:error&&<button onClick={load}>Retry</button>}
    <a href="/">Back to Tadka</a></main>
  const count=s=>data.summary.find(r=>r.status===s)?.n||0
  const active=stages.slice(0,3).reduce((n,s)=>n+count(s),0)
  const order=data.orders.find(o=>o.id===selected)||data.orders[0]
  return <main className="admin">
    <div className="bar">
      <a className="brand" href="/"><img src="/tadka.svg" alt=""/>Tadka</a><b className="mode"><ShieldCheck size={17}/>Store · {data.config.mode}</b>
      <button className="icon" aria-label="Refresh orders" disabled={busy} onClick={load}><RefreshCw size={18}/></button>
      <button className="dark" onClick={()=>{open(!settings);tell('')}}>{settings?<Store size={17}/>:<Settings2 size={17}/>}{settings?'Orders':'Settings'}</button>
      <a href="/signout-with-chatgpt?return_to=%2F" target="_top" aria-label="Sign out"><LogOut size={19}/></a>
    </div>
    {error&&<p role="alert" className="error">{error}</p>}
    {note&&<p role="status" className="notice">{note}</p>}
    {settings?<Settings {...{act,busy,data}}/>:<>
      <div className="row heading"><h2>Orders</h2><div className="tabs">{['test','live'].map(m=><button key={m} aria-pressed={data.mode===m} onClick={()=>reset({mode:m,simulations:false})}>{m==='test'?'Test':'Live'}</button>)}</div></div>
      {data.mode==='test'&&<div className="test-switch">
        <label><input type="checkbox" checked={!!filter.simulations} onChange={e=>reset({simulations:e.target.checked})}/>Simulations only</label>
        {data.config.mode==='test'&&<a href="/simulate" target="_blank" rel="noopener">Try a test customer</a>}
      </div>}
      <div className="metrics">{[['In progress',active],['Awaiting payment',count(waiting)],['Delivered',count('Delivered')],[data.mode==='live'?'Collected':'Test collections',money(data.summary.reduce((n,s)=>n+s.collected,0))]].map(([name,value])=><section key={name}>{name}<h2>{value}</h2></section>)}</div>
      <div className="board"><section>
        <form className="find" onSubmit={e=>{e.preventDefault();reset({q})}}>
          <input type="search" placeholder="Name, area, phone or order ID" aria-label="Search orders" value={q} onChange={e=>{search(e.target.value);if(!e.target.value)reset({q:''})}}/>
          <button aria-label="Search" className="dark"><Search size={18}/></button>
        </form>
        <div className="row"><b>{data.count} {data.count===1?'order':'orders'}</b><select aria-label="Filter orders" value={filter.status} onChange={e=>reset({status:e.target.value})}><option value="">All statuses</option>{states.map(s=><option key={s}>{s}</option>)}</select></div>
        {data.orders.map(o=><button className="receipt" key={o.id} aria-pressed={order?.id===o.id} onClick={()=>{pick(o.id);if(innerWidth<800)ticket.current.scrollIntoView({block:'start'})}}>
          <div className="row"><b>{o.customer.name}</b><strong>{money(o.total)}</strong></div>
          <p>{o.customer.area} · {date(o.created)}</p>
          <p>{o.kits.map(k=>k.name).join(', ')}</p>
          <span>{o.status}</span> {payment(o)}
        </button>)}
        {data.count>25&&<div className="row"><button aria-label="Previous page" disabled={!filter.offset} onClick={()=>reset({offset:filter.offset-25})}><ChevronLeft/></button>{filter.offset+1}–{filter.offset+data.orders.length}<button aria-label="Next page" disabled={filter.offset+25>=data.count} onClick={()=>reset({offset:filter.offset+25})}><ChevronRight/></button></div>}
      </section>
      <div ref={ticket}>{order?<Ticket enabled={data.config.mode==='test'} key={simulated(order)?order.id:order.id+order.status} {...{order,act,busy}}/>:<section className="empty"><PackageCheck/><h3>No matching orders</h3><p>Orders from all customers will appear here.</p></section>}</div></div>
    </>}
  </main>
}
