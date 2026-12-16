import React, {useState,useEffect,useRef} from 'react'
import {Sparkles,Clock3,Shuffle,Check,ShoppingBag,Plus,X,Link2,Volume2,Pause,Play,RotateCcw,Timer,Copy,Share2,ChefHat,SlidersHorizontal,Leaf} from 'lucide-react'
import {byId,quantities,quote,maxKits} from './menu'
import {planHash,ingredients,validAmount,interpret,plans,groceries} from './planner'
import './studio.css'

const portion=({name,amount,unit})=>name+' · '+amount+' '+unit
const path=id=>'/images/'+id+'.webp'
const ideas=['Pav Bhaji for one, I have 10 g butter','3 meals for two under ₹500','Crispy South Indian breakfast','Spicy rice in 30 min']
export function Stock({rows=ingredients,stock,set,disabled=[]}) {
  const available=rows.filter(([name])=>!disabled.includes(name))
  const [choice,choose]=useState('')
  const [value,enter]=useState('')
  const [name,unit]=available.find(([n])=>n===choice)||available[0]||[]
  const valid=validAmount(Number(value),unit)
  function remove(n) {const next={...stock};delete next[n];set(next)}
  return <div className="stock">
    <div className="chips">{Object.entries(stock).map(([n,v])=><button key={n} onClick={()=>remove(n)} aria-label={'Remove '+n+' from pantry'}>{n} · {v} {rows.find(([k])=>k===n)?.[1]} <X size={15}/></button>)}</div>
    {name && <div className="inputs">
      <select aria-label="Pantry ingredient" value={name} onChange={e=>{choose(e.target.value);enter('')}}>{available.map(([n])=><option key={n}>{n}</option>)}</select>
      <label><input aria-label={'Available '+unit} inputMode={unit==='pc'?'numeric':'decimal'} placeholder="0" value={value} onChange={e=>enter(e.target.value)}/>{unit}</label>
      <button className="dark" aria-label="Apply pantry amount" disabled={!valid} onClick={()=>{set({...stock,[name]:Number(value)});enter('')}}>{stock[name]?<Check size={19}/>:<Plus size={19}/>}</button>
    </div>}
    {value&&!valid&&<small role="alert">Use a positive {unit==='pc'?'whole number':'amount with up to two decimals'} up to 100000.</small>}
  </div>
}
export function Planner({people,saved,cart,add}) {
  const [text,write]=useState('')
  const [prefs,update]=useState({people,count:1,budget:'',minutes:'',stock:{}})
  const [options,setOptions]=useState(null)
  const [index,pick]=useState(0)
  const [error,fail]=useState('')
  const scroll=useRef()
  const change=(key,val)=>{update({...prefs,[key]:val});fail('')}
  function run(query) {
    if(/\b(allerg\w*|without|vegan|avoid|exclude|no|jain|gluten|nut.free|dairy.free)\b/i.test(query))
      return fail('I can’t check dietary restrictions. Review ingredients and allergen notes with the kitchen. Try a request based on taste, time or price.')
    const p=interpret(query,prefs)
    if(p.people<1||p.people>8||p.count<1||p.count>5) return fail('Choose 1–8 diners and 1–5 meals.')
    if(p.unknown.length) return fail('I couldn’t measure “'+p.unknown.join(', ')+'”. Use amounts like 10 g butter or add them below.')
    if([p.minutes,p.budget].some(v=>v && (!Number.isInteger(+v)||+v<1))) return fail('Enter positive whole numbers for time and budget.')
    const found=plans(p,saved)
    update(p);write(p.taste.trim().replace(/[,;]$/,''))
    if(!found.length) return fail('No combination fits. Try fewer meals, a higher budget or more time per dish.')
    fail('');setOptions(found);pick(0);scroll.current.scrollTop=0
  }
  const plan=options?.[index]
  if(plan) {
    const {items,bill}=plan
    const savings=quote(items.map(({id,people})=>({id,people}))).subtotal-bill.subtotal
    const full=cart.length+items.length>maxKits
    return <>
      <div ref={scroll} className="scroll pad studio">
        <div className="row"><span className="eyebrow"><Sparkles size={17}/>Your menu</span><button className="link" onClick={()=>{setOptions(null);scroll.current.scrollTop=0}}><SlidersHorizontal size={16}/>Edit request</button></div>
        <h2>{prefs.count===1?'One meal':prefs.count+' meals'} for {prefs.people}</h2>
        <p className="tiny">₹{bill.total} including ₹{bill.delivery} delivery{prefs.budget?' · ₹'+(prefs.budget-bill.total)+' left in budget':''}{prefs.minutes?' · Up to '+prefs.minutes+' min each':''}</p>
        <section aria-live="polite">
          {bill.kits.map(k=>{
            const d=byId.get(k.id)
            return <div className="pick" key={k.id}>
              <img src={path(k.id)} alt=""/>
              <div><div className="row"><h3>{k.name}</h3><b>₹{k.price}</b></div>
              <small><Clock3 size={14}/>{d.time} min · {d.heat} · {d.skill}</small>
              </div>
              {k.home.length>0&&<div className="using split">{k.home.map(i=>{
                const buy=k.ingredients.find(r=>r.name===i.name)?.amount||0
                return <div key={i.name}><b>{i.name}</b><span>{i.amount} {i.unit} at home · {buy?'Buy '+buy+' '+i.unit:'Fully covered'}</span></div>
              })}</div>}
              <details><summary>{k.ingredients.length} items to buy</summary>
                <p>{d.description}</p>{d.allergens&&<p>Contains {d.allergens.toLowerCase()}</p>}
                {k.ingredients.map(i=><div className="row" key={i.name}>{i.name}<b>{i.amount} {i.unit}</b></div>)}
              </details>
            </div>
          })}
        </section>
        {savings>0&&<p className="using"><Leaf size={16}/> Your ingredients cut ₹{savings} from the kit price.</p>}
        {options.length>1&&<button className="secondary" onClick={()=>pick((index+1)%options.length)}><Shuffle size={18}/>Another option · {index+1}/{options.length}</button>}
        <ShareMenu key={index} items={items}/>
        <p className="tiny">Ranked from eight kits by taste, favourites and pantry. Check ingredients and allergens before cooking. {cart.length?'These are extra kits. Existing cart items and their pantry amounts are separate. Delivery updates at checkout.':''}</p>
        {full&&<p role="alert">Your cart can hold up to {maxKits} kits. Remove some before adding this menu.</p>}
      </div>
      <div className="action"><button className="primary" disabled={full} onClick={()=>add(items)}><span><ShoppingBag size={19}/>Add {items.length===1?'kit':'plan'} to cart</span>₹{bill.subtotal}</button></div>
    </>
  }
  return <>
    <div className="scroll pad studio" ref={scroll}>
      <div className="prompt">
        <span className="eyebrow"><Sparkles size={18}/>On-device AI</span>
        <h2>What sounds good?</h2>
        <textarea aria-label="Meal request" placeholder="Try “Paneer curry for two. I have 60 g paneer.”" rows={3} maxLength={280} value={text} onChange={e=>{write(e.target.value);fail('')}}/>
        <div className="chips">{ideas.map(q=><button key={q} onClick={()=>{write(q);run(q)}}>{q}</button>)}</div>
      </div>
      <div className="limits">
        {['people','count','budget','minutes'].map((key,i)=><label key={key}>{['People','Meals','Total budget (₹)','Minutes per dish'][i]}
          {i<2?<select value={prefs[key]} onChange={e=>change(key,+e.target.value)}>{Array.from({length:i?5:8},(_,j)=><option key={j}>{j+1}</option>)}</select>:
          <input type="number" min="1" placeholder="Any" value={prefs[key]} onChange={e=>change(key,e.target.value)}/>}
        </label>)}
      </div>
      <h3>Already in your kitchen?</h3>
      <p className="tiny">Add amounts once for the whole plan. We’ll split them across meals.</p>
      <Stock stock={prefs.stock} set={v=>change('stock',v)}/>
      <p className="tiny">Numbers in your request override the controls. A small classifier ranks our eight dishes by taste and favourites. Your request stays in this browser. Always verify allergens.</p>
    </div>
    {error&&<div className="error" role="alert">{error}</div>}
    <div className="action"><button className="primary" onClick={()=>run(text)}><Sparkles size={20}/>Build my menu</button></div>
  </>
}

