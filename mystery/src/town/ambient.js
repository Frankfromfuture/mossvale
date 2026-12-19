import {parkShift} from './survey.js'
import * as E from './vendor/engine.js'
import {relative} from './placement.js'
import {byId,houses,trees,objects,gatherings,clamp,hash,mod,pond,sand,shore,bank,ground} from './world.js'
import {color} from './court.js'
import {raining,shelter} from './life.js'
import {fadeBetween} from './daylight.js'
import {gust} from './weather.js'
import {DENSITY} from './frame.js'
import {TREE,blendPixel} from './raster.js'

import {cats,catSize} from './farm-cat.js'
import {tailor} from './tailor.js'
const shadeTrees=trees.filter(o=>o.kind!=='cypress')
const blossom=trees.filter(t=>t.kind==='blossom')
const kiteRack=objects.find(o=>o.kind==='kite')
const chimneyIds=new Set(['home','fish','bread','cafe','bath','wood','clinic'].map(id=>byId[id]?.i+1))
const white=E.rgb(255,248,210),rose=E.rgb(255,179,164),citron=E.rgb(242,255,140)
const {sin,cos,PI}=Math

// Prepare world-anchored clusters for Pixel Plays' own 8 fps leaf + grass
// passes. Sampling in atlas coordinates keeps the patterns fixed as we pan.
export class GardenWind{
  constructor(){
    this.patches=new Map()
    this.sways=[]
    this.shift=null
    this.time=0
    this.last=0
  }
  reset(){
    this.patches.clear()
    this.shift=null
    E.kinds.fill(1)
    E.tufts.length=E.leaves.length=0
  }
  // Retain the existing wind phase and the pixels belonging to each leaf
  // cluster when the camera pans. Only seed the incoming strips.
  retain(dx,dy,keep,changing){
    this.shift=changing?null:{dx,dy}
    let n=0
    for(const tuft of E.tufts){
      const x=tuft.ix-dx,y=tuft.iy-dy
      if(!keep(x,y)||y<3)continue
      tuft.ix=x;tuft.iy=y;tuft.i=x+y*E.W
      E.tufts[n++]=tuft
    }
    E.tufts.length=n
    n=0
    for(const leaf of E.leaves){
      const pixels=leaf.pixels
      let j=0
      for(let i=0;i<pixels.length;i+=4){
        const x=pixels[i]-dx,y=pixels[i+1]-dy
        if(!keep(x,y))continue
        pixels[j++]=x;pixels[j++]=y
        pixels[j++]=E.bakedZ[x+y*E.W]+.001;pixels[j++]=pixels[i+3]
      }
      pixels.length=j
      if(j)E.leaves[n++]=leaf
      else this.patches.delete(leaf.key)
    }
    E.leaves.length=n
  }
  seed(i,x,y,u,v,z,k,mat,shadow,night,sky){
    if(mat===8&&k>=.6*DENSITY){
      E.kinds[i]=E.KIND_GRASS
      if(y<3||sky===3||hash(u,v)>=.075/DENSITY)return
      const shade=shadow>.44||night>.17+.4*hash(u+26,v-8)
      E.staticShadow[i]=+shade
      E.tufts.push({ix:x,iy:y,i,height:1+(hash(v,u)*Math.min(3,1.7*k)|0),
        base:hash(u>>4,v>>3)*2.7|0,phase:u*.07+v*.14,
        bloom:!shade&&hash(u*7,v)<.046?(v%2?white:rose):0})
    }else if(mat===3&&k>.49*DENSITY&&!E.STILL&&z>.9){
      // Keep crown sway and animate fewer individual leaves in the wide shot.
      const a=u>>2,b=v>>2,key=b*1024+a
      if(hash(a,b)>(k<DENSITY?.1:.25))return
      let leaf=this.patches.get(key)
      if(!leaf){
        leaf={key,x:a*.48,y:b*.51,z,k:1+2*(key%61),pixels:[]}
        this.patches.set(key,leaf);E.leaves.push(leaf)
      }
      leaf.pixels.push(x,y,E.bakedZ[i]+.001,E.bakedPix[i])
    }
  }
  // Inverse warp the whole crown around the fixed trunk. Continuous
  // coordinates avoid the horizontal seams of integer scanline offsets.
  bend(view,t,sky){
    const {tag,art,cache,scale}=view
    const {W,H,bakedPix,bakedZ,pix,zb}=E
    const moves=this.sways
    if(this.map!==cache||this.tick!==t){
      // Until the next wind tick, pan the leaf displacements with the street.
      // Recompute the outer strips where a branch can cross the frame edge.
      const shift=this.tick===t&&this.shift
      this.map=cache;this.tick=t;this.shift=null
      let left=0,right=0,top=0,bottom=0
      if(shift){
        const {dx,dy}=shift,guard=Math.ceil(view.scale*5)+3
        left=guard+Math.max(0,-dx);right=W-guard-Math.max(0,dx)
        top=guard+Math.max(0,-dy);bottom=H-guard-Math.max(0,dy)
        let n=0
        for(let j=0;j<moves.length;j+=4){
          const a=moves[j+3],y=(a/W|0)-dy,x=a%W-dx
          if(x<left||x>=right||y<top||y>=bottom)continue
          moves[n++]=moves[j]-dx-dy*W;moves[n++]=moves[j+1]
          moves[n++]=moves[j+2]-dy*E.GRADIENT_Y;moves[n++]=a-dx-dy*W
        }
        moves.length=n
      }else moves.length=0
      const strength=scale*Math.min(1.55,.45+.58*gust(t,sky)),direction=.13+.16*sin(t*.71)
      const step=cache.step
      for(let y=0;y<H;y++)for(let x=0,i=y*W;x<W;x++,i++){
        if(x===left&&right>left&&y>=top&&y<bottom){i+=right-left;x=right}
        const id=tag[i]
        if(id<TREE){
          // TREE is the high bit of a tag. On a new wind tick, skip whole
          // stretches of roofs and paving without crossing the scanline.
          if(!shift&&x+7<W&&(tag[i+1]|tag[i+2]|tag[i+3]|tag[i+4]|
              tag[i+5]|tag[i+6]|tag[i+7])<TREE){i+=7;x+=7}
          continue
        }
        const tree=art.crowns[id-TREE]
        if(tree.frame!==cache||tree.tick!==t){
          const wave=t*1.61-tree.delay,local=sin(t*2.41+tree.phase)
          const push=.18+.78*sin(wave)+.23*sin(wave*.54+.7)
          const power=strength*tree.flex
          tree.dx=power*(push+.17*local)
          tree.dy=power*(push*(direction+tree.tilt)+.14*local)
          tree.tick=t;tree.frame=cache
        }
        const h=clamp((tree.v-(cache.y+y)*step)/tree.height,0,1.28)
        const side=((x+cache.x)*step-tree.u)/tree.height
        // A slight rotation lifts the windward edge and lowers the other.
        const dx=tree.dx*h*(.48+.52*h)+tree.dy*side*h*.35
        const dy=(tree.dy*h+tree.dx*side*.75)*h
        if(Math.abs(dx)+Math.abs(dy)<.055)continue
        if(x<Math.abs(dx)+1||x>=W-Math.abs(dx)-1||y<Math.abs(dy)+1||y>=H-Math.abs(dy)-1)continue
        const ix=Math.round(dx),iy=Math.round(dy),src=i-ix-iy*W,dst=i+ix+iy*W
        if(tag[src]===id||(!tag[src]&&bakedZ[src]<bakedZ[i]&&bakedZ[src]>-1e8)){
          const u=Math.floor(-dx),v=Math.floor(-dy),a=i+u+v*W,b=a+W
          const fx=-dx-u,fy=-dy-v
          let c=bakedPix[src],z=bakedZ[src]+iy*E.GRADIENT_Y
          // Keep the silhouette crisp against walls and other trees. Only
          // interpolate texture and depth within this crown's own surface.
          if(tag[a]===id&&tag[a+1]===id&&tag[b]===id&&tag[b+1]===id){
            const wx=Math.round(fx*256)
            c=blendPixel(blendPixel(bakedPix[a],bakedPix[a+1],wx),
              blendPixel(bakedPix[b],bakedPix[b+1],wx),Math.round(fy*256))
            const lo=bakedZ[a]*(1-fx)+bakedZ[a+1]*fx
            const hi=bakedZ[b]*(1-fx)+bakedZ[b+1]*fx
            z=lo*(1-fy)+hi*fy+dy*E.GRADIENT_Y
          }
          moves.push(i,c,z,i)
        }
        if(tag[dst]!==id&&!view.air.inside[dst]&&bakedZ[i]+iy*E.GRADIENT_Y>bakedZ[dst])
          moves.push(dst,bakedPix[i],bakedZ[i]+iy*E.GRADIENT_Y,i)
      }
    }
    for(let n=0;n<moves.length;n+=4){
      const i=moves[n],z=moves[n+2]
      if(zb[i]===bakedZ[i]||z>zb[i]){E.markEdge(i);pix[i]=moves[n+1];zb[i]=z}
    }
  }
  // Light filtering through the outer canopy. Each spot shares the sun
  // direction and breeze with the tree. Only exposed ground receives it.
  canopy(view,t,sky,night){
    const k=view.scale,ray=view.sun
    if(night>=.7||sky>1||view.openRoom)return
    const power=(sky?.76:1)*(1-night/.7)*(1-.52*view.wet)
    const {W,H,ground,zb,bakedZ,pix}=E
    const wind=gust(t,sky),gold=E.rgb(255,241-night*60,166)
    for(const b of shadeTrees){
      if(b.removed)continue
      const h=(b.h||3.9)*.7,u=b.x+ray.x*h,w=b.y+ray.y*h
      const x=(u-w-view.cx+view.cy)*k*7.071+E.OX
      const y=(u+w-view.cx-view.cy)*k*3.5355+E.OY
      if(x< -25*k||x>=W+25*k||y< -13*k||y>=H+13*k)continue
      const phase=b.x*.6+b.y,sway=sin(t*1.61+phase*.19)*1.6*wind
      // Nearby branches brighten together as a gap in the clouds passes.
      const sun=power*(sky?.72+.28*cos(t*.53+(u-w)*.21):1)
      for(let j=0;j<8;j++){
        const a=phase+j*2.4,r=4+11*hash(j,b.x)
        const cx=x+(cos(a)*r+sway)*k,cy=y+(sin(a)*r*.52+sway*.33)*k
        const f=sun*(.7+.3*cos(t*1.86+a))
        // A pool of light and two smaller, offset flecks. Skew their
        // footprints along the pavement instead of drawing round dots.
        for(let n=0;n<3;n++){
          const seed=hash(j*3+n,b.y),size=(n?1.2+1.4*seed:3.2+2.4*seed)*k
          const px=cx+(n===1?4:n===2?-3:0)*k,py=cy+(n?(seed-.5)*6:0)*k
          const intensity=f*(n?141:96)
          for(let v=Math.max(0,Math.floor(py-size*.52));v<Math.min(H,py+size*.52);v++){
            const dy=(v-py)/size,m=px+dy*size*.69
            for(let p=Math.max(0,Math.floor(m-size));p<Math.min(W,m+size);p++){
              const i=p+v*W,d=((p-m)/size)**2+dy*dy*3.7
              if(d>=1||!ground[i]||zb[i]!==bakedZ[i]||view.air.inside[i])continue
              const mat=view.material[i]
              if(mat!==1&&mat!==4&&mat!==9)
                pix[i]=blendPixel(pix[i],gold,Math.round(intensity*Math.min(1,(1-d)*1.55)))
            }
          }
        }
      }
    }
  }
  draw(t,sky,view,night){
    if(!E.STILL){
      this.bend(view,t,sky)
      this.time+=Math.max(0,t-this.last)*(.57+.57*gust(t,sky))
      this.last=t
    }
    const beat=Math.floor(this.time*E.WIND_FPS)/E.WIND_FPS
    this.canopy(view,t,sky,night)
    E.drawTufts(beat);E.drawLeaves(beat)
    return beat
  }
}

