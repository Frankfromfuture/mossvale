// Additional tools for residents. All offsets are in the common wrist frame,
// so handedness, movement easing and arm reach stay in sync with the hero.
const {sin,cos,PI}=Math
const pine=0x317c70,teal=0x57a5aa,wood=0xb7743e,bark=0x7b422e,steel=0x6f8191,ink=0x373146
const sky=0x81cdea,cream=0xffedbc,gold=0xffbe46,leaf=0x71a745,red=0xdf573c
export function residentTools(a,{r,l,sh,chest,put,bar,bead,line,dot}){
  const {motion,weight:w,stroke:d,press:p,beat:b,follow:f,u,phase}=a
  const link=(x,y,size,c)=>line(x,y,size*w,c)
  const ring=(hand,dx,dy,dz,radius,color)=>{
    for(let i=0;i<8;i++){
      const t=i*PI/4
      bead(hand,dx,dy+radius*cos(t),dz+radius*sin(t),.045,color)
    }
  }
  const page=()=>{
    bar(l,0,-.53,-.021,0,0,-.021,.111,pine)
    bar(l,-.018,-.51,.05,-.018,-.023,.05,.09,cream)
    for(let i=0;i<3;i++)bar(l,-.085+i*.066,-.45,.126,-.085+i*.066,-.102,.126,.016,steel)
  }
  switch(motion){
    case 'listen':case 'ponder':
      put(l,.23+.11*d,.33,-.61+.14*d)
      if(a.variation===1)put(r,.26,-.21,-.48+.38*p)
      else put(r,.34,-.22+.135*p,-.56+.68*p)
      break
    case 'chess':{
      const move=.5-.5*cos(2*PI*u)
      put(l,.32,.29,-.57+.22*d)
      put(r,.28+.53*p,-.33+.32*p,-.19-.53*move)
      if(u<.55)bead(r,.06,0,-.088,.079,a.light?cream:ink)
      else dot(1.24,0,1.17,.079*w,a.light?cream:ink)
      break
    }
    case 'drum':{
      const drum=[chest+.48,0,sh-.65]
      for(const s of [-1,1]){
        const h=s<0?r:l
        put(h,.41,s*.215,-.29+.183*b*s)
        bar(h,0,0,0,.111,0,-.17-.045*b*s,.037,wood)
        bead(h,.111,0,-.17-.045*b*s,.057,cream)
        bar(drum,0,s*.245,0,0,s*.245,-.18,.063,gold)
      }
      bar(drum,0,-.18,-.199,0,.18,-.199,.181,red)
      bar(drum,0,-.23,-.036,0,.23,-.036,.124,cream)
      break
    }
    case 'toast':case 'bite':{
      const fire=motion==='toast'
      put(l,.35,.28,-.53+.18*d)
      put(r,fire?.48+.21*d:.54-.224*p,-.21+.13*p,fire?-.45-.11*p:-.47+.68*p)
      if(fire)bar(r,0,0,0,.62,0,.16*b,.031,wood)
      const x=fire?.58:.065,h=fire?.16*b:.08
      bar(r,x,-.098,h,x,.098,h,.115,0xd58b3e)
      for(let i=-1;i<=1;i++)bead(r,x+.033,i*.082,h+.086,.05,cream)
      break
    }
    case 'haul':{
      put(r,.36,-.52,-.58+.61*p);put(l,.43,.16-.35*p,-.59+.58*p)
      bar(r,0,.093,.14,-.38*p,.48-.21*p,.22,.224,cream)
      bar(r,-.33*p,.46-.18*p,.32,-.32*p,.5-.21*p,.41,.071,bark)
      bead(r,-.32*p,.5-.21*p,.465,.106,gold)
      break
    }
    case 'keys':
      put(l,.25,.34,-.69+.11*p);put(r,.32+.47*p,-.29+.21*p,-.35+.31*p)
      ring(r,0,0,-.057,.077,gold)
      bar(r,0,0,-.131,0,.06*b,-.334,.029,gold)
      bar(r,0,.06*b,-.334,.077,.06*b,-.334,.034,gold)
      bead(r,.02,.09,-.117,.069,red)
      break
    case 'grain':case 'flour':{
      const sift=motion==='grain',drift=sift?.161*b:.049*b
      put(r,.54,-.32+drift,-.46+.067*f)
      put(l,.54,.32+drift,-.46-.067*f)
      link(r,l,.127,wood)
      for(let i=0;i<5;i++){
        const t=(i+1)/6,q=(phase+i/5)%1
        const pos=r.map((v,k)=>v+(l[k]-v)*t)
        bead(pos,0,.056*f,.124+.037*Math.abs(b),.081,sift?gold:cream)
        bead(pos,0,0,-.12-.45*q*q,.047*(1-q),sift?gold:cream)
      }
      const tray=[.78,0,.926]
      bar(tray,0,-.32,0,0,.32,0,.151,teal)
      for(const s of [-1,1])bar(tray,0,s*.29,-.087,0,s*.34,-.88,.074,bark)
      break
    }
    case 'fold':{
      put(l,.5,.31,-.5+.17*d)
      put(r,.48,-.36+.46*p,-.47+.21*d+.12*b)
      for(let i=0;i<4;i++){
        const drape=.14*i*(1-.44*p)
        link([r[0]+.044*i,r[1],r[2]-drape],[l[0]+.044*i,l[1],l[2]-drape],.085,i===2?teal:cream)
      }
      break
    }
    case 'telescope':case 'lens':case 'beacon':{
      const scope=motion==='telescope',lamp=motion==='beacon'
      put(l,scope?.71:.47,.096,-.53+(scope?.88:.46)*p)
      put(r,scope?.39:.56,scope?-.12:-.16+.149*f,-.49+(scope?.78:.44)*p+.094*b)
      if(lamp){
        bar(l,.012,-.122,-.18,.012,-.122,.13,.16,0xffcf64)
        for(const s of [-1,1])bead(l,.012,-.122,.205*s,.123,pine)
        for(const s of [-1,1])bar(l,.055,-.12+s*.149,-.174,.055,-.12+s*.149,.174,.034,steel)
      }else{
        bar(l,-.31,-.096,-.094,.23,-.096,.086,.123,ink)
        bar(l,.151,-.096,.066,.236,-.096,.086,.173,wood)
        bead(l,.311,-.096,.113,.126,sky)
        bead(l,.415,-.14,.161,.044,cream)
      }
      if(!scope)bar(r,.04,-.036,-.081,.04,.08,.04,.083,cream)
      break
    }
    case 'clock':case 'watch':{
      const adjust=motion==='clock'
      put(l,.47,.12,-.44+.32*d)
      put(r,adjust?.64:.37,-.24+.263*d,-.39+.26*d+.11*b)
      bead(l,0,-.13,.089,.197,wood)
      bead(l,.059,-.13,.089,.158,cream)
      ring(l,.134,-.13,.09,.16,gold)
      bar(l,.223,-.13,.09,.223,-.13+.09*b,.09+.092*cos(2*PI*phase),.018,ink)
      bar(l,.223,-.13,.09,.223,-.205,.055,.021,ink)
      if(adjust)bar(r,.015,0,.056,.11,.17,.028,.035,steel)
      break
    }
    case 'ledger':case 'schedule':case 'label':{
      put(l,.48,.262,-.45+.094*d)
      put(r,.44+.105*f,-.201+.337*d,-.308+.092*b)
      page()
      if(motion==='ledger')bar(r,-.057,0,.211,.068,0,-.079,.035,bark)
      else if(motion==='schedule')bar(r,0,0,-.05,.072,0,.166,.06,steel)
      else bead(r,.046,0,-.07,.071,red)
      break
    }
    case 'medicine':case 'thermometer':{
      put(l,.52,.184,-.51+.061*f)
      put(r,.51,-.196+.19*p,-.51+.65*d)
      bar(l,0,-.062,-.06,0,.02,.037,.117,cream)
      if(motion==='medicine'){
        bar(r,0,0,-.094,0,0,.122,.099,teal)
        bead(r,0,0,.216,.062,bark)
        for(const i of [-1,1])bar(r,.103,0,0,.103,.052*i,0,.025,cream)
        bar(r,.103,0,-.06,.103,0,.06,.025,cream)
      }else{
        bar(r,0,0,-.24,0,0,.18,.044,steel)
        bead(r,0,0,-.24,.052,red)
      }
      break
    }
    case 'plane':case 'caulk':{
      const push=motion==='plane'
      put(l,.49,.236,-.606)
      put(r,.49+(push?.253*b:.123*b),-.164,-.47+(push?.024:.123)*f)
      bar(l,-.24,-.416,-.13,.51,-.416,-.13,.143,wood)
      bar(l,-.24,-.12,-.13,.51,-.12,-.13,.143,0xd69652)
      bar(l,-.24,-.278,-.114,.51,-.278,-.114,.044,bark)
      if(push){
        bar(r,-.11,0,-.12,.18,0,-.12,.097,steel)
        bead(r,.12,0,-.02,.075,bark)
        if(b>.33)bar(r,.22,0,-.107,.27,.059,.076,.031,cream)
      }else{
        bar(r,0,0,.12,.1,.108,-.231-.117*f,.041,bark)
        bead(r,.1,.108,-.22-.117*f,.055,steel)
      }
      break
    }
    case 'prune':case 'cut':case 'flowers':{
      put(l,.47,.18,-.48+.036*f)
      put(r,.5+.12*f,-.22+.166*d,-.43+.153*p)
      if(motion==='cut'){
        for(let i=0;i<3;i++)bar(l,0,-.45,-i*.124,0,.1,-i*.124,.084,i===1?teal:0x43619b)
      }else{
        for(let i=-1;i<=1;i++){
          const y=i*.124-.055
          bar(l,0,-.044,-.18,.06,y,.32-.07*i*i,.034,leaf)
          bead(l,.06,y,.347-.07*i*i,.093,i===1?gold:i===0?red:cream)
        }
      }
      if(motion!=='flowers')for(const s of [-1,1]){
        bead(r,0,-.055,s*.054,.056,bark)
        bar(r,0,0,s*.044,.056,.203,-s*(.018+.085*(1-p)),.031,steel)
      }
      break
    }
    case 'hive':case 'honey':{
      put(l,.51,.23,-.52+.32*d)
      put(r,.48,-.28,-.5+.29*d+.12*b)
      if(motion==='hive'){
        link(l,r,.089,wood)
        for(const hand of [l,r])bar(hand,0,0,0,0,0,.42,.056,bark)
        link([l[0],l[1],l[2]+.42],[r[0],r[1],r[2]+.42],.056,wood)
        for(let i=1;i<4;i++)for(let j=0;j<2;j++)bead(l,0,-.125*i,.135+j*.145,.082,(i+j)%2?gold:0xe28e31)
        bead(r,.187,.33+.21*f,.55+.074*b,.047,ink)
      }else{
        bar(l,0,0,-.11,0,0,.058,.135,gold)
        bead(l,0,0,.156,.081,bark)
        bar(r,0,0,0,0,.269,.08,.033,wood)
        bead(r,0,.27,.08,.093,gold)
      }
      break
    }
    case 'basket':case 'fruit':case 'rinse':case 'chop':case 'grill':{
      const pan=motion==='grill',chop=motion==='chop'
      put(l,.52,.279,-.589+.051*f)
      put(r,.54+.095*f,-.26+.27*p,-.54+.364*(chop?1-p:d))
      bar(l,0,-.49,-.081,0,-.026,-.081,chop?.096:.157,pan?steel:wood)
      if(pan||chop){
        const fish=a.food==='fish'||pan
        bar(l,0,-.36,.103,0,-.16,.1,.078,fish?sky:a.food==='turnip'?cream:red)
        if(fish)bead(l,0,-.401,.106,.061,teal)
        bar(r,0,0,.15,.051,0,-.143,.031,bark)
        bar(r,.051,-.077,-.117,.051,.085,-.117,.055,steel)
        if(pan)for(let i=0;i<3;i++){
          const puff=(phase+i/3)%1
          bead(l,.112,-.338+.12*i,.17+.51*puff,.045*(1-puff),cream)
        }
      }else{
        for(let i=0;i<3;i++)bead(l,.038,-.07-.17*i,.062,.091,i%2?leaf:gold)
        const c=motion==='rinse'?leaf:a.food==='turnip'?cream:red
        bead(r,0,0,.083,.109,c)
        bead(r,0,.05,.191,.045,leaf)
        if(motion==='rinse')for(let i=0;i<4;i++){
          const q=(phase+i/4)%1
          bead(r,.047,.043*i,-.29*q*q,.037*(1-q),sky)
        }
      }
      break
    }
    case 'weigh':{
      put(l,.5,.21,-.24+.08*b)
      put(r,.56,-.312,-.551+.232*d)
      bar(l,0,-.61,.09*f,0,.1,-.04*f,.046,wood)
      for(const s of [-1,1])bar(l,0,-.55,.086*f,0,-.55+.13*s,-.28+.086*f,.022,steel)
      bar(l,0,-.7,-.28+.086*f,0,-.4,-.28+.086*f,.074,gold)
      bead(l,0,-.55,-.169+.086*f,.086,red)
      bead(l,0,.076,-.079,.077,steel)
      break
    }
    case 'brush':{
      put(l,.452,.174,-.56+.04*b)
      put(r,.52,-.211+.316*d,-.28+.066*f)
      bar(l,0,-.42,0,0,.036,0,.116,wood)
      for(let i=0;i<4;i++)bead(l,0,-.371+.11*i,.128,.062,[pine,red,gold,sky][i])
      bar(r,0,0,.24,0,0,-.192,.033,bark)
      bead(r,0,0,-.201,.048,pine)
      break
    }
    case 'chimes':{
      put(l,.47,.221,.029+.147*d)
      put(r,.47,-.33+.31*p,-.26+.051*f)
      bar(l,0,-.394,0,0,.05,0,.057,wood)
      for(let i=0;i<3;i++){
        const y=-.352+.159*i,h=-.31-.073*i
        bar(l,0,y,0,0,y+.057*f,h,.026,cream)
        bar(l,0,y+.057*f,h+.115,0,y+.057*f,h,.058,i%2?teal:gold)
      }
      bar(r,0,0,-.1,.064,.07,.168,.028,bark)
      bead(r,.064,.07,.168,.044,cream)
      break
    }
    case 'shake':
      put(l,.484+.092*b,.088,.026+.156*f)
      put(r,.484+.092*b,-.102,-.22+.156*f)
      link(r,l,.117,steel);bead(l,0,.055,.075,.09,cream)
      break
    case 'ball':{
      put(l,.469,.24,-.42+.064*f)
      put(r,.478,-.228+.123*p,-.42+.164*b)
      bead(l,.012,-.192,.029,.205,0xda723c)
      bar(l,.193,-.33,.028,.193,-.063,.028,.022,bark)
      bar(r,0,-.084,.01,0,.041,.091,.062,cream)
      break
    }
  }
}
