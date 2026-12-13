import {W,H,canvas,ctx,image,resizeFrame} from './vendor/engine.js'

// Only a viewport resize changes the pixel grid. Each cell occupies a whole
// number of device pixels. Clip the excess fraction of a cell at the edges.
export function resizeViewport(){
  const {width:w,height:h}=canvas.parentElement.getBoundingClientRect()
  if(!w||!h)return false
  const dpr=window.devicePixelRatio||1
  const pitch=Math.max(1,Math.round(Math.max(w/480,h/420)*dpr))
  const changed=resizeFrame(Math.ceil(w*dpr/pitch),Math.ceil(h*dpr/pitch))
  canvas.style.width=W*pitch/dpr+'px'
  canvas.style.height=H*pitch/dpr+'px'
  canvas.style.left=Math.round((w*dpr-W*pitch)/2)/dpr+'px'
  canvas.style.top=Math.round((h*dpr-H*pitch)/2)/dpr+'px'
  return changed
}
export function present(){ctx.putImageData(image,0,0)}
export function inFrame(sx,sy){return sx>=0&&sx<W&&sy>=0&&sy<H}
export function canvasXY(ev){
  const r=canvas.getBoundingClientRect()
  return {sx:(ev.clientX-r.left)*W/r.width,sy:(ev.clientY-r.top)*H/r.height}
}
