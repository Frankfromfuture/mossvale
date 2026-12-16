import {dressing} from './placement.js'
import {onAvenue} from './avenues.js'
import {parkShift} from './survey.js'
import {cream,deep,timber,brass,tint} from './raster.js'
import {deckHeight,pond,parkRadius,gardenWalk,street,edge,bank,onField} from './world.js'

const red=0xc4482f,green=0x396a4f,blue=0x32798b
function deck(A){
  const y=-5.55
  for(let j=0;j<26;j++){
    const x=-50.18-parkShift+j*.26,u=x+.26,z=deckHeight(x),v=deckHeight(u)
    A.quad([x,y-.9,z],[u,y-.9,v],[u,y+.9,v],[x,y+.9,z],tint(0xd69557,.94+.17*A.r()))
    A.line([x,y-.9,z],[x,y+.9,z],0x915038)
    for(const s of [-1,1]){
      const a=y+s*.88
      A.line([x,a,z-.044],[u,a,v-.044],0x783129,3)
      A.line([x,a,z+.74],[u,a,v+.74],red,3,true)
      A.line([x,a,z+.78],[u,a,v+.78],0xfca459)
      if(j%3===1){
        A.box(x,a,-.13,.12,.14,z+.94,red)
        A.round(x,a,z+.79,.118,.12,brass,6,.04)
      }
    }
  }
}
function pergola(A){
  const x=-45.15-parkShift,y=-13.16
  for(let s of [-1,1]){
    for(let j=-1;j<=1;j++){
      A.box(x+2.6*j,y+s*.87,0,.15,.15,2.26,timber)
      A.box(x+2.6*j,y+s*.87,0,.33,.33,.39,0xa8987d)
    }
    A.box(x,y+s*.87,2.19,5.82,.17,.22,0x8e5434)
  }
  for(let j=0;j<11;j++){
    const u=x-2.76+j*.55
    A.box(u,y,2.38,.14,2.42,.16,0xab7141)
    for(let k=0;k<5;k++){
      const v=y-1.02+k*.51
      if(A.r()<.26)continue
      A.tuft(u,v,2.57,.32+A.r()*.12,A.pick([0x567539,0x6e932f,0x8ca246]))
      if(k===4||k===0)A.tuft(u,v,2.19,.135,A.pick([0x9667a6,0xe5b5e3,0xbc97ce]),1.07,2.6)
    }
  }
}
function lilies(A){
  for(let i=0;i<85;i++){
    const a=i*2.399,r=.84+.27*A.r()
    const x=-46.83-parkShift+Math.cos(a)*r*2.62,y=-5.62+Math.sin(a)*r*4.09
    if(Math.abs(y+5.55)<1.15)continue
    const d=pond(x,y)
    if(d<-.04){
      const size=.14+A.r()*.23
      A.round(x,y,-.063,size,.041,A.pick([0x5e9c52,0x449069,0x7db144]),9)
      if(i%3===0){
        for(let j=0;j<5;j++)A.tuft(x+Math.cos(j*1.26)*.09,y+Math.sin(j*1.26)*.09,.062,.078,0xffc0be,.15)
        A.tuft(x,y,.115,.06,cream,0)
      }
    }else if(x< -45-parkShift){
      A.tuft(x,y,.025,.11+.22*A.r(),A.pick([0xb9aa88,0x88877a,0x737968]),.15,.69)
      for(let j=0;j<4;j++){
        const h=.3+A.r()*.67,u=x+A.r()*.43-.23
        A.line([x,y,.01],[u,y,h],j%2?green:0x718233,2)
        if(j===3)A.line([u,y,h],[u,y,h+.24],0x954d24,2)
      }
    }
  }
}
// The flower border skips both the gravel trail and the old bowls court.
export function parkArt(A){
  deck(A);dressing(A,'花架',-45.15-parkShift,-13.16,5.82,2.42,pergola);lilies(A)
  for(let j=0;j<890;j++){
    const x=-51.6-parkShift+A.r()*16,y=-16.9+A.r()*27
    if(onAvenue(x,y,.46)||parkRadius(x,y)>1.015||pond(x,y)<.13||onField(x,y,.1)||gardenWalk(x,y)<.21||bank(x,y)<.51||edge(x,y)<.4)continue
    const rim=parkRadius(x,y)>.93
    A.tuft(x,y,.12,rim?.31:.15,A.pick([0x478040,0x799537,0x87a543]),1,.78)
    if(j%3)A.tuft(x+.04,y,.26+(rim?.17:0),.083+.052*A.r(),A.pick([cream,0xffb840,0xff7856,0xb49add]),.46)
  }
  // Iron storm grates let the kerb read even at the medium zoom.
  for(const [x,y] of [[-31,3.3],[-19,7.7],[-10,3.3],[10,7.7],[16,3.3],[27,7.7],[-18,-4],[11,-7],[18,32],[1,32]]){
    if(street(x,y)>0)continue
    A.box(x,y,0,.9,.43,.015,0x746c56)
    for(let j=-2;j<=2;j++)A.box(x+j*.15,y,.02,.068,.29,.012,deep)
  }
}

export function parkObject(A,{kind,x,y}){
  if(kind==='park'){
    for(const s of [-1,1])A.box(x+s*.79,y,0,.15,.18,2.04,timber)
    A.box(x,y,.81,2.07,.19,1.21,green)
    A.box(x,y,1.98,2.36,.35,.15,brass)
    for(let j=-1;j<=1;j++){
      const u=x+j*.49
      A.box(u,y+.11,1.09,.09,.06,.31,cream)
      A.tri([u-.25,y+.15,1.31],[u+.25,y+.15,1.31],[u,y+.15,j?1.71:1.89],cream)
    }
  }else if(kind==='picnic'){
    for(let j=-3;j<=3;j++)for(let i=-2;i<=2;i++)A.box(x+j*.41,y+i*.41,.014,.415,.415,.02,(i+j)%2?cream:red)
    A.box(x-.4,y-.33,.052,.93,.59,.48,0xad7133)
    A.box(x-.4,y-.33,.52,1,.69,.073,brass)
    for(let j=0;j<9;j++){
      const a=j*.3927,u=x-.4,y0=y-.31
      A.line([u+.35*Math.cos(a),y0,.55+.36*Math.sin(a)],[u+.35*Math.cos(a+.393),y0,.55+.36*Math.sin(a+.393)],timber,2)
    }
    A.round(x+.63,y+.35,.06,.42,.064,cream)
    for(let j=0;j<3;j++)A.tuft(x+.48+j*.15,y+.36,.22,.135,j?red:0x92ba3e,.13)
    A.round(x+.88,y-.43,.05,.14,.53,blue)
    A.round(x+.88,y-.43,.58,.155,.14,cream)
  }else if(kind==='duck'){
    A.box(x,y,0,.13,.13,1.05,timber)
    A.box(x,y,.91,.93,.71,.18,0xa86137)
    for(let j=0;j<10;j++)A.tuft(x+.7*A.r()-.35,y+.57*A.r()-.28,1.12,.084,j%3?brass:cream,0)
  }else{
    A.box(x,y,.01,.96,.53,.48,timber)
    for(const j of [-1,0,1]){
      const u=x+j*.27,v=y+j*.21,h=j===0?2.21:1.56
      A.line([u,y,.32],[u+j*.41,v,h],timber,2)
      const m=u+j*.41
      for(const s of [-1,1])A.tri([m,v,h+.55],[m+s*.46,v,h+.1],[m,v,h-.64],s===1?cream:[blue,red,0xf3aa35][j+1])
    }
  }
}
