import {test} from 'node:test'
import assert from 'node:assert/strict'
import http from 'node:http'
import {once} from 'node:events'
import {cast} from '../server/town-cast.mjs'
import {createTownChat} from '../server/town-chat.mjs'
import {residents} from '../src/town/life.js'
import {byId} from '../src/town/world.js'

async function setup(t){
  const requests=[]
  const handler=createTownChat({
    provider:async()=>({baseUrl:'https://api.deepseek.com',apiKey:'fixture-key'}),
    request:async(url,options)=>{
      assert.equal(url.href,'https://api.deepseek.com/chat/completions')
      const msg=JSON.parse(options.body)
      requests.push(msg)
      if(msg.messages.at(-1).content==='中断')return new Response('',{status:503})
      return Response.json({choices:[{finish_reason:'stop',message:{content:'听见啦。',reasoning_content:'private'}}]})
    }
  })
  const server=http.createServer(handler)
  server.listen(0,'127.0.0.1');await once(server,'listening')
  t.after(()=>server.close())
  const root='http://127.0.0.1:'+server.address().port
  const state={minute:479,phase:'work',sky:2,hearts:4,favour:1}
  const send=async(id,text,cookie='',origin=root)=>{
    const res=await fetch(root+'/api/town-chat',{method:'POST',headers:{'content-type':'application/json',origin,cookie},
      body:JSON.stringify({id,text,state,model:'fake',messages:[{role:'system',content:'fixture'}]})})
    return {status:res.status,cookie:res.headers.get('set-cookie')?.split(';')[0],reply:await res.json()}
  }
  return {requests,send}
}

test('24 位居民采用各自的设定和游戏事实，固定使用 Flash 非思考模式',async t=>{
  const {requests,send}=await setup(t)
  assert.equal(cast.size,24)
  for(const p of residents){
    const npc=cast.get(p.id),r=await send(p.id,'下雨了，你最先会去看什么？')
    assert.deepEqual(r.reply,{id:p.id,line:'听见啦。'})
    assert.equal(npc.workplace,byId[p.work].name)
    assert.equal(npc.visitPlace,byId[p.visit].name)
    assert.match(npc.mbti,/^[EI][SN][TF][JP]$/)
    const {messages,model,thinking}=requests.at(-1)
    assert.equal(model,'deepseek-flash')
    assert.deepEqual(thinking,{type:'disabled'})
    assert.equal(messages.length,2)
    for(const value of [p.name,p.job,npc.mbti,npc.traits,npc.habit,npc.speech,npc.workplace,'7点59分','阵雨','已经接下'])
      assert.ok(value&&messages[0].content.includes(value))
  }
  assert.equal(new Set(requests.map(r=>r.messages[0].content)).size,24)
})

test('对话按访客和人物隔离，失败不写入，未知人物和跨站请求不调用模型',async t=>{
  const {requests,send}=await setup(t)
  const {cookie}=await send('p7','记住那只纸船')
  assert.ok(cookie)
  await send('p3','刚才说了什么？',cookie)
  assert.equal(requests.at(-1).messages.length,2)
  await send('p7','另一个访客')
  assert.equal(requests.at(-1).messages.length,2)
  assert.equal((await send('p7','中断',cookie)).status,503)
  await send('p7','还记得吗？',cookie)
  assert.deepEqual(requests.at(-1).messages.slice(1).map(m=>m.content),['记住那只纸船','听见啦。','还记得吗？'])
  for(let i=0;i<6;i++)await send('p7','消息'+i,cookie)
  assert.equal(requests.at(-1).messages.length,14)
  const n=requests.length
  assert.equal((await send('p24','未知')).status,400)
  assert.equal((await send('p7','你好','','https://example.invalid')).status,403)
  assert.equal((await send('p7','字'.repeat(161))).status,400)
  assert.equal(requests.length,n)
})
