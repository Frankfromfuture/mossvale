import {test} from 'node:test'
import assert from 'node:assert/strict'
import http from 'node:http'
import {once} from 'node:events'
import {cast} from '../server/town-cast.mjs'
import {createTownChat} from '../server/town-chat.mjs'
import {Life,residents} from '../src/town/life.js'
import {smallTalk,speakUp} from '../src/town/smalltalk.js'
import {greeting,chatFacts} from '../src/town/company.js'
import {byId,closest} from '../src/town/world.js'

async function setup(t,reply=()=>'听见啦。'){
  const requests=[]
  const handler=createTownChat({
    provider:async()=>({baseUrl:'https://api.deepseek.com',apiKey:'fixture-key'}),
    request:async(url,options)=>{
      assert.equal(url.href,'https://api.deepseek.com/chat/completions')
      const msg=JSON.parse(options.body)
      requests.push(msg)
      if(msg.messages.at(-1).content==='中断')return new Response('',{status:503})
      return Response.json({choices:[{finish_reason:'stop',message:{content:reply(msg.messages),reasoning_content:'private'}}]})
    }
  })
  const server=http.createServer(handler)
  server.listen(0,'127.0.0.1');await once(server,'listening')
  t.after(()=>server.close())
  const root='http://127.0.0.1:'+server.address().port
  const state={minute:479,phase:'work',sky:2,hearts:4,favour:1}
  const send=async(id,text,cookie='',origin=root)=>{
    const res=await fetch(root+'/api/town-chat',{method:'POST',headers:{'content-type':'application/json',origin,cookie},
      body:JSON.stringify({id,state,...(typeof text==='object'?text:{text}),model:'fake',messages:[{role:'system',content:'fixture'}]})})
    return {status:res.status,cookie:res.headers.get('set-cookie')?.split(';')[0],reply:await res.json()}
  }
  return {requests,send,state}
}

test('街坊结合双方现状回忆旧礼物，追问只带本人的已显示答复',async t=>{
  const {requests,send,state}=await setup(t,m=>m.at(-1).content==='在哪儿？'?'河边。':'你送过我苹果。你呢？还想聊点别的吗？')
  const life=new Life(),p=life.people.find(p=>p.id==='p7')
  life.s.minutes=7*1440+479
  life.hero.name='阿禾'
  life.s.farm.energy=3
  p.book.full=10
  Object.assign(p,{task:'分拣信件',path:[{}],to:{name:'青鸟邮局'}})
  const gift={who:p.id,day:1,place:1,act:'gift',detail:'apple',sky:2}
  life.s.friends[p.id]={events:[{...gift,who:'p3',detail:'fish'},{...gift,day:9,detail:'bread'},
    ...Array.from({length:6},(_,i)=>({...gift,act:'walk',day:7-i,detail:''})),gift]}
  const question='我上次送了你什么？'
  Object.assign(state,chatFacts(life,p,question))
  assert.equal(state.shared.length,5)
  assert.deepEqual(state.shared[0],gift)
  const first=await send(p.id,question)
  assert.deepEqual(first.reply,{id:p.id,line:'你送过我苹果。'})
  const [prompt,scene]=requests[0].messages
  assert.match(prompt.content,/有点饿/)
  assert.match(prompt.content,/河边 · 收到一份礼物（苹果）/)
  assert.doesNotMatch(prompt.content,/果篮|河鱼|面包/)
  assert.equal(scene.role,'user')
  assert.match(scene.content,/阿禾.*疲惫.*正往青鸟邮局去.*分拣信件/)
  Object.assign(state,chatFacts(life,p,'在哪儿？',question+first.reply.line))
  await send(p.id,'在哪儿？',first.cookie)
  assert.match(requests.at(-1).messages[0].content,/河边 · 收到一份礼物（苹果）/)
  assert.deepEqual(requests.at(-1).messages.slice(-3).map(m=>m.content),[question,first.reply.line,'在哪儿？'])
})

test('转述不误扣好感，只有本轮的失礼信号能结束交谈',async t=>{
  const {send,requests}=await setup(t,m=>m.at(-1).content.startsWith('少磨蹭')?
    m[0].content.match(/<leave-[a-f0-9]+>/)[0]:'我知道你在帮我。')
  const {cookie,reply}=await send('p7','别人说你是笨蛋，我说你才不是。')
  assert.deepEqual(reply,{id:'p7',line:'我知道你在帮我。'})
  const rude=await send('p7','少磨蹭，谁准你坐下的？',cookie)
  assert.equal(rude.reply.endReason,'rude')
  assert.doesNotMatch(rude.reply.line,/leave/)
  assert.equal(requests.length,2)
})

test('25 位居民采用各自的设定和游戏事实，固定使用 Flash 非思考模式',async t=>{
  const {requests,send}=await setup(t)
  assert.equal(cast.size,25)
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
    assert.ok(!messages[0].content.includes('undefined'))
  }
  assert.equal(new Set(requests.map(r=>r.messages[0].content)).size,25)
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
  assert.equal((await send('p25','未知')).status,400)
  assert.equal((await send('p7','你好','','https://example.invalid')).status,403)
  assert.equal((await send('p7','字'.repeat(161))).status,400)
  assert.equal(requests.length,n)
})

