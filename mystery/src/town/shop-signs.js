import {mix,tint,X,Y,Z,brass,iron,cream} from './raster.js'
import {roof} from './rooftop.js'

// Five-column cast letters. Each row is a bit mask, read from the left.
const type={
  A:[14,17,17,31,17,17,17],D:[30,17,17,17,17,17,30],E:[31,16,16,30,16,16,31],
  F:[31,16,16,30,16,16,16],G:[14,17,16,23,17,17,14],H:[17,17,17,31,17,17,17],
  I:[31,4,4,4,4,4,31],L:[16,16,16,16,16,16,31],N:[17,25,25,21,19,19,17],
  O:[14,17,17,17,17,17,14],P:[30,17,17,30,16,16,16],R:[30,17,17,30,20,18,17],
  T:[31,4,4,4,4,4,4],U:[17,17,17,17,17,17,14],Z:[31,1,2,4,8,16,31]
}
function letter(dot,x,y,ch,c){
  type[ch].forEach((bits,j)=>{
    for(let i=0;i<5;i++)if(bits&(16>>i)){
      for(let dy=0;dy<2;dy++)for(let dx=0;dx<2;dx++)dot(x+i*2+dx,y+j*2+dy,c)
    }
  })
}

// The enamel surface has its own material. Write through the building depth
// buffer so eaves, pedestrians, roof cutaways and map picking stay aligned.
function plaque(A,x,y,z,w,h,base,blade=false){
  const [u,v]=A.at(x,y,z)
  const dot=(i,j,c,mat=13)=>{
    if(i<0||j<0||i>=w||j>=h)return
    const dx=i-(w-1)/2,dy=j-(h-1)/2
    const col=Math.floor(u+dx),row=Math.floor(v+dy+(blade?0:dx*Y/X))
    A.put(row*A.w+col,z-dy/Z,c,mat)
  }
  for(let j=0;j<h;j++)for(let i=0;i<w;i++){
    const a=Math.min(i,w-1-i),b=Math.min(j,h-1-j)
    const d=Math.min(a,b,a+b-(blade?5:3))
    if(d<0)continue
    const c=d===0?0x362331:d===1?(j<h/2?0xffdf92:0x9b622c):d===3?brass:tint(base,1.14-.31*j/h)
    dot(i,j,c)
  }
  return dot
}

// Project the top of the enamel onto the front corner of the terrace.
// The sign stands out from the wall, so its mount needs the same vertical lift.
const inset=.33,projection=1.19,rows=104
export const hotelSignHeight=roof.z+((inset+projection)*Y-(rows-1)/2)/Z
function hotel(A,b){
  const x=b.x-b.w/2+inset,y=b.y+b.d/2,z=hotelSignHeight
  // A pair of scrolled iron brackets hold the projecting enamel blade.
  for(const h of [z-2.81,Math.min(z+2.85,b.h-.51)]){
    A.box(x,y+.6,h,.15,1.35,.16,iron)
    A.line([x,y+.1,h-.58],[x,y+1.1,h],brass,2)
    A.box(x,y+.1,h-.22,.37,.22,.73,iron)
  }
  const dot=plaque(A,x,y+projection,z,23,rows,0x123e43,true)
  for(const [i,c] of [...'HOTEL'].entries()){
    letter(dot,7,18+16*i,c,0x74392d)
    letter((x,y)=>dot(x,y,0xffe5a0,12),6,17+16*i,c,cream)
  }
  for(let i=0;i<5;i++){
    dot(11,8+i,cream,12);dot(9+i,10,cream,12)
    dot(11,95+i,brass);dot(9+i,97,brass)
  }
  for(const x of [2,20])for(let j=8;j<99;j+=6)dot(x,j,0xffc456,12)
  A.round(x,y+projection,z+3.51,.12,.29,brass,7,.04)
}

function neon(A,b,y){
  const w=74,h=32,dot=plaque(A,b.x,y,4.17,w,h,0x221c35)
  // Distances to bent tubing give a narrow white core and coloured falloff.
  const tube=(paths,colour,centre,thickness)=>{
    const dist=new Float32Array(w*h).fill(10)
    for(const path of paths)for(let j=2;j<path.length;j+=2){
      const x=path[j-2],y=path[j-1],dx=path[j]-x,dy=path[j+1]-y
      for(let v=2;v<h-2;v++)for(let u=2;u<w-2;u++){
        const t=Math.max(0,Math.min(1,((u-x)*dx+(v-y)*dy)/(dx*dx+dy*dy)))
        const k=v*w+u
        dist[k]=Math.min(dist[k],Math.hypot(u-x-dx*t,v-y-dy*t)/thickness)
      }
    }
    for(let i=0;i<dist.length;i++){
      const d=dist[i]
      if(d>3.5)continue
      const c=d<1?mix(centre,colour,d*d):mix(0x251833,colour,.95*Math.exp((1-d)*1.33))
      dot(i%w,i/w|0,c,12)
    }
  }
  tube([[6,11,21,11,14,18,6,11],[14,18,14,22],[10,23,18,23],[16,14,20,7]],0x1ddbe2,0xb8fff6,1)
  tube([[27,24,27,8,34,8,37,10,37,14,34,16,27,16],[34,16,38,18,38,22,35,24,27,24],
    [42,24,47,8,49,8,54,24],[44,19,52,19],
    [58,24,58,8,65,8,68,11,68,15,65,17,58,17],[62,17,68,24]],0xff205d,0xffdee3,1.38)
  for(let i=6;i<=67;i++){
    dot(i,3,0xfa3666,12);dot(i,28,0xfa3666,12)
  }
  for(const i of [9,10,11])for(const j of [8,9])dot(i,j,0xff634f,12)
}

