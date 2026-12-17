import {byId,hash,dist,roomAt} from './world.js'
import {stroll} from './stroll.js'

// Six game minutes per slot. Keep enough time for the walk and the task
// before the next commitment, particularly shopping, cooking and meetings.
const flex={early:12,work:12,lunch:30,shop:30,leisure:24,sight:30,dinner:24,evening:30,sleep:12}
const stay={early:42,work:48,meet:78,lunch:72,shop:60,leisure:60,sight:78,dinner:66,evening:42}
function gap(row){
  if(row.atHome&&row.kind==='dinner')return 96
  if(row.atHome&&row.kind==='lunch')return 84
  return stay[row.kind]||0
}
const activity=row=>row.walk?'walk':row.kind

// Settle once, against the same diary for both residents and visitors. A
// nearby start contributes less pressure than a departure in the same slot.
export function spreadAgenda(p,people){
  const a=p.agenda
  if(a.spaced)return
  const {rows,day}=a,seed=day*100+p.i
  const key=[day,+a.wet,+a.festival,...rows.map(r=>r.kind+r.t)].join('/')
  const saved=p.book.timing
  if(saved?.key===key&&saved.times?.length===rows.length&&saved.times.every(Number.isFinite)){
    rows.forEach((r,i)=>r.t=saved.times[i])
  }else{
    const scheduled=people.flatMap(q=>q!==p&&q.agenda?.spaced&&q.agenda.day===day&&
      q.agenda.wet===a.wet&&q.agenda.festival===a.festival?q.agenda.rows:[])
    for(let i=1;i<rows.length;i++){
      const row=rows[i],span=flex[row.kind]
      if(!span||p.kin&&row.kind==='dinner')continue
      const prev=rows[i-1],next=rows[i+1],t=row.t
      const lo=Math.max(t-span,Math.min(t,prev.t+gap(prev)))
      const hi=Math.min(t+span,Math.max(t,(next?.t??1374)-gap(row)))
      const kind=activity(row)
      const nearby=scheduled.filter(q=>Math.abs(q.t-t)<=span+36&&
        (activity(q)===kind||row.place&&row.place===q.place))
      let best=Infinity
      for(let at=lo;at<=hi;at+=6){
        let score=hash(seed,at+1500*i)+Math.abs(at-t)/36
        for(const q of nearby){
          const dt=Math.abs(q.t-at)
          if(activity(q)===kind)score+=Math.max(0,1-dt/12)**2*2
          if(row.place&&row.place===q.place&&!row.atHome&&!q.atHome)
            score+=Math.max(0,1-dt/36)**2*3
        }
        if(score<best){best=score;row.t=at}
      }
    }
    p.book.timing={key,times:rows.map(r=>r.t)}
  }
  if(a.job)a.end=rows[rows.findLastIndex(r=>r.kind==='work')+1].t
  a.spaced=true
}

// Count each person once, whether already here or still approaching.
// Upstairs residents do not occupy the shop below.
export function crowd(people,p,place){
  let n=0
  for(const q of people){
    if(q===p||q.book?.left)continue
    if(q.to===place&&!q.targetLevel||place===byId.bluehour&&q.work===place.id||
       !q.level&&(place.type==='house'?roomAt(q)?.house===place:dist(q,place)<2))n++
  }
  return n
}
export const penalty=n=>n*(n+1)*4

// A few people can enjoy the same venue. As it fills up, a quiet alternative
// becomes more likely. Never reroll while walking to a selected destination.
const quiet=[['books','去图书馆看书'],['tea','去喝茶'],['go','去看棋'],['cafe','喝杯咖啡'],['bath','泡温泉']]
export function outing(p,row,people){
  const {day,wet}=p.agenda,seed=day*100+p.i
  if(row.walk)return stroll(p,row.walk.seed,p,row.phase==='fair',people)
  if(crowd(people,p,row.place)<3+Math.floor(hash(seed,row.t)*3))return
  if(!wet)return {phase:'walk',...stroll(p,seed+row.t,p,false,people)}
  let best=Infinity,choice
  for(const [id,task] of quiet){
    const place=byId[id],load=crowd(people,p,place)
    if(place===row.place||load>=5)continue
    const score=penalty(load)+dist(p,place)*.3+hash(seed,place.i)*9
    if(score<best){best=score;choice={place,task}}
  }
  return choice||{place:byId[p.home],phase:'home',task:p.type==='visitor'?'回客房听雨':'在家听雨'}
}

// A meal can include a short walk, rather than holding a table until work
// resumes. Start the clock after payment, never while the diner is en route.
export function afterMeal(s,p,row,people){
  if(row.atHome||!['lunch','dinner'].includes(row.kind)||!p.book.done[row.kind]||
    row.place.id===p.home||p.agenda.wet)return row
  const key=p.agenda.day+'-'+row.kind
  if(p.book.table?.key!==key){
    const load=crowd(people,p,row.place)
    const duration=42-6*Math.min(3,load)+6*Math.floor(3*hash(p.i+100*p.agenda.day,row.t))
    const next=p.agenda.rows[p.agenda.rows.indexOf(row)+1]
    const until=s.minutes+duration
    p.book.table={key,until:next.t-(until%1440)>=24?until:null}
  }
  const {until}=p.book.table
  if(!until||s.minutes<until)return row
  return row.after??={...stroll(p,p.i+100*p.agenda.day+row.t,p,false,people),
    phase:'walk',kind:row.kind,task:'饭后散步'}
}
