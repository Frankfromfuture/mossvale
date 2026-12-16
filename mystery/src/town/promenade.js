import {onAvenue} from './avenues.js'
import {parkShift,blockX,blockY,survey} from './survey.js'
import {timber,brass,stone,cream,deep,iron,tint} from './raster.js'
import {palm} from './grounds.js'
import {palms,shore,stream,eastRadius,koiPool,musicWalk,objects,inside} from './world.js'

const teal=0x257677,red=0xc24934,gold=0xffbe4d
const {sin,cos,PI}=Math
const radial=(x,y,r,t,z)=>[x+cos(t)*r,y+sin(t)*r,z]
function bandshell(A,x,y){
  // Glazed copper canopy, fluted roof, bell finial and an open front.
  A.round(x,y,0,2.04,.18,stone,12)
  A.round(x,y,.18,1.9,.19,timber,12)
  A.round(x,y,.37,1.85,.09,0xc1884a,12)
  for(let i=0;i<12;i++){
    const a=i*PI/6,b=(i+1)*PI/6
    const p=(r,t,z)=>radial(x,y,r,t,z)
    const [u,v]=p(1.71,a,0)
    if(!(i%2)&&i!==2){
      A.round(u,v,.42,.106,2.78,red,7)
      A.round(u,v,.45,.175,.29,cream,7)
      A.round(u,v,2.84,.12,.33,brass,7,.22)
    }
    const lip=p(2.43,a,3.43),end=p(2.43,b,3.43)
    A.quad(p(2.06,a,3.12),p(2.06,b,3.12),end,lip,tint(red,.8+.18*sin(a)))
    A.quad(lip,end,p(.88,b,4.15),p(.88,a,4.15),tint(teal,.92+.18*sin(a)-.15*cos(a)))
    A.tri(p(.88,a,4.15),p(.88,b,4.15),[x,y,5.15],tint(0x31545b,.96+.2*sin(a)))
    A.line(lip,p(.88,a,4.15),0x76b2a0,2)
    A.line(lip,end,brass,2)
    if(i%2){
      A.line(lip,p(2.43,a,3),timber)
      const [m,n]=lip
      A.round(m,n,2.82,.112,.21,gold,6,.051)
      A.box(m,n,2.43,.065,.06,.35,i%4===1?red:cream)
    }
  }
  A.round(x,y,5.12,.21,.35,brass,7,.065)
  A.tuft(x,y,5.56,.14,gold,.06)
  for(const s of [-1,1]){
    A.round(x+s*.97,y+.25,.45,.46,.68,red,10)
    A.round(x+s*.97,y+.25,1.13,.47,.075,cream,10)
    A.line([x+s*.76,y+.15,1.21],[x+s*1.47,y+.69,1.34],timber,2)
  }
  A.box(x,y+.75,.44,.1,.1,.91,iron)
  A.box(x,y+.75,1.34,.85,.15,.63,cream)
  for(let i=-1;i<2;i++)A.box(x,y+.83,1.68+i*.125,.6,.03,.035,deep)
}

export function eventArt(A,{kind,x,y}){
  if(kind==='band')return bandshell(A,x,y)
  if(kind==='koi'){
    A.box(x,y,0,.84,.6,.89,timber)
    A.box(x,y,.84,1.09,.75,.09,0xe2a341)
    A.round(x,y,.93,.29,.27,teal,8,.35)
    for(let i=0;i<19;i++)A.tuft(x+A.r()*.38-.19,y+A.r()*.39-.2,1.21,.057,brass,0)
    return
  }
  if(kind==='bonfire'){
    for(let i=0;i<12;i++){
      const [u,v]=radial(x,y,.86,i*PI/6,0)
      A.tuft(u,v,.15,.26,A.pick([stone,0x696966,0x887863]),.23,.7)
    }
    for(const s of [-1,1]){
      A.box(x+s*.32,y,.12,.26,1.28,.24,timber)
      A.box(x,y+s*.34,.36,1.26,.24,.26,deep)
      A.box(x+2*s,y,.05,.41,2.6,.41,0xa45f38)
    }
    return
  }
  if(kind==='sketch'){
    for(const k of [-1,1]){
      const u=x+k*.69
      for(const s of [-1,1])A.line([u+s*.56,y,0],[u,y-.18,2.33],timber,3,true)
      A.box(u,y,1,1.14,.13,1.05,cream)
      A.tri([u-.5,y+.08,1.16],[u+.43,y+.08,1.16],[u+.18*k,y+.08,1.87],k>0?0x72989e:0x766e76)
      A.box(u,y+.1,1.16,1,.061,.18,teal)
      A.box(u,y+.1,.92,1.32,.24,.08,timber)
    }
    return
  }
  if(kind==='dance'){
    for(let j=-9;j<=9;j++)A.box(x,y+j*.373,.01,7,.364,.048,j%2?0xc58b54:0xd6a565)
    A.box(x,y,.058,1.18,.92,1.03,0x804530)
    A.box(x,y,1.08,1.31,1.01,.11,brass)
    A.round(x,y,1.19,.42,.057,deep)
    A.round(x,y,1.25,.12,.023,red)
    A.round(x-.4,y-.3,1.18,.08,.86,brass,7)
    for(let j=0;j<12;j++){
      const rim=t=>[x+.6+.26*cos(t),y+.12+.61*cos(t),2.3+.64*sin(t)]
      A.tri([x-.4,y-.3,1.92],rim(j*PI/6),rim((j+1)*PI/6),j%2?brass:gold)
    }
    return
  }
  A.box(x,y,0,.45,.46,.93,timber)
  A.box(x,y,.91,1.83,1.52,.175,0xba814c)
  if(kind==='chess'){
    for(let j=-3;j<=3;j++){
      A.box(x+j*.194,y,1.09,.026,1.22,.01,timber)
      A.box(x,y+j*.194,1.09,1.22,.026,.01,timber)
      for(let k=-3;k<=3;k++)if(A.r()<.4)A.round(x+j*.194,y+k*.194,1.1,.09,.065,A.r()<.53?deep:cream,6)
    }
  }else{
    A.round(x,y,1.08,.26,.36,teal,9,.212)
    A.round(x,y,1.44,.24,.121,brass,8,.088)
    for(const s of [-1,1])A.round(x+s*.64,y+.12,1.08,.108,.18,cream,7,.146)
    for(const s of [-1,1])A.box(x+s*1.44,y,0,.62,.54,.4,0x9a5c36)
  }
}
function blooms(A,x,y,c,size){
  A.tuft(x,y,.21,size,0x547535,.9,.73)
  for(let i=0;i<5;i++){
    const a=i*2.42
    A.tuft(x+size*.61*cos(a),y+size*.62*sin(a),size*.51+.21,.112,c,.32)
  }
}

