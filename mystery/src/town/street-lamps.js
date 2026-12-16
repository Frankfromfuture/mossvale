import {relative} from './placement.js'
import {emitter,falloff,transmission,castPoint} from './lamp-shadows.js'
import {W,H,pix,rgb,ground} from './vendor/engine.js'
import {clamp,houses,mod,objects,hash} from './world.js'
import {blendPixel,LAMP_GLASS} from './raster.js'
import {hotelSignHeight} from './shop-signs.js'
import {fadeBetween} from './daylight.js'
import {standards,curbLights,gatePillars} from './avenues.js'
import {farmGate,pathLights} from './highland.js'

// Share the exact locations and brightness between the ground pass and
// the depth-tested glass. Decorative posts never consume a saved object ID.
const farmhouse=houses.find(b=>b.id==='farmstead')
const porch=[-1,1].map(side=>({get x(){return relative(farmhouse,side*1.08,farmhouse.d/2+.21).x},get y(){return relative(farmhouse,side*1.08,farmhouse.d/2+.21).y},get removed(){return farmhouse.removed},z:2.04}))
const lamps=objects.filter(o=>o.kind==='lamp')
function group(key,points,z,bulb,halo,power,spread=1){
  for(const p of points)lamps.push({kind:'lamp',id:key+'-'+p.x+'-'+p.y,i:lamps.length+500,tag:p.tag,
    get x(){return p.x},get y(){return p.y},get removed(){return p.removed},z:p.z??z,bulb,halo,power,spread,group:key})
}
group('standard',standards,3.85,.32,15,1)
group('gate',gatePillars,2.87,.51,19,1.04,1.2)
group('street',curbLights,2.86,.34,14,.92)
group('entrance',farmGate,2.94,.47,19,1.12,1.22)
group('porch',porch,2.04,.22,10,.68,.67)
group('garden',pathLights,1.03,.205,10,.51,.62)

// River glints are animated; their sources belong to the static scenery.
export const riversideLamps=lamps.filter(p=>p.y>=5&&p.y<=13)
const opening={bluehour:11,fondue:10,pizzeria:10,quaygrill:10,bread:5,cafe:7,fish:6,inn:0,station:5,beacon:0,clinic:6,bath:9}
const closing={bluehour:24,fondue:22,pizzeria:22,quaygrill:23,bread:21.25,cafe:22,fish:21.5,inn:24,station:22,beacon:24,clinic:21,bath:22.5,books:21.5,shop:21.5,stars:23}
const limit=x=>clamp(x,0,1)
export function lampStrength(s,o,night){
  if(s.lamps[o.id]!=null)return +s.lamps[o.id]
  const start=o.start??(.17+.09*hash(o.x*10,o.y*10))
  return fadeBetween(start,start+.19,night)
}
export const shuttersOpen=h=>h>=8&&h<20
export const catNap=h=>h>=11.5&&h<15.5

// A person on the way home has not reached the bedroom yet. Use the room
// and floor they actually occupy, including custom routines and visitors.
export function occupants(life){
  const occupied=new Uint8Array(houses.length+1)
  const h=mod(life.s.minutes,1440)/60
  for(const p of life.townsfolk||life.people){
    if(!p.inside||p.to?.type!=='house')continue
    if(p.phase==='home'&&(h>=22.08+hash(p.i,17)*1.72||h<5+hash(p.i,8)*.65))continue
    occupied[p.to.i+1]|=1<<p.level
  }
  if(life.room&&(!life.room.cottage||!life.s.cottage?.dark))occupied[life.room.house.i+1]|=1<<life.hero.level
  return occupied
}

export function litPane(p,occupied,h,night){
  const b=houses[p.id-1],style=b.menu?b.id:b.style||b.id
  const home=occupied[p.id]&(1<<p.level)
  const gallery=p.level===1&&(style==='books'||style==='inn'||style==='stars')&&p.seed>.47
  const open=(!p.level||gallery)&&h>=(opening[style]??8)&&h<(closing[style]??20.5)
  const early=style==='bread'&&h>=5&&h<7.3
  const beacon=style==='beacon'&&p.z>7
  if(!(home||open||beacon))return 0
  const start=.12+p.seed*.27
  const f=fadeBetween(start,start+.2,night)
  return Math.max(f,early?1-fadeBetween(6.7,7.3,h):0)*(home||beacon?1:.95)
}