// Mirror the lamp in short horizontal glints on the river. The material
// and depth tests leave the bridge, boats, pedestrians and paving intact.
export function lampReflection(view,o,tick,night){
  if(o.y<5||o.y>13)return
  const {sx,sy}=view.project(o.x,o.y),k=view.scale
  const top=Math.max(0,Math.floor(sy+16*k)),bottom=Math.min(E.H,Math.ceil(sy+65*k))
  if(sx< -11*k||sx>=E.W+11*k)return
  for(let y=top;y<bottom;y++){
    const line=(y-sy)/k
    const noise=hash(Math.round(line),Math.floor(4*tick)+o.i*91)
    if(noise<.34)continue
    const offset=2.4*Math.sin(line*.81+tick*2.5)+2*noise-1
    const center=sx+offset*k,r=k*(1.9+noise*5)
    const intensity=night*(1-Math.abs(line-41)/26)*(.36+noise*.62)
    for(let x=Math.max(0,Math.floor(center-r));x<Math.min(E.W,center+r);x++){
      const i=x+y*E.W
      if(view.material[i]!==1||E.zb[i]!==E.bakedZ[i])continue
      const v=intensity*Math.max(0,1-Math.abs(x-center)/r)
      const c=E.pix[i]
      E.pix[i]=E.rgb((c&255)+v*252,(c>>8&255)+v*112,(c>>16&255)*(1-.34*v))
    }
  }
}

