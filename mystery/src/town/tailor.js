import {W,H,S,SIN,COS,pix,zb,markEdge,project,rampOf} from './vendor/engine.js'
import {color} from './court.js'

// Thin brims, hems and collars need a real top and side. Join elliptical
// sections in the actor's coordinate system, using the town's depth and ramps.
const count=16,ring=new Float64Array((count+1)*3),next=ring.slice()
const angles=Array.from({length:count+1},(_,i)=>{
  const a=i*2*Math.PI/count,m=a+Math.PI/count
  return [Math.cos(a),Math.sin(a),Math.cos(m),Math.sin(m)]
})
function triangle(a,i,b,j,c,k,paint){
  const x=a[i],y=a[i+1],z=a[i+2]
  const u=b[j]-x,v=b[j+1]-y,r=c[k]-x,s=c[k+1]-y
  const area=u*s-r*v
  if(area<.00001)return
  const x0=Math.max(0,Math.ceil(x+Math.min(0,u,r)-.5)),x1=Math.min(W-1,Math.floor(x+Math.max(0,u,r)-.5))
  const y0=Math.max(0,Math.ceil(y+Math.min(0,v,s)-.5)),y1=Math.min(H-1,Math.floor(y+Math.max(0,v,s)-.5))
  const dz=b[j+2]-z,ez=c[k+2]-z
  for(let py=y0;py<=y1;py++){
    let f=(x0+.5-x)*s-(py+.5-y)*r,g=(py+.5-y)*u-(x0+.5-x)*v
    for(let px=x0,id=py*W+px;px<=x1;px++,id++,f+=s,g-=v){
      if(f<-.00001||g<-.00001||f+g>area+.00001)continue
      const depth=z+(f*dz+g*ez)/area
      if(depth>zb[id]){markEdge(id);zb[id]=depth;pix[id]=paint}
    }
  }
}

// The close-up traveller needs a continuous sleeve, not a series of lit
// beads. For a ray through one pixel the squared half-depth of a sphere
// along the limb is A + 2Bt - Ct². Pick the point on the sweep with the
// greatest depth, including both rounded ends. All lengths here are pixels.
export function taperedStroke(from,to,r,end,paint,fullness=0){
  const a=project(...from),b=project(...to)
  const u=b.sx-a.sx,v=b.sy-a.sy,z=(b.d-a.d)*S
  const start=Math.max(.64,r*S),finish=Math.max(.64,end*S)
  const mid=(start+finish)*.5+fullness*S
  const r2=start*start,e2=finish*finish
  const bulge=4*mid*mid-2*(r2+e2),slope=(e2-r2+bulge)*.5
  const C=u*u+v*v+bulge
  const pad=Math.max(start,finish)+fullness*S
  const x0=Math.max(0,Math.ceil(Math.min(a.sx,b.sx)-pad-.5)),x1=Math.min(W-1,Math.floor(Math.max(a.sx,b.sx)+pad-.5))
  const y0=Math.max(0,Math.ceil(Math.min(a.sy,b.sy)-pad-.5)),y1=Math.min(H-1,Math.floor(Math.max(a.sy,b.sy)+pad-.5))
  const ramp=rampOf(paint)
  for(let y=y0;y<=y1;y++)for(let x=x0,id=y*W+x0;x<=x1;x++,id++){
    const dx=x+.5-a.sx,dy=y+.5-a.sy
    const A=r2-dx*dx-dy*dy,B=dx*u+dy*v+slope
    let t
    if(C>.00001){
      const disc=B*B+A*C
      if(disc<0)continue
      t=Math.max(0,Math.min(1,(B+z*Math.sqrt(disc/(C+z*z)))/C))
    }else{
      // End-on, one projected end contains the other.
      const last=A+2*B-C
      t=last>=0&&(A<0||z+Math.sqrt(last)>Math.sqrt(A))?1:0
    }
    const d2=A+t*(2*B-C*t)
    if(d2<0)continue
    const nz=Math.sqrt(d2),depth=a.d+(t*z+nz)/S
    if(depth<=zb[id])continue
    const light=(-.55*(dx-u*t)-.6*(dy-v*t)+.58*nz)/Math.sqrt(r2+t*(2*slope-bulge*t))
    markEdge(id);zb[id]=depth
    pix[id]=ramp[light<.08?1:light<.4?2:light<.79?3:4]
  }
}

