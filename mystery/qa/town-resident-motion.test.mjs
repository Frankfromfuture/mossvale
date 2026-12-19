import {test} from 'node:test'
import assert from 'node:assert/strict'
import {residents,workLines} from '../shared/town-residents.mjs'
import {careers} from '../shared/town-special.mjs'
import {byId,rooms,gatherings} from '../src/town/world.js'
import {activityPose,activityHands} from '../src/town/daily-actions.js'
import {residentPairs} from '../src/town/resident-actions.js'
import {look} from '../src/town/wardrobe.js'
import {ACTOR_SCALE} from '../src/town/motion.js'

const worker=p=>({...p,activity:'work',phase:'work',to:byId[p.work],task:workLines[p.i],
  path:[],x:0,y:0,level:0,book:{day:1,coins:32,stock:{},done:{}}})
function frame(p,time,pair){
  const pose=activityPose(p,time,false,null,pair)
  const right=[0,-.38,1.27],left=[0,.38,1.27],marks=[]
  const height=look(p).height
  const dot=(...v)=>marks.push(v)
  const line=(a,b,r,c)=>marks.push([...a,...b,r,c])
  activityHands(pose,{right,left,reach:.32,chest:pose.lean,sh:2.13-pose.dip,height,dot,line})
  assert.ok([right,left,...marks].flat().every(Number.isFinite),p.job)
  return {pose,right,left,marks}
}

test('本职、副业和换职都按工序用工具，重画保持原姿势，走动后收起工具',()=>{
  const primary='grain write fold lens strike knead clock sort medicine hive prune pour label load schedule beacon rinse cut caulk fruit skate paint music ball weigh'.split(' ')
  function sample(p,expected){
    const motions=new Set(),paths=new Set()
    const before=JSON.stringify(p.book)
    for(let i=0;i<56;i++){
      const t=.27*i
      const {pose,right,left,marks}=frame(p,t)
      motions.add(pose.motion||pose.kind)
      paths.add([...right,...left].join(','))
      if(pose.kind==='manual'&&pose.weight>.9)assert.ok(marks.length,p.job+' '+pose.motion)
    }
    assert.ok(motions.has(expected),p.name+' '+p.job+' '+[...motions])
    assert.ok(paths.size>24)
    assert.deepEqual(frame(p,3.17),frame(p,3.17))
    assert.equal(JSON.stringify(p.book),before)
    assert.equal(activityPose({...p,walking:true},.43,false),null)
    return motions
  }
  for(const p of residents){
    const main=sample(worker(p),primary[p.i])
    if(!p.branch)continue
    const [id,task]=p.branch
    const q={...worker(p),to:byId[id],task}
    const branch=new Set(Array.from({length:30},(_,i)=>frame(q,i*.4).pose.motion))
    assert.notDeepEqual(branch,main,p.name)
  }
  for(const [job,[id,task]] of Object.entries(careers)){
    const p={...worker(residents[4]),name:'改名后的村民',job,task,to:byId[id],branch:null,profile:{job,traits:['慢热']}}
    const {pose}=frame(p,2)
    if(job!=='镇民')assert.ok(pose.motion!=='ledger'||['店主','寄卖掌柜','杂货店主','旅店老板','上班族'].includes(job),job)
  }
})

test('街坊轮流回应，棋友轮流落子，柜台两侧的交接点一致',()=>{
  const p=worker(residents[1]),q=worker(residents[13]),pairs=new Map()
  p.chatter={started:true};q.chatter={started:false}
  const life={conversations:[{p,q}],townsfolk:[p,q],keepers:new Map([['shop',q]])}
  const sample=time=>{
    residentPairs(life,time,pairs)
    return [p,q].map(who=>frame(who,time,pairs.get(who)))
  }
  sample(0)
  assert.deepEqual(sample(.36).map(f=>f.pose.speak),[true,false])
  assert.deepEqual(sample(1.17).map(f=>f.pose.speak),[false,true])
  life.conversations=[]
  const chess=gatherings.find(o=>o.kind==='chess')
  for(const [i,who] of [p,q].entries())Object.assign(who,{chatter:null,to:chess,activity:'meet',social:1,friend:i?p.name:q.name},chess.event.seats[i])
  const moves=t=>sample(t).map(f=>f.pose.motion)
  const first=moves(.3)
  assert.ok(first.includes('chess')&&first.includes('ponder'))
  assert.deepEqual(moves(1.53),first.reverse())
  const shop=byId.shop,room=rooms[shop.i]
  Object.assign(q,worker(residents[13]),room.seats[0],{social:0})
  Object.assign(p,room.fixtures[0].door,{activity:'shop',stage:'pay',to:shop,social:0})
  const span=Math.hypot(q.x-p.x,q.y-p.y)/ACTOR_SCALE
  for(const [at,color] of [[.37,0xffc447],[.6,0xb87540]]){
    const points=[at-.001,at+.001].map(u=>{
      p.book.errand={left:2*(1-u)}
      const hands=sample(4)
      assert.equal(pairs.size,2)
      const owner=hands.findIndex(f=>f.marks.some(m=>m.at(-1)===color))
      const mark=hands[owner].marks.find(m=>m.at(-1)===color)
      return {owner,x:owner?span-mark[0]:mark[0]}
    })
    assert.notEqual(points[0].owner,points[1].owner)
    for(const {x} of points)assert.ok(Math.abs(x-span/2)<.002)
  }
  p.walking=true
  residentPairs(life,5,pairs)
  assert.equal(pairs.size,0)
})
