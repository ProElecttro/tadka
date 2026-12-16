import React, {useEffect, useState, useRef} from 'react'
import {ArrowRight, RefreshCw, PackageCheck, LogOut, Printer} from 'lucide-react'
import {stages} from './menu'

const actions = ['Start packing','Mark out for delivery','Mark delivered']
function readKey() {
  const token = location.hash.split('/')[1]
  if (token) {
    sessionStorage.setItem('kitchen',token)
    history.replaceState(null,'','#kitchen')
  }
  return sessionStorage.getItem('kitchen')
}

export default function Kitchen() {
  const [key] = useState(readKey)
  const [orders, set] = useState([])
  const [error, fail] = useState('')
  const [history, past] = useState(false)
  const [selected, select] = useState(null)
  const [pending, busy] = useState(false)
  const version = useRef(0)
  async function sync(order) {
    const current = ++version.current
    if (order) busy(true)
    try {
      const response = await fetch('/api/kitchen',{
        headers: {Authorization:'Bearer ' + key, 'Content-Type':'application/json'},
        method:order ? 'POST' : 'GET',
        body:order ? JSON.stringify({id:order.id,status:order.status}) : undefined
      })
      const data = await response.json()
      if (current !== version.current) return
      if (!response.ok) {
        if (response.status === 403) set([])
        throw Error(data.error)
      }
      set(data)
      fail('')
      if (order?.status === stages[2]) select(null)
    } catch(err) {fail(err.message)}
    finally {if (order) busy(false)}
  }
  useEffect(() => {
    if (pending || !key) return
    sync()
    const interval = setInterval(() => sync(), 5000)
    return () => clearInterval(interval)
  },[key,pending])
  const shown = orders.filter(o => Boolean(actions[stages.indexOf(o.status)]) !== history)
  const order = shown.find(o => o.id === selected) || shown[0]
  const action = actions[stages.indexOf(order?.status)]
  return <main className="kitchen container">
    <div className="row">
      <h2><img src="/tadka.svg" alt="Tadka"/>Kitchen</h2>
      <button className="icon" aria-label="Refresh orders" disabled={pending} onClick={() => sync()}><RefreshCw size={20}/></button>
      <button className="icon" aria-label="Leave kitchen" onClick={() => {sessionStorage.removeItem('kitchen');location.replace('/')}}><LogOut size={20}/></button>
    </div>
    {!key || error ? <p className="notice" role="alert">{error || 'Run npm run kitchen in the project folder to generate a private link.'}</p> :
    <div className="workspace">
      <div className="queue">
        <div className="tabs">
          <button aria-pressed={!history} onClick={() => past(false)}>Active</button>
          <button aria-pressed={history} onClick={() => past(true)}>Past orders</button>
        </div>
        {!shown.length && <div className="empty"><PackageCheck/><h3>No {history ? 'past' : 'active'} orders</h3><p>Demo orders appear here automatically.</p></div>}
        {shown.map(o => <button key={o.id} className="order row" aria-pressed={order?.id === o.id} onClick={() => select(o.id)}>
          <span><b>#{o.id} · ₹{o.total}</b><small>{o.customer.area} · {o.kits.length} {o.kits.length === 1 ? 'kit' : 'kits'}</small><small>{new Date(o.created).toLocaleString('en-IN')}</small></span>
          <small>{o.status}</small>
        </button>)}
      </div>
      {order && <div className="packing">
        <div className="row"><h3>Pack #{order.id}</h3><button className="icon" aria-label="Print packing list" onClick={() => window.print()}><Printer size={20}/></button></div>
        <p>{order.customer.name} · {order.customer.phone}<br/>{order.customer.street}, {order.customer.area}, Bengaluru {order.customer.pin}</p>
        <div className="notice row"><b>{order.status}</b>Demo COD · ₹{order.total}</div>
        {order.kits.map((kit,i) => <section key={i}>
          <h4>{i+1}. {kit.name} · {kit.people} {kit.people === 1 ? 'person' : 'people'}</h4>
          {kit.skip.length > 0 && <p className="tiny">Leave out — {kit.skip.join(', ')}</p>}
          {kit.home?.filter(i=>!kit.skip.includes(i.name)).map(i=><p key={i.name} className="tiny">Customer supplies {i.amount} {i.unit} of {i.name}. Pack only the amounts below.</p>)}
          {kit.ingredients.map(({name,amount,unit}) => <div className="row pack-line" key={name}><span>{name}</span><b>{amount} {unit}</b></div>)}
        </section>)}
        {action && <button className="primary" disabled={pending} onClick={() => sync(order)}>{action}<ArrowRight size={18}/></button>}
      </div>}
    </div>}
  </main>
}
