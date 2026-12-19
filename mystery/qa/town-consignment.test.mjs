import assert from 'node:assert/strict'
import {test} from 'node:test'
import {Life,residents} from '../src/town/life.js'
import {guestHouses} from '../shared/town-visitors.mjs'
import {profile,residentDraft,homes} from '../shared/town-special.mjs'
import {cast,rolePrompt} from '../server/town-cast.mjs'
import {houses,byId,rooms} from '../src/town/world.js'
import {Homestead,consignable,crops,recipes,price,proceeds,pending} from '../src/town/farm.js'
import {recipes as craft} from '../src/town/panels.js'

test('店铺分工、住宅楼层、寄卖结算与旧档人物编号',()=>{
  const life=new Life(),s=life.s,farm=new Homestead(life)
  const commuters=life.people.filter(p=>p.home!==p.work)
  assert.equal(life.people.length,25)
  assert.equal(commuters.length,20)
  assert.equal(life.keepers.size,houses.length-1)
  assert(!life.keepers.has('farmstead'))
  const usage={}
  for(const b of houses){
    if(b.id==='farmstead')continue
    const r=rooms[b.i],people=life.people.filter(p=>p.home===b.id),keeper=life.keepers.get(b.id)
    assert(keeper,b.id)
    const use=people.length?'住宅':guestHouses.includes(b.id)?'旅宿':r.floors[1].use
    usage[use]=(usage[use]||0)+1
    if(people.length){
      assert.equal(r.kitchen.level,0)
      for(const k of ['living','sofa','kitchen','table'])assert(r.fixtures.some(o=>o.kind===k))
      assert.equal(r.floors[1].fixtures[1].kind,'bed')
      assert(people.every(p=>p.bedroom===1))
    }else{
      assert(keeper.agenda.rows.some(row=>row.kind==='work'&&row.place===b),b.id)
      if(!guestHouses.includes(b.id)){
        assert(['资料室','仓库'].includes(use))
        assert.equal(r.floors[1].fixtures[1].kind,'stock')
        assert(!r.floors.slice(1).some(f=>f.fixtures.some(o=>o.kind==='bed')))
      }
    }
  }
  assert.equal(usage.住宅,21)
  for(const p of residents){
    const c=cast.get(p.id)
    assert(c.workplace&&c.visitPlace&&profile(residentDraft(p)),p.name)
  }
  const keeper=life.keepers.get('oven')
  assert.equal(keeper.name,'老麦')
  assert.match(rolePrompt(cast.get(keeper.id),{minute:515,sky:0,hearts:0,favour:0,phase:'work'}),/麦浪寄卖行/)
  const products=[...new Set([...Object.keys(crops),...Object.keys(recipes),...Object.values(craft).map(row=>row[1])])]
  for(const k of products)assert(consignable(k),k)
  s.bag={wheat:5,cloth:2,toy:1,seed:2}
  assert(!farm.consign('wheat',1).ok)
  const counter=rooms[byId.oven.i].fixtures[0]
  life.visit(counter)
  let arrived
  for(let i=0;i<360&&!arrived;i++)arrived=life.update(.05)
  assert.equal(arrived?.name,counter.name)
  assert(farm.atCounter())
  const cash=s.wallet
  assert(!farm.consign('seed',1).ok&&!farm.consign('cloth',3).ok&&!farm.consign('wheat',.1).ok)
  assert(farm.consign('wheat',3).ok&&farm.consign('toy',1).ok&&farm.consign('cloth',2).ok)
  assert(farm.reclaim('cloth').ok&&!farm.reclaim('cloth').ok)
  assert.deepEqual(s.bag,{seed:2,wheat:2,cloth:2})
  const due=3*price(s,'wheat')+price(s,'toy'),cart=price(s,'wheat')
  assert.equal(proceeds(s.farm.consignment),due)
  assert.equal(s.wallet,cash)
  const saved=structuredClone(s)
  saved.bag.wheat--
  saved.farm.shipping={wheat:{n:1,amount:cart}}
  saved.farm.yard.ship={kind:'ship',id:'ship',turn:0,tier:1,x:9,y:-105}
  const again=new Life(saved)
  const f=again.s.farm
  assert(!('shipping' in f)&&!('ship' in f.yard))
  assert.equal(f.consignment.wheat.n,4)
  assert.equal(pending(f),due+cart)
  again.time(1060-again.s.minutes)
  assert(f.receipts.some(r=>r.k==='wheat'))
  assert.equal((f.sold.wheat?.n||0)+(f.consignment.wheat?.n||0),4)
  assert.equal(pending(f),due+cart)
  assert(again.people.some(p=>p.book.history.some(h=>h.what.includes('你寄卖的小麦')&&h.amount<0)))
  again.time(1440+420-again.s.minutes)
  assert.equal(pending(f),0)
  assert.equal(again.s.wallet,cash+due+cart+again.s.riverInn.balance)
  assert.equal(again.s.farm.income,due+cart)
  assert.equal(proceeds(again.s.farm.consignment),0)
  assert.match(again.s.farm.report,/麦浪寄卖行/)
  const resident=again.people[0],d=residentDraft(resident)
  d.details.home=homes.mill
  assert(again.setResident(profile(d),{}))
  assert.equal(rooms[byId.mill.i].floors[1].use,'卧室')
  assert.equal(rooms[byId.sugar.i].floors[1].use,'仓库')
  const id='guest-'+'a'.repeat(24)
  const legacy=new Life({minutes:504,special:{id,name:'阿迟',age:null,traits:['温柔'],likes:['闲逛'],home:'山雀旅店',job:'镇民'},album:[{friends:[0,24],mail:{who:24}}],note:{who:24}})
  const picture=legacy.s.album[0]
  for(const i of [picture.friends[1],picture.mail.who,legacy.s.note.who])assert.equal(legacy.people[i].id,id)
})
