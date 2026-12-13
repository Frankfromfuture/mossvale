import {Art,tint,cream,stone,iron,timber,brass,deep} from './raster.js'
import {house,awning} from './architecture.js'
import {bank,bridges,bridgeHeight,edge,garden,inside,objects,places,houses,trees,plaza,street,stream} from './world.js'

const pine=0x234e3e,leaf=0x59832c,blue=0x386e8c,red=0xc4442a,water=0x51aaa8
export function crate(A,x,y,z,r,c=0xae7742){
  A.box(x,y,z,r,r,r*.88,c)
  for(const h of [.02,r*.71])A.box(x,y,z+h,r+.05,r+.05,.085,tint(c,.63))
  A.line([x-r*.42,y+r*.54,z+.12],[x+r*.4,y+r*.54,z+r*.72],tint(c,.7),2)
}
export function pot(A,x,y,z,flower=red){
  A.round(x,y,z,.2,.47,0xb7623e,7,.29)
  A.round(x,y,z+.39,.32,.089,tint(0xc06d42,1.1),7)
  A.tuft(x,y,z+.61,.34,leaf)
  for(let j=0;j<8;j++)A.tuft(x+A.r()*.5-.25,y+A.r()*.5-.25,z+.76+A.r()*.21,.09,flower,.42)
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
  const slim=kind==='cypress', fir=kind==='fir',s=h/4
  A.round(x,y,0,.19*s,h*.68,0x62442c,6,.07)
  const c=slim?0x355c39:fir?A.pick([0x315533,0x325e46,0x325d49,0x425f40]):kind==='amber'?0xb8802f:A.pick([0x63832b,0x476e29,0x54792d,0x779536,0x3e712e])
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
      A.tuft(u,v,z,s*(.41+A.r()*.41),tint(c,.87+.26*t+A.r()*.19),1.15)
      if(kind==='apple')A.tuft(u+.37,v+.38,z+.24,.136,red,.25)
    }
  }
}
function bridge(A,x,i){
  const central=i===1
  const height=y=>bridgeHeight(y,i)
  for(let j=0;j<40;j++){
    const a=j*.25+8,b=a+.25,z=height(a),v=height(b)
    const c=central?0xd3bfa2:0xb58053
    A.quad([x-1.93,a,z],[x+1.93,a,z],[x+1.93,b,v],[x-1.93,b,v],tint(c,.99+A.r()*.105))
    if(!central||j%2===0)A.line([x-1.93,a,z],[x+1.93,a,z],tint(c,.72))
    for(const k of [-1,1]){
      const u=x+1.86*k
      const lower=y=>central?Math.max(-1.24,.44-(y-13)**2*.18):height(y)-.29
      A.quad([u,a,z],[u,b,v],[u,b,lower(b)],[u,a,lower(a)],tint(c,.61+A.r()*.13))
      if(central){
        A.box(u,a,z-.04,.29,.27,.56,tint(c,.8+A.r()*.18))
        A.box(u,a,z+.48,.34,.27,.13,c)
        A.line([u+.02,a,lower(a)],[u+.02,b,lower(b)],0x81715d,2)
      }else{
        if(j%5===0)A.box(u,a,-1.17,.23,.23,z+2,timber)
        for(const m of [.36,.76])A.line([u,a,z+m],[u,b,v+m],timber,3)
      }
    }
  }
}
function fence(A,x,y,n,along=false){
  for(let i=0;i<n;i++){
    const u=x+(along?0:i*.56),v=y+(along?i*.56:0)
    A.box(u,v,0,.13,.13,i%3===0?.96:.76,0x96704c)
  }
  for(let h of [.27,.63])A.box(x+(along?0:(n-1)*.28),y+(along?(n-1)*.28:0),h,along?.1:n*.56,along?n*.56:.1,.096,0xc09b68)
}
function dock(A,x,y,s){
  for(let i=0;i<9;i++)A.box(x,y+s*i*.285,-.16,2.45,.27,.2,tint(0xb28050,A.r()*.23+.9))
  for(let i of [-1,1])for(let j of [0,2.2])A.round(x+i*1.1,y+s*j,-1.21,.135,1.66,timber,7)
}
function skiff(A,x,y,c){
  A.round(x,y,-1.12,.44,.22,timber,10)
  for(let i=-9;i<=9;i++){
    const w=.89-i*i*.0091
    A.box(x+i*.24,y,-1.14,.25,w*2,.26,timber)
    for(const k of [-1,1])A.box(x+i*.24,y+w*k,-1.05,.25,.16,.59,c)
    if(i%5===0)A.box(x+i*.24,y,-.72,.32,w*2,.12,0xcf9756)
  }
  A.line([x-.8,y+1,-.69],[x+.8,y-1.5,-.42],0xc49357,2)
}
function fixture(A,o){
  const {x,y,kind,i}=o
  A.id=101+i
  switch(kind){
    case 'lamp':
      A.round(x,y,0,.23,.37,iron,6,.15)
      A.box(x,y,.34,.092,.092,2.1,iron)
      A.box(x,y,2.4,.43,.43,.14,iron)
      A.box(x,y,2.54,.35,.35,.51,0x979168)
      A.round(x,y,3.05,.45,.4,iron,4,.06);break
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
      dock(A,x,y,y>13?-1:1);A.id=101+i
      if(kind==='ferry')skiff(A,x,y+(y>13?-3.5:3.5),blue)
      else {A.box(x+.64,y,.02,.42,.4,.36,blue);A.line([x+.64,y,.3],[x+1.2,y+1.1,1.51],timber,2)}
      break
    case 'plot':
      A.box(x,y,0,2.56,1.94,.13,0x815032)
      for(let k=-2;k<=2;k++)A.box(x+k*.5,y,.13,.34,1.82,.072,0xa56839)
      A.box(x-1,y-.68,0,.064,.06,1,timber)
      A.box(x-1,y-.68,.62,.63,.08,.36,cream);break
    case 'stall':
      for(let k of [-1,1])A.box(x+k*1.15,y-.29,0,.11,.1,2.63,timber)
      A.box(x,y,.27,2.52,1.26,.58,timber);A.box(x,y,.82,2.6,1.41,.085,0xc88c4e)
      for(let k=0;k<30;k++)A.tuft(x+(k%10)*.24-1.13,y+.32*Math.floor(k/10)-.32,1.01,.157,x>0?0x729697:[red,brass,leaf][k%3],.1)
      awning(A,x,y-.64,2.76,2.99,x<0?red:blue,1.75);break
    case 'bin': case 'box':
      A.box(x,y,0,.75,.58,1.21,kind==='bin'?pine:blue)
      A.box(x,y,1.19,.84,.62,.15,kind==='bin'?greenSlate:0x3b7695)
      A.box(x,y+.3,.97,.51,.05,.113,deep)
      A.box(x,y+.3,.52,.29,.06,.23,cream);break
    case 'hydrant': case 'pump':
      A.round(x,y,0,.235,1,kind==='pump'?iron:red,7)
      A.box(x,y,.65,.79,.16,.19,kind==='pump'?iron:red)
      A.round(x,y,1,.26,.16,iron,6,.08);break
    case 'bell':
      A.box(x,y,0,.14,.14,2.55,timber);A.box(x+.36,y,2.44,.88,.15,.13,timber)
      A.round(x+.58,y,1.71,.35,.69,brass,9,.14);break
    case 'stop':
      A.box(x,y,0,.115,.115,2.48,iron);A.box(x,y,1.75,1.11,.134,.82,greenSlate);A.box(x,y+.07,1.93,.79,.08,.42,cream);break
    case 'rack':
      for(let j=0;j<5;j++)A.box(x,y+(j%2)*.4,Math.floor(j/2)*.31,2.14,.38,.26,tint(timber,1+j*.14))
      break
    case 'cat':
      A.tuft(x,y,.28,.33,0xcf7736,.05,.79);A.tuft(x+.19,y+.17,.55,.245,0xf39b46,.01)
      for(let k of [-1,1]){
        A.box(x+.19+k*.14,y+.17,.68,.09,.12,.16,0xce7129)
        A.box(x+.19+k*.114,y+.39,.55,.05,.046,.06,iron)
      }
      A.line([x-.3,y,.24],[x-.64,y,.74],0xd2843b,3);break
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
  for(const [x,y,n,side] of [[-24,-22,9,1],[-19,-27,14],[-12,-26,9,1],[-30,-16,9],[23,-19,14],[9,27.95,9],[-14,29,11],[-19,19.9,7,1],[-31,3,6],[28,1.4,10],[13,7.2,7],[2,-21,6,1],[-19.5,6.99,9],[-12,20.3,9]])fence(A,x,y,n,side)
  for(const [x,y] of [[-25,-8],[-24.6,-8],[-25,-7.32],[-14,-6.7],[24,2.3],[23.65,2.9],[-14.7,22],[21.8,22.2],[22.8,22],[22.2,23],[27,2.6]])crate(A,x,y,0,.8)
  for(const h of houses){
    const {x,y,w,d}=h
    if(h.id!=='beacon')pot(A,x+w*.42,y+d*.5+.53,0,A.pick([red,cream,0xfcb635]))
  }
  for(let i=0;i<9;i++)pot(A,-22+i*.71,3.03,0,A.pick([0xe7525a,0xffca42,cream]))
  for(let i=0;i<3;i++){
    const x=-32.4,y=2-i*1.42
    for(let k=0;k<4;k++)A.box(x,y,k*.29,.77,.76,.27,k===3?iron:brass)
  }
  for(const [x,y] of [[-7,-1],[-7,-3],[-13.78,1.56]]){
    A.round(x,y,0,.11,1.18,timber)
    A.round(x,y,.82,.6,.096,0xc79858)
    A.round(x,y,1,.047,1.45,deep)
    for(let j=0;j<8;j++){
      const p=a=>[x+Math.cos(a)*1.15,y+Math.sin(a)*1.15,2.21]
      A.tri(p(j*Math.PI/4),p((j+1)*Math.PI/4),[x,y,2.78],j%2?0xe3a345:cream)
    }
    for(const i of [-1,1])A.box(x+.91*i,y,.11,.44,.46,.45,0x9d522c)
  }
  // Railway verge at the east stop, with a two-tone electric railcar.
  for(let j=0;j<21;j++)A.box(34.35,j-11,0,2.19,.28,.15,timber)
  for(const i of [-1,1])A.box(34.35+i*.7,-1,.14,.12,20,.12,iron)
  const x=34.35,y=-3.75
  A.box(x,y,.28,2.24,6.63,.55,deep)
  A.box(x,y,.72,2.31,6.6,1.26,red)
  A.box(x,y,1.84,2.29,6.59,1.27,cream)
  A.box(x,y,3.13,2.54,6.8,.24,greenSlate)
  for(let k=-2;k<3;k++)A.box(x+1.16,y+k*1.21,2,.066,.96,.88,iron)
  for(const j of [-.54,.54]){
    A.box(x+j,y+3.32,2,.85,.05,.86,iron)
    A.box(x+j,y+3.32,1.26,.29,.09,.29,cream)
  }
  skiff(A,-28,stream(-28),red);skiff(A,26,stream(26),0x386957)
  for(const [x,y] of [[-31,5],[-20,5],[5.2,-16],[16,-16],[26,-5],[29,4.7]]){
    A.box(x,y,0,.136,.136,4.53,timber);A.box(x,y,4.12,.21,1.6,.129,deep)
  }
  for(const [x,y,u,v] of [[-31,5,-20,5],[5.2,-16,16,-16],[16,-16,26,-5],[26,-5,29,4.7]]){
    const p=t=>[x+(u-x)*t,y+(v-y)*t,4.34-Math.sin(t*Math.PI)*.72]
    for(let j=0;j<15;j++)A.line(p(j/15),p((j+1)/15),iron)
  }
}
export function pennants(A,x,y,u,v){
  const p=t=>[x+(u-x)*t,y+(v-y)*t,3.38-Math.sin(t*Math.PI)*.93]
  for(const a of [0,1]){const [r,s]=p(a);A.box(r,s,0,.11,.11,3.54,timber)}
  for(let k=0;k<12;k++){
    const a=p(k/12),b=p((k+1)/12),m=p((k+.3)/12)
    m[2]-=.46
    A.line(a,b,deep);A.tri(a,p((k+.63)/12),m,[red,cream,0x3f8696,brass][k%4])
  }
}
export function townArt(){
  const A=new Art()
  A.terrain()
  for(let i=0;i<9900;i++){
    const x=A.r()*77-38.5,y=A.r()*74-37,e=edge(x,y),r=bank(x,y)
    if(e<-.43||r<-.37||street(x,y)<.28||plaza(x,y)||bridges.some(u=>Math.abs(u-x)<2.2&&r<.48))continue
    if(garden(x,y)){
      const c=A.pick([0xd4a840,0xf6c558,0xb08537])
      for(let j=0;j<5;j++){const u=x+A.r()*.26;A.line([u,y,0],[u+.09,y,.23+A.r()*.51],c,2)}
    }else if(e<.22||r<.17){
      const radius=.17+A.r()*.55
      A.tuft(x,y,-.09,radius,A.pick([0x969477,0xa89f88,0x676b5c,0x686951,0x9a8e79]),.19,.72)
    }else if(e<3.5||r<.96||A.r()<.08){
      if(places.some(o=>o.type==='object'&&inside(o,x,y,.35)))continue
      A.tuft(x,y,.17,.23+A.r()*.53,A.pick([leaf,0x779431,0x557a3b,0x859535]),1.16,.73)
    }else{
      const c=A.pick([0x749041,0x92a542,0xd3cd67,0x67843c])
      A.line([x,y,0],[x+.06,y,.08+A.r()*.14],c)
      if(A.r()<.22)A.tuft(x,y,.22,.088,A.pick([cream,0xffcf42,0xe9895e]),.24)
    }
  }
  bridges.forEach((x,i)=>bridge(A,x,i))
  for(const b of houses)house(A,b)
  details(A);grounds(A);sails(A)
  for(const t of trees)tree(A,t)
  pennants(A,-6,3,1,3)
  pennants(A,6,-4.4,14,-4.4)
  for(const o of objects)fixture(A,o)
  return A.finish()
}

// Original town landmarks for the eight hosted Pixel Plays.
function grounds(A){
  A.id=201
  A.box(-25,-1.74,.02,3.2,5,.045,0xc9985f)
  for(const k of [-1,1])A.box(-25+k*1.65,-1.74,.03,.095,5,.19,timber)
  for(let i=0;i<6;i++)A.tuft(-25.6+A.r()*1.2,-2.6+A.r()*2,.19,.135,i%2?red:iron,.03)
  A.id=202
  A.box(-2.82,13,.95,.48,1.85,.41,stone)
  A.box(-3.35,13,1.35,1.8,.79,.14,0xbc8d52)
  A.id=203
  const x=5,y=-25
  A.box(x,y,9.12,4.3,2.42,.61,stone)
  for(const k of [-1,1])A.box(x+k*1.94,y,9.73,.09,.096,1.82,timber)
  A.line([3,y,11.46],[7,y,11.46],deep)
  for(let j=0;j<5;j++)A.box(3.51+j*.73,y,10.52,.53,.071,.93,[red,cream,blue,cream,brass][j])
  A.id=204
  A.box(9,-30,.02,8.66,4.78,.04,0xc46a42)
  for(const k of [-1,1]){
    A.box(9+k*3.87,-30,.066,.098,4.26,.014,cream)
    A.box(9,-30+k*2.09,.066,7.8,.095,.014,cream)
    A.box(9+k*2.3,-30,.066,.09,3.62,.014,cream)
    A.box(9,-30+k*2.03,0,.11,.11,1.35,iron)
  }
  A.box(9,-30,.067,4.62,.08,.014,cream)
  for(let j=-10;j<=10;j++)A.box(9,-30+j*.19,.063,.046,.043,1.15,iron)
  for(let j=0;j<5;j++)A.box(9,-30,.17+j*.24,.056,4.02,.061,j===4?cream:iron)
  A.id=205
  for(let i=-19;i<=19;i++){
    const u=i*.156,v=Math.max(Math.abs(u)-.86,0)
    const z=2.5-Math.sqrt(2.45**2-v*v)
    A.box(-5+u,31,.02,.166,3.46,z,timber)
    A.box(-5+u,31,z,.163,3.44,.093,0xca9460)
  }
  for(const k of [-1,1])A.box(-5+k*2.98,31,1.29,.15,3.68,.17,iron)
  A.id=206
  A.round(14,30,.04,3.45,.037,0xe6ca91,12)
  for(const k of [-1,1]){
    A.tuft(14+k*1.7,30,.28,.31,k>0?blue:red,.04)
    A.line([14+k*1.7,30,.29],[14+k*1.19,30,.19],timber,3)
  }
  A.id=207
  A.box(-12.1,-17.5,.02,6.51,1.93,.054,0xcdad7b)
  for(const k of [-1,1]){
    for(let j=-1;j<=1;j++)A.box(-12.1+k*2.88,-17.5+.17*j,.04,.07,.072,.77,cream)
    A.box(-12.1+k*2.88,-17.5,.82,.1,.52,.074,cream)
  }
  A.id=208
  A.round(-4,-30,.032,3.03,.038,0xd5e3eb,11)
  for(let k=0;k<23;k++)A.tuft(-4+A.r()*4-2,-30+(k%2?1:-1)*1.6,.35,.48,0xeaf4f4,.29)
  A.tuft(-5,-30,.54,.69,0xf3f8fa,.17);A.tuft(-5,-30,1.33,.47,cream,.13)
  A.box(-5,-30,1.75,.72,.69,.37,red)
  A.id=0
}
function sails(A){
  const p=(a,r,s)=>[-19+Math.cos(a)*r-Math.sin(a)*s,-15.42,5.15+Math.sin(a)*r+Math.cos(a)*s]
  A.id=2
  for(let j=0;j<4;j++){
    const a=.63+Math.PI*.5*j
    A.quad(p(a,.95,0),p(a,4.61,0),p(a,4.61,.77),p(a,.95,.48),0xffefce)
    for(let k=0;k<8;k++)A.line(p(a,1+k*.5,0),p(a,1+k*.5,.52+k*.035),0xb6945d)
    A.line(p(a,0,0),p(a,4.8,0),deep,3)
  }
  A.tuft(-19,-15.36,5.15,.36,timber,.02)
  A.id=0
}
