import {shelter} from './life.js'
import {survey} from './survey.js'
import {ground,random,clamp,houses} from './world.js'
import {color,lerp} from './court.js'

const {sin,cos,PI}=Math
const lawn=[[-43.5,3.5],[-40,3.5],[-43.5,0],[-43.5,-5.5],[-46.5,-5.5],[-49.5,-5.5],[-43.5,-10],
  [44,1],[48,0],[50,-5],[48,-12],[55,-12],[58,-9],[52,-17],[55,-5]]
const d2=(a,b)=>(a.x-b.x)**2+(a.y-b.y)**2
const occupied=(p,life)=>{
  const close=q=>!q.inside&&d2(p,q)<(p.house?10.24:5.76)
  return close(life.hero)||life.people.some(close)||p.house&&life.room?.house.id===p.house
}

// Choose the crest once at takeoff. Flying over a building needs more
// clearance than a short hop across the lawn or the pond.
function clearance(a,b){
  const dx=b.x-a.x,dy=b.y-a.y
  let z=Math.max(a.z,b.z)+1.9
  for(const h of houses){
    const t=clamp(((h.x-a.x)*dx+(h.y-a.y)*dy)/(dx*dx+dy*dy),0,1)
    if(Math.abs(a.x+t*dx-h.x)<h.w/2+1&&Math.abs(a.y+t*dy-h.y)<h.d/2+1)
      z=Math.max(z,h.h+(h.id==='hall'?7:3.6))
  }
  return z
}
export class TownBirds{
  constructor(perches,still=false,seed=Math.random()*4294967296){
    this.rand=random(seed)
    this.still=still
    this.time=0
    this.flyby=[]
    this.visible=[]
    this.nextPass=2.5+this.rand()*5
    this.spots=[...perches,...lawn.map(([x,y])=>survey(x,y)).map(({x,y})=>({x,y,z:ground(x,y)+.02}))]
    this.birds=[]
    const land=spot=>{
      const i=this.birds.length
      this.birds.push({spot,x:spot.x,y:spot.y,z:spot.z,turn:this.rand()*PI*2,
        phase:this.rand()*6.28,wait:4+this.rand()*13,kind:i%3,wing:0})
    }
    // Keep a few birds in each neighbourhood when the player first arrives.
    for(const id of ['books','cafe','post','school','wood','home','bath','farmstead','nursery','sawyer']){
      const spot=perches.find(p=>p.house===id)
      if(spot)land(spot)
    }
    for(const x of [-1,1]){
      const pool=this.spots.filter(p=>!p.house&&p.x*x>0)
      for(let i=0;i<3;i++)land(pool.splice(Math.floor(this.rand()*pool.length),1)[0])
    }
    // Stagger the first short arrivals so the town is moving on entry.
    if(!still)for(const b of this.birds)if(this.rand()<.32){
      const {x,y,z}=b.spot
      b.flight={x:x-2*cos(b.turn),y:y-2*sin(b.turn),z:z+2,top:z+2.6,t:.35,duration:2+this.rand()*2}
    }
  }
  takeOff(b,life){
    let best=Infinity,next
    for(const p of this.spots){
      const d=d2(b,p)
      if(p===b.spot||d<9||d>32**2||this.birds.some(q=>q.spot===p)||occupied(p,life))continue
      const rank=Math.sqrt(d)*(.25+this.rand())+(p.house&&b.spot.house?1.5:0)
      if(rank<best){best=rank;next=p}
    }
    if(!next)return
    const length=Math.sqrt(d2(b,next)),top=clearance(b,next)
    b.flight={x:b.x,y:b.y,z:b.z,top,t:0,duration:1.32+length/7+(top-Math.min(next.z,b.z))*.09}
    b.spot=next
    b.turn=Math.atan2(next.y-b.y,next.x-b.x)
  }
  update(life,dt){
    this.time+=dt
    for(const b of this.birds){
      const p=b.spot,f=b.flight
      if(!f){
        if(!this.still)b.wait-=dt
        if(occupied(p,life)||b.wait<=0)this.takeOff(b,life)
        continue
      }
      const u=Math.min(1,f.t+=dt/f.duration)
      const ease=u*u*(3-2*u)
      b.x=lerp(f.x,p.x,ease);b.y=lerp(f.y,p.y,ease)
      // Climb steeply before crossing the eaves, then flare to touch down.
      const t=u<.5?u:1-u
      b.z=lerp(u<.5?f.z:p.z,f.top,1-(1-2*t)**3)
      b.wing=this.still?.33:sin(this.time*30+b.phase)*.81+.14
      if(u>.65&&occupied(p,life)){
        this.takeOff(b,life)
        continue
      }
      if(u===1){
        b.flight=null;b.wait=5+this.rand()*15;b.wing=0
        b.turn+=this.rand()*1.5-.75
      }
    }
  }
  // Project the two ends of the flight once, at rooftop height. From then on
  // the birds move in world space, so panning never drags a flock along.
  cross(view,e){
    const r=this.rand,k=view.scale,dir=r()<.5?-1:1,z=11.4+r()*2.8
    const height=z*e.COS*e.S*k,pad=2.4*e.S*k
    const across=(x,y)=>view.unproject(x,y*e.H+height)
    const a=across(dir<0?e.W+pad:-pad,.18+r()*.3)
    const b=across(dir<0?-pad:e.W+pad,.13+r()*.36)
    const dx=b.x-a.x,dy=b.y-a.y,length=Math.hypot(dx,dy)
    const duration=Math.max(3.4,length/(9+r()*4))
    const count=1+(r()<.54?1:0)+(r()<.2?1:0),kind=Math.floor(r()*3)
    const curve=(r()-.5)*Math.min(7,length*.17)
    for(let i=0;i<count;i++){
      const side=i===0?0:(i===1?1:-1)*(1.3+r()*.95)
      this.flyby.push({kind,phase:r()*PI*2,turn:Math.atan2(dy,dx),flight:{
        x:a.x-side*dy/length,y:a.y+side*dx/length,z:z+side*.22,
        dx,dy,length,curve,t:-i*(.21+r()*.08)/duration,duration
      }})
    }
    this.nextPass=this.time+duration+11+r()*24
  }
  overhead(view,e,life,dt,night,sky){
    if(this.still)return
    if(!life.room&&!shelter(sky)&&night<.56&&this.time>=this.nextPass)this.cross(view,e)
    for(let i=this.flyby.length-1;i>=0;i--){
      const b=this.flyby[i],f=b.flight
      f.t+=dt/f.duration
      if(f.t>=1){this.flyby.splice(i,1);continue}
      const t=f.t,arc=sin(t*PI)*f.curve/f.length
      b.x=f.x+f.dx*t-f.dy*arc
      b.y=f.y+f.dy*t+f.dx*arc
      b.z=f.z+.86*sin(t*PI)+.11*sin(this.time*3+b.phase)
      b.turn=Math.atan2(f.dy,f.dx)+Math.atan(PI*cos(t*PI)*f.curve/f.length)
      const beat=clamp(1.1+sin(this.time*3.7+b.phase)*1.5,0,1)
      b.wing=.1+.83*beat*sin(this.time*29+b.phase)
    }
  }
  draw(view,e,night){
    const k=view.scale
    this.visible.length=0
    for(const b of [...this.birds,...this.flyby]){
      if(b.flight?.t<0)continue
      if(!b.flight&&b.spot.house&&b.spot.house===view.openRoom?.house.id)continue
      const p=view.project(b.x,b.y,b.z),pad=12*k
      if(p.sx< -pad||p.sy< -pad||p.sx>e.W+pad||p.sy>e.H+pad)continue
      // Check the body against buildings and trees before drawing it. A bird
      // behind a roof or just beyond the screen should not start a sound.
      const q=view.project(b.x,b.y,b.z+.21)
      if(q.sx>=0&&q.sx<e.W&&q.sy>=0&&q.sy<e.H&&e.zb[(q.sx|0)+(q.sy|0)*e.W]<=q.d+.15*k){
        this.visible.push({bird:b,pan:2*q.sx/e.W-1,depth:q.sy/e.H})
      }
      drawBird(view,e,b,e.STILL?0:this.time,night)
    }
  }
}

