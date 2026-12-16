import {look} from './wardrobe.js'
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
export class Court{
  constructor(view,game,engine){
    this.engine=engine
    this.view=view;this.g=game;this.k=view.scale
    this.bodyScale=1
    this.markers=[]
  }
  at([x,y,z]){return [(this.g.x+x-this.view.cx)*this.k,(this.g.y+y-this.view.cy)*this.k,z*this.k]}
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
    this.engine.box(...this.at([x-w*.5,y-d*.5,z]),...this.at([x+w*.5,y+d*.5,z+h]),color(c))
  }
  actor(p,yaw=0,shirt=red,{bend=0,arm=.18,other=.06,turn=0,lean=bend*.37,stride=0,scale=.73}={}){
    const match=this.view.game
    const active=match?.game===this.g
    const lead=active&&!this.leading&&shirt===(match.side||red)
    const hero=lead&&match.bounds?match.life.hero:null
    const style=hero&&look(hero)
    if(lead){
      this.leading=true
      // Only walk the last few steps. A remote tap must never send the
      // walker flying through houses or change which street the save is on.
      if(match.blend<1&&!match.started&&horizontal(match.start,p)<2.5&&Math.abs(match.start[2]-p[2])<.6){
        p=arc(match.start,p,match.blend)
        stride=.16*Math.sin(match.age*18)
      }
    }
    const [x,y,z]=this.at(p),k=scale*this.k*this.bodyScale
    // Rotate every joint about the hips for the airborne somersault.
    const C=Math.cos(turn),S=Math.sin(turn),fx=Math.cos(yaw),fy=Math.sin(yaw)
    const pose=v=>{
      if(!turn)return v
      const dz=v[2]-z-k*1.28,f=(v[0]-x)*fx+(v[1]-y)*fy
      const dx=f*(C-1)+dz*S
      return [v[0]+dx*fx,v[1]+dx*fy,z+k*1.28+dz*C-f*S]
    }
    const bone=turn?(a,b,r,s,c)=>this.engine.dynamicAdd(pose(a),pose(b),r,s,c):this.engine.dynamicAdd
    const jersey=hero&&!match.side?hero.color:shirt
    const hand=this.engine.figure(x,y,yaw,{scale:k,z,armR:arm,armL:other,crouch:bend,stance:.14+stride,lean},
      {shirt:color(jersey),stripe:color(jersey),skin:color(style?.skin??(shirt===red?0xe3ae78:0xb97855)),legs:color(0x2b3745),hair:color(style?.hair??0x463227)},bone)
    const cap=pose([x+Math.sin(lean)*.99*k*fx,y+Math.sin(lean)*.99*k*fy,z+(2.78-.4*bend)*k])
    this.engine.sphere(...cap,.27*k,color(style?.hatColor??(shirt===red?gold:0xffeed2)),'solid')
    const h=pose(hand)
    return [p[0]+(h[0]-x)/this.k,p[1]+(h[1]-y)/this.k,h[2]/this.k]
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
