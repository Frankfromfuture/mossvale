import {W,H,S,canvas,ctx,image,resizeFrame} from './vendor/engine.js'
import {X} from './raster.js'
import {titleFocus} from './title-focus.js'

// Render samples per world cell. The camera and pointer coordinates share it.
export let DENSITY=2
export const streetUnit=X*Math.SQRT2/S
export function resizeViewport(wide,near=false){
  const {width:w,height:h}=canvas.parentElement.getBoundingClientRect()
  if(!w||!h)return false
  const dpr=window.devicePixelRatio||1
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
  // Give the moving title two extra samples on each edge without changing pitch.
  const margin=canvas.parentElement.inert?2:0
  const cols=2*(Math.ceil(w*dpr/(2*pixel))+margin),rows=2*(Math.ceil(h*dpr/(2*pixel))+margin)
  const changed=resizeFrame(cols,rows)
  canvas.style.width=cols*pixel/dpr+'px'
  canvas.style.height=rows*pixel/dpr+'px'
  canvas.style.left=Math.round((w*dpr-cols*pixel)/2)/dpr+'px'
  canvas.style.top=Math.round((h*dpr-rows*pixel)/2)/dpr+'px'
  return changed
}
// The depth and movement grid stays the same size on entry. Only the
// final nearest-neighbour blit and the room-sized colour layer use the
// extra display pixels. The camera, album and screenshot share one canvas.
let street
export function present(frame=image,detail=null){
  const title=canvas.parentElement.inert
  const ratio=detail&&!title?Math.ceil(1/detail.unit):1
  if(canvas.width!==W*ratio||canvas.height!==H*ratio){
    canvas.width=W*ratio;canvas.height=H*ratio
    ctx.imageSmoothingEnabled=false
  }
  if(ratio===1){
    ctx.putImageData(title?titleFocus(frame):frame,0,0)
    return
  }
  street??=document.createElement('canvas').getContext('2d')
  if(street.canvas.width!==W||street.canvas.height!==H){
    street.canvas.width=W;street.canvas.height=H
  }
  street.putImageData(frame,0,0)
  ctx.drawImage(street.canvas,0,0,canvas.width,canvas.height)
  const {canvas:layer,left,top,unit}=detail
  ctx.drawImage(layer,left*ratio,top*ratio,layer.width*unit*ratio,layer.height*unit*ratio)
}
export function inFrame(sx,sy){return sx>=0&&sx<W&&sy>=0&&sy<H}
export function canvasXY(ev){
  const r=canvas.getBoundingClientRect()
  return {sx:(ev.clientX-r.left)*W/r.width,sy:(ev.clientY-r.top)*H/r.height}
}
