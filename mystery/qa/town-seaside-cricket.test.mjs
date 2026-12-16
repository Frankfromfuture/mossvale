import test from 'node:test'
import assert from 'node:assert/strict'
import {Life} from '../src/town/life.js'
import {fields,byId,rooms,dist,canWalk,roomAt,sand,ocean,route,trees,palms} from '../src/town/world.js'
import {pitch} from '../src/town/venues.js'

test('椰湾东滩的球场与磨坊后街的贝铺共用地图和步行入口',()=>{
  const game=fields.find(g=>g.id==='cricket'),shop=byId.shellshop
  assert.equal(game.district,'椰湾东滩')
  assert.deepEqual([game.x,game.y],[37.5,39.5])
  assert.deepEqual([shop.x,shop.y],[-36.5,-26.5])
  for(const dx of [-pitch.w/2,0,pitch.w/2])for(const dy of [-pitch.d/2,0,pitch.d/2]){
    const x=game.x+dx,y=game.y+dy
    assert.ok(sand(x,y)&&!ocean(x,y)&&!roomAt({x,y}))
  }
  assert.ok(![...trees,...palms].some(t=>Math.abs(t.x-game.x)<game.rx&&Math.abs(t.y-game.y)<game.ry))
  for(const door of [game.door,shop.door])assert.ok(canWalk(door.x,door.y))
  const path=route(shop.door,game.door)
  assert.ok(path.length&&dist(path.at(-1),game.door)<.4)
})

test('旧球场上的室外存档留在街边，贝铺室内存档随店搬迁',()=>{
  const b=byId.shellshop,room=rooms[b.i],old={townPlan:7,minutes:525,mode:0,records:{cricket:14}}
  const street=new Life({...old,hero:{x:-36.3,y:-26.4}})
  assert.ok(!street.room&&dist(street.hero,b.door)<.1)
  assert.equal(street.s.records.cricket,14)
  const saved=room.local(room.entry)
  const visit=new Life({...old,hero:{x:37.5,y:39.5},interior:{id:b.id,level:0,...saved}})
  assert.equal(visit.room?.house.id,b.id)
  assert.ok(dist(visit.hero,room.entry)<.1)
})
