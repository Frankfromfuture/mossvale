// Paths in the actor's own forward, sideways and up axes. A single normalized
// clock drives the large view, the street figure and the final transaction.
import {smooth} from './motion.js'
const {sin,cos,PI}=Math
const ramp=(x,a,b)=>smooth(Math.max(0,Math.min(1,(x-a)/(b-a))))
const swing=x=>.5-.5*cos(2*PI*x)
const pine=0x318479,gold=0xffc447,cream=0xffe9ae,leather=0x884732,wood=0xb87540,steel=0x65778b

export const craftMotion=k=>({flour:'grind',compost:'compost',bread:'knead',pie:'knead',
  bar:'forge',cloth:'sew',toy:'make',juice:'grind'})[k]||'cook'

export function taskPose({motion,u,cycles}){
  const weight=ramp(u,0,.17)*(1-ramp(u,.83,1))
  const beat=sin(u*cycles*2*PI),stroke=swing(u*cycles)
  const a={kind:'manual',motion,u,weight,beat,stroke,dip:0,lean:.09,nod:.042,sway:.039*beat}
  switch(motion){
    case 'sow':case 'pick':case 'spread':case 'pet':
      a.dip=.51+.12*stroke;a.lean=.56+.11*stroke;a.nod=.13;break
    case 'strike':case 'saw':case 'dig':
      a.dip=.13+.21*stroke;a.lean=.07+.29*stroke;break
    case 'water':
      a.lean=.29+.06*beat;a.dip=.21;break
    case 'mix':case 'knead':case 'sew':
      a.dip=.09+.09*stroke;a.lean=.22+.09*stroke;break
    case 'pack':a.lean=.09+.16*u;a.nod=.1;break
    case 'trade':case 'give':case 'receive':
      a.lean=.21*stroke;a.nod=.08*stroke;break
    case 'rest':a.dip=.24;a.nod=.14;break
  }
  for(const key of ['dip','lean','nod','sway'])a[key]*=weight
  return a
}