// Screen blend in the small area a lamp reaches. A dark roof in front of a
// light keeps its own pigment. Rain only stretches the spill on exposed paving.
function glow(c,v){
  const r=c&255,g=c>>8&255,b=c>>16&255
  return rgb(r+(255-r)*v,g+(255-g)*v*.59,b+(255-b)*v*.16)
}
function windowLight(v,p,rect){
  const k=v.scale,{sx,sy}=v.project(p.x,p.y,p.z),r=k*16
  const [x0,y0,x1,y1]=rect
  if(sx+r<x0||sx-r>=x1||sy+r<y0||sy-r>=y1)return
  const id=p.id,hue=161+p.seed*44
  for(let y=Math.max(y0,Math.floor(sy-r));y<Math.min(y1,sy+r);y++){
    const dy=(y-sy)/r
    for(let x=Math.max(x0,Math.floor(sx-r));x<Math.min(x1,sx+r);x++){
      const i=x+y*W
      if(v.tag[i]!==id||v.air.inside[i])continue
      const dx=(x-sx)/r,d=dx*dx+dy*dy
      if(d>=1)continue
      if(v.material[i]===2&&Math.abs(v.heights[i]-p.z)<p.h*.5+.1&&Math.abs(dx)<p.w*.23+.03){
        const a=limit((v.heights[i]-p.z)/p.h+.5)
        pix[i]=blendPixel(pix[i],rgb(255,hue+31*a,57+p.seed*42+20*a),256*p.f)
      }else{
        const l=1-Math.sqrt(d)
        pix[i]=glow(pix[i],l*l*p.f*.52)
      }
    }
  }
}
function pool(v,p,rect,wet){
  const k=v.scale,{x:ox,y:oy,step}=v.cache
  const sx=p.u/step-ox,sy=p.base/step-oy,r=p.radius*k*10
  const size=p.spread??1,length=wet?Math.max(46*k*size,r*.5):r*.5
  const [x0,y0,x1,y1]=rect,top=p.v/step-oy-r*.5
  if(sx+r<x0||sx-r>=x1||sy+length<y0||top>=y1)return
  const left=Math.max(x0,Math.floor(sx-r)),right=Math.min(x1,Math.ceil(sx+r))
  for(let y=Math.max(y0,Math.floor(top));y<Math.min(y1,sy+length);y++){
    const dy=(y+.5-sy)/k,jitter=wet?1.8*Math.sin(dy*1.04+p.x)+Math.cos(dy*.46):0
    for(let x=left,i=y*W+left;x<right;x++,i++){
      const m=v.material[i]&127,z=v.heights[i]
      if(z<0||z>p.z||v.air.inside[i]||m!==0&&m!==5&&m!==8)continue
      const dx=(x+.5-sx)/k,dv=2*dy+17.320508*z
      if(p.window&&(p.side?dv+dx:dv-dx)<0)continue
      let light=falloff(p,(dx*dx+dv*dv)*.01,z)
      if(wet&&dy>0&&z<.14&&!m&&Math.abs(dx)<11){
        const h=hash(Math.floor(dx),Math.floor(dy*2))
        const line=limit(1-Math.abs(dx+jitter)/(size*(3+4*h)))
        light+=wet*line*limit(1-Math.abs(dy/size-19)/26)*(.14+.51*h)*(.72+.25*jitter)
      }
      if(light>.003){
        const reach=transmission(v.art,p,(ox+x+.5)*step,(oy+y+.5)*step,z)
        pix[i]=glow(pix[i],Math.min(.96,light*p.f*reach))
      }
    }
  }
}

