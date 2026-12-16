import assert from 'node:assert/strict'
import test from 'node:test'
import {direction,sunIndex,exposure,combineSun} from '../src/town/solar.js'
import {Daylight} from '../src/town/daylight.js'

test('白天跨过整点与 10:08，比赛复用同一对阴影，日照仍随小镇走',()=>{
  const play=new Daylight(),street=new Daylight()
  const playingKeys=new Set(),streetKeys=new Set()
  for(let frame=0;frame<3600;frame++){
    const state={minutes:525+frame*1.6/60,speed:1}
    const a=play.sample(state,0,1/60,true),b=street.sample(state,0,1/60)
    playingKeys.add(a.key);streetKeys.add(b.key)
    assert.equal(a.noon,b.noon)
    assert.equal(a.solar,b.solar)
    assert.equal(a.alpha,Math.round((b.solar-a.a.solar)*256))
  }
  assert.equal(playingKeys.size,1)
  assert.equal(streetKeys.size,4)
})

test('雨停后地面还在变干时，比赛沿用街道的两次光照采样',()=>{
  const state={minutes:611,lastRain:598,speed:1}
  const play=new Daylight(),street=new Daylight()
  assert.deepEqual(play.sample(state,0,1/60,true),street.sample(state,0,1/60))
})

test('日影由西向东转，正午最短，建筑和人物共用时刻',()=>{
  const morning=direction(sunIndex(7)),noon=direction(sunIndex(12.5)),evening=direction(sunIndex(18))
  assert.ok(morning.x< -1&&evening.x>1&&Math.abs(noon.x)<1e-6)
  assert.ok(Math.hypot(noon.x,noon.y)<.4)
  const merged=combineSun(3,2<<12)
  assert.equal(exposure(sunIndex(6.5))(merged),1)
  assert.equal(exposure(sunIndex(7.5))(merged),.5)
  assert.equal(exposure(sunIndex(12.5))(merged),0)
  assert.equal(exposure(sunIndex(18.5))(merged),2/3)
})
