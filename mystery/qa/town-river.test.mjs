import {test} from 'node:test'
import assert from 'node:assert/strict'
import {crossings,northBank,southBank,stream} from '../src/town/river.js'
import {bank,ground,street,byId,houses,objects,route,canWalk,dist,closest} from '../src/town/world.js'
import {site,inFarm,snowfield,farmEntry} from '../src/town/highland.js'
import {Life,plan,walk} from '../src/town/life.js'
import {partner,releaseFriend,together} from '../src/town/company.js'
import {wander} from '../src/town/caravans.js'

test('River bends, quays and bridge landings share one shoreline',()=>{
  const xs=Array.from({length:1441},(_,i)=>i/10-72)
  const span=a=>Math.max(...a)-Math.min(...a)
  const widths=xs.map(x=>southBank(x)-northBank(x))
  assert.ok(span(xs.map(stream))>7&&span(widths)>3&&Math.min(...widths)>6)
  for(const h of houses.filter(b=>b.y>22&&b.y<34)){
    for(let x=h.x-h.w/2;x<=h.x+h.w/2;x+=.1)assert.ok(bank(x,h.y-h.d/2)>1.5,h.name)
  }
  for(const o of objects)assert.ok(bank(o.x,o.y)>0,o.name)
  for(const {x,north,south} of crossings){
    for(const [y,s] of [[north,-1],[south,1]]){
      assert.equal(ground(x,y),0)
      assert.ok(ground(x,y-s*.02)<.03)
      for(let d=0;d<=2;d+=.25)assert.ok(street(x,y+s*d)<0)
    }
    const start={x,y:Math.floor(north)-1},end={x,y:Math.ceil(south)+1}
    const path=route(start,end)
    assert.equal(path.length,2*(end.y-start.y))
    for(const p of path)for(let d=-1.5;d<=1.5;d+=.5)assert.ok(canWalk(p.x+d,p.y),JSON.stringify(p))
  }
  const old=new Life({townPlan:5,hero:{x:46,y:29+byId.lens.d/2+1}})
  assert.ok(dist(old.hero,byId.lens.door)<.3)
  console.log('River centre range',span(xs.map(stream)).toFixed(2),'width',Math.min(...widths).toFixed(2),Math.max(...widths).toFixed(2),'bridges',crossings.length)
})

test('Only companions and regular guests share the owner’s access to the farm',()=>{
  const life=new Life({minutes:545,mode:0}),inside=p=>inFarm(p.x,p.y)
  assert.ok(life.canEnterFarm(life.hero)&&inside(life.hero))
  assert.ok(life.canEnterFarm({work:'farmstead'})&&life.canEnterFarm({home:'farmstead'}))
  wander(life,8,walk)
  for(const p of [...life.people,...life.visitors]){
    assert.ok(!inside(p)&&!p.path.some(inside),p.name)
    if(p.type==='person')assert.ok(!inside(plan(life.s,p,-1)[2]),p.name)
  }
  const start=closest(site.trade.door)
  const direct=route(start,snowfield),detour=route(start,snowfield,true)
  assert.ok(direct.some(inside)&&!detour.some(inside)&&detour.length>direct.length)
  assert.deepEqual(detour.at(-1),closest(snowfield))
  const guest=life.people[0]
  Object.assign(guest,start)
  partner(life,guest,'walk')
  together(life,.01)
  assert.ok(life.canEnterFarm(guest)&&inside(guest.path.at(-1)))
  walk(guest,180)
  releaseFriend(life)
  assert.ok(!life.canEnterFarm(guest)&&inside(guest)&&guest.path.length)
  const left=guest.path.findIndex(q=>!inside(q))
  assert.ok(left>=0&&!guest.path.slice(left).some(inside))
  walk(guest,300)
  assert.ok(life.toggleFarmGuest(guest))
  const saved=new Life(structuredClone(life.s)),regular=saved.people[0]
  assert.ok(saved.canEnterFarm(regular))
  saved.go(regular,farmEntry)
  assert.ok(inside(regular.path.at(-1)))
  assert.equal(saved.toggleFarmGuest(regular),false)
  assert.ok(!regular.path.some(inside))
  console.log('Residents',life.people.length,'visitors',life.visitors.length,'market to snowfield, steps',direct.length,detour.length)
})
