import {test} from 'node:test'
import assert from 'node:assert/strict'
import {Daylight,lightAt} from '../src/town/daylight.js'
import {TownBirds} from '../src/town/birds.js'
import {Soundscape} from '../src/town/soundscape.js'

test('Sunlight follows both horizons without steps, including a paused time skip',()=>{
  const sun=new Daylight(),s={minutes:0,speed:1}
  let last=sun.sample(s,0,0),peak=0
  const tints=new Set()
  for(s.minutes=.25;s.minutes<=1440;s.minutes+=.25){
    const p=sun.sample(s,0,.1)
    peak=Math.max(peak,Math.abs(p.night-last.night))
    assert.ok(Math.abs(p.noon-last.noon)<.002)
    if(s.minutes>=1020&&s.minutes<=1212){
      assert.ok(p.night>=last.night)
      tints.add(p.night)
    }
    if(s.minutes>=290&&s.minutes<=450)assert.ok(p.night<=last.night)
    last=p
  }
  assert.ok(peak<.0025&&tints.size>700)
  s.minutes+=720;s.speed=0
  const halfway=sun.sample(s,0,.825)
  assert.ok(Math.abs(halfway.night-.5)<.001)
  assert.equal(sun.sample(s,0,.825).night,lightAt(s.minutes,0).night)
  console.log('Dusk levels at 15s intervals',tints.size,'largest change',peak.toFixed(5))
})

test('Bird sounds follow visible flights and stop indoors, at night or when muted',()=>{
  const flock=new TownBirds([],false,18)
  const e={W:520,H:360,S:10,COS:.866,zb:new Float32Array(520*360)}
  const view={scale:1,unproject:(x,y)=>({x,y}),project:(x,y,z)=>({sx:x,sy:y-z*e.S*e.COS,d:z})}
  const life={hero:{x:2,y:4},room:null,s:{sound:true,nature:1,minutes:540}}
  const sound=Object.create(Soundscape.prototype),played=[]
  Object.assign(sound,{voices:[],a:{currentTime:1},nextWing:0,nextSong:0,next:100,played:new WeakSet(),volume(v){this.v=v},birdSound(t,src,wing){played.push(wing)}})
  const previous=globalThis.document
  globalThis.document={hidden:false}
  try{
    flock.birds=[]
    flock.time=10
    flock.overhead(view,e,life,.01,0,0)
    assert.ok(flock.flyby.length>=1&&flock.flyby.length<=3)
    const bird=flock.flyby[0]
    const visible=[{bird,pan:.1,depth:.5}]
    for(const [hour,room,soundOn,sky,present] of [
      [10,null,true,0,false],[10,{},true,0,true],[10,null,false,0,true],
      [22,null,true,0,true],[8,null,true,4,true]
    ]){
      life.s.minutes=hour*60;life.s.sound=soundOn;life.room=room
      sound.update(life,sky,present?visible:[])
    }
    assert.deepEqual(played,[])
    sound.update(life,0,visible)
    assert.deepEqual(played,[true,false])
    sound.nextWing=0
    sound.update(life,0,visible)
    assert.equal(played.length,2)
  }finally{
    if(previous===undefined)delete globalThis.document
    else globalThis.document=previous
  }
})
