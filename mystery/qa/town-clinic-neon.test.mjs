import {test} from 'node:test'
import assert from 'node:assert/strict'
import {rooms,byId,dist,floorPoint,floorPath} from '../src/town/world.js'
import {makeRoom} from '../src/town/room.js'
import {roomGrid} from '../src/town/room-sampling.js'
import {lightBar} from '../src/town/venue-light.js'

function furnished(id,level=0){
  const room=rooms[byId[id].i],art=makeRoom(room,level)
  const start=floorPoint(level?room.landings[1]:room.entry,level)
  for(const o of room.floors[level].fixtures){
    assert.ok(art.tag.includes(301+o.i),o.name)
    assert.ok(dist(floorPath(start,o,level).at(-1)||start,o.door)<.73,o.name)
  }
  return art
}

test('白桦诊所两层以白灰为主，药柜、诊床和楼梯仍可达',()=>{
  for(const level of [0,1]){
    const a=furnished('clinic',level)
    let count=0,pale=0
    for(let i=0;i<a.z.length;i++)if(a.z[i]>=0){
      const c=a.color[i],r=c>>16,g=c>>8&255,b=c&255
      ++count
      if(Math.min(r,g,b)>145&&Math.max(r,g,b)-Math.min(r,g,b)<40)++pale
    }
    assert.ok(pale/count>.5,'neutral interior '+pale/count)
    assert.ok(a.fixedLight&&!a.neon)
  }
})

test('蓝调酒吧三个灯组只照亮室内，减少动态时保持常亮',()=>{
  const a=furnished('bluehour'),W=a.w,H=a.h
  const E={W,H,pix:new Uint32Array(W*H),rgb:(r,g,b)=>0xff000000|b<<16|g<<8|r}
  const inside=a.z.map(z=>z>=0?1:0)
  const view={plane:{art:a,z:0},openRoom:{center:[a.ox,a.oy],house:{scale:1}},air:{inside},cache:{step:1,x:0,y:0}}
  view.cache.grid=roomGrid(view.openRoom,view.plane,1)
  const blocked=a.neon.findIndex(c=>c>0)
  assert.ok(blocked>=0)
  inside[blocked]=0
  const frame=time=>{
    E.pix.fill(0)
    lightBar(view,E,time)
    assert.equal(E.pix[blocked],0)
    return E.pix.slice()
  }
  const first=frame(0),second=frame(.77)
  assert.ok(view.cache.barLights.every(list=>list.length>100))
  assert.ok(first.some((c,i)=>c!==second[i]))
  E.STILL=true
  assert.deepEqual(frame(.1),frame(.89))
})
