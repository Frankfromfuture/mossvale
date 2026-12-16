import {test} from 'node:test'
import assert from 'node:assert/strict'
import {houses,objects,places,games,closest,dist,route,floorPoint,floorPath,canWalk,rooms,roomAt,pond,footbridge,parkGate,windPark,gatherings,koi,bridges,roads,landScale,ground} from '../src/town/world.js'
import {Outskirts,softnessAt} from '../src/town/outskirts.js'
import {bankX,mountainFoot,tide} from '../src/town/watershed.js'
import {farmGate,pathLights,farmEntry,sites,inFarm} from '../src/town/highland.js'
import {curbLights,standards,hill,quay,junctions,onAvenue,townGates} from '../src/town/avenues.js'
import {Arcade} from '../src/town/arcade.js'
import {makeRoom} from '../src/town/room.js'
import {Life,climate} from '../src/town/life.js'
import {readFileSync} from 'node:fs'
import {createHash} from 'node:crypto'

test('Town gates connect both banks and the outskirts soften beyond the streets',()=>{
  assert.equal(townGates.length,2)
  for(const gate of townGates){
    assert.ok(gate.side*gate.outside.x>gate.side*bankX(gate.side,gate.y))
    assert.equal(gate.kind,'gate')
    for(const [from,to] of [[gate.outside,junctions[4]],[junctions[4],gate.outside]]){
      const path=route(from,to)
      assert.equal(path.length,dist(from,to)*2)
      assert.ok(path.some(p=>dist(p,gate)===0))
      assert.ok(path.every(p=>p.y===quay.y&&canWalk(p.x,p.y)&&ground(p.x,p.y)>=0&&softnessAt(p.x,p.y)===0))
    }
    assert.ok(gate.pillars.every(p=>!canWalk(p.x,p.y)))
    const mid=gate.side*(gate.start+gate.end)/2
    assert.ok(ground(mid,gate.y)>.7&&!canWalk(mid,gate.y+2))
    assert.ok(!canWalk(gate.outside.x+gate.side*.5,gate.y))
  }
  for(const sample of [d=>softnessAt(0,mountainFoot(0)-d),d=>softnessAt(0,tide(0)+d),
    ...[-1,1].map(s=>d=>softnessAt(bankX(s,-18)+s*d,-18))]){
    const weights=Array.from({length:45},(_,i)=>sample(i-16))
    assert.equal(weights[0],0)
    assert.equal(weights.at(-1),255)
    assert.ok(weights.slice(1).every((v,i)=>v>=weights[i]&&v-weights[i]<=16))
  }
  const band=new Outskirts(64,5),pixels=new Uint32Array(320)
  for(let i=0;i<pixels.length;i++){
    pixels[i]=(i&1)?0xffffffff:0xff000000
    band.amount[i]=Math.min(255,(i%64)*5)
  }
  const depth=new Float32Array(320),base=depth.slice()
  depth[181]=1
  band.measure();band.draw(pixels,depth,base)
  assert.equal(pixels[128],0xff000000)
  assert.ok((pixels[136]&255)>0&&(pixels[136]&255)<(pixels[172]&255))
  assert.equal(pixels[181],0xffffffff)
})

