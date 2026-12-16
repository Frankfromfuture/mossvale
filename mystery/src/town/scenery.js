import {placedArt,outdoorTags,dressing} from './placement.js'
import {fadeSun} from './solar.js'
import {crossings,northBank,southBank} from './river.js'
import {softnessAt} from './outskirts.js'
import {drawGates} from './town-gates.js'
import {farmGate,pathLights} from './highland.js'
import {onAvenue,standards,curbLights,quay,bridgeHalf,gateRoad} from './avenues.js'
import {blockX,blockY} from './survey.js'
import {gallery} from './farm-buildings.js'
import {ridgeArt} from './ridge-art.js'
import {grounds,shoreObject} from './grounds.js'
import {Art,TREE,Z,tint,mix,cream,stone,iron,timber,brass,deep} from './raster.js'
import {house,awning} from './architecture.js'
import {parkArt,parkObject} from './park.js'
import {horizon,landscape} from './horizon.js'
import {valleyDetails,eventArt} from './promenade.js'
import {bankX,lip,span,waterLevel,mountainFoot,tide,ease} from './watershed.js'
import {hash,inPark,eastPark,sand,ocean,noise,shore,random,landScale,railX,onField,bank,bridges,bridgeHeight,edge,garden,inside,objects,places,houses,trees,plaza,street,stream} from './world.js'

