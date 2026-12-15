import {test} from 'node:test'
import assert from 'node:assert/strict'
import {diningRooms} from '../src/town/dining.js'
import {byId,rooms,dist,inside,objects,canWalk} from '../src/town/world.js'
import {Life} from '../src/town/life.js'
import {Homestead,items} from '../src/town/farm.js'
import {Art} from '../src/town/raster.js'
import {house} from '../src/town/architecture.js'
import {icon,placeArt} from '../src/town/sprites.js'

test('The square bar, three restaurants and hotel have mounted signs and usable menus',()=>{
  const life=new Life({minutes:1120,mode:0,wallet:100}),farm=new Homestead(life)
  const labels=new Set(),icons=new Set(),menu=new Set()
  for(const id of [...diningRooms.map(v=>v.id),'inn']){
    const b=byId[id],art=new Art(430,384,224)
    art.ox-=12*(b.x-b.y)
    art.oy-=6*(b.x+b.y)
    art.keepStreet()
    house(art,b)
    let surface=0,tubes=0
    for(let i=0;i<art.mat.length;i++){
      if(art.mat[i]!==12&&art.mat[i]!==13)continue
      assert.equal(art.tag[i],b.i+1)
      if(art.mat[i]===12)tubes++
      surface++
    }
    assert.ok(surface>1200,b.name)
    if(id==='bluehour'||id==='inn')assert.ok(tubes>200,b.name)
    if(id==='inn')continue
    labels.add(b.sign)
    icons.add(icon(placeArt(b)))
    assert.ok(canWalk(b.door.x,b.door.y))
    assert.ok(!objects.some(o=>inside(b,o.x,o.y,o.r)))
    const old=new Life({hero:{x:b.x,y:b.y},townPlan:6})
    assert.ok(!old.room&&dist(old.hero,b.door)<.4)
    for(const [key,title,price,energy] of b.menu){
      assert.deepEqual(items[key],[title,price,b.name])
      const before=life.s.wallet
      life.s.farm.energy=0
      assert.ok(life.change({},{[key]:1},-price))
      assert.equal(life.s.wallet,before-price)
      assert.ok(farm.eat(key).ok)
      assert.equal(life.s.farm.energy,energy)
      assert.ok(!life.s.bag[key])
      menu.add(key)
    }
  }
  assert.equal(rooms[byId.inn.i].floors.length,3)
  assert.deepEqual([...labels],['BAR','FONDUE','PIZZA','GRILL'])
  assert.equal(icons.size,4)
  assert.equal(menu.size,8)
})
