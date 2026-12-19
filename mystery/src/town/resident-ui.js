import {action,actionIcon,plannedIcon} from './action-icons.js'
import {randomChat,endChat,meetingSpot,speakUp} from './smalltalk.js'
import {homes,detailLimits,editDetails,genders,interpret,profile,residentDraft,storyLimits,townPerson,validName} from '../../shared/town-special.mjs'
import {memoryText,residents} from '../../shared/town-residents.mjs'
import {byId,roomAt,mod} from './world.js'
import {clock,climate,shelter} from './life.js'
import {starsOf} from '../../shared/town-visitors.mjs'
import {itinerary,occupations,contract} from './livelihood.js'
import {title} from './farm.js'
import {face} from './wardrobe.js'
import {appearance,options,preset} from './guest-look.js'
import {analyse} from './speech-style.js'
import {forgetTalk} from './conversation.js'
import {memories} from './company.js'
import {icon} from './sprites.js'
import {head,meta} from './panels.js'

const escape=v=>String(v??'').replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;')
const names=['相识','日常','模样','口吻']
const field=(title,id,value,length,placeholder='',multi=false)=>{
  const attr=' data-field="'+id+'" maxlength="'+length+'" placeholder="'+escape(placeholder)+'" autocomplete="off"'
  return '<label class="guest-field">'+title+(multi?'<textarea rows="3"'+attr+'>'+escape(value)+'</textarea>':
    '<input type="text"'+attr+' value="'+escape(value)+'">')+'</label>'
}
const story=(d,key,label,hint)=>field(label,key,d[key],storyLimits[key],hint,true)
const detail=(d,key,label,hint,multi=false)=>field(label,key,d.details[key],detailLimits[key],hint,multi)
const select=(title,id,list,value)=>'<label class="guest-field">'+title+'<select data-look="'+id+'">'+
  list.map((v,i)=>'<option'+(i===value?' selected':'')+'>'+v+'</option>').join('')+'</select></label>'
