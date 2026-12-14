import {landScale,districtPoint,rooms,roomAt,entrance,byId,objects,gatherings,fields,closest,route,dist,clamp,mod,canWalk,random} from './world.js'
import {weather,items,title,residents,workLines} from '../../shared/town-residents.mjs'
export {weather,items,title,residents}
export const raining=sky=>sky===2||sky===4
export const shelter=sky=>sky===3||raining(sky)
export const clock=t=>[Math.floor(mod(t,1440)/60),Math.floor(mod(t,60))].map(i=>String(i).padStart(2,'0')).join(':')
const stops=objects.filter(o=>['stall','pier','spring','bench','apple','board','wild','cat','park','duck','picnic','kite'].includes(o.kind))
export const fresh=()=>({minutes:8*60+24,mode:-1,wallet:28,bag:{seed:2,apple:2,bread:1},hero:{x:0,y:2},hearts:{},favours:{},used:{},plots:{},records:{},log:[],lamps:{},festival:false,speed:1,sound:true})
const blank=()=>({path:[],yaw:1,walking:false,step:0})
export const pathTo=(a,b)=>{a.path=route(a,b);a.walking=!!a.path.length}
export function walk(a,amount){
  a.walking=!!a.path.length
  while(a.path.length&&amount>0){
    const p=a.path[0],d=dist(a,p)
    if(d<.0001){a.path.shift();continue}
    const step=Math.min(d,amount)
    a.yaw=Math.atan2(p.y-a.y,p.x-a.x)
    a.x+=(p.x-a.x)*step/d;a.y+=(p.y-a.y)*step/d;a.step+=step;amount-=step
    if(step>=d)a.path.shift()
  }
}
export const jobsDone=s=>Object.values(s.favours).filter(n=>n===2).length
export const climate=(s,min=s.minutes)=>s.mode>=0?s.mode:[1,5,0,1,2,0,1,0,0,1,3,1,0,1,4,2][Math.floor(min/180)%16]
export const day=s=>Math.floor(s.minutes/1440)+1
// Three simultaneous outings. The pairings change at a common time rather
// than at each resident's staggered work shift.
const outings=[[0,1,3],[2,4,1],[0,2,3],[4,5,0]]
function programme(s){
  const t=mod(s.minutes,1440)
  if(t<450||t>=1260||shelter(climate(s))||s.festival&&t>=1080)return -1
  return t<630?0:t<810?1:t<1050?2:3
}
function meeting(s,p,slot){
  const d=day(s)-1
  const seat=mod(p.i-slot*6-d*5,24)
  if(seat>5)return
  const index=seat<3?seat:(seat+d)%3
  return gatherings[outings[slot][index]]
}
export function plan(s,p,slot=programme(s)){
  const h=mod(s.minutes-p.i%6*6,1440)/60,storm=shelter(climate(s))
  if(slot>=0){
    const spot=meeting(s,p,slot)
    if(spot)return ['play',spot.name+' · '+spot.event.activity,spot]
  }
  if(h<5.7||h>=21.4)return ['home','回家休息',byId[p.home]]
  if(s.festival&&h>=18&&!storm)return ['fair','参加灯会',objects[0]]
  if(h<7)return ['early','吃早饭',byId[p.i%2?'bread':'cafe']]
  if(storm)return ['rain','进屋避'+(raining(climate(s))?'雨':'雪'),h>17?byId[p.visit]:byId[p.work]]
  if((p.i>=20&&h>=8&&h<11.5)||h>=15.4&&h<17&&p.i%3===0){
    const game=fields[(day(s)+p.i+Math.floor(h/2))%fields.length]
    return ['play','去'+game.name,game]
  }
  if(h>=11.5&&h<13)return ['lunch','吃午饭',byId[['cafe','fish','inn','bread'][p.i%4]]]
  if(h<15.4&&!(p.i%4===1&&h>9&&h<10))return ['work',workLines[p.i],byId[p.work]]
  if(h<17.5)return ['visit','串门',byId[p.visit]]
  if(h<19)return ['dinner','吃晚饭',byId[['fish','home','inn','cafe'][p.i%4]]]
  return ['walk','散步',stops[p.i%stops.length]]
}
export class Life {
  constructor(data){
    this.s={...fresh(),...data};const s=this.s
    this.r=random(309+day(s))
    const saved=s.interior,room=rooms.find(r=>r.house.id===saved?.id)
    const outside=data?.hero&&!data.mapScale?districtPoint(s.hero.x,s.hero.y):s.hero
    s.mapScale=landScale
    const start=room&&Number.isFinite(saved.x)&&Number.isFinite(saved.y)?room.world(saved):outside
    this.hero={...blank(),...(canWalk(start.x,start.y)?{x:start.x,y:start.y}:closest(start)),color:0xed4c29,i:25}
    this.locate()
    this.people=residents.map(p=>{
      const goal=plan(s,p)[2],target=goal.door||goal
      const seated=goal.event?.seats[mod(p.i-(day(s)-1)*5,6)<3?0:1]
      const start=p.i%3===0?target:stops[(p.i*3+1)%stops.length]
      return {...p,...(seated||closest({x:start.x+this.r()*2-1,y:start.y+this.r()*2-1})),...blank(),wait:0,social:0,inside:false}
    })
    this.routeNPCs(true)
    for(const p of this.people)if(p.to?.event&&!p.path.length)this.join(p)
    for(const p of this.people)if(p.phase==='home'){Object.assign(p,closest(p.destination));p.path=[];p.inside=true;p.walking=false}
  }
  record(msg){
    const s=this.s
    s.log.unshift({t:clock(s.minutes),d:day(s),msg});s.log.length=Math.min(s.log.length,20)
  }
  add(k,n=1){
    this.s.bag[k]=(this.s.bag[k]||0)+n
    if(!this.s.bag[k])delete this.s.bag[k]
  }
  change(cost,earn,reward=0){
    const s=this.s
    if(s.wallet+reward<0)return false
    for(const [k,n] of Object.entries(cost))if((s.bag[k]||0)<n)return false
    for(const [k,n] of Object.entries(cost))this.add(k,-n)
    for(const [k,n] of Object.entries(earn))this.add(k,n)
    s.wallet+=reward;return true
  }
  today(k){return this.s.used[k]===day(this.s)}
  once(k){if(this.today(k))return false;this.s.used[k]=day(this.s);return true}
  bond(p,n){const h=this.s.hearts;h[p.id]=Math.min(10,(h[p.id]||0)+n)}
  deliver(p){
    if(this.s.favours[p.id]!==1||!this.change({[p.want]:1},{},12))return false
    this.s.favours[p.id]=2;this.bond(p,3)
    const n=jobsDone(this.s)
    this.record('帮'+p.name+'找到了'+title(p.want)+'，收到 12 枚铜币。')
    if(n===6){this.s.festival=true;this.record('河灯会筹备好了。晴朗的傍晚六点，大家在喷泉边碰头。')}
    return true
  }
  time(n){
    const s=this.s,old=s.minutes
    s.minutes+=n
    for(const crop of Object.values(s.plots)){
      if(crop.watered!=null)continue
      for(let t=Math.floor(old/180)*180;t<=s.minutes;t+=180){
        if(raining(climate(s,Math.max(old,t)))){crop.watered=Math.max(old,t);break}
      }
    }
    if(n>=30)this.routeNPCs(true)
  }
  guests(spot){
    return this.people.filter(p=>p.to===spot)
  }
  canInvite(){return programme(this.s)>=0}
  invitePair(spot){
    const {s}=this
    if(programme(s)<0||this.guests(spot).length)return []
    const pair=this.people.filter(p=>!p.to?.event&&this.invite!==p.id&&p!==this.speaker&&p!==this.target)
      .sort((a,b)=>dist(a,spot)-dist(b,spot)).slice(0,2)
    if(pair.length!==2)return []
    pair.forEach((p,index)=>{p.outing={spot,index,slot:programme(s),until:s.minutes+120}})
    this.routeNPCs()
    return pair
  }
  join(p){
    const other=this.people.find(q=>q!==p&&q.to===p.to&&!q.path.length)
    p.walking=false
    p.yaw=other?Math.atan2(other.y-p.y,other.x-p.x):Math.atan2(p.to.y-p.y,p.to.x-p.x)
    p.friend=other?.name||''
    p.social=other?1:0
  }
  routeNPCs(reset=false){
    const slot=programme(this.s)
    for(const p of this.people){
      if(this.target===p||this.speaker===p)continue
      if(this.invite===p.id){
        if(this.s.minutes<this.inviteUntil&&!shelter(climate(this.s)))continue
        this.invite=null;p.phase=null
      }
      if(p.outing&&(slot!==p.outing.slot||p.outing.until<=this.s.minutes))p.outing=null
      const spot=p.outing?.spot
      const [phase,task,goal]=spot?['play',spot.name+' · '+spot.event.activity,spot]:plan(this.s,p,slot)
      if(!reset&&p.phase===phase&&p.task===task&&p.goal===goal)continue
      p.phase=phase;p.task=task;p.goal=goal;p.wait=0;p.social=0;p.inside=false;p.friend=''
      this.go(p,goal)
    }
  }
  go(p,dest){
    const to=dest.door||dest
    const enter=dest.type==='house'&&(p.phase==='rain'||p.phase==='home'||p.phase==='work'&&p.i<20&&p.i!==7)
    const angle=this.r()*Math.PI*2,r=.52+this.r()*1.12
    p.to=dest;p.wait=0;p.indoorUntil=0
    if(dest.event){
      const side=p.outing?.index??(mod(p.i-(day(this.s)-1)*5,6)<3?0:1)
      p.destination=dest.event.seats[side]
    }else if(enter){
      const slots=rooms[dest.i].seats
      const used=new Set(this.people.filter(q=>q!==p&&q.to===dest).map(q=>q.destination))
      p.destination=slots.find(v=>!used.has(v))||slots[p.i%slots.length]
    }else p.destination={x:to.x+r*Math.cos(angle),y:to.y+r*Math.sin(angle)}
    p.inside=false;pathTo(p,p.destination)
  }
  visit(dest){
    this.target=dest
    let goal=dest
    if(dest.type==='house')goal=rooms[dest.i].entry
    if(dest.type==='person'){
      const d=dist(this.hero,dest)
      const indoor=roomAt(dest)
      if(indoor&&roomAt(this.hero)!==indoor)goal={x:dest.x,y:dest.y+.79}
      if(roomAt(this.hero)===indoor){
        if(d<1.55){this.hero.path=[];return}
        if(d>1.7)goal={x:dest.x+(this.hero.x-dest.x)/d,y:dest.y+(this.hero.y-dest.y)/d}
      }
    }
    pathTo(this.hero,goal)
    if(dest.type==='person'&&roomAt(this.hero.path.at(-1)||this.hero)!==roomAt(dest))pathTo(this.hero,dest)
  }
  locate(){
    const {hero,s}=this
    if(s.playing){
      const site=gatherings.find(o=>o.id===s.playing.id)
      if(site&&s.minutes<s.playing.until&&dist(hero,site.door)<1.26&&!shelter(climate(s))){
        hero.performing=site.kind;hero.yaw=Math.atan2(site.y-hero.y,site.x-hero.x)
      }else{hero.performing=null;delete s.playing}
    }
    this.room=roomAt(hero)
    // Blend walking speed over the approach and the first steps on the mat.
    this.threshold=this.room||entrance(hero)
    const door=this.threshold?.house
    const t=door?clamp((door.y+door.d/2+.67-hero.y)/1.67,0,1):0
    this.indoorPace=t*t*(3-2*t)
    s.hero={x:hero.x,y:hero.y}
    if(this.room)s.interior={id:this.room.house.id,...this.room.local(hero)}
    else if(s.interior)delete s.interior
  }
  manual(dx,dy,dt){
    const speed=6.6-3.45*this.indoorPace,p=this.hero,k=dt*speed/Math.max(.01,Math.hypot(dx,dy))
    this.target=null;p.path=[]
    const x=p.x,y=p.y,steps=Math.ceil(dt*25)||1
    for(let j=0;j<steps;j++){
      if(canWalk(p.x+dx*k/steps,p.y))p.x+=dx*k/steps
      if(canWalk(p.x,p.y+dy*k/steps))p.y+=dy*k/steps
    }
    const distance=Math.hypot(p.x-x,p.y-y)
    p.step+=distance
    p.walking=distance>.0001
    p.yaw=p.walking?Math.atan2(p.y-y,p.x-x):Math.atan2(dy,dx)
  }
  stepTown(dt){
    const s=this.s,sim=dt*s.speed
    if(sim){
      this.time(sim*1.6)
      this.routeNPCs()
      for(const p of this.people){
        if(this.target===p||this.speaker===p){p.walking=false;continue}
        if(p.inside){
          p.walking=false
          if(!p.indoorUntil||p.indoorUntil>s.minutes)continue
          this.go(p,stops[Math.floor(this.r()*stops.length)])
          continue
        }
        if(p.to.event&&!p.path.length){this.join(p);continue}
        if(p.social>0){p.social-=sim;p.walking=false;continue}
        if(p.path.length){walk(p,sim*(1.54+p.i%5*.18));continue}
        p.walking=false
        if(this.invite===p.id){p.wait=2;continue}
        if(p.phase==='home'||p.phase==='rain'){p.inside=true;continue}
        if(p.to===p.goal&&p.phase==='work'&&p.i<20&&p.i!==7&&!p.wait){
          p.inside=true;p.indoorUntil=s.minutes+18+this.r()*23;continue
        }
        if(!p.wait){
          p.wait=3+this.r()*10
          const other=this.people.find(q=>q!==p&&q!==this.target&&q!==this.speaker&&!q.to?.event&&!q.inside&&!q.walking&&q.social<=0&&dist(p,q)<2.7)
          if(other){
            p.yaw=Math.atan2(other.y-p.y,other.x-p.x);other.yaw=p.yaw+Math.PI
            p.social=other.social=2.6;p.friend=other.name;other.friend=p.name
          }
        }
        p.wait-=sim
        if(p.wait<=0){
          if(p.to!==p.goal)this.go(p,p.goal)
          else if(this.r()<.58)this.go(p,stops[Math.floor(this.r()*stops.length)])
          else this.go(p,p.goal)
        }
      }
    }
  }
  update(dt,dx=0,dy=0){
    this.stepTown(dt)
    if(dx||dy)this.manual(dx,dy,dt)
    else walk(this.hero,dt*(7.6-3.65*this.indoorPace))
    this.locate()
    if(this.target&&!this.hero.path.length){
      const dest=this.target;this.target=null
      this.hero.walking=false
      const b=dest.type==='house'?rooms[dest.i].entry:dest
      if(dist(this.hero,closest(b.door||b))>(dest.type==='person'?2.25:.95))return {type:'blocked'}
      if(dest.type==='person')dest.yaw=Math.atan2(this.hero.y-dest.y,this.hero.x-dest.x)
      return dest
    }
    return null
  }
}
