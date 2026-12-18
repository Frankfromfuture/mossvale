import {W,H,S,canvas,ctx,image,resizeFrame} from './vendor/engine.js'
import {X} from './raster.js'
import {displayGrid,outputGrid,pixelOffset,roomRect} from './display-grid.js'
import {titleFocus} from './title-focus.js'

// Render samples per world cell. The camera and pointer coordinates share it.
export let DENSITY=2
export const streetUnit=X*Math.SQRT2/S
let output=null,shiftX=0,shiftY=0
function place(w,h,dpr,width,height){
  canvas.style.width=width/dpr+'px'
  canvas.style.height=height/dpr+'px'
  canvas.style.left=Math.round((w*dpr-width)/2)/dpr+'px'
  canvas.style.top=Math.round((h*dpr-height)/2)/dpr+'px'
}
export function resizeViewport(wide,near=false){
  const {width:w,height:h}=canvas.parentElement.getBoundingClientRect()
  if(!w||!h)return false
  const dpr=window.devicePixelRatio||1
  function fit(grid){
    output=grid
    const changed=resizeFrame(grid.cols,grid.rows)
    place(w,h,dpr,grid.width,grid.height)
    return changed
  }
  if(!wide&&!canvas.parentElement.inert){
    DENSITY=streetUnit
    return fit(displayGrid(w,h,dpr,streetUnit))
  }
  // Preserve the distant map and the opening camera's existing framing.
  output=null
  const pitch=Math.max(1,Math.round(Math.max(w/480,h/420)*dpr))
  // Fit up to three samples in the same distant cell, each covering a whole
  // number of device pixels. Retain the lighter grid on touch screens so
  // walking does not require moving 2.25 times as many pixels per frame.
  const touch=matchMedia('(pointer: coarse)').matches
  let pixel=wide&&!touch?Math.min(pitch/2,Math.ceil(pitch/3)):pitch/2
  // Budget the software canvas on smaller phones. Keep the same world
  // pitch, pointer mapping and CSS controls, and never rescale mid-walk.
  if(touch&&(navigator.hardwareConcurrency<=4||navigator.deviceMemory<=4)){
    const target=Math.ceil(dpr*Math.sqrt(w*h/200000))
    pixel=Math.max(pixel,Math.min(pitch*.75,target))
  }
  // At walking distance never step over street texels, even on a small
  // phone. One sample per texel is sufficient on the budget profile.
  if(!wide&&!near)pixel=Math.min(pixel,pitch/streetUnit)
  DENSITY=pitch/pixel
  if(wide&&!canvas.parentElement.inert&&!Number.isInteger(pixel))return fit(outputGrid(w,h,dpr,pixel))
  // Give the moving title two extra samples on each edge without changing pitch.
  const margin=canvas.parentElement.inert?2:0
  const cols=2*(Math.ceil(w*dpr/(2*pixel))+margin),rows=2*(Math.ceil(h*dpr/(2*pixel))+margin)
  const changed=resizeFrame(cols,rows)
  place(w,h,dpr,cols*pixel,rows*pixel)
  return changed
}

// Geometry, movement, depth and picking stay on the economical world grid.
// The two source canvases go straight to device pixels in the same pass.
let street
export function present(frame=image,detail=null,cover=null,origin=null){
  const width=output?.width??W,height=output?.height??H
  if(canvas.width!==width||canvas.height!==height){
    canvas.width=width;canvas.height=height
  }
  if(!output){
    ctx.putImageData(canvas.parentElement.inert?titleFocus(frame):frame,0,0)
    if(cover)ctx.drawImage(cover.canvas,cover.left,cover.top)
    return
  }
  street??=document.createElement('canvas').getContext('2d')
  if(street.canvas.width!==W||street.canvas.height!==H){
    street.canvas.width=W;street.canvas.height=H
  }
  street.putImageData(frame,0,0)
  ctx.imageSmoothingEnabled=false
  const {pixel}=output
  shiftX=pixelOffset(origin?.x??0,pixel)
  shiftY=pixelOffset(origin?.y??0,pixel)
  ctx.drawImage(street.canvas,shiftX,shiftY,W*pixel,H*pixel)
  if(detail)ctx.drawImage(detail.canvas,...roomRect(detail,pixel,pixel,origin))
  // The cutaway mask uses the street grid, not the room texture grid.
  if(cover)ctx.drawImage(cover.canvas,cover.left*pixel+shiftX,cover.top*pixel+shiftY,
    cover.canvas.width*pixel,cover.canvas.height*pixel)
}
// Keep extra scenery for different panel widths. The crop bounds are not
// the camera zoom. Preserve the map's actor scale and foot in the snapshot.
export function portraitScene(foot,size){
  const pixel=output?.pixel??1
  const x=foot.sx*pixel+(output?shiftX:0),y=foot.sy*pixel+(output?shiftY:0)
  const photo=document.createElement('canvas')
  const scale=size*pixel
  photo.height=Math.min(canvas.height,Math.ceil(60*scale))
  photo.width=Math.min(canvas.width,Math.ceil(120*scale))
  const left=Math.max(0,Math.min(canvas.width-photo.width,Math.round(x-photo.width/2)))
  const top=Math.max(0,Math.min(canvas.height-photo.height,Math.round(y-photo.height*.75)))
  photo.getContext('2d').drawImage(canvas,-left,-top)
  return {src:photo.toDataURL(),scale,height:photo.height,foot:y-top}
}
// Use the same rounded room destination as present(), in CSS pixels.
export function roomScreenRect(cache){
  const r=canvas.getBoundingClientRect(),pixel=output?.pixel??1
  const {grid,plane}=cache
  const layer=cache.detail??{left:grid.left-cache.x,top:grid.top-cache.y,unit:grid.unit,
    canvas:{width:plane.art.w,height:plane.art.h}}
  const [x,y,w,h]=roomRect(layer,pixel,pixel,cache)
  const sx=r.width/canvas.width,sy=r.height/canvas.height
  return [r.left+x*sx,r.top+y*sy,w*sx,h*sy]
}
export function inFrame(sx,sy){return sx>=0&&sx<W&&sy>=0&&sy<H}
export function canvasXY(ev){
  const r=canvas.getBoundingClientRect()
  const x=(ev.clientX-r.left)/r.width,y=(ev.clientY-r.top)/r.height
  if(!output)return {sx:x*W,sy:y*H}
  return {sx:(x*output.width-shiftX)/output.pixel,sy:(y*output.height-shiftY)/output.pixel}
}
