// The farm and the residents use the same hand, dish and seat poses. Only
// the source of time differs: an interruptible action or a scheduled visit.
import {rotate} from './placement.js'
import {ACTOR_SCALE as unit,smooth} from './motion.js'
import {look} from './wardrobe.js'
import {grips} from './bedtime.js'
import {manner} from './resident-actions.js'

const {sin,cos,atan2,PI,hypot}=Math
const mix=(a,b,t)=>a+(b-a)*t
const ramp=(u,a,b)=>smooth(Math.max(0,Math.min(1,(u-a)/(b-a))))
const turn=(a,b,t)=>a+atan2(sin(b-a),cos(b-a))*t
const angle=(a,b)=>atan2(b.y-a.y,b.x-a.x)
const at=(p,q,t)=>({x:mix(p.x,q.x,t),y:mix(p.y,q.y,t)})
const length=(a,b)=>hypot(a.x-b.x,a.y-b.y)
const dough=k=>['bread','pie','flour'].includes(k)
const drink=k=>['juice','tea','teaLeaf'].includes(k)

function gear(p,style){
  const {coat,kit}=style
  if(coat==='strap')return 'satchel'
  if(coat==='pack'||kit&&(kit.rank||kit.pockets||kit.tool||kit.charm||kit.dye||kit.fabric))return 'pack'
  return p.type==='person'?style.prop:null
}

// Routes round the end of the table. Keep the actual walkable tile, level
// and player data untouched until the final action commits.
export function homeMeal(room,p,{spot,key,mode},task){
  const r=room.house.scale,style=look(p),item=gear(p,style)
  const [dx,dy]=rotate(1,0,((room.house.turn||0)+spot.piece.turn)%4)
  const local=(x,y)=>({x:spot.x+r*(dx*x-dy*y),y:spot.y+r*(dy*x+dx*y)})
  const side=dy>0||dx<0?1:-1
  const work=local(-1.92,0),corner=local(-1.66,side*1.16),seat=local(0,side*1.12)
  const start={x:p.x,y:p.y},face=angle(start,spot)
  const approach=(p.y-spot.y)*dx-(p.x-spot.x)*dy<0?-1:1
  const edge=local(-1.6,approach*1.33)
  const way=[start]
  if((p.x-spot.x)*dx+(p.y-spot.y)*dy>1.42*r)way.push(local(1.76,approach*1.67))
  if(length(start,work)>r)way.push(edge)
  way.push(work)
  const steps=[],pace=1+task.timing*.3
  let ms=0
  function add(phase,label,duration,point,yaw,path){
    const start=ms
    ms+=Math.round(duration*pace)
    steps.push({phase,label,start,end:ms,point,yaw,path})
  }
  const board=angle(work,spot),chair=angle(seat,spot)
  let bag
  if(item){
    for(const bend of [1.45,-1.45,2.2,-2.2,PI]){
      const a=face+bend
      bag={item,x:start.x+.44*cos(a),y:start.y+.44*sin(a),yaw:face}
      const {x,y}=room.local(bag)
      if(room.floors[spot.level].clear(x,y))break
    }
  }
  if(bag)add('down','放下背包',1290,start,face)
  add('walk','走到案板前',970,work,board,way)
  if(mode!=='eat'){
    add('rinse',dough(key)?'洗手备面':'洗净食材',1420,work,board)
    add('prep',dough(key)?'揉面整形':drink(key)?'拣选茶叶':'切配食材',1720,work,board)
    add('cook',dough(key)?'翻面烙饼':drink(key)?'冲泡':key==='omelet'?'煎蛋翻面':'搅拌炖煮',2380,work,board)
  }
  if(mode!=='store'){
    add('plate','盛好饭菜',730,work,board)
    add('carry','端菜上桌',1390,seat,chair,[work,corner,seat])
    add('sit','放碗入座',1040,seat,chair)
    add('eat',drink(key)?'慢慢品尝':'坐下吃饭',3540,seat,chair)
    add('clear','收拾碗筷',1160,seat,chair)
    add('return','送回碗筷',1250,work,board,[seat,corner,work])
  }else add('store','装好收起',760,work,board)
  add('wash','清洗餐具',1840,work,board)
  add('walk','收拾停当',900,start,face,[...way].reverse())
  if(bag)add('up','背好背包',1270,start,face)
  return {mode,key,ms,steps,bag,seed:(task.variation+.5+task.timing)/3,
    startYaw:p.yaw,side:task.side,strength:task.strength,scale:r,
    focus:{...local(-.48,0),rise:p.rise}}
}

