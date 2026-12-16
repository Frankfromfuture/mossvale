import {blendPixel} from './raster.js'

// The town atlas stores the highest surface along each camera ray. Keep
// that colour above the room only when its actual height wins the depth
// test. These alpha values never change the active floor's pick map.
export function coverAlpha(house,pitch,lift,z,own,inside){
  if(!own)return 66
  if(z>=house.h-.03)return inside?20:81
  if(z>=lift+pitch-.03)return inside?30:99
  return inside?42:113
}

// A small overlay in street coordinates is composited last, after the
// full-resolution interior. It never replaces the room's lighting buffer.
export class Cutaway{
  constructor(){
    this.canvas=document.createElement('canvas')
    this.ctx=this.canvas.getContext('2d')
    this.unit=1
  }
  begin(view,W,H){
    const {cache,openRoom:room,cut,shell}=view
    const {x,y,step}=cache
    const left=Math.max(0,Math.floor(room.left/step)-x)
    const top=Math.max(0,Math.floor(room.top/step)-y)
    const w=Math.min(W,Math.ceil(room.right/step)-x)-left
    const h=Math.min(H,Math.ceil(room.bottom/step)-y)-top
    if(w<=0||h<=0)return null
    if(this.cache===cache&&this.cut===cut&&!this.moving)return this
    this.left=left;this.top=top;this.w=w;this.h=h
    this.cache=cache;this.cut=cut;this.moving=false;this.dirty=true
    if(!this.image||this.image.width!==w||this.image.height!==h){
      this.canvas.width=w;this.canvas.height=h
      this.image=this.ctx.createImageData(w,h)
      this.pixels=new Uint32Array(this.image.data.buffer)
    }
    const fade=this.fade=cut*cut*(3-2*cut)
    for(let v=0,j=top*W+left;v<h;v++,j+=W){
      if(cut===1)this.pixels.set(shell.subarray(j,j+w),v*w)
      else for(let u=0;u<w;u++){
        const c=shell[j+u]
        this.pixels[v*w+u]=c?(c&0xffffff)|(Math.round(255+((c>>>24)-255)*fade)<<24):0
      }
    }
    return this
  }
  // Defer only static furniture in this walker's footprint. Ordinary
  // depth testing still separates people, and the furniture remains solid
  // everywhere except where it actually hides part of the walker.
  beforeActor(view,E,foot,size){
    const {W,H,zb,bakedZ,pix}=E
    const left=Math.max(0,Math.floor(foot.sx-11*size)),right=Math.min(W,Math.ceil(foot.sx+11*size))
    const top=Math.max(0,Math.floor(foot.sy-37*size)),bottom=Math.min(H,Math.ceil(foot.sy+3*size))
    const limit=(right-left)*(bottom-top)*2
    if(!this.saved||this.saved.length<limit)this.saved=new Uint32Array(Math.max(0,limit))
    const floor=view.plane.z+.17
    let n=0
    for(let v=top;v<bottom;v++)for(let i=v*W+left,end=v*W+right;i<end;i++){
      if(!view.air.inside[i]||view.heights[i]<=floor||zb[i]!==bakedZ[i])continue
      this.saved[n++]=i;this.saved[n++]=pix[i]
      zb[i]=-Infinity
    }
    this.count=n
  }
  afterActor({zb,bakedZ,pix}){
    for(let n=0;n<this.count;n+=2){
      const i=this.saved[n]
      if(zb[i]>bakedZ[i])continue
      if(zb[i]!==-Infinity)pix[i]=blendPixel(pix[i],this.saved[n+1],110)
      zb[i]=bakedZ[i]
    }
  }
  // The animated terrace has its own depth pass. Its clothes may overlap
  // the open house, but the player still interacts with the room beneath.
  terrace(x,y,c){
    const u=x-this.left,v=y-this.top
    if(u<0||v<0||u>=this.w||v>=this.h)return
    this.pixels[v*this.w+u]=(c&0xffffff)|(Math.round(255-197*this.fade)<<24)
    this.moving=this.dirty=true
  }
  finish(){
    if(this.dirty)this.ctx.putImageData(this.image,0,0)
    this.dirty=false
    return this
  }
}
