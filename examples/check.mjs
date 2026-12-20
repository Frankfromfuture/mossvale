import assert from 'node:assert/strict'
import {readFileSync,existsSync} from 'node:fs'
import {runInNewContext} from 'node:vm'
import {displayGrid,pixelOffset} from '../engine/display-grid.mjs'
import {companyScore,meetingEffects,affinityTier} from '../interaction/relationships.mjs'
import {talkMotion} from '../interaction/talk-motion.mjs'

const file=path=>new URL('../'+path,import.meta.url)
const canvas={getContext:()=>({createImageData:(w,h)=>({data:new Uint8ClampedArray(w*h*4)})})}
const scene={matchMedia:()=>({matches:false}),window:{},document:{getElementById:()=>canvas}}
runInNewContext(readFileSync(file('engine/engine.js'),'utf8'),scene)
const {sx,sy}=scene.project(2,-3,0)
const {x,y}=scene.unproject(sx,sy)
assert(Math.abs(x-2)<1e-6 && Math.abs(y+3)<1e-6)
const grid=displayGrid(844,390,2,2,true)
assert(grid.width>=1688 && grid.height>=780)
assert.equal(pixelOffset(.125,grid.pixel),.25)

const a={id:'a',x:0,y:0,type:'ENFP',visit:'park',book:{mood:70,links:{}}}
const b={id:'b',x:1,y:1,type:'INTJ',visit:'park',book:{mood:35,links:{}}}
assert.equal(companyScore(a,b),8)
assert.deepEqual(meetingEffects(a,b),{gain:5,lift:12,otherLift:15})
assert.deepEqual([30,31,61,81].map(affinityTier),[0,1,2,3])
const talk=talkMotion(a,b,0,()=>.5)
talk.speak(a,'Hello!',0)
assert(talk.frame(a,.1).speaking && !talk.frame(b,.1).speaking)
assert(!talk.frame(a,.6).speaking)
console.log('Projection, pixel grid, encounters and speech timing passed.')

const wasm=file('hybrid/paths.wasm')
if(existsSync(wasm)){
  const {instance}=await WebAssembly.instantiate(readFileSync(wasm))
  const f=instance.exports
  const buf=f.memory.buffer, n=515*515
  const cost=new Float32Array(buf,f.cost.value,n)
  const restricted=new Uint8Array(buf,f.restricted.value,n)
  const start=515*10+10
  cost.fill(1,start,start+4)
  assert.equal(f.search(start,start+3,1,1),-1)
  assert.equal(f.search(start,start+3,1,8),3)
  assert.deepEqual([...new Int32Array(buf,f.result(),3)],[start+3,start+2,start+1])
  restricted[start+1]=1
  assert.equal(f.route(start,start+3,1),0)
  assert.equal(f.route(start,start+3,0),3)
  console.log('A* budget, path order and restricted cells passed.')
}