const pine=0x234e3e,leaf=0x59832c,blue=0x386e8c,red=0xc4442a,water=0x51aaa8
export function crate(A,x,y,z,r,c=0xae7742){
  dressing(A,'木箱',x,y,r,r,A=>{
    A.box(x,y,z,r,r,r*.88,c)
    for(const h of [.02,r*.71])A.box(x,y,z+h,r+.05,r+.05,.085,tint(c,.63))
    A.line([x-r*.42,y+r*.54,z+.12],[x+r*.4,y+r*.54,z+r*.72],tint(c,.7),2)
  })
}
export function pot(A,x,y,z,flower=red){
  dressing(A,'花盆',x,y,.62,.62,A=>{
    A.round(x,y,z,.2,.47,0xb7623e,7,.29)
    A.round(x,y,z+.39,.32,.089,tint(0xc06d42,1.1),7)
    A.tuft(x,y,z+.61,.34,leaf)
    for(let j=0;j<8;j++)A.tuft(x+A.r()*.5-.25,y+A.r()*.5-.25,z+.76+A.r()*.21,.09,flower,.42)
  })
}
export function seat(A,x,y,z=0){
  for(const k of [-.75,.75]){
    A.box(x+k,y,z,.11,.51,.52,iron)
    A.box(x+k,y-.27,z,.09,.09,1.06,iron)
  }
  for(let j=0;j<3;j++){
    A.box(x,y-.2+j*.198,z+.52,1.86,.17,.083,0x985d35)
    A.box(x,y-.29,z+.68+j*.179,1.86,.08,.135,0x975937)
  }
}
function tree(A,{x,y,h=3.9,kind}){
  if(y>43&&x> -13&&x<1)h=Math.min(h,1.56)
  const slim=kind==='cypress', fir=kind==='fir',s=h/4
  A.round(x,y,0,.19*s,h*.68,0x62442c,6,.07)
  // Keep the trunk fixed. Give all the branches, blossoms and fruit above it
  // the same identity without consuming any of the layout random sequence.
  const [u,v]=A.at(x,y),tag=A.id
  A.id=TREE+A.crowns.length
  A.crowns.push({tag,u,v,softness:tag&&tag<1000?0:softnessAt(x,y),height:h*Z,phase:hash(u,v)*Math.PI*2,
    delay:.22*Math.sin(u*.021)+.16*hash(v,u),tilt:hash(u+31,v)*.54-.27,
    flex:(.64+.38*hash(v-19,u))*h*(fir?.17:slim?.18:.21)})
  const c=slim?0x376344:fir?A.pick([0x275843,0x326653,0x325e50,0x425f40]):kind==='blossom'?0xf39088:kind==='amber'?0xbf8431:A.pick([0x698834,0x447539,0x567f34,0x7a9d3a,0x39763b])
  if(fir||slim){
    for(let j=0;j<9;j++){
      const t=j/8,r=s*(slim?(.47-.22*t):1.17-t*.94)
      A.tuft(x,y,h*(.25+.75*t),r,tint(c,.88+.25*t),.98,slim?1.65:.87)
      if(fir)for(let k=0;k<7;k++){
        const a=k*.9+t*4
        A.tuft(x+Math.cos(a)*r*.71,y+Math.sin(a)*r*.71,h*(.22+.75*t),r*.38,tint(c,.9+t*.27),1,.69)
      }
    }
  }else{
    for(let j=0;j<22;j++){
      const a=j*2.4,t=j/22,r=(1-t*t)*s*(.6+A.r()*.48),z=h*(.52+.44*t)
      const u=x+Math.sin(a)*r,v=y+Math.cos(a)*r
      if(j<6)A.line([x,y,h*.24],[u,v,z],timber,3)
      A.tuft(u,v,z,s*(.41+A.r()*.41),tint(c,.82+.37*t+A.r()*.14),.96)
      if(kind==='blossom')A.tuft(u-.21,v+.26,z+.36,.21,A.pick([cream,0xffcec4,0xffb8a3]),.78,.68)
      // Keep the small leaf tufts and the map's seeded drawing sequence.
      if(kind==='apple')A.tuft(u+.37,v+.38,z+.24,.136,tint(c,.85+.26*t),.25)
    }
  }
  A.id=tag
}
function bridge(A,x,i){
  const {north,south,mid,radius}=crossings[i],central=i===1
  const height=y=>bridgeHeight(y,i)
  const lower=y=>central?Math.max(-1.24,1.55-(y-mid)**2*.18):height(y)-.29
  const steps=Math.ceil(radius*4)*2,step=radius*2/steps
  const c=[0xb78153,0xd3bfa2,0xae7650,0x9e7150,0xbc8f60][i]
  if(central)A.id=402
  for(let j=0;j<steps;j++){
    const a=north+j*step,b=a+step,z=height(a),v=height(b)
    A.quad([x-1.93,a,z],[x+1.93,a,z],[x+1.93,b,v],[x-1.93,b,v],tint(c,.99+A.r()*.105))
    if(!central||j%2===0)A.line([x-1.93,a,z],[x+1.93,a,z],tint(c,.72))
    for(const k of [-1,1]){
      const u=x+1.86*k
      A.quad([u,a,z],[u,b,v],[u,b,lower(b)],[u,a,lower(a)],tint(c,.61+A.r()*.13))
      if(central){
        A.box(u,a,z-.04,.29,step+.02,.56,tint(c,.8+A.r()*.18))
        A.box(u,a,z+.48,.34,step+.02,.13,c)
        A.line([u+.02,a,lower(a)],[u+.02,b,lower(b)],0x81715d,2)
      }else{
        if(j%5===0)A.box(u,a,-1.17,.23,.23,z+2,timber)
        for(const m of [.36,.76])A.line([u,a,z+m],[u,b,v+m],timber,3)
        A.line([u,a,z+.82],[u,b,v+.82],0xd2a172)
      }
    }
  }
  A.id=0
  // Stone thresholds and short splayed wing walls tie the rail ends to
  // the apron. Leave the full walking surface clear of flowers and posts.
  for(const sign of [-1,1]){
    const y=sign===1?south:north
    for(let j=-4;j<=4;j++){
      A.box(x+.428*j,y+sign*.19,-.14,.415,.41,.18,j%2?0xc9bb9e:0xd8ccb3)
    }
    for(const side of [-1,1]){
      const u=x+side*1.93
      A.box(u,y,-1.26,.5,.58,2.08,0x93856e)
      A.box(u,y,.78,.63,.66,.15,0xe4d6b7)
      for(let j=1;j<=3;j++){
        const a=u+side*j*.29,b=y+sign*j*.24,h=.71-j*.14
        A.box(a,b,-.16,.48,.44,h+.16,0x9e8d71)
        A.box(a,b,h,.51,.47,.09,0xdac5a5)
      }
      if(central||side===sign){
        A.box(u,y,.92,.19,.19,.36,iron)
        A.box(u,y,1.24,.28,.28,.37,0xffd988)
        A.box(u,y,1.6,.41,.41,.09,iron)
        A.round(u,y,1.69,.16,.16,brass,6,.03)
      }else pot(A,u,y,.91,i%2?red:cream)
    }
  }
}
function fence(A,x,y,n,along=false){
  dressing(A,'木栅栏',x+(along?0:(n-1)*.28),y+(along?(n-1)*.28:0),along?.16:n*.56,along?n*.56:.16,A=>{
    for(let i=0;i<n;i++)if(onAvenue(x+(along?0:i*.56),y+(along?i*.56:0),.15))return
    for(let i=0;i<n;i++){
      const u=x+(along?0:i*.56),v=y+(along?i*.56:0)
      A.box(u,v,0,.13,.13,i%3===0?.96:.76,0x96704c)
    }
    for(let h of [.27,.63])A.box(x+(along?0:(n-1)*.28),y+(along?(n-1)*.28:0),h,along?.1:n*.56,along?n*.56:.1,.096,0xc09b68)
  })
}
// Cast iron with a brass finial, a stone flower box and a woven
// swallowtail. Red marks the quay and spruce green marks the uphill route.
function standard(A,{x,y,side}){
  const flag=side?0x246659:0xb23a32
  A.box(x,y,.01,.92,.82,.41,0x98816a)
  A.box(x,y,.37,1.01,.9,.13,0xdfc696)
  for(let j=0;j<7;j++){
    const u=x+.34*Math.sin(j*2.4),v=y+.29*Math.cos(j*2.4)
    A.tuft(u,v,.56,.21,0x487236,.4)
    A.tuft(u+.04,v+.05,.71,.117,j%3?0xe34e43:cream,.2)
  }
  A.round(x,y,.49,.19,.62,iron,7,.115)
  A.box(x,y,.79,.113,.12,2.81,iron)
  for(const z of [1,2.17,3.52])A.round(x,y,z,.144,.079,brass)
  const at=(d,z)=>side?[x,y+d,z]:[x+d,y,z]
  A.line(at(-.16,3.36),at(1.11,3.36),iron,3)
  A.line(at(0,3.03),at(.5,3.36),iron,2)
  A.quad(at(.19,3.29),at(.99,3.29),at(.99,2.14),at(.19,2.14),flag)
  for(const d of [.19,.99])A.tri(at(d,2.15),at(d,1.8),at(.59,2.15),flag)
  A.line(at(.21,3.13),at(.97,3.13),brass,2)
  A.line(at(.35,2.65),at(.82,2.65),cream,2)
  A.line(at(.59,2.4),at(.59,2.91),cream,2)
  lantern(A,{x,y,z:3.85},.93)
  A.tuft(x,y,4.43,.104,brass,.02)
}
// A copper roof and brass collar unite the high lanterns with the low
// timber path lights. The centre of the glass is also the light source.
function lantern(A,{x,y,z},size){
  const band=(h,w,d,c)=>A.box(x,y,z+h*size,w*size,w*size,d*size,c)
  band(-.43,.29,.1,brass)
  band(-.36,.56,.085,iron)
  A.lampGlass(x,y,z-.29*size,.42*size,.42*size,.59*size,0xd4c195)
  for(const a of [-1,1])for(const b of [-1,1])
    A.box(x+a*.21*size,y+b*.21*size,z-.3*size,.07*size,.07*size,.61*size,iron)
  band(.28,.58,.06,iron)
  band(.34,.69,.048,brass)
  band(.385,.73,.06,deep)
  for(let j=0;j<3;j++)band(.44+j*.067,.57-j*.17,.07,j===1?0x3b6961:0x295349)
  A.round(x,y,z+.64*size,.073*size,.135*size,brass,6,.02*size)
}
function waysideLights(A){
  for(const p of curbLights){
    A.id=p.tag
    const {x,y}=p
    A.round(x,y,0,.28,.21,stone,8,.23)
    A.round(x,y,.2,.19,.43,iron,8,.1)
    A.box(x,y,.59,.13,.13,1.94,iron)
    for(const z of [.56,2.25,2.45])A.round(x,y,z,.145,.075,brass,8)
    lantern(A,p,1)
  }
  for(const p of farmGate){
    A.id=p.tag
    const {x,y}=p
    A.box(x,y,0,1.04,1.04,.28,stone)
    for(let j=0;j<6;j++)A.box(x,y,.28+j*.32,.83,.83,.31,j%2?0xb29979:0xc6af8d)
    A.box(x,y,2.19,1.06,1.06,.14,cream)
    A.box(x,y,2.33,.95,.95,.12,timber)
    A.box(x,y+.43,.98,.65,.08,.77,brass)
    A.box(x,y+.48,1.03,.55,.05,.67,0x245748)
    A.box(x,y+.51,1.31,.4,.04,.12,cream)
    A.box(x,y+.51,1.16,.12,.04,.4,cream)
    lantern(A,p,1.42)
  }
  for(const p of pathLights){
    A.id=p.tag
    A.box(p.x,p.y,0,.25,.25,.84,timber)
    A.box(p.x,p.y,.69,.29,.29,.075,brass)
    lantern(A,p,.58)
  }
  A.id=0
}
function dock(A,x,y,s){
  for(let i=0;i<9;i++)A.box(x,y+s*i*.285,-.16,2.45,.27,.2,tint(0xb28050,A.r()*.23+.9))
  for(let i of [-1,1])for(let j of [0,2.2])A.round(x+i*1.1,y+s*j,-1.21,.135,1.66,timber,7)
}
function skiff(A,x,y,c){
  dressing(A,'木船',x,y,4.6,1.83,A=>{
    A.round(x,y,-1.12,.44,.22,timber,10)
    for(let i=-9;i<=9;i++){
      const w=.89-i*i*.0091
      A.box(x+i*.24,y,-1.14,.25,w*2,.26,timber)
      for(const k of [-1,1])A.box(x+i*.24,y+w*k,-1.05,.25,.16,.59,c)
      if(i%5===0)A.box(x+i*.24,y,-.72,.32,w*2,.12,0xcf9756)
    }
    A.line([x-.8,y+1,-.69],[x+.8,y-1.5,-.42],0xc49357,2)
  })
}
function fixture(A,o){
  const {x,y,kind,i}=o
  A.id=101+i
  if(o.event||kind==='koi'){eventArt(A,o);A.id=0;return}
  switch(kind){
    case 'park':case 'duck':case 'picnic':case 'kite':parkObject(A,o);break
    case 'beach':case 'shells':case 'parasol':case 'castle':shoreObject(A,o);break
    case 'lamp':
      A.round(x,y,0,.23,.37,iron,6,.15)
      A.box(x,y,.34,.092,.092,2.1,iron)
      lantern(A,{x,y,z:2.8},.94);break
    case 'board':
      for(let k of [-1,1])A.box(x+.81*k,y,0,.17,.17,2.08,timber)
      A.box(x,y,.68,1.84,.15,1.24,0x805334)
      A.box(x,y,1.93,2.27,.58,.17,greenSlate)
      for(let j=-1;j<=1;j++)A.box(x+.49*j,y+.09,.87+A.r()*.32,.41,.05,.63,A.pick([0xf3d596,cream]))
      break
    case 'well':
      A.round(x,y,0,.85,.7,stone,12);A.round(x,y,.71,.64,.03,deep,12)
      for(let k of [-1,1])A.box(x+k*.63,y,.69,.13,.13,1.3,timber)
      A.box(x,y,1.9,1.61,.16,.14,timber);A.line([x,y,.8],[x,y,1.96],timber,2);break
    case 'bench':seat(A,x,y);break
    case 'spring':
      for(let r=0;r<3;r++)A.round(x,y,.17*r,1.86-.12*r,.18,stone,16)
      A.round(x,y,.55,1.41,.036,water,16)
      A.round(x,y,.57,.4,.91,stone,9,.2)
      A.round(x,y,1.44,.45,.38,stone,12,1)
      A.round(x,y,1.82,.86,.026,water)
      A.round(x,y,1.85,.125,.58,stone)
      A.tuft(x,y,2.49,.21,brass,.1)
      for(let j=0;j<8;j++){
        const a=j*.7854
        A.line([x+Math.sin(a)*.83,y+Math.cos(a)*.83,1.98],[x+Math.sin(a)*1.18,y+Math.cos(a)*1.18,.62],0xb7e7df,2)
      }
      break
    case 'apple':tree(A,o);break
    case 'pier': case 'ferry':
      dock(A,x,y,y>stream(x)?-1:1);A.id=101+i
      // Rod, float and skiff move with the activity, even at rest.
      if(kind==='pier')A.box(x+.64,y,.02,.42,.4,.36,blue)
      break
    case 'plot':
      A.box(x,y,0,2.56,1.94,.13,0x815032)
      for(let k=-2;k<=2;k++)A.box(x+k*.5,y,.13,.34,1.82,.072,0xa56839)
      A.box(x-1,y-.68,0,.064,.06,1,timber)
      A.box(x-1,y-.68,.62,.63,.08,.36,cream);break
    case 'stall':
      for(let k of [-1,1])A.box(x+k*1.15,y-.29,0,.11,.1,2.63,timber)
      A.box(x,y,.27,2.52,1.26,.58,timber);A.box(x,y,.82,2.6,1.41,.085,0xc88c4e)
      for(let k=0;k<30;k++)A.tuft(x+(k%10)*.24-1.13,y+.32*Math.floor(k/10)-.32,1.01,.157,!o.fruit?0x729697:[red,brass,leaf][k%3],.1)
      awning(A,x,y-.64,2.76,2.99,o.fruit?red:blue,1.75);break
    case 'bin': case 'box':
      A.box(x,y,0,.75,.58,1.21,kind==='bin'?pine:blue)
      A.box(x,y,1.19,.84,.62,.15,kind==='bin'?greenSlate:0x3b7695)
      A.box(x,y+.3,.97,.51,.05,.113,deep)
      A.box(x,y+.3,.52,.29,.06,.23,cream);break
    case 'hydrant': case 'pump':
      A.round(x,y,0,.235,1,kind==='pump'?iron:red,7)
      A.box(x,y,.65,.79,.16,.19,kind==='pump'?iron:red)
      A.round(x,y,1,.26,.16,iron,6,.08);break
    case 'bell':break // The four playable bells are drawn on the quay.
    case 'stop':
      A.box(x,y,0,.115,.115,2.48,iron);A.box(x,y,1.75,1.11,.134,.82,greenSlate);A.box(x,y+.07,1.93,.79,.08,.42,cream);break
    case 'rack':
      for(let j=0;j<5;j++)A.box(x,y+(j%2)*.4,Math.floor(j/2)*.31,2.14,.38,.26,tint(timber,1+j*.14))
      break
    case 'cat':
      A.fx=11
      A.tuft(x,y,.28,.33,0xcf7736,.05,.79);A.tuft(x+.19,y+.17,.55,.245,0xf39b46,.01)
      for(let k of [-1,1]){
        A.box(x+.19+k*.14,y+.17,.68,.09,.12,.16,0xce7129)
        A.box(x+.19+k*.114,y+.39,.55,.05,.046,.06,iron)
      }
      A.line([x-.3,y,.24],[x-.64,y,.74],0xd2843b,3);A.fx=0;break
    default:
      for(let j=0;j<18;j++){
        const u=x+A.r()*1.53-.76,v=y+A.r()*1.21-.61
        A.tuft(u,v,.29,.27,leaf);A.tuft(u,v,.54,.12,A.pick(kind==='wild'?[0xffce51,red,cream]:[0x6ea863,0x85adb4]))
      }
  }
  A.id=0
}
const greenSlate=0x385e58
function details(A){
  for(const [x,y,n,side] of [[-24,-22,9,1],[-19,-27,14],[-12,-26,9,1],[-30,-16,9],[23,-19,14],[9,27.95,9],[-14,29,11],[-19,19.9,7,1],[-31,3,6],[28,1.4,10],[13,7.2,7],[2,-21,6,1],[-19.5,6.99,9],[-12,20.3,9]])fence(A,blockX(x*landScale),blockY(y*landScale),n,side)
  for(const [x,y] of [[-25,-6.1],[-24.24,-6.1],[-14,-6.27],[24,1.31],[24.75,1.31],[-15.88,22],[27.6,27],[28.42,27],[27.6,.77]])crate(A,blockX(x*landScale),blockY(y*landScale),0,.79)
  for(const h of houses){
    const {x,y,w,d}=h
    A.id=3001+h.i
    if(h.id!=='beacon')pot(A,x+w*.42,y+d*.5+.53,0,A.pick([red,cream,0xfcb635]))
    A.id=0
  }
  for(let i=0;i<4;i++)pot(A,blockX(-22.38*landScale)+i*.64,1.54,0,A.pick([0xe7525a,0xffca42,cream]))
  for(let i=0;i<3;i++){
    const x=blockX(-32.4*landScale),y=2-i*1.42
    for(let k=0;k<4;k++)A.box(x,y,k*.29,.77,.76,.27,k===3?iron:brass)
  }
  for(const [x,y] of [[-7,-1],[-7,-3],[-13.78,1.56]].map(pair=>pair.map((n,i)=>(i%2?blockY:blockX)(n*landScale)))){
    dressing(A,'露天茶座',x,y,2.38,1.28,A=>{
      A.round(x,y,0,.11,1.18,timber)
      A.round(x,y,.82,.6,.096,0xc79858)
      A.round(x,y,1,.047,1.45,deep)
      for(let j=0;j<8;j++){
        const p=a=>[x+Math.cos(a)*1.15,y+Math.sin(a)*1.15,2.21]
        A.tri(p(j*Math.PI/4),p((j+1)*Math.PI/4),[x,y,2.78],j%2?0xe3a345:cream)
      }
      for(const i of [-1,1])A.box(x+.91*i,y,.11,.44,.46,.45,0x9d522c)
    })
  }
  // Railway verge at the east stop, with a two-tone electric railcar.
  for(let j=0;j<13;j++)A.box(railX,j-11,0,2.19,.28,.15,timber)
  for(const i of [-1,1])A.box(railX+i*.7,-4.95,.14,.12,13,.12,iron)
  const x=railX,y=-3.75
  dressing(A,'电车',x,y,2.54,6.8,A=>{
    A.box(x,y,.28,2.24,6.63,.55,deep)
    A.box(x,y,.72,2.31,6.6,1.26,red)
    A.box(x,y,1.84,2.29,6.59,1.27,cream)
    A.box(x,y,3.13,2.54,6.8,.24,greenSlate)
    for(let k=-2;k<3;k++)A.box(x+1.16,y+k*1.21,2,.066,.96,.88,iron)
    for(const j of [-.54,.54]){
      A.box(x+j,y+3.32,2,.85,.05,.86,iron)
      A.box(x+j,y+3.32,1.26,.29,.09,.29,cream)
    }
  })
  skiff(A,-32,stream(-32),red);skiff(A,31,stream(31),0x386957)
  for(const [x,y] of [[-31,1.52],[-20,1.52],[5.2,-16],[16,-16],[26,-5],[29,1.52]].map(pair=>pair.map((n,i)=>(i%2?blockY:blockX)(n*landScale)))){
    A.box(x,y,0,.136,.136,4.53,timber);A.box(x,y,4.12,.21,1.6,.129,deep)
  }
  for(const [x,y,u,v] of [[-31,1.52,-20,1.52],[5.2,-16,16,-16],[16,-16,26,-5],[26,-5,29,1.52]].map(pair=>pair.map((n,i)=>(i%2?blockY:blockX)(n*landScale)))){
    const p=t=>[x+(u-x)*t,y+(v-y)*t,4.34-Math.sin(t*Math.PI)*.72]
    for(let j=0;j<15;j++)A.line(p(j/15),p((j+1)/15),iron)
  }
}
export function pennants(A,x,y,u,v){
  dressing(A,'彩旗',(x+u)/2,(y+v)/2,Math.abs(u-x)+.17,Math.abs(v-y)+.17,A=>{
    const p=t=>[x+(u-x)*t,y+(v-y)*t,3.38-Math.sin(t*Math.PI)*.93]
    for(const a of [0,1]){const [r,s]=p(a);A.box(r,s,0,.11,.11,3.54,timber)}
    for(let k=0;k<12;k++){
      const a=p(k/12),b=p((k+1)/12),m=p((k+.3)/12)
      m[2]-=.46
      A.line(a,b,deep);A.tri(a,p((k+.63)/12),m,[red,cream,0x3f8696,brass][k%4])
    }
  })
}
// Clumps follow the actual waterline. The seeded stream is local so moving
// one reed bed doesn't regenerate the town's window shutters and rooftops.
function riverGarden(A){
  const rng=A.r
  A.r=random(57018)
  const rock=(x,y,z,r)=>{
    A.tuft(x,y,z,r,A.pick([0x9b9478,0x807a69,0xa79578,0x777c6c]),.22,.58)
    if(r>.39)A.tuft(x-.12,y-.06,z+r*.21,r*.57,0x758342,.47,.45)
  }
  const rushes=(x,y,z,r)=>{
    for(let k=0;k<12;k++){
      const u=x+(A.r()-.5)*r,v=y+(A.r()-.5)*r,h=.26+.71*A.r()
      const sway=.19*A.r()
      A.line([u,v,z],[u+sway,v+.07,z+h],A.pick([0x657034,0x8c9b40,0x617d3e,0xa5a552]),2)
      if(k%5===0)A.line([u+sway,v+.07,z+h],[u+sway+.03,v+.07,z+h+.2],0x8d5527,2)
    }
  }
  for(const sign of [-1,1]){
    // Break up the stone edge with irregular bands of sedge and gravel.
    const side=sign<0?northBank:southBank
    for(let j=0;j<315;j++){
      const x=A.r()*143-71.5
      if(bridges.some(b=>Math.abs(x-b)<3.3)||noise(x*.19,sign*8)<.41)continue
      const y=side(x)-sign*(.15+A.r()*.66)
      if(objects.some(o=>Math.abs(o.x-x)<1.84&&Math.abs(o.y-y)<3.6))continue
      const r=.19+A.r()*.43
      if(A.r()<.7)rock(x,y,-1.13+r*.34,r)
      else rushes(x,y,-1.17,.58)
    }
    for(let j=0;j<253;j++){
      const y=-53+A.r()*101,x=bankX(sign,y)
      if(bank(x,y)<2.9||y>tide(x)-1.5||noise(y*.113,sign*12)<.35)continue
      const level=waterLevel(y),sunny=y>40
      const u=x+sign*(A.r()*.88-.52)
      if(sunny||A.r()<.49)rock(u,y,level+.15,.18+A.r()*.56)
      else rushes(u,y,level-.11,.41+A.r()*.54)
      if(j%3===0&&!sunny){
        const t=x-sign*(2.92+A.r()*1.44)
        if(edge(t,y)<.45&&!gateRoad(t,y))A.tuft(t,y,.2,.42+.39*A.r(),A.pick([0x617e34,0x728d31,0x446738]),.93,.79)
      }
    }
    for(let j=0;j<32;j++){
      const y=(sign<0?-11:-25)+(A.r()-.5)*7
      const x=bankX(sign,y)+sign*(span(sign,y)*.49+.27*(y+(sign<0?11:25))+(A.r()-.5)*2)
      const z=waterLevel(y)+.24
      if(j%4===0)rock(x,y,z,.19+A.r()*.38)
      else if(j%2)rushes(x,y,z,.57)
      else A.tuft(x,y,z+.13,.28+A.r()*.44,0x80973e,1,.7)
    }
    for(let j=0;j<97;j++){
      const y=A.r()*90-54,x=bankX(sign,y)-sign*(3.33+A.r()*.92)
      if(Math.abs(y-quay.y)<bridgeHalf+1.3||bank(x,y)<2.4||edge(x,y)>.39||noise(y*.126,sign*9)<.43)continue
      tree(A,{x,y,kind:y<-26?'fir':j%4?'oak':'amber',h:1.55+A.r()*2.8})
    }
  }
  // Granite spurs break up the treeline, with young firs in the gullies.
  for(let i=0;i<615;i++){
    const x=A.r()*136-68,y=mountainFoot(x)+.63+A.r()*8
    if(edge(x,y)>.27||lip(x,y)<3.4||x-y>153)continue
    const patch=noise(x*.11,y*.13)
    if(patch<.35)rock(x,y,.12,.26+1.03*A.r())
    else if(patch>.54&&i%3===0)tree(A,{x,y,kind:'fir',h:1.5+4.2*A.r()})
    else A.tuft(x,y,.08,.21+.34*A.r(),A.pick([0x557943,0x748743,0x8b983d]),.95,.66)
  }
  // Tidal rock pools, low dunes and a few broken chains of offshore rocks.
  for(const [u,dy,r] of [[-68,1,2.6],[-55,4.4,1.5],[-21,.1,1.25],[31,3,1.17],[42,1.9,1.6],[64,4.1,2.1],[69,-1,2.3]]){
    const v=tide(u)+dy
    for(let j=0;j<23;j++){
      const x=u+(A.r()-.5)*r*2.28,y=v+(A.r()-.5)*r+.24*(x-u)
      if(y<=shore(x)+.18||lip(x,y)<.24)continue
      const size=.13+A.r()**2*r*.32
      rock(x,y,.02+size*.12,size)
    }
  }
  A.r=rng
}

