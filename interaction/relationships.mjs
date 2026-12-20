// Supply the personality and familiar place directly on each participant.
const residentType=p=>p.type
function familiarCompany(p,q){
  const place=p.familiarPlace
  return place&&(q.work===place||q.visit===place)
}

const inCommon=(p,q)=>p.visit&&p.visit===q.visit||p.work&&p.work===q.work

// Score both sides of a possible encounter. Existing friends matter more
// on a quiet day, while an outgoing neighbour may introduce a new face.
export function companyScore(p,q){
  const type=residentType(p),other=residentType(q)
  if(!type||!other)return 0
  const bond=p.book.links[q.id]||0
  const outgoing=type[0]==='E',low=p.book.mood<42
  let score=outgoing&&!low?(bond===0?3:0):Math.min(4,bond/10)
  if(inCommon(p,q))score+=2
  if(familiarCompany(p,q))score+=low?4:3
  if(type[1]===other[1])score++
  if(type[2]==='F'&&q.book.mood<42)score+=2
  if(type[2]==='T'&&type[3]===other[3])score++
  if(type[3]==='P'&&p.book.chats?.[0]?.partner===q.id)score-=1
  return score
}

export function meetingEffects(p,q){
  const a=residentType(p),b=residentType(q)
  if(!a||!b)return {gain:3,lift:9,otherLift:9}
  const close=(p.book.links[q.id]||0)>=31
  const care=a[2]==='F'&&q.book.mood<42||b[2]==='F'&&p.book.mood<42
  const rapport=inCommon(p,q)||a[1]===b[1]
  const easy=close?(a[0]==='I'||b[0]==='I'):(a[0]==='E'||b[0]==='E')
  const gain=2+Number(rapport)+Number(easy)+Number(care)
  const lift=(type,other,mood)=>5+gain+(type[0]==='E'?2:close?4:0)+
    (mood<42&&other[2]==='F'?5:0)
  return {gain,lift:lift(a,b,p.book.mood),otherLift:lift(b,a,q.book.mood)}
}

// A reply uses the speaker's score before the interaction grants any points.
export function affinityTier(points=0){
  return points<=30?0:points<=60?1:points<=80?2:3
}
