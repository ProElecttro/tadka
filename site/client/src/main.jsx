import {TryOrder,Simulation} from './Simulation'
import {simulated,label as simLabel} from './scenarios'
import React, {useState, useEffect, useRef} from 'react'
import {createRoot} from 'react-dom/client'
import {MapPin, ChevronDown, Search, Heart, ShoppingBag, Minus, Plus, Clock3, X, ArrowRight, ArrowLeft,
  LayoutGrid, CookingPot, Soup, Store, Sunrise, SlidersHorizontal, Check, UsersRound, ChefHat,
  Sparkles, Flame, ReceiptText, ChevronRight, PackageCheck, Truck, Banknote, BookOpen, Trash2,
  Leaf, RotateCcw, Package, CircleCheck, Timer, ExternalLink, ListChecks} from 'lucide-react'
import {menu, byId, maxPeople, maxKits, kitFee, previewKit, quote, getKit, quantities, areas, stages} from './menu'
import './style.css'
import {sharedPlan} from './planner'
import {Stock, Planner, List, Cook, ShareMenu, Shared} from './Studio'
import Kitchen from './Kitchen'
import {apiFetch} from './session'

const groups = [
  ['All kits', LayoutGrid], ['Curries', CookingPot], ['Rice dishes', Soup], ['Street food', Store],
  ['Breakfast', Sunrise], ['Under 30 min', Timer]
]
const defaults = {sort: 'Recommended', heat: 'Any', easy: false, budget: false}
const money = n => '₹' + n.toLocaleString('en-IN')
const serving = n => n === 1 ? '1 person' : n + ' people'
const picture = id => '/images/' + id + '.webp'
const source = dish => 'https://www.indianhealthyrecipes.com/' + dish.source + '/'
const keyForOrder = () => Array.from(crypto.getRandomValues(new Uint8Array(16)), n => n.toString(16).padStart(2,'0')).join('')
function useLocal(key, initial) {
  const [value, change] = useState(() => {
    try { return JSON.parse(localStorage.getItem('tadka-v1-' + key)) ?? initial } catch { return initial }
  })
  useEffect(() => {
    try { localStorage.setItem('tadka-v1-' + key, JSON.stringify(value)) } catch {}
  }, [key, value])
  return [value, change]
}
async function request(path, payload) {
  let response
  try {
    response = await apiFetch(path, payload)
  } catch { throw Error('Connection lost. Check your connection and try again.') }
  const data = await response.json()
  if (!response.ok) throw Error(data.error || 'Please try again.')
  return data
}
function Logo() {
  return <a className="brand" href="./"><img src="/tadka.svg" alt=""/>Tadka</a>
}
function Stepper({value, set, lock=false}) {
  return <div className="stepper">
    <button aria-label="Fewer people" disabled={value === 1 || lock} onClick={() => set(value - 1)}><Minus size={17}/></button>
    <strong aria-live="polite">{serving(value)}</strong>
    <button aria-label="More people" disabled={value === maxPeople} onClick={() => set(value + 1)}><Plus size={17}/></button>
  </div>
}
function Save({dish, saved, toggle}) {
  const on = saved.includes(dish.id)
  return <button className={'save icon ' + (on ? 'liked' : '')} onClick={() => toggle(dish.id)} aria-label={(on ? 'Unsave ' : 'Save ') + dish.name} aria-pressed={on}><Heart size={19} fill={on ? 'currentColor' : 'none'}/></button>
}
function Card({dish, people, open, saved, toggle}) {
  return <article className="card">
    <div className="photo"><img src={picture(dish.id)} alt={dish.name}/>
      <Save {...{dish, saved, toggle}}/>
      <span className="time"><Clock3 size={14}/>{dish.time} min</span>
    </div>
    <div className="cardbody">
      <h3><span className="veg" title="Vegetarian"/><button className="stretched" onClick={() => open(dish)}>{dish.name}</button></h3>
      <div className="meta">{dish.fresh.length + dish.pantry.length} ingredients <b>·</b> {dish.skill}</div>
      <div className="row price"><div><strong>{money(getKit({id:dish.id, people}).price)}</strong> <small>for {people}</small></div>
        <button className="add" onClick={() => open(dish)} aria-label={'Add ' + dish.name}>Add <Plus size={17}/></button>
      </div>
    </div>
  </article>
}
function Drawer({title, back, close, children}) {
  const ref = useRef(null)
  useEffect(() => {
    const el = ref.current
    el.showModal()
    document.body.style.overflow = 'hidden'
    return () => { el.close(); document.body.style.overflow = '' }
  }, [])
  return <dialog ref={ref} aria-labelledby="drawer-title" onCancel={event => {event.preventDefault(); close()}}
    onClick={e => {if (e.target === ref.current && e.clientX < ref.current.getBoundingClientRect().left) close()}}>
    <div className="drawer">
      <div className="drawer-head">
        {back && <button className="icon" aria-label="Go back" onClick={back}><ArrowLeft/></button>}
        <h2 id="drawer-title">{title}</h2>
        <button className="icon" aria-label="Close" onClick={close}><X/></button>
      </div>
      {children}
    </div>
  </dialog>
}
function Action({children, ...props}) {
  return <div className="action"><button className="primary" {...props}>{children}</button></div>
}
function Empty({icon:Icon, title, body, action, label = 'Explore kits'}) {
  return <div className="empty"><Icon/><h3>{title}</h3><p>{body}</p><button className="dark" onClick={action}>{label}<ArrowRight size={17}/></button></div>
}
function Dish({item, editing, save, saved, toggle, readOnly = false}) {
  const {id} = item
  const dish = byId.get(id)
  const [people, set] = useState(item.people)
  const [skip, setSkip] = useState(item.skip || [])
  const [stock, setStock] = useState(item.stock || {})
  const [cooking, cook] = useState(false)
  const [recipe, showRecipe] = useState(readOnly)
  const all = quantities(dish, people)
  const kit = previewKit({id, people, skip, stock})
  const savings = getKit({id, people}).price - kit.price
  function select(name) {
    const next={...stock}
    delete next[name]
    setStock(next)
    if(stock[name] && !kit.ingredients.some(i=>i.name===name))return
    setSkip(skip.includes(name) ? skip.filter(s => s !== name) : [...skip, name])
  }
  if(cooking)return <Cook dish={dish} people={people} exit={()=>cook(false)}/>
  const pantry=kit.home.map(i=>skip.includes(i.name)?i.name:i.name+' '+i.amount+' '+i.unit)
  return <>
    <div className="scroll">
      <div className="dish-image"><img src={picture(id)} alt={dish.name}/><Save {...{dish,saved,toggle}}/></div>
      <div className="pad">
        <div className="facts"><span><Clock3/>{dish.time} min</span><span><Flame/>{dish.heat}</span><span><ChefHat/>{dish.skill}</span></div>
        <p>{dish.description}</p>
        {dish.allergens && <p className="tiny"><b>Contains</b> {dish.allergens.toLowerCase()}</p>}
        <div className="row serve"><b>{readOnly ? 'Recipe for ' + serving(people) : 'Cooking for'}</b>{!readOnly && <Stepper value={people} set={set}/>}</div>
        <div className="tabs">
          <button aria-pressed={!recipe} onClick={() => showRecipe(false)}><ListChecks size={18}/>Ingredients ({kit.ingredients.length})</button>
          <button aria-pressed={recipe} onClick={() => showRecipe(true)}><BookOpen size={18}/>Recipe</button>
        </div>
        {recipe ? <>
          <p className="tiny"><b>Equipment</b> {dish.tools}</p>
          {pantry.length > 0 && <p className="notice">From your kitchen — {pantry.join(', ')}</p>}
          <button className="secondary" onClick={()=>cook(true)}><ChefHat size={18}/>Start cook mode</button>
          <ol className="recipe">{dish.steps.map((step,i) => <li key={i}>{step.replace(/\{(\d+)\}/g, (_, n) => n * people)}</li>)}</ol>
        </> : <>
          {!readOnly && <p className="tiny">Have something at home? Uncheck it to leave it out and save. You supply water.</p>}
          {!readOnly && <details className="measure" open={Object.keys(stock).length>0 || undefined}>
            <summary>Have a partial amount?</summary>
            <p className="tiny">Enter what you have for this kit. We’ll pack the difference, priced proportionally to the nearest rupee (₹1 minimum per item).</p>
            <Stock rows={all.map(r=>[r.name,r.unit])} stock={stock} set={setStock} disabled={skip}/>
          </details>}
          {['Main ingredients' ,'Masalas & essentials'].map((group,i) => <section key={group}>
            <h4>{group}</h4>
            {all.slice(i ? dish.fresh.length : 0, i ? undefined : dish.fresh.length).map(({name, amount, unit, price}) => {
              const packed=kit.ingredients.find(i=>i.name===name)
              const selected = !!packed
              return <label className={'ingredient ' + (selected ? '' : 'skipped')} key={name}>
                {!readOnly && <input type="checkbox" checked={selected} disabled={selected && kit.ingredients.length === 1} onChange={() => select(name)}/>}
                <span>{name}{stock[name]>0&&<small className="using">{kit.home.find(i=>i.name===name).amount} {unit} at home</small>}</span><b>{packed?.amount??amount} {unit}</b>
                <small>{readOnly ? selected ? 'In kit' : 'At home' : money(packed?.price??price)}</small>
              </label>
            })}
          </section>)}
          <p className="tiny"><b>Spice blend</b> {dish.blend}</p>
          <p className="tiny">Includes {money(kitFee)} per kit for portioning and packing. Add salt and chilli to taste.</p>
        </>}
        <details><summary>How we estimate portions</summary><p className="tiny">{dish.note} These are our serving estimates. <a href={source(dish)} target="_blank" rel="noreferrer">Swasthi’s recipe <ExternalLink size={12}/></a></p></details>
      </div>
    </div>
    {!readOnly && <Action disabled={!kit.ingredients.length} onClick={() => save({id,people,skip,stock})}>{!kit.ingredients.length?'Everything is at home':<><span>{editing ? 'Update kit' : 'Add to cart'}{savings > 0 && <small> · Save {money(savings)}</small>}</span><span>{money(kit.price)} <ShoppingBag size={18}/></span></>}</Action>}
  </>
}
function Filters({filters, apply}) {
  const [draft, set] = useState(filters)
  const choices = (name, options) => <div className="choices">{options.map(value => <button key={value} className="pill" aria-pressed={draft[name] === value} onClick={() => set({...draft,[name]:value})}>{value}</button>)}</div>
  return <>
    <div className="pad scroll">
      <h3>Sort by</h3>{choices('sort',['Recommended','Price low to high','Quickest first'])}
      <h3>Spice level</h3>{choices('heat',['Any','Mild','Medium','Spicy'])}
      <h3>More options</h3>
      {[['easy','Easy recipes only'],['budget','Under ₹100 per person']].map(([key,label]) => <label className="ingredient" key={key}>
        <input type="checkbox" checked={draft[key]} onChange={() => set({...draft,[key]:!draft[key]})}/>{label}
      </label>)}
      <button className="link reset" onClick={() => set(defaults)}><RotateCcw size={16}/> Reset filters</button>
    </div>
    <Action onClick={() => apply(draft)}>Apply filters <ArrowRight/></Action>
  </>
}
function Bill({bill}) {
  return <div className="bill">
    <div className="row"><span>Kits including packing</span>{money(bill.subtotal)}</div>
    <div className="row"><span>Delivery</span>{bill.delivery ? money(bill.delivery) : 'Free'}</div>
    <div className="row total"><strong>Total</strong><strong>{money(bill.total)}</strong></div>
  </div>
}
function Cart({cart, change, edit, checkout, close, list}) {
  if (!cart.length) return <Empty icon={ShoppingBag} title="Your cart is empty" body="Pick a dish and choose how many people to cook for." action={close}/>
  const bill = quote(cart)
  return <>
    <div className="pad scroll">
      <div className="notice"><Truck size={20}/>{bill.delivery ? 'Add ' + money(499-bill.subtotal) + ' more for free delivery' : 'Your delivery is free'}</div>
      {bill.kits.map((kit,i) => <div key={i} className="cart-item">
        <img src={picture(kit.id)} alt=""/>
        <div><div className="row"><h3>{kit.name}</h3><b>{money(kit.price)}</b></div>
        <p className="tiny">{kit.ingredients.length} ingredients {kit.home.length > 0 && '· ' + kit.home.length + ' from home'}</p>
        <button className="link" onClick={() => edit(i)}>Edit ingredients</button></div>
        <div className="row">
          <Stepper value={kit.people} lock={kit.people>1 && !previewKit({...cart[i],people:kit.people-1}).ingredients.length} set={people => change(cart.map((k,j) => j === i ? {...k,people} : k))}/>
          <button className="icon" aria-label={'Remove ' + kit.name} onClick={() => change(cart.filter((_,j) => i !== j))}><Trash2 size={19}/></button>
        </div>
      </div>)}
      <button className="link reset" onClick={close}><Plus size={18}/> Add another kit</button>
      <button className="secondary" onClick={list}><ListChecks size={18}/>Shopping list & cooking</button>
      <ShareMenu key={JSON.stringify(cart)} items={cart}/>
      <Bill bill={bill}/>
    </div>
    <Action onClick={checkout}>Checkout <span>{money(bill.total)}<ArrowRight size={19}/></span></Action>
  </>
}
function Checkout({cart, area, setArea, place, pending, error, tryOrder}) {
  const [config,receive]=useState(null)
  const [unavailable,warn]=useState(false)
  useEffect(()=>{request('config').then(receive).catch(()=>warn(true))},[])
  const [method,setMethod]=useState('cod')
  const test=config?.mode==='test'
  if(!config)return <div className="pad">{unavailable?'Could not load checkout. Reopen the cart and try again.':'Checking store availability…'}</div>
  const bill = quote(cart)
  return <>
    <form className="pad scroll" id="checkout" autoComplete="off" onSubmit={event => {event.preventDefault(); place(Object.fromEntries(new FormData(event.target)),method,config.mode)}}>
      <div className="notice">{test?'Test checkout. Use the sample details. No real charges or deliveries.':'Live order. Tadka will receive your address and phone number for fulfilment.'}</div>
      {test&&<button type="button" className="secondary" onClick={tryOrder}>Simulate UPI or cash with a test user</button>}
      <h3>Delivery details</h3>
      <label>Full name<input name="name" placeholder="Your name" required minLength={2} maxLength={70} defaultValue={test?'Demo Cook':''}/></label>
      <label>Mobile number<input name="phone" defaultValue={test?'9000000000':''} type="tel" inputMode="numeric" placeholder="10-digit mobile number" required pattern="[6-9][0-9]{9}" maxLength={10} title="Enter a 10-digit Indian mobile number starting with 6, 7, 8 or 9"/></label>
      <label>Flat, building and street<input name="street" defaultValue={test?'Flat 201, Sample Apartments':''} required placeholder="Flat 201, 12th Main Road" minLength={6} maxLength={180}/></label>
      <label>Area in Bengaluru<select name="area" value={area} onChange={e => setArea(e.target.value)}>{Object.entries(areas).map(([name,pin]) => <option key={name} value={name}>{name} · {pin}</option>)}</select></label>
      <h3>Payment</h3>
      <div className="pay-options">
        <label><input type="radio" name="payment" value="cod" checked={method==='cod'} onChange={()=>setMethod('cod')}/>Cash on delivery</label>
        <label><input type="radio" name="payment" value="razorpay" disabled={!config.razorpay} checked={method==='razorpay'} onChange={()=>setMethod('razorpay')}/>
          <span>UPI via Razorpay<small>{config.razorpay?(test?'Razorpay test checkout only':'Select UPI on the secure payment page'):'Waiting for merchant setup'}</small></span>
        </label>
      </div>
      <h3>Order summary</h3>
      {bill.kits.map((k,i) => <div className="row tiny" key={i}><span>{k.name} · {serving(k.people)}</span>{money(k.price)}</div>)}
      <Bill bill={bill}/>
    </form>
    {error && <div className="error" role="alert">{error}</div>}
    <Action form="checkout" disabled={pending}>{pending ? 'Placing order…' : method==='razorpay'?(test?'Test payment':'Pay online'):test?'Place demo order':'Place order'} <span>{money(bill.total)} <ArrowRight size={19}/></span></Action>
  </>
}
function Help() {
  return <div className="pad scroll help">
    {[[UsersRound, 'Choose a dish and headcount', 'Pick a kit for 1–8 people. Each kit in your cart can have a different serving size.'],
      [Package,'Check your ingredients','We portion the vegetables, spices, salt and cooking fat. Uncheck anything you already have to reduce the price. You provide water and cookware.'],
      [Truck, 'Review your delivery','Each kit includes ₹15 for packing. Delivery is ₹29, or free from ₹499. Checkout shows whether the shop is taking real orders or testing.'],
      [ChefHat, 'Cook along','Open the Recipe tab for instructions scaled to your portions. You can also find your recipes in Orders.']].map(([Icon,title,body]) => <div key={title}><Icon/><div><h3>{title}</h3><p>{body}</p></div></div>)}
    <p className="tiny">Portions are estimates adapted from published recipes. See each kit for its source and ingredient weights. Photos illustrate the finished dishes.</p>
  </div>
}
function Orders({orders, go, close, error, retry}) {
  if (error) return <Empty icon={ReceiptText} title="Couldn’t load orders" body={error} label="Try again" action={retry}/>
  if (!orders) return <p className="pad">Loading orders…</p>
  if (!orders.length) return <Empty icon={ReceiptText} title="No orders yet" body="Place an order to see your kits and cooking instructions here." action={close}/>
  return <div className="scroll pad"><p className="tiny">Guest orders are available in the browser where you placed them.</p>
    {orders.map(order => <button className="order row" key={order.id} onClick={() => go(order)}>
      <img src={picture(order.kits[0].id)} alt=""/><span><b>{order.kits.map(k => k.name).join(', ')}</b><small>{simulated(order)?'Simulation · ':order.mode==='test'?'Test · ':''}{order.status} · {money(order.total)}</small><small>{new Date(order.created).toLocaleString('en-IN')}</small></span>
      <ChevronRight size={18}/></button>)}</div>
}
function Tracking({order, recipe, cancel, pending, error, confirmed, payment, run, again, config}) {
  const [ask, setAsk] = useState(false)
  const stage = stages.indexOf(order.status)
  return <div className="scroll pad">
    <div className="success"><PackageCheck size={38}/><h2>{confirmed && stage === 0 ? 'Your kit order is in!' : order.status}</h2><p>{order.mode==='test'?'Test order':'Order'} #{order.id}</p></div>
    {order.mode==='test'&&<div className="notice">Test only. No money will be collected or kits dispatched.</div>}
    {simulated(order)&&<Simulation order={order} run={run} busy={pending} again={again} enabled={config?.mode==='test'}/>}
    {!simulated(order)&&order.status==='Awaiting payment'&&<div className="payment-controls">
      <p>We’ll confirm your order once Razorpay verifies payment. If you already paid, check the status before retrying.</p>
      <button className="dark" disabled={pending} onClick={()=>payment(order,'pay')}>Continue to Razorpay · {money(order.total)}</button>
      <button className="secondary" disabled={pending} onClick={()=>payment(order,'check')}>Check payment</button>
    </div>}
    {stage >= 0 && <ol className="track">{stages.map((s,i) => <li key={s} className={i <= stage ? 'done' : ''}><span>{i <= stage && <Check size={13}/>}</span>{s}</li>)}</ol>}
    <h3>Your kits & recipes</h3>
    {order.kits.map((kit,i) => <button className="order row" key={i} onClick={() => recipe(kit)}>
      <img src={picture(kit.id)} alt=""/><span><b>{kit.name}</b><small>{serving(kit.people)} · {money(kit.price)}</small><small>View cooking steps</small></span><ChevronRight size={18}/></button>)}
    <p>{order.customer.name} · {order.customer.phone}<br/>{order.customer.street}, {order.customer.area}, Bengaluru {order.customer.pin}</p>
    <p>{simulated(order)?simLabel(order):order.payment.method==='cod'?'Cash on delivery':order.payment.paidAt?'Payment verified by Razorpay':'Razorpay · unpaid'}</p><Bill bill={order}/>
    {stage === 0 && order.payment.method==='cod' && <button className="link reset" disabled={pending} onClick={() => ask ? cancel(order.id) : setAsk(true)}>{ask ? 'Confirm cancellation' : 'Cancel order'}</button>}
    {error && <p role="alert" className="error">{error}</p>}
  </div>
}

