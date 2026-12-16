import {clamp} from './world.js'
import {clay as clayLines,sandCourt,pitch,rink} from './venues.js'
import {arc,red,teal,white,wood,gold,horizontal,lerp} from './court.js'

const stepToward=(a,b,k)=>a+clamp(b-a,-k,k)
const weatherWind=s=>[.23,.58,.89,.35,1.24,.15][s.sky]*Math.sin(s.age*.74+.81)
function send(s,incoming,y=0,kind='tap'){
  const side=incoming?1:-1
  const contact=(s.width-.91)*side
  const from=s.flight?rallyBall(s):[contact,incoming?s.bot:s.player,1.32]
  s.flight={from,to:[-contact,y,1.32],
    duration:(s.sand?(kind==='smash'?.74:kind==='lob'?1.97:1.4):Math.max(.79,1.37-s.combo*.053))*(incoming?1:.93),
    wind:s.sand?weatherWind(s):0,kind,incoming}
  s.phase=incoming?'receive':'return';s.t=0;s.holding=false;s.meter=null
  s.reach=incoming?0:.12+s.rand()*.22
  s.botSwing=incoming?s.age:-1
}
function servesFromRight(s){return !s.sand&&Math.floor((s.score+s.botPoints+1)/2)%2===1}
function rallyBall(s){
  const f=s.flight
  if(!f)return servesFromRight(s)?[s.width-.91,s.bot,1.32]:[-s.width+.91,s.player,1.32]
  const t=clamp(s.t/f.duration,0,1)
  if(s.sand){
    const p=arc(f.from,f.to,t,f.kind==='lob'?4.11:f.kind==='smash'?1.05:2.41)
    p[1]+=Math.sin(t*Math.PI)*f.wind
    return p
  }
  const p=arc(f.from,f.to,t,0)
  const bounce=.77
  const floor=clayLines.z+.179,r=t/bounce,u=(t-bounce)/(1-bounce)
  p[2]=t<bounce?lerp(f.from[2],floor,r)+1.62*4*r*(1-r):lerp(floor,f.to[2],u)+.37*u*(1-u)
  return p
}
function newServe(s){
  s.pendingHit=null;s.t=0;s.phase='serve';s.flight=null;s.player=0;s.bot=0;s.aim=0;s.combo=0;s.lastTap=-5
  s.hint=s.sand?'轻点发球 · 来球时轻点回击，长按扣杀，双击挑高':'点一下或按空格开球 · 来球时挥拍，早晚决定方向'
}
function result(s,won){
  if(s.phase==='dead')return
  s.phase='dead';s.meter=null;s.beep(won?809:166,.16)
  if(s.sand){
    s.lost++
    s.pause('球落沙了 · 这轮连击 '+s.combo+' 次',.94,()=>{
      if(s.lost>=3)s.complete('三轮结束 · 最长连击 '+s.longest)
      else newServe(s)
    })
  }else{
    if(won)s.score++;else s.botPoints++
    s.status=s.score+' ∶ '+s.botPoints
    s.pause((won?'你拿下这一分':'对手得分')+'　'+s.status,.91,()=>{
      if(Math.max(s.score,s.botPoints)>=7&&Math.abs(s.score-s.botPoints)>=2)s.complete((won?'赢下抢七':'抢七结束')+' · '+s.status)
      else newServe(s)
    })
  }
}
function strike(s,kind,timing){
  if(s.phase!=='receive')return
  timing??=s.t/s.flight.duration-1
  if(timing<-.29){s.hint='还早，等球靠近黄圈';return}
  if(timing>.165||Math.abs(s.player-s.flight.to[1])>1.06){result(s,false);return}
  // Record the timing of an early swing, but let the incoming ball reach
  // the strings before reversing its flight.
  if(s.t<s.flight.duration){
    s.pendingHit??={kind,timing}
    s.hint='准备回球'
    return
  }
  s.pendingHit=null
  s.lastHit=s.age;s.combo++
  s.beep(kind==='smash'?900:638,.081)
  const clean=Math.abs(timing)<.085
  if(s.sand){
    s.longest=Math.max(s.combo,s.longest)
    s.score+=1+Number(clean)+Number(kind!=='tap')
    send(s,false,clamp(s.bot*.36+timing*4+weatherWind(s),-1.82,1.82),kind)
  }else{
    const y=clamp(timing*12+s.horizontal*.92,-clayLines.singles,clayLines.singles)
    send(s,false,y,clean?'drive':'tap')
    if(clean)s.flight.duration*=.84
  }
}
function racket(a,hand,dir,lift,turn){
  // A single plane pivots around the hand. Strings end on the inside of the hoop.
  const c=Math.cos(lift),s=Math.sin(lift),x=dir*Math.sin(turn),y=-dir*Math.cos(turn)
  const at=(u,v=0)=>[hand[0]+x*(u*c-v*s),hand[1]+y*(u*c-v*s),hand[2]+u*s+v*c]
  const paint=dir>0?red:teal
  a.line(at(-.075),at(.145),.042,0x272d38)
  a.line(at(.127),at(.18),.041,white)
  const rim=(u,v)=>at(.56+.245*u,.177*v)
  for(const side of [-1,1])a.line(at(.17),rim(-.8,.6*side),.022,paint)
  for(let i=-1;i<=1;i++){
    const t=i*.48,end=Math.sqrt(1-t*t)
    a.thread(rim(-end,t),rim(end,t),0xffecd0)
  }
  for(let i=-2;i<=2;i++){
    const t=i*.34,end=Math.sqrt(1-t*t)
    a.thread(rim(t,-end),rim(t,end),0xffecd0)
  }
  let prev=rim(1,0)
  for(let i=1;i<=24;i++){
    const theta=i*Math.PI/12,next=rim(Math.cos(theta),Math.sin(theta))
    a.line(prev,next,.029,i<=2||i>22?0x252e39:paint)
    prev=next
  }
}
function drawPlayer(s,a,right){
  const yaw=right?Math.PI:0,dir=right?-1:1,x=dir*-s.width,y=right?s.bot:s.player
  const elapsed=s.age-(right?s.botSwing:s.lastHit)
  const receiving=s.flight&&s.flight.incoming!==right
  const serve=s.phase==='serve'&&right===servesFromRight(s)
  const reach=receiving?clamp((s.t/s.flight.duration-.76)/.24,0,1)*clamp(1.65-Math.abs(s.flight.to[1]-y),0,1):0
  const swing=clamp(elapsed/.34,0,1),follow=Math.sin(swing*Math.PI)
  const weight=serve?1:Math.max(reach,1-swing)**2
  // Constrain the middle of the strings to the same 3-D point that
  // reverses the ball. The grip sits one handle length back from it.
  const target=serve?rallyBall(s):receiving?s.flight.to:s.flight?.from
  const grip=[x+dir*.47,y-dir*.21,1.18]
  if(target&&weight){
    const len=Math.hypot(...target.map((v,i)=>v-grip[i]))||1
    for(let i=0;i<3;i++)grip[i]=target[i]+(grip[i]-target[i])*.56/len
  }
  const hand=a.actor([x,y,s.surface],yaw,{slot:right?1:0,bend:.34+.14*reach,
    arm:s.holding&&!right?.5:1.22+.79*follow,other:.96-.32*follow,stride:.13,right:grip,weight})
  if(!s.sand){
    let lift=.88-.52*Math.max(reach,1-swing)+.43*follow,turn=.72+.46*follow-.22*reach
    if(target&&weight){
      const dx=target[0]-hand[0],dy=target[1]-hand[1]
      lift=lerp(lift,Math.atan2(target[2]-hand[2],Math.hypot(dx,dy)),weight)
      turn=lerp(turn,Math.atan2(dir*dx,-dir*dy),weight)
    }
    racket(a,hand,dir,lift,turn)
    return
  }
  const end=[hand[0]+dir*.52,hand[1]+dir*.09,hand[2]+.38-.19*follow]
  const paddle=target?arc(end,target,weight):end
  a.line(hand,paddle,.063,wood)
  a.ball(paddle,.263,elapsed<.26?gold:wood)
}
function makeRally(sand){
  const width=sand?sandCourt.player:clayLines.base-.57
  const surface=sand?sandCourt.z:clayLines.z
  return {
    footwork:true,
    followX(s,limit){
      const left=Math.min(0,limit-s.width-s.player),right=Math.max(0,s.width-s.bot-limit)
      if(!left&&!right)return 0
      const [x]=rallyBall(s)
      return lerp(left,right,clamp(.5+x/(s.width*1.52),0,1))
    },
    warmup(a,t){
      const bounce=t%1
      drawPlayer({age:t,sand,width,surface,bot:0,botSwing:-2},a,true)
      a.ball([width-.77,.03,surface+.21+4.55*bounce*(1-bounce)],sand?.209:.179,sand?0xf56522:0xe3ff38,true)
    },
    init(s){
      s.surface=surface;s.sand=sand;s.width=width;s.botPoints=0;s.lost=0;s.longest=0;s.lastHit=-2;s.botSwing=-2
      newServe(s)
    },
    down(s){
      if(s.phase==='serve'){
        if(!servesFromRight(s)){
          s.lastHit=s.age;send(s,false,(s.rand()-.5)*1.19)
        }else send(s,true,(s.rand()-.5)*2.11)
        s.beep(461);return
      }
      if(sand&&s.phase==='return'&&s.age-s.lastTap<.29){
        s.flight.kind='lob';s.flight.duration=1.97;s.beep(866);s.score++;s.lastTap=-5
      }else if(s.phase==='receive'){
        if(sand){s.holding=true;s.lastTap=s.age}
        else strike(s,'tap')
      }
    },
    cancel(s){s.holding=false},
    up(s){
      if(sand&&s.holding){
        s.holding=false;s.meter=null
        strike(s,s.held>.28?'smash':'tap')
      }
    },
    step(s,dt){
      const wind=weatherWind(s)
      s.status=sand?s.score+' 分 · '+(s.lost+1)+'/3　'+(wind>0?'↙':'↗')+Math.round(Math.abs(wind)*12)+'km/h':s.score+' ∶ '+s.botPoints+' · 抢七'
      if(!s.flight)return
      const f=s.flight,t=s.t/f.duration
      if(f.incoming){
        const want=f.to[1]+s.horizontal*.51
        s.player=stepToward(s.player,want,dt*5.19)
        if(s.holding)s.meter=clamp(s.held/.47,0,1)
        s.hint=t>.72?(s.holding?'松手扣杀！':'现在挥拍！'):(sand?'轻点回球，长按后松手扣杀，双击挑高':'等来球落地反弹 · 点一下挥拍')
        if(s.pendingHit&&t>=1)strike(s,s.pendingHit.kind,s.pendingHit.timing)
        else if(t>1.16)result(s,false)
      }else{
        if(s.t>s.reach)s.bot=stepToward(s.bot,f.to[1],dt*(sand?5.91:2.29))
        s.hint=sand?'连击 '+s.combo+' · '+({tap:'平击',lob:'挑高',smash:'扣杀'})[f.kind]:'对手在追球 · 连续回合 '+s.combo
        if(t>=1){
          if(!sand&&(Math.abs(f.to[1]-s.bot)>.63||s.combo>3&&s.rand()<.13)){result(s,true);return}
          const y=(s.rand()-.5)*(sand?2.69:2*clayLines.singles)+(sand?wind*.62:0)
          s.beep(419,.06);send(s,true,y,sand&&s.rand()<.22?'lob':'tap')
        }
      }
    },
    draw(s,a){
      drawPlayer(s,a,false);drawPlayer(s,a,true)
      const p=rallyBall(s)
      if(s.phase!=='dead'){
        a.ball([p[0],p[1],surface+.02],.131,0x705137)
        a.ball(p,sand?.209:.179,sand?0xf56522:0xe3ff38,true)
        if(s.flight?.incoming){
          const land=sand?1:.77
          a.ring([lerp(s.flight.from[0],s.flight.to[0],land),lerp(s.flight.from[1],s.flight.to[1],land),surface+.045],.46,gold)
          if(s.t/s.flight.duration>.72)a.signal([p[0],p[1],p[2]+.4])
        }
      }
      if(s.phase==='serve')a.signal([servesFromRight(s)?s.width:-s.width,0,.12+2.26*a.bodyScale])
    }
  }
}
export const tennis=makeRally(false),beach=makeRally(true)

