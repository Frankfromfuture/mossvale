import {clamp,hash,noise,riverside,foothill,shore} from './world.js'
import {mix,tint,X,Y,Z} from './raster.js'

// An unpickable second landscape, at a quarter of the town's texel density.
// Project its ridgelines and forest into the same orthographic coordinates
// before softening them. No full-screen filter and no blur on the village.
const w=1408,h=936,scale=4,ox=w/2,oy=h/2
const sea=[0x186b89,0x2186a2,0x219da7,0x37b8b3,0x73d1c1]
const peaks=x=>Math.max(0,1-Math.abs(x-Math.round(x))*2)
function height(x,d){
  const ridge=peaks((x+d*.59)/19.7+.12*Math.sin(x*.5))
  const crown=peaks((x-d*.36)/36)
  const fold=noise(x*.26,d*.23)-.5
  const band=peaks(d/22+.063*Math.sin(x*.21))
  return Math.min(d*.96,1)*Math.min(d*.89,3+band*(4+6*crown+4*ridge)+fold*2.8)
}
function ridge(x,d,z,n){
  const shade=height(x+.53,d)-z
  const rim=height(x-.65,d+.17)-z
  const dune=z+n*1.4
  let c
  if(dune>9.3+.6*Math.sin(x*1.6))c=shade>.12?0x99b6ca:rim>.21?0xc8d8e1:0xfff3d5
  else if(dune>6)c=shade>.23?0x455a70:rim>.19?0x778493:0xa5a49b
  else if(dune>4)c=shade>.22?0x355455:rim>.15?0x596e64:0x839375
  else c=n>.64?0x769447:n>.43?0x4c734c:0x305848
  const haze=Math.min(.85,.028*d)+Math.max(0,1-Math.abs(d-21)/4)*.18
  return mix(tint(c,.87+.18*n),0xb3d5de,haze)
}
function valley(x,y,n){
  const coast=y>36?y-shore(x):0,bank=-riverside(x,y)
  if(coast>0){
    const depth=(coast-5)*.25+1.3*n
    const wave=noise((x-y)*.077,(x+y)*1.43)
    const c=sea[clamp(3-Math.floor(depth),0,4)]
    return tint(c,.9+n*.16+(wave>.76?.24:wave>.67?.086:0))
  }
  const width=7.7+1.18*Math.cos(y*.34)
  if(bank<width){
    const depth=Math.min(width-bank,bank)+n*.7
    return tint(depth<1.2?0x87c8ab:depth<2?0x40a69c:depth<3.2?0x278883:0x1c717a,.86+.24*n)
  }
  if(bank<width+1.25)return n>.58?0xd9c391:0xaba780
  if(coast>-9&&y>36)return n>.62?0xd4b77d:0xefd6a2
  const c=n>.68?0x9eb55d:n>.49?0x749950:n>.31?0x527844:0x395e44
  return mix(c,0x81ada4,clamp((bank-10)*.012,0,.62))
}
function fir(out,u,v,size,c){
  for(let j=0;j<size;j++){
    const r=Math.floor((j*.21+size*.024)*(.79+.46*hash(j,u)))
    const y=v-size+j
    if(y<0||y>=h)continue
    for(let i=Math.max(-r,-u);i<=Math.min(r,w-u-1);i++)
      out[y*w+u+i]=i>0?tint(c,.76):c
  }
}
function soft(a,b,c){
  return (((a&0xff00ff)+2*(b&0xff00ff)+(c&0xff00ff))>>>2&0xff00ff)|
    (((a&0xff00)+2*(b&0xff00)+(c&0xff00))>>>2&0xff00)
}
export async function horizon(pause){
  const data=new Uint32Array(w*h),tmp=new Uint32Array(data.length),forest=[]
  // Draw vertical slices, back to front. Every cell samples a world location,
  // including the part behind the hills when panning at 0.5×.
  for(let u=0;u<w;u++){
    if(!(u%48))await pause()
    const diff=(u-ox)*scale/X
    let last=-1
    for(let v=0;v<h;v++){
      const sum=(v-oy)*scale/Y,x=(sum+diff)*.5,y=(sum-diff)*.5
      if(y> -54&&y<40&&Math.abs(x)<58){last=v;continue}
      const d=y< -54?foothill(x)-y:-1
      const z=d>0?height(x,d):0,top=Math.floor(v-z*Z/scale)
      if(top<0){last=-1;continue}
      const n=noise(x*.18,y*.19)*.66+noise(x*.68,y*.52)*.34
      const c=d>0?ridge(x,d,z,n):valley(x,y,n)
      for(let q=Math.max(0,Math.min(top,last+1));q<=top;q++)data[q*w+u]=c
      last=top
      if((d>0&&d<5.3||d<=0&&y<40&&Math.abs(x)>69&&riverside(x,y)<-10)&&hash(u,v)<.017+n*.018){
        const r=hash(v,u)
        forest.push([u,top,Math.round((d>0?9:6)+r*11),r>.79?0x497344:r>.4?0x2a5943:0x214b43])
      }
    }
  }
  forest.sort((a,b)=>a[1]-b[1])
  for(const tree of forest)fir(data,...tree)
  for(let j=0;j<2;j++){
    for(let i=1;i<data.length-1;i++)tmp[i]=soft(data[i-1],data[i],data[i+1])
    for(let i=w;i<data.length-w;i++)data[i]=soft(tmp[i-w],tmp[i],tmp[i+w])
    await pause()
  }
  return (u,v)=>{
    const a=clamp(ox+u/scale,2,w-3),b=clamp(oy+v/scale,2,h-3)
    const i=(a|0)+(b|0)*w,t=a-(a|0)
    return mix(mix(data[i],data[i+1],t),mix(data[i+w],data[i+w+1],t),b-(b|0))
  }
}
