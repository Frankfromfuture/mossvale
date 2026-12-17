import {fountain} from './avenues.js'
import {parkShift} from './survey.js'
import {W,H,OX,OY,pix,zb,rgb,STILL,bayerAt} from './vendor/engine.js'
import {halfWidth} from './river.js'
import {clamp,mod,hash,noise,stream} from './world.js'
import {lip,span,tide,outlet} from './watershed.js'
import {raining} from './life.js'
import {blendPixel} from './raster.js'
import {DENSITY} from './frame.js'

const white=rgb(235,255,249),blue=rgb(172,202,224),foam=rgb(166,235,217)
const mist=rgb(221,234,228),cloud=rgb(42,53,88),gold=rgb(255,213,132)
const sunset=rgb(255,174,98),moonbeam=rgb(111,217,255)
const tau=Math.PI*2
export function gust(t,sky){
  if(STILL)return 0
  const swell=.72+.21*Math.sin(t*1.42)+.15*Math.sin(.73*t+.9)
  return [1,1.4,1.9,1.31,2.75,.65][sky]*swell
}
function paint(i,c,f){
  const a=pix[i],k=1-f
  pix[i]=rgb((a&255)*k+(c&255)*f,(a>>8&255)*k+(c>>8&255)*f,(a>>16&255)*k+(c>>16&255)*f)
}
export class Weather{
  constructor(){
    const size=W*H
    this.opacity=new Uint8Array(7)
    this.inside=new Uint8Array(size)
    this.reserve(Math.ceil(size/8))
    this.reset()
  }
  // Most streets have very little moving water. Grow to a full screen only
  // when the beach or open sea actually needs the space.
  reserve(n){
    const grow=(Type,old)=>{
      const next=new Type(n)
      if(old)next.set(old)
      return next
    }
    this.cells=grow(Uint32Array,this.cells)
    this.colors=grow(Uint32Array,this.colors)
    this.x=grow(Float32Array,this.x)
    this.band=grow(Float32Array,this.band)
    this.grain=grow(Float32Array,this.grain)
    this.type=grow(Uint8Array,this.type)
    this.source=grow(Uint32Array,this.source)
  }
  allocate(){
    if(this.count===this.cells.length)this.reserve(Math.min(W*H,this.count*2))
    return this.count++
  }
  reset(){
    this.count=this.cached=0
    this.inside.fill(0)
  }
  // Keep the wave phase and last colour of the water that moved with the map.
  retain(dx,dy,keep){
    let n=0
    for(let j=0;j<this.count;j++){
      const cell=this.cells[j],x=cell%W-dx,y=(cell/W|0)-dy
      if(!keep(x,y))continue
      this.cells[n]=x+y*W
      this.x[n]=this.x[j];this.band[n]=this.band[j]
      this.grain[n]=this.grain[j];this.type[n]=this.type[j]
      this.colors[n]=this.colors[j];this.source[n]=this.source[j]
      n++
    }
    this.count=this.cached=n
  }
  // Only a few broken glints move in the softened backdrop. Side streams
  // run south, following each meander all the way to the surf.
  offshore(i,x,y){
    const side=y<53&&y> -60&&Math.abs(x)>63&&lip(x,y)>-span(x,y)-.45
    if(!side&&y<42)return false
    const grain=hash(x*6,y*6)
    if(grain>(side?.28:.083))return true
    const j=this.allocate()
    this.cells[j]=i;this.x[j]=side?y:x-y
    this.band[j]=side?lip(x,y):x+y;this.type[j]=side?11:10
    this.grain[j]=grain
    return true
  }
  // Store only pixels where the actual visible surface is wet. Bridge decks,
  // boats, quays, room floors and the edge of the map stay out of the current.
  surface(i,x,y,mat,atlas,shade){
    let d
    if(mat===9)d=y
    else if(mat===1){
      if(Math.abs(x)>65&&lip(x,y)<1.35){this.offshore(i,x,y);return}
      d=(y-stream(x))*4.5/halfWidth(x)
    }
    else if(mat===4||mat===5){
      d=y-tide(x)
      if(d< -1.94)return
      if(mat===4&&d<4&&outlet(x,y)>hash(x*6,y*7)){this.offshore(i,x,y);return}
    }else{
      if(noise(x*1.57,y*2.43)<.76)return
      mat=7;d=y
    }
    const n=this.allocate()
    this.cells[n]=i;this.x[n]=x;this.band[n]=d;this.type[n]=mat
    this.grain[n]=hash(x*9,y*13)
    this.source[n]=atlas*8+Math.round(4*shade)
  }
  flow(t,sky,night,art,wet,dawn,viewLight){
    const wind=gust(t,sky),chop=sky===4?1.25:sky===2?.99:.6
    const shine=(1-night*.42)*(raining(sky)?.77:1)
    const dusk=1-Math.abs(2*night-1),mist=dawn?rgb(218,242,237):0
    const ripple=blendPixel(night<.5?white:moonbeam,sunset,Math.round(dusk*256))
    // Water steps at the engine's wind rate. Between ticks only the exposed
    // strips need fresh trigonometry, even when the camera is walking.
    const start=this.tick===t&&this.light===viewLight?this.cached:0
    this.light=viewLight
    for(let j=0;j<start;j++)pix[this.cells[j]]=this.colors[j]
    for(let j=start;j<this.count;j++){
      const i=this.cells[j],x=this.x[j],d=this.band[j],grain=this.grain[j]
      const m=this.type[j]
      if(m===11){
        const pulse=Math.sin(x*2.9+d*6.7-t*2.55)+Math.sin(d*12+x*.7-t*.34)
        if(pulse>1.38)paint(i,ripple,shine*.29)
        else if(pulse< -1.51)paint(i,cloud,.18)
      }else if(m===10){
        if(Math.sin(x*.5+d*3.5+t*1.9)+Math.cos(x*.23-t*1.36)>1.54)paint(i,ripple,shine*(.26+2*grain))
      }else if(m===7){
        // Little pools catch the light between paving stones.
        const glint=Math.cos(x*2.5+d*12+t*4.8)
        paint(i,glint>.93?white:blue,wet*(glint>.93?.2+.05*grain:.10))
      }else if(m===9||m===1){
        const packed=this.source[j],shade=(packed&7)*.25
        const light=shine*(1-.93*shade)
        const run=x+d,drift=run*6.5-t*(2.05+.42*wind)
        const wave=Math.sin(drift)+.62*Math.cos(2.17*drift+.21*x+t)
        const at=(packed>>>3)+Math.round(wave*2.35+grain)+(Math.round(wave)*art.w)
        const reflected=art.mirror[at>>8]?.[at&255]
        if(reflected){
          const v=.91-.49*night,b=.98-.29*night
          const c=rgb((reflected>>16)*v+night*9,(reflected>>8&255)*b,(reflected&255)*b+night*29)
          pix[i]=blendPixel(pix[i],c,54+Math.round((wave+1.65)*14))
        }
        if(dusk>.04){
          const sun=1-Math.min(1,Math.abs(x-d-10+.38*wave)/7.8)
          if(sun)paint(i,sunset,dusk*light*sun*(.35+.13*wave))
        }
        if(mist){
          const drift=Math.sin(x*.46+t*.16)+.5*Math.cos(x*.87+d*.82-t*.28)
          const bank=clamp(.65+.24*drift-.13*Math.abs(d-1.5*drift),0,1)
          paint(i,mist,dawn*(m===9?.18:.46)*bank)
        }
        if(m===9){
          const w=Math.sin((x+d)*14+t*2.2)+.62*Math.sin((x-d)*3.7-t*1.8)+grain*.42
          if(w>1.6)paint(i,ripple,.53*light)
          else if(w< -1.09)paint(i,cloud,.25)
          // Broken reflection of the lantern just above the west bank.
          if(night>.25&&Math.abs(x-d+45.61+parkShift+.2*w)<.34&&w>.08)paint(i,gold,night*(.33+.4*grain))
        }else{
          // Move downstream in river coordinates, following every bend.
          const cross=d*9+.71*Math.sin(x*1.4-t*1.7)
          const crest=Math.cos(cross)+.66*Math.sin(x*3.16-3.7*t+Math.floor(d*3)*5.7)+.28*grain
          if(crest>1.68)paint(i,ripple,light*(crest>1.81?.68:.32))
          else if(crest< -1.08)paint(i,cloud,.24)
          if(Math.abs(d)>3.95&&Math.sin(d*17-x*4+t*5.5)>.55)paint(i,foam,.46*shine)
          const wake=x-t*1.9+Math.floor(d*2.7)*15.3
          const trail=wake-Math.floor(wake/8.6)*8.6
          if(trail<.51&&mod(d*2.7+.14*Math.sin(x*3-t*4),1)<.24)paint(i,ripple,light*(.58-trail*.68))
        }
      }else{
        // Each band runs up onto the sand, foams and thins as it drains back.
        const phase=t*1.71+x*.29+.53*Math.cos(x*1.26+t*.52)
        const line=-.56+(.47+chop*.29)*Math.cos(phase)+.13*Math.sin(x*3.7+t*.8)
        const z=d-line
        if(z<-.22){
          if(z> -1.01)paint(i,rgb(106,135,133),.24)
          continue
        }
        const lace=.12+grain*.24+.13*Math.sin(4*x+t)
        if(z<lace){
          if(z> -grain*.22)paint(i,white,(.72+.27*grain)*shine)
        }else if(z<1.29){
          paint(i,foam,(.72-.41*z)*shine)
          if(z<.86&&grain>.66+.19*Math.sin(x*4+t*4))paint(i,white,shine*.69)
        }else{
          const breaker=mod(d+1.06*t+.31*Math.sin(x*1.27+t)+.38*Math.sin(x*.67+t*.83),3.58)
          const shimmer=Math.sin(x*2.81+d*7.3+t*1.61)+.55*Math.cos(x*3.7+10.5*d+t*2.21)
          if(breaker<.11+chop*.089&&grain>.31)paint(i,foam,(.46+.31*grain)*shine)
          else if(shimmer>1.41-.12*wind&&grain>.34)paint(i,ripple,.78*shine)
          else if(shimmer< -1.03)paint(i,cloud,.13)
        }
      }
    }
    for(let j=start;j<this.count;j++)this.colors[j]=pix[this.cells[j]]
    this.cached=this.count;this.tick=t
  }
  sky(view,t,sky,night){
    const breeze=gust(t,sky)
    const draw=(x,y,color,alpha)=>{
      if(x<0||y<0||x>=W||y>=H)return
      const i=(x|0)+(y|0)*W
      if(!this.inside[i]&&zb[i]>-1e8)paint(i,color,alpha)
    }
    const clearing=sky===0?view.wet:0
    if(sky===1||sky===4||sky===5||clearing){
      // Soft banks move over the landscape on a coarse world-aligned grid.
      const fog=sky===5,light=sky===4&&!STILL?Math.max(0,1-mod(t+6,10.75)*2.3)*.35:0
      const dx=(view.cx-view.cy)*.07778+t*(fog?.17:.115)
      const dy=(view.cx+view.cy)*(fog?.184:.09192)+t*(fog?0:.036)
      // Keep the original spacing of the noise field in world units. The
      // seven opacity levels still dither per detail pixel, even in fog.
      const k=1/view.scale,bw=Math.round(4*DENSITY),bh=Math.round(3*DENSITY)
      const strength=(clearing?.23*clearing:fog?.52:sky===4?.36:.31)*(1-night*.43)
      const tint=light?white:fog?mist:cloud,alpha=this.opacity
      for(let j=0;j<=6;j++)alpha[j]=Math.round(256*(light||j*strength/6))
      for(let y=0;y<H;y+=bh)for(let x=0;x<W;x+=bw){
        const l=noise((x-OX)*k*.011+dx,(y-OY)*k*(fog?.052:.026)+dy)
        const f=6*clamp((l-.24)*.98,0,1)
        if(!f&&!light)continue
        const right=Math.min(W,x+bw),bottom=Math.min(H,y+bh)
        for(let v=y;v<bottom;v++)for(let u=x,i=x+v*W;u<right;u++,i++){
          const a=alpha[(f+bayerAt(u,v))|0]
          if(!a||zb[i]<-1e8||this.inside[i])continue
          // Blend red and blue in parallel, using the gap for the carry.
          const p=pix[i],b=256-a
          const rb=((p&0xff00ff)*b+(tint&0xff00ff)*a)>>>8
          const g=((p&0xff00)*b+(tint&0xff00)*a)>>>8
          pix[i]=0xff000000|(rb&0xff00ff)|(g&0xff00)
        }
      }
    }
    if(raining(sky)||sky===3){
      const snow=sky===3,storm=sky===4
      const amount=Math.round((snow?345:storm?730:440)*W*H/(360*280))
      for(let j=0;j<amount;j++){
        const h=hash(j,19),cycle=t*(snow?.078+h*.046:.36+.19*h)+hash(j,9)
        const f=mod(cycle,1),u=hash(j,cycle|0)
        const x=Math.floor(mod(u*W-(snow?11*Math.sin(t*1.23+j):0)-f*(storm?104:59),W))
        const y=Math.floor(f*H)
        if(snow){
          draw(x,y,white,.74+h*.26)
          if(h>.83)draw(x+1,y,white,.82)
        }else{
          const len=(storm?4:2)+h*3
          const slope=.17+breeze*.14
          for(let n=0;n<len;n++)draw(x-Math.round(n*slope),y+n,blue,.19+.44*n/len)
          if(j%5===0){
            const v=mod(t*2.8+j*.043,1)
            const a=hash(j+3,Math.floor(t*2.8+j*.043))
            const b=hash(j+1,Math.floor(t*2.8+j*.043))
            const px=Math.floor(a*W),py=Math.floor(b*H)
            const r=1+Math.floor(v*3)
            if(!view.tag[px+py*W]){
              for(const m of [-1,1]){
                draw(px+m*r,py,white,.78*(1-v))
                draw(px,py+m,blue,.47*(1-v))
              }
            }
          }
        }
      }
    }
    // Drops from the fountain follow short arcs into the lower basin.
    const q=view.project(fountain.x,fountain.y,1.5)
    if(q.sx>-52&&q.sx<W+52&&q.sy>-52&&q.sy<H+52){
      for(let j=0;j<16;j++){
        const a=j*tau/8,u=mod(t*1.34+j*.357,1),r=.82+.37*u
        const p=view.project(fountain.x+Math.sin(a)*r,fountain.y+Math.cos(a)*r,1.93+.43*u-1.74*u*u)
        if(view.tag[(p.sx|0)+(p.sy|0)*W]===101)draw(p.sx,p.sy,white,.93)
      }
    }
    if(view.cy>26&&sky!==4){
      // Three gulls banking over the cove.
      for(let j=0;j<3;j++){
        const u=mod(t*.89+2.73*j,23),h=Math.sin(.72*t+j)
        const p=view.project(u+3,51+1.4*h,2.95+h*.73)
        const wing=Math.round(Math.sin(t*5+j))
        for(const m of [-1,1]){
          draw(p.sx+m,p.sy,white,.97)
          draw(p.sx+m*2,p.sy+wing,white,.97)
        }
        draw(p.sx,p.sy+1,cloud,.87)
      }
    }
  }
}
