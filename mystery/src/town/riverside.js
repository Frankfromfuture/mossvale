import {fruitSpurs,inLeaves} from './fruit.js'
import {clamp,stream,canWalk} from './world.js'
import {arc,lerp,red,teal,gold,white,wood,dark,screenAxis} from './court.js'

const turn=(s,n)=>s.score+' 分 · '+Math.min(n,s.turn+1)+' / '+n
function catchFish(s,ok,line){
  s.turn++;if(ok)s.score++
  s.status=s.score+' 条 · '+s.turn+' / 5 竿'
  s.beep(ok?824:171,.15)
  s.pause(line,.74,()=>{
    if(s.turn>=5||s.score>=3)s.complete(s.score>=3?'鱼篓装满了':'收竿了')
    else fishing.init(s)
  })
}
// The resting rod, the line in the water and the raised catch all use
// the same dock, tip and float. Leave the near end free for dock services.
function rod(a,t,s){
  const windup=s?.started?clamp(s.t/.46,0,1):0
  const cast=smooth(windup)
  const pull=s?.wait?Math.sin(Math.PI*(1-s.wait/.74))**.7:0
  const angle=1.67-.92*cast+.63*pull+.44*Math.sin(windup*Math.PI*2)*(1-windup)
  const base=s?a.actor([-.4,1.69,.05],1.42,{arm:1.12+.44*cast+.92*pull,other:.68+.33*cast+.84*pull,
    lean:.19*cast-.22*pull,bend:.16+.29*Math.sin(windup*Math.PI)-.13*pull}):[.64,0,.32]
  const end=s?[base[0]+.15+s.side*.28,base[1]+Math.cos(angle)*1.49,base[2]+Math.sin(angle)*1.49]:[.15,3.24,2.53]
  a.line(base,end,.065,wood,.035)
  if(!s){
    for(const u of [.4,.7,1])a.target(arc(base,end,u),.5)
  }
  if(s&&cast<1){
    const float=arc([end[0],end[1],end[2]-.76],[s.side,stream(a.g.x+s.side)-a.g.y,-.69],cast,1.18)
    a.line(end,float,.02,white);a.ball(float,.217,red,true)
    if(!s.started)a.signal([end[0],end[1],end[2]+.08])
    return
  }
  if(s?.wait&&s.cue){
    const hook=arc([s.side,stream(a.g.x+s.side)-a.g.y,-.86],[end[0],end[1],end[2]-1.25],clamp((.74-s.wait)*3.7,0,1))
    a.line(end,hook,.018,white)
    const tail=[hook[0]+.36,hook[1]-.09,hook[2]-.46]
    a.line(hook,tail,.176,teal,.08);a.ball(tail,.16,gold)
  }else{
    const side=s?.side??0
    const dip=s?.cue?clamp((s.t-s.bite)*7,0,1):0
    const float=[side,stream(a.g.x+side)-a.g.y,-.69+Math.sin(t*4)*.09-dip*.41]
    a.line(end,float,.021,white)
    a.ring([float[0],float[1],-1.06],.38+(t*1.25)%1.06,0xb5ebe8)
    a.ball(float,.217,s?.cue?gold:red,true)
    if(!s)a.target(float,.64)
    else if(!s.started||s.cue)a.signal(float,9)
  }
}
export const fishing={
  reach:[4.5,3.65],
  warmup(a,t){rod(a,t)},
  init(s){
    s.t=0;s.bite=1.6+s.rand()*2.42;s.cue=false;s.side=s.turn?(s.rand()-.5)*2.17:0
    s.hint=s.started?'等浮漂下沉':'点一下或按空格抛竿，等浮漂下沉再提竿'
  },
  down(s){
    if(s.t<.46)return
    const ok=s.t>=s.bite
    catchFish(s,ok,ok?'上钩了！':'提竿早了')
  },
  step(s){
    s.status=s.score+' 条 · '+(s.turn+1)+' / 5 竿'
    if(!s.started)return
    if(s.t>=s.bite&&!s.cue){s.cue=true;s.beep(908,.15);s.hint='就是现在！点一下提竿'}
    if(s.t>s.bite+.91)catchFish(s,false,'鱼游走了')
  },
  draw(s,a){rod(a,s.age,s)}
}
// Keep a clear strip in front of each tree. Its screen direction stays
// left-to-right even where the only free space follows a shopfront.
function pickingLane(g){
  let best,quality=-Infinity
  for(const [x,y] of [[1.58,1.58],[1.25,2.8],[.5,3.25],[2.8,1.1],[-.6,3.5],[3.3,.2]])
    for(const dx of [.7071,1.4142,0]){
      const lane={x,y,dx,dy:dx-1.4142}
      let score=0
      for(let i=-12;i<=12;i++){
        const u=g.x+x+dx*i/4,v=g.y+y+lane.dy*i/4
        if(canWalk(u,v))score++
        if(canWalk(u-.27,v-.27)&&canWalk(u+.25,v+.25))score+=.5
      }
      if(score>quality){quality=score;best=lane}
    }
  return best
}
const basketAt=(lane,x,z)=>[lane.x+x*lane.dx+.38,lane.y+x*lane.dy+.38,z]
function fruit(a,p,bad,r=.181){
  a.ball(p,r,bad?0x8eb83b:0xd94a2c)
  a.line([p[0],p[1],p[2]+r*.78],[p[0]+.061,p[1],p[2]+r+.079],.024,wood)
  a.ball([p[0]+.1,p[1],p[2]+r+.05],.057,0x54823b)
}
function orchard(a,s){
  const lane=s?.lane
  const aim=s?basketAt(lane,s.goal,1.08):null
  const spurs=fruitSpurs(a.view.art,a.g.fixture)
  const dropping=s?.started&&!s.over
  const picked=dropping?Math.round(clamp(s.goal/6+.5,0,1)*(spurs.length-1)):-1
  for(const [i,spot] of spurs.entries()){
    if(i!==picked)inLeaves(a.view,a.engine,spot)
  }
  if(dropping){
    // Only a detached apple leaves the crown. Its first frame and its
    // landing share the map's depth projection with the branch and basket.
    const p=spurs[picked]?.p??[0,0,3.2],u=clamp(s.t/(1.31-s.turn*.031),0,1)
    fruit(a,arc(p,aim,u,(p[2]-aim[2])*.25),s.bad,lerp(.134,.181,Math.min(1,u*6)))
  }
  const x=s?.x??0
  const squash=s?.caught?Math.sin(clamp((s.age-s.caught)/.31,0,1)*Math.PI):0
  const z=s?.92-.14*squash:.32
  const center=s?basketAt(lane,x,z):screenAxis(0,1.96,z)
  const rim=(u,h=.22)=>[center[0]+u*.7071,center[1]-u*.7071,z+h]
  if(s)a.actor([center[0]-.38,center[1]-.38,.02],Math.PI/4,{right:rim(.36),left:rim(-.36),
    lean:.12+.14*squash,bend:.16+.51*squash})
  a.line(rim(-.53,-.05),rim(.53,-.05),.247,wood)
  if(s?.caught&&s.age-s.caught<.34)fruit(a,rim(0,.27-.15*squash),false)
  a.line(rim(-.77),rim(.77),.082,gold)
  if(!s)a.target(center,.85)
  else if(!s.over)a.ring([aim[0],aim[1],.12],.32,s.bad?teal:gold)
}
export const apples={
  reach:[4.32,3.35],
  warmup(a){orchard(a)},
  footwork:true,
  init(s){
    s.lane=pickingLane(s.game);s.x=0;s.aim=0;s.goal=(s.rand()-.5)*5.4;s.bad=false
    s.hint='点一下开始 · 左右移动果篮，接红苹果，避开青果'
  },
  camera(s){return [s.lane.x,s.lane.y,1.74]},
  down(s,p){if(p)apples.move(s,p)},
  move(s,p){
    const [x,y]=p.at()
    s.aim=clamp((x-y-s.lane.x+s.lane.y)/Math.SQRT2,-3,3)
  },
  step(s,dt){
    s.status=turn(s,12)
    if(!s.started)return
    s.hint=s.bad?'青果还没熟，躲开它':'接住红苹果！'
    if(s.horizontal)s.aim=clamp(s.aim+s.horizontal*dt*6.2,-3,3)
    s.x+=clamp(s.aim-s.x,-dt*6.6,dt*6.6)
    if(s.t<1.31-s.turn*.031)return
    const caught=Math.abs(s.x-s.goal)<.91
    if(caught&&!s.bad){s.score++;s.caught=s.age}
    if(caught&&s.bad)s.score=Math.max(0,s.score-1)
    s.beep(caught!==s.bad?723:178)
    if(++s.turn===12){s.complete('装篮结束');return}
    s.bad=s.turn%4===2;s.goal=(s.rand()-.5)*5.88;s.t=0
  },
  draw(s,a){orchard(a,s)}
}
function river(s,d,x,z){
  const u=s.dir*d
  return [u,stream(s.game.x+u)-s.game.y-x,z]
}
function mooring(g){
  const mid=stream(g.x)
  return mid-g.y+Math.sign(g.y-mid)*3.5
}
// One hull for both the moored and moving boat. The first strokes lead
// out of the berth and into the current before the first pair of buoys.
function skiff(a,t,s){
  const [x,y]=s?river(s,s.d,s.x,0):[0,stream(a.g.x)-a.g.y-mooring(a.g)]
  const z=-.84+.035*Math.sin(t*2.35)
  const at=(u,v,h)=>[x+u,y+v,z+h]
  for(let j=-6;j<=6;j++){
    const u=j*.29,w=.77-.016*j*j
    a.block(at(u,0,-.29),.31,2*w,.24,0x835236)
    for(const sign of [-1,1]){
      a.block(at(u,sign*w,-.23),.31,.14,.55,0x286784)
      a.block(at(u,sign*w,.32),.31,.15,.063,0xffdc93)
    }
    if(j%4===0)a.block(at(u,0,.02),.38,2*w,.13,0xc98651)
    if(!s&&j%2===0)a.target(at(u,0,.2),w+.21)
  }
  const phase=s?.stroke||0,dir=s?.dir??1
  const tilt=.76*Math.sin(phase),turn=.39*Math.cos(phase)+.08*(s?.rudder||0)
  // Sample the shaft at both grips and at each blade. Its length stays
  // constant as the rower dips the two ends alternately into the water.
  const shaft=u=>at(dir*(.41+u*Math.sin(turn)*Math.cos(tilt)),dir*u*Math.cos(turn)*Math.cos(tilt),
    (s?.91:.44)+u*Math.sin(tilt))
  const from=shaft(-2.13),to=shaft(2.13)
  if(s)a.actor(at(0,0,.15),dir>0?0:Math.PI,{seat:true,lean:.14+.15*Math.cos(phase),
    right:shaft(-.33),left:shaft(.33)})
  a.line(from,to,.055,wood)
  for(const sign of [-1,1]){
    const blade=shaft(sign*2.13)
    a.line(shaft(sign*1.64),blade,.086,gold,.145)
    if(blade[2]<-1.02)a.ring([blade[0],blade[1],-1.06],.23,white,7)
  }
}
export const boat={
  reach:[5.58,3.8],
  warmup(a,t){skiff(a,t)},
  init(s){
    s.dir=s.game.x<0?-1:1;s.x=mooring(s.game);s.aim=0;s.d=0;s.combo=0;s.rudder=0;s.stroke=0
    s.gates=Array.from({length:8},(_,i)=>({d:2.38+i*1.54,x:(s.rand()-.5)*3.52}))
    s.hint='点一下出发 · 左右掌舵，穿过成对的红黄浮标'
  },
  camera(s){
    const [x,y]=river(s,s.d+1.25,0,0)
    return [x,y,.19]
  },
  down(s,p){if(p)boat.move(s,p)},
  move(s,p){
    const [dx,dy]=p.at(-.94)
    s.aim=clamp(stream(s.game.x+dx)-s.game.y-dy,-2.42,2.42)
  },
  step(s,dt){
    s.status=turn(s,8)
    if(!s.started)return
    if(s.horizontal)s.aim=clamp(s.aim+dt*s.horizontal*4.6,-2.42,2.42)
    const goal=clamp((s.aim-s.x)*6,-4.7,4.7)
    s.rudder=lerp(s.rudder,goal,1-Math.exp(-dt*12))
    s.x+=dt*s.rudder
    s.stroke+=dt*(4.96+.14*s.turn+.26*Math.abs(s.rudder))
    s.d+=dt*(.94+s.turn*.105+.12*Math.sin(s.stroke*2))
    const gate=s.gates[s.turn]
    s.hint='跟着下一对浮标 · 连续通过 '+s.combo+' 道'
    if(s.d>=gate.d){
      const pass=Math.abs(s.x-gate.x)<.93
      if(pass){s.score++;s.combo++}else s.combo=0
      s.beep(pass?839:198)
      if(++s.turn>=8)s.complete('划过终点')
    }
  },
  draw(s,a){
    for(let i=s.turn;i<Math.min(8,s.turn+3);i++){
      const g=s.gates[i]
      for(const sign of [-1,1]){
        const p=river(s,g.d,g.x+sign,-.91)
        a.ball(p,.208,sign>0?gold:red)
        a.line(p,[p[0],p[1],.025],.036,white)
      }
      if(i===s.turn)a.signal(river(s,g.d,g.x,.04))
    }
    skiff(a,s.age,s)
    for(let i=0;i<13;i++)a.ball(river(s,s.d-.84-(i*.22+s.t)%1.54,s.x+.5*(i%2?1:-1),-1.05),.057,white)
  }
}

