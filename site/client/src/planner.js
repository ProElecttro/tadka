import {menu, quantities, previewKit, quote} from './menu.js'

// Examples for an on-device multiclass classifier. One class per available kit.
// Training is deterministic, local and small enough to run once on first use.
const examples = {
  paneer:'kadai paneer|restaurant style cottage cheese|rich punjabi curry with peppers|paneer ki sabzi|spicy paneer gravy|dhaba paneer capsicum|something with paneer and tomato',
  kofta:'kofta|malai|creamy mild curry|soft dumplings and gravy|rich cashew cream|shaadi wali sabzi|paneer balls|something indulgent and silky',
  pav:'pav bhaji|pao bhaji|pav bhaji chahiye|mumbai street food|chowpatty buttery bread|bhaji with toasted rolls|bombay street snack|butter pav|mashed veggies',
  biryani:'biryani|veg biriyani|dum rice|hyderabadi rice|aromatic basmati|fragrant rice feast|layered rice for a party|special weekend dinner',
  chana:'chhole|chole|chana|spicy chickpeas|protein rich curry|punjabi chana gravy|tangy chana masala|quick north indian curry',
  dosa:'dosa|masala dosai|south indian breakfast|crispy crepes|crunchy potato filling|crispy dosa|south indian snack|batter and potatoes',
  pulao:'tawa pulao|pulav|pulao|spicy rice|quick vegetable rice|bombay fried rice|street style rice|buttery rice dish|tava rice',
  poha:'poha|kanda pohe|light breakfast|quick morning snack|breakfast in a hurry|light and healthy|maharashtrian breakfast|something fast and easy|flattened rice'
}
function features(text) {
  const keys=new Set()
  for (const w of text.toLowerCase().match(/[a-z]{3,}/g)||[]) {
    if (/^(the|for|and|with|want|make|something|people|have|per|under|minutes|need|some|like|person|serves|cook)$/.test(w)) continue
    keys.add(w)
    const padded='^'+w+'$'
    for (let i=0;i<=padded.length-3;i++) keys.add('#'+padded.slice(i,i+3))
  }
  return [...keys]
}
function train() {
  const rows=menu.flatMap((dish,i)=>[dish.name,dish.description,dish.category,...examples[dish.id].split('|')]
    .map(text=>({i,keys:features(text)})))
  const weights=new Map()
  for (const row of rows) for (const key of row.keys) weights.set(key,new Float64Array(menu.length))
  function score(keys) {
    const values=new Float64Array(menu.length)
    const known=keys.filter(k=>weights.has(k))
    for(const k of known) {
      const w=weights.get(k)
      const factor=(k.startsWith('#')?1:2)/Math.sqrt(known.length)
      for(let j=0;j<w.length;j++) values[j]+=w[j]*factor
    }
    return values
  }
  // Stochastic gradient descent on softmax cross-entropy.
  for(let epoch=0;epoch<24;epoch++) for(let n=0;n<rows.length;n++) {
    const {keys,i}=rows[(n+13*epoch)%rows.length]
    const exp=score(keys).map(Math.exp), sum=exp.reduce((a,b)=>a+b,0)
    for(const k of keys) {
      const w=weights.get(k)
      const rate=.34*(k.startsWith('#')?1:2)/Math.sqrt(keys.length)
      for(let j=0;j<w.length;j++) w[j]+=rate*((i===j?1:0)-exp[j]/sum)
    }
  }
  return text=>score(features(text))
}
let model
export function scores(text) {
  model ??= train()
  return model(text)
}

export const ingredients = [...new Map(menu.flatMap(d=>quantities(d,1).map(i=>[i.name,i.unit])))]
  .sort(([a],[b])=>a.localeCompare(b))
