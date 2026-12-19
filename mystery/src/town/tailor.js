import {W,H,S,SIN,COS,pix,zb,markEdge,project,rampOf} from './vendor/engine.js'
import {color} from './court.js'

// Thin brims, hems and collars need a real top and side. Join elliptical
// sections in the actor's coordinate system, using the town's depth and ramps.
const count=16,ring=new Float64Array((count+1)*3),next=ring.slice()
const angles=Array.from({length:count+1},(_,i)=>{
  const a=i*2*Math.PI/count,m=a+Math.PI/count
  return [Math.cos(a),Math.sin(a),Math.cos(m),Math.sin(m)]
})
function triangle(a,i,b,j,c,k,paint,lut){
  const x=a[i],y=a[i+1],z=a[i+2]
  const u=b[j]-x,v=b[j+1]-y,r=c[k]-x,s=c[k+1]-y
  const area=u*s-r*v
  if(area<.00001)return
  const x0=Math.max(0,Math.ceil(x+Math.min(0,u,r)-.5)),x1=Math.min(W-1,Math.floor(x+Math.max(0,u,r)-.5))
  const y0=Math.max(0,Math.ceil(y+Math.min(0,v,s)-.5)),y1=Math.min(H-1,Math.floor(y+Math.max(0,v,s)-.5))
  if(x0>x1||y0>y1)return
  const dz=b[j+2]-z,ez=c[k+2]-z
  const shade=lut?a[i+3]:0,du=lut?(b[j+3]-shade)/area:0,dv=lut?(c[k+3]-shade)/area:0
  for(let py=y0;py<=y1;py++){
    let f=(x0+.5-x)*s-(py+.5-y)*r,g=(py+.5-y)*u-(x0+.5-x)*v
    for(let px=x0,id=py*W+px;px<=x1;px++,id++,f+=s,g-=v){
      if(f<-.00001||g<-.00001||f+g>area+.00001)continue
      const depth=z+(f*dz+g*ez)/area
      if(depth>zb[id]){
        markEdge(id);zb[id]=depth
        pix[id]=lut?lut[Math.max(0,Math.min(128,Math.round(shade+du*f+dv*g)))]:paint
      }
    }
  }
}

// Keep the town's warm highlights and cool shadows. For the traveller the
// light varies across a triangle, so neighbouring faces share their edge.
const gradients=new WeakMap()
function gradient(ramp){
  let lut=gradients.get(ramp)
  if(lut)return lut
  lut=new Uint32Array(129)
  for(let i=0;i<=128;i++){
    const light=i/64-1
    const level=2+light*(light<0?1:2)
    const lo=Math.min(3,Math.floor(level)),a=ramp[lo],b=ramp[lo+1],t=level-lo
    const channel=shift=>Math.round((a>>shift&255)*(1-t)+(b>>shift&255)*t)
    lut[i]=0xff000000|channel(0)|channel(8)<<8|channel(16)<<16
  }
  gradients.set(ramp,lut)
  return lut
}

// Cubic interpolation of a cross-section's height, two radii, centre
// and roll. Limit each tangent to the neighbouring changes so a thin
// seam or brim cannot fold back on itself, even during a deep bend.
const section=new Float64Array(6),tangent=section.slice()
const columns=[0,1,2,4,5,6]
function slope(a,b){
  return a*b<=0?0:2*a*b/(a+b)
}
function profile(rows,j,t){
  const p=rows[j-2],a=rows[j-1],b=rows[j],q=rows[j+1]
  for(let i=0;i<6;i++){
    const k=columns[i],start=a[k]||0,end=b[k]||0,d=end-start
    const m=p?slope(start-(p[k]||0),d):d
    const n=q?slope(d,(q[k]||0)-end):k===0&&!b[1]&&!b[2]?0:d
    const c=3*d-2*m-n,e=m+n-2*d
    section[i]=start+t*(m+t*(c+t*e))
    tangent[i]=m+t*(2*c+3*t*e)
  }
}

const sides=48,curve=new Float64Array((sides+1)*4),following=curve.slice()
const circle=Array.from({length:sides+1},(_,n)=>{
  const angle=(n%sides)*2*Math.PI/sides
  return [Math.cos(angle),Math.sin(angle)]
})

