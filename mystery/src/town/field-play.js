// The eight town activities draw over the street's existing depth buffer. All
// coordinates below are offsets from the playable surface, in metres.
import * as E from './vendor/engine.js'
import {clamp,rampHeight} from './world.js'
import {color,figure} from './view.js'

const events=[
  ['滚球靠标','按住蓄力，松开让球停在白球旁。','按住，等落点靠近白球再松开'],
  ['跳台入环','在桥上蓄力，让落点落进红白浮圈。','按住，等落点进圈再松开'],
  ['收衣接力','看黄箭头，按顺序把衣服收进藤篮。','点箭头下的衣服，或按 1–5'],
  ['红土接发','球飞到身边时挥拍，试着把球打到对角。','球到白线时点一下回击'],
  ['半管起跳','踩过中间的白漆标记时点一下，借坡起跳。','滑到白线时点一下发力'],
  ['沙滩接力','球在风里会偏，落到胸口的高度时接住它。','等球降到胸口再点一下'],
  ['巷口挥棒','看准来球，守住身后的三柱门。','球到身前时点一下挥棒'],
  ['雪人点名','按箭头找出戴着不同颜色围巾的雪人。','点戴围巾的雪人，或按 1–3']
]
const scoreKey=g=>'local-'+g.id
export function atField(ui,g,start,leave,note=''){
  const [name,desc]=events[g.i]
  const mark={...g,z:g.roof?12.16:g.i===1?2.85:1.48}
  const high=ui.s.records[scoreKey(g)]||0
  ui.at(mark,()=>({title:g.name,detail:g.district,
    html:'<p>'+(note||desc)+'</p><div class="meta">'+name+' · 最佳 '+Number(high)+' / '+(g.i===2?5:3)+'</div><div class="actions">'+
      ui.btn(note?'再玩一次':'就地开玩',()=>start(g),'strong')+
      ui.btn('作者原版',()=>ui.challenge(g))+ui.btn('离开',leave)+'</div>'}))
}
const arc=(a,b,t,h)=>[a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t,a[2]+(b[2]-a[2])*t+4*h*t*(1-t)]
export class FieldRound{
  constructor(g,beep){
    this.g=g;this.i=g.i;this.zoom=[1.85,2.14,2.69,1.76,1.78,1.85,1.8,1.82][g.i]
    this.total=this.i===2?5:3;this.beep=beep
    this.turn=0;this.score=0;this.t=0;this.hold=null;this.play=null;this.active=true
    this.picks=this.i===2?[2,4,0,3,1]:[1,0,2]
    // Vary the first signal without requiring a particular random seed.
    const n=Math.floor(Math.random()*this.picks.length)
    this.picks=this.picks.slice(n).concat(this.picks.slice(0,n))
    this.collected=[]
  }
  get name(){return events[this.i][0]}
  get power(){return this.hold==null?0:1-Math.abs(1-(this.t-this.hold)%2)}
  get speed(){return (this.i===5?2.27:1.78)-.15*this.turn}
  get message(){
    if(this.play)return this.play.hit?'好球！ +1':'差一点'
    if(this.hold!=null)return '力度 '+Math.round(this.power*100)+'% · 松开出发'
    if([3,5,6].includes(this.i)&&Math.abs(this.t-this.speed)<.24)return '现在！'
    if(this.i===4&&Math.abs(this.skater)<1.13)return '现在！'
    return events[this.i][2]
  }
  get skater(){return -5.12*Math.cos(this.t*1.16)}
  get target(){return this.picks[this.turn]}
  get marker(){return this.i===1?[-2.28-this.power*4.35,0,-1.08]:[0,3.95-this.power*11.7,.22]}
  shirt(j){return [-1.82+j*.91,-.91,11.46]}
  snowman(j){return [(j-1)*3.95,-2.35,1.52]}
  take(hit,params={}){
    if(this.play||!this.active)return
    this.play={hit,age:0,...params}
    if(hit)this.score++
    this.beep(hit?764:188,.13)
  }
  down(view,point,key){
    if(this.play||!this.active)return
    if(this.i<2){this.hold??=this.t;return}
    if(this.i===2||this.i===7){
      let picked=key
      if(point){
        let distance=Infinity
        for(let j=0;j<this.picks.length;j++){
          if(this.collected.includes(j))continue
          const [x,y,z]=this.i===2?this.shirt(j):this.snowman(j)
          const q=view.project(this.g.x+x,this.g.y+y,z)
          const d=Math.hypot(q.sx-point.sx,q.sy-point.sy)
          if(d<distance){distance=d;picked=j}
        }
        if(distance>31)return
      }
      if(picked==null||!this.picks.includes(picked)||this.collected.includes(picked))return
      if(this.i===2&&picked!==this.target){this.beep(174,.12);this.t+=.6;return}
      this.take(picked===this.target,{picked});return
    }
    if(this.i===4){this.take(Math.abs(this.skater)<1.13,{x:this.skater});return}
    this.take(Math.abs(this.t-this.speed)<(this.i===6?.23:.3),{ball:this.incoming()})
  }
  up(){
    if(this.play||this.hold==null)return
    const p=this.marker
    this.take(this.i===1?Math.abs(p[0]+5)<1.14:Math.abs(p[1]+3.88)<1.45,{end:p})
    this.hold=null
  }
  advance(dt){
    this.t+=dt
    if(!this.play){
      if(this.i===2&&this.t>6)this.take(false,{picked:this.target})
      if(this.i===7&&this.t>3.7)this.take(false,{picked:this.target})
      if(this.i===4&&this.t>2.62)this.take(false,{x:this.skater})
      if([3,5,6].includes(this.i)&&this.t>this.speed+.31)this.take(false,{ball:this.incoming()})
      return
    }
    this.play.age+=dt
    if(this.play.age<1.14)return
    if(this.i===2)this.collected.push(this.play.picked)
    this.play=null;this.t=0;this.turn++
    if(this.turn===this.total)this.active=false
  }
  settle(life){
    const k=scoreKey(this.g)
    life.s.records[k]=Math.max(this.score,life.s.records[k]||0)
    life.s.wallet+=this.score
    const line=this.name+'完成 '+this.score+' / '+this.total+'，获得 '+this.score+' 枚铜币。'
    life.record(line)
    return line
  }
  incoming(){
    const range=this.i===5?3.88:4.88,q=clamp(this.t/this.speed,0,1.18)
    const lob=this.i===5?4.18:this.i===6?.44:2.67
    const pos=arc([range,0,1.43],[-range+.57,0,this.i===6?.63:1.28],q,lob)
    pos[1]=this.i===5?Math.sin(q*Math.PI)*1.35:0
    return pos
  }
  draw(view){
    const {g,i,play}=this,k=this.zoom
    const pos=([x,y,z])=>[(g.x+x-view.cx)*k,(g.y+y-view.cy)*k,z*k]
    const ball=(p,r,c)=>E.sphere(...pos(p),r*k,color(c),'gloss')
    const line=(a,b,r,c)=>E.capsule(pos(a),pos(b),r*k,r*k,()=>color(c),'solid')
    const actor=(p,yaw=0,bend=0,arm=0,other=false)=>{
      figure(other?6:25,other?0x2b7884:0xe1522b,...pos(p),yaw,.74*k,0,arm,bend)
    }
    const time=play?Math.min(1,play.age/.9):0
    const aim=(pt)=>{
      const p=E.project(...pos(pt))
      E.drawArrow(p.sx,p.sy-6,0)
    }
    if(i===0){
      actor([0,4.21,.14],-1.57,this.power*.74,play?1.2:.31)
      actor([2,-3.53,.15],1.9,0,0,true)
      const end=play?play.end:this.marker
      ball([0,-3.88,.26],.19,0xffefad)
      ball(play?arc([0,3.92,1],end,1-(1-time)**2,.22):[.28,3.97,1.18],.28,0xd8442e)
      if(!play)aim(end)
    }else if(i===1){
      const start=[-2.7,0,2.83]
      const p=play?arc(start,play.end,time,3.2):start
      if(time<.98)actor(p,3.14,this.power*.63,play?2.8:0)
      else for(let j=0;j<12;j++)ball([p[0]+.71*Math.cos(j),p[1]+.67*Math.sin(j),-.59+.21*Math.cos(j*3)],.13,0xe3f5ee)
      if(!play)aim(this.marker)
    }else if(i===2){
      actor([0,1,9.79],-1.57,0,play?1.52:.29)
      for(let j=0;j<5;j++){
        if(this.collected.includes(j))continue
        const start=this.shirt(j)
        const q=play?.picked===j?arc(start,[1.54,1.24,10.52],time,.41):start
        const c=[0xc3462e,0xfaf0d8,0x397e9b,0xd69d4c,0xfff5d5][j]
        line([q[0],q[1],q[2]+.32],[q[0],q[1],q[2]-.32],.32,c)
        if(!play&&j===this.target)aim([q[0],q[1],12.33])
      }
    }else if(i===4){
      const x=this.skater,z=rampHeight(g.x+x,g.y)+.39+(play?.hit?Math.sin(time*Math.PI)*2.41:0)
      actor([x,0,z],0,play?.hit?.29:.77,play?.hit?1.6:.61)
      line([x-.65,0,z-.05],[x+.67,0,z-.05],.102,0x205976)
      for(let s of [-1,1])ball([x+.43*s,.02,z-.17],.13,0x39262a)
    }else if(i===7){
      actor([3.9,2.3,.16],-2.18,0,play?1.61:0)
      if(!play)aim(this.snowman(this.target))
      else ball(arc([3.9,2.3,1.75],this.snowman(play.picked),time,2.1),.26,0xf3fdff)
    }else{
      const r=i===5?3.88:4.88
      actor([-r,0,.15],0,.24,play?1.62:.44);actor([r,0,.15],Math.PI,0,this.t<.4?1.21:.36,true)
      const hand=[-r+.46,.32,play?1.47:1.08]
      const end=[hand[0]+(play?.hit?1.01:.21),play?.hit?-.64:.83,i===6?.53:1.8]
      line(hand,end,.085,0x8f593b)
      if(i!==6)ball(end,.28,i===5?0xea842e:0xecdbad)
      const q=play?arc(play.ball,play.hit?[r,1.14,1.16]:[-r-1.25,.7,.23],time,play.hit?2.61:.09):this.incoming()
      E.castShadow(...pos([q[0],q[1],0]),.21*k)
      ball(q,.225,i===6?0xcd271b:0xffe644)
    }
  }
}
