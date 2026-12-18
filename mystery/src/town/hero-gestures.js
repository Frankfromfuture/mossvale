import {tint} from './pack-kit.js'
// Paths in the actor's own forward, sideways and up axes. A single normalized
// clock drives the large view, the street figure and the final transaction.
import {workHands} from './work-gestures.js'
import {smooth} from './motion.js'
const {sin,cos,PI}=Math
const ramp=(x,a,b)=>smooth(Math.max(0,Math.min(1,(x-a)/(b-a))))
const swing=x=>.5-.5*cos(2*PI*x)
const pine=0x318479,gold=0xffc447,cream=0xffe9ae,leather=0x884732,wood=0xb87540,steel=0x65778b

export const craftMotion=k=>({flour:'grind',compost:'compost',bread:'knead',pie:'knead',
  bar:'forge',cloth:'sew',toy:'make',juice:'grind'})[k]||'cook'

export function taskPose(task){
  const {motion,u,cycles,variation=0,side=1,strength=1,timing=0,reply}=task
  const social=motion==='greet'||motion==='talk'||motion==='invite'
  const t=social&&reply?Math.max(0,(u-.18)/.82):u
  const ease=task.routine?.115:.19
  const weight=ramp(t,0,ease)*(1-ramp(t,task.routine?.87:.8,1))
  // Accelerate into the stroke, settle for a moment and release. Vary the
  // whole path, not individual samples, so a slow frame cannot move a grip.
  const phase=cycles*(t+timing*t*(1-t))
  const angle=phase*2*PI,accent=variation===2
  const beat=sin(angle),stroke=swing(phase),follow=sin(angle-.58)
  const press=ramp(stroke,.08,accent?.8:.95)
  const a={...task,kind:'manual',weight,beat,stroke,follow,press,accent,phase,
    dip:.04*stroke,lean:.09,nod:.042,sway:.038*follow,roll:.025*beat,twist:-.038*stroke,step:0}
  switch(motion){
    case 'sow':case 'pick':case 'spread':case 'pet':case 'pull':case 'compost':
    case 'sand':case 'hay':case 'crouch':case 'fill':
      a.dip=.5+.16*press;a.lean=.5+.14*stroke;a.nod=.12;a.step=.13;a.twist=-.11*follow;break
    case 'strike':case 'saw':case 'dig':case 'shave':case 'print':case 'plane':case 'caulk':
      a.dip=.1+.21*press;a.lean=.05+.29*press;a.twist=-.108*beat;a.step=.16;break
    case 'water':case 'place':case 'load':case 'logs':case 'boards':case 'sack':
      a.lean=.18+.18*stroke;a.dip=.11+.21*press;a.step=.1;a.twist=-.094*follow;break
    case 'pack':case 'sort':case 'dress':
      a.lean=.09+.11*stroke;a.nod=.09;a.twist=-.105*beat;break
    case 'pay':case 'trade':case 'give':case 'receive':
      a.lean=(.17+Math.max(0,(task.reach||0)-1.2)*.57)*swing(u)
      a.nod=.076*swing(u);a.step=.11;break
    case 'talk':case 'invite':case 'greet':
      a.lean=(reply||variation===1?.24:.09)*stroke
      a.nod=(reply?.125:.069)*stroke;a.twist=.086*beat
      a.mouth=weight>.55&&(reply?t>.6:t<.55);break
    case 'listen':case 'ponder':
      a.lean=.045+.093*stroke;a.nod=.077*press;a.twist=.034*follow;break
    case 'chess':
      a.lean=.07+.31*press;a.dip=.127*stroke;a.nod=.077;a.step=.11;break
    case 'bite':
      a.nod=.096*press;a.mouth=press>.83;a.lean=.047;break
    case 'telescope':
      a.nod=-.075*press;a.lean=.028*press;a.step=.08;break
    case 'shake':case 'drum':case 'ball':
      a.twist=.125*beat;a.roll=.065*follow;a.dip=.097*stroke;a.step=.091;break
    case 'rest':a.dip=.2;a.nod=.095*beat;a.lean=-.1*stroke;break
    case 'overhead':case 'kite':case 'pluck':
      a.nod=-.095;a.lean=-.09*stroke;a.roll=.09*beat;break
    case 'skip':case 'cast':
      a.twist=.2*beat;a.step=.19;a.lean=.22*press;a.dip=.16*stroke;break
    case 'eat':case 'drink':a.nod=(motion==='drink'?-.055:.06)*stroke;a.mouth=press>.8;break
    case 'inspect':case 'reach':case 'lamp':case 'switch':
      a.lean=.18*stroke;a.nod=.066*stroke;break
    default:
      a.dip=.058+.064*press;a.lean=.12+.094*stroke;a.nod=.061+.026*follow
  }
  if(motion==='unpack'){
    const kneel=ramp(u,.13,.66)
    return {...a,weight:ramp(u,0,.1),kneel,dip:.565*kneel,lean:.34*kneel,nod:.1*kneel,
      twist:-.26*sin(PI*ramp(u,.02,.51)),step:0}
  }
  if(accent){a.twist+=.06*follow;a.roll+=.048*beat;a.step+=.062;a.sway+=.049*beat}
  const amount=weight*strength,turn=amount*side
  a.dip*=amount;a.lean*=amount;a.nod*=amount
  a.sway*=turn;a.roll*=turn;a.twist*=turn;a.step*=turn
  return a
}

