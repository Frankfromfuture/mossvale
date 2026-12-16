import {W,H,pix,rgb} from './vendor/engine.js'
import {blendPixel} from './raster.js'

// A double-sided cut gem. The four tips and four valleys form a common
// girdle, with eight triangular facets meeting at each raised centre.
const ring=[[1,0],[.27,.27],[0,1],[-.27,.27],[-1,0],[-.27,-.27],[0,-1],[.27,-.27]]
const gold=[0xaa500c,0xd8770a,0xf69b0c,0xffbd19,0xffd237,0xffe661,0xfff393,0xfffee1]
  .map(c=>rgb(c>>16,c>>8&255,c&255))
const rim=rgb(93,48,20)
let depth=new Float32Array(0),paint=new Uint32Array(0)

// Rasterise at two samples per axis so a turning point stays bright between
// pixels. This tiny depth buffer never affects picking or the actor's outline.
function facet(a,b,c,n){
  const [x,y,z]=a,u=b[0]-x,v=b[1]-y,w=b[2]-z,s=c[0]-x,t=c[1]-y,h=c[2]-z
  const nz=u*t-v*s
  if(nz<=.0001)return
  const nx=v*h-w*t,ny=w*s-u*h,len=Math.hypot(nx,ny,nz)
  const diffuse=(-.52*nx-.65*ny+.55*nz)/len
  const shine=Math.max(0,(-.35*nx-.42*ny+.837*nz)/len)**14
  const color=gold[Math.min(7,Math.max(0,Math.round(2+diffuse*3.6+shine*3)))]
  const x0=Math.floor(Math.min(x,b[0],c[0])),x1=Math.ceil(Math.max(x,b[0],c[0]))
  const y0=Math.floor(Math.min(y,b[1],c[1])),y1=Math.ceil(Math.max(y,b[1],c[1]))
  for(let j=y0;j<y1;j++)for(let i=x0;i<x1;i++){
    const dx=i+.5-x,dy=j+.5-y,f=dx*t-dy*s,g=dy*u-dx*v
    if(f<0||g<0||f+g>nz)continue
    const d=z+(f*w+g*h)/nz,k=j*n+i
    if(d>depth[k]){depth[k]=d;paint[k]=color}
  }
}

export function drawHeroStar(head,time){
  if(!head)return
  const {sz}=head,r=Math.max(5.5,4.2*sz)
  const sx=Math.round(head.sx),sy=Math.round(head.sy-r-Math.max(3,sz*(3+.58*Math.sin(time*2.5))))
  const edge=Math.ceil(r)+2
  if(sx+edge<0||sy+edge<0||sx-edge>=W||sy-edge>=H)return
  const n=4*edge+2
  if(depth.length<n*n){depth=new Float32Array(n*n);paint=new Uint32Array(n*n)}
  depth.fill(-Infinity);paint.fill(0)
  // Rotate around the centre and tip the face towards the side light.
  const angle=time*Math.PI/3.6,tilt=.83*Math.sin(angle*1.5)
  const cos=Math.cos(angle),sin=Math.sin(angle),ct=Math.cos(tilt),st=Math.sin(tilt)
  const project=([x,y,z=0])=>{
    const u=x*cos-y*sin,v=x*sin+y*cos
    return [n/2+2*r*(u*ct+z*st),n/2+2*r*v,2*r*(z*ct-u*st)]
  }
  const ring3d=ring.map(project),front=project([0,0,.48]),back=project([0,0,-.48])
  for(let j=0;j<8;j++){
    const a=ring3d[j],b=ring3d[(j+1)%8]
    facet(front,a,b,n);facet(back,b,a,n)
  }
  for(let y=-edge;y<=edge;y++)for(let x=-edge;x<=edge;x++){
    const u=sx+x,v=sy+y
    if(u<0||u>=W||v<0||v>=H)continue
    const i=u+v*W,k=2*((y+edge)*n+x+edge)
    const a=paint[k],b=paint[k+1],c=paint[k+n],d=paint[k+n+1]
    if(a||b||c||d){
      pix[i]=blendPixel(blendPixel(a||rim,b||rim,128),blendPixel(c||rim,d||rim,128),128)
    }else if(paint[k-1]||paint[k+2]||paint[k-n]||paint[k+2*n]||
      paint[k+n-1]||paint[k+n+2]||paint[k-n+1]||paint[k+2*n+1]){
      pix[i]=blendPixel(pix[i],rim,208)
    }
  }
  return {sx,sy,r}
}
