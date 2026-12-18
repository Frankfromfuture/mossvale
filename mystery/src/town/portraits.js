import {mix} from './raster.js'

const W=40,H=48,ink=0x302034,ivory=0xfff2cf,glow=0xffdb79,red=0xb14135
// Draw on an integer grid. Coalesce adjacent pixels of the same colour
// into paths so the directory needs only one small SVG per resident.
function sprite(){
  const pixels=new Uint32Array(W*H)
  function rect(c,x,y,w=1,h=1){
    for(let j=Math.max(0,y);j<Math.min(H,y+h);j++){
      const l=Math.max(x,0),r=Math.min(W,x+w)
      if(l<r)pixels.fill(c,j*W+l,j*W+r)
    }
  }
  function oval(c,x,y,rx,ry,bottom=y+ry){
    for(let v=-ry;v<=ry&&y+v<=bottom;v++){
      const span=Math.floor((rx+.45)*Math.sqrt(1-(v/(ry+.42))**2))
      rect(c,x-span,y+v,span*2+1)
    }
  }
  function poly(c,...p){
    // Intersect the scanline at pixel centres, including concave hems.
    let start=H,end=0
    for(let j=1;j<p.length;j+=2){start=Math.min(start,p[j]);end=Math.max(end,p[j])}
    for(let y=start;y<end;y++){
      const row=[]
      for(let j=0,i=p.length-2;j<p.length;i=j,j+=2){
        if((p[i+1]>y)===(p[j+1]>y))continue
        row.push(Math.round(p[i]+(y+.5-p[i+1])*(p[j]-p[i])/(p[j+1]-p[i+1])))
      }
      row.sort((a,b)=>a-b)
      for(let k=0;k<row.length;k+=2)rect(c,row[k],y,row[k+1]-row[k])
    }
  }
  function finish(){
    const paths=new Map()
    for(let y=0;y<H;y++)for(let x=0;x<W;){
      const i=y*W+x
      let c=pixels[i]
      if(!c&&((x>0&&pixels[i-1])||(x<W-1&&pixels[i+1])||pixels[i-W]||pixels[i+W]))c=ink
      if(!c){x++;continue}
      let n=1
      while(x+n<W&&pixels[i+n]===c)n++
      paths.set(c,(paths.get(c)||'')+'M'+x+' '+y+'h'+n+'v1h-'+n+'z')
      x+=n
    }
    let svg='<svg viewBox="0 0 40 48" class="face" shape-rendering="crispEdges" aria-hidden="true">'
    for(const [c,path] of paths)svg+='<path fill="#'+c.toString(16).padStart(6,'0')+'" d="'+path+'"/>'
    return svg+'</svg>'
  }
  return {rect,oval,poly,finish}
}

// Small differences in eye shape, brow angle, mouth and cheek marks remain
// legible at the 40-pixel size used in both the register and the speech box.
const expressions={
  sack:['narrow',-1,'smile','lines'],book:['round',1,'smile'],keys:['happy',0,'laugh','blush'],
  scope:['steady',-1,'calm'],wood:['narrow',-1,'calm'],loaf:['happy',1,'laugh','freckles'],
  watch:['steady',0,'smile'],letter:['round',-1,'laugh','freckles'],case:['steady',1,'smile'],
  cane:['happy',1,'smile','lines'],flowers:['round',1,'smile','blush'],cup:['narrow',0,'smile'],
  stack:['round',0,'calm','blush'],purse:['happy',-1,'laugh'],flag:['steady',-1,'calm','lines'],
  lamp:['steady',0,'calm','freckles'],pan:['happy',1,'laugh','lines'],linen:['happy',0,'smile','blush'],
  rope:['narrow',-1,'smile','lines'],basket:['round',0,'laugh','freckles'],board:['narrow',-1,'grin'],
  paint:['steady',1,'smile','blush'],lute:['happy',1,'laugh'],ball:['round',-1,'grin']
}

// The street model and the roster share the expression picked in the editor.
const neutral=['round',0,'smile']
export const faceExpression=style=>style.expression||expressions[style.prop]||neutral

