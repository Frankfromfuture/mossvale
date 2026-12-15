import {cottageWalls,ornaments,fabric} from './cottage.js'
import {Art,brass,cream,deep,timber,iron,stone,tint,mix} from './raster.js'
import {pot,crate,seat} from './scenery.js'

function shelves(a,x,y,z,goods){
  a.box(x,y,z,2.2,.62,2.62,timber)
  for(let i=0;i<3;i++){
    a.box(x,y+.42,z+i*.8+.08,2.31,.56,.09,0xce965c)
    for(let j=0;j<6;j++){
      const u=x-1+j*.35,h=z+i*.8+.17,c=a.pick(goods)
      a.box(u,y+.44,h,.26,.33,.41+a.r()*.29,c)
    }
  }
}

// Room coordinates are local. Low walls on the two open sides leave the entrance visible.
const bedIds=['home','inn','clinic']
function bed(a,x,y,c){
  a.box(x,y,.12,2.12,4.25,.49,timber)
  a.box(x,y,.63,2.12,4.21,.28,cream)
  a.box(x,y+.62,.93,2.1,2.83,.19,c)
  for(let j=0;j<3;j++)a.box(x,y+1.24+j*.26,1.13,2.06,.09,.02,cream)
  a.box(x,y-1.4,.93,1.73,.8,.19,0xfff7d9)
}
function detailsAtLeft(a,b,c=b.roof){
  const id=b.style||b.id,x=-5.07,y=.05
  if(b.id==='farmstead'){
    a.box(x,y,.08,1.95,3.66,1.35,stone)
    a.box(x,y,1.42,2.14,3.79,.16,iron)
    a.box(x-.53,y-1.27,1.51,.69,.64,2.51,iron)
    a.box(x+1,y,.32,.07,1.12,.73,timber)
    for(let i=-2;i<=2;i++)a.tuft(x+1.05,y+i*.175,.56,.116,i%2?0xf9a233:0xf46125,.5,1.42)
    a.round(x,y+.13,1.56,.67,.51,iron,10,.62)
    a.round(x,y+.13,2.07,.54,.032,0xf4b84e)
    for(const j of [-1,1])a.box(x,y+.13+j*.68,1.92,.21,.24,.12,brass)
    return
  }
  if(bedIds.includes(id))return bed(a,x,y,id==='clinic'?0x8fb6ad:c)
  if(['cafe','school','station'].includes(id)){
    seat(a,x,-1.42);seat(a,x,1.84)
    a.round(x,y,0,.16,.82,timber,8);a.round(x,y,.83,1,.14,0xbf935b)
    a.round(x,y,.98,.28,.34,cream);return
  }
  if(id==='stars'||id==='beacon'){
    a.round(x,0,0,.52,.32,iron);a.round(x,0,.3,.137,1.4,brass)
    for(let j=0;j<13;j++)a.round(x,j*.18-.98,2.15-j*.07,j<2?.48:.36,.51,j%4?iron:brass)
    a.tuft(x,1.24,1.56,.33,0x568489,.02);return
  }
  if(id==='bread'||id==='fish'){
    a.box(x,0,0,2,3,1.14,0x99573a);a.box(x,0,1.13,2.14,3.13,.17,iron)
    a.box(x+1,0,.19,.07,1.8,.74,deep)
    for(let i=-2;i<=2;i++)a.tuft(x+1,.24*i,.4,.17,0xff9433,.25,1.4)
    if(id==='fish'){a.round(x,0,1.35,.69,.78,iron);a.round(x,0,2.15,.57,.07,brass)}
    else for(let j=-1;j<=1;j++)a.tuft(x,j,1.46,.39,brass,.14,.65)
    return
  }
  if(id==='mill'||id==='wood'||id==='boat'){
    for(let j=0;j<4;j++){
      if(id==='mill')a.round(x,j-1.5,0,.51,1.03,0xc29c5a,8,.36)
      else crate(a,x,j-1.5,.1,.96)
    }
    if(id==='boat')for(let j=-8;j<=8;j++)a.box(x,y+j*.24,1.05,.35+1.54*(1-(j/8)**2),.24,.24,0xaf723e)
    return
  }
  for(let j=-1;j<=1;j++){
    a.box(x,j*1.44,0,1.94,1.35,1.15,timber)
    if(['bee','hall'].includes(id)){
      a.box(x,j*1.44,1.15,1.91,1.35,.93,0xd4923e)
      a.box(x+1,j*1.44,1.47,.11,.32,.24,iron)
    }else if(id==='flower')pot(a,x,j*1.44,1.19,[0xd24536,0xf2b446,cream][j+1])
    else for(let k=0;k<5;k++)a.box(x,j*1.44-.51+.25*k,1.18,.87,.21,.51+a.r()*.43,a.pick([c,0x456264,brass,cream]))
  }
}
function staircase(a,room,level){
  const paired=room.floors.length===3&&level===1
  for(const spot of room.floors[level].fixtures){
    if(!spot.steps)continue
    a.id=301+spot.i
    const x=room.local(spot).x,w=paired?.97:1.97,up=spot.steps>0
    const rise=up?room.pitch/room.house.scale:0
    a.box(x,0,.04,w+.14,4.36,.08,deep)
    for(let j=0;j<10;j++){
      const y=1.925-.428*j,h=rise*(j+1)/10
      if(up)a.box(x,y,.1,w,.429,h,0x935739)
      const edge=up?0xe7b575:tint(0xbe8c60,.31+j*.067)
      a.box(x,y,h+.127,w+.04,.389,.074,edge)
      a.box(x,y+.192,h+.142,w+.06,.044,.045,tint(edge,.76))
      if(j%3===0)a.box(x+w*.48,y,h+.16,.098,.1,.73,timber)
    }
    a.line([x+w*.48,1.96,.9+.1*rise],[x+w*.48,-1.98,rise+.9],timber,3)
    a.line([x+w*.48,1.96,1+.1*rise],[x+w*.48,-1.98,rise+1],0xd79b53,1)
    a.round(x+w*.48,1.96,1+.1*rise,.14,.15,brass,8)
  }
}

