import {direction,exposure} from './solar.js'
import {Outskirts,softnessAt} from './outskirts.js'
import {gateTag,townGates,gateRoad} from './avenues.js'
import {parkShift} from './survey.js'
import {raiseBuildings} from './farm-buildings.js'
import {farmScene} from './husbandry.js'
import {sites,ridgeTag} from './highland.js'
import * as E from './vendor/engine.js'
import {DENSITY,streetUnit as factor,resizeViewport,present,inFrame,portraitScene} from './frame.js'
import {W,H,S,OX,OY,COS,SIN,pix,zb,groundZ,ground as floor,bakedPix,bakedZ} from './vendor/engine.js'
import {Court,color} from './court.js'
import {warmup} from './arcade.js'
import {sandCourt} from './venues.js'
import {bedPose} from './bedtime.js'
import {drawActor} from './actors.js'
import {actorShadows} from './actor-shadows.js'
import {gameMotion} from './motion.js'
import {Silhouette,HeroOutline,Destination} from './silhouette.js'
import {drawHeroStar} from './hero-star.js'
import {riversideRest,cottageWeather} from './riverside-rest.js'
import {shelfAt} from './cottage.js'
import {makeRoom} from './room.js'
import {RoomLight} from './room-light.js'
import {Cutaway,coverAlpha} from './cutaway.js'
import {roomGrid,RoomDetail,packed} from './room-sampling.js'
import {lightBar} from './venue-light.js'
import {Weather,gust} from './weather.js'
import {washing,roof} from './laundry.js'
import {TownBirds} from './birds.js'
import {GardenWind,Ambient,lampReflection} from './ambient.js'
import {outdoorTags,relative,attached} from './placement.js'
import {cats,catSize} from './farm-cat.js'
import {StreetLamps,riversideLamps,lampStrength,shuttersOpen} from './street-lamps.js'
import {X,Y,Z,TREE,blendPixel,SURFACE_STEP,streetTexture} from './raster.js'
import {Daylight,fadeBetween} from './daylight.js'
import {streetLight} from './light.js'
import {clamp,mod,houses,rooms,objects,ground,games,playSpots,playSites,bank,edge,ocean,roomAt} from './world.js'
import {climate,shelter,raining} from './life.js'

// A broad opening in the clouds splits into narrower shafts. Both axes
// sample the same seamless profile in map pixels, independent of zoom.
const sunlight=Float32Array.from({length:1024},(_,i)=>{
  const a=i*Math.PI/512
  const band=.44+.31*Math.sin(3*a)+.21*Math.sin(7*a+1.6)+.13*Math.sin(13*a)
  const gaps=.81+.17*Math.sin(31*a+.6)+.09*Math.sin(55*a)
  return clamp(band*gaps,0,1)
})

