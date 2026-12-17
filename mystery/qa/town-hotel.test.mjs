import {test} from 'node:test'
import assert from 'node:assert/strict'
import {Life,walk} from '../src/town/life.js'
import {rooms,byId,canStand,dist,roomAt} from '../src/town/world.js'
import {makeRoom} from '../src/town/room.js'
import {dayVisitors,hotelKeys,guestHouses} from '../shared/town-visitors.mjs'

test('山雀旅店二至四楼客房可达，八天轮住一人一间，读档保留房号',()=>{
  const inn=rooms[byId.inn.i],decks=inn.floors.slice(1),beds=decks.flatMap(f=>f.suites)
  assert.deepEqual(beds.map(o=>o.number),hotelKeys)
  assert.equal(beds.length,12)
  assert.equal(inn.floors[0].decor.feature,'lounge')
  let life=new Life({mode:0,minutes:0,hero:inn.entry,interior:{id:'inn',level:0,x:0,y:3.4},townPlan:7})
  for(const {level,fixtures,suites} of decks){
    assert.equal(suites.length,4)
    const art=makeRoom(inn,level)
    for(const o of fixtures)assert.ok(art.tag.includes(301+o.i),o.id)
    for(const suite of suites){
      life.visit(suite)
      while(life.hero.path.length){
        walk(life.hero,.08)
        if(!life.hero.flight)assert.ok(canStand(life.hero,life.hero.level),suite.id)
      }
      assert.equal(life.hero.level,level)
      assert.ok(dist(life.hero,suite.door)<.15)
    }
  }
  life.visit(inn.fixtures[0]);walk(life.hero,500)
  assert.equal(life.hero.level,0)
  assert.ok(dist(life.hero,inn.fixtures[0].door)<.6)
  life.target=null
  const seen=new Map(),stays=new Set(),satellites=new Set()
  let peak=0,nights=0
  for(let step=0;step<8*144;step++){
    life.time(10)
    const rented=life.visitors.filter(p=>p.room)
    peak=Math.max(peak,rented.length)
    assert.equal(new Set(rented.map(p=>p.room)).size,rented.length)
    for(const p of life.visitors){
      assert.ok(guestHouses.includes(p.home))
      if(p.home!=='inn')satellites.add(p.home)
      else assert.ok(hotelKeys.includes(p.room))
      seen.set(p.id,p.home)
      if(life.s.minutes%1440!==1430)continue
      assert.equal(roomAt(p)?.house.id,p.home,p.name)
      assert.equal(p.level,p.bedroom,p.name)
      if(p.room){
        const bed=beds.find(o=>o.number===p.room)
        assert.equal(p.level,bed.level)
        assert.ok(dist(p,bed.door)<.17,p.name+' '+p.room)
        stays.add(p.id)
      }
    }
    if(life.s.minutes%1440===1430)nights++
    if(life.s.minutes===1430){
      life.savePositions()
      const saved=new Life(JSON.parse(JSON.stringify(life.s)))
      for(const p of rented){
        const q=saved.visitors.find(q=>q.id===p.id)
        assert.equal(q.room,p.room)
        assert.ok(dist(q,p)<.01)
      }
      life=saved
    }
  }
  assert.equal(seen.size,dayVisitors.length)
  assert.equal(stays.size,25)
  assert.equal(satellites.size,7)
  assert.ok(peak<beds.length)
  console.log({nights,hotel:stays.size,specialty:satellites.size,peak,free:beds.length-peak})
})

test('旧档五楼玩家落在四楼，原住客改住空房，其他人的房号保留',()=>{
  const inn=rooms[byId.inn.i],life=new Life({minutes:1430,mode:0,townPlan:7})
  life.savePositions()
  const state=structuredClone(life.s)
  state.interior={id:'inn',level:4,x:0,y:0}
  const [removed,...others]=life.visitors.filter(p=>p.room)
  const old=state.visits[removed.id]
  old.room=501
  old.position.level=4
  const restored=new Life(state)
  assert.equal(restored.room,inn)
  assert.equal(restored.hero.level,3)
  const guest=restored.visitors.find(p=>p.id===removed.id)
  assert.ok(hotelKeys.includes(guest.room))
  assert.equal(guest.level,guest.bedroom)
  const suite=inn.floors[guest.level].suites.find(o=>o.number===guest.room)
  // At night a relocated guest saves the walkable bedside spot in that suite.
  assert.equal(roomAt(guest),inn)
  assert.ok(dist(guest,guest.berth.approach)<.17)
  assert.ok(dist(guest,suite)<1.15)
  for(const p of others){
    assert.notEqual(p.room,guest.room)
    assert.equal(restored.visitors.find(q=>q.id===p.id).room,p.room)
  }
})

test('从旅店上阳台、在晒台读档后沿原梯返回四楼',()=>{
  const inn=rooms[byId.inn.i],deck=inn.terrace,top=inn.floors.at(-1)
  const up=top.fixtures.find(o=>o.steps===1)
  const life=new Life({mode:0,minutes:650,townPlan:9,interior:{id:'inn',level:0,x:0,y:3.4}})
  life.visit(up)
  const stops=life.hero.path.filter(p=>p.end)
  assert.deepEqual(stops.map(p=>p.level),[1,2,3,4])
  assert.equal(stops.at(-1).rise,deck.z)
  walk(life.hero,500);life.locate()
  assert.equal(life.terrace,deck)
  assert.ok(canStand(life.hero,deck.level))
  const restored=new Life(structuredClone(life.s))
  assert.equal(restored.terrace,deck)
  assert.equal(restored.hero.rise,deck.z)
  restored.visit(deck.fixtures[0])
  walk(restored.hero,500);restored.locate()
  assert.equal(restored.hero.level,top.level)
  assert.equal(restored.hero.rise,top.z)
  assert.ok(dist(restored.hero,inn.landings[0])<.2)
  assert.equal(restored.s.interior.terrace,undefined)
})
