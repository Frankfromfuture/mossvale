import {rgb,lerp,rampOf} from './vendor/engine.js'
import {clamp} from './world.js'
import {rgb as paint,mix,tint} from './raster.js'
import {fadeBetween} from './daylight.js'
import {raining} from './life.js'

// Sunlit plaster warms sooner than the lanes. Shadow colours are mixed from
// the original pigments so blue tiles and red brick stay distinct at dusk.
function skyLight(c,water,shade,dawn){
  const r=c>>16,g=c>>8&255,b=c&255,l=(r+2*g+b)*.25
  if(water)return paint(22+.56*r+.05*l,9+.73*g,27+.76*b)
  const light=(1-shade*.95)*(.72+.28*l/255)
  return paint(
    lerp(25+.37*r,24+1.01*r+.16*l,light),
    lerp(21+.32*g,15+.72*g+.12*l,light),
    lerp(56+.47*b+.05*l,20+.43*b+(dawn?.28:.14)*l,light))
}

function moonLight(c,water){
  const r=c>>16,g=c>>8&255,b=c&255
  const light=.94
  if(water)return paint(3+.12*r,12+.39*g,27+.52*b)
  return paint(5+(.29*r+.024*b)*light,14+(.42*g+.09*b)*light,29+(.37*b+.065*r+.11*g)*light)
}

export function streetLight(palette,sky,night,dawn,wet=0,native=false){
  const dusk=fadeBetween(0,.55,night),moon=fadeBetween(.42,1,night)
  const fog=[0,.12,.21,.23,.38,.28][sky]*(1-.48*night)
  const sun=[1,.74,.31,.66,.19,.38][sky],rain=raining(sky)?1:wet
  const mist=mix(0x7490a1,0x284867,moon),glass=mix(0x30465e,0x0b2038,moon)
  return (col,mat,dither,occlusion)=>{
    let c=col
    if(mat===12){
      c=tint(c,.87+.24*night)
    }else if(mat===13){
      c=tint(c,.98-.19*night)
    }else if(mat===6){
      if(night)c=mix(c,0xffb454,.17*night)
    }else{
      const leaves=mat===3||mat===8,water=mat===1||mat===4||mat===9
      if(sky===3&&(leaves||mat===0&&((c>>8&255)>(c>>16))||mat===5))c=mix(c,0xecf7fb,.56)
      if(rain&&mat===0)c=tint(c,1-.13*rain)
      if(sky===4)c=tint(c,.82)
      if(sky===5)c=mix(c,0xd4e7e0,.21)
      const shadow=occlusion*(leaves?.59:1)
      const base=c
      if(dusk<1){
        const r=c>>16,g=c>>8&255,b=c&255
        if(water)c=paint(6+r*.74,g*1.03+5,b*.91+8)
        else if(leaves)c=paint(r*1.04+3,g*1.09+7,b+14+shadow*15)
        else c=paint(r+12,g*1.045+7,b*.97+7)
        if(shadow)c=mix(c,mix(tint(c,.59),0x334677,.26),shadow*sun)
      }
      if(dusk&&moon<1)c=mix(c,skyLight(base,water,shadow*sun,dawn),dusk)
      if(moon)c=mix(c,moonLight(base,water),moon)
      if(fog)c=mix(c,mist,fog)
      if(mat===2)c=mix(c,glass,.52)
    }
    // Keep full colour precision for masonry, foliage and pavement.
    if(native)return rgb(c>>16,c>>8&255,c&255)
    // The distant map still uses its four-tone ramp and anchored grid.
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