function bowl(s){
  s.phase='ball';s.t=0;s.aim=0;s.struck=false;s.catcher=-1;s.speed=.97+s.rand()*.47;s.lane=(s.rand()-.5)*.74
  s.fielders=[-1.94+s.rand(),s.rand()*.61-.3,1.27+s.rand()*.84]
  s.hint='五轮追分 · 鼠标或左右键选空隙，球到身前时点一下或按空格挥棒'
}
function runs(s,n,lost,desc){
  s.turn++;s.score+=n;if(lost)s.out++
  s.phase='scored'
  s.beep(n?819:173)
  s.status=s.score+' / '+s.target+' · '+s.out+' 出局'
  s.pause(desc,1.02,()=>{
    if(s.score>=s.target||s.turn>=30||s.out>=3)s.complete(s.score>=s.target?'追分成功':'本局结束 · '+s.score+' / '+s.target,Math.ceil(s.score/3))
    else bowl(s)
  })
}
function aimCricket(s,p){if(p)s.aim=clamp(p.at(pitch.z)[1]/(pitch.d/2-.2),-1,1)}
const release=[4.14,-.35,1.58]
function pitcher(a,shirt,arm,weight=0){
  return a.actor([4.56,-.62,pitch.z],Math.PI,{slot:1,band:shirt,arm,right:release,weight})
}
export const cricket={
  footwork:true,
  warmup(a,t){
    const hand=pitcher(a,teal,.94+.35*Math.sin(t*2))
    a.ball(hand,.185,gold,true)
    a.actor([2.56,1.55,pitch.z],Math.PI,{slot:4,band:teal,bend:.52})
  },
  init(s){
    s.phase='choose';s.out=0;s.aim=0;s.fielders=[-1.4,0,1.55];s.target=32+Math.floor(s.rand()*11)
    s.hint='选队开赛 · 点左边选珊瑚队，右边选松林队，或按 1 / 2'
  },
  down(s,p,key){
    if(s.phase==='choose'){s.side=(p?p.sx<180:key!=='Digit2')?red:teal;bowl(s);return}
    if(s.phase!=='ball')return
    aimCricket(s,p)
    const e=s.t/s.speed-1
    if(e<-.33)return
    if(Math.abs(e)>.201){runs(s,0,true,'错过来球，出局');return}
    s.phase='bat';s.t=Math.min(0,s.t-s.speed)
    const quality=1-Math.abs(e)*3.9
    s.dest=[.81+quality*5.13,s.aim*(pitch.d/2-.2),pitch.z+.195]
    s.catcher=quality<.84?s.fielders.findIndex(y=>Math.abs(y-s.aim*2.29)<.49):-1
    s.runs=s.catcher>=0?0:quality>.91?6:quality>.72?4:quality>.53?2:1
    if(s.catcher>=0)s.dest=[2.06,s.fielders[s.catcher]+.23,1.19]
  },
  move(s,p){if(s.phase==='ball')aimCricket(s,p)},
  step(s,dt){
    if(s.phase==='choose'){s.status='目标 '+s.target+' 分';return}
    s.status=s.score+' / '+s.target+' · '+(s.turn/6|0)+'.'+s.turn%6+' 轮 · '+s.out+' 出局'
    if(s.phase==='ball'){
      s.aim=clamp(s.aim+dt*1.93*s.horizontal,-1,1)
      if(s.t>.78*s.speed)s.hint='挥棒！瞄准防守队员之间的空隙'
      if(s.t>s.speed*1.201)runs(s,0,true,'三柱门被击中，出局')
    }else if(s.phase==='bat'){
      if(!s.struck&&s.t>=0){s.struck=true;s.beep(692,.12)}
      if(s.t>=.94)runs(s,s.runs,!s.runs,s.runs?'穿过空隙，拿到 '+s.runs+' 分':'被接住了，出局')
    }
  },
  draw(s,a){
    const chosen=s.side||red,other=chosen===red?teal:red
    const lane=s.lane??0,contact=[-3.73,lane,pitch.z+.185+1.54*.38]
    const time=s.phase==='bat'?s.t:s.phase==='ball'?s.t-s.speed:-1
    const meet=clamp(1+time/.28,0,1)*clamp(1-time/.25,0,1)
    const baseY=lerp(.13,lane+.21,clamp(1+time/.7,0,1))
    const hand=a.actor([-4.38,baseY,pitch.z],0,{band:chosen,arm:.54+meet,other:.7,bend:.36,
      right:[-4,lane+.01,1.34],left:[-4.06,lane+.1,1.44],weight:meet})
    const tip=contact.map((v,i)=>hand[i]+(v-hand[i])*1.39)
    const follow=s.phase==='bat'?clamp(time/.24,0,1):0
    a.line(hand,arc([hand[0]+.3+.38*follow,hand[1],hand[2]+.65],tip,meet),.081,wood,.152)
    const bowling=s.phase==='choose'?1:s.phase==='ball'?clamp(1-s.t/.31,0,1):0
    const thrown=pitcher(a,other,.84,bowling)
    for(const [i,y] of s.fielders.entries()){
      const catching=i===s.catcher&&(s.phase==='bat'||s.phase==='scored')
      a.actor([2.56,y,pitch.z],Math.PI,{slot:i+2,band:other,bend:.56,
        right:catching?s.dest:null,weight:catching?clamp((s.t-.55)/.39,0,1):0})
    }
    if(s.phase==='choose'){
      a.ball(thrown,.185,gold,true)
      const z=.12+2.23*a.bodyScale;a.signal([-4.38,.13,z]);a.signal([4.56,-.62,z]);return
    }
    if(s.phase==='ball'||s.phase==='bat'&&s.t<0){
      const t=s.phase==='bat'?1+s.t/s.speed:Math.min(1,s.t/s.speed)
      const p=arc(release,contact,t),floor=pitch.z+.185
      p[2]=floor+(t<.62?(release[2]-floor)*(1-(t/.62)**2):1.54*(t-.62))
      a.dots([-3.83,.12,.18],[5.9,s.aim*2.56,.23],.18,18)
      a.ball(p,.185,gold,true)
    }else if(s.phase==='bat')a.ball(arc(contact,s.dest,Math.min(1,s.t/.94),s.runs===6?3.81:1.35),.195,gold,true)
    else if(s.catcher>=0)a.ball(s.dest,.195,gold,true)
  }
}

