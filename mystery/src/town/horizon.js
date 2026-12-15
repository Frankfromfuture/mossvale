import {laneOffset,quay} from './avenues.js'
import {clamp,hash,noise} from './world.js'
import {ease,mountainFoot,lip,span,tide,waterLevel} from './watershed.js'
import {mix,tint,X,Y,Z} from './raster.js'

// The distant landscape uses one sample per four town texels on each axis.
// Project its ridgelines and forest into the same orthographic coordinates
// before softening them. No full-screen filter and no blur on the village.
const w=1408,h=936,scale=4,ox=w/2,oy=h/2
const sea=[0x186b89,0x2186a2,0x219da7,0x37b8b3,0x73d1c1]
// A broad saddle behind the snowfield separates the near granite spurs
// from the second range. Different watersheds have different tree lines.
function height(x,d){
  const g=noise(x*.061+7,d*.038)
  const spine=1-Math.abs(noise(x*.114-d*.064,d*.091+21)*2-1)
  const erosion=noise(x*.36,d*.33)
  const saddle=2.5+5.7*noise(x*.024,9)
  const fold=Math.abs(d-12-8*g-4*Math.sin(.107*x))
  const spur=Math.max(0,1-fold/(9+5*g))
  const crown=Math.max(0,1-Math.abs(d-36+9*Math.cos(x*.16))/15)
  const relief=1.5+saddle*(.33+g*.5)+spine*3.5+1.65*erosion
    +spur*(4.8+6*g)+crown*(7+3*spine)
  return Math.min(d*(.43+.43*g+.54*spine),relief)*ease(d/2)
}
function ridge(x,d,z,n){
  const shade=height(x+.53,d)-z
  const rim=height(x-.65,d+.17)-z
  const dune=z+n*1.4-1.42*noise(x*.29,d*.3)
  let c
  if(dune>9.3+.6*Math.sin(x*1.6))c=shade>.12?0x99b6ca:rim>.21?0xc8d8e1:0xfff3d5
  else if(dune>6)c=shade>.23?0x455a70:rim>.19?0x778493:0xa5a49b
  else if(dune>4)c=shade>.22?0x355455:rim>.15?0x596e64:0x839375
  else c=n>.64?0x769447:n>.43?0x4c734c:0x305848
  const haze=Math.min(.86,.017*d+.21*ease((d-17)/11))
  return mix(tint(c,.87+.18*n),0xb3d5de,haze)
}
function valley(x,y,n,bank,far,coast){
  if(coast>0){
    const shoal=2.1*noise(.06*x,.11*y)+noise(.19*x,.31*y)
    const depth=(coast-5)*.19+shoal*.51+.38*n
    const wave=noise((x-y)*.077,(x+y)*1.43)
    const c=sea[clamp(3-Math.floor(depth),0,4)]
    return tint(c,.91+n*.15+(wave>.76?.24:wave>.67?.086:0))
  }
  if(bank>0&&far<0){
    const depth=Math.min(-far,bank)+n*.71
    return tint(depth<.72?0x80b399:depth<1.35?0x55ab9b:depth<2.36?0x328e8a:0x216f78,.87+.23*n)
  }
  const detail=noise(x*.32,y*.22)
  if(coast>-9+2.8*detail)return n>.62?0xd4b77d:0xefd6a2
  if(far>=0&&far<.26+1.64*detail)return detail>.52?0xc8b580:0x89a067
  if(Math.abs(x)>90){
    const lane=laneOffset(x,y),f=ease((Math.abs(x)-98)/22)
    if(lane<2.1-.95*f+(n-.5)*.6)
      return mix(tint(0xc6b28f,.85+n*.27),0x78a59a,f*.7)
  }
  const meadow=n+.32*noise(x*.065,y*.047)
  const c=meadow>.88?0xb9bc68:meadow>.73?0x95ad53:meadow>.59?0x749444:meadow>.43?0x517339:0x405f42
  return mix(c,0x78a59a,clamp((far-5)*.01,0,.59))
}
function grove(out,softness,u,v,size,c,round,weight){
  const root=v*w+u
  for(let j=0;j<size*.94;j++){
    const i=root+j
    out[i]=tint(out[i],.76)
    if(j<size*.7)out[i+w]=tint(out[i+w],.82)
  }
  for(let j=0;j<size;j++){
    const crown=round?Math.sqrt(j*(size-j))*.85:(j*.241+size*.03)*(.76+.27*(j%4)/3)
    const r=Math.floor(crown*(.79+.46*hash(j,u)))
    const y=v-size+j
    if(y<0||y>=h)continue
    for(let i=Math.max(-r,-u);i<=Math.min(r,w-u-1);i++){
      out[y*w+u+i]=tint(c,(i>0?.78:1.09)-.18*j/size+.13*hash(i+u,y))
      softness[y*w+u+i]=weight
    }
  }
}
// Two narrow ribbons follow the rivers in projected space. At two town
// texels per sample the shore retains its pixel grid without duplicating
// the whole mountain / sea atlas. The high byte is the detail weight.
// At this resolution x=(u+2v)/X. Mirror the western strip so both
// buffers run from the town outwards, leaving room above the tree line.
const start=62*X,cols=60*X,rows=576,offsetY=24,plane=cols*rows
function bankIndex(u,v){
  const x=u+2*v,col=Math.abs(x)-start,row=Math.sign(x)*v+offsetY
  return col<0||col>=cols||row<0||row>=rows?-1:(x<0?0:plane)+row*cols+col
}
async function banks(pause){
  const ink=new Uint32Array(2*plane)
  for(const side of [-1,1])for(let row=0;row<rows;row++){
    if(!(row%64))await pause()
    const v=side*(row-offsetY),offset=(side<0?0:plane)+row*cols
    for(let col=0;col<cols;col++){
      const x=side*(start+col)/X,y=2*v/Y-x
      if(y< -65||y>62)continue
      const base=waterLevel(y)*Z/(2*Y),bank=-lip(x+base,y+base),far=bank-span(x+base,y+base)
      if(far<=-4||far>=26)continue
      const coast=y>34?y-tide(x):-22
      const k=ease((far+4)/3.5)*(1-ease((far-1.5)/24.5))*ease((y+65)/11)*ease((4-coast)/4)
      if(k<=0)continue
      const u=side*(start+col)-2*v,n=noise(x*.18,y*.19)*.66+noise(x*.68,y*.52)*.34
      const speck=hash(u,v),grit=hash(u>>1,v>>1)
      let c=valley(x,y,n,bank,far+(grit-.5)*.29,coast)
      if(coast< -4&&far>-.08&&far<1.42&&grit>.74)
        c=grit>.86?0x847e62:0xc7bd95
      else if(coast< -6&&far>1.4&&speck>.942)c=n>.5?0xbfbd6b:0x516936
      const tone=1+(speck-.5)*.092+(grit-.5)*.081
      ink[offset+col]=(Math.round(k*255)<<24)|tint(c,tone)
    }
  }
  return ink
}
// The crown, trunk and shadow share the root's distance, even when a tall
// fir projects across the river. Reuse the distant forest's tree positions.
function bankTree(ink,u,v,size,c,round){
  const root=bankIndex(u,v)
  if(root<0||!(ink[root]>>>24))return
  const weight=ink[root]&0xff000000
  const dot=(i,j,color)=>{
    const k=bankIndex(u+i,v-j)
    if(k>=0)ink[k]=weight|color
  }
  const reach=Math.round(size*.65),width=Math.max(1,size*.13)
  for(let i=0;i<reach;i++){
    const t=i/reach,r=width*Math.sqrt(1-(2*t-1)**2)
    for(let j=-Math.floor(r);j<=r;j++){
      const k=bankIndex(u+i,v+j)
      if(k<0||!ink[k])continue
      const shade=.72+.12*t+.1*Math.abs(j)/width
      ink[k]=(ink[k]&0xff000000)|tint(ink[k]&0xffffff,shade)
    }
  }
  for(let j=0;j<size*.44;j++){
    dot(0,j,0x59432f)
    if(size>21)dot(-1,j,0x775638)
  }
  for(let j=Math.ceil(.18*size);j<size;j++){
    const y=(size-j)/size
    const radius=round?Math.sqrt(y*(.82-y))*.92:y*(.24+.075*Math.sin(y*21))
    const r=Math.round(size*radius*(.95+.24*hash(u,j)))
    for(let i=-r;i<=r;i++){
      const fleck=hash(u+i,v-j),patch=hash((u+i)>>1,(v-j)>>1)
      const light=-i/(r+1)*.26-y*.33+(fleck-.5)*.22+(patch-.5)*.31
      const shade=light<-.39?.66:light<-.18?.85:light<.08?1.04:1.27
      dot(i,j,light>.22?mix(tint(c,shade),0xf5df7c,.26):tint(c,shade))
    }
  }
}
function soft(a,b,c){
  return (((a&0xff00ff)+2*(b&0xff00ff)+(c&0xff00ff))>>>2&0xff00ff)|
    (((a&0xff00)+2*(b&0xff00)+(c&0xff00))>>>2&0xff00)
}
export async function paintHorizon(pause){
  const data=new Uint32Array(w*h),tmp=new Uint32Array(data.length),softness=new Uint8Array(data.length),forest=[]
  // Draw vertical slices, back to front. Every cell samples a world location,
  // including the part behind the hills when panning at 0.5×.
  for(let u=0;u<w;u++){
    if(!(u%48))await pause()
    const diff=(u-ox)*scale/X
    let last=-1
    for(let v=0;v<h;v++){
      const sum=(v-oy)*scale/Y,x=(sum+diff)*.5,y=(sum-diff)*.5
      if(y> -54&&y<40&&Math.abs(x)<58){last=v;continue}
      const d=y< -54?mountainFoot(x)-y:-1
      const z=d>0?height(x,d):0,top=Math.floor(v-z*Z/scale)
      if(top<0){last=-1;continue}
      const n=noise(x*.18,y*.19)*.66+noise(x*.68,y*.52)*.34
      const base=waterLevel(y)*Z/(2*Y),px=x+base,py=y+base
      const bank=-lip(px,py),far=bank-span(px,py),coast=y>34?y-tide(x):-22
      const c=d>0?ridge(x,d,z,n):valley(x,y,n,bank,far,coast)
      const softnessHere=d>0?ease(d/29):coast>0?ease(coast/25):ease(far/28)
      for(let q=Math.max(0,Math.min(top,last+1));q<=top;q++){
        data[q*w+u]=c;softness[q*w+u]=Math.round(255*softnessHere)
      }
      last=top
      const pine=d>0&&d<4+5*n
      const clearing=noise(x*.079+11,y*.074)
      if((pine||d<=0&&coast< -7&&far>1.2+n&&(Math.abs(y-quay.y)>4||Math.abs(x)<86)&&laneOffset(x,y)>3.6)&&hash(u,v)<(.014+.038*n)*ease((clearing-.26)/.35)){
        const r=hash(v,u),round=!pine&&noise(x*.16,y*.145)>.48
        const col=round?(r>.9?0xb28a37:r>.49?0x749338:0x446c33):r>.79?0x517644:r>.4?0x305e41:0x214d43
        const size=(round?6:8)+r*(pine?16:11)
        forest.push([u,top,Math.round(size*(.64+.44*clearing)),mix(col,0x91b3ab,softnessHere*.44),round,Math.round(255*softnessHere)])
      }
    }
  }
  forest.sort((a,b)=>a[1]-b[1])
  const ink=await banks(pause)
  for(const tree of forest){
    grove(data,softness,...tree)
    const [u,v,size,c,round]=tree
    bankTree(ink,(u-ox)*2,(v-oy)*2,size*2,c,round)
  }
  for(let j=0;j<2;j++){
    for(let i=1;i<data.length-1;i++)tmp[i]=soft(data[i-1],data[i],data[i+1])
    for(let i=w;i<data.length-w;i++){
      const blurred=soft(tmp[i-w],tmp[i],tmp[i+w])
      data[i]=mix(data[i],blurred,(j===0?.07:0)+softness[i]*(j===0?.93:1)/255)
    }
    await pause()
  }
  return {data,ink}
}

