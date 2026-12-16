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

// Each section gives height, forward and lateral radii, material and optional
// forward/side offset. A material can leave an arc open, e.g. at the face.
export function tailor(x,y,z,k,height,fx,fy,lying=false,tilt=null){
  const o=project(x,y,z),u=(fx-fy)*Math.SQRT1_2,v=(fx+fy)*Math.SQRT1_2
  const stride=k<1.1?2:1
  return function shape(f,s,h,sections){
    let a=ring,b=next
    for(let j=0;j<sections.length;j++){
      const row=sections[j],rf=row[1],rs=row[2],paint=row[3]
      const cz=(h+row[0])*height*k,cf=f+(row[4]||0),cs=s+(row[5]||0)
      for(let n=0;n<=count;n+=stride){
        const front=cf+rf*angles[n][0],L=cs+rs*angles[n][1]
        const F=tilt?front*tilt.c+(cz/k-tilt.pivot)*tilt.s:lying?1.45-cz/k:front
        const H=tilt?tilt.pivot*k+(cz-tilt.pivot*k)*tilt.c-front*k*tilt.s:lying?(front+.44)*k:cz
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