function bedroom(a,room,level){
  const b=room.house,cloth=[0x477777,0xb95642,0x52648d,0x87764b,0x964a65][(b.i+2*level)%5]
  // A lit casement over the writing desk, framed prints and a bedside shelf.
  a.box(0,-5,1.23,4,.24,2.52,timber)
  a.box(0,-4.85,1.32,3.72,.08,2.35,0x89bbc1)
  for(const i of [-1,0,1])a.box(i*1.75,-4.76,1.32,.11,.12,2.4,cream)
  a.box(0,-4.75,3.39,3.8,.12,.09,cream)
  for(const sign of [-1,1]){
    for(let j=0;j<5;j++)a.box(sign*(1.76+.17*j),-4.65,1.09,.23,.24,2.92,tint(cloth,j%2?.79:1.05))
    a.box(sign*2.13,-4.49,1.91,.96,.08,.13,brass)
    a.box(sign*4.34,-4.88,1.81,1.74,.16,1.48,timber)
    a.box(sign*4.34,-4.77,1.95,1.48,.08,1.21,cream)
    a.box(sign*4.34,-4.69,2.1,1.21,.04,.84,0x739d9e)
    a.box(sign*4.34,-4.65,2.1,1.21,.05,.29,0x48705d)
    a.box(sign*4.34+.2,-4.63,2.57,.24,.05,.23,0xf8d57a)
  }
  a.box(0,-4.67,1.26,4.21,.5,.16,0xaf7747)
  pot(a,1.22,-4.5,1.45,0xffaa72)
  a.box(-.28,.86,.03,7.12,6,.035,cloth)
  a.box(-.28,.86,.067,6.78,5.6,.02,cream)
  a.box(-.28,.86,.09,6.4,5.24,.02,mix(cloth,cream,.2))
  for(let i=-3;i<=3;i++)for(const sign of [-1,1])a.box(i*.84-.24,.86+sign*2.25,.112,.44,.14,.025,cream)
  a.id=302
  bed(a,-5.07,0,cloth)
  a.box(-5.07,-2.08,.36,2.31,.21,1.34,timber)
  for(const sign of [-1,1])a.box(-5.07+sign*1.07,-2.06,.12,.14,.23,1.82,brass)
  for(let i=-1;i<=1;i++)a.box(-5.07+i*.54,.37,1.15,.24,.26,.025,0xffdea0)
  a.box(-5.07,-3.05,.09,1.66,1.16,.93,timber)
  a.round(-5.09,-3.07,1.02,.12,.54,brass)
  a.round(-5.09,-3.07,1.56,.49,.5,0xffd479,8,.31)
  a.id=301
  a.box(0,-.5,.1,4.38,1.29,1.02,timber)
  for(const x of [-1.56,1.56]){
    a.box(x,.16,.27,.97,.08,.68,0xb37646)
    a.box(x,.23,.63,.25,.1,.09,brass)
  }
  a.box(0,-.5,1.12,4.65,1.51,.16,0xd09b60)
  for(let j=0;j<3;j++)a.box(-1.51,-.54,1.28+j*.145,1,.66,.14,[cloth,cream,0x52526b][j])
  for(const i of [-1,1])a.box(.31*i,-.3,1.28,.61,.86,.07,0xffedc1)
  a.round(1.6,-.73,1.28,.21,.36,0x3e6f7a)
  a.line([1.6,-.73,1.58],[1.82,-.72,2.19],cream,2)
  a.id=0
  pot(a,-4.98,3.4,.03,0xe57779)
}

