import {clamp,rampHeight} from './world.js'
import {red,teal,gold,white,wood,dark,lerp,horizontal,skateboard} from './court.js'

const tau=Math.PI*2
const power=t=>1-Math.abs((t%2)-1)
const ball=(x,y,c,r=.244)=>({x,y,c,r,vx:0,vy:0})
function startEnd(s){
  s.phase='aim';s.turn=0;s.pieces=[ball(s.rand()*1.82-.91,-3.42+s.rand()*.84,white,.16)]
  s.direction=0;s.power=.6;s.meter=null
}
function roll(s,x,y,c){
  const b=ball(0,4.04,c),len=Math.hypot(x,y-b.y)||1
  const speed=Math.sqrt(2*5.1*len)
  b.vx=speed*x/len;b.vy=speed*(y-b.y)/len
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
export const bowls={
  init(s){s.rival=0;startEnd(s)},
  down(s,p){
    if(s.phase!=='aim')return
    s.drag=p;s.power=0
  },
  move(s,p){
    if(!s.pressed||!s.drag||s.phase!=='aim')return
    const dx=p.sx-s.drag.sx,dy=p.sy-s.drag.sy
    if(Math.hypot(dx,dy)<4)return
    s.pulled=true
    s.power=clamp(Math.hypot(dx,dy)/115,0,1)
    s.direction=clamp(-(dx+dy*2)/88,-1,1)
  },
  up(s,p){
    if(s.phase!=='aim')return
    if(s.drag&&p&&Math.hypot(p.sx-s.drag.sx,p.sy-s.drag.sy)>5){
      const dx=p.sx-s.drag.sx,dy=p.sy-s.drag.sy
      s.direction=clamp(-(dx+dy*2)/88,-1,1);s.power=clamp(Math.hypot(dx,dy)/115,0,1)
    }
    roll(s,s.direction*2.51,3.05-s.power*8.35,red)
    s.pulled=false;s.drag=null
  },
  cancel(s){s.pulled=false},
  step(s,dt){
    const n=s.turn
    s.status=s.score+' ∶ '+s.rival+' · '+(Math.min(3,Math.floor(n/2)+1))+' / 3'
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
      for(const [pos,vel,bound] of [['x','vx',2.78],['y','vy',5.55]]){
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
    a.actor([0,4.61,.13],-1.55,red,{bend:s.pressed?.78:.17,arm:s.phase==='aim'?.46:1.29})
    a.actor([2.24,3.45,.13],-1.92,teal)
    for(const b of s.pieces)a.ball([b.x,b.y,.13+b.r],b.r,b.c,true)
    if(!s.wait&&s.phase==='aim'&&!s.over){
      const target=[s.direction*2.51,3.05-s.power*8.35,.22]
      a.dots([0,4,.21],target);a.ring(target,.32,gold)
      a.ball([.29,4.07,.73],.246,red,true)
      a.signal([s.pieces[0].x,s.pieces[0].y,.49])
    }
  }
}

function resetDive(s){
  s.phase='ledge';s.p=0;s.meter=null;s.rot=0;s.spin=0;s.t=0
  s.x=-3.32;s.z=2.8;s.status=s.score+' 分 · 第 '+(s.turn+1)+' / 5 跳'
  s.hint='按住蓄力，松开起跳 · 空中再按住翻转，松开伸直'
}
export const dive={
  init:resetDive,
  camera(s){
    const [x,y,z,k]=s.focus
    // Follow only the upper part of a high jump. Settle before entry so the
    // landing ring stays fixed while the player judges the last rotation.
    return [x,y,z+.74*Math.max(0,s.z-3.42),k]
  },
  down(s){if(s.phase==='ledge')s.p=0},
  up(s){
    if(s.phase!=='ledge')return
    s.phase='flight';s.t=0;s.vz=4.27+s.p*3.82;s.vx=.64+s.p*1.04
    s.meter=null;s.beep(492,.15)
  },
  step(s,dt){
    if(s.phase==='ledge'){
      if(s.pressed){s.p=power(s.held*.92);s.meter=s.p}
      return
    }
    if(s.phase!=='flight')return
    s.x-=s.vx*dt;s.vz-=13.8*dt;s.z+=s.vz*dt
    s.spin=lerp(s.spin,s.pressed?7.36:0,1-Math.exp(-dt*(s.pressed?9:19)))
    s.rot+=s.spin*dt
    const alignment=Math.abs(Math.cos(s.rot))
    s.hint='翻身 '+Math.round(s.rot*180/Math.PI)+'° · 接近 '+(Math.floor(s.rot/Math.PI+.5)||1)*180+'° 时伸直入水'
    if(s.z+.87> -1.08+.86*alignment)return
    const mark=clamp(1-Math.abs(s.x+5.01)/1.61,0,1)
    const points=Math.round(mark*3+alignment**6*4+Math.min(3,Math.floor(s.rot/Math.PI+.13))*alignment**2)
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
        a.ball([s.x+Math.cos(f)*r,Math.sin(f)*r,-1.04+Math.max(0,t*(1-t*1.4))*(j%7+1)],.119-t*.05,j%2?white:0x93dedc)
      }
      return
    }
    const upright=s.phase==='ledge'
    const tuck=upright?s.p*.92:s.pressed?.96:.07
    a.actor([s.x,0,s.z],Math.PI,red,{bend:tuck,turn:s.rot,arm:upright?.5:2.89-1.95*tuck,other:upright?.5:2.89-1.95*tuck})
    if(upright){
      a.signal([s.x,0,s.z+2.23*a.bodyScale])
      if(s.pressed){
        const v=4.27+s.p*3.82,flight=(v+Math.sqrt(v*v+2*13.8*3.95))/13.8
        a.ring([s.x-(.64+s.p*1.04)*flight,0,-.95],.36,gold)
      }
    }
  }
}

