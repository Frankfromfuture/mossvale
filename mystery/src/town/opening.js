import {W,H,ctx,rgb,STILL} from './vendor/engine.js'
import {TREE} from './raster.js'

// Cut the same town atlas into a few planes of ink. Let lit windows and
// reflections through the dark buildings, keeping the paths much lighter.
const ink=rgb(24,61,57),pine=rgb(39,83,72),moss=rgb(72,113,88),tile=rgb(52,91,77)
const wall=rgb(89,126,102),lamp=rgb(255,211,123),water=rgb(94,151,139)
const ripple=rgb(140,181,154),bank=rgb(137,161,121),shade=rgb(166,181,140),sand=rgb(218,211,166)
function cut(a,i){
  const mat=a.mat[i],id=a.tag[i],z=a.z[i],c=a.color[i]
  const red=c>>16,green=c>>8&255,shadow=(a.sun[i]&7)>1
  if(mat===1||mat===4||mat===9||z< -90)return shadow?pine:red>85?ripple:water
  if(mat===2)return lamp
  if(id>=TREE||mat===8||mat===3)return shadow?ink:z>1?pine:moss
  if(z>.25||id){
    if(shadow||red<102)return ink
    if(red>green+45)return tile
    return red>159?wall:pine
  }
  if(shadow)return bank
  return green>red?shade:sand
}

// The opening camera moves in projected town pixels. A single oversized
// crop at the walking pitch lets each pan copy pixels without running Life.
export class Opening {
  constructor(view){
    this.view=view
    this.x=(Math.random()-.5)*1.7
    this.y=(Math.random()-.5)*1.7
    this.dx=(Math.random()<.5?-1:1)*(.027+Math.random()*.016)
    this.dy=(Math.random()<.5?-1:1)*(.036+Math.random()*.021)
    this.layout()
  }
  layout(){
    const {art,streetStep:step}=this.view
    const rx=this.rx=Math.ceil(345/step),ry=this.ry=Math.ceil(148/step)
    const w=W+2*rx,h=H+2*ry
    const u0=Math.round(art.ox/step-w/2),v0=Math.round((art.oy-48)/step-h/2)
    this.sheet=ctx.createImageData(w,h)
    const pixels=new Uint32Array(this.sheet.data.buffer)
    for(let y=0;y<h;y++){
      const row=Math.floor((v0+y)*step)*art.w
      for(let x=0;x<w;x++)pixels[y*w+x]=cut(art,row+Math.floor((u0+x)*step))
    }
    this.left=null
    this.draw(0)
  }
  draw(dt){
    if(STILL&&this.left!==null)return
    this.x+=this.dx*dt
    this.y+=this.dy*dt
    const left=Math.round(this.rx*(1+Math.sin(this.x)))
    const top=Math.round(this.ry*(1+Math.sin(this.y)))
    if(this.left===left&&this.top===top)return
    this.left=left;this.top=top
    ctx.putImageData(this.sheet,-left,-top,left,top,W,H)
  }
}
