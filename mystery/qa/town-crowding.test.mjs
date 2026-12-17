import test from 'node:test'
import assert from 'node:assert/strict'
import {Life} from '../src/town/life.js'
import {random} from '../src/town/world.js'

test('街坊与游客按活动错峰，保留结伴小聚和家庭晚饭',t=>{
  t.mock.method(Math,'random',random(311))
  const life=new Life({mode:0,minutes:270,townPlan:9,smallTalk:true})
  const prev=new Map(),starts={},peak={},bookings=new Map()
  let walkAfterMeal=0
  for(let minute=270;minute<=1434;minute+=6){
    if(minute>270)life.time(6)
    const batch={},places={}
    for(const p of life.townsfolk){
      const kind=p.stroll?'walk':p.activity
      if(prev.get(p)!==kind){
        batch[kind]=(batch[kind]||0)+1
        if(p.task==='饭后散步')walkAfterMeal++
        prev.set(p,kind)
      }
      if(!p.targetLevel&&!p.atHome&&!p.stroll&&['lunch','dinner','evening'].includes(kind)){
        const id=p.to.id
        places[id]=(places[id]||0)+1
        if(places[id]>(peak[id]||0))peak[id]=places[id]
      }
      if(bookings.has(p))continue
      const {rows}=p.agenda
      assert.ok(rows.every((row,i)=>!i||row.t>rows[i-1].t),p.name)
      if(p.kin)assert.equal(rows.find(r=>r.kind==='dinner').t,p.kin.family.dinner)
      bookings.set(p,rows.map(r=>r.t))
    }
    for(const [kind,n] of Object.entries(batch))(starts[kind]??=[]).push(n)
  }
  const busiest=Object.fromEntries(Object.entries(starts).map(([k,v])=>[k,Math.max(...v)]))
  const slots=Object.fromEntries(Object.entries(starts).map(([k,v])=>[k,v.length]))
  console.log(JSON.stringify({busiest,slots,peak,walkAfterMeal}))
  assert.ok(bookings.size>life.people.length&&walkAfterMeal>0)
  assert.equal(busiest.meet,2)
  assert.ok(busiest.lunch<=4&&busiest.dinner<=4&&busiest.walk<=4)
  assert.ok(busiest.shop<=3&&slots.shop>=14)
  assert.ok(Math.max(...Object.values(peak))<=5)
  for(const p of life.people){
    assert.deepEqual(p.agenda.rows.map(r=>r.t),bookings.get(p))
    assert.ok(p.book.done.shop&&p.book.done.lunch&&p.book.done.dinner&&p.book.done.sleep,p.name)
  }
})
