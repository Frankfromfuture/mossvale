import {nowDoing,profile,specialId,timeOffset,townPerson,interests} from '../../shared/town-special.mjs'
import {appearance,overrides} from './guest-look.js'
import {remember,letters,together,releaseFriend} from './company.js'
import {oldFrontage,landScale,districtPoint,rooms,roomAt,entrance,byId,objects,gatherings,fields,closest,route,dist,clamp,mod,canWalk,random} from './world.js'
import {visitors,wander} from './caravans.js'
import {items,title,startFarm,advanceFarm,dateOf} from './farm.js'
import {farmEntry,resurvey,site,inFarm} from './highland.js'
import {weather,residents,workLines} from '../../shared/town-residents.mjs'
export {weather,items,title,residents}
export const raining=sky=>sky===2||sky===4
export const shelter=sky=>sky===3||raining(sky)
export const clock=t=>[Math.floor(mod(t,1440)/60),Math.floor(mod(t,60))].map(i=>String(i).padStart(2,'0')).join(':')
const stops=objects.filter(o=>!inFarm(o.x,o.y)&&['stall','pier','spring','bench','apple','board','wild','cat','park','duck','picnic','kite'].includes(o.kind))
export const fresh=()=>({minutes:8*60+24,mode:-1,wallet:28,bag:{seed:2,apple:2,bread:1},hero:{x:farmEntry.x,y:farmEntry.y},hearts:{},favours:{},used:{},plots:{},records:{},log:[],lamps:{},festival:false,friends:{},cottage:{shelf:['lamp','','','','',''],rug:0,bedding:1,wall:2,curtains:0,table:0},album:[],speed:1,sound:true})
const blank=()=>({path:[],yaw:1,walking:false,step:0,level:0,rise:0})
// A flight is part of the walking route. Re-routing on a step first finishes
// the current flight, so the walker always rejoins the grid at a landing.
export function pathTo(a,b,level=b.level||0,publicOnly=false){
  const target=b.door||b
  if(publicOnly&&inFarm(target.x,target.y)){
    b=closest(target,true)
    level=0
  }
  const path=[]
  let here=a,at=a.level||0
  if(a.flight){
    for(const node of a.path){
      path.push(node)
      if(node.end){here=node;at=node.flight.to;break}
    }
  }
  const origin=roomAt(here),dest=roomAt(b.door||b)
  const climb=(room,dir)=>{
    const up=dir>0,low=up?at:at-1
    const start=closest(room.landings[up?0:1]),end=closest(room.landings[up?1:0])
    path.push(...route(here,start,publicOnly))
    const flight={to:at+dir,start,from:at}
    for(let i=0;i<=10;i++){
      const f=up?i/10:1-i/10
      const x=room.flightX(low)
      path.push({...room.world({x,y:2.14-f*4.28}),flight,rise:(low+f)*room.pitch,level:low})
    }
    at+=dir;here=end
    path.push({...end,flight,level:at,rise:at*room.pitch,end:true})
  }
  if(origin)while(at>(origin===dest?level:0))climb(origin,-1)
  if(dest)while(at<level)climb(dest,1)
  path.push(...route(here,b,publicOnly))
  a.path=path;a.walking=!!path.length
}
export function walk(a,amount){
  a.walking=!!a.path.length
  while(a.path.length&&amount>0){
    const p=a.path[0],dz=p.flight?p.rise-a.rise:0
    const d=Math.hypot(p.x-a.x,p.y-a.y,dz)
    if(d<.0001){a.path.shift();continue}
    const step=Math.min(d,amount)
    a.yaw=Math.atan2(p.y-a.y,p.x-a.x)
    a.x+=(p.x-a.x)*step/d;a.y+=(p.y-a.y)*step/d;a.step+=step;amount-=step
    if(p.flight){
      a.flight=p.end&&step>=d?null:p.flight
      a.level=p.level;a.rise+=dz*step/d
      if(step>=d)a.rise=p.rise
    }
    if(step>=d)a.path.shift()
  }
}
export const jobsDone=s=>Object.values(s.favours).filter(n=>n===2).length
const weatherCycle=[1,5,0,1,2,0,1,0,0,1,3,1,0,1,4,2]
export function climate(s,min=s.minutes){
  if(s.mode>=0)return s.mode
  const dayIndex=Math.floor(min/1440),sky=weatherCycle[Math.floor(min/180)%16]
  const winter=Math.floor(dayIndex/12)%4===3
  if(winter)return raining(sky)?3:sky
  if(sky===3)return 5
  return raining(sky)&&[0,2,5].includes(dayIndex%7)?0:sky
}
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
export const farmMember=p=>p.home==='farmstead'||p.work==='farmstead'
const hasPass=(s,p)=>farmMember(p)||s.farmGuests?.includes(p.id)
export function plan(s,p,slot=programme(s)){
  if(p.i>=residents.length&&p.profile){
    const minute=Math.floor(s.minutes),sky=climate(s)
    if(p.agenda?.minute!==minute||p.agenda.sky!==sky||p.agenda.festival!==s.festival){
      const [,phase,site,task]=nowDoing(p.profile,minute%1440,day(s),sky)
      const fair=s.festival&&minute%1440>=1080&&phase!=='home'&&!shelter(sky)
      p.agenda={minute,sky,festival:s.festival,plan:fair?['fair','参加灯会',objects[0]]:[phase,task,byId[site]]}
    }
    return p.agenda.plan
  }
  const h=mod(s.minutes-p.i%6*6-timeOffset(p.profile?.clock),1440)/60,storm=shelter(climate(s))
  if(slot>=0){
    const spot=meeting(s,p,slot)
    if(spot)return ['play',spot.name+' · '+spot.event.activity,spot]
  }
  if(h<5.7||h>=21.4)return ['home','回家休息',byId[p.home]]
  if(s.festival&&h>=18&&!storm)return ['fair','参加灯会',objects[0]]
  if(h<7)return ['early','吃早饭',byId[p.i%2?'bread':'cafe']]
  if(storm)return ['rain','进屋避'+(raining(climate(s))?'雨':'雪'),h>17?byId[p.visit]:byId[p.work]]
  const turn=(p.i+day(s)*5)%24
  if(dateOf(day(s)).date===10&&h>=10&&h<18&&turn<13)return ['visit','去风谷集看花车',turn%2?site.parade:site.trade]
  if(h>=8&&h<11.5&&turn<6){
    if(!hasPass(s,p)){
      if(turn===0)return ['visit','去种行取种子',byId.nursery]
      if(turn===4)return ['visit','去牧社买牛奶',byId.dairy]
    }
    const [spot,task]=[[site.ship,'帮农庄装车'],[site.seedbar,'挑选菜种'],[site.grove,'去松林收柴'],[site.trade,'在集市买菜'],[site.well,'来农庄打水'],[site.bistro,'逛野餐摊']][turn]
    return ['visit',task,spot]
  }
  if(h>=14&&h<17&&turn>=12&&turn<18){
    const house=byId[['sawyer','fieldlab','dairy','oven','loom','fairhall'][turn-12]]
    return ['visit','去'+house.name,house]
  }
  if((p.i>=20&&h>=8&&h<11.5)||h>=15.4&&h<17&&p.i%3===0){
    const game=fields[(day(s)+p.i+Math.floor(h/2))%fields.length]
    return ['play','去'+game.name,game]
  }
  if(h>=11.5&&h<13)return ['lunch','吃午饭',byId[['cafe','fish','inn','bread','fondue','pizzeria','quaygrill'][(p.i+day(s))%7]]]
  if(h<15.4&&!(p.i%4===1&&h>9&&h<10))return ['work',p.workTask||workLines[p.i],byId[p.work]]
  if(h<17.5){
    if(p.profile?.details.likes){
      const likes=p.profile.likes,[place,task]=interests[likes[(day(s)-1)%likes.length]]
      return ['visit',task,byId[place]]
    }
    return ['visit','串门',byId[p.visit]]
  }
  if(h<19)return ['dinner','吃晚饭',byId[['fish','bread','inn','cafe','quaygrill','fondue','pizzeria'][(p.i+day(s)+2)%7]]]
  if(h<21&&[11,15,22].includes(p.i))return ['visit','去酒吧听唱片',byId.bluehour]
  return ['walk','散步',stops[p.i%stops.length]]
}
export class Life {
  constructor(data){
    this.s={...fresh(),...data};const s=this.s
    startFarm(s)
    this.visitors=visitors(s)
    if(raining(climate(s)))advanceFarm(this,s.minutes,s.minutes,()=>true)
    this.r=random(309+day(s))
    s.postAt??=s.minutes+35
    const saved=s.interior,room=rooms.find(r=>r.house.id===saved?.id)
    let outside=s.hero
    if(data?.hero&&!(data.townPlan>=2))outside=resurvey(data.mapScale?s.hero:districtPoint(s.hero.x,s.hero.y))
    if(data?.hero&&!(data.townPlan>=3)){
      // Stay at the same activity if the player saved on the former court
      // or right at a market counter. Interior coordinates still take priority.
      if(Math.abs(outside.x+8.8)<6.45&&Math.abs(outside.y+44)<4.7)outside=fields[7].door
      for(const [id,x,y] of [['seedbar',34.1,-71.19],['trade',39.325,-70.2],['parade',34.1,-64.51],['bistro',40.7,-64.56]]){
        if(Math.hypot(outside.x-x,outside.y-y)<1.6)outside=site[id].door
      }
    }
    if(data?.hero&&!room){
      // Only move players who stopped at a counter, the market stop or the hall door.
      if(data.townPlan===3||data.townPlan===4){
        const previous=data.townPlan===3
          ?{parade:[-10,-5.5],bistro:[-6.5,-6.5],seedbar:[-1.5,-6.5],trade:[2.5,-6.5],stop:[-11.88,-5.61]}
          :{parade:[-12.96,-8.42],bistro:[-6.61,-9.04],seedbar:[3.91,-9.19],trade:[8.11,-10.27],stop:[-12,-6.27]}
        previous.fairhall=[-9,-40.09]
        for(const [id,[x,y]] of Object.entries(previous)){
          if(Math.hypot(x-outside.x,y-outside.y)>=.75)continue
          outside=id==='stop'?objects.find(o=>o.name==='风谷集站'):(site[id]||byId[id]).door
          break
        }
      }
      if(!(data.townPlan>=6))outside=oldFrontage(outside,data.townPlan>=4)
    }
    if(!room&&data?.hero&&!(data.townPlan>=7)){
      const venue=roomAt(outside)?.house
      if(venue?.menu)outside=venue.door
    }
    s.townPlan=7
    s.mapScale=landScale
    const start=room&&Number.isFinite(saved.x)&&Number.isFinite(saved.y)?room.world(saved):outside
    this.hero={...blank(),...(canWalk(start.x,start.y)?{x:start.x,y:start.y}:closest(start)),color:0xed4c29,i:25}
    if(room&&roomAt(this.hero)===room&&Number.isInteger(saved.level)&&room.floors[saved.level]){
      this.hero.level=saved.level;this.hero.rise=room.floors[saved.level].z
    }
    this.locate()
    // A legacy personal character keeps its id and position after the original
    // 24 slots. Photos refer to slots; friendship and errands refer to ids.
    const savedEdits=s.edits||{},roster=[...residents]
    const legacy=s.special||Object.values(savedEdits).find(r=>specialId.test(r?.id))
    const extra=profile(legacy)
    if(extra&&specialId.test(extra.id))roster.push(townPerson(extra))
    s.farmGuests=roster.filter(p=>Array.isArray(s.farmGuests)&&s.farmGuests.includes(p.id)).map(p=>p.id)
    s.edits={}
    delete s.special
    const names=new Set()
    this.people=roster.map(base=>{
      const raw=base.i===residents.length?legacy:savedEdits[base.id]
      const info=raw?.id===base.id?profile(raw):null
      let p=base
      if(info&&!names.has(info.name)){
        const look=overrides(raw.look)
        s.edits[base.id]={...info,look}
        p={...townPerson(info),...appearance(info,look)}
      }
      names.add(p.name)
      const goal=plan(s,p)[2],target=goal.door||goal
      const seated=goal.event?.seats[mod(p.i-(day(s)-1)*5,6)<3?0:1]
      const start=p.i%3===0?target:stops[(p.i*3+1)%stops.length]
      return {...p,...(seated||closest({x:start.x+this.r()*2-1,y:start.y+this.r()*2-1},!hasPass(s,p))),...blank(),wait:0,social:0,inside:false}
    })
    s.stars=this.people.filter(p=>Array.isArray(s.stars)&&s.stars.includes(p.id)).map(p=>p.id)
    this.assignBedrooms()
    this.routeNPCs(true)
    for(const p of this.people)if(p.to?.event&&!p.path.length)this.join(p)
    for(const p of this.people)if(p.phase==='home'){
      Object.assign(p,closest(p.destination,!hasPass(s,p)))
      p.level=p.bedroom;p.rise=rooms[p.to.i].floors[p.level].z
      p.path=[];p.inside=true;p.walking=false
    }
  }
  assignBedrooms(){
    const occupied=new Map()
    for(const p of this.people){
      const room=rooms[byId[p.home].i],n=occupied.get(room)||0
      const floor=room.floors.length>1?1+n%(room.floors.length-1):0
      if(p.phase==='home'&&p.bedroom!==floor)p.phase=null
      p.bedroom=floor
      occupied.set(room,n+1)
    }
  }
  setResident(info,custom){
    const p=this.people.find(q=>q.id===info.id)
    if(!p||this.people.some(q=>q!==p&&q.name===info.name))return false
    if(p.i===residents.length&&this.s.favours[p.id])info={...info,errand:p.want}
    const look=overrides(custom),next=townPerson(info)
    for(const q of this.people)if(q.friend===p.name)q.friend=info.name
    this.s.edits[p.id]={...info,look}
    Object.assign(p,next,appearance(info,look),{agenda:null})
    this.assignBedrooms()
    this.routeNPCs()
    return true
  }
  starred(p){return this.s.stars.includes(p.id)}
  toggleStar(p){
    if(this.starred(p))this.s.stars=this.s.stars.filter(id=>id!==p.id)
    else this.s.stars.push(p.id)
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
    remember(this,p,'wish');this.s.favours[p.id]=2;this.bond(p,3)
    const n=jobsDone(this.s)
    this.record('帮'+p.name+'找到了'+title(p.want)+'，收到 12 枚铜币。')
    if(n===6){this.s.festival=true;this.record('河灯会筹备好了。晴朗的傍晚六点，大家在喷泉边碰头。')}
    return true
  }
  time(n){
    const s=this.s,old=s.minutes
    // The stones dry over 45 game minutes. Keep the end of the most recent
    // shower with the clock, including jumps across a forecast boundary.
    const end=old+n
    if(raining(climate(s,end)))s.lastRain=end
    else if(s.mode<0){
      const boundary=Math.floor(end/180)*180
      if(old<boundary&&raining(climate(s,boundary-1)))s.lastRain=boundary
    }
    s.minutes=end
    advanceFarm(this,old,end,t=>raining(climate(s,t)))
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
    const pair=this.people.filter(p=>p!==this.company?.person&&!p.to?.event&&this.invite!==p.id&&p!==this.speaker&&p!==this.target)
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
  canEnterFarm(p){
    return p===this.hero||this.company?.person===p||hasPass(this.s,p)
  }
  toggleFarmGuest(p){
    const {farmGuests}=this.s
    const i=farmGuests.indexOf(p.id)
    if(i<0)farmGuests.push(p.id)
    else farmGuests.splice(i,1)
    // Replan even when the current destination did not change. A previous
    // route to the market may have used the farm as a shortcut.
    p.phase=null
    this.routeNPCs()
    return i<0
  }
  routeNPCs(reset=false){
    const slot=programme(this.s)
    for(const p of this.people){
      if(p===this.company?.person||this.target===p||this.speaker===p)continue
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
    const enter=dest.type==='house'&&(dest.menu||p.phase==='rain'||p.phase==='home'||p.phase==='work'&&(p.i>=residents.length||p.i<20&&p.i!==7||p.work!==residents[p.i].work))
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
    p.inside=false;pathTo(p,p.destination,p.phase==='home'?p.bedroom:0,!this.canEnterFarm(p))
  }
  stand(all=false){
    this.appointment=null
    this.hero.rest=null
    if(all||!['walk','lantern'].includes(this.company?.act))releaseFriend(this)
    if(all)this.hero.lantern=false
  }
  visit(dest){
    this.stand(dest===this.company?.person)
    this.target=dest
    let goal=dest.landing||(dest.type==='acre'&&dest.door)||dest
    if(dest.type==='house')goal=rooms[dest.i].entry
    if(dest.type==='person'||dest.type==='visitor'){
      const d=dist(this.hero,dest)
      const indoor=roomAt(dest)
      if(indoor&&roomAt(this.hero)!==indoor)goal={x:dest.x,y:dest.y+.79}
      if(roomAt(this.hero)===indoor&&this.hero.level===dest.level&&!this.hero.flight){
        if(d<1.55){this.hero.path=[];return}
        if(d>1.7)goal={x:dest.x+(this.hero.x-dest.x)/d,y:dest.y+(this.hero.y-dest.y)/d}
      }
    }
    pathTo(this.hero,goal,dest.landing?.level??dest.level??0)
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
    if(this.room)s.interior={id:this.room.house.id,level:hero.flight?.from??hero.level,...this.room.local(hero.flight?.start||hero)}
    else if(s.interior)delete s.interior
  }
  manual(dx,dy,dt){
    const speed=6.6-3.45*this.indoorPace,p=this.hero,k=dt*speed/Math.max(.01,Math.hypot(dx,dy))
    this.target=null;p.path=[]
    const allowed=(x,y)=>canWalk(x,y)&&(!p.level||roomAt({x,y})===this.room)
    const x=p.x,y=p.y,steps=Math.ceil(dt*25)||1
    for(let j=0;j<steps;j++){
      if(allowed(p.x+dx*k/steps,p.y))p.x+=dx*k/steps
      if(allowed(p.x,p.y+dy*k/steps))p.y+=dy*k/steps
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
      wander(this,sim,walk)
      this.routeNPCs()
      for(const p of this.people){
        if(p===this.company?.person)continue
        if(this.target===p||this.speaker===p){p.walking=false;continue}
        if(p.inside){
          p.walking=false
          if(!p.indoorUntil||p.indoorUntil>s.minutes)continue
          this.go(p,stops[Math.floor(this.r()*stops.length)])
          continue
        }
        if(p.to.event&&!p.path.length){this.join(p);continue}
        if(p.social>0){p.social-=sim;p.walking=false;continue}
        if(p.path.length){walk(p,sim*(p.i>=residents.length?1.97*p.style.stride:1.54+p.i%5*.18));continue}
        p.walking=false
        if(this.invite===p.id){p.wait=2;continue}
        if(p.phase==='home'||p.phase==='rain'||p.i>=residents.length&&p.phase==='work'){p.inside=true;continue}
        if(p.to===p.goal&&p.phase==='work'&&p.i<20&&p.i!==7&&!p.wait){
          p.inside=true;p.indoorUntil=s.minutes+18+this.r()*23;continue
        }
        if(!p.wait){
          p.wait=3+this.r()*10
          const other=this.people.find(q=>q!==this.company?.person&&q!==p&&q.level===p.level&&q!==this.target&&q!==this.speaker&&!q.to?.event&&!q.inside&&!q.walking&&q.social<=0&&dist(p,q)<2.7)
          if(other){
            p.yaw=Math.atan2(other.y-p.y,other.x-p.x);other.yaw=p.yaw+Math.PI
            p.social=other.social=2.6;p.friend=other.name;other.friend=p.name
          }
        }
        p.wait-=sim
        if(p.wait<=0){
          if(p.i>=residents.length||p.to!==p.goal)this.go(p,p.goal)
          else if(this.r()<.58)this.go(p,stops[Math.floor(this.r()*stops.length)])
          else this.go(p,p.goal)
        }
      }
    }
  }
  update(dt,dx=0,dy=0){
    if(dx||dy)this.stand()
    this.stepTown(dt)
    if((dx||dy)&&!this.hero.flight)this.manual(dx,dy,dt)
    else walk(this.hero,dt*(7.6-3.65*this.indoorPace))
    this.locate()
    together(this,dt)
    if(!this.speaker&&!this.target)letters(this)
    if(this.target&&!this.hero.path.length){
      const dest=this.target;this.target=null
      this.hero.walking=false
      if(dest.steps)return dest
      const b=dest.type==='house'?rooms[dest.i].entry:dest
      if(dist(this.hero,closest(b.door||b))>((dest.type==='person'||dest.type==='visitor')?2.25:.95))return {type:'blocked'}
      if(dest.type==='person')dest.yaw=Math.atan2(this.hero.y-dest.y,this.hero.x-dest.x)
      return dest
    }
    return null
  }
}