const signs=houses.filter(b=>b.menu||b.id==='inn')
// Spill only onto this facade and exposed paving. The lettering itself has
// a separate luminous material, so the halo cannot wash out the strokes.
function signSpill(v,b,rect,night,wet){
  const hotel=b.id==='inn',bar=b.id==='bluehour',k=v.scale
  if(b.removed)return
  const {x,y}=relative(b,hotel?.33-b.w/2:0,b.d/2+(hotel?1.19:.83))
  const {sx,sy}=v.project(x,y,hotel?hotelSignHeight:bar?4.17:3.91+(b.signLift??0))
  const [left,top,right,bottom]=rect
  const rx=(hotel?17:32)*k,ry=(hotel?46:22)*k
  if(sx+rx<left||sx-rx>=right||sy-ry>=bottom)return
  const paving=v.project(x,y+.48)
  if(paving.sy+18*k<top)return
  const tint=bar?rgb(255,46,107):rgb(255,174,69)
  const intensity=fadeBetween(.04,.68,night)*(bar?.59:hotel?.46:.32)
  for(const p of [{x:sx,y:sy,w:rx,h:ry},{x:paving.sx,y:paving.sy,w:rx*.87,h:(wet?18:10)*k,ground:true}]){
    for(let row=Math.max(top,Math.floor(p.y-p.h));row<Math.min(bottom,p.y+p.h);row++){
      for(let col=Math.max(left,Math.floor(p.x-p.w));col<Math.min(right,p.x+p.w);col++){
        const i=col+row*W,m=v.material[i]
        if(v.air.inside[i]||m===12||m===13)continue
        if(p.ground?!ground[i]||m!==0||v.tag[i]:v.tag[i]!==b.i+1)continue
        const u=(col-p.x)/p.w,d=(row-p.y-(p.ground||hotel?0:(col-p.x)*.5))/p.h
        const falloff=1-u*u-d*d
        if(falloff>0)pix[i]=blendPixel(pix[i],tint,Math.round(256*intensity*falloff*falloff*(p.ground?.5:1)))
      }
    }
  }
}
// A lamp, its halo and its pavement pool must use the very same pixel
// origin as the post, even when just one edge of the viewport is repainted.
// Check the static atlas once, not the live depth of a walker or a leaf.
function source(art,p){
  const z=p.z??2.8,[u,v]=art.at(p.x,p.y,z),base=art.at(p.x,p.y)[1]
  const surface=art.z[Math.floor(u)+Math.floor(v)*art.w]
  return emitter({...p,visible:surface<=z+Math.max(.4,(p.bulb??.33)*1.25),
    z,bulb:p.bulb??.33,halo:p.halo??14,power:p.power??1,
    start:p.group==='entrance'?.16:.17+.09*hash(p.x*10,p.y*10)},u,v,base)
}
function lightGlass(view,p,sx,sy,rect,intensity){
  const [left,top,right,bottom]=rect,k=view.scale,r=p.halo*k
  if(sx+r<left||sy+r<top||sx-r>=right||sy-r>=bottom)return
  const power=intensity*p.power,garden=p.group==='garden'
  for(let y=Math.max(top,Math.floor(sy-r));y<Math.min(bottom,sy+r);y++){
    const dy=(y+.5-sy)/r
    // The eaves cut off the upward spill. Below them the light fades softly.
    const fall=(dy-.09)*(dy<.09?2:1.12)
    for(let x=Math.max(left,Math.floor(sx-r));x<Math.min(right,sx+r);x++){
      const i=y*W+x
      if(view.air.inside[i])continue
      const dx=(x+.5-sx)/r,h=(view.heights[i]-p.z)/p.bulb
      if(view.material[i]===LAMP_GLASS&&Math.abs(h)<1.2){
        // The two panes meet at the front corner. Keep the shaded face amber.
        const light=limit(1-Math.abs(h-.08)*.72-(dx>0?.22:0))
        const pane=garden?rgb(255,161+53*light,57+68*light):rgb(255,177+64*light,72+103*light)
        pix[i]=blendPixel(pix[i],pane,Math.round(256*intensity))
      }else if(h<1){
        const spill=1-dx*dx*1.32-fall*fall
        if(spill>0)pix[i]=glow(pix[i],spill*spill*spill*power*(h> -1.25?.065:.21))
      }
    }
  }
}