export function landscape(art){
  if(typeof Worker==='undefined'||location.protocol==='file:')return null
  let job
  try{job=new Worker('./town-horizon.js')}catch{return null}
  let groundDone,skyDone
  const ground=new Promise(r=>{groundDone=r}),sky=new Promise(r=>{skyDone=r})
  const {w:width,h:height,oy}=art,stride=192
  let left=0
  const fail=()=>{job.terminate();groundDone(left);skyDone(null)}
  job.onerror=e=>{e.preventDefault();fail()}
  job.onmessageerror=fail
  job.onmessage=({data})=>{
    if(data.ink){job.terminate();skyDone(data);return}
    const {color,z,mat,bankShade}=data
    // Grass and trees may have been painted while the tile was in flight.
    // The terrain is the back layer, so equality belongs to the foreground.
    for(let y=0;y<height;y++){
      const last=Math.min(width-left,stride)
      for(let j=y*stride,i=y*width+left,end=i+last;i<end;j++,i++){
        if(art.z[i]>=z[j]-.0008)continue
        art.z[i]=z[j];art.color[i]=color[j];art.mat[i]=mat[j];art.tag[i]=0
      }
    }
    for(const p of bankShade)if(art.shadow[p]<0)art.shadow[p]=0
    left=Math.min(width,left+stride)
    if(left===width)groundDone(left)
    job.postMessage({left,width,height,oy,stride,color,z,mat},[color.buffer,z.buffer,mat.buffer])
  }
  job.postMessage({left,width,height,oy,stride})
  return {ground,sky}
}
export async function horizon(job,pause){
  const {data,ink}=(await job)||await paintHorizon(pause)
  return (u,v)=>{
    const k=bankIndex(Math.round(u/2),Math.round(v/2)),paint=k<0?0:ink[k]
    const detail=paint>>>24
    if(detail===255)return paint&0xffffff
    const a=clamp(ox+u/scale,2,w-3),b=clamp(oy+v/scale,2,h-3)
    const i=(a|0)+(b|0)*w,t=a-(a|0)
    const distant=mix(mix(data[i],data[i+1],t),mix(data[i+w],data[i+w+1],t),b-(b|0))
    const air=ease((Math.max(Math.abs(u)*.58,Math.abs(v))-520)/720)
    const ridge=mix(distant,0x98c7cc,.32*air)
    return detail?mix(ridge,paint&0xffffff,detail/255):ridge
  }
}
