import {random} from './world.js'
import {day,climate,title} from './life.js'
import {bowls,dive,washing,skate} from './sports.js'
import {tennis,beach,cricket,snow} from './matches.js'
import {fishing,apples,boat,bells} from './riverside.js'

// Camera offsets are relative to the playable surface, including the height
// of the roof. These are framing targets, not separate maps.
const formats={
  balote:[bowls,0,0,1.1,2.22],
  'stari-most':[dive,-3.6,0,2.21,2.32],
  laundry:[washing,0,0,11,3.04],
  'tie-break':[tennis,0,0,1.35,1.86],
  'mini-ramp':[skate,0,0,3.25,2.05],
  frescobol:[beach,0,0,1.83,2.32],
  cricket:[cricket,0,0,1.49,2.04],
  'snowball-fight':[snow,0,0,1.04,2.02],
  angle:[fishing,.14,2.48,.92,2.65],
  orchard:[apples,1.34,1.64,2.7,2.59],
  slalom:[boat,0,0,.21,2.06],
  chime:[bells,0,0,1.98,2.25]
}
const prizes={angle:['fish',1],orchard:['apple',4],slalom:['shell',4],chime:['paper',1]}
export class Arcade{
  constructor(game,life,beep,seed=Math.random()*1e7|0){
    this.game=game;this.id=game.id;this.life=life;this.beep=beep
    const [rule,x,y,z,scale]=formats[this.id]
    this.rule=rule;this.focus=[x,y,z,scale]
    this.rand=random(seed+day(life.s)*711+game.i)
    this.score=0;this.turn=0;this.t=0;this.age=0;this.held=0
    this.note='';this.hint=game.help;this.status='';this.meter=null
    this.wait=0;this.over=false;this.pressed=false;this.keys=new Set()
    this.started=false;this.elapsed=0
    rule.init(this)
  }
  get sky(){return climate(this.life.s)}
  get weather(){return this.rule.weather?.(this)??this.sky}
  get camera(){
    const [x,y,z,scale]=this.rule.camera?.(this)||this.focus
    return {cx:this.game.x+x-z*1.224745,cy:this.game.y+y-z*1.224745,scale}
  }
  get message(){return this.note||this.hint}
  get stats(){return this.status||this.score+' 分'}
  axis(a,b,c,d){
    return Number(this.keys.has(b)||this.keys.has(d))-Number(this.keys.has(a)||this.keys.has(c))
  }
  get horizontal(){return this.axis('ArrowLeft','ArrowRight','KeyA','KeyD')}
  get vertical(){return this.axis('ArrowUp','ArrowDown','KeyW','KeyS')}
  // The pointer is unprojected onto the same horizontal plane as the prop.
  point(view,q){
    if(!q)return null
    const v=view.unproject(q.sx,q.sy),g=this.game
    // The games that measure drag length and lanes use the reference screen.
    // Ground picking above uses the actual camera, including its transition.
    const center=view.project(view.cx,view.cy)
    const sx=180+(q.sx-center.sx)/view.playFit,sy=140+(q.sy-center.sy)/view.playFit
    return {sx,sy,at(z=0){return [v.x-g.x+1.224745*z,v.y-g.y+1.224745*z,z]}}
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
    this.pressed=false;this.held=0;this.drag=null;this.meter=null
    this.rule.cancel?.(this)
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