export class StreetLamps{
  constructor(art){
    this.art=art
    this.sources=lamps.filter(p=>!p.removed).map(p=>source(art,p))
    this.windows=art.windows.map(p=>{
      const [u,v]=art.at(p.x,p.y,p.z)
      return emitter({...p,from:0,to:0},u,v,art.at(p.x,p.y)[1],true)
    })
    this.visible=[]
    this.single=!!globalThis.matchMedia?.('(pointer: coarse)').matches&&
      (navigator.hardwareConcurrency<=4||navigator.deviceMemory<=4)
    this.list=[]
    this.changed=[]
  }
  invalidate(){
    for(const p of this.sources)p.grid=null
    for(const p of this.windows)p.grid=null
  }
  begin(view,s,light){
    const active=this.visible
    active.length=0
    if(view.openRoom||light.night<.09&&!this.list.length)return
    const {step,x,y}=view.cache
    const include=(p,power)=>{
      if(power<.04)return
      const sx=p.u/step-x,sy=p.v/step-y,r=p.radius*10*view.scale
      if(sx+r<0||sx-r>=W||p.base/step-y+r*.5<0||sy-r*.5>=H)return
      p.sx=sx;p.sy=sy;p.powerNow=power
      p.casters.length=0
      active.push(p)
    }
    if(light.night>.09)for(const p of this.sources){
      const power=lampStrength(s,p,light.night)*light.night*p.power
      include(p,power)
    }
    for(const p of this.list)if(!p.level&&p.z<3)include(p,p.from+(p.to-p.from)*light.alpha/256)
  }
  actor(view,x,y,z,start,end){
    if(!this.visible.length||start===end)return
    const wx=x/view.scale+view.cx,wy=y/view.scale+view.cy
    let best,other,first=.015,second=.015
    for(const p of this.visible){
      const dx=wx-p.x,dy=wy-p.y
      if(z/view.scale>p.z-.24||p.window&&(p.side?dx:dy)<0)continue
      const weight=p.powerNow*falloff(p,dx*dx+dy*dy)
      if(weight>first){
        other=best;second=first;best=p;first=weight
      }else if(weight>second){other=p;second=weight}
    }
    best?.casters.push(start,end)
    if(!this.single)other?.casters.push(start,end)
  }
  cast(frame,heights,material,k){
    for(const p of this.visible)if(p.casters.length)castPoint(p,frame,heights,material,k,this.art)
  }
  update(life,light,h){
    const {a,b}=light
    const {s}=life
    this.changed.length=0
    const active=Math.max(a.night,b.night)>.09||h>=5&&h<7.3
    if(active||this.active){
      const occupied=occupants(life)
      const minute=Math.floor(s.minutes)
      if(this.minute===minute&&this.key===light.key&&this.occupied?.every((x,i)=>x===occupied[i]))return
      this.minute=minute;this.key=light.key;this.occupied=occupied
      this.list.length=0
      for(const p of this.windows){
        const from=active?litPane(p,occupied,h,a.night):0,to=active?litPane(p,occupied,h,b.night):0
        if(from!==p.from||to!==p.to){this.changed.push(p);p.from=from;p.to=to}
        if(from||to)this.list.push(p)
      }
    }
    this.active=active
  }
  // A neighbour going to bed changes the window and its pool of light,
  // not the colour of every other street. Clip the affected patch to view.
  patch(v,w,h){
    let left=w,top=h,right=0,bottom=0
    const r=Math.ceil(v.scale*28)+5
    for(const p of this.changed){
      const {sx,sy}=v.project(p.x,p.y,p.z)
      const end=p.level?sy+r:v.project(p.x,p.y).sy+v.scale*46+5
      if(sx+r<0||sx-r>w||end<0||sy-r>h)continue
      left=Math.min(left,sx-r);top=Math.min(top,sy-r)
      right=Math.max(right,sx+r);bottom=Math.max(bottom,end)
    }
    if(right>left)return [Math.floor(left),Math.floor(top),Math.ceil(right),Math.ceil(bottom)]
  }
  bake(v,rect,s,night,wet,next){
    for(const p of this.list){
      p.f=next?p.to:p.from
      if(!p.f||p.id===v.openRoom?.house.i+1)continue
      windowLight(v,p,rect)
      if(p.level===0&&p.z<3)pool(v,p,rect,wet)
    }
    if(night>.04)for(const b of signs)if(b!==v.openRoom?.house)signSpill(v,b,rect,night,wet)
    const {x,y,step}=v.cache
    for(const p of this.sources){
      if(p.group==='porch'&&v.openRoom?.house===farmhouse)continue
      const sx=p.u/step-x,sy=p.v/step-y,base=p.base/step-y
      const margin=(p.radius*10+1)*v.scale
      if(sx+margin<rect[0]||sx-margin>=rect[2]||base+margin*1.6<rect[1]||sy-margin>=rect[3])continue
      const intensity=lampStrength(s,p,night)
      if(!intensity)continue
      if(night){
        p.f=night*intensity*p.power
        pool(v,p,rect,wet)
      }
      if(p.visible)lightGlass(v,p,sx,sy,rect,intensity)
    }
  }
}