export function valleyDetails(A,{pennants,skiff,fence,pot,crate}){
  const flowers=[0xffc435,0xf27368,0xfff1d0,0xb891cf]
  for(let i=0;i<1024;i++){
    const x=39+parkShift+A.r()*28,y=-25+A.r()*32,r=eastRadius(x,y)
    if(onAvenue(x,y,.5)||r>1||musicWalk(x,y)<.18||koiPool(x,y)<.15||objects.some(o=>inside(o,x,y,.26)))continue
    if(r>.94||i%5===1)blooms(A,x,y,flowers[Math.floor(y/3+24)%4],r>.94?.355:.23)
    else A.tuft(x,y,.13,.18,A.pick([0x628e42,0x91ae49]),.91,.72)
  }
  for(let j=0;j<120;j++){
    const t=j*2.399,r=.88+.268*A.r(),x=60.3+parkShift+3.5*cos(t)*r,y=-12.5+3.4*sin(t)*r
    const d=koiPool(x,y)
    if(d<-.14){
      A.round(x,y,-.047,.14+.18*A.r(),.04,A.pick([0x71a944,0x458859,0x82ad4a]),8)
      if(j%3===0)A.tuft(x,y,.06,.122,0xffadb5,.23)
    }else if(d>-.02&&d<.11)A.tuft(x,y,.09,.14+A.r()*.21,stone,.23,.71)
  }
  // A floral clock set into the lawn, with two dark wrought-iron hands.
  for(let j=0;j<34;j++)blooms(A,48+parkShift+1.5*cos(j*.185),-8.4+1.52*sin(j*.185),j%3===0?cream:red,.26)
  A.line([48+parkShift,-8.4,.46],[47.7+parkShift,-9.49,.46],deep,3)
  A.line([48+parkShift,-8.4,.46],[48.78+parkShift,-8.24,.46],deep,3)
  for(const [x,y,u,v] of [[45,-17,52,-18],[52,-18,58,-18],[-51,32,-43,32],[-62,-6,-55,-6],[38,31,45,31],[-37,-35,-28,-35]])pennants(A,blockX(x),blockY(y),blockX(u),blockY(v))
  for(const [x,y,n,k] of [[-61,-31,12],[-62,-34,6,1],[-49,-28,9],[-27,-40,6,1],[39,-31,10],[40,-30,8,1],[56,24,7],[-43,28.5,6],[45,37,7,1],[-33,40,5],[-48,38,8]])fence(A,blockX(x),blockY(y),n,k)
  for(const [x,y] of [[-65,-25],[-63,-25],[-52,30],[55,26],[38,-19],[-39,-29],[58,-32],[-4,-51],[63,31]])crate(A,blockX(x),blockY(y),0,.91)
  for(const [x,y] of [[-50,-24],[-54,-18],[-26,-32],[45,-3],[62,-4],[40,32],[-45,30],[59,31.5]]){
    const p=survey(x,y)
    pot(A,p.x,p.y,0,A.pick(flowers))
  }
  for(const x of [-65,-43,47,63])skiff(A,x,stream(x),x>0?red:teal)
  for(const p of palms){
    const {x,y}=p;A.id=p.tag
    palm(A,x,y,3.4+A.r()*2.3)
    if(x%2){
      A.box(x+1.53,y+2.6,.014,1.06,2.08,.032,A.pick([teal,red,0xe7a230]))
      for(const s of [-1,1])A.box(x+1.53,y+2.6+s*.73,.048,1.07,.14,.018,cream)
    }
  }
  A.id=0
  for(let i=0;i<198;i++){
    const x=A.r()*136-68
    if(x>0&&x<25)continue
    const y=shore(x)-A.r()*4.6-.78
    A.tuft(x,y,.038,.067+A.r()*.113,A.pick([cream,0xcc9657,0xffb267]),.27,.61)
  }
  for(let i=0;i<13;i++){
    const x=-62+i*10,y=shore(x)+3.43
    if(x>1&&x<27)continue
    A.round(x,y,-.06,.19,.41,i%2?red:gold,7,.14)
    A.round(x,y,.23,.15,.076,cream,7)
  }
}
