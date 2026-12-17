import {shopSign} from './shop-signs.js'
import {styleFor,styles} from './interiors.js'
import {grain,tint,mix,cream,stone,iron,brass,timber,deep} from './raster.js'
import {hash,noise} from './world.js'

const glass=0x364952,red=0xbf4e32,green=0x376454
// Paint flush details on the two visible faces before installing windows.
// They inherit the wall's depth, object ID and sun mask. Sampling by course
// keeps masonry fixed when the camera moves, without advancing the town RNG.
function masonry(A,b,wood){
  const {x,y,w,d,h,wall,i}=b
  for(const side of [false,true]){
    const span=side?d:w,light=side?.73:.98
    const plaster=tint(wall,light),cool=mix(plaster,0x473c56,.32)
    const face=(u,a,v,t,c,out=0)=>{
      const at=(s,z)=>side?[x+w/2+out,y-d/2+s,z]:[x-w/2+s,y+d/2+out,z]
      A.quad(at(u,a),at(v,a),at(v,t),at(u,t),c,false)
    }
    // A cool lip under the eaves and a narrow band of reflected light.
    face(0,h-.39,span,h-.13,mix(plaster,cool,.43))
    face(0,h-.15,span,h,cool)
    face(0,.53,span,.63,tint(plaster,1.08))
    for(let j=0;j<2;j++){
      const z=.02+j*.26
      for(let u=(j?-.39:0);u<span;u+=.84){
        const stone=tint(b.id==='clinic'?0xb6bec7:0xb5a894,light*(.87+.25*hash(i*31+u,j+side)))
        face(Math.max(0,u),z,Math.min(u+.84,span),z+.26,tint(stone,.75),.055)
        if(u+.76>0&&u<span-.06)
          face(Math.max(0,u+.055),z+.055,Math.min(u+.84,span),z+.26,stone,.055)
      }
    }
    // Small groups of exposed bricks, with alternating corner stones.
    for(let row=0;row<Math.floor((h-.99)/.39);row++){
      const z=.68+row*.39
      if(!wood){
        const width=row%2===Number(side)?.63:.39
        face(span-width,z,span,z+.32,mix(plaster,0xffedcf,side?.13:.34))
        face(span-width,z,span,z+.066,cool)
      }
      const seed=hash(i+Number(side)*71,row)
      if(seed>.47)continue
      const u=.38+(span-2.14)*hash(row+4,i*17)
      face(u,z,u+.62,z+.16,mix(plaster,cool,.53))
      face(u+.38,z+.2,u+1.01,z+.34,tint(plaster,1.08))
    }
  }
}
// A low-frequency stain crosses tile seams. The finer chips are anchored to
// the roof, not the camera or the shared town decoration random stream.
function weathered(tile,x,y,wear){
  const damp=noise(x*.36,y*.44)*.78+wear*.22
  if(damp>.66)return mix(tile,0x536336,Math.min(.54,(damp-.66)*2.15))
  if(damp<.33)return mix(tile,0xf2c089,Math.min(.38,(.33-damp)*1.36))
  return tile
}
export function roof(A,x,y,z,w,d,rise,c,turned=false,hip=0){
  if(turned)[d,w]=[w,d]
  const pos=(u,v,h)=>turned?[x+v,y+u,z+h]:[x+u,y+v,z+h]
  const W=w/2,D=d/2
  A.box(x,y,z-.16,turned?d:w,turned?w:d,.16,deep)
  for(const s of [-1,1]){
    const rows=Math.ceil(D/.3)
    for(let j=0;j<rows;j++){
      const a=j/rows,b=(j+1)/rows
      const p=(u,f)=>pos(u*(W-hip*(1-f)),D*s*f,rise*(1-f))
      const cols=Math.ceil(w/.44)
      const tile=mix(c,c>>16>(c>>8&255)*1.45?0xcd8761:0x387678,.23)
      const col=tint(tile,(turned?.91:1.11)*((j%2?.966:1.018)+grain((A.r()-.5)*.16)))
      const offset=(j%2)*.5
      for(let i=0;i<cols+offset;i++){
        const u=Math.max(-1,2*(i-offset)/cols-1),v=Math.min(1,2*(i+1-offset)/cols-1)
        const wear=hash(i+x,j+y)
        const slate=weathered(tint(col,.935+wear*.13),i+x*9,j*s+y*7,wear)
        A.quad(p(u,a),p(v,a),p(v,b),p(u,b),slate)
        if(wear>.81||wear<.09){
          const t=a+(b-a)*(.29+.41*hash(i+y,j-x))
          const chip=wear>.81?mix(slate,0xffdeb0,.32):tint(slate,.7)
          A.line(p(u+(v-u)*.16,t),p(u+(v-u)*.53,t),chip)
        }
        if(wear>.68)A.line(p(u,b),p(v,b),mix(slate,0xffdfaa,.21))
        if(wear<.16)A.line(p(u,a),p(u,b),tint(slate,.81))
      }
      if(j%2||j===rows-1)A.line(p(-1,b),p(1,b),tint(col,.83))
    }
    if(hip){
      const ridge=(k,t)=>pos((W-hip*(1-t))*s,D*t*k,rise*(1-t))
      for(let j=0;j<rows;j++){
        const a=j/rows,b=(j+1)/rows
        const shade=tint(c,(turned?1.16:.72)*(j%2?.95:1.04))
        const parts=Math.max(1,Math.ceil(2*D*b/.51))
        for(let i=0;i<parts;i++){
          const l=2*i/parts-1,r=2*(i+1)/parts-1
          const patch=weathered(shade,x*9+s*j,y*7+i-parts*.5,hash(x+i,y+j))
          A.quad(ridge(l,a),ridge(l,b),ridge(r,b),ridge(r,a),patch)
        }
        if(j%2)A.line(ridge(-1,b),ridge(1,b),tint(shade,.81))
      }
      for(const i of [-1,1])A.line(pos(W*s,D*i,0),pos((W-hip)*s,0,rise),tint(c,1.32),2)
    }else{
      const u=W*s
      A.tri(pos(u,-D,0),pos(u,D,0),pos(u,0,rise),turned?0xe2c49c:0xbaa283)
      for(const s2 of [-1,1])A.line(pos(u,D*s2,0),pos(u,0,rise),tint(timber,.86),3,true)
      A.line(pos(u,0,0),pos(u,0,rise),timber,2)
      A.line(pos(u,-D,0),pos(u,D,0),timber,2)
      if(rise>1.25){
        const p=pos(u+s*.025,0,rise*.36)
        A.box(...p,turned?.58:.1,turned?.1:.58,.49,deep)
        A.line(pos(u,-.35,rise*.36+.58),pos(u,.35,rise*.36+.58),timber,2)
      }
    }
  }
  A.box(x,y,z+rise-.04,turned?.24:w-hip*2,turned?d-hip*2:.24,.15,tint(c,1.18))
}
function frame(A,x,y,z,w,h,c,side=false,shutter=true){
  const panel=(u,s,b,width,d,h,t)=>side?A.box(x+s,y+u,z+b,d,width,h,t):A.box(x+u,y+s,z+b,width,d,h,t)
  panel(0,.035,0,w+.22,.1,h+.18,timber)
  const id=A.id,level=Math.min(2,Math.floor(z/2.6)),seed=hash(x*43+y*51,z*53)
  A.windows.push({id,x:x+(side?.1:0),y:y+(side?0:.1),z:z+.09+h*.5,w,h,side,level,seed})
  // The joinery repeats across a storey. Curtains, sky reflections and
  // shutter paint vary inside each opening, leaving the sill line intact.
  const style=hash(id*31,level+5),cloth=hash(id,level+53)
  const fabric=cloth<.34?0xf8dfae:cloth<.67?0xd88363:0x83b2ac
  const split=style<.33?.56:.68,panes=w>1.6?3:style>.73?3:2
  A.fx=2
  panel(0,.09,.09,w,.04,h,mix(glass,0x71a9bb,.13+seed*.42))
  panel(0,.119,h*split,w,.018,h*(1-split)+.08,mix(0x41687d,0xafd4ce,.15+.45*seed))
  A.fx=0
  if(seed<.29){
    const drop=h*(seed<.14?.36:.22)
    panel(0,.13,h+.09-drop,w,.024,drop,fabric)
    panel(0,.148,h+.09-drop,w,.018,.055,tint(fabric,.73))
  }else if(seed<.74){
    for(const k of [-1,1]){
      panel(k*w*.41,.13,.09,w*.18,.024,h,fabric)
      panel(k*w*.355,.146,.09,w*.045,.018,h,tint(fabric,.72))
    }
  }
  // Keep both rails at least one atlas pixel wide on either facade.
  for(let i=1;i<panes;i++)panel(w*(i/panes-.5),.157,.09,.087,.06,h,cream)
  panel(0,.16,h*split,w,.06,.078,cream)
  panel(0,.08,-.09,w+.37,.39,.13,0xdabe9d)
  panel(0,.08,h+.13,w+.29,.22,.1,0xdabe9d)
  if(shutter)for(const k of [-1,1]){
    const paint=tint(c,.91+seed*.25)
    panel((w/2+.23)*k,.086,.03,.31,.115,h+.07,paint)
    for(let j=0;j<3;j++)panel((w/2+.23)*k,.151,.2+j*.38,.29,.03,.055,tint(paint,.62))
  }
  if(!side&&A.r()<.4){
    panel(0,.21,-.12,w+.12,.29,.3,0xaa5b3b)
    for(let i=0;i<7;i++)A.tuft(x+w*(i/6-.5),y+.28,z+.24+A.r()*.12,.125,A.pick([green,green,red,0xe75665,cream]),.48)
  }
}
export function awning(A,x,y,z,w,c,d=1.1){
  for(let i=0,n=Math.ceil(w/.38);i<n;i++){
    const l=x-w/2+i*w/n,r=l+w/n,col=i%2?0xffedc6:c
    A.quad([l,y,z],[r,y,z],[r,y+d,z-.49],[l,y+d,z-.49],tint(col,1.08))
    A.box((l+r)*.5,y+d,z-.76,w/n,.07,.28,tint(col,.93))
  }
  for(const k of [-1,1])A.line([x+w*.49*k,y,z-1],[x+w*.49*k,y+d,z-.54],iron,2)
}
export function chimney(A,x,y,z,c=0xa5614a){
  A.chimneys.push({x,y,z:z+2.46,id:A.id})
  A.box(x,y,z,.68,.62,2.2,c)
  for(let i=0;i<6;i++)A.box(x,y,z+i*.34,.69,.63,.048,tint(c,.79))
  A.box(x,y,z+2.17,.84,.81,.22,stone);A.box(x,y,z+2.4,.48,.46,.01,deep)

}
function cross(A,x,y,z,size,c){
  A.box(x,y,z,size,.11,size*.3,c);A.box(x,y,z-size*.34,size*.31,.12,size,c)
}
function dial(A,x,y,z){
  for(let i=0;i<44;i++){
    const a=i*.1428
    A.line([x,y,z],[x+.76*Math.cos(a),y,z+.79*Math.sin(a)],cream,2)
    A.line([x+.72*Math.cos(a),y+.03,z+.75*Math.sin(a)],[x+.78*Math.cos(a),y+.03,z+.8*Math.sin(a)],iron,2)
  }
  A.line([x,y+.075,z],[x-.35,y+.075,z+.3],deep,2);A.line([x,y+.075,z],[x+.21,y+.075,z+.52],deep,2)
}
function clocktower(A,x,y,z){
  A.box(x,y,z,2.65,2.65,5,0xf5e5c6)
  for(const h of [.35,2.22,4.65])A.box(x,y,z+h,2.95,2.95,.2,timber)
  dial(A,x,y+1.4,z+3.46)
  for(const k of [-1,1]){
    frame(A,x+k*.54,y+1.34,z+.72,.55,1.02,green,false,false)
    frame(A,x+1.34,y+k*.54,z+2.8,.51,1.21,green,true,false)
  }
  A.round(x,y,z+5,2.57,2.7,0x47716e,4,.52)
  A.round(x,y,z+7.7,.59,.53,0x383e3b,8)
  A.round(x,y,z+8.23,.85,1.5,0x4b787a,8,.02)
  A.box(x,y,z+9.7,.11,.11,1.22,iron);A.tuft(x,y,z+10.89,.14,brass,0)
  A.quad([x,y,z+10.88],[x-1.63,y,z+10.71],[x-1.36,y,z+10.08],[x,y,z+10.18],red)
}
function lighthouse(A,b){
  const {x,y}=b
  let r=2
  for(let j=0;j<5;j++){
    A.round(x,y,j*1.65,r,1.65,j===1||j===3?0xc45038:0xf6e6c8,12,r-.155)
    A.box(x,y+r-.05,j*1.65+.49,.46,.1,.72,iron);r-=.155
  }
  A.round(x,y,8.25,1.7,.35,deep)
  A.fx=2;A.round(x,y,8.6,1.05,1.85,0xf8c96b,10);A.fx=0
  for(let j=0;j<12;j++){
    const a=j*Math.PI/6
    A.box(x+Math.cos(a)*1.48,y+Math.sin(a)*1.48,8.6,.08,.08,.8,iron)
    A.box(x+Math.cos(a)*1.05,y+Math.sin(a)*1.05,8.6,.095,.095,1.85,iron)
  }
  A.round(x,y,9.32,1.55,.08,iron,12,1.55,false)
  A.round(x,y,10.45,1.42,1.34,red,12,.14);A.round(x,y,11.76,.1,.75,brass,6)
  A.lights.push(A.at(x,y,9.61))
}
// Exterior details sit on the existing sill, lintel and plaster planes.
// Their colours repeat the fabrics and joinery inside the building.
function trimHouse(A,b,p,z){
  const {x,y,w,d}=b,f=y+d/2,r=x+w/2
  if(b.id==='clinic'){
    // A shallow steel canopy and white fascia leave the cross visible above.
    A.box(x,f+.49,2.41,3.52,1.14,.14,0x788998)
    A.box(x,f+.49,2.55,3.6,1.16,.13,0xf6fbff)
    for(const k of [-1,1]){
      A.box(x+k*.87,f+.14,.1,.19,.34,2.34,0xd9e1e5)
      A.line([x+k*1.42,f+.07,3.1],[x+k*1.42,f+.93,2.67],0x8e9ca9,2)
    }
  }else if(p===styles.chalet||p===styles.atelier){
    const sill=p===styles.chalet?cream:p.wood
    A.box(x,f+.14,z-.19,w+.19,.18,.18,p.wood)
    A.box(r+.08,y,z-.19,.19,d,.18,p.wood)
    for(const sign of [-1,1]){
      const u=x+sign*(w/2-.25)
      A.line([u,f+.2,z-1.12],[u-sign*.85,f+.2,z-.21],p.wood,3)
      A.line([r+.2,y+sign*.8,z-.24],[r+.2,y,z-1.19],p.wood,3)
      A.box(u,f+.19,z-.34,.26,.22,.29,sill)
    }
  }else if(p===styles.garden||p===styles.pastry){
    for(const sign of [-1,1]){
      const v=y+sign*d*.22
      A.box(r+.19,v,.49,.36,1.6,.24,p.trim)
      for(let j=-3;j<=3;j++){
        const h=.77+.12*hash(b.i+j,sign)
        A.round(r+.31,v+j*.21,h-.074,.15,.21,green,6)
        A.round(r+.32,v+j*.21,h+.08,.105,.14,j%2?p.accent:p.cloth,6,.075)
      }
    }
    A.box(x,f+.08,z-.17,w+.12,.17,.15,p.trim)
    for(let j=-3;j<=3;j++)A.box(x+j*w*.135,f+.13,z-.36,.17,.24,.21,p.trim)
  }else if(p===styles.lake||p===styles.spa){
    for(const h of [.36,.58])A.box(r+.05,y,h,.18,d,.12,p.trim)
    for(const j of [-1,1]){
      A.box(x+j*(w*.5-.16),f+.105,.57,.32,.17,1.75,cream)
      for(const h of [.67,2.13])A.box(x+j*(w*.5-.16),f+.21,h,.33,.11,.13,p.trim)
    }
  }else{
    A.box(r+.12,y,z-.21,.28,d,.21,p.trim)
    for(let j=-4;j<=4;j++)A.box(r+.2,y+d*j/10,z-.32,.15,.14,.22,brass)
    if(b.id!=='hall')for(const k of [-1,1]){
      A.box(x+k*1.01,f+.16,0,.28,.31,2.4,p.wood)
      A.box(x+k*1.01,f+.16,2.16,.37,.38,.16,brass)
    }
  }
}
export function house(A,b){
  A.id=1+b.i
  const p=styleFor(b.id)
  const {x,y,w,d,h,id,wall,roof:c}=b,f=y+d/2,l=x-w/2,r=x+w/2
  if(id==='beacon'){
    lighthouse(A,b)
    A.box(x,y,0,w,d,2.39,wall);A.box(x,y,2.39,w+.26,d+.26,.19,c)
    for(const k of [-1,1])frame(A,x+k*w*.29,f,.7,.81,1.1,p.trim,false,true)
    A.box(x,f+.08,0,1.38,.26,2.14,c);A.box(x+.39,f+.25,1,.11,.12,.12,brass)
    A.box(x,f+.36,0,1.82,.66,.15,stone)
    A.id=0;return
  }
  const shutter=id==='clinic'?0x8695a1:mix(p.trim,c,.12)
  const shop=b.awning||b.id!=='farmstead'&&({bread:0xaa3d2d,cafe:0x286459,flower:0xc35262,cloth:0x304d89,shop:0xcb712e,fish:0x37688b,bee:0xcb792e,post:0x38766a,inn:0x933b24})[b.style||id]
  A.box(x,y,0,w,d,h,wall)
  A.box(x,y,.02,w+.11,d+.11,.52,0xb1a58f)
  for(let j=0;j<24;j++){
    const u=l+.2+A.r()*(w-.4),v=.65+A.r()*(h-.82)
    A.box(u,f,v,.12+A.r()*.22,.016,.09,tint(wall,1+grain(A.r()*.24-.25)))
    A.box(r,y+A.r()*(d-.5)-d/2+.25,v,.016,.3,.086,tint(wall,1+grain(A.r()*.26-.27)))
  }
  const exposed=['wood','school','inn','boat','home','cafe'].includes(b.style||id)
  masonry(A,b,exposed)
  for(const k of [-1,1]){
    A.box(x+k*(w/2-.07),f,0,.18,.18,h,exposed?timber:0xe5d2af)
    A.box(r,y+k*(d/2-.09),0,.17,.19,h,exposed?timber:0xe5d2af)
  }
  const floors=Math.max(1,Math.round(h/2.7)),n=w>=6.1?4:3
  const doorX=x,doorColor=id==='post'?0xab3224:shutter
  A.box(doorX,f,.1,1.36,.21,2.2,deep);A.box(doorX,f+.11,.15,1.03,.1,2,doorColor)
  for(let j=-1;j<2;j++) A.box(doorX+j*.29,f+.18,1.33,.23,.07,.61,glass)
  A.box(doorX+.32,f+.22,.99,.12,.11,.12,brass)
  for(let k=0;k<2;k++)A.box(doorX,f+.34-k*.15,k*.14,1.62-k*.1,.8-k*.26,.14,stone)
  A.lights.push(A.at(doorX,f+.5,2.12))
  for(let j=0;j<floors;j++){
    const z=h/floors*j
    if(j)A.box(x,y,z-.06,w+.15,d+.15,.16,exposed?timber:tint(wall,.82))
    if(!j){
      if(shop)for(const k of [-1,1])frame(A,x+k*w*.29,f,.88,w*.272,1.14,shutter,false,false)
      else for(const k of [-1,1])frame(A,x+k*w*.31,f,.87,.8,1.17,shutter,false,w>5.2)
    }else for(let i=0;i<n;i++){
      const px=l+w/n*(i+.5)
      frame(A,px,f,z+.65,id==='inn'?1.12:.71,1.11,shutter,false,w/n>1.54)
      if(id==='inn'&&j>=2){
        // Alpine window boxes, copper caps and a continuous timber sill.
        A.box(px,f+.21,z+.45,1.54,.47,.21,timber)
        A.box(px,f+.21,z+.65,1.62,.52,.07,brass)
        for(let k=-2;k<=2;k++){
          A.box(px+k*.276,f+.26,z+.7,.28,.31,.12,0x345a3c)
          A.box(px+k*.276,f+.4,z+.81,.16,.13,.09,(i+j+k)%2?0xc0453f:0xffe9b9)
        }
      }
      if(exposed&&i)A.box(l+w*i/n,f,z,.14,.11,h/floors,timber)
    }
    for(let i=0;i<2;i++)frame(A,r,y+d*(i? .22:-.22),z+.78,.73,1.06,shutter,true)
  }
  trimHouse(A,b,p,h/floors)
  const rise=w>6?2.28:1.81
  const hip=['hall','clinic','post','station','school','bath'].includes(b.style||id)
  const turned=['home','inn','bread','fish','wood','flower','bee','books'].includes(b.style||id)
  if(id==='inn'){
    A.box(x,y,h-.04,w,d,.23,timber)
    A.box(x,y,h+.19,w,d,.1,0xe9bf84)
    A.box(x,y,h+.29,w,d,.05,0xc06842)
  }else roof(A,x,y,h,w+.73,d+.74,rise,c,turned,hip?1.5:0)
  // Perches share the actual pitch of the visible slope, just above the eaves.
  if(id!=='inn'){
    const perch=turned?[x+(w+.73)*.415,y+d*.21]:[x+w*.21,y+(d+.74)*.415]
    A.perches??=[]
    A.perches.push({house:id,x:perch[0],y:perch[1],z:h+rise*.17+.035})
  }
  if(b.id==='farmstead'||!['mill','stars','hall','station','inn'].includes(b.style||id))chimney(A,x-w*.23,y-.65,h+.85,id==='clinic'?0xa8b3bb:undefined)
  if(shop){
    // A folded valance stays at the wall when the shop closes.
    A.box(x,f+.08,2.93,w-.2,.16,.14,shop)
    A.fx=10;awning(A,x,f+.05,2.98,w-.2,mix(shop,p.cloth,.43));A.fx=0
  }
  if(id==='hall'){
    clocktower(A,x+.12,y+.19,h-.22)
    for(let k of [-1,1]){
      A.round(x+k*1.18,f+.62,0,.15,2.62,cream)
      A.round(x+k*1.18,f+.62,0,.22,.33,stone)
    }
    roof(A,x,f+.63,2.72,3.13,1.55,.84,c,true)
  }
  if(id==='mill'){
    A.box(x,f+.47,h-.62,.41,1.1,.45,deep)
    A.mill={x,y:f+.99,z:h-.39}
  }
  if(id==='stars'){
    A.round(x,y,h,2.87,1.93,stone,18)
    for(let i=0;i<8;i++)A.round(x,y,h+1.93+i*.34,2.86*Math.cos(i*.19),.35,tint(0x477572,1+i*.045),20,2.86*Math.cos((i+1)*.19))
    A.line([x,y,h+4.2],[x+2.8,y+.32,h+6.25],iron,8)
    A.line([x+2.56,y+.29,h+6.07],[x+2.87,y+.34,h+6.31],brass,10)
  }
  if(id==='clinic'){
    A.box(x,f+.14,h-1.76,1.57,.22,1.59,0x8e9ca9)
    A.box(x,f+.27,h-1.7,1.45,.1,1.47,0xffffff)
    cross(A,x,f+.36,h-1.14,1.12,0xd13d46)
  }
  if(id==='station'){
    dial(A,x,f+.2,3.49)
    awning(A,x,f,2.82,w+.63,0x367168,1.75)
    for(const i of [-1,1])A.box(x+i*w/2,f+1.68,0,.14,.15,2.23,iron)
  }
  if(id==='inn'||id==='home'||id==='lodge'){
    const z=id==='home'?2.12:3.04
    A.box(x+.26,f+.36,z,3.77,.79,.16,timber)
    for(let j=-5;j<=5;j++)A.box(x+.26+j*.34,f+.7,z,.075,.075,.81,timber)
    A.box(x+.26,f+.7,z+.8,3.77,.12,.092,timber)
  }
  if(id==='post'){
    A.box(x+.2,f+.1,3.09,1.32,.1,.75,cream)
    for(let k of [-1,1])A.line([x+.2+k*.66,f+.2,3.81],[x+.2,f+.2,3.33],red,2)
  }
  if(id==='bath')chimney(A,x+1.96,y,h+1.75)
  shopSign(A,b)
  A.id=0
}
