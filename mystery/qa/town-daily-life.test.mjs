import {test} from 'node:test'
import assert from 'node:assert/strict'
import {guestHouses,dayVisitors} from '../shared/town-visitors.mjs'
import {chatFacts} from '../src/town/company.js'
import {createTownChat} from '../server/town-chat.mjs'
import http from 'node:http'
import {once} from 'node:events'
import {Life} from '../src/town/life.js'
import {byId,roomAt} from '../src/town/world.js'
import {occupations,purchaseFromPlayer} from '../src/town/livelihood.js'
import {profile,residentDraft,careers} from '../shared/town-special.mjs'

test('Full working day for residents, visitors and a legacy character, including mid-shift save',async t=>{
  const id='guest-'+'f'.repeat(24)
  const life=new Life({mode:0,minutes:270,special:{id,name:'程蓝',age:32,job:'医生',home:'松烟山舍',traits:['慢热'],clock:'随小镇作息',likes:['摄影']}})
  assert.equal(life.people.length,25)
  assert.equal(new Set(life.people.map(p=>p.home)).size,21)
  assert.ok(life.people.every(p=>!guestHouses.includes(p.home)))
  const before=life.visitors.map(p=>p.id)
  assert.ok(before.length&&before.length<dayVisitors.length)
  assert.ok(occupations.every(name=>byId[careers[name][0]]))
  const start=new Map(life.townsfolk.map(p=>[p.id,p.book.coins]))
  const draft=residentDraft(life.people[7])
  draft.details.job='披萨师'
  assert.ok(life.setResident(profile(draft),{}))

  life.time(330)
  assert.equal(life.people[7].to,byId.pizzeria)
  const arrival=life.visitors.find(p=>!before.includes(p.id))
  assert.ok(arrival&&arrival.arrival>=270&&arrival.arrival<=600)
  assert.ok(purchaseFromPlayer(arrival,600,arrival.want,arrival.stars+4))
  life.savePositions()
  const saved=new Life(JSON.parse(JSON.stringify(life.s)))
  assert.equal(saved.people[7].work,'pizzeria')
  const guest=saved.visitors.find(p=>p.id===arrival.id)
  assert.equal(guest.book.coins,arrival.book.coins)
  assert.equal(guest.departure,arrival.departure)
  assert.equal(guest.home,arrival.home)
  const due=saved.visitors.filter(p=>p.departure<1300)
  assert.ok(due.length>0)
  assert.equal(saved.people[7].book.coins,life.people[7].book.coins)
  saved.time(839)
  for(const p of due){
    assert.ok(!saved.visitors.includes(p)&&p.book.left,p.name+' 离镇')
    assert.ok(Math.hypot(p.x-p.gate.outside.x,p.y-p.gate.outside.y)<1.5)
  }
  for(const p of saved.visitors){
    assert.ok(guestHouses.includes(p.home))
    assert.equal(p.level,p.bedroom,p.name)
    assert.equal(roomAt(p)?.house.id,p.home)
    assert.ok(!p.job&&!p.work&&!p.book.shift&&!p.book.errand&&!p.book.done.pay)
  }
  assert.ok(guest.book.lastPurchase)
  const state={...chatFacts(saved,guest),minute:1439,sky:2,phase:guest.phase,hearts:0,favour:0}
  let prompt=''
  const handler=createTownChat({provider:async()=>({baseUrl:'https://api.deepseek.com',apiKey:'fixture'}),
    request:async(_,options)=>{
      prompt=JSON.parse(options.body).messages[0].content
      return Response.json({choices:[{finish_reason:'stop',message:{content:'我喜欢这里的雨声。'}}]})
    }})
  const server=http.createServer(handler)
  server.listen(0,'127.0.0.1');await once(server,'listening')
  t.after(()=>server.close())
  const origin='http://127.0.0.1:'+server.address().port
  const response=await fetch(origin+'/api/town-chat',{method:'POST',headers:{'content-type':'application/json',origin},
    body:JSON.stringify({id:guest.id,state,text:'你觉得小镇怎么样？'})})
  assert.equal(response.status,200)
  for(const word of [guest.name,guest.gender,guest.age+'岁',guest.likes,guest.personality,byId[guest.home].name,'雨点','客房','这趟还记得'])
    assert.ok(prompt.includes(word),word)
  assert.doesNotMatch(prompt,/undefined|日薪|手头的事是上班/)
  console.log({arrived:guest.id,departures:due.length,overnight:saved.visitors.length,chat:response.status})
  const faults=[]
  for(const p of saved.people){
    const b=p.book,check=(ok,label)=>{if(!ok)faults.push([p.id,p.name,label])}
    check(b.coins>=0&&b.coins===start.get(p.id)+b.history.reduce((n,r)=>n+r.amount,0),'balance')
    check(b.history.filter(r=>r.amount>0).length===1&&b.done.pay&&b.worked>0,'salary')
    check(b.done.shop&&b.history.some(r=>r.what.startsWith('买了')&&r.amount<0),'supplies')
    check(b.done.early&&b.done.lunch&&b.done.dinner&&!b.history.some(r=>r.what.includes('没吃上')),'meals')
    check(b.done.leisure||b.done.tour,'leisure')
    check(Object.keys(b.links).length&&Object.entries(b.links).every(([id,n])=>saved.s.accounts[id].links[p.id]===n),'friends')
    check(p.inside&&roomAt(p)?.house===byId[p.home]&&p.level===p.bedroom&&b.done.sleep,'home')
  }
  console.log('residents',saved.people.length,'jobs',occupations.length,'failures',faults.length,JSON.stringify(faults.slice(0,20)))
  assert.deepEqual(faults,[])
  const a=saved.people[7].book,coins=a.coins
  assert.equal(a.shift.name,'披萨师')
  assert.equal(saved.s.wallet,28)
  assert.deepEqual(saved.s.hearts,{})
  saved.time(420)
  assert.equal(a.day,2)
  assert.equal(a.coins,coins)
  assert.ok(a.done.early&&!a.done.pay)
})
