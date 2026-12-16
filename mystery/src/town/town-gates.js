import {townGates,bridgeHalf,deckRise} from './avenues.js'
import {cream,tint,iron,brass,timber,deep} from './raster.js'
import {hash} from './world.js'

const granite=0xa49781,cap=0xe1c99e,slate=0x29565a

// Twin lanterns frame the view along the avenue. Leave the centre open so
// neither the roof nor its hit area hides a traveller passing underneath.
function lantern(A,{x,y},side){
  A.box(x,y,0,1.22,1.22,.26,granite)
  for(let i=0;i<6;i++)A.box(x,y,.26+i*.31,.94,.94,.3,i%2?0xc2b299:0xb6a48b)
  A.box(x,y,2.12,1.17,1.17,.15,cap)
  A.box(x,y,2.27,1.06,1.06,.16,timber)
  A.lampGlass(x,y,2.43,.8,.8,.87,0xffd48a)
  for(const u of [-.4,.4])for(const v of [-.4,.4])A.box(x+u,y+v,2.4,.1,.1,.96,iron)
  A.box(x,y,3.3,1.35,1.35,.13,deep)
  for(let i=0;i<4;i++){
    const r=1.34-i*.27
    A.box(x,y,3.43+.13*i,r,r,.14,tint(slate,1+.08*i))
  }
  A.round(x,y,3.94,.12,.31,brass,6,.04)
  // Enamel shield with an inlaid cross on both visible faces.
  for(const front of [true,false]){
    const panel=(w,h,z,c,d)=>A.box(x+(front?0:d),y+(front?d:0),z,front?w:.04,front?.04:w,h,c)
    panel(.73,.96,.79,brass,.48)
    panel(.64,.85,.85,side<0?0xb0352e:0x1c6257,.51)
    panel(.49,.14,1.2,cream,.54)
    panel(.14,.51,1.02,cream,.54)
  }
}
export function drawGates(A){
  for(const g of townGates){
    const {y,side,start,end}=g
    const at=(d,v,z=0)=>[side*d,y+v,deckRise(g,d)+z]
    const origin=Math.abs(g.x)
    // The ramp and the avatar sample the same low arch. Each half-metre
    // course meets its neighbour even at the crest.
    for(let d=origin;d<end+2;d+=.5){
      const a=d+.5,r=bridgeHalf
      const stone=tint(0xc9b697,.95+.093*hash(d,side))
      A.quad(at(d,-r),at(a,-r),at(a,r),at(d,r),stone)
      A.line(at(d,-r),at(d,r),0xa99a85)
      for(let k=-2;k<=2;k++){
        const v=.8*k+(d%1?.2:-.2)
        A.line(at(d,v),at(a,v),0xb6a58d)
      }
      for(const sign of [-1,1]){
        const v=r*sign
        // Spring the arch from solid abutments at the waterline.
        const foot=t=>[side*t,y+v,Math.max(-1.37,.28-.033*(t-(start+end)*.5)**2)]
        A.quad(at(d,v),at(a,v),foot(a),foot(d),tint(granite,.74+hash(d,sign)*.16))
        A.line(at(d,v),foot(d),0x756955)
        A.line(foot(d),foot(a),0x796849,2)
        A.line(at(d,v,.04),at(a,v,.04),cap,3)
        if(d<start||d>=end)continue
        const post=(d-start)%3===0
        A.box(...at(d,v),post?.39:.078,post?.39:.078,post?.88:.73,post?granite:iron)
        if(post)A.box(...at(d,v,.88),.48,.48,.13,cap)
        for(const h of [.24,.75])A.line(at(d,v,h),at(a,v,h),h>.5?timber:iron,h>.5?3:1)
      }
    }
    for(const sign of [-1,1]){
      A.box(...at(end,sign*bridgeHalf),.48,.48,.87,granite)
      A.box(...at(end,sign*bridgeHalf,.87),.58,.58,.16,cap)
    }
    A.id=g.tag
    for(const p of g.pillars)lantern(A,p,side)
    A.id=0
  }
}