export function List({cart,edit}) {
  const {kits}=quote(cart)
  const rows=groceries(kits),home=groceries(kits,'home')
  const [done,mark]=useState(()=>{
    try {const stored=JSON.parse(localStorage.getItem('tadka-list'));return stored?.cart===JSON.stringify(cart)?stored.done:[]} catch{return []}
  })
  useEffect(()=>{try {localStorage.setItem('tadka-list',JSON.stringify({cart:JSON.stringify(cart),done}))}catch{}},[cart,done])
  const [status,set]=useState('')
  const text=['Tadka · '+kits.map(k=>k.name+' × '+k.people).join(', '),'To buy',...rows.map(i=>(done.includes(i.name)?'✓ ':'□ ')+portion(i)),...(home.length?['At home',...home.map(portion)]:[])].join('\n')
  async function share(copy) {
    try {
      if(!copy && navigator.share) await navigator.share({title:'Tadka shopping list',text})
      else {await navigator.clipboard.writeText(text);set('List copied')}
    }catch(e){if(e.name!=='AbortError')set('manual')}
  }
  return <div className="scroll pad studio">
    <span className="eyebrow"><ShoppingBag size={18}/>Shop it yourself</span>
    <div className="row"><h2>{done.length} of {rows.length} collected</h2><button className="link" onClick={()=>mark([])}>Reset</button></div>
    <progress value={done.length} max={rows.length}/>
    <div className="row"><button className="secondary" onClick={()=>share(true)}><Copy size={16}/>Copy list</button>
      {navigator.share&&<button className="secondary" onClick={()=>share(false)}><Share2 size={16}/>Share list</button>}
    </div>
    {status==='manual'?<textarea readOnly aria-label="List to copy" value={text} onFocus={e=>e.target.select()}/>:<p role="status">{status}</p>}
    <p className="tiny">Combined across all kits. Tap a dish to see the recipe and start cooking.</p>
    {kits.map((k,i)=><button className="mini" key={i} onClick={()=>edit(i)}><img alt="" src={path(k.id)}/>{k.name} · {k.people}<ChefHat size={18}/></button>)}
    <h4>Buy only these</h4>
    {rows.map(r=><label key={r.name} className={'ingredient '+(done.includes(r.name)?'skipped':'')}><input type="checkbox" checked={done.includes(r.name)} onChange={e=>mark(e.target.checked?[...done,r.name]:done.filter(n=>n!==r.name))}/><span>{r.name}</span><b>{r.amount} {r.unit}</b></label>)}
    {home.length>0&&<><h4>Use from home</h4>{home.map(r=><div key={r.name} className="ingredient"><span>{r.name}</span><b>{r.amount} {r.unit}</b></div>)}</>}
  </div>
}