export function taskHands(a,{right:r,left:l,chest,sh,dot,line}){
  const {u,motion,weight:w,stroke:d,beat:b}=a
  const put=(hand,x,y,h)=>{
    hand[0]+=(chest+x-hand[0])*w
    hand[1]+=(y-hand[1])*w
    hand[2]+=(sh+h-hand[2])*w
  }
  const bead=([x,y,z],i,j,h,size,c)=>dot(x+i,y+j,z+h,size*w,c)
  const bar=([x,y,z],i,j,h,I,J,H,size,c)=>line([x+i,y+j,z+h],[x+I,y+J,z+H],size*w,c)
  const object=(p,size=.15)=>{
    bead(p,.09,0,.11,size,0xe75330);bead(p,.13,-.05,.25,.068,0x609734)
  }
  const soil=()=>{
    for(let i=-2;i<=2;i++)dot(.98+.08*cos(i*3),i*.17,.024,.16*w,i%2?0x8c4a2d:0xb26538)
  }
  if(w<.04)return
  switch(motion){
    case 'pack':{
      const take=ramp(u,.05,.48),open=ramp(u,.42,.81)
      put(l,-.26+.86*take,.51-.22*take,-.59+.18*take)
      const bag=[l[0]+.04,l[1]-.27,l[2]-.09]
      put(r,.24+.43*take,-.37+.21*take,-.48+.19*take+.4*open-.23*ramp(u,.8,.96))
      bar(bag,0,-.21,0,0,.21,0,.246,leather)
      bar(bag,.14,-.19,-.03,.14,.19,-.03,.14,wood)
      bar(bag,0,-.21,.18,0,.21,.18,.111,0x492c2b)
      const f=.16-.29*open,h=.22+.32*open
      bar(bag,f,-.2,h,f,.2,h,.126,0xe29b44)
      for(const s of [-1,1])bar(bag,-.12,.2*s,.12,f,.2*s,h,.065,leather)
      bead(bag,f+.114,0,h-.04,.066,gold)
      if(open>.58)bead(bag,.04,.04,.24,.09,cream)
      break
    }
    case 'trade':case 'give':case 'receive':case 'pay':{
      const give=motion==='trade'||motion==='give'
      const reach=swing(ramp(u,.08,.89))
      put(r,.31+.61*reach,-.32+.16*reach,-.54+.31*reach)
      put(l,.36+.47*swing(ramp(u,.36,.96)),.28,-.48+.21*d)
      if(give?u<.54:u>=.54){
        // A tied parcel passes out of the hand before the coins come back.
        const parcel=[r[0]+.11,r[1],r[2]+.14]
        bar(parcel,0,-.1,0,0,.1,0,.18,wood)
        bar(parcel,0,0,-.16,0,0,.18,.13,cream)
        bar(parcel,.16,0,-.13,.16,0,.12,.036,leather)
        bead(parcel,0,0,.2,.071,leather)
      }
      if(motion==='trade'&&u>.53||motion==='pay'&&u<.54){
        const arc=ramp(u,.53,.82)
        for(let i=0;i<2;i++)bead(l,.08+.34*(1-arc),0,.1+.092*i+.23*sin(PI*arc),.093,gold)
      }
      break
    }
    case 'sow':case 'spread':case 'pick':case 'pet':{
      const slide=ramp(u,.28,.7),reach=swing(ramp(u,.05,.82))
      put(l,.21,.38,-.53+.11*b)
      put(r,.31+.26*reach,-.48+.73*slide,-.69-.31*d)
      if(motion==='pet'){
        bead(r,.035,0,-.13,.16,cream);break
      }
      soil()
      if(motion==='pick'){
        if(u<.46)dot(1,-.12,.28,.18*w,0x699a39)
        else object(r)
        bar(l,0,-.1,-.15,0,.16,-.15,.18,wood)
      }else{
        bar(l,0,-.1,.05,0,.09,.05,.15,cream)
        bead(l,.128,0,.07,.066,0x86ad40)
        if(motion==='sow'&&u<.34){
          bar(r,-.06,0,.15,.08,0,-.34,.042,wood)
          bar(r,.08,-.1,-.36,.08,.1,-.36,.065,steel)
        }
        for(let i=0;i<6;i++){
          const drop=ramp(u,.3+i*.048,.53+i*.048)
          if(drop>0&&drop<1)dot(r[0]+.12*drop,r[1]+(i-2)*.05,(1-drop)*r[2]+.1,.05,motion==='sow'?gold:leather)
        }
        if(u>.71)for(let i=-1;i<=1;i++)dot(1.05,i*.17,.14,.14*ramp(u,.71,.88)*w,wood)
      }
      break
    }
    case 'water':{
      const tilt=ramp(u,.14,.36)*(1-ramp(u,.72,.9))
      put(r,.39,-.26,-.47+.18*tilt);put(l,.62,.09,-.55)
      const can=[r[0]+.06,r[1]+.14,r[2]-.24]
      bar(can,0,0,-.11,0,0,.07,.233,pine)
      bar(can,.15,0,-.1,.69,0,.2-.36*tilt,.065,0x42a9a2)
      bead(can,.68,0,.2-.36*tilt,.106,steel)
      bar(can,-.12,0,.23,.06,0,.27,.055,cream)
      if(tilt>.25)for(let i=0;i<11;i++){
        const q=(u*5+i/11)%1
        dot(can[0]+.7+.36*q,can[1]+sin(7*i)*q*.22,(can[2]+.2-.36*tilt)*(1-q*q),.04,0x54c6ff)
      }
      soil();break
    }
    case 'strike':case 'dig':case 'saw':{
      const saw=motion==='saw',dig=motion==='dig'
      put(r,saw?.41+.27*b:.46+.17*d,-.24,saw?-.59:.23-.81*d)
      put(l,.51,.29,-.68)
      const y=r[1],x=r[0]+.12+.26*d,z=r[2]+.41-.62*d
      if(saw){
        bar(r,.06,0,0,.78,0,-.13,.083,steel)
        for(let i=1;i<6;i++)bead(r,i*.12,0,-.08-i*.022,.05,cream)
      }else{
        line(r,[x,y,z],.052*w,wood)
        line([x,y-.17,z],[x,y+.17,z],.1*w,steel)
        if(dig)bar([x,y,z],0,.17,0,.035,.26,-.17,.062,steel)
      }
      const bench=[chest+.77,0,sh-.94]
      bar(bench,0,-.44,0,0,.4,0,.16,dig?steel:wood)
      if(d>.7)for(let i=0;i<4;i++)bead(bench,.09*i,-.26+.09*sin(i),.19+.35*(1-d),.04,gold)
      break
    }
    case 'mix':case 'knead':case 'sew':{
      const bowl=[chest+.64,0,sh-.72]
      put(l,.56,.28,-.59+.08*b)
      if(motion==='mix'){
        put(r,.6+.17*b,-.15+.24*d,-.25+.07*b)
        bead(bowl,0,0,-.07,.3,pine)
        bar(bowl,0,-.17,.11,0,.17,.11,.14,cream)
        bar(r,-.03,0,.21,.02,0,-.39,.046,wood)
        for(let i=0;i<3;i++){
          const q=(u*3+i/3)%1
          bead(bowl,.25+.058*sin(8*q),.18-i*.09,.21+.67*q,.069*(1-q),cream)
        }
      }else if(motion==='sew'){
        put(r,.48,-.26-.22*d,-.58+.43*d)
        bar(l,0,0,0,0,-.45,-.05,.114,0x70a5cd)
        line(r,[l[0],-.05,l[2]+.03],.024*w,cream)
      }else{
        put(r,.5+.18*d,-.2,-.44-.19*d)
        bar(bowl,.04,-.28,0,.04,.28,0,.157,cream)
        bar(r,0,-.12,-.055,0,.44,-.055,.072,wood)
      }
      break
    }
    case 'eat':
      put(r,.54-.21*d,-.21+.14*d,-.58+.88*d)
      put(l,.39,.27,-.52+.4*d);object(r,.18-.052*ramp(u,.48,.62));break
    case 'dress':
      put(r,.23,-.28+.27*d,.05-.52*d);put(l,.22,.31-.19*d,-.5+.51*d);break
    case 'rest':case 'talk':case 'reach':
      put(l,.34,.38,-.61+.19*d)
      put(r,.23+.48*d,-.33-.16*b,motion==='rest'?.25*d:-.44+.49*d);break
    default:{
      const book=[chest+.59,0,sh-.34+.06*b]
      put(l,.54,.32,-.31);put(r,.56,-.3+.4*d,-.34+.16*d)
      for(const side of [-1,1]){
        bar(book,0,.05*side,0,0,.32*side,.1,.115,leather)
        bar(book,-.03,.05*side,.06,-.03,.32*side,.16,.1,cream)
      }
      bar(book,0,0,.06,-.09*d,.24*cos(PI*u),.15+.21*d,.058,0xfffbdb)
    }
  }
}
