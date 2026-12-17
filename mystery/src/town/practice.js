import {fields,closest,dist,hash,mod} from './world.js'
import {habits} from './stroll.js'

// Practice takes place on the walking grid. The bridge jump and rooftop
// laundry use a separate elevation and stay under player control.
const clubs={
  balote:{activity:'玩地掷球',spots:[[-.95,3.8],[.95,3.8]],likes:/下棋|阅读|花草|喝茶|books|bee|flower/},
  'tie-break':{activity:'打网球',spots:[[-5.5,0],[5.5,0]],likes:/网球|球场|跑步|school/},
  'mini-ramp':{activity:'练滑板',spots:[[-.8,0]],likes:/滑手|滑板|街舞/},
  frescobol:{activity:'打沙滩板球',spots:[[-3.5,0],[3.5,0]],likes:/看海|沙滩|钓鱼|船工|shell|boat/},
  cricket:{activity:'打街巷板球',spots:[[-4.3,0],[4.3,0]],likes:/板球|球场|棒球|运动员/},
  'snowball-fight':{activity:'打雪仗',spots:[[-3.5,1],[3.5,1]],likes:/雪|冬天|冰|滑雪/}
}
const active=likes=>/运动|滑手|滑板|球|跑步|健身/.test(likes)
const booked=(people,g)=>people.filter(q=>q.to===g&&!q.book?.left)
const timeLeft=(p,now)=>(p.agenda.rows.find(r=>r.t>now)?.t??1440)-now

// Decide once per free period. A pair keeps its existing appointment and
// both diaries get the same destination, even if one walks there faster.
export function casualPlay(s,p,row,people){
  const {day,wet,meet}=p.agenda,now=mod(s.minutes,1440)
  if(wet||row.phase==='fair'||now>=1212||row.place?.removed)return
  const pair=row.kind==='meet'
  let friend,other
  if(pair){
    const partners=people.filter(q=>q!==p&&q.agenda?.day===day&&!q.agenda.wet&&q.agenda.meet?.group===meet.group)
    if(partners.length!==1)return
    friend=partners[0]
    other=friend.agenda.rows.find(r=>r.kind==='meet')
    if(!other||other.settled||other.t!==row.t||friend.outing||friend.rest)return
  }else if(p.book.mood<42)return

  const a=habits(p),b=pair?habits(friend):null
  const seed=day*100+(pair?Math.min(p.i,friend.i):p.i)
  const likes=pair?a.likes+' '+b.likes:a.likes
  const chance=pair
    ? .07+.105*(Number(a.outgoing)+Number(b.outgoing))+(active(likes) ? .22 : 0)
    : (a.outgoing ? .19 : .13)+(active(likes) ? .5 : 0)
  if(hash(seed,13001+row.t)>=chance*(row.kind==='evening' ? .43 : 1))return

  let choice,best=Infinity
  for(const g of fields){
    const club=clubs[g.id]
    if(!club||g.removed)continue
    // The first person's booking reserves both sides until their partner
    // has been routed in this same simulation step.
    const users=booked(people,g)
    const n=users.some(q=>q.activity==='meet')?2:users.length
    if(n+(pair?2:1)>club.spots.length)continue
    const distance=dist(p,g),otherDistance=pair?dist(friend,g):0
    if(timeLeft(p,now)<distance*.61+21||pair&&timeLeft(friend,now)<otherDistance*.61+21)continue
    const solo=g.id==='balote'||g.id==='mini-ramp'
    const sociable=pair||a.outgoing
    const preference=(club.likes.test(likes)?5:1)*(sociable!==solo?2.35:1)
    const pressure=n?(sociable?1.4:5):1
    const score=-Math.log(1-hash(seed,14001+row.t*11+g.i))*(1+Math.max(distance,otherDistance)/44)*pressure/preference
    if(score<best){best=score;choice=g}
  }
  if(!choice)return
  const activity=clubs[choice.id].activity
  const plan={place:choice,walk:null,phase:'play',task:(pair?'和朋友':'去')+activity}
  if(pair){
    for(const q of [p,friend])Object.assign(q.agenda.meet,{place:choice,task:activity})
    Object.assign(other,plan,{settled:true})
  }
  return plan
}

export function practiceSpot(p,people){
  const g=p.to,others=booked(people,g).filter(q=>q!==p)
  for(const [x,y] of clubs[g.id]?.spots||[]){
    const at=closest({x:g.x+x,y:g.y+y},true)
    if(others.every(q=>!q.destination||dist(q.destination,at)>1))return at
  }
  return g.door
}
