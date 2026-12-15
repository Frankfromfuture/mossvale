import {clamp} from './world.js'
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
const {basket}=roof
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
function send(s,c){
  c.state='drop';c.from=[c.x,c.y,c.z];c.progress=0
  c.points=Math.max(1,Math.round(c.value*(1-.72*c.wet)))
  s.selected=null;s.drag=null;s.overBasket=false
}
function release(s){
  const c=s.drag
  if(!c)return
  c.state='fall';c.speed=0
  // Land on the clear central walkway, never inside a planter, the
  // stairwell or the basket wall after an interrupted touch.
  c.x=clamp(c.x,-7.7,7.15);c.y=clamp(c.y,-4.4,3.9)
  if(c.x< -6.32&&c.y< -1.7)c.y=-1.45
  s.drag=null;s.overBasket=false;s.selected=null
}
function updateItem(s,c,dt){
  const t=s.t
  if(c.state==='packed'||c.state==='lost')return
  if(c.state!=='drop'&&s.weather>=2)c.wet=Math.min(1,c.wet+dt*(s.weather===4?.065:.032))
  switch(c.state){
    case 'drag':{
      // Move the centre towards the grip. Heavier fabric trails the hand.
      const rate=1-Math.exp(-dt*26/(1+.36*c.value))
      const z=4.6+c.h*.46,[x,y]=s.grip.at(z-c.h*.46)
      c.x=lerp(c.x,x,rate);c.y=lerp(c.y,y,rate);c.z=lerp(c.z,z,rate)
      break
    }
    case 'drop':{
      c.progress=Math.min(1,c.progress+dt/(.24+c.value*.04))
      const r=c.progress
      ;[c.x,c.y,c.z]=arc(c.from,basket,r,1.65)
      if(r===1){
        c.state='packed';s.pile.push(c);s.score+=c.points
        s.beep(540+c.points*71,.1);s.reward={at:s.age,points:c.points}
      }
      break
    }
    case 'air':{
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
  isolated:true,
  init(s){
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
  weather(s){return s.t>=24?4:s.t>=12?2:1},
  down(s,p,key){
    if(!p){
      const list=s.items.filter(available)
      if(key==='Space'){
        const c=s.selected&&available(s.selected)?s.selected:list.find(c=>c.state==='air')||list[0]
        if(c)send(s,c)
      }else s.selected=list[Number(key.at(-1))-1]
      return
    }
    const c=pick(s,p)
    if(!c){if(!s.t)s.started=false;return}
    s.drag=c;s.grip=p;s.selected=null;c.state='drag';s.overBasket=overBasket(p)
    s.beep(378,.043)
  },
  move(s,p){
    if(s.drag){s.grip=p;s.overBasket=overBasket(p)}
    else s.hover=pick(s,p)
  },
  up(s,p){
    if(s.drag&&overBasket(p))send(s,s.drag)
    else release(s)
    s.hover=null
  },
  cancel:release,
  step(s,dt){
    const t=s.t
    if(t>=s.nextGust){
      const hanging=s.items.filter(c=>c.state==='line')
      if(hanging.length){
        const c=hanging[Math.floor(s.rand()*hanging.length)]
        c.state='air';c.loose=t;c.speed=(11.6-c.x)/3.65+.25
        s.beep(302,.07)
      }
      s.nextGust=t+(t<20?5:3.4);s.gust=1
    }
    s.gust=Math.max(0,s.gust-dt*.56)
    for(const c of s.items)updateItem(s,c,dt)
    const total=s.items.length,n=s.pile.length
    s.status=s.score+' 分 · '+n+'/'+total+' 件'
    s.hint=s.overBasket?'松手放进藤篮':s.items.some(c=>c.state==='air')?'起风了，抓住飞走的衣物！':
      s.weather>=2?'衣物淋湿会折分，先收大件':idle
    s.meter=s.started?Math.max(0,1-t/40):null
    if(n+s.lost===total||(t>=40&&!s.items.some(c=>c.state==='drop'))){
      s.drag=null;s.overBasket=false
      s.complete(n===total?'全部收好！':'收好 '+n+' 件，得 '+s.score+' 分',Math.min(15,Math.ceil(s.score/4)))
    }
  },
  draw:drawRoof
}