function clothes({rect:r,poly:p,oval:o},style,shirt){
  const {coat,prop,trim,skin,build,fabric}=style
  const shade=mix(shirt,ink,.4),light=mix(shirt,ivory,.26),seam=mix(trim,ivory,.36)
  const edge=Math.max(1,4-Math.round((build-.9)*9))
  p(shade,edge,48,edge+1,42,7,38,15,35,24,35,33,38,39-edge,42,40-edge,48)
  p(shirt,edge,48,edge+2,41,12,37,20,36,31,38,34,48)
  p(light,edge+2,42,10,38,15,37,10,41,7,42,edge+1,46)
  p(shade,8,48,10,42,11,48)
  p(shade,31,39,34,42,31,48,30,48)
  p(ink,13,36,15,32,25,32,28,37,22,42)
  p(mix(skin,ink,.36),15,31,24,31,25,37,21,40,15,36)
  p(skin,18,34,24,34,24,37,21,39,18,37)
  if(coat==='scarf'||coat==='hood'){
    o(fabric,19,38,12,4)
    p(trim,7,36,12,34,17,38,21,39,30,35,31,39,23,43,17,42,10,40)
    p(seam,9,36,13,36,17,39,22,40,16,40)
    if(coat==='hood'){
      r(ivory,16,42,1,4);r(ivory,25,42,1,4)
      r(glow,15,45,2,2);r(glow,25,45,2,2)
    }else{
      p(fabric,17,42,22,41,19,48,13,48)
      p(trim,19,41,23,41,20,48,16,48)
      r(seam,16,46,4)
    }
  }else if(coat==='long'||coat==='vest'){
    p(fabric,9,38,14,36,21,44,26,36,31,38,30,48,10,48)
    p(trim,11,38,14,37,21,44,27,37,30,38,30,44,27,48,11,48)
    p(ivory,15,36,21,39,25,36,21,45)
    p(seam,10,38,14,36,19,43,14,41,13,43)
    p(seam,25,37,27,37,30,39,26,40,24,43,22,44)
    r(glow,20,45,2,2)
    if(prop==='case'){r(ivory,11,41,6,5);r(red,13,41,2,5);r(red,11,43,6)}
    if(prop==='watch'){r(glow,12,43,1,2);r(glow,13,45,3);r(glow,16,44,2)}
    if(prop==='purse'){r(red,18,39,5,2);r(glow,20,39,1,2)}
  }else if(coat==='sash'||coat==='skirt'){
    p(fabric,11,37,15,35,21,39,26,35,30,37,23,44,20,44)
    p(trim,11,37,15,35,21,39,25,36,28,37,25,41,21,42,17,41)
    if(coat==='sash'){
      p(trim,25,37,29,38,19,48,14,48)
      p(seam,26,37,27,38,17,48,15,48)
    }else{
      p(fabric,14,41,20,42,19,46,15,44)
      p(fabric,26,41,21,42,23,46,26,44)
      r(glow,19,41,4,3);r(ivory,20,41,2)
    }
  }else if(coat==='sailor'||coat==='sport'){
    p(trim,10,37,14,36,21,39,26,36,30,37,22,43,20,43)
    r(trim,9,45,22,2)
    if(coat==='sailor'){r(red,19,40,4,3);p(red,20,42,23,42,25,48,20,48)}
    else{r(ivory,12,42,3,2);r(shirt,13,42,1,1)}
  }else{
    p(ivory,12,37,15,35,21,39,17,41)
    p(ivory,21,39,25,35,28,37,24,41)
    r(shade,20,40,2,8);r(glow,21,42,1,2);r(glow,21,46)
    if(coat==='bib'){
      p(fabric,9,38,13,36,16,43,24,43,27,36,30,38,28,48,12,48)
      p(trim,10,38,13,37,15,44,25,44,27,37,29,38,27,48,13,48)
      r(seam,15,44,9)
      for(const x of [13,26]){r(ink,x-1,41,3,3);r(glow,x,41,2,2)}
    }else if(coat==='strap'){
      p(fabric,29,36,32,38,17,48,10,48)
      p(trim,28,36,30,38,15,48,10,48)
      r(glow,21,41,4,3);r(fabric,22,42,2)
    }else if(prop==='flag'){
      r(trim,19,39,4,3);r(trim,20,42,2,6);r(glow,12,43,5,2)
    }else if(prop==='wood'){
      p(fabric,10,37,13,37,17,48,13,48);r(glow,12,42,3,2)
    }
  }
}

