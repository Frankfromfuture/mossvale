import {test} from 'node:test'
import assert from 'node:assert/strict'
import {rooms,byId} from '../src/town/world.js'
import {makeRoom} from '../src/town/room.js'
import {RoomLight} from '../src/town/room-light.js'
import {Daylight} from '../src/town/daylight.js'
import {roomGrid,packed} from '../src/town/room-sampling.js'
import {X} from '../src/town/raster.js'

test('杉树小学在两档倍率的显示网格都覆盖整张室内图，窗光仍随时间变化',()=>{
  const room=rooms[byId.school.i],art=makeRoom(room,0)
  const plane={...room.floors[0],art}
  const {w,h,z}=art
  const count=z.reduce((n,d)=>n+(d>=-.03),0)
  const light=new RoomLight(room,plane)
  const s={minutes:637,lamps:{}}
  light.prepare(new Daylight().sample(s,0,0),s)
  let varied=0
  for(let i=0;i<z.length;i++)if(z[i]>=-.03){
    const c=light.colour(i,art.color[i],0)
    const value=packed(c)
    assert.equal((value&255)<<16|value&65280|(value>>16&255),c)
    if(c!==light.colour(i,art.color[i],1))varied++
  }
  assert.ok(varied>0)
  const pitch=X*Math.SQRT2/10
  for(const zoom of [1,2])for(const density of [2,zoom===1?pitch:4/3]){
    const step=pitch/(zoom*density)
    assert.ok(step<=1)
    const grid=roomGrid({...room,center:[1843.625,1086.375]},plane,step)
    const ratio=Math.ceil(1/grid.unit),hits=new Set()
    const x0=Math.floor(grid.left*ratio),y0=Math.floor(grid.top*ratio)
    const x1=Math.ceil((grid.left+w*grid.unit)*ratio),y1=Math.ceil((grid.top+h*grid.unit)*ratio)
    for(let y=y0;y<y1;y++)for(let x=x0;x<x1;x++){
      const col=grid.col((x+.5)/ratio-.5),row=grid.row((y+.5)/ratio-.5)
      if(col>=0&&col<w&&row>=0&&row<h&&z[row*w+col]>=-.03)hits.add(row*w+col)
    }
    assert.equal(hits.size,count)
  }
})
