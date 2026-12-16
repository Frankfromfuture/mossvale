import {test} from 'node:test'
import assert from 'node:assert/strict'
import {rooms,byId} from '../src/town/world.js'
import {makeRoom} from '../src/town/room.js'
import {RoomLight,windowLight,visible} from '../src/town/room-light.js'
import {direction} from '../src/town/solar.js'
import {Daylight} from '../src/town/daylight.js'

function scene(id,level=0){
  const room=rooms[byId[id].i],floor=room.floors[level]
  return new RoomLight(room,{...floor,art:makeRoom(room,level)})
}
test('农舍窗格随日照转向，桌面挡光，关灯后保留月光和柴炉',()=>{
  const room=scene('farmstead'),a=room.art,table=room.sources.find(l=>l.kind==='table')
  const state={minutes:1260,lamps:{}},night=new Daylight().sample(state,0,0)
  assert.ok(room.sources.some(l=>l.kind==='fire'))
  assert.ok(a.obstacle(table.x,table.y)>1)
  assert.equal(visible(a,.16,2.4,1,table.x,table.y,table.localZ),1)
  assert.ok(visible(a,table.x,table.y-2,.15,table.x,table.y+2,.15)<.2)
  const mask=[0,0,0,0]
  room.prepare(night,state)
  let bright=0,dark=0,moon=0
  for(let i=0;i<a.z.length;i++){
    if(a.z[i]<0||a.z[i]>.16)continue
    const {x,y}=a.world(i%a.w+.5,(i/a.w|0)+.5,a.z[i])
    for(const n of [0,1]){
      if(windowLight(a,x,y,a.z[i],direction(n?6:0))>.5)mask[n*2+(x>0?1:0)]++
    }
    if(windowLight(a,x,y,a.z[i],{x:1.34,y:-.36})>.5)moon++
    bright+=room.colour(i,a.color[i],0)>>16
  }
  state.lamps.farmstead=false
  room.prepare(night,state)
  for(let i=0;i<a.z.length;i++)if(a.z[i]>=0&&a.z[i]<=.16)dark+=room.colour(i,a.color[i],0)>>16
  assert.ok(mask[1]>100&&mask[2]>100&&mask[1]>mask[0]&&mask[2]>mask[3])
  assert.ok(bright>dark*1.1&&moon>100)
  console.log({mask,moon,ratio:bright/dark})
})
test('客房光源跟随楼层，四间客房各有一盏床头灯',()=>{
  const lights=scene('inn',2)
  assert.ok(lights.floor>0)
  for(const kind of ['reading','standing','wall']){
    const lamps=lights.sources.filter(l=>l.kind===kind)
    assert.equal(lamps.length,kind==='reading'?4:2)
    assert.ok(lamps.every(l=>l.z>0&&l.z<lights.room.pitch))
  }
})
