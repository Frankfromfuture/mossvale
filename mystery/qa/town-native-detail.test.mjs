import {test} from 'node:test'
import assert from 'node:assert/strict'
import {rooms,byId} from '../src/town/world.js'
import {makeRoom} from '../src/town/room.js'
import {RoomLight} from '../src/town/room-light.js'
import {Daylight} from '../src/town/daylight.js'
import {roomGrid,packed} from '../src/town/room-sampling.js'
import {displayGrid,pixelOffset,roomRect} from '../src/town/display-grid.js'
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
  for(const zoom of [1,2])for(const [vw,vh,dpr] of [[1200,800,2],[390,844,2],[411,923,2.625]]){
    const {width,height,cols,rows}=displayGrid(vw,vh,dpr,pitch)
    assert.ok(width>=Math.round(vw*dpr)&&height>=Math.round(vh*dpr))
    const grid=roomGrid({...room,center:[1843.625,1086.375]},plane,1/zoom)
    const [x0,y0,dw,dh]=roomRect({...grid,canvas:{width:w,height:h}},width/cols,height/rows)
    assert.ok(Number.isInteger(x0)&&Number.isInteger(y0))
    if(vw===1200){
      assert.equal(dw,w*zoom*2)
      assert.equal(dh,h*zoom*2)
    }
    const hits=new Set()
    for(let y=0;y<dh;y++)for(let x=0;x<dw;x++){
      const col=Math.floor((x+.5)*w/dw),row=Math.floor((y+.5)*h/dh)
      if(z[row*w+col]>=-.03)hits.add(row*w+col)
    }
    assert.equal(hits.size,count)
  }
})

test('街景采用整格取样，移动镜头不改变相邻窗格的宽度',()=>{
  const {width,height,cols,rows}=displayGrid(1200,800,2,X*Math.SQRT2/10)
  for(const zoom of [1,2]){
    assert.equal(width/cols*zoom,3*zoom)
    assert.equal(height/rows*zoom,3*zoom)
  }
  // At fractional zoom compare the *same* world edge, including pans
  // across the zero coordinate. The screen translation must be integral.
  for(const [w,h] of [[1440,900],[390,844]]){
    const {pixel,width,height,cols,rows}=displayGrid(w,h,2,X*Math.SQRT2/10)
    assert.ok(width>=w*2&&height>=h*2)
    for(let cell=-64;cell<=64;cell++){
      const shift=pixelOffset(cell,pixel)
      assert.ok(Math.abs(shift)<.5)
      for(const [edge,span,count] of [[77,width,cols],[98,height,rows]]){
        assert.ok(shift+count*pixel>span-.5)
        const fromMap=Math.round(edge*pixel)-Math.round(cell*pixel)
        assert.equal(Math.round((edge-cell)*pixel+shift),fromMap)
        const layer={left:edge-cell,top:edge-cell,canvas:{width:1,height:1},unit:1}
        assert.equal(roomRect(layer,pixel,pixel,{x:cell,y:cell})[0],fromMap)
      }
    }
  }
})
