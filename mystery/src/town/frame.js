import {W,H,canvas,ctx,image,resizeFrame} from './vendor/engine.js'

// Keep the same world cells, crop and CSS footprint at every zoom. Subdivide
// each cell in the render buffers only, including on narrow phone screens.
export const DENSITY=2
let viewport
// A competition pixel has its own integer device pitch. Convert that to
// street cells, so entering a match never needs a second canvas or crop.
export function courtFit([width,height]){
  const {w,h,dpr,pitch}=viewport
  const pixels=Math.max(1,Math.floor(Math.min(w/width,(h-40)/height)*dpr))
  return pixels/pitch
}
export function resizeViewport(){
  const {width:w,height:h}=canvas.parentElement.getBoundingClientRect()
  if(!w||!h)return false
  const dpr=window.devicePixelRatio||1
  const pitch=Math.max(1,Math.round(Math.max(w/480,h/420)*dpr))
  viewport={w,h,dpr,pitch}
  const cols=Math.ceil(w*dpr/pitch),rows=Math.ceil(h*dpr/pitch)
  const changed=resizeFrame(cols*DENSITY,rows*DENSITY)
  canvas.style.width=cols*pitch/dpr+'px'
  canvas.style.height=rows*pitch/dpr+'px'
  canvas.style.left=Math.round((w*dpr-cols*pitch)/2)/dpr+'px'
  canvas.style.top=Math.round((h*dpr-rows*pitch)/2)/dpr+'px'
  return changed
}
export function present(){ctx.putImageData(image,0,0)}
export function inFrame(sx,sy){return sx>=0&&sx<W&&sy>=0&&sy<H}
export function canvasXY(ev){
  const r=canvas.getBoundingClientRect()
  return {sx:(ev.clientX-r.left)*W/r.width,sy:(ev.clientY-r.top)*H/r.height}
}
