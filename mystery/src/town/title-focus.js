import {tent} from './outskirts.js'
import {blendPixel} from './raster.js'

// Filter the frame about to be presented, never the cached street itself.
// Each row has a target variance. A [1,2,1] pass at spacing r adds r²/2.
let output,pixels,tmp,levels
let strength=1
export function setTitleFocus(value){strength=value}
function focusLevels(h){
  const max=h*.0065,passes=[]
  let variance=0
  for(let r=1;variance<max*max;r*=2){
    const extra=r*r/2,weights=[]
    for(let y=0;y+.5<h*.415;y++){
      const f=Math.min(1,(.415-(y+.5)/h)/.405)
      const sigma=max*f*f*(3-2*f)
      if(sigma*sigma<=variance)break
      weights.push(Math.min(256,Math.round((sigma*sigma-variance)*256/extra)))
    }
    passes.push({r,weights})
    variance+=extra
  }
  return passes
}
export function titleFocus(frame){
  if(!strength)return frame
  const {width:w,height:h}=frame
  if(output?.width!==w||output.height!==h){
    output=new ImageData(w,h)
    pixels=new Uint32Array(output.data.buffer)
    tmp=new Uint32Array(w*h)
    levels=focusLevels(h)
  }
  output.data.set(frame.data)
  for(const {r,weights} of levels){
    const rows=weights.length
    for(const side of [1,-1]){
      const start=side===1?0:h-1
      for(let y=0;y<rows;y++){
        const i=(start+side*y)*w
        for(let x=0;x<w;x++){
          const j=i+x
          tmp[j]=tent(pixels[x>=r?j-r:j],pixels[j],pixels[x+r<w?j+r:j])
        }
      }
      for(let y=0;y<rows;y++){
        const weight=Math.round(weights[y]*strength)
        const i=(start+side*y)*w
        const upper=i-side*Math.min(y,r)*w,lower=i+side*Math.min(rows-1-y,r)*w
        for(let x=0;x<w;x++){
          const c=tent(tmp[upper+x],tmp[i+x],tmp[lower+x])
          pixels[i+x]=weight===256?c:blendPixel(pixels[i+x],c,weight)
        }
      }
    }
  }
  return output
}
