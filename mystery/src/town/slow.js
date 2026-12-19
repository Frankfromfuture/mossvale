import {restIcon} from './action-icons.js'
import {buildingIcon} from './landmark-art.js'
import {junctions} from './avenues.js'
import {byId,rooms,objects,dist,seaside,parkGate,windPark} from './world.js'
import {day,title,climate,weather} from './life.js'
import {icon} from './sprites.js'
import {defaults} from './town-audio.js'
import {apiPane,bindAPI} from './town-api.js'
import {$,esc,meta,actions,para,grid} from './panels.js'
import {rest,partner,corner,invitations,invitationText} from './company.js'
import {keepsakes,corners} from '../../shared/town-residents.mjs'
import {arrange,showInterior,surfaces,tones} from './cottage.js'
import {takePhoto,album} from './album.js'

const find=kind=>objects.find(o=>o.kind===kind)
const trips=[
  ['coffee','桥头喝咖啡','tea',byId.cafe],['read','去图书馆看书','book',byId.books],
  ['nap','去沙滩晒太阳','beach',objects[seaside]],['picnic','铺开野餐垫','bread',find('picnic')],
  ['paint','去北山写生','paper',find('sketch')],['bath','泡温泉','bath',byId.bath],
  ['fish','去钓台垂钓','fish',find('pier')],['skip','去河边打水漂','shell',find('pier')],
  ['boat','坐船看风景','toy',find('ferry')],['lantern','提灯散步','lamp',null]
]
export class SlowLife{
  constructor(ui,view){
    this.ui=ui;this.view=view;this.s=ui.s;this.life=ui.life
    this.cottageRoom=rooms[byId.home.i]
    this.cottageRoom.cottage=this.s.cottage
    this.mode=''
    this.plant()
  }
  plant(){
    const c=this.s.cottage
    const stage=c.shelf.includes('herb')?Math.min(3,day(this.s)-(c.planted||day(this.s))):0
    if(c.growth!==stage){c.growth=stage;this.invalidate()}
  }
  invalidate(){
    const v=this.view(),floors=this.cottageRoom.floors
    for(const floor of floors)floor.art=null
    if(v){v.prepared=v.prepared.filter(q=>!floors.includes(q));v.cache=null}
  }
  refurnish(){this.plant();this.invalidate();this.ui.app.save()}
  decorate(initial='rug'){
    let category=initial,slot=0
    const {s,ui,life}=this,c=s.cottage
    const select=(label,value)=>ui.btn(label,()=>{category=value;ui.show()},category===value?'strong':'')
    const edit=(what,fn)=>ui.btn(what,()=>{fn();this.refurnish();ui.show()},'',false,'place')
    ui.push(()=>{
      const nav=Object.entries(tones).map(([key,[name]])=>select(name,key)).join('')+select('摆件','shelf')
      let choices=''
      if(category==='shelf'){
        choices=actions(surfaces.map((name,i)=>ui.btn(icon(c.shelf[i]||'leaf')+name,()=>{slot=i;ui.show()},slot===i?'strong':'')).join(''))
        const owned=Object.keys(keepsakes).filter(k=>k!=='photo'&&(k==='lamp'||s.bag[k]||c.shelf.includes(k)))
        const place=k=>{
          const old=c.shelf[slot]
          if(old===k)return
          if(k&&k!=='lamp'){
            if(s.bag[k])life.add(k,-1)
            else c.shelf[c.shelf.indexOf(k)]=''
          }
          if(old&&old!=='lamp')life.add(old)
          if(k==='herb'&&!c.shelf.includes(k)&&!c.planted)c.planted=day(s)
          c.shelf[slot]=k
          if(!c.shelf.includes('herb'))delete c.planted
        }
        choices+=meta('点图上编号选择位置，拖动可互换。'+(slot+1)+' 号'+surfaces[slot]+' · '+(keepsakes[c.shelf[slot]]||'还空着')+'。换下的物件收回背包。')+
          actions(owned.map(k=>edit(icon(k)+keepsakes[k],()=>place(k))).join('')+(c.shelf[slot]?edit('收起来',()=>place('')):'')+
            edit(c.dark?'打开暖灯':'关掉暖灯',()=>{c.dark=!c.dark}))+
          meta('把鲜花、薄荷、贝壳、木船、书、苹果、星图或咖啡带到咖啡馆，挑个位置放好。')
      }else{
        choices=actions(tones[category].slice(1).map((name,i)=>ui.btn(name,()=>{
          c[category]=i;this.refurnish();ui.show()
        },c[category]===i?'strong':'',false,'place')).join(''))
      }
      return {title:'布置河畔民宿',kind:'interior',badge:'house',
        html:'<canvas class="preview-room" aria-label="民宿实景预览"></canvas>'+actions(nav)+choices+
          actions(ui.btn('选一张照片',()=>this.album())+ui.btn('请朋友做客',()=>this.choose('home'))+
          ui.btn(life.room===this.cottageRoom?'看看房间':'去河畔民宿',()=>this.visitHouse(byId.home),'strong')),
        ready:root=>{
          const level=category==='bedding'?1:0
          this.view().prepare(this.cottageRoom,level)
          const art=this.cottageRoom.floors[level].art,canvas=root.querySelector('canvas')
          if(category!=='shelf')showInterior(canvas,art)
          else arrange(canvas,art,slot,(from,to)=>ui.app.perform(from===to?'look':'place',()=>{
            slot=to
            if(from!==to){
              const item=c.shelf[to]
              c.shelf[to]=c.shelf[from];c.shelf[from]=item
              this.refurnish()
            }
            ui.show()
          }))
        }}
    })
  }
  visitHouse(house){
    if(this.life.room?.house===house){this.ui.close();this.ui.app.focus();return}
    this.ui.app.go(house)
  }
  arrive(o){
    const plan=this.life.appointment
    if(!plan)return false
    this.life.appointment=null
    if(plan.goal!==o)return false
    this.start(plan.act,plan.p,o.kind==='bench'?o:null,plan.sms)
    return true
  }
  trip(act,p,goal,sms=false){
    if(!this.s.speed)return this.ui.show('恢复播放后再出发。')
    if(sms||goal&&(goal.type==='house'?this.life.room?.house!==goal:dist(this.life.hero,goal.door||goal)>1.52)){
      this.life.stand(true)
      this.ui.app.go(goal)
      this.life.appointment={act,p,goal,sms}
    }else this.start(act,p,goal?.kind==='bench'?goal:null)
  }
  start(act,p,seat,sms=false){
    if(!this.s.speed)return this.ui.show('恢复播放后再开始活动。')
    const {ui,life}=this
    if(life.hero.flight){ui.show('走完这段楼梯再歇脚吧。');return}
    ui.close()
    life.stand(true)
    if(act==='walk'||act==='lantern'){
      life.hero.lantern=act==='lantern'
    }else rest(life,act,seat)
    if(p)partner(life,p,act,sms)
    ui.app.focus()
    ui.app.save()
    ui.app.toast(p?p.name+'正往这边来。':act==='lantern'?'提好灯笼，点街道散步。':'点街道起身。')
  }
  choose(act,seat,goal){
    const {ui,life,s}=this
    ui.push(()=>({title:act==='home'?'请朋友来河畔民宿':'想和谁一起？',badge:'heart',kind:'residents',
      html:grid([...life.people].sort((a,b)=>(s.hearts[b.id]||0)-(s.hearts[a.id]||0)||dist(a,life.hero)-dist(b,life.hero))
        .map(p=>ui.personRow(p,p.job,'邀请',()=>ui.app.go(p,false,{act,goal:act==='home'?byId.home:goal||seat}))).join(''))}))
  }
  outings(){
    const {ui}=this
    ui.push(()=>({title:'出去走走',badge:'park',html:grid(trips.map(([act,name,art,goal])=>
      ui.row(name,goal?.name||'沿着街灯走','出发',()=>{
        ui.push(()=>({title:name,badge:art,html:para('想自己去，还是约个伴？')+
          actions(ui.btn('自己去',()=>this.trip(act,null,goal),'strong')+ui.btn('约街坊一起',()=>this.choose(act,null,goal)))}))
      },restIcon(act))).join(''))}))
  }
  note(){
    const {s,ui,life}=this,n=s.note
    if(!n)return ''
    const p=life.people[n.who],plan=invitations[n.plan]
    if(!p||!plan)return ''
    const [act,,goal]=plan
    const collect=()=>{
      life.add(n.gift);s.friends[p.id].given=true;n.gift=null
    }
    const gift=n.gift?ui.btn(icon(n.gift)+'收下'+title(n.gift),()=>{
      collect();ui.done('收到了'+p.name+'带来的小礼物。')
    },'',false,'take'):''
    const meet=()=>{
      if(!s.speed)return ui.show('恢复播放后再出发。')
      if(life.hero.flight)return ui.show('走完这段楼梯再出发吧。')
      if(goal.removed)return ui.show('约好的地点已移除。')
      if(n.gift)collect()
      delete s.note
      this.trip(act,p,goal,true)
      ui.app.save()
    }
    return '<div class="life-sms"><div>'+ui.portrait(p)+para(esc(invitationText(p,n.plan,n.tier)))+'</div>'+
      actions(ui.btn('赴约',meet,'strong')+ui.btn('改天吧',()=>{delete s.note;ui.app.save();ui.show()})+gift)+'</div>'
  }
  menu(){
    const {ui,s,life}=this
    ui.push(()=>{
      const c=life.company,resting=life.hero.rest
      const label=c?esc(c.person.name)+(c.joined?'在你身边':'正往这边来'):life.hero.lantern?'提灯散步':'歇一会儿'
      const active=(c||resting||life.hero.lantern)?actions(ui.btn(label+' · 结束',()=>{life.stand(true);ui.close()},'strong')):''
      const date=corners[corner(life)]+' · '+weather[climate(s)]+' · 第 '+day(s)+' 天'
      const park=[parkGate,windPark].filter(o=>!o.removed).sort((a,b)=>dist(life.hero,a)-dist(life.hero,b))[0]||parkGate
      const b=(name,art,fn)=>ui.btn(buildingIcon(art)+'<span>'+name+'</span>',fn)
      const list=b('回家','farmstead',()=>this.visitHouse(byId.farmstead))+
        b('去广场','square',()=>ui.app.go(junctions[4]))+
        b('去公园','park',()=>ui.app.go(park))+
        b('去海边','beach',()=>ui.app.go(objects[seaside]))+
        b('去服装店','cloth',()=>this.visitHouse(byId.cloth))+
        b('去酒吧','bluehour',()=>this.visitHouse(byId.bluehour))
      return {title:'生活',badge:'tea',kind:'slow-page',html:meta(date)+this.note()+active+'<div class="moments">'+list+'</div>'}
    })
  }
  settings({initialTab='game-sound'}={}){
    const {ui,s}=this
    const tracks=[['volume','总音量'],['music','音乐'],['nature','环境'],['effects','音效']]
    ui.push(()=>({
      title:'游戏设置',badge:'settings',kind:'game-settings',
      html:'<div class="setting-tabs" role="group" aria-label="设置分类">'+
        '<button aria-controls="game-sound">声音</button>'+
        '<button aria-controls="game-api">API 接入</button>'+
        '<button aria-controls="game-test">测试模式</button></div>'+
        '<section id="game-sound"><div class="mixer">'+tracks.map(([key,label])=>'<label class="fader">'+
        '<input type="range" min="0" max="100" aria-orientation="vertical" data-level="'+key+'" id="mix-'+key+'">'+
        label+'<output for="mix-'+key+'" aria-hidden="true"></output></label>').join('')+'</div>'+
        '<div class="mix-actions"><button data-mute role="switch"><span data-symbol="sound"></span>静音<i></i></button>'+
        '<button data-reset>恢复默认</button></div></section>'+
        '<section id="game-api" hidden>'+apiPane()+'</section>'+
        '<section id="game-test" hidden></section>'+
        (ui.app.atTitle?'':'<div class="camera-scales" role="group" aria-label="地图缩放">'+
          [['wide','远景 0.5×',.5],['normal','漫游 1×',1],['detail','近看 2×',2]].map(([mode,label,k])=>
            '<button data-scale="'+mode+'" aria-pressed="'+(ui.app.mapZoom===k)+'">'+label+'</button>').join('')+
          '</div>'+actions(ui.btn('返回主菜单',ui.app.returnToTitle))),
      ready:root=>{
        ui.app.editor.pane(root.querySelector('#game-test'))
        const scales=root.querySelectorAll('[data-scale]')
        for(const button of scales)button.onclick=()=>{
          ui.app.zoom(button.dataset.scale)
          for(const other of scales)other.setAttribute('aria-pressed',String(button===other))
        }
        const tabs=root.querySelectorAll('.setting-tabs button')
        function selectTab(id){
          for(const item of tabs){
            const pane=item.getAttribute('aria-controls')
            item.setAttribute('aria-pressed',String(pane===id))
            $(pane).hidden=pane!==id
          }
        }
        for(const tab of tabs)tab.onclick=()=>selectTab(tab.getAttribute('aria-controls'))
        selectTab(initialTab)
        const mute=root.querySelector('[data-mute]'),sliders=root.querySelectorAll('[data-level]')
        function paint(input){
          const value=Math.round(s[input.dataset.level]*100)
          input.value=value
          input.style.setProperty('--level',value+'%')
          input.setAttribute('aria-valuetext',value+'%')
          input.parentNode.querySelector('output').value=value+'%'
        }
        function sync(){
          sliders.forEach(paint)
          mute.setAttribute('aria-checked',String(!s.sound))
          mute.firstElementChild.dataset.symbol=s.sound?'sound':'mute'
        }
        function commit(){
          sync();ui.app.listen();ui.app.refresh();ui.app.save()
          if(s.sound)ui.app.beep(688)
        }
        for(const input of sliders){
          input.oninput=()=>{
            s[input.dataset.level]=input.valueAsNumber/100
            paint(input);ui.app.listen()
          }
          input.onchange=()=>{
            ui.app.save()
            if(input.dataset.level==='effects')ui.app.beep(587)
          }
        }
        mute.onclick=()=>{s.sound=!s.sound;commit()}
        root.querySelector('[data-reset]').onclick=()=>{Object.assign(s,defaults);commit()}
        sync()
        return bindAPI(root)
      }
    }))
  }
  camera(){
    this.ui.close();this.ui.app.release()
    this.mode='camera';document.body.dataset.mode=this.mode
    $('camera-bar').hidden=false
    this.ui.app.toast('拖动画面取景，按快门留下照片。')
  }
  shoot(){
    if(this.mode!=='camera')return
    this.view().hideMarker=true
    this.ui.app.render()
    takePhoto(this)
  }
  album(){album(this)}
  quiet(){
    this.ui.close();this.ui.app.release()
    const v=this.view()
    this.mode='quiet';document.body.dataset.mode=this.mode
    if(!matchMedia('(prefers-reduced-motion: reduce)').matches)v.drift={x:v.cx,y:v.cy,time:0}
    this.ui.app.toast('轻点画面或按 Esc 回来。')
  }
  exitMode(){
    this.view().drift=null
    this.mode='';delete document.body.dataset.mode
    $('camera-bar').hidden=true
    this.ui.app.release()
  }
}
