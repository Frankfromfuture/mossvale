import * as E from './vendor/engine.js'
import {figure,startFrame,edges,present,color,solid} from './view.js'
import {clamp,hash,random} from './world.js'
import {mix} from './raster.js'

const {W,H,zb,pix,ground,groundZ,bakedZ,bakedPix,project,sphere,box}=E
const wood=color(0x986342),red=color(0xeb3c27),gold=color(0xffbd35),cream=color(0xffedbd)
const bellColors=[0xc85831,0xb89529,0x278476,0x535499],notes=[392,494,587,784]
const P=(u,v,z)=>[(u+v)/Math.SQRT2,(v-u)/Math.SQRT2,z]
function base(id){
  const water=id==='angle'||id==='slalom'
  ground.fill(0);zb.fill(-1e9);pix.fill(E.PAPER);groundZ.fill(-1e9)
  E.tufts.length=0;E.leaves.length=0;E.kinds.fill(0);E.staticShadow.fill(0);E.shadowMask.fill(0)
  for(let j=0;j<H;j++)for(let i=0;i<W;i++){
    const {x,y}=E.unproject(i+.5,j+.5),pos=project(x,y,0)
    const u=(x-y)/Math.SQRT2,v=(x+y)/Math.SQRT2,index=j*W+i
    const d=id==='slalom'?Math.max(Math.abs(u)/13,Math.abs(v)/21):Math.hypot(u/15,v/17)
    const grain=E.noise(i*.098,j*.144)*.6+hash(i,j)*.4
    if(d+(grain-.48)*.19>1)continue
    const wet=water&&(id==='angle'?y>-.8+Math.sin(x*.7)*.58:Math.abs(u)<9.2+Math.sin(v*.8)*.32)
    let c=wet?mix(0x187c86,0x5ac9b4,E.noise(i*.065,j*.41)*.83):mix(0x72884a,0xb7b75d,grain)
    if(!wet&&id==='chime'&&Math.abs(v)<6)c=mix(0xc5a679,0xf3deb8,grain)
    else if(!wet)E.kinds[index]=E.KIND_GRASS
    pix[index]=E.rgb(c>>16,c>>8&255,c&255)
    zb[index]=groundZ[index]=pos.d;ground[index]=1
  }
  if(id==='angle'){
    for(let j=0;j<12;j++)box(-5,-3+j*.5,.05,-1.64,-2.56+j*.5,.42,wood,j)
    for(let x of [-4.93,-1.71])for(let y of [-2.8,2.7])box(x,y,0,x+.24,y+.25,1.13,wood)
    box(-5,-2,.46,-4,-1,1.37,color(0x476d8b))
  }
  if(id==='chime'){
    for(let i=0;i<4;i++){
      const u=-9+i*6
      for(const a of [-2.07,2.07]){
        const [x,y]=P(u+a,0,0)
        box(x-.15,y-.15,0,x+.15,y+.15,6,wood)
      }
      E.capsule(P(u-2.5,0,5.95),P(u+2.5,0,5.95),.22,.22,()=>wood,'solid')
      E.capsule(P(u,0,5.95),P(u,0,4),.11,.11,()=>wood,'solid')
    }
  }
  for(const [u,v,k] of (id==='slalom'?[[-11,-10,.76],[11,9,.8],[-11,14,.52],[11,-17,.6]]:id==='angle'?[[-10,-5,1],[4,-11,.7],[11,-6,.85]]:[[-10,-8,.93],[11,-5,1],[-3,-10,1.17],[5,-10,.84]])){
    const [x,y]=P(u,v,0);E.growTree(x,y,k,200,Math.floor(k*300))
    E.castShadow(x,y,2.4*k,k*2.7)
  }
  E.staticShadow.set(E.shadowMask);E.applyShadows(groundZ);E.bakeOcclusion();E.growGrass()
  bakedPix.set(pix);bakedZ.set(zb)
}
const rewards={angle:'fish',orchard:'apple',slalom:'shell',chime:'paper'}
const threshold={angle:1,orchard:4,slalom:4,chime:1}
export class Arcade{
  constructor(game,ui,beep,finish,day){
    this.game=game;this.id=game.id;this.ui=ui;this.beep=beep;this.finish=finish
    this.rand=random(day*711+game.i+Math.floor(Math.random()*711))
    this.score=0;this.turn=0;this.x=0;this.aim=0;this.t=0;this.age=0;this.hit=0
    this.seq=[];this.lit=-1;this.hint='';this.over=false
    base(this.id)
    this.reset()
  }
  reset(){
    this.t=0
    switch(this.id){
      case 'angle':this.bite=1.4+this.rand()*2.4;this.cue=false;break
      case 'slalom':this.goal=(this.rand()-.5)*13.7;break
      case 'orchard':
        this.goal=(this.rand()-.5)*19;this.bad=this.turn%4===2;break
      case 'chime':
        if(!this.seq.length)this.seq.push(this.rand()*4|0)
        this.seq.push(this.rand()*4|0);this.played=-1;this.input=0;this.ready=false;break
    }
  }
  end(){
    this.over=true
    this.finish(this.game,this.score,this.score>=threshold[this.id]?rewards[this.id]:null)
  }
  next(success,tip,limit){
    if(success)this.score++
    this.beep(success?824:175,.12);this.last=tip;this.hit=.68
    if(++this.turn>=limit)this.end()
    else this.reset()
  }
  direct(sx){
    if(this.id==='slalom'||this.id==='orchard')this.aim=clamp((sx-E.OX)/10,-10,10)
  }
  press(sx,key){
    if(this.over)return
    if(this.id==='angle'){
      if(this.t<.38)return
      const ok=this.t>=this.bite&&this.t<this.bite+.92
      this.next(ok,ok?'上钩了！':'提竿早了',5)
    }else if(this.id==='chime'){
      if(!this.ready)return
      const i=key!=null?key:clamp(Math.floor((sx-60)/60),0,3)
      if(i!==this.seq[this.input]){this.beep(169,.26);this.end();return}
      this.lit=i;this.flash=.24;this.beep(notes[i],.36)
      if(++this.input===this.seq.length){
        this.score++;this.hit=.56;this.last='敲对了！'
        if(++this.turn===4)this.end();else{this.reset();this.t=-.45}
      }
    }else this.direct(sx)
  }
  frame(dt,axis){
    if(this.over)return
    this.t+=dt;this.age+=dt;this.hit-=dt;this.flash-=dt
    if(axis)this.aim=clamp(this.aim+axis*dt*18,-10,10)
    this.x+=clamp(this.aim-this.x,-dt*20,dt*20)
    startFrame()
    const t=E.STILL?0:Math.floor(this.age*8)/8
    E.drawLeaves(t);E.drawTufts(t)
    let prompt='',arrow=null
    if(this.id==='angle'){
      const bite=this.t>=this.bite
      if(bite&&!this.cue){this.cue=true;this.beep(932,.21)}
      const x=3.7,y=6.2,z=bite?.13:.54
      figure(25,0xe54c34,-2.68,1.63,.44,.81,1.18,0,1.13)
      E.capsule([-2.38,2.1,2],[.2,4.3,4.94],.107,.055,()=>wood,'solid')
      for(let i=0;i<54;i++)E.plot(.2+(x-.2)*i/54,4.3+(y-4.3)*i/54,4.94+(z-4.94)*i/54,solid(0xeaf9d6))
      sphere(x,y,z,.39,bite?gold:red,'gloss')
      if(bite)arrow=project(x,y,1.3)
      prompt=bite?'现在提竿！点一下或按空格':'等浮漂下沉，再点一下提竿'
      if(this.t>=this.bite+.92)this.next(false,'鱼跑了',5)
    }
    if(this.id==='orchard'){
      const y=7.3,height=14.6-5.45*this.t*this.t
      const [x1,y1]=P(this.x,y,0)
      figure(25,0xde442a,x1,y1,0,.78,1.08,0,1.2)
      E.capsule(P(this.x-1.46,y+1,1.27),P(this.x+1.46,y+1,1.27),.51,.51,()=>wood,'solid')
      for(let i=-5;i<=5;i++)sphere(...P(this.x+i*.274,y+1,1.62),.235,gold,'solid')
      E.castShadow(...P(this.goal,y+1,0),.53)
      sphere(...P(this.goal,y+1,height),.68,this.bad?color(0x7baf37):red,'gloss')
      sphere(...P(this.goal+.28,y+1,height+.61),.16,wood,'solid')
      prompt='左右移动接红苹果，躲开青果'
      if(height<=1.71){
        const catchIt=Math.abs(this.goal-this.x)<2
        this.next(catchIt&&!this.bad,this.bad?(catchIt?'这是青果':'躲开了'):catchIt?'接住了！':'差一点',12)
      }
    }
    if(this.id==='slalom'){
      const v=9,gate=-19+this.t*(12.3+this.turn*.9)
      for(let j of [-1,1]){
        const u=this.goal+j*2.51
        sphere(...P(u,gate,.34),.58,j===1?gold:red,'solid')
        E.capsule(P(u,gate,.42),P(u,gate,2.52),.094,.09,()=>cream,'solid')
        E.capsule(P(u,gate,2.52),P(u+j*.73,gate,2.52),.28,.23,()=>j===1?gold:red,'solid')
      }
      for(let i=-7;i<=7;i++)sphere(...P(this.x,v+i*.39,.46),1.16-.016*i*i,wood,'solid')
      figure(25,0xc93420,...P(this.x,v,1.14),-2.35,.98,0,.94,.58)
      E.capsule(P(this.x-2.4,v,1.38),P(this.x+2.4,v,1.61),.114,.125,()=>gold,'solid')
      prompt='左右掌舵，从红黄浮标中间穿过'
      if(gate>=v){
        const ok=Math.abs(this.x-this.goal)<2.07
        this.next(ok,ok?'顺利通过！':'错过了',8)
      }
    }
    if(this.id==='chime'){
      const idx=Math.floor((this.t-.58)/.82)
      this.ready=idx>=this.seq.length
      if(!this.ready&&idx>=0&&idx!==this.played){
        this.played=idx;this.lit=this.seq[idx];this.flash=.53;this.beep(notes[this.lit],.44)
      }
      for(let k=0;k<4;k++){
        const u=-9+6*k,lit=this.flash>0&&this.lit===k
        for(let j=0;j<10;j++)sphere(...P(u,0,2.42+.2*j),1.62-j*.08,lit?cream:color(bellColors[k]),'solid')
        sphere(...P(u,0,1),.36,gold,'gloss')
        E.castShadow(...P(u,0,2.2),1.6)
        if(lit)arrow=project(...P(u,0,7))
      }
      figure(25,0xe04734,...P(-3,9.5,0),-2.35,1.2,0,this.ready?1:.2)
      prompt=this.ready?'轮到你了 · 点钟或按 1–4　'+this.input+' / '+this.seq.length:'记住亮起的顺序'
    }
    edges()
    if(arrow)E.drawArrow(arrow.sx,arrow.sy,0)
    present()
    const max=({angle:5,orchard:12,chime:4,slalom:8})[this.id]
    if(!this.over)this.ui(this.score,Math.min(max,this.turn+1)+' / '+max,this.hit>0?this.last:prompt)
  }
}
