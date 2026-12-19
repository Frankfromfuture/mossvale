import {test} from 'node:test'
import assert from 'node:assert/strict'
import {Life,day} from '../src/town/life.js'
import {site,sites,beds,farmBounds,market,upperEntry,fieldCount} from '../src/town/highland.js'
import {houses,byId,rooms,closest,route,dist,objects,fields} from '../src/town/world.js'
import {Homestead,harvestable,activeField,unlocked,capacity,projects,seam,dig,chamber} from '../src/town/farm.js'
import {raiseBuildings} from '../src/town/farm-buildings.js'
import {Art} from '../src/town/raster.js'
test('North slope routes, growing seasons, farm accounts and legacy saves',()=>{
  const s0=new Life()
  const house=houses.find(b=>b.id==='farmstead')
  assert.ok(beds.every(b=>b.y+1.34<house.y-house.d/2))
  const moved=new Life({hero:{x:-5.1,y:-67.4},mapScale:1.14,minutes:510,mode:0})
  assert.ok(dist(moved.hero,beds[0])<.01)
  const again=new Life(structuredClone(moved.s))
  assert.deepEqual(again.s.hero,moved.s.hero)
  assert.deepEqual(again.s.farm.soil,moved.s.farm.soil)
  const {west,east,south,north}=farmBounds
  assert.ok(Math.abs((south-north)/(south+90.3)-2)<1e-6)
  assert.equal(beds.length,24)
  assert.ok(beds.every(b=>b.x>west&&b.x<east&&b.y>north&&b.y<south))
  assert.ok(beds.slice(12).every(b=>b.y< -90.3))
  const snow=fields[7],gap=west-(snow.x+snow.rx)
  assert.ok(gap>0&&gap<2&&snow.y>north&&snow.y< -90)
  const trail=route(upperEntry,snow)
  assert.ok(trail.length>0&&trail.length<40&&trail.every(p=>p.y< -90))
  assert.equal(market.length,4)
  const fair={x:37,y:-70}
  assert.ok(market.every(b=>b.x>farmBounds.east&&dist(b,fair)<7.5&&dist(closest(b.door),b.door)<.4))
  assert.ok(dist(objects.find(o=>o.name==='风谷集站'),fair)<10)
  assert.ok(dist(houses.find(b=>b.id==='fairhall'),fair)<14)
  const fromTown=new Life({minutes:570,hero:{x:8.11,y:-10.27},townPlan:4,mode:0})
  assert.ok(dist(fromTown.hero,site.trade.door)<.4)
  assert.deepEqual(new Life(structuredClone(fromTown.s)).s.hero,fromTown.s.hero)
  const paths=[...sites,snow,upperEntry,...houses.filter(b=>b.y< -57).map(b=>rooms[b.i].entry),...objects.filter(o=>o.kind==='stop'&&(o.y<-55||o.name==='风谷集站')),{x:0,y:2}].map(o=>{
   const dest=closest(o.door||o),path=route(s0.hero,dest)
   return [o.name||o.x,path.length,dist(dest,o.door||o),dist(path.at(-1)||s0.hero,dest)]
  })
  const unreachable=paths.filter(([,len,d,e])=>d>.76||e>.01)
  assert.deepEqual(unreachable,[])
  assert.equal(houses.length,54)
  assert.equal(s0.people.length,25)
  assert.ok(s0.visitors.length>0&&s0.visitors.length<32)
  s0.visit(site.soil0)
  let arrived
  for(let i=0;!arrived&&i<80;i++)arrived=s0.update(.05)
  assert.equal(arrived,site.soil0)
  const farm=new Homestead(s0),{s,f}=farm,ok=r=>assert.ok(r.ok,r.msg)
  ok(farm.tend(0,'harvest'));ok(farm.tend(0,'plant','wheat'));ok(farm.tend(0,'water'))
  assert.equal(site.ship,undefined)
  const counter=rooms[byId.oven.i].fixtures[0]
  Object.assign(s0.hero,counter.door)
  s0.locate()
  ok(farm.consign('wheat',2));ok(farm.forage('grove'));ok(farm.build('coop'));ok(farm.care('coop','feed'))
  const after=s.wallet+f.consignment.wheat.amount-s.riverInn.balance
  ok(farm.sleep())
  assert.equal(day(s),2);assert.equal(s.wallet,after+s.riverInn.balance);assert.equal(f.energy,capacity(f))
  assert.equal(f.stock.coop,2);ok(farm.care('coop','take'));assert.equal(s.bag.egg,2)
  assert.ok(harvestable(f.soil[0]));assert.equal(f.soil[1].growth,1)
  s0.add(farm.order(1).k,farm.order(1).n)
  ok(farm.deliver(1));assert.equal(f.orders,1)
  const before=s.wallet
  assert.equal(farm.deliver(1).ok,false);assert.equal(s.wallet,before)
  s.mode=2;s0.time(1);assert.equal(f.soil[1].wet,true)
  const restored=new Life(JSON.parse(JSON.stringify(s)))
  assert.deepEqual(restored.s.farm,f);assert.deepEqual(restored.s.bag,s.bag)
  const g=new Homestead(restored)
  ok(g.sleep());assert.ok(harvestable(g.f.soil[1]))
  for(const i of [17,12,7])ok(dig(g,i))
  const found=Array.from({length:5},(_,i)=>i).find(i=>seam(g.d,1,i)==='stairs')
  for(const i of [2,...Array.from({length:Math.abs(found-2)},(_,j)=>2+Math.sign(found-2)*(j+1))])ok(dig(g,i))
  assert.equal(chamber(g.f).floor,2)
  g.s.wallet=500
  for(const [id,[,,cost]] of Object.entries(projects)){
   if(g.f.built[id])continue
   for(const [k,v] of Object.entries(cost))restored.add(k,v)
   ok(g.build(id))
  }
  assert.equal(unlocked(g.f),24)
  assert.ok(beds.every(b=>activeField(g.f,b.i)))
  ok(g.tend(fieldCount,'plant','wheat'));ok(g.cook('mayo'));restored.time(100);ok(g.collect(0))
  const art=new Art(890,720,365);art.ox-=79*12;art.oy+=79*6;art.sun=new Uint8Array(art.z.length)
  assert.equal(raiseBuildings(art,g.f),true)
  assert.equal(art.additions.size,6)
  const old=structuredClone(g.s)
  delete old.interior;old.townPlan=2;old.hero={x:39.5,y:-70};old.mode=0
  old.farm.soil.splice(12,12)
  const glass=structuredClone(old.farm.soil.slice(12))
  const migrated=new Life(old),next=new Homestead(migrated)
  assert.ok(dist(migrated.hero,site.trade.door)<.4)
  assert.deepEqual(next.f.soil.slice(24),glass)
  assert.ok(next.f.soil.slice(12,24).every(b=>!b.key))
  migrated.add('seed',1);ok(next.tend(23,'plant','wheat'))
  assert.equal(next.f.soil[23].wet,true)
  ok(next.forage('hayloft'));assert.equal(next.forage('hayloft').ok,false)
  const reload=new Life(structuredClone(migrated.s))
  assert.deepEqual(reload.s.farm.soil,next.f.soil)
  console.log(paths.length,'destinations,',trail.length,'steps to snow,',beds.length,'plots')
  const legacy=new Life({hero:{x:0,y:2},minutes:13000,mapScale:1.3,bag:{book:2},wallet:100,hearts:{p4:6},plots:{o3:{watered:400}},log:[]})
  assert.equal(legacy.s.bag.book,2);assert.equal(legacy.s.wallet,100);assert.equal(legacy.s.hearts.p4,60)
  assert.equal(legacy.hero.y,2);assert.equal(legacy.s.plots.o3.watered,400)
})
