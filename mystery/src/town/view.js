import * as E from './vendor/engine.js'
// Named imports stay live when the engine replaces its pixel buffers.
import {W,H,S,OX,OY,COS,SIN,pix,zb,groundZ,ground as floor,bakedPix,bakedZ,image,ctx,canvas} from './vendor/engine.js'
import {Court,color} from './court.js'
import {makeRoom} from './room.js'
import {Weather,gust} from './weather.js'
import {GardenWind,Ambient,lampPool} from './ambient.js'
import {townArt} from './scenery.js'
import {X,grain,mix,tint} from './raster.js'
import {clamp,mod,houses,objects,ground,games,bank,entrance,roomAt} from './world.js'
import {climate,shelter,raining} from './life.js'

const factor=X*Math.SQRT2/S,levels=[.296,.74,1,1.39,1.83,2.28,2.84,3.4]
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
export function startFrame(){
  pix.set(bakedPix);zb.set(bakedZ);E.pendingShadows.length=0
}
export function edges(sun=1){
  // The shared engine takes caster heights in world units. Scale only the
  // queued shadow endpoints, keeping the actors' geometry unchanged.
  if(sun!==1)for(let j=0;j<E.pendingShadows.length;j+=2){
    const [x,y,z]=E.pendingShadows[j]
    E.pendingShadows[j]=[x,y,z*sun]
  }
  E.flushShadows();E.pendingShadows.length=0
  E.applyShadows(bakedZ);E.shadeEdges()
}
export function present(){ctx.putImageData(image,0,0)}
export function canvasXY(ev){
  const r=canvas.getBoundingClientRect()
  return {sx:(ev.clientX-r.left)*W/r.width,sy:(ev.clientY-r.top)*H/r.height}
}
function evening(s){
  const h=mod(s.minutes,1440)/60
  return Math.round(clamp(Math.max((7.1-h)/2,(h-17.25)/2.6),0,1)*16)/16
}
const flat=(p,c)=>{if(p>=0&&p<pix.length)pix[p]=c}
function glow(x,y,r,strength=1){
  for(let j=-r;j<=r;j++)for(let k=-r;k<=r;k++){
    const u=x+k,v=y+j,i=u+v*W
    if(u<0||u>=W||v<0||v>=H||zb[i]<-1e8)continue
    const f=(1-Math.hypot(k,j)/r)*strength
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
    this.fillWindow=false
    this.reset()
    this.pal=new Map()
    this.layout()
  }
  layout(){
    const stage=canvas.parentElement
    const {width:w,height:h}=stage.getBoundingClientRect()
    if(!w||!h)return
    stage.classList.toggle('fill-window',this.fillWindow)
    const dpr=window.devicePixelRatio||1
    const pitch=Math.max(1,Math.round(3*dpr)),scale=pitch/dpr
    const changed=this.fillWindow
      ?E.resizeFrame(Math.ceil(w/scale),Math.ceil(h/scale))
      :E.resizeFrame(360,280)
    if(changed||!this.air){
      this.air=new Weather()
      this.tag=new Uint16Array(W*H)
    }
    this.invalidate()
    if(!this.fillWindow){
      // The upstream fit function reserves 40px before rounding to device pixels.
      canvas.style.removeProperty('left')
      canvas.style.removeProperty('top')
      E.fit()
      this.mapFit=this.roomFit=this.playFit=1
      return
    }
    // The optional full-window grid can crop a partial cell at the edges.
    canvas.style.width=W*scale+'px'
    canvas.style.height=H*scale+'px'
    canvas.style.left=Math.round((w*dpr-W*pitch)/2)/dpr+'px'
    canvas.style.top=Math.round((h*dpr-H*pitch)/2)/dpr+'px'
    const width=w/scale,usable=(h-Math.min(h*.32,144))/scale
    this.mapFit=Math.min(2.1,width/348,usable/188)
    this.roomFit=Math.min(1,width/270,usable/161)
    this.playFit=Math.min(1,width/348,usable/218)
  }
  invalidate(){this.cache=''}
  reset(){this.cx=-2.5;this.cy=-2.5;this.level=0;this.follow=false}
  get scale(){
    if(this.gameZoom!=null)return this.gameZoom
    if(!this.level)return levels[0]*this.mapFit
    const k=levels[this.level]
    return this.follow?E.lerp(k,Math.max(k,2.65*this.roomFit),this.closeup):k
  }
  beach(){
    this.level=this.mapFit<.65?1:2;this.cx=14.1;this.cy=41.7;this.follow=false
  }
  park(){
    this.level=this.mapFit<.65?1:3;this.cx=-45.25;this.cy=-4.95;this.follow=false
  }
  height(p){return Math.max(0,ground(p.x,p.y))}
  visible(p){
    const r=roomAt(p)
    return r?r===this.room:!p.inside
  }
  size(p,hero=false){
    const r=this.openRoom?.house
    const fade=r?clamp(r.y+r.d/2+1-p.y,0,1)*clamp(r.w/2+.5-Math.abs(p.x-r.x),0,1):0
    return Math.max(hero?.59:.49,(hero?.85:.76)*this.scale*(1-fade*.26))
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
        this.origin={cx:this.cx,cy:this.cy,k:this.scale}
        this.blend=0
      }
      this.game=session
    }
    this.gameZoom=null
    this.track(life,dt)
    if(!this.origin)return
    this.blend=E.STILL?1:clamp(this.blend+dt*1.79,0,1)
    const t=this.blend*this.blend*(3-2*this.blend)
    const goal=session?.camera??{cx:this.cx,cy:this.cy,scale:this.scale}
    this.cx=E.lerp(this.origin.cx,goal.cx,t);this.cy=E.lerp(this.origin.cy,goal.cy,t)
    this.gameZoom=E.lerp(this.origin.k,session?goal.scale*this.playFit:goal.scale,t)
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
    if(this.closeup>.5)this.level=6
    this.follow=false
  }
  zoom(n,at){
    if(this.closeup>.5){this.level=6;this.closeup=0;this.follow=false}
    const p=at?this.unproject(at.sx,at.sy):null
    this.level=clamp(this.level+n,0,levels.length-1)
    if(!this.level)this.reset()
    else if(p){const a=this.unproject(at.sx,at.sy);this.cx+=p.x-a.x;this.cy+=p.y-a.y}
  }
  focus(p){
    this.level=Math.max(2,this.level);this.follow=true
    this.cx=p.x-1.5;this.cy=p.y-1.5
  }
  sample(s){
    const a=this.art,k=this.scale,night=evening(s),sky=this.game?.weather??climate(s)
    const room=this.openRoom,deck=room?.art,b=room?.house
    const opacity=Math.round(this.cut*8)/8
    const step=factor/k,offx=Math.round(a.ox+(this.cx-this.cy)*X-OX*step),offy=Math.round(a.oy+(this.cx+this.cy)*X*.5-OY*step)
    const hour=mod(s.minutes,1440)/60
    const noon=Math.round(clamp(1-Math.abs(hour-12.6)/5.8,0,1)*16)/16
    this.shadowScale=1-.59*noon
    const key=[offx,offy,k,night,noon,sky,b?.i,opacity,this.game?.id].join('/')
    if(this.cache===key)return
    this.cache=key;this.wind.reset();this.air.reset()
    floor.fill(0);groundZ.fill(-1e9);bakedZ.fill(-1e9);this.tag.fill(0)
    const fog=[0,.14,.28,.23,.41,.29][sky], dusk=1-Math.abs(night-.47)*2
    const sunlight=(1-night*.71)*(1-fog*1.67)
    const shade=(col,mat,u,v,occlusion)=>{
      let c=col
      if(mat===6)c=night>.4?mix(c,0xf2ad56,.15):c
      else if(night>.4&&mat===2)c=0xffcf79
      else{
        if(occlusion)c=mix(c,mix(tint(c,.61),0x394364,.26),occlusion*sunlight*(mat===3?.57:1))
        if(fog)c=mix(c,0x657994,fog)
        if(sky===3&&(mat===3||mat===8||mat===0&&((c>>8&255)>(c>>16))||mat===5))c=mix(c,0xecf7fb,.56)
        if(raining(sky)&&mat===0)c=tint(c,.88)
        if(sky===4)c=tint(c,.82)
        if(sky===5)c=mix(c,0xd4e7e0,.21)
        if(dusk>0)c=mix(c,0xff8940,dusk*(.29-.21*occlusion))
        if(night)c=mix(tint(c,1-.55*night),0x212750,.37*night)
      }
      // Four close tones per local material. Broad light differences belong
      // to the geometry and hard sun shadow, not to the Bayer pattern.
      const base=c&0xf8f8f8
      let lut=this.pal.get(base)
      if(!lut){
        const r=base>>16,g=base>>8&255,b=base&255
        const ramp=E.rampOf([r+4,g+4,b+4])
        lut=[0,1,2,3].map(t=>{
          const m=ramp[t<2?2:4],q=grain(t===0||t===3?.19:.055)
          return E.rgb(E.lerp(r+4,m&255,q),E.lerp(g+4,m>>8&255,q),E.lerp(b+4,m>>16&255,q))
        })
        this.pal.set(base,lut)
      }
      return lut[clamp(Math.floor(((c&7)+(c>>8&7)+(c>>16&7))/7+E.bayerAt(u,v)),0,3)]
    }
    for(let y=0,i=0;y<H;y++)for(let x=0;x<W;x++,i++){
      const u=Math.floor(x*step+offx),v=Math.floor(y*step+offy)
      const j=u<0||v<0||u>=a.w||v>=a.h?-1:u+v*a.w
      let surface=a,idx=j
      // On a crowded block the neighboring roof can be taller than the court.
      // Reveal the same underlying pixels used for walk-in houses.
      if(this.game&&!this.game.game.roof&&a.tag[j]>0&&a.tag[j]<=houses.length){
        const g=this.game.game,h=houses[a.tag[j]-1]
        if(h.x+h.y>g.x+g.y&&this.blend>E.bayerAt(u,v))surface=a.behind
      }
      if(room&&opacity>0&&opacity>E.bayerAt(u,v)){
        if(a.tag[j]===1+b.i)surface=a.behind
        const ru=Math.floor(deck.ox+(u+.5-room.center[0])/b.scale)
        const rv=Math.floor(deck.oy+(v+.5-room.center[1])/b.scale)
        const cell=ru+rv*deck.w
        if(ru>=0&&rv>=0&&ru<deck.w&&rv<deck.h&&deck.z[cell]>=-.03){
          surface=deck;idx=cell
        }
      }
      if(j===-1||surface.z[idx]<-90){
        // Keep the depth sentinel. Open water beyond the shore is scenery,
        // never a path target or a place for a character to cast a shadow.
        const at=a.world(u+.5,v+.5,-1.15)
        bakedPix[i]=shade(this.air.offshore(i,at.x,at.y),4,u,v,0)
        continue
      }
      const interior=surface===deck,z=surface.z[idx]*(interior?b.scale:1)
      const mat=interior?6:surface.mat[idx],g=z<.12||mat===1
      const depth=(y+.5-OY)*E.GRADIENT_Y+z*k/SIN
      this.tag[i]=surface.tag[idx]
      if(g){floor[i]=1;groundZ[i]=depth}
      bakedZ[i]=depth
      const stamp=surface===a?a.sun[idx]:0
      const occlusion=E.lerp(stamp&7,stamp>>3,noon)*.25
      bakedPix[i]=shade(surface.color[idx],mat,u,v,occlusion)
      if(interior)this.air.inside[i]=1
      else if(mat===1||mat===4||mat===5||mat===9||raining(sky)&&g){
        const world=a.world(u+.5,v+.5,z)
        this.air.surface(i,world.x,world.y,mat)
      }
      if(mat===3||mat===8)this.wind.seed(i,x,y,u,v,z,k,mat,occlusion,night,sky)
    }
  }
  streetPlay(life,tick){
    const k=this.scale,sky=climate(life.s)
    const roof=games[2]
    if(this.openRoom?.house.id!=='inn'&&this.game?.id!=='laundry'){
      const q=this.project(roof.x,roof.y,11.45)
      if(q.sx>-60&&q.sx<W+60&&q.sy>-35&&q.sy<H+35){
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
      if(q.sx<-10||q.sx>W+10||q.sy<-6||q.sy>H+55)continue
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
    if(sx<0||sy<0||sx>=W||sy>=H)return null
    const k=this.scale,j=Math.floor(sx)+Math.floor(sy)*W,id=this.tag[j]
    let best=touch?8:5,near=null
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
    let obj=null;best=touch?5:2.5
    for(const o of objects){
      const q=this.project(o.x,o.y,.51),d=Math.hypot(q.sx-sx,q.sy-sy)
      if(d<best){best=d;obj=o}
    }
    return obj||p
  }
  draw(life,time,dt=0,session=null){
    this.frameCourt(life,dt,session)
    const s=life.s,k=this.scale,sky=session?.weather??climate(s),night=evening(s),p=life.hero
    this.sample(s);startFrame()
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
        if(night)lampPool(this,o,night,raining(sky))
        const q=this.project(o.x,o.y,2.8)
        E.sphere((o.x-this.cx)*k,(o.y-this.cy)*k,2.8*k,.33*k,[255,223,112],'gloss')
        glow(Math.round(q.sx),Math.round(q.sy),Math.ceil(k*7))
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
    edges(this.shadowScale)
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
    E.drawArrow(q.sx,q.sy-26*this.size(p,true)-2,0)
  }
}