function restaurant(A,b,y){
  const {sign}=b,w=sign.length*12+26
  const base={fondue:0x912c2d,pizzeria:0x174938,quaygrill:0x173957}[b.id]
  const dot=plaque(A,b.x,y,3.91+(b.signLift??0),w,25,base)
  for(const [i,ch] of [...sign].entries()){
    letter(dot,23+i*12,6,ch,0x351e22)
    letter(dot,22+i*12,5,ch,0xffedb8)
  }
  for(let j=5;j<20;j++)dot(19,j,brass)
  const colours={w:cream,g:0xffbf41,r:0xff5537,b:0x65e1ec,l:0x8fcd55}
  const mark={
    fondue:['...w..w....','..w..w...w.','...w..w.w..','.......w...','..ggggggg..','wwwwwwwwwww','.wwwwwwwww.','..wwwwwww..','...ggggg...','.....r.....','....rgr....','..wwwwwww..'],
    pizzeria:['...ggggg...','..ggggggg..','.ggwwwwwgg.','.wrrwwwllw.','..rrwggww..','..wwwwrrw..','...lgwrr...','...wlwwg...','....wrw....','....ggw....','.....g.....'],
    quaygrill:['....bb.....','...bbb.....','..wwwwww..b','.wwwwwwwwbb','ww.wwwwwwwb','wwwwwwwwwbb','.bbbbbbb..b','...bbb.....','....b......','...........','.gg..gg..gg','g..gg..gg..']
  }[b.id]
  mark.forEach((line,j)=>[...line].forEach((k,i)=>{if(k!=='.')dot(6+i,6+j,colours[k])}))
}

// Paired dress forms sit on the window ledges, clear of the centre door.
function dressWindow(A,x,y,coat,skirt){
  A.box(x,y,.57,1.93,.6,.13,0x634433)
  A.round(x,y,.7,.29,.06,brass,8)
  A.round(x,y,.76,.052,1.24,brass,8)
  A.round(x,y,1,.51,.44,coat,10,.27)
  A.round(x,y,1.44,.27,.38,skirt,10,.39)
  A.round(x,y,1.82,.39,.12,skirt,10,.14)
  A.round(x,y,1.94,.14,.13,cream,8)
  A.round(x,y,1.41,.29,.08,brass,10)
  for(const k of [-1,1]){
    A.box(x+k*.41,y,1.58,.2,.32,.26,skirt)
    A.line([x+k*.18,y+.19,1.94],[x,y+.4,1.73],cream,2)
  }
  for(let j=0;j<2;j++)A.box(x,y+.36,1.52+j*.12,.055,.06,.055,brass)
}
export function shopSign(A,b){
  if(b.id==='inn')return hotel(A,b)
  if(b.id==='cloth'){
    const x=b.x+b.w*.36,f=b.y+b.d/2
    dressWindow(A,b.x-b.w*.29,f+.38,0x274575,0x527dae)
    dressWindow(A,b.x+b.w*.29,f+.38,0xb43742,0xdf7153)
    A.box(x,f+.68,4.57,.13,1.45,.13,iron)
    A.line([x,f+.1,4.99],[x,f+1.17,4.57],brass,2)
    A.box(x,f+1.34,4.15,.1,.1,.45,brass)
    const stamp=plaque(A,x,f+1.34,3.51,29,27,0x265175,true)
    const shirt=['  ###   ###  ',' ### ### ### ','#############','#############','## ####### ##','   #######   ','   #######   ','   #######   ','   #######   ']
    shirt.forEach((row,j)=>[...row].forEach((v,i)=>{if(v==='#')stamp(i+8,j+9,j===7?0xe69542:cream,12)}))
    return
  }
  if(!b.menu)return
  const f=b.y+b.d/2,y=f+.83
  for(const side of [-1,1]){
    const x=b.x+side*b.w*.38
    A.box(x,f+.36,3.15,.13,.81,.16,iron)
    A.box(x,y-.12,2.95,.14,.15,1.4+(b.signLift??0),brass)
    A.line([x,f+.06,3.88],[x,y,3.15],iron,2)
  }
  if(b.id==='bluehour')neon(A,b,y)
  else restaurant(A,b,y)
}