const aliases = {aaloo:'Potato',aloo:'Potato',tamatar:'Tomato',pyaz:'Onion',pyaaz:'Onion',makhan:'Butter',oil:'Sunflower oil',rice:'Basmati rice (dry)',pav:'Pav rolls',onions:'Onion',tomatoes:'Tomato',potatoes:'Potato',peas:'Green peas',capsicum:'Green capsicum',curd:'Plain curd'}
const words=['zero','one','two','three','four','five','six','seven','eight']
export function interpret(prompt,defaults) {
  const text=prompt.toLowerCase().replace(/\b(one|two|three|four|five|six|seven|eight)\b/g,w=>words.indexOf(w))
  const [taste,pantry]=text.split(/\b(?:i already have|already have|i have|we have|i've got|at home)\b/)
  const people=taste.match(/\b(\d+)\s*(?:people|servings?|diners?|persons?|log)\b/)?.[1] ??
    taste.match(/\bfor\s+(\d+)\b(?!\s*(?:min|days?|meals?|dinners?|rs|rupees))/)?.[1]
  const count=taste.match(/\b(\d+)\s*(?:days?|meals?|dinners?|nights?|kits?)\b/)?.[1]
  const minutes=taste.match(/(\d+)\s*min/)?.[1]
  const budget=taste.match(/(?:₹|rs\.?|budget(?: of)?)\s*(\d+)/)?.[1] ?? taste.match(/(\d+)\s*(?:rs|rupees)/)?.[1] ??
    taste.match(/\b(?:under|within|below)\s+(\d+)\b(?!\s*min)/)?.[1]
  const craving=taste.replace(/\b(?:for\s+)?\d+\s*(?:people|servings?|diners?|persons?|log|days?|meals?|dinners?|nights?|kits?|min(?:ute)?s?)\b/g,' ')
    .replace(/(?:under|within|below|budget(?: of)?|for|in)?\s*(?:₹|rs\.?)?\s*\d+\s*(?:rs|rupees)?/g,' ').replace(/[,;.]+\s*$/,'').trim()
  const stock={...defaults.stock}, unknown=[]
  if (pantry) for(const part of pantry.split(/,|\band\b|\+/)) {
    const entry=part.trim().replace(/[.!]$/,'')
    if(!entry)continue
    const m=entry.match(/^(\d+(?:\.\d{1,2})?)\s*(grams?\b|g\b|ml\b|pcs?\b)?\s*(?:of\s+)?(.+)$/)
    const row=m && ingredients.find(([n])=>n.toLowerCase()===m[3]||aliases[m[3]]===n)
    if(!row || !validAmount(+m[1],row[1]) || (m[2] && m[2].slice(0,2).replace(/gr/,'g')!==row[1])) unknown.push(entry)
    else stock[row[0]]=+m[1]
  }
  return {taste:craving,people:Number(people??defaults.people),count:Number(count??defaults.count),
    minutes:minutes??defaults.minutes,budget:budget??defaults.budget,stock,unknown}
}
export const validAmount=(v,unit)=>Number.isFinite(v)&&v>0&&v<=100000&&Math.round(v*100)/100===v&&(unit!=='pc'||Number.isInteger(v))

// Exhaustive search of distinct kits. Price every candidate with the same
// packing and delivery logic as checkout, allocating shared stock just once.
export function plans({taste,people,count,minutes,budget,stock},saved=[]) {
  const relevance=scores(taste)
  const named=menu.filter(d=>taste.replace('kadai','kadhai').includes(d.name.toLowerCase()))
  const cheap=/\b(cheap|cheapest|affordable|economical)\b/.test(taste)
  const quick=/\b(quick|fast|fastest|quickest)\b/.test(taste)
  const ranked=menu.map((dish,i)=>({dish,weight:relevance[i]+(saved.includes(dish.id) ? .22 : 0)}))
    .filter(({dish})=>!minutes||dish.time<=Number(minutes))
    .sort((a,b)=>b.weight-a.weight)
  const options=[]
  function visit(start,items,remaining,value) {
    if(items.length===count) {
      if(named.some(d=>!items.some(item=>item.id===d.id)))return
      const bill=quote(items)
      if (cheap) value-=bill.total
      if (quick) value-=items.reduce((sum,k)=>sum+menu.find(d=>d.id===k.id).time,0)*.065
      if(!budget || bill.total<=Number(budget)) options.push({items,bill,value})
      return
    }
    for(let i=start;i<ranked.length;i++) {
      const {dish,weight}=ranked[i],left={...remaining},used={}
      let matched=0
      for(const row of quantities(dish,people)) {
        const n=Math.min(row.amount,left[row.name]||0)
        if(!n) continue
        used[row.name]=n
        left[row.name]=Math.round((left[row.name]-n)*100)/100
        matched+=n/row.amount
      }
      const item={id:dish.id,people,stock:used}
      if(previewKit(item).ingredients.length)
        visit(i+1,[...items,item],left,value+weight+.95*matched)
    }
  }
  visit(0,[],stock,0)
  return options.sort((a,b)=>b.value-a.value||a.bill.total-b.bill.total)
}
export function groceries(kits,field='ingredients') {
  const rows=new Map()
  for (const kit of kits) for(const {name,unit,amount} of kit[field]||[]) {
    const total=(rows.get(name)?.amount||0)+amount
    rows.set(name,{name,unit,amount:Math.round(total*100)/100})
  }
  return [...rows.values()]
}

// Share only validated recipe choices in a URL fragment. No guest keys,
// customer details, checklist state, prompts or order IDs travel with it.
export function planHash(cart) {
  const data=quote(cart).kits.map(k=>[k.id,k.people,k.skip,k.stock])
  return '#menu-v1='+btoa(JSON.stringify(data))
}
export function sharedPlan(hash) {
  if(!hash.startsWith('#menu-v1='))return null
  try {
    if(hash.length>50000)throw Error()
    const data=JSON.parse(atob(hash.slice(9)))
    const cart=data.map(([id,people,skip,stock])=>({id,people,skip,stock}))
    return {cart,bill:quote(cart)}
  } catch {return {error:true}}
}
