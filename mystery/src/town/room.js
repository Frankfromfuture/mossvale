import {Art,brass,cream,deep,timber,iron,stone,tint,mix} from './raster.js'
import {pot,crate,seat} from './scenery.js'

const icons={
 bag:'M5 3V1H11V3H9V2H7V3M3 3H13V5H14V14H12V15H4V14H2V5H3ZM5 5V6H11V5ZM5 8V13H11V8ZM6 9H10V12H6Z',
 help:'M4 1H12V2H14V4H15V12H14V14H12V15H4V14H2V12H1V4H2V2H4ZM4 3V4H3V12H4V13H12V12H13V4H12V3ZM6 4H10V5H11V8H9V10H7V8H9V6H7V7H5V5H6ZM7 11H9V12H7Z',
 map:'M1 3H3V2H5V1H6V2H8V3H11V2H13V1H15V13H13V14H11V15H9V14H7V13H5V14H3V15H1ZM3 5V12H5V4H4V5ZM7 4V11H8V12H9V5H8V4ZM11 5V13H12V12H13V4H12V5Z',
 people:'M4 1H9V2H10V7H9V8H4V7H3V2H4ZM5 3V6H8V3ZM3 9H10V10H11V11H12V15H10V12H9V11H4V12H3V15H1V11H2V10H3ZM11 3H14V4H15V8H14V9H12V7H13V5H11ZM13 10H15V12H16V15H14V12H13Z',
 jobs:'M5 1H11V3H14V15H2V3H5ZM6 3V4H10V3ZM4 5V13H12V5H11V6H5V5ZM5 8H11V9H5ZM5 11H9V12H5Z',
 games:'M3 3H13V4H14V6H15V13H12V12H11V11H5V12H4V13H1V6H2V4H3ZM3 6V11H4V9H12V11H13V6H12V5H4V6ZM5 5H6V6H7V7H6V8H5V7H4V6H5ZM9 7H10V8H9ZM11 6H12V7H11Z',
 minus:'M2 7H14V9H2Z',plus:'M2 7H7V2H9V7H14V9H9V14H7V9H2Z',
 focus:'M7 0H9V2H12V3H13V4H14V7H16V9H14V12H13V13H12V14H9V16H7V14H4V13H3V12H2V9H0V7H2V4H3V3H4V2H7ZM5 4V5H4V11H5V12H11V11H12V5H11V4ZM6 6H10V10H6Z',
 on:'M1 6H4V5H5V4H6V3H8V13H6V12H5V11H4V10H1ZM9 5H11V6H12V10H11V11H9V10H10V6H9ZM12 2H13V3H14V5H15V11H14V13H13V14H12V11H13V5H12Z',
 off:'M1 6H4V5H5V4H6V3H8V13H6V12H5V11H4V10H1ZM10 5H12V7H13V5H15V7H14V9H15V11H13V9H12V11H10V9H11V7H10Z',
 sun:'M7 0H9V3H7ZM7 13H9V16H7ZM0 7H3V9H0ZM13 7H16V9H13ZM5 4H11V5H12V11H11V12H5V11H4V5H5ZM2 2H4V4H2ZM12 12H14V14H12ZM12 2H14V4H12ZM2 12H4V14H2Z',
 cloud:'M0 7H2V5H4V3H6V2H10V3H12V5H14V7H16V11H15V12H1V11H0Z',
 rain:'M0 6H2V4H5V2H10V3H12V5H14V6H16V10H0ZM3 11H5V14H3ZM7 12H9V16H7ZM11 11H13V14H11Z',
 snow:'M7 0H9V6H10V5H12V4H14V6H12V7H11V9H12V10H14V12H12V11H10V10H9V16H7V10H6V11H4V12H2V10H4V9H5V7H4V6H2V4H4V5H6V6H7Z',
 moon:'M6 1H9V3H7V7H8V9H10V10H14V12H13V13H11V14H5V13H3V11H2V5H3V3H5V2H6Z'
}
export const icon=(k,c='currentColor')=>'<svg class="px" viewBox="0 0 16 16" fill="'+c+'" fill-rule="evenodd" aria-hidden="true"><path d="'+icons[k]+'"/></svg>'
export function face(p){
  const hair=['#633d2d','#87442c','#322728','#b6a593','#51332d'][p.i%5]
  const skin=['#e9ae78','#be784b','#f4c293','#d39058','#f1bc88'][p.i%5]
  const shirt='#'+p.color.toString(16).padStart(6,'0')
  return '<svg viewBox="0 0 20 24" class="face" shape-rendering="crispEdges" aria-hidden="true">'+
    '<path fill="'+hair+'" d="M6 2H14V3H16V5H17V15H3V5H4V3H6Z"/>'+
    '<path fill="'+skin+'" d="M6 6H12V7H15V9H17V12H15V14H13V16H12V19H8V16H7V14H5V12H3V9H5V7H6Z"/>'+
    '<path fill="#362c29" d="M7 9H8V11H7ZM12 9H13V11H12ZM9 13H12V14H9Z"/>'+
    '<path fill="'+shirt+'" d="M7 16H8V17H12V16H13V17H16V18H18V20H19V23H1V20H2V18H4V17H7Z"/>'+
    (p.i%4===0?'<path fill="#efc981" d="M4 2H15V5H18V7H2V5H4Z"/>':'')+'</svg>'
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
function makeRoom(b){
  const a=new Art(276,164,90,b.i+1041)
  const c=b.roof,x=-4.22,y=-3.14
  a.box(0,0,-.38,9.2,7.28,.38,timber)
  for(let i=0;i<16;i++)a.box(0,y-.28+i*.46,-.03,9.12,.44,.041,tint(0xb9875a,.92+a.r()*.2))
  a.box(x-.24,0,0,.27,7.22,2.79,b.wall)
  a.box(0,y-.28,0,9.21,.27,2.79,b.wall)
  for(let i of [-1,1])a.box(i*2.62,y-.04,.9,1.51,.17,1.49,0x81c0c9)
  for(let i of [-1,1])for(let j of [-1,0,1])a.box(i*2.62+j*.72,y+.09,.89,.1,.12,1.55,cream)
  a.box(x-.24,0,2.78,.31,7.31,.17,timber)
  a.box(0,y-.28,2.78,9.31,.33,.17,timber)
  a.box(0,.42,.02,5.11,3.53,.02,c);a.box(0,.42,.04,4.67,3.13,.01,mix(c,cream,.22))
  pot(a,3.73,2.68,.04)
  const goods=[c,b.wall,0x59735c,0xaa5738,0xdd9747,cream]
  shelves(a,0,y,.03,goods)
  const id=b.id
  if(['home','inn','clinic'].includes(id)){
    a.box(-3.03,.36,.06,1.95,3.95,.55,timber)
    a.box(-3.03,.36,.62,1.94,3.91,.31,cream)
    a.box(-3.03,.91,.93,1.94,2.72,.18,id==='clinic'?0xcbd9c6:c)
    a.box(-3.03,-1.03,.93,1.55,.76,.23,0xfff6d9)
  }else if(['mill','boat','wood','station'].includes(id)){
    for(let j=0;j<4;j++)crate(a,-3.1,1.42-j*.86,.08,.84)
    crate(a,-3.1,-.07,.84,.83)
    a.round(-2.46,2,0,.73,1.3,0x976334,8)
  }else{
    for(let i=0;i<3;i++){
      const v=-2+i*1.84
      a.box(-3.56,v,0,1,1.73,.86,timber)
      if(['bee','flower','bath'].includes(id))pot(a,-3.56,v,.89,a.pick(goods))
      else for(let j=0;j<5;j++)a.box(-3.56,v-.66+.31*j,.87,.6,.28,a.r()*.38+.38,a.pick(goods))
    }
  }
  if(['stars','beacon'].includes(id)){
    a.round(-.3,.35,0,.41,1.54,iron)
    a.round(-.3,.35,1.53,.76,1.14,brass,10,.46)
    a.tuft(-.3,.35,2.72,.42,0xffe58d,.03)
  }else if(id==='bath'){
    a.round(-.22,.22,0,1.79,.94,stone,14)
    a.round(-.22,.22,.96,1.54,.04,0x639ea7,14)
  }else{
    a.box(-.1,.23,.08,3,1.12,.91,timber)
    a.box(-.1,.23,1,3.18,1.33,.14,0xd69f6e)
    seat(a,-.12,1.95,.06)
    a.box(-.78,.26,1.15,.83,.64,.059,cream)
    if(id==='flower')pot(a,.67,.26,1.17)
    else if(['bread','fish','cafe'].includes(id)){
      a.round(.77,.19,1.17,.44,.07,cream);a.tuft(.77,.19,1.3,.32,brass,.02,.56)
    }else a.round(.76,.16,1.16,.19,.36,0x3c6d69)
  }
  if(['school','hall','books','post'].includes(id))shelves(a,2.87,y,.02,goods)
  else{
    a.box(3,-1.66,0,1.37,1.94,1.02,stone)
    a.box(3,-1.66,1.04,1.47,2,.15,iron)
    a.round(3,-1.53,1.23,.5,.55,0x784532)
  }
  return a.finish()
}
export function drawRoom(canvas,b){
  const a=makeRoom(b),ctx=canvas.getContext('2d'),img=ctx.createImageData(a.w,a.h)
  for(let i=0;i<a.z.length;i++)if(a.z[i]>-90){
    const c=a.color[i]
    img.data[4*i]=c>>16;img.data[4*i+1]=c>>8&255;img.data[4*i+2]=c&255;img.data[4*i+3]=255
  }
  ctx.putImageData(img,0,0)
}
