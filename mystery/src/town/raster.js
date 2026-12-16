// Orthographic software rasteriser. Static faces write a second depth map from
// the sun at different elevations and an object index, so even a dormer or a tree can be picked accurately.
import {sunTrack} from './solar.js'
import {hill,quay,fountain,onAvenue} from './avenues.js'
import {parkShift} from './survey.js'
import {northBank,southBank} from './river.js'
import {hash,clamp,random,noise,street,bank,garden,plaza,sand,pond,inPark,eastPark,koiPool} from './world.js'
import {ease,lip,span,waterLevel,mountainFoot,tide,shoal,outlet} from './watershed.js'
export const X=12,Y=6,Z=6*Math.sqrt(6)
// Height tolerance shared by texture sampling and close-up contours.
export const SURFACE_STEP=.22
// Local material variation only. Keep broad planes quiet between seams.
export const grain=delta=>.29*delta
// Orthographic samples advance by multiples of 1/24 m. Reuse the two
// shoreline profiles for all rows sharing that x, including the sunken bed.
const terrainTone=(x,y)=>noise(x*.9,y*.9)*.6+noise(x*.2,y*.2)*.4
const riverStep=1.15*Z/(2*Y)
const worldShadowSize=2430
const sections=(side,step=0)=>Float64Array.from({length:4608},(_,i)=>side((i-2304+.5)/24-step))
const near=sections(northBank),far=sections(southBank)
const wetNear=sections(northBank,riverStep),wetFar=sections(southBank,riverStep)
export const rgb=(r,g,b)=>clamp(r|0,0,255)*65536+clamp(g|0,0,255)*256+clamp(b|0,0,255)
export const tint=(c,f)=>rgb((c>>16)*f,(c>>8&255)*f,(c&255)*f)
export const mix=(a,b,t)=>rgb((a>>16)*(1-t)+(b>>16)*t,(a>>8&255)*(1-t)+(b>>8&255)*t,(a&255)*(1-t)+(b&255)*t)
export const stone=0xbcb5a1, cream=0xffefce, timber=0x694334,deep=0x403639,iron=0x35454a,brass=0xde9f4d

