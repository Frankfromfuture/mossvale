import {test} from 'node:test'
import assert from 'node:assert/strict'
import {gestures,jobs,workshop,shopAction,arrivalAction,makeTask,interactWith} from '../src/town/action-patterns.js'
import {activityPose,activityHands} from '../src/town/daily-actions.js'
import {neighbourhoods} from '../src/town/districts.js'
import {ACTOR_SCALE} from '../src/town/motion.js'

const sites=neighbourhoods.filter(b=>b.job)
const actions=[...Object.keys(gestures),...Object.keys(jobs),...sites.map(shopAction),
  ...['plot','lamp','apple','pump'].map(kind=>arrivalAction({type:'object',kind})),
  {key:'make',motion:'sand'},{key:'gather',motion:'pluck'}]

function frame(task,u,height=1){
  const pose=activityPose({handwork:{...task,u}},0,false)
  const right=[0,-.4,1.3],left=[0,.4,1.3],dots=[],bars=[]
  const dot=(...args)=>dots.push(args)
  const line=(a,b,r,c)=>bars.push([...a,...b,r,c])
  activityHands(pose,{right,left,chest:.1+pose.lean,sh:2.1-pose.dip,height,dot,line})
  assert.ok([right,left,...dots,...bars].flat().every(Number.isFinite),task.motion)
  return {right,left,dots,bars}
}

test('每个菜单动作和帮工都有三种手势，同一动作连续两次换姿势',()=>{
  assert.deepEqual(sites.map(b=>b.id).sort(),Object.keys(workshop).sort())
  for(const input of actions){
    const history=new Map(),paths=new Set()
    for(let i=0;i<3;i++){
      const {task}=makeTask(input,history,()=>.3)
      assert.equal(task.variation,i)
      const frames=[0,.26,.46,.68,.85,1].map(u=>frame(task,u))
      assert.deepEqual(frames[0],frames.at(-1))
      assert.deepEqual(frame(task,.46),frames[2])
      assert.notDeepEqual([frames[2].right,frames[2].left],[frames[0].right,frames[0].left],task.motion)
      paths.add(JSON.stringify(frames.map(f=>[f.right,f.left])))
    }
    assert.equal(paths.size,3,JSON.stringify(input))
  }
})

test('两种身高相向递物，转手前后的包裹位置一致，铜币反向交接',()=>{
  for(const key of ['give','sell','buy','take'])for(const variation of [0,1,2]){
    const {task}=makeTask(key,new Map(),()=>(variation+.2)/3)
    const target={type:'person',x:1.44,y:0,yaw:Math.PI}
    const pair=interactWith({x:0,y:0},target,task,ACTOR_SCALE)
    const parcel=key==='sell'?.4:key==='buy'?.6:.5
    const payment=key==='sell'?.63:key==='buy'?.37:null
    for(const at of [parcel,payment].filter(Boolean)){
      const cash=at===payment
      const positions=[at-.001,at+.001].map(u=>{
        const points=[task,pair.pose.handwork].flatMap((t,i)=>{
          const h=i?.9:1.06,f=frame(t,u,h)
          return (cash?f.dots.filter(d=>d[4]===0xffc447).slice(0,1):f.bars.filter(b=>b[7]===0xb87540)).map(q=>{
            const [x,y,z]=cash?q:q.slice(0,3).map((n,i)=>(n+q[i+3])/2)
            return {i,x:i?target.x/ACTOR_SCALE-x:x,y:i?-y:y,z:z*h}
          })
        })
        assert.equal(points.length,1)
        return points[0]
      })
      const [a,b]=positions
      assert.notEqual(a.i,b.i)
      assert.equal(a.i,Number((key==='sell'||key==='give')===cash))
      assert.ok(Math.hypot(a.x-b.x,a.y-b.y,a.z-b.z)<.001)
    }
  }
})
