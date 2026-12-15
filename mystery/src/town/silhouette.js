import {W,H,pix,zb,rgb} from './vendor/engine.js'
import {blendPixel} from './raster.js'

const light=rgb(255,255,206),gold=rgb(255,197,49)

// Compare depth just before and just after this actor is painted. The mask
// follows the actual hat, umbrella, clothes and moving limbs at any zoom.
export class Silhouette{
  clear(){this.active=false}
  begin(foot,size,foreground=false){
    const left=Math.max(0,Math.floor(foot.sx-15*size)),top=Math.max(0,Math.floor(foot.sy-42*size))
    const w=Math.min(W,Math.ceil(foot.sx+15*size))-left
    const h=Math.min(H,Math.ceil(foot.sy+10*size))-top
    if(w<=0||h<=0)return
    if(!this.before||this.before.length<w*h){
      this.before=new Float32Array(w*h)
      this.mask=new Uint8Array(w*h)
    }
    this.active=true
    this.w=w;this.h=h;this.start=top*W+left
    for(let y=0,j=this.start;y<h;y++,j+=W){
      const row=zb.subarray(j,j+w)
      this.before.set(row,y*w)
      if(foreground)row.fill(-Infinity)
    }
  }
  // Only the actor's painted pixels should cover a foreground awning or tree.
  restoreBackdrop(){
    if(!this.active)return
    const {start,w,h,before}=this
    for(let y=0,j=start;y<h;y++,j+=W)for(let x=0;x<w;x++){
      if(zb[j+x]===-Infinity)zb[j+x]=before[y*w+x]
    }
    this.clear()
  }
  trace(){
    if(!this.active)return
    const {start,w,h,before,mask}=this
    for(let y=0,j=start;y<h;y++,j+=W)for(let x=0;x<w;x++){
      const n=y*w+x
      mask[n]=+(zb[j+x]>before[n])
    }
  }
  draw(){
    if(!this.active)return
    const {start,w,h,mask,before}=this
    for(let y=2;y<h-2;y++)for(let x=2;x<w-2;x++){
      const m=y*w+x,i=start+y*W+x
      if(mask[m]||zb[i]>before[m])continue
      if(mask[m-1]||mask[m+1]||mask[m-w]||mask[m+w])pix[i]=light
      else if(mask[m-2]||mask[m+2]||mask[m-2*w]||mask[m+2*w]||
        mask[m-w-1]||mask[m-w+1]||mask[m+w-1]||mask[m+w+1])
        pix[i]=blendPixel(pix[i],gold,216)
    }
  }
}