export function Cook({dish,people,exit}) {
  const [index,step]=useState(0),[end,start]=useState(0),[remaining,tick]=useState(0)
  const [voice,speak]=useState(false)
  const sentence=dish.steps[index].replace(/\{(\d+)\}/g,(_,n)=>n*people)
  const synth=window.speechSynthesis
  const [minutes,setMinutes]=useState(5)
  const [silent,setSilent]=useState(false)
  useEffect(()=>{
    if(!voice||!synth)return
    const line=new SpeechSynthesisUtterance(sentence)
    line.lang='en-IN'
    line.onerror=e=>{if(!['interrupted','canceled'].includes(e.error))setSilent(true)}
    synth.speak(line)
    return ()=>synth.cancel()
  },[voice,sentence])
  useEffect(()=>{
    if(!end)return
    const id=setInterval(()=>{
      const seconds=Math.max(0,Math.ceil((end-Date.now())/1000))
      tick(seconds)
      if(!seconds){start(0);tick(-1);navigator.vibrate?.([180,100,180])}
    },250)
    return ()=>clearInterval(id)
  },[end])
  function timer() {
    if(end)return start(0)
    const seconds=remaining>0?remaining:minutes*60
    tick(seconds);start(Date.now()+seconds*1000)
  }
  return <div className="scroll pad studio">
    <div className="row"><span className="eyebrow">Step {index+1} of {dish.steps.length}</span>
    {synth&&<button className="link" aria-pressed={voice} onClick={()=>speak(!voice)}><Volume2 size={18}/>{voice?'Stop reading':'Read aloud'}</button>}</div>
    {silent&&<p role="alert">Voice playback is unavailable on this device.</p>}
    <progress value={index+1} max={dish.steps.length}/>
    <p className="instruction" aria-live="polite">{sentence}</p>
    <div className="row"><button className="secondary" disabled={!index} onClick={()=>step(index-1)}>Previous</button>
    <button className="dark" onClick={()=>index===dish.steps.length-1?exit():step(index+1)}>{index===dish.steps.length-1?'Finish':'Next step'}</button></div>
    <div className="clock">
      <div className="row"><Timer/>{remaining>0?<b>{Math.floor(remaining/60)}:{String(remaining%60).padStart(2,'0')}</b>:<label><input aria-label="Timer minutes" type="number" value={minutes} min="1" max="180" onChange={e=>setMinutes(e.target.value)}/> min</label>}
      <button className="dark" onClick={timer} disabled={!Number.isInteger(+minutes)||minutes<1||minutes>180}>{end?<Pause size={15}/>:<Play size={15}/>}{end?'Pause':remaining>0?'Resume':'Start'}</button>
      <button aria-label="Reset timer" onClick={()=>{start(0);tick(0)}}><RotateCcw size={18}/></button></div>
      <p className="tiny" role="status">{remaining===-1?'Time’s up!':'Keep cook mode open for the timer.'}</p>
    </div>
    <h4>For {people} {people===1?'person':'people'}</h4>
    {quantities(dish,people).map(i=><div className="ingredient" key={i.name}><span>{i.name}</span><b>{i.amount} {i.unit}</b></div>)}
  </div>
}

