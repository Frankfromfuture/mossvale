import {test} from 'node:test'
import assert from 'node:assert/strict'
import {Life} from '../src/town/life.js'
import {Homestead} from '../src/town/farm.js'
import {site} from '../src/town/highland.js'
import {objects} from '../src/town/world.js'
import {mapAction} from '../src/town/map-action.js'

test('Map actions wait for the gesture, respect daily limits and keep real choices',()=>{
  const life=new Life(),game=new Homestead(life),{s,f}=game
  const at=kind=>mapAction(game,objects.find(o=>o.kind===kind))
  const job=at('rack')
  assert.equal(job.motion.key,'gather')
  assert.equal(s.bag.wood,undefined)
  assert.equal(job.finish().ok,true)
  assert.equal(s.bag.wood,2)
  assert.match(at('rack').msg,/明天/)
  assert.equal(at('stall'),undefined)
  assert.equal(at('bench'),undefined)
  assert.equal(mapAction(game,site.seedbar),undefined)
  assert.equal(mapAction(game,site.coop),undefined)
  const plot=objects.find(o=>o.kind==='plot')
  s.plots[plot.id]={watered:s.minutes-60}
  const now=s.minutes
  assert.match(at('plot').msg,/还有 30 分钟可收获/)
  assert.equal(s.minutes,now)
  const grass=mapAction(game,site.hayloft)
  assert.equal(grass.motion,'bundle')
  assert.equal(grass.finish().ok,true)
  assert.equal(mapAction(game,site.hayloft).finish,undefined)
  const empty=site.soil3
  f.choice='turnip'
  const seeds=s.bag.radishSeed
  const plant=mapAction(game,empty)
  assert.equal(plant.motion,'plant')
  assert.equal(s.bag.radishSeed,seeds)
  assert.ok(plant.finish().ok)
  assert.equal(s.bag.radishSeed,seeds-1)
  assert.equal(f.soil[empty.i].key,'turnip')
})
