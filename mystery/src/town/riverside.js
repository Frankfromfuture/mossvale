import {clamp,stream} from './world.js'
import {arc,red,teal,gold,white,wood,dark,screenAxis} from './court.js'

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
  const end=[.15,3.24,2.53+(s?.wait?.96:0)]
  const base=s?a.actor([-.4,1.69,.09],1.42,{arm:s.wait?2.56:1.37,bend:.25}):[.64,0,.32]
  a.line(base,end,.065,wood,.035)
  if(!s){
    for(const u of [.4,.7,1])a.target(arc(base,end,u),.5)
  }
  if(s?.wait&&s.cue){
    a.line(end,[.54,3.39,1.64],.019,white)
    a.line([.51,3.37,1.78],[.89,3.31,1.21],.176,teal,.08);a.ball([.88,3.31,1.14],.16,gold)
  }else{
    const side=s?.side??0
    const float=[side,stream(a.g.x+side)-a.g.y,-.69+Math.sin(t*4)*.09-(s?.cue?.37:0)]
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
    if(s.t<.28)return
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
const applePos=(x,z)=>screenAxis(x,1.96,z)
const branches=[[-1.14,2.74],[-.54,3.28],[.16,2.59],[.75,3.47],[1.24,2.63]]
function fruit(a,p,bad){
  a.ball(p,.23,bad?0x88bb39:red,true)
  a.line([p[0],p[1],p[2]+.17],[p[0]+.1,p[1],p[2]+.37],.036,wood)
  a.ball([p[0]+.16,p[1],p[2]+.32],.079,0x549346)
}
function orchard(a,s){
  const picked=s?clamp(Math.round(s.goal/1.33)+2,0,4):-1
  for(const [i,[x,h]] of branches.entries()){
    const p=screenAxis(x,1.02,h)
    if(i===picked&&!s.over){
      const u=clamp(s.t/(1.31-s.turn*.031),0,1)
      // An apple falls from its branch into the open lane in front of the trunk.
      fruit(a,arc(p,applePos(s.goal,1.06),u,(h-1.06)*.25),s.bad)
    }else fruit(a,p,false)
    if(!s)a.target(p,.42)
  }
  const x=s?.x??0,p=applePos(x,.07)
  if(s)a.actor([p[0]-.68,p[1]-.24,.08],.38,{arm:1.23,other:1.21})
  const z=s?.92:.32
  a.line(applePos(x-.64,z),applePos(x+.64,z),.257,wood)
  a.line(applePos(x-.77,z+.22),applePos(x+.77,z+.22),.087,gold)
  if(!s)a.target(applePos(0,z),.85)
  else if(!s.over)a.ring(applePos(s.goal,.12),.32,s.bad?teal:gold)
}
export const apples={
  reach:[4.32,3.35],
  warmup(a){orchard(a)},
  footwork:true,
  init(s){
    s.x=0;s.aim=0;s.goal=(s.rand()-.5)*5.4;s.bad=false
    s.hint='点一下开始 · 左右移动果篮，接红苹果，避开青果'
  },
  down(s,p){if(p)apples.move(s,p)},
  move(s,p){
    const [x,y]=p.at()
    s.aim=clamp((x-y)/Math.SQRT2,-3,3)
  },
  step(s,dt){
    s.status=turn(s,12)
    if(!s.started)return
    s.hint=s.bad?'青果还没熟，躲开它':'接住红苹果！'
    if(s.horizontal)s.aim=clamp(s.aim+s.horizontal*dt*6.2,-3,3)
    s.x+=clamp(s.aim-s.x,-dt*6.6,dt*6.6)
    if(s.t<1.31-s.turn*.031)return
    const caught=Math.abs(s.x-s.goal)<.91
    if(caught&&!s.bad)s.score++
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
  if(s)a.actor(at(0,0,.16),s.dir>0?0:Math.PI,{bend:.97,arm:1.14})
  const wave=s?Math.cos(s.t*6)*.42:0
  const from=at(-.41,-1.29,(s?.83:.44)+wave),to=at(.41,1.29,(s?.83:.44)-wave)
  a.line(from,to,.055,wood)
  a.line(arc(from,to,.78),to,.103,gold,.135)
}
export const boat={
  reach:[5.58,3.8],
  warmup(a,t){skiff(a,t)},
  init(s){
    s.dir=s.game.x<0?-1:1;s.x=mooring(s.game);s.aim=0;s.d=0;s.combo=0
    s.gates=Array.from({length:8},(_,i)=>({d:1.81+i*1.24,x:(s.rand()-.5)*3.52}))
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
    s.x+=clamp(s.aim-s.x,-dt*4.7,dt*4.7)
    s.d+=dt*(.72+s.turn*.085)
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
// Keep both posts inside the surveyed quay, clear of the bridge and lamp.
const bellPitch=1.32
const bell=(k,z)=>screenAxis((k-1.5)*bellPitch,-.38,z)
function melody(s){
  if(!s.seq.length)s.seq.push(s.rand()*4|0)
  s.seq.push(s.rand()*4|0);s.index=0;s.t=0;s.played=-1;s.ready=false
}
function chimes(a,s){
  a.line(bell(-.56,2.91),bell(3.56,2.91),.102,wood)
  for(const k of [-.46,3.46]){
    a.line(bell(k,.03),bell(k,3.01),.093,wood)
    a.line(bell(k,.03),bell(k,.29),.156,dark)
    a.ball(bell(k,2.91),.124,gold)
  }
  for(let k=0;k<4;k++){
    const lit=s?.flash>0&&k===s.lit
    const sway=lit?.084*Math.sin(s.flash*27):0
    const edge=k+sway
    a.line(bell(k,2.91),bell(k+sway*.36,2.35),.033,dark)
    a.line(bell(k+sway*.44,2.16),bell(edge,1.84),.258,lit?white:hues[k],.374)
    a.line(bell(edge-.31,1.63),bell(edge+.31,1.63),.083,gold)
    a.ball(bell(edge,1.43),.105,gold)
    if(lit)a.signal(bell(k,2.57))
    if(!s){
      a.target(bell(k,1.71),.57)
      a.target(bell(k,2.28),.49)
    }
  }
}
export const bells={
  reach:[3.05,2.46],
  warmup(a){chimes(a)},
  init(s){
    s.seq=[];s.lit=-1;s.flash=0;s.hint='轻点听第一遍 · 照亮起的顺序敲钟，也可以按 1–4'
    melody(s)
  },
  down(s,p,key){
    if(!s.ready)return
    const n=p?clamp(Math.round((p.sx-180)/(bellPitch*10)+1.5),0,3):parseInt(key.at(-1))-1
    if(!notes[n])return
    if(n!==s.seq[s.index]){s.complete('这一声敲错了');return}
    s.lit=n;s.flash=.23;s.beep(notes[n],.34)
    if(++s.index===s.seq.length){
      s.score++
      if(++s.turn===4)s.complete('四段旋律都对了！')
      else s.pause('敲对了，再添一声',.83,()=>melody(s))
    }
  },
  step(s,dt){
    s.status=turn(s,4);s.flash-=dt
    if(!s.started)return
    const i=Math.floor((s.t-.47)/.82)
    s.ready=i>=s.seq.length
    if(!s.ready&&i>=0&&i!==s.played){
      s.played=i;s.lit=s.seq[i];s.flash=.53;s.beep(notes[s.lit],.39)
    }
    s.hint=s.ready?'轮到你了 · 点钟或按 1–4　'+s.index+' / '+s.seq.length:'记住亮起的顺序'
  },
  draw(s,a){
    chimes(a,s)
    a.actor([.24,-.06,.083],-2.33,{arm:s.ready?1.12:.27})
  }
}
