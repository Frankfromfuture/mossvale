import {clamp} from './world.js'
import {lane,bridge,pipe,rampRise,radius} from './venues.js'
import {red,teal,gold,white,dark,lerp,skateboard} from './court.js'

const tau=Math.PI*2
const power=t=>1-Math.abs((t%2)-1)
const ball=(x,y,c,r=.244)=>({x,y,c,r,vx:0,vy:0})
function startEnd(s){
  s.phase='aim';s.turn=0;s.pieces=[s.score+s.rival?ball(s.rand()*1.82-.91,-3.42+s.rand()*.84,white,.16):ball(0,-3.12,white,.16)]
  s.direction=0;s.power=.6;s.meter=null;s.release=null;s.swing=null
}
// The forward swing ends at the ball centre just above the clay.
const thrower=blue=>[blue?.84:-1.18,4.28,lane.z]
const releasePoint=blue=>[thrower(blue)[0]-.18,3.57,lane.z+.32]
function roll(s,x,y,c){
  s.swing={x,y,c,start:s.age,power:c===teal?1:s.power};s.meter=null;s.phase='swing'
}
function letGo(s){
  const {x,y,c}=s.swing
  const hand=releasePoint(c===teal)
  const b=ball(hand[0],hand[1],c),len=Math.hypot(x-b.x,y-b.y)||1
  const speed=Math.sqrt(2*5.1*len)
  b.vx=speed*(x-b.x)/len;b.vy=speed*(y-b.y)/len
  s.release={hand,b,at:s.age}
  s.pieces.push(b);s.phase='roll';s.meter=null;s.beep(334)
}
function endRoll(s){
  if(++s.turn===6){
    const [mark,...others]=s.pieces
    const distance=b=>Math.hypot(b.x-mark.x,b.y-mark.y)
    others.sort((a,b)=>distance(a)-distance(b))
    const winner=others[0].c,n=others.findIndex(b=>b.c!==winner)
    if(winner===red)s.score+=n;else s.rival+=n
    s.status=s.score+' ∶ '+s.rival
    s.pause((winner===red?'你':'蓝队')+'离标球最近，得 '+n+' 分',1.5,()=>{
      if(Math.max(s.score,s.rival)>=5)s.complete((s.score>s.rival?'你赢了':'蓝队胜出')+' · '+s.status)
      else startEnd(s)
    })
  }else if(s.turn%2){
    s.pause('蓝队瞄准中',.61,()=>{
      const b=s.pieces[0]
      roll(s,b.x+(s.rand()-.5)*1.67,b.y+(s.rand()-.5)*1.8,teal)
    })
  }else {s.phase='aim';s.power=.6;s.beep(642)}
}
function pull(s,p){
  if(!s.drag||!p||Math.hypot(p.sx-s.drag.sx,p.sy-s.drag.sy)<4)return
  const a=s.drag.at(lane.z),b=p.at(lane.z)
  const dx=b[0]-a[0],dy=b[1]-a[1]
  s.pulled=true
  s.power=clamp(Math.hypot(dx,dy)/4.5,0,1)
  s.direction=clamp(-dx*(.99+s.power*8.35)/(Math.max(.25,dy)*2.51),-1,1)
}
function throwBall(a,t,s,blue){
  const c=blue?teal:red
  const aim=blue?s.turn%2===1&&s.wait>0&&!s.over:s.phase==='aim'
  const wind=s.swing?.c===c?t-s.swing.start:1
  const swing=clamp(wind/.21,0,1),follow=clamp((wind-.21)/.41,0,1)
  const power=aim?(blue?clamp(1-s.wait/.61,0,1):s.pressed?s.power:0):wind<.21?s.swing.power*(1-swing):0
  const reach=swing*(1-follow*follow)
  const from=thrower(blue)
  const hand=a.actor(from,blue?-1.68:-1.36,{slot:blue?1:0,arm:.31-.83*power+1.33*Math.sin(follow*Math.PI),
    other:.3+power*.55,bend:.14+.83*power+reach*(1.37-.83*power),lean:.09+.22*power+.78*reach,
    right:releasePoint(blue),weight:reach})
  if(aim||s.phase==='swing'&&s.swing.c===c)a.ball(hand,.244,c,true)
}
export const bowls={
  contest:{roles:['对手'],goal:'先拿到 5 分',won:s=>s.score>s.rival},
  warmup(a){
    a.ball([0,-3.12,lane.z+.16],.16,white,true)
  },
  init(s){s.rival=0;startEnd(s)},
  down(s,p){
    if(s.phase!=='aim')return
    s.drag=p;s.power=0
  },
  move(s,p){
    if(!s.pressed||!s.drag||s.phase!=='aim')return
    pull(s,p)
  },
  up(s,p){
    if(s.phase!=='aim')return
    pull(s,p)
    roll(s,s.direction*2.51,3.05-s.power*8.35,red)
    s.pulled=false;s.drag=null
  },
  cancel(s){s.pulled=false},
  step(s,dt){
    const n=s.turn
    s.status=s.score+' ∶ '+s.rival+' · '+(Math.min(3,Math.floor(n/2)+1))+' / 3'
    if(s.phase==='swing'){
      if(s.age-s.swing.start>=.21)letGo(s)
      return
    }
    if(s.phase==='aim'){
      s.direction=clamp(s.direction+s.horizontal*dt*1.3,-1,1)
      if(s.pressed&&!s.pulled)s.power=power(s.held*.84)
      s.meter=s.pressed?s.power:null
      s.hint='向左下拖动再松手，靠近白球 · 方向键瞄准，空格蓄力 · 先到 5 分'
      return
    }
    s.hint=n%2?'蓝队正在滚球':'红队正在滚球'
    // Rolling resistance, rebounds and impulse transfer also move the jack.
    let moving=false
    for(const b of s.pieces){
      const u=Math.hypot(b.vx,b.vy),f=u?Math.max(0,1-5.1*dt/u):0
      b.x+=b.vx*dt;b.y+=b.vy*dt;b.vx*=f;b.vy*=f
      for(const [pos,vel,bound] of [['x','vx',lane.railX-.095],['y','vy',lane.railY-.08]]){
        if(Math.abs(b[pos])>bound-b.r){b[pos]=Math.sign(b[pos])*(bound-b.r);b[vel]*=-.56}
      }
      if(u>.02)moving=true
    }
    for(let i=0;i<s.pieces.length;i++)for(let j=i+1;j<s.pieces.length;j++){
      const a=s.pieces[i],b=s.pieces[j],d=Math.hypot(b.x-a.x,b.y-a.y)||.0001
      if(d>=a.r+b.r)continue
      const x=(b.x-a.x)/d,y=(b.y-a.y)/d,over=(a.r+b.r-d)*.5
      a.x-=x*over;a.y-=y*over;b.x+=x*over;b.y+=y*over
      const impulse=Math.max(0,(a.vx-b.vx)*x+(a.vy-b.vy)*y)*.82
      if(impulse>1)s.beep(674,.06)
      a.vx-=impulse*x;a.vy-=impulse*y;b.vx+=impulse*x;b.vy+=impulse*y
    }
    if(!moving)endRoll(s)
  },
  draw(s,a){
    throwBall(a,s.age,s,false);throwBall(a,s.age,s,true)
    for(const b of s.pieces){
      const p=[b.x,b.y,lane.z+b.r]
      if(b===s.release?.b){
        const t=clamp((s.age-s.release.at)/.14,0,1)
        p[2]=lerp(s.release.hand[2],p[2],t*t)
      }
      a.ball(p,b.r,b.c,true)
    }
    if(!s.wait&&s.phase==='aim'&&!s.over){
      const target=[s.direction*2.51,3.05-s.power*8.35,.22]
      a.dots(releasePoint(false),target);a.ring(target,.32,gold)
      a.signal([s.pieces[0].x,s.pieces[0].y,.49])
    }
  }
}

