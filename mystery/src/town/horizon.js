import {clamp,hash,noise} from './world.js'
import {ease,mountainFoot,lip,span,tide,waterLevel} from './watershed.js'
import {mix,tint,X,Y,Z} from './raster.js'

// An unpickable second landscape, at a quarter of the town's texel density.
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
  const meadow=n+.32*noise(x*.065,y*.047)
  const c=meadow>.88?0xb9bc68:meadow>.73?0x95ad53:meadow>.59?0x749444:meadow>.43?0x517339:0x405f42
  return mix(c,0x78a59a,clamp((far-5)*.01,0,.59))
}
function grove(out,u,v,size,c,round){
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
    for(let i=Math.max(-r,-u);i<=Math.min(r,w-u-1);i++)
      out[y*w+u+i]=tint(c,(i>0?.78:1.09)-.18*j/size+.13*hash(i+u,y))
  }
}
function soft(a,b,c){
  return (((a&0xff00ff)+2*(b&0xff00ff)+(c&0xff00ff))>>>2&0xff00ff)|
    (((a&0xff00)+2*(b&0xff00)+(c&0xff00))>>>2&0xff00)
}
export async function horizon(pause){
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
      const softnessHere=d>0?ease((d+3)/23):coast>0?ease(coast/18):ease((far+3)/15)
      for(let q=Math.max(0,Math.min(top,last+1));q<=top;q++){
        data[q*w+u]=c;softness[q*w+u]=Math.round(255*softnessHere)
      }
      last=top
      const pine=d>0&&d<4+5*n
      const clearing=noise(x*.079+11,y*.074)
      if((pine||d<=0&&coast< -7&&far>1.2+n)&&hash(u,v)<(.014+.038*n)*ease((clearing-.26)/.35)){
        const r=hash(v,u),round=!pine&&noise(x*.16,y*.145)>.48
        const col=round?(r>.9?0xb28a37:r>.49?0x749338:0x446c33):r>.79?0x517644:r>.4?0x305e41:0x214d43
        const size=(round?6:8)+r*(pine?16:11)
        forest.push([u,top,Math.round(size*(.64+.44*clearing)),mix(col,0x91b3ab,softnessHere*.44),round])
      }
    }
  }
  forest.sort((a,b)=>a[1]-b[1])
  for(const tree of forest)grove(data,...tree)
  for(let j=0;j<2;j++){
    for(let i=1;i<data.length-1;i++)tmp[i]=soft(data[i-1],data[i],data[i+1])
    for(let i=w;i<data.length-w;i++){
      const blurred=soft(tmp[i-w],tmp[i],tmp[i+w])
      data[i]=mix(data[i],blurred,(j===0?.32:.04)+softness[i]*(j===0?.68:.96)/255)
    }
    await pause()
  }
  return (u,v)=>{
    const a=clamp(ox+u/scale,2,w-3),b=clamp(oy+v/scale,2,h-3)
    const i=(a|0)+(b|0)*w,t=a-(a|0)
    return mix(mix(data[i],data[i+1],t),mix(data[i+w],data[i+w+1],t),b-(b|0))
  }
}
