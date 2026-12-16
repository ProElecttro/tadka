import {createServer} from 'node:http'
import worker from './dist/server/index.js'
import {localDB} from './local-db.js'

const DB=localDB()
const origin='http://127.0.0.1:5186'
createServer(async (req,res)=>{
  const headers = new Headers(req.headers)
  headers.delete('oai-authenticated-user-id')
  headers.delete('oai-authenticated-user-email')
  const request = new Request(origin+req.url,{method:req.method,headers,body:req.method==='POST'?req:undefined,duplex:'half'})
  const response = await worker.fetch(request,{DB})
  res.writeHead(response.status,Object.fromEntries(response.headers))
  res.end(Buffer.from(await response.arrayBuffer()))
}).listen(5186,'127.0.0.1',()=>console.log(origin))
