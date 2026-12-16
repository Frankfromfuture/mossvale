// Point-light falloff and partial transmission adapted from PixelCore (MIT).
// Distance is in metres on the receiving surface, not pixels on the screen.
export function emitter(p,u,v,base,window=false){
  const radius=window?2.7:p.group==='standard'?6.9:5.9*(p.spread??1)
  return {...p,u,v,base,window,ownerTag:window?p.id:p.tag,radius,invRadius:1/(radius*radius),casters:[]}
}
export function falloff(p,d,z=0){
  const t=d*p.invRadius
  // Keep the painted flag, iron and flowers readable underneath the bulb.
  const surface=z>.14&&d<1.8?.13:1
  return t>=1?0:surface*(p.window?.45:.84)*(1-t)*(1-t)/(1+1.36*t)
}

// Cache short sight lines in the fixed atlas. Walkers, camera motion and
// changing rain never alter this visibility. Leave some indirect light in
// the shade of a rail or a doorstep. Ignore the lamp's own glass and post.
export function transmission(art,p,u,v,z){
  const x=Math.floor((u-p.u)*.5),y=Math.floor((v-p.v)*.5)
  if(x< -64||x>=64||y< -32||y>=96)return 1
  const index=(y+32)*128+x+64,grid=p.grid??=new Uint8Array(128*128)
  if(grid[index])return grid[index]/100
  const dx=x*2+1,dy=y*2+1,n=Math.min(13,Math.ceil(Math.hypot(dx,dy)/3))
  let weight=100
  for(let k=2;k<n;k++){
    const f=k/n
    const j=Math.floor(p.u+dx*f)+Math.floor(p.v+dy*f)*art.w
    const h=art.z[j],height=p.z+(z-p.z)*f
    if(h>height+.22){
      // A much higher silhouette may be in front of the whole ray.
      if(h-height>2.5||art.mat[j]===14)continue
      // Banner tips can extend beyond the near-field cutoff. Skip only
      // this fixture and keep tracing for other blockers behind it.
      if(p.ownerTag&&art.tag[j]===p.ownerTag)continue
      const across=dx*f,along=2*(dy*f+(h-p.z)*14.69694)
      if(across*across+along*along<400)continue
      weight=Math.round(100-Math.min(1,(h-height-.22)*2)*(art.mat[j]===3?29:58))
      break
    }
  }
  grid[index]=weight
  return weight*.01
}

const touched=[]
// Send both ends of a moving limb through the bulb onto z=0. Projecting a
// visible wall or bridge texel through that same bulb puts it in this plane
// too. This keeps a single continuous shadow across a change of surface.
export function castPoint(p,frame,heights,material,k,art){
  const {W,H,S,COS,SIN,OX,OY,pix,zb,bakedZ,shadowMask,pendingShadows:bones,rgb}=frame
  const x=p.sx,y=p.sy,unit=S*Math.SQRT1_2,h=p.z*k,r=p.radius*S*k
  const base=y+h*COS*S,inv=1/(S*k),cut=h*.93
  const room=p.indoor,lift=room?.floor??0,offset=lift*k
  const casters=p.casters
  for(let pair=0;pair<casters.length;pair+=2){
    for(let j=casters[pair];j<casters[pair+1];j+=4){
      const a=bones[j],b=bones[j+2]
      const az=a[2]-offset,bz=b[2]-offset
      if(Math.min(az,bz)>=cut)continue
      const ax=OX+unit*(a[0]-a[1])-x,ay=OY+unit*SIN*(a[0]+a[1])-a[2]*S*COS-y
      const bx=OX+unit*(b[0]-b[1])-x,by=OY+unit*SIN*(b[0]+b[1])-b[2]*S*COS-y
      const fa=h/Math.max(h*.19,h-az),fb=h/Math.max(h*.19,h-bz)
      const gx=ax*fa,gy=ay*fa,dx=bx*fb-gx,dy=(by*fb-gy)/SIN
      const ra=bones[j+1]*S*fa,rb=bones[j+3]*S*fb
      const pad=Math.max(ra,rb)+1,topZ=Math.max(az+bones[j+1],bz+bones[j+3])
      const left=Math.max(0,Math.floor(x+Math.max(-r,Math.min(ax,bx,gx,gx+dx)-pad)))
      const right=Math.min(W,Math.ceil(x+Math.min(r,Math.max(ax,bx,gx,gx+dx)+pad)))
      const top=Math.max(0,Math.floor(y+Math.min(ay,by,gy,gy+dy*SIN)-pad))
      const bottom=Math.min(H,Math.ceil(Math.min(base+r*SIN,y+Math.max(ay,by,gy,gy+dy*SIN)+pad)))
      const invLength=1/Math.max(.00001,dx*dx+dy*dy)
      for(let row=top;row<bottom;row++)for(let col=left,i=row*W+left;col<right;col++,i++){
        if(shadowMask[i]===255||zb[i]!==bakedZ[i])continue
        const z=(heights[i]-lift)*k
        if(z<-.001||z>=cut||z>topZ)continue
        if(room?material[i]!==6:material[i]!==0&&material[i]!==5&&material[i]!==8)continue
        const f=z?h/(h-z):1
        const rx=(col+.5-x)*f-gx,ry=((row+.5-y)*f-gy)/SIN
        const t=Math.min(1,Math.max(0,(rx*dx+ry*dy)*invLength)),radius=ra+(rb-ra)*t
        if(z>az+(bz-az)*t+radius/(S*f))continue
        const ex=rx-t*dx,ey=ry-t*dy,d=ex*ex+ey*ey
        if(d>(radius+1)*(radius+1))continue
        const shade=Math.min(255,Math.round(255*(radius+1-Math.sqrt(d))/(1.5+radius*.19)))
        if(shade<=shadowMask[i])continue
        if(!shadowMask[i])touched.push(i)
        shadowMask[i]=shade
      }
    }
  }
  // Invert only this source's screen blend. Another lamp still fills the
  // shadow and two limbs or two passers-by never subtract the same light twice.
  while(touched.length){
    const i=touched.pop(),col=i%W,row=i/W|0
    const dx=(col+.5-x)*inv,dy=((row+.5-base)*inv+COS*(heights[i]-lift))/SIN
    if(room){
      room.shadow(p,frame,i,dx,dy,heights[i]-lift,shadowMask[i])
      shadowMask[i]=0
      continue
    }
    if(p.window&&(p.side?dy+dx:dy-dx)<0){shadowMask[i]=0;continue}
    const step=12*Math.SQRT2*inv
    const reach=transmission(art,p,p.u+(col+.5-x)*step,p.v+(row+.5-y)*step,heights[i])
    const light=falloff(p,dx*dx+dy*dy,heights[i])*p.powerNow*reach
    const weight=shadowMask[i]*(.87/255)
    shadowMask[i]=0
    if(light<.008)continue
    const c=pix[i],red=c&255,green=c>>8&255,blue=c>>16&255
    pix[i]=rgb(red-Math.min(red*.79,(255-red)*light/(1-light))*weight,
      green-Math.min(green*.66,(255-green)*light*.59/(1-light*.59))*weight,
      blue-Math.min(blue*.37,(255-blue)*light*.16/(1-light*.16))*weight)
  }
}
