// Tools are drawn in wrist coordinates. The same bindings are used for the
// left-handed version, including loose thread, pouring liquid and shavings.
import {residentTools} from './resident-tools.js'
const {sin,cos,PI}=Math
const pine=0x328575,wood=0xb6743e,leather=0x834329,steel=0x65788a,ink=0x36304a
const sky=0x66cce6,cream=0xffedbc,gold=0xf2be4b,leaf=0x74aa42,red=0xda5536
export function workHands(a,body){
  const {r,l,chest,sh,put,bar,bead,line,dot}=body
  const {motion:m,weight:w,phase,beat:b,follow:f,stroke:d,press:p,u}=a
  const plane=[chest+.59,0,sh-.68]
  const link=(from,to,size,c)=>line(from,to,size*w,c)
  const flecks=(origin,c,fall)=>{
    for(let i=0;i<4;i++){
      const q=(phase+i/4)%1
      bead(origin,.11*sin(5*i+q),.12*cos(4*i+q),fall?-.61*q*q:.17+.46*q,.052*(1-q),c)
    }
  }
  switch(m){
    case 'pour':case 'bottle':case 'syrup':{
      const bottle=m==='bottle',pour=m==='pour',liquid=pour?leather:bottle?red:gold
      const tilt=.5-.5*cos(u*PI*2)
      put(l,.55,.16,-.62+.05*f)
      put(r,.55+.06*b,-.33,-.31+.38*tilt)
      bar(l,0,0,-.12,0,0,.055,.154,bottle?pine:cream)
      bar(l,0,0,.05,0,0,.16,bottle?.089:.125,liquid)
      bar(r,0,0,-.13,0,.125*tilt,.09,.191,pour?pine:wood)
      bar(r,0,.09,.04,0,.33,.2-.31*tilt,.058,cream)
      bead(r,0,.12*tilt,.29,.074,leather)
      if(tilt>.31)link([r[0],r[1]+.33,r[2]+.2-.31*tilt],[l[0],l[1],l[2]+.2],.036*tilt,liquid)
      if(!bottle)flecks(l,cream,false)
      break
    }
    case 'wash':case 'polish':case 'grind':case 'shave':{
      const grind=m==='grind',wash=m==='wash',ice=m==='shave'
      put(l,.52,.15,-.57+.048*f)
      put(r,.55+(ice?.24:.108)*b,-.09+.14*d,grind?-.08:-.28-.096*p)
      if(grind){
        bar(l,0,-.31,0,0,0,0,.18,steel)
        bar(l,0,-.27,.15,0,-.046,.15,.097,cream)
        bar(r,0,0,.15,-.11*b,.08-.12*d,-.31-.13*p,.073,wood)
      }else if(ice){
        bar(l,0,-.28,0,0,0,0,.179,sky)
        bar(r,-.16,0,0,.16,0,0,.078,steel)
        flecks(r,cream,true)
      }else{
        bar(l,0,-.13,-.08,0,-.13,.061,.15,wash?pine:0xe7967a)
        if(wash)bar(l,0,-.13,.052,0,-.13,.123,.112,cream)
        bead(r,0,.05,-.064,.107,wash?cream:sky)
        if(wash||d>.75)flecks(r,wash?sky:gold,false)
      }
      break
    }
    case 'fill':case 'compost':case 'fire':case 'sand':{
      put(l,.4,.33,-.72+.12*f)
      put(r,.32+.32*d,-.19-.19*b,-.39-.45*p)
      if(m==='fill'){
        for(const s of [-1,1])bar(r,0,0,0,0,s*.185,-.25,.032,steel)
        bar(r,0,0,-.44,0,0,-.28,.19,pine)
        bead(r,0,0,-.186,.136,sky)
        flecks(r,sky,true)
      }else if(m==='fire'){
        bar(r,0,0,0,.46,0,-.28,.044,wood)
        bar(plane,.23,-.25,-.13,.23,.16,-.13,.104,leather)
        bead(plane,.28,0,0,.136+.035*b,red);flecks(plane,gold,false)
      }else{
        const sand=m==='sand'
        bar(r,-.11,0,.15,.18,0,-.26,.046,wood)
        bar(r,.18,-.079,-.26,.18,.079,-.26,.078,steel)
        for(let i=-1;i<=1;i++)dot(.98,.23*i,.12,.216*w,sand?0xf9cf85:i?leather:leaf)
        if(sand){
          dot(.98,0,.22+.2*u,.222*w,0xffda93)
          if(u>.6){bar([.98,0,.5],0,0,0,0,0,.56,.032,wood);dot(.98,.09,1,.095*w,red)}
        }else flecks(r,leather,true)
      }
      break
    }
    case 'sift':case 'pottery':{
      const sift=m==='sift',shift=sift?.23*b:0
      put(r,.54,shift-.28,-.46+.084*f)
      put(l,.54,shift+.28,-.46-.084*f)
      if(sift){
        link(r,l,.14,leather)
        bar(r,0,.06,.095,0,.51,.095,.084,steel)
        bead(r,0,.25+.13*f,.18,.068,gold);flecks(r,sky,true)
      }else{
        bar(plane,0,0,-.12,0,0,-plane[2]+.1,.135,leather)
        bar(plane,0,-.26,-.05,0,.26,-.05,.105,wood)
        bead(plane,0,0,.17,.236,0xc76639)
        bar(plane,0,0,.23,0,0,.41+.08*d,.13,leather)
        bar(plane,.1,0,.18,.28,0,.37,.06,wood)
        bead(plane,0,0,.54+.08*d,.055,gold)
      }
      break
    }
    case 'logs':case 'boards':case 'load':case 'place':case 'collect':case 'sack':{
      const woodpile=m==='logs'||m==='boards',sack=m==='sack',collect=m==='collect'
      const lift=collect?u:m==='place'||m==='load'?1-u:1-d
      for(const s of [-1,1])put(s<0?r:l,.66-.24*lift,s*.316,-.69+.36*lift)
      const base=[(l[0]+r[0])/2,(l[1]+r[1])/2,r[2]+.017]
      if(woodpile){
        const wide=m==='boards'?.64:.49
        for(let i=0;i<3;i++){
          bar(base,0,-wide,.144*i,0,wide,.144*i,.103,i%2?leather:wood)
          for(const s of [-1,1])bead(base,0,s*wide,.144*i,.092,0xf4c177)
        }
      }else if(sack){
        bead(base,0,0,0,.273,cream);bar(base,0,-.11,.24,0,.11,.24,.067,leather)
        bead(base,0,0,.346,.118,gold)
      }else{
        bar(base,0,-.22,0,0,.22,0,.188,wood)
        for(const s of [-1,1])bar(base,.15,s*.16,-.14,.15,s*.16,.16,.04,leather)
        if(collect)for(let i=-1;i<=1;i++)bead(base,0,i*.16,.22,.102,cream)
        else bar(base,0,-.23,.16,0,.23,.16,.086,cream)
      }
      break
    }
    case 'hay':case 'bundle':case 'net':case 'thread':case 'bind':{
      const hay=m==='bundle'||m==='hay',binding=m==='bind'
      put(l,.49,.31,-.49+.065*f)
      put(r,.52,-.15-.33*p,-.55+.31*d)
      if(hay){
        for(let i=-1;i<=1;i++)bar(l,.066*i,-.71,.055*i,.066*i,.16,.055*i,.093,i?gold:leaf)
        bar(l,0,-.26,-.124,0,-.26,.146,.061,leather)
      }else if(binding){
        bar(l,0,-.54,0,0,0,0,.123,leather)
        bar(l,0,-.5,.067,0,-.04,.067,.096,cream)
      }else{
        bar(l,0,0,-.09,0,0,.13,.097,wood)
        bead(r,0,0,.06,.088,pine)
      }
      link(r,l,.03,cream)
      if(m==='net')for(let i=1;i<=3;i++)bar(l,0,0,-.085*i,0,r[1]-l[1],-.09*i,.028,sky)
      else if(m==='thread')for(let i=1;i<=3;i++)bead(r,0,(l[1]-r[1])*i/4,(l[2]-r[2])*i/4,.053,i%2?gold:sky)
      break
    }
    case 'sort':case 'seeds':case 'sortHerbs':case 'mushrooms':case 'pluck':{
      const pluck=m==='pluck',herb=m==='sortHerbs',seeds=m==='seeds',mushroom=m==='mushrooms'
      put(l,.39,.29,-.52+.06*f)
      put(r,.48+.11*b,-.34+.54*d,pluck?.51-.91*d:-.41+.17*b)
      bar(l,0,-.18,-.06,0,.15,-.06,.157,wood)
      bar(l,0,-.18,.06,0,.15,.06,.058,leather)
      if(seeds){
        bar(r,0,-.07,0,0,.08,0,.106,cream)
        if(d>.66)flecks(r,gold,true)
      }else if(mushroom||pluck){
        bead(r,0,0,.078,.132,pluck?red:cream)
        bead(r,0,0,.183,pluck?.067:.141,pluck?leaf:leather)
      }else if(herb){
        for(let i=-1;i<=1;i++)bar(r,0,0,0,0,.12*i,.23,.065,i?leaf:pine)
      }else{
        bar(r,0,-.08,.06,0,.12,.06,.081,cream);bead(r,.08,.02,.06,.047,red)
      }
      break
    }
    case 'paint':case 'write':case 'print':case 'develop':{
      const stamp=m==='print',photo=m==='develop',paint=m==='paint'
      put(l,.55,.29,-.47+(photo?.19*d:0))
      put(r,.53+.068*b,-.26+.36*d,stamp?.03-.36*p:photo?-.45+.19*d:-.31+.048*f)
      bar(l,0,-.56,0,0,0,0,.11,cream)
      bar(l,0,-.5,.066,0,-.05,.066,.063,photo?steel:paint?sky:cream)
      if(photo){bead(l,0,-.21,.13,.095,gold);flecks(l,sky,true)}
      else if(stamp){
        bar(r,0,0,.136,0,0,-.08,.074,wood)
        bar(r,0,-.086,-.103,0,.086,-.103,.065,red)
        if(u>.25)bead(l,0,-.26,.119,.062,red)
      }else{
        bar(r,-.09,0,.27,.043,0,-.069,.039,wood)
        bead(r,.049,0,-.11,.046,paint?pine:ink)
        for(let i=0;i<4*u;i++)bead(l,.039,-.46+.116*i,.114,.042,paint?pine:ink)
      }
      break
    }
    case 'music':case 'tune':
      put(l,.38,.47,.05+.076*f)
      if(m==='tune'){
        put(r,.54,-.23+.06*f,-.35+.064*b)
        for(const s of [-1,1])bar(l,0,.046*s,0,.094*b,.046*s,.118*s,.036,gold)
      }else put(r,.48,-.26+.13*b,-.39+.19*d)
      bar(l,0,0,0,0,-.69,-.38,.085,leather)
      bead(l,0,-.71,-.42,.254,wood)
      bead(l,.19,-.68,-.39,.107,ink)
      bar(l,.08,0,0,.21,-.78,-.48,.024,cream)
      break
    default:residentTools(a,body)
  }
}