const notes=[392,494,587,784],hues=[red,0xefaa28,teal,0x6862ac]
// The beam follows the quay's world X axis. The projected spacing, contact
// points and walking lane all come from this one row, at every zoom.
const pitch=1.6,mid=-.8,row=-1.34
const bell=(k,z)=>[mid+(k-1.5)*pitch,row,z]
const smooth=u=>u*u*(3-2*u)
const face=-1.3
function pickBell(p){
  const [x,y]=p.at(1.91)
  let nearest=-1,best=.67**2
  for(let k=0;k<4;k++){
    const [u,v]=bell(k,1.91),dx=x-u,dy=y-v
    // A tall pick area through the bell lip and crown, along the screen ray.
    const d2=(dx-dy)**2/2+(dx+dy)**2/12
    if(d2<best){best=d2;nearest=k}
  }
  return nearest
}
function melody(s){
  if(!s.seq.length)s.seq.push(s.rand()*4|0)
  s.seq.push(s.rand()*4|0)
  s.index=0;s.ready=false;s.stroke=null;s.queue=s.seq.slice();s.nextNote=s.age+.28
  s.hint='记住亮起的顺序'
}
function chimes(a,s){
  a.line(bell(-.55,2.91),bell(3.55,2.91),.102,wood)
  for(const k of [-.46,3.46]){
    a.line(bell(k,.02),bell(k,3.01),.093,wood)
    a.line(bell(k,.03),bell(k,.29),.156,dark)
    a.ball(bell(k,2.91),.124,gold)
  }
  for(let k=0;k<4;k++){
    const elapsed=s?.lit===k?s.age-s.rang:1
    const lit=elapsed<.26
    const swing=elapsed<.7?.17*Math.sin(elapsed*22)*Math.exp(-elapsed*5):0
    const at=(z,x=0)=>[bell(k,z)[0]+x,row-swing*(2.91-z),z]
    a.line(at(2.91),at(2.33),.034,dark)
    a.line(at(2.16),at(1.84),.258,lit?white:hues[k],.374)
    a.line(at(1.63,-.32),at(1.63,.32),.083,gold)
    a.ball(at(1.43),.105,gold)
    if(lit)a.signal(at(2.6))
    if(!s){a.target(at(1.71),.57);a.target(at(2.28),.49)}
  }
}
function ring(s,k){
  s.rang=s.age;s.lit=k
  s.beep(notes[k],.29)
  if(!s.ready)return
  if(k!==s.seq[s.index]){
    s.ready=false;s.queue.length=0
    s.pause('这一声敲错了',.35,()=>s.complete('这一声敲错了'))
  }else if(++s.index===s.seq.length){
    s.score++;s.turn++;s.ready=false;s.status=turn(s,4)
    if(s.turn===4)s.pause('四段旋律都对了！',.42,()=>s.complete('四段旋律都对了！'))
    else s.pause('敲对了，再添一声',.72,()=>melody(s))
  }
}
export const bells={
  reach:[3.14,2.75],focus:[mid,row+.34,1.48],footwork:true,
  warmup(a){chimes(a)},
  init(s){
    s.seq=[];s.lit=-1;s.x=mid;s.stroke=null
    melody(s)
    s.hint='点钟听第一遍 · 按顺序敲钟，也可以按 1–4'
  },
  down(s,p,key){
    if(!s.ready||s.index+s.queue.length+Number(!!s.stroke&&!s.stroke.hit)>=s.seq.length)return
    const k=p?pickBell(p):Number(key.slice(-1))-1
    if(notes[k])s.queue.push(k)
  },
  step(s){
    if(!s.started)return
    s.status=turn(s,4)
    if(!s.stroke&&s.age>=s.nextNote){
      if(s.queue.length){
        const k=s.queue.shift(),to=bell(k,0)[0]-.19
        const distance=Math.abs(to-s.x)
        s.stroke={k,from:s.x,to,start:s.age,walk:distance>.01?.09+distance/5.65:0,hit:false}
      }else s.ready=true
    }
    const m=s.stroke
    if(m){
      const t=s.age-m.start
      const u=m.walk?clamp(t/m.walk,0,1):1
      s.x=lerp(m.from,m.to,u*.55+smooth(u)*.45)
      if(t>=m.walk+.19&&!m.hit){
        m.hit=true;ring(s,m.k)
      }
      if(t>=m.walk+.42){s.stroke=null;s.nextNote=s.age+(s.ready?0:.075)}
    }
    s.hint=s.ready?'轮到你了 · 点钟或按 1–4　'+s.index+' / '+s.seq.length:'记住亮起的顺序'
  },
  draw(s,a){
    chimes(a,s)
    const m=s.stroke,t=m?s.age-m.start-m.walk:1
    const walking=t<0?Math.min(1,(t+m.walk)/.11,-t/.13):0
    const yaw=walking?lerp(face,m.to>m.from?0:-Math.PI,smooth(walking)):face
    const strike=smooth(clamp(t/.19,0,1))*smooth(clamp((.42-t)/.17,0,1))
    const left=m?[bell(m.k,0)[0]+.15,row+.31,1.69]:null
    a.actor([s.x,row+.82,.01],yaw,{left,weight:strike,arm:.14+.42*walking,
      other:.16+.28*strike,lean:.05+.18*strike,bend:.12*strike})
  }
}