function genderOptions(gender){
  return '<fieldset class="guest-options"><legend>性别</legend>'+genders.map(v=>
    '<button type="button" aria-pressed="'+(gender===v)+'">'+v+'</button>').join('')+'</fieldset>'
}
function where(life,p){
  const [,verb]=action(life,p)
  if(p.chatter||life.company?.person===p||p.path.length)return verb
  const room=roomAt(p)
  return (room?room.house.name+(p.level?' '+(p.level+1)+' 层':''):p.to.name+'附近')+' · '+verb
}
function banner(d,build,status=''){
  const t=editDetails(d)
  const bio=[t.tie,Number.isFinite(d.age)?d.age+' 岁':'',t.job].filter(Boolean).join(' · ')
  const about=[t.traits,t.likes].filter(Boolean).join(' · ')||t.features
  return '<div class="guest-banner"><div class="guest-face">'+face(build)+'</div><div><b data-name>'+escape(d.name||'街坊')+status+'</b>'+
    '<small data-bio>'+escape(bio)+'</small>'+(about?'<small data-traits>'+escape(about)+'</small>':'')+'</div></div>'
}
function identity(d){
  return '<div class="guest-fields">'+field('怎么称呼这个人','name',d.name,12,'填个名字或昵称')+
    field('这个人怎么叫你','call',d.call,12,'比如“小林”')+'</div>'+
    '<div class="guest-pair">'+genderOptions(d.gender)+
    '<label class="guest-field">年龄<input type="number" inputmode="numeric" placeholder="未填写" min="1" max="110" data-field="age" value="'+escape(d.age)+'"></label></div>'+
    detail(d,'tie','和你的关系','比如，暗恋的人、外婆、曾经的室友')+
    detail(d,'features','长什么样 · 边写边看头像','比如，栗色长发，戴圆框眼镜，爱穿浅蓝色卫衣，笑起来很温柔。',true)+
    story(d,'relationship','关系近况','比如，刚搬回镇上，还没找到机会好好聊聊。')+
    story(d,'background','成长背景','在哪里长大？哪些事改变了这个人？')+
    field('你们之间的事','notes',d.notes,280,'比如，我们高中同桌。每次我紧张，阿澈都会先讲个冷笑话。',true)
}
function jobField(job){
  const choices=job&&!occupations.includes(job)?[job,...occupations]:occupations
  return '<label class="guest-field">职业<select data-field="job">'+choices.map(name=>
    '<option'+(job===name?' selected':'')+'>'+escape(name)+'</option>').join('')+'</select></label>'
}
const incomeLabel=c=>c.income==='工资'?'日薪':c.income
function terms(p){
  const c=contract(p)
  return byId[p.work].name+' · '+c.shift+' · '+incomeLabel(c)+' '+c.rate+' 币'
}
function residentFacts(p){
  const c=contract(p)
  const field=(name,value)=>'<span><small>'+name+'</small>'+escape(value)+'</span>'
  return '<div class="resident-facts">'+
    '<span class="resident-status" data-status-for="'+p.id+'"></span>'+
    field('工作处',byId[p.work].name)+field(incomeLabel(c),c.rate+' 币')+field('住处',byId[p.home].name)+'</div>'
}
function dayHint(d){
  return terms(townPerson(d))
}
function daily(d,kin,choices){
  return jobField(d.details.job)+
    '<div class="guest-day"><b>工作安排</b><span data-plan>'+dayHint(d)+'</span></div>'+
    detail(d,'traits','性格','比如，刚认识时话少，熟了以后爱开玩笑。',true)+
    detail(d,'likes','喜好','比如，喜欢拍照、养花，雨天会窝在窗边看小说。',true)+
    '<div class="guest-fields">'+detail(d,'clock','作息','比如，早起，午后小睡')+
    '<label class="guest-field">住处<select data-field="home">'+choices.map(name=>
      '<option'+(d.home===name?' selected':'')+'>'+name+'</option>').join('')+'</select></label></div>'+
    (kin?meta('换住处时，'+kin.relation+'也会一起搬家。'):'')+
    story(d,'reaction','情绪反应','比如，紧张时会说很多话，生气时先安静一会儿。')+
    story(d,'values','在意的事与界限','比如，重视守时，不喜欢别人打听家事。')
}
function voicePage(d,sample){
  return field('见面第一句话','greeting',d.greeting,storyLimits.greeting,'比如，今天有空陪我到河边走走吗？')+
    field('说话习惯','voice',d.voice,200,'可以自己写，也可以用下面的聊天记录提炼。比如，回话很短，习惯先说“嗯嗯”，很少用句号。',true)+
    head('从聊天里找口吻')+
    meta('原话只在本机提炼，退出编辑后清除。')+
    '<div class="guest-status" role="status"></div>'+
    '<label class="guest-field">粘贴原话，每条一行<textarea rows="4" data-lines maxlength="6000" placeholder="只留下这个人说的话，删去时间和昵称。">'+escape(sample.text)+'</textarea></label>'+
    '<div class="actions reader-actions"><button type="button" data-read>提炼口吻</button><button type="button" data-clear>清空原话</button></div>'+
    '<div class="guest-extract" hidden><b>提炼结果</b><p></p><div class="actions"><button type="button" data-use class="strong">采用并编辑</button></div></div>'+
    meta('在线交谈时，游戏会把人物设定和你确认的说话习惯交给 AI，用来生成台词。')
}
function connectReader(root,sample,d){
  const get=s=>root.querySelector(s),area=get('[data-lines]')
  const panel=get('.guest-extract'),msg=get('.guest-status'),voice=get('[data-field=voice]')
  area.oninput=()=>{sample.text=area.value;panel.hidden=true;msg.textContent=''}
  get('[data-read]').onclick=()=>{
    const v=analyse(area.value)
    panel.hidden=!v
    if(!v){msg.textContent='请先粘贴几句原话。';area.focus();return}
    panel.querySelector('p').textContent=v
    panel.scrollIntoView({block:'nearest'})
  }
  get('[data-use]').onclick=()=>{
    voice.value=d.voice=panel.querySelector('p').textContent
    voice.focus();voice.scrollIntoView({block:'center'});panel.hidden=true;msg.textContent='已填入说话习惯，可以继续修改。'
  }
  get('[data-clear]').onclick=()=>{
    sample.text=area.value='';panel.hidden=true;msg.textContent=''
  }
}

