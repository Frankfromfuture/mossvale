import {turnArt} from './placement.js'
import {dispensary,examBed,velvetBooth} from './venue-decor.js'
import {tube} from './venue-light.js'
import {dividers,guestQuilt} from './hotel.js'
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
  if(p.material==='runner'){
    for(const d of [-1,1])m.box(-1.97,d*.87,1.59,.18,.18,.89,wood)
    m.box(-1.97,0,2.39,.23,1.92,.15,accent)
    for(let i=-2;i<=2;i++)m.box(-1.97,i*.29,1.6,.11,.12,.81,wood)
  }else if(p.material==='compass'){
    for(const d of [-1,1])m.box(d*1.89,.95,.41,.22,.11,.75,brass)
    m.box(0,.95,1.16,4.04,.12,.08,brass)
  }
  m.box(0,0,.59,4.1,1.98,.29,ceramic)
  for(const d of [-1,1])m.box(-1.36,.46*d,.9,.86,.8,.24,cream)
  m.box(.48,0,.88,2.95,2.03,.19,cloth)
  m.box(-.92,0,1.06,.32,2.05,.08,cream)
  m.box(1.29,0,1.07,.81,2.06,.09,trim)
  for(const j of [-1,1])m.box(1.29+j*.29,0,1.16,.084,2.08,.04,accent)
  if(p.study==='botany'||p.study==='seed'){
    for(let i=-1;i<=1;i++)m.line(-.55,i*.51,1.11,.4,i*.51+.26,1.11,accent,3)
  }else if(p.study==='sewing'||p.study==='tea'||p.study==='ledger'){
    for(let j=-1;j<=1;j++)m.box(.12+j*.38,0,1.077,.18,2,.033,j?accent:trim)
  }else for(let i=-2;i<=2;i++)m.box(.28,i*.37,1.075,.24,.19,.031,cream)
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
// Upstairs stays a living space. The centre of the desk is always free for
// the journal. Keep inks, samples and hand tools at its ends.
function writingDesk(m,p,id){
  base(m,p,'desk')
  const z=1.31
  folio(m,0,.21,z,p)
  if(['artist','prints','photos','sketch','plans','map','stargazing'].includes(id)){
    m.box(-1.39,0,z,1.22,1.53,.042,cream)
    m.box(-1.39,0,z+.05,.99,1.28,.025,id==='stargazing'?0x233858:blue)
    for(let j=0;j<4;j++){
      m.round(.93+j*.31,-.46,z,.14,.16,[p.trim,p.cloth,cream,brass][j])
      m.round(-1.69+.17*j,.32*Math.cos(j*2),z+.08,.09,.03,cream)
    }
    crock(m,1.53,.32,z,p.wood)
    for(const d of [-1,1])m.line(1.53,.32,z+.37,1.5+d*.34,.32,z+1.11,p.trim)
  }else if(['botany','seed','specimen'].includes(id)){
    bloom(m,-1.4,0,z,p.accent)
    for(const d of [-1,1])jar(m,1.52,d*.43,z,d<0?green:p.trim)
  }else if(id==='sewing'||id==='music'||id==='clay'){
    for(const d of [-1,1])for(let j=-1;j<=1;j++){
      const x=d*1.52,c=[p.accent,p.cloth,brass][j+1]
      if(id==='music')m.box(x,j*.44,z,1+j*.21,.36,.16,j?cream:deep)
      else if(id==='sewing')m.round(x,j*.56,z,.25,.62,c)
      else m.round(x,j*.59,z,.22,.49,c,j?.14:.31)
    }
  }else if(id==='tea'){
    for(let i=-1;i<=1;i++)crock(m,i===0?-1.4:1.43,i*.46,z,i===0?p.trim:cream,!i)
  }else{
    lamp(m,1.49,-.24,z,p)
    if(id==='game'){
      for(const d of [-1,1])m.round(-1.4,d*.39,z,.34,.39,d<0?cream:deep)
    }else for(let i=0;i<4;i++)m.box(-1.47,.06,z+i*.15,1,1.17,.145,[p.accent,p.trim,p.cloth,cream][i])
  }
}