function App() {
  const [area, setArea] = useLocal('area','Koramangala')
  const [people, setPeople] = useLocal('people',2)
  const [saved, setSaved] = useLocal('saved',[])
  const [cart, setCart] = useLocal('cart',[])
  const [shared,setShared]=useState(()=>sharedPlan(location.hash))
  const [panel, setPanel] = useState(shared?'shared':location.pathname==='/simulate'?'simulate':'')
  useEffect(()=>{
    function receive() {
      const incoming=sharedPlan(location.hash)
      if(incoming){setShared(incoming);setPanel('shared')}
    }
    window.addEventListener('hashchange',receive)
    return ()=>window.removeEventListener('hashchange',receive)
  },[])
  const [query, search] = useState('')
  const [group, choose] = useState('All kits')
  const [filters, setFilters] = useState(defaults)
  const [onlySaved, setOnlySaved] = useState(false)
  const [item, setItem] = useState(null)
  const [index, editIndex] = useState(-1)
  const [config, configure]=useState(null)
  const [orders, setOrders] = useState(null)
  const [current, setCurrent] = useState(null)
  const [confirmed, confirm] = useState(false)
  const [error, fail] = useState('')
  const [pending, setPending] = useState(false)
  const [requestKey, newKey] = useState(keyForOrder)
  const field = useRef(null)
  const catalogue = useRef(null)
  const editing = index !== -1
  function change(items) {setCart(items); newKey(keyForOrder())}
  function show(name) {
    if(pending)return
    if(panel==='shared'||location.pathname==='/simulate')history.replaceState(null,'','/'+location.search)
    fail('');setPanel(name)
  }
  const close = () => show('')
  const toggle = id => setSaved(saved.includes(id) ? saved.filter(i => i !== id) : [...saved, id])
  function reset() {setFilters(defaults); search(''); choose('All kits'); setOnlySaved(false)}
  function open(dish) {
    setItem({id:dish.id, people})
    editIndex(-1)
    show('dish')
  }
  function save(kit) {
    if (!editing && cart.length >= maxKits) return show('full')
    change(editing ? cart.map((k,i) => i === index ? kit : k) : [...cart,kit])
    show('cart')
  }
  function track(order, success = false) {setCurrent(order); confirm(success); show('track')}
  async function payment(order,action,quiet=false) {
    if(!quiet){setPending(true);fail('')}
    try{
      const result=await request('payment',{id:order.id,action})
      setCurrent(prev=>prev?.id===result.id?result:prev)
      if(action==='pay'&&result.status==='Awaiting payment'&&result.payment.url)location.assign(result.payment.url)
      if(action==='check'&&!quiet)fail(result.status==='Awaiting payment'?'Payment is still pending. Please check again shortly.':'')
    }catch(e){if(!quiet)fail(e.message)}
    finally{if(!quiet)setPending(false)}
  }
  async function simulate(action){
    if(pending)return false
    setPending(true);fail('')
    try{
      const result=await request('simulate',{id:current.id,revision:current.payment.events.length,action})
      setCurrent(result);confirm(false)
      return true
    }catch(e){fail(e.message);return false}
    finally{setPending(false)}
  }
  async function place(customer,method,mode,practice) {
    if (pending) return
    setPending(true); fail('')
    try {
      const items=practice?.items||cart
      const order = await request('orders',{cart:items,customer,method,mode,profile:practice?.profile,total:quote(items).total,request:requestKey})
      setOrders([order,...(orders || [])])
      if(practice)newKey(keyForOrder())
      else change([])
      track(order,true)
      if(!simulated(order)&&order.status==='Awaiting payment')await payment(order,'pay')
    } catch (err) {fail(err.message)} finally { setPending(false) }
  }
  async function cancel(id) {
    setPending(true)
    try {
      const list = await request('cancel',{id})
      setOrders(list); setCurrent(list.find(o => o.id === id))
      fail('')
    } catch (err) {fail(err.message)} finally { setPending(false) }
  }
  function loadOrders() {
    fail('')
    request('orders').then(setOrders).catch(err => fail(err.message))
  }
  useEffect(() => {
    request('config').then(configure).catch(()=>{})
    const id=location.pathname.split('/pay/')[1]
    if(id)history.replaceState(null,'','/')
    request('orders').then(list=>{
      setOrders(list)
      if(!id)return
      const order=list.find(o=>o.id===id)
      if(!order){setPanel('orders');return}
      track(order)
      if(!simulated(order)&&order.status==='Awaiting payment')payment(order,'check')
    }).catch(()=>{})
  }, [])
  useEffect(() => {
    if (panel === 'orders') loadOrders()
    if (panel !== 'track') return
    if(simulated(current)&&['Expired','Cancelled','Refunded','Delivered'].includes(current.status))return
    if(!simulated(current)&&current.status==='Awaiting payment') {
      const verify=setInterval(()=>{if(!document.hidden)payment(current,'check',true)},15000)
      return ()=>clearInterval(verify)
    }
    const poll = setInterval(() => request('orders').then(list => {
      const data = list.find(o => o.id === current.id)
      if (data) setCurrent(prev=>prev?.id!==data.id||(prev.updated||0)>(data.updated||0)?prev:data)
    }).catch(() => fail('Could not refresh status. Reopen Orders to retry.')),5000)
    return () => clearInterval(poll)
  },[panel,current?.status])
  useEffect(() => {
    function onKey(e) {
      if (e.key === '/' && !panel && e.target !== field.current) {e.preventDefault(); field.current.focus()}
    }
    window.addEventListener('keydown',onKey)
    return () => window.removeEventListener('keydown',onKey)
  },[panel])
  const price = dish => getKit({id:dish.id,people}).price
  const term = query.trim().toLowerCase().replace('kadai','kadhai')
  const filtered = menu.filter(dish => {
    const words = [dish.name, dish.category, dish.description, ...dish.fresh.map(i => i[0]), ...dish.pantry.map(i => i[0])].join(' ').toLowerCase()
    return (!onlySaved || saved.includes(dish.id)) && term.split(/\s+/).every(word => words.includes(word))
      && (group === 'All kits' || dish.category === group || dish.tags?.includes(group) || (group === 'Under 30 min' && dish.time < 30))
      && (filters.heat === 'Any' || dish.heat === filters.heat) && (!filters.easy || dish.skill === 'Easy')
      && (!filters.budget || price(dish) < people * 100)
  })
  if (filters.sort === 'Price low to high') filtered.sort((a,b) => price(a) - price(b))
  if (filters.sort === 'Quickest first') filtered.sort((a,b) => a.time - b.time)
  const count = Object.keys(defaults).filter(k => filters[k] !== defaults[k]).length
  const panels = {
    simulate: ['Order simulator'], shared: ['Shared kits'], plan: ['Tadka AI'], list: ['Shopping list','cart'], cook: [byId.get(item?.id)?.name,'list'], area: ['Delivery area'], help: ['How it works'], filters: ['Filters & sorting'], dish: [byId.get(item?.id)?.name, editing && 'cart'],
    full: ['Cart limit'], cart: ['Your cart'], checkout: ['Checkout','cart'], orders: ['Your orders'], track: ['Order details','orders'],
    recipe: [byId.get(item?.id)?.name, 'track']
  }
  return <>
    <header>
      <nav className="container">
        <Logo/>
        <button className="location" onClick={() => show('area')}><MapPin size={21}/><span>{area}<span>, Bengaluru</span></span><small>{areas[area]}</small><ChevronDown size={16}/></button>
        <div className="search"><Search size={20}/><input ref={field} type="search" placeholder="Search for a dish or ingredient" aria-label="Search for a dish or ingredient" value={query}
          onKeyDown={e => {if (e.key === 'Enter') {e.target.blur(); catalogue.current.scrollIntoView()}}} onChange={e => search(e.target.value)}/>
          {query ? <button aria-label="Clear search" onClick={() => search('')}><X size={18}/></button> : <kbd>/</kbd>}
        </div>
        <div className="actions">
          <button title="Saved kits" aria-label="Saved kits" aria-pressed={onlySaved} className="icon" onClick={() => {reset();setOnlySaved(!onlySaved)}}><Heart fill={onlySaved ? 'currentColor' : 'none'}/></button>
          <button title="Your orders" aria-label="Your orders" className="icon" onClick={() => show('orders')}><ReceiptText/></button>
          <button className="cart" aria-label={'Cart, ' + cart.length + ' kits'} onClick={() => show('cart')}><ShoppingBag size={19}/><span>Cart</span><b>{cart.length}</b></button>
        </div>
      </nav>
    </header>
    <main className="container">
      {!term && !onlySaved && <section className="hero">
        <div className="hero-photo"></div>
        <div className="intro">
          <h1>Cook fresh.<br/><em>Waste less.<svg viewBox="0 0 150 11" preserveAspectRatio="none" aria-hidden="true"><path d="M2 9Q65 -5 148 5Q77 2 2 9" /></svg></em></h1>
          <p>Choose your servings. Get the exact ingredients and masalas you need.</p>
          <button className="dark plan-btn" onClick={() => show('plan')}><Sparkles size={18}/>Plan with AI</button>
        </div>
      </section>}
      <section className="catalogue" ref={catalogue}>
        <div className="row headline">
          <h2>{onlySaved ? 'Saved kits' : term ? 'Search results' : 'Explore meal kits'}</h2>
          <div className="servings"><span><UsersRound size={19}/>Cooking for</span><Stepper value={people} set={setPeople}/></div>
        </div>
        <div className="categories">
          <div className="group">
            {groups.map(([label, Icon]) => <button key={label} className="pill" aria-pressed={group === label} onClick={e => {choose(label); e.currentTarget.scrollIntoView({block:'nearest', inline:'nearest'})}}><Icon size={17}/>{label}</button>)}
          </div>
          <button className={'pill filter ' + (count ? 'active' : '')} onClick={() => show('filters')} aria-label="Filters"><SlidersHorizontal size={17}/><span>Filters</span>{count || ''}</button>
        </div>
        {(term || onlySaved || count > 0) && <div className="row summary"><span>{filtered.length} {filtered.length === 1 ? 'kit' : 'kits'}{term && ' matching “' + query + '”'}</span><button className="link" onClick={reset}>Clear all</button></div>}
        {filtered.length ? <div className="grid">
          {filtered.map(dish => <Card key={dish.id} {...{dish, people, open, saved, toggle}}/>)}
        </div> : <Empty icon={onlySaved ? Heart : Search} title={onlySaved && !saved.length ? 'No saved kits yet' : 'No matching kits'} body={onlySaved && !saved.length ? 'Tap the heart on a kit to save it here.' : 'Try another dish or clear your filters.'} action={reset} label="Show all kits"/>}
      </section>
    </main>
    <footer className="container row"><Logo/><span><Leaf size={16}/>Vegetarian meal kits · Bengaluru{config?.mode==='test'?' · Test mode':''}</span><button className="link" onClick={()=>show('help')}>How it works</button> {config?.mode==='test'&&<button className="link" onClick={()=>show('simulate')}>Simulate order</button>}<a className="link" href="/admin">Admin</a></footer>
    {cart.length > 0 && <button className="mobilecart primary" onClick={() => show('cart')}><span><ShoppingBag size={18}/>{cart.length} {cart.length === 1 ? 'kit' : 'kits'} · {money(quote(cart).subtotal)}</span><span>View cart <ArrowRight size={17}/></span></button>}
    {panel && <Drawer key={panel} title={panels[panel][0]} back={panels[panel][1] && (() => show(panels[panel][1]))} close={close}>
      {panel === 'help' && <Help/>}
      {panel === 'area' && <div className="pad scroll"><p>Choose a Bengaluru neighbourhood for your demo delivery.</p>
        {Object.entries(areas).map(([name,pin]) => <button key={name} className="row area" onClick={() => {setArea(name); close()}}><MapPin size={19}/>{name} · {pin}{area === name && <Check size={19}/>}</button>)}
      </div>}
      {panel === 'filters' && <Filters filters={filters} apply={f => {setFilters(f);close()}}/>}
      {panel === 'full' && <Empty icon={ShoppingBag} title="Your cart has 20 kits" body="Remove a kit to make room for another." label="View cart" action={() => show('cart')}/>}
      {panel === 'dish' && <Dish {...{item, editing, save, saved, toggle}}/>}
      {panel === 'shared' && <Shared plan={shared} cart={cart} close={close} add={items=>{change([...cart,...items]);show('cart')}}/>}
      {panel === 'plan' && <Planner {...{people,saved,cart}} add={items=>{change([...cart,...items]);show('cart')}}/>}
      {panel === 'list' && <List cart={cart} edit={i=>{setItem(cart[i]);show('cook')}}/>}
      {panel === 'cook' && <Dish {...{item,saved,toggle}} readOnly/>}
      {panel === 'cart' && <Cart list={()=>show('list')} {...{cart, change, close}} edit={i => {editIndex(i); setItem(cart[i]); show('dish')}} checkout={() => show('checkout')}/>}
      {panel === 'simulate' && <TryOrder {...{cart,config,place,error,pending}}/>}
      {panel === 'checkout' && <Checkout tryOrder={()=>show('simulate')} {...{cart, area, setArea, place, pending, error}}/>}
      {panel === 'orders' && <Orders {...{orders, close, error}} go={track} retry={loadOrders}/>}
      {panel === 'track' && <Tracking order={current} run={simulate} again={()=>show('simulate')} config={config} {...{cancel, pending, error, confirmed, payment}} recipe={kit => {setItem(kit); show('recipe')}}/>}
      {panel === 'recipe' && <Dish {...{item, saved, toggle}} readOnly/>}
    </Drawer>}
  </>
}

const kitchen = ['/kitchen','/admin'].includes(location.pathname)
createRoot(document.getElementById('root')).render(kitchen ? <Kitchen/> : <App/>)