// A small neighbourhood on the same surface. Reject depth and material
// breaks so stone, glass and the sky never bleed across the silhouette.
export function streetTexture(art,i,wide){
  const {w,tag,mat,z,color}=art
  const id=tag[i],kind=mat[i],c=color[i]
  const masonry=id>0&&id<=100&&(kind===0||kind===10)
  const foliage=kind===3||kind===8
  const terrain=kind===5||kind===0&&id===0
  if(!masonry&&!(wide&&(foliage||terrain)))return c
  const h=z[i]
  let r=0,g=0,b=0,n=0
  for(let side=0;side<4;side++){
    const j=i+(side===0?-w:side===1?w:side===2?-1:1)
    if(tag[j]!==id||mat[j]!==kind||Math.abs(z[j]-h)>SURFACE_STEP)continue
    if(side>=2&&(j/w|0)!==(i/w|0))continue
    const p=color[j]
    r+=p>>16;g+=p>>8&255;b+=p&255;n++
  }
  if(n<2)return c
  const dr=(c>>16)-r/n,dg=(c>>8&255)-g/n,db=(c&255)-b/n
  const contrast=(dr+2*dg+db)*.25
  if(masonry&&Math.abs(contrast)>7){
    // Lift tile seams, sills and trim, keeping the centre pigment and hue.
    const lift=clamp(Math.round(contrast*.24),-9,9)
    return rgb((c>>16)+lift,(c>>8&255)+lift,(c&255)+lift)
  }
  // Only distant, low-contrast grain needs quieting. Keep isolated flowers,
  // road markings and coloured bricks intact, even at half scale.
  if(!wide||Math.max(Math.abs(dr),Math.abs(dg),Math.abs(db))>34)return c
  const f=foliage?.56:.36
  return rgb((c>>16)-f*dr+.5,(c>>8&255)-f*dg+.5,(c&255)-f*db+.5)
}
// The upper half of the tag range identifies a tree, including its original
// interaction id. This lets the wind follow whole crowns without a second atlas.
export const TREE=0x8000
export const LAMP_GLASS=14
// Blend packed opaque canvas pixels, with an integer weight from 0 to 256.
export function blendPixel(base,c,alpha){
  const other=256-alpha
  const rb=((base&0xff00ff)*other+(c&0xff00ff)*alpha)>>>8&0xff00ff
  const g=((base&0xff00)*other+(c&0xff00)*alpha)>>>8&0xff00
  return 0xff000000|rb|g
}
const L=9
const indoors=[{x:1.3,y:-.12}]
const dot=(x,y,size)=>((x*L+size/2)|0)+size*((y*L+size/2)|0)
// One byte per temporary caster height, including the river bed. The seven
// depth planes together fit within the old pair of Float32 buffers.
const encode=z=>Math.min(255,Math.max(1,Math.round((z+2)*12)))
function shadowAmount(map,p,cut,size){
  return (map[p]>cut)+(map[p+1]>cut)+(map[p+size]>cut)
}
// The quay uses curved courses of warm granite. The mountain road uses
// smaller grey setts. A light footway and a stone gutter frame both streets.
function paving(x,y,speck){
  const dx=x-hill.x,dy=y-quay.y,u=Math.abs(dx),v=Math.abs(dy)
  const cross=u<hill.half&&v<quay.half
  const along=v<quay.half&&(!cross||u>v)
  const s=along?x:y,t=along?dy:dx
  const rim=Math.max(quay.half-v,hill.half-u)
  const inner=Math.max(quay.half-1.10-v,hill.half-.83-u)
  const fleck=(speck-.5)*.065
  // Bronze-framed stone compass at the meeting of the two axes.
  if(cross&&u<1.8&&v<1.8){
    const radius=Math.sqrt(dx*dx+dy*dy)
    if(radius<1.78){
      const axis=Math.max(u,v),off=Math.min(u,v)
      const mark=axis+off*2.83<1.36||.707*(axis+off)+2.3*(axis-off)<1.02
      const c=radius>1.64||radius<1.43&&radius>1.31?0x736350:
        radius>1.43||radius<.22?0xdca955:mark?(dx*dy>0?0x466766:0x315759):0xf3e0b9
      return tint(c,1+fleck)
    }
  }
  const block=Math.floor(s/.78)
  if(rim<.105)return 0x937d65
  if(inner<-.29){
    const n=hash(block,Math.floor(t*2))
    return tint(0xead5b3,.97+fleck+(n-.5)*.078-(s/.78-block<.06?.13:0))
  }
  if(inner<-.165)return tint(0xffebc9,.97+fleck)
  if(inner<.1)return tint(0x736957,1+fleck+(block%2?.11:0))
  if(inner<.25)return tint(0xc8aa78,.99+fleck)
  const f=along?s/.32+1.16*Math.cos(t*1.38):s/.36
  const i=Math.floor(f),g=t/(along?.44:.39)+(i&1)*.5,j=Math.floor(g)
  const light=(hash(i,j)-.5)*.13+fleck
  const joint=f-i<.10||g-j<.095
  return tint(along?0xbcb1a0:0xa6aaa2,1+light-(joint?.111:0))
}