test('The original engine drives a connected town, errands, rain and crops',()=>{
  const data=readFileSync(new URL('../src/town/vendor/engine.js',import.meta.url))
  const blob=createHash('sha1').update('blob '+data.length+'\0').update(data).digest('hex')
  assert.equal(blob,'0d485d59d6dfc5b49ca264b6a52b50c35992b124')
  const town=new Life(),{s,hero,people}=town
  assert.deepEqual([houses.length,objects.length,people.length,games.filter(g=>g.district).length,games.length],[54,182,24,8,12])
  assert.ok(Math.abs(landScale**2-1.3)<1e-9)
  assert.deepEqual([Math.max(...roads.map(r=>r[4]))*2,hill.half*2],[6.4,5])
  assert.equal(bridges[1],hill.x)
  for(const [start,end,horizontal] of [[junctions[0],junctions[1],true],[junctions[2],junctions[3],false]]){
    const path=route(start,end)
    assert.equal(path.length,dist(start,end)*2)
    for(const p of [start,...path]){
      assert.equal(horizontal?p.y:p.x,horizontal?quay.y:hill.x)
      for(let d=-1.5;d<=1.5;d+=.5){
        const x=horizontal?p.x:p.x+d,y=horizontal?p.y+d:p.y
        assert.ok(canWalk(x,y)&&onAvenue(x,y),[x,y].join(','))
      }
    }
    console.log(start.name,end.name,path.length/2,'m')
  }
  const resumed=new Life({minutes:510,hero:{x:-4,y:-10.5},townPlan:3})
  assert.ok(dist(resumed.hero,houses.find(b=>b.id==='hall').door)<.4)
  assert.deepEqual(new Life(structuredClone(resumed.s)).s.hero,resumed.s.hero)
  assert.ok(pond(-51,-4)<0&&!canWalk(-51,-4))
  const crossing=route({x:-54,y:-5.5},{x:-47,y:-5.5})
  assert.ok(crossing.some(p=>footbridge(p.x,p.y)&&ground(p.x,p.y)>.5))
  assert.ok(route(hero,parkGate).length>0)
  assert.ok(route(hero,windPark).length>0)
  assert.equal(bridges.length,5)
  assert.equal(canWalk(64,-12),false)
  for(const x of [-84,84])assert.ok(canWalk(x,5))
  for(const [x,y] of [[-84,2],[84,2],[10,-129],[23,61]])assert.equal(canWalk(x,y),false)
  let cells=0
  for(let y=-128;y<=60;y+=.5)for(let x=townGates[0].outside.x;x<=townGates[1].outside.x;x+=.5)if(canWalk(x,y))cells++
  assert.ok(cells/4>18900&&cells/4<19300)
  console.log('Playable square metres',cells/4)
  assert.ok(closest(koi).x<62)
  for(const spot of gatherings){
    const marks=[...spot.event.seats,spot.door]
    for(const p of marks)assert.ok(canWalk(p.x,p.y),spot.name)
    assert.equal(new Set(marks.map(p=>p.x-p.y)).size,3,spot.name+' · three distinct silhouettes')
  }
  for(const o of [...places,...games]){
    const path=route(hero,o),end=closest(o.door||o)
    assert.ok(path.length||dist(hero,end)<.1,o.name)
    assert.ok(path.every(p=>canWalk(p.x,p.y)),o.name)
    assert.ok(dist(end,o.door||o)<2.35,o.name)
  }
  const mail=people.find(p=>p.job==='邮差')
  town.visit(mail)
  let got=null
  for(let i=0;i<300&&!got;i++)got=town.update(.08,0,0)
  assert.equal(got,mail)
  s.favours[mail.id]=1
  assert.ok(town.deliver(mail));assert.equal(s.bag.apple,1);assert.equal(s.wallet,40)
  assert.equal(town.deliver(mail),false)
  s.mode=2;s.plots.o14={watered:null};town.time(0)
  assert.equal(climate(s),2);assert.equal(s.plots.o14.watered,s.minutes)
  for(let n=0;n<160;n++)town.update(.25,0,0)
  assert.ok(people.some(p=>p.inside&&p.phase==='rain'))
  s.mode=0;town.update(.05,0,0)
  assert.ok(people.every(p=>p.phase!=='rain'&&(!p.inside||p.phase==='work')))
})

test('Paired neighbourhood outings use real paths, share a venue and disperse in rain',()=>{
  const town=new Life({minutes:504,mode:0,speed:1})
  const band=gatherings[0],players=town.guests(band)
  assert.equal(players.length,2)
  assert.equal(players[0].friend,players[1].name)
  const chess=gatherings[2]
  const pair=town.invitePair(chess)
  assert.equal(pair.length,2)
  assert.ok(pair.every(p=>p.path.length&&p.path.every(step=>canWalk(step.x,step.y))))
  for(let i=0;i<275&&!pair.every(p=>p.friend);i++)town.stepTown(.25)
  assert.equal(pair[0].friend,pair[1].name)
  assert.equal(pair[1].friend,pair[0].name)
  assert.deepEqual(pair.map(p=>({x:p.x,y:p.y})),chess.event.seats)
  town.s.mode=2
  town.stepTown(.1)
  assert.ok([...pair,...players].every(p=>!p.to.event&&!p.outing&&!p.social))
})

test('Every building shares its threshold, walking grid and camera coordinates with the street',()=>{
  const town=new Life()
  town.stepTown=()=>{} // Isolate the walking grid from the daily schedule.
  function approach(o){
    town.visit(o)
    const path=town.hero.path
    let last={...town.hero}
    for(const p of path){
      const from=roomAt(last),into=roomAt(p)
      if(into!==from){
        const b=(into||from).house
        assert.ok(Math.abs(p.x-b.x)<1.3&&p.y>b.y+b.d/2-.65,b.name+' · doorway')
      }
      last=p
    }
    let hit
    for(let j=0;j<480&&!hit;j++){
      const before={...town.hero}
      hit=town.update(.06)
      assert.ok(dist(before,town.hero)<.46,'continuous travel')
    }
    assert.equal(hit?.id,o.id,o.name)
  }
  const layouts=new Set(),styles=new Set()
  for(const r of rooms){
    const b=r.house
    approach(b)
    assert.equal(town.room?.house,b,b.name)
    for(const floor of r.floors){
      const {level,decor}=floor,art=makeRoom(r,level)
      const where=b.name+' · '+(level+1)
      styles.add(decor.style)
      layouts.add(JSON.stringify([decor.main,decor.side,decor.cabinet]))
      const start=level?r.landings[1]:r.entry
      for(const spot of floor.fixtures){
        assert.ok(art.tag.includes(301+spot.i),where+' · '+spot.name)
        const path=floorPath(floorPoint(start,level),spot,level)
        assert.ok(dist(path.at(-1)||floorPoint(start,level),spot.door)<.73,where+' · '+spot.name)
        if(spot.steps)assert.ok(dist(floorPoint(spot.landing,spot.landing.level),spot.landing)<.4,where+' · landing')
      }
      for(const xy of r.corners){
        const pt=r.world(xy)
        assert.ok(!canWalk(pt.x,pt.y),where+' · corner')
      }
    }
    for(const o of r.fixtures){
      approach(o)
      assert.ok(dist(town.hero,o.landing??o.door)<.73,b.name+' · '+o.name)
      if(o.steps)assert.equal(town.hero.level,o.landing.level,b.name+' · 楼层')
      if(o.i!==3)assert.equal(canWalk(o.x,o.y),false,b.name+' · solid furniture')
    }
    assert.ok(!town.s.interior&&!town.room,b.name+' · left by the door')
  }
  assert.equal(styles.size,7)
  assert.equal(layouts.size,96)
  console.log(rooms.length,'buildings,',layouts.size,'layouts,',styles.size,'interior styles')
  const resumed=new Life({interior:{id:'bread',x:0,y:4.25},wallet:47})
  assert.equal(resumed.room?.house.id,'bread')
  assert.equal(resumed.s.wallet,47)
  assert.ok(dist(resumed.hero,resumed.room.entry)<.6)
})

