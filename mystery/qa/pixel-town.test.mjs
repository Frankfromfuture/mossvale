import {test} from 'node:test'
import assert from 'node:assert/strict'
import {houses,objects,places,games,closest,dist,route,canWalk} from '../src/town/world.js'
import {Interior} from '../src/town/room.js'
import {Life,climate} from '../src/town/life.js'
import {readFileSync} from 'node:fs'
import {createHash} from 'node:crypto'

test('The original engine drives a connected town, errands, rain and crops',()=>{
  const data=readFileSync(new URL('../src/town/vendor/engine.js',import.meta.url))
  const blob=createHash('sha1').update('blob '+data.length+'\0').update(data).digest('hex')
  assert.equal(blob,'0d485d59d6dfc5b49ca264b6a52b50c35992b124')
  const town=new Life(),{s,hero,people}=town
  assert.deepEqual([houses.length,objects.length,people.length,games.filter(g=>g.official).length,games.length],[20,61,24,8,12])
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

test('All doors lead to a walkable interior with reachable furnishings and an exit',()=>{
  const town=new Life()
  town.s.speed=0
  for(const b of houses){
    const room=new Interior(town,b)
    const outdoors={...town.s.hero}
    assert.equal(room.s.interior.id,b.id)
    for(const o of room.fixtures){
      room.visit(o)
      let hit
      for(let j=0;j<150&&!hit;j++)hit=room.update(.08,0,0)
      assert.equal(hit?.id,o.id,b.name+' · '+o.name)
      assert.ok(dist(room.hero,o.door)<.4,b.name)
      if(o.i!==3)assert.equal(room.grid.canWalk(o.x,o.y),false,b.name+' · solid furniture')
      assert.ok(room.art.tag.includes(301+o.i),o.name+' · visible')
    }
    assert.deepEqual(town.s.hero,outdoors)
  }
})
