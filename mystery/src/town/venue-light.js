import {blendPixel,mix,tint} from './raster.js'

// The material follows the geometry through the room's depth test. A bottle
// in front of a tube blocks that section before we compute the light spill.
const channel=16
export const neonColours=[0xff208b,0x18d5fa,0xab48ff]
export function tube(a,group,draw){
  const old=a.fx
  a.fx=channel+group
  draw()
  a.fx=old
}

export function finishVenue(a,bar){
  const unlit=bar?null:a.color.slice()
  a.finish()
  a.fixedLight=true
  if(!bar){
    // Diffuse fill under white ceiling panels, including the stairwell.
    for(let i=0;i<a.color.length;i++)if(a.z[i]>=0)a.color[i]=mix(a.color[i],unlit[i],.66)
    return a
  }
  const {w,h,z,mat,color}=a
  const mask=a.neon=new Uint8Array(w*h)
  for(let i=0;i<mat.length;i++){
    const group=mat[i]-channel
    if(group<0||group>=neonColours.length)continue
    const x=i%w,y=i/w|0
    for(let j=Math.max(0,y-10);j<=Math.min(h-1,y+10);j++)for(let u=x-10;u<=x+10;u++){
      const k=j*w+u
      if(z[k]<-.03||z[k]>z[i]+.56)continue
      const falloff=1-((x-u)**2+(y-j)**2)/100
      if(falloff<=0)continue
      const amount=k===i?63:Math.round(falloff**3*34)
      if(amount>(mask[k]&63))mask[k]=group*64+amount
    }
  }
  for(let i=0;i<mask.length;i++)if(mask[i]){
    const c=neonColours[mask[i]>>6],power=mask[i]&63
    color[i]=power===63?tint(c,.74):mix(color[i],c,power/138)
  }
  return a
}

// Project the lit texels only when the camera moves. Keep the room atlas,
// street-light cache, picking surface and resident sprites untouched.
function projectLights(view,E,deck){
  const {x,y,step}=view.cache,{center,house}=view.openRoom
  const edge=(v,origin,offset)=>Math.floor((v+origin*house.scale)/step-offset)
  const l=Math.max(0,edge(center[0],-deck.ox,x)-1),r=Math.min(E.W,edge(center[0],deck.w-deck.ox,x)+2)
  const t=Math.max(0,edge(center[1],-deck.oy,y)-1),b=Math.min(E.H,edge(center[1],deck.h-deck.oy,y)+2)
  const groups=[[],[],[]]
  for(let j=t;j<b;j++){
    const v=Math.floor(deck.oy+(Math.floor((j+y)*step)+.5-center[1])/house.scale)
    for(let i=l;i<r;i++){
      const index=j*E.W+i
      if(!view.air.inside[index])continue
      const u=Math.floor(deck.ox+(Math.floor((i+x)*step)+.5-center[0])/house.scale)
      const q=deck.neon[v*deck.w+u]
      if(q)groups[q>>6].push(index*64+(q&63))
    }
  }
  return groups
}

export function neonLevel(n,time,still){
  const t=time*3.45+n*2.09
  return still?.78:.14+.86*(.5+.5*Math.sin(t))*(.86+.14*Math.sin(2.17*t))
}
export function lightBar(view,E,time){
  const groups=view.cache.barLights??=projectLights(view,E,view.plane.art)
  for(let n=0;n<groups.length;n++){
    const f=neonLevel(n,time,E.STILL)
    const c=neonColours[n],glow=E.rgb(c>>16,c>>8&255,c&255)
    const core=blendPixel(glow,E.rgb(255,251,246),Math.round(60+144*f))
    for(const code of groups[n]){
      const i=code>>>6,amount=code&63
      E.pix[i]=amount===63?blendPixel(E.pix[i],core,Math.round(81+175*f)):
        blendPixel(E.pix[i],glow,Math.round(amount*4.7*f))
    }
  }
}