export function sampleMeal(m,progress){
  const t=m.ms*progress
  const i=m.steps.findIndex(s=>s.end>=t)
  const {phase,label,point,yaw,path,start,end}=m.steps[i]
  const u=(t-start)/(end-start),from=m.steps[i-1]?.yaw??m.startYaw
  Object.assign(m,point,{phase,label,u,yaw:turn(from,yaw,ramp(u,0,.32)),walk:0})
  if(path){
    let total=0
    for(let j=1;j<path.length;j++)total+=length(path[j-1],path[j])
    const distance=total*(u-.058*sin(u*2*PI))
    let a=path[0],b,travel=distance,j=1
    for(;j<path.length;j++){
      b=path[j]
      if(travel<=length(a,b)||j===path.length-1)break
      travel-=length(a,b);a=b
    }
    const d=travel/Math.max(.001,length(a,b)),dir=angle(a,b)
    const pre=j>1?angle(path[j-2],a):from,next=j+1<path.length?angle(b,path[j+1]):yaw
    const heading=turn(turn(pre,dir,ramp(d,j>1?-.22:0,.24)),next,ramp(d,.76,j+1<path.length?1.22:1))
    Object.assign(m,at(a,b,d),{yaw:heading,walk:.7*ramp(u,0,.13)*(1-ramp(u,.86,1)),stride:distance/1.05})
  }
  if(phase==='up')m.yaw=turn(yaw,m.startYaw,ramp(u,.78,1))
}

// All station points move with the kitchen and table in the room editor.
// Walkers carry the same bowl on the way there and the empty one back.
function residentMeal(p,room,style){
  const k=room?.kitchen,e=p.book?.errand,stage=p.stage
  if(!k||!e||room.house!==p.to||p.activity!==e.kind||p.level!==k.level||p.flight||
      !['rinse','prep','cook','serve','wash'].includes(stage))return
  if(p.path?.length&&stage==='rinse')return
  const habit=manner(p),seed=e.seed??.5,r=room.house.scale
  const item=gear(p,style),facing=angle(k.sink,room.fixtures.find(o=>o.kind==='kitchen')||k.prep)
  const lane=p.kin&&p.id!==p.kin.family.members[0]?1:-1
  const gap=lane<0?.38:.76
  const bag=item&&{item,x:k.sink.x-gap*cos(facing)-.26*lane*sin(facing),
    y:k.sink.y-gap*sin(facing)+.26*lane*cos(facing),yaw:facing}
  const m={key:e.key,seed,bag,scale:r,side:habit.side,strength:habit.strength,careful:habit.careful,
    x:p.x,y:p.y,yaw:p.yaw,phase:stage,u:0}
  if(p.path?.length){
    m.phase=stage==='serve'?'carry':stage==='wash'?'return':'ingredients'
    return m
  }
  const span=e.span||({prep:4,cook:7,serve:8}[stage]||5)
  const left=Math.max(0,e.left)
  let t=Math.max(0,1-left/span)
  function part(name,a,b){
    m.phase=name
    m.u=Math.min(1,Math.max(0,(t-a)/(b-a)))
  }
  const board=room.fixtures.find(o=>o.kind==='kitchen')
  const table=room.fixtures.find(o=>o.kind==='table')
  let target=k.sink
  if(stage==='serve'){
    // A family member can wait seated before the shared dinner starts.
    const waiting=left>span
    if(p.kin&&p.activity==='dinner')t=waiting?Math.min(.19,(span+39-left)/span):.19+.81*t
    if(t<.19)part('sit',0,.19)
    else if(t<.79)part('eat',.19,.79)
    else part('clear',.79,1)
    const yaw=angle(p.destination,table)
    const d=r*(Math.abs(p.destination.x-table.x)>Math.abs(p.destination.y-table.y)?1.48:1.36)
    target={x:table.x-cos(yaw)*d,y:table.y-sin(yaw)*d}
    m.yaw=yaw
    m.waiting=waiting||!!p.chatter
  }else{
    if(stage==='rinse'&&bag){
      if(t<.41)part('down',0,.41)
      else part('rinse',.41,1)
    }else if(stage==='cook'&&t>.79)part('plate',.79,1)
    else if(stage==='wash'&&bag){
      if(t<.64)part('wash',0,.64)
      else part('up',.64,1)
    }else m.u=t
    if(stage==='prep')target=k.prep
    if(stage==='cook')target=k.cook
    m.yaw=angle(target,board)
  }
  const settle=ramp(t,0,.102)*(1-ramp(t,.9,1))
  return Object.assign(m,at(p,target,settle))
}

