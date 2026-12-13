import * as E from './vendor/engine.js'
import {townArt} from './scenery.js'
import {X,mix,tint} from './raster.js'
import {clamp,mod,houses,objects,ground,games,hash,bank} from './world.js'
import {climate} from './life.js'

const {W,H,S,OX,OY,COS,SIN,pix,zb,groundZ,ground:floor,bakedPix,bakedZ,image,ctx,canvas}=E
const factor=X*Math.SQRT2/S,levels=[.44,.7,1,1.36,1.76],white=E.rgb(255,255,255)
const colors=new Map()
export function color(c){
  if(!colors.has(c))colors.set(c,[c>>16,c>>8&255,c&255])
  return colors.get(c)
}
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
export function edges(){
  E.flushShadows();E.pendingShadows.length=0
  E.applyShadows(bakedZ);E.shadeEdges()
}
export function present(){ctx.putImageData(image,0,0)}
export function layout(overview){
  E.fit()
  const dpr=devicePixelRatio||1
  const space=Math.min(innerWidth/W,Math.max(.5,(innerHeight-(innerWidth<681?160:94))/(overview?200:262)))
  const scale=Math.max(1,Math.floor(space*dpr))/dpr
  canvas.style.width=W*scale+'px';canvas.style.height=H*scale+'px'
}
export function canvasXY(ev){
  const r=canvas.getBoundingClientRect()
  return {sx:(ev.clientX-r.left)*W/r.width,sy:(ev.clientY-r.top)*H/r.height}
}
function evening(s){
  const h=mod(s.minutes,1440)/60
  return Math.round(clamp(Math.max((7.1-h)/2,(h-17.25)/2.6),0,1)*16)/16
}
const flat=(p,c)=>{if(p>=0&&p<pix.length)pix[p]=c}
function line(x,y,u,v,c){
  const n=Math.ceil(Math.hypot(x-u,y-v))||1
  for(let i=0;i<=n;i++)flat(Math.round(x+(u-x)*i/n)+W*Math.round(y+(v-y)*i/n),c)
}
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
    this.tag=new Uint16Array(W*H)
    this.wind=[]
    this.reset()
    this.follow=false
    this.invalidate()
    this.pal=new Map()
  }
  invalidate(){this.cache=''}
  reset(){this.cx=-2.5;this.cy=-2.5;this.level=0;this.follow=false}
  get scale(){return levels[this.level]}
  project(x,y,z=0){const k=this.scale;return E.project((x-this.cx)*k,(y-this.cy)*k,z*k)}
  unproject(sx,sy){
    const p=E.unproject(sx,sy)
    return {x:p.x/this.scale+this.cx,y:p.y/this.scale+this.cy}
  }
  pan(dx,dy){
    const p=E.unproject(OX+dx,OY+dy)
    this.cx=clamp(this.cx-p.x/this.scale,-36,36)
    this.cy=clamp(this.cy-p.y/this.scale,-35,35)
    this.follow=false
  }
  zoom(n,at){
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
    const a=this.art,k=this.scale,night=evening(s),sky=climate(s)
    const step=factor/k,offx=Math.round(a.ox+(this.cx-this.cy)*X-OX*step),offy=Math.round(a.oy+(this.cx+this.cy)*X*.5-OY*step)
    const key=[offx,offy,k,night,sky].join('/')
    if(this.cache===key)return
    this.cache=key;this.wind.length=0
    floor.fill(0);groundZ.fill(-1e9);bakedZ.fill(-1e9);bakedPix.fill(white);this.tag.fill(0)
    const fog=[0,.14,.28,.23][sky], dusk=1-Math.abs(night-.47)*2
    const shade=(col,mat,u,v)=>{
      let c=col
      if(night>.4&&mat===2)c=0xffcf79
      else{
        if(fog)c=mix(c,0x657994,fog)
        if(sky===3&&(mat===3||mat===0&&((c>>8&255)>(c>>16))))c=mix(c,0xecf7fb,.56)
        if(dusk>0)c=mix(c,0xef7642,dusk*.21)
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
          const m=ramp[t<2?2:4],q=t===0||t===3?.19:.055
          return E.rgb(E.lerp(r+4,m&255,q),E.lerp(g+4,m>>8&255,q),E.lerp(b+4,m>>16&255,q))
        })
        this.pal.set(base,lut)
      }
      return lut[clamp(Math.floor(((c&7)+(c>>8&7)+(c>>16&7))/7+E.bayerAt(u,v)),0,3)]
    }
    for(let y=0,i=0;y<H;y++)for(let x=0;x<W;x++,i++){
      const u=Math.floor(x*step+offx),v=Math.floor(y*step+offy)
      if(u<0||v<0||u>=a.w||v>=a.h)continue
      const j=u+v*a.w,z=a.z[j]
      if(z<-90)continue
      const mat=a.mat[j],g=z<.12||mat===1
      const depth=(y+.5-OY)*E.GRADIENT_Y+z*k/SIN
      this.tag[i]=a.tag[j]
      if(g){floor[i]=1;groundZ[i]=depth}
      bakedZ[i]=depth
      bakedPix[i]=shade(a.color[j],mat,u,v)
      if(mat===3&&!E.STILL&&hash(u,v)<.14)this.wind.push(i)
    }
  }
  people(life){
    const k=this.scale
    for(const p of [...life.people,life.hero]){
      if(p.inside)continue
      const x=(p.x-this.cx)*k,y=(p.y-this.cy)*k,z=Math.max(0,ground(p.x,p.y))*k
      const q=E.project(x,y,z)
      if(q.sx<-10||q.sx>W+10||q.sy<-6||q.sy>H+55)continue
      const hero=p===life.hero,sz=Math.max(hero?.59:.49,(hero?.85:.76)*k)
      const arm=p.social>0?1:p.task==='捡球'&&!p.walking?.56:0
      figure(p.i,p.color,x,y,z,p.yaw,sz,p.walking?Math.sin(p.step*4.5):0,arm)
      if(climate(life.s)>1&&!hero&&p.walking){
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
      if(p.inside)continue
      const q=this.project(p.x,p.y,Math.max(ground(p.x,p.y),0))
      const d=Math.hypot(q.sx-sx,(q.sy-sy-12*Math.max(.49,k*.76))*.53)
      if(d<best){best=d;near=p}
    }
    if(near)return near
    if(id>200)return games[id-201]
    if(id>100)return objects[id-101]
    if(id>0)return houses[id-1]
    const p=this.unproject(sx,sy)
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
  draw(life,time){
    const s=life.s,k=this.scale,sky=climate(s),night=evening(s),p=life.hero
    if(this.follow){
      this.cx=p.x-1.5;this.cy=p.y-1.5
    }
    this.sample(s);startFrame()
    const tick=E.STILL?0:Math.floor(time*E.WIND_FPS)/E.WIND_FPS
    if(!E.STILL)for(const i of this.wind){
      const j=i+Math.round(Math.sin(tick*1.7+(i%W)*.06+Math.floor(i/W)*.04))
      if(zb[j]>-1e8&&Math.abs(zb[j]-zb[i])<1.5)pix[j]=bakedPix[i]
    }
    const to=life.target
    if(to){
      for(let j=0;j<p.path.length;j+=3){
        const step=p.path[j],q=this.project(step.x,step.y,Math.max(0,ground(step.x,step.y)))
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
        const q=this.project(o.x,o.y,2.8)
        E.sphere((o.x-this.cx)*k,(o.y-this.cy)*k,2.8*k,.33*k,[255,223,112],'gloss')
        glow(Math.round(q.sx),Math.round(q.sy),Math.ceil(k*7))
      }
    }
    if(s.festival&&night>.08){
      for(let j=-14;j<14;j++){
        const x=j*2,y=7.88,q=this.project(x,y,1.32)
        E.sphere((x-this.cx)*k,(y-this.cy)*k,1.32*k,.35*k,color(0xff8940),'gloss')
        glow(Math.round(q.sx),Math.round(q.sy),Math.ceil(6*k))
      }
    }
    this.people(life);edges()
    if(night)for(const [u,v] of this.art.lights.slice(0,houses.length+1)){
      const x=OX+(u-this.art.ox-(this.cx-this.cy)*X)*k/factor
      const y=OY+(v-this.art.oy-(this.cx+this.cy)*X*.5)*k/factor
      glow(Math.round(x),Math.round(y),Math.ceil(k*10),night*.68)
    }
    if(sky>1){
      for(let j=0;j<340;j++){
        const x=Math.floor(mod(hash(j,18)*W-tick*(sky===2?19:4),W)),y=Math.floor(mod(hash(j,22)*H+tick*(sky===2?65:17),H)),i=y*W+x
        if(zb[i]<-1e8)continue
        if(sky===3)pix[i]=white
        else line(x,y,x-1,y+2,E.rgb(167,193,210))
      }
    }
    for(const npc of life.people)if(npc.social>0&&!npc.inside&&k>.55){
      const v=this.project(npc.x,npc.y,3.05)
      const x=Math.floor(v.sx),y=Math.floor(v.sy)
      if(x<4||x>=W-4||y<2||y>H-2)continue
      const dots=[[x-2,y],[x,y],[x+2,y]]
      E.haloDots(dots);E.drawDots(dots,E.INK)
    }
    const q=this.project(p.x,p.y,Math.max(0,ground(p.x,p.y)))
    E.drawArrow(q.sx,q.sy-26*Math.max(.59,.85*k)-2,0)
    present()
  }
}
