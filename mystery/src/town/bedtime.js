import {guestQuilt} from './hotel.js'
import {attached,rotate} from './placement.js'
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

// The farm uses movable beds, unlike the fixed beds in town. Project the
// pillow, seat and landing from the very same footprint as farmFurniture.
export function homeBed(room,spot,hero){
  const floor=room.floors[spot.level],unit=room.house.scale
  const [dx,dy]=rotate(1,0,((room.house.turn||0)+spot.piece.turn)%4)
  const at=(f,s)=>({x:spot.x+f*dx-s*dy,y:spot.y+f*dy+s*dx})
  const length=2.86*unit,width=1.39*unit
  const f=(hero.x-spot.x)*dx+(hero.y-spot.y)*dy
  const s=(hero.y-spot.y)*dx-(hero.x-spot.x)*dy
  const edge=at(Math.max(-.24*length,Math.min(.39*length,f)),Math.sign(s)*Math.min(Math.abs(s),width*.39))
  const outward=Math.atan2(hero.y-edge.y,hero.x-edge.x)
  const style=look(hero),kit=style.kit
  const carried=style.coat==='pack'||kit&&(kit.rank||kit.pockets||kit.tool||kit.charm||kit.dye||kit.fabric)
  // Leave the bag on a clear patch beside the actual approach, never on
  // the mattress. Prefer the foot of the bed when both sides are free.
  let bag
  if(carried){
    for(const angle of [1,-1,.62,-.62,0]){
      const a=outward+angle*Math.PI/2
      const x=hero.x+.4*Math.cos(a),y=hero.y+.4*Math.sin(a)
      const local=room.local({x,y})
      if(!floor.clear(local.x,local.y))continue
      bag={x,y,side:angle<0?-1:1}
      if((x-hero.x)*dx+(y-hero.y)*dy>=0)break
    }
    bag??={x:hero.x,y:hero.y,side:1}
  }
  return {home:true,t:0,start:hero.yaw,bag,edge,outward,yaw:Math.atan2(dy,dx),width,length,
    pillow:at(-length*1.36/4.4,0),mattress:1.08*unit,cloth:floor.decor.scheme.cloth,
    edging:floor.decor.scheme.accent,focus:{x:(spot.x*2+hero.x)/3,y:(spot.y*2+hero.y)/3,rise:hero.rise}}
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
  const {home,bag}=p.bed
  // A player sets the bag down before sitting. Wait until the head rests
  // on the pillow to draw up the quilt, then pause before closing the eyes.
  const sit=home?ramp(t,.23,.405):ramp(t,0,.34)
  const swing=home?ramp(t,.43,.6):ramp(t,.26,.71)
  const recline=home?ramp(t,.515,.68):ramp(t,.44,.98)
  const angle=turn(turn(start,outward,ramp(t,0,home ? .065 : .22)),yaw,swing)
  // The close-up keeps one scale for the person and their belongings.
  const fit=Math.min(scale,length/(3.36*height),width/(shared?2.06*build:1.42))
  if(home)scale=fit
  const size=mix(scale,fit,sit)
  const pivot=1.23*height,offset=1.4*height*size
  const x=mix(mix(p.x,edge.x,sit),pillow.x+Math.cos(yaw)*offset,swing)
  const y=mix(mix(p.y,edge.y,sit),pillow.y+Math.sin(yaw)*offset,swing)
  const pelvis=mix(pivot*scale,mattress+(.16+.095*recline)*size,sit)
  const bend=bag?ramp(t,.105,.19)*(1-ramp(t,.2,.272)):0
  const pitch=-Math.PI*.5*recline+.16*Math.sin(Math.PI*sit)+.35*bend
  // The foot stays tucked in. The top edge only rises after both feet
  // have turned onto the mattress. Reversing the pose uncovers the legs.
  const cover=home?ramp(t,.69,.868):ramp(t,.71,.99)
  const pose={x,y,rise:p.rise+pelvis-pivot*size-.23*height*size*bend,size,yaw:angle,sit,swing,recline,cover,
    halfWidth:width*(shared?.242:.477)/size,footEnd:length*.764/size-1.4*height,
    surface:pivot-(.16+.095*recline),cloth:p.bed.cloth,edging:p.bed.edging,
    tilt:{c:Math.cos(pitch),s:Math.sin(pitch),pivot}}
  if(!home)return pose
  pose.home=true
  pose.crouch=Math.acos(1-.23*bend/1.11)
  pose.footEnd+=length*.034/size
  pose.lids=ramp(t,.884,.923)
  pose.closed=pose.lids===1
  pose.unhat=t>=.225
  pose.pull=ramp(t,.665,.76)*(1-ramp(t,.83,.88))
  if(bag){
    const slip=ramp(t,.062,.144),lower=ramp(t,.134,.202),side=bag.side
    const front=-.322*build*(1-slip)+.24*Math.sin(Math.PI*lower)
    const lateral=side*.69*slip
    const bx=mix(p.x+scale*(Math.cos(angle)*front-Math.sin(angle)*lateral),bag.x,lower)
    const by=mix(p.y+scale*(Math.sin(angle)*front+Math.cos(angle)*lateral),bag.y,lower)
    const bottom=scale*(1.31*height-.38*slip)*(1-lower)
    pose.pack={x:(bx-x)/size,y:(by-y)/size,z:(p.rise+bottom-pose.rise)/size,
      size:scale/size,yaw:turn(angle,outward,lower),slip}
    const grip=ramp(t,.015,.072)*(1-ramp(t,.186,.23))
    if(grip){
      const f=(bx-p.x)*Math.cos(angle)+(by-p.y)*Math.sin(angle)
      const l=(by-p.y)*Math.cos(angle)-(bx-p.x)*Math.sin(angle)
      const up=p.rise+bottom+scale*.814*height-pose.rise-pivot*size
      const {c,s}=pose.tilt
      pose.handle={side,grip,f:(f*c-up*s)/size,l:l/size+side*.14*(1-slip),h:((f*s+up*c)/size+pivot)/height}
    }
  }
  return pose
}

// Thighs sit first, then the shins turn onto the mattress independently
// of the reclining torso. Return joints in the torso's own coordinates.
export function bedLeg(pose,side,stance,height){
  const {sit,swing,recline,tilt:{s,c,pivot}}=pose
  const crouch=pose.crouch||0
  const thigh=crouch+1.54*sit+.29*Math.sin(Math.PI*swing)+.14*recline
  const shin=-crouch+.09*sit+1.42*swing-.07*Math.sin(4*swing)*side
  const lateral=side*mix(stance,.16,sit)
  const local=(u,v)=>[u*c-v*s,lateral,(pivot+u*s+v*c)/height]
  const a=.56*height,b=.55*height
  const x=a*Math.sin(thigh),z=-a*Math.cos(thigh)
  const foot=x+b*Math.sin(shin),ankle=z-b*Math.cos(shin)
  return [local(x,z),local(foot,ankle),local(foot+.16*Math.cos(shin),ankle+.16*Math.sin(shin))]
}
