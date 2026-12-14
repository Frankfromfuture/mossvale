import test from 'node:test'
import assert from 'node:assert/strict'
import {once} from 'node:events'
import http from 'node:http'
import {profile,editDetails,routine} from '../shared/town-special.mjs'
import {Life,plan} from '../src/town/life.js'
import {face} from '../src/town/wardrobe.js'
import {appearance,preset} from '../src/town/guest-look.js'
import {createTownChat} from '../server/town-chat.mjs'
import {analyse} from '../src/town/speech-style.js'

const id='guest-11223344556677889900aabb'
const details={tie:'以前合租的室友',features:'栗色长发，戴圆框眼镜，穿浅蓝色卫衣，微笑',
  job:'儿科护士',traits:'慢热，熟悉后爱开玩笑',likes:'拍照、养花，也喜欢收集旧车票',home:'山脚的小木屋',clock:'早起，午后小睡'}
test('手写资料保留原话，日程和头像使用匹配的地点和造型',()=>{
  const p=profile({id,name:'程蓝',age:32,gender:'女',details})
  assert.deepEqual(editDetails(p),details)
  assert.deepEqual(profile(JSON.parse(JSON.stringify(p))),p)
  assert.equal(p.tie,'')
  assert.deepEqual(p.traits,['慢热','幽默'])
  const rows=routine(p,1)
  assert.equal(rows[0][0],360)
  assert.deepEqual([1,3,4,7].map(i=>rows[i][2]),['clinic','lens','seedhouse','lodge'])
  const auto=appearance(p)
  assert.equal(auto.style.cut,'long')
  assert.equal(auto.style.specs,true)
  assert.equal(auto.style.coat,'hood')
  assert.equal(auto.style.hair,0x814532)
  assert.equal(auto.color,0x609dc6)
  assert.equal(appearance(p,{cut:0}).style.cut,'crop')
  assert.equal(appearance({...p,details:{...details,features:'不戴眼镜'}}).style.specs,false)
})
test('特别街坊的日程、造型和对话分开保存，原住民与新人物各自接话',async t=>{
  const voice=analyse('哈哈，明天去看海呀～\n嗯嗯，行呀～\n哈哈，记住私密样本哦')
  const info=profile({id,name:'程蓝',age:32,gender:'男',tie:'暗恋的人',job:'医生',likes:['摄影','咖啡'],
    traits:['慢热','细心'],notes:'车站认识，别提秘密暗号',voice,clock:'随小镇作息',home:'松烟山舍'})
  const l=new Life({mode:0,minutes:610})
  const original=plan(l.s,l.people[7])
  l.setSpecial(info,preset(33))
  const all=new Set(Array.from({length:96},(_,i)=>face(appearance(info,preset(i)))))
  assert.equal(all.size,96)
  assert.equal(l.people.length,25)
  assert.equal(plan(l.s,l.special)[2].id,'clinic')
  assert.deepEqual(plan(l.s,l.people[7]),original)
  l.time(260)
  assert.equal(l.special.to.id,'lens')
  l.time(490)
  const again=new Life(JSON.parse(JSON.stringify(l.s)))
  assert.equal(again.special.to.id,'lodge')
  assert.equal(face(again.special),face(l.special))
  assert.equal(again.special.level,1)
  assert.match(voice,/哈哈/)
  assert.doesNotMatch(voice,/私密样本|明天去看海/)
  const sent=[]
  const server=http.createServer(createTownChat({provider:()=>({baseUrl:'https://fixture.test',apiKey:'local'}),
    request:async(_,o)=>{
      sent.push(JSON.parse(o.body).messages)
      return Response.json({choices:[{finish_reason:'stop',message:{content:'好呀～'}}]})
    }}))
  server.listen(0,'127.0.0.1');await once(server,'listening')
  t.after(()=>server.close())
  const origin='http://127.0.0.1:'+server.address().port
  let cookie=''
  const send=async(id,profile,text='好久不见')=>{
    const res=await fetch(origin+'/api/town-chat',{method:'POST',headers:{'Content-Type':'application/json',origin,cookie},
      body:JSON.stringify({id,text,profile,state:{minute:610,day:1,sky:0,hearts:2,favour:0,phase:'work'}})})
    if(res.status===200)cookie=res.headers.get('set-cookie').split(';')[0]
    return res.status
  }
  assert.equal(await send(id,info,'只说给程蓝的话'),200)
  assert.match(sent[0][0].content,/暗恋/)
  assert.match(sent[0][0].content,/诊室/)
  assert.doesNotMatch(sent[0][0].content,/秘密暗号|undefined/)
  assert.match(sent[0][1].content,/秘密暗号/)
  assert.match(sent[0][1].content,/哈哈/)
  assert.equal(await send('p7',info),200)
  assert.doesNotMatch(JSON.stringify(sent[1]),/秘密暗号|程蓝/)
  assert.equal(await send(id,info),200)
  assert.match(JSON.stringify(sent[2]),/只说给程蓝的话/)
  assert.equal(await send(id,{...info,tie:'仇人'}),200)
  assert.doesNotMatch(JSON.stringify(sent[3]),/只说给程蓝的话/)
  assert.match(sent[3][0].content,/有过节/)
  assert.equal(await send(id,{...info,name:'<img>'}),400)
  assert.equal(await send(id,{...info,id:'p7'}),400)
  assert.equal(sent.length,4)
  assert.equal(editDetails(again.special.special).likes,'摄影、咖啡')
  assert.equal(await send(id,{...info,details}),200)
  assert.doesNotMatch(sent[4][0].content,/儿科护士|合租|暗恋|收集旧车票|undefined/)
  assert.match(sent[4][1].content,/儿科护士/)
  assert.match(sent[4][1].content,/收集旧车票/)
  assert.equal(await send(id,{...info,details:{...details,job:'甲'.repeat(3000)}}),413)
  assert.equal(sent.length,5)
  again.s.album.push({friends:[2,24],mail:{who:24}})
  again.removeSpecial()
  assert.deepEqual(again.s.album,[{friends:[2]}])
  assert.equal(again.people.length,24)
})
