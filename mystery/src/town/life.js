import {loadYard} from './yard-world.js'
import {kinship} from '../../shared/town-family.mjs'
import {profile,specialId,townPerson,homes,residentHomes} from '../../shared/town-special.mjs'
import {readCloset} from './boutique.js'
import {playerProfile,traveller} from './player.js'
import {appearance,overrides} from './guest-look.js'
import {remember,letters,together,releaseFriend} from './company.js'
import {loadHouse} from './farm-house.js'
import {syncFarmhouse,oldFrontage,landScale,districtPoint,rooms,roomAt,entrance,byId,objects,gatherings,fields,closest,floorPath,floorPoint,canStand,dist,clamp,mod,hash,random} from './world.js'
import {settleCats,saveCats,roam} from './farm-cat.js'
import {shift,workCounter,guestService} from './river-inn.js'
import {checkIns,visitPlan,guestArrival} from './caravans.js'
import {mealMotionSpeed} from './motion.js'
import {bedFor,tuckIn,rise} from './bedtime.js'
import {practiceSpot} from './practice.js'
import {station} from './household.js'
import {nextStop} from './stroll.js'
import {items,title,startFarm,advanceFarm} from './farm.js'
import {farmEntry,resurvey,site,inFarm} from './highland.js'
import {smallTalk,endChat} from './smalltalk.js'
import {openBook,current,rollDay,payroll,attend,befriend} from './livelihood.js'
import {weather,residents,originalCount} from '../../shared/town-residents.mjs'
export {weather,items,title,residents}
export const clockRates=[1,2,3]
export const raining=sky=>sky===2||sky===4
export const shelter=sky=>sky===3||raining(sky)
export const clock=t=>[Math.floor(mod(t,1440)/60),Math.floor(mod(t,60))].map(i=>String(i).padStart(2,'0')).join(':')
const stops=objects.filter(o=>!inFarm(o.x,o.y)&&['stall','pier','spring','bench','apple','board','wild','park','duck','picnic','kite'].includes(o.kind))
export const fresh=()=>({minutes:8*60+24,mode:-1,wallet:28,bag:{seed:2,apple:2,bread:1},hero:{x:farmEntry.x,y:farmEntry.y},heartScale:100,hearts:{},favours:{},used:{},plots:{},records:{},log:[],lamps:{},festival:false,friends:{},cottage:{shelf:['lamp','','','','',''],rug:0,bedding:1,wall:2,curtains:0,table:0},album:[],speed:1,sound:true})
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
    const terrace=low+1===room.terrace?.level?room.terrace:null
    const upper=terrace?.entry??room.landings[1],lower=room.landings[0]
    const start=floorPoint(up?lower:upper,at),end=floorPoint(up?upper:lower,at+dir)
    const bottom=low*room.pitch,top=terrace?.z??(low+1)*room.pitch
    path.push(...floorPath(here,start,at,publicOnly))
    const flight={to:at+dir,start,from:at}
    for(let i=0;i<=10;i++){
      const f=up?i/10:1-i/10
      const x=room.flightX(low)
      path.push({...room.world({x,y:2.14-f*4.28}),flight,rise:bottom+f*(top-bottom),level:low})
    }
    at+=dir;here=end
    path.push({...end,flight,level:at,rise:up?top:bottom,end:true})
  }
  if(origin)while(at>(origin===dest?level:0))climb(origin,-1)
  if(dest)while(at<level)climb(dest,1)
  path.push(...floorPath(here,b,at,publicOnly))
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
  return amount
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
function programme(s){
  const t=mod(s.minutes,1440)
  if(t<450||t>=1260||shelter(climate(s))||s.festival&&t>=1080)return -1
  return t<630?0:t<810?1:t<1050?2:3
}
function meetingSeat(s,p,spot){
  if(p.i>=originalCount)return closest({x:spot.x+(p.i-originalCount)*1.5,y:spot.y+1.8},true)
  return spot.event.seats[mod(p.i-(day(s)-1)*5,6)<3?0:1]
}
export const farmMember=p=>p.home==='farmstead'||p.work==='farmstead'
const hasPass=(s,p)=>farmMember(p)||s.farmGuests?.includes(p.id)
export function plan(s,p){
  const row=current(s,p,shelter(climate(s)))
  return [row.phase,row.task,row.place]
}
export class Life {
  constructor(data){
    this.s={...fresh(),...data};const s=this.s
    // Old saves used ten hearts. Convert only player bonds, never household links.
    const scale=data?.heartScale===100||Object.values(s.hearts||{}).some(n=>n>10)?1:10
    s.heartScale=100
    s.hearts=Object.fromEntries(Object.entries(s.hearts||{}).map(([id,n])=>
      [id,clamp(Math.round(Number(n)||0)*scale,0,100)]))
    settleCats(s)
    // Only explicitly selected rates survive reloads, not legacy speed values.
    if(!clockRates.includes(s.clockRate))s.clockRate=1
    s.speed=s.speed===0?0:s.clockRate
    this.conversations=[]
    const priorFarm=!!s.farm||s.interior?.id==='farmstead'
    startFarm(s)
    loadYard(s.farm)
    s.farm.house=loadHouse(s.farm.house,priorFarm)
    syncFarmhouse(s.farm.house)
    if(s.interior?.id==='farmstead'&&s.interior.level>=s.farm.house.levels)s.interior.level=0
    s.accounts={...data?.accounts}
    s.visits={...data?.visits}
    s.riverInn={balance:0,worker:null,...data?.riverInn}
    this.visitors=[]
    if(raining(climate(s)))advanceFarm(this,s.minutes,s.minutes,()=>true)
    this.r=random(309+day(s))
    s.postAt??=s.minutes+35
    const saved=s.interior,room=rooms.find(r=>!r.house.removed&&r.house.id===saved?.id)
    // Older saves with a fifth guest floor still belong in a room.
    if(room?.terrace&&saved.level>=room.floors.length)
      saved.level=saved.terrace?room.terrace.level:room.floors.length-1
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
    // An outdoor save on the old cricket strip can now fall inside the
    // shop. Keep it on the same street. Saved interiors follow their room id.
    if(!room&&data?.hero&&!(data.townPlan>=8)&&roomAt(outside)?.house.id==='shellshop'){
      outside=byId.shellshop.door
    }
    // The school extends a little beyond the former restaurant's walls.
    if(!room&&data?.hero&&!(data.townPlan>=9)&&roomAt(outside)?.house===byId.school){
      outside=byId.school.door
    }
    s.townPlan=9
    s.mapScale=landScale
    const start=room&&Number.isFinite(saved.x)&&Number.isFinite(saved.y)?room.world(saved):outside
    s.player=playerProfile(s.player)
    s.closet=readCloset(s.player,s.closet)
    this.hero={...blank(),...(canStand(start,saved?.level)?{x:start.x,y:start.y}:floorPoint(start,saved?.level)),...traveller(s.player),i:25}
    const floor=room&&(room.floors[saved.level]??(saved.terrace&&room.terrace))
    if(floor&&roomAt(this.hero)===room&&Number.isInteger(saved.level)){
      this.hero.level=saved.level;this.hero.rise=floor.z
    }
    this.locate()
    // Older photos and letters stored the player's custom resident in slot 24.
    const savedEdits=s.edits||{},roster=[...residents]
    const legacy=s.special||Object.values(savedEdits).find(r=>specialId.test(r?.id))
    const extra=profile(legacy)
    if(extra&&specialId.test(extra.id)){
      const old=s.customSlot??originalCount
      if(old!==roster.length){
        if(s.note?.who===old)s.note.who=roster.length
        for(const pic of s.album){
          pic.friends=pic.friends.map(i=>i===old?roster.length:i)
          if(pic.mail?.who===old)pic.mail.who=roster.length
        }
      }
      s.customSlot=roster.length
      roster.push(townPerson(extra))
    }
    s.farmGuests=roster.filter(p=>Array.isArray(s.farmGuests)&&s.farmGuests.includes(p.id)).map(p=>p.id)
    s.edits={}
    delete s.special
    const names=new Set()
    this.people=roster.map(base=>{
      const raw=base.i===residents.length?legacy:savedEdits[base.id]
      const info=raw?.id===base.id?profile(raw):null
      let p={...base}
      if(info&&!names.has(info.name)){
        const look=overrides(raw.look)
        s.edits[base.id]={...info,look}
        p={...base,...townPerson(info),...appearance(info,look)}
      }
      names.add(p.name)
      p.kin=kinship(p.id)
      openBook(s,p)
      const {place:goal,kind}=current(s,p,shelter(climate(s))),target=goal.door||goal
      const seated=goal.event&&meetingSeat(s,p,goal)
      if(!goal.removed&&kind==='work'){
        return {...p,...closest(rooms[goal.i].seats[0],!hasPass(s,p)),...blank(),wait:0,social:0,inside:true}
      }
      const start=p.i%3===0?target:stops[(p.i*3+1)%stops.length]
      return {...p,...(seated||closest({x:start.x+this.r()*2-1,y:start.y+this.r()*2-1},!hasPass(s,p))),...blank(),wait:0,social:0,inside:false}
    })
    s.stars=this.people.filter(p=>Array.isArray(s.stars)&&s.stars.includes(p.id)).map(p=>p.id)
    this.townsfolk=[...this.people]
    this.assignHomes()
    this.staffBuildings()
    checkIns(this)
    for(const p of this.townsfolk){
      const pos=p.book.position
      if(!pos||!canStand(pos,pos.level))continue
      const floor=roomAt(pos)?.floors[pos.level]
      Object.assign(p,{x:pos.x,y:pos.y,level:floor?pos.level:0,rise:floor?.z||0})
    }
    this.routeNPCs(true)
    for(const p of this.people)if(p.to?.event&&!p.path.length)this.join(p)
    for(const p of this.townsfolk)if(p.phase==='home'){
      const at=floorPoint(p.destination,p.bedroom,!hasPass(s,p))
      if(p.book.position&&(p.level!==p.bedroom||dist(p,at)>.28))continue
      Object.assign(p,at)
      p.level=p.bedroom;p.rise=rooms[p.to.i].floors[p.level].z
      p.path=[];p.inside=true;p.walking=false
      tuckIn(p,Infinity) // Restore a resident already asleep at this address.
    }
  }
  savePositions(){
    saveCats(this.s)
    for(const p of this.townsfolk){
      const q=p.flight?.start||p
      p.book.position={x:q.x,y:q.y,level:p.flight?.from??p.level}
    }
  }
  availableHomes(p){
    const busy=new Set(this.people.filter(q=>q!==p&&q.id!==p.kin?.other).map(q=>q.home))
    return residentHomes.filter(id=>!busy.has(id))
  }
  moveHome(p,id){
    p.bedroom=1
    if(p.home===id)return
    p.home=id;p.agenda=null;p.phase=null
    if(p.profile){
      const name=homes[id]
      p.profile={...p.profile,home:name,details:{...p.profile.details,home:name}}
      this.s.edits[p.id]={...this.s.edits[p.id],...p.profile}
    }
  }
  assignHomes(){
    // Keep edited homes where possible. Families reserve one entire floor.
    // A former guest address or a duplicate goes to a free private flat.
    const free=new Set(residentHomes),groups=new Map()
    for(const p of this.people){
      const key=p.kin?.family.members[0]||p.id
      if(!groups.has(key))groups.set(key,[])
      groups.get(key).push(p)
      if(p.kin)p.book.links[p.kin.other]=100
    }
    const defaults=new Set(residents.map(p=>p.home))
    const edited=group=>group.find(p=>p.profile&&residentHomes.includes(p.home))
    const priority=group=>Number(!!edited(group))+Number(!!group[0].kin)*2
    for(const group of [...groups.values()].sort((a,b)=>priority(b)-priority(a))){
      const base=residents[group[0].i]?.home
      const home=[edited(group)?.home,base,...[...free].filter(id=>!defaults.has(id)),...free].find(id=>free.has(id))
      free.delete(home)
      for(const p of group){
        this.moveHome(p,home)
        const pos=p.book.position
        if(pos?.level&&roomAt(pos)?.house.id!==home)delete p.book.position
      }
    }
  }
  staffBuildings(){
    // Keep the proprietor through a rename, a move or a temporary job. A
    // household receives callers at home even when the family works elsewhere.
    this.keepers=new Map()
    const put=(id,p)=>{if(!this.keepers.has(id))this.keepers.set(id,p)}
    for(const p of this.people){
      const base=residents[p.i]
      if(!base)continue
      put(base.work,p)
      if(base.branch)put(base.branch[0],p)
    }
    for(const p of this.people)put(p.home,p)
    for(const p of this.people)if(residents[p.i])put(residents[p.i].home,p)
    for(const room of rooms)room.setResidence?.(this.people.some(p=>p.home===room.house.id))
  }
  setResident(info,custom){
    const p=this.people.find(q=>q.id===info.id)
    if(!p||this.people.some(q=>q!==p&&q.name===info.name))return false
    if(p.i===residents.length&&this.s.favours[p.id])info={...info,errand:p.want}
    const look=overrides(custom),next=townPerson(info)
    if(!this.availableHomes(p).includes(next.home))return false
    for(const q of this.people)if(q.friend===p.name)q.friend=info.name
    this.s.edits[p.id]={...info,look}
    Object.assign(p,next,appearance(info,look),{agenda:null})
    p.book.job=p.job
    if(p.kin)this.moveHome(this.people.find(q=>q.id===p.kin.other),p.home)
    this.staffBuildings()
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
    if(!this.s.bag[k]){
      delete this.s.bag[k]
      if(this.s.player?.pack?.charm===k)this.s.player.pack.charm=''
    }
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
  bond(p,n){const h=this.s.hearts;h[p.id]=clamp((h[p.id]||0)+n,0,100)}
  deliver(p){
    if(this.s.favours[p.id]!==1||!this.change({[p.want]:1},{},12))return false
    remember(this,p,'wish');this.s.favours[p.id]=2;this.bond(p,3)
    const n=jobsDone(this.s)
    this.record('帮'+p.name+'找到了'+title(p.want)+'，收到 12 枚铜币。')
    if(n===6){this.s.festival=true;this.record('河灯会筹备好了。晴天傍晚六点亮灯，晚饭后沿两岸走走吧。')}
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
    // A skip advances the same walks and arrivals as live play. Stop at
    // six-minute schedule boundaries so meals and shifts cannot be skipped.
    let farmFrom=old
    const wetAt=t=>raining(climate(s,t))
    while(s.minutes<end){
      let next=Math.min(end,(Math.floor(s.minutes/6)+1)*6)
      // Don't round every handover at a shared stove up to six minutes.
      if(next-s.minutes>2&&this.townsfolk.some(p=>p.stage==='cook'||p.stage==='prep'||p.stage==='rinse'||p.stage==='wash'))
        next=s.minutes+2
      this.advancePeople(next-s.minutes)
      s.minutes=next
      for(const p of this.people)payroll(p,next)
      if(next%1440===0){
        advanceFarm(this,farmFrom,next,wetAt)
        farmFrom=next
      }
    }
    this.routeNPCs()
    roam(this,n,walk)
    if(farmFrom<end)advanceFarm(this,farmFrom,end,wetAt)
    for(const crop of Object.values(s.plots)){
      if(crop.watered!=null)continue
      for(let t=Math.floor(old/180)*180;t<=s.minutes;t+=180){
        if(raining(climate(s,Math.max(old,t)))){crop.watered=Math.max(old,t);break}
      }
    }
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
    checkIns(this)
    const slot=programme(this.s),wet=shelter(climate(this.s))
    const waiting=this.target?.conversation
    for(const p of this.townsfolk){
      if(p.type==='visitor'){
        if(p.book.day!==day(this.s)){
          p.book.day=day(this.s);p.book.done={};delete p.book.meals
        }
      }else rollDay(this.s,p)
      if(p.chatter&&(waiting?.p===p||waiting?.q===p))continue
      if(p===this.company?.person||this.target===p||this.speaker===p||this.hovered===p)continue
      if(this.invite===p.id){
        if(this.s.minutes<this.inviteUntil&&!shelter(climate(this.s)))continue
        this.invite=null;p.phase=null
      }
      if(p.outing&&(slot!==p.outing.slot||p.outing.until<=this.s.minutes))p.outing=null
      const spot=p.outing?.spot
      const {phase,task,place:goal,kind,atHome,cheap,stage,walk:stroll}=spot?{phase:'play',task:spot.event.activity,place:spot,kind:'outing'}:
        p.type==='visitor'?visitPlan(this.s,p,wet,this.townsfolk):shift(this,p)||current(this.s,p,wet,this.townsfolk)
      if(!reset&&p.phase===phase&&p.task===task&&p.goal===goal&&p.activity===kind)continue
      // Midnight changes the ledger, but the sleeper keeps the same pillow.
      if(!reset&&phase==='home'&&kind==='night'&&p.phase===phase&&p.to===goal&&p.berth){
        p.activity=kind;p.task=task
        continue
      }
      if(!reset&&stage==='pay'&&p.stage==='pick'&&p.to===goal&&p.activity===kind){
        p.stage=stage;p.task=task;continue
      }
      p.mealProp=p.mealDish=null;p.atHome=atHome;p.cheap=cheap
      p.activity=kind;p.phase=phase;p.task=task;p.goal=goal;p.wait=0;p.social=0;p.inside=false;p.friend=''
      this.go(p,goal,stroll,stage)
    }
  }
  go(p,dest,stroll,stage){
    endChat(this,p)
    if(dest.removed){dest=stops.find(o=>!o.removed)??{x:0,y:0};stage=null;stroll=null}
    p.stage=stage
    p.stroll=stroll?{...stroll,leg:0}:null
    const to=dest.door||dest
    const enter=dest.type==='house'
    const angle=this.r()*Math.PI*2,r=.52+this.r()*1.12
    p.to=dest;p.wait=0
    const home=enter&&dest.id===p.home&&stage!=='pick'&&stage!=='pay'&&
      (p.atHome||stage||p.task==='在家听雨')
    p.targetLevel=enter&&p.phase==='home'?p.bedroom:0
    // Use one draw per person and night, unchanged at midnight or on reload.
    const night=Math.floor((this.s.minutes+720)/1440)
    p.berth=enter&&(p.activity==='sleep'||p.activity==='night')&&dest.id===p.home?
      bedFor(rooms[dest.i],p,hash(night,p.i+1)):null
    if(p.berth){
      p.destination=p.berth.approach
    }else if(p.activity==='barista'){
      p.destination=rooms[dest.i].seats[0]
    }else if(p.room&&p.phase==='home'&&dest.id==='inn'){
      const suite=rooms[dest.i].floors[p.bedroom].suites.find(o=>o.number===p.room)
      p.destination=suite.door
    }else if(p.stroll){
      p.to=p.destination=nextStop(this,p,true)
    }else if(p.activity==='departure'){
      p.destination=dest
    }else if((stage&&stage!=='empty'&&stage!=='rest')||(home&&p.activity==='early')){
      p.destination=station(p,this.townsfolk)
    }else if(dest.type==='game'&&p.phase==='play'){
      p.destination=practiceSpot(p,this.townsfolk)
    }else if(dest.event){
      p.destination=p.outing?dest.event.seats[p.outing.index]:meetingSeat(this.s,p,dest)
    }else if(enter){
      const slots=rooms[dest.i].seats
      const used=new Set(this.townsfolk.filter(q=>q!==p&&q.to===dest&&q.targetLevel===p.targetLevel).map(q=>q.destination))
      const peer=p.activity==='meet'&&this.townsfolk.find(q=>q!==p&&q.to===dest&&q.activity==='meet'&&q.agenda?.meet.group===p.agenda.meet.group)
      const keeper=this.keepers.get(dest.id)
      const free=slots.filter((v,i)=>!used.has(v)&&(i>0||!keeper||keeper===p&&dest!==byId.home))
      if(peer)free.sort((a,b)=>dist(a,peer.destination)-dist(b,peer.destination))
      const kitchen=rooms[dest.i].kitchen
      if(kitchen&&p.targetLevel===kitchen.level){
        const reserved=a=>[kitchen.prep,kitchen.sink,kitchen.cook,...kitchen.chairs].some(b=>dist(a,b)<.8)
        free.sort((a,b)=>Number(reserved(a))-Number(reserved(b)))
      }
      p.destination=free[0]||slots[p.i%slots.length]
    }else p.destination={x:to.x+r*Math.cos(angle),y:to.y+r*Math.sin(angle)}
    p.inside=false;pathTo(p,p.destination,p.targetLevel,!this.canEnterFarm(p))
    // Allow a brisk walk for a long crossing, leaving time to sit down.
    const t=mod(this.s.minutes,1440),next=p.agenda?.rows.find(r=>r.t>t)?.t??1440
    let length=0,from=p
    for(const step of p.path){length+=dist(from,step);from=step}
    const reserve=stage==='pick'&&p.atHome?48:stage==='rinse'?34:stage==='prep'?28:12
    p.pace=clamp(1.6*length/Math.max(1,next-t-reserve),2.46+p.i%5*.17,stage?4.6:3.95)
    // Speed up only the short trips between the sink, board, hob and table.
    if((stage==='prep'||stage==='cook'||stage==='serve'||stage==='wash')&&roomAt(p)?.house===dest)
      p.pace*=mealMotionSpeed
  }
  stand(all=false){
    this.appointment=null
    this.hero.rest=null
    if(all||!['walk','lantern'].includes(this.company?.act))releaseFriend(this)
    if(all)this.hero.lantern=false
  }
  visit(dest){
    endChat(this,dest)
    this.stand(dest===this.company?.person)
    this.target=dest
    let goal=dest.landing||(dest.type==='acre'&&dest.door)||dest
    if(dest.type==='house')goal=rooms[dest.i].entry
    if(dest.kind==='cat'){
      const cat=dest
      cat.path=[];cat.wait=22;cat.walking=false
      const approach=[[-.5,-.5],[.5,-.5],[-.5,.5],[.5,.5]].map(([x,y])=>closest({x:cat.x+x,y:cat.y+y}))
        .filter(q=>dist(q,cat)<.94&&!roomAt(q)).sort((a,b)=>dist(this.hero,a)-dist(this.hero,b))
      goal=approach[0]||cat
    }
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
    if((dest.type==='person'||dest.type==='visitor')&&roomAt(this.hero.path.at(-1)||this.hero)!==roomAt(dest))pathTo(this.hero,dest)
  }
  get terrace(){return this.room?.terrace?.level===this.hero.level?this.room.terrace:null}
  locate(){
    const {hero,s}=this
    if(s.playing){
      const site=gatherings.find(o=>o.id===s.playing.id)
      if(site&&!site.removed&&s.minutes<s.playing.until&&dist(hero,site.door)<1.26&&!shelter(climate(s))){
        hero.performing=site.kind;hero.yaw=Math.atan2(site.y-hero.y,site.x-hero.x)
      }else{hero.performing=null;delete s.playing}
    }
    this.room=roomAt(hero)
    // Blend walking speed over the approach and the first steps on the mat.
    this.threshold=this.room||entrance(hero)
    const door=this.threshold?.house
    const t=door?clamp((door.d/2+.67-this.threshold.local(hero).y*door.scale)/1.67,0,1):0
    this.indoorPace=t*t*(3-2*t)
    s.hero={x:hero.x,y:hero.y}
    if(this.room){
      const level=hero.flight?.from??hero.level
      s.interior={id:this.room.house.id,level,...this.room.local(hero.flight?.start||hero)}
      if(level===this.room.terrace?.level)s.interior.terrace=true
    }else if(s.interior)delete s.interior
  }
  manual(dx,dy,dt){
    const speed=6.6-3.45*this.indoorPace,p=this.hero,k=dt*speed/Math.max(.01,Math.hypot(dx,dy))
    this.target=null;p.path=[]
    const allowed=(x,y)=>canStand({x,y},p.level)&&(!p.level||roomAt({x,y})===this.room)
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
  advancePeople(minutes){
    this.routeNPCs()
    smallTalk(this,climate(this.s))
    for(const p of this.townsfolk){
      if(p.chatter||p===this.company?.person)continue
      if(this.target===p||this.speaker===p||this.hovered===p){p.walking=false;continue}
      let present=p.berth?minutes:rise(p,minutes)
      if(!present)continue
      if(p.path.length){
        const pace=p.pace
        present=walk(p,present/1.6*pace)/pace*1.6
        if(p.path.length)continue
      }
      p.walking=false
      if(this.invite===p.id)continue
      if(p.outing){
        this.join(p)
        const other=this.guests(p.to).find(q=>q!==p&&!q.path.length)
        if(other)befriend(p,other,this.s.minutes)
        continue
      }
      p.inside=!!roomAt(p)
      if(p.to?.type==='game'&&!p.social)p.yaw=Math.atan2(p.to.y-p.y,p.to.x-p.x)
      if(p.berth&&p.inside)tuckIn(p,present)
      if(p.inside&&p.to?.type==='house'&&!p.stage&&!p.social){
        const floor=rooms[p.to.i].floors[p.level]
        const face=p.activity==='early'?floor.fixtures.find(o=>o.kind==='table'):
          ['work','barista','espresso','lunch','dinner','sight'].includes(p.activity)?floor.fixtures[0]:null
        if(face&&!face.removed)p.yaw=Math.atan2(face.y-p.y,face.x-p.x)
      }
      if(p.activity==='barista')workCounter(this,p)
      else if(p.type==='visitor'&&p.to===byId.home&&(p.activity==='espresso'||p.berth))guestService(this,p)
      else if(p.type==='visitor')guestArrival(this,p)
      else attend(this,p,present)
      // Consume only the time left after arrival. Conversations pause both
      // the route and the stop timer. The next agenda row ends the walk.
      while(p.stroll&&(p.wait-=present)<=0){
        const left=-p.wait
        p.to=p.destination=nextStop(this,p)
        pathTo(p,p.destination,0,true)
        p.pace=p.stroll.pace
        present=walk(p,left*p.pace/1.6)/p.pace*1.6
        if(p.path.length)break
        p.walking=false
      }
    }
    if(this.departed){
      this.visitors=this.visitors.filter(p=>!p.book.left)
      this.townsfolk=this.townsfolk.filter(p=>!p.book.left)
      this.departed=false
    }
  }
  stepTown(dt){
    if(this.s.speed)this.time(dt*1.6*this.s.speed)
  }
  update(dt,dx=0,dy=0){
    if(!this.s.speed)return null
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
      if(dist(this.hero,floorPoint(b.door||b,this.hero.level))>((dest.type==='person'||dest.type==='visitor')?2.25:.95))return {type:'blocked'}
      if(dest.type==='person'||dest.type==='visitor')dest.yaw=Math.atan2(this.hero.y-dest.y,this.hero.x-dest.x)
      return dest
    }
    return null
  }
}