// These pieces have different silhouettes even with all the labels hidden.
// The furniture adapter fits each piece to the collision box in floor-plan.
function serviceDesk(m,p,id){
  const z=1.31
  if(id==='lessons'){
    m.box(0,0,.08,3.84,1.78,.14,p.trim)
    m.box(0,-.16,.22,2.82,1.28,1.04,p.wood)
    m.box(0,.52,.34,2.43,.09,.81,p.trim)
    m.box(0,.58,.66,.44,.07,.21,brass)
    m.box(0,0,1.23,3.83,1.87,.18,tint(p.wood,1.49))
    folio(m,0,0,1.42,p)
    m.tuft(-1.33,.21,1.62,.21,0xd33526)
    m.line(-1.33,.21,1.76,-1.21,.22,1.92,green)
    m.line(.83,.54,1.49,1.71,-.67,1.49,p.trim)
  }else if(id==='ticket'){
    base(m,p,'counter')
    for(const x of [-2,-.74,.74,2])m.box(x,0,z,.14,.18,1.88,p.trim)
    m.box(0,0,3.11,4.32,.49,.22,p.trim)
    for(let i=-5;i<=5;i++)if(Math.abs(i)>=2)m.box(i*.34,0,z,.053,.093,1.84,brass)
    m.box(0,0,2.67,1.42,.18,.4,p.trim)
    m.box(0,.13,2.79,.85,.08,.16,p.accent)
    m.box(0,.43,z,1.28,.85,.08,iron)
    for(const x of [-.3,.23])m.box(x,.44,z+.09,.43,.39,.04,cream)
  }else if(id==='mail'){
    base(m,p,'counter')
    for(let i=-4;i<=4;i++)m.box(i*.42,.96,.79,.41,.09,.21,i%2?cream:p.cloth)
    m.box(-1.41,.06,z,.96,1.28,1.11,p.cloth)
    m.box(-1.41,.04,2.42,1.09,1.37,.13,tint(p.cloth,1.25))
    m.box(-1.41,.71,2.01,.62,.05,.16,deep)
    for(let i=-1;i<=1;i++){
      m.box(.57+i*.77,.16,z,.71,.91,.07,cream)
      m.box(.73+i*.77,-.09,z+.08,.17,.22,.04,p.cloth)
    }
    jar(m,1.46,-.61,z,p.trim)
  }else if(id==='ice'){
    m.box(0,0,.06,4.24,1.84,.96,p.trim)
    for(const d of [-1,1])m.box(0,.94,.59+.19*d,4.22,.04,.098,cream)
    m.box(0,0,1.01,4.36,1.94,.19,ceramic)
    for(let j=-2;j<=2;j++)for(const s of [-1,1]){
      m.box(j*.82,s*.43,1.2,.76,.79,.14,iron)
      m.tuft(j*.82,s*.43,1.37,.33,[0xf3b573,cream,p.cloth,0x8acba4,0x845545][j+2],.63)
    }
    for(const x of [-2,2])m.box(x,-.71,1.2,.11,.13,.98,p.trim)
    m.box(0,-.66,2.17,4.36,.77,.13,cream)
  }else if(id==='tailor'){
    base(m,p,'counter')
    // A cast-iron sewing machine with a brass wheel and a length of indigo under the foot.
    m.box(-.45,0,z,2.06,.94,.12,deep)
    m.box(-1,.27,z+.12,.86,1.42,.04,p.cloth)
    m.box(-1,1,z-.55,.86,.06,.71,p.cloth)
    m.box(-1,1.04,z-.48,.86,.025,.058,cream)
    m.box(.17,0,z+.12,.51,.62,.86,iron)
    m.box(-.49,0,z+.83,1.78,.59,.36,deep)
    m.box(-.49,.31,z+.92,1.56,.03,.05,brass)
    m.box(-1.09,0,z+.56,.4,.49,.33,iron)
    m.line(-1.09,0,z+.17,-1.09,0,z+.61,brass,2)
    m.box(-1.09,0,z+.16,.1,.32,.05,cream)
    for(let k=0;k<12;k++){
      const t=k*Math.PI/6,r=.39
      m.line(.51,r*Math.cos(t),z+.9+r*Math.sin(t),.51,r*Math.cos(t+Math.PI/6),z+.9+r*Math.sin(t+Math.PI/6),brass,3)
      if(k%3===0)m.line(.51,0,z+.9,.51,r*Math.cos(t),z+.9+r*Math.sin(t),iron,2)
    }
    for(const [x,y,h,c] of [[-.26,0,1.19,0xc74437],[1.2,-.49,0,cream],[1.76,-.49,0,p.trim]]){
      m.round(x,y,z+h,.18,.42,c)
      for(const end of [0,.4])m.round(x,y,z+h+end,.23,.054,brass)
    }
    for(let j=0;j<3;j++)m.box(1.43,.4,z+j*.15,1.22,.82,.14,[p.cloth,cream,0xb74435][j])
  }else if(id==='planes'){
    base(m,p,'open')
    for(let j=-1;j<=1;j++)m.box(0,j*.58,z,4.26,.53,.13,tint(p.wood,1.62+j*.19))
    m.box(-.51,0,1.44,1.39,.62,.34,p.trim)
    m.box(-.46,0,1.78,.23,.46,.45,iron)
    m.round(-.94,0,1.79,.16,.24,brass)
    for(let j=0;j<4;j++)m.round(.67+j*.29,.34*Math.cos(j*3),1.46,.23,.084,cream)
  }else if(id==='sails'){
    base(m,p,'open')
    m.box(0,0,z,3.98,1.73,.047,cream)
    for(let j=-3;j<=3;j++)m.box(.47*j,.19*j,z+.06,.39,.045,.025,p.trim)
    for(const d of [-1,1])m.round(d*1.71,-.27,z+.05,.24,.5,d<0?p.accent:p.trim)
    m.box(.23,.59,z+.08,2.13,.22,.05,brass)
  }else if(id==='lamp'){
    m.round(0,0,.05,1.07,.38,iron)
    m.round(0,0,.43,.61,.64,p.trim)
    m.round(0,0,1.07,1,.23,brass)
    for(let j=0;j<7;j++)m.round(0,0,1.3+j*.19,.69+.24*Math.sin(j*.53),.16,j%2?p.accent:cream)
    m.round(0,0,2.64,1,.42,iron,.23)
    m.bulb('reading',0,0,2.09)
    for(const x of [-1.81,1.81])m.round(x,0,0,.31,.97,p.trim)
  }else if(id==='prints'||id==='binding'){
    base(m,p,'open')
    for(const x of [-1.79,.14])m.box(x,0,z,.21,.63,1.62,iron)
    m.box(-.82,0,2.77,2.47,.51,.24,p.wood)
    m.round(-.82,0,1.89,.14,1.39,brass)
    m.box(-.82,0,3.21,1.42,.16,.17,iron)
    m.box(-.82,0,1.44,1.71,1.68,.24,p.trim)
    m.box(-.82,0,1.69,1.43,1.51,.18,cream)
    m.box(-.82,0,1.87,1.68,1.62,.19,p.wood)
    for(let j=0;j<3;j++)m.box(1.28,.09,z+.14*j,1.22,1.21,.137,[p.trim,p.cloth,cream][j])
    if(id==='prints')m.box(1.28,.09,1.74,1.02,.93,.034,iron)
  }else if(id==='music'){
    base(m,p,'open')
    m.box(0,-.56,z,4.29,.74,1.15,p.wood)
    m.box(0,-.16,2.29,4.15,.11,.06,brass)
    for(let j=-8;j<=8;j++){
      m.box(j*.24,.41,z,.22,1.04,.11,cream)
      if(j<8&&![2,6].includes((j+8)%7))m.box(j*.24+.12,.19,z+.12,.13,.57,.09,deep)
    }
    m.box(0,-.09,1.74,1.53,.085,1.03,cream)
    for(let j=0;j<4;j++)m.box(0,-.03,1.92+j*.18,1.29,.06,.057,iron)
  }else if(id==='herbs'){
    m.box(0,0,.09,4.17,1.82,1.49,p.wood)
    for(let j=-2;j<=2;j++)for(let i=0;i<3;i++){
      m.box(j*.8,.91,.17+i*.45,.74,.12,.414,tint(p.wood,1.42))
      m.box(j*.8,.98,.31+i*.45,.28,.07,.14,cream)
    }
    m.box(0,0,1.58,4.39,1.94,.16,p.trim)
    for(let j=0;j<3;j++)jar(m,j*.68-1.65,.1,1.75,j%2?green:brass)
    m.round(.93,0,1.75,.44,.54,ceramic,.69)
    m.line(.92,0,2.18,1.53,0,2.92,p.wood,4)
  }else return false
  return true
}

