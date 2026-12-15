// The terrace has its own depth surface. Street, room and weather caches stay
// intact, and a cloth can pass both behind a peg and in front of a window.
import {Art,X,Y,Z,tint,mix,deep,timber,iron,brass} from './raster.js'
import {clamp,hash} from './world.js'
import {lerp} from './court.js'

export const roof={
  width:21,depth:12.6,span:276,offset:-15,
  lines:[
    {left:-6.8,right:9.1,y:-3.68,z:4.38},
    {left:-9.2,right:9.1,y:-.1,z:4.04},
    {left:-9.2,right:6.7,y:3.52,z:3.82}
  ],
  basket:[8.56,4.48,1.34]
}
const linen=0xfff5d9,plaster=0xe9c998,jade=0x377774,blue=0x365572,brick=0xb35737
const half=roof.width/2,side=roof.depth/2
const unit=roof.span/(roof.width+roof.depth)

function windowFrame(a,x,y,front){
  const block=(u,v,z,w,d,h,c)=>front?a.box(x+u,y+v,z,w,d,h,c):a.box(x+v,y+u,z,d,w,h,c)
  block(0,.04,-4.15,2.08,.18,3.16,0xffedbd)
  block(0,.17,-3.93,1.78,.15,2.72,deep)
  block(0,.28,-3.78,1.46,.12,2.39,blue)
  block(-.36,.36,-3.6,.56,.06,1.93,0x618691)
  for(const d of [-1,1]){
    block(d*1.26,.2,-3.96,.62,.17,2.72,jade)
    for(let j=0;j<6;j++)block(d*1.26,.32,-3.71+j*.39,.55,.1,.085,0x599580)
    block(d*.81,.39,-3.96,.13,.12,2.78,timber)
  }
  block(0,.38,-3.95,.08,.12,2.72,plaster)
  block(0,.38,-2.46,1.66,.12,.09,plaster)
  block(0,.29,-4.24,2.25,.64,.26,0xe1af78)
  block(0,.26,-1.21,2.32,.52,.19,0xd9976d)
}
function stairwell(a){
  const x=-8.56,y=-3.76
  a.box(x,y,0,3.08,3.23,3.78,plaster)
  a.box(x,y+1.69,0,2.04,.18,3.25,timber)
  a.box(x,y+1.82,.02,1.72,.1,2.99,jade)
  for(let i=-2;i<=2;i++)a.box(x+i*.31,y+1.88,.17,.05,.07,1.6,0x579277)
  a.box(x,y+1.91,1.86,1.44,.1,.97,0xffc760)
  a.box(x,y+1.98,1.86,.1,.09,.97,timber)
  a.box(x,y+2,2.32,1.44,.09,.08,timber)
  a.box(x+.6,y+1.97,1.43,.13,.14,.13,brass)
  a.box(x,y+1.97,.02,2.34,.78,.19,0xc6ab86)
  // Copper standing seams and a small bell under the eave.
  for(const d of [-1,1]){
    const top=(u,v)=>[x+d*u,y+v,4.94-.64*u]
    const c=d<0?0x608e7d:0x316369
    a.tri([x,y+1.62,4.94],[x+d*1.54,y+1.62,3.78],[x,y+1.62,3.78],plaster)
    a.quad(top(0,-2),top(1.9,-2),top(1.9,2),top(0,2),c)
    for(let i=-5;i<=5;i++)a.line(top(0,i*.39),top(1.9,i*.39),tint(c,1.27),2)
    a.line(top(0,2.03),top(1.91,2.03),deep,4)
    a.line(top(0,2.04),top(1.91,2.04),0xf0b05a,2)
  }
  a.box(x,y,4.89,.22,4.24,.16,0x497877)
  a.line([x+1.14,y+2,4.15],[x+1.14,y+2,3.44],deep)
  a.round(x+1.14,y+2,3.18,.25,.34,brass,8,.1)
}
function planter(a,x,y,r,flowers=false){
  a.round(x,y,0,r*.67,r*1.28,brick,9,r)
  a.round(x,y,r*1.21,r*1.09,.19,0xe48a55,9)
  a.round(x,y,r*1.21+.19,r*.91,.03,deep,9)
  for(let i=0;i<6;i++){
    const u=x+Math.sin(i*2.4)*r*.58,v=y+Math.cos(i*2.4)*r*.58,z=r*(1.72+a.r()*.86)
    a.tuft(u,v,z,r*.62,i%2?0x66913a:0x3f7948,.84,1.2)
    if(flowers)a.tuft(u,v,z+r*.62,r*.23,i%2?0xffbc43:0xff6550,.17)
  }
}
function buildRoof(){
  const a=new Art(464,396,167,780)
  a.box(0,0,-6.34,roof.width,roof.depth,6.22,plaster)
  for(const d of [-1,1]){
    a.box(half*d,side-.04,-6.34,.33,.49,6.19,0xd59a6d)
    a.box(half-.04,side*d,-6.34,.48,.33,6.19,0xd59a6d)
  }
  for(let i=-2;i<=2;i++)windowFrame(a,i*4.02,side,true)
  for(const y of [-3.99,0,3.99])windowFrame(a,half,y,false)
  for(const z of [-5.65,-.6,-.24])a.box(0,0,z,roof.width+.34,roof.depth+.36,.19,z===-.6?0xc8845a:0xffdf9f)
  for(const x of [-10.02,6.1]){
    a.box(x,side+.26,-6.34,.19,.19,6.13,0x51776f)
    for(let j=0;j<3;j++)a.box(x,side+.26,-1.21-j*2,.25,.28,.14,iron)
  }
  a.box(0,0,-.16,roof.width,roof.depth,.15,0x87462f)
  // Broken bond terracotta pavers, with a cool shadow under the coping.
  for(let j=0;j<14;j++)for(let i=-1;i<15;i++){
    const x=-half+(i+.5+(j%2)*.5)*1.4
    const l=Math.max(-half,x-.685),r=Math.min(half,x+.685)
    if(r<=l)continue
    a.box((l+r)/2,-side+(j+.5)*.9,-.01,r-l,.86,.01,a.pick([0xbd6442,0xb75b3b,0xc86e46,0xd0794e,0xc96841]))
  }
  for(const d of [-1,1]){
    a.box(d*(half-.19),0,0,.38,roof.depth,.44,0xe4b984)
    a.box(0,d*(side-.19),0,roof.width,.38,.44,0xe4b984)
    for(let i=0;i<15;i++)a.box(-half+(i+.5)*1.4,d*(side-.19),.44,1.36,.52,.14,0xffdea7)
    for(let i=0;i<9;i++)a.box(d*(half-.19),-side+(i+.5)*1.4,.44,.52,1.36,.14,0xffdea7)
  }
  stairwell(a)
  planter(a,-9.28,5.02,.76,true);planter(a,-7.93,5.23,.44)
  planter(a,-1.1,5.32,.51,true);planter(a,5.92,-5.13,.58)
  planter(a,9.38,-5.16,.69,true);planter(a,9.54,1.66,.46)
  for(const {left,right,y,z} of roof.lines){
    for(const x of [left,right]){
      a.box(x,y,0,.56,.58,.35,0x915e41)
      a.box(x,y,.33,.17,.17,z,iron)
      a.box(x,y,z+.2,.24,.24,.11,brass)
      a.box(x,y,z-.08,.28,.25,.13,0xefcc8e)
    }
    const at=t=>[lerp(left,right,t),y,z-.24*Math.sin(t*Math.PI)]
    for(let j=0;j<24;j++)a.line(at(j/24),at((j+1)/24),deep,2,true)
  }
  const [x,y,z]=roof.basket
  a.round(x,y,.01,1.01,z-.02,0xb67237,16,1.31)
  for(let j=1;j<7;j++)a.round(x,y,j*.18,1.05+.04*j,.078,j%2?0xf3b751:0xde8c38,16)
  a.round(x,y,z,1.37,.14,0xffc55b,16)
  a.round(x,y,z+.15,1.16,.01,0x61372b,16)
  a.finish()
  for(let i=0;i<a.color.length;i++){
    if(a.z[i]<-90)continue
    const edge=a.z[i]-Math.min(a.z[i-1],a.z[i+1],a.z[i+a.w],a.z[i-a.w])
    const grain=(hash(i%a.w,i/a.w|0)-.5)*.082
    a.color[i]=tint(a.color[i],(edge>.4?.78:1)+grain)
  }
  a.base=a.color.slice();a.depth=a.z.slice()
  return a
}

