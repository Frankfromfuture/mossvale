import {guestQuilt} from './hotel.js'
import {attached} from './placement.js'
import {look} from './wardrobe.js'
import {smooth} from './motion.js'

const mix=(a,b,t)=>a+(b-a)*t
const ramp=(t,a,b)=>smooth(Math.max(0,Math.min(1,(t-a)/(b-a))))
const turn=(a,b,t)=>a+Math.atan2(Math.sin(b-a),Math.cos(b-a))*t

// Bedding is fitted along the long axis. Use the same local coordinates as
// the pillows, including any turns of the bed or of the entire building.
export function bedFor(room,p){
  const floor=room.floors[p.bedroom]
  const suite=floor.suites?.find(o=>o.number===p.room)
  const bed=suite?floor.parts.get(330+suite.i):floor.fixtures.find(o=>o.kind==='bed')
  if(!bed||bed.removed)return null
  const rect=suite?suite.cabin.bed:floor.decor.side
  const vertical=rect.d>rect.w,length=Math.max(rect.w,rect.d),width=Math.min(rect.w,rect.d)
  const at=(u,v)=>attached(bed,rect.x+(vertical?v:u),rect.y+(vertical?u:v))
  const lane=p.kin?(p.kin.family.members[0]===p.id?-1:1):0
  const side=vertical?(rect.x>0?-1:1):1
  const approach=at(.22+lane*.68,side*(width/2+.67))
  const edge=at(.22+lane*.38,side*(width/2-.15))
  const pillow=at(-length*1.36/4.4,width*.242*lane)
  const tail=at(1,0)
  const yaw=Math.atan2(tail.y-bed.y,tail.x-bed.x)
  const outward=Math.atan2(approach.y-edge.y,approach.x-edge.x)
  const unit=room.house.scale,scheme=floor.decor.scheme
  const cloth=suite?guestQuilt(p.bedroom,suite.cabin.index):scheme.cloth
  return {approach,edge,pillow,yaw,outward,width:width*unit,length:length*unit,
    mattress:1.11*unit,shared:!!lane,cloth,edging:suite?0xd4ab64:scheme.accent}
}

// Only the legal bedside position is saved. The body can move onto the
// mattress without turning furniture into a walkable part of the map.
export function tuckIn(p,minutes){
  if(!p.berth||p.level!==p.bedroom||p.flight||p.path.length)return
  const pose=p.bed??={...p.berth,t:0,start:p.yaw}
  pose.t=Math.min(1,pose.t+minutes/3.2)
}
export function rise(p,minutes){
  if(!p.bed)return minutes
  const left=minutes-p.bed.t*2.72
  if(left<0){
    p.bed.t=-left/2.72
    p.walking=false
    return 0
  }
  p.bed=null
  return left
}

export function bedPose(p,scale){
  const {t,start,edge,pillow,yaw,outward,length,width,shared,mattress}=p.bed
  const {height,build}=look(p)
  const sit=ramp(t,0,.34),swing=ramp(t,.26,.71),recline=ramp(t,.44,.98)
  const angle=turn(turn(start,outward,ramp(t,0,.22)),yaw,swing)
  const size=mix(scale,Math.min(scale,length/(3.36*height),width/(shared?2.06*build:1.42)),sit)
  const pivot=1.23*height,offset=1.4*height*size
  const x=mix(mix(p.x,edge.x,sit),pillow.x+Math.cos(yaw)*offset,swing)
  const y=mix(mix(p.y,edge.y,sit),pillow.y+Math.sin(yaw)*offset,swing)
  const pelvis=mix(pivot*scale,mattress+(.16+.095*recline)*size,sit)
  const pitch=-Math.PI*.5*recline+.16*Math.sin(Math.PI*sit)
  // The foot stays tucked in. The top edge only rises after both feet
  // have turned onto the mattress. Reversing the pose uncovers the legs.
  const cover=ramp(t,.71,.99)
  return {x,y,rise:p.rise+pelvis-pivot*size,size,yaw:angle,sit,swing,recline,cover,
    halfWidth:width*(shared?.242:.477)/size,footEnd:length*.764/size-1.4*height,
    surface:pivot-(.16+.095*recline),cloth:p.bed.cloth,edging:p.bed.edging,
    tilt:{c:Math.cos(pitch),s:Math.sin(pitch),pivot}}
}

// Thighs sit first, then the shins turn onto the mattress independently
// of the reclining torso. Return joints in the torso's own coordinates.
export function bedLeg(pose,side,stance,height){
  const {sit,swing,recline,tilt:{s,c,pivot}}=pose
  const thigh=1.54*sit+.29*Math.sin(Math.PI*swing)+.14*recline
  const shin=.09*sit+1.42*swing-.07*Math.sin(4*swing)*side
  const lateral=side*mix(stance,.16,sit)
  const local=(u,v)=>[u*c-v*s,lateral,(pivot+u*s+v*c)/height]
  const a=.56*height,b=.55*height
  const x=a*Math.sin(thigh),z=-a*Math.cos(thigh)
  const foot=x+b*Math.sin(shin),ankle=z-b*Math.cos(shin)
  return [local(x,z),local(foot,ankle),local(foot+.16*Math.cos(shin),ankle+.16*Math.sin(shin))]
}
