import {test} from 'node:test'
import assert from 'node:assert/strict'
import {Life} from '../src/town/life.js'
import {byId,roomAt} from '../src/town/world.js'
import {occupations,setTrade} from '../src/town/livelihood.js'
import {profile,residentDraft,careers} from '../shared/town-special.mjs'

test('Full working day for residents, visitors and a legacy character, including mid-shift save',()=>{
  const id='guest-'+'f'.repeat(24)
  const life=new Life({mode:0,minutes:270,special:{id,name:'程蓝',age:32,job:'医生',home:'松烟山舍',traits:['慢热'],clock:'随小镇作息',likes:['摄影']}})
  assert.equal(life.townsfolk.length,57)
  assert.ok(occupations.every(name=>byId[careers[name][0]]))
  const start=new Map(life.townsfolk.map(p=>[p.id,p.book.coins]))
  const draft=residentDraft(life.people[7])
  draft.details.job='披萨师'
  assert.ok(life.setResident(profile(draft),{}))
  setTrade(life.visitors[3],'调酒师')
  life.time(330)
  assert.equal(life.people[7].to,byId.pizzeria)
  life.savePositions()
  const saved=new Life(JSON.parse(JSON.stringify(life.s)))
  assert.equal(saved.people[7].work,'pizzeria')
  assert.equal(saved.visitors[3].work,'bluehour')
  assert.equal(saved.people[7].book.coins,life.people[7].book.coins)
  saved.time(839)
  const faults=[]
  for(const p of saved.townsfolk){
    const b=p.book,check=(ok,label)=>{if(!ok)faults.push([p.id,p.name,label])}
    check(b.coins>=0&&b.coins===start.get(p.id)+b.history.reduce((n,r)=>n+r.amount,0),'balance')
    check(b.history.filter(r=>r.amount>0).length===1&&b.done.pay&&b.worked>0,'salary')
    check(b.done.shop&&b.history.some(r=>r.what.startsWith('买了')&&r.amount<0),'supplies')
    check(b.done.early&&b.done.lunch&&b.done.dinner&&!b.history.some(r=>r.what.includes('没吃上')),'meals')
    check(b.done.leisure||b.done.tour,'leisure')
    check(Object.keys(b.links).length&&Object.entries(b.links).every(([id,n])=>saved.s.accounts[id].links[p.id]===n),'friends')
    check(p.inside&&roomAt(p)?.house===byId[p.home]&&p.level===p.bedroom&&b.done.sleep,'home')
  }
  console.log('people',saved.townsfolk.length,'jobs',occupations.length,'failures',faults.length,JSON.stringify(faults.slice(0,20)))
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
