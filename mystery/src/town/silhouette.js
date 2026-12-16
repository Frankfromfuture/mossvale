import {W,H,pix,zb,bakedPix,bakedZ,rgb} from './vendor/engine.js'
import {blendPixel,TREE,Z} from './raster.js'
import {streetLight} from './light.js'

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

// Paint the walker once against a clear depth buffer. Keep the whole pose
// for the outline, then put the nearer scenery back over obscured pixels.
export class HeroOutline extends Silhouette{
  begin(foot,size){
    super.begin(foot,size,true)
    if(!this.active)return
    const {start,w,h}=this
    if(!this.colors||this.colors.length<w*h)this.colors=new Uint32Array(w*h)
    for(let y=0,j=start;y<h;y++,j+=W)this.colors.set(pix.subarray(j,j+w),y*w)
  }
  trace(){
    if(!this.active)return
    const {start,w,h,before,mask,colors}=this
    let total=0,hidden=0
    for(let y=0,j=start;y<h;y++,j+=W)for(let x=0;x<w;x++){
      const i=j+x,n=y*w+x,d=zb[i]
      mask[n]=+(d!==-Infinity)
      // Cutaway temporarily clears furniture depth and blends it back later.
      const deferred=before[n]===-Infinity
      if(deferred)before[n]=bakedZ[i]
      if(!mask[n]){
        if(!deferred)zb[i]=before[n]
        continue
      }
      total++
      if(d>before[n])continue
      hidden++
      if(!deferred){zb[i]=before[n];pix[i]=colors[n]}
    }
    // Ignore a few shoe pixels intersecting the pavement during a stride.
    this.active=hidden>Math.max(2,total*.04)
  }
}

// Sample the complete target, including hidden texels. Store the mask in
// world pixels so walking and panning only translate its outline.
export class Destination{
  trace(view,id,source,bounds){
    const {step,grid}=view.cache
    const room=source!==view.art?view.openRoom:null
    const scale=room?room.house.scale:1
    const dx=room?room.center[0]-source.ox*scale:0
    const dy=room?room.center[1]-source.oy*scale-view.plane.z*Z:0
    const left=Math.floor((bounds.left*scale+dx)/step)-1
    const top=Math.floor((bounds.top*scale+dy)/step)-1
    const w=Math.ceil((bounds.right*scale+dx)/step)-left+2
    const h=Math.ceil((bounds.bottom*scale+dy)/step)-top+2
    const mask=new Uint8Array(w*h),edge=[],hidden=[]
    for(let y=1;y<h-1;y++){
      const v=room?grid.row(top+y):Math.floor((top+y)*step)
      if(v<bounds.top||v>=bounds.bottom)continue
      for(let x=1;x<w-1;x++){
        const u=room?grid.col(left+x):Math.floor((left+x)*step)
        if(u<bounds.left||u>=bounds.right)continue
        const i=v*source.w+u,t=source.tag[i]
        if(t===id||t>=TREE&&source.crowns[t-TREE].tag===id)mask[y*w+x]=1
        else{
          const p=bounds.covered.get(i)
          if(!p)continue
          mask[y*w+x]=2
          hidden.push(left+x,top+y,p.c)
        }
      }
    }
    for(let y=1;y<h-1;y++)for(let x=1,i=y*w+1;x<w-1;x++,i++)
      if(mask[i]&&(!mask[i-1]||!mask[i+1]||!mask[i-w]||!mask[i+w]))edge.push(left+x,top+y)
    Object.assign(this,{source,id,step,left,top,w,h,mask,edge,hidden,tone:null})
  }
  reveal(view){
    const {cache,daylight}=view,{hidden,mask,w,h}=this
    const {sky,night,dawn,wet}=daylight.current
    const tone=[sky,Math.round(night*64),dawn,Math.round(wet*32)].join('/')
    if(hidden.length&&this.tone!==tone){
      const shade=streetLight(view.pal,sky,night,dawn,wet)
      const colors=this.colors=new Uint32Array(hidden.length/3)
      for(let j=0;j<colors.length;j++)colors[j]=shade(hidden[3*j+2],0,.5,.24)
      this.tone=tone
    }
    for(let j=0;j<hidden.length;j+=3){
      const x=hidden[j]-cache.x,y=hidden[j+1]-cache.y
      if(x<0||x>=W||y<0||y>=H)continue
      const i=x+y*W
      pix[i]=blendPixel(pix[i],this.colors[j/3],154)
    }
    // Actors and moving foliage cover the visible surface after sampling.
    // Restore only the overlap with this target, leaving the rest opaque.
    const l=this.left-cache.x,t=this.top-cache.y
    const start=Math.max(0,l),end=Math.min(W,l+w)
    for(let y=Math.max(0,t);y<Math.min(H,t+h);y++){
      for(let x=start,i=y*W+x,j=(y-t)*w+x-l;x<end;x++,i++,j++)
        if(mask[j]===1&&zb[i]!==bakedZ[i])pix[i]=blendPixel(pix[i],bakedPix[i],148)
    }
  }
  crosses(cache,l,t,r,b){
    if(!this.shown)return false
    l+=cache.x;t+=cache.y;r+=cache.x;b+=cache.y
    if(r<this.left||b<this.top||l>=this.left+this.w||t>=this.top+this.h)return false
    const cx=Math.floor((l+r)/2)-this.left,cy=Math.floor((t+b)/2)-this.top
    if(cx>=0&&cy>=0&&cx<this.w&&cy<this.h&&this.mask[cy*this.w+cx])return true
    for(let j=0;j<this.edge.length;j+=2){
      const x=this.edge[j],y=this.edge[j+1]
      if(x>=l&&x<=r&&y>=t&&y<=b)return true
    }
    return false
  }
  draw(view,item,id,hover){
    const {cache,art}=view,indoor=item.type==='furniture'||item.type==='decor'
    const source=indoor?view.plane.art:art,bounds=source.targets[id]
    if(bounds){
      this.shown=true
      if(this.id!==id||this.source!==source||this.step!==cache.step)this.trace(view,id,source,bounds)
      if(hover)this.reveal(view)
    }
    if(!bounds)return
    const edge=this.edge
    for(let j=0;j<edge.length;j+=2){
      const x=edge[j]-cache.x,y=edge[j+1]-cache.y
      if(x<=0||x>=W-1||y<=0||y>=H-1)continue
      const i=x+y*W
      pix[i-W]=pix[i+W]=pix[i-1]=pix[i+1]=gold
    }
    for(let j=0;j<edge.length;j+=2){
      const x=edge[j]-cache.x,y=edge[j+1]-cache.y
      if(x>=0&&x<W&&y>=0&&y<H)pix[x+y*W]=light
    }
  }
}