function headwear({rect:r,poly:p,oval:o},{hat,hatColor:c,seam,prop}){
  const soft=mix(c,ivory,.31),dark=mix(c,ink,.54)
  if(hat==='straw'){
    o(dark,20,14,19,4)
    o(c,20,13,19,4)
    o(soft,19,12,16,3)
    p(seam,8,12,12,4,15,2,25,2,29,4,32,13,23,15,13,14)
    p(c,9,11,13,4,17,3,25,3,29,6,30,11,23,13,16,13)
    r(soft,15,4,10);r(soft,13,6,7);r(soft,11,8,4)
    p(0x984332,10,9,19,11,25,11,30,9,31,12,25,14,17,14,9,12)
    r(0xd46c3b,13,11,6)
    for(let i=0;i<7;i++)r(seam,5+i*4,14+(i>1&&i<6?1:0),2)
    if(prop==='basket'){o(red,11,11,3,2);r(ivory,10,10,2,2);r(0x74813c,8,8,3,2)}
  }else if(hat==='toque'){
    const grey=0xc5a990
    for(const [x,y] of [[11,9],[26,8],[19,6]])o(grey,x,y,7,5)
    for(const [x,y] of [[10,8],[26,7],[18,6]])o(c,x,y,6,5)
    r(grey,8,10,22,7)
    p(c,8,10,15,9,28,9,29,15,18,16,9,15)
    for(const x of [12,18,24])r(0xe7d5b6,x,9,1,4)
    r(grey,10,13,18);r(0xfffef1,11,14,9)
    r(0xfffef1,14,4,7,2);r(0xfffef1,6,7,6)
  }else if(hat==='peak'){
    p(dark,6,11,3,8,4,4,17,2,28,2,35,6,34,10,31,14,9,15)
    p(c,4,7,6,4,22,2,31,4,34,7,26,10,10,10)
    r(soft,8,5,11);r(soft,6,6,7)
    r(red,8,10,23,3);r(glow,9,12,22)
    p(ink,10,14,29,13,36,16,33,18,22,18,14,16)
    r(c,18,15,14);r(soft,24,16,7)
    o(dark,22,9,4,4);o(glow,22,9,3,3);r(c,20,8,5,2);r(ivory,22,6,1,4)
    r(glow,9,13,2,2)
  }else if(hat==='flat'){
    p(seam,6,15,5,10,8,7,16,5,23,5,32,9,34,13,28,15,15,16)
    p(c,6,11,10,7,22,6,29,9,32,12,18,12,8,14)
    p(soft,8,10,13,7,20,7,15,9,12,11)
    r(dark,9,14,20,2)
    p(dark,13,15,25,13,34,13,37,15,33,17,23,17)
    r(c,20,14,15,2);r(soft,27,14,7)
  }else if(hat==='visor'||hat==='back'){
    o(seam,19,12,13,9,14)
    o(c,19,11,12,8,13)
    r(seam,6,12,26,4)
    r(c,8,10,23,4)
    r(soft,10,8,2,4);r(soft,12,6,3,2);r(soft,15,5,5)
    r(dark,17,2,5,2);r(soft,18,2,3)
    if(hat==='visor'){
      p(dark,11,15,27,12,37,15,38,17,34,18,25,18,18,16)
      p(c,13,14,25,12,33,13,37,16,27,16)
      r(soft,22,14,9);r(glow,21,8,6,4);r(ivory,22,8,4,2);r(seam,23,10,2)
    }else{
      p(seam,7,12,15,14,7,18,1,18,1,15)
      r(c,2,15,7,2)
      o(ink,23,13,5,3);r(c,17,14,12,2);r(glow,17,13,3,3);r(dark,21,15,2)
    }
  }else if(hat==='wool'){
    o(seam,18,13,13,10,13)
    o(c,18,12,12,9,12)
    for(let i=0;i<6;i++)r(i<3?soft:seam,8+i*4,7-Math.min(2,i,5-i),1,5)
    r(dark,5,12,28,6);r(c,5,11,27,6);r(soft,7,12,16)
    for(let x=7;x<32;x+=3)r(seam,x,14,1,3)
    r(0xf5d28e,23,12,5,4);r(dark,24,13,3,2)
    if(prop==='lamp'){o(0xc8b397,15,4,4,3);o(ivory,14,3,3,2)}
  }else if(hat==='beret'){
    p(dark,3,13,5,8,11,5,24,2,30,4,34,8,32,13,21,12,8,17,4,16)
    p(c,3,13,7,8,17,5,27,3,32,7,30,10,17,12,6,16)
    p(soft,7,10,13,6,22,5,15,8,12,10)
    r(dark,21,1,3,3);r(glow,9,11,3,3);r(ivory,10,11)
  }else if(hat==='wrap'){
    o(seam,19,12,13,9,14);o(c,19,11,12,8,13)
    p(soft,7,12,11,6,20,4,14,7,10,13)
    p(seam,6,13,22,10,31,12,32,16,25,15,7,18)
    p(c,7,14,24,11,31,13,31,15,24,14,7,17)
    o(c,6,15,3,3);p(c,5,16,9,17,5,24,1,25)
    for(const x of [12,19,26])r(ivory,x,14-(x>13?1:0),2)
  }else if(hat==='band'){
    p(seam,6,13,19,10,32,11,33,16,24,16,6,19)
    p(c,6,13,20,11,32,12,32,15,22,15,6,18)
    r(red,22,12,4,3);r(glow,23,13,2)
  }
}

