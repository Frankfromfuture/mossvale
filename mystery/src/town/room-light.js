import {brass,iron,cream,blendPixel,rgb,Z} from './raster.js'
import {shelfAt} from './cottage.js'
import {direction} from './solar.js'
import {castPoint} from './lamp-shadows.js'
import {neonLevel,neonColours} from './venue-light.js'

// All fixtures and rays live in local floor metres. The cutaway has the same
// three casements on the opposite side, and a transom above the entrance.
const ranges={reading:3.7,standing:4.1,table:4.6,wall:3.9,fire:3.45,neon:4.8}
const powers={reading:.78,standing:.68,table:.9,wall:.62,fire:.92,neon:.76}
const clamp=t=>Math.max(0,Math.min(1,t))
const weather=[1,.62,.21,.51,.12,.29]
export function placeLights(a,room,level,home){
  const id=room.house.id,{decor,suites}=room.floors[level]
  const add=(kind,x,y,z,group)=>a.bulbs.push({kind,at:[x,y,z],group})
  if(id==='clinic'){a.bulbs.length=0;return}
  const {main,display,wall}=decor
  if(id==='bluehour'){
    a.bulbs.length=0
    for(const d of [-1,1])add('neon',d*4.05,-3.88,2.55,d<0?1:0)
    for(const j of [-1,0,1])add('neon',-6.02,j*3.39,3.66,j?0:1)
    a.id=301
    add('neon',main.x,main.y+main.d*.5+.12,1.18,0)
    a.id=0
    add('neon',0,-3.96,2.96,2)
    return
  }
  if(home){
    home.shelf.forEach((item,i)=>{
      if(item==='lamp'){
        const [x,y,z]=shelfAt[i]
        a.id=i<3?301:i===5?302:0
        add('reading',x,y,z+.98)
        a.id=0
      }
    })
  }else{
    for(const y of [-1.83,1.61])add('wall',-5.85,y,2.58)
    for(let j=0;j<5;j++)if(wall[j]==='f')add('fire',(j-2)*2.5,-4.02,.78)
  }
  if(suites){
    // Floor lamps stand outside the walking lane, by the stair partition.
    for(const y of [-4.78,4.78]){
      a.round(3.22,y,.04,.32,.11,iron,10)
      a.round(3.22,y,.15,.065,2.27,brass,8)
      a.round(3.22,y,2.18,.48,.63,0xffda95,10,.29)
      a.round(3.22,y,2.81,.31,.07,brass,10)
      add('standing',3.22,y,2.49)
    }
  }else if(['breakfast','dining','tea','pizza','fondue','grill'].includes(display)){
    // A low enamel pendant follows the long axis of each dining table.
    const {x,y}=main
    a.id=301
    a.line([x,y,3.77],[x,y,4.34],iron,2)
    a.round(x,y,3.34,.23,.25,cream,10,.21)
    a.round(x,y,3.54,.57,.32,decor.scheme.trim,12,.2)
    a.round(x,y,3.5,.58,.06,brass,12)
    add('table',x,y,3.4)
    a.id=0
  }
}

// The vertical projection contains tables, bedheads, shelving and dividers.
// Ignore the lamp's own shade and the receiving face at either end of a ray.
export function visible(a,x,y,z,lx,ly,lz){
  const dx=lx-x,dy=ly-y,dz=lz-z,n=Math.min(20,Math.ceil(Math.hypot(dx,dy)*4))
  for(let step=1;step<n-1;step++){
    const t=step/n
    if(a.obstacle(x+t*dx,y+t*dy)>z+t*dz+.16)return .14
  }
  return 1
}
function pane(u,h){
  const edge=Math.min(1.01-Math.abs(u),h-1.08,3.38-h)
  const bar=Math.min(Math.abs(u)-.072,Math.abs(h-2.23)-.067)
  return clamp((Math.min(edge,bar)+.055)*8)
}
export function windowLight(a,x,y,z,ray){
  if(z>=3.44)return 0
  const side=ray.x>0?-6.1:6.1,tx=ray.x?(x-side)/ray.x:Infinity
  const ty=ray.y<0?(y-5.1)/ray.y:Infinity
  const t=Math.min(tx,ty)
  if(t<0||z+t>3.44)return 0
  const u=x-ray.x*t,v=y-ray.y*t
  let amount
  if(tx<=ty){
    const bay=Math.round((v+.09)/3.44)
    if(Math.abs(bay)>1)return 0
    amount=pane(v+.09-bay*3.44,z+t)
  }else{
    // Pairs of panes beside the cutaway doorway.
    amount=pane(Math.abs(u)-3.52,z+t)
  }
  if(!amount)return 0
  return amount*visible(a,x,y,z,u,v,z+t)
}

function reach(l,dx,dy,z){
  const r=(dx*dx+dy*dy)*l.invRadius
  if(r>=1)return 0
  const dz=z-l.localZ
  const slope=l.kind==='table'?clamp(1.34-r*1.5):1
  return l.power*(1-r)*(1-r)*slope/(1+.074*dz*dz)
}
function hearth(time,still){
  return still?.65:.64+.17*Math.sin(time*3.2)+.115*Math.sin(time*6.2+.48)+.054*Math.cos(time*10.3)
}
const moon={x:1.34,y:-.36}
function clock(sample){
  const ray=direction(sample.solar)
  return {...sample,ray,low:Math.abs(ray.x)/1.6,clear:weather[sample.sky]??1}
}

