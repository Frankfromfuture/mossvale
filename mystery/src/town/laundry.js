import {clamp} from './world.js'
import {raining} from './life.js'
import {arc,lerp} from './court.js'
import {roof,drawRoof,clothAt} from './rooftop.js'
export {roof}

const styles={
  sheet:[2.36,2.62,5],shirt:[2.15,1.83,3],towel:[1.3,2.08,2],trousers:[1.52,2.38,3],scarf:[.93,1.56,1]
}
const laundry=[
  ['towel','sheet','shirt','scarf','trousers','sheet'],
  ['shirt','trousers','sheet','towel','shirt','sheet','scarf'],
  ['sheet','scarf','shirt','towel','trousers','shirt']
]
const colours=[0xffefcb,0x76bbbe,0xfef6e5,0xf49d56,0x535887,0xfbf7ed,
  0xe36a56,0x376895,0xffe5a2,0xfef7ed,0x58a590,0xfffbee,0xb0647d,
  0xfaf8ed,0xf8c64e,0x518cbe,0xffddc4,0x597981,0xe87850]
const idle='把衣物拖进藤篮 · 按空格收下一件'
const {basket,stairs:[stairX,stairY]}=roof
const aisleX=stairX-1.94,aisleY=stairY+2.45
const available=c=>['line','air','floor'].includes(c.state)
const dist=([x,y],[u,v])=>Math.hypot(x-u-y+v,(x-u+y-v)*.5)
const overBasket=p=>p&&dist(p.at(basket[2]),basket)<2.6