function chatRows(entries){
  if(!entries.length)return meta('还没聊过。空闲时，遇见的街坊会停下来聊几句。')
  return '<div class="chat-history">'+entries.map(({person,c})=>{
    const [first,second]=c.started?[person.name,c.name]:[c.name,person.name]
    return '<article><b>'+actionIcon('chat')+escape(c.topic)+'</b><small>第 '+(Math.floor(c.at/1440)+1)+' 天 · '+clock(c.at)+' · '+escape(c.place)+'</small>'+
      '<p><strong>'+escape(first)+'</strong>　'+escape(c.first)+'</p><p><strong>'+escape(second)+'</strong>　'+escape(c.reply)+'</p>'+
      (c.response?'<p><strong>我</strong>　'+escape(c.response.line)+'</p><p><strong>'+escape(c.response.by)+'</strong>　'+escape(c.response.answer)+'</p>':'')+'</article>'
  }).join('')+'</div>'
}
function diary(ui,p,tab){
  const {life}=ui,b=p.book
  if(tab===3)return chatRows((b.chats||[]).map(c=>({person:p,c})))
  const a=itinerary(life.s,p,shelter(climate(life.s)))
  if(tab===1){
    const stock=Object.entries(b.stock).map(([k,n])=>escape(title(k))+' × '+n).join('、')||'空'
    const when=r=>{
      const days=b.day-1-Math.floor(r.at/1440)
      return (days===0?'':days===1?'昨天 ':days+' 天前 ')+clock(r.at)
    }
    const today=b.history.filter(r=>Math.floor(r.at/1440)===b.day-1)
    const sum=sign=>today.reduce((n,r)=>n+Math.max(0,r.amount*sign),0)
    return '<div class="guest-day"><b>今天收入 '+sum(1)+' 币　支出 '+sum(-1)+' 币</b>'+
      '<span>存粮　'+stock+'</span><span>今天已到岗 '+Math.floor(b.worked)+' 分钟'+
      (b.done.pay?' · 已结算':b.shift?' · '+clock(b.shift.end)+' 结算':'')+'</span></div>'+
      meta('到岗满两小时领全薪，时间较短按比例结算。每天按首次到岗的职业结算一次。')+
      (b.history.length?'<div class="guest-agenda daily-ledger">'+b.history.map(r=>
        '<div><time>'+when(r)+'</time><span>'+escape(r.what)+'</span><b>'+
        (r.amount>0?'+'+r.amount:r.amount||'')+'</b></div>').join('')+'</div>':meta('今天还没有收支和活动记录。'))
  }
  if(tab===2){
    const friends=life.people.filter(q=>b.links[q.id]).sort((a,c)=>b.links[c.id]-b.links[a.id])
    return meta('相聚后，双方的交情各加 3 点。每对朋友每天记一次，最多 100 点。')+
      '<div class="grid">'+friends.map(q=>ui.row(escape(q.name),q.id===p.kin?.other?p.kin.relation+' · '+q.job:q.job,'交情 '+b.links[q.id],()=>ui.app.residents.open(q),face(q))).join('')+'</div>'+
      (friends.length?'':meta('今天约在'+a.meet.place.name+'，一起'+a.meet.task+'。'))
  }
  const t=mod(life.s.minutes,1440)
  const active=a.rows.findLast(r=>r.t<=t)
  return '<div class="guest-agenda">'+a.rows.map(row=>{
    const now=row===active,r=now&&row.kind===p.activity?{...row,place:p.to,task:p.task}:row
    const [code,verb,moving]=now?action(life,p):[plannedIcon(p,r.kind,r.place,r.task),r.task]
    return '<div class="'+(now?'now':'')+'"><time>'+clock(row.t)+'</time><b>'+escape(r.place.name)+'</b><span>'+actionIcon(code,moving)+escape(verb)+'</span></div>'
  }).join('')+'</div>'
}