function setDown(m,style,pose){
  const {item,x,y,yaw}=m.bag
  const t=m.phase==='down'?m.u:m.phase==='up'?1-m.u:1
  const loose=ramp(t,.14,.48),lower=ramp(t,.41,.8)
  const pack=item==='pack',strap=item==='satchel',h=style.height
  const handle=pack?.814*h:strap?.4:item==='board'?mix(.83,.19,lower):grips[item]??.18
  const fx=cos(pose.yaw),fy=sin(pose.yaw)
  const dx=(x-pose.x)/unit,dy=(y-pose.y)/unit
  const side=dx*fy>dy*fx?-1:1
  const front=mix(pack?-.322*style.build:strap?-.04:.34,.17,loose)
  const lateral=side*mix(pack?0:strap?.355:.43,.67,loose)
  const f=mix(front,dx*fx+dy*fy,lower),s=mix(lateral,dy*fx-dx*fy,lower)
  const z=(pack?1.31*h-.38*loose:1.36*h-handle+.1*loose)*(1-lower)
  pose.pack={item,x:f*fx-s*fy,y:f*fy+s*fx,z,handle,size:1,yaw:turn(pose.yaw,yaw,lower),lower,slip:loose}
  if(t>=1)return
  const reach=Math.max(.06,1-handle/h)
  const bend=ramp(t,.35,.78)*(1-ramp(t,.8,1))
  pose.dip=(.24+.64*reach)*bend
  pose.lean=(.21+.43*reach)*bend
  pose.roll=-side*.18*bend
  pose.twist=-side*.14*sin(t*PI*2)
  pose.handle={side,f,s:s+(pack?side*.12*(1-loose):0),h:(z+handle)/h,
    grip:(pack||strap?ramp(t,0,.18):1)*(1-ramp(t,.79,.93))}
}

export function mealPose(p,room){
  if(!p.meal&&!p.stage)return
  const style=look(p),m=p.meal||residentMeal(p,room,style)
  if(!m)return
  const {phase,u,seed,side,strength}=m
  const cook=/厨师|面包师|糕点师/.test(p.job)
  const count=3+Math.floor(seed*3)+(cook?2:m.careful?1:0)
  const work=phase==='prep'||phase==='cook'||phase==='rinse'||phase==='wash'
  const cycle=u*PI*2*(phase==='prep'?count:phase==='cook'?2+Math.floor(seed*2):3)
  const beat=sin(cycle),swing=cos(cycle)
  const sit=phase==='sit'?ramp(u,.38,.93):phase==='eat'?1:phase==='clear'?1-ramp(u,.19,.65):0
  const bites=2+(seed>.43?1:0)+(m.careful||style.prop==='cane'?1:0)
  const bite=u*bites%1,lift=ramp(bite,.09,.43)*(1-ramp(bite,.58,.9))
  const eating=phase==='eat'&&!m.waiting
  const chew=eating?sin((bite-.56)*PI*8)*ramp(bite,.53,.65)*(1-ramp(bite,.86,1)):0
  const pace=(style.stride-.9)*.15,lean=work?.15+.043*swing+pace:eating?.085+.08*lift:.03
  const pose={...m,kind:'manual',weight:1,rise:p.rise,table:m.scale/unit/style.height,
    sit,beat,swing,cycle,bites,bite,lift:eating?lift:0,dough:dough(m.key),drink:drink(m.key),
    dip:work?.052+.029*beat:.008,lean:lean*strength+.13*sin(sit*PI),
    sway:work?.048*side*beat:0,roll:work?.052*swing:0,twist:work?.069*side*beat:0,
    nod:eating?.049*lift+.017*chew:work?.04+.019*swing:0,mouth:eating&&bite>.38&&bite<.58?.085:0}
  if(m.bag)setDown(m,style,pose)
  return pose
}
