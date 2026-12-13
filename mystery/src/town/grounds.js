import {fields,rampHeight} from './world.js'
import {brass,iron,cream,deep,stone,timber,tint} from './raster.js'

const red=0xc3462e,teal=0x367c78,snow=0xeaf7fb
const dot=(x,y,z,r,a)=>[x+r*Math.cos(a),y+r*Math.sin(a),z]
function parasol(A,x,y,c){
  A.box(x,y,0,.085,.085,2.83,timber)
  for(let j=0;j<12;j++)A.tri([x,y,3.05],dot(x,y,2.37,1.72,j*Math.PI/6),dot(x,y,2.37,1.72,(j+1)*Math.PI/6),j%2?cream:c)
  A.tuft(x,y,3.1,.11,brass,0)
}
function palm(A,x,y,h){
  const tip=[x-.3,y,h]
  for(let i=0;i<19;i++){
    const k=i/19
    A.round(x-.3*k,y,k*h,.24-k*.13,h/19+.05,i%3?0x9f7140:timber,7)
  }
  for(let i=0;i<11;i++){
    const a=i*.571,d=2.34+A.r()*.87,mid=dot(tip[0],y,h+.29,d*.52,a)
    const end=dot(tip[0],y,h-1.26*A.r(),d,a)
    for(const s of [-1,1]){
      const side=dot(mid[0],mid[1],h-.02,.39,a+s*Math.PI/2)
      const c=tint(i%2?0x478447:0x567d2e,s===1?1.24:.82)
      A.tri(tip,mid,side,c);A.tri(mid,end,side,c)
    }
  }
}
function bench(A,x,y){
  for(let j=0;j<3;j++)A.box(x,y-j*.5,0,3.5,.52,.46+j*.36,tint(0x956238,1+j*.12))
}
function snowPine(A,x,y){
  A.box(x,y,0,.3,.3,3.4,timber)
  for(let i=0;i<4;i++){
    const r=1.7-.3*i
    A.round(x,y,i*.93+.4,r,1.73,0x37534c,9,.09)
    A.round(x,y,i*.93+.78,r*.84,1.55,snow,9,.045)
  }
}
function lawn(A,x,y){
  A.box(x,y,0,5.9,11.6,.09,0xcc9865)
  for(let j=-1;j<=1;j++)A.box(x+1.86*j,y,.1,1.76,11.2,.015,0xdebb84)
  for(const k of [-1,1]){
    A.box(x+k*2.92,y,0,.19,11.75,.26,timber)
    A.box(x,y+k*5.69,0,5.94,.16,.22,timber)
    A.box(x,y+k*3.49,.13,5.7,.075,.012,cream)
  }
  for(let j=0;j<5;j++)A.tuft(x-2.4+A.r()*1.1,y-1.4+A.r()*2,.27,.18,j%2?teal:red,.04)
  A.tuft(x,y-3.9,.24,.13,cream,0)
  bench(A,x-1.1,y-6.42);parasol(A,x-2.4,y-7.1,teal)
  for(let j=0;j<3;j++)A.round(x+3.38,y-3+j*.71,0,.32,.58,0x9c744b,8)
}
function oldBridge(A,x,y){
  // A stone diving platform on the western face, and quays for spectators.
  A.box(x-2.36,y,2.24,2.13,1.34,.44,stone)
  A.box(x-2.68,y,2.68,2.34,.96,.11,0xbb8050)
  for(const k of [-1,1]){
    const u=x+2.52*k,v=y+4.74*k
    A.round(u,v,-1.12,.94,4.49,0xb2a68d,8)
    A.round(u,v,3.32,1.16,.31,stone,8)
    A.round(u,v,3.61,1.32,1.7,0x486662,8,.07)
    for(let i=0;i<3;i++)A.box(u+(i-1)*.46,v+.84,1.75,.21,.1,.72,deep)
  }
  for(let j=0;j<7;j++)A.box(x+2.8+j*.45,y+4.42,.03,.44,1.05,.08,0xb7a689)
  for(let j=0;j<18;j++){
    const a=j*Math.PI/9
    A.tuft(x-5+Math.cos(a)*1.24,y+Math.sin(a)*1.24,-1.02,.12,j%2?cream:red,.1)
  }
}
function terrace(A,x,y){
  A.box(x,y,9.17,6.32,5.73,.58,0xdac2a8)
  for(let i=-5;i<=5;i++)A.box(x+i*.54,y,9.753,.52,5.21,.03,i%2?0xb99674:0xd0a77d)
  for(const s of [-1,1]){
    A.box(x+s*3,y,9.74,.2,5.72,.66,0xe8ccae)
    A.box(x,y+2.72*s,9.74,6.19,.18,.46,0xe8ccae)
    A.box(x+s*2.35,y-.91,9.76,.14,.14,2.41,timber)
    A.round(x+s*2.51,y+2.13,9.75,.42,.67,red,7)
    A.tuft(x+s*2.51,y+2.13,10.64,.6,0x5a8232)
  }
  A.line([x-2.35,y-.91,12],[x+2.35,y-.91,12],deep)
  A.round(x+1.54,y+1.24,9.79,.48,.57,0xae783b,10,.58)
  A.round(x+1.54,y+1.24,10.36,.48,.015,timber,10)
}
function clay(A,x,y){
  A.box(x,y,0,14.7,8.46,.052,0x9b5135)
  A.box(x,y,.053,14,8,.031,0xca6741)
  for(let j=0;j<110;j++){
    A.box(x+A.r()*13.5-6.75,y+A.r()*7.7-3.85,.085,.12+A.r()*.29,.05,.001,tint(0xca6741,.88+A.r()*.3))
  }
  for(const k of [-1,1]){
    for(const u of [3.12,6.16])A.box(x+u*k,y,.09,.081,u===3.12?5.42:6.69,.02,cream)
    for(const v of [2.68,3.35])A.box(x,y+k*v,.09,12.39,.072,.02,cream)
    A.box(x,y+k*3.86,0,.12,.12,1.51,iron)
    A.box(x+k*6.98,y,.07,.09,7.92,.23,0x477461)
    for(let j=-3;j<=3;j++)A.box(x+k*6.98,y+j*1.28,.07,.08,.08,1.48,iron)
    A.line([x+k*6.98,y-3.88,1.4],[x+k*6.98,y+3.88,1.4],iron)
  }
  A.box(x,y,.09,6.28,.094,.022,cream)
  for(let j=-21;j<=21;j++)A.box(x,y+j*.179,.09,.038,.031,1.12,iron)
  for(let j=0;j<7;j++)A.box(x,y,.16+j*.177,.053,7.74,.064,j===6?cream:iron)
  bench(A,x-2.3,y-4.37);bench(A,x+1.9,y-4.37)
  parasol(A,x+4.91,y-4.47,0x336d70)
}
function ramp(A,x,y){
  for(let i=-30;i<=30;i++){
    const u=i*.174,z=rampHeight(x+u,y)
    A.box(x+u,y,0,.18,5.6,z+.12,timber)
    A.box(x+u,y,z+.12,.174,5.63,.079,i%3?0xc28c56:0xd39b61)
  }
  for(const k of [-1,1]){
    const u=x+5.36*k
    A.box(u,y,0,.8,5.67,2.43,timber)
    A.box(u,y,2.43,.84,5.67,.1,iron)
    for(let i=-2;i<=2;i++)A.box(u+.29*k,y+1.36*i,2.43,.12,.11,.92,iron)
    A.box(u+.29*k,y,3.32,.11,5.53,.1,iron)
    palm(A,x+5.62*k,y-3.48,4.5)
  }
  for(let j=-1;j<=1;j++)A.box(x+j*.4,y,.21,.31,5.6,.019,j===0?cream:teal)
}
function beach(A,x,y){
  for(let j=0;j<44;j++){
    const h=j*.18-3.89
    A.box(x,y+h,0,12.9-h*h*.16+A.r()*.47,.183,.12,tint(0xe1c488,.93+.09*A.r()))
  }
  for(const i of [-1,1]){
    palm(A,x+i*5.45,y-3.39,i<0?5.64:4.69)
    A.box(x+4.09*i,y,.13,.087,5.68,.031,cream)
    A.box(x,y+2.83*i,.13,8.29,.08,.031,cream)
    A.box(x+2.7*i,y-3.29,.15,2,.79,.037,i===1?red:teal)
  }
  parasol(A,x+.6,y-3.33,red)
  for(let i=0;i<7;i++)A.box(x-1.44+i*.46,y+3.51,.11,.39,.48,.1,0xb48653)
}
function wicket(A,x,y){
  A.box(x,y,0,12.82,5.51,.075,0xb99767)
  A.box(x,y,.08,11.23,2.08,.016,0xdcc08c)
  for(const k of [-1,1]){
    for(let j=-1;j<=1;j++)A.box(x+k*4.73,y+.21*j,.087,.086,.076,.93,cream)
    A.box(x+k*4.73,y,1,.11,.52,.08,brass)
    A.box(x+k*4.19,y,.1,.08,2.39,.012,cream)
  }
  for(let j=-6;j<=6;j++)A.box(x+j,y-2.91,0,.97,.32,1+.14*A.r(),j%2?0xae7051:0xc08360)
  A.line([x-5.9,y-2.91,3.92],[x+5.9,y-2.91,3.92],deep)
  for(let k of [-1,1])A.box(x+5.9*k,y-2.91,0,.14,.14,4.1,timber)
  for(let j=-6;j<=6;j++){
    const c=[red,teal,brass,cream][(j+6)%4]
    A.tri([x+.84*j-.31,y-2.91,3.92],[x+.84*j+.31,y-2.91,3.92],[x+.84*j,y-2.91,3.26],c)
  }
}
function snowPark(A,x,y){
  A.box(x,y,0,12.21,8.43,.135,0xd3e3ee)
  for(const k of [-1,1]){
    snowPine(A,x+5.56*k,y-3.63)
    for(let j=-6;j<=6;j++){
      A.tuft(x+j*.93,y+k*4.25,.25,.46+A.r()*.35,snow,.71)
      if(Math.abs(j)<3)A.tuft(x+j*.62+k*1.49,y+k*1.55,.42,.49,snow,.54)
    }
  }
  for(let i=0;i<3;i++){
    const u=x+(i-1)*3.95,v=y-2.35
    A.tuft(u,v,.65,.77,snow,.17)
    A.tuft(u,v,1.58,.58,cream,.12)
    A.round(u,v,1.19,.63,.16,[red,teal,brass][i])
    A.box(u,v,2.05,.8,.75,.43,iron)
    A.box(u,v+.54,1.6,.13,.39,.13,red)
  }
}
export function grounds(A){
  const draw=[lawn,oldBridge,terrace,clay,ramp,beach,wicket,snowPark]
  for(const field of fields){
    A.id=201+field.i
    draw[field.i](A,field.x,field.y)
  }
  A.id=0
}