for(const g of games){
  test('In-map play, record and single reward · '+g.id,()=>{
    const life=new Life(),keys=new Set()
    const round=new Arcade(g,life,()=>{},77)
    const before={...life.s.hero},minutes=life.s.minutes
    let count=0
    const push=(key='Space')=>{round.down(null,key);round.up()}
    life.stepTown(.12)
    while(!round.over&&count++<4200){
      if(!round.wait)switch(g.id){
        case 'balote':
          if(round.phase==='aim'&&!round.pressed)round.down()
          if(round.pressed&&round.held>=.84)round.up()
          break
        case 'stari-most':
          if(round.phase==='ledge'&&!round.pressed)round.down()
          if(round.phase==='ledge'&&round.held>.66)round.up()
          if(round.phase==='flight'&&round.t<.38&&!round.pressed)round.down()
          if(round.phase==='flight'&&round.t>.38)round.up()
          break
        case 'laundry':push('Digit'+(round.score+1));push();break
        case 'tie-break':
          if(round.phase==='serve'||round.phase==='receive'&&round.t/round.flight.duration>(round.combo%2?1.081:.81))push()
          break
        case 'frescobol':
          if(round.phase==='serve'||round.phase==='receive'&&round.combo===0&&round.t/round.flight.duration>.96)push()
          break
        case 'mini-ramp':if(!round.started)push();break
        case 'snowball-fight':if(!round.started||round.players[0].rest<=0)push();break
        case 'cricket':if(round.phase==='choose'||round.phase==='ball'&&round.t>=round.speed-.02)push();break
        case 'orchard':case 'slalom':
          if(!round.started)push()
          round.aim=g.id==='orchard'?(round.bad?(round.goal>0?-3:3):round.goal):round.gates[round.turn].x
          break
        case 'angle':if(!round.started||round.cue)push();break
        case 'chime':
          if(!round.started)push()
          if(round.ready)push('Digit'+(round.seq[round.index]+1))
          break
      }
      round.advance(.05,keys)
      const camera=round.camera
      assert.ok([camera.cx,camera.cy,camera.scale].every(Number.isFinite),g.id)
    }
    assert.ok(round.over,g.id)
    assert.equal(life.s.records[g.id],round.score,g.id)
    assert.ok(round.score>0,g.id)
    assert.deepEqual(life.s.hero,before)
    assert.ok(life.s.minutes>minutes)
    const wallet=life.s.wallet
    round.complete()
    assert.equal(life.s.wallet,wallet)
  })
}

test('Lanterns flank the farm entrance and leave the paths to every plot clear',()=>{
  const [left,right]=farmGate
  assert.ok(left.x<hill.x-hill.half&&right.x>hill.x+hill.half&&left.y===right.y)
  assert.ok(standards.length&&curbLights.length&&pathLights.length)
  for(const p of pathLights)assert.ok(inFarm(p.x,p.y)&&p.z<left.z*.5)
  for(const p of [...curbLights,...standards,...farmGate])
    assert.ok(!onAvenue(p.x,p.y,p.r)&&ground(p.x,p.y)>=0)
  const origin=closest(junctions[2])
  for(const o of [farmEntry,...sites.filter(s=>inFarm(s.x,s.y))]){
    const target=o.door||o,path=route(origin,target)
    assert.ok(path.length&&dist(path.at(-1),target)<.76,o.name)
    assert.ok(path.every(q=>[...pathLights,...farmGate].every(p=>dist(p,q)>=p.r+.23)),o.name)
  }
  console.log('Standard, curb, gate and path lights:',standards.length,curbLights.length,farmGate.length,pathLights.length)
})
