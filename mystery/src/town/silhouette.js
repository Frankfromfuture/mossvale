import {W,H,pix,zb,rgb} from './vendor/engine.js'
import {blendPixel,TREE} from './raster.js'
import {DENSITY} from './frame.js'

const light=rgb(255,255,206),gold=rgb(255,197,49),ink=rgb(84,46,27)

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

// Keep the outline in the same world-pixel grid as the cached street. Only
// rebuild it when a clipped target enters the frame, or its surface changes.
export class Destination{
  trace(view,id,bounds){
    const {cache,tag,art}=view
    const [x0,y0,x1,y1]=bounds
    const left=Math.max(0,x0),top=Math.max(0,y0),right=Math.min(W,x1),bottom=Math.min(H,y1)
    const edge=this.edge=[]
    this.id=id;this.map=cache
    this.complete=left===x0&&right===x1&&top===y0&&bottom===y1
    const matches=i=>tag[i]===id||tag[i]>=TREE&&art.crowns[tag[i]-TREE].tag===id
    for(let y=top;y<bottom;y++)for(let x=left,i=y*W+x;x<right;x++,i++){
      if(!matches(i))continue
      if(x&&!matches(i-1)||x<W-1&&!matches(i+1)||y&&!matches(i-W)||y<H-1&&!matches(i+W))
        edge.push(x+cache.x,y+cache.y)
    }
  }
  draw(view,item,id){
    const {cache,scale:k,art}=view
    const indoor=item.type==='furniture',house=item.type==='house'
    const z=indoor?view.plane.z:view.height(item)
    const {sx,sy}=view.project(item.x,item.y,z)
    const roof=house&&art.roofs[item.i]
    const span=(item.type==='game'?116:56)*k
    const bounds=roof?[Math.floor(roof.left/cache.step)-cache.x,Math.floor(roof.top/cache.step)-cache.y,
      Math.ceil(roof.right/cache.step)-cache.x,Math.ceil(roof.bottom/cache.step)-cache.y]:
      [Math.floor(sx-span),Math.floor(sy-1.65*span),Math.ceil(sx+span),Math.ceil(sy+span)]
    if(id&&bounds[0]<W&&bounds[2]>0&&bounds[1]<H&&bounds[3]>0){
      const old=this.map
      if(id!==this.id||old!==cache&&(!this.complete||old.step!==cache.step||old.plane!==cache.plane))
        this.trace(view,id,bounds)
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
    const at=item.door||item
    const q=view.project(at.x,at.y,indoor?z:view.height(at))
    const r=Math.round(Math.max(7*DENSITY,Math.min(18*DENSITY,k*(at===item?9+(item.r||0)*6:9))))
    this.ring(Math.round(q.sx),Math.round(q.sy),r)
  }
  ring(cx,cy,r){
    if(cx+r+3<0||cx-r-3>=W||cy+r<0||cy-r>=H)return
    if(this.radius!==r){
      this.radius=r
      this.stamp=[]
      for(let y=-r;y<=r;y++)for(let x=-r-3;x<=r+3;x++){
        const d=Math.abs(Math.hypot(x,2*y)-r)
        if(d<=3)this.stamp.push(x,y,d<1?light:d<2?gold:0)
      }
    }
    const stamp=this.stamp
    for(let j=0;j<stamp.length;j+=3){
      const x=cx+stamp[j],y=cy+stamp[j+1]
      if(x<0||x>=W||y<0||y>=H)continue
      const i=x+y*W
      pix[i]=stamp[j+2]||blendPixel(pix[i],ink,190)
    }
  }
}
