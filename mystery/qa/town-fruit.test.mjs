import assert from 'node:assert/strict'
import {townArt} from '../src/town/scenery.js'
import {objects,playSites} from '../src/town/world.js'
import {site} from '../src/town/highland.js'
import {raiseBuildings} from '../src/town/farm-buildings.js'
import {fruitSpurs} from '../src/town/fruit.js'
import {apples} from '../src/town/riverside.js'
const art=await townArt()
raiseBuildings(art,{built:{orchard:1}})
const rows=[]
for(const o of [...objects.filter(o=>o.kind==='apple'),site.orchard]){
  const spots=fruitSpurs(art,o)
  rows.push([o.id,spots.length])
  assert.ok(spots.length>=2,JSON.stringify(rows))
  for(const {u,v,p,tag} of spots){
    const [x,y]=art.at(o.x+p[0],o.y+p[1],p[2])
    assert.equal(art.tag[v*art.w+u],tag)
    assert.equal(art.mat[v*art.w+u],3)
    assert.ok(Math.abs(x-u-.5)<.001&&Math.abs(y-v-.5)<.001)
  }
  if(o===site.orchard)continue
  const g=playSites.get(o),view={art,cache:{step:1,x:0,y:0}},balls=[]
  const court={g,view,engine:{W:0,H:0},target(){},actor(){},ball(p){balls.push(p)},line(){},ring(){}}
  apples.warmup(court)
  assert.equal(balls.length,0)
  const s={game:g,rand:()=>.45,started:true,age:0,t:0,turn:0}
  apples.init(s)
  apples.draw(s,court)
  assert.ok(spots.some(spot=>spot.p.every((v,j)=>Math.abs(v-balls[0][j])<1e-8)))
}
console.log('fruit spurs',rows)
