import {randomBytes} from 'node:crypto'
import {existsSync,mkdirSync,readFileSync,writeFileSync} from 'node:fs'
import {profiles} from './client/src/scenarios.js'
import {populate} from './sample-orders.js'

const published='https://tadka-meal-kits-9d28.sprightlymango64.chatgpt.site'
const hosted=process.argv.includes('--hosted')
const origin=hosted?published:'http://127.0.0.1:5186'
const config=await fetch(origin+'/api/config',{redirect:'error'})
if(!config.ok||(await config.json()).mode!=='test')throw Error('The simulator requires test mode.')
const file='data/simulation-'+(hosted?'hosted':'local')+'.json'
mkdirSync('data',{recursive:true,mode:0o700})
if(!existsSync(file))writeFileSync(file,JSON.stringify(profiles.map(()=>randomBytes(32).toString('hex'))),{flag:'wx',mode:0o600})
const sessions=JSON.parse(readFileSync(file,'utf8'))
async function send(i,path,data){
  const response=await fetch(origin+'/api/'+path,{method:data?'POST':'GET',redirect:'error',
    headers:{'content-type':'application/json','x-tadka-guest':sessions[i]},
    body:data?JSON.stringify(data):undefined})
  if(!response.ok)throw Error(path+' failed ('+response.status+'). Rerun to resume this batch.')
  return response.json()
}
const orders=await populate(send)
const summary={}
for(const o of orders)summary[o.status]=(summary[o.status]||0)+1
console.log({users:sessions.length,orders:orders.length,summary,simulatedCollections:orders.reduce((total,o)=>total+(o.payment.paidAt?o.total:0),0)})
