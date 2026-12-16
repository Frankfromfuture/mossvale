import {W,H,S,canvas,ctx,image,resizeFrame} from './vendor/engine.js'
import {X} from './raster.js'
import {titleFocus} from './title-focus.js'

// Render samples per world cell. The camera and pointer coordinates share it.
export let DENSITY=2
export const streetUnit=X*Math.SQRT2/S
let viewport
// Laundry retains its own grid for the clothes and basket.
export function courtFit([width,height]){
  const {w,h,dpr,pitch}=viewport
  const pixels=Math.max(1,Math.floor(Math.min(w/width,(h-40)/height)*dpr))
  return pixels/pitch
}
export function resizeViewport(wide){
  const {width:w,height:h}=canvas.parentElement.getBoundingClientRect()
  if(!w||!h)return false
  const dpr=window.devicePixelRatio||1
  const pitch=Math.max(1,Math.round(Math.max(w/480,h/420)*dpr))
  viewport={w,h,dpr,pitch}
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
export function present(frame=image){
  ctx.putImageData(canvas.parentElement.inert?titleFocus(frame):frame,0,0)
}
export function inFrame(sx,sy){return sx>=0&&sx<W&&sy>=0&&sy<H}
export function canvasXY(ev){
  const r=canvas.getBoundingClientRect()
  return {sx:(ev.clientX-r.left)*W/r.width,sy:(ev.clientY-r.top)*H/r.height}
}
