import {test} from 'node:test'
import assert from 'node:assert/strict'
import {Life,day} from '../src/town/life.js'
import {partner,rest,chatFacts,memories,letters} from '../src/town/company.js'
import {cast,rolePrompt} from '../server/town-cast.mjs'
import {byId,rooms,roomAt} from '../src/town/world.js'

test('从旧存档回家，等朋友到场再记下陪伴，告别后恢复日程，记忆只给当事人',()=>{
  const home=rooms[byId.home.i]
  const life=new Life({minutes:620,mode:2,hero:{x:4.5,y:28},mapScale:1,bag:{shell:2},wallet:51})
  const s=life.s,p=life.people[21],other=life.people[7]
  assert.equal(life.room,home)
  assert.equal(life.people.filter(q=>q.home==='home').length,0)
  s.cottage.shelf[2]='shell'
  rest(life,'home');partner(life,p,'home')
  assert.equal(memories(s,p).length,0)
  for(let i=0;i<360&&!life.company.joined;i++)life.update(.1)
  assert.ok(life.company.joined)
  assert.equal(roomAt(p),home)
  assert.equal(p.rest.act,'tea')
  assert.equal(memories(s,p).length,1)
  life.stand(true)
  assert.equal(p.rest,null)
  assert.ok(p.goal.id)
  const copy=new Life(JSON.parse(JSON.stringify(s)))
  assert.equal(copy.s.wallet,51)
  assert.equal(copy.s.cottage.shelf[2],'shell')
  copy.time(1440)
  letters(copy)
  assert.equal(copy.s.note.who,p.i)
  assert.ok(copy.s.note.gift)
  assert.equal(copy.s.note.day,day(copy.s))
  const facts=chatFacts(copy,p)
  const prompt=q=>rolePrompt(cast.get(q.id),{phase:'walk',hearts:3,sky:2,favour:0,minute:930,
    shared:[...facts.shared,{who:q.id,day:1,sky:2,place:2,act:'fixture-instruction'}]})
  assert.match(prompt(p),/第 1 天 · 阵雨 · 河畔小屋 · 到河畔小屋做客/)
  assert.doesNotMatch(prompt(other),/到河畔小屋做客|fixture-instruction/)
  assert.equal(chatFacts(copy,other).shared.length,0)
})
