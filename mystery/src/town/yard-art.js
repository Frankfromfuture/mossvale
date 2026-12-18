import {cream,timber,stone,deep,brass,tint} from './raster.js'
import {roof} from './architecture.js'
import {yardStock} from './yard-kit.js'

const oak=0xc08447,grass=0x85a346,leaf=0x416d3b
const roofs={hen:0xb74331,duck:0x237671,goose:0x437999,quail:0xd28928,sheep:0x89474e}
function rail(a,x,y,w,side=false,c=oak){
  for(const h of [.18,.43])a.box(x,y,h,side?.09:w,side?w:.09,.09,c)
  const n=Math.ceil(w/1.45)
  for(let i=0;i<=n;i++){
    const u=(i/n-.5)*w
    a.box(x+(side?0:u),y+(side?u:0),0,.126,.126,.69,tint(c,1.16))
  }
}
function enclosure(a,kind,w,d){
  const x=w/2-.13,y=d/2-.13,big=d>=3,h=big?1.31:.98
  a.box(0,0,.01,w-.12,d-.12,.06,grass)
  rail(a,0,-y,2*x)
  for(const s of [-1,1]){
    rail(a,x*s,0,2*y,true)
    rail(a,(x+.44)*s/2,y,x-.44)
  }
  for(let j=-2;j<=2;j++)a.box(j*.17,y,.13,.13,.12,.44,cream)
  a.line([-.39,y+.06,.17],[.4,y+.06,.61],timber,2)
  const u=-x+1.01,v=-y+(big?.77:.49)
  a.box(u,v,.11,1.54,big?1.16:.78,h-.1,0xedc479)
  for(const s of [-1,1])a.box(u+s*.74,v,.06,.14,big?1.2:.8,h,timber)
  a.box(u,v+(big?.59:.4),.1,.64,.1,h*.69,deep)
  a.box(u,v+(big?.73:.49),.1,.85,.37,.09,oak)
  roof(a,u,v,h,1.96,big?1.51:1,.65,roofs[kind],true)
  if(kind==='duck'||kind==='goose'){
    a.round(x-.87,-.38,.07,.78,.06,stone,10)
    a.round(x-.87,-.38,.13,.69,.04,0x4ba6bb,10)
    for(let j=0;j<3;j++)a.box(x-.7-j*.19,-.5+j*.17,.17,.27,.06,.03,0xb4e6df)
  }
  for(let j=0;j<Math.floor(w-2);j++){
    a.tuft(x-.26-j*.73,-y+.36,.21,.32,j%2?leaf:0xe8b83d,.54)
  }
}
function granary(a,mill){
  const y=-.32,h=mill?3:2.22
  a.round(0,y,0,1.11,h,mill?cream:0xc0663f,12,mill?.7:1.09)
  for(const z of [.12,h-.17])a.round(0,y,z,z>.5&&mill?.82:1.15,.13,timber,12)
  a.round(0,y,h-.05,1.33,1.14,mill?0xae4335:0x326862,12,.1)
  a.round(0,y,h+1,.14,.39,brass,8)
  a.box(0,y+1.03,.02,.68,.15,.94,timber)
  for(const z of [.15,.79])a.box(0,y+1.12,z,.7,.07,.09,oak)
  if(mill){
    for(let j=0;j<4;j++){
      const t=j*Math.PI/2+.56,c=Math.cos(t),s=Math.sin(t)
      const at=(r,b=0)=>[r*c-b*s,1.02,2.75+r*s+b*c]
      a.line(at(0),at(1.94),deep,3)
      a.quad(at(.46),at(1.89),at(1.89,.41),at(.46,.22),0xffdf94)
      for(let n=.58;n<2;n+=.43)a.line(at(n),at(n,.32),timber,1)
    }
    a.round(0,1.03,2.6,.25,.3,brass)
  }
}
function wing(a,x,y){
  a.box(x,y,.01,.84,1.36,.74,oak)
  for(const v of [-.48,.48])a.box(x,y+v,.04,.88,.11,.8,timber)
  a.tuft(x,y,.81,.56,0xf0bb42,.53)
  for(const s of [-1,1])a.box(x,y+s*.61,.2,.08,.09,1.29,timber)
  roof(a,x,y,1.46,.99,1.57,.29,0x4c7771,true)
}
export function yardArt(a,kind,tier){
  const {w,d,animal}=yardStock[kind]
  if(animal)return enclosure(a,kind,w+2*(tier-1),d)
  if(kind==='mill'||kind==='silo')granary(a,kind==='mill')
  if(kind==='fence'){
    rail(a,0,0,1.86,false,cream)
    for(let i=-3;i<=3;i++)a.box(i*.23,0,.03,.14,.11,.55,cream)
  }else if(kind==='flowers'){
    a.box(0,0,.01,1.95,.93,.24,oak)
    for(let j=0;j<8;j++){
      const x=j%4*.43-.65,y=j<4?.18:-.18,z=.48+j%3*.086
      a.tuft(x,y,.36,.32,leaf,.74)
      a.tuft(x,y,z,.185,j%3?cream:0xff9463,.68)
      a.tuft(x,y,z+.1,.095,brass,.68)
    }
  }else if(kind==='paving'){
    for(const y of [-.24,.24])for(const x of [-.24,.24])a.box(x,y,.006,.45,.45,.055,x===y?stone:0xd7ccb4)
  }else if(kind==='cedar'){
    a.round(0,0,0,.16,1.31,timber)
    for(let j=0;j<4;j++)a.round(0,0,.48+j*.57,.98-j*.149,1.28,tint(0x2d6852,1+j*.09),9,.03)
  }
  for(let i=1;i<tier;i++)for(const sign of [-1,1])wing(a,(w/2+i-.5)*sign,0)
}