function resetDive(s){
  s.phase='ledge';s.p=0;s.meter=null;s.rot=0;s.spin=0;s.t=0
  s.wind=Math.sin(s.turn*2.37+.51)*(.17+.08*s.sky)
  s.tuck=0;s.x=bridge.takeoff;s.z=bridge.z;s.status=s.score+' 分 · 第 '+(s.turn+1)+' / 5 跳'
  s.hint=(s.wind<0?'逆风':'顺风')+' · 按住蓄力，松开起跳 · 空中按住翻转，松开伸直'
}
function waterRings(a,t){
  for(let j=0;j<2;j++){
    const phase=(t*.45+j*.5)%1
    a.ring([bridge.target,0,bridge.water+.06],.26+.84*phase,j?0x9de4e7:0x6ac1cc,13)
  }
}
export const dive={
  warmup:waterRings,
  init:resetDive,
  down(s){if(s.phase==='ledge')s.p=0},
  up(s){
    if(s.phase!=='ledge')return
    s.phase='flight';s.t=0;s.vz=4.27+s.p*3.82;s.vx=.64+s.p*1.04+s.wind
    s.meter=null;s.beep(492,.15)
  },
  step(s,dt){
    if(s.phase==='ledge'){
      if(s.pressed){s.p=power(s.held*.92);s.meter=s.p}
      return
    }
    if(s.phase!=='flight')return
    s.x-=s.vx*dt;s.vz-=13.8*dt;s.z+=s.vz*dt
    s.tuck=lerp(s.tuck,s.pressed?1:0,1-Math.exp(-dt*17))
    s.spin=lerp(s.spin,s.pressed?6.38+s.p*1.64+s.wind:0,1-Math.exp(-dt*(s.pressed?9:19)))
    s.rot+=s.spin*dt
    const alignment=Math.abs(Math.cos(s.rot))
    s.hint='翻身 '+Math.round(s.rot*180/Math.PI)+'° · 接近 '+(Math.floor(s.rot/Math.PI+.5)||1)*180+'° 时伸直入水'
    if(s.z+.87>bridge.water+.07+.86*alignment)return
    const mark=clamp(1-Math.abs(s.x-bridge.target)/1.61,0,1)
    const points=alignment<.42?0:Math.round((mark*3+4+Math.min(3,Math.floor(s.rot/Math.PI+.13)))*alignment**4)
    s.phase='splash';s.score+=points;s.turn++;s.beep(240,.2)
    s.status=s.score+' 分 · '+s.turn+' / 5 跳'
    s.pause((alignment>.958?'垂直入水':'水花溅起来了')+'　+'+points+' 分',1.03,()=>{
      if(s.turn===5)s.complete('五跳完成',Math.ceil(s.score/4))
      else resetDive(s)
    })
  },
  draw(s,a){
    if(s.phase==='splash'){
      const t=1-s.wait/1.03
      for(let j=0;j<23;j++){
        const f=tau*j/23,r=(.19+t*1.57)*(.72+.28*Math.cos(j*17))
        a.ball([s.x+Math.cos(f)*r,Math.sin(f)*r,bridge.water+.11+Math.max(0,t*(1-t*1.4))*(j%7+1)],.119-t*.05,j%2?white:0x93dedc)
      }
      return
    }
    const upright=s.phase==='ledge'
    const tuck=upright?s.p*.92:lerp(.07,.99,s.tuck)
    const arms=upright?.45-s.p*.96:lerp(.45-s.p*.96,2.89-1.95*tuck,clamp(s.t/.16,0,1))
    a.actor([s.x,0,s.z],Math.PI,{bend:tuck,turn:s.rot,arm:arms,other:arms})
    if(upright){
      waterRings(a,s.age)
      a.signal([s.x,0,s.z+2.23*a.bodyScale])
      if(s.pressed){
        const v=4.27+s.p*3.82,flight=(v+Math.sqrt(v*v+2*13.8*(s.z-bridge.water)))/13.8
        a.ring([s.x-(.64+s.p*1.04+s.wind)*flight,0,bridge.water+.2],.36,gold)
      }
    }
  }
}

