// Disposable loopback only. The hosted identity and gateway are emulated here,
// outside the Worker. Never points at a merchant or a production database.
import {chromium} from 'playwright'
import {createServer} from 'node:http'
import {randomBytes} from 'node:crypto'
import {once} from 'node:events'
import assert from 'node:assert/strict'
import {localDB} from './local-db.js'
import worker from './dist/server/index.js'
const identity=randomBytes(16).toString('hex')
const env={DB:localDB(),TADKA_OWNER_EMAIL:'owner@example.test',TADKA_KEY:randomBytes(32).toString('base64')}
let link
globalThis.fetch=async(url,init)=>{
  assert.ok(url.startsWith('https://api.razorpay.com/v1/payment_links'))
  if(init.method==='POST')link={...JSON.parse(init.body),id:'plink_test123',short_url:'https://rzp.io/test',status:'created'}
  return Response.json(url.includes('?')?{payment_links:[]}:link)
}
const server=createServer(async(req,res)=>{
  const headers=new Headers(req.headers)
  headers.delete('oai-authenticated-user-id')
  headers.delete('oai-authenticated-user-email')
  if(headers.get('x-local-session')===identity){
    headers.set('oai-authenticated-user-id','owner')
    headers.set('oai-authenticated-user-email',env.TADKA_OWNER_EMAIL)
  }
  const r=await worker.fetch(new Request(host+req.url,{headers,method:req.method,body:req.method==='POST'?req:undefined,duplex:'half'}),env)
  res.writeHead(r.status,Object.fromEntries(r.headers))
  res.end(Buffer.from(await r.arrayBuffer()))
})
server.listen(0,'127.0.0.1')
await once(server,'listening')
const host='http://127.0.0.1:'+server.address().port
const browser=await chromium.launch()
try{
  const phone=await browser.newPage({viewport:{width:390,height:844},hasTouch:true,isMobile:true})
  const visitor=await browser.newPage()
  const owner=await browser.newPage({viewport:{width:1280,height:900},extraHTTPHeaders:{'x-local-session':identity}})
  const errors=[]
  for(const p of [phone,visitor,owner]){
    p.setDefaultTimeout(9000)
    p.on('pageerror',e=>errors.push(e))
  }
  const tap=(page,name)=>page.getByRole('button',{name}).click()
  await visitor.goto(host+'/admin')
  await visitor.getByText('Sign in with ChatGPT').waitFor()
  await phone.goto(host)
  await tap(phone,'Add Kadhai Paneer')
  const dialog=phone.getByRole('dialog')
  await tap(dialog,'More people')
  await dialog.getByRole('checkbox',{name:/Salt/}).click()
  await tap(phone,'Add to cart')
  await tap(phone,'Checkout')
  await phone.getByLabel('Full name').fill('Sample Cook')
  assert.ok(await phone.getByLabel(/UPI via/).isDisabled())
  await tap(phone,'Place demo order')
  await dialog.getByText('Your kit order is in!').waitFor()
  await owner.goto(host+'/admin')
  await owner.getByText('Leave out — Salt').waitFor()
  await owner.getByText('240 g').waitFor()
  await owner.screenshot({path:'/tmp/tadka-admin.png'})
  for(const status of ['Start packing','Mark out for delivery','Confirm cash & delivery'])await tap(owner,status)
  await dialog.locator('.success h2').filter({hasText:'Delivered'}).waitFor()
  await tap(owner,'Settings')
  await owner.getByLabel('Key ID').fill('rzp_test_01234567')
  await owner.getByLabel('Key secret').fill('test-secret-sample')
  await tap(owner,'Verify and save test keys')
  await owner.getByText('Razorpay keys verified and saved.').waitFor()
  await phone.reload()
  await tap(phone,'Add Pav Bhaji')
  await tap(phone,'Add to cart')
  await tap(phone,'Checkout')
  await phone.getByLabel(/UPI via/).check()
  await phone.screenshot({path:'/tmp/tadka-pay.png'})
  await phone.route('https://rzp.io/test',r=>r.fulfill({contentType:'text/html',body:'<p>Test gateway</p>'}))
  await tap(phone,'Test payment')
  await phone.getByText('Test gateway').waitFor()
  await tap(owner,/^Orders$/)
  await owner.getByRole('button',{name:'Verify payment'}).waitFor()
  assert.equal(await owner.getByRole('button',{name:'Start packing'}).count(),0)
  link.status='paid';link.amount_paid=link.amount
  await phone.goto(link.callback_url+'?razorpay_payment_id=ignored')
  await phone.getByText('Payment verified by Razorpay').waitFor()
  await tap(owner,'Refresh orders')
  await owner.getByRole('button',{name:'Start packing'}).waitFor()
  await owner.setViewportSize({width:375,height:810})
  await owner.screenshot({path:'/tmp/tadka-admin-phone.png'})
  assert.equal(await owner.evaluate(()=>document.documentElement.scrollWidth),375)
  await owner.getByLabel('Search orders').fill('Sample Cook')
  await tap(owner,/^Search$/)
  await owner.getByText('1 order',{exact:true}).waitFor()
  await phone.goto(host+'/simulate')
  await phone.getByLabel('Test customer').selectOption('1')
  await phone.screenshot({path:'/tmp/tadka-practice.png'})
  await tap(phone,'Start simulation')
  await tap(phone,'Decline')
  await tap(phone,'Retry payment')
  await tap(phone,'Approve UPI')
  await tap(phone,'Simulate refund')
  await phone.locator('.sandbox strong').getByText('Refunded').waitFor()
  await tap(phone,'Try another order')
  await tap(phone,'Start simulation')
  await phone.getByRole('button',{name:'Approve UPI'}).waitFor()
  await phone.screenshot({path:'/tmp/tadka-simulate.png'})
  await tap(phone,'Auto-play to delivery')
  await phone.locator('.sandbox strong').getByText('Delivered').waitFor({timeout:16000})
  await owner.getByLabel('Search orders').fill('')
  await owner.getByLabel('Simulations only').check()
  await owner.getByText('2 orders',{exact:true}).waitFor()
  await owner.getByText('Simulated UPI · refunded').first().waitFor()
  await owner.screenshot({path:'/tmp/tadka-sim-orders.png'})
  await phone.reload()
  await tap(phone,'Your orders')
  await phone.getByText('Simulation · Delivered',{exact:false}).first().waitFor()
  await phone.goto(host+'/simulate')
  await phone.getByLabel('Cash on delivery').check()
  await tap(phone,'Start simulation')
  await tap(phone,'Cancel order')
  await phone.locator('.sandbox strong').getByText('Cancelled').waitFor()
  assert.deepEqual(errors,[])
  console.log('Passed guest checkout, admin access, fulfilment, settings, test gateway redirect, verified return, search and mobile layout.')
}finally{await browser.close();server.close()}
