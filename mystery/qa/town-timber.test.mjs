import {test} from 'node:test'
import assert from 'node:assert/strict'
import {Life} from '../src/town/life.js'
import {treeState,Homestead,projects} from '../src/town/farm.js'
import {sites,timberTrees,ridgeTag} from '../src/town/highland.js'
import {newStock,yardLimit} from '../src/town/yard-kit.js'
import {yardGrid,syncYard,routesOpen} from '../src/town/yard-world.js'
import {purchase,readyPrice,readyWood,quote} from '../src/town/yard-purchase.js'
import {stock,prices,floorWood} from '../src/town/farm-house.js'
import {saveBuild} from '../src/town/materials.js'

test('Rear grove, real wood costs, free storage, and seven-day growth across saves',()=>{
  const life=new Life(),farm=new Homestead(life),{s,f}=farm
  const tree=timberTrees[0],grid=yardGrid()
  assert.equal(timberTrees.length,12)
  assert.equal(grid.length,31*51+16*25)
  assert.ok(ridgeTag+sites.length+yardLimit<=700)
  assert.ok(Object.values(projects).every(([,price,cost])=>price>0&&cost.wood>0))
  assert.ok(Object.keys(newStock).every(k=>readyPrice(k)>0&&readyWood(k)>0))
  assert.ok(Object.values(stock).every(([,price,,,wood])=>price>0&&wood>0))
  assert.ok(prices.slice(1).every((v,i)=>v>0&&floorWood[i+1]>0))
  assert.equal(readyPrice('coop'),18)
  assert.equal(farm.fell(tree.id).ok,false)
  Object.assign(life.hero,tree.door)
  const pen={id:'yard0',kind:'hen',x:22.5,y:-98.5,tier:1,turn:0,stored:false}
  assert.match(purchase(s,pen,grid).error,/3 木材/)
  const energy=f.energy,time=s.minutes,money=s.wallet
  assert.ok(farm.fell(tree.id).ok)
  assert.equal(farm.fell(tree.id).ok,false)
  assert.deepEqual([s.bag.wood,energy-f.energy,s.minutes-time],[3,4,25])
  assert.equal(treeState(s,timberTrees[1]).stage,3)
  const {next,fee,wood,error}=purchase(s,pen,grid)
  assert.equal(error,undefined)
  assert.deepEqual([fee,wood],[16,3])
  const ui={life,s,app:{save:()=>true}}
  assert.ok(saveBuild(ui,fee,wood,()=>Object.assign(f,next)))
  assert.equal(s.wallet,money-16)
  assert.equal(s.bag.wood,undefined)
  syncYard(f)
  assert.ok(routesOpen())
  assert.equal(quote(f,{...pen,tier:2},readyWood),2)
  const stored=purchase(s,{...pen,stored:true},grid)
  assert.deepEqual([stored.fee,stored.wood],[0,0])
  assert.equal(purchase({...s,farm:stored.next},pen,grid).wood,0)
  const copy=new Life(structuredClone(s))
  assert.deepEqual(copy.s.farm.yard.yard0,pen)
  for(const [days,stage] of [[0,0],[2,1],[4,2],[6,2],[7,3]]){
    copy.s.minutes=time+days*1440
    assert.equal(treeState(copy.s,tree).stage,stage)
  }
})

test('Existing home, inventory and farm stay intact on load and on a failed save',()=>{
  const old=structuredClone(new Life().s)
  delete old.farm.felled
  old.farm.built.coop=1
  old.bag.wood=8
  const life=new Life(structuredClone(old)),{s}=life
  assert.deepEqual(s.farm.house,old.farm.house)
  assert.equal(s.farm.built.coop,1)
  assert.ok(timberTrees.every(t=>treeState(s,t).stage===3))
  const ui={life,s,app:{save:()=>false,toast(){}}}
  assert.equal(saveBuild(ui,8,1,()=>s.farm.house.levels++,()=>s.farm.house.levels--),false)
  assert.deepEqual([s.wallet,s.bag.wood,s.farm.house.levels],[old.wallet,8,1])
})
