import {yardArt} from './yard-art.js'
import {newStock} from './yard-kit.js'
import {combineSun} from './solar.js'
import {Art,cream,timber,stone,iron,deep,tint} from './raster.js'
import {roof} from './architecture.js'
import {turnArt} from './placement.js'
import {site,sites,ridgeTag} from './highland.js'

// Permanent additions use the town's tile courses, the same sun angles and actual
// world depth. A small local stamp avoids rebuilding the town after a purchase.
const spruce=0x315d52,ochre=0xe0a044,red=0xab4736,glaze=0x5e9d9f
const bloom=(a,x,y,z,j)=>{
  a.tuft(x,y,z,.18,0x537e3f,.5)
  a.tuft(x-.035,y+.055,z+.115,.113,[0xf24a41,cream,0xf59798,0xffbb3f][j%4],.36)
}
export function gallery(a,b){
  const {x,y,w,d,h}=b,z=2.8,f=y+d/2
  const wood=0x723e2f
  if(h>z)a.box(x,f+.46,z-.13,w-.36,1.04,.23,wood)
  for(const s of [-1,1]){
    a.box(x+s*(w/2-.35),f+.81,.02,.19,.19,h-.18,wood)
    a.box(x+s*(w/2-.35),f+.81,0,.39,.39,.42,stone)
    a.line([x+s*(w/2-.35),f+.81,z-.94],[x+s*(w/2-1.26),f+.81,z-.15],wood,3)
    a.lampGlass(x+s*1.08,f+.21,1.8,.2,.29,.48,0xffc965)
    for(const j of [1.75,2.27])a.box(x+s*1.08,f+.21,j,.33,.38,.085,iron)
  }
  if(h>z){
    for(let j=-11;j<=11;j++){
      a.box(x+j*.33,f+.94,z,.14,.115,.8,timber)
      a.box(x+j*.33,f+.94,z+.26,.21,.14,.28,wood)
    }
    a.box(x,f+.94,z+.78,w-.39,.16,.1,0xc68a59)
    for(const j of [-1,0,1]){
      a.box(x+j*2.34,f+1.08,z+.48,1.66,.35,.29,red)
      a.box(x+j*2.34,f+1.08,z+.72,1.78,.41,.065,0xf2cb93)
      for(let n=0;n<10;n++)bloom(a,x+j*2.34-.74+n*.17,f+1.18,z+.86+a.r()*.14,n)
    }
  }
  for(let n=-5;n<=5;n++)a.box(x+n*.77,f+.3,h-.31,.14,.89,.16,wood)
  a.box(x,f+.62,h-.34,w+.31,.14,.13,wood)
  a.line([x-4.3,f+.58,h-.09],[x,f+.58,h+2.08],cream,2)
  a.line([x+4.3,f+.58,h-.09],[x,f+.58,h+2.08],cream,2)
  a.round(x,f+.62,h+.7,.45,.12,wood,8)
}
function alpineBarn(a,hen){
  const w=hen?3.36:3.85,h=hen?2.12:2.47,f=1.39,c=hen?0xb95137:0xd49752
  a.box(0,0,.1,w,2*f,h,cream)
  for(let j=0;j<12;j++){
    a.box((j-5.5)*w/12,f,.17,w/12-.014,.05,h,tint(c,.91+.18*a.r()))
    a.box(w/2,(j-5.5)*f/6,.17,.05,f/6-.014,h,tint(c,.91+.18*a.r()))
  }
  a.box(0,0,0,w+.17,2*f+.17,.41,stone)
  for(const j of [-1,1]){
    a.box(j*(w/2-.08),f,.21,.14,.17,h,cream)
    a.box(w/2,j*(f-.08),.21,.17,.14,h,cream)
    a.box(w/2+.05,j*.62,.85,.09,.91,.99,timber)
    a.box(w/2+.12,j*.62,.94,.08,.73,.8,0x41545e)
    a.box(w/2+.18,j*.62,.94,.06,.08,.81,cream)
    a.box(w/2+.18,j*.62,1.38,.06,.82,.078,cream)
    a.box(w/2+.22,j*.62,.72,.31,1,.21,red)
    for(let n=0;n<5;n++)bloom(a,w/2+.27,j*.62+.16*(n-2),1,n)
  }
  a.box(0,f+.08,.18,1.61,.14,h-.34,cream)
  a.box(0,f+.19,.13,1.36,.11,h-.46,deep)
  if(hen){
    for(let i=0;i<6;i++)a.box(0,f+.27+i*.175,.46-i*.08,.91,.21,.123,i%2?0xcf9456:0xb27749)
  }else{
    for(let j=-1;j<=1;j++)a.box(j*.38,f+.29,.1,.12,.12,1,0xd19765)
    for(const z of [.38,.84])a.box(0,f+.31,z,1.45,.11,.13,0xe7b776)
  }
  roof(a,0,0,h+.18,w+.76,2*f+.89,1.48,hen?spruce:red,true)
  a.box(0,f+.31,h+.37,.67,.28,.64,timber)
  a.box(0,f+.48,h+.46,.43,.12,.47,0x273637)
  a.box(0,f+.55,h+.43,.056,.055,.53,cream)
  a.box(0,f+.55,h+.69,.45,.05,.066,cream)
  a.box(0,0,h+1.64,.64,.59,.53,0xf1dfb2)
  a.box(0,.3,h+1.73,.36,.08,.28,deep)
  roof(a,0,0,h+2.19,.93,.91,.46,0x526967,true)
  a.box(0,0,h+2.53,.067,.067,.55,timber)
  a.tri([0,0,h+3.12],[0,0,h+2.76],[.66,0,h+3],ochre)
}
function winterGarden(a){
  a.box(0,0,0,4.07,3.1,.52,stone)
  a.box(0,0,.52,4,3,1.78,spruce)
  for(let n=0;n<6;n++)for(let j=0;j<2;j++){
    const x=(n-2.5)*.65,y=(n-2.5)*.49,z=.6+j*.86
    a.box(x,1.52,z,.58,.06,.77,j?glaze:0x487a78)
    a.box(2.03,y,z,.06,.41,.77,j?0x7bb6ac:0x4d8880)
    a.line([x-.22,1.57,z+.21],[x+.14,1.57,z+.65],0x94c4bc)
    if(n%2)a.line([2.08,y-.11,z+.26],[2.08,y+.12,z+.65],0xb5dbcc)
  }
  a.box(0,1.61,.09,1.31,.13,2.22,cream)
  a.box(0,1.71,.13,1.16,.1,2.13,spruce)
  for(const j of [-1,1]){
    a.box(j*.276,1.78,.81,.426,.08,1.31,glaze)
    a.box(j*.1,1.85,.96,.05,.06,.17,ochre)
    a.tri([-2,j*1.5,2.29],[2,j*1.5,2.29],[0,j*1.5,3.6],0x79afb0)
    for(let i=0;i<5;i++){
      const edge=k=>[j*2.24,-1.75+k*.7,2.26],ridge=k=>[0,-1.75+k*.7,3.71]
      a.quad(edge(i),edge(i+1),ridge(i+1),ridge(i),i%2?0x83c2c1:0xa1d2c3)
      for(let k=i;k<=i+1;k++)a.line(edge(k),ridge(k),spruce,2)
    }
    a.box(j*2.16,0,2.24,.2,3.6,.12,spruce)
    a.line([0,1.76,3.72],[j*2.26,1.76,2.27],cream,2)
    a.box(j*1.26,1.67,.39,.96,.37,.38,0xae5936)
    for(let i=0;i<5;i++)bloom(a,j*1.26+(i-2)*.16,1.75,.84,i)
  }
  a.box(0,0,3.67,.19,3.77,.14,spruce)
}
function smallProject(a,id){
  if(id==='hive'){
    for(let i=0;i<6;i++)a.box(0,0,.17+i*.24,1.51,1.38,.214,i%2?0xedb148:0xe08c37)
    a.box(0,.71,.54,.46,.12,.188,deep)
    a.box(0,.79,.42,.82,.35,.11,cream)
    roof(a,0,0,1.74,1.89,1.93,.65,spruce,true)
  }else if(id==='press'){
    for(const j of [-1,1]){
      a.box(j*.97,0,0,.21,1.41,.76,timber)
      a.round(j*.58,0,.85,.51,1.27,0xb8753a,12)
      for(const h of [.92,1.57,2.01])a.round(j*.58,0,h,.55,.088,iron,12)
      a.box(j*.58,0,2.13,.48,.31,.22,timber)
      a.box(j*.58,.61,1.3,.15,.23,.13,ochre)
    }
    a.box(0,0,.75,2.7,1.63,.17,0xc18b5a)
    a.box(0,-.61,.7,.23,.21,2.04,timber)
    a.box(0,-.2,2.53,2.02,.21,.22,timber)
  }else{
    a.round(0,0,0,.29,2.56,timber,8,.13)
    for(let i=0;i<12;i++){
      const u=Math.sin(i*2.4),v=Math.cos(i*2.4),z=2.76+.67*Math.sin(i*3.6)
      a.line([0,0,1.37],[u,v,z],timber,3)
      a.tuft(u,v,z,.99,i%3?0x578439:0x89a63b,.75)
    }
  }
}
export const projectsOnMap=['coop','fold','glass','orchard','hive','press']
export function paintFacility(model,kind,tier=1){
  if(kind==='glass')winterGarden(model)
  else if(kind==='coop'||kind==='fold')alpineBarn(model,kind==='coop')
  else if(!newStock[kind])smallProject(model,kind)
  if(tier>1||newStock[kind])yardArt(model,kind,tier)
}
export function raiseBuildings(art,f){
  let added=false
  art.additions??=new Set()
  for(const id of [...projectsOnMap,...Object.keys(f.yard).filter(id=>site[id]?.extra)]){
    if(!f.built[id]||art.additions.has(id))continue
    const o=site[id],a=new Art(244,180,110,100+sites.indexOf(o),true)
    if(o.removed)continue
    const model=turnArt(a,o)
    a.id=ridgeTag+sites.indexOf(o)
    // The empty ground at z=0 receives every outdoor sun angle.
    a.z.fill(0)
    paintFacility(model,o.kind,o.tier)
    a.finish()
    const [x,y]=art.at(o.x,o.y)
    for(let v=0;v<a.h;v++)for(let u=0;u<a.w;u++){
      const i=v*a.w+u,j=(Math.round(y)-a.oy+v)*art.w+Math.round(x)-a.ox+u
      if(a.tag[i])art.overlap(j,a.tag[i],a.z[i],a.color[i],a.z[i]<art.z[j])
      if(a.tag[i]&&a.z[i]>=art.z[j]){
        for(const k of ['z','tag','mat','sun','color'])art[k][j]=a[k][i]
      }else if(a.sun[i]&&art.z[j]<.17){
        const other=art.sun[j]
        art.sun[j]=combineSun(other,a.sun[i])
      }
    }
    art.additions.add(id);added=true
  }
  return added
}