function counter(m,p,id,desk){
  if(desk)return writingDesk(m,p,id)
  if(serviceDesk(m,p,id))return
  if(id==='stew'||id==='oven'||id==='forge')return range(m,p,id)
  const dining=['breakfast','tea','dining'].includes(id)
  const work=['map','artist','tools','specimen','clay','loom','game'].includes(id)
  base(m,p,dining||work?'open':'counter')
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
  }else if(['cheese','bread','soup','syrup','baskets'].includes(id)){
    m.box(0,0,z,4,1.69,.085,ceramic)
    for(let j=-1;j<=1;j++){
      const x=j*1.32
      if(id==='bread'){
        for(let k=-1;k<=1;k++)m.tuft(x+k*.29,.12,z+.34,.32,j%2?0xc07238:brass,1.34)
      }else if(id==='cheese'){
        m.round(x,.12,z+.09,.58,.42,0xf5b543)
        m.round(x,.12,z+.51,.5,.09,0xffdb79)
      }else if(id==='baskets'){
        for(let k=0;k<5;k++)m.round(x,0,z+.1+k*.11,.48+k*.03,.11,k%2?brass:0xa25b2f)
        m.round(x,0,z+.65,.49,.05,0x70492b)
      }else crock(m,x,0,z+.1,id==='soup'?iron:0xaa6134,true)
    }
  }else if(['blooms','seed','specimen'].includes(id)){
    for(let j=-2;j<=2;j++){
      if(id==='seed'||id==='specimen'){
        m.box(j*.79,0,z,.76,1.43,.27,p.wood)
        for(let k=-1;k<=1;k++)m.tuft(j*.79,k*.41,z+.36,.23,k?green:bottles[j+2],j%2?1.86:.78)
      }else bloom(m,j*.83,(j%2)*.34,z,bottles[j+2])
    }
  }else if(['sky','clay','mill'].includes(id)){
    m.round(0,0,z,.86,.25,id==='mill'?stone:p.wood)
    if(id==='mill'){
      m.round(0,0,z+.26,.81,.44,stone)
      m.round(.32,0,z+.7,.12,.46,iron)
      m.box(.64,0,z+1.1,.81,.16,.12,p.wood)
    }else if(id==='clay'){
      m.round(0,0,z+.27,.39,.6,0xbc6841,.65)
      m.round(0,0,z+.87,.65,.52,0xe49258,.28)
    }else{
      m.tuft(0,0,z+.96,.71,blue)
      for(let j=0;j<16;j++){
        const t=j*Math.PI/8
        m.round(.93*Math.cos(t),0,z+.96+.93*Math.sin(t),.115,.14,brass)
      }
    }
    for(const d of [-1,1])jar(m,d*1.59,.16,z,d===1?p.trim:p.cloth)
  }else if(['loom','tools','chimes'].includes(id)){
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
  }else if(['honey','jam','goods','shells'].includes(id)){
    m.box(0,-.47,z,4.11,.76,.35,p.wood)
    for(let j=-2;j<=2;j++){
      const c=id==='honey'?honey:id==='jam'?(j%2?p.cloth:0x773c51):bottles[j+2]
      jar(m,j*.78,-.45,z+.36,c)
      if(id==='shells')m.tuft(.78*j,.45,z+.17,.32,j%2?cream:0xf89978,.61)
      else jar(m,j*.78,.45,z,c)
    }
  }else{
    if(id==='keys'){
      m.box(-1.31,0,z,1.03,.81,.75,p.trim)
      m.box(-1.31,.32,z+.68,1.13,.25,.36,brass)
      m.round(1.46,.21,z,.38,.18,iron)
      m.round(1.46,.21,z+.17,.34,.36,brass,.12)
    }else if(['artist','photos','map','plans'].includes(id)){
      for(let j=-2;j<=2;j++)m.round(j*.47,-.62,z,.18,.16,bottles[j+2])
      m.box(-1.6,.11,z,.74,.85,.045,cream)
      m.box(-1.6,.11,z+.05,.59,.67,.04,blue)
      crock(m,1.61,0,z,p.trim)
      for(let j=-1;j<=1;j++)m.line(1.61,0,z+.31,1.61+j*.29,0,z+1.23,p.wood)
    }else{
      for(let j=0;j<4;j++)m.box(-1.48,.12,z+j*.137,.98,.96,.132,bottles[j])
      lamp(m,1.52,-.28,z,p)
    }
    folio(m,0,.15,z,p)
  }
}
function localSeating(m,p,id){
  if(id==='school'){
    for(const x of [-1.07,1.07]){
      for(const s of [-1,1]){
        m.box(x+s*.74,-.28,.06,.15,.94,.98,p.trim)
        m.box(x+s*.56,.62,.08,.13,.32,.53,p.wood)
      }
      m.box(x,.61,.57,1.38,.52,.14,p.wood)
      m.box(x,.85,.62,1.38,.13,.57,p.trim)
      m.box(x,-.33,1.04,1.81,1.13,.15,tint(p.wood,1.49))
      folio(m,x,-.35,1.2,p)
    }
  }else if(id==='station'||id==='fairhall'){
    for(const x of [-1.71,0,1.71])m.box(x,0,.05,.14,1.4,.68,iron)
    for(let j=0;j<4;j++){
      m.box(0,-.61+j*.39,.72,4.21,.34,.13,p.wood)
      m.box(0,-.77,.85+j*.22,4.21,.18,.18,id==='station'?p.trim:p.cloth)
    }
    if(id==='station'){
      m.box(1.11,.07,.86,1.21,.78,.81,0xab6233)
      for(const x of [.79,1.45])m.box(x,.07,.86,.1,.82,.84,brass)
      m.box(1.11,.07,1.7,.46,.14,.12,iron)
    }
  }else if(id==='go'||id==='tea'){
    for(const s of [-1,1]){
      m.box(s*1.59,.05,.09,1.14,1.49,.24,p.cloth)
      for(const k of [-1,1])m.box(s*1.59,k*.51,.34,1.14,.08,.04,p.accent)
      m.box(s*.64,0,.12,.16,1.31,.48,p.wood)
      if(id==='tea'){
        for(const k of [-1,1])m.round(s*2.05,k*.59,.09,.089,1.41,brass)
        for(let j=0;j<4;j++)m.box(s*2.05,.01,.79+j*.183,.12,1.27,.093,brass)
      }
    }
    m.box(0,0,.59,1.73,1.69,.13,p.wood)
    if(id==='tea')for(const s of [-1,1])crock(m,.38*s,0,.73,cream)
    else folio(m,0,0,.73,p)
  }else if(id==='inn'||id==='cafe'||id==='ice'){
    for(const s of [-1,1]){
      const x=s*1.55
      m.round(x,0,.05,.51,.55,p.wood)
      m.round(x,0,.6,.64,.27,p.cloth)
      if(id!=='ice'){
        m.box(s*2,0,.65,.28,1.49,.98,p.cloth)
        for(const k of [-1,1])m.box(x,k*.69,.49,1.22,.24,.66,p.trim)
        m.box(x+s*.21,0,.88,.31,.62,.52,p.accent)
      }
    }
    m.round(0,0,.08,.19,.97,brass)
    m.round(0,0,1.05,.81,.15,id==='ice'?cream:p.wood)
    if(id==='inn')bloom(m,0,0,1.21,p.cloth)
    else for(const s of [-1,1])crock(m,s*.35,.07,1.21,id==='ice'?p.cloth:cream)
  }else if(['fondue','canteen','quaygrill'].includes(id)){
    for(const x of [-1.59,1.59])m.box(x,0,.08,.27,1.22,.94,p.wood)
    m.box(0,0,1.02,4.29,1.64,.17,tint(p.wood,1.38))
    for(const y of [-.84,.84])m.box(0,y,.16,3.87,.29,.39,p.trim)
    for(const x of [-1.43,0,1.43]){
      m.box(x,0,1.2,1,1.67,.037,p.cloth)
      m.round(x,0,1.25,.42,.08,cream)
      m.tuft(x,.02,1.38,.26,brass,.53)
    }
  }else return false
  return true
}

