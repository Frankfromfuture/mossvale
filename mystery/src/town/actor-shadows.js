import {LAMP_GLASS} from './raster.js'

// Actor bones and visible receivers are in the same orthographic frame.
// Project both along the sunlight onto z=0, then test the distance to the
// bone perpendicular to the light ray. A wall or slope changes that lookup
// at every pixel, so the silhouette bends without splitting at the join.
const touched=[]
export function actorShadows(frame,heights,material,scale,sun){
  const {S,SIN,COS,OX,OY,W,H,pix,zb,bakedZ,shadowMask,rgb,pendingShadows:bones}=frame
  if(!bones.length)return
  const dark=sun.strength<.015||sun.indoor?.bar,unit=Math.SQRT1_2
  const lx=dark?0:(sun.x-sun.y)*unit,ly=dark?0:(sun.x+sun.y)*unit
  const norm=1+lx*lx+ly*ly,inv=1/norm,up=COS/SIN+ly
  const wide=Math.sqrt(1+lx*lx),deep=Math.sqrt(1+ly*ly)
  const slope=lx/(up*SIN),pad=Math.hypot(1,slope)
  const step=1/S,row=step/SIN
  for(let j=0;j<bones.length;j+=4){
    const a=bones[j],b=bones[j+2],ra=bones[j+1],rb=bones[j+3]
    const ax=(a[0]-a[1])*unit,ay=(a[0]+a[1])*unit
    const bx=(b[0]-b[1])*unit,by=(b[0]+b[1])*unit
    const x=ax+lx*a[2],y=ay+ly*a[2],dz=b[2]-a[2]
    const dx=bx-ax+lx*dz,dy=by-ay+ly*dz
    // Bound the sweep between the caster and the lowest nearby surface.
    // In particular an upstairs guest never needs a scan down to street level.
    const r=Math.max(ra,rb),low=Math.max(0,Math.min(a[2],b[2])-2.5*scale)
    const high=Math.max(a[2],b[2])+r
    const va=ay*SIN-a[2]*COS,vb=by*SIN-b[2]*COS
    const left=Math.max(0,Math.floor(OX+S*(Math.min(ax,bx,x-lx*low,x+dx-lx*low)-r*wide)))
    const top=Math.max(0,Math.floor(OY+S*(Math.min(va,vb)-r)))
    const right=Math.min(W,Math.ceil(OX+S*(Math.max(ax,bx,x-lx*low,x+dx-lx*low)+r*wide)))
    const bottom=Math.min(H,Math.ceil(OY+S*SIN*(y+Math.max(0,dy)+r*deep-up*low)))
    const along=(dx*lx+dy*ly)*inv,tx=dx-lx*along,ty=dy-ly*along
    const length=tx*dx+ty*dy,reciprocal=length>1e-8?1/length:0
    // All light rays travel along the same screen diagonal. Clip each row
    // to that strip instead of scanning the whole projected rectangle.
    const start=Math.min(ax-va*slope, bx-vb*slope)-pad*r
    const end=Math.max(ax-va*slope, bx-vb*slope)+pad*r
    for(let v=top;v<bottom;v++){
      const base=(v+.5-OY)*row-y
      const origin=OX+(v+.5-OY)*slope
      const first=Math.max(left,Math.floor(origin+S*start)),last=Math.min(right,Math.ceil(origin+S*end))
      pixel: for(let u=first,i=v*W+u;u<last;u++,i++){
        if(shadowMask[i]===2||zb[i]!==bakedZ[i])continue
        const z=heights[i]*scale
        if(z<low||z>high)continue
        const m=material[i]
        if(sun.indoor&&m!==6)continue
        if(m===1||m===4||m===9||m===3||m===12||m===LAMP_GLASS)continue
        const px=(u+.5-OX)*step+lx*z-x,py=base+up*z
        const t=Math.max(0,Math.min(1,(px*tx+py*ty)*reciprocal))
        const rx=px-t*dx,ry=py-t*dy,dot=rx*lx+ry*ly
        const radius=ra+t*(rb-ra),drop=a[2]+t*dz-z
        // Clip the ray at the surface: a higher ledge cannot be shadowed
        // by a limb underneath it. Darken contact only once per pixel.
        const behind=Math.min(0,drop+dot*inv)
        if(rx*rx+ry*ry-dot*dot*inv+behind*behind*norm>radius*radius)continue
        // A parapet can hide the caster from the outer face of an arch.
        // Trace only elevated hits back toward the bone, in short world steps.
        if(z>0)for(let rise=.24*scale;rise<drop;rise+=.24*scale){
          const col=u-Math.round(lx*S*rise),line=v-Math.round(up*SIN*S*rise)
          if(col<0||col>=W||line<0)break
          if(heights[line*W+col]*scale>z+rise+.10*scale)continue pixel
        }
        if(!shadowMask[i])touched.push(i)
        shadowMask[i]=drop<radius*1.35?2:1
      }
    }
  }
  bones.length=0
  // The ambient shadow pass has drained this shared mask. Leave it empty
  // for the next frame, including after a camera pan or a change of floor.
  while(touched.length){
    const i=touched.pop(),c=pix[i],contact=shadowMask[i]===2
    const direct=material[i]===6?(sun.indoor?.direct(i)??.54):sun.strength
    const weight=contact?.73+.27*direct:direct
    if(weight)pix[i]=rgb((c&255)*(1-weight*(contact?.64:.46)),(c>>8&255)*(1-weight*(contact?.66:.48)),(c>>16&255)*(1-weight*(contact?.44:.28)))
    shadowMask[i]=0
  }
}
