import {fields,shore,northFence} from './world.js'
import {brass,iron,cream,deep,stone,timber,tint} from './raster.js'
import {lane,bridge,clay as clayLines,pipe,rampRise,sandCourt,pitch,rink} from './venues.js'

const red=0xc3462e,teal=0x367c78,snow=0xeaf7fb
const dot=(x,y,z,r,a)=>[x+r*Math.cos(a),y+r*Math.sin(a),z]
function parasol(A,x,y,c){
  A.box(x,y,0,.085,.085,2.83,timber)
  for(let j=0;j<12;j++)A.tri([x,y,3.05],dot(x,y,2.37,1.72,j*Math.PI/6),dot(x,y,2.37,1.72,(j+1)*Math.PI/6),j%2?cream:c)
  A.tuft(x,y,3.1,.11,brass,0)
}
export function palm(A,x,y,h){
  const tip=[x-.3,y,h]
  for(let i=0;i<19;i++){
    const k=i/19
    A.round(x-.3*k,y,k*h,.24-k*.13,h/19+.05,i%3?0x9f7140:timber,7)
  }
  A.fx=3
  for(let i=0;i<11;i++){
    const a=i*.571,d=2.34+A.r()*.87,mid=dot(tip[0],y,h+.29,d*.52,a)
    const end=dot(tip[0],y,h-1.26*A.r(),d,a)
    for(const s of [-1,1]){
      const side=dot(mid[0],mid[1],h-.02,.39,a+s*Math.PI/2)
      const c=tint(i%2?0x478447:0x567d2e,s===1?1.24:.82)
      A.tri(tip,mid,side,c);A.tri(mid,end,side,c)
    }
  }
  A.fx=0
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
  for(let j=-1;j<=1;j++)A.box(x+1.86*j,y,.1,1.76,11.2,lane.z-.1,0xdebb84)
  for(const k of [-1,1]){
    A.box(x+k*lane.railX,y,0,.19,lane.d,.26,timber)
    A.box(x,y+k*lane.railY,0,lane.w,.16,.22,timber)
    A.box(x,y+k*3.49,.13,5.7,.075,.012,cream)
  }
  // Park spare balls on the rack, outside the playable lane.
  A.box(x-3.31,y+3,.02,.48,2.48,.44,timber)
  for(let j=0;j<5;j++)A.tuft(x-3.31+A.r()*.04,y+2+j*.48+A.r()*.02,.64,.18,j%2?teal:red,.04)
  bench(A,x-1.1,y-6.42);parasol(A,x-2.4,y-7.1,teal)
  for(let j=0;j<3;j++)A.round(x+3.38,y-3+j*.71,0,.32,.58,0x9c744b,8)
}
function oldBridge(A,x,y){
  // A stone diving platform on the western face, and quays for spectators.
  A.box(x-2.36,y,2.24,2.13,1.34,.44,stone)
  A.box(x+bridge.takeoff+.64,y,2.68,2.34,.96,bridge.z-2.68,0xbb8050)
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
    A.tuft(x+bridge.target+Math.cos(a)*1.24,y+Math.sin(a)*1.24,bridge.water+.13,.12,j%2?cream:red,.1)
  }
}
function courtSeat(A,x,y,back=true){
  const frame=0x244748
  for(const side of [-1,1]){
    const u=x+side*1.13
    for(const leg of [-1,1])A.box(u,y+leg*.21,.02,.09,.09,.49,frame)
    A.box(u,y,.47,.12,.65,.09,frame)
    if(back)A.box(u,y-.28,.46,.095,.085,.76,frame)
  }
  for(let i=-1;i<=1;i++)A.box(x,y+i*.214,.55,2.94,.186,.09,i?0xb77b42:0xd69b57)
  if(back)for(const z of [.79,1.04])A.box(x,y-.24,z,2.94,.09,.19,0xbc8147)
  else A.box(x,y+.31,.56,2.98,.052,.085,iron)
}
function clayFence(A){
  const {x,y,half}=northFence
  const low=.23,high=1.92,pitch=half/14
  // Clip both diagonals of the open mesh to the end posts and rails.
  for(let i=-17;i<14;i++){
    const l=Math.max(0,(-14-i)/3),r=Math.min(1,(14-i)/3)
    for(const up of [true,false]){
      const at=t=>[x+(i+3*t)*pitch,y,low+(high-low)*(up?t:1-t)]
      A.line(at(l),at(r),up?0x46605d:0x607571)
    }
  }
  for(const z of [low,high])A.box(x,y,z,2*half,.085,.075,iron)
  for(let i=-14;i<=14;i+=4){
    const u=x+i*pitch
    A.box(u,y,.05,.105,.105,2.04,iron)
    A.box(u,y,2.08,.15,.15,.074,0x758984)
    A.box(u,y,.05,.19,.19,.24,0x264245)
    if(Math.abs(i)===14)for(const z of [low,1.4])A.box(u,y+.33,z,.085,.69,.074,iron)
  }
}
function clay(A,x,y){
  const {base,side,singles}=clayLines
  A.box(x,y,0,clayLines.w,clayLines.d,.052,0x9b5135)
  A.box(x,y,.053,15.28,9.21,.031,0xca6741)
  for(let j=0;j<110;j++){
    A.box(x+A.r()*13.5-6.75,y+A.r()*7.7-3.85,.085,.12+A.r()*.29,.05,.001,tint(0xca6741,.88+A.r()*.3))
  }
  for(const k of [-1,1]){
    for(const [u,v] of [[3.12,singles],[base,side]])A.box(x+u*k,y,.09,.095,2*v,.02,cream)
    for(const v of [singles,side])A.box(x,y+k*v,.09,2*base+.09,.092,.02,cream)
    A.box(x,y+k*3.86,0,.12,.12,1.51,iron)
    A.box(x+k*6.98,y,.07,.09,7.92,.23,0x477461)
    for(let j=-3;j<=3;j++)A.box(x+k*6.98,y+j*1.28,.07,.08,.08,1.48,iron)
    A.line([x+k*6.98,y-3.88,1.4],[x+k*6.98,y+3.88,1.4],iron)
  }
  A.box(x,y,.09,6.28,.094,.022,cream)
  for(let j=-21;j<=21;j++)A.box(x,y+j*.179,.09,.038,.031,1.12,iron)
  for(let j=0;j<7;j++)A.box(x,y,.16+j*.177,.053,7.74,.064,j===6?cream:iron)
  clayFence(A)
  for(const offset of [-2.17,1.84])courtSeat(A,x+offset,y-3.85)
  parasol(A,x+4.91,y-3.94,0x336d70)
}
function ramp(A,x,y){
  for(let i=-30;i<=30;i++){
    const u=i*pipe.lip/30,z=rampRise(u)
    A.box(x+u,y,0,.18,5.6,z+.12,timber)
    A.box(x+u,y,z+.12,pipe.lip/30+.01,pipe.d,pipe.z-.12,i%3?0xc28c56:0xd39b61)
  }
  for(const k of [-1,1]){
    const span=pipe.w/2-pipe.lip,u=x+(pipe.lip+span/2)*k
    A.box(u,y,0,span,pipe.d,pipe.deck-.1,timber)
    A.box(u,y,pipe.deck-.1,span,pipe.d,.1,iron)
    for(let i=-2;i<=2;i++)A.box(u+.29*k,y+1.36*i,2.43,.12,.11,.92,iron)
    A.box(u+.29*k,y,3.32,.11,5.53,.1,iron)
    palm(A,x+5.62*k,y-3.48,4.5)
  }
  for(let j=-1;j<=1;j++)A.box(x+j*.4,y,.21,.31,5.6,.019,j===0?cream:teal)
  courtSeat(A,x,y-3.45,false)
}
function beach(A,x,y){
  // White cord, two paddles and striped towels. Keep the sand and footprints visible.
  for(const i of [-1,1]){
    palm(A,x+i*5.45,y-3.39,i<0?5.64:4.69)
    A.box(x+sandCourt.w/2*i,y,.015,.087,sandCourt.d,sandCourt.z-.015,cream)
    A.box(x,y+sandCourt.d/2*i,.015,sandCourt.w+.11,.08,sandCourt.z-.015,cream)
    A.box(x+2.7*i,y-3.29,.035,2,.79,.035,i===1?red:teal)
    for(let j=-2;j<=2;j++)A.box(x+2.7*i+j*.38,y-3.29,.07,.135,.79,.01,cream)
    A.round(x+2.7*i,y-3.22,.09,.21,.06,timber,8)
    A.box(x+2.41*i,y-3.22,.09,.29,.09,.05,timber)
  }
  parasol(A,x+.6,y-3.33,red)
  A.id=0
  palm(A,24.5,39.2,5.34);palm(A,4.4,41.6,5.9)
  for(let j=0;j<18;j++){
    const u=19.8+Math.sin(j*.35)*.33,v=35.22+j*.29
    A.box(u,v,0,1.63,.255,.055,j%3?0xc08d54:0xd8aa71)
  }
  for(let j=0;j<100;j++){
    const u=5+A.r()*19,v=shore(u)-.9-A.r()*2.48
    A.tuft(u,v,.034,.028+A.r()*.048,A.pick([0xb88956,cream,0xcb9058]),.05,.64)
  }
  for(let j=0;j<24;j++){
    const u=10.8+j*.44,v=shore(u)-1.8+Math.sin(u)*.36
    A.box(u,v+.109*(j%2),.006,.17,.093,.007,0xb49166)
  }
  // Rescue lookout and the sign on the far side of the court.
  const u=6.3,v=39.2
  for(const i of [-1,1])for(const j of [-1,1])A.box(u+i*.86,v+j*.83,0,.18,.19,2.4,timber)
  A.box(u,v,1.94,2.39,2.04,.25,cream)
  A.box(u,v,2.18,2.11,1.96,1.14,0x64aab2)
  for(const i of [-1,1])for(const j of [-1,1])A.box(u+i*.99,v+j*.84,3.3,.105,.105,.84,cream)
  A.box(u,v,4.08,2.79,2.41,.19,red)
  A.box(u,v+1,2.33,.98,.081,.8,cream)
  A.box(u,v+1.1,2.66,.62,.05,.16,red);A.box(u,v+1.1,2.42,.16,.05,.64,red)
  for(let i=0;i<7;i++)A.box(u+1.26,v+.36+i*.25,i*.28,.85,.29,.15,timber)
  for(const [u,v,c] of [[20.65,44.5,red],[10.1,45,0xe8ab2c],[25.6,44,0x4a95a4]]){
    for(let j=-7;j<=7;j++){
      A.box(u,v+j*.22,.045,.79-.57*(j/7)**2,.24,.11,j===4||j===5?cream:c)
      A.box(u,v+j*.22,.16,.071,.24,.025,cream)
    }
  }
  for(let j=0;j<15;j++){
    const u=4+j*1.4,v=shore(u)+3.38
    A.round(u,v,-.08,.19,.26,j%3===0?red:cream,8,.14)
  }
}
export function shoreObject(A,{kind,x,y}){
  if(kind==='beach'){
    A.round(x,y,0,.099,2.86,timber)
    for(let i=0;i<3;i++){
      A.box(x,y,1.22+i*.49,1.91,.19,.42,[teal,red,0xd99c3e][i])
      A.box(x,y+.11,1.39+i*.49,1.22,.065,.073,cream)
    }
  }else if(kind==='shells'){
    for(let i=-2;i<=2;i++){
      A.tuft(x+i*.3,y+(i%2)*.24,.115,.19,i%2?0xf09b74:cream,.06,.68)
      A.line([x+i*.3,y+(i%2)*.24,.27],[x+i*.3+.13,y+(i%2)*.24,.1],0xc46e53)
    }
  }else if(kind==='parasol'){
    parasol(A,x,y,x<0?0xd45339:0x2e9094)
    for(const i of [-1,1]){
      const u=x+i*.93
      A.box(u,y+.12,.17,.83,1.87,.17,timber)
      for(let j=-2;j<=2;j++){
        const c=j%2?cream:0x339ba8
        A.box(u+j*.161,y+.46,.35,.16,1.18,.05,c)
        A.box(u+j*.161,y-.19,.35,.16,.19,.78,c)
      }
    }
  }else{
    A.round(x,y,0,.79,.38,0xd19b58)
    for(let j=0;j<4;j++){
      const u=x+.52*Math.cos(j*1.57),v=y+.52*Math.sin(j*1.57)
      A.round(u,v,.21,.29,.63,0xeabc76,8,.22)
      for(let k=0;k<4;k++)A.box(u+.155*Math.cos(k*1.57),v+.155*Math.sin(k*1.57),.83,.119,.12,.16,0xeabc76)
    }
    A.round(x-.92,y,.02,.29,.46,red,8,.35)
    A.round(x-.92,y,.49,.31,.04,0x813636,8)
  }
}
function wicket(A,x,y){
  // Firm sand between the creases, with chalk corners and a low timber
  // windbreak on the landward side. Keep both wicket positions unchanged.
  A.box(x,y,0,pitch.w,pitch.d,.075,0xe7bf82)
  A.box(x,y,.08,11.23,2.08,.016,0xdab074)
  for(const i of [-1,1])for(const j of [-1,1]){
    const u=x+i*(pitch.w/2-.18),v=y+j*(pitch.d/2-.18)
    A.box(u-i*.46,v,.076,1,.074,.013,cream)
    A.box(u,v-j*.34,.076,.074,.74,.013,cream)
  }
  for(const k of [-1,1]){
    for(let j=-1;j<=1;j++)A.box(x+k*4.73,y+.21*j,.087,.086,.076,.93,cream)
    A.box(x+k*4.73,y,1,.11,.52,.08,brass)
    A.box(x+k*4.19,y,.1,.08,2.39,.012,cream)
  }
  for(let j=-6;j<=6;j++)A.box(x+j,y-2.91,0,.13,.14,.67+.14*A.r(),timber)
  for(const h of [.22,.48])A.box(x,y-2.91,h,12.22,.11,.14,0xb57b48)
  A.line([x-5.9,y-2.91,3.92],[x+5.9,y-2.91,3.92],deep)
  for(let k of [-1,1])A.box(x+5.9*k,y-2.91,0,.14,.14,4.1,timber)
  for(let j=-6;j<=6;j++){
    const c=[red,teal,brass,cream][(j+6)%4]
    A.tri([x+.84*j-.31,y-2.91,3.92],[x+.84*j+.31,y-2.91,3.92],[x+.84*j,y-2.91,3.26],c)
  }
}
function snowPark(A,x,y){
  // Uneven drifts run into the fir belt, clear of the lane at the east gate.
  for(let i=0;i<74;i++){
    const a=i*Math.PI/37,c=Math.cos(a),s=Math.sin(a)
    const u=x+Math.sign(c)*Math.sqrt(Math.abs(c))*6.07,v=y+Math.sign(s)*Math.sqrt(Math.abs(s))*4.21
    A.tuft(u,v,.06,.44+.65*(.5+.5*Math.sin(i*2.03)),i%4?snow:0xc1d9eb,.26,.32)
  }
  A.box(x,y,0,rink.w,rink.d,rink.z,0xd3e3ee)
  for(const side of [-1,1]){
    const u=x+6.88,v=y+side*2.7
    A.box(u,v,0,.135,.135,3.48,timber)
    A.round(u,v,3.46,.114,.16,brass)
    A.tri([u,v,3.38],[u,v,2.54],[u+.96,v,3.14],side>0?red:teal)
    A.tuft(u,v,.1,.43,snow,.29,.54)
  }
  for(const k of [-1,1]){
    snowPine(A,x+5.56*k,y-3.63)
    for(let j=-6;j<=6;j++){
      A.tuft(x+j*.93,y+k*4.25,.25,.46+A.r()*.35,snow,.71)
      if(Math.abs(j)<3)A.tuft(x+j*.62+k*1.49,y+k*1.55,.42,.49,snow,.54)
    }
  }
  for(const [i,offset] of rink.snowmen.entries()){
    const u=x+offset,v=y+rink.row
    A.tuft(u,v,.65,.77,snow,.17)
    A.tuft(u,v,1.58,.58,cream,.12)
    A.round(u,v,1.19,.63,.16,[red,teal,brass][i])
    A.box(u,v,2.05,.8,.75,.43,iron)
    A.box(u,v+.54,1.6,.13,.39,.13,red)
  }
}
export function grounds(A){
  const draw=[lawn,oldBridge,null,clay,ramp,beach,wicket,snowPark]
  for(const field of fields){
    if(field.roof)continue
    A.id=401+field.i
    draw[field.i](A,field.x,field.y)
  }
  A.id=0
}
