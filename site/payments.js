const enc=new TextEncoder()
const bytes=s=>Uint8Array.from(atob(s),c=>c.charCodeAt(0))
const base=data=>btoa(String.fromCharCode(...new Uint8Array(data)))
export const waiting='Awaiting payment'
export function problem(message,status=400){throw Object.assign(new Error(message),{httpStatus:status})}
export const first=async(db,sql,...args)=>(await db.prepare(sql).bind(...args).all()).results[0]
export async function setting(db,name) {
  return (await first(db,'SELECT value FROM settings WHERE name=?',name))?.value
}
export const put=(db,name,value)=>db.prepare('INSERT INTO settings (name,value) VALUES (?,?) ON CONFLICT(name) DO UPDATE SET value=excluded.value').bind(name,value).run()
export async function modeInfo(db) {
  const mode=await setting(db,'mode')==='live'?'live':'test'
  return {mode,razorpay:!!await setting(db,'keys-'+mode)}
}
async function master(env){
  if(!env.TADKA_KEY) problem('The payment vault is unavailable.',503)
  return crypto.subtle.importKey('raw',bytes(env.TADKA_KEY),'AES-GCM',false,['encrypt','decrypt'])
}
async function readKeys(env,mode){
  const data=await setting(env.DB,'keys-'+mode)
  if(!data)problem('Connect Razorpay in admin first.',409)
  const [iv,cipher]=data.split('.')
  const clear=await crypto.subtle.decrypt({name:'AES-GCM',iv:bytes(iv),additionalData:enc.encode(mode)},await master(env),bytes(cipher))
  return JSON.parse(new TextDecoder().decode(clear))
}
async function gateway(keys,path='',payload) {
  let r
  try {
    r=await fetch('https://api.razorpay.com/v1/payment_links'+path,{
      method:payload?'POST':'GET',redirect:'error',
      headers:{Authorization:'Basic '+btoa(keys.id+':'+keys.secret),'Content-Type':'application/json'},
      body:payload?JSON.stringify(payload):undefined,signal:AbortSignal.timeout(8500)
    })
    if(r.ok)return await r.json()
  }catch{}
  if(r?.status===401||r?.status===403)problem('Razorpay rejected access. Check the API keys and permissions.',502)
  problem('Razorpay could not complete this request. Check the payment status before retrying.',502)
}
export async function configure(env,input){
  const {mode,id,secret,webhook=''}=input
  if(!['test','live'].includes(mode))problem('Choose test or live.')
  if(input.action==='switch'){
    if(mode==='live' && (input.confirm!=='GO LIVE'||!await setting(env.DB,'keys-live')))
      problem('Validate live keys and type GO LIVE first.')
    await put(env.DB,'mode',mode)
    return {mode}
  }
  if(input.action!=='connect'||typeof id!=='string'||!/^rzp_(test|live)_[a-zA-Z0-9]{6,60}$/.test(id)||!id.startsWith('rzp_'+mode+'_')||
     typeof secret!=='string'||!/^[!-~]{10,128}$/.test(secret)||typeof webhook!=='string'||(webhook&&(webhook.length<12||webhook.length>200||webhook===secret)))
    problem('Check the key mode, ID and secret. Use a separate webhook secret of at least 12 characters.')
  const keys={id,secret,webhook}
  const check=await gateway(keys,'?count=1')
  if(!Array.isArray(check.payment_links||check.items))problem('Unable to validate the Payment Links API.',502)
  const iv=crypto.getRandomValues(new Uint8Array(12))
  const cipher=await crypto.subtle.encrypt({name:'AES-GCM',iv,additionalData:enc.encode(mode)},await master(env),enc.encode(JSON.stringify(keys)))
  await put(env.DB,'keys-'+mode,base(iv)+'.'+base(cipher))
  return {connected:true}
}
export async function connections(env){
  const result={}
  for(const mode of ['test','live']){
    if(await setting(env.DB,'keys-'+mode)){
      const {id,webhook}=await readKeys(env,mode)
      result[mode]={suffix:id.slice(-4),webhook:!!webhook}
    }
  }
  return result
}
const lookup=(db,id)=>first(db,'SELECT * FROM orders WHERE id=?',id)
function validate(link,row){
  const order=JSON.parse(row.details)
  if(!link||!/^plink_[a-zA-Z0-9]+$/.test(link.id)||link.reference_id!==row.id||
      link.amount!==order.total*100||link.currency!=='INR')problem('Razorpay payment details do not match the order.',409)
}
export async function processPayment(env,row,action,origin){
  const db=env.DB
  if(row.status!==waiting||JSON.parse(row.payment)?.method!=='razorpay')return row
  const keys=await readKeys(env,row.mode)
  const saved=JSON.parse(row.payment)
  const amount=JSON.parse(row.details).total*100
  let link
  if(saved?.link){
    link=await gateway(keys,'/'+saved.link)
    if(link.id!==saved.link)problem('Payment reference mismatch.',409)
  }else{
    // Recover a created link after an interrupted response using the unique order reference.
    const list=await gateway(keys,'?reference_id='+row.id)
    link=list.payment_links?.find(l=>l.reference_id===row.id) || list.items?.find(l=>l.reference_id===row.id)
    if(!link){
      if(action!=='pay')return row
      if((await modeInfo(db)).mode!==row.mode)problem('Checkout mode changed. Please start a new order.',409)
      link=await gateway(keys,'',{amount,currency:'INR',accept_partial:false,reference_id:row.id,
        description:'Tadka meal kits '+row.id,expire_by:Math.floor(Date.now()/1000)+1800,
        callback_url:origin+'/pay/'+row.id,callback_method:'get',reminder_enable:false,notify:{email:false,sms:false}})
    }
  }
  validate(link,row)
  if(action==='void' && link.status==='created') {
    link=await gateway(keys,'/'+link.id+'/cancel',{})
    validate(link,row)
  }
  let status=waiting
  const payment={method:'razorpay',link:link.id}
  if(link.status==='paid'){
    if(link.amount_paid!==amount)problem('Full payment has not been confirmed.',409)
    status='Order placed'
    payment.paidAt=Date.now()
    payment.transaction=link.payments?.find(p=>p.status==='captured')?.payment_id||null
  }else if(link.status==='expired'||link.status==='cancelled'){
    status=link.status==='expired'?'Expired':'Cancelled'
  }else{
    if(!/^https:\/\/([a-z0-9-]+\.)*(rzp\.io|razorpay\.com)\/[^\s]+$/i.test(link.short_url))problem('Razorpay did not supply a valid checkout link.',502)
    payment.url=link.short_url
    if(saved?.url===payment.url)return row
  }
  await db.prepare('UPDATE orders SET payment=?, status=?,updated=? WHERE id=? AND status=? AND payment=?')
    .bind(JSON.stringify(payment),status,Date.now(),row.id,waiting,row.payment).run()
  return lookup(db,row.id)
}
export async function webhook(request,env,mode){
  const raw=await request.arrayBuffer()
  const signature=request.headers.get('x-razorpay-signature')||''
  if(raw.byteLength>262144||!/^[a-f0-9]{64}$/i.test(signature))problem('Invalid signature.',403)
  const keys=await readKeys(env,mode)
  if(!keys.webhook)problem('Webhook disabled.',403)
  const key=await crypto.subtle.importKey('raw',enc.encode(keys.webhook),{name:'HMAC',hash:'SHA-256'},false,['verify'])
  if(!await crypto.subtle.verify('HMAC',key,Uint8Array.from(signature.match(/../g),s=>parseInt(s,16)),raw))problem('Invalid signature.',403)
  const event=JSON.parse(new TextDecoder().decode(raw))
  const link=event.payload?.payment_link?.entity
  if(!link?.reference_id)return
  const row=await lookup(env.DB,link.reference_id)
  if(!row||row.mode!==mode||row.status!==waiting||JSON.parse(row.payment)?.method!=='razorpay')return
  validate(link,row)
  if(JSON.parse(row.payment)?.link && JSON.parse(row.payment).link!==link.id)problem('Unknown link.',409)
  const updated=await processPayment(env,row,'check')
  if(event.event==='payment_link.paid'&&updated.status===waiting)problem('Pending verification.',503)
}
