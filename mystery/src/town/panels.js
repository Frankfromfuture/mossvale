import {affinityTier,askForItem} from '../../shared/town-affinity.mjs'
import {openBag} from './backpack.js'
import {guestThought} from './caravans.js'
import {menus} from './dining.js'
import {actionIcon} from './action-icons.js'
import {junctions} from './avenues.js'
import {sites,market,farmEntry,districtName,halfBeds} from './highland.js'
import {byId,objects,houses,parkGate,windPark,koi,gatherings,dist,games,mod} from './world.js'
import {farmMember,title,items,clock,weather,climate,shelter,raining,day,jobsDone,clockRates} from './life.js'
import {face} from './wardrobe.js'
import {remember,greeting,giveGift} from './company.js'
import {attachTalk} from './conversation.js'
import {Atlas} from './atlas.js'
import {buildingIcon,categoryIcon} from './landmark-art.js'
import {gameArt,icon,placeArt,weatherIcon,skyline} from './sprites.js'

export const $=id=>document.getElementById(id)
const esc=x=>String(x).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;')
const costText=cost=>Object.entries(cost).map(([k,n])=>title(k)+(n>1?' × '+n:'')).join('、')
const meta=t=>'<div class="meta">'+t+'</div>'
const para=t=>'<p>'+t+'</p>'
const head=t=>'<h3>'+t+'</h3>'
const grid=t=>'<div class="grid">'+t+'</div>'
const actions=t=>'<div class="actions">'+t+'</div>'
const goodsAt={...menus,mill:['wheat','flour'],bread:['bread'],post:['paper'],flower:['flower','seed'],cafe:['tea'],shop:['seed','wheat','apple','turnip','tomato','water'],clinic:['herb'],bee:['honey'],fish:['fish'],wood:['wood'],boat:['shell'],books:['book'],stars:['star']}
const recipes={mill:[{wheat:1},'flour','磨面粉'],wood:[{wood:2},'toy','做小木船']}
const venues={inn:'laundry',school:'cricket',station:'tie-break',bath:'frescobol',boat:'slalom',beacon:'stari-most',bee:'orchard',fish:'angle',hall:'chime',wood:'mini-ramp',flower:'balote',stars:'snowball-fight'}
const source={jam:'farmstead',teaLeaf:'farmstead',soup:'farmstead',apple:'apple',herb:'herb',water:'well',wood:'rack',flower:'wild',shell:'boat',fish:'fish',seed:'shop'}
const provider=k=>objects.find(o=>o.kind===source[k])||byId[source[k]]||byId[Object.keys(goodsAt).find(a=>goodsAt[a].includes(k))]||byId[Object.keys(recipes).find(a=>recipes[a][1]===k)]
const farmStop={...farmEntry,type:'junction',street:'农场 · 田边入口'}
const buildingGroups={
  餐饮:['cafe','fish','tea','bread','ice','canteen',...Object.keys(menus)],
  商店:['oven','flower','shop','cloth','herbal','sails','shellshop'],
  住宅旅宿:['home','inn','lodge','farmstead'],
  工坊:['mill','wood','sugar','print','kiln','nets','jamhouse','forge','sawyer','loom'],
  农牧:['bee','seedhouse','nursery','dairy','fieldlab'],
  文化休闲:['stars','books','bath','chimes','studio','go','lens','almanac','luthier'],
  公共服务:['school','hall','post','clinic','station','beacon','boat','ranger','fairhall']
}
const buildingType=new Map(Object.entries(buildingGroups).flatMap(([type,ids])=>ids.map(id=>[id,type])))
// Player's question followed by the four replies, from acquaintance to confidant.
const invitations={
  sit:['坐下来歇一会儿？','好，谢谢。','好，给我留个位置。','来，挤一挤，坐我旁边。','正想跟你安静坐会儿呢。'],
  tea:['一起喝杯茶吗？','好，谢谢邀请。','好呀，我喜欢淡一点的。','来，我给咱俩倒茶。你慢慢说。','好。茶慢慢喝，心里那点事也慢慢说。'],
  home:['来河畔民宿喝茶吧？','好，打扰了。','好呀，咱们坐窗边吧。','好，靠窗那把椅子归我了！','好，找个清静的角落，咱俩说点心里话。'],
  walk:['陪我散散步吧？','可以，你带路吧。','好啊，我也想透透气。','走！今天你挑路，我陪你。','嗯，我陪你。想走多慢都行。'],
  lantern:['一起提灯走走？','好，路上小心。','好啊，去河边看灯影。','走，咱们比比谁的灯影长。','来，灯给我提。你挨着我慢慢走。'],
  read:['去图书馆看书吗？','好，馆里见。','好，我正想找本新书。','行，你替我挑一本，我也替你挑。','好啊，跟你各看各的书也自在。'],
  coffee:['去桥头喝杯咖啡？','好，麻烦带路。','好，咱们去坐窗边。','走，找张桌子好好聊聊。','好啊，有些话只想说给你听。'],
  nap:['去沙滩晒太阳吧？','好，去坐一会儿。','走吧，我想听着海浪打个盹。','我睡着了记得叫我啊。','好，有你在我才敢放心打个盹。'],
  picnic:['一起去野餐吗？','好，辛苦你准备了。','好呀，我来找棵树荫大的。','走，咱俩挑个能躺着看云的地方。','好，今天什么都先放一放，陪你看云。'],
  paint:['一起去画山景？','好，我试试。','好，我想先画山顶那片云。','好啊，画完换着看，不许笑我。','好。山里清静，正想跟你说说心里话。'],
  bath:['去泡温泉吗？','好，谢谢邀请。','好，正好暖暖身子。','走吧，泡完咱俩都松快松快。','好。说真的，最近我也有些累。'],
  fish:['一起去钓鱼？','好，我带路吧。','走吧，我知道哪儿的鱼多。','来比一场？输了可别怪鱼。','走吧，有你陪着，空手回来也高兴。'],
  skip:['去河边打水漂吧？','好，去试试。','好，咱们比比谁扔得远。','好啊，可别想让我让着你。','走，我把最趁手的石子留给你。'],
  boat:['一起去坐船吗？','好，请先上船。','好啊，我来划第一程。','上船！累了就换我划。','嗯，你靠着歇会儿，桨交给我。']
}
// A detail page keeps its parent shortcut until another section takes over.
const sectionActions={
  'hero-sheet':'me',inventory:'bag','farm-ledger':'farmLedger',farmbook:'farmLedger',
  'town-roster':'people','guest-card':'people','slow-page':'slow',quests:'jobs',cartography:'map',handbook:'help'
}
export class Panels{
  constructor(life,app){
    this.life=life;this.s=life.s;this.app=app;this.layer=$('layer')
    this.stack=[];this.seq=0;this.handlers=new Map()
    this.speech=$('speech')
    this.shortcuts=[...document.querySelectorAll('.shortcuts button[data-act]')]
    this.controls=[...document.querySelectorAll('.town-bar button[data-act]'),...this.shortcuts]
    const select=e=>{
      if(e.target===this.layer){this.dismiss();return}
      const key=e.target.closest('[data-ui]')?.dataset.ui
      if(key){this.app.beep(570,.052);this.handlers.get(+key)?.()}
    }
    for(const root of [this.layer,this.speech])root.addEventListener('click',select)
  }
  markShortcut(action){
    for(const button of this.shortcuts){
      if(button.dataset.act===action)button.setAttribute('aria-current','page')
      else button.removeAttribute('aria-current')
    }
  }
  switchShortcut(button){
    if(button.matches('[aria-current="page"]')){this.close();return false}
    // Replace the stack in place. show() retires the old screen and its listeners.
    if(this.life.speaker)this.close()
    else this.stack.length=0
    return true
  }
  disposeScreen(){this.cleanScreen?.();this.cleanScreen=null}
  get open(){return !this.layer.hidden}
  hideLayer(){
    this.layer.hidden=true
    this.layer.replaceChildren()
  }
  bind(fn,motion='look'){
    const id=++this.seq
    this.handlers.set(id,()=>this.app.perform(motion,()=>{
      // A closed conversation or a rebuilt screen retires its handlers.
      if(this.handlers.has(id))fn()
    }))
    return ' data-ui="'+id+'"'
  }
  btn(label,fn,style='',disabled=false,motion=this.life.speaker&&!this.open?'talk':'read'){
    return '<button'+this.bind(fn,motion)+' class="'+style+'"'+(disabled?' disabled':'')+'>'+label+'</button>'
  }
  row(label,sub,side,fn,front='',motion){
    return this.btn(front+'<span><b>'+label+'</b>'+(sub?'<small>'+esc(sub)+'</small>':'')+'</span><em>'+side+'</em>',fn,'row',false,motion)
  }
  portrait(p){
    const name=esc(p.name).replaceAll('"','&quot;')
    return '<button type="button" class="profile-face" aria-label="查看'+name+'的资料"'+
      this.bind(()=>this.profile(p))+'>'+face(p)+'</button>'
  }
  personRow(p,sub,side,fn,motion='talk'){
    const label='<span><b>'+esc(p.name)+'</b><small>'+esc(sub)+'</small></span><em>'+side+'</em>'
    return '<div class="row person-row">'+this.portrait(p)+this.btn(label,fn,'person-action',false,motion)+'</div>'
  }
  profile(p){
    if(this.anchor&&this.life.speaker){
      // Keep the speaker and the current choice page, but stop any unfinished action.
      this.savedLines=this.dialogue?.lines
      this.dialogue?.dispose();this.dialogue=null
      this.speech.hidden=true
      this.anchor=null
    }
    this.app.residents.open(p)
  }
  dismiss(){
    if(this.open&&this.life.speaker){
      this.stack.length=2
      this.back()
    }else this.close()
  }
  go(b,label){return this.btn(label||'去'+b.name,()=>this.app.go(b))}
  close(){
    this.markShortcut(null)
    const wasTalking=!!this.life.speaker
    this.disposeScreen()
    this.dialogue?.dispose();this.dialogue=null
    this.speech.hidden=true;this.speech.replaceChildren()
    this.speech.classList.remove('town-talk','writing','tucked')
    this.anchor=null;this.life.speaker=null;this.savedLines=null
    this.hideLayer()
    this.stack=[];this.handlers.clear()
    this.app.panelLayout()
    if(wasTalking){this.app.focus();this.app.zoom('normal')}
    this.app.save();this.app.refresh()
    $(this.app.atTitle?'title-play':'c').focus({preventScroll:true})
  }
  back(){
    if(this.stack.length<2){this.close();return}
    this.stack.pop()
    if(this.life.speaker&&this.stack.length===1){
      this.anchor=this.life.speaker
      this.markShortcut(null)
      this.layer.hidden=true;this.layer.replaceChildren()
      this.app.panelLayout()
      this.show()
      this.speech.querySelector('.profile-face')?.focus({preventScroll:true})
    }else this.show()
  }
  at(anchor,fn){
    if(this.anchor||this.open)this.close()
    this.app.release()
    this.anchor=anchor
    if(anchor.type==='person'||anchor.type==='visitor')this.life.speaker=anchor.person||anchor
    this.stack=[fn];this.show()
    if(this.life.speaker)this.app.zoom('detail')
  }
  push(fn){if(this.anchor)this.close();if(!this.open)this.app.release();this.stack.push(fn);this.show()}
  show(note=''){
    if(!this.stack.length)return
    this.disposeScreen();this.handlers.clear()
    const screen=this.stack.at(-1)()
    this.actionTarget=screen.actionTarget
    const {title,html,big,detail,heart,kind=''}=screen
    if(this.anchor){
      this.dialogue?.dispose();this.dialogue=null
      this.speech.classList.toggle('town-talk',!!this.life.speaker)
      this.speech.classList.toggle('long-title',!this.life.speaker&&title.length>4)
      const portrait=this.life.speaker?this.portrait(this.life.speaker):''
      const caption=portrait+'<b>'+title+(detail?'<small>'+esc(detail)+'</small>':'')+'</b>'+(heart!=null?'<em>'+icon('heart')+Number(heart)+'</em>':'')
      this.speech.innerHTML='<div class="caption">'+caption+'<button class="cross" aria-label="收起气泡"'+this.bind(()=>this.close(),null)+'><span data-symbol="close"></span></button></div><div class="words">'+(note?'<div class="note">'+esc(note)+'</div>':'')+html+'</div>'
      this.speech.hidden=false
      if(screen.chat)this.dialogue=attachTalk(this.speech,this.life.speaker,this.life,this.app,screen.onTopic,this.savedLines,()=>this.close())
      this.savedLines=null
      this.app.refresh()
      return
    }
    const action=kind.split(' ').map(k=>sectionActions[k]).find(Boolean)
    if(action||this.stack.length===1)this.markShortcut(action)
    const back=this.stack.length>1?'<button class="back" aria-label="返回"'+this.bind(()=>this.back(),null)+'><span data-symbol="back"></span></button>':''
    this.layer.innerHTML='<section class="dialog wood '+(big?'big ':'')+kind+'" role="dialog" aria-modal="'+this.app.atTitle+'" aria-labelledby="panelTitle">'+
      '<div class="heading">'+back+'<h2 id="panelTitle">'+title+'</h2><button class="cross" aria-label="关闭"'+this.bind(()=>this.dismiss(),null)+'><span data-symbol="close"></span></button></div>'+
      '<div class="body">'+(note?'<div class="note" role="status">'+esc(note)+'</div>':'')+html+'</div></section>'
    this.cleanScreen=screen.ready?.(this.layer)
    this.layer.hidden=false;$('hover').hidden=true
    this.app.panelLayout()
    this.layer.querySelector('[aria-label="关闭"]').focus({preventScroll:true})
    this.app.refresh()
  }
  done(msg){
    this.life.record(msg);this.app.save();this.show(msg)
  }
  once(id,label,fn,motion='look'){
    const used=this.life.today(id)
    return this.btn(used?'今天已完成':label,()=>{if(this.life.once(id))this.done(fn())},'strong',used,motion)
  }
  deal(label,cost,gain,coins=0,motion=coins>0?'sell':'buy'){
    const {s,life}=this
    const miss=Object.entries(cost).find(([k,n])=>(s.bag[k]||0)<n)
    return this.btn(label,()=>{
      if(miss){this.item(miss[0]);return}
      if(!life.change(cost,gain,coins)){this.show('还差 '+(-coins-s.wallet)+' 枚铜币。可以到杂货店卖东西。');return}
      this.done((Object.keys(gain).length?'得到'+costText(gain):'卖出'+costText(cost))+(coins?'，'+(coins>0?'收入 ':'花了 ')+Math.abs(coins)+' 枚铜币':'')+'。')
    },'',false,miss||s.wallet+coins<0?'look':motion)
  }
  outingLabel(o){
    if(o===windPark)return '东门 · 乐台、棋桌与锦鲤湾'
    if(o===parkGate)return '西街 · 野餐、风筝与睡莲池'
    if(o===koi)return '风铃公园 · 喂锦鲤'
    const guests=this.life.guests(o)
    if(!guests.length)return o.event.activity+' · 暂时没人'
    return guests.map(p=>p.name).join('、')+(guests.some(p=>p.path.length)?'在路上':'在'+o.event.activity)
  }
  parks(){this.map({query:'聚会'})}
  games(){this.map({category:'游乐场'})}
  map(initial={}){
    this.push(()=>{
      const transport=o=>o.kind==='stop'||o.kind==='ferry'
      const buildings=houses.filter(o=>!o.removed)
      // One row per destination, with all of its search terms.
      const groups={
        建筑:buildings,
        街边:objects.filter(o=>!transport(o)&&o.kind!=='cat'),
        交通:[...junctions,...objects.filter(transport)],
        聚会:[parkGate,windPark,...gatherings,koi],
        北坡:[farmStop,...objects.filter(o=>o.kind==='cat'),...sites.filter(o=>o.kind==='timber'?o.id==='pine0':o.kind!=='soil'||o.i%halfBeds===5),games[7],...buildings.filter(o=>o.y< -57)],
        集市:[...market,byId.fairhall],
        餐饮:buildings.filter(o=>buildingType.get(o.id)==='餐饮'),
        游乐场:games
      }
      const stops=new Map(),hero=this.life.hero
      for(const [group,places] of Object.entries(groups))for(const o of places){
        if(o.removed||o.house?.removed)continue
        if(o.type==='game'&&(o.fixture?.removed||byId[o.roof]?.removed))continue
        if(!stops.has(o))stops.set(o,{place:o,distance:dist(o.door||o,hero),tags:[]})
        stops.get(o).tags.push(group)
      }
      for(const stop of stops.values()){
        const o=stop.place
        if(o===farmStop||o.kind==='cat')stop.tags.unshift('农牧')
        if(o.kind==='cat')stop.tags.push('猫')
        if(stop.tags.includes('建筑')){
          stop.building=buildingType.get(o.id)
          if(this.life.people.some(p=>p.home===o.id))stop.tags.unshift('住宅旅宿')
        }
        if(stop.tags.includes('聚会')||['duck','kite','picnic'].includes(o.kind))stop.tags.unshift('公园')
        if(['beach','shells','castle','parasol'].includes(o.kind))stop.tags.unshift('沙滩')
      }
      const sorted=[...stops.values()].sort((a,b)=>a.distance-b.distance)
      const district=o=>o.y< -57?districtName(o):o.y>16?'南岸':o.id==='pizzeria'?'东街':o.y<-15?'北山':o.x<-12?'西街':o.x>11?'东街':'广场'
      const detail=(o,group)=>{
        if(o.kind==='cat')return '露珠农庄 · '+o.breed+(o.nap?' · 睡觉中':'')
        if(o===byId.cloth)return district(o)+' · 一楼成衣架'
        if(o.type==='game')return o.district||o.fixture.name
        if(o.kind==='beach')return '沿潮线捡贝壳，去沙滩打球'
        if(o.type==='junction')return o.street
        if(o.menu)return o.sign+' · '+(o.id==='bluehour'?'钟楼广场':district(o))
        if(group==='聚会')return this.outingLabel(o)
        if(group==='集市')return o.market?'农庄东侧 · 风谷集':'风谷集 · 节庆与共建'
        if(group==='北坡')return districtName(o)
        if(o.type==='house')return o.id==='inn'?'HOTEL · 屋顶收衣':district(o)
        const near=buildings.reduce((best,b)=>!best||dist(b,o)<dist(best,o)?b:best,null)
        return near?near.name+'附近':district(o)
      }
      const rows=sorted.map(({place:o,tags,distance,building})=>{
        const name=o.kind==='soil'?(o.i<halfBeds?'屋后田':'山脚田'):o.name
        const picture=o.type==='house'?buildingIcon(o.id):icon(o.type==='game'?gameArt[o.i]:placeArt(o))
        const keeper=building&&this.life.keepers.get(o.id)
        const sub=(building?building+' · ':'')+detail(o,tags.at(-1))+(keeper?' · '+keeper.name:'')
        const best=o.type==='game'?this.s.records[o.id]:null
        const row=this.row(name,sub,best!=null?'最佳 '+Number(best):Math.round(distance)+' m',()=>this.app.go(o,o===byId.oven),picture)
        if(o.type!=='game'||!o.district)return row
        return '<div class="venue">'+row+'<a href="https://pixelplays.games/'+o.id+'/" target="_blank" rel="noopener noreferrer" aria-label="'+o.name+'原作，打开 Pixel Plays">原作 ↗</a></div>'
      }).join('')
      const art=this.app.art()
      if(!this.atlas||this.atlasCount!==art.additions.size){this.atlas=new Atlas(art);this.atlasCount=art.additions.size}
      const categories=['','建筑',...Object.keys(buildingGroups),'游乐场']
      const filters='<div class="actions map-filters" role="group" aria-label="地点分类">'+categories.map(type=>{
        const label=type==='建筑'?'全部建筑':type||'全部'
        const sticker=categoryIcon(type)
        return '<button type="button" data-category="'+type+'">'+sticker+label+'</button>'
      }).join('')+'</div>'
      const search='<input type="search" placeholder="搜地点或类别" aria-label="搜索地点或类别" autocomplete="off">'
      return {title:'青苔镇地图',badge:'map',kind:'cartography',big:true,
        html:filters+'<div class="gazette">'+this.atlas.draw(hero,sorted)+
          '<div class="directory">'+search+'<div class="stops">'+rows+'<p hidden>没找到这个地点</p></div></div></div>',
        ready:root=>this.atlas.link(root,sorted,initial)}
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
        (open.length?head('街坊的心愿')+open.map(p=>this.personRow(p,p.request,'去聊聊',()=>this.app.go(p))).join(''):'')+
        (n?head('已经帮过')+para(life.people.filter(p=>s.favours[p.id]===2).map(p=>p.name).join('、')):'')}
    })
  }
  log(){this.push(()=>({title:'最近的足迹',badge:'book',kind:'diary',html:this.s.log.map(t=>meta('第 '+Number(t.d)+' 天　'+esc(t.t))+para(esc(t.msg))).join('')||para('从广场开始逛吧。')}))}
  item(k){
    const b=provider(k),make=Object.values(recipes).find(a=>a[1]===k)
    this.push(()=>({title:title(k)+' × '+(this.s.bag[k]||0),badge:k,kind:'inspect',html:'<div class="specimen">'+icon(k)+'</div>'+head('哪里能找到')+para(items[k][2])+(make?para('材料　'+costText(make[0])):'')+meta('杂货店收购价 '+Math.max(1,items[k][1]-1)+' 枚铜币')+
      actions((b?this.go(b):'')+(make?Object.keys(make[0]).map(a=>this.btn('找'+title(a),()=>this.item(a))).join(''):'')+this.go(byId.shop,'去卖东西'))}))
  }
  bag(tab){openBag(this,tab)}
  talk(p,invitation){
    const {s,life,app}=this,w=p.want,guest=p.type==='visitor',cold=p.profile?.tie==='仇人'
    const tone=(...lines)=>lines[affinityTier(s.hearts[p.id])]
    const welcome=s.favours[p.id]===2?'那天多亏你送来的'+title(w)+'。今天去哪儿逛了？':p.line
    const agent=life.keepers.get('oven')===p
    const line=agent?'作物和手作我都帮你卖。按今天的价钱，明早结账。':greeting(life,p,welcome)
    const button=this.btn.bind(this)
    let page='hello',giftPage=0,offers=[]
    // Swap only the choices. The history, keyboard and draft stay with the speaker.
    const menu=next=>{
      page=next
      const row=this.speech.querySelector('.actions')
      const refocus=row.contains(document.activeElement)
      for(const el of row.querySelectorAll('[data-ui]'))this.handlers.delete(+el.dataset.ui)
      row.innerHTML=choices()
      if(refocus)row.querySelector('button:enabled')?.focus({preventScroll:true})
    }
    const say=(question,reply,next='hello',effect)=>{
      this.dialogue.exchange(question,reply,()=>{
        const note=effect?.()
        if(this.anchor===p)menu(next)
        return note
      })
    }
    const leave=(question,reply,act)=>this.dialogue.exchange(question,reply,act,true)
    const back=()=>button('返回',()=>menu('hello'))
    const visit=place=>button('去'+place.name,()=>leave('去'+place.name+'怎么走？','我指给你看，沿这条路走就到了。',()=>app.go(place)))
    const invite=({act,goal})=>{
      const [ask,...answers]=invitations[act]||invitations.walk
      leave(ask,cold?tone('就一会儿。走吧。','行，路上说。','走吧。有话直说就好。','也好，跟你我不用绕弯子。'):tone(...answers),()=>goal?app.slow.trip(act,p,goal):app.slow.start(act,p))
    }
    const familyChat=()=>{
      const relative=life.people.find(q=>q.id===p.kin.other)
      const {familyTalk:talk,familyMeal:meal}=p.book
      const topic=p.kin.family.talks[talk?.index]?.[0]
      const memory=meal?.day===p.book.day?'今晚我们一起吃了饭。':''
      say('你和谁住在一起？',relative.name+'是我'+p.kin.relation+'，我们住在'+byId[p.home].name+'，卧室在二楼。'+
        memory+(topic?'上回我们聊到了'+topic+'。':''))
    }
    const chat=()=>{
      const recent=p.book.chats?.[0]
      const news=recent?'刚才和'+recent.name+'聊起了'+recent.topic+'。'+(recent.started?recent.first:recent.reply):
        guest?guestThought(life,p,climate(s)):'我今天还想去一趟'+byId[p.visit].name+'，你也去看看吧。'
      const detail=page==='news'?p.line:news
      const line=cold?tone('还过得去。','我过得还行。'+detail,detail,'跟你说实话吧。'+detail):
        tone(detail,'最近还挺顺心的。'+detail,detail+'回头咱俩一起去转转？',detail+'能跟你聊聊这些，我就挺高兴的。')
      this.dialogue.ask('news',line,page==='news')
    }
    const sell=()=>{
      const quote=app.farm.quote(p)
      offers=quote.offers||[]
      const line=offers.length&&!cold?tone('','来得巧！','正想找你买呢。','你的东西我信得过。')+quote.line:quote.line
      say('我带了些东西，你想买点什么？',line,offers.length?'sale':'hello')
    }
    const sale=offer=>{
      const {k,cost}=offer
      const question=title(k)+'一份，'+cost+' 枚铜币，行吗？'
      const current=app.farm.quote(p)
      if(!current.offers?.some(o=>o.k===k&&o.cost===cost&&o.day===offer.day)){
        say(question,'等一等，咱们再核对一下价钱和东西吧。');return
      }
      say(question,tone('好的，请收好。','正好用得上！','成交！可算让我买着了。','你带来的，我放心。')+'给你 '+cost+' 枚铜币。','hello',()=>app.farm.sellOne(p,offer))
    }
    const wish=()=>{
      if(!s.favours[p.id]){
        if(page!=='wish')return button('问心愿',()=>this.dialogue.ask('wish',cold?p.request:askForItem(s.hearts[p.id],title(w),p.request)))
        return button(icon(w)+'答应帮忙 · '+title(w),()=>say('好，我帮你找'+title(w)+'。',
          cold?'行，那就拜托你了。':tone('多谢帮忙。','谢啦，顺路就好。','就知道你肯帮忙！','有你这句话，我心里踏实多了。')+'到时候来'+byId[p.work].name+'找我就好。','hello',()=>{
            s.favours[p.id]=1
            life.record('接下'+p.name+'的心愿，找'+title(w)+'。')
            return '心愿已记下'
          }),'strong')
      }
      if(s.favours[p.id]===1){
        if(!s.bag[w])return button('找'+title(w),()=>say(title(w)+'在哪儿能找到？','去'+items[w][2]+'找找看吧。','need'))
        return button(icon(w)+'交给对方 · '+title(w),()=>say('你要的'+title(w)+'，我带来了。',
          cold?'东西收到了。咱们的事以后再说。':tone('收到了，谢谢你。','就是这个，辛苦你跑一趟。','真有你的！下回去广场记得叫我。','我随口提的事，你还真放在心上了。谢谢你。'),'hello',()=>{
            const gain=Math.min(3,100-(s.hearts[p.id]||0))
            if(life.deliver(p))return '铜币 +12'+(gain?'　好感 +'+gain:'　好感已满')+(jobsDone(s)===6?'　河灯会已开放':'')
            return '背包里没有'+title(w)+'了。'
          }),'strong',false,'give')
      }
      return button('约去广场',()=>{
        const question='一起去广场吗？'
        if(shelter(climate(s)))return say(question,'咱们等天晴了再去吧。')
        leave(question,tone('好，喷泉旁见。','好，就在喷泉旁边碰头。','走，看看谁先到喷泉。','嗯，我在喷泉边等你，慢慢来。'),()=>{
          life.stand(true);life.invite=p.id;life.inviteUntil=s.minutes+60;life.go(p,objects[0]);p.social=0
          app.go(objects[0])
        })
      },'',false,'invite')
    }
    const gifts=()=>Object.keys(s.bag).filter(k=>items[k]&&s.bag[k]>0)
    const offerGift=()=>{
      giftPage=0
      const question='我想送你点东西。'
      if(life.today('gift'+p.id))return say(question,'今天已经收过你的礼物啦，留着下次吧。')
      if(!gifts().length)return say(question,'你空着手来陪我说说话，我也很高兴。')
      say(question,cold?'是什么？':tone('谢谢，太客气了。','是给我的吗？让我猜猜。','让我猜猜，有没有猜中的奖励？','你来我就高兴了，还带什么东西呀。'),'gift')
    }
    const give=k=>say('这份'+title(k)+'送给你。',cold?'我收下了。别多想。':k===w?
      tone('谢谢，我很喜欢'+title(k)+'。','哎，我最喜欢'+title(k)+'了，你怎么知道的？','你可真会挑！一下就挑中我最爱的'+title(k)+'。','连我爱'+title(k)+'这样的事你都记在心里。真好。'):
      tone('谢谢，这份'+title(k)+'我收下了。','谢谢！这份'+title(k)+'我收下啦。','好啊，送我的可不许反悔。','今天最让我高兴的，是你惦记着我。'),'hello',()=>{
      return giveGift(life,p,k)
    })
    const farm=()=>{
      const pass=s.farmGuests.includes(p.id)
      return button('一起去农庄',()=>leave('去我农庄转转？','好啊，带我去看看田里种了什么。',()=>{
        app.slow.start('walk',p);app.go(farmStop)
      }),'strong',false,'invite')+(farmMember(p)?'':button(pass?'取消常客':'设为常客',()=>say(
        pass?'以后来农庄前先跟我约一声吧。':'以后想来农庄，随时都能来。',
        pass?'好，我等你的邀请。':'那太好啦，谢谢你！','farm',()=>
          life.toggleFarmGuest(p)?p.name+'可以随时来农庄了。':'下次来农庄要先邀请'+p.name+'。')))+back()
    }
    const choices=()=>{
      if(page==='sale')return offers.map(o=>button(icon(o.k)+'卖一份'+title(o.k)+' · '+o.cost+' 币',()=>sale(o),'strong',false,'sell')).join('')+back()
      if(page==='gift'){
        const keys=gifts(),start=giftPage*4
        return keys.slice(start,start+4).map(k=>button(icon(k)+title(k)+' × '+Number(s.bag[k]),()=>give(k),'',false,'give')).join('')+
          (keys.length>4?button('换一页',()=>{giftPage=(giftPage+1)%Math.ceil(keys.length/4);menu('gift')}):'')+back()
      }
      if(page==='wish')return wish()+button('再想想',()=>menu('hello'))
      if(page==='need')return (provider(w)?visit(provider(w)):'')+back()
      if(page==='farm')return farm()
      if(page==='more')return (agent?button('卖给他一份',sell,'',false,'bag'):'')+(p.kin?button('聊家人',familyChat):'')+button('陪坐',()=>invite({act:'sit'}),'',false,'invite')+button('去民宿喝茶',()=>invite({act:'home',goal:byId.home}),'',false,'invite')+
        button('农庄',()=>say('想来我的农庄看看吗？','我一直想去看看，你打算什么时候出发？','farm'))+
        button('人物资料',()=>this.profile(p))+(guest?button('赶集路线',()=>app.farm.book()):visit(byId[p.visit]))+back()
      return button(actionIcon('chat')+(page==='news'?'再聊聊':'聊天'),chat,'strong talk-main')+
        (agent?button(actionIcon('cash')+'寄卖',()=>app.farm.toCounter(),'talk-main',false,'book'):button(actionIcon('cash')+'销售',sell,'talk-main',false,'bag'))+button(actionIcon('tea')+'喝茶',()=>invite({act:'tea'}),'talk-main',false,'invite')+
        button('送礼',offerGift,'',false,'bag')+button('散步',()=>invite({act:'walk'}),'',false,'invite')+(guest?'':wish())+button('更多',()=>menu('more'),'more')
    }
    const relation=p.profile?.details?.tie??p.profile?.tie
    this.at(p,()=>({title:esc(p.name),detail:guest?'来客':[relation,p.job].filter(Boolean).join(' · '),heart:guest?null:s.hearts[p.id]||0,
      chat:true,onTopic:menu,html:para(esc(line))+actions(choices())}))
    if(invitation)invite(invitation)
  }
  weather(){
    const {s,life}=this
    this.push(()=>{
      const t=s.minutes,h=Math.floor(t/180)*180+180,sky=climate(s),hour=mod(t,1440)/60
      return {title:'天气与时间',badge:weatherIcon(sky,hour<6||hour>=19),kind:'weather',html:
        '<div class="almanac">'+skyline(hour,sky)+'<div><b>'+clock(t)+'</b>第 '+day(s)+' 天 · '+weather[sky]+'</div></div>'+
        para('雨会浇透菜圃，街坊会进屋避雨。想看潮水和风浪，去南边的椰湾沙滩。')+
        meta(s.mode<0?'下一段预报　'+clock(h)+' '+weather[climate(s,h)]+'　'+clock(h+180)+' '+weather[climate(s,h+180)]:'天气已固定，选“自然变化”恢复预报。')+
        actions(['自然变化',...weather].map((n,i)=>this.btn(icon(i?weatherIcon(i-1):'leaf')+n,()=>{if(raining(climate(s)))s.lastRain=s.minutes;s.mode=i-1;life.time(0);life.routeNPCs(true);this.app.save();this.close()},s.mode===i-1?'strong':'',!s.speed)).join(''))+
        head('等到')+actions([['清晨',6.5],['正午',12],['黄昏',18.5],['夜里',21]].map(([n,h])=>this.btn(icon(h===21?'moon':h===18.5?'lantern':h===12?'sun':'leaf')+'<span>'+n+'<small>'+clock(h*60)+'</small></span>',()=>{life.time(mod(h*60-s.minutes,1440)||1440);this.close()},'',!s.speed)).join(''))+
        head('时间流速')+actions([...clockRates,0].map(n=>this.btn(n?icon('play')+'播放 '+n+'×':icon('pause')+'暂停',()=>{
          this.app.setSpeed(n);this.close()
        },s.speed===n?'strong':'')).join(''))}
    })
  }
  help(){
    const inTown=this.app.atTitle?()=>'':actions
    this.push(()=>({title:'在青苔镇散步',badge:'help',kind:'handbook',html:para('头顶转着金色四角星的是你。走到树后或屋后时，金色轮廓会勾出你的身影。鼠标悬停或按住物件，名称会浮在它上方。金色轮廓勾出全貌，物件旁还有提示圈。轻点目标，走到跟前就能互动。点屋外的街道走出来。街坊头顶的白色气泡显示他们正在做什么。向右的三角表示正在赶路，旁边的图标表示打算做什么。点街坊的动作图标就能聊天，镜头会拉近到 2×。收起气泡后回到 1×。门前的邮筒、路边的长椅和河岸的钓台也都能用。')+
      head('和街坊、来客说话')+para('点人物走到身边，直接打字或选「聊天」。想卖东西就点「销售」，听完报价，再点想卖的那一份。点「喝茶」或「散步」，等对方答应后一起出发。对方还没说完时收起气泡，就会取消这次动作。')+
      head('街坊闲聊')+para('两人聊天时，点任一人头顶的三个点，就能听他们聊什么。点「加入聊天」，走到他们身边再选一句话接上。在「玩法 → 街坊闲聊」里可以翻看话题、开关自动闲聊，或随机挑一对碰面的街坊聊聊。点「居民」选一个人，进「闲聊」就能读到他最近的对话。')+
      head('北坡的农庄')+para('按 F 或点「农庄」看田地。干活时会显示剩余秒数，点「停手」可取消，材料和体力都会保留。点成熟的作物直接收，点幼苗看还要几天。点空地沿用上次播的种子。换种、浇水、施肥都在农事簿里。穿过屋后田往北是山脚田，出西门就到杉林雪场。往东走到麦浪寄卖行，把作物或手作交给掌柜。街坊买菜会先挑你的货，第二天收钱。风谷集还可以现卖。每季 12 天，初十有花车。')+inTown(this.btn('翻开农事簿',()=>this.app.farm.book()))+head('镇上居民')+para('按 N 或 P 打开居民名册。点头像查看日程、编辑资料或标星。星标也会显示在街坊头顶和地图上。')+head('生活与邀约')+
      para('按 L 或点「生活」查看村民发来的短信。点「赴约」，见面后好感度加 1。下方可以回家、去广场、去最近的公园、去海边、去服装店或去酒吧。按 C 拿起相机。')+
      inTown(this.btn('街坊闲聊',()=>this.app.residents.conversations())+this.btn('出去走走',()=>this.app.slow.outings())+this.btn('发呆模式',()=>this.app.slow.quiet()))+
      head('先试试送个苹果')+para('背包里有两个苹果。找'+this.life.people[7].name+'，点“问心愿”，答应帮忙，再交给她一个。办完六件事，河灯就能亮起来。')+
      inTown(this.go(this.life.people[7],'找'+this.life.people[7].name)+this.btn('去玩游戏',()=>this.games()))+
      head('怎么操作')+para('用一根手指滑动画面，或按住鼠标左键拖动，就能看周围的街景。「远景 0.5×」看街区，「漫游 1×」逛街，「近看 2×」看人物和家具。用滚轮、双指或加减键逐档切换。鼠标停在村民身上或头顶气泡上，村民会停下来，画面上方显示姓名和好感度。游客的气泡是淡蓝色的。方向键或 WASD 走路，E 和身边的人或物互动。空格回到身边，0 看远景。按 M 打开地图，点「农场」去露珠农庄。白色小圆圈标出建筑，点上方的分类按钮找建筑或小游戏。按 G 直接看地图里的游乐场，Esc 返回。')+
      head('后山伐木')+para('从山脚田向东走，或在农场账本点「后山松林」。点成松，走到树旁就会砍。点树桩能看还要长几天。树桩两天后发芽，四天长成幼松，七天后又能砍。新建设施、加盖楼层、买家具都要花金币和木材。挪动、旋转和收纳免费。')+
      head('楼上卧室')+para('多层房屋的木梯在右边。点木梯或上方的楼层按钮，人物会沿台阶上下楼。睡觉和做饭都在露珠农舍。点自家的床可以小睡或过夜，点松木餐桌可以做饭。点书桌可以翻看札记。在楼上点「出门」会先下楼。')+
      head('东门风铃公园')+para('在地图里搜「风铃公园」，去听街坊合奏、接一手棋或喂锦鲤。点聚会地点就能参加。天气好时还可以约街坊过来。')+
      head('沿河与上山')+para('滨河大道的东西两端是小镇出入口，门外各有一座石桥。这条路在钟楼广场和北坡路交会。沿北坡路往北走到农庄南门，往南过老石桥。按 M 打开地图，橙线是滨河大道，绿线是北坡路。点图上的路口就能出发，也可以搜地点或类别。')+
      head('西街榉树公园')+para('沿红桥散步。睡莲池旁有喂鸭的燕麦，草地上能野餐、放风筝。入夜后，到花廊旁找萤火虫。')+
      head('沿着南堤逛逛')+para('在地图里搜「椰湾沙滩」，去潮间带捡贝壳。点小旗就能到场开玩，走到桥头还能试试空中翻身。')+
      head('时间与存档')+para('点右上角的三角暂停，再点双竖线继续。点旁边的数字，在远景 0.5×、漫游 1×、近看 2× 之间切换。暂停时也能缩放。从主菜单继续游戏，镜头回到主角身边就会自动播放。点时钟调整时间流速和天气。点准星回到主角身边。比赛时街坊照常出门，按 Esc 可随时离场。')+
      para('进度、照片、街坊回忆和比赛成绩都自动保存在这台设备的浏览器里。换设备或浏览器会有一份独立存档。')+
      meta('Mossvale · '+$('town-version').firstElementChild.textContent+'　玩法灵感与引擎 <a href="https://github.com/amirmushichge/pixel-plays" target="_blank" rel="noopener noreferrer">Pixel Plays</a> · Amir Mushich 及贡献者')+
      actions([['引擎许可','Pixel Plays · MIT',this.app.license],['字体许可','游戏字体 · OFL',this.app.fontNotice]].map(([label,title,notice])=>
        this.btn(label,()=>this.push(()=>({title,badge:'book',html:'<p class="credits" lang="en">'+esc(notice)+'</p>'})))).join(''))}))
  }
  challenge(g){this.app.play(g)}
}
export {esc,goodsAt,recipes,venues,meta,actions,head,para,grid,costText}
