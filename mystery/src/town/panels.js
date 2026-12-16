import {menus} from './dining.js'
import {junctions} from './avenues.js'
import {sites,market,farmEntry,districtName,halfBeds} from './highland.js'
import {byId,objects,houses,parkGate,windPark,koi,gatherings,dist,games,mod} from './world.js'
import {farmMember,title,items,clock,weather,climate,shelter,raining,day,jobsDone} from './life.js'
import {face} from './wardrobe.js'
import {remember,greeting} from './company.js'
import {attachTalk} from './conversation.js'
import {Atlas} from './atlas.js'
import {gameArt,icon,placeArt,weatherIcon,skyline} from './sprites.js'

export const $=id=>document.getElementById(id)
const esc=x=>String(x).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;')
const costText=cost=>Object.entries(cost).map(([k,n])=>title(k)+(n>1?' × '+n:'')).join('、')
const where=p=>p.to?.name==='你身边'?(p.path.length?'在来找你的路上':'在你身边'):p.to?.event?(p.path.length?'去'+p.to.name:p.friend?'和'+p.friend+p.to.event.activity:p.task):p.social>0?'和'+p.friend+'聊天':p.inside?p.to.name+(p.level?' · '+(p.level+1)+' 层卧室':'内'):p.path.length?'去'+p.to.name:p.to!==p.goal?'在'+p.to.name+'附近':p.task
const purse=n=>'<span class="money">'+icon('coin')+n+'</span>'
const meta=t=>'<div class="meta">'+t+'</div>'
const para=t=>'<p>'+t+'</p>'
const head=t=>'<h3>'+t+'</h3>'
const grid=t=>'<div class="grid">'+t+'</div>'
const actions=t=>'<div class="actions">'+t+'</div>'
const goodsAt={...menus,mill:['wheat','flour'],bread:['bread'],post:['paper'],flower:['flower','seed'],cafe:['tea'],shop:['seed','wheat','apple','water'],clinic:['herb'],bee:['honey'],fish:['fish'],wood:['wood'],boat:['shell'],books:['book'],stars:['star']}
const recipes={home:[{apple:2},'jam','熬果酱'],mill:[{wheat:1},'flour','磨面粉'],bread:[{flour:1},'bread','烤面包'],clinic:[{herb:1,water:1},'teaLeaf','泡薄荷茶'],wood:[{wood:2},'toy','做小木船'],fish:[{fish:1},'soup','熬鱼汤']}
const venues={inn:'laundry',school:'cricket',station:'tie-break',bath:'frescobol',boat:'slalom',beacon:'stari-most',bee:'orchard',fish:'angle',hall:'chime',wood:'mini-ramp',flower:'balote',stars:'snowball-fight'}
const source={apple:'apple',herb:'herb',water:'well',wood:'rack',flower:'wild',shell:'boat',fish:'fish',seed:'shop'}
const provider=k=>objects.find(o=>o.kind===source[k])||byId[source[k]]||byId[Object.keys(goodsAt).find(a=>goodsAt[a].includes(k))]||byId[Object.keys(recipes).find(a=>recipes[a][1]===k)]
export class Panels{
  constructor(life,app){
    this.life=life;this.s=life.s;this.app=app;this.layer=$('layer')
    this.stack=[];this.seq=0;this.handlers=new Map()
    this.speech=$('speech')
    const select=e=>{
      if(e.target===this.layer){this.close();return}
      const key=e.target.closest('[data-ui]')?.dataset.ui
      if(key){this.app.beep(570,.052);this.handlers.get(+key)?.()}
    }
    for(const root of [this.layer,this.speech])root.addEventListener('click',select)
  }
  disposeScreen(){this.cleanScreen?.();this.cleanScreen=null}
  get open(){return !this.layer.hidden}
  bind(fn){this.handlers.set(++this.seq,fn);return ' data-ui="'+this.seq+'"'}
  btn(label,fn,style='',disabled=false){
    return '<button'+this.bind(fn)+' class="'+style+'"'+(disabled?' disabled':'')+'>'+label+'</button>'
  }
  row(label,sub,side,fn,front=''){
    return this.btn(front+'<span><b>'+label+'</b>'+(sub?'<small>'+esc(sub)+'</small>':'')+'</span><em>'+side+'</em>',fn,'row')
  }
  go(b,label){return this.btn(label||'去'+b.name,()=>this.app.go(b))}
  close(){
    const wasTalking=!!this.life.speaker
    this.disposeScreen()
    this.dialogue?.dispose();this.dialogue=null
    this.speech.hidden=true;this.speech.replaceChildren()
    this.speech.classList.remove('town-talk','writing','tucked')
    this.anchor=null;this.life.speaker=null
    this.layer.hidden=true;this.layer.replaceChildren();this.stack=[];this.handlers.clear()
    if(wasTalking){this.app.focus();this.app.zoom('normal')}
    this.app.save();this.app.refresh();$('c').focus({preventScroll:true})
  }
  back(){
    if(this.stack.length<2){this.close();return}
    this.stack.pop();this.show()
  }
  at(anchor,fn){
    if(this.anchor||this.open)this.close()
    this.app.release()
    this.anchor=anchor
    if(anchor.type==='person')this.life.speaker=anchor.person||anchor
    this.stack=[fn];this.show()
    if(this.life.speaker)this.app.zoom('detail')
  }
  push(fn){if(this.anchor)this.close();if(!this.open)this.app.release();this.stack.push(fn);this.show()}
  show(note=''){
    if(!this.stack.length)return
    this.disposeScreen();this.handlers.clear()
    const screen=this.stack.at(-1)()
    const {title,html,big,detail,heart,badge='leaf',kind=''}=screen
    if(this.anchor){
      this.dialogue?.dispose();this.dialogue=null
      this.speech.classList.toggle('town-talk',!!this.life.speaker)
      const portrait=this.life.speaker?face(this.life.speaker):icon(placeArt(this.anchor))
      const caption=portrait+'<b>'+title+(detail?'<small>'+esc(detail)+'</small>':'')+'</b>'+(heart!=null?'<em>'+icon('heart')+Number(heart)+'</em>':'')
      this.speech.innerHTML='<div class="caption">'+caption+'<button class="cross" aria-label="收起气泡"'+this.bind(()=>this.close())+'><span data-symbol="close"></span></button></div><div class="words">'+(note?'<div class="note">'+esc(note)+'</div>':'')+html+'</div>'
      if(screen.chat)this.dialogue=attachTalk(this.speech,this.life.speaker,this.life,this.app,screen.resume,screen.onTopic)
      this.speech.hidden=false
      this.app.refresh()
      return
    }
    const badgeArt=['map','people','tea','jobs','park','beach','games','bag','settings'].includes(badge)
      ?'<span data-sticker="'+badge+'"></span>':icon(badge)
    const back=this.stack.length>1?'<button class="back" aria-label="返回"'+this.bind(()=>this.back())+'><span data-symbol="back"></span></button>':''
    this.layer.innerHTML='<section class="dialog wood '+(big?'big ':'')+kind+'" role="dialog" aria-modal="true" aria-labelledby="panelTitle">'+
      '<div class="heading">'+back+badgeArt+'<h2 id="panelTitle">'+title+'</h2><button class="cross" aria-label="关闭"'+this.bind(()=>this.close())+'><span data-symbol="close"></span></button></div>'+
      '<div class="body">'+(note?'<div class="note" role="status">'+esc(note)+'</div>':'')+html+'</div></section>'
    this.cleanScreen=screen.ready?.(this.layer)
    this.layer.hidden=false;$('hover').hidden=true
    this.layer.querySelector('[aria-label="关闭"]').focus({preventScroll:true})
    this.app.refresh()
  }
  done(msg){
    this.life.record(msg);this.app.save();this.show(msg)
  }
  once(id,label,fn){
    const used=this.life.today(id)
    return this.btn(used?'今天已完成':label,()=>{if(this.life.once(id))this.done(fn())},'strong',used)
  }
  deal(label,cost,gain,coins=0){
    const {s,life}=this
    const miss=Object.entries(cost).find(([k,n])=>(s.bag[k]||0)<n)
    return this.btn(label,()=>{
      if(miss){this.item(miss[0]);return}
      if(!life.change(cost,gain,coins)){this.show('还差 '+(-coins-s.wallet)+' 枚铜币。可以到杂货店卖东西。');return}
      this.done((Object.keys(gain).length?'得到'+costText(gain):'卖出'+costText(cost))+(coins?'，'+(coins>0?'收入 ':'花了 ')+Math.abs(coins)+' 枚铜币':'')+'。')
    })
  }
  outingLabel(o){
    if(o===windPark)return '东门 · 乐台、棋桌与锦鲤湾'
    if(o===parkGate)return '西街 · 野餐、风筝与睡莲池'
    if(o===koi)return '风铃公园 · 喂锦鲤'
    const guests=this.life.guests(o)
    if(!guests.length)return o.event.activity+' · 暂时没人'
    return guests.map(p=>p.name).join('、')+(guests.some(p=>p.path.length)?'在路上':'在'+o.event.activity)
  }
  parks(){
    this.push(()=>({title:'去公园',badge:'park',html:
      grid([windPark,parkGate].map(o=>this.row(o.name,this.outingLabel(o),'出发',()=>this.app.go(o),icon('park'))).join(''))+
      head('街坊小聚')+grid(gatherings.map(o=>this.row(o.name,this.outingLabel(o),o.event.activity,()=>this.app.go(o),icon(o.type==='game'?gameArt[o.i]:placeArt(o)))).join(''))}))
  }
  map(tab=0){
    this.push(()=>{
      const tabs=['建筑','街边','交通','聚会','北坡','集市','餐饮']
      const transport=b=>b.kind==='stop'||b.kind==='ferry'
      const north=o=>o.kind!=='soil'||o.i%halfBeds===5
      const list=[
        ()=>houses,()=>objects.filter(b=>!transport(b)),()=>objects.filter(transport),
        ()=>[parkGate,windPark,...gatherings,koi],
        ()=>[...sites.filter(north),games[7],...houses.filter(o=>o.y< -57)],
        ()=>[...market,byId.fairhall],
        ()=>houses.filter(o=>o.menu||['cafe','fish','tea','bread','ice','oven','canteen'].includes(o.id))
      ][tab]()
      const buttons=tabs.map((t,i)=>this.btn(t,()=>{tab=i;this.show()},i===tab?'strong':'')).join('')
      const district=o=>o.y< -57?districtName(o):o.y>16?'南岸':o.id==='pizzeria'?'东街':o.y<-15?'北山':o.x<-12?'西街':o.x>11?'东街':'广场'
      const nearest=o=>houses.slice().sort((a,b)=>dist(a,o)-dist(b,o))[0].name
      const sorted=list.slice().sort((a,b)=>dist(a,this.life.hero)-dist(b,this.life.hero))
      if(tab===2)sorted.unshift(junctions[4],...junctions.slice(0,4))
      if(!this.atlas||this.atlasCount!==this.app.art().additions.size){this.atlas=new Atlas(this.app.art());this.atlasCount=this.app.art().additions.size}
      const stops=sorted.map(o=>{
        const name=o.kind==='soil'?(o.i<halfBeds?'屋后田':'山脚田'):o.name
        const sub=o.menu?o.sign+' · '+(o.id==='bluehour'?'钟楼广场':district(o)):tab===6?district(o):o.type==='junction'?o.street:tab===5?(o.market?'农庄东侧 · 风谷集':'风谷集 · 节庆与共建'):
          tab===4?districtName(o):tab===3?this.outingLabel(o):
          tab===0?(o.id==='inn'?'HOTEL · 屋顶收衣':district(o)):nearest(o)+'附近'
        const picture=o.type==='game'?gameArt[o.i]:placeArt(o)
        return this.row(name,sub,Math.round(dist(o.door||o,this.life.hero))+' m',()=>this.app.go(o),icon(picture))
      }).join('')
      return {title:'青苔镇地图',badge:'map',kind:'cartography',big:true,
        html:actions(buttons+this.btn('看远景',()=>{this.close();this.app.zoom('wide')})+
          this.btn('看晒台',()=>{this.close();this.app.seeTerrace()}))+
          '<div class="gazette">'+this.atlas.draw(this.life.hero,this.life.people.filter(p=>this.life.starred(p)),tab===2)+'<div class="stops">'+stops+'</div></div>',
        ready:root=>this.atlas.link(root,sorted)}
    })
  }
  people(){this.app.residents.list()}
  jobs(){
    const {s,life}=this
    this.push(()=>{
      const n=jobsDone(s)
      const pending=life.people.filter(p=>s.favours[p.id]===1)
      const open=life.people.filter(p=>!s.favours[p.id])
      const lamps=Array.from({length:6},(_,i)=>'<span'+(i<n?'':' class="unlit"')+'>'+icon('lantern')+'</span>').join('')
      return {title:'河灯会 · '+n+' / '+life.people.length,badge:'jobs',kind:'quests',html:'<div class="lanterns">'+lamps+'</div>'+para(s.festival?'河灯已经挂好。天气晴好时，傍晚六点来喷泉边看灯。':'帮 6 位街坊办完心愿，就能点亮两岸的河灯。')+actions(this.btn('看足迹',()=>this.log())+this.go(objects[0],'去广场'))+
        head('答应过的事')+(pending.map(p=>this.row(p.name+'想要'+title(p.want),items[p.want][2],s.bag[p.want]?'去交给对方':'找材料',()=>s.bag[p.want]?this.app.go(p):this.item(p.want))).join('')||meta('手头正好有空。'))+
        (open.length?head('街坊的心愿')+open.map(p=>this.row(p.name,p.request,'去聊聊',()=>this.app.go(p),face(p))).join(''):'')+
        (n?head('已经帮过')+para(life.people.filter(p=>s.favours[p.id]===2).map(p=>p.name).join('、')):'')}
    })
  }
  log(){this.push(()=>({title:'最近的足迹',badge:'book',kind:'diary',html:this.s.log.map(t=>meta('第 '+Number(t.d)+' 天　'+esc(t.t))+para(esc(t.msg))).join('')||para('从广场开始逛吧。')}))}
  item(k){
    const b=provider(k),make=Object.values(recipes).find(a=>a[1]===k)
    this.push(()=>({title:title(k)+' × '+(this.s.bag[k]||0),badge:k,kind:'inspect',html:'<div class="specimen">'+icon(k)+'</div>'+head('哪里能找到')+para(items[k][2])+(make?para('材料　'+costText(make[0])):'')+meta('杂货店收购价 '+Math.max(1,items[k][1]-1)+' 枚铜币')+
      actions((b?this.go(b):'')+(make?Object.keys(make[0]).map(a=>this.btn('找'+title(a),()=>this.item(a))).join(''):'')+this.go(byId.shop,'去卖东西'))}))
  }
  bag(){
    this.push(()=>{
      const things=Object.entries(this.s.bag).filter(([k,n])=>items[k]&&n>0)
      const inventory=things.map(([k,n])=>this.btn(icon(k)+'<span>'+title(k)+'</span><b>×'+Number(n)+'</b>',()=>this.item(k),'slot')).join('')
      const empty='<span class="slot blank" aria-hidden="true"></span>'.repeat(Math.max(0,Math.ceil(Math.max(10,things.length)/5)*5-things.length))
      return {title:'背包',badge:'bag',kind:'inventory',html:'<div class="balance">随身物品'+purse(this.s.wallet)+'</div>'+
        '<div class="slots">'+inventory+empty+'</div>'+meta(things.length?'点物品查看用途和出处。':'背包空了，去河边采些花吧。')+
        actions(this.btn('吃点东西',()=>this.app.farm.snack())+this.go(byId.shop,'去杂货店')+this.btn('看足迹',()=>this.log()))}
    })
  }
  talk(subject){
    const {s,life}=this,p=subject.person||subject,w=p.want,cold=p.profile?.tie==='仇人'
    const previous=()=>s.favours[p.id]===2?'那天多亏你送来的'+title(w)+'。今天去哪儿逛了？':p.line
    const hello=greeting(life,p)
    let line=hello.endsWith('，')?hello+previous():hello||previous(),page='hello',giftPage=0,resume=true
    const say=(value,state='hello',note='')=>{resume=false;line=value;page=state;this.app.save();this.show(note)}
    const offline=location.protocol==='file:'
    const ask=()=>{
      if(!s.favours[p.id]){
        if(page!=='wish')return this.btn('问心愿',()=>offline?say(p.request,'wish'):this.dialogue.ask('wish'),'strong')
        return this.btn(icon(w)+'答应帮忙 · '+title(w),()=>{
          s.favours[p.id]=1
          life.record('接下'+p.name+'的心愿，找'+title(w)+'。')
          say(cold?'行。那我先走了。':'多谢！我常去'+byId[p.work].name+'。到时候来找我就好。','hello','心愿已记下')
        },'strong')
      }
      if(s.favours[p.id]===1){
        if(!s.bag[w]){
          const b=provider(w)
          return page==='need'?this.go(b):this.btn('找'+title(w),()=>say('去'+items[w][2]+'找找看吧。','need'),'strong')
        }
        return this.btn(icon(w)+'交给对方 · '+title(w),()=>{
          if(life.deliver(p))say(cold?'东西收到了。咱们的事以后再说。':'对，就是这个！我正等着呢。下回去广场，记得叫我。','hello','铜币 +12　好感 +3'+(jobsDone(s)===6?'　河灯会已开放':''))
        },'strong')
      }
      return this.btn('约去广场',()=>{
        if(shelter(climate(s))){say('咱们等天晴了再去吧。');return}
        life.stand(true);life.invite=p.id;life.inviteUntil=s.minutes+60;life.go(p,objects[0]);p.social=0
        this.app.go(objects[0])
      })
    }
    const gift=()=>{
      const keys=Object.keys(s.bag).filter(k=>items[k]&&s.bag[k]>0)
      const list=keys.slice(giftPage*4,giftPage*4+4).map(k=>this.btn(icon(k)+title(k)+' × '+Number(s.bag[k]),()=>{
        if(!life.once('gift'+p.id))return
        const birthday=(day(s)-1)%48===p.i*2,affection=(k===w?3:1)+(birthday?2:0)
        life.add(k,-1);life.bond(p,affection)
        remember(life,p,'gift',k);life.record('送给'+p.name+'一份'+title(k)+'。')
        say(cold?'我收下了。别多想。':k===w?'我最喜欢'+title(k)+'了，你怎么知道的？':'谢谢！这份'+title(k)+'我收下啦。','hello',(birthday?'生日礼物　':'')+'好感 +'+affection)
      })).join('')
      return list+(keys.length>4?this.btn('换一页',()=>{giftPage=(giftPage+1)%Math.ceil(keys.length/4);this.show()}):'')+this.btn('返回',()=>say(previous()))
    }
    // Change only the action row. Keep the speaker, typewriter, current
    // answer and any unsent draft in place while the player follows up.
    const onTopic=next=>{
      page=next
      const row=this.speech.querySelector('.actions')
      const refocus=row.contains(document.activeElement)
      for(const el of row.querySelectorAll('[data-ui]'))this.handlers.delete(+el.dataset.ui)
      row.innerHTML=choices()
      if(refocus)row.querySelector(next==='hello'?'.more':'button:enabled')?.focus({preventScroll:true})
    }
    const back=()=>offline||page==='need'?say(previous()):onTopic('hello')
    const news=()=>{
      if(!offline)return this.dialogue.ask('news')
      const first=life.once('chat'+p.id)
      if(first)life.bond(p,1)
      const visits=byId[p.visit].name
      const info=shelter(climate(s))?'等'+(raining(climate(s))?'雨':'雪')+'小些，我就去'+visits+'。':(p.social>0?'刚才和'+p.friend+'说起了你。':'')+'我今天还想去一趟'+visits+'，你也去看看吧。'
      say(page==='news'?p.line:info,page==='news'?'hello':'news',first?'好感 +1':'')
    }
    const choices=()=>{
      if(page==='gift')return gift()
      if(page==='wish'||page==='need')return ask()+this.btn('再想想',back)
      if(page==='more')return this.btn('送礼',()=>say(Object.keys(s.bag).length?'给我的吗？':'等你下次来。','gift'),'',life.today('gift'+p.id))+
        this.btn('陪坐',()=>this.app.slow.start('sit',p))+this.btn('散步',()=>this.app.slow.start('walk',p))+
        this.btn('农庄',()=>onTopic('farm'))+this.btn('资料',()=>this.app.residents.open(p))+this.btn('返回',()=>onTopic('hello'))
      if(page==='farm'){
        const invite=this.btn('一起去农庄',()=>{
          if(life.hero.flight)return this.show('下了楼梯再出发吧。')
          this.app.slow.start('walk',p)
          this.app.go({...farmEntry,type:'junction'})
        },'strong')
        const pass=farmMember(p)?'':this.btn(s.farmGuests.includes(p.id)?'取消常客':'设为常客',()=>{
          const added=life.toggleFarmGuest(p)
          this.app.save()
          onTopic('farm')
          this.app.toast(added?p.name+'可以随时来农庄了。':'以后再来农庄，要先邀请'+p.name+'。')
        })
        return invite+pass+this.btn('返回',()=>onTopic('more'))
      }
      const question=this.btn('聊聊近况',news)
      if(page==='news')return this.go(byId[p.visit])+question+this.btn('返回',back)
      return ask()+question+this.btn('更多',()=>onTopic('more'),'more')
    }
    const relation=p.profile?.details?.tie??p.profile?.tie
    this.at(subject,()=>({title:p.name,detail:[relation,p.job].filter(Boolean).join(' · '),heart:s.hearts[p.id]||0,chat:page==='hello',resume,onTopic,html:para(esc(line))+actions(choices())}))
  }
  weather(){
    const {s,life}=this
    this.push(()=>{
      const t=s.minutes,h=Math.floor(t/180)*180+180,sky=climate(s),hour=mod(t,1440)/60
      return {title:'天气与时间',badge:weatherIcon(sky,hour<6||hour>=19),kind:'weather',html:
        '<div class="almanac">'+skyline(hour,sky)+'<div><b>'+clock(t)+'</b>第 '+day(s)+' 天 · '+weather[sky]+'</div></div>'+
        para('雨会浇透菜圃，街坊会进屋避雨。想看潮水和风浪，去南边的椰湾沙滩。')+
        meta(s.mode<0?'下一段预报　'+clock(h)+' '+weather[climate(s,h)]+'　'+clock(h+180)+' '+weather[climate(s,h+180)]:'天气已固定，选“自然变化”恢复预报。')+
        actions(['自然变化',...weather].map((n,i)=>this.btn(icon(i?weatherIcon(i-1):'leaf')+n,()=>{if(raining(climate(s)))s.lastRain=s.minutes;s.mode=i-1;life.time(0);life.routeNPCs(true);this.app.save();this.close()},s.mode===i-1?'strong':'')).join(''))+
        head('等到')+actions([['清晨',6.5],['正午',12],['黄昏',18.5],['夜里',21]].map(([n,h])=>this.btn(icon(h===21?'moon':h===18.5?'lantern':h===12?'sun':'leaf')+'<span>'+n+'<small>'+clock(h*60)+'</small></span>',()=>{life.time(mod(h*60-t,1440)||1440);this.close()})).join(''))+
        head('时间流速')+actions([0,1,4,12].map(n=>this.btn(n?n+'×':'暂停',()=>{s.speed=n;this.close()},s.speed===n?'strong':'')).join(''))}
    })
  }
  help(){
    this.push(()=>({title:'在青苔镇散步',badge:'help',kind:'handbook',html:para('黄箭头指着你。鼠标悬停或用手指按住建筑、物件，上方会显示名称。金色轮廓勾出全貌，物件旁还有提示圈。轻点目标，走到跟前就能互动。点屋外的街道走出来。点村民头顶的气泡开始聊天，镜头会拉近到 2×。收起气泡后回到 1×。门前的邮筒、路边的长椅和河岸的钓台也都能用。')+
      head('北坡的农庄')+para('按 F 或点「农庄」看田地。先收麦，播种、浇水，把粮食装上出货车，在农舍睡一觉。穿过屋后田往北是山脚田，出西门就到杉林雪场。从农庄南门往东走就到风谷集，可以买种子、卖收成。每季 12 天，初十有花车。')+actions(this.btn('翻开农事簿',()=>this.app.farm.book()))+head('镇上居民')+para('按 N 或 P 打开居民名册。点头像查看日程、编辑资料或标星。星标也会显示在街坊头顶和地图上。')+head('在镇上住下来')+para('点「生活」找人散步、布置小屋或拍照。按 L 打开生活，C 取景。发呆时点一下画面就能回来。')+head('先试试送个苹果')+para('背包里有两个苹果。找'+this.life.people[7].name+'，点“问心愿”，答应帮忙，再交给她一个。办完六件事，河灯就能亮起来。')+
      actions(this.go(this.life.people[7],'找'+this.life.people[7].name)+this.btn('去玩游戏',()=>this.games()))+
      head('怎么操作')+para('用一根手指滑动画面，或按住鼠标左键拖动，就能看周围的街景。「远景 0.5×」看街区，「漫游 1×」逛街，「近看 2×」看人物和家具。用滚轮、双指或加减键逐档切换。鼠标停在街坊身上会放大到 2×，移开就恢复。方向键或 WASD 走路，E 和身边的人或物互动。空格回到身边，0 看远景。按 M 查看地图，G 打开游乐场，Esc 返回。')+
      head('楼上卧室')+para('多层房屋的木梯在右边。点木梯或上方的楼层按钮，人物会沿台阶上下楼。点床可以小睡，点书桌可以翻看札记。在楼上点「出门」会先下楼。')+
      head('东门风铃公园')+para('点「公园」，去听街坊合奏、接一手棋或喂锦鲤。点聚会地点就能参加。天气好时还可以约街坊过来。')+
      head('沿河与上山')+para('滨河大道的东西两端是小镇出入口，门外各有一座石桥。这条路在钟楼广场和北坡路交会。沿北坡路往北走到农庄南门，往南过老石桥。按 M 打开地图，在「交通」里点选路口。')+
      head('西街榉树公园')+para('沿红桥散步。睡莲池旁有喂鸭的燕麦，草地上能野餐、放风筝。入夜后，到花廊旁找萤火虫。')+
      head('沿着南堤逛逛')+para('点「沙滩」，去潮间带捡贝壳。点小旗就能到场开玩，走到桥头还能试试空中翻身。')+
      head('时间与存档')+para('点左上角调整时间和天气。手机点右下角的倍率选择远近，电脑用顶部的缩放按钮。点准星回到身边。比赛时街坊照常出门，按 Esc 可随时离场。进度自动保存在浏览器里。')+
      meta('Mossvale · v0.25.1　玩法灵感与引擎 <a href="https://github.com/amirmushichge/pixel-plays" target="_blank" rel="noopener noreferrer">Pixel Plays</a> · Amir Mushich 及贡献者')+
      actions([['引擎许可','Pixel Plays · MIT',this.app.license],['字体许可','秋叶圆体 16 · OFL',this.app.fontNotice]].map(([label,title,notice])=>
        this.btn(label,()=>this.push(()=>({title,badge:'book',html:'<p class="credits" lang="en">'+esc(notice)+'</p>'})))).join(''))}))
  }
  games(){
    this.push(()=>({title:'游乐场 · 12 项',big:true,badge:'games',kind:'arcade',html:meta('点场地在镇里玩，成绩保存在小镇。点「原作」在新标签页打开 Pixel Plays。')+
      grid(games.map(g=>{
        const row=this.row(g.name,g.district||['西岸钓台','西街果树','南岸渡口','码头铜钟'][g.i-8],
          this.s.records[g.id]!=null?'最佳 '+Number(this.s.records[g.id]):'出发',()=>g.roof?this.challenge(g):this.app.go(g),icon(gameArt[g.i]))
        if(!g.district)return row
        return '<div class="venue">'+row+'<a href="https://pixelplays.games/'+g.id+'/" target="_blank" rel="noopener noreferrer" aria-label="'+g.name+'原作，打开 Pixel Plays">原作 ↗</a></div>'
      }).join(''))}))
  }
  challenge(g){this.app.play(g)}
}
export {goodsAt,recipes,venues,meta,actions,head,para,grid,costText}
