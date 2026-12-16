import {glowTubes} from './venue-light.js'
import {Z,blendPixel} from './raster.js'

// One projection for geometry, interaction and animated light. Round only
// after converting the centre of a frame pixel to a room-local texel.
export function roomGrid(room,plane,step){
  const art=plane.art,unit=room.house.scale/step
  const left=room.center[0]/step-art.ox*unit
  const top=(room.center[1]-plane.z*Z)/step-art.oy*unit
  return {left,top,unit,
    col:x=>Math.floor((x+.5-left)/unit),
    row:y=>Math.floor((y+.5-top)/unit)}
}

// Art uses 0xRRGGBB. Canvas uses RGBA bytes in memory. The room has already
// received its surface shadows and daylight. Do not quantise it a second time.
export const packed=c=>(0xff000000|((c&255)<<16)|(c&65280)|(c>>>16))>>>0

function receivers(mask){
  const groups=[[],[],[]]
  for(let i=0;i<mask.length;i++){
    const q=mask[i]
    if(q)groups[q>>6].push(i*64+(q&63))
  }
  return groups
}

// Keep both light samples at the original resolution at either zoom.
// The depth pass may sample the same texel twice, the colour layer never does.
export class RoomDetail{
  constructor(art){
    const {w,h,z}=art
    const canvas=this.canvas=document.createElement('canvas')
    canvas.width=w;canvas.height=h
    this.ctx=canvas.getContext('2d')
    this.image=this.ctx.createImageData(w,h)
    this.pixels=new Uint32Array(this.image.data.buffer)
    this.first=new Uint32Array(w*h)
    this.last=new Uint32Array(w*h)
    this.source=new Uint32Array(w*h)
    this.count=0
    for(let i=0;i<z.length;i++)if(z[i]>=-.03)this.source[this.count++]=i
    this.screenX=new Int32Array(this.count)
    this.screenY=new Int32Array(this.count)
  }
  light(room,dual){
    const {art,key,dark}=room
    if(this.key===key&&this.dark===dark)return
    this.key=key;this.dark=dark
    this.dual=dual&&!art.fixedLight
    for(let n=0;n<this.count;n++){
      const i=this.source[n],c=art.color[i]
      this.first[i]=packed(room.colour(i,c,0))
      if(this.dual)this.last[i]=packed(room.colour(i,c,1))
    }
  }
  draw(view,E,time){
    const {x,y,grid}=view.cache,{W,H,pix,bakedPix,zb,bakedZ}=E
    const {w,h}=view.indoor.art
    const {screenX,screenY,pixels,source,first,last}=this
    const left=grid.left-x,top=grid.top-y
    if(left>=W||top>=H||left+w*grid.unit<=0||top+h*grid.unit<=0)return null
    // The camera moves in whole scene cells. Cache the projection for
    // the current floor and zoom, even while the player walks.
    if(this.unit!==grid.unit||this.originX!==grid.left||this.originY!==grid.top){
      this.originX=grid.left;this.originY=grid.top
      for(let n=0;n<this.count;n++){
        const i=source[n],row=i/w|0
        screenX[n]=Math.floor(grid.left+(i-row*w+.5)*grid.unit)
        screenY[n]=Math.floor(grid.top+(row+.5)*grid.unit)
      }
    }
    const alpha=this.dual?Math.round(view.indoor.alpha*256):0
    for(let n=0;n<this.count;n++){
      const i=source[n],u=screenX[n]-x,v=screenY[n]-y
      if(u<0||u>=W||v<0||v>=H){pixels[i]=0;continue}
      const j=v*W+u
      // Leave moving actors, outlines, shadows and feedback in the live
      // depth buffer. The surrounding furniture keeps every original texel.
      if(zb[j]!==bakedZ[j]||pix[j]!==bakedPix[j])pixels[i]=0
      else pixels[i]=alpha?blendPixel(first[i],last[i],alpha):first[i]
    }
    const {indoor}=view
    if(indoor.nativePulse){
      this.spill??=receivers(indoor.pulse)
      indoor.spill(pixels,this.spill,indoor.nativePulse,E)
    }
    if(indoor.art.neon){
      this.tubes??=receivers(indoor.art.neon)
      glowTubes(pixels,this.tubes,E,time,true)
    }
    this.ctx.putImageData(this.image,0,0)
    this.left=left;this.top=top;this.unit=grid.unit
    return this
  }
}