const cotton=[0xd4482a,white,0x3482b2,gold,0x8b6399]
const basket=[1.54,1.24,10.42]
const shirt=(s,i)=>[-1.82+.91*i,-.91+.18*Math.sin(s.age*4+i),11.43]
function putAway(s,i){
  if(s.packed.has(i))return
  s.packed.add(i);s.score++;s.beep(485+s.score*92,.1);s.drag=null;s.wet[i]=0
  if(s.score===5)s.complete('赶在雨里收齐了！',5+Math.ceil(Math.max(0,18-s.t)/3))
}
export const washing={
  init(s){
    s.wet=[0,0,0,0,0];s.packed=new Set();s.selected=-1
    s.hint='把衣服拖进右手边的藤篮 · 也可按 1–5 选衣服，空格收起'
  },
  weather(s){return s.sky===4||s.t>=12?4:s.t>=7||s.sky===2?2:1},
  down(s,p,key){
    if(key==='Space'&&s.selected>=0){putAway(s,s.selected);s.selected=-1;return}
    if(!p){
      const i=Number(key.at(-1))-1
      if(cotton[i]&&!s.packed.has(i))s.selected=i
      return
    }
    let nearest=1.02
    for(let i=0;i<5;i++){
      if(s.packed.has(i))continue
      const d=horizontal(p.at(11.43),shirt(s,i))
      if(d<nearest){s.selected=i;nearest=d;s.drag=p}
    }
  },
  move(s,p){if(s.drag)s.drag=p},
  up(s,p){
    if(s.drag&&p&&horizontal(p.at(10.42),basket)<1.41)putAway(s,s.selected)
    s.drag=null
  },
  step(s,dt){
    if(s.started)for(let i=0;i<5;i++){
      if(!s.packed.has(i)&&[2,4].includes(s.weather))s.wet[i]+=dt*(s.weather===4?.137:.064)
    }
    const wet=Math.max(...s.wet)
    s.meter=wet;s.status=s.score+' / 5 · '+(s.weather===1?'雨前 '+Math.ceil(7-s.t)+' 秒':'湿度 '+Math.round(wet*100)+'%')
    if(wet>=1)s.complete('衣服湿透了，收好 '+s.score+' 件')
  },
  draw(s,a){
    a.actor([-.67,1.37,9.8],-1,red,{arm:s.drag?1.62:.39})
    for(let i=0;i<5;i++){
      if(s.packed.has(i)){a.block([1.54,1.24,10.37+i*.045],.64,.5,.064,cotton[i]);continue}
      const [x,y,z]=s.selected===i&&s.drag?s.drag.at(11.43):shirt(s,i)
      const c=cotton[i]
      a.block([x,y,z-.43],.57,.08,.91,c);a.block([x,y,z+.16],.82,.11,.29,c)
      a.block([x,y,z+.44],.09,.112,.19,wood)
      if(s.selected===i)a.signal([x,y,z+.67])
    }
    if(!s.over)a.signal(basket)
  }
}

