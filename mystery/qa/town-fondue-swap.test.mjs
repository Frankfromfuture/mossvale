import test from 'node:test'
import assert from 'node:assert/strict'
import {byId,rooms,inside,objects,trees,canWalk,street,route,dist} from '../src/town/world.js'
import {Life} from '../src/town/life.js'

test('奶酪锅店和杉树小学互换地块，两条门前小径接入各自的横街',()=>{
  const {fondue,school}=byId
  for(const [b,x,y,lane,counter] of [[fondue,-9,-30.5,-23.5,'红铜奶酪锅'],[school,-9.5,-42,-36.5,'讲台']]){
    assert.deepEqual([b.x,b.y],[x,y])
    assert.equal(rooms[b.i].fixtures[0].name,counter)
    assert.ok(![...objects,...trees].some(o=>inside(b,o.x,o.y,o.r)))
    for(let v=b.door.y;v<=lane;v+=.25)assert.ok(canWalk(x,v)&&street(x,v)<0)
  }
  const path=route(fondue.door,school.door)
  assert.ok(path.length&&dist(path.at(-1),school.door)<.4)
})

test('换址前的室内存档跟随建筑，原奶酪锅店墙外的存档留在新校门外',()=>{
  const {fondue,school}=byId
  for(const [b,previous] of [[school,fondue],[fondue,school]]){
    const room=rooms[b.i]
    const life=new Life({townPlan:8,hero:{x:previous.x,y:previous.y},interior:{id:b.id,level:0,...room.local(room.entry)}})
    assert.equal(life.room,room)
    assert.ok(dist(life.hero,room.entry)<.1)
  }
  const street=new Life({townPlan:8,hero:{x:-13.75,y:-42}})
  assert.ok(!street.room&&dist(street.hero,school.door)<.1)
})