const plumage=[
  [0x8e5338,0xf9dc9f,0x492e2a,0xce8e52],
  [0x476b82,0xf8cc56,0x172f48,0x82b6b5],
  [0xbdc6d3,0xfff7dc,0x344562,0xf7eee2]
]
function drawBird(view,e,b,t,night){
  const scale=view.scale,k=.75*scale,u=cos(b.turn),v=sin(b.turn)
  const x=(b.x-view.cx)*scale,y=(b.y-view.cy)*scale,z=b.z*scale
  const point=(a,d,h)=>[x+(a*u-d*v)*k,y+(a*v+d*u)*k,z+h*k]
  const ball=(p,r,c)=>e.sphere(...p,r*k,color(c),'solid')
  const stroke=(a,q,r,h,c)=>e.capsule(a,q,r*k,h*k,()=>color(c),'solid')
  const [back,belly,tip,band]=plumage[b.kind]
  const peck=b.flight?0:Math.max(0,cos(t*2.43+b.phase))**12
  const bob=b.flight?.033*b.wing:.013*sin(t*5+b.phase)
  const h=.255+bob
  if(!b.flight&&!b.spot.house)e.castShadow(x,y,.11*k,.26*k,.75)
  if(!b.flight)for(const side of [-1,1])
    stroke(point(.01,side*.074,.035),point(0,side*.074,.17),.032,.023,0xb16528)
  stroke(point(-.14,0,h),point(-.48,0,h+(b.flight?-.04:.13)),.099,.048,tip)
  ball(point(0,0,h),.207,back)
  ball(point(.11,0,h-.024),.166,belly)
  const face=.18+.12*peck,head=h+(b.flight?.106:.19)-.225*peck
  ball(point(face,0,head),.149,tip)
  ball(point(face+.055,0,head-.04),.126,night>.62?band:belly)
  stroke(point(face+.141,0,head-.017),point(face+.284,0,head-.04-peck*.075),.061,.026,0xff9e25)
  for(const side of [-1,1]){
    ball(point(face+.068,side*.124,head+.02),.036,0x201c29)
    const root=point(0,side*.145,h+.03)
    if(b.flight){
      const reach=cos(b.wing),lift=sin(b.wing)
      const joint=point(-.034,side*(.19+.22*reach),h+.17+.22*lift)
      stroke(root,joint,.117,.09,back)
      for(let j=0;j<3;j++)stroke(joint,point(-.04-j*.105,side*(.19+(.59-j*.045)*reach),h+.1+.56*lift),.062,.025,j===0?band:tip)
    }else{
      stroke(root,point(-.275,side*.119,h+.025),.103,.044,back)
      stroke(point(-.04,side*.237,h+.075),point(-.16,side*.214,h+.018),.03,.023,band)
    }
  }
}