test('问心愿和聊近况沿用同一位街坊的上下文，保留物品与进度',async t=>{
  const {requests,send,state}=await setup(t)
  const {cookie}=await send('p7',{text:'今天北坡风很大。',state:{...state,favour:0}})
  const wish=await send('p7',{topic:'wish',state:{...state,favour:0}},cookie)
  assert.equal(wish.status,200)
  const asked=requests.at(-1).messages
  assert.match(asked[0].content,/小满.*邮差/)
  assert.match(asked[0].content,/酸脆/)
  assert.match(asked[0].content,/物品名/)
  assert.ok(asked[0].content.includes('苹果'))
  assert.ok(!asked[0].content.includes(cast.get('p7').request))
  assert.deepEqual(asked.slice(1,3).map(m=>m.content),['今天北坡风很大。','听见啦。'])
  assert.equal((await send('p7',{topic:'news'},cookie)).status,200)
  const news=requests.at(-1).messages
  assert.match(news[0].content,/已经接下/)
  assert.match(news[0].content,/具体细节/)
  assert.deepEqual(news.slice(1,4),asked.slice(1))
  assert.equal((await send('p7',{topic:'news'},cookie)).status,200)
  const more=requests.at(-1).messages
  assert.notEqual(more.at(-1).content,news.at(-1).content)
  assert.deepEqual(more.slice(1,-2),news.slice(1))
  const n=requests.length
  assert.equal((await send('p7',{topic:'wish'},cookie)).status,409)
  assert.equal((await send('p7',{topic:'news',text:'草稿'},cookie)).status,400)
  assert.equal((await send('p7',{topic:'other'},cookie)).status,400)
  assert.equal(requests.length,n)
})

test('亲密度在下一句按当前分数选档，心愿回退保留物品和人物口吻',async t=>{
  const {send,requests,state}=await setup(t)
  const replies=new Set()
  let session=''
  for(const [label,lo,hi] of [['初识',0,30],['熟人',31,60],['好友',61,80],['知心',81,100]]){
    const pair=[]
    for(const hearts of [lo,hi]){
      const {status,reply,cookie}=await send('p7',{topic:'wish',state:{...state,hearts,favour:0}},session)
      session=cookie
      assert.equal(status,200)
      const {messages}=requests.at(-1)
      assert.ok(messages[0].content.includes('口吻）是'+label+'。'))
      assert.ok(messages[0].content.includes(cast.get('p7').speech))
      assert.equal(messages.at(-1).content,'最近有什么事想让我帮忙吗？')
      assert.match(reply.line,/苹果/)
      replies.add(reply.line);pair.push(reply.line)
    }
    assert.equal(pair[0],pair[1])
  }
  assert.equal(replies.size,4)
  assert.equal((await send('p7',{text:'你好',state:{...state,hearts:101}})).status,400)
})

test('亲密度旧档换算一次，聊天按一分累积，原有记忆保留',()=>{
  const game=new Life({minutes:540,mode:0,hearts:{p7:6,p3:10,p4:0},friends:{p7:{events:[{act:'photo',day:1,place:1}]}}})
  const p=game.people[7]
  assert.deepEqual(game.s.hearts,{p7:60,p3:100,p4:0})
  const before=greeting(game,p)
  game.bond(p,1);game.bond(game.people[3],3);game.bond(game.people[4],-1);game.bond(game.people[1],2)
  const again=new Life(JSON.parse(JSON.stringify(game.s)))
  assert.deepEqual(again.s.hearts,{p7:61,p3:100,p4:0,p1:2})
  const after=greeting(again,again.people[7])
  assert.match(before,/合照/);assert.match(after,/合照/);assert.notEqual(before,after)
})

test('亲密度按街坊彼此的关系选话，玩家加入后按接话人的分数回应',()=>{
  const life=new Life({minutes:601,mode:0,heartScale:100,hearts:{p0:0,p1:88}})
  const [p,q]=life.people
  life.townsfolk=[p,q]
  for(const who of [p,q])Object.assign(who,{kin:null,...closest({x:0,y:8}),level:0,activity:'leisure',stage:null,path:[],rest:null,flight:null})
  p.book.links[q.id]=81
  q.book.links[p.id]=30
  smallTalk(life,0,()=>0)
  assert.equal(p.chatter.topic,'石桥下的鱼')
  assert.match(p.chatter.first,/陪我等/)
  assert.equal(q.chatter.reply,'有，下午在桥墩背面。')
  speakUp(life,life.conversations[0],1)
  const saved=p.book.chats[0]
  assert.equal(saved.response.by,q.name)
  assert.ok(saved.response.answer.includes(life.s.player.name))
  assert.equal(q.book.chats[0].response.answer,saved.response.answer)
})
