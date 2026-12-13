import {Art,brass,cream,deep,timber,iron,stone,tint,mix} from './raster.js'
import {pot,crate,seat} from './scenery.js'

export function face(p){
  const hair=['#633d2d','#87442c','#322728','#b6a593','#51332d'][p.i%5]
  const skin=['#e9ae78','#be784b','#f4c293','#d39058','#f1bc88'][p.i%5]
  const shirt='#'+p.color.toString(16).padStart(6,'0')
  const cap=p.i%4===0||p.i===7,specs=[1,3,9,12,14,22].includes(p.i)
  const brim=p.i===7?'#508caa':'#efc981'
  return '<svg viewBox="0 0 20 24" class="face" shape-rendering="crispEdges" aria-hidden="true">'+
    '<path fill="#382535" d="M6 2H14V3H16V5H17V9H18V13H16V15H14V17H17V18H19V20H20V24H0V20H1V18H3V17H6V15H4V13H2V9H3V5H4V3H6Z"/>'+
    '<path fill="'+hair+'" d="M6 3H14V4H16V6H17V14H3V6H4V4H6Z"/>'+
    '<path fill="'+skin+'" d="M6 6H12V7H15V9H17V12H15V14H13V16H12V19H8V16H7V14H5V12H3V9H5V7H6Z"/>'+
    '<path fill="#c06647" d="M5 12H7V13H5ZM13 12H15V13H13ZM9 14H11V15H9Z"/>'+
    '<path fill="#362c29" d="M7 9H8V11H7ZM12 9H13V11H12Z"/>'+
    (specs?'<path fill="none" stroke="#3e3140" d="M5.5 8.5h4v3h-4ZM10.5 8.5h4v3h-4ZM9 9.5h2"/>':'')+
    '<path fill="'+shirt+'" d="M6 17H8V18H12V17H14V18H16V19H18V21H19V23H1V21H2V19H4V18H6Z"/>'+
    '<path fill="#fff2c9" d="M6 17H8V18H10V19H8V20H7V19H6ZM12 17H14V19H13V20H12V19H10V18H12ZM10 21H11V22H10Z"/>'+
    (cap?'<path fill="'+brim+'" d="M5 2H15V5H18V7H2V5H5Z"/><path fill="#ffdf79" d="M9 3H11V5H9Z"/>':
      '<path fill="'+hair+'" d="'+['','M5 5H13V7H10V8H8V9H5Z','M10 5H15V9H13V8H12V7H10Z','M5 5H15V8H13V7H10V8H7V7H5Z'][p.i%4]+'"/>')+'</svg>'
}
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
function detailsAtLeft(a,b){
  const {id,roof:c}=b,x=-5.07,y=.05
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
export function makeRoom(b){
  const a=new Art(380,248,147,b.i+1041),{id,roof:c}=b
  const stocks=[c,b.wall,0x56806b,0xb05839,0xe1a249,cream]
  a.box(0,0,-.45,13.5,10.84,.45,timber)
  for(let i=0;i<24;i++){
    const y=-5.16+i*.45
    a.box(0,y,-.01,13.46,.43,.023,tint(id==='bath'?0x967f72:0xb9895e,.9+.22*a.r()))
    for(let j=-2;j<=2;j++)a.box(j*3.1+i%2*1.4-.8,y,.014,.036,.41,.013,timber)
  }
  a.box(-6.6,0,0,.31,10.73,4.06,b.wall);a.box(0,-5.24,0,13.37,.31,4.06,b.wall)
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
  for(let j=-2;j<=2;j++)shelves(a,j*2.54,-5,.19,stocks)
  a.box(.14,1.1,.03,6.85,5.6,.02,c);a.box(.14,1.1,.05,6.45,5.2,.013,mix(c,cream,.54))
  a.box(.14,1.1,.07,6.13,4.87,.014,mix(c,cream,.17))
  for(let i=-3;i<=3;i++)a.box(i*.81,3.14,.09,.35,.16,.01,cream)
  a.id=301
  if(id==='bath'){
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
  a.id=302;detailsAtLeft(a,b)
  a.id=303
  if(id==='inn'){
    for(let i=0;i<7;i++)a.box(5.19,1.64-i*.42,0,1.85,.42,.4*(i+1),i%2?timber:0x995d3d)
  }else{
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
