import {test} from 'node:test'
import assert from 'node:assert/strict'
import http from 'node:http'
import {once} from 'node:events'
import {createTownChat} from '../server/town-chat.mjs'

test('个人 API 绑定当前会话，接口报错和失效都保留默认账户的独立上下文',async t=>{
  const calls=[]
  const server=http.createServer(createTownChat({
    provider:()=>({baseUrl:'https://api.deepseek.com',apiKey:'site-fixture'}),
    request:async(url,{headers,body})=>{
      const {model,messages}=JSON.parse(body)
      calls.push([url.host,headers.Authorization,model,messages.length])
      if(messages.at(-1).content==='失败')return new Response('private failure detail',{status:401})
      return Response.json({choices:[{finish_reason:'stop',message:{content:'你好。'}}]})
    }
  }))
  server.listen(0,'127.0.0.1');await once(server,'listening')
  t.after(()=>server.close())
  const origin='http://127.0.0.1:'+server.address().port
  const send=async(input,cookie='',key='')=>{
    const headers={origin,cookie,'content-type':'application/json'}
    if(key)headers.authorization='Bearer '+key
    const response=await fetch(origin+'/api/town-chat',{method:'POST',headers,body:JSON.stringify(input)})
    const data=await response.json()
    assert.doesNotMatch(JSON.stringify(data),/fixture|private failure detail/)
    return {data,status:response.status,cookie:response.headers.get('set-cookie')?.split(';')[0]}
  }
  const text={id:'p0',state:{minute:520,phase:'walk',sky:0,hearts:2,favour:0},text:'你好'}
  const {cookie}=await send(text)
  const set={apiAction:'set',service:'openai',model:'gpt-4.1-mini'}
  assert.equal((await send({...set,service:'unknown'},cookie,'player-fixture')).status,400)
  const {data:{apiId}}=await send(set,cookie,'player-fixture')
  assert.match(apiId,/^[a-f0-9]{32}$/)
  assert.equal((await send({...text,apiId})).status,409)
  assert.equal((await send({...text,apiId,text:'失败'},cookie)).data.error,'api_key')
  assert.equal((await send({...text,apiId},cookie)).status,200)
  assert.equal((await send({apiAction:'clear',apiId},cookie)).status,200)
  assert.equal((await send({...text,apiId},cookie)).data.error,'api_expired')
  assert.equal((await send(text,cookie)).status,200)
  assert.deepEqual(calls,[
    ['api.deepseek.com','Bearer site-fixture','deepseek-flash',2],
    ['api.openai.com','Bearer player-fixture','gpt-4.1-mini',2],
    ['api.openai.com','Bearer player-fixture','gpt-4.1-mini',2],
    ['api.deepseek.com','Bearer site-fixture','deepseek-flash',4]
  ])
})