const clearings=[[-46-parkShift,-5,24],[-42-parkShift,4,13],[-45-parkShift,-13,14],[-8.9,-4,6],[8.7,4,6],[-16,8,5],[-2,23,7]]
// Sparse patches on the banks and outskirts. The camera only culls these
// world positions; entering a patch never resets its flight or light cycle.
const patches=clearings.map(([x,y,n])=>[x,y,Math.ceil(n/4)])
for(let i=-10;i<=10;i++)for(let j=-16;j<=6;j++){
  const x=(i+hash(i,j+51))*7.5,y=(j+hash(j,i+93))*7.5
  if(bank(x,y)>4&&y> -32&&Math.abs(x)<37)continue
  if(ground(x,y)<-.1||clearings.some(([u,v])=>Math.hypot(x-u,y-v)<5))continue
  patches.push([x,y,1])
}

export class Ambient{
  constructor(){
    this.tracks=[]
    this.feed=0
    this.last=0
  }
  near(x,y,z=0,r=6){
    const p=this.view.project(x,y,z),m=r*this.k*E.S
    return p.sx>=-m&&p.sx<E.W+m&&p.sy>=-m&&p.sy<E.H+m
  }
  dot(x,y,z,c){
    const {cx,cy}=this.view,k=this.k
    E.plot((x-cx)*k,(y-cy)*k,z*k,c)
  }
  ball(x,y,z,r,c){
    const {cx,cy}=this.view,k=this.k
    E.sphere((x-cx)*k,(y-cy)*k,z*k,k*r,color(c),'solid')
  }
  // Canvas sails, ribs and leading edges all turn around the facade pivot.
  mill(t,night){
    const pivot=this.view.art.mill,b=byId.mill
    if(!pivot)return
    const {z}=pivot,{x,y}=relative(b,pivot.x-b.x,pivot.y-b.y)
    const ax=b.turn===2?-1:b.turn%2?0:1,ay=b.turn===1?1:b.turn===3?-1:0
    if(this.view.openRoom?.house.id==='mill'||!this.near(x,y,z))return
    const step=.084/this.k
    const tint=Math.round(256*fadeBetween(.18,.86,night))
    const cloth=blendPixel(white,E.rgb(156,150,151),tint)
    const tie=blendPixel(E.rgb(188,147,99),E.rgb(91,77,87),tint)
    for(let j=0;j<4;j++){
      const a=.63+j*PI/2-t*.48,dx=cos(a),dz=sin(a)
      for(let d=0;d<4.8;d+=step){
        const u=x+d*dx*ax,v0=y+d*dx*ay,h=z+d*dz
        if(d>1&&d<4.6)for(let v=0;v<.42+d*.08;v+=step)
          this.dot(u-v*dz*ax,v0-v*dz*ay,h+v*dx,d%.48<step?tie:cloth)
        this.ball(u-.05*ay,v0+.05*ax,h,.104,0x57372c)
        if(d>1&&d%.5<step)E.castShadow((u+this.view.sun.x*h-this.view.cx)*this.k,(v0+this.view.sun.y*h-this.view.cy)*this.k,0,.28*this.k)
      }
    }
    this.ball(x-.19*ay,y+.19*ax,z,.38,0x84472e)
    this.ball(x-.52*ay,y+.52*ax,z,.17,0xf2ae50)
  }
  ducks(t,s){
    if(!this.near(-46-parkShift,-5,0,5))return
    const f=this.feed
    for(let i=0;i<3;i++){
      const a=t*.48-i*.53,r=i?.69:1
      const x=E.lerp(-46.84+1.49*cos(a),-45.26-i*.52+.12*sin(a*2),f)-parkShift
      const y=E.lerp(-3.35+.71*sin(a),-3.66+i*.25+.12*cos(a),f)
      const h=.13+.025*sin(4*a),u=E.lerp(-sin(a),.9,f),v=E.lerp(cos(a),.26,f)
      const bob=f>.5?Math.max(0,cos(t*4+i))*.28:0
      for(let j=0;j<16;j++){
        const b=j*PI/8,d=r*(.46+mod(t*.45+i*.21,.49))
        const px=x+d*cos(b),py=y+d*sin(b)
        if(pond(px,py)<-.07&&cos(b)*u+sin(b)*v<.4)this.dot(px,py,.013,E.rgb(168,231,211))
      }
      this.ball(x,y,h,.33*r,i?0xfacc52:0xefe7ce)
      this.ball(x-.24*u*r,y-.24*v*r,h+.05,.21*r,i?0xe8a344:0x985232)
      this.ball(x+.27*u*r,y+.27*v*r,h+(.3-bob)*r,.23*r,i?0xffdd66:0x28604c)
      this.ball(x+.47*u*r,y+.47*v*r,h+(.26-bob)*r,.123*r,0xff8d32)
      this.ball(x+.34*u*r+.068,y+.34*v*r+.085,h+(.36-bob)*r,.051*r,0x302724)
    }
    if(s.ducksUntil>s.minutes)for(let j=0;j<13;j++)
      this.dot(-45.25-parkShift-hash(31,j)*.89,-3.81+hash(j,8)*.77,.04+.05*sin(j+t*4),white)
  }
  kite(t,wind){
    if(kiteRack.removed)return
    const {x,y}=kiteRack
    if(!this.near(x,y,4,13))return
    const dx=2.72+sin(.81*t)*.89+wind,dy=-4.3+sin(1.41*t)*.45
    const z=7.97+sin(1.7*t)*.53
    for(let f=0;f<1;f+=.007/this.k)this.dot(x+dx*f,y+dy*f,1.4+(z-1.4)*f-3.4*f*(1-f),white)
    for(let i=-15;i<=15;i++)for(let j=0;j<=(15-Math.abs(i))*.71;j++){
      const u=j*.052
      this.dot(x+dx+u,y+dy-u,z+i*.078,i<0?white:E.rgb(242,75,39))
      this.dot(x+dx-u,y+dy+u,z+i*.078,i<0?E.rgb(236,66,32):E.rgb(255,201,63))
    }
    for(let i=0;i<53;i++){
      const f=i*.019
      this.dot(x+dx+sin(7*f-3*t)*.56*f,y+dy+.25*f,z-1.1-2.53*f,i%15<4?white:E.rgb(234,75,43))
    }
  }
  fish(t,dt,s){
    if(!this.near(60+parkShift,-12,0,5))return
    const f=this.schools=E.lerp(this.schools||0,s.koiUntil>s.minutes?1:0,E.STILL?1:Math.min(1,dt*.93))
    for(let j=0;j<8;j++){
      const angle=j*2.4+t*(.59+.08*(j%3)),r=(1.96-j*.12)*(1-.65*f)
      const c=[0xf46838,0xfbbf38,0xffe8bf,0xd64529][j%4]
      const x=60.4+parkShift+cos(angle)*r-f*1.28,y=-12.53+sin(angle)*r-f*.85
      this.ball(x,y,-.03,.135,c)
      this.ball(x+sin(angle)*.14,y-cos(angle)*.14,-.02,.105,j%2?c:0xffedcb)
      const tail=angle+.33*sin(7*t+j)
      this.ball(x+sin(tail)*.31,y-cos(tail)*.31,-.009,.074,c)
      if(f>.4){
        const b=.19+.61*mod(t*.38+j*.45,1)
        for(let n=0;n<9;n++)this.dot(x+b*cos(n*.71),y+b*sin(n*.71),.007,E.rgb(171,228,196))
      }
    }
  }
  gatherings(life,t,night,sky){
    if(shelter(sky))return
    for(const o of gatherings){
      if(o.removed)continue
      if(!this.near(o.x,o.y,1,5))continue
      const {x,y,kind}=o
      const active=life.people.some(p=>p.to===o&&p.social>0)
      if(kind==='bonfire'&&(night>.05||active)){
        for(let i=0;i<7;i++){
          const a=i*2.4,f=mod(t*1.9+i*.4,1),size=.24*(1-f)
          this.ball(x+.29*cos(a)+f*.13,y+.32*sin(a),.58+f*.86,.068+size,i%2?0xffda4b:0xff6a23)
          this.dot(x+.29*cos(a)+f*.45,y+.29*sin(a),1.23+1.41*f,E.rgb(255,196,75))
        }
      }else if(active&&(kind==='band'||kind==='dance')){
        for(let j=0;j<3;j++){
          const u=mod(t*.62+j/3,1),dx=.21*sin(5*u+j)+j*.61-.58
          const h=1.78+u*1.49,v=y+(kind==='band'?1.86:0)
          this.ball(x+dx,v,h,.107,0xffdc5e)
          for(let n=0;n<7;n++)this.dot(x+dx+.089,v,h+.057*n,white)
          this.ball(x+dx+.16,v,h+.37,.058,0xfeae31)
        }
      }else if(active&&kind==='teaTable'){
        for(let j=0;j<8;j++)this.dot(x+.09*sin(t*4+j*.75),y,1.6+mod(j*.09+t*.31,.72),white)
      }
    }
  }
  footprints(t,life,sky){
    const p=life.hero,wet=raining(sky),snow=sky===3
    const beach=p.y>34&&sand(p.x,p.y)&&p.y<shore(p.x)
    if(!E.STILL&&!life.room&&!this.view.game&&p.walking&&this.k>.58*DENSITY&&(wet||snow||beach)&&this.view.height(p)<.05){
      const prev=this.tracks.at(-1)
      if(!prev||Math.hypot(prev.x-p.x,prev.y-p.y)>.63){
        const sign=prev?-prev.sign:1
        this.tracks.push({x:p.x-.14*sign*sin(p.yaw),y:p.y+.14*sign*cos(p.yaw),t,sign,wet,snow})
      }
    }
    this.tracks=this.tracks.filter(a=>t-a.t<(a.wet?.38:4.7))
    for(const a of this.tracks){
      const age=t-a.t
      if(a.wet){
        for(let j=0;j<6;j++)this.dot(a.x+cos(j)*age,a.y+sin(j)*age,.04+age*(1.44-3.8*age),E.rgb(177,216,232))
      }else if(age<4.45&&a.y<shore(a.x)-.42*sin(t*1.71+a.x*.29)){
        this.dot(a.x,a.y,.055,a.snow?E.rgb(139,161,183):E.rgb(177,126,82))
        if(age<2.5)this.dot(a.x+.078,a.y,.053,a.snow?E.rgb(143,164,177):E.rgb(164,119,73))
      }
    }
  }
  draw(view,life,t,beat,sky,night){
    this.minutes=life.s.minutes
    this.view=view;this.k=view.scale
    const dt=Math.max(0,t-this.last),s=life.s
    this.last=t
    this.feed=E.lerp(this.feed,s.ducksUntil>s.minutes?1:0,E.STILL?1:Math.min(1,dt*.87))
    this.mill(beat,night)
    this.ducks(t,s)
    this.fish(t,dt,s)
    this.gatherings(life,t,night,sky)
    if(this.k<.44)return
    const wind=gust(t,sky)
    if(s.kiteUntil>s.minutes&&!shelter(sky))this.kite(beat,wind)
    this.footprints(t,life,sky)
    for(const cat of cats)if(this.near(cat.x,cat.y,.44))drawCat(view,t,cat)
  }
  fireflies(t,night,fleck){
    const strength=fadeBetween(.12,.42,night),radius=clamp(Math.round(this.k),1,3)
    const swarm=(x,y,n,lamp)=>{
      const seed=Math.floor(hash(Math.round(x*100),Math.round(y*100))*0x7fffffff)
      for(let j=0;j<n;j++){
        const id=seed+7919*j,phase=hash(id,7)*2*PI
        // Independent dark intervals. Vary the duration each cycle,
        // keeping the same smooth path even while the light is out.
        const period=6.5+hash(id,11)*4,clock=t+hash(id,23)*period
        const cycle=Math.floor(clock/period),age=clock-cycle*period
        const duration=period*(.36+.32*hash(id,cycle+37))
        if(age>=duration)continue
        const fade=fadeBetween(0,.94,age)*fadeBetween(0,1.17,duration-age)
        const beat=t*(.61+.35*hash(id,5))+phase
        const light=fade*strength*(.78+.21*sin(beat*2.6))*(lamp?Math.min(1,lamp.powerNow*1.6):1)
        if(light<.026)continue
        const d=lamp ? .68+hash(id,17)*1.02 : .52+hash(id,17)*(n===1?1.2:2.94)
        const angle=phase+.46*sin(.53*beat)
        const u=x+cos(angle)*d+.34*sin(beat),v=y+sin(angle)*d+.3*cos(beat*1.16)
        const z=(lamp?.z??1.46)*(.41+.43*hash(id,19))+.26*sin(beat*1.51)+.1*cos(beat*.74)
        fleck(u,v,z,citron,light,radius)
      }
    }
    for(const [x,y,n] of patches)if(this.near(x,y,1,5))swarm(x,y,n)
    for(const lamp of this.view.lamps.visible){
      if(lamp.window||!lamp.visible||lamp.group==='porch')continue
      const n=1+Math.floor(hash(lamp.i,91)*(lamp.group==='garden'?2:3))
      swarm(lamp.x,lamp.y,n,lamp)
    }
  }
  // Translucent particles are composited after edge shading. All positions are
  // world coordinates and use the same depth test as geometry.
  particles(t,beat,sky,night,time){
    if(this.k<.45)return
    const view=this.view,wind=gust(t,sky)
    const fleck=(x,y,z,c,a,r=0)=>{
      const p=view.project(x,y,z)
      const u=Math.floor(p.sx),v=Math.floor(p.sy)
      if(u<r||u>=E.W-r||v<r||v>=E.H-r)return
      for(let j=-r;j<=r;j++)for(let l=-r;l<=r;l++){
        const i=u+l+(v+j)*E.W
        if(E.zb[i]>p.d||view.air.inside[i])continue
        const b=E.pix[i],f=a/(1+l*l+j*j)
        E.pix[i]=E.rgb(E.lerp(b&255,c&255,f),E.lerp(b>>8&255,c>>8&255,f),E.lerp(b>>16&255,c>>16&255,f))
      }
    }
    if(night>.12&&!view.room&&!view.openRoom&&!shelter(sky))this.fireflies(E.STILL?0:time,night,fleck)
    if(E.STILL)return
    const h=mod(this.minutes,1440)/60
    if(view.wet>0&&sky!==3){
      const wet=view.wet
      const drip=(x,y,z,j)=>{
        const f=mod(t*.82+hash(j,33),1)
        const position=z*(1-f*f)
        if(f<.94)fleck(x,y,position,white,wet*.73)
        else for(const d of [-1,1])fleck(x+d*(f-.93)*3,y,.035,white,.58*wet)
      }
      for(const b of houses){
        if(b.removed)continue
        if(!this.near(b.x,b.y,b.h,10)||b===view.openRoom?.house)continue
        const f=b.y+b.d/2+.44
        for(let j=0;j<5;j++){
          if(hash(b.i,j)>.15+.77*wet)continue
          drip(b.x+(hash(j+3,b.i)-.5)*b.w,f,b.h,j+b.i*13)
        }
      }
      for(let j=0;j<trees.length;j+=3){
        const b=trees[j]
        if(b.removed)continue
        const h=b.h||3.9
        if(this.near(b.x,b.y,h)&&hash(j,71)<wet)drip(b.x+.39,b.y+.58,h*.56,j)
      }
    }
    for(const p of view.art.chimneys){
      if(h<5||h>=22||h<6&&p.id!==byId.bread.i+1)continue
      if(!chimneyIds.has(p.id)||p.id===view.openRoom?.house.i+1||!this.near(p.x,p.y,p.z))continue
      for(let j=0;j<9;j++){
        const f=mod(t*.29+j*.111+p.id*.18,1)
        const x=p.x+f*f*(1.9+wind)+.18*sin(11*f+t),y=p.y+.21*sin(f*9-t)
        fleck(x,y,p.z+f*3.81,blendPixel(white,E.rgb(167,171,193),Math.round(night*256)),.65*(1-f),Math.ceil((.53+f*1.68)*this.k))
      }
    }
    if(shelter(sky))return
    for(const tree of blossom){
      if(tree.removed)continue
      if(!this.near(tree.x,tree.y,2.1))continue
      for(let j=0;j<12;j++){
        const f=mod(beat*.19+hash(j,tree.x),1),a=tree.y+j*2.36
        const x=tree.x+cos(a)*1.7+f*(.94+wind)+.53*sin(beat*2+a)
        const y=tree.y+sin(a)*1.66+.57*cos(beat+a)
        fleck(x,y,(1-f)*tree.h+.07,j%3?rose:white,.91*(1-night*.55),this.k>=1.35&&j%2?1:0)
      }
    }
    if(night>.18)return
    for(const [x,y,n] of clearings){
      if(!this.near(x,y,1,8))continue
      for(let j=0;j<n;j+=5){
        const a=j*2.4+x,d=1.22+hash(j,y)*3.31
        const u=x+cos(a)*d+sin(t*.87+a),v=y+sin(a)*d+cos(1.08*t+j)
        const h=.92+.49*sin(t*1.44+a)+.21*cos(t*2.8+j)
        const wing=.12+.09*sin(t*9+j)
        for(const m of [-1,1])fleck(u+m*wing,v,h+.09,j%2?white:E.rgb(255,178,31),.95)
        fleck(u,v,h,E.INK,.9)
      }
    }
  }
}