const body=(x,y,side)=>({x,y,side,rest:0,stun:0,arm:0})
const pos=(b,z=rink.z)=>[b.x,b.y,z]
const rival=(s,i,p)=>{
  const rivals=s.players.filter(v=>v.side!==s.players[i].side)
  return rivals.sort((a,b)=>horizontal(pos(a),p)-horizontal(pos(b),p))[0]
}
function toss(s,i,p,charge){
  const b=s.players[i]
  if(b.rest>0||b.stun>0)return
  const from=b.hand||pos(b,1.65),to=[p[0],p[1],1.13],big=!!b.big
  b.yaw=Math.atan2(p[1]-b.y,p[0]-b.x)
  b.big=false;b.rest=.68
  s.balls.push({age:0,from,to,big,side:b.side,time:.85-.49*charge})
  if(i===0)s.beep(467,.06)
}
function aim(s,p){
  if(!p)return
  const pt=p.at(1.04)
  const target=rival(s,0,pt)
  s.locked=horizontal(pos(target),pt)<1.65
  s.cross=s.locked?pos(target):p.at(.17)
}
const teams=()=>[body(-3.46,1.69,0),body(-4.18,-1.42,0),body(3.85,-1.41,1),body(3.36,1.66,1)]
const waiting=teams()
export const snow={
  footwork:true,
  followX(s,limit){
    const {x,y}=s.players[0]
    return x-y-clamp(x-y,-limit,limit)
  },
  warmup(a,t){
    const turn=t*.52%2,side=turn<1?2:3
    const hand=i=>a.actor(pos(waiting[i]),Math.PI,{slot:i,band:0x3175e5,arm:i===side?1.43:.8})
    a.ball(arc(hand(side),hand(5-side),turn%1,1.24),.25,white,true)
  },
  init(s){
    s.players=teams()
    s.balls=[];s.enemy=0;s.nextGold=4;s.duo=false
    s.hint='按住瞄准，松开发球 · WASD 移动，触屏点空地走 · 方向键加入双人'
  },
  down(s,p,key){
    if(key==='Enter'||key==='ShiftRight'){s.duo=true;return}
    aim(s,p)
  },
  move(s,p){if(s.pressed)aim(s,p)},
  up(s,p){
    aim(s,p)
    const b=s.players[0],d=s.cross
    if(p&&s.held<.23&&d&&!s.locked)s.walkTo=p.at(.17)
    else toss(s,0,d||pos(rival(s,0,pos(b))),clamp(s.held/.93,0,1))
    s.cross=null;s.meter=null
  },
  cancel(s){s.cross=null},
  step(s,dt){
    const k=s.keys
    if([...k].some(v=>v.startsWith('Arrow')||v==='Enter'||v==='ShiftRight'))s.duo=true
    if(k.size)s.started=true
    s.status=s.score+' ∶ '+s.enemy+' · '+Math.ceil(Math.max(0,60-s.t))+' 秒'
    if(!s.started)return
    if(s.t>=60){s.complete(s.score===s.enemy?'平局':s.score>s.enemy?'红队胜出':'蓝队胜出');return}
    s.hint=s.duo?'一号 WASD 和空格 · 二号方向键和回车 · 拾金球扩大范围':'移动躲闪，按住瞄准，松开投出 · 金球可同时命中两人'
    s.meter=s.pressed?Math.min(1,s.held/.93):null
    if(!s.bonus&&s.t>=s.nextGold)s.bonus=[(s.rand()-.5)*4,(s.rand()-.5)*4,.55]
    for(const [i,b] of s.players.entries()){
      b.rest-=dt;b.stun-=dt
      if(b.stun>0)continue
      let dx=0,dy=0
      if(i===0||s.duo&&i===1){
        const [h,v]=i===0?[s.axis('KeyA','KeyD'),s.axis('KeyW','KeyS')]:[s.axis('ArrowLeft','ArrowRight'),s.axis('ArrowUp','ArrowDown')]
        dx=h+v;dy=v-h
        if(i===0&&s.walkTo){
          if(h||v||horizontal(pos(b),s.walkTo)<.19)s.walkTo=null
          else{dx=s.walkTo[0]-b.x;dy=s.walkTo[1]-b.y}
        }
        if(i===1){
          if(k.has('Enter')||k.has('ShiftRight'))b.arm+=dt
          else if(b.arm>0){toss(s,i,pos(rival(s,i,pos(b))),clamp(b.arm,0,1));b.arm=0}
        }
      }else{
        const [x,y]=s.bonus&&i===1&&s.t>s.nextGold+2?s.bonus:[(b.side?1:-1)*(2.9+1.2*Math.sin(i*7+s.t*.9)),Math.sin(s.t*.94+i*3.05)*2.46]
        dx=(x-b.x)*.58;dy=(y-b.y)*.58
        if(b.rest<=0&&s.t>i*.6){
          const r=rival(s,i,pos(b)),pt=pos(r)
          pt[1]+=(s.rand()-.5)*2.33;toss(s,i,pt,.52)
          b.rest=1.42+s.rand()*1.23
        }
      }
      const f=dt*4.54/Math.max(1,Math.hypot(dx,dy))
      const edge=rink.w/2-.84
      b.x=clamp(b.x+dx*f,-edge,edge)
      b.y=clamp(b.y+dy*f,1.06-rink.d/2,rink.d/2-.99)
      for(const x of rink.snowmen){
        const u=b.x-x,v=b.y-rink.row,d=Math.hypot(u,v)
        if(d>=.92)continue
        b.x=x+.92*u/(d||1)
        b.y=clamp(rink.row+.92*(d?v/d:1),1.06-rink.d/2,rink.d/2-.99)
        if(i===0&&s.walkTo&&Math.hypot(s.walkTo[0]-x,s.walkTo[1]-rink.row)<.92)s.walkTo=null
      }
      if(s.bonus&&horizontal(pos(b),s.bonus)<.89){s.bonus=null;b.big=true;s.nextGold=s.t+7;s.beep(933)}
    }
    for(const ball of s.balls){
      ball.age+=dt
      if(ball.age<ball.time)continue
      for(const b of s.players){
        if(b.side===ball.side||horizontal(pos(b),ball.to)>(ball.big?2:.92))continue
        b.stun=.44
        if(b.side)s.score++;else s.enemy++
        s.beep(b.side?771:196,.09)
      }
    }
    s.balls=s.balls.filter(b=>b.age<b.time)
  },
  draw(s,a){
    for(const [i,b] of s.players.entries()){
      const charging=i===0&&s.pressed||b.arm>0
      const windup=charging?2.49:.68+1.3*clamp((b.rest-.31)/.37,0,1)
      const look=i===0&&s.cross?s.cross:charging?pos(rival(s,i,pos(b))):null
      const yaw=look?Math.atan2(look[1]-b.y,look[0]-b.x):b.rest>.32?b.yaw:b.side?Math.PI:0
      b.hand=a.actor(pos(b),yaw,{slot:i,band:b.side?0x3175e5:red,bend:b.stun>0?1:.22,arm:windup})
      if(b.big||charging)a.ball(b.hand,b.big?.27:.21,b.big?gold:white,true)
      if(i===0&&!s.started)a.signal(pos(b,2.26*a.bodyScale))
    }
    for(const b of s.balls)a.ball(arc(b.from,b.to,b.age/b.time,1.27),b.big?.42:.25,b.big?gold:white,true)
    if(s.cross)a.ring([s.cross[0],s.cross[1],.35],.67,red)
    if(s.bonus){a.ball(s.bonus,.39,gold,true);a.signal(s.bonus)}
  }
}
