import {test} from 'node:test'
import assert from 'node:assert/strict'
import dns from 'node:dns'
import http from 'node:http'
import {once} from 'node:events'
import {createTownChat} from '../server/town-chat.mjs'

const text={id:'p0',state:{minute:520,phase:'walk',sky:0,hearts:2,favour:0},text:'你好'}
const set={apiAction:'set',baseUrl:'https://bridge.example.net/proxy/v1/chat/completions/',model:'lab/mini:latest'}
async function fixture(t,request){
  const provider=()=>({baseUrl:'https://api.deepseek.com',apiKey:'site-fixture'})
  const server=http.createServer(createTownChat({provider,request}))
  server.listen(0,'127.0.0.1');await once(server,'listening')
  t.after(()=>server.close())
  const origin='http://127.0.0.1:'+server.address().port
  return async(input,cookie='',key='')=>{
    const headers={origin,cookie,'content-type':'application/json'}
    if(key)headers.authorization='Bearer '+key
    const response=await fetch(origin+'/api/town-chat',{method:'POST',headers,body:JSON.stringify(input)})
    const data=await response.json()
    assert.doesNotMatch(JSON.stringify(data),/fixture|private failure detail/)
    return {data,status:response.status,cookie:response.headers.get('set-cookie')?.split(';')[0]}
  }
}

test('自填 API 保留路径和模型名，密钥和上下文按会话及接口隔离',async t=>{
  const calls=[]
  const send=await fixture(t,async(url,{headers,body})=>{
    const {model,messages,...options}=JSON.parse(body)
    const personal=headers.Authorization==='Bearer player-fixture'
    if(personal)assert.deepEqual(options,{stream:false})
    calls.push([url.href,headers.Authorization,model,messages.length])
    if(messages.at(-1).content==='失败')return new Response('private failure detail',{status:401})
    return Response.json({choices:[{...(!personal&&{finish_reason:'stop'}),message:{content:'你好。'}}]})
  })
  const {cookie}=await send(text)
  const {data:{apiId,baseUrl}}=await send(set,cookie,'player-fixture')
  assert.equal(baseUrl,'https://bridge.example.net/proxy/v1')
  assert.match(apiId,/^[a-f0-9]{32}$/)
  assert.equal((await send({...text,apiId})).status,409)
  assert.equal((await send({...text,apiId,text:'失败'},cookie)).data.error,'api_key')
  assert.equal((await send({...text,apiId},cookie)).status,200)
  assert.equal((await send({apiAction:'clear',apiId},cookie)).status,200)
  assert.equal((await send({...text,apiId},cookie)).data.error,'api_expired')
  assert.equal((await send(text,cookie)).status,200)
  assert.deepEqual(calls,[
    ['https://api.deepseek.com/chat/completions','Bearer site-fixture','deepseek-flash',2],
    ['https://bridge.example.net/proxy/v1/chat/completions','Bearer player-fixture',set.model,2],
    ['https://bridge.example.net/proxy/v1/chat/completions','Bearer player-fixture',set.model,2],
    ['https://api.deepseek.com/chat/completions','Bearer site-fixture','deepseek-flash',4]
  ])
})

test('个人接口拒绝不安全地址，连接时检查所有 DNS 结果',async t=>{
  const send=await fixture(t)
  for(const baseUrl of ['http://example.net','https://user:pw@example.net','https://example.net/?key=x',
    'https://127.1','https://[::ffff:127.0.0.1]','https://169.254.169.254','https://192.168.1.1']){
    assert.equal((await send({...set,baseUrl},'','player-fixture')).status,400,baseUrl)
  }
  const {cookie,data:{apiId}}=await send(set,'','player-fixture')
  assert.match(apiId,/^[a-f0-9]{32}$/)
  t.mock.method(dns,'lookup',(host,options,callback)=>{
    assert.equal(host,'bridge.example.net')
    callback(null,[{address:'8.8.8.8',family:4},{address:'::1',family:6}])
  })
  assert.equal((await send({...text,apiId},cookie)).data.error,'api_address')
})
