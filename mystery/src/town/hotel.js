import {roomNumber,roomsPerFloor} from '../../shared/town-visitors.mjs'
// The guest floors share a corridor and stairwell. All dimensions below are
// in local room coordinates, also used by furniture and pedestrian routing.
const quilts=[[0x4a7d80,0x993e52,0x456552,0xb06c31],[0x3a5686,0x7679a5,0x276575,0x488e9a],[0x86475b,0x813040,0xa55630,0xad8544]]
export const guestQuilt=(level,index)=>quilts[level-1][(index+level-1)%4]
const width=4.5
export const cabins=Array.from({length:roomsPerFloor},(_,i)=>{
  const x=-6.45+(i%2)*width,dir=i<2?-1:1
  const door=x+3.06,y=dir*3.02
  return {index:i,x,dir,door,y,bed:{x:x+1.19,y,w:1.58,d:3.08},
    cabinet:{x:x+3.67,y:dir*4.17,w:1.14,d:.9},pillow:{x:door,y:dir*2.85}}
})
export const dividers=[-1.95,2.55]
export function suitePlan(b,level,z,world,fixtures){
  const suites=cabins.map(c=>{
    const number=roomNumber(level,c.index)
    return {id:'inn-'+number,number,name:String(number),kind:'suite',house:b,type:'furniture',level,
      ...world(c.bed),z:z+b.scale*1.6,w:c.bed.w*b.scale,d:c.bed.d*b.scale,
      door:world(c.pillow),cabin:c}
  })
  fixtures.splice(0,2,...suites.slice(0,2))
  fixtures.push(...suites.slice(2))
  fixtures.forEach((o,i)=>o.i=i)
  return suites
}
export function suiteSpace(x,y,empty=false){
  if(x< -5.97||x>5.95||y< -4.38||y>4.62)return 0
  if(x>3.9&&Math.abs(y)<2.43)return 0
  if(Math.abs(y)>.79&&dividers.some(u=>Math.abs(x-u)<.41))return 0
  if(x<2.75&&Math.abs(Math.abs(y)-1.04)<.38&&!cabins.some(c=>Math.abs(x-c.door)<.62))return 0
  if(empty)return 1
  for(const c of cabins)for(const o of [c.bed,c.cabinet])
    if(Math.abs(o.x-x)<o.w*.5+.3&&Math.abs(o.y-y)<o.d*.5+.31)return 0
  return 1
}
