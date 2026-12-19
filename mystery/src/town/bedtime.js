import {guestQuilt} from './hotel.js'
import {attached,rotate} from './placement.js'
import {look} from './wardrobe.js'
import {smooth} from './motion.js'

// Shared playback rate for getting into and out of bed. The calendar
// and the time spent asleep are controlled separately by the simulation.
export const bedMotionSpeed=2

const mix=(a,b,t)=>a+(b-a)*t
const ramp=(t,a,b)=>smooth(Math.max(0,Math.min(1,(t-a)/(b-a))))
const turn=(a,b,t)=>a+Math.atan2(Math.sin(b-a),Math.cos(b-a))*t

// Bedding is fitted along the long axis. Use the same local coordinates as
// the pillows, including any turns of the bed or of the entire building.
export function bedFor(room,p,variation=.5){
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
  const style=look(p),item=style.coat==='strap'?'satchel':style.prop
  const senior=item==='cane'||p.profile?.age>=60
  const lively=item==='board'||item==='ball'||style.stride>1.1
  const pace=(senior?1.15:lively ? .91:1)*(1.17-.17*style.stride)/bedMotionSpeed
  const habit=senior?'brace':lively?'stretch':style.specs?'rub':
    ['book','stack','linen','case','watch'].includes(item)?'smooth':variation<.48?'rub':'stretch'
  const lead=(p.i+Math.floor(variation*4))%2?1:-1
  // Family members put their belongings on opposite ends of the bedside.
  const hand=lane?lane*Math.sign(Math.sin(yaw-outward)||1):-1
  const bag=item?{item,side:hand,x:approach.x-Math.sin(outward)*hand*.41,
    y:approach.y+Math.cos(outward)*hand*.41}:null
  return {approach,edge,pillow,yaw,outward,width:width*unit,length:length*unit,bag,lead,habit,
    settle:8.9*pace*(.92+.16*variation),wake:8.1*pace*(.91+.18*(variation*7%1)),variation,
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
  const carried=style.coat==='pack'||style.coat==='strap'||kit&&(kit.rank||kit.pockets||kit.tool||kit.charm||kit.dye||kit.fabric)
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
    bag.item=style.coat==='strap'?'satchel':'pack'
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
  pose.waking=false
  pose.t=Math.min(1,pose.t+minutes/pose.settle)
}
export function rise(p,minutes){
  if(!p.bed)return minutes
  const bed=p.bed
  const left=minutes-bed.t*bed.wake
  if(left<0){
    bed.waking=true
    bed.t=-left/bed.wake
    p.walking=false
    return 0
  }
  p.bed=null
  return left
}

// Wrist height above the base of each prop in carry()'s local coordinates.
export const grips={case:.52,lamp:.69,basket:.68,purse:.35,cane:1.25,sack:.102,keys:.38,watch:.38,
  book:.014,stack:0,linen:0,loaf:.11,ball:0,wood:.12,rope:.556,flag:.14,cup:0,paint:.2,
  scope:.016,lute:.56,flowers:.22,pan:.07,letter:0}

export function bedPose(p,scale){
  const {t,start,edge,pillow,yaw,outward,length,width,shared,mattress}=p.bed
  const {height,build}=look(p)
  const {home,bag,waking=false,variation=.5,lead=1,habit='brace'}=p.bed
  // The same landmarks run in both directions. Leave a seated beat before
  // standing, and finish folding the quilt before the shoulders lift.
  const pause=(variation-.5)*.045
  const sit=ramp(t,bag ? .235:.13,.392+pause)
  const swing=ramp(t,.456+pause,.596)
  const recline=ramp(t,.515,.656)
  const angle=turn(turn(start,outward,ramp(t,0,bag ? .065:.123)),yaw,swing)
  const fit=Math.min(scale,length/(3.36*height),width/(shared?2.06*build:1.42))
  if(home)scale=fit
  const size=mix(scale,fit,sit)
  const pivot=1.23*height,offset=1.4*height*size
  const x=mix(mix(p.x,edge.x,sit),pillow.x+Math.cos(yaw)*offset,swing)
  const y=mix(mix(p.y,edge.y,sit),pillow.y+Math.sin(yaw)*offset,swing)
  const pelvis=mix(pivot*scale,mattress+(.16+.095*recline)*size,sit)
  // The grip height sets how far the knees bend. A walking stick stays
  // upright, while a board rotates onto its wheels and a book rests flat.
  const item=bag?.item,pack=item==='pack',strap=item==='satchel'
  const lower=ramp(t,.134,.202)
  const handle=pack ? .814*height:strap ? .4:item==='board'?mix(.83,.19,lower):grips[item]??.18
  const reach=Math.max(.06,1-handle/height)
  const bend=bag?ramp(t,.116,.195)*(1-ramp(t,.206,.266)):0
  const drop=(.16+.81*reach)*bend
  const seated=ramp(t,.32,.391)*(1-ramp(t,.459,.535))
  const brace=ramp(t,.24,.356)*(1-ramp(t,.494,.624))
  const effort=waking?(habit==='brace' ? .23:.14):.082
  const pitch=-Math.PI*.5*recline+.16*Math.sin(Math.PI*sit)+(.2+.47*reach)*bend+effort*brace
  const cover=ramp(t,.69,.868)
  const lids=ramp(t,.884,.923)
  const pose={x,y,rise:p.rise+pelvis-pivot*size-drop*height*size,size,yaw:angle,sit,swing,recline,cover,
    halfWidth:width*(shared?.242:.477)/size,footEnd:length*.798/size-1.4*height,
    surface:pivot-(.16+.095*recline),cloth:p.bed.cloth,edging:p.bed.edging,
    tilt:{c:Math.cos(pitch),s:Math.sin(pitch),pivot},crouch:Math.acos(1-drop/1.11),
    waking,lead,habit,seated,brace,lids,closed:lids===1,unhat:t>=.225,
    nod:(.046+.043*variation)*seated*(waking&&habit==='stretch'?-.72:1),
    pull:waking?ramp(t,.708,.773)*(1-ramp(t,.855,.903)):ramp(t,.701,.77)*(1-ramp(t,.832,.88)),
    adjust:ramp(t,.012,.044)*(1-ramp(t,.052,.084))}
  if(bag){
    const {side}=bag
    const slip=ramp(t,.062,.144)
    const front=(pack?-.322*build:strap?-.04:.28)*(1-slip)+.24*Math.sin(Math.PI*lower)
    const lateral=side*mix(pack?0:strap ? .355:.43,.69,slip)
    const bx=mix(p.x+scale*(Math.cos(angle)*front-Math.sin(angle)*lateral),bag.x,lower)
    const by=mix(p.y+scale*(Math.sin(angle)*front+Math.cos(angle)*lateral),bag.y,lower)
    const bottom=scale*(pack?1.31*height-.38*slip:1.36*height-handle+.1*slip)*(1-lower)
    pose.pack={item,handle,lower,x:(bx-x)/size,y:(by-y)/size,z:(p.rise+bottom-pose.rise)/size,
      size:scale/size,yaw:turn(angle,outward,lower),slip}
    const grip=(pack||strap?ramp(t,.015,.072):1)*(1-ramp(t,.197,.246))
    if(grip){
      const f=(bx-p.x)*Math.cos(angle)+(by-p.y)*Math.sin(angle)
      const l=(by-p.y)*Math.cos(angle)-(bx-p.x)*Math.sin(angle)
      const up=p.rise+bottom+scale*handle-pose.rise-pivot*size
      const {c,s}=pose.tilt
      pose.handle={side,grip,f:(f*c-up*s)/size,l:l/size+(pack?side*.14*(1-slip):0),h:((f*s+up*c)/size+pivot)/height}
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
