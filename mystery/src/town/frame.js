import {W,H,canvas,ctx,image,resizeFrame} from './vendor/engine.js'

// Use the native Pixel Plays grid for the world, the actors and their shadows.
// Match fit()'s integer physical pitch, extending the map into the margins.
export let pixelSize=1
export function resizeViewport(){
  const {width:w,height:h}=canvas.parentElement.getBoundingClientRect()
  if(!w||!h)return false
  const dpr=window.devicePixelRatio||1
  const pitch=Math.max(1,Math.floor(Math.min(w/360,(h-40)/280)*dpr))
  pixelSize=pitch/dpr
  // Even dimensions keep the projected origin on a whole cell.
  const cols=2*Math.ceil(w*dpr/(2*pitch)),rows=2*Math.ceil(h*dpr/(2*pitch))
  const changed=resizeFrame(cols,rows)
  canvas.style.width=cols*pixelSize+'px'
  canvas.style.height=rows*pixelSize+'px'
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