export function portrait(style,shirt){
  const {skin,hair,locks,glint,cut,hat,trim,prop,beard,specs,build}=style
  const tool=sprite(),{rect:r,oval:o,poly:p}=tool
  const [eyes,tilt,mouth,marks]=faceExpression(style)
  const broad=build>1.12,round=build>1.02||prop==='basket'
  const bob=cut==='bob'||cut==='flower',curl=cut==='curls'
  const shadow=mix(skin,0x80373d,.42),warm=mix(skin,0xab4d41,.35),shine=mix(skin,0xffedbe,.39)
  const blush=mix(skin,0xe56952,.52),brow=mix(hair,ink,.39)
  const cheek=broad?33:32
  function lock(x,y,radius){
    o(locks,x,y,radius,radius)
    o(hair,x-1,y-1,radius-1,radius-1)
    r(glint,x-radius+1,y-2,Math.max(2,radius-1),1)
  }
  // Hair behind the shoulders, then neck, clothing and ears.
  if(cut==='long'){
    p(locks,5,14,13,7,28,8,33,15,36,39,29,43,7,43,2,38)
    p(hair,6,16,12,13,10,36,4,38,5,27)
    p(hair,29,12,32,16,35,38,30,35)
    r(glint,6,20,2,11);r(glint,31,20,1,12)
  }
  if(bob){
    o(locks,18,21,14,15)
    p(hair,5,18,13,22,12,35,4,33,2,30,5,29)
    r(glint,5,23,2,7)
  }
  if(cut==='bun'){
    const bx=prop==='book'?15:11
    lock(bx,7,6)
    r(trim,bx-6,8,11,2);r(ivory,bx-3,4,3)
  }
  if(cut==='pony'){
    o(locks,7,16,5,7)
    p(hair,4,14,10,16,7,28,2,32,3,23)
    r(glint,4,17,2,7);r(trim,6,12,4,4)
  }
  o(locks,19,18,broad?14:13,14)
  o(hair,18,16,12,12)
  if(curl)for(const [x,y] of [[8,20],[7,14],[10,10],[15,8],[21,7],[27,9],[31,14],[30,19]])lock(x,y,4)
  clothes(tool,style,shirt)
  for(const x of [9,31]){
    o(shadow,x,24,3,4);o(skin,x,23,2,3);r(warm,x-1,23,2,2)
  }
  const jaw=round?28:26
  p(shadow,9,15,19,10,30,13,cheek,21,cheek,28,jaw,33,24,35,18,35,12,31,10,27)
  p(skin,11,16,20,12,29,14,cheek-1,21,cheek-1,27,jaw,32,24,34,19,34,14,30,12,26)
  p(shine,13,17,22,13,28,16,29,22,27,26,23,27,19,26,14,27,13,24)
  r(skin,15,21,5,4);r(skin,25,21,4,4)
  if(hat)r(warm,13,15,17,2)
  r(marks==='blush'?blush:warm,13,26,5,2);r(blush,27,26,4,2)
  r(shine,14,26,2);r(shine,28,26,1)
  if(marks==='freckles')for(const x of [13,15,17,27,29,30])r(0x99503c,x,26+x%3)
  if(marks==='lines'){r(shadow,13,25,3);r(shadow,28,25,2);r(warm,17,17,5);r(warm,19,15,5)}

  // Eyebrows turn with the expression. The far eye is one pixel narrower.
  for(const side of [-1,1]){
    const x=side<0?16:27
    r(brow,x-2,18,5,broad?2:1)
    r(brow,x-2*side-(side===1?1:0),18-tilt,2,1)
    r(brow,x+2*side,18+tilt,1,1)
    if(eyes==='happy'){
      r(ink,x-2,22,5);r(ink,x-1,21,3);r(ink,x+side*2,23)
    }else{
      const size=eyes==='round'?4:eyes==='steady'?3:2
      r(ivory,x-2,22,5,size-1)
      r(ink,x-2,21,5)
      r(ink,x-1,21,3,size)
      if(size>=3){
        r(mix(hair,0x764229,.56),x,20+size,2)
        r(0xfffbea,x-1,21)
      }
      if(!broad&&eyes==='round')r(ink,x+side*3,20)
    }
    if(specs){
      const rim=prop==='scope'?0x715335:ink
      r(rim,x-3,19,7);r(rim,x-3,26,7)
      r(rim,x-4,20,1,5);r(rim,x+4,20,1,5)
      r(rim,x-3,25);r(rim,x+3,25)
      r(ivory,x-3,20,2);r(ivory,x-3,21)
    }
  }
  if(specs){r(ink,20,21,4);r(ink,9,21,4);r(glow,19,21)}
  p(warm,22,22,24,26,25,26,24,28,21,27)
  r(shine,22,24,1,2);r(shadow,22,27,2)
  if(beard==='full'){
    p(locks,9,23,14,27,19,30,26,30,31,26,32,30,28,35,24,38,17,37,12,33,10,29)
    p(hair,10,24,14,28,20,31,29,30,30,32,25,36,18,36,12,31)
    for(const x of [14,17,20,23,26])r(glint,x,32+(x%2),1,2)
  }
  if(beard==='chin'){
    p(locks,14,31,21,33,28,31,26,36,20,37,16,35)
    r(hair,19,34,6,2);r(glint,19,34,2)
  }
  const lip=mix(0x7c2d34,ink,.36)
  if(mouth==='calm')r(lip,20,30,5)
  else if(mouth==='smile'){r(lip,20,30,5);r(lip,19,29);r(lip,25,29)}
  else{
    r(lip,18,29,9,2);r(lip,19,31,7);r(ivory,19,29,7)
    r(mouth==='grin'?ivory:0xe37c69,20,30,5)
  }
  if(beard==='moustache'||beard==='full'){
    p(locks,22,27,18,27,14,30,17,31,22,29,27,31,30,30,26,27)
    r(hair,17,28,5,2);r(hair,23,28,5,2)
    r(glint,18,28,3);r(glint,24,28,2)
  }
  // Locks sit above the brow and wrap around the near ear.
  if(cut==='receding'){
    o(warm,21,13,9,6);o(skin,21,14,9,6);o(shine,20,11,6,3)
    r(locks,10,13,2,8);r(glint,8,14,2,4)
  }else if(curl){
    for(const [x,y,k] of [[9,17,3],[11,13,4],[17,11,4],[23,12,4],[29,13,3],[15,7,3],[21,6,3]])lock(x,y,k)
  }else{
    const part=cut==='part'||cut==='bun'||cut==='braid'
    p(locks,6,17,11,9,19,5,27,9,32,14,31,21,28,17,25,16,22,13,18,17,13,18,11,24,8,21)
    p(hair,6,15,10,9,18,6,26,8,31,13,31,18,28,15,25,15,22,11,18,15,11,18,9,21,7,19)
    if(bob){
      p(hair,7,16,12,16,10,30,13,34,8,32,6,27)
      p(glint,7,15,9,13,8,23,7,26)
      r(glint,9,20,1,6)
    }
    if(!hat||hat==='band'){
      p(glint,8,14,12,9,19,7,21,8,16,10,12,14)
      r(glint,10,15,3);r(glint,25,10,3)
      if(part)p(locks,15,16,21,11,22,8,23,12,19,15)
      else p(hair,13,13,18,10,26,11,25,17,22,15,20,17,18,15,15,17)
    }
  }
  if(cut==='long'){
    p(locks,6,16,11,15,10,30,13,40,8,38,6,32)
    p(hair,7,15,10,14,9,30,11,37,8,34)
    r(glint,8,17,1,11)
  }
  if(cut==='braid'){
    for(let j=0;j<7;j++)lock(7+j%2,22+j*3,j<3?3:2)
    r(trim,5,41,5,2);r(hair,6,43,3,3)
  }
  if(hat)headwear(tool,style)
  if(cut==='flower'||cut==='bun'){
    const x=cut==='flower'?7:9,y=cut==='flower'?15:10,c=cut==='flower'?0xff7c75:trim
    for(const [u,v] of [[-2,0],[0,-2],[2,0],[0,2]])o(c,x+u,y+v,1,1)
    r(ivory,x-1,y-1,2,2);r(glow,x,y)
    if(cut==='flower')r(0x72a545,4,18,3,2)
  }
  if(['paint','linen','keys','book','flowers'].includes(prop)){r(glow,8,27,2,3);r(ivory,8,27)}
  return tool.finish()
}