function resetSkate(s){
  s.x=0;s.speed=6.1;s.dir=1;s.height=0;s.grab=0;s.combo=1;s.phase='ramp';s.yaw=0
}
export const skate={
  init(s){resetSkate(s);s.hint='按住出发 · 下坡压板，上坡松开，腾空抓板，落地前放手'},
  step(s,dt){
    s.status=s.score+' 分 ×'+s.combo+' · '+Math.ceil(Math.max(0,60-s.t))+' 秒'
    if(!s.started)return
    if(s.t>=60){s.complete('滑行结束',Math.min(15,Math.ceil(s.score/130)));return}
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
        const score=Math.round((14+s.grab*118)*s.combo)
        s.score+=score;s.combo=s.grab>.16?Math.min(5,s.combo+1):1
        s.beep(692);s.grab=0;s.phase='ramp'
      }
    }else{
      const uphill=s.x*s.dir>1.97,downhill=s.x*s.dir< -1.97
      s.hint=uphill?'上坡，松手起跳':downhill?'下坡，按住压板加速':'通过白线后松开'
      s.speed=clamp(s.speed+dt*((downhill?2.7:uphill?-2.94:0)+(s.pressed?(uphill?-2.53:2.8):-.55)),3.45,10)
      s.x+=s.speed*s.dir*dt
      if(Math.abs(s.x)>=5.1){
        s.x=5.1*s.dir;s.rise=s.speed*.81;s.phase='air';s.beep(395)
      }
    }
  },
  draw(s,a){
    // Follow the tangent of the circular ramp, levelling the deck in the air.
    const d=Math.abs(s.x),air=clamp(s.height/.86,0,1)
    const tilt=Math.sign(s.x)*Math.asin(clamp((d-2)/3.4,0,1))*(1-.84*air)
    const c=Math.cos(tilt),sn=Math.sin(tilt)
    const floor=.2+rampHeight(s.game.x+s.x,s.game.y)+.33*clamp((d-4.6)/.5,0,1)
    const z=floor+s.height,at=(u,v,h)=>[s.x+c*u-sn*(h+.2),v,z+sn*u+c*(h+.2)]
    skateboard(at,(p,q,r,color)=>a.line(p,q,r,color))
    const low=s.pressed||s.phase==='fall',bend=low?1:.37
    // The figure rotates around the hips. Put that pivot above the tilted board
    // so both feet keep their stance when the rider rolls back down.
    const hip=1.28*.73*a.bodyScale,base=at(-.09,0,.05+hip)
    base[2]-=hip
    a.actor(base,0,red,{turn:-tilt,stride:.14,bend,arm:low?.14:1.47,other:1.38,lean:low?.63:.16})
    if(!s.started)a.signal([base[0],0,base[2]+2.07*a.bodyScale])
  }
}