// A pixel arch behind the same portrait used on the street and in dialogue.
const windowArt='<svg class="portrait-view" viewBox="0 0 32 34" shape-rendering="crispEdges" aria-hidden="true">'+
  '<path fill="#a7663d" d="M10 0H22V1H25V3H28V6H30V9H31V12H32V33H30V34H2V33H0V12H1V9H2V6H4V3H7V1H10Z"/>'+
  '<path fill="#ffcf7f" d="M10 1H22V2H25V4H27V6H29V9H30V12H31V32H1V12H2V9H3V6H5V4H7V2H10Z"/>'+
  '<path fill="var(--sky)" d="M11 2H21V3H24V5H27V8H29V12H30V30H2V12H3V8H5V5H8V3H11Z"/>'+
  '<path fill="#fff7d9" d="M3 13H5V11H9V13H12V15H3ZM23 16H26V14H28V16H30V18H23Z"/>'+
  '<path fill="var(--hill)" d="M2 21H5V19H8V20H11V24H20V22H25V20H28V19H30V30H2Z"/>'+
  '<path fill="#fff1ae" d="M2 30H30V31H2Z"/><path fill="#cd8148" d="M1 32H31V33H1Z"/></svg>'

function portrait(p,score,star=false){
  const heart=score===null?'':'<span class="portrait-bond" aria-hidden="true">'+icon('heart')+score+'</span>'
  return '<span class="portrait-window">'+windowArt+face(p)+heart+(star?icon('residentStar'):'')+'</span>'+
    '<span class="portrait-name">'+escape(p.name)+'</span>'
}