// Mirror the complete pose including props, particle paths and both hands.
export function taskHands(a,body){
  if(a.side!==-1)return perform(a,body)
  const flip=([x,y,z])=>[x,-y,z]
  const right=flip(body.left),left=flip(body.right)
  perform(a,{...body,right,left,dot:(x,y,z,...args)=>body.dot(x,-y,z,...args),
    line:(p,q,...args)=>body.line(flip(p),flip(q),...args)})
  for(let i=0;i<3;i++){
    body.left[i]=right[i]*(i===1?-1:1)
    body.right[i]=left[i]*(i===1?-1:1)
  }
}

function perform(a,{right:r,left:l,chest,sh,dot,line,height=1}){
  const {u,motion,weight:w,stroke:d,beat:b,follow,accent,press,reply}=a
  // Keep two-handed loads rigid. Shift both grips together, except at a
  // shared handover point where the partner fixes the position.
  const arc=accent&&a.reach==null,carry=a.side===-1&&a.reach==null
  const dx=arc?.069*d:carry?-.052*d:0,dy=arc?.09*follow:carry?.104*d:0
  const dh=arc?.077*b:carry?.065*follow:0
  const put=(hand,x,y,h)=>{
    hand[0]+=(chest+x+dx-hand[0])*w
    hand[1]+=(y+dy-hand[1])*w
    hand[2]+=(sh+h+dh-hand[2])*w
  }
  const bead=([x,y,z],i,j,h,size,c)=>dot(x+i,y+j,z+h,size*w,c)
  const bar=([x,y,z],i,j,h,I,J,H,size,c)=>line([x+i,y+j,z+h],[x+I,y+J,z+H],size*w,c)
  const object=(p,size=.15)=>{
    bead(p,.09,0,.11,size,0xe75330);bead(p,.13,-.05,.25,.068,0x609734)
  }
  const soil=(x=.98)=>{
    for(let i=-2;i<=2;i++)dot(x+.08*cos(i*3),i*.17,.024,.16*w,i%2?0x8c4a2d:0xb26538)
  }
  if(w<.04)return
  switch(motion){
    case 'unpack':{
      const carry=ramp(u,.07,.46),lower=ramp(u,.31,.68),unclip=ramp(u,.46,.63)
      const bag=[-.39+1.29*carry,.04+.42*sin(PI*carry),sh-.53-(sh-.79)*lower]
      const canvas=a.tint?tint(a.tint):pine
      put(l,bag[0]-chest,bag[1]+.192,bag[2]+.21-sh)
      put(r,bag[0]-chest+.14,bag[1]-.17,bag[2]+.2-sh+unclip*.14)
      if(u>.08){
        bar(bag,0,-.16,0,0,.16,0,.233,canvas)
        bar(bag,.16,-.13,0,.16,.13,0,.128,leather)
        bar(bag,0,-.19,.19,0,.19,.19,.102,0x3a2923)
        bar(bag,.14-.3*unclip,-.17,.2+.26*unclip,.14-.3*unclip,.17,.2+.26*unclip,.103,canvas)
        for(const s of [-1,1]){
          bar(bag,.23,s*.126,-.09,.24,s*.126,.22,.036,leather)
          bead(bag,.266,s*.126,.09,.043,gold)
        }
      }
      break
    }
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
    case 'talk':case 'greet':case 'invite':{
      const wave=sin(4*PI*a.phase)
      if(reply&&(motion!=='greet'||accent)){
        put(r,.26,-.12,-.59+.53*d);put(l,.15,.43,-.78+.14*d)
      }else if(motion==='invite'){
        put(r,.68-.43*d,-.47+.32*d,-.24+.31*d)
        put(l,.32+.22*d,.33+.32*d,-.41+.29*d)
      }else if(motion==='greet'){
        if(a.variation===1){
          put(r,.26,-.27+.19*d,-.32+.34*d)
          put(l,.2,.42,-.64+.18*d)
        }else{
          put(r,.38+.18*d,-.48+.19*wave,.04+.48*d)
          put(l,.21,.35,-.66+(accent?.58:.17)*d)
        }
      }else{
        put(r,.31+.34*d,-.36-.17*b,-.45+.62*d)
        put(l,.29+.21*d,.39+.14*follow,-.5+(accent?.66:.32)*d)
      }
      break
    }
    case 'trade':case 'give':case 'receive':case 'pay':{
      const selling=motion==='trade',buying=motion==='pay'
      // The two hands approach opposite sides of one shared point. Only
      // the current owner draws the object. Cash travels in the other lane.
      const pass=(cash,at,outgoing)=>{
        const holder=outgoing!==!!reply,sign=(cash?1:-1)*(reply?-1:1)
        const hand=sign<0?r:l,mid=a.reach??1.04
        const extend=ramp(u,.06,at-.05)*(1-ramp(u,at+.05,.95))
        const gap=cash?.093:.154
        const x=mid-gap,y=sign*.16,z=(a.slide?2.03:cash?1.83:1.64)/height
        put(hand,.3+(x-chest-.3)*extend,sign*.32+(y-sign*.32)*extend,
          -.6+(z-sh+.6)*extend+.11*sin(PI*extend))
        if(holder!==(u<at))return
        const slide=a.slide?(1-ramp(Math.abs(u-at),0,.16))*a.slide:0
        const p=[hand[0]+gap+slide,hand[1],hand[2]+.1/height]
        if(cash){
          for(let i=0;i<2;i++)bead(p,0,0,.088*i,.092,gold)
        }else{
          bar(p,0,-.117,0,0,.117,0,.166,wood)
          bar(p,0,0,-.138,0,0,.143,.119,cream)
          bar(p,-.145,0,.134,.145,0,.134,.031,leather)
          bead(p,0,0,.206,.069,leather)
        }
      }
      pass(false,selling?.4:buying?.6:.5,selling||motion==='give')
      if(selling||buying)pass(true,selling?.63:.37,buying)
      break
    }
    case 'sow':case 'spread':case 'pick':case 'pull':case 'pet':{
      const slide=ramp(u,.28,.7),reach=swing(ramp(u,.05,.82))
      put(l,.21,.38,-.53+.11*b)
      const pulling=motion==='pull',stroke=motion==='pet'
      put(r,.31+.26*reach+(stroke?.16*b:0),stroke?-.18+.22*follow:-.48+.73*slide,
        pulling?-.91+.54*ramp(u,.41,.68):stroke?-.85+.064*d:-.69-.31*d)
      if(stroke)break
      soil()
      if(pulling){
        if(u>.41){
          bar(r,0,0,-.24,.02,0,.12,.059,leather)
          for(const s of [-1,1])bar(r,0,0,.04,0,s*.16,.19,.072,0x758f45)
        }
      }else if(motion==='pick'){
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
      const sweep=.23*follow*tilt
      put(r,.39,-.26+sweep,-.47+.18*tilt);put(l,.62,.09+sweep,-.55)
      const can=[r[0]+.06,r[1]+.14,r[2]-.24]
      bar(can,0,0,-.11,0,0,.07,.233,pine)
      bar(can,.15,0,-.1,.69,0,.2-.36*tilt,.065,0x42a9a2)
      bead(can,.68,0,.2-.36*tilt,.106,steel)
      bar(can,-.12,0,.23,.06,0,.27,.055,cream)
      const landing=1.64,across=sweep-.06
      if(a.planter){
        for(let i=-1;i<=1;i++){
          dot(landing,i*.23,.125,.151*w,wood)
          dot(landing,i*.23,.265,.115*w,0x76ae4a)
        }
      }else soil(landing)
      if(tilt>.25)for(let i=0;i<11;i++){
        const q=(a.phase*3+i/11)%1,spout=can[0]+.68
        dot(spout+(landing-spout)*q,can[1]*(1-q)+(across+.132*sin(7*i))*q,
          (can[2]+.2-.36*tilt)*(1-q*q)+.108*q*q,.04,0x54c6ff)
      }
      if(tilt>.4)for(let i=-1;i<=1;i++)dot(landing,across+.095*i,.17+.078*Math.abs(b),.042*w,0x98dffc)
      break
    }
    case 'strike':case 'dig':case 'saw':{
      const saw=motion==='saw',dig=motion==='dig'
      put(r,saw?.41+.27*b:.45+.16*press,-.24,saw?-.59:.23-.81*press)
      put(l,.51,.29,-.68)
      const y=r[1],x=r[0]+.12+.21*press,z=r[2]+.41-.62*press
      if(saw){
        bar(r,.06,0,0,.78,0,-.13,.083,steel)
        for(let i=1;i<6;i++)bead(r,i*.12,0,-.08-i*.022,.05,cream)
      }else{
        line(r,[x,y,z],.052*w,wood)
        line([x,y-.17,z],[x,y+.17,z],.1*w,steel)
        if(dig)bar([x,y,z],0,.17,0,.035,.26,-.17,.062,steel)
      }
      const bench=[saw?.89:1.24,0,saw?1.16:.91]
      const forge=a.key==='forge'
      if(dig){
        bead(bench,0,0,-.49,.475,steel)
        bead(bench,0,-.22,-.19,.233,0x8894a2)
      }else{
        for(const s of [-1,1])bar(bench,0,.29*s,-.16,0,.36*s,-bench[2]+.06,.093,leather)
        bar(bench,0,-.41,-.21,0,.41,-.21,.12,leather)
      }
      bar(bench,0,-.44,0,0,.4,0,.16,dig||forge?steel:wood)
      if(forge)bar(bench,0,-.32,.15,0,-.14,.15,.066,0xf17e32)
      if(press>.78&&b<0)for(let i=0;i<4;i++)bead(bench,-.09+.08*i,-.26+.15*sin(i),.19-.38*b,.042,saw?cream:gold)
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
        put(r,.5+.18*d,-.2,-.44-.19*d);put(l,.5+.18*d,.24,-.44-.19*d)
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
    case 'drink':{
      const lift=ramp(u,.13,.45)*(1-ramp(u,.67,.94))
      put(r,.54-.18*lift,-.18+.125*lift,-.57+.72*lift)
      put(l,.46-.14*lift,.22,-.64+.74*lift)
      bar(r,.06,0,-.06,.06-.055*lift,0,.123,.123,cream)
      bead(r,.06-.055*lift,0,.165,.084,leather)
      break
    }
    case 'rest':
      put(l,.23,.42+.17*d,-.63+1.22*d);put(r,.24,-.47-.12*d,-.34+1.08*d);break
    case 'inspect':case 'reach':case 'switch':case 'lamp':case 'overhead':case 'crouch':{
      const high=motion==='overhead',low=motion==='crouch',look=motion==='inspect'
      const lever=motion==='switch'||motion==='lamp'
      put(l,.21,.42,-.71+.19*d)
      put(r,look?.38:.3+.47*press,-.26+.18*follow,
        high?.24+.5*d:low?-.65-.37*d:look?.12+.41*d:lever?.19-.38*press:-.48+.39*d)
      break
    }
    case 'kite':case 'cast':{
      const kite=motion==='kite',cast=ramp(u,.22,.72)
      put(l,.48,.21,-.46+.17*d)
      put(r,kite?.38+.26*d:.07+.66*cast,-.23,kite?.22+.21*b:.39-.53*cast)
      if(kite){
        bar(l,0,-.11,0,0,.11,0,.119,wood)
        bar(l,0,-.06,0,0,.06,0,.127,cream)
        line(l,r,.021*w,cream)
        bar(r,0,0,0,1.3,.16,1.72,.017,cream)
      }else{
        const tip=[r[0]+.1+1.61*cast,r[1],r[2]+1.56-1.02*cast]
        line(r,tip,.042*w,wood)
        bar(tip,0,0,0,.96*cast,0,-.52-1.24*cast,.018,cream)
        bead(tip,.96*cast,0,-.52-1.24*cast,.087,0xea5231)
      }
      break
    }
    case 'skip':case 'scatter':{
      const skip=motion==='skip',cat=a.subject==='cat',t=ramp(u,.2,.64)
      put(l,.32,.36,-.42+.14*b)
      put(r,.02+.74*t,-.55+.61*t,cat?-.89:-.48+.32*d)
      if(cat){
        bar(r,0,-.085,0,0,.133,0,.09,0x80bdcf);bead(r,0,-.16,0,.065,steel)
      }else for(let i=0;i<(skip?1:7);i++){
        const q=ramp(u,.43+.026*i,.89+.016*i)
        if(q<1)bead(r,.09+q*(skip?2.8:1.46),.17*(i-2)*q,.07+.35*sin(PI*q)-1.37*q*q,skip?.083:.05,skip?steel:gold)
      }
      break
    }
    case 'camera':{
      put(r,.48,-.21,-.53+.86*press);put(l,.5,.19,-.56+.86*press)
      bar(r,0,0,0,0,.4,0,.148,0x35344a)
      bar(r,.07,.2,0,.23,.2,0,.136,steel)
      bead(r,.285,.2,0,.087,0x84d5f3)
      if(u>.46&&u<.61)bead(r,.17,.057,.154,.09,cream)
      break
    }
    case 'read':case 'map':{
      const map=motion==='map',span=map?.22+.32*press:.32
      const book=[chest+.56,0,sh-.35+.06*b]
      put(l,.54,span,-.31);put(r,.56,-span+(map?0:.4*d),-.34+.16*d)
      for(const s of [-1,1]){
        bar(book,0,.05*s,0,0,span*s,.1,.115,map?pine:leather)
        bar(book,-.03,.05*s,.06,-.03,span*s,.16,.1,cream)
        if(map)bar(book,-.1,.05*s,.118,-.1,span*s,.244,.027,0x68a494)
      }
      if(map)bead(book,-.12,.18,.196,.059,0xe85c32)
      else bar(book,0,0,.06,-.09*d,.24*cos(PI*u),.15+.21*d,.058,0xfffbdb)
      break
    }
    default:workHands(a,{r,l,chest,sh,put,bar,bead,line,dot})
  }
}