export function ShareMenu({items}) {
  const [link,setLink]=useState(''),[copied,confirm]=useState(false)
  async function copy(){
    const url=location.origin+location.pathname+planHash(items)
    setLink(url)
    try {await navigator.clipboard.writeText(url);confirm(true)}catch{}
  }
  return <div className="sharemenu">
    <button className="link" onClick={copy}><Link2 size={17}/>{copied?'Menu link copied':'Copy menu link'}</button>
    {link&&!copied&&<input aria-label="Menu link" readOnly value={link} onFocus={e=>e.target.select()}/>}
    <small>Includes portions and pantry choices only.</small>
  </div>
}

export function Shared({plan,cart,add,close}) {
  if(plan.error)return <div className="pad"><h3>This menu link is invalid or out of date.</h3><button className="link reset" onClick={close}>Explore kits</button></div>
  const full=cart.length+plan.cart.length>maxKits
  return <>
    <div className="pad scroll studio">
      <span className="eyebrow"><ChefHat size={18}/>Shared menu</span>
      <h2>Cook this together</h2>
      <p>Review the portions and what you’ll need at home. Edit any kit in your cart.</p>
      {plan.bill.kits.map((k,i)=><section className="pick" key={i}>
        <img src={path(k.id)} alt=""/>
        <div><h3>{k.name}</h3><p className="tiny">Serves {k.people} · ₹{k.price}</p></div>
        {k.home.length>0&&<div className="using split">Supply at home · {k.home.map(portion).join(', ')}</div>}
        <details><summary>{k.ingredients.length} items in kit</summary>
        {k.ingredients.map(i=><div className="row" key={i.name}>{i.name}<b>{i.amount} {i.unit}</b></div>)}</details>
      </section>)}
      {full&&<p>Adding these kits would exceed the {maxKits}-kit cart limit.</p>}
    </div>
    <div className="action"><button className="primary" disabled={full} onClick={()=>add(plan.cart)}>Add shared menu · ₹{plan.bill.subtotal}</button></div>
  </>
}
