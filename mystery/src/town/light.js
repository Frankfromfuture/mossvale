import {rgb,lerp,rampOf} from './vendor/engine.js'
import {clamp} from './world.js'
import {rgb as paint,mix,tint} from './raster.js'
import {raining} from './life.js'

// At twilight the sun still reaches roofs and upper storeys. Use the actual
// shadow map to separate that warm light from the cool light in the streets.
function skyLight(c,water,shade,dawn){
  const r=c>>16,g=c>>8&255,b=c&255,l=(r+2*g+b)*.25
  if(water)return paint(13+.84*r+.08*l,8+.84*g,42+.83*b)
  const light=(1-shade*.94)*(.72+.28*l/255)
  return paint(
    lerp(25+.49*r,15+1.03*r+.16*l,light),
    lerp(12+.33*g,8+.68*g+.08*l,light),
    lerp(50+.46*b+.06*l,16+.51*b+(dawn ? .22 : .045)*l,light))
}

function moonLight(c,water,shade){
  const r=c>>16,g=c>>8&255,b=c&255
  const light=1-shade*.41
  if(water)return paint(3+.14*r,12+.48*g,39+.61*b)
  return paint(6+(.38*r+.026*b)*light,10+(.39*g+.08*b)*light,31+(.425*b+.075*r+.14*g)*light)
}

const panes=[0xffc45a,0xffdf89,0xffad46,0xffce70]
export function streetLight(palette,sky,night,dawn){
  const dusk=1-Math.abs(2*night-1),moon=Math.max(0,2*night-1)
  const fog=[0,.14,.28,.23,.41,.29][sky]*(1-.48*night)
  const sun=1-fog*1.67,wet=raining(sky)
  const lights=clamp((night-.18)*3.4,0,1)
  return (col,mat,dither,occlusion,id)=>{
    let c=col
    if(mat===6){
      if(night)c=mix(c,0xffb454,.17*night)
    }else{
      if(sky===3&&(mat===3||mat===8||mat===0&&((c>>8&255)>(c>>16))||mat===5))c=mix(c,0xecf7fb,.56)
      if(wet&&mat===0)c=tint(c,.88)
      if(sky===4)c=tint(c,.82)
      if(sky===5)c=mix(c,0xd4e7e0,.21)
      const shadow=occlusion*(mat===3?.57:1)
      const water=mat===1||mat===4||mat===9
      const base=c
      if(shadow)c=mix(c,mix(tint(c,.62),0x2e2654,.18),shadow*sun)
      if(dusk)c=mix(c,skyLight(base,water,shadow,dawn),dusk)
      if(moon)c=mix(c,moonLight(base,water,shadow),moon)
      if(fog)c=mix(c,night>.5?0x394d91:0x657994,fog)
      if(mat===2&&lights)c=mix(c,panes[id&3],lights)
    }
    // Preserve the engine's four closely spaced tones and anchored Bayer grid.
    const base=c&0xf8f8f8
    let lut=palette.get(base)
    if(!lut){
      const r=(base>>16)+4,g=(base>>8&255)+4,b=(base&255)+4
      const ramp=rampOf([r,g,b])
      lut=[0,1,2,3].map(t=>{
        const m=ramp[t<2?2:4],q=t===0||t===3?.16:.05
        return rgb(lerp(r,m&255,q),lerp(g,m>>8&255,q),lerp(b,m>>16&255,q))
      })
      palette.set(base,lut)
    }
    return lut[clamp(Math.floor(((c&7)+(c>>8&7)+(c>>16&7))/7+dither),0,3)]
  }
}
