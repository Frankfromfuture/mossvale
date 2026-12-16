import {test} from 'node:test'
import assert from 'node:assert/strict'
import {Life} from '../src/town/life.js'
import {byId,rooms,roomAt,dist,route,closest} from '../src/town/world.js'
import {shopPrice} from '../src/town/farm.js'
import {action} from '../src/town/action-icons.js'
import {lodgings} from '../shared/town-special.mjs'
import {makeRoom} from '../src/town/room.js'

test('Groceries are paid for at the stall and cooked in an accessible home kitchen',()=>{
  for(const id of lodgings){
    const r=rooms[byId[id].i],k=r.kitchen,art=makeRoom(r)
    for(const kind of ['kitchen','table']){
      const spot=r.fixtures.find(o=>o.kind===kind)
      assert.ok(art.tag.includes(301+spot.i),id+' '+kind)
    }
    for(const stop of [k.prep,k.cook,...k.chairs]){
      const a=closest(r.entry),b=closest(stop)
      assert.ok(roomAt(b)===r&&dist(stop,b)<.66&&route(a,b).length,id+' '+JSON.stringify(stop))
    }
  }
  let life=new Life({minutes:894,mode:0,speed:0,smallTalk:false})
  const phase=new Map(),paid=new Map(),complete=[]
  let reload
  while(life.s.minutes<1280){
    life.time(1)
    const stoves=new Set()
    for(const p of life.townsfolk){
      const b=p.book,e=b.errand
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
        assert.ok(b.stock[e.key]>0)
        if(p.stage==='cook'){
          assert.equal(action(life,p)[0],'grill')
          assert.ok(!stoves.has(p.home),p.home)
          stoves.add(p.home)
        }
      }
      if(p.stage==='serve'&&b.done.dinner&&steps.at(-1)==='cook'){
        assert.equal(roomAt(p)?.house.id,p.home)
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
  console.log(JSON.stringify({homes:lodgings.length,paid:paid.size,cooked:complete.length,reload,steps:phase.get(reload)}))
  assert.ok(reload&&complete.includes(reload))
  assert.deepEqual(phase.get(reload),['pick','pay','store','rest','prep','cook','serve','rest'])
  assert.ok(complete.length>=20)
})
