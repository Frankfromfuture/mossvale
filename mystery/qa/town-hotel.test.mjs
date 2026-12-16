import {test} from 'node:test'
import assert from 'node:assert/strict'
import {Life,walk} from '../src/town/life.js'
import {rooms,byId,canStand,dist,roomAt} from '../src/town/world.js'
import {makeRoom} from '../src/town/room.js'
import {dayVisitors,hotelKeys,guestHouses} from '../shared/town-visitors.mjs'

test('山雀旅店四层客房可达，八天轮住一人一间，读档保留房号',()=>{
  const inn=rooms[byId.inn.i],decks=inn.floors.slice(1),beds=decks.flatMap(f=>f.suites)
  assert.deepEqual(beds.map(o=>o.number),hotelKeys)
  assert.equal(beds.length,16)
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
  assert.ok(peak<16)
  console.log({nights,hotel:stays.size,specialty:satellites.size,peak,free:16-peak})
})
