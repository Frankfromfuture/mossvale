import {clamp,noise,foothill,riverside,shore} from './world.js'

// The walkable grid ends under the trees. These profiles continue the terrain
// past it without displacing a path, a saved coordinate or a playing field.
export const ease=t=>{t=clamp(t,0,1);return t*t*(3-2*t)}
const lobe=(x,c,r)=>Math.max(0,1-((x-c)/r)**2)**2
// The renderer, the far landscape and the current sample the same section
// through a bend. Cache the 1-D profiles at eight samples per metre.
function profile(fn){
  const samples=Float32Array.from({length:1793},(_,i)=>fn(i/8-112))
  return x=>{
    const u=clamp((x+112)*8,0,1791),i=u|0
    return samples[i]+(samples[i+1]-samples[i])*(u-i)
  }
}
const bankLine=sign=>profile(y=>{
  const headland=sign<0?5.8*lobe(y,-28,10)+4.1*lobe(y,4,8)+5.4*lobe(y,32,13):
    4.4*lobe(y,-41,9)+5.7*lobe(y,-5,11)+4.6*lobe(y,25,7)
  return riverside(sign*70,Math.max(-59,y))+70+.62+headland+1.9*noise(y*.19,sign*32.5)
    +.67*noise(y*.76,sign*13)-.019*Math.max(0,y-38)**2
})
const west=bankLine(-1),east=bankLine(1)
export const lip=(x,y)=>x<0?west(y)+x:east(y)-x
export const bankX=(sign,y)=>sign*(sign<0?west(y):east(y))
const width=sign=>profile(y=>4.7+4.9*noise(y*.07,sign*87)+1.7*noise(y*.32,sign*5)
  +4.8*lobe(y,sign<0?-11:-25,12)+3.7*lobe(y,16,8)+.37*Math.max(0,y-39))
const westWidth=width(-1),eastWidth=width(1)
export const span=(x,y)=>x<0?westWidth(y):eastWidth(y)
// Fraction of open sea at the two outlets. Fade the breakers out before
// they reach the river, so there is no line of foam across the channel.
export const outlet=(x,y)=>Math.abs(x)<65?0:ease((.65-lip(x,y))*.45)*ease((span(x,y)+lip(x,y)+.64)*.47)
export const waterLevel=y=>-1.15+1.09*ease((y-23)/21)
export const mountainFoot=profile(x=>foothill(x)-2-4.7*noise(x*.093,17)-6.6*lobe(x,-25,18)
  -5.4*lobe(x,37,11)-2.6*lobe(x,6,8)+.92*Math.sin(x*.51))
export const tide=profile(x=>{
  const c=shore(x)
  const extra=2.36*lobe(x,-51,9)+1.83*lobe(x,-23,5)+2.45*lobe(x,37,11)+1.78*lobe(x,58,5)
    +4.25*lobe(x,69,7)+3.5*lobe(x,-68,7)
  return c+extra+ease((Math.abs(x-13)-13)/8)*(.2+noise(.39*x,7)*.71)
})
// Signed distance to the joined channel. A pair of alluvial tongues split
// the water on the wider bends. Nothing here carries a walkable surface.
export function shoal(x,y,side){
  const d=x<0?y+11:y+25
  if(Math.abs(d)>6)return 0
  const across=side+span(x,y)*.49+.27*d
  return Math.max(0,1-(d/5.9)**2-(across/2.14)**2)
}
