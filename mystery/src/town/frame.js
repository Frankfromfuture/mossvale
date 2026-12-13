import {W,H,OX,OY,S,COS,canvas,ctx,image,pix,PAPER,fit,noise,bayerAt} from './vendor/engine.js'
import {clamp,hash,houses} from './world.js'

// Pixel Plays uses a 360 × 280 game and a 1000 × 750 cover of the same
// scene. Crop five rows of paper at either end before scaling the cover.
// Keep all geometry, depth samples and pointer positions on the game grid.
const coverW=1000,coverH=750,cropH=W*coverH/coverW
let source
export function layout(thumbnail){
  const stage=canvas.parentElement
  stage.classList.toggle('thumbnail',thumbnail)
  const w=thumbnail?coverW:W,h=thumbnail?coverH:H
  if(canvas.width!==w||canvas.height!==h){
    canvas.width=w;canvas.height=h
    ctx.imageSmoothingEnabled=false
  }
  if(!thumbnail){fit();return}
  if(!source){
    const buffer=document.createElement('canvas')
    buffer.width=W;buffer.height=H
    source=buffer.getContext('2d')
  }
  // The home grid is two columns on phones and auto-fill on larger screens.
  const style=getComputedStyle(stage)
  const available=stage.clientWidth-parseFloat(style.paddingLeft)-parseFloat(style.paddingRight)
  const phone=innerWidth<=600,gap=phone?12:24
  const columns=phone?2:Math.max(1,Math.floor((available+gap)/(280+gap)))
  const width=Math.min((available+gap)/columns-gap,Math.max(1,innerHeight-40)*coverW/coverH)
  canvas.style.width=width+'px'
  canvas.style.height=width*coverH/coverW+'px'
}
export function present(){
  if(canvas.width===W){ctx.putImageData(image,0,0);return}
  source.putImageData(image,0,0)
  ctx.drawImage(source.canvas,0,(H-cropH)/2,W,cropH,0,0,coverW,coverH)
}
export function frameRect(){
  const r=canvas.getBoundingClientRect(),height=r.width*H/W
  return {left:r.left,top:r.top+(r.height-height)/2,width:r.width,height}
}
export function canvasXY(ev){
  const r=frameRect()
  return {sx:(ev.clientX-r.left)*W/r.width,sy:(ev.clientY-r.top)*H/r.height}
}

// Measure the diorama at ground level. A tree or chimney can rise above
// the back edge. A building's walls and roof share a single footprint.
export class Shoreline{
  constructor(){
    const n=W*H
    this.ground=new Float32Array(n)
    this.grain=new Float32Array(n)
    this.court=new Uint8Array(n)
    this.mask=new Uint8Array(n)
    this.roofs=new Float32Array(houses.length+1)
    for(let y=0,i=0;y<H;y++)for(let x=0;x<W;x++,i++){
      const u=Math.abs(x-OX),v=Math.abs(y-OY-21)
      const drift=10*(noise(x/24,y/17)-.5)+6*(noise(x/7,y/5)-.5)
      this.ground[i]=164-Math.pow(u**1.38+(v*1.81)**1.38,1/1.38)+drift
      this.grain[i]=(hash(x,y)-.5)*10+(bayerAt(x,y)-.5)*8
      // Keep the playable lanes and their aiming marks clear.
      this.court[i]=(u/167)**2.35+(Math.abs(y-OY)/123)**2.35<1+(drift+this.grain[i])*.009
    }
  }
  prepare(view){
    this.playing=!!view.game
    if(this.playing){this.mask.set(this.court);return}
    this.mask.fill(0)
    for(const b of houses){
      const {sx,sy}=view.project(b.x,b.y)
      const edge=sx>=0&&sx<W&&sy>=0&&sy<H?this.ground[(sx|0)+(sy|0)*W]:-100
      this.roofs[b.i+1]=clamp((edge+12)/20,0,1)
    }
  }
  keep(i,y,z,id){
    if(this.playing)return this.mask[i]
    const x=i%W
    // Leave a clean paper margin next to the HUD, including in the 4:3 crop.
    if(x<5||x>=W-5||y<10||y>=H-10)return false
    const house=id>0&&id<=houses.length
    const foot=Math.round(z*S*COS)
    const d=house?this.roofs[id]*20:Math.max(this.ground[i],this.ground[i+foot*W]??-200)
    const edge=Math.min(d,x-7,W-8-x,y-15,H-16-y)
    return this.mask[i]=edge+this.grain[i]>0
  }
  contains(sx,sy){
    return sx>=0&&sx<W&&sy>=0&&sy<H&&!!this.mask[(sx|0)+(sy|0)*W]
  }
  finish(){
    // Also trim moving water, rain, lamplight and airborne particles.
    for(let i=0;i<pix.length;i++)if(!this.mask[i])pix[i]=PAPER
  }
}