// Each section gives height, forward and lateral radii, material and optional
// forward/side offset. A material can leave an arc open, e.g. at the face.
export function tailor(x,y,z,k,height,fx,fy,lying=false,tilt=null){
  const o=project(x,y,z),u=(fx-fy)*Math.SQRT1_2,v=(fx+fy)*Math.SQRT1_2
  const stride=k<1.1?2:1
  return function shape(f,s,h,sections,boxy=0,pitch=0){
    let a=ring,b=next
    for(let j=0;j<sections.length;j++){
      const row=sections[j],rf=row[1],rs=row[2],paint=row[3]
      const roll=(row[6]||0)*k,cz=(h+row[0])*height*k,cf=f+(row[4]||0),cs=s+(row[5]||0)
      for(let n=0;n<=count;n+=stride){
        const a=angles[n][0],bSide=angles[n][1]
        const front=cf+rf*a*(1+boxy*bSide*bSide),L=cs+rs*bSide*(1+boxy*a*a)
        const rise=cz+pitch*(front-f)*height*k
        const F=tilt?front*tilt.c+(rise/k-tilt.pivot)*tilt.s:lying?1.45-rise/k:front
        const H=tilt?tilt.pivot*k+(rise-tilt.pivot*k)*tilt.c-front*k*tilt.s:lying?(front+.44)*k:rise+bSide*roll
        const along=(v*F+u*L)*k
        const i=n*3
        b[i]=o.sx+(u*F-v*L)*k*S
        b[i+1]=o.sy+(along*SIN-H*COS)*S
        b[i+2]=o.d+along*COS+H*SIN
      }
      if(j){
        const last=sections[j-1],rise=(row[0]-last[0])*height
        const slope=(last[1]+last[2]-rf-rs)*.5,norm=1/(Math.hypot(slope,rise)||1)
        const face=typeof paint==='function',lut=face?null:rampOf(color(paint))
        for(let n=0;n<count;n+=stride){
          const F=angles[n][2],L=angles[n][3]
          const tint=face?paint(F,L):paint
          if(tint==null)continue
          const along=tilt?F*rise*tilt.c+slope*tilt.s:F*rise
          const up=tilt?slope*tilt.c-F*rise*tilt.s:slope
          const light=(-.55*(u*along-v*L*rise)+.56*(v*along+u*L*rise)+.79*up)*norm
          const ramp=lut||rampOf(color(tint))
          const shade=ramp[light<.02?1:light<.36?2:light<.74?3:4]
          const i=n*3,q=i+stride*3
          triangle(a,i,a,q,b,q,shade)
          triangle(a,i,b,q,b,i,shade)
        }
      }
      const swap=a;a=b;b=swap
    }
  }
}

// A broad quilt with a turned cotton edge, raised knees and a tucked foot.
// The width follows the mattress. Two sleepers have independent halves.
// Reuse the garment scan buffers and the same depth test as the face.
const drape=[
  [-1,0],[-.91,.51],[-.71,.85],[-.38,.98],[-.08,1],[.18,.97],[.55,.93],[.81,.78],[.94,.42],[1,0]
]
// Along the bed, height above the mattress, material and shade adjustment.
const folds=[
  [0,-.04,0,0],[.017,.59,1,-1],[.047,.678,1,0],[.091,.66,1,0],
  [.105,.594,2,0],[.115,.57,0,-1],[.25,.597,0,0],[.46,.506,0,0],
  [.59,.539,0,0],[.725,.46,0,-1],[.76,.50,2,0],[.831,.564,0,0],
  [.865,.56,2,0],[.958,.405,0,-1],[1,-.09,0,-1]
]
export function drawQuilt(x,y,z,k,fx,fy,height,bed,breath){
  const {surface,halfWidth,cover,footEnd,cloth,edging}=bed
  const o=project(x,y,z+surface*k)
  const u=(fx-fy)*Math.SQRT1_2,v=(fx+fy)*Math.SQRT1_2
  const span=(footEnd+.84*height)*cover
  const fill=rampOf(color(cloth)),hem=rampOf(color(0xffeed2)),band=rampOf(color(edging))
  let a=ring,b=next
  for(let j=0;j<folds.length;j++){
    const [along,rise,material,shade]=folds[j]
    const ramp=material===1?hem:material===2?band:fill
    const crown=(rise+(j<7?.019*breath:0))*Math.min(1,cover*4)
    for(let n=0;n<drape.length;n++){
      const [side,round]=drape[n],i=n*3
      const f=(footEnd-(1-along)*span-.054*side*side*cover*(1-along))*k
      const l=side*halfWidth*k,h=(round*crown-(1-round)*.075)*k
      const d=v*f+u*l
      b[i]=o.sx+(u*f-v*l)*S
      b[i+1]=o.sy+(d*SIN-h*COS)*S
      b[i+2]=o.d+d*COS+h*SIN
      if(j&&n){
        const light=n===1||n===9?1:n===2||n===8?2:n===3||n===5?4:3
        const paint=ramp[Math.max(1,light+shade)]
        triangle(a,i-3,b,i-3,b,i,paint)
        triangle(a,i-3,b,i,a,i,paint)
      }
    }
    const swap=a;a=b;b=swap
  }
}
