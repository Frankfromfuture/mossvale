import * as E from './vendor/engine.js'
import {DENSITY,resizeViewport,present,inFrame} from './frame.js'
import {W,H,S,OX,OY,COS,SIN,pix,zb,groundZ,ground as floor,bakedPix,bakedZ} from './vendor/engine.js'
import {Court,color} from './court.js'
import {makeRoom} from './room.js'
import {Weather,gust} from './weather.js'
import {GardenWind,Ambient,lampPool,lampReflection} from './ambient.js'
import {townArt} from './scenery.js'
import {X,SURFACE_STEP,farTexture,textureGrain} from './raster.js'
import {streetLight} from './light.js'
import {clamp,mod,houses,objects,ground,games,bank,entrance,roomAt} from './world.js'
import {climate,shelter,raining} from './life.js'

const factor=X*Math.SQRT2/S, SHADED=128
export const solid=c=>E.rgb(...color(c))
const skin=[0xe6af7c,0xbc7751,0xecc096,0xd59862,0xf3c39c],hair=[0x452d22,0x6b3825,0x312729,0xb9a18b,0x332322]
export function figure(i,c,x,y,z,yaw,k,swing=0,arm=0,bend=0){
  E.figure(x,y,yaw,{z,scale:k,stance:.05+swing*.255,armL:swing*.69,armR:arm-swing*.69,crouch:bend,lean:bend*.5},
    {shirt:color(c),stripe:color(c),skin:color(skin[i%5]),legs:color(i%3===0?0x423936:0x26384f),hair:color(hair[i%5])},E.dynamicAdd)
  if(i===25||i%4===0){
    const cap=color(i===25?0xf5c13d:0xf7e5be)
    E.sphere(x,y,z+(2.8-bend*.5)*k,k*.295,cap,'solid')
    E.sphere(x+Math.cos(yaw)*.25*k,y+Math.sin(yaw)*.25*k,z+(2.75-.5*bend)*k,k*.162,cap,'solid')
  }
}
export function edges(sun=1,scale=1,material){
  // The shared engine takes caster heights in world units. Scale only the
  // queued shadow endpoints, keeping the actors' geometry unchanged.
  if(sun!==1)for(let j=0;j<E.pendingShadows.length;j+=2){
    const [x,y,z]=E.pendingShadows[j]
    E.pendingShadows[j]=[x,y,z*sun]
  }
  E.flushShadows();E.pendingShadows.length=0
  E.applyShadows(bakedZ)
  // An enlarged atlas texel spans several columns. Test the change in world
  // height, in the same depth units used by sample(), only beyond walking zoom.
  E.shadeEdges(scale>DENSITY?SURFACE_STEP*scale/SIN:undefined,material)
}
function evening(s){
  const h=mod(s.minutes,1440)/60
  return Math.round(clamp(Math.max((7.1-h)/2,(h-17.25)/2.6),0,1)*16)/16
}
const flat=(p,c)=>{if(p>=0&&p<pix.length)pix[p]=c}
function glow(x,y,r,strength=1){
  if(x< -r||x>=W+r||y< -r||y>=H+r)return
  for(let j=-r;j<=r;j++)for(let k=-r;k<=r;k++){
    const u=x+k,v=y+j,i=u+v*W
    if(u<0||u>=W||v<0||v>=H||zb[i]<-1e8)continue
    const f=(1-Math.sqrt(k*k+j*j)/r)*strength
    if(f<=0)continue
    const p=pix[i]
    pix[i]=E.rgb((p&255)+f*116,(p>>8&255)+f*72,(p>>16&255)+f*22)
  }
}
export class View{
  constructor(){
    this.art=townArt()
    this.cut=0
    this.closeup=0
    this.wind=new GardenWind()
    this.ambient=new Ambient()
    this.mapZoom=1
    this.pal=new Map()
    this.layout()
  }
  layout(){
    if(resizeViewport()||!this.air){
      this.air=new Weather()
      this.tag=new Uint16Array(W*H)
      this.heights=new Float32Array(W*H)
      this.material=new Uint8Array(W*H)
      this.groundMask=new Uint8Array(W*H)
      this.cache=null
    }
    // Keep the playable lanes inside the screen on narrow phones.
    const w=W/DENSITY,h=H/DENSITY
    this.playFit=Math.min(1,w/348,(h-Math.min(48,h*.24))/218)
  }
  get renderZoom(){return this.mapZoom*DENSITY}
  get scale(){return (this.gameZoom??1)*this.renderZoom}
  beach(){this.cx=14.1;this.cy=41.7;this.follow=false}
  park(){this.cx=-45.25;this.cy=-4.95;this.follow=false}
  height(p){return Math.max(0,ground(p.x,p.y))}
  visible(p){
    const r=roomAt(p)
    return r?r===this.room:!p.inside
  }
  size(p,hero=false){
    const r=this.openRoom?.house
    const fade=r?clamp(r.y+r.d/2+1-p.y,0,1)*clamp(r.w/2+.5-Math.abs(p.x-r.x),0,1):0
    return Math.max((hero?.59:.49)*DENSITY,(hero?.85:.76)*this.scale*(1-fade*.26))
  }
  track(life,dt){
    const p=life.hero,near=this.game?.game.roof?null:entrance(p)
    this.room=life.room
    if(near&&near!==this.openRoom){
      this.openRoom=near;this.cut=0
      near.art??=makeRoom(near.house)
      near.center=this.art.at(near.house.x,near.house.y)
    }
    const rate=E.STILL||!dt?1:dt
    this.cut=clamp(this.cut+(near?1:-1)*rate*5.25,0,1)
    if(!this.cut)this.openRoom=null
    // Move with the walker, then gently frame the floor as the roof clears.
    if(this.follow){
      const b=this.openRoom?.house
      const focus=near?clamp((near.house.y+near.house.d/2+1.15-p.y)/1.92,0,1):0
      this.closeup+=(focus-this.closeup)*Math.min(1,rate*7)
      if(Math.abs(this.closeup-focus)<.002)this.closeup=focus
      const t=this.closeup
      this.cx+=(E.lerp(p.x-1.5,(b?.x??p.x)-.84,t)-this.cx)*Math.min(1,rate*13)
      this.cy+=(E.lerp(p.y-1.5,(b?.y??p.y)-.84,t)-this.cy)*Math.min(1,rate*13)
    }else this.closeup=0
  }
  // Tween a single orthographic camera. For a moving boat the target follows
  // the bend in the real river. Releasing control eases back to the actual pier.
  frameCourt(life,dt,session){
    if(session!==this.game){
      if(session||this.game){
        this.origin={cx:this.cx,cy:this.cy,k:this.gameZoom??1}
        this.blend=0
      }
      this.game=session
    }
    this.gameZoom=null
    this.track(life,dt)
    if(!this.origin)return
    this.blend=E.STILL?1:clamp(this.blend+dt*1.79,0,1)
    const t=this.blend*this.blend*(3-2*this.blend)
    const goal=session?.camera??{cx:this.cx,cy:this.cy}
    this.cx=E.lerp(this.origin.cx,goal.cx,t);this.cy=E.lerp(this.origin.cy,goal.cy,t)
    this.gameZoom=E.lerp(this.origin.k,session?goal.scale*this.playFit:1,t)
    if(session){
      session.blend=t
      session.start=[life.hero.x-session.game.x,life.hero.y-session.game.y,this.height(life.hero)]
    }else if(t>=1){this.gameZoom=null;this.origin=null}
  }
  head(p){
    const q=this.project(p.x,p.y,this.height(p))
    return {...q,sy:q.sy-26*this.size(p)}
  }
  project(x,y,z=0){const k=this.scale;return E.project((x-this.cx)*k,(y-this.cy)*k,z*k)}
  unproject(sx,sy){
    const p=E.unproject(sx,sy)
    return {x:p.x/this.scale+this.cx,y:p.y/this.scale+this.cy}
  }
  pan(dx,dy){
    const p=E.unproject(OX+dx,OY+dy)
    this.cx=clamp(this.cx-p.x/this.scale,-53,53)
    this.cy=clamp(this.cy-p.y/this.scale,-51,62)
    this.follow=false
  }
  focus(p){
    this.follow=true
    this.cx=p.x-1.5;this.cy=p.y-1.5
  }
  sample(s){
    const a=this.art,k=this.scale,night=evening(s),sky=this.game?.weather??climate(s)
    const room=this.openRoom,deck=room?.art,b=room?.house
    const opacity=Math.round(this.cut*8)/8
    const step=factor/k
    // Snap the map to a world pixel grid. A one-pixel pan now changes only
    // the incoming edge instead of resampling every roof and cobblestone.
    const phaseX=Math.round((a.ox+(this.cx-this.cy)*X)/step-OX)
    const phaseY=Math.round((a.oy+(this.cx+this.cy)*X*.5)/step-OY)
    const hour=mod(s.minutes,1440)/60
    const noon=Math.round(clamp(1-Math.abs(hour-12.6)/5.8,0,1)*16)/16
    this.shadowScale=1-.59*noon
    const key=[k,night,noon,sky,night>0&&hour<12,b?.i,opacity,this.game?.id].join('/')
    const prev=this.cache
    const dx=phaseX-(prev?.x??0),dy=phaseY-(prev?.y??0)
    if(prev?.key===key&&!dx&&!dy){
      pix.set(bakedPix);zb.set(bakedZ)
      return
    }
    // Only the wide shot spans multiple source cells per pixel. Cache the
    // filtered albedo separately so lighting changes can reuse the same map.
    const wide=this.mapZoom===.5&&k===this.renderZoom&&step>1
    if(wide)this.far??=farTexture(a,step)
    this.cache={key,x:phaseX,y:phaseY}
    this.wind.reset()
    floor.fill(0)
    const shade=streetLight(this.pal,sky,night,hour<12)
    const {heights,material,tag,groundMask,air}=this
    const strip=(left,top,right,bottom)=>{
      for(let y=top;y<bottom;y++)for(let x=left,i=left+y*W;x<right;x++,i++){
        const u=Math.floor((x+phaseX)*step),v=Math.floor((y+phaseY)*step)
        const j=u<0||v<0||u>=a.w||v>=a.h?-1:u+v*a.w
        const dither=E.bayerAt(x+phaseX,y+phaseY)
        let surface=a,idx=j
        // On a crowded block the neighboring roof can be taller than the court.
        // Reveal the same underlying pixels used for walk-in houses.
        if(this.game&&!this.game.game.roof&&a.tag[j]>0&&a.tag[j]<=houses.length){
          const g=this.game.game,h=houses[a.tag[j]-1]
          if(h.x+h.y>g.x+g.y&&this.blend>dither)surface=a.behind
        }
        if(room&&opacity>0&&opacity>dither){
          if(a.tag[j]===1+b.i)surface=a.behind
          const ru=Math.floor(deck.ox+(u+.5-room.center[0])/b.scale)
          const rv=Math.floor(deck.oy+(v+.5-room.center[1])/b.scale)
          const cell=ru+rv*deck.w
          if(ru>=0&&rv>=0&&ru<deck.w&&rv<deck.h&&deck.z[cell]>=-.03){
            surface=deck;idx=cell
          }
        }
        air.inside[i]=0
        if(j===-1||surface.z[idx]<-90){
          heights[i]=-99;tag[i]=0;material[i]=4;groundMask[i]=0
          // Keep the depth sentinel. Open water beyond the shore is scenery,
          // never a path target or a place for a character to cast a shadow.
          const at=a.world(u+.5,v+.5,-1.15)
          bakedPix[i]=shade(air.offshore(i,at.x,at.y),4,dither,0,0)
          continue
        }
        const interior=surface===deck,z=surface.z[idx]*(interior?b.scale:1)
        const mat=interior?6:surface.mat[idx],g=z<.12||mat===1
        heights[i]=z;tag[i]=surface.tag[idx]
        floor[i]=groundMask[i]=+g
        const stamp=surface===a?a.sun[idx]:0
        const occlusion=E.lerp(stamp&7,stamp>>3,noon)*.25
        material[i]=mat===8&&occlusion>.44?mat|SHADED:mat
        let color=wide&&surface===a?this.far(x+phaseX,y+phaseY,idx):surface.color[idx]
        let tone=dither
        if(!this.game&&surface===a&&(mat===0||mat===3||mat===5||mat===8)){
          // Anchor the larger grain and its Bayer pattern to the map. Geometry,
          // roof fades and hit testing continue to use individual fine pixels.
          const gx=Math.floor((x+phaseX)/DENSITY),gy=Math.floor((y+phaseY)/DENSITY)
          color=textureGrain(a,idx,color,gx,gy,step*DENSITY)
          tone=E.bayerAt(gx,gy)
        }
        bakedPix[i]=shade(color,mat,tone,occlusion,tag[i])
        if(interior)air.inside[i]=1
        else if(mat===1||mat===4||mat===5||mat===9||raining(sky)&&g){
          const world=a.world(u+.5,v+.5,z)
          air.surface(i,world.x,world.y,mat)
        }
      }
    }

    // bakeOcclusion reads neighbours up to four cells away. Include that
    // guard band when an edge enters the frame, and bake only fresh ground.
    const guard=4
    if(prev?.key===key&&Math.abs(dx)+guard<W&&Math.abs(dy)+guard<H){
      const offset=dy*W+dx
      const left=dx<0?guard-dx:0,right=dx>0?W-dx-guard:W
      const top=dy<0?guard-dy:0,bottom=dy>0?H-dy-guard:H
      for(const buffer of [bakedPix,tag,heights,material,groundMask,air.inside]){
        buffer.copyWithin(Math.max(0,-offset),Math.max(0,offset))
      }
      air.retain(dx,dy,left,top,right,bottom)
      if(top)strip(0,0,W,top)
      if(bottom<H)strip(0,bottom,W,H)
      if(left)strip(0,top,left,bottom)
      if(right<W)strip(right,top,W,bottom)
    }else{
      air.reset()
      strip(0,0,W,H)
    }
    // Reconstruct view-dependent depth from world height, avoiding drift
    // during long walks. The engine's moving grass/leaf lists use screen cells.
    for(let y=0,i=0;y<H;y++){
      const base=(y+.5-OY)*E.GRADIENT_Y
      for(let x=0;x<W;x++,i++){
        const z=heights[i],m=material[i],mat=m&127
        const depth=z< -90?-1e9:base+z*k/SIN
        bakedZ[i]=depth;groundZ[i]=groundMask[i]?depth:-1e9
        if(mat===3||mat===8){
          this.wind.seed(i,x,y,Math.floor((x+phaseX)*step),Math.floor((y+phaseY)*step),z,k,mat,m&SHADED,night,sky)
        }
      }
    }
    pix.set(bakedPix);zb.set(bakedZ)
    E.bakeOcclusion()
    bakedPix.set(pix)
    floor.set(groundMask)
  }
  streetPlay(life,tick){
    const k=this.scale,sky=climate(life.s)
    const roof=games[2]
    if(this.openRoom?.house.id!=='inn'&&this.game?.id!=='laundry'){
      const q=this.project(roof.x,roof.y,11.45)
      if(q.sx>-60*DENSITY&&q.sx<W+60*DENSITY&&q.sy>-35*DENSITY&&q.sy<H+35*DENSITY){
        const breeze=gust(tick,sky)
        for(let j=0;j<5;j++){
          const x=(roof.x-1.82+j*.91-this.cx)*k,y=(roof.y-.91-this.cy)*k
          const c=color([0xc3462e,0xfaf0d8,0x397e9b,0xd69d4c,0xfff5d5][j])
          for(let h=0;h<4;h++){
            const d=Math.sin(tick*3.6+j+h*.36)*breeze*(h+1)*k*.073
            E.box(x-.31*k,y-.04*k+d,(11.71-h*.269)*k,x+.31*k,y+.04*k+d,(12-h*.269)*k,c)
          }
        }
      }
    }
    const castle=objects.find(o=>o.kind==='castle')
    if(life.today(castle.id)){
      const x=(castle.x-this.cx)*k,y=(castle.y-this.cy)*k
      E.box(x-.22*k,y-.22*k,.37*k,x+.22*k,y+.22*k,1.34*k,color(0xe0b16f))
      E.box(x-.042*k,y-.042*k,1.34*k,x+.042*k,y+.042*k,2.48*k,color(0x624938))
      E.box(x,y,2.06*k,x+.69*k,y+.04*k,2.48*k,color(0xe5482e))
    }
    for(const p of life.people){
      const g=p.to
      if(p.inside||p.walking||p.social>0||p.phase!=='play'||g.type!=='game'||g.id===this.game?.id||![0,3,5,6,7].includes(g.i))continue
      const t=Math.abs((life.s.minutes*.6+p.i)%2-1)
      const x=(p.x+(g.x-p.x)*t*1.71-this.cx)*k
      const y=(p.y+(g.y-p.y)*t*1.71-this.cy)*k
      const z=(g.i===0?.26:1.5+Math.sin(t*Math.PI)*1.68)*k
      E.sphere(x,y,z,.22*k,color(g.i===7?0xf9ffff:0xffce38),'gloss')
    }
  }
  people(life){
    const k=this.scale
    for(const p of [...life.people,life.hero]){
      if(this.game&&(p===life.hero||p.to===this.game.game&&!p.walking))continue
      if(p!==life.hero&&!this.visible(p))continue
      const x=(p.x-this.cx)*k,y=(p.y-this.cy)*k,z=this.height(p)*k
      const q=E.project(x,y,z)
      if(q.sx<-10*DENSITY||q.sx>W+10*DENSITY||q.sy<-6*DENSITY||q.sy>H+55*DENSITY)continue
      const hero=p===life.hero,sz=this.size(p,hero)
      const arm=p.phase==='play'&&p.to===p.goal&&!p.walking?.68+.6*Math.cos(life.s.minutes*3):p.social>0?1:p.task==='捡球'&&!p.walking?.56:0
      figure(p.i,p.color,x,y,z,p.yaw,sz,p.walking?Math.sin(p.step*4.5):0,arm)
      if(!roomAt(p)&&shelter(climate(life.s))&&p.walking){
        E.capsule([x,y,z+sz*2.65],[x,y,z+sz*3.31],.035,.035,()=>color(0x473736),'solid')
        for(let j=0;j<8;j++)E.sphere(x+Math.cos(j*.7854)*.33*sz,y+Math.sin(j*.7854)*.33*sz,z+3.19*sz,sz*.33,color(p.color),'solid')
      }
    }
  }
  hit(life,{sx,sy},touch=false){
    if(!inFrame(sx,sy))return null
    const k=this.scale,j=Math.floor(sx)+Math.floor(sy)*W,id=this.tag[j]
    let best=(touch?8:5)*DENSITY,near=null
    for(const p of life.people){
      if(p!==life.hero&&!this.visible(p))continue
      const q=this.project(p.x,p.y,this.height(p))
      const d=Math.hypot(q.sx-sx,(q.sy-sy-12*this.size(p))*.53)
      if(d<best){best=d;near=p}
    }
    if(near)return near
    if(id>=301)return this.openRoom?.fixtures[id-301]
    if(this.air.inside[j])return this.unproject(sx,sy)
    if(id>200)return games[id-201]
    if(id>100)return objects[id-101]
    if(id>0)return houses[id-1]
    const p=this.unproject(sx,sy)
    if(Math.abs(p.x-games[5].x)<4.1&&Math.abs(p.y-games[5].y)<2.83)return games[5]
    if(bank(p.x,p.y)<0){
      const bridge=this.unproject(sx,sy+Math.max(0,ground(p.x,p.y))*COS*S*k)
      if(ground(bridge.x,bridge.y)>0)return bridge
    }
    if(bakedZ[j]<-1e8)return null
    let obj=null;best=(touch?5:2.5)*DENSITY
    for(const o of objects){
      const q=this.project(o.x,o.y,.51),d=Math.hypot(q.sx-sx,q.sy-sy)
      if(d<best){best=d;obj=o}
    }
    return obj||p
  }
  draw(life,time,dt=0,session=null){
    this.frameCourt(life,dt,session)
    const s=life.s,k=this.scale,sky=session?.weather??climate(s),night=evening(s),p=life.hero
    this.sample(s)
    E.pendingShadows.length=0
    const tick=E.STILL?0:Math.floor(time*E.WIND_FPS)/E.WIND_FPS
    this.air.flow(tick,sky,night)
    const beat=this.wind.draw(tick,sky)
    this.ambient.draw(this,life,tick,beat,sky,night)
    const to=life.target
    if(to){
      for(let j=0;j<p.path.length;j+=3){
        const step=p.path[j],q=this.project(step.x,step.y,this.height(step))
        if(q.sx>=0&&q.sx<W&&q.sy>=0&&q.sy<H)flat((q.sx|0)+(q.sy|0)*W,E.SIGNAL)
      }
    }
    for(const o of objects){
      if(o.kind==='plot'&&s.plots[o.id]){
        const t=s.plots[o.id],grown=t.watered!=null&&s.minutes-t.watered>=90
        for(let j=0;j<10;j++){
          const a=(o.x+j%5*.45-.94-this.cx)*k,b=(o.y+(j<5?-.42:.42)-this.cy)*k
          E.sphere(a,b,(grown?.57:.34)*k,.24*k,color(grown?0xf1ba46:t.watered!=null?0x469442:0x7b9529),'rough')
        }
      }
      if(o.kind==='lamp'&&(s.lamps[o.id]??night>.29)){
        if(night){
          lampPool(this,o,night,raining(sky))
          lampReflection(this,o,tick,night)
        }
        const q=this.project(o.x,o.y,2.8)
        E.sphere((o.x-this.cx)*k,(o.y-this.cy)*k,2.8*k,.33*k,[255,223,112],'gloss')
        glow(Math.round(q.sx),Math.round(q.sy),Math.ceil(k*10),1.13)
      }
    }
    if(s.festival&&night>.08){
      for(let j=-14;j<14;j++){
        const x=j*2,y=9,q=this.project(x,y,1.32)
        E.sphere((x-this.cx)*k,(y-this.cy)*k,1.32*k,.35*k,color(0xff8940),'gloss')
        glow(Math.round(q.sx),Math.round(q.sy),Math.ceil(6*k))
      }
    }
    this.streetPlay(life,tick);this.people(life)
    const court=session&&new Court(this,session.game,E)
    if(court)session.draw(court)
    edges(this.shadowScale,k,this.material)
    if(night)for(const [i,[u,v]] of this.art.lights.entries()){
      if(i===this.openRoom?.house.i)continue
      const x=OX+(u-this.art.ox-(this.cx-this.cy)*X)*k/factor
      const y=OY+(v-this.art.oy-(this.cx+this.cy)*X*.5)*k/factor
      glow(Math.round(x),Math.round(y),Math.ceil(k*10),night*.68)
    }
    this.ambient.particles(tick,beat,sky,night)
    this.air.sky(this,tick,sky,night)
    if(court)court.overlay(session.age);else this.marker(p)
    present()
  }
  marker(p){
    if(this.hideMarker)return
    const q=this.project(p.x,p.y,this.height(p))
    if(inFrame(q.sx,q.sy))E.drawArrow(q.sx,q.sy-26*this.size(p,true)-2*DENSITY,0)
  }
}