const SHADED=128
// One world-space scale for walkers, warmups and matches at every zoom.
const ACTOR_SCALE=.68
export const solid=c=>E.rgb(...color(c))
const rimLimit=scale=>scale>=DENSITY?SURFACE_STEP*scale/SIN:.28*scale
export function edges(sun,scale,material,heights,lamps){
  E.applyShadows(bakedZ)
  lamps.cast(E,heights,material,scale)
  sun.indoor?.cast(E,heights,material,scale)
  actorShadows(E,heights,material,scale,sun)
  // An enlarged atlas texel spans several columns. Test the change in world
  // height, in the same depth units used by sample(), at walking zoom and closer.
  E.shadeEdges(rimLimit(scale),material)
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
// Find roofs that actually obscure this venue once, using the map's
// covered surfaces. Fade the obstructing storeys as a whole so a court
// edge never cuts a straight hole through a neighbouring facade.
function courtOccluders(art,match){
  if(!match?.bounds&&match?.id!=='orchard')return null
  if(!match.occluders){
    const ids=match.occluders=new Set()
    if(match.id==='orchard'){
      // A fruit tree has no floor polygon. Sample the player's real lane
      // from shoes to head once, including the space in front for the basket.
      const {game,lane}=match
      for(let x=-3;x<=3;x+=.25){
        const u=game.x+lane.x+x*lane.dx,v=game.y+lane.y+x*lane.dy
        for(const [offset,z] of [[0,.2],[.38,1.08],[0,1.8]]){
          const [a,b]=art.at(u+offset,v+offset,z)
          const j=Math.floor(b)*art.w+Math.floor(a)
          if(art.z[j]>z+.1)ids.add(art.tag[j])
        }
      }
    }else{
      const target=art.targets[401+match.game.i]
      if(target)for(const index of target.covered.keys())ids.add(art.tag[index])
    }
  }
  return match.occluders
}
export class View{
  constructor(art){
    this.art=art
    this.lamps=new StreetLamps(art)
    this.daylight=new Daylight()
    this.cut=0
    this.closeup=0
    this.prepared=[]
    this.heroOutline=new HeroOutline()
    this.outline=new Silhouette()
    this.destination=new Destination()
    this.wind=new GardenWind()
    this.ambient=new Ambient()
    this.birds=new TownBirds(art.perches,E.STILL)
    this.mapZoom=1
    this.pal=new Map()
    this.roofPalette=new Map()
    this.laundry={}
    washing.init(this.laundry)
    this.roofTime=0
    this.onCourt=new Set()
    this.playTargets=[]
    this.heads=new Map()
    this.layout()
  }
  layout(wide=false,near=this.mapZoom===2){
    this.wideFrame=wide
    this.nearFrame=near
    if(resizeViewport(wide,near)||!this.air){
      this.air=new Weather()
      this.beginLight=new Uint32Array(W*H)
      this.endLight=new Uint32Array(W*H)
      this.tag=new Uint16Array(W*H)
      this.outskirts=new Outskirts(W,H)
      this.heights=new Float32Array(W*H)
      this.material=new Uint8Array(W*H)
      this.shell=null
      this.cache=null
    }
  }
  get renderZoom(){return this.mapZoom*DENSITY}
  get streetStep(){return factor/DENSITY}
  get scale(){return this.renderZoom}
  get roofZoom(){
    // Fit the whole clothesline and basket at one of the street zoom stops.
    const span=(roof.width+roof.depth)*roof.scale*S*Math.SQRT1_2
    return W/DENSITY>2*span+24&&H/DENSITY>span+130?2:1
  }
  beach(){this.cx=14.1;this.cy=41.7;this.follow=false}
  park(gate){
    const east=gate.x>0
    this.cx=east?51.5+parkShift:-45.25-parkShift;this.cy=east?-9.5:-4.95;this.follow=false
  }
  replaceScene(art){
    this.art=art
    this.lamps=new StreetLamps(art)
    this.birds=new TownBirds(art.perches,E.STILL)
    this.outline=new Silhouette()
    this.destination=new Destination()
    this.shell=null
    this.cache=null
  }
  height(p){return p.rise||Math.max(0,ground(p.x,p.y))}
  visible(p){
    const r=roomAt(p)
    if(this.deckAccess&&r?.terrace===this.deckAccess)return p.level===this.deckAccess.level
    return r?r===this.room&&p.level===this.level:!p.inside
  }
  prepare(room,level=0){
    const plane=room.floors[level]
    if(plane.art)return
    const b=room.house,roof=this.art.roofs[b.i]
    const deck=plane.art=makeRoom(room,level)
    const [u,v]=room.center=this.art.at(b.x,b.y)
    room.left=Math.min(roof.left,u-deck.ox*b.scale)
    room.right=Math.max(roof.right,u+(deck.w-deck.ox)*b.scale)
    room.top=Math.min(roof.top,v-deck.oy*b.scale-room.floors.at(-1).z*Z)
    room.bottom=Math.max(roof.bottom,v+(deck.h-deck.oy)*b.scale)
    this.prepared.push(plane)
    if(this.prepared.length>4){
      const i=this.prepared.findIndex(q=>q!==this.plane)
      this.prepared.splice(i,1)[0].art=null
    }
  }
  warm(room,level=0){
    const next=room?.floors[level]
    if(!next||next.art||next.pending)return
    next.pending=true
    const warm=()=>{
      next.pending=false
      if(!this.openRoom||this.openRoom===room)this.prepare(room,level)
    }
    if(window.requestIdleCallback)window.requestIdleCallback(warm,{timeout:90})
    else setTimeout(warm,0)
  }
  track(life,dt){
    if(this.arrangement)return this.arrangement.frame(this)
    if(this.followAt){
      const a=this.followAt
      if(this.follow||!life.target?.type||Math.hypot(a.x-life.hero.x,a.y-life.hero.y)<3){
        this.followAt=null;this.follow=true
      }
    }
    if(this.follow)this.lookingAtRoof=false
    this.deckAccess=this.game?null:life.terrace
    const outside=this.lookingAtRoof||this.game||this.deckAccess
    const p=life.hero,near=outside?null:life.threshold
    this.room=outside?null:life.room
    if(!near&&(!this.cache||p.walking))
      this.warm(rooms.find(({house:b})=>!b.removed&&Math.abs(b.door.x-p.x)<2.3&&Math.abs(b.door.y+1.25-p.y)<2.25))
    if(near&&p.flight)this.warm(near,p.flight.to)
    if(near&&near!==this.openRoom){
      this.openRoom=near;this.cut=0
    }
    const rate=E.STILL||!dt?1:dt
    this.cut=clamp(this.cut+(near?1:-1)*rate*5.25,0,1)
    if(this.deckAccess)this.cut=0
    if(!this.cut)this.openRoom=null
    this.level=near?p.level:0
    this.plane=this.openRoom?.floors[this.level]
    if(this.plane&&!this.plane.art)this.prepare(this.openRoom,this.level)
    if(life.speaker){
      // Keep the speaker two thirds down the screen, leaving room for the balloon above.
      const offset=H/6/(Math.SQRT2*S*SIN*this.scale)+this.height(life.speaker)*Z/(2*Y)
      this.cx=life.speaker.x-offset;this.cy=life.speaker.y-offset
      return
    }
    // Move with the walker, then gently frame the floor as the roof clears.
    if(this.drift){
      const t=this.drift.time
      this.cx=this.drift.x+Math.sin(t*.13)*1.13
      this.cy=this.drift.y+Math.sin(t*.09)*.88
      return
    }
    if(this.follow){
      const b=this.deckAccess?life.room.house:this.openRoom?.house
      const focus=this.deckAccess?1:near?life.indoorPace:0
      this.closeup+=(focus-this.closeup)*Math.min(1,rate*7)
      if(Math.abs(this.closeup-focus)<.002)this.closeup=focus
      const t=this.closeup,lift=p.rise*Z/(2*Y)
      this.cx+=(E.lerp(p.x-1.5,(b?.x??p.x)-.84,t)-lift-this.cx)*Math.min(1,rate*13)
      this.cy+=(E.lerp(p.y-1.5,(b?.y??p.y)-.84,t)-lift-this.cy)*Math.min(1,rate*13)
    }else this.closeup=0
  }
  // Save the street camera once. Switching straight to the final pixel pitch
  // avoids invalidating the terrain and lighting caches on every zoom step.
  frameCourt(life,dt,session){
    if(session&&!this.game)this.returnPoint={cx:this.cx,cy:this.cy}
    this.game=session
    if(!session&&this.returnPoint){
      Object.assign(this,this.returnPoint)
      this.returnPoint=null
    }
    this.track(life,dt)
    if(this.workFrame&&!session&&!this.arrangement){
      const p=life.hero,at=this.workFrame
      const anchor=this.unproject(W*at.x,H*at.y+this.height(p)*COS*S*this.scale)
      this.cx+=p.x-anchor.x;this.cy+=p.y-anchor.y
    }
    if(!session)return
    const goal=session.camera
    this.cx=goal.cx;this.cy=goal.cy
    // Keep the same 2× pitch on a narrow phone. Only pan sideways if a
    // player would run past the edge; this reuses the overlapping map.
    if(session.rule.followX&&session.bounds.width*this.scale>W){
      const limit=Math.max(0,OX/(S*this.scale)-.76)*Math.SQRT2
      const shift=session.rule.followX(session,limit)/2
      this.cx+=shift;this.cy-=shift
    }
  }
  head(p){
    return this.heads.get(p)??this.project(p.x,p.y,this.height(p))
  }
  project(x,y,z=0){const k=this.scale;return E.project((x-this.cx)*k,(y-this.cy)*k,z*k)}
  unproject(sx,sy){
    const p=E.unproject(sx,sy)
    return {x:p.x/this.scale+this.cx,y:p.y/this.scale+this.cy}
  }
  pan(dx,dy){
    const p=E.unproject(OX+dx,OY+dy)
    this.cx=clamp(this.cx-p.x/this.scale,townGates[0].outside.x-2,townGates[1].outside.x+2)
    this.cy=clamp(this.cy-p.y/this.scale,-122,55)
    this.follow=false;this.followAt=null
  }
  focus(p){
    this.follow=true
    this.cx=p.x-1.5;this.cy=p.y-1.5
  }
  mixLight(light,dirty,patches){
    const {alpha,dual}=light
    if(dirty||this.lightAlpha!==alpha&&dual){
      if(dual){
        const start=this.beginLight,end=this.endLight
        if(patches){
          for(const [left,top,right,bottom] of patches)for(let y=top;y<bottom;y++){
            for(let i=y*W+left,rowEnd=y*W+right;i<rowEnd;i++)bakedPix[i]=blendPixel(start[i],end[i],alpha)
          }
        }else if(!alpha)bakedPix.set(start)
        else if(alpha===256)bakedPix.set(end)
        else for(let i=0;i<bakedPix.length;i++)bakedPix[i]=blendPixel(start[i],end[i],alpha)
      }
      this.lightAlpha=alpha
      // Wind shifts source pixels after the static pass. Keep their colour
      // in step with the branches that remain in place.
      for(const {pixels} of E.leaves)for(let j=0;j<pixels.length;j+=4){
        pixels[j+3]=bakedPix[pixels[j]+pixels[j+1]*W]
      }
    }
    pix.set(bakedPix)
    // A fresh street pass already restored depth for shading.
    if(!dirty)zb.set(bakedZ)
  }
  sample(life,light){
    const s=life.s
    const a=this.art,k=this.scale,{wet,sky,dual,a:first,b:last}=light
    // When both light samples agree, pan the finished colours directly.
    const lo=dual?this.beginLight:bakedPix,hi=this.endLight
    const room=this.openRoom,plane=this.plane,deck=plane?.art,b=room?.house,lift=plane?.z||0
    if(room)this.shell??=new Uint32Array(W*H)
    if(this.indoor?.art!==deck)this.indoor=deck?new RoomLight(room,plane):null
    this.indoor?.prepare(light,s)
    const step=factor/k
    // Snap the map to a world pixel grid. A one-pixel pan now changes only
    // the incoming edge instead of resampling every roof and cobblestone.
    const phaseX=Math.round((a.ox+(this.cx-this.cy)*X)/step-OX)
    const phaseY=Math.round((a.oy+(this.cx+this.cy)*X*.5)/step-OY)
    const hour=mod(s.minutes,1440)/60
    this.sun=direction(light.solar)
    this.sun.strength=(1-light.night)*[1,.72,.32,.62,.2,.38][sky]
    const closed=!shuttersOpen(hour)
    this.lamps.update(life,light,hour)
    const switches=JSON.stringify(s.lamps)
    this.wet=wet
    this.dawn=hour<8&&sky!==3&&!raining(sky)?clamp(1-Math.abs(hour-6.25)/1.7,0,1):0
    const venue=this.game?.id==='orchard'?this.game.game.fixture.id:this.game?.bounds?this.game.id:null
    const live=!E.canvas.parentElement.inert
    const key=[k,light.key,venue,switches,closed,live].join('/')
    const prev=this.cache
    const dx=phaseX-(prev?.x??0),dy=phaseY-(prev?.y??0)
    const reusable=prev?.key===key&&(!room||!prev.room||room===prev.room)
    const changing=prev?.plane!==plane
    const relight=reusable&&this.lamps.patch(this,W,H)
    if(reusable&&!changing&&!relight&&!dx&&!dy){
      this.mixLight(light,false)
      return
    }
    const wide=this.wideFrame&&this.mapZoom===.5&&k===this.renderZoom
    const grid=room?roomGrid(room,plane,step):null
    this.cache={key,x:phaseX,y:phaseY,room,plane,step,grid}
    // Native room colours are reused for both the depth pass and display.
    const detail=grid&&!wide&&live?(this.indoor.detail??=new RoomDetail(deck)):null
    detail?.light(this.indoor,dual)
    this.cache.detail=detail
    const fresh=[]
    let retained,patches
    const paint=p=>streetLight(this.pal,p.sky,p.night,p.dawn,p.wet,!wide)
    const shade=paint(first),shadeEnd=dual?paint(last):shade
    const fromSun=exposure(first.solar),toSun=exposure(last.solar)
    const sameSun=first.night===last.night&&first.wet===last.wet&&first.sky===last.sky
    const {heights,material,tag,air,shell}=this
    const focus=this.outskirts.amount
    const blockers=courtOccluders(a,this.game)
    const doubled=step===.5&&!room
    const strip=(left,top,right,bottom)=>{
      fresh.push([left,top,right,bottom])
      for(let y=top;y<bottom;y++)for(let x=left,i=left+y*W;x<right;x++,i++){
        // In a 2× street each terrain texel occupies a 2×2 block. Reuse
        // its unlit geometry and daylight pair within this new strip only.
        // Water and wet ground still register each animated receiver.
        if(doubled){
          const prev=x>left&&((x+phaseX)&1)?i-1:y>top&&((y+phaseY)&1)?i-W:-1
          if(prev>=0){
            const mat=material[prev]&127
            if(mat!==1&&mat!==4&&mat!==5&&mat!==9&&!(mat===0&&floor[prev]&&(first.wet||last.wet))){
              heights[i]=heights[prev];tag[i]=tag[prev];material[i]=material[prev]
              floor[i]=floor[prev];focus[i]=focus[prev];air.inside[i]=0
              lo[i]=lo[prev]
              if(dual)hi[i]=hi[prev]
              continue
            }
          }
        }
        const u=Math.floor((x+phaseX)*step),v=Math.floor((y+phaseY)*step)
        const j=u<0||v<0||u>=a.w||v>=a.h?-1:u+v*a.w
        const dither=wide?E.bayerAt(x+phaseX,y+phaseY):.5
        let surface=a,idx=j,facade=0
        // On a crowded block the neighboring roof can be taller than the court.
        // Reveal the same underlying pixels used for walk-in houses.
        if(blockers?.has(a.tag[j])&&a.tag[j]>0&&a.tag[j]<=houses.length){
          const fade=Math.min(1,a.z[j]/3.2)
          facade=256-Math.round(230*fade)
          surface=a.behind
        }
        if(room){
          // Only the active floor supplies depth, weather and interaction.
          // A neighbouring roof in front stays visible through the cutaway.
          const ru=grid.col(x+phaseX),rv=grid.row(y+phaseY)
          const cell=ru+rv*deck.w
          const inside=ru>=0&&rv>=0&&ru<deck.w&&rv<deck.h&&deck.z[cell]>=-.03
          const own=a.tag[j]===1+b.i,z=a.z[j]
          shell[i]=0
          if(own&&z>=lift-.04)surface=a.behind
          if(inside){surface=deck;idx=cell}
          if(inside?z>lift+deck.z[cell]*b.scale+.04:own&&z>=lift-.04){
            const alpha=coverAlpha(b,room.pitch,lift,z,own,inside)
            const c=shade(a.color[j],a.mat[j],dither,fromSun(a.sun[j]))
            shell[i]=(c&0xffffff)|(alpha<<24)
          }
        }
        if(surface===a.behind){
          surface=a.behind[j>>7]
          idx=j&127
        }
        air.inside[i]=0
        if(j===-1||surface.z[idx]<-90){
          heights[i]=-99;tag[i]=0;material[i]=4;floor[i]=0
          // Keep the depth sentinel. Open water beyond the shore is scenery,
          // never a path target or a place for a character to cast a shadow.
          const c=a.horizon(u+.5-a.ox,v+.5-a.oy)
          const at=a.world(u+.5,v+.5)
          focus[i]=softnessAt(at.x,at.y)
          const water=(c&255)>(c>>16)+20&&(c>>8&255)>(c>>16)+18
          let moving=false
          if(water)moving=air.offshore(i,at.x,at.y)
          lo[i]=shade(c,moving?4:0,.5,0)
          if(dual)hi[i]=sameSun?lo[i]:shadeEnd(c,moving?4:0,.5,0)
          continue
        }
        const interior=surface===deck,kind=surface.mat[idx]
        const folded=surface===a&&kind===10&&closed?a.folded.get(idx):null
        const z=interior?surface.z[idx]*b.scale+lift:folded?.z??surface.z[idx]
        const mat=interior?6:folded?.mat??kind,g=interior?z-lift<.12:z<.12||mat===1
        heights[i]=z;tag[i]=folded&&kind===10?folded.tag:surface.tag[idx]
        floor[i]=+g
        const stamp=surface===a?a.sun[idx]:0
        const occlusion=fromSun(stamp)
        material[i]=mat===8&&occlusion>.44?mat|SHADED:mat
        let color=folded?folded.c:surface.color[idx]
        if(facade)color=blendPixel(color,a.color[j],facade)&0xffffff
        let tone=dither
        if(surface===a&&!folded){
          color=streetTexture(a,idx,wide)
          // Keep one dither value per source texel up close. At distance,
          // reduce the contrast of the pattern rather than merging outlines.
          tone=wide?.5+(dither-.5)*.44:.5
        }
        if(interior){
          lo[i]=detail?detail.first[idx]:packed(this.indoor.colour(idx,color,0))
          if(dual)hi[i]=deck.fixedLight?lo[i]:detail?detail.last[idx]:packed(this.indoor.colour(idx,color,1))
        }else{
          lo[i]=shade(color,mat,tone,occlusion)
          if(dual){
            const endShadow=toSun(stamp)
            hi[i]=sameSun&&occlusion===endShadow?lo[i]:shadeEnd(color,mat,tone,endShadow)
          }
        }
        focus[i]=0
        if(interior)air.inside[i]=1
        else{
          const world=a.world(u+.5,v+.5,z)
          if(tag[i]>=TREE)focus[i]=a.crowns[tag[i]-TREE].softness
          else if(!tag[i])focus[i]=softnessAt(world.x,world.y)
          if(mat===1||mat===4||mat===5||mat===9||(first.wet||last.wet)&&g&&mat===0)
            air.surface(i,world.x,world.y,mat,j,occlusion)
        }
      }
    }

    // Art.finish has already shaded crevices at native resolution. Only
    // the reduced map needs a second, four-cell screen-space neighbourhood.
    const guard=wide?4:0
    if(reusable&&Math.abs(dx)+guard<W&&Math.abs(dy)+guard<H){
      const offset=dy*W+dx
      const left=dx<0?guard-dx:0,right=dx>0?W-dx-guard:W
      const top=dy<0?guard-dy:0,bottom=dy>0?H-dy-guard:H
      // Resample just this building on entry, exit or changing floors.
      // Opacity changes never invalidate the underlying map.
      let patch
      if(changing){
        const roof=room||prev.room
        const x0=Math.max(left,Math.floor(roof.left/step)-phaseX-guard-Math.ceil(20*k))
        const x1=Math.min(right,Math.ceil(roof.right/step)-phaseX+guard+Math.ceil(20*k))
        const y0=Math.max(top,Math.floor(roof.top/step)-phaseY-guard)
        const y1=Math.min(bottom,Math.ceil(roof.bottom/step)-phaseY+guard+Math.ceil(45*k))
        if(x0<x1&&y0<y1)patch=[x0,y0,x1,y1]
      }
      if(relight){
        const x0=Math.max(left,Math.min(patch?.[0]??W,relight[0]))
        const y0=Math.max(top,Math.min(patch?.[1]??H,relight[1]))
        const x1=Math.min(right,Math.max(patch?.[2]??0,relight[2]))
        const y1=Math.min(bottom,Math.max(patch?.[3]??0,relight[3]))
        if(x0<x1&&y0<y1)patch=[x0,y0,x1,y1]
      }
      const keep=(x,y)=>x>=left&&x<right&&y>=top&&y<bottom&&
        (!patch||x<patch[0]||y<patch[1]||x>=patch[2]||y>=patch[3])
      retained=[dx,dy,keep]
      if(offset)for(const buffer of [lo,hi,tag,heights,material,focus,floor,air.inside,E.kinds,E.staticShadow]){
        if(buffer===hi&&!dual)continue
        buffer.copyWithin(Math.max(0,-offset),Math.max(0,offset))
      }
      // A sub-minute pan often keeps the same daylight mix. Slide the
      // finished colour once instead of blending both full frames again.
      if(dual&&this.lightAlpha===light.alpha){
        patches=fresh
        if(offset)bakedPix.copyWithin(Math.max(0,-offset),Math.max(0,offset))
      }
      if(offset&&room&&!changing)shell.copyWithin(Math.max(0,-offset),Math.max(0,offset))
      if(!dy&&offset){
        for(const buffer of [bakedZ,groundZ])buffer.copyWithin(Math.max(0,-offset),Math.max(0,offset))
      }
      air.retain(...retained)
      if(patch)strip(...patch)
      if(top)strip(0,0,W,top)
      if(bottom<H)strip(0,bottom,W,H)
      if(left)strip(0,top,left,bottom)
      if(right<W)strip(right,top,W,bottom)
    }else{
      air.reset();this.wind.reset()
      strip(0,0,W,H)
    }
    // The camera changes the depth origin. Compute it from the original
    // height, never by adding frame-to-frame deltas to a rounded depth.
    const depthRects=retained&&!dy?fresh:[[0,0,W,H]],depthScale=k/SIN
    for(const [left,top,right,bottom] of depthRects)for(let y=top;y<bottom;y++){
      const base=(y+.5-OY)*E.GRADIENT_Y
      for(let x=left,i=y*W+left;x<right;x++,i++){
        const z=heights[i],depth=z< -90?-1e9:base+z*depthScale
        bakedZ[i]=depth;groundZ[i]=floor[i]?depth:-1e9
      }
    }
    let measureBlur=!retained||this.outskirts.ranges.length>0
    if(retained)this.wind.retain(...retained,changing||relight)
    zb.set(bakedZ)
    for(const rect of fresh){
      const [left,top,right,bottom]=rect
      for(let y=top;y<bottom;y++)for(let x=left,i=left+y*W;x<right;x++,i++){
        E.kinds[i]=1
        if(focus[i])measureBlur=true
        const m=material[i],mat=m&127
        if((mat===3&&tag[i]<TREE)||mat===8){
          this.wind.seed(i,x,y,Math.floor((x+phaseX)*step),Math.floor((y+phaseY)*step),heights[i],k,mat,m&SHADED,first.night,sky)
        }
      }
    }
    // A sharp viewport stays sharp until an incoming strip reaches the edge.
    if(measureBlur)this.outskirts.measure()
    // Only newly exposed strips need shading. Both endpoints reuse the same
    // depth, outlines and geometry, so moving people never enter the blend.
    const bake=(buffer,{night,wet,sky},next)=>{
      if(!retained)pix.set(buffer)
      for(const rect of fresh){
        const [left,top,right,bottom]=rect
        if(retained)for(let y=top;y<bottom;y++){
          for(let i=y*W+left,end=y*W+right;i<end;i++)pix[i]=buffer[i]
        }
        if(wide){
          E.bakeOcclusion(rect)
          E.shadeEdges(rimLimit(k),material,rect)
        }
        this.lamps.bake(this,rect,s,night,wet,next)
        // Broad, world-anchored shafts across the sunlit street. Cache these
        // with the architecture so weather, people and speech stay distinct.
        if(sky<2&&night<.81){
          const glow=E.rgb(255,246-night*62,197-night*96)
          const light=(sky?34:54)*(1-wet*.6)*(1-Math.max(0,night-.52)*3.45)
          for(let y=top;y<bottom;y++){
            const v=(y+phaseY)*step-a.oy
            for(let x=left,i=y*W+left;x<right;x++,i++){
              if(air.inside[i])continue
              const u=(x+phaseX)*step-a.ox
              const beam=sunlight[Math.floor(u-1.17*v)&1023]
              const pool=sunlight[Math.floor(.75*u+1.3*v)&1023]
              const alpha=Math.round(light*beam*(.51+.64*pool))
              if(alpha)pix[i]=blendPixel(pix[i],glow,alpha)
            }
          }
        }
      }
      if(!retained)buffer.set(pix)
      else for(const [left,top,right,bottom] of fresh){
        for(let y=top;y<bottom;y++){
          for(let i=y*W+left,end=y*W+right;i<end;i++)buffer[i]=pix[i]
        }
      }
    }
    bake(lo,first,false)
    if(dual)bake(hi,last,true)
    this.mixLight(light,true,patches)
  }
  court(g,life,time){
    const match=this.game?.game===g?this.game:null
    const moving=match?.rule.footwork
    const sz=ACTOR_SCALE*this.scale
    return new Court(this,g,E,(slot,at,x,y,z,pose)=>{
      const p=slot?match.participants[slot-1]:life.hero
      this.onCourt.add(p)
      pose.motion=gameMotion(moving?match:null,slot,p,at,pose.yaw)
      const first=E.pendingShadows.length
      const trackHero=g.roof&&p===life.hero
      if(trackHero)this.heroOutline.begin(E.project(x,y,z),sz)
      const head=drawActor(p,x,y,z,sz,time,false,false,0,ACTOR_SCALE,pose)
      if(trackHero)this.heroOutline.trace()
      this.lamps.actor(this,x,y,z,first,E.pendingShadows.length)
      return head
    })
  }
  streetPlay(life,tick){
    const k=this.scale
    const castle=objects.find(o=>o.kind==='castle')
    if(life.today(castle.id)){
      const x=(castle.x-this.cx)*k,y=(castle.y-this.cy)*k
      E.box(x-.22*k,y-.22*k,.37*k,x+.22*k,y+.22*k,1.34*k,color(0xe0b16f))
      E.box(x-.042*k,y-.042*k,1.34*k,x+.042*k,y+.042*k,2.48*k,color(0x624938))
      E.box(x,y,2.06*k,x+.69*k,y+.04*k,2.48*k,color(0xe5482e))
    }
    this.playTargets.length=0
    if(!this.room&&!this.game)for(const cat of cats){
      if(Math.abs(cat.x-this.cx)<55&&Math.abs(cat.y-this.cy)<55)
        this.playTargets.push({g:cat,...this.project(cat.x,cat.y,catSize*(cat.nap?.26:.48)),r:(cat.calico?7:6)*k})
    }
    for(const g of playSpots){
      if(g.roof||this.game?.game===g)continue
      const {sx,sy}=this.project(g.x,g.y)
      const reach=g.fixture?7*k*S:(g.rx+g.ry)*k*7.08
      if(sx+reach<0||sx-reach>W||sy+reach<0||sy-reach>H)continue
      // The board travels with its rider while the ramp is occupied.
      if(g.id==='mini-ramp'&&life.people.some(p=>p.to===g&&!p.path.length))continue
      warmup(this.court(g,life,tick),tick)
    }
  }
  people(life,time,dt,sky,omitHero){
    const k=this.scale,wet=shelter(sky)
    this.heads.clear()
    this.outline.clear()
    const sz=ACTOR_SCALE*k
    const skiff=this.game?null:riversideRest(this,life,time)
    cottageWeather(this,life,time,raining(sky))
    const cast=this.arrangement?(life.hero.actionModel?[life.hero]:[]):[...life.visitors,...life.people,life.hero]
    if(life.speaker){
      const index=cast.indexOf(life.speaker)
      if(index!==-1)cast.splice(index,1)
      cast.push(life.speaker)
    }
    for(const p of cast){
      if(omitHero&&p===life.hero)continue
      if(this.onCourt.has(p)||this.game&&(p===life.hero||p.to===this.game.game&&!p.walking))continue
      if(p!==life.hero&&!this.visible(p))continue
      // Keep the walker on its legal approach cell while sitting on a fixture.
      const seat=p.rest?.seat,pool=p.rest?.act==='bath'&&this.room?.house.id==='bath'
      const side=p.rest?.guest?1:-1
      const atTable=['home','tea','coffee'].includes(p.rest?.act)&&['home','cafe'].includes(this.room?.house.id)
      const bed=p.bed?bedPose(p,ACTOR_SCALE):null
      const workSite=this.arrangement&&p.actionModel?{...this.arrangement.plan.world({x:0,y:2.6}),rise:this.plane.z}:null
      const origin=workSite??bed??(atTable?attached(this.room.fixtures[0],side*1.22,1.58):skiff&&p.rest?.act==='boat'?{...skiff,x:skiff.x+side*.61}:seat?relative(seat,side*.43,.035):pool?this.room.world({x:side*.95,y:-.5}):p)
      const x=(origin.x-this.cx)*k,y=(origin.y-this.cy)*k,z=(bed?bed.rise:pool?.07:this.height(origin))*k
      const foot=E.project(x,y,z)
      if(foot.sx< -14*sz||foot.sx>W+14*sz||foot.sy< -8*sz||foot.sy>H+39*sz)continue
      if(['nap','picnic'].includes(p.rest?.act)){
        for(let j=-3;j<=3;j++)for(let i=-1;i<=1;i++)
          E.sphere(x+(j*.27-i*.27)*sz,y+(j*.27+i*.27)*sz,z-.23*sz,.34*sz,color((i+j)%2?0xffde9b:0xc3694d),'solid')
      }
      const rain=wet&&p.walking&&!roomAt(p)&&!p.lantern
      const foreground=!!p.actionModel||!!life.speaker&&(p===life.speaker||p===life.hero)
      const furniture=!bed&&this.cover&&this.room&&!foreground&&!p.rest&&!p.flight&&life.hovered!==p
      if(foreground||life.hovered===p)this.outline.begin(foot,sz,foreground)
      else if(furniture)this.cover.beforeActor(this,E,foot,sz)
      const trackHero=p===life.hero&&!foreground
      if(trackHero)this.heroOutline.begin(foot,sz)
      const first=E.pendingShadows.length
      const head=drawActor(p.actionModel||p,x,y,z,bed?bed.size*k:sz,time,life.speaker===p,rain&&!p.actionModel,dt,ACTOR_SCALE,null,bed)
      this.lamps.actor(this,x,y,z,first,E.pendingShadows.length)
      if(trackHero)this.heroOutline.trace()
      if(furniture)this.cover.afterActor(E)
      else if(foreground)this.outline.restoreBackdrop()
      else if(life.hovered===p)this.outline.trace()
      // A narrow sun-facing rim keeps clothes legible against the pavement.
      if(this.indoor&&this.room)this.indoor.actor(this,E,foot,head,sz,x,y,z,first,E.pendingShadows.length)
      else if(p===life.hero||p===life.speaker){
        const a=Math.max(1,Math.floor(foot.sx-10*sz)),b=Math.min(W,Math.ceil(foot.sx+10*sz))
        const color=E.rgb(255,220,143)
        for(let y=Math.max(1,Math.floor(head.sy-5*sz));y<Math.min(H,foot.sy);y++)
          for(let i=y*W+a;i<y*W+b;i++){
            if(zb[i]===bakedZ[i])continue
            if(zb[i-1]===bakedZ[i-1]||zb[i-W]===bakedZ[i-W])pix[i]=blendPixel(pix[i],color,68)
          }
      }
      this.heads.set(p,{...head,foot:head.feet??foot,sz})
    }
  }
  indicate(item){
    if(!item?.type||item.removed||item.type==='tree')return
    const hover=item===this.pointed||item===this.picked
    if(item.fixture)item=item.fixture
    if(item.type==='game'&&item.roof)item=houses.find(b=>b.id===item.roof)
    if(item.type==='furniture'||item.type==='decor'){
      if(item.house!==this.openRoom?.house)item=item.house
      else if(item.level!==this.level)return
    }
    const id=item.type==='house'?item.i+1:item.type==='object'?101+item.i:
      item.type==='furniture'||item.type==='decor'?301+item.i:item.type==='game'&&!item.roof?401+item.i:
      item.type==='acre'?ridgeTag+sites.indexOf(item):item.tag
    this.destination.draw(this,item,id,hover)
  }
  nearbyProp(x,y){
    // Extend small visible props into blank pixels only. A finger on a
    // different building, floor or fixture still selects that exact surface.
    const r=Math.ceil(5*DENSITY),inside=this.air.inside[x+y*W]
    let best=r*r,near=0
    for(let v=Math.max(0,y-r);v<=Math.min(y+r,H-1);v++)
      for(let u=Math.max(0,x-r);u<=Math.min(x+r,W-1);u++){
        const i=u+v*W,id=this.tag[i],d=(u-x)**2+(v-y)**2
        if(d>=best||this.air.inside[i]!==inside||id<=100||id>=TREE||id>=401&&id<ridgeTag)continue
        near=id;best=d
      }
    return near
  }
  hit(life,{sx,sy},touch=false){
    if(!inFrame(sx,sy))return null
    const k=this.scale,j=Math.floor(sx)+Math.floor(sy)*W,raw=this.tag[j]
    let id=raw>=TREE?this.art.crowns[raw-TREE].tag:raw
    const pick=()=>this.air.inside[j]?this.plane?.parts.get(id):outdoorTags.get(id)
    if(this.editing&&pick())return pick()
    let best=Infinity,near=null
    // Pick the visible body along its projected axis, even for a stoop or a tall hat.
    for(const [p,{sx:x,sy:y,foot,sz}] of this.heads){
      if(p===life.hero)continue
      const vx=foot.sx-x,vy=foot.sy-y
      const t=clamp(((sx-x)*vx+(sy-y)*vy)/Math.max(.001,vx*vx+vy*vy),.14,.88)
      const d=Math.hypot(E.lerp(x,foot.sx,t)-sx,E.lerp(y,foot.sy,t)-sy)
      if(d<best&&d<Math.max((touch?8:5)*DENSITY,sz*4.8)){best=d;near=p}
    }
    const roofTarget=this.roofAt?.(sx,sy)
    if(roofTarget)return roofTarget
    if(near)return near
    // Moving props have real screen-space hit areas. A wall or tree in
    // front of a moored boat must not become a shortcut through the wall.
    for(const t of this.playTargets){
      const reach=Math.max(t.r,(touch?8:4)*DENSITY)
      const d2=(sx-t.sx)**2+(sy-t.sy)**2
      if(d2>reach**2||bakedZ[j]>=t.d+reach/S)continue
      if(t.g.kind!=='cat')return t.g
      if(d2<best){best=d2;near=t.g}
    }
    if(near)return near
    if(raw>=TREE&&id>100&&objects[id-101]?.kind==='apple')return playSites.get(objects[id-101])
    // A tree or decorative railing can cover the entire handle of a small
    // prop. A selectable foreground object always gets the first pick.
    if(!id&&this.heights[j]>.15){
      const {x,y,step}=this.cache
      const u=Math.floor((x+Math.floor(sx))*step),v=Math.floor((y+Math.floor(sy))*step)
      if(this.air.inside[j]){
        const {grid}=this.cache
        id=this.plane.art.coveredAt(grid.col(x+Math.floor(sx)),grid.row(y+Math.floor(sy)))
      }else id=this.art.coveredAt(u,v)
    }
    if(!id&&touch&&!raw)id=this.nearbyProp(Math.floor(sx),Math.floor(sy))
    if(this.editing&&pick())return pick()
    if(id>=700)id=0
    if(id>=ridgeTag)return sites[id-ridgeTag]
    if(id>=gateTag)return townGates[id-gateTag]
    if(id>=401)return games[id-401]
    if(this.plane?.farm&&this.air.inside[j]&&id>=301&&id<350)return this.plane.fixtures[id-301]
    if(id>=330&&id<350)return this.plane?.fixtures[id%10]
    if(id>=301&&id<320)return this.plane?.fixtures[id-301]
    if(id>=320)id=0
    if(this.air.inside[j])return {...this.unproject(sx,sy+this.plane.z*COS*S*k),level:this.level}
    if(id>100){
      const o=objects[id-101]
      if(o.kind==='pier'&&this.unproject(sx,sy).y>o.y+.86)return playSites.get(o)
      return o
    }
    if(id>0)return houses[id-1]
    const p=this.unproject(sx,sy)
    if(Math.abs(p.x-games[5].x)<sandCourt.w/2&&Math.abs(p.y-games[5].y)<sandCourt.d/2)return games[5]
    if(bank(p.x,p.y)<0){
      const bridge=this.unproject(sx,sy+Math.max(0,ground(p.x,p.y))*COS*S*k)
      if(ground(bridge.x,bridge.y)>0)return bridge
    }
    if(bakedZ[j]<-1e8)return null
    if(Math.abs(p.x)>68&&this.heights[j]>=0){
      const deck=this.unproject(sx,sy+this.heights[j]*COS*S*k)
      if(gateRoad(deck.x,deck.y))return deck
    }
    if(edge(p.x,p.y)<1.25||ocean(p.x,p.y))return null
    let obj=null;best=(touch?5:2.5)*DENSITY
    for(const o of objects){
      if(o.removed)continue
      const q=this.project(o.x,o.y,.51),d=Math.hypot(q.sx-sx,q.sy-sy)
      if(d<best){best=d;obj=o}
    }
    return obj||p
  }
  portraitBackdrop(life,time){
    const hero=life.hero,head=this.heads.get(hero)
    const {cx,cy,workFrame,hideMarker}=this
    // The panel draws the live map again in this same turn. Preserve the
    // camera and the original foot position for its slide-in animation.
    try{
      this.hideMarker=true
      if(!head||head.foot.sx<0||head.foot.sx>W||head.foot.sy<0||head.foot.sy>H)
        this.workFrame={x:.5,y:.6}
      this.draw(life,time,0,this.game,true)
      const foot=this.workFrame!==workFrame||!head?this.project(hero.x,hero.y,this.height(hero)):head.foot
      return portraitScene(foot,ACTOR_SCALE*this.scale)
    }finally{
      Object.assign(this,{cx,cy,workFrame,hideMarker})
      if(head)this.heads.set(hero,head)
    }
  }
  draw(life,time,dt=0,session=null,omitHero=false){
    const zoom=this.mapZoom,wide=zoom===.5,near=zoom===2
    if(wide!==this.wideFrame||near!==this.nearFrame)this.layout(wide,near)
    if(life.s.speed||!session||session!==this.game)this.frameCourt(life,dt,session)
    const s=life.s,k=this.scale,sky=climate(s),p=life.hero
    const light=this.daylight.sample(s,sky,dt,!!session),{night}=light
    if(raiseBuildings(this.art,s.farm)){this.lamps.invalidate();this.cache=null;this.destination.source=null}
    this.sample(life,light)
    E.pendingShadows.length=0
    this.lamps.begin(this,s,light)
    const tick=E.STILL?0:Math.floor(time*E.WIND_FPS)/E.WIND_FPS
    // Keep both effects at 8 Hz, but refresh the water halfway between
    // crown updates. Use game time so pausing also freezes the reflections.
    const waterTick=E.STILL?0:Math.round(time*E.WIND_FPS)/E.WIND_FPS
    this.air.flow(waterTick,sky,night,this.art,this.wet,this.dawn,E.STILL||!s.speed?light.alpha:0)
    const beat=this.wind.draw(tick,sky,this,night)
    this.indoor?.begin(this,E,tick)
    if(this.plane?.art?.neon&&!(this.cut===1&&this.cache.detail))lightBar(this,E,tick)
    this.cover=this.openRoom?(this.cutaway??=new Cutaway()).begin(this,W,H):null
    this.ambient.draw(this,life,tick,beat,sky,night)
    farmScene(this,s,tick,night)
    const to=life.target
    if(to&&!this.hideMarker){
      for(let j=0;j<p.path.length;j+=3){
        const step=p.path[j],q=this.project(step.x,step.y,this.height(step))
        if(q.sx>=0&&q.sx<W&&q.sy>=0&&q.sy<H)flat((q.sx|0)+(q.sy|0)*W,E.SIGNAL)
      }
    }
    for(const o of objects){
      if(o.removed)continue
      if(o.kind==='plot'&&s.plots[o.id]){
        const t=s.plots[o.id],grown=t.watered!=null&&s.minutes-t.watered>=90
        for(let j=0;j<10;j++){
          const q=relative(o,j%5*.45-.94,j<5?-.42:.42)
          const a=(q.x-this.cx)*k,b=(q.y-this.cy)*k
          E.sphere(a,b,(grown?.57:.34)*k,.24*k,color(grown?0xf1ba46:t.watered!=null?0x469442:0x7b9529),'rough')
        }
      }
    }
    if(night)for(const o of riversideLamps){
      if(o.removed)continue
      const f=lampStrength(s,o,night)
      if(f)lampReflection(this,o,waterTick,night*f*(o.power??1))
    }
    if(s.festival&&night>.08){
      const flame=fadeBetween(.08,.26,night)
      for(let j=-14;j<14;j++){
        const x=j*2,y=9,q=this.project(x,y,1.32)
        E.sphere((x-this.cx)*k,(y-this.cy)*k,1.32*k,.35*k*flame,color(0xff8940),'gloss')
        glow(Math.round(q.sx),Math.round(q.sy),Math.ceil(6*k),flame)
      }
    }
    this.heroOutline.clear()
    this.onCourt.clear()
    this.streetPlay(life,tick)
    const court=session&&this.court(session.game,life,E.STILL?0:session.age)
    if(court&&!session.game.roof)session.draw(court)
    this.roofAt=null
    this.roofTime+=dt
    if(this.openRoom?.house.id!=='inn'){
      const lightKey=[sky,night,this.wet,s.minutes%1440<720].join('/')
      if(this.roofKey!==lightKey){
        this.roofKey=lightKey
        this.roofPalette.clear()
        this.roofLight=streetLight(this.pal,sky,night,s.minutes%1440<720,this.wet)
      }
      // Keep the wind phase across the camera move. Reuse idle geometry
      // between wind ticks, but draw held fabric on every input frame.
      const washingNow=session?.game.roof
      const windTime=washingNow?this.roofTime:Math.floor(this.roofTime*E.WIND_FPS)/E.WIND_FPS
      const state=washingNow?session:this.laundry
      state.windTime=windTime
      state.breeze=.67+.34*gust(windTime,sky)
      washing.draw(state,washingNow?court:new Court(this,games[2],E))
    }
    // A walker behind the inn must see the same occluders as the rooftop worker.
    this.people(life,E.STILL?0:time,dt,sky,omitHero)
    if(life.s.speed){
      this.birds.update(life,dt)
      this.birds.overhead(this,E,life,dt,night,sky)
    }
    this.birds.draw(this,E,night)
    edges(this.sun,k,this.material,this.heights,this.lamps)
    this.outskirts.draw(pix,zb,bakedZ)
    if(night)for(const [i,[u,v]] of this.art.lights.entries()){
      if(i===this.openRoom?.house.i)continue
      const ix=Math.round(u/this.cache.step)-this.cache.x,iy=Math.round(v/this.cache.step)-this.cache.y
      if(inFrame(ix,iy)&&this.tag[ix+iy*W]===i+1&&this.heights[ix+iy*W]<3.3)
        glow(ix,iy,Math.ceil(k*10),night*.55)
    }
    if(this.room?.cottage&&!this.level&&!s.cottage.dark){
      for(const [i,item] of s.cottage.shelf.entries())if(item==='lamp'){
        const fixture=i<3?this.plane.fixtures[0]:i===5?this.plane.fixtures[1]:null
        if(fixture?.removed)continue
        const [x,y,z]=shelfAt[i],pos=fixture?attached(fixture,x,y):this.room.world({x,y})
        const lamp=this.project(pos.x,pos.y,(z+.86)*this.room.house.scale)
        glow(Math.round(lamp.sx),Math.round(lamp.sy),Math.ceil(20*k),.52+night*.41)
      }
    }
    if(!session&&!this.arrangement&&p.lantern){
      const hand=this.project(p.x+.32,p.y-.29,this.height(p)+.82)
      glow(Math.round(hand.sx),Math.round(hand.sy),Math.round(17*k),.78)
    }
    if(night>.12&&!this.room&&!shelter(sky)){
      for(let i=0;i<13;i++){
        const x=p.x+5*Math.sin(i*11.7)+.48*Math.sin(tick*.6+i),y=p.y+4*Math.cos(i*9.3)+.37*Math.sin(tick+i)
        if(bank(x,y)>4&&y> -32&&Math.abs(x)<37)continue
        const q=this.project(x,y,.79+.3*Math.sin(i+tick))
        glow(Math.round(q.sx),Math.round(q.sy),Math.ceil(k*2),fadeBetween(.12,.31,night)*(.72+.4*Math.cos(i+tick*2)))
      }
    }
    this.ambient.particles(tick,beat,sky,night)
    this.air.sky(this,tick,sky,night)
    this.outline.draw()
    this.heroOutline.draw()
    this.destination.shown=false
    if(court)court.overlay(session.age)
    else{
      if(!this.hideMarker)this.indicate(this.pointed??this.picked??to)
    }
    this.heroStar=!court&&!p.actionModel&&!this.hideMarker&&drawHeroStar(this.heads.get(p),E.STILL?0:time)
    present(E.image,this.cut===1?this.cache.detail?.draw(this,E,tick):null,this.cover?.finish(),this.cache)
  }
}