// Ray through the cursor, in the same atlas that produced the last frame.
// Visible fabric wins over the nearer centre of a partly occluded item.
export function clothAt(s,p){
  const a=s.terrace
  if(!a)return -1
  const [u,v]=a.at(...p.at(0))
  return u>=0&&u<a.w&&v>=0&&v<a.h?a.tag[(u|0)+(v|0)*a.w]-1:-1
}
const wind=(time,x,stage)=>Math.sin(time*3.3-x*.47)+.37*Math.sin(time*6.2-x*.91+stage)
function cloth(a,c,s,t){
  const {x,y,z,kind,id}=c
  const hanging=c.state==='line',free=c.state==='air',flat=c.state==='floor'
  const lift=free?1.6:hanging?1:.36
  const pull=(1+s.gust*1.8)*(1-.46*c.wet)*(c.value===5?.79:1)
  const gust=wind(t,x,c.row)*pull
  const shrink=c.state==='drop'?1-.78*c.progress:1
  const w=c.w*shrink,h=c.h*shrink
  const active=c===s.drag||c===s.selected||c===s.hover
  const dye=tint(c.dye,(active?1.13:1)*(1-c.wet*.32))
  // Two fixed corners, a travelling crease, and an increasingly free hem.
  // Warp the surface before projecting so it casts a matching curved shadow.
  const edge=(i,j)=>{
    const u=i/8-.5,v=j/6
    const fold=Math.sin(i*1.79+id+.67*v),wave=wind(t-.21*v,x+u*1.37,id)
    const side=flat?0:v*(.17+.21*gust+.15*pull*wave)*lift
    const billow=v*((.16+.08*v)*fold+.28*lift*pull*wave)
    return [x+w*u+side,y+(flat?v*h*.57:billow+v*gust*.27*lift),
      z-(flat?.31:h)*v+Math.min(.42,billow*billow)*v+(free?.53*u*Math.sin(t*8):0)]
  }
  if(hanging){
    const dx=Math.min(1.55,z*.34)
    a.quad([x-w*.42+dx,y,.03],[x+w*.42+dx,y,.03],
      [x+w*.51+dx-.82+gust*.24,y-.54,.03],[x-w*.5+dx-.82+gust*.24,y-.54,.03],0x99513b,false)
  }
  a.id=id+1
  let row=Array.from({length:9},(_,i)=>edge(i,0))
  for(let j=0;j<6;j++){
    const next=Array.from({length:9},(_,i)=>edge(i,j+1))
    for(let i=0;i<8;i++){
      const rim=i===0||i===7
      if(kind==='shirt'&&(rim&&j>1||!j&&(i===3||i===4)))continue
      if(kind==='trousers'&&j>1&&(i===3||i===4))continue
      const fold=Math.sin(i*1.79+id+.1*j+gust*.38)
      const stripe=(kind==='towel'&&j===4||kind==='scarf'&&j%3===1||kind==='shirt'&&id%2===0&&j===2)
      const base=stripe?mix(dye,id%2?blue:linen,.68):dye
      const shade=.95+.115*fold+(i===0?.07:0)-(j===5?.08:0)
      a.quad(row[i],row[i+1],next[i+1],next[i],tint(base,shade),false)
    }
    row=next
  }
  if(hanging){
    for(const d of [-1,1]){
      const px=x+d*w*.32
      a.line([px,y+.12,z-.16],[px,y+.12,z+.19],0x815230,2)
      a.line([px,y+.12,z+.12],[px+.12,y+.12,z+.12],0xffcb72,2)
    }
  }
  if(active||free)a.line([x-.23,y,z+.35],[x+.23,y,z+.35],free?0xff9329:0xffe549,3)
  a.id=0
}
function decorate(a,s,t){
  a.z.set(a.depth);a.color.set(a.base);a.tag.fill(0)
  const [x,y,z]=roof.basket
  if(s.drag){
    const px=s.overBasket?1.76:1.49
    const pt=i=>[x+px*Math.cos(i*Math.PI/12),y+px*Math.sin(i*Math.PI/12),z+.23]
    for(let j=0;j<24;j++)a.line(pt(j),pt(j+1),s.overBasket?0xfffaaf:0xffcd46,s.overBasket?5:2)
  }
  const n=s.pile.length
  for(let j=Math.max(0,n-5);j<n;j++){
    const c=s.pile[j]
    const u=x+(j%2-.5)*.28,r=.82-j%3*.05,h=z+.28+j*.047
    a.quad([u-r,y-.55,h],[u+r,y-.55,h],[u+r,y+.55,h],[u-r,y+.55,h],c.dye,false)
    a.line([u-r,y+.55,h],[u+r,y+.55,h],tint(c.dye,.71),3)
  }
  for(const c of s.items)if(c.state!=='packed'&&c.state!=='lost')cloth(a,c,s,t)
}
const packed=c=>0xff000000|((c&255)<<16)|(c&0xff00)|(c>>16)
const digits=['111101101101111','010110010010111','111001111100111','111001111001111','101101111001001','111100111001111']
function feedback(s,e,origin,k){
  const reward=s.reward
  if(!reward||s.age-reward.at>.82)return
  const dt=s.age-reward.at
  const [x,y,z]=roof.basket,step=Math.max(1,Math.round(k*X*.21))
  const u=Math.round(origin.sx+(x-y)*X*k)-step*4,v=Math.round(origin.sy+((x+y)*Y-(z+2+dt*1.6)*Z)*k)
  const mark=(text,dx)=>{
    for(let i=0;i<15;i++)if(text[i]==='1'){
      const l=u+(dx+i%3)*step,top=v+Math.floor(i/3)*step
      if(l<1||top<1||l+step+2>=e.W||top+step+2>=e.H)continue
      for(let j=0;j<step;j++){
        const p=l+(top+j)*e.W
        e.pix.fill(packed(0x67391f),p+e.W+1,p+e.W+step+1)
        e.pix.fill(packed(0xffef70),p,p+step)
      }
    }
  }
  mark('000010111010000',0);mark(digits[reward.points],4)
}
export function drawRoof(s,court){
  const e=court.engine,a=s.terrace??=buildRoof()
  const origin=court.project([0,0,0]),k=court.k*e.S/(Math.SQRT2*X)
  const t=e.STILL?0:s.age,storm=clamp((s.t-9)/18,0,1)
  decorate(a,s,t)
  const {pix,W,H}=e
  // The view has no other buildings. Fade the base into warm morning haze,
  // cooling both the plaster and the sky progressively as rain sets in.
  const bg=mix(0xfff9e9,0xb6ccdb,storm),sky=mix(0xe3f2eb,0x8399b5,storm)
  for(let i=0;i<H;i++)pix.fill(packed(mix(sky,bg,clamp(i/H*1.88,0,1))),i*W,(i+1)*W)
  const left=origin.sx-a.ox*k,top=origin.sy-a.oy*k
  const x0=Math.max(0,Math.ceil(left)),x1=Math.min(W,Math.ceil(left+a.w*k))
  const y0=Math.max(0,Math.ceil(top)),y1=Math.min(H,Math.ceil(top+a.h*k))
  for(let v=y0;v<y1;v++){
    const start=Math.floor((v-top)/k)*a.w
    for(let u=x0;u<x1;u++){
      const i=start+Math.floor((u-left)/k),z=a.z[i]
      if(z< -90)continue
      let c=a.color[i]
      if(storm)c=mix(c,0x4f668b,storm*.33)
      if(z< -4.25)c=mix(c,bg,clamp((-z-4.25)*.56+.16*(e.bayerAt(u,v)-.5),0,1))
      pix[v*W+u]=packed(c)
    }
  }
  if(!e.STILL&&s.weather>=2){
    for(let i=0;i<140+storm*230;i++){
      const u=Math.floor(((i*.61803+t*.16)%1)*W),v=Math.floor(((i*.373+t*(.69+.03*(i%9)))%1)*H)
      for(let j=0;j<6&&v+j<H&&u+j<W;j++)pix[u+(j>>1)+(v+j)*W]=packed(0xeaf6ff)
    }
  }
  feedback(s,e,origin,k)
}