function resetSkate(s){
  s.x=0;s.speed=6.8;s.dir=1;s.height=0;s.grab=0;s.combo=1;s.crouch=0;s.hold=0;s.landing=-1;s.phase='ramp'
}
export const skate={
  warmup(a){
    skateboard((u,v,h)=>[u,v,pipe.z+.2+h],(p,q,r,c)=>a.line(p,q,r,c))
  },
  init(s){resetSkate(s);s.hint='按住出发 · 下坡压板，上坡松开，腾空抓板，落地前放手'},
  step(s,dt){
    s.status=s.score+' 分 ×'+s.combo+' · '+Math.ceil(Math.max(0,60-s.t))+' 秒'
    if(!s.started)return
    if(s.t>=60){s.complete('滑行结束',Math.min(15,Math.ceil(s.score/130)));return}
    s.crouch=lerp(s.crouch,s.pressed?1:0,1-Math.exp(-dt*17))
    s.hold=lerp(s.hold,s.phase==='air'&&s.pressed?1:0,1-Math.exp(-dt*20))
    if(s.phase==='fall')return
    if(s.phase==='air'){
      s.height+=s.rise*dt;s.rise-=11*dt
      if(s.pressed)s.grab+=dt
      s.meter=clamp(s.grab/.72,0,1)
      s.hint=s.rise>0?'按住抓板':'落地前松开！'
      if(s.height<=0){
        s.height=0;s.dir*=-1;s.meter=null
        if(s.pressed){
          s.phase='fall';s.combo=1;s.beep(142)
          s.pause('落地时还抓着板，重新找平衡',.73,()=>resetSkate(s));return
        }
        s.landing=s.age
        const score=Math.round((7+s.peak*10+s.grab*118)*s.combo)
        s.score+=score;s.combo=s.grab>.16?Math.min(5,s.combo+1):1
        s.beep(692);s.grab=0;s.phase='ramp'
      }
    }else{
      const uphill=s.x*s.dir>pipe.flat,downhill=s.x*s.dir< -pipe.flat
      s.hint=uphill?'上坡，松手起跳':downhill?'下坡，按住压板加速':'通过白线后松开'
      // Along the curve, gravity trades speed for height. A slow rider
      // reverses on the slope instead of being launched by a minimum speed.
      const slope=clamp((Math.abs(s.x)-pipe.flat)/radius,0,1)
      const pump=s.pressed?(uphill?-2.85:downhill?4.7:2.7):0
      s.speed=Math.min(10,s.speed+dt*((downhill?1:-1)*slope*6.8+pump-.5))
      if(!uphill&&!downhill)s.speed=Math.max(s.speed,2.5)
      if(s.speed<=0){s.speed=.38;s.dir*=-1}
      s.x+=s.speed*s.dir*dt*Math.sqrt(1-slope*slope)
      if(Math.abs(s.x)>=pipe.lip){
        s.x=pipe.lip*s.dir
        if(s.speed<2.65){s.dir*=-1;s.hint='速度不够 · 下坡时按住加速';return}
        s.rise=s.speed*.82;s.peak=s.rise*s.rise/22;s.phase='air';s.beep(395)
      }
    }
  },
  draw(s,a){
    // Follow the tangent of the circular ramp, levelling the deck in the air.
    const d=Math.abs(s.x),air=clamp(s.height/.86,0,1)
    const tilt=Math.sign(s.x)*Math.asin(clamp((d-pipe.flat)/radius,0,1))*(1-.84*air)
    const c=Math.cos(tilt),sn=Math.sin(tilt)
    const floor=pipe.z+rampRise(s.x)
    const z=floor+s.height,at=(u,v,h)=>[s.x+c*u-sn*(h+.2),v,z+sn*u+c*(h+.2)]
    skateboard(at,(p,q,r,color)=>a.line(p,q,r,color))
    const impact=Math.sin(clamp((s.age-s.landing)/.25,0,1)*Math.PI)
    const low=s.phase==='fall'?1:Math.min(1,s.crouch+.75*impact)
    const bend=.37+.71*low,grab=s.hold
    // The figure rotates around the hips. Put that pivot above the tilted board
    // so both feet keep their stance when the rider rolls back down.
    const hip=1.28*.68*a.bodyScale,base=at(-.09,0,.05+hip)
    base[2]-=hip
    a.actor(base,0,{turn:-tilt,stride:.2,bend:lerp(bend,1.66,grab),arm:lerp(1.47,.14,low),other:1.38,
      lean:lerp(.16+.47*low,1.34,grab),right:at(.37,-.14,.07),weight:grab})
    if(!s.started)a.signal([base[0],0,base[2]+2.07*a.bodyScale])
  }
}
