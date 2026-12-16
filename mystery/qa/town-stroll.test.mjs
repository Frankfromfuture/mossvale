import {test} from 'node:test'
import assert from 'node:assert/strict'
import {Life} from '../src/town/life.js'
import {action} from '../src/town/action-icons.js'
import {objects,byId,dist,random,roomAt} from '../src/town/world.js'

test('A sunny evening disperses diners and walkers, including after a chance conversation',t=>{
  t.mock.method(Math,'random',random(311))
  const life=new Life({townPlan:7,minutes:648,mode:0,festival:false})
  const people=life.townsfolk,areas=new Set(),routes=new Set(),paused=new Map(),chat=new Map()
  const resumed=new Set(),afterChat=new Set(),evening=new Set()
  const peak={bluehour:0,fish:0,pizzeria:0,fondue:0,quaygrill:0,bread:0}
  let at2030
  while(life.s.minutes<1439){
    life.time(1)
    for(const id of Object.keys(peak)){
      const guests=people.filter(p=>p.to===byId[id]&&
        (id==='bluehour'||!p.atHome&&['lunch','dinner'].includes(p.activity)))
      peak[id]=Math.max(peak[id],guests.length)
      assert.equal(new Set(guests.map(p=>p.destination)).size,guests.length,id)
    }
    if(life.s.minutes===1230){
      const walkers=people.filter(p=>p.stroll)
      at2030={fountain:people.filter(p=>p.to===objects[0]).length,
        within4:people.filter(p=>dist(p,objects[0])<=4).length,
        bar:people.filter(p=>p.to===byId.bluehour).length,
        walking:walkers.filter(p=>p.walking).length,strolling:walkers.length,
        routes:new Set(walkers.map(p=>p.to.name)).size}
    }
    for(const p of people){
      if(!p.stroll)continue
      evening.add(p)
      routes.add(p.to.name)
      assert.ok(!roomAt(p.to))
      if(p.chatter){
        assert.equal(action(life,p)[0],'chat')
        const prev=chat.get(p)
        if(prev?.entry===p.chatter)assert.equal(p.step,prev.step)
        chat.set(p,{entry:p.chatter,walk:p.stroll,step:p.step})
      }else if(!p.path.length){
        assert.ok(dist(p,p.to)<.5,p.name+' '+p.to.name)
        assert.equal(action(life,p)[0],'sit')
        areas.add(p.to.area)
        paused.set(p,p.step)
      }else{
        if(p.step>paused.get(p))resumed.add(p)
        const prev=chat.get(p)
        if(prev?.walk===p.stroll&&p.step>prev.step)afterChat.add(p)
      }
    }
  }
  const home=people.filter(p=>p.book.done.dinner?.home).length
  const times=kind=>new Set(people.map(p=>p.agenda.rows.find(r=>r.kind===kind).t)).size
  const returned=people.filter(p=>p.book.done.sleep&&roomAt(p)?.house===byId[p.home]&&p.level===p.bedroom).length
  console.log(JSON.stringify({at2030,peak,areas:[...areas],routes:routes.size,walkers:evening.size,
    pausedAndResumed:resumed.size,resumedAfterChat:afterChat.size,lunchTimes:times('lunch'),dinnerTimes:times('dinner'),home,returned}))
  assert.equal(at2030.fountain,0)
  assert.ok(at2030.within4<6&&at2030.routes>=6)
  assert.deepEqual(areas,new Set(['街道','河边','公园','海滩']))
  assert.ok(resumed.size>evening.size*.75&&afterChat.size>0)
  assert.ok(peak.bluehour>2&&Math.max(...Object.values(peak))<=6)
  assert.ok(home>0&&home<people.length&&times('lunch')>6&&times('dinner')>6)
  assert.equal(returned,people.length)
})