export function makeRoom(room,level=0){
  const b=room.house
  const home=room.cottage
  const a=new Art(380,248,147,b.i+1041),c=home?fabric[home.rug]:b.roof,id=b.style||b.id
  const wall=home?mix(fabric[home.wall],cream,.63):b.wall
  const stocks=[c,b.wall,0x56806b,0xb05839,0xe1a249,cream]
  a.box(0,0,-.45,13.5,10.84,.45,timber)
  for(let i=0;i<24;i++){
    const y=-5.16+i*.45
    a.box(0,y,-.01,13.46,.43,.023,tint(id==='bath'?0x967f72:0xb9895e,.9+.22*a.r()))
    for(let j=-2;j<=2;j++)a.box(j*3.1+i%2*1.4-.8,y,.014,.036,.41,.013,timber)
  }
  a.box(-6.6,0,0,.31,10.73,4.06,wall);a.box(0,-5.24,0,13.37,.31,4.06,wall)
  for(const h of [.06,3.94]){
    a.box(-6.58,0,h,.38,10.78,.25,timber);a.box(0,-5.23,h,13.41,.36,.25,timber)
  }
  for(let j=0;j<3;j++){
    const y=j*3.44-3.53
    a.box(-6.39,y,1,.14,2.25,2.48,timber)
    a.box(-6.26,y,1.13,.11,2.05,2.14,0x94c6c6)
    a.box(-6.16,y,1.15,.11,.12,2.2,cream);a.box(-6.16,y,2.23,.12,2.05,.12,cream)
    a.box(-6.18,y,.93,.51,2.31,.17,timber)
  }
  if(level){
    bedroom(a,room,level)
    staircase(a,room,level)
    a.id=0
    a.box(0,5.24,.02,13.45,.25,.34,timber)
    for(const i of [-6,0,6])a.box(i,5.26,.3,.21,.22,.71,0xb68456)
    a.box(0,5.24,.99,13.45,.16,.12,0xb68456)
    return a.finish()
  }
  for(let j=-2;j<=2;j++)if(!home||Math.abs(j)===2)shelves(a,j*2.54,-5,.19,stocks)
  a.box(.14,1.1,.03,6.85,5.6,.02,c);a.box(.14,1.1,.05,6.45,5.2,.013,mix(c,cream,.54))
  a.box(.14,1.1,.07,6.13,4.87,.014,mix(c,cream,.17))
  for(let i=-3;i<=3;i++)a.box(i*.81,3.14,.09,.35,.16,.01,cream)
  a.id=301
  if(home)cottageWalls(a,home)
  else if(b.id==='farmstead'){
    for(const u of [-1.77,1.77])for(const v of [-1,0])a.box(u,v,0,.24,.24,1.05,timber)
    a.box(0,-.5,1,4.62,1.58,.23,0xb07244)
    a.box(0,-.5,1.24,1.32,1.66,.035,cream)
    for(let j=-2;j<=2;j++)a.box(.26*j,-.5,1.28,.075,1.67,.022,0xc85742)
    for(const u of [-1.39,1.39]){
      a.round(u,-.48,1.24,.59,.08,cream,12)
      a.tuft(u,-.48,1.47,.38,brass,.12,.55)
      a.round(u+.52,-.76,1.26,.15,.32,0x387d83)
    }
    pot(a,0,-.6,1.32,0xfb6445)
  }
  else if(id==='bath'){
    for(let j=0;j<3;j++)a.round(0,-.5,.12+.24*j,2.16-.12*j,.24,stone,14)
    a.round(0,-.5,.86,1.78,.029,0x70c2b7,14)
  }else{
    a.box(0,-.5,.09,4.52,1.47,1.09,timber)
    for(let j=-4;j<=4;j++)a.box(j*.48,.236,.2,.42,.09,.84,0x95694b)
    a.box(0,-.5,1.16,4.76,1.64,.17,0xd4a46a)
    for(let j=-2;j<=2;j++){
      const u=j*.83
      if(id==='flower')pot(a,u,-.51,1.34,a.pick(stocks))
      else if(id==='bread')a.tuft(u,-.51,1.56,.34,brass,.08,.72)
      else if(id==='mill')a.round(u,-.51,1.35,.42,.36,stone)
      else if(['bee','cafe','fish','clinic','home'].includes(id))a.round(u,-.51,1.35,.23,.55,id==='bee'?brass:a.pick(stocks))
      else a.box(u,-.54,1.35,.71,.83,.06+a.r()*.29,a.pick(stocks))
    }
  }
  a.id=302;detailsAtLeft(a,b,home?fabric[home.bedding]:b.roof)
  a.id=303
  if(home)ornaments(a,home)
  else if(room.floors.length>1)staircase(a,room,0)
  else{
    a.box(5.18,.24,0,1.65,2.82,.94,timber)
    a.box(5.18,.24,.94,1.85,2.99,.17,0xd1a572)
    a.box(5.17,.25,1.11,1.19,.92,.12,cream)
    a.box(5.18,.25,1.25,.075,.86,.01,timber)
    pot(a,5.18,-.71,1.12)
  }
  a.id=0;pot(a,4.93,3.84,.01)
  for(const i of [-1,1]){
    a.box(i*4.12,5.27,0,5.16,.27,.36,timber)
    a.box(i*1.53,5.22,0,.22,.28,1.31,0x855439)
  }
  a.id=304;a.box(0,5.05,.02,2.77,1.05,.11,0xd4bd8e)
  a.box(0,5.72,-.32,2.98,.47,.27,stone)
  return a.finish()
}
