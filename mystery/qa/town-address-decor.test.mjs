import {test} from 'node:test'
import assert from 'node:assert/strict'
import {rooms,dist,floorPoint,floorPath} from '../src/town/world.js'
import {makeRoom} from '../src/town/room.js'

test('每栋建筑有自己的用色，整面陈列柜只占连续墙格',()=>{
  const finishes=new Set()
  for(const room of rooms){
    const {scheme:p,wall}=room.floors[0].decor
    const key=[p.wood,p.plaster,p.floor,p.cloth,p.trim,p.accent].join()
    assert.ok(!finishes.has(key),room.house.id)
    finishes.add(key)
    assert.equal(wall.length,5)
    if(wall.includes('#'))assert.match(wall,/^[^#]*#{2,3}[^#]*$/)
  }
})

test('逐层绘制家具，检查交互标记和从门口或楼梯到家具的路径',()=>{
  const errors=[]
  let layers=0,items=0
  for(const room of rooms)for(const f of room.floors){
    const {level}=f,art=makeRoom(room,level)
    const from=floorPoint(level?room.landings[1]:room.entry,level)
    for(const o of f.fixtures){
      const end=floorPath(from,o,level).at(-1)||from
      if(!art.tag.includes(301+o.i))errors.push(o.id+' invisible')
      if(dist(end,o.door)>.73)errors.push(o.id+' inaccessible')
      items++
    }
    layers++
  }
  assert.deepEqual(errors,[])
  console.log(rooms.length,'addresses,',layers,'floors,',items,'fixtures')
})