// One active storey. Discard the light fields on exit, while the regular
// room cache can keep the geometry ready for a return visit.
export class RoomLight{
  constructor(room,plane){
    const {house:b}=room,a=plane.art
    this.art=a
    this.floor=plane.z
    this.scale=b.scale
    this.room=room
    this.bar=b.id==='bluehour'
    this.clinic=b.id==='clinic'
    this.dining=['fondue','pizzeria','quaygrill'].includes(b.id)
    this.sources=a.bulbs.map(({kind,at:[x,y,z],group})=>{
      const point={x:b.x+x*b.scale,y:b.y+y*b.scale},radius=ranges[kind]
      return {kind,x,y,localZ:z,group,power:powers[kind],invRadius:1/(radius*radius),
        point,z:z*b.scale,radius:radius*b.scale,casters:[],indoor:this}
    })
    const size=a.z.length
    this.warm=new Uint8Array(size)
    this.pulse=new Uint8Array(size)
    this.ready=new Uint8Array(size)
    this.beam=[new Uint8Array(size),new Uint8Array(size)]
  }
  // Record only the texels used by this camera. Their local light levels
  // do not depend on time, zoom or the number of people in the room.
  measure(i,x,y,z){
    const a=this.art
    let warm=0,peak=0,group=0
    for(const l of this.sources){
      const q=reach(l,x-l.x,y-l.y,z)
      if(!q)continue
      const amount=q*visible(a,x,y,z,l.x,l.y,l.localZ)
      if(l.kind==='fire'||l.kind==='neon'){
        if(amount>peak){peak=amount;group=l.group??0}
      }else warm+=amount*(1-warm)
    }
    this.warm[i]=Math.round(warm*255)
    if(peak>.014)this.pulse[i]=group*64+Math.min(63,Math.round(peak*63))
    this.ready[i]=1
  }
  prepare(light,s){
    this.dark=!this.floor&&this.room.cottage?.dark||this.room.house.id==='farmstead'&&s.lamps.farmstead===false
    this.night=light.night
    this.alpha=light.alpha/256
    if(this.key!==light.key){
      this.key=light.key
      this.samples=[clock(light.a),clock(light.b)]
      this.beam[0].fill(0);this.beam[1].fill(0)
    }
  }
  colour(i,c,end){
    if(this.clinic)return c
    const a=this.art,z=a.z[i],{x,y}=a.world(i%a.w+.5,(i/a.w|0)+.5,z)
    if(!this.ready[i])this.measure(i,x,y,z)
    const field=this.pulse[i],pulse=(field&63)/63
    if(this.bar){
      const n=neonColours[field>>6]
      return rgb(6+(c>>16)*.83+(n>>16)*pulse*.29,3+(c>>8&255)*.78+(n>>8&255)*pulse*.29,
        10+(c&255)*.92+(n&255)*pulse*.32)
    }
    const {night,ray,clear,low}=this.samples[end]
    const sun=night<1?windowLight(a,x,y,z,ray)*clear*(1-night):0
    const blue=night?windowLight(a,x,y,z,moon)*(.45+.55*clear)*night:0
    this.beam[end][i]=Math.round(sun*255)
    const glow=this.dark?0:this.warm[i]/255*(.32+.68*night)
    const room=this.dining?.79:.9
    const base=room*(1-night)+night*(this.dark?.32:this.dining?.46:.53)
    const lamp=glow*(.78+.22*night)
    const hot=lamp+pulse*(.38+.22*night)
    const r=c>>16,g=c>>8&255,b=c&255
    return rgb(r*(base+.16*sun+.26*hot)+sun*91+hot*119+blue*19,
      g*(base+.14*sun+.1*hot)+sun*(83-21*low)+lamp*79+pulse*28+blue*42+night*5,
      b*(base+.09*sun)+sun*(57-38*low)+lamp*32+blue*79+night*(this.dark?30:17)+5)
  }
  cell(i){
    const {x,y,grid}=this.cache,w=this.width
    return grid.col(i%w+x)+grid.row((i/w|0)+y)*this.art.w
  }
  direct(i){
    if(this.clinic)return .34
    if(this.bar||this.night===1)return 0
    const j=this.cell(i)
    const f=this.beam[0][j]*(1-this.alpha)+this.beam[1][j]*this.alpha
    return (1-this.night)*.12+f*.82/255
  }
  begin(view,E,time){
    this.cache=view.cache;this.width=E.W
    if(view.room)view.sun.indoor=this
    const flame=hearth(time,E.STILL)
    const pulse=this.bar?neonColours.map((c,j)=>neonLevel(j,time,E.STILL)):[flame]
    for(const l of this.sources){
      const {sx,sy}=view.project(l.point.x,l.point.y,this.floor+l.z)
      l.sx=sx;l.sy=sy;l.casters.length=0
      l.level=l.kind==='fire'?.62+flame*.38:this.bar?.58+.42*pulse[l.group]:
        this.dark?0:.32+.68*this.night
    }
    if(!this.sources.some(l=>l.kind==='fire'||l.kind==='neon'))return
    if(view.cache.detail&&view.cut===1){
      this.nativePulse=pulse
      return
    }
    // Restrict animated spill to a sparse set of visible receivers. A pan or
    // change of floor creates a new cache and rebuilds the screen addresses.
    let groups=this.cache.roomPulse
    if(!groups){
      const {step,x,y}=this.cache,a=this.art,[u,v]=this.room.center
      const left=Math.max(0,Math.floor((u-a.ox*this.scale)/step-x)-1)
      const right=Math.min(E.W,Math.ceil((u+(a.w-a.ox)*this.scale)/step-x)+1)
      const top=Math.max(0,Math.floor((v-a.oy*this.scale-this.floor*Z)/step-y)-1)
      const bottom=Math.min(E.H,Math.ceil((v+(a.h-a.oy)*this.scale-this.floor*Z)/step-y)+1)
      groups=this.cache.roomPulse=pulse.map(()=>[])
      for(let j=top;j<bottom;j++)for(let i=j*E.W+left;i<j*E.W+right;i++){
        if(!view.air.inside[i])continue
        const field=this.pulse[this.cell(i)]
        if(field)groups[field>>6].push(i*64+(field&63))
      }
    }
    this.spill(E.pix,groups,pulse,E)
  }
  spill(pixels,groups,pulse,E){
    for(let j=0;j<pulse.length;j++){
      const c=this.bar?neonColours[j]:0xff992b
      const tint=E.rgb(c>>16,c>>8&255,c&255)
      const amount=pulse[j]*(this.bar?1.52:2.25)
      for(const entry of groups[j]){
        const i=entry>>>6
        if(pixels[i])pixels[i]=blendPixel(pixels[i],tint,Math.round((entry&63)*amount))
      }
    }
  }
  actor(view,E,foot,head,sz,x,y,z,start,end){
    const k=view.scale,b=this.room.house,scale=this.scale
    if(start===end||Math.abs(z/k-this.floor)>.22)return
    const u=(x/k+view.cx-b.x)/scale,v=(y/k+view.cy-b.y)/scale
    let first,second,peak=.024,next=.024
    for(const l of this.sources){
      if(!l.level)continue
      const power=reach(l,u-l.x,v-l.y,1)*l.level
      if(power<next)continue
      const weight=power*visible(this.art,u,v,1,l.x,l.y,l.localZ)
      if(weight>peak){second=first;next=peak;first=l;peak=weight}
      else if(weight>next){second=l;next=weight}
    }
    if(first)first.casters.push(start,end)
    if(second&&!view.lamps.single)second.casters.push(start,end)
    const dark=this.dark?this.night*.34:!this.bar?this.night*.14:.15
    if(!first&&!dark)return
    const c=this.bar&&first?neonColours[first.group]:first?.kind==='fire'?0xff8e33:0xffca70
    const tint=E.rgb(c>>16,c>>8&255,c&255),shade=E.rgb(23,31,72)
    const mid=foot.sx,dir=first&&first.sx<mid?-1:1
    const left=Math.max(1,Math.floor(mid-10*sz)),right=Math.min(E.W-1,Math.ceil(mid+10*sz))
    for(let j=Math.max(1,Math.floor(head.sy-6*sz));j<Math.min(E.H,foot.sy+2*sz);j++){
      for(let i=j*E.W+left;i<j*E.W+right;i++){
        if(E.zb[i]===E.bakedZ[i])continue
        let base=dark?blendPixel(E.pix[i],shade,Math.round(256*dark)):E.pix[i]
        if(first){
          const edge=E.zb[i+dir]===E.bakedZ[i+dir]||E.zb[i-E.W]===E.bakedZ[i-E.W]
          const face=clamp(.5+(i%E.W-mid)*dir/(12*sz))
          base=blendPixel(base,tint,Math.round(peak*(edge?218:(this.bar?124:74)*face)))
        }
        E.pix[i]=base
      }
    }
  }
  cast(E,heights,material,k){
    for(const l of this.sources)if(l.casters.length)castPoint(l,E,heights,material,k,this.art)
  }
  shadow(l,E,i,dx,dy,height,mask){
    const x=l.x+(dx+dy)*Math.SQRT1_2/this.scale,y=l.y+(dy-dx)*Math.SQRT1_2/this.scale
    const z=height/this.scale
    let f=reach(l,x-l.x,y-l.y,z)*l.level
    if(f<.008)return
    f*=mask/255*visible(this.art,x,y,z,l.x,l.y,l.localZ)
    const c=E.pix[i],hue=this.bar?neonColours[l.group]:0xffaa53
    const dark=(v,t)=>v*(1-Math.min(.67,(.36+t/255)*f*1.45))
    E.pix[i]=E.rgb(dark(c&255,hue>>16),dark(c>>8&255,hue>>8&255),dark(c>>16&255,hue&255))
  }
}