export class Art{
  constructor(w=1440,h=840,oy=468,seed=94,outdoors=w>1000) {
    this.w=w;this.h=h;this.ox=w/2;this.oy=oy;this.r=random(seed)
    const n=w*h
    this.z=new Float32Array(n).fill(-99)
    // An indoor floor and its longest projected shadow fit in ±14 metres.
    this.shadowSize=w>1000?worldShadowSize:256
    this.rays=outdoors?sunTrack:indoors
    this.maps=this.rays.map(()=>new Uint8Array(this.shadowSize**2))
    this.centres=new Int32Array(this.maps.length)
    if(outdoors)this.sun=new Uint16Array(n)
    this.chimneys=[]
    this.windows=[]
    // Only allocate rows that receive an actual reflection.
    this.mirror=[]
    this.folded=new Map()
    this.color=new Uint32Array(n)
    this.tag=new Uint16Array(n)
    this.targets=[]
    this.mat=new Uint8Array(n)
    this.id=0;this.fx=0;this.lights=[]
  }
  // A second vertical projection captures even furniture hidden from the
  // camera. Keep its height plane separate from the baked ambient shade.
  captureFloor(){
    this.rays=[...this.rays,{x:0,y:0}]
    this.maps.push(new Uint8Array(this.shadowSize**2))
    this.centres=new Int32Array(this.maps.length)
    this.bulbs=[]
  }
  retainFloor(){
    const size=this.shadowSize,map=this.maps.pop()
    this.rays.pop()
    this.obstacle=(x,y)=>map[dot(x,y,size)]/12-2
  }
  pick(a){return a[Math.floor(this.r()*a.length)]}
  at(x,y,z=0){return [this.ox+(x-y)*X,this.oy+(x+y)*Y-z*Z]}
  world(u,v,z=0){
    const d=(u-this.ox)/X,s=(v-this.oy+z*Z)/Y
    return {x:(s+d)*.5,y:(s-d)*.5}
  }
  // The ground layer behind the facades is kept at the same projection.
  // Removing a roof reveals the actual street behind it, even when two roofs overlap.
  keepStreet(){
    // Only the parts hidden by buildings need a second layer.
    this.behind=new Array(Math.ceil(this.z.length/128))
  }
  // Keep the top surface of each selectable prop where it loses a depth
  // test, regardless of draw order. Visible pixels already live in tag.
  record(id,i,z,c,hidden){
    if(id>=TREE)id=this.crowns[id-TREE].tag
    if(!id||id>=1000&&id<2000)return
    const a=this.targets[id]??={left:this.w,right:0,top:this.h,bottom:0,covered:new Map()}
    const y=Math.floor(i/this.w),x=i-y*this.w
    a.left=Math.min(a.left,x);a.right=Math.max(a.right,x+1)
    a.top=Math.min(a.top,y);a.bottom=Math.max(a.bottom,y+1)
    if(hidden){
      const old=a.covered.get(i)
      if(!old||z>=old.z-.0008)a.covered.set(i,{z,c})
    }
  }
  overlap(i,id,z,c,hidden){
    const previous=this.tag[i]
    if(id===previous)return
    if(id)this.record(id,i,z,c,hidden)
    if(previous&&!hidden)this.record(previous,i,this.z[i],this.color[i],true)
  }
  coveredAt(x,y){
    const i=x+y*this.w
    let id=0,z=-99
    for(let n=1;n<this.targets.length;n++){
      const a=this.targets[n]
      if(!a||x<a.left||x>=a.right||y<a.top||y>=a.bottom)continue
      const pixel=a.covered.get(i)
      if(pixel&&pixel.z>z){id=n;z=pixel.z}
    }
    return id
  }
  put(i,z,c,fx=this.fx){
    const hidden=z<this.z[i]-.0008
    this.overlap(i,this.id,z,c,hidden)
    if(hidden)return
    if(this.behind&&(this.tag[i]===0||this.tag[i]>=101)){
      const a=this.behind[i>>7]??={z:new Float32Array(128),color:new Uint32Array(128),tag:new Uint16Array(128),mat:new Uint8Array(128)}
      const j=i&127
      a.z[j]=this.z[i];a.color[j]=tint(this.color[i],.94);a.tag[j]=this.tag[i];a.mat[j]=this.mat[i]
    }
    if((fx===10||fx===11)&&this.mat[i]!==fx)
      this.folded.set(i,{z:this.z[i],c:this.color[i],tag:this.tag[i],mat:this.mat[i]})
    this.z[i]=z;this.color[i]=c;this.tag[i]=this.id;this.mat[i]=fx
  }
  // Interpolate height in both projections. Along either viewing ray the
  // highest surface wins. The tiny tolerance lets us paint a flush decal.
  tri(a,b,c,col,cast=true){
    const size=this.shadowSize
    for(let pass=0;pass<=(cast?this.maps.length:0);pass++){
      const map=this.maps[pass-1],ray=this.rays[pass-1]
      const u=p=>pass?(p[0]+p[2]*ray.x)*L+size/2:this.ox+(p[0]-p[1])*X
      const v=p=>pass?(p[1]+p[2]*ray.y)*L+size/2:this.oy+(p[0]+p[1])*Y-p[2]*Z
      const x0=u(a),y0=v(a),x1=u(b),y1=v(b),x2=u(c),y2=v(c)
      const dx=x1-x0,dy=y1-y0,ex=x2-x0,ey=y2-y0,area=dx*ey-dy*ex
      if(Math.abs(area)<.0001)continue
      const w=pass?size:this.w,h=pass?size:this.h
      const l=Math.max(0,Math.ceil(Math.min(x0,x1,x2)-.5)),r=Math.min(w-1,Math.floor(Math.max(x0,x1,x2)-.5))
      const top=Math.max(0,Math.ceil(Math.min(y0,y1,y2)-.5)),bt=Math.min(h-1,Math.floor(Math.max(y0,y1,y2)-.5))
      const da=ey/area,db=-dy/area
      for(let y=top;y<=bt;y++){
        let f=(l+.5-x0)*da-(y+.5-y0)*ex/area,g=(l+.5-x0)*db+(y+.5-y0)*dx/area
        for(let x=l,i=y*w+l;x<=r;x++,i++,f+=da,g+=db){
          if(f<-.00001||g<-.00001||f+g>1.00001)continue
          const z=a[2]+(b[2]-a[2])*f+(c[2]-a[2])*g
          if(!pass)this.put(i,z,col)
          else {const h=encode(z);if(h>map[i])map[i]=h}
        }
      }
    }
  }
  quad(a,b,c,d,col,cast=true){
    this.tri(a,b,c,col,cast);this.tri(c,d,a,col,cast)
  }
  // Only the visible panes receive light. The cap and ribs keep their material.
  lampGlass(x,y,z,w,d,h,c){
    const fx=this.fx
    this.fx=LAMP_GLASS
    this.box(x,y,z,w,d,h,c)
    this.fx=fx
  }
  box(x,y,z,w,d,h,c){
    const l=x-w/2,r=x+w/2,f=y+d/2,b=y-d/2,t=z+h
    if(h>0){
      this.quad([r,b,z],[r,f,z],[r,f,t],[r,b,t],tint(c,.73))
      this.quad([l,f,z],[r,f,z],[r,f,t],[l,f,t],tint(c,.98))
    }
    this.quad([l,b,t],[r,b,t],[r,f,t],[l,f,t],tint(c,1.14))
  }
  line(a,b,c,width=1,cast=false) {
    const [x,y]=this.at(...a),[u,v]=this.at(...b),steps=Math.ceil(Math.hypot(u-x,v-y))||1
    for(let k=0;k<=steps;k++){
      const t=k/steps,z=a[2]+(b[2]-a[2])*t,px=Math.round(x+(u-x)*t),py=Math.round(y+(v-y)*t)
      const i=px+this.w*py
      if(px<0||py<0||px>=this.w||py>=this.h)continue
      for(let j=0;j<width;j++)this.put(i+j*this.w,z+.018+j/Z,c)
      if(cast){
        const x=a[0]+(b[0]-a[0])*t,y=a[1]+(b[1]-a[1])*t
        this.stamp(x,y,z)
      }
    }
  }
  stamp(x,y,z){
    const h=encode(z)
    for(let j=0;j<this.maps.length;j++){
      const d=this.rays[j],map=this.maps[j],i=dot(x+z*d.x,y+z*d.y,this.shadowSize)
      if(h>map[i])map[i]=h
    }
  }
  bankShadow(i){
    for(const map of this.maps)if(map[i]<24)map[i]=24
  }
  round(x,y,z,r,h,c,n=12,top=r,cap=true){
    for(let j=0;j<n;j++){
      const a=2*Math.PI*j/n,b=2*Math.PI*(j+1)/n
      const p=(t,s,v)=>[x+Math.cos(t)*s,y+Math.sin(t)*s,v]
      const m=p(a,r,z),q=p(b,r,z),u=p(a,top,z+h),v=p(b,top,z+h)
      const f=.85-.16*Math.cos((a+b)*.5)+.13*Math.sin((a+b)*.5)
      if(h)this.quad(m,q,v,u,tint(c,f))
      if(cap)this.tri(u,v,[x,y,z+h],tint(c,1.12))
    }
  }
  // Broken edges and small clusters give foliage a hand-placed pixel texture.
  tuft(x,y,z,r,c,rough=1,aspect=1){
    const [u,v]=this.at(x,y,z),a=r*17,b=a*aspect
    const height=encode(z)
    for(let n=0;n<this.maps.length;n++){
      const d=this.rays[n]
      this.centres[n]=dot(x+z*d.x,y+z*d.y,this.shadowSize)
    }
    for(let j=-Math.ceil(r*L*1.25);j<=r*L*1.25;j++)for(let k=-Math.ceil(r*L*1.3);k<=r*L*1.3;k++){
      if(k*k+j*j<(r*L)**2*(1.05+this.r()*.34)){
        const offset=k+j*this.shadowSize
        for(let n=0;n<this.maps.length;n++){
          const i=this.centres[n]+offset,map=this.maps[n]
          if(height>map[i])map[i]=height
        }
      }
    }
    for(let j=Math.floor(-b-rough*2);j<=b+rough*2;j++)for(let k=Math.floor(-a-rough*2);k<=a+rough*2;k++){
      const p=k/a,q=j/b,d=p*p+q*q
      const lo=Math.floor(u+k),hi=Math.floor(v+j)
      if(lo<0||lo>=this.w||hi<0||hi>=this.h)continue
      const fleck=hash(lo>>1,hi>>1)-.5
      if(d>1+rough*(fleck*.52+(this.r()-.52)*.57))continue
      const l=-.48*p-.56*q+grain(rough*(fleck*.58+(this.r()-.5)*.53))
      const f=l<-.42?.62:l<-.06?.78:l<.33?.95:l<.71?1.11:1.28
      const col=l>.65?mix(tint(c,f),0xffef8b,.27):tint(c,f)
      this.put(hi*this.w+lo,z-j/19+Math.sqrt(Math.max(0,1-d))*.55*r,col,rough>.3?3:this.fx)
    }
  }
  terrain(first=0,end=this.w,origin=0){
    const {w,h,ox,oy}=this
    for(let u=first;u<end;u++){
      let last=-1
      const diff=(u+.5-ox)/X
      const start=Math.max(0,Math.floor(oy+Y*Math.max(-190-diff,-272+diff)))
      const stop=Math.min(h,Math.ceil(oy+Y*Math.min(190-diff,130+diff)))
      for(let v=start;v<stop;v++){
        const sum=(v+.5-oy)/Y,x=(sum+diff)*.5,y=(sum-diff)*.5
        const ax=Math.abs(x)
        if(ax>95||y< -136||y>65)continue
        const north=y< -54?y-mountainFoot(x):32,coast=y>34?y-tide(x):-24
        if(north<0||coast>7.1)continue
        const i=v*w+u-origin,section=2305+2*(v-oy)+u-ox
        const river=Math.max(near[section]-y,y-far[section])
        let c=0
        const speck=hash(u,v)
        // Cobblestones use their own seams and hash, so skip both noise fields.
        let n=ax>61||y>34?terrainTone(x,y):0
        if(ax>61&&coast<=0){
          const side=lip(x,y),rise=2.65+.74*noise(x*.73,y*.68)
          // Ease the quay down at both river mouths. Project the water edge
          // at its real depth and interpolate the exposed slope back up to
          // the grass. This also handles the bank facing away from the sun.
          const rim=Math.min(side,river),upper=rim-rise*ease((ax-61)/7)
          if(upper<0){
            const level=waterLevel(y),offset=level*Z/(2*Y),px=x+offset,py=y+offset
            const inner=lip(px,py),outer=span(px,py)+inner
            const wet=Math.min(inner,bank(px,py))+.47*(n-.49)+.09*(speck-.5)
            const beach=ease((coast+10)*.16)
            if(outer<0)continue
            if(wet<=0){
              const depth=Math.min(-wet,outer),islet=shoal(px,py,inner)
              const gravel=n*.8+speck*.2
              if(islet>.17+gravel*.22){
                const c=islet>.76?0x7d9142:islet>.54?0xa09968:0xc1ae88
                this.put(i,level+.04+islet*.24,tint(c,.81+gravel*.37))
              }else{
                const shallows=depth-3.6*islet+.32*(n-.4)
                const water=shallows<.33?0x86b79e:shallows<.85?0x56a99a:shallows<1.89?0x328f88:0x20767b
                const c=mix(water,0x32bcba,beach*.68)
                this.put(i,level,tint(c,.91+.18*gravel+(gravel>.76?.14:0)),1)
              }
            }else{
              const t=clamp(wet/(wet-upper),0,1)
              const grit=t+.36*(n-.5)+.12*(speck-.5)
              const c=grit<.11?0x70674f:grit<.26?0xb09d76:grit<.39?0xaea368:grit<.64?0x859340:n>.44?0x9cb458:0x7d9b4c
              const sandTone=grit<.17?0xb89168:grit<.44?0xd4b17e:0xefd198
              const albedo=mix(c,sandTone,beach)
              this.put(i,level*(1-t),tint(albedo,.94+n*.12+(x>0?-.055:.036)*(1-t)),t>.6&&beach<.4?8:0)
            }
            last=-1
            continue
          }
        }
        if(river>0){
          if(coast>0){
            const depth=coast
            const water=depth<1?0x79d8c3:depth<2.1?0x36c1bc:depth<4.5?0x1babb5:0x1487a1
            const sea=mix(water,0x2ba6a5,outlet(x,y)*(1-ease(depth/3.6)))
            this.put(i,-.06,tint(sea,.91+n*.17+(speck-.5)*.048),4)
            last=v
            continue
          }
          if(sand(x,y)){
            const tideDepth=-coast
            const sun=n>.6?0xf5ddab:n>.31?0xf0d298:0xeac686
            const base=tideDepth<.38?0xb1926d:tideDepth<1.57?0xd5b17c:tideDepth<2.2?0xe6c38a:sun
            this.put(i,0,tint(base,1.007+grain((speck-.5)*.094-(speck<.02?.13:0))),5)
            last=v
            continue
          }
          const east=eastPark(x,y),park=east||y> -17&&y<11&&inPark(x,y)
          if(park){
            if(!n)n=terrainTone(x,y)
            const rim=(east?koiPool(x,y):pond(x,y))+(speck-.5)*.052
            if(rim<.065){
              const base=rim>-.01?0x9aa679:rim>-.115?0x86c7a1:rim>-.33?0x4bb5a1:rim>-.61?0x318984:0x246f79
              this.put(i,rim<-.01?-.08:.022,tint(base,.84+n*.25+speck*.09),rim<-.01?9:0)
              last=v
              continue
            }
          }
          let mat=0
          const lane=street(x,y),sq=plaza(x,y)
          if(onAvenue(x,y))c=paving(x,y,speck)
          else if(sq||lane<(speck-.6)*.28||river<.34){
            const k=sq?.47:river<.34?.41:.55,f=Math.floor(y/k*1.8),a=x/k+(f%2)*.5
            const m=hash(f,Math.floor(a))
            c=sq?0xe2d8c4:river<.34||lane>-.16?0xb7ae9c:0xe1d4b8
            const seam=a-Math.floor(a)<.065||y/k*1.8-f<.12
            c=tint(c,.99+grain((m-.5)*.14-(seam?.12:0)))
            // A two-course kerb runs along the broad streets. Warm gravel replaces
            // cut stone on the garden loop.
            if(!sq&&lane>-.27&&river>.34)c=tint(lane>-.095?0x9c896c:0xf4ddba,.98+grain((m-.5)*.2))
            if(park)c=tint(lane>-.17?0xb5926b:0xeac88e,.985+grain((speck-.5)*.13-(speck<.057?.15:0)))
            if(sq&&Math.abs(Math.hypot(x-fountain.x,y-fountain.y)-3.18)<.16)c=0xa87957
            if(east){
              const seat=Math.hypot((x-parkShift-52)*.85,y+11)
              if(seat<4.34)c=Math.abs(seat-3.85)<.14||Math.abs(seat-2.72)<.08?0xa65a39:0xf0d4ab
            }
          }else if(garden(x,y)){
            c=tint(0xc59a52,1.095+grain((speck-.5)*.27)-.35*(Math.sin(x*9)>.55))
          }else{
            mat=8
            if(!n)n=terrainTone(x,y)
            const f=n+grain((speck-.5)*.22)
            c=f<.24?0x668445:f<.36?0x829b4a:f<.47?0x95ac52:f<.57?0x9eb557:f<.7?0xb3c461:0xc1cc71
            if(speck<.065)c=tint(c,1-grain(.18))
            if(north<7)c=mix(c,n>.52?0x708e43:0x526f3c,.72*ease(1-north/7))
          }
          this.put(i,0,c,mat);last=v
          if(river<.25){
            if(this.bankShade)this.bankShade.push(dot(x,y,worldShadowSize))
            else this.bankShadow(dot(x,y,this.shadowSize))
          }
        }else if(last>0&&v-last<Z*1.15){
          const l=v-last
          c=l>14?0x57615c:l<3?0x6f695b:0xaa9f88
          this.put(i,-l/Z,tint(c,.79+.24*hash((u/5|0)+(l>>2),l>>2)))
        }
        if(this.z[i]>=-1.15)continue
        const wx=x-1.15*Z/(2*Y),wy=y-1.15*Z/(2*Y)
        const b=Math.max(wetNear[section]-wy,wy-wetFar[section])
        if(b<.02){
          const r=noise(u*.12,v*.43)*.5+noise(wx,wy)*.32+speck*.18
          c=b>-.32?0x92cfb9:b>-.89?0x4caaa0:b>-1.6?0x268d8b:0x1d757b
          if(r>.79)c=mix(c,0xb7ebe1,.23)
          this.put(i,-1.15,tint(c,.87+r*.26),1)

        }
      }
    }
  }
  finish(first=0,end=this.z.length){
    const {z,w,color,maps,rays,mat,shadowSize}=this
    let {x0=w,x1=0,y0=this.h,y1=0}=this.bounds||{}
    const offsets=[1,-1,w,-w,3,-3,3*w,-3*w]
    for(let i=first;i<end;i++)if(z[i]>-90){
      const v=i/w|0,u=i-v*w,h=z[i]
      const d=(u+.5-this.ox)/X,s=(v+.5-this.oy+h*Z)/Y,x=(s+d)*.5,y=(s-d)*.5
      x0=Math.min(x0,u);x1=Math.max(x1,u);y0=Math.min(y0,v);y1=Math.max(y1,v)
      const cut=encode(h+(mat[i]===3?.36:.14))
      let stamp=0
      for(let n=0;n<maps.length;n++){
        const ray=rays[n],p=dot(x+h*ray.x,y+h*ray.y,shadowSize)
        stamp|=shadowAmount(maps[n],p,cut,shadowSize)<<(2*n)
      }
      if(this.sun)this.sun[i]=stamp
      const shade=(this.sun?stamp>>6&3:stamp)*4/3
      let c=color[i]
      let ao=0
      for(const k of offsets){const d=z[i+k]-h;if(d>.18&&d<2.6)ao+=.026}
      if(ao)c=tint(c,1-ao*(h>.12?1.05:.78))
      // Moist crevices on the quay, stone bridge and shaded foundations.
      if(this.sun&&mat[i]===0&&h<.62&&h> -1.24){
        const masonry=this.tag[i]===402||this.tag[i]>0&&this.tag[i]<=100||h<0
        const nearWater=y>8&&y<30&&Math.abs(bank(x,y))<1
        if((masonry||nearWater)&&(h<0||ao||shade>1||nearWater)){
          const f=noise(x*1.65,y*1.41+h*4)+hash(u>>1,v>>1)*.36-Math.max(h,0)*.68
          if(f>.63)c=mix(c,f>.94?0x668143:0x465e42,Math.min(.8,(f-.63)*2.1))
        }
      }
      if(!this.sun&&shade>0)c=mix(c,mix(tint(c,.61),0x394364,.26),shade*(mat[i]===3?.57:1)/4)
      color[i]=c
      if(this.sun&&h>0&&h<11&&mat[i]!==1&&mat[i]!==9){
        const river=y>2&&y<30,pond=!river&&(x< -39||x>53)&&y> -25&&y<1
        if(river||pond){
          // Reflect a surface of height h through the water plane. A source
          // outside the viewport still reaches the same point while panning.
          const dest=i+Math.round(2*Z*(h+(river?1.15:.08)))*w
          if(mat[dest]===(river?1:9)){
            const value=tint(c,.96-.035*shade)
            for(let k=dest;k<=dest+2*w;k+=w){
              const row=this.mirror[k>>8]??=new Uint32Array(256)
              row[k&255]=value
            }
          }
        }
      }
    }
    this.bounds={x0,y0,x1,y1}
    // Animated overlays may still draw triangles after the atlas is baked.
    if(end===z.length)this.maps=[]
    return this
  }
}
