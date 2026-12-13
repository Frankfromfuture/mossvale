import {clamp,stream} from './world.js'
import {red,teal,gold,white,wood,dark,screenAxis} from './court.js'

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
export const fishing={
  init(s){
    s.t=0;s.bite=1.6+s.rand()*2.42;s.cue=false;s.side=(s.rand()-.5)*2.17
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
  draw(s,a){
    const end=[.15,3.24,2.53+(s.wait?.96:0)],float=[s.side,stream(s.game.x+s.side)-s.game.y,-.69+Math.sin(s.age*4)*.09-(s.cue?.37:0)]
    const hand=a.actor([-.4,1.69,.09],1.42,red,{arm:s.wait?2.56:1.37,bend:.25})
    a.line(hand,end,.081,wood,.045)
    if(s.wait&&s.cue){
      a.line(end,[.54,3.39,1.64],.019,white)
      a.line([.51,3.37,1.78],[.89,3.31,1.21],.176,teal,.08);a.ball([.88,3.31,1.14],.16,gold)
    }else{
      a.line(end,float,.021,white)
      a.ring([float[0],float[1],-1.06],.38+(s.age*1.25)%1.06,0xb5ebe8)
      a.ball(float,.217,s.cue?gold:red,true)
      if(!s.started||s.cue)a.signal(float,9)
    }
  }
}
const applePos=(x,z)=>screenAxis(x,1.96,z)
export const apples={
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
  draw(s,a){
    const h=5.77-4.71*(s.t/(1.31-s.turn*.031))**2
    const p=applePos(s.x,.07)
    a.actor([p[0]-.68,p[1]-.24,.08],.38,red,{arm:1.23,other:1.21})
    a.line(applePos(s.x-.64,.92),applePos(s.x+.64,.92),.257,wood)
    a.line(applePos(s.x-.77,1.14),applePos(s.x+.77,1.14),.087,gold)
    if(!s.over){
      a.ball(applePos(s.goal,h),.32,s.bad?0x7ab839:red,true)
      a.line(applePos(s.goal,h+.21),applePos(s.goal+.14,h+.53),.056,wood)
      a.ring(applePos(s.goal,.12),.32,s.bad?teal:gold)
      if(!s.started)a.signal(applePos(s.goal,h+.62))
    }
  }
}
function river(s,d,x,z){
  const u=s.dir*d
  return [u,stream(s.game.x+u)-s.game.y-x,z]
}
export const boat={
  init(s){
    s.dir=s.game.x<0?-1:1;s.x=0;s.aim=0;s.d=0;s.combo=0
    s.gates=Array.from({length:8},(_,i)=>({d:1.81+i*1.24,x:(s.rand()-.5)*3.52}))
    s.hint='点一下出发 · 左右掌舵，穿过成对的红黄浮标'
  },
  camera(s){
    const [x,y]=river(s,s.d+1.25,0,0)
    return [x,y,.19,2.25]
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
    for(let j=-6;j<=6;j++)a.ball(river(s,s.d+j*.153,s.x,-.79),.35-.0049*j*j,wood)
    a.actor(river(s,s.d,s.x,-.54),s.dir>0?0:Math.PI,red,{bend:.97,arm:1.14,scale:.58})
    const wave=Math.cos(s.t*6)*.42
    a.line(river(s,s.d,s.x-1.16,.01+wave),river(s,s.d,s.x+1.16,.01-wave),.067,gold)
    for(let i=0;i<13;i++)a.ball(river(s,s.d-.84-(i*.22+s.t)%1.54,s.x+.5*(i%2?1:-1),-1.05),.057,white)
  }
}

const notes=[392,494,587,784],hues=[red,0xefaa28,teal,0x6862ac]
const bell=(k,z)=>screenAxis((k-1.5)*2.49,1.03,z)
function melody(s){
  if(!s.seq.length)s.seq.push(s.rand()*4|0)
  s.seq.push(s.rand()*4|0);s.index=0;s.t=0;s.played=-1;s.ready=false
}
export const bells={
  init(s){
    s.seq=[];s.lit=-1;s.flash=0;s.hint='轻点听第一遍 · 照亮起的顺序敲钟，也可以按 1–4'
    melody(s)
  },
  down(s,p,key){
    if(!s.ready)return
    const n=p?clamp(Math.round((p.sx-180)/56+1.5),0,3):parseInt(key.at(-1))-1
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
    a.line(bell(-.51,3.96),bell(3.51,3.96),.158,wood)
    for(const k of [-.51,3.51])a.line(bell(k,-1.15),bell(k,4.11),.139,wood)
    for(let k=0;k<4;k++){
      const lit=s.flash>0&&k===s.lit
      a.line(bell(k,3.96),bell(k,2.53),.053,dark)
      for(let j=0;j<6;j++)a.ball(bell(k,1.69+j*.177),.69-j*.065,lit?white:hues[k])
      a.ball(bell(k,.99),.147,gold)
      if(lit)a.signal(bell(k,3.34))
    }
    a.actor([1.19,.85,.083],-2.33,red,{arm:s.ready?1.12:.27})
  }
}
