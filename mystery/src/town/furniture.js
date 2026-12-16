import {dispensary,examBed,velvetBooth} from './venue-decor.js'
import {tube} from './venue-light.js'
import {dividers} from './hotel.js'
import {cream,brass,iron,stone,deep,tint} from './raster.js'

// Model along the long axis, then fit to the very same rectangle used by
// the floor plan. Rotate the props and their shadows with the furniture.
function fitted(a,o){
  const vertical=o.d>o.w
  const u=(vertical?o.d:o.w)/4.4,v=(vertical?o.w:o.d)/2
  const at=(x,y,z)=>vertical?[o.x+y*v,o.y+x*u,z]:[o.x+x*u,o.y+y*v,z]
  return {
    bulb:(kind,x,y,z)=>a.bulbs?.push({kind,at:at(x,y,z)}),
    box:(x,y,z,w,d,h,c)=>a.box(...at(x,y,z),vertical?d*v:w*u,vertical?w*u:d*v,h,c),
    round:(x,y,z,r,h,c,t=r)=>a.round(...at(x,y,z),r*Math.min(u,v),h,c,10,t*Math.min(u,v)),
    tuft:(x,y,z,r,c,aspect=1)=>a.tuft(...at(x,y,z),r*Math.min(u,v),c,.18,aspect),
    line:(x,y,z,i,j,k,c,width=2)=>a.line(at(x,y,z),at(i,j,k),c,width)
  }
}
const ceramic=0xf6ebcf,honey=0xe59232,blue=0x397481,green=0x44724a
function lamp(m,x,y,z,p){
  m.bulb('reading',x,y,z+.9)
  m.round(x,y,z,.28,.075,p.wood)
  m.round(x,y,z+.07,.07,.6,brass)
  m.round(x,y,z+.64,.42,.52,0xffd682,.25)
  m.round(x,y,z+1.14,.27,.085,p.trim)
}
function bloom(m,x,y,z,c){
  m.round(x,y,z,.21,.46,0xb56840,.31)
  for(let i=-1;i<=1;i++){
    m.tuft(x+i*.22,y,z+.62,.27,green,.68)
    m.tuft(x+i*.21,y-.06,z+.76+.19*(i===0),.166,i===0?cream:c)
  }
}
function crock(m,x,y,z,c,wide=false){
  const r=wide?.48:.25,h=wide?.6:.41
  m.round(x,y,z,r*.77,h,c,r)
  m.round(x,y,z+h,r,.07,cream)
  m.round(x,y,z+h+.07,r*.79,.02,wide?honey:0x603821)
  if(wide)m.line(x,y,z+h,x+.51,y-.23,z+1.28,0x905434,3)
  else m.round(x+r,y,z+.12,.102,.17,c)
}
function jar(m,x,y,z,c){
  m.round(x,y,z,.24,.5,c,.29)
  m.round(x,y,z+.21,.28,.15,cream)
  m.round(x,y,z+.5,.27,.11,brass)
}
function folio(m,x,y,z,p){
  m.box(x,y,z,1.38,.89,.056,p.wood)
  for(const d of [-1,1]){
    m.box(x+d*.32,y,z+.06,.61,.79,.052,cream)
    for(let i=-1;i<=1;i++)m.box(x+d*.32,y+i*.16,z+.115,.39,.037,.014,p.trim)
  }
}
function bedding(m,p){
  const {wood,cloth,accent,trim}=p
  for(const x of [-2,2])for(const y of [-.87,.87]){
    m.box(x,y,.04,.2,.2,x<0?1.86:.79,wood)
    m.round(x,y,x<0?1.9:.84,.14,.12,brass)
  }
  m.box(0,0,.24,4.26,2,.37,wood)
  m.box(-2,0,.49,.17,1.94,1.16,trim)
  m.box(0,0,.59,4.1,1.98,.29,ceramic)
  for(const d of [-1,1])m.box(-1.36,.46*d,.9,.86,.8,.24,cream)
  m.box(.48,0,.88,2.95,2.03,.19,cloth)
  m.box(-.92,0,1.06,.32,2.05,.08,cream)
  m.box(1.29,0,1.07,.81,2.06,.09,trim)
  for(const j of [-1,1])m.box(1.29+j*.29,0,1.16,.084,2.08,.04,accent)
  for(let i=-2;i<=2;i++)m.box(.28,i*.37,1.075,.24,.19,.031,cream)
  // The reading light clips to the headboard instead of occupying the aisle.
  lamp(m,-1.9,-.72,1.66,p)
}
function base(m,p,kind){
  const {wood,trim}=p
  for(const s of [-1,1])for(const t of [-1,1])m.box(s*1.87,t*.73,.04,.24,.24,1.13,wood)
  if(kind==='desk'){
    for(const x of [-1.51,1.51]){
      m.box(x,0,.38,1.11,1.57,.73,wood)
      for(const h of [.45,.78]){
        m.box(x,.8,h,1,.11,.27,tint(wood,1.4))
        m.box(x,.895,h+.1,.29,.094,.074,brass)
      }
    }
  }else if(kind==='counter'){
    m.box(0,0,.12,4.16,1.79,1.07,wood)
    for(let i=-2;i<=2;i++){
      m.box(i*.79,.91,.29,.735,.083,.74,trim)
      m.box(i*.79,.96,.39,.56,.036,.54,tint(trim,1.24))
    }
    for(const h of [.22,1.03])m.box(0,.94,h,4.27,.13,.071,brass)
  }else{
    m.box(0,0,.89,4.01,1.51,.18,wood)
    m.box(0,0,.35,3.86,.14,.13,wood)
  }
  m.box(0,0,1.12,4.39,2,.18,p.tile?0xe9cda4:tint(wood,1.61))
  m.box(0,.98,1.14,4.38,.074,.061,wood)
}
function range(m,p,kind){
  m.bulb('fire',0,1.28,.73)
  m.box(0,0,.06,4.24,1.92,1.16,kind==='stove'?stone:0xa05d43)
  m.box(0,0,1.22,4.35,1.98,.16,iron)
  m.box(-1.71,-.48,1.38,.63,.63,2.33,iron)
  m.box(0,.97,.24,1.87,.09,.78,deep)
  for(let j=-3;j<=3;j++)m.tuft(.21*j,1.05,.55,.19,j%2?0xffcf61:0xe56627,1.38)
  for(const x of [-1.52,1.52])for(let j=0;j<3;j++)m.box(x,.97,.35+.24*j,.74,.12,.074,p.wood)
  if(kind==='oven'){
    for(let j=-1;j<=1;j++)m.tuft(.52+j*.69,.19,1.59,.36,brass,.72)
  }else{
    m.round(.29,0,1.4,.75,.65,kind==='forge'?deep:iron,.69)
    m.round(.29,0,2.05,.67,.054,kind==='forge'?0xfd8031:brass)
    for(const d of [-1,1])m.box(.29+d*.77,0,1.79,.27,.27,.11,brass)
    crock(m,1.56,.31,1.4,p.trim)
  }
}
function setTable(m,p,tea){
  m.box(0,0,1.31,1.49,2.04,.039,cream)
  for(let i=-2;i<=2;i++)m.box(.28*i,0,1.35,.096,2.04,.028,p.cloth)
  for(const d of [-1,1]){
    m.round(d*1.36,.19,1.31,.52,.075,ceramic)
    m.tuft(d*1.36,.19,1.53,.34,tea?0xb5673c:brass,.56)
    crock(m,d*1.79,-.49,1.31,p.trim)
  }
  if(tea)crock(m,0,-.13,1.4,p.trim,true)
  else bloom(m,0,0,1.4,p.accent)
}
function houseSpecial(m,p,id,z){
  if(id==='cocktails'){
    // Gilded fluting on the cabinet face, below the polished counter.
    for(let j=-9;j<=9;j++)m.box(j*.219,.993,.3,.048,.066,.72,brass)
    m.box(0,0,1.23,4.42,2.05,.08,0x2e2645)
    m.box(0,1.04,1.23,4.43,.06,.065,0xf5bd66)
    for(let j=0;j<5;j++){
      const x=-1.84+j*.51,h=.54+.21*(j%3)
      m.round(x,-.51,z,.19,h,[green,blue,honey,p.cloth,p.trim][j])
      m.round(x,-.51,z+h,.18,.16,green,.078)
      m.round(x,-.51,z+h+.16,.078,.34,green)
      m.round(x,-.51,z+h+.47,.09,.09,brass)
      m.round(x,-.51,z+.14,.193,.23,ceramic)
    }
    m.round(1.47,-.22,z,.33,.91,iron,.24)
    m.round(1.47,-.22,z+.9,.26,.31,stone,.13)
    for(const x of [-.57,.49]){
      m.round(x,.44,z,.24,.046,brass)
      m.round(x,.44,z,.048,.48,ceramic)
      m.round(x,.44,z+.44,.073,.43,0xc7ebe1,.39)
      m.round(x,.44,z+.85,.33,.034,x<0?0xd4415b:0xe3b638)
      m.tuft(x+.29,.44,z+.95,.14,0x8bb547)
      m.line(x-.15,.41,z+.84,x-.35,.43,z+1.24,cream,1)
    }
    return
  }
  if(id==='fondue'){
    m.round(0,0,z,.64,.22,iron)
    m.round(0,0,z+.21,.35,.2,0xff9030)
    m.round(0,0,z+.41,.54,.51,0xb33b28,.77)
    m.round(0,0,z+.92,.8,.1,brass)
    m.round(0,0,z+1.02,.69,.035,0xffdc6f)
    for(const s of [-1,1]){
      m.line(0,0,z+1,s*.94,.12,z+1.87,iron)
      m.box(s*.91,0,z+.77,.39,.15,.15,brass)
      m.round(s*1.49,.08,z,.48,.12,ceramic)
      for(let i=0;i<4;i++)m.box(s*1.49+i%2*.33-.16,(i>>1)*.29-.09,z+.12,.27,.27,.26,0xe9ae5b)
    }
    return
  }
  if(id==='pizza'){
    m.box(0,0,z,4.14,1.84,.15,p.wood)
    for(const x of [-1,1]){
      m.round(x,0,z+.15,.86,.17,0xb86a2c)
      m.round(x,0,z+.32,.72,.03,x<0?0xc54325:cream)
      for(let j=0;j<7;j++){
        const u=x+.43*Math.sin(j*3.6),v=.46*Math.cos(j*3.6)
        m.round(u,v,z+.35,.153,.074,j%3===1?green:x<0?cream:0x9f6141)
      }
    }
    return
  }
  m.box(0,0,z,4.26,1.77,.21,iron)
  m.box(0,0,z+.21,4,1.58,.06,0xd05227)
  for(let i=-7;i<=7;i++)m.box(i*.27,0,z+.29,.096,1.7,.08,deep)
  for(const y of [-.39,.37]){
    m.round(-.59,y,z+.38,.37,.16,0xdb8b53)
    m.box(0,y,z+.38,1.61,.61,.24,0xf9b766)
    for(let j=-1;j<=1;j++)m.box(j*.43,y,z+.63,.09,.53,.04,0x8d4722)
    m.box(1.07,y,z+.38,.44,.42,.13,0x865645)
    m.round(1.73,y,z+.38,.24,.11,0xf4d355)
  }
}
function counter(m,p,id,desk){
  if(id==='stew'||id==='oven'||id==='forge')return range(m,p,id)
  const dining=['breakfast','tea','dining'].includes(id)
  const work=['map','prints','artist','tools','specimen','binding','sails','clay','loom','game'].includes(id)
  base(m,p,desk?'desk':dining||work?'open':'counter')
  const z=1.31,bottles=[p.cloth,brass,blue,p.accent,p.trim]
  if(['cocktails','fondue','pizza','grill'].includes(id))return houseSpecial(m,p,id,z)
  if(dining)return setTable(m,p,id==='tea')
  if(id==='game'){
    m.box(0,0,z,1.88,1.8,.1,0xe7ad62)
    for(let j=-3;j<=3;j++){
      m.box(0,j*.24,z+.11,1.65,.027,.02,deep)
      m.box(j*.24,0,z+.11,.027,1.66,.02,deep)
      m.round((j%3)*.24,j*.24,z+.13,.111,.07,j%2?cream:deep)
    }
    for(const d of [-1,1])m.round(d*1.56,0,z,.37,.38,d<0?deep:cream)
  }else if(id==='coffee'){
    m.box(-.93,-.24,z,1.84,1.17,1,iron)
    m.box(-.93,.34,z+.38,1.58,.15,.62,p.cloth)
    for(const x of [-1.32,-.54]){
      m.round(x,.43,z+.26,.074,.29,brass)
      crock(m,x,.61,z,cream)
    }
    for(let i=0;i<3;i++)crock(m,.41+i*.61,.22,z,i===1?cream:p.trim)
    m.round(1.13,-.51,z,.41,.93,0xaf7137,.34)
  }else if(['cheese','bread','ice','soup','syrup','baskets'].includes(id)){
    m.box(0,0,z,4,1.69,.085,ceramic)
    for(let j=-1;j<=1;j++){
      const x=j*1.32
      if(id==='bread'){
        for(let k=-1;k<=1;k++)m.tuft(x+k*.29,.12,z+.34,.32,j%2?0xc07238:brass,1.34)
      }else if(id==='cheese'){
        m.round(x,.12,z+.09,.58,.42,0xf5b543)
        m.round(x,.12,z+.51,.5,.09,0xffdb79)
      }else if(id==='ice'){
        m.round(x,0,z+.07,.16,.63,0xbb7738,.35)
        m.tuft(x,0,z+.81,.39,[0xffb1a2,cream,0x89b684][j+1])
      }else if(id==='baskets'){
        for(let k=0;k<5;k++)m.round(x,0,z+.1+k*.11,.48+k*.03,.11,k%2?brass:0xa25b2f)
        m.round(x,0,z+.65,.49,.05,0x70492b)
      }else crock(m,x,0,z+.1,id==='soup'?iron:0xaa6134,true)
    }
  }else if(['blooms','herbs','seed','specimen','botany'].includes(id)){
    for(let j=-2;j<=2;j++){
      if(id==='seed'||id==='specimen'){
        m.box(j*.79,0,z,.76,1.43,.27,p.wood)
        for(let k=-1;k<=1;k++)m.tuft(j*.79,k*.41,z+.36,.23,k?green:bottles[j+2],j%2?1.86:.78)
      }else bloom(m,j*.83,(j%2)*.34,z,bottles[j+2])
    }
  }else if(['sky','lamp','stargazing','clay','mill'].includes(id)){
    m.round(0,0,z,.86,.25,id==='mill'?stone:p.wood)
    if(id==='mill'){
      m.round(0,0,z+.26,.81,.44,stone)
      m.round(.32,0,z+.7,.12,.46,iron)
      m.box(.64,0,z+1.1,.81,.16,.12,p.wood)
    }else if(id==='clay'){
      m.round(0,0,z+.27,.39,.6,0xbc6841,.65)
      m.round(0,0,z+.87,.65,.52,0xe49258,.28)
    }else{
      m.tuft(0,0,z+.96,.71,id==='lamp'?0xffde89:blue)
      for(let j=0;j<16;j++){
        const t=j*Math.PI/8
        m.round(.93*Math.cos(t),0,z+.96+.93*Math.sin(t),.115,.14,brass)
      }
    }
    for(const d of [-1,1])jar(m,d*1.59,.16,z,d===1?p.trim:p.cloth)
  }else if(['loom','sails','dye','sewing','tools','chimes'].includes(id)){
    if(id==='loom'||id==='chimes'){
      for(const s of [-1,1])m.box(s*1.7,-.44,z,.18,.23,1.91,p.wood)
      m.box(0,-.44,z+1.84,3.77,.29,.15,p.wood)
      for(let i=-5;i<=5;i++){
        const h=id==='loom'?0:.7+.45*Math.cos(i*.61)
        m.box(i*.29,-.44,z+h,id==='loom'?.27:.109,.12,1.86-h,id==='loom'?bottles[(i+5)%5]:brass)
      }
    }
    for(let j=-2;j<=2;j++){
      if(id==='tools'){
        m.box(j*.78,.06,z,.21,1.39,.13,p.wood)
        m.box(j*.78,-.47,z+.09,.62,.43,.24,iron)
      }else m.round(j*.75,.39,z,.31,.47+.26*Math.cos(j),bottles[j+2])
    }
  }else if(['honey','jam','medicine','goods','shells'].includes(id)){
    m.box(0,-.47,z,4.11,.76,.35,p.wood)
    for(let j=-2;j<=2;j++){
      const c=id==='honey'?honey:id==='jam'?(j%2?p.cloth:0x773c51):bottles[j+2]
      jar(m,j*.78,-.45,z+.36,c)
      if(id==='shells')m.tuft(.78*j,.45,z+.17,.32,j%2?cream:0xf89978,.61)
      else jar(m,j*.78,.45,z,id==='medicine'?cream:c)
    }
  }else{
    if(id==='keys'||id==='ticket'){
      m.box(-1.31,0,z,1.03,.81,.75,p.trim)
      m.box(-1.31,.32,z+.68,1.13,.25,.36,brass)
      m.round(1.46,.21,z,.38,.18,iron)
      m.round(1.46,.21,z+.17,.34,.36,brass,.12)
    }else if(['artist','watercolour','prints','photos','map','plans'].includes(id)){
      for(let j=-2;j<=2;j++)m.round(j*.47,-.62,z,.18,.16,bottles[j+2])
      m.box(-1.6,.11,z,.74,.85,.045,cream)
      m.box(-1.6,.11,z+.05,.59,.67,.04,blue)
      crock(m,1.61,0,z,p.trim)
      for(let j=-1;j<=1;j++)m.line(1.61,0,z+.31,1.61+j*.29,0,z+1.23,p.wood)
    }else{
      for(let j=0;j<4;j++)m.box(-1.48,.12,z+j*.137,.98,.96,.132,bottles[j])
      if(id==='mail')jar(m,1.53,.15,z,p.cloth)
      else lamp(m,1.52,-.28,z,p)
    }
    folio(m,0,.15,z,p)
    if(id==='music')for(let i=-4;i<=4;i++)m.box(i*.19,.78,z+.04,.16,.32,.087,i%3?cream:deep)
  }
}
function seating(m,p,id){
  const sofa=id==='bench'
  for(const d of [-1,1]){
    const x=d*(sofa?1.02:1.56)
    m.box(x,0,.08,sofa?1.94:1.11,1.78,.48,p.wood)
    m.box(x,0,.56,sofa?1.94:1.18,1.82,.24,p.cloth)
    m.box(x,0,.79,.69,1.27,.06,p.accent)
    m.box(sofa?x:d*2,sofa?-.79:0,.34,sofa?2:.21,sofa?.2:1.82,1.01,p.wood)
  }
  if(sofa)return
  m.round(0,0,.11,.18,.83,iron)
  m.round(0,0,.94,.94,.16,p.wood)
  if(id==='game'||id==='school')folio(m,0,0,1.12,p)
  else for(const d of [-1,1])crock(m,d*.39,0,1.11,d<0?cream:p.trim)
}
function wing(m,p,id){
  if(id==='bed')return bedding(m,p)
  if(['bench','lounge','school','game','dining'].includes(id))return seating(m,p,id)
  if(['stove','oven','range'].includes(id))return range(m,p,id)
  if(['camera','scope','lens','easel'].includes(id)){
    for(const i of [-1,1])m.line(0,0,1.77,i*1.15,.55,.07,p.wood,4)
    m.line(0,0,1.77,0,-.81,.07,p.wood,4)
    if(id==='easel'){
      m.box(0,0,.91,2.45,.19,2.21,p.wood)
      m.box(0,.11,1.08,2.13,.09,1.83,cream)
      m.box(0,.18,1.27,1.82,.04,1.36,0x96bdcc)
      for(const d of [-1,0,1])m.tuft(.52*d,.22,1.51,.35,d?green:p.cloth,1.4)
    }else if(id==='camera'){
      m.box(0,0,1.53,1.87,1.14,1.16,p.wood)
      m.box(0,.59,1.58,1.36,.23,1,iron)
      m.tuft(0,.81,2.05,.39,blue)
      m.round(-.32,0,2.69,.19,.19,brass)
    }else for(let j=-5;j<=5;j++)
      m.round(j*.3,0,1.86-j*.097,j< -3?.51:.35,.54,j%4===0?brass:iron)
    return
  }
  if(id==='strings'||id==='bells'){
    for(const d of [-1,1])m.box(d*1.92,0,0,.14,.19,2.91,p.wood)
    m.box(0,0,2.86,4.15,.28,.22,p.wood)
    for(let i=-1;i<=1;i++){
      const u=i*1.16
      m.box(u,0,1,.15,.15,1.88,id==='bells'?brass:deep)
      if(id==='bells')m.round(u,0,1.02+i*.26,.48,.62,brass,.22)
      else{
        m.tuft(u,0,.94,.5,i?0xab592a:brass,1.12)
        m.tuft(u,0,1.56,.38,i?0xb77037:0xe09744,1.15)
        m.box(u,.29,1.11,.17,.074,1.46,deep)
        m.box(u,.26,2.49,.28,.16,.23,p.wood)
      }
    }
    return
  }
  if(id==='clock'){
    m.box(0,0,0,1.64,1.42,3.3,p.wood)
    m.box(0,.73,.48,1.18,.14,1.42,deep)
    m.box(0,.82,.94,.12,.08,.96,brass)
    m.tuft(0,.85,.92,.33,brass)
    m.tuft(0,.88,2.61,.71,cream)
    m.line(0,1.56,2.6,-.32,1.56,2.92,deep)
    m.line(0,1.56,2.6,.29,1.56,2.44,deep)
    m.box(0,0,3.3,1.96,1.59,.23,brass)
    return
  }
  if(id==='boat'||id==='wood'||id==='planks'){
    for(const i of [-1,1])m.box(i*1.35,0,.08,.39,1.74,.78,p.wood)
    if(id==='boat'){
      for(let i=-9;i<=9;i++){
        const w=1.64-.018*i*i
        m.box(i*.224,0,.81,.23,w,.21,0xb27240)
        for(const d of [-1,1])m.box(i*.224,d*w/2,1.02,.24,.12,.34+.003*i*i,p.trim)
      }
    }else for(let i=0;i<4;i++){
      m.box(0,0,.86+i*.24,4.11-i*.29,1.46,.215,tint(p.wood,1.2+i*.16))
      for(const j of [-1,1])m.box(j*.84,0,.85+i*.24,.16,1.51,.26,iron)
    }
    return
  }
  const stock=[p.cloth,p.trim,brass,p.accent,blue,cream]
  const tall=['books','mail','linen','cloth','spools','shells','pantry','blocks','press','herbs'].includes(id)
  const levels=tall?3:1
  m.box(0,-.04,.1,4.24,1.61,.48,p.wood)
  if(tall)m.box(0,-.76,.39,4.21,.21,2.57,p.wood)
  for(let j=0;j<levels;j++){
    const z=.69+.77*j
    m.box(0,0,z-.13,4.31,1.7,.13,tint(p.wood,1.31))
    for(let i=-2;i<=2;i++){
      const x=i*.8,c=stock[(i+2+j)%stock.length]
      if(id==='mail'||id==='press'||id==='hive'||id==='hay'){
        m.box(x,0,z,.76,1.48,tall?.58:.97,tall?p.wood:brass)
        m.box(x,.74,z+.24,.44,.08,.14,id==='mail'?cream:iron)
      }else if(id==='books'||id==='blocks'){
        for(let k=-1;k<=1;k++)m.box(x+k*.25,.14,z,.23,1,.51+.08*Math.sin(x*9+k),k===1?c:stock[(i+3+j+k)%6])
      }else if(id==='cloth'||id==='linen'||id==='dough'){
        for(let k=0;k<3;k++)m.box(x,.09,z+k*.19,.75,1.16,.172,id==='cloth'?c:k===1?p.cloth:cream)
      }else if(id==='herbs'||id==='seedlings'||id==='plants'){
        if(tall)m.tuft(x,.28,z+.31,.32,i%2?green:p.trim)
        else bloom(m,x,(i%2)*.4,z,c)
      }else if(id==='sacks'||id==='reeds'){
        m.round(x,.07,z,.39,.88,0xb8834b,.29)
        m.round(x,.07,z+.87,.24,.13,cream)
        if(id==='reeds')for(let d=-1;d<=1;d++)m.line(x,0,z+.86,x+d*.25,0,z+1.72,brass)
      }else if(id==='ore'||id==='shells')m.tuft(x,.11,z+.23,.37,id==='ore'?i%2?stone:iron:c,.76)
      else if(id==='spools')m.round(x,.22,z,.32,.64,c)
      else jar(m,x,.17,z,c)
    }
  }
}
function corner(a,{x,y},kind,p){
  const m=fitted(a,{x,y,w:1.8,d:1.46})
  if(kind==='p'){
    a.round(x,y,.06,.49,.8,0xa95836,10,.66)
    for(let i=0;i<7;i++){
      const u=x+.49*Math.cos(i*2.4),v=y+.43*Math.sin(i*2.4)
      a.tuft(u,v,1.19+.31*Math.cos(i),.41,i%2?green:p.trim,.32,1.52)
      if(i%2)a.tuft(u,v,1.67,.17,p.accent,.2)
    }
  }else if(kind==='a'||kind==='s'){
    a.box(x,y,.14,1.56,1.21,.43,p.wood)
    a.box(x,y,.57,1.59,1.28,.29,p.cloth)
    if(kind==='a'){
      a.box(x,y-.55,.41,1.66,.27,1.06,p.cloth)
      for(const d of [-1,1])a.box(x+d*.72,y,.43,.26,1.27,.56,p.trim)
      a.box(x,y-.32,.88,.76,.24,.56,p.accent)
    }else a.box(x,y,.86,.47,1.29,.031,p.accent)
  }else{
    a.box(x,y,.11,1.63,1.33,.79,p.wood)
    a.box(x,y,.9,1.76,1.4,.12,tint(p.wood,1.39))
    if(kind==='t'){
      a.round(x,y,1.02,.13,.62,brass)
      a.round(x,y,1.64,.59,.55,0xffd57e,10,.36)
    }else if(kind==='b'){
      for(let i=0;i<3;i++)a.box(x-.14+i*.08,y,1.02+i*.14,1.04,.87,.135,[p.trim,cream,p.cloth][i])
    }else{
      m.box(0,0,1.02,3.75,1.62,.52,p.trim)
      for(const d of [-1,1])m.box(d*1.24,0,1.02,.19,1.66,.56,brass)
    }
    a.box(x,y+.68,.53,.31,.12,.105,brass)
  }
}
// A slate hob with a lidded copper pot, a rinsing basin and a butcher block.
// Mirror the cooking end toward the cook, keeping the board at the entry.
function kitchenette(a,{counter,table,tag},p,hand){
  a.id=tag
  const m=fitted(a,counter)
  base(m,p,'counter')
  m.box(0,0,1.31,4.4,2,.11,stone)
  m.box(-1.62*hand,0,1.43,.93,1.52,.08,iron)
  m.box(-1.62*hand,0,1.52,.71,1.18,.045,blue)
  m.line(-1.94*hand,-.66,1.47,-1.94*hand,-.66,2.04,brass)
  m.line(-1.94*hand,-.66,2.04,-1.56*hand,-.66,2.04,brass)
  m.box(-.25*hand,0,1.43,1.62,1.72,.1,deep)
  m.round(-.25*hand,0,1.54,.72,.1,iron)
  m.round(-.25*hand,0,1.64,.58,.59,0xb95831,.67)
  for(const d of [-1,1])m.box(-.25*hand+d*.71,0,2,.31,.24,.11,brass)
  m.round(-.25*hand,0,2.23,.69,.15,brass,.49)
  m.round(-.25*hand,0,2.38,.14,.15,iron)
  m.box(1.34*hand,.11,1.43,1.46,1.39,.13,0xe9b170)
  for(let i=0;i<3;i++){
    const x=(.93+.36*i)*hand
    m.tuft(x,.26,1.76,.23,i===1?0xf9c64a:0xc73a29)
    m.tuft(x,.22,1.98,.12,green)
  }
  crock(m,1.81*hand,-.57,1.48,p.trim)
  for(let i=-1;i<=1;i++)m.tuft((1.79+.17*i)*hand,-.57,2.03,.17,green,1.6)
  a.id=tag+1
  const {x,y}=table
  a.bulbs?.push({kind:'table',at:[x,y,3.5]})
  for(const i of [-1,1])for(const j of [-1,1])a.box(x+i*.69,y+j*.52,.06,.14,.14,1,p.wood)
  a.box(x,y,1.04,1.87,1.53,.15,tint(p.wood,1.42))
  a.box(x,y,1.2,.82,1.57,.04,p.cloth)
  for(const i of [-1,1]){
    a.box(x+i*.29,y,1.24,.075,1.55,.025,cream)
    a.round(x+i*.52,y+.13,1.26,.31,.08,ceramic,12)
    a.round(x+i*.52,y+.13,1.35,.2,.05,p.accent,10)
  }
  a.round(x,y-.41,1.26,.19,.37,p.trim,8,.13)
  a.tuft(x,y-.41,1.83,.24,0xfed875,.16,1.1)
}
// Low cutaway partitions keep the doors, bedside lamps and linen visible.
// Each bed and its cabinet share the room number used by the desk.
function guestWing(a,{suites,decor,level}){
  const p=decor.scheme
  const quilts=[0x4a7d80,0x993e52,0x456552,0xb06c31]
  const edging=0xd4ab64
  a.id=0
  for(const [i,color] of [p.wood,edging,0x733341].entries())
    a.box(-1.35,0,.045+i*.022,9.9-i*.15,1.54-i*.16,.02,color)
  for(let i=-6;i<=3;i++){
    a.quad([i-.19,0,.119],[i,-.22,.119],[i+.19,0,.119],[i,.22,.119],edging)
  }
  for(const dir of [-1,1])for(const x of dividers){
    a.box(x,dir*3.02,.02,.19,4.12,1.58,p.plaster)
    a.box(x,dir*3.02,1.6,.24,4.16,.12,p.wood)
    a.box(x,dir*3.02,.16,.23,4.15,.15,p.wood)
  }
  for(const suite of suites){
    const {dir,x,door,index,bed,cabinet}=suite.cabin
    const color=quilts[(index+level-1)%4],y=dir*1.04
    a.id=301+suite.i
    a.box(x+2.25,3.02*dir,.04,4.29,3.79,.073,tint(p.floor,index%2?1.2:.96))
    a.box(door,dir*2.72,.12,1.44,2.05,.04,edging)
    a.box(door,dir*2.72,.16,1.3,1.92,.02,color)
    for(const sign of [-1,1])a.box(door+sign*.51,dir*2.72,.18,.058,1.84,.014,cream)
    a.id=330+suite.i
    bedding(fitted(a,bed),{...p,cloth:color,trim:tint(color,.67),accent:edging})
    a.id=340+suite.i
    const c=cabinet
    a.box(c.x,c.y,.12,c.w,c.d,.94,p.wood)
    a.box(c.x,c.y,1.06,c.w+.06,c.d+.06,.08,edging)
    a.box(c.x,c.y,1.14,c.w+.1,c.d+.1,.09,p.wood)
    for(let k=0;k<2;k++){
      a.box(c.x,c.y+c.d*.51,.27+k*.38,c.w-.12,.05,.32,tint(p.wood,1.46))
      a.box(c.x,c.y+c.d*.55,.39+k*.38,.19,.11,.08,brass)
    }
    const top=fitted(a,c)
    if((index+level)%2)bloom(top,0,0,1.24,color)
    else for(let j=0;j<3;j++)a.box(c.x+j*.05,c.y,1.24+j*.115,.67,.43,.1,[cream,color,edging][j])
    a.id=0
    for(const [from,to] of [[x,door-.91],[door+.91,x+4.5]]){
      a.box((from+to)/2,y,.06,to-from,.19,1.18,p.plaster)
      a.box((from+to)/2,y,1.24,to-from,.25,.13,p.wood)
      a.box((from+to)/2,y,.19,to-from,.23,.15,p.wood)
    }
    for(const side of [-1,1]){
      a.box(door+side*.91,y,.06,.18,.26,1.68,p.wood)
      a.box(door+side*.91,y,1.74,.23,.31,.095,brass)
    }
    a.box(door,y,.13,1.77,.29,.06,edging)
  }
}
export function furnish(a,room,level,beddingColor){
  if(room.floors[level].suites)return guestWing(a,room.floors[level])
  const {decor}=room.floors[level],{main,side,scheme:p,feature,display,corners}=decor
  a.id=301
  if(display==='pool'){
    for(let j=0;j<3;j++)a.round(main.x,main.y,.13+.24*j,2.04-.11*j,.24,j===1?p.trim:stone,16)
    a.round(main.x,main.y,.86,1.74,.046,0x70c2b7,16)
    for(const d of [-1,1])a.box(main.x+d*1.14,main.y-.73,.92,.48,.08,.02,cream)
  }else if(display==='medicine')dispensary(fitted(a,main))
  else if(display!=='home')counter(fitted(a,main),p,display,level>0)
  if(display==='cocktails'){
    const m=fitted(a,main)
    tube(a,0,()=>m.box(0,1.033,1.09,4.38,.07,.117,cream))
    tube(a,2,()=>m.box(0,.976,.16,4.2,.069,.124,cream))
  }
  if(decor.cabinet){
    a.id=327
    const {x,y,w,d}=decor.cabinet
    a.box(x,y,.08,w,d,.83,p.wood)
    a.box(x,y,.91,w+.04,d+.04,.095,p.trim)
    if(decor.rug%2){
      for(let j=0;j<3;j++)a.box(x,y,1.01+j*.136,.76,.72,.129,[cream,p.cloth,p.accent][j])
    }else{
      a.round(x,y,1.01,.33,.53,ceramic,8,.18)
      for(let j=-1;j<2;j++)a.tuft(x+j*.19,y,1.58,.21,j?green:p.accent,.22,1.2)
    }
  }
  a.id=302
  if(room.house.id==='clinic')examBed(fitted(a,side))
  else if(room.house.id==='bluehour')velvetBooth(fitted(a,side))
  else wing(fitted(a,side),beddingColor?{...p,cloth:beddingColor}:p,feature)
  if(!level&&room.floors.length===1&&display!=='home'){
    a.id=303
    const note=fitted(a,decor.desk)
    base(note,p,'desk')
    folio(note,0,0,1.31,p)
    if(decor.rug%2)lamp(note,1.42,0,1.31,p)
    else bloom(note,-1.51,0,1.31,p.accent)
  }
  a.id=0
  if(room.kitchen?.level===level){
    kitchenette(a,room.kitchen,p,decor.hand)
    a.id=0
  }else room.corners.forEach((spot,i)=>{a.id=320+i;corner(a,spot,corners[i],p)})
  room.niches.forEach(({x,y},i)=>{
    a.id=323+i
    const k=(room.house.i+level*2+i)%4
    if(k===0){
      a.round(x,y,.06,.46,.68,p.trim,8,.58)
      a.round(x,y,.69,.12,1.43,p.wood)
      for(let j=0;j<8;j++){
        const u=x+.37*Math.cos(j*2.41),v=y+.33*Math.sin(j*2.41)
        a.tuft(u,v,1.92+j*.076,.45,j%2?0x507d48:0x789650,.36)
        a.tuft(u+.18,v+.25,2.11,.138,honey,.11)
      }
    }else if(k===1){
      a.box(x,y,.03,1.37,.99,.23,p.wood)
      a.box(x,y,.25,1.18,.29,2.65,brass)
      a.box(x,y+.16,.39,.97,.09,2.34,0x80acb2)
      for(let j=0;j<2;j++)a.line([x-.4,y+.22,1.14+j*.36],[x+.4,y+.22,1.89+j*.36],cream,2)
    }else if(k===2){
      a.bulbs?.push({kind:'standing',at:[x,y,2.12]})
      a.round(x,y,.02,.43,1.26,p.wood,8,.52)
      a.round(x,y,1.29,.63,.12,brass,8)
      a.round(x,y,1.43,.29,.56,p.cloth,8,.5)
      a.round(x,y,1.98,.49,.42,p.cloth,8,.22)
      a.round(x,y,2.4,.28,.09,cream)
    }else{
      for(let j=0;j<3;j++){
        a.box(x,y,j*.54+.06,1.37-j*.16,1,.52,[p.trim,p.wood,p.accent][j])
        for(const d of [-1,1])a.box(x+d*.34,y,j*.54+.11,.108,1.06,.52,brass)
      }
    }
  })
}
