import {test} from 'node:test'
import assert from 'node:assert/strict'
import {Cutaway,coverAlpha} from '../src/town/cutaway.js'
import {blendPixel} from '../src/town/raster.js'

test('当前楼层前墙比楼上和屋顶更实，进入二层会重新划分前墙',()=>{
  const school={h:5.6}
  const alpha=(z,lift=0)=>coverAlpha(school,2.8,lift,z,true,true)
  assert.ok(alpha(1)>alpha(4)&&alpha(4)>alpha(6)&&alpha(6)>0)
  assert.equal(alpha(4,2.8),alpha(1))
  assert.ok(coverAlpha(school,2.8,0,6,true,false)>alpha(6))
  assert.ok(coverAlpha(school,2.8,0,8,false,true)>alpha(1))
})

test('书桌只在实际挡住人的像素上变淡，保留前方人物、地板和点击深度',()=>{
  const c=Object.create(Cutaway.prototype)
  const view={air:{inside:[1,1,1,1,0,1]},heights:[1,1,1,0,2,2],plane:{z:0}}
  const bg=0xff775533,shirt=0xffaabbcc
  const E={W:6,H:1,zb:new Float32Array([2,2,2,2,2,4]),bakedZ:new Float32Array(6).fill(2),pix:new Uint32Array(6).fill(bg)}
  c.beforeActor(view,E,{sx:3,sy:0},1)
  assert.deepEqual([...E.zb],[-Infinity,-Infinity,-Infinity,2,2,4])
  E.zb[0]=1;E.zb[1]=3;E.pix[0]=E.pix[1]=shirt
  c.afterActor(E)
  assert.deepEqual([...E.zb],[2,3,2,2,2,4])
  assert.deepEqual([...E.pix],[blendPixel(shirt,bg,110)>>>0,shirt,bg,bg,bg,bg])
})