// Return the main thread to the loading screen between batches. Keep the
// seeded drawing order, and publish a single complete, pickable map.
export async function townArt(){
  let deadline=performance.now()+14
  const resume=async()=>{
    await (globalThis.scheduler?.yield?.()??new Promise(done=>setTimeout(done,0)))
    deadline=performance.now()+14
  }
  const A=new Art(3840,2048,1116)
  A.crowns=[];A.perches=[]
  const background=landscape(A)
  const fill=async start=>{
    for(let u=start;u<A.w;u+=20){
      if(performance.now()>=deadline)await resume()
      A.terrain(u,Math.min(u+20,A.w))
    }
  }
  if(!background)await fill(0)
  for(let i=0;i<35480;i++){
    if(!(i%256)&&performance.now()>=deadline)await resume()
    const x=A.r()*162-81,y=A.r()*123-68,e=edge(x,y),r=bank(x,y)
    if(eastPark(x,y)||inPark(x,y)||sand(x,y)||ocean(x,y)||houses.some(b=>inside(b,x,y,.19))||onField(x,y)||e<-.43||r<-.37||street(x,y)<.28||plaza(x,y)||bridges.some(u=>Math.abs(u-x)<2.2&&r<.48))continue
    if(garden(x,y)){
      const c=A.pick([0xd4a840,0xf6c558,0xb08537])
      for(let j=0;j<5;j++){const u=x+A.r()*.26;A.line([u,y,0],[u+.09,y,.23+A.r()*.51],c,2)}
    }else if(e<.22||r<.17){
      const radius=.17+A.r()*.55
      const scatter=A.pick([0x969477,0xa89f88,0x676b5c,0x686951,0x9a8e79])
      A.tuft(x,y,-.09,radius,r>.25&&noise(x*.18,y*.24)>.35?0x768b42:scatter,.19,.72)
    }else if(e<3.5||r<.96||A.r()<.08){
      if(places.some(o=>o.type==='object'&&inside(o,x,y,.35)))continue
      A.tuft(x,y,.17,.23+A.r()*.53,A.pick([leaf,0x779431,0x557a3b,0x859535]),1.16,.73)
    }else{
      const c=A.pick([0x749041,0x92a542,0xd3cd67,0x67843c])
      A.line([x,y,0],[x+.06,y,.08+A.r()*.14],c)
      if(A.r()<.22)A.tuft(x,y,.22,.088,A.pick([cream,0xffcf42,0xe9895e]),.24)
    }
  }
  riverGarden(A)
  if(performance.now()>=deadline)await resume()
  bridges.forEach((x,i)=>bridge(A,x,i))
  const layer=placedArt(A,outdoorTags)
  details(layer);grounds(A);parkArt(A);valleyDetails(layer,{pennants,skiff,fence,pot,crate})
  for(const t of trees){
    if(performance.now()>=deadline)await resume()
    layer.id=t.tag
    tree(layer,t)
    layer.id=0
  }
  // Keep the plaza post clear of the starting silhouette in projection.
  pennants(A,-13.7,1.35,-5.25,1.35)
  pennants(A,7.8,-6.9,14.5,-6.9)
  if(background){
    const loaded=await background.ground
    if(loaded<A.w)await fill(loaded)
  }
  for(const o of objects)fixture(layer,o)
  for(const p of standards){layer.id=p.tag;standard(layer,p);layer.id=0}
  const townRandom=A.r
  A.r=random(571)
  ridgeArt(layer,{pennants,crate,pot,fence})
  A.r=townRandom
  drawGates(A)
  waysideLights(layer)
  A.keepStreet()
  for(const b of houses){
    if(performance.now()>=deadline)await resume()
    if(b.removed)continue
    house(layer,b)
    if(b.id==='farmstead'){A.id=b.i+1;gallery(layer,b);A.id=0}
  }
  const block=A.w*48
  for(let i=0;i<A.z.length;i+=block){
    if(performance.now()>=deadline)await resume()
    A.finish(i,Math.min(i+block,A.z.length))
  }
  await resume()
  // Record the actual projected extent, including tall spires and overhangs.
  A.roofs=houses.map(()=>({left:A.w,top:A.h,right:0,bottom:0}))
  A.horizon=await horizon(background?.sky,async()=>{if(performance.now()>=deadline)await resume()})
  // Resolve the seam at bake time, sharing colour and the light transition
  // with the guide map. Preserve plants, buildings and all pickable pixels.
  for(let v=0;v<A.h;v++){
    if(!(v%72)&&performance.now()>=deadline)await resume()
    for(let u=0,j=v*A.w;u<A.w;u++,j++){
      const z=A.z[j],id=A.tag[j]
      if(id&&id<=houses.length){
        const b=A.roofs[id-1]
        b.left=Math.min(b.left,u);b.right=Math.max(b.right,u+1)
        b.top=Math.min(b.top,v);b.bottom=v+1
      }
      if(z< -90||id&&id<TREE)continue
      // The inner diamond cannot touch the banks or the distant forest.
      if(Math.abs(u-A.ox)+Math.abs(v-A.oy)*2<900&&z<1)continue
      const {x,y}=A.world(u+.5,v+.5,z)
      if(y> -55&&y<40&&Math.abs(x)<61)continue
      // Stonework above the stream belongs to the street, not the far bank.
      if(Math.abs(x)>71&&Math.abs(y-quay.y)<bridgeHalf+.36&&A.mat[j]!==1&&id<TREE)continue
      // Break up the long fir shadows on moving water. Smear across the
      // current, keeping solid rocks and land out of the sample.
      if(A.mat[j]===1&&Math.abs(x)>63){
        const f=noise(u*.12,v*.65),j2=j+Math.round((f-.5)*31)
        const stamp=A.sun[j],refl=A.mat[j2]===1?A.sun[j2]:stamp
        A.sun[j]=fadeSun(stamp,refl,.22+.15*f)
        const depth=lip(x,y)
        if(depth<1.5)A.color[j]=tint(A.color[j],.94+f*.11-.16*ease(1-Math.abs(depth)*.76))
      }
      let fade=0
      if(A.mat[j]===4)fade=ease((y-tide(x)-1.2)/5.5)
      if(Math.abs(x)>67){
        const far=span(x,y)+lip(x,y)
        fade=Math.max(fade,ease(1-far/4),ease((Math.abs(x)-90)/4.7))
      }
      if(y< -55&&id<TREE)fade=Math.max(fade,ease(1-(y-mountainFoot(x))/7.5))
      fade=Math.max(fade,ease(1-Math.min(u,A.w-u,A.h-v)/48))
      if(fade){
        A.color[j]=mix(A.color[j],A.horizon(u+.5-A.ox,v+.5-A.oy),fade)
        const stamp=A.sun[j]
        A.sun[j]=fadeSun(stamp,0,1-fade)
      }
    }
  }
  return A
}