// Sweep the interpolated outline. The two tangents run around a ring and
// along the body. Their cross product gives a shared normal at each vertex,
// including the curved sides of the pack and the tilted toes of the shoes.
function roundTailor(o,k,height,u,v,lying,tilt){
  const stride=k<1.1?4:k<3?2:1,steps=k<2.1?1:k<5?2:4
  // Rotate the same screen-space light used on the sleeves into the pose.
  const alongLight=.58*COS-.6*SIN,upLight=.6*COS+.58*SIN
  const forwardLight=-.55*u+alongLight*v,sideLight=.55*v+alongLight*u
  const lf=tilt?forwardLight*tilt.c-upLight*tilt.s:lying?upLight:forwardLight
  const lh=tilt?upLight*tilt.c+forwardLight*tilt.s:lying?-forwardLight:upLight
  return function shape(f,s,h,rows,boxy=0,pitch=0){
    let a=curve,b=following
    for(let j=1;j<rows.length;j++){
      const paint=rows[j][3],pattern=typeof paint==='function'
      const lut=pattern||paint==null?null:gradient(rampOf(color(paint)))
      for(let step=j===1?0:1;step<=steps;step++){
        profile(rows,j,step/steps)
        const [z,rf,rs,df,ds,roll]=section
        const [dz,dr,dw,dx,dy,drift]=tangent
        for(let n=0;n<=sides;n+=stride){
          const c=circle[n][0],bSide=circle[n][1]
          const bx=boxy*c*c,by=boxy*bSide*bSide
          const X=c*(1+by),Y=bSide*(1+bx)
          const front=f+df+rf*X,L=s+ds+rs*Y
          const rise=(h+z+pitch*(front-f))*height+roll*bSide
          const F=tilt?front*tilt.c+(rise-tilt.pivot)*tilt.s:lying?1.45-rise:front
          const up=tilt?tilt.pivot+(rise-tilt.pivot)*tilt.c-front*tilt.s:lying?front+.44:rise
          const along=v*F+u*L,i=n*4
          b[i]=o.sx+(u*F-v*L)*k*S
          b[i+1]=o.sy+(along*SIN-up*COS)*k*S
          b[i+2]=o.d+(along*COS+up*SIN)*k
          const ax=-rf*bSide*(1+by-2*bx),ay=rs*c*(1+bx-2*by),az=roll*c+pitch*ax*height
          const tx=dx+dr*X,ty=dy+dw*Y,tz=(dz+pitch*tx)*height+drift*bSide
          const nx=ay*tz-az*ty,ny=az*tx-ax*tz,nz=ax*ty-ay*tx
          const length=Math.sqrt(nx*nx+ny*ny+nz*nz)
          const light=length>1e-10?(nx*lf+ny*sideLight+nz*lh)/length:lh
          b[i+3]=64+64*light
        }
        if(step)for(let n=0;n<sides;n+=stride){
          let shade=lut
          if(pattern){
            const m=(n+stride*.5)*Math.PI*2/sides
            const tint=paint(Math.cos(m),Math.sin(m))
            if(tint!=null)shade=gradient(rampOf(color(tint)))
          }
          if(!shade)continue
          const i=n*4,q=i+stride*4
          triangle(a,i,a,q,b,q,0,shade)
          triangle(a,i,b,q,b,i,0,shade)
        }
        const swap=a;a=b;b=swap
      }
    }
  }
}

// The close-up traveller needs a continuous sleeve, not a series of lit
// beads. For a ray through one pixel the squared half-depth of a sphere
// along the limb is A + 2Bt - Ct². Pick the point on the sweep with the
// greatest depth, including both rounded ends. All lengths here are pixels.
export function taperedStroke(from,to,r,end,paint,fullness=0,rounded=false){
  const a=project(...from),b=from===to?a:project(...to)
  const u=b.sx-a.sx,v=b.sy-a.sy,z=(b.d-a.d)*S
  const start=Math.max(.64,r*S),finish=Math.max(.64,end*S)
  const mid=(start+finish)*.5+fullness*S
  const r2=start*start,e2=finish*finish
  const bulge=4*mid*mid-2*(r2+e2),slope=(e2-r2+bulge)*.5
  const C=u*u+v*v+bulge
  const pad=Math.max(start,finish)+fullness*S
  const x0=Math.max(0,Math.ceil(Math.min(a.sx,b.sx)-pad-.5)),x1=Math.min(W-1,Math.floor(Math.max(a.sx,b.sx)+pad-.5))
  const y0=Math.max(0,Math.ceil(Math.min(a.sy,b.sy)-pad-.5)),y1=Math.min(H-1,Math.floor(Math.max(a.sy,b.sy)+pad-.5))
  const ramp=rampOf(paint),lut=rounded?gradient(ramp):null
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
    pix[id]=lut?lut[Math.round(64+64*light)]:ramp[light<.08?1:light<.4?2:light<.79?3:4]
  }
}

// Each section gives height, forward and lateral radii, material and optional
// forward/side offset. A material can leave an arc open, e.g. at the face.
export function tailor(x,y,z,k,height,fx,fy,lying=false,tilt=null,rounded=false){
  const o=project(x,y,z),u=(fx-fy)*Math.SQRT1_2,v=(fx+fy)*Math.SQRT1_2
  if(rounded)return roundTailor(o,k,height,u,v,lying,tilt)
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