// Contour bands wrap the coat around the body, including the far side.
const ivory=0xfffaed,silver=0xdde6ee,smoke=0x9daebf,slate=0x586a80
const ginger=0xee8a31,coal=0x373139,iris=0x192529,blush=0xe88885
const saddle=(front,side)=>front<-.36?coal:side>.16&&front>.02?ginger:ivory
const cap=(front,side)=>front>.75?ivory:side<0?coal:ginger
const silverCap=front=>front>.56?silver:smoke
const innerEar=front=>front>.48?blush:null
function drawCat(view,t,cat){
  const k=view.scale*catSize,c=cos(cat.yaw),s=sin(cat.yaw),round=cat.calico,nap=cat.nap
  const x=(cat.x-view.cx)*view.scale,y=(cat.y-view.cy)*view.scale
  const form=tailor(x,y,0,k,1,c,s)
  const dot=(u,v,z,r,paint)=>E.sphere(x+(c*u-s*v)*k,y+(s*u+c*v)*k,z*k,r*k,color(paint),'solid')
  const coat=round?ivory:silver,back=round?saddle:smoke,head=round?cap:silverCap
  const phase=cat.step*8.3,walk=cat.walking&&!nap,beat=t*2.3+cat.i
  const lift=walk?.022*sin(2*phase):.012*sin(beat)
  E.castShadow(x,y,.17*k,(round?.55:.46)*k)
  if(nap){
    // The nose tucks behind the tail, with both front paws together.
    const w=round?.39:.32
    form(-.084,0,lift,[[.03,.27,w*.72],[.16,.43,w,coat],[.34,.39,w*.95,round?saddle:silver],
      [round?.49:.44,.29,w*.72,back,-.04],[round?.57:.51,0,0,back,-.06]])
    dot(.27,.21,.092,.09,ivory)
    for(let i=0;i<=12;i++){
      const a=i*.223
      dot(-.076-.44*cos(a),w*sin(a),.098+.025*sin(a),.092-i*.003,
        round?(i<5?coal:i<10?ginger:ivory):i<9?smoke:slate)
    }
  }else{
    const w=round?.312:.218
    form(-.03,0,lift,[[round?.135:.23,.26,w*.52],[.31,.41,w*.94,ivory],
      [.445,.466,w,coat],[.563,.425,w*.87,round?saddle:silver],
      [round?.69:.634,.32,w*.56,back,-.048],[round?.738:.68,0,0,back,-.082]])
    // Shoulder and haunch lead the lower leg. The planted paw stays flat.
    for(const side of [-1,1])for(const leg of [-1,1]){
      const p=phase+(side<0?PI:0)+(leg<0?PI*.76:0)
      const reach=walk?.127*sin(p):0,rise=walk?.11*Math.max(0,cos(p)):0
      const u=leg*.251,v=side*w*.62,r=round?.111:.091
      dot(u+reach*.28,v,.322+lift,r*1.29,round&&leg<0&&side<0?coal:coat)
      dot(u-leg*.03+reach*.61,v,.188+rise*.62,r,coat)
      dot(u+.035+reach,v,.079+rise,r*.87,ivory)
    }
    // A flexible upright tail curls forward at the tip and counterbalances the hips.
    const sweep=.18*sin(walk?phase:beat*.64)
    for(let i=0;i<=11;i++){
      const q=i/11
      dot(-.402-.266*sin(2.93*q),sweep*q+.145*q*q,.46+.52*q+.105*sin(PI*q)+lift,
        (round?.087:.073)-.03*q,round?(i<4?coal:i<9?ginger:ivory):i<8?smoke:slate)
    }
  }

  const u=nap?.238:.403,v=nap?.08:0,z=(nap?.28:round?.586:.624)+lift
  const w=round?.283:.253
  form(u,v,z,[[-.201,.077,w*.4,null,.064],[-.125,.181,w*.84,ivory,.027],
    [-.026,.231,w,coat],[.093,.213,w*.93,head],[.183,.147,w*.73,head,-.024],
    [.212,0,0,head,-.044]])
  const closed=nap||(beat%10)<.24
  for(const d of [-1,1]){
    // Wide bases and a tapered tip keep the ears legible at street zoom.
    const ear=round?(d<0?coal:ginger):slate
    const h=nap?.282:.353
    form(u-.046,v+d*w*.6,z,[[.084,.109,.117],[.162,.088,.099,ear,0,d*.012],
      [h,0,0,ear,-.051,d*.076]])
    if(k>1.08)form(u+.043,v+d*w*.6,z,[[.145,.017,.062],[h-.054,0,0,innerEar,-.098,d*.061]])
    dot(u+.201,v+d*w*.49,z+.022,closed?.026:.046,iris)
    if(closed)dot(u+.183,v+d*w*.65,z+.026,.025,iris)
    dot(u+.215,v+d*.057,z-.059,.076,ivory)
  }
  dot(u+.284,v,z-.043,.036,blush)
}
