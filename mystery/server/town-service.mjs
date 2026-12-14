import http from 'node:http'
import {readCloudProvider} from './cloud-provider.mjs'
import {createTownChat} from './town-chat.mjs'

const config=await readCloudProvider()
const chat=createTownChat({provider:()=>config,production:true})
const server=http.createServer({requestTimeout:12000,headersTimeout:10000},(req,res)=>{
  if(req.url!=='/api/town-chat'){res.writeHead(404);res.end();return}
  chat(req,res).catch(()=>{if(!res.headersSent)res.writeHead(500);res.end()})
})
server.listen(Number(process.env.PORT||8795),'127.0.0.1')