function wing(m,p,id){
  if(id==='bed')return bedding(m,p)
  if(id==='sofa'){
    m.box(0,0,.14,4.25,1.73,.58,p.wood)
    m.box(0,-.72,.65,4.18,.43,1.18,p.trim)
    for(const s of [-1,1]){
      m.box(s*.9,.17,.71,1.74,1.32,.28,p.cloth)
      m.box(s*1.97,0,.61,.38,1.84,.7,p.trim)
      m.box(s*1.24,-.31,1,.87,.39,.65,s>0?p.accent:cream)
    }
    return
  }
  if(['stove','oven','range'].includes(id))return range(m,p,id)
  if(id==='lens'){
    for(const d of [-1,1]){
      m.round(d,0,.03,.71,.42,p.wood)
      m.round(d,0,.46,.28,.61,brass)
      for(let i=0;i<6;i++)m.round(d,0,1.08+i*.24,.62+.19*Math.sin(i*.57),.19,i%2?0x7dcddd:cream)
      m.round(d,0,2.51,.66,.14,brass)
    }
    return
  }
  if(['camera','scope','easel'].includes(id)){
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
// A slate hob with an open copper pan, a rinsing basin and a butcher block.
// Mirror the cooking end toward the cook, keeping the board at the entry.
function kitchenette(a,{counter,table,tag},p,hand){
  a.id=tag
  const m=fitted(a,counter)
  base(m,p,'counter')
  m.box(0,0,1.31,4.4,2,.11,stone)
  m.box(1.57*hand,.43,1.43,1.14,.98,.08,iron)
  m.box(1.57*hand,.43,1.52,.99,.85,.045,blue)
  m.line(1.04*hand,.83,1.47,1.04*hand,.83,2.04,brass)
  m.line(1.04*hand,.83,2.04,1.49*hand,.5,2.04,brass)
  m.box(.31*hand,-.31,1.43,1.32,1.33,.1,deep)
  m.round(.31*hand,-.43,1.54,.56,.1,iron)
  m.round(.31*hand,-.43,1.64,.45,.21,0xb95831,.54)
  for(const d of [-1,1])m.box(.31*hand+d*.56,-.43,1.79,.2,.18,.095,brass)
  m.round(.31*hand,-.43,1.85,.465,.022,iron)
  m.box(1.58*hand,-.54,1.43,1.16,.86,.13,0xe9b170)
  for(let i=0;i<3;i++){
    const x=(-1.79+.45*i)*hand
    m.tuft(x,.36,1.65,.26,i===1?0xf9c64a:0xc73a29)
    m.tuft(x,.36,1.89,.115,green)
  }
  crock(m,-1.61*hand,-.45,1.43,p.trim)
  for(let i=-1;i<=1;i++)m.tuft((-1.61+.17*i)*hand,-.45,1.98,.17,green,1.6)
  a.id=tag+1
  const {x,y}=table
  a.bulbs?.push({kind:'table',at:[x,y,3.5]})
  for(const i of [-1,1])for(const j of [-1,1])a.box(x+i*.69,y+j*.52,.06,.14,.14,1,p.wood)
  a.box(x,y,1.04,1.87,1.53,.15,tint(p.wood,1.42))
  a.box(x,y,1.2,.82,1.57,.04,p.cloth)
  for(const i of [-1,1])a.box(x+i*.29,y,1.24,.075,1.55,.025,cream)
  a.round(x+.51*hand,y+.36,1.26,.19,.37,p.trim,8,.13)
  a.tuft(x+.51*hand,y+.36,1.83,.24,0xfed875,.16,1.1)
}
// Low cutaway partitions keep the doors, bedside lamps and linen visible.
// Each bed and its cabinet share the room number used by the desk.
function guestWing(a,{suites,decor,level}){
  const p=decor.scheme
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
    const color=guestQuilt(level,index),y=dir*1.04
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
    if(level===3)crock(top,0,0,1.24,color,true)
    else if((index+level)%2)bloom(top,0,0,1.24,color)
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
// Local origin at the centre of the unrotated footprint. turnArt transforms
// the geometry, bulbs and click targets with the same quarter turn.
export function farmFurniture(art,floor){
  const p=floor.decor.scheme,{wood,trim,cloth,accent}=p
  for(const spot of floor.fixtures){
    if(!spot.piece)continue
    const {piece,kind}=spot
    const a=turnArt(art,piece,piece.box.x,piece.box.y)
    a.id=301+spot.i
    const m=fitted(a,{x:0,y:0,w:2.86,d:1.39})
    const chair=(y,d)=>{
      for(const i of [-1,1])for(const j of [-1,1])a.box(.44*i,y+.28*j,.03,.11,.11,.68,wood)
      a.box(0,y,.63,1.14,.74,.14,0xc48746)
      for(const x of [-.44,0,.44])a.box(x,y+d*.31,.75,.1,.1,.71,wood)
      a.box(0,y+d*.31,1.39,1.12,.13,.15,accent)
    }
    switch(kind){
      case 'bed':
        bedding(m,p)
        break
      case 'meal':
        chair(1.06,1);chair(-1.06,-1)
        base(m,p,'table')
        // Leave both ends free for the basin and the hot pan. The runner
        // stays under the bowl, between the two seats.
        m.box(0,0,1.31,1.55,2.04,.035,cloth)
        for(const d of [-1,1])m.box(d*.65,0,1.345,.072,2.03,.017,cream)
        bloom(m,1.64,-.48,1.31,p.accent)
        crock(m,1.83,.43,1.31,p.trim)
        break
      case 'tv':
        // Veneered CRT, twin aerial, tuning dials and a tiny mountain test card.
        for(const d of [-1,1]){
          a.box(d,0,.03,.19,.86,.62,wood)
          a.line([0,0,2.24],[d*.65,.04,2.95],iron,2)
          a.round(d*.65,.04,2.94,.065,.09,brass)
        }
        a.box(0,0,.55,2.91,1.39,.22,wood)
        a.box(0,0,.76,2.64,1.16,1.58,0x9f5530)
        a.box(0,0,2.32,2.69,1.22,.08,0xe59b57)
        a.box(-.23,.59,.88,1.96,.09,1.34,deep)
        a.box(-.23,.65,1.01,1.72,.06,1.09,0x5fbee4)
        a.box(-.23,.692,1.01,1.72,.035,.22,0x315581)
        a.tri([-.98,.72,1.24],[-.38,.72,1.9],[.25,.72,1.24],cream)
        a.tri([-.38,.73,1.24],[.11,.73,1.67],[.6,.73,1.24],trim)
        for(const z of [1.15,1.29,1.43])a.box(.99,.6,z,.35,.07,.065,deep)
        for(const z of [1.77,2.04])a.box(.98,.63,z,.22,.15,.18,brass)
        a.box(.98,.64,.98,.13,.11,.09,0xd4ff83)
        break
      case 'desk':writingDesk(m,p,'letters');break
      case 'chair':chair(0,-1);break
      case 'sofa':
        a.box(0,0,.17,2.85,1.31,.59,trim)
        a.box(0,-.5,.64,2.83,.35,1.04,0x528571)
        for(const d of [-1,1]){
          a.box(d*.59,.14,.74,1.14,.96,.24,0x83ac81)
          a.box(d*1.29,0,.65,.27,1.32,.61,trim)
          a.box(d*.8,-.21,1,.56,.29,.49,d<0?accent:ceramic)
        }
        break
      case 'books':
        a.box(0,-.23,0,2.83,.87,2.95,wood)
        for(let j=0;j<4;j++){
          a.box(0,0,.12+j*.69,2.87,.96,.09,0xd28f59)
          for(let i=-5;i<6;i++)a.box(i*.232,.25,.21+j*.69,.205,.4,.31+(i+j+8)%3*.1,[cream,blue,cloth,accent,green][(i+j+5)%5])
        }
        break
      case 'chest':
        base(m,p,'counter')
        for(let i=0;i<3;i++){
          a.box(0,.66,.17+.32*i,2.69,.09,.28,0xa65939)
          for(const x of [-.68,.68])a.box(x,.71,.29+.32*i,.26,.09,.066,brass)
        }
        jar(m,-1.43,0,1.32,blue)
        break
      case 'lamp':
        a.round(0,0,0,.44,.14,iron)
        a.round(0,0,.12,.07,1.93,brass)
        a.round(0,0,1.93,.64,.8,0xffc052,10,.36)
        a.round(0,0,1.93,.65,.11,cream)
        a.round(0,0,2.73,.33,.08,brass)
        a.bulbs.push({kind:'standing',at:[0,0,2.34]})
        break
      case 'flowers':case 'palm':{
        const tall=kind==='palm',h=tall?1.16:.68
        a.round(0,0,.06,.34,h,0xb95f41,9,.5)
        a.round(0,0,h,.56,.16,tall?cream:accent)
        for(let i=0;i<7;i++){
          const u=Math.cos(2.7*i)*.41,v=Math.sin(2.7*i)*.41,z=h+.37+(i%3)*(tall?.41:.16)
          a.line([0,0,h],[u,v,z],green,2)
          a.tuft(u,v,z,.32,i%2?0x74a545:green,.2,tall?1.6:.68)
          if(!tall)a.tuft(u,v,z+.18,.18,i%2?ceramic:accent,.11)
        }
        break
      }
      case 'rug':
        a.box(0,0,.067,2.89,2.83,.039,cloth)
        a.box(0,0,.108,2.63,2.58,.015,cream)
        a.box(0,0,.124,2.41,2.37,.015,trim)
        for(let j=-1;j<=1;j++)for(let i=-1;i<=1;i++)a.round(i*.74,j*.74,.14,.29,.015,i===j?accent:cream,4)
        break
      case 'globe':
        a.round(0,0,0,.43,.14,wood)
        a.round(0,0,.12,.11,.71,brass)
        for(let i=-4;i<=4;i++)a.round(0,0,1.39+.137*i,.63*Math.sqrt(1-i*i/22),.145,i===0?brass:blue)
        a.tuft(.28,.46,1.64,.25,0x9bc573,.16)
        a.tuft(-.32,.44,1.21,.18,0x9bc573,.18)
        break
      case 'screen':
        for(const d of [-1,0,1]){
          a.box(d*.94,0,.04,.92,.19,2.93,wood)
          a.box(d*.94,0,.33,.77,.21,2.48,0xf3d192)
          for(const z of [.64,1.29,1.94,2.59])a.box(d*.94,0,z,.79,.23,.046,trim)
          if(d)a.box(d*.94,0,0,.18,1.06,.19,wood)
        }
    }
  }
  art.id=0
}

// The freestanding rail occupies the former fabric rack's existing pick area.
function clothesRail(m,p){
  m.box(0,0,.04,4.18,1.62,.18,p.wood)
  for(const sign of [-1,1]){
    m.box(sign*1.94,0,.22,.14,.15,2.03,p.trim)
    m.round(sign*1.94,0,2.24,.13,.16,brass)
    m.box(sign*1.94,0,.24,.23,1.43,.11,brass)
  }
  m.box(0,0,2.14,4.08,.11,.1,brass)
  for(const [i,c] of [0xd04c3f,0x377867,0xe4a548,0x456299,0xb66889].entries()){
    const x=(i-2)*.76,h=i%2?.7:.48
    m.line(x,0,2.18,x,0,1.97,brass)
    for(const dir of [-1,1]){
      m.line(x,0,1.98,x,.47*dir,1.76,cream)
      m.box(x,.52*dir,1.34,.41,.29,.45,c)
      m.box(x,.52*dir,1.31,.42,.3,.1,cream)
    }
    m.box(x,0,h,.48,.94,1.86-h,c)
    m.box(x,0,h+.07,.5,.95,.065,tint(c,.68))
    m.box(x,0,1.79,.5,.39,.09,cream)
  }
}

export function furnish(a,room,level,beddingColor){
  if(room.floors[level].farm)return farmFurniture(a,room.floors[level])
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
  if(feature==='sofa')wing(fitted(a,side),p,feature)
  else if(!level&&room.house.id==='cloth')clothesRail(fitted(a,side),p)
  else if(!level&&room.house.id==='clinic')examBed(fitted(a,side))
  else if(!level&&room.house.id==='bluehour')velvetBooth(fitted(a,side))
  else{
    const unit=fitted(a,side)
    if(level||!localSeating(unit,p,room.house.id==='home'?'cafe':room.house.id))wing(unit,beddingColor?{...p,cloth:beddingColor}:p,feature)
  }
  if(!level&&room.floors.length===1&&display!=='home'){
    a.id=303
    const note=fitted(a,decor.desk)
    base(note,p,'desk')
    folio(note,0,0,1.31,p)
    if(p.material==='brick'||p.material==='slate')lamp(note,1.42,0,1.31,p)
    else bloom(note,-1.51,0,1.31,p.accent)
  }
  a.id=0
  if(room.kitchen?.level===level){
    kitchenette(a,room.kitchen,p,decor.hand)
    a.id=0
  }else if(!level&&room.fixtures[4]?.kind==='display'){
    for(const item of room.fixtures.slice(4)){
      a.id=301+item.i
      const x=item.i===4?-4.25*decor.hand:5*decor.hand
      corner(a,{x,y:3.76},item.i===4?'c':'b',p)
    }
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
