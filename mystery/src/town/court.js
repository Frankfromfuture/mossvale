// Geometry stays in metres, relative to the fixture on the street map. The
// camera, light, surface depth, shadows and final pixel pass belong to View.
const colors=new Map()
export function color(c){
  if(!colors.has(c))colors.set(c,[c>>16,c>>8&255,c&255])
  return colors.get(c)
}

export const red=0xe74d29,teal=0x197890,gold=0xffcd2e,white=0xffffe5,wood=0x91572f,dark=0x292b35
export const lerp=(a,b,t)=>a+(b-a)*t
export const arc=(a,b,t,h=0)=>[lerp(a[0],b[0],t),lerp(a[1],b[1],t),lerp(a[2],b[2],t)+4*h*t*(1-t)]
export const horizontal=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1])
export const screenAxis=(x,y,z)=>[x*.7071+y,-x*.7071+y,z]
// Local coordinates run along the deck, across the axles and up from the grip.
// The street skater carries the same board that rolls on the half-pipe.
export function skateboard(at,line){
  for(let j=-2;j<=2;j++){
    const v=j*.068,edge=Math.abs(j)===2
    const paint=edge?0x22a79e:0x293047
    line(at(-.43,v,0),at(.43,v,0),.043,paint)
    for(const d of [-1,1]){
      const tip=.59-j*j*.016
      line(at(.43*d,v,0),at(tip*d,v*.86,.073),.043,paint)
    }
  }
  for(const d of [-1,1]){
    const u=.345*d
    line(at(-.43,.148*d,-.032),at(.43,.148*d,-.032),.023,0xe5ae65)
    line(at(u,0,-.04),at(u,0,-.105),.047,dark)
    line(at(u,-.154,-.105),at(u,.154,-.105),.025,0xabbabe)
    for(const side of [-1,1]){
      line(at(u,.12*side,-.105),at(u,.155*side,-.105),.074,0xffe1a0)
      line(at(u,.22*side,-.105),at(u,.224*side,-.105),.029,dark)
    }
  }
}
// The inn is sampled on the street's integer map grid. Use that same
// anchor for the terrace, the worker and the inverse pointer projection.
export function courtOrigin(view,game){
  if(!game.roof)return game
  const {x,y,step}=view.cache
  const [u,v]=view.art.at(game.x,game.y)
  return view.unproject(u/step-x,v/step-y)
}
export class Court{
  constructor(view,game,engine,paintPlayer){
    this.paintPlayer=paintPlayer
    this.engine=engine
    this.view=view;this.g=game;this.k=view.scale
    this.origin=courtOrigin(view,game)
    this.bodyScale=1
    this.markers=[]
  }
  at([x,y,z]){return [(this.origin.x+x-this.view.cx)*this.k,(this.origin.y+y-this.view.cy)*this.k,z*this.k]}
  project(p){return this.engine.project(...this.at(p))}
  ball(p,r,c,gloss=false){this.engine.sphere(...this.at(p),r*this.k,color(c),gloss?'gloss':'solid')}
  line(a,b,r,c,end=r){this.engine.capsule(this.at(a),this.at(b),r*this.k,end*this.k,()=>color(c),'solid')}
  thread(a,b,c){
    const [x,y,z]=this.at(a),[u,v,w]=this.at(b)
    const n=Math.ceil(Math.hypot(u-x,v-y,w-z)*this.engine.S*1.4)
    const ink=this.engine.rgb(...color(c))
    for(let i=0;i<=n;i++){
      const t=i/n
      this.engine.plot(lerp(x,u,t),lerp(y,v,t),lerp(z,w,t),ink)
    }
  }
  block([x,y,z],w,d,h,c){
    // Intersect each covered pixel with the three visible faces of a plank.
    // The hull bobs as a unit. Grain follows the wood instead of the camera.
    const E=this.engine,{W,H,S,OX,OY,SIN,COS,pix,zb}=E
    const [x0,y0,z0]=this.at([x-w*.5,y-d*.5,z])
    const x1=x0+w*this.k,y1=y0+d*this.k,z1=z0+h*this.k
    const r=Math.SQRT2,unit=S/r
    const l=Math.max(0,Math.floor(OX+(x0-y1)*unit)),right=Math.min(W,Math.ceil(OX+(x1-y0)*unit))
    const t=Math.max(0,Math.floor(OY+(x0+y0)*unit*SIN-z1*S*COS))
    const bottom=Math.min(H,Math.ceil(OY+(x1+y1)*unit*SIN-z0*S*COS))
    if(l>=right||t>=bottom)return
    const ramp=E.rampOf(color(c))
    for(let iy=t;iy<bottom;iy++){
      const v=(iy+.5-OY)/S,top=(v+z1*COS)/SIN
      for(let ix=l,i=iy*W+l;ix<right;ix++,i++){
        const u=(ix+.5-OX)/S,front=y1*r+u,side=x1*r-u
        const along=Math.min(top,front,side)
        const a=(along+u)/r,b=(along-u)/r,hv=(along*SIN-v)/COS
        if(a<x0||b<y0||hv<z0)continue
        const depth=along*COS+hv*SIN
        if(depth<=zb[i])continue
        const level=along===top?3.4:along===front?2.3:1.2
        const grain=E.noise(x+(a-x0)/this.k,(y+(b-y0+hv-z0)/this.k)*9)
        E.markEdge(i)
        zb[i]=depth
        pix[i]=ramp[Math.floor(level+(grain-.5)*1.3+(E.bayerAt(ix,iy)-.5)*.5)]
      }
    }
  }
  actor(p,yaw,{slot=0,bend=0,arm=.18,other=.06,turn=0,lean=bend*.37,stride=0,band=0,seat=false,right,left,weight=1}={}){
    const [x,y,z]=this.at(p)
    // The rule supplies grips in court metres, just like the prop it draws.
    const relative=q=>q&&[q[0]-p[0],q[1]-p[1],q[2]-p[2]]
    const hand=this.paintPlayer(slot,p,x,y,z,{yaw,bend,arm,other,turn,lean,stance:.13+stride,band,seat,
      right:relative(right),left:relative(left),weight})
    return [p[0]+(hand[0]-x)/this.k,p[1]+(hand[1]-y)/this.k,hand[2]/this.k]
  }
  target(p,r){
    const {sx,sy,d}=this.project(p)
    this.view.playTargets.push({g:this.g,sx,sy,d,r:r*this.k*this.engine.S})
  }
  ring([x,y,z],r,c,n=16){
    for(let j=0;j<n;j++){
      const t=j*Math.PI*2/n
      this.ball([x+Math.cos(t)*r,y+Math.sin(t)*r,z],.063,c)
    }
  }
  dots(a,b,h=0,n=11){for(let j=1;j<n;j++)this.ball(arc(a,b,j/n,h),.065,j%2?white:gold)}
  signal(p,dy=3){const q=this.project(p);this.markers.push([q.sx,q.sy-dy])}
  overlay(t){for(const [x,y] of this.markers)this.engine.drawArrow(x,y,t)}
}
