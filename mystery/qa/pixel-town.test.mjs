import {test} from 'node:test'
import assert from 'node:assert/strict'
import {houses,objects,places,games,closest,dist,route,canWalk,rooms,roomAt} from '../src/town/world.js'
import {makeRoom} from '../src/town/room.js'
import {Life,climate} from '../src/town/life.js'
import {readFileSync} from 'node:fs'
import {createHash} from 'node:crypto'

test('The original engine drives a connected town, errands, rain and crops',()=>{
  const data=readFileSync(new URL('../src/town/vendor/engine.js',import.meta.url))
  const blob=createHash('sha1').update('blob '+data.length+'\0').update(data).digest('hex')
  assert.equal(blob,'0d485d59d6dfc5b49ca264b6a52b50c35992b124')
  const town=new Life(),{s,hero,people}=town
  assert.deepEqual([houses.length,objects.length,people.length,games.filter(g=>g.official).length,games.length],[20,65,24,8,12])
  for(const o of [...places,...games]){
    const path=route(hero,o),end=closest(o.door||o)
    assert.ok(path.length||dist(hero,end)<.1,o.name)
    assert.ok(path.every(p=>canWalk(p.x,p.y)),o.name)
    assert.ok(dist(end,o.door||o)<2.35,o.name)
  }
  const mail=people.find(p=>p.job==='邮差')
  town.visit(mail)
  let got=null
  for(let i=0;i<300&&!got;i++)got=town.update(.08,0,0)
  assert.equal(got,mail)
  s.favours[mail.id]=1
  assert.ok(town.deliver(mail));assert.equal(s.bag.apple,1);assert.equal(s.wallet,40)
  assert.equal(town.deliver(mail),false)
  s.mode=2;s.plots.o14={watered:null};town.time(0)
  assert.equal(climate(s),2);assert.equal(s.plots.o14.watered,s.minutes)
  for(let n=0;n<160;n++)town.update(.25,0,0)
  assert.ok(people.some(p=>p.inside&&p.phase==='rain'))
  s.mode=0;town.update(.05,0,0)
  assert.ok(people.every(p=>p.phase!=='rain'&&(!p.inside||p.phase==='work')))
})

test('Every building shares its threshold, walking grid and camera coordinates with the street',()=>{
  const town=new Life({speed:0})
  function approach(o){
    town.visit(o)
    const path=town.hero.path
    let last={...town.hero}
    for(const p of path){
      const from=roomAt(last),into=roomAt(p)
      if(into!==from){
        const b=(into||from).house
        assert.ok(Math.abs(p.x-b.x)<1.3&&p.y>b.y+b.d/2-.65,b.name+' · doorway')
      }
      last=p
    }
    let hit
    for(let j=0;j<480&&!hit;j++){
      const before={...town.hero}
      hit=town.update(.06)
      assert.ok(dist(before,town.hero)<.46,'continuous travel')
    }
    assert.equal(hit?.id,o.id,o.name)
  }
  for(const r of rooms){
    const b=r.house
    approach(b)
    assert.equal(town.room?.house,b,b.name)
    const art=makeRoom(b)
    for(const o of r.fixtures){
      approach(o)
      assert.ok(dist(town.hero,o.door)<.73,b.name+' · '+o.name)
      if(o.i!==3)assert.equal(canWalk(o.x,o.y),false,b.name+' · solid furniture')
      assert.ok(art.tag.includes(301+o.i),o.name+' · visible')
    }
    assert.ok(!town.s.interior&&!town.room,b.name+' · left by the door')
  }
  const resumed=new Life({interior:{id:'bread',x:0,y:4.25},wallet:47})
  assert.equal(resumed.room?.house.id,'bread')
  assert.equal(resumed.s.wallet,47)
  assert.ok(dist(resumed.hero,resumed.room.entry)<.6)
})