export class ResidentUI{
  constructor(ui){this.ui=ui;this.life=ui.life}
  star(p){
    const {ui,life}=this,on=life.starred(p)
    const label=(on?'取消标星':'标星')+p.name
    return '<button class="resident-star" aria-pressed="'+on+'" aria-label="'+label+'" title="'+label+'"'+ui.bind(()=>{
      life.toggleStar(p)
      const stored=ui.app.save()
      const scroll=ui.layer.querySelector('.body').scrollTop
      ui.show(stored?'':'存储已满，本次标星仅在当前页面保留。')
      ui.layer.querySelector('.body').scrollTop=scroll
      ui.layer.querySelector('[data-star="'+p.id+'"]')?.focus({preventScroll:true})
    })+' data-star="'+p.id+'">'+icon('residentStar')+'</button>'
  }
  listen(conversation,joined=false){
    const {ui,life}=this,{p,q,options}=conversation
    if(!life.conversations.includes(conversation))return ui.app.toast('他们已经聊完了。')
    const c=p.chatter
    let heard=joined,answered=false
    if(joined)life.hero.yaw=Math.atan2((p.y+q.y)/2-life.hero.y,(p.x+q.x)/2-life.hero.x)
    const say=(person,line)=>'<div class="street-line'+(person===life.hero?' mine':'')+'">'+(person===life.hero?face(person):ui.portrait(person))+
      '<div><strong>'+escape(person===life.hero?'我':person.name)+'</strong><p>'+escape(line)+'</p></div></div>'
    const reply=i=>{
      speakUp(life,conversation,i)
      ui.app.save()
      ui.show()
    }
    ui.push(()=>{
      let lines=say(p,c.first)+say(q,c.reply),buttons
      if(c.response){
        lines+=say(life.hero,c.response.line)+say(c.response.by===p.name?p:q,c.response.answer)
        buttons=ui.btn('告别',()=>ui.close(),'strong')
      }else if(joined){
        buttons=options.map(([line],i)=>ui.btn(escape(line),()=>reply(i),'chat-choice')).join('')
      }else{
        buttons=ui.btn('离开',()=>ui.close())+ui.btn('加入聊天',()=>ui.app.go(meetingSpot(life,conversation)),'strong')
      }
      return {title:escape(c.topic),kind:'street-chat',badge:'people',html:
        meta(clock(c.at)+'　·　'+escape(c.place))+
        lines+(joined&&!c.response?head('你想说什么？'):'')+'<div class="actions">'+buttons+'</div>',
        ready:root=>{
          if(c.response){
            root.querySelector('.body').scrollTop=root.querySelector('.body').scrollHeight
            if(answered)return
            answered=true
            return ui.app.voice([c.response.by===p.name?p:q,c.response.answer])
          }
          if(heard)return
          heard=true
          return ui.app.voice([p,c.first],[q,c.reply])
        }}
    })
  }
  conversations(){
    const {life,ui}=this,{s}=life
    ui.push(()=>{
      const entries=life.townsfolk.flatMap(person=>(person.book.chats||[]).filter(c=>c.started).map(c=>({person,c})))
        .sort((a,b)=>b.c.at-a.c.at).slice(0,24)
      const enabled=s.smallTalk!==false
      const toggle=()=>{
        s.smallTalk=!enabled
        if(enabled)while(life.conversations.length)endChat(life,life.conversations[0].p)
        ui.app.save();ui.show()
      }
      const roll=()=>{
        if(!randomChat(life,climate(s)))return ui.show('眼下没有两位空闲的街坊碰面，过会儿再试。')
        ui.app.save();ui.show()
      }
      return {title:'街坊闲聊',kind:'town-chats',badge:'people',html:
        '<div class="actions">'+ui.btn('自动闲聊 · '+(enabled?'开':'关'),toggle)+ui.btn('随机聊聊',roll,'strong')+'</div>'+
        meta('从碰面的街坊中挑两位聊几句。每个人的资料里会留下最近 12 次闲聊。')+chatRows(entries)}
    })
  }
  pickPlayers(game,{roles,goal},previous,start){
    const {ui,life}=this,people=life.people
    const draw=()=>{
      const pool=people.slice()
      return roles.map(()=>pool.splice(Math.floor(Math.random()*pool.length),1)[0])
    }
    // Keep edits local until kickoff, including when reopening a finished match.
    let picks=previous?.slice()||draw(),active=0
    const select=p=>{
      const from=picks.indexOf(p)
      if(from>=0)picks[from]=picks[active]
      picks[active]=p
      active=(active+1)%roles.length
      refresh()
    }
    const refresh=()=>{
      ui.layer.querySelectorAll('.match-slots button').forEach((button,i)=>{
        button.setAttribute('aria-pressed',i===active)
        button.querySelector('b').textContent=picks[i].name
      })
      ui.layer.querySelectorAll('.resident-entry').forEach((button,i)=>{
        const slot=picks.indexOf(people[i])
        button.setAttribute('aria-pressed',slot>=0)
        button.querySelector('.match-role').textContent=roles[slot]||''
      })
    }
    ui.push(()=>({
      title:game.name+' · 选人',kind:'town-roster match-picker',badge:'games',ready:refresh,
      html:'<div class="match-goal">'+goal+'，参赛村民好感度 +1</div>'+
        '<div class="match-slots" role="group" aria-label="参赛位置">'+roles.map((role,i)=>
          ui.btn('<span>'+role+'</span><b></b>',()=>{active=i;refresh()})).join('')+'</div>'+
        '<div class="match-tip">'+(roles.length>1?'点位置，再点头像换人':'点头像换人')+'</div>'+
        '<div class="resident-list">'+people.map(p=>
          '<button class="resident-entry"'+ui.bind(()=>select(p))+' title="'+escape(p.name)+'">'+
            portrait(p,life.s.hearts[p.id]||0)+'<span class="match-role"></span></button>'
        ).join('')+'</div>'+
        '<div class="actions">'+ui.btn('随机选人',()=>{picks=draw();active=0;refresh()})+
          ui.btn('开赛',()=>start(picks),'strong')+'</div>'
    }))
  }
  list(){
    const {ui,life}=this
    let last,visiting=false
    const bond=p=>Number(life.s.hearts[p.id])||0
    const group=(people,label)=>{
      if(!people.length)return ''
      return '<div class="resident-list" role="group" aria-label="'+label+'">'+people.map(p=>{
        const star=life.starred(p),subtitle=visiting?starsOf(p):p.job
        const score=visiting?null:bond(p)
        const open=()=>{
          last={p,star,scroll:ui.layer.querySelector('.body').scrollTop}
          this.open(p)
        }
        return '<button class="resident-entry'+(star?' pinned':'')+'" data-resident="'+p.id+'" aria-label="'+p.name+(star?'，已标星':'')+(score===null?'':'，好感度 '+score)+
          '" title="'+escape(p.name+' · '+subtitle+' · '+where(life,p))+'"'+ui.bind(open)+'>'+
          portrait(p,score,star)+'<small class="resident-job">'+escape(subtitle)+'</small></button>'
      }).join('')+'</div>'
    }
    const portraits=()=>{
      if(visiting)return group(life.visitors,'来客')||'<p class="no-visitors">今天还没有来客。</p>'
      const starred=[],others=[]
      for(const p of life.people){
        if(life.starred(p))starred.push(p)
        else others.push(p)
      }
      // Sort only the display copy. Ties keep the original roster order.
      others.sort((a,b)=>bond(b)-bond(a))
      return group(starred,'已标星的居民')+group(others,'居民，按好感度从高到低排列')
    }
    ui.push(()=>({
      title:'人物名册',big:true,badge:'people',kind:'town-roster'+(!visiting&&life.people.length===25?' five-across':''),
      html:'<div class="guest-tabs roster-tabs">'+[life.people,life.visitors].map((list,i)=>
        ui.btn((i?'来客':'居民')+' · '+list.length,()=>{last=null;visiting=!!i;ui.show()},!!i===visiting?'chosen':'')).join('')+
        '</div>'+portraits(),
      ready:root=>{
        if(!last)return
        const portrait=root.querySelector('[data-resident="'+last.p.id+'"]')
        const pinned=!last.star&&life.starred(last.p)
        root.querySelector('.body').scrollTop=pinned?0:last.scroll
        queueMicrotask(()=>{
          portrait?.focus({preventScroll:true})
          portrait?.scrollIntoView({block:'nearest'})
        })
      }
    }))
  }
  updateStatus(){
    const badge=this.ui.layer.querySelector('[data-status-for]')
    if(!badge)return
    const p=this.life.people.find(person=>person.id===badge.dataset.statusFor)
    if(!p)return
    const [code,verb,moving]=action(this.life,p)
    const key=code+'-'+!!moving
    if(badge.title===verb&&badge.dataset.action===key)return
    badge.title=verb
    badge.dataset.action=key
    badge.innerHTML=actionIcon(code,moving)+'<b>'+escape(verb)+'</b>'
  }
  open(p){
    const {ui,life}=this
    if(p.type==='visitor')return this.visitorCard(p)
    let tab=0
    ui.push(()=>{
      const d=p.profile||residentDraft(p)
      const recent=memories(life.s,p).slice(0,3)
      const score=life.s.hearts[p.id]||0
      const bond='<span class="resident-bond">'+icon('heart')+'好感 '+score+
        '<i aria-hidden="true" style="--level:'+score+'%"></i>'+(life.s.favours[p.id]===1?'有约':'')+'</span>'
      const b=p.book,relative=p.kin&&life.people.find(q=>q.id===p.kin.other)
      return {title:'居民资料',badge:'people',kind:'guest-card',ready:()=>this.updateStatus(),
        html:banner(d,p,bond)+residentFacts(p)+
        (relative?'<div class="grid">'+ui.row(escape(relative.name),p.kin.relation+' · 同住','交情 '+b.links[relative.id],()=>this.open(relative),face(relative))+'</div>':'')+
        '<div class="actions resident-profile-tools">'+this.star(p)+
          ui.btn(icon('pencil')+'<span>编辑<span class="extra">人物</span></span>',()=>this.edit(p))+
          ui.btn(icon('walk')+'<span><span class="extra">一起</span>散步</span>',()=>ui.app.go(p,false,{act:'walk'}))+
          ui.btn(icon('tea')+'<span><span class="extra">请来</span>喝茶</span>',()=>ui.app.go(p,false,{act:'home',goal:byId.home}))+
          ui.btn('<span>去找'+escape(p.name)+'</span>',()=>ui.app.go(p),'strong')+'</div>'+
        '<div class="pocket-totals"><span>'+icon('coin')+b.coins+' 币</span><span>'+icon('bread')+'饱腹 '+Math.round(b.full)+'</span><span>'+icon('heart')+'心情 '+Math.round(b.mood)+'</span></div>'+
        '<div class="guest-tabs diary-tabs">'+['今天的打算','生活账本',relative?'亲友':'朋友','闲聊'].map((name,i)=>ui.btn(name,()=>{tab=i;ui.show()},tab===i?'chosen':'')).join('')+'</div>'+
        diary(ui,p,tab)+(tab===2&&recent.length?head('一起做过的事')+recent.map(m=>meta(memoryText(m))).join(''):'')}
    })
  }
  visitorCard(p){
    const {ui,life}=this
    ui.push(()=>{
      const days=Math.floor(p.departure/1440)-Math.floor(life.s.minutes/1440)
      const until=p.book.left?'已离镇':life.s.minutes>=p.departure?'正在离镇':
        (days===0?'今天':days===1?'明天':'第 '+(Math.floor(p.departure/1440)+1)+' 天')+' '+clock(p.departure)+' 启程'
      const field=(label,value)=>'<div><dt>'+label+'</dt><dd>'+value+'</dd></div>'
      return {title:'来客资料',kind:'guest-card visitor-card',badge:'people',
        html:banner({name:p.name},p)+'<dl class="visitor-facts">'+
          field('消费能力','<span class="visitor-stars" aria-label="'+p.stars+' 星">'+starsOf(p)+'</span>')+
          field('住处',byId[p.home].name+(p.room?' '+p.room+' 号房':p.home==='home'?' · 河景房':' · 二楼'))+
          field('停留时间',p.nights+' 晚 · '+until)+field('喜好',p.likes)+field('性别',p.gender)+field('年龄',p.age+' 岁')+'</dl>'+
          (p.book.left?'':'<div class="actions">'+ui.btn('去找'+escape(p.name),()=>ui.app.go(p),'strong')+'</div>')}
    })
  }
  edit(existing){
    const {ui,life}=this
    const scroll=ui.layer.querySelector('.body')?.scrollTop||0
    const d=structuredClone(life.s.edits[existing.id]||residentDraft(existing))
    d.details=editDetails(d)
    d.details.home=d.home
    d.details.job||=existing.job
    Object.assign(d,interpret(d.details))
    const sample={text:''}
    let tab=0,page=0
    const notice=t=>{const el=ui.layer.querySelector('.guest-warning');el.textContent=t;el.hidden=!t}
    const display=()=>appearance(d,d.look)
    const paint=()=>{
      const frame=ui.layer.querySelector('.guest-banner')
      frame.outerHTML=banner(d,display())
      const hint=ui.layer.querySelector('[data-plan]')
      if(hint)hint.textContent=dayHint(d)
    }
    const go=i=>{tab=i;ui.show()}
    const save=()=>{
      const info=profile({...d,name:d.name.trim()})
      const dup=[...residents,...life.people].some(p=>p.id!==d.id&&p.name===d.name.trim())
      if(!info||dup){
        go(0)
        const key=validName(d.name.trim())&&!dup?'age':'name'
        notice(dup?'镇上已经有人叫这个名字了，换个昵称吧。':key==='name'?'请填 1 到 12 个字的昵称，可用中文、字母、数字和间隔号。':'请填 1 到 110 之间的整数年龄，或留空。')
        ui.layer.querySelector('[data-field='+key+']').focus();return
      }
      if(!life.setResident(info,d.look)){
        go(1);notice('这间住宅已有住户，请选一处空房。');return
      }
      forgetTalk(existing.id)
      const stored=ui.app.save()
      ui.back()
      ui.layer.querySelector('.body').scrollTop=scroll
      ui.app.toast(stored?info.name+'的资料已保存。':'存储已满，这次修改仅在当前页面保留。')
    }
    const isAuto=()=>!Object.keys(d.look).length
    const selected=look=>Object.keys(options).every(k=>d.look[k]===look[k])
    const wardrobe=()=>{
      const auto=appearance(d),a=display().choices
      const summary=auto.native?'保留原来的发型和衣着':['hair','cut','specs','color','coat'].filter(k=>k!=='specs'||auto.choices.specs)
        .map(k=>options[k][auto.choices[k]+1]).join(' · ')
      const variants=Array.from({length:12},(_,n)=>{
        const i=page*12+n,look=preset(i)
        return '<button type="button" data-variant="'+i+'" aria-pressed="'+selected(look)+'" aria-label="造型 '+(i+1)+'">'+face(appearance(d,look))+'</button>'
      }).join('')
      return '<button type="button" data-auto class="guest-auto" aria-pressed="'+isAuto()+'">'+face(auto)+
        '<span><b>按描述搭配</b><small>'+summary+'</small></span><em>'+(isAuto()?'已选用':'重新选用')+'</em></button>'+
        '<div class="guest-pages">'+ui.btn('上一组',()=>{page=(page+7)%8;ui.show()})+'<b>造型 '+(page+1)+' / 8</b>'+ui.btn('下一组',()=>{page=(page+1)%8;ui.show()})+'</div>'+
        '<div class="guest-faces">'+variants+'</div>'+head('微调模样')+
        '<div class="guest-fields">'+Object.entries(options).map(([id,[label,...list]])=>select(label,id,list,a[id])).join('')+'</div>'
    }
    const ready=root=>{
      for(const el of root.querySelectorAll('[data-field]'))el.oninput=()=>{
        const k=el.dataset.field
        if(Object.hasOwn(detailLimits,k)){
          d.details[k]=el.value
          Object.assign(d,interpret(d.details))
          if(k==='features')d.look={}
        }else d[k]=k==='age'?(el.value===''?null:el.valueAsNumber):el.value
        if(['notes','voice','call'].includes(k)||Object.hasOwn(storyLimits,k))return
        if(k==='name')root.querySelector('[data-name]').textContent=d.name||'街坊'
        else paint()
        notice('')
      }
      for(const b of root.querySelectorAll('.guest-options button'))b.onclick=()=>{
        d.gender=b.textContent
        for(const option of root.querySelectorAll('.guest-options button'))
          option.setAttribute('aria-pressed',String(option===b))
        paint()
      }
      if(tab===2){
        const auto=root.querySelector('[data-auto]')
        const refresh=()=>{
          auto.setAttribute('aria-pressed',String(isAuto()))
          auto.querySelector('em').textContent=isAuto()?'已选用':'重新选用'
          for(const b of root.querySelectorAll('[data-variant]'))
            b.setAttribute('aria-pressed',String(selected(preset(Number(b.dataset.variant)))))
          const choices=display().choices
          for(const el of root.querySelectorAll('[data-look]'))el.selectedIndex=choices[el.dataset.look]
          paint()
        }
        auto.onclick=()=>{d.look={};refresh()}
        for(const el of root.querySelectorAll('[data-look]'))el.onchange=()=>{
          d.look[el.dataset.look]=el.selectedIndex;refresh()
        }
        for(const el of root.querySelectorAll('[data-variant]'))el.onclick=()=>{
          d.look=preset(Number(el.dataset.variant));refresh()
        }
      }
      if(tab===3)connectReader(root,sample,d)
    }
    ui.push(()=>({title:'编辑人物',badge:'residentStar',kind:'guest-editor',ready,
      html:banner(d,display())+'<div class="guest-tabs">'+names.map((name,i)=>ui.btn(name,()=>go(i),tab===i?'chosen':'')).join('')+'</div>'+
        '<div class="guest-questions">'+[()=>identity(d),()=>daily(d,existing.kin,life.availableHomes(existing).map(id=>homes[id])),wardrobe,()=>voicePage(d,sample)][tab]()+'</div>'+
        '<div class="guest-warning" role="alert" hidden></div><div class="actions guest-steps">'+
          (tab?ui.btn('上一步',()=>go(tab-1)):'')+
          ui.btn('保存修改',save,'strong')+
          (tab<3?ui.btn('下一步',()=>go(tab+1)):'')+'</div>'}))
  }
}