function pick(s,p){
  const hit=s.items[clothAt(s,p)]
  if(hit&&available(hit))return hit
  // A little extra reach at the hems, especially on touchscreens.
  let best,limit=2.12
  for(const c of s.items)if(available(c)){
    const d=dist(p.at(c.state==='floor'?.3:c.z-c.h*.48),[c.x,c.y])
    if(d<limit){limit=d;best=c}
  }
  return best
}
// Hands, feet and fabric use the terrace mesh coordinates until rendering.
const onRoof=(x,y,z=0)=>[x*roof.scale,y*roof.scale,roof.z+z*roof.scale]
function take(s,c,auto){
  s.job={c,auto,reach:0}
  s.selected=c
}
function walkToCloth(s,dt){
  if(!s.job)return
  const w=s.worker,j=s.job,c=j.c
  const held=c.state==='drag'
  const [x,y]=!held?[c.x,c.y]:j.auto?[basket[0]-2.88,basket[1]-1.29]:s.grip.at(2.65)
  let tx=clamp(x+.42,-8.3,9.32),ty=clamp(y+1.04,-3.32,5.02)
  // Round the stairwell when crossing between the first and second ropes.
  if(tx>aisleX||w.x>aisleX)ty=Math.max(ty,aisleY)
  if(w.y<aisleY)tx=Math.min(tx,aisleX)
  const dx=tx-w.x,dy=ty-w.y,d=Math.hypot(dx,dy)
  const f=d?Math.min(1,dt*(held?13-c.value*.57:13.4)/d):1
  w.x+=dx*f;w.y+=dy*f
  const heading=d>.2?Math.atan2(dy,dx):held&&j.auto?.53:-Math.PI/2
  w.yaw+=Math.atan2(Math.sin(heading-w.yaw),Math.cos(heading-w.yaw))*(1-Math.exp(-dt*24))
  if(d>.035&&!held)return
  j.reach=Math.min(1,j.reach+dt/.15)
  if(j.reach<1)return
  // Pull the fold in towards the chest, then carry it to the near rim.
  if(!held){j.lift=0;c.state='drag'}
  j.lift=Math.min(1,j.lift+dt*5.6)
  const fwd=1.04-.27*j.lift,side=.42-.18*j.lift
  c.x=w.x+Math.cos(w.yaw)*fwd+Math.sin(w.yaw)*side
  c.y=w.y+Math.sin(w.yaw)*fwd-Math.cos(w.yaw)*side
  c.z=lerp(Math.min(c.z,3.32),2.4,1-Math.exp(-dt*16))
  c.fold=j.lift
  if(held&&j.auto&&d<.05&&j.lift===1)send(s,c)
}
function send(s,c){
  s.job=null
  c.state='drop';c.from=[c.x,c.y,c.z];c.progress=0
  c.points=Math.max(1,Math.round(c.value*(1-.72*c.wet)))
  s.selected=null;s.drag=null;s.overBasket=false
  const next=s.queued;s.queued=null
  if(next&&available(next)&&s.t<40)take(s,next,true)
}
function release(s){
  const c=s.drag
  if(!c)return
  s.job=null;s.drag=null;s.overBasket=false;s.selected=null
  if(c.state!=='drag')return
  c.state='fall';c.speed=0;c.fold=0
  // Land on the clear central walkway, never inside a planter, the
  // stairwell or the basket wall after an interrupted touch.
  c.x=clamp(c.x,-7.7,7.15);c.y=clamp(c.y,-4.4,3.9)
  if(c.x>aisleX)c.y=Math.max(c.y,aisleY)
}
function updateItem(s,c,dt){
  const t=s.t
  if(c.state==='packed'||c.state==='lost')return
  if(c.state!=='drop'&&raining(s.sky))c.wet=Math.min(1,c.wet+dt*(s.sky===4?.065:.032))
  switch(c.state){
    case 'drop':{
      c.progress=Math.min(1,c.progress+dt/(.24+c.value*.04))
      const r=c.progress
      ;[c.x,c.y,c.z]=arc(c.from,basket,r,.46)
      if(r===1){
        c.state='packed';s.pile.push(c);s.score+=c.points
        s.beep(540+c.points*71,.1);s.reward={at:s.age,points:c.points}
      }
      break
    }
    case 'air':{
      if(s.job?.c===c)break
      const f=t-c.loose
      c.x+=dt*(c.speed+.87*Math.sin(f*4))
      c.y+=dt*(.68*Math.cos(f*4)+.36)
      c.z=c.anchor[2]+1.58*Math.sin(Math.min(f*1.8,Math.PI))+.4*Math.sin(f*7)-.36*f
      if(c.x>11.4||c.y>7||f>4){c.state='lost';s.lost++}
      break
    }
    case 'fall':
      c.speed+=dt*24;c.z-=dt*c.speed
      if(c.z<.48){c.state='floor';c.z=.48}
      break
  }
}
export const washing={
  surface:roof,footwork:true,
  init(s){
    s.worker={x:-4.2,y:-2.54,yaw:-Math.PI/2};s.job=null
    s.items=[];s.pile=[];s.lost=0;s.nextGust=5;s.gust=0;s.hint=idle
    for(const [row,types] of laundry.entries()){
      const {left,right,y,z}=roof.lines[row]
      for(const [i,kind] of types.entries()){
        const id=s.items.length,[w,h,value]=styles[kind]
        const u=(i+.5)/types.length
        const anchor=[lerp(left,right,u),y,z-.24*Math.sin(u*Math.PI)]
        s.items.push({id,row,kind,w,h,value,anchor,x:anchor[0],y,z:anchor[2],dye:colours[id],state:'line',wet:0})
      }
    }
  },
  down(s,p,key){
    if(s.t>=40)return
    if(s.job){
      if(s.job.auto&&key==='Space'&&!s.queued){
        const list=s.items.filter(c=>available(c)&&c!==s.job.c)
        s.queued=list.find(c=>c.state==='air')||list[0]
      }
      return
    }
    if(!p){
      const list=s.items.filter(available)
      if(key==='Space'){
        const c=s.selected&&available(s.selected)?s.selected:list.find(c=>c.state==='air')||list[0]
        if(c)take(s,c,true)
      }else s.selected=list[Number(key.at(-1))-1]
      return
    }
    const c=pick(s,p)
    if(!c){if(!s.t)s.started=false;return}
    take(s,c,false);s.drag=c;s.grip=p;s.overBasket=overBasket(p)
    s.beep(378,.043)
  },
  move(s,p){
    if(s.drag){s.grip=p;s.overBasket=overBasket(p)}
    else s.hover=pick(s,p)
  },
  up(s,p){
    if(s.drag&&overBasket(p)){
      if(s.drag.state==='drag'&&Math.hypot(s.drag.x-basket[0],s.drag.y-basket[1])<2.8)send(s,s.drag)
      else{s.job.auto=true;s.drag=null;s.overBasket=false}
    }
    else release(s)
    s.hover=null
  },
  cancel:release,
  step(s,dt){
    const t=s.t
    if(t>=s.nextGust){
      const hanging=s.items.filter(c=>c.state==='line'&&c!==s.job?.c&&c!==s.queued)
      if(hanging.length){
        const c=hanging[Math.floor(s.rand()*hanging.length)]
        c.state='air';c.loose=t;c.speed=(11.6-c.x)/3.65+.25
        s.beep(302,.07)
      }
      s.nextGust=t+(t<20?5:3.4);s.gust=1
    }
    s.gust=Math.max(0,s.gust-dt*.56)
    walkToCloth(s,dt)
    for(const c of s.items)updateItem(s,c,dt)
    const total=s.items.length,n=s.pile.length
    s.status=s.score+' 分 · '+n+'/'+total+' 件'
    s.hint=s.job?.auto?(s.queued?'下一件也记下了':'送到篮子旁 · 空格选下一件'):s.overBasket?'松手放进藤篮':s.items.some(c=>c.state==='air')?'起风了，抓住飞走的衣物！':
      raining(s.sky)?'衣物淋湿会折分，先收大件':idle
    s.meter=s.started?Math.max(0,1-t/40):null
    if(n+s.lost===total||(t>=40&&!s.job?.auto&&!s.items.some(c=>c.state==='drop'))){
      s.job=null;s.drag=null;s.selected=null;s.overBasket=false
      s.complete(n===total?'全部收好！':'收好 '+n+' 件，得 '+s.score+' 分',Math.min(15,Math.ceil(s.score/4)))
    }
  },
  draw(s,a){
    // Put cloth and parapets in the depth buffer before tracing the worker.
    drawRoof(s,a)
    if(a.view.game===s){
      const w=s.worker,c=s.job?.c,weight=s.job?.reach||0
      const right=c&&onRoof(c.x,c.y,Math.min(c.z,3.32))
      const bend=weight*clamp((2.4-(c?.z||0))*.84,0,1.62)
      const left=c?.fold?onRoof(c.x-.54*Math.sin(w.yaw),c.y+.54*Math.cos(w.yaw),c.z-.25):null
      a.actor(onRoof(w.x,w.y,.04),w.yaw,{right,left,weight,bend,lean:bend*.7+.12*weight})
    }
  }
}
