import {random} from './world.js'
import {day,climate,title} from './life.js'
import {bowls,dive,skate} from './sports.js'
import {washing,roof} from './laundry.js'
import {courtOrigin} from './court.js'
import {tennis,beach,cricket,snow} from './matches.js'
import {fishing,apples,boat,bells} from './riverside.js'
import {venues,bridge} from './venues.js'

const standard=[360,280],winter=[520,360]
// Fit the projection of the actual playing surface, including vertical travel.
// The input grid remains stable across phone, desktop and manual zoom.
function venueFrame(v){
  const span=(v.w+v.d)*10/Math.SQRT2
  const bottom=v.water??v.z,top=v.z+v.rise
  return {width:span,height:span/2+(top-bottom)*Math.sqrt(75),z:(top+bottom)/2}
}
const formats={
  balote:[bowls],
  'stari-most':[dive,(bridge.target+bridge.takeoff)/2],
  laundry:[washing,0,0,roof.z+.93],
  'tie-break':[tennis],
  'mini-ramp':[skate],
  frescobol:[beach],
  cricket:[cricket],
  'snowball-fight':[snow],
  angle:[fishing,.14,2.48,.92],
  orchard:[apples,1.34,1.64,1.87],
  slalom:[boat,0,0,.21],
  chime:[bells,...bells.focus]
}
export const contestFor=game=>formats[game.id][0].contest

// Street warmups share the real court coordinates and never start a round.
export function warmup(court,time){
  formats[court.g.id][0].warmup?.(court,time)
}
const prizes={angle:['fish',1],orchard:['apple',4],slalom:['shell',4],chime:['paper',1]}
export class Arcade{
  constructor(game,life,beep,seed=Math.random()*1e7|0,participants=[]){
    this.game=game;this.id=game.id;this.life=life;this.beep=beep
    const [rule,x=0,y=0,z]=formats[this.id]
    const venue=venues[this.id]
    this.rule=rule
    this.participants=participants
    this.bounds=venue&&venueFrame(venue)
    this.focus=[x,y,this.bounds?.z??z]
    this.grid=this.id==='snowball-fight'?winter:standard
    this.rand=random(seed+day(life.s)*711+game.i)
    this.gaits=[]
    this.score=0;this.turn=0;this.t=0;this.age=0;this.held=0
    this.note='';this.hint=game.help;this.status='';this.meter=null
    this.wait=0;this.over=false;this.pressed=false;this.keys=new Set()
    this.started=false;this.elapsed=0
    rule.init(this)
  }
  get sky(){return climate(this.life.s)}
  get camera(){
    const [x,y,z]=this.rule.camera?.(this)||this.focus
    return {cx:this.game.x+x-z*1.224745,cy:this.game.y+y-z*1.224745}
  }
  get message(){return this.note||this.hint}
  get stats(){return this.status||this.score+' 分'}
  axis(a,b,c,d){
    return Number(this.keys.has(b)||this.keys.has(d))-Number(this.keys.has(a)||this.keys.has(c))
  }
  get horizontal(){return this.axis('ArrowLeft','ArrowRight','KeyA','KeyD')}
  get vertical(){return this.axis('ArrowUp','ArrowDown','KeyW','KeyS')}
  // Only the playing surface and the space above it own a new press.
  // Once grabbed, a ball or piece of laundry can be dragged past the edge.
  contains(view,q){
    if(this.game.roof)return !!view.roofAt?.(q.sx,q.sy)
    const v=venues[this.id]
    if(v){
      // An isometric ray moves equally in x and y as its elevation changes.
      const [x,y]=this.point(view,q).at(v.water??v.z)
      const left=this.id==='stari-most'?bridge.target-1.6:-v.w/2
      const lift=(v.z+v.rise-(v.water??v.z))*1.224745
      return Math.max(0,left-x-.28,-v.d/2-y-.28)<=Math.min(lift,v.w/2-x+.28,v.d/2-y+.28)
    }
    const center=view.project(view.cx,view.cy)
    const dx=(q.sx-center.sx)/(10*view.scale),dy=(q.sy-center.sy)/(10*view.scale)
    const [w,h]=this.rule.reach
    return Math.abs(dx)<=w&&Math.abs(dy)<=h
  }
  // The pointer is unprojected onto the same horizontal plane as the prop.
  point(view,q){
    if(!q)return null
    const v=view.unproject(q.sx,q.sy),g=courtOrigin(view,this.game)
    // Normalize drag distances and lanes to the original game grid.
    const center=view.project(view.cx,view.cy),[width,height]=this.grid
    const factor=this.bounds?view.scale*this.bounds.width/(width*.72):view.scale
    const sx=width/2+(q.sx-center.sx)/factor,sy=height/2+(q.sy-center.sy)/factor
    const {scale=1,z:base=0}=this.rule.surface||{}
    return {sx,sy,at(z=0){
      const lift=1.224745*(base+z*scale)
      return [(v.x-g.x+lift)/scale,(v.y-g.y+lift)/scale,z]
    }}
  }
  down(p=null,key=''){
    if(this.over||this.wait>0||this.pressed)return
    this.pressed=true;this.held=0;this.started=true
    this.rule.down?.(this,p,key)
  }
  move(p){if(!this.over&&!this.wait)this.rule.move?.(this,p)}
  up(p=null){
    if(!this.pressed)return
    this.pressed=false
    if(!this.over&&!this.wait)this.rule.up?.(this,p)
    this.held=0
  }
  cancel(){
    this.pressed=false;this.held=0;this.meter=null
    this.rule.cancel?.(this)
    this.drag=null
  }
  pause(note,duration,next){
    this.note=note;this.wait=duration;this.next=next;this.meter=null;this.pressed=false
  }
  complete(summary='',amount=Math.min(12,Math.max(0,Math.ceil(this.score)))){
    if(this.over)return
    const life=this.life,s=life.s,prize=prizes[this.id]
    this.over=true;this.pressed=false;this.wait=0;this.meter=null
    const high=Math.max(s.records[this.id]||0,this.score)
    s.records[this.id]=high
    const awards=[]
    if(prize){
      if(this.score>=prize[1]){
        const n=this.id==='angle'?this.score:1
        life.add(prize[0],n);awards.push(title(prize[0])+' × '+n)
      }else amount=0
    }
    if(amount){s.wallet+=amount;awards.push('铜币 +'+amount)}
    if(this.rule.contest?.won(this)){
      const gained=[],full=[]
      for(const p of this.participants){
        const before=s.hearts[p.id]||0
        life.bond(p,1)
        if(s.hearts[p.id]>before)gained.push(p.name)
        else full.push(p.name)
      }
      if(gained.length)awards.push(gained.join('、')+' 好感度 +1')
      if(full.length)awards.push(full.join('、')+' 好感度已满')
    }
    this.status=this.score+' 分 · 最佳 '+high
    this.note=[summary||'本局结束',...awards].join('　')
    life.record(this.game.name+' · '+this.score+' 分，'+this.note)
    this.beep(amount?880:277,.23)
  }
  advance(dt,keys){
    this.keys=keys;this.age+=dt
    while(dt>0&&!this.over){
      const step=Math.min(dt,1/60);dt-=step
      if(this.wait>0){
        this.wait=Math.max(0,this.wait-step)
        if(!this.wait){this.note='';const fn=this.next;this.next=null;fn?.()}
      }else{
        if(this.started){this.t+=step;this.elapsed+=step}
        if(this.pressed)this.held+=step
        this.rule.step?.(this,step)
      }
    }
  }
  draw(court){this.rule.draw(this,court)}
}
