import {test} from 'node:test'
import assert from 'node:assert/strict'
import {Life} from '../src/town/life.js'
import {byId,rooms,roomAt,dist,route,closest} from '../src/town/world.js'
import {shopPrice} from '../src/town/farm.js'
import {action} from '../src/town/action-icons.js'
import {families} from '../shared/town-family.mjs'
import {chatFacts} from '../src/town/company.js'
import {cast,rolePrompt} from '../server/town-cast.mjs'
import {residentHomes,residentDraft,profile} from '../shared/town-special.mjs'
import {makeRoom} from '../src/town/room.js'

test('Downstairs kitchens, groceries and family dinners survive a save',()=>{
  for(const id of residentHomes.filter(id=>rooms[byId[id].i].occupied)){
    const r=rooms[byId[id].i],k=r.kitchen,art=makeRoom(r,k.level)
    assert.equal(k.level,0)
    assert.ok(r.fixtures.some(o=>o.steps===1))
    assert.ok(!r.floors[1].fixtures.some(o=>['kitchen','table'].includes(o.kind)))
    for(const kind of ['kitchen','table']){
      const spot=r.floors[k.level].fixtures.find(o=>o.kind===kind)
      assert.ok(art.tag.includes(301+spot.i),id+' '+kind)
    }
    for(const stop of [k.prep,k.cook,...k.chairs]){
      const a=closest(r.entry),b=closest(stop)
      assert.ok(roomAt(b)===r&&dist(stop,b)<.66&&route(a,b).length,id+' '+JSON.stringify(stop))
    }
  }
  let life=new Life({minutes:894,mode:0,speed:0,smallTalk:true})
  assert.equal(new Set(life.people.map(p=>p.home)).size,21)
  assert.equal(life.people.filter(p=>p.work===p.home).length,5)
  const moving=residentDraft(life.people[6])
  moving.details.home='云影画室'
  assert.equal(life.setResident(profile(moving),{}),false)
  const phase=new Map(),paid=new Map(),complete=[]
  const dinners=new Set()
  let reload
  while(life.s.minutes<1280){
    life.time(1)
    const stoves=new Set()
    for(const p of life.people){
      const b=p.book,e=b.errand
      if(p.kin&&b.familyMeal&&!dinners.has(p.id)){
        const q=life.people.find(q=>q.id===p.kin.other)
        assert.equal(q.home,p.home)
        assert.equal(p.level,0)
        assert.equal(p.bedroom,1)
        assert.equal(q.level,p.level)
        assert.equal(roomAt(p)?.house,byId[p.home])
        assert.equal(roomAt(q),roomAt(p))
        assert.equal(p.chatter?.partner,q.id)
        assert.equal(p.chatter?.reply,q.chatter?.reply)
        assert.notEqual(p.destination,q.destination)
        dinners.add(p.id)
      }
      if(!p.stage)continue
      if(!phase.has(p.id))phase.set(p.id,[])
      const steps=phase.get(p.id)
      if(p.stage==='pay'&&!p.walking&&!paid.has(p.id)){
        assert.ok(p.to.kind==='stall'?dist(p,p.to)<3.25:roomAt(p)?.house===p.to)
        paid.set(p.id,{coins:b.coins,n:b.stock[e.key]||0,price:shopPrice(life.s,e.key),vendor:p.to.name})
        assert.equal(action(life,p)[0],'cash')
      }
      if(p.stage==='store'&&steps.at(-1)==='pay'){
        const order=paid.get(p.id)
        assert.equal(b.coins,order.coins-order.price*e.paid)
        assert.equal(b.stock[e.key],order.n+e.paid)
        if(!reload&&p.walking&&p.agenda.rows.find(r=>r.kind==='dinner').atHome)reload=p.id
      }
      if(p.stage==='prep'||p.stage==='cook'){
        if(p.walking)continue
        assert.equal(roomAt(p)?.house.id,p.home)
        assert.equal(p.level,0)
        assert.ok(b.stock[e.key]>0)
        if(p.stage==='cook'){
          assert.equal(action(life,p)[0],'grill')
          assert.ok(!stoves.has(p.home),p.home)
          stoves.add(p.home)
        }
      }
      if(p.stage==='serve'&&b.done.dinner&&steps.at(-1)==='cook'){
        assert.equal(roomAt(p)?.house.id,p.home)
        assert.equal(p.level,0)
        assert.ok(roomAt(p).kitchen.chairs.some(q=>dist(q,p)<.8),p.name+' · '+p.to.name+' · '+JSON.stringify(p.destination))
        assert.equal(b.history.filter(r=>r.what.startsWith('晚饭 · 自制')&&r.amount===0).length,1)
        assert.equal(b.history.filter(r=>r.what.startsWith('买了')).length,1)
        complete.push(p.id)
      }
      if(p.stage==='serve'&&!b.done.dinner)continue
      if(steps.at(-1)!==p.stage)steps.push(p.stage)
    }
    if(reload&&!life.s.loaded){
      life.savePositions()
      life=new Life(JSON.parse(JSON.stringify(life.s)))
      life.s.loaded=true
    }
  }
  console.log(JSON.stringify({homes:residentHomes.length,shared:[...dinners],paid:paid.size,cooked:complete.length,reload,steps:phase.get(reload)}))
  assert.ok(reload&&complete.includes(reload))
  assert.deepEqual(phase.get(reload),['pick','pay','store','rest','prep','cook','serve','rest'])
  const planned=life.people.filter(p=>p.agenda.rows.find(row=>row.kind==='dinner').atHome)
  assert.ok(planned.length>=8)
  for(const p of planned)assert.ok(complete.includes(p.id),p.name)
  assert.deepEqual([...dinners].sort(),families.flatMap(f=>f.members).sort())
  const edit=residentDraft(life.people[21])
  edit.name='小月'
  edit.details.home='旧河图书馆'
  assert.ok(life.setResident(profile(edit),{}))
  life.savePositions()
  const saved=new Life(JSON.parse(JSON.stringify(life.s)))
  assert.equal(saved.people[12].home,'books')
  assert.deepEqual(saved.s.hearts,{})
  for(const p of saved.people.filter(p=>p.kin)){
    const q=saved.people.find(q=>q.id===p.kin.other)
    assert.equal(p.home,q.home)
    assert.equal(p.book.links[q.id],100)
    const state={...chatFacts(saved,p),minute:1280,sky:0,phase:p.phase,favour:0,hearts:0}
    const prompt=rolePrompt(cast.get(p.id),state,'news')
    assert.ok(prompt.includes(p.kin.relation)&&prompt.includes(p.kin.role))
    assert.ok(prompt.includes('同桌吃了晚饭')&&prompt.includes(p.kin.family.talks[p.book.familyTalk.index][0]))
    assert.equal(state.family.name,q.name)
  }
})
