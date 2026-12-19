import {YardUI} from './yard-ui.js'
import {arrivalAction} from './action-patterns.js'
import {mapAction} from './map-action.js'
import {HeroActions} from './hero-actions.js'
import {guestHouses} from '../../shared/town-visitors.mjs'
import {HouseUI} from './house-ui.js'
import {farmLedger,playerScreen} from './player-ui.js'
import {playerBadge} from './hero-view.js'
import {FarmUI} from './farm-ui.js'
import {dateOf,capacity} from './farm.js'
import {sites} from './highland.js'
import {ResidentUI} from './resident-ui.js'
import {LayoutEditor} from './layout-editor.js'
import {SlowLife} from './slow.js'
import {TownAudio} from './town-audio.js'
import {buildingIcon} from './landmark-art.js'
import {icon,weatherIcon,gameArt} from './sprites.js'
import font from './vendor/town.woff2'
import headlineFont from './vendor/town-headline.woff2'
import fontNotice from './vendor/font-license.txt'
import {Overhead} from './overhead.js'
import {canvas,W} from './vendor/engine.js'
import license from './vendor/LICENSE'
import {View} from './view.js'
import {Opening,randomPan,drawStill} from './opening.js'
import {captureView,lastView,loadPhoto,forgetPhoto} from './last-view.js'
import {townArt} from './scenery.js'
import {canvasXY} from './frame.js'
import {Life,day,clock,weather,climate} from './life.js'
import {syncFarmhouse,canStand,floorPoint,roomAt,byId,dist,mod,places,games,closest,objects,seaside,windPark,rooms} from './world.js'
import {TownUI} from './shops.js'
import {Arcade,contestFor} from './arcade.js'
import {$} from './panels.js'

// Both builds embed the complete typeface, including glyphs for custom names.
if(window.FontFace){
  for(const face of [
    new FontFace('Mossvale Autumn',font),
    new FontFace('Mossvale Headline',headlineFont,{weight:'800'})
  ]){
    document.fonts.add(face)
    face.load().catch(()=>document.fonts.delete(face))
  }
}
// One slot in this browser's local storage. Older saves keep their original photo keys.
const slot='mossvale.pixel-town.v1'
const title=$('town-title'),start=$('title-play')
const loadingLines=['正清除屋顶积水','匆忙赶回上次的位置','正在追小野猫','正在调无人机角度','正在收衣服']
$('loading').textContent=loadingLines[Math.floor(Math.random()*loadingLines.length)]+'…'
const firstPan=randomPan(),still=$('opening-still')
let loaded,opening,toastId,mutedStore=false
try{
  const save=JSON.parse(localStorage.getItem(slot))
  if(save&&Number.isFinite(save.minutes)&&save.hero&&Number.isFinite(save.hero.x)&&Number.isFinite(save.hero.y))loaded=save
}catch{}
const life=new Life(loaded),s=life.s
playerBadge(life.hero)
const previous=lastView(s)
let view,room=null,storey=-1,mini=null,clockKey='',lastFrame=0,lastSave=0,elapsed=previous?.time??0
const keys=new Set(),pointers=new Map()
function toast(msg){
  clearTimeout(toastId);$('toast').textContent=msg
  if(msg)toastId=setTimeout(()=>$('toast').textContent='',2300)
}
function save(){
  // Reading the guide or leaving the title must not create or migrate a game.
  if(!title.hidden)return
  try{
    life.savePositions()
    const data=JSON.stringify(s)
    try{localStorage.setItem(slot,data)}
    catch(error){
      if(error.name!=='QuotaExceededError')throw error
      forgetPhoto()
      localStorage.setItem(slot,data)
    }
    mutedStore=false
    return true
  }
  catch{if(!mutedStore){mutedStore=true;toast('此窗口只保留本次游玩进度。')}}
}
const audio=new TownAudio(s,toast)
const beep=(hz,duration)=>audio.beep(hz,duration)
function listen(){
  audio.unlock()
  audio.apply()
  audio.ambience?.update(life,climate(s))
}
function refresh(){
  const sky=climate(s),h=mod(s.minutes,1440)/60,night=h<6||h>=19
  const key=[day(s),clock(s.minutes),sky,night,s.speed,s.wallet,s.bag.wood||0,s.farm.energy,capacity(s.farm),!!s.note,Object.values(s.favours).join()].join('|')
  if(key===clockKey)return
  clockKey=key
  const scene=(night?'night':h<8||h>=17?'dusk':'day')+sky
  if($('vista').dataset.scene!==scene){
    $('vista').dataset.scene=scene
    $('vista').dataset.symbol=weatherIcon(sky,night)
    document.body.classList.toggle('night',night)
  }
  const {season,date}=dateOf(day(s)),time=clock(s.minutes)
  $('season').textContent=season+'季'
  $('date').textContent=date+'日'
  $('clock').textContent=time
  $('forecast').textContent=weather[sky]
  const description=season+'季'+date+'日，'+time+'，'+weather[sky]+'，查看天气与时间'
  $('sky').setAttribute('aria-label',description)
  $('day-track').setAttribute('aria-label',description)
  $('day-track').style.setProperty('--day-progress',h/24*100+'%')
  const stamina=s.farm.energy+'/'+capacity(s.farm)
  $('energy').textContent=stamina
  $('farm-toggle').setAttribute('aria-label','体力 '+stamina+'，查看农事簿')
  $('wallet').textContent=Number(s.wallet)
  const coins=$('wallet').parentElement
  coins.title='金币 '+s.wallet+'，查看农场账本'
  coins.setAttribute('aria-label',coins.title)
  const timber=$('timber')
  timber.textContent=s.bag.wood||0
  timber.parentElement.title='木材 '+timber.textContent+'，查看后山松林'
  timber.parentElement.setAttribute('aria-label',timber.parentElement.title)
  if(ui.open){
    ui.app.residents.updateStatus()
    const forecast=ui.layer.querySelector('.almanac b')
    if(forecast)forecast.textContent=time
    const farmClock=ui.layer.querySelector('.farmstrip span')
    if(farmClock)farmClock.textContent=season+' '+date+' 日　'+time
  }
  $('maildot').hidden=!s.note
  $('dot').hidden=!Object.values(s.favours).includes(1)
}
let hoverPoint
function clearHover(){
  life.hovered=null
  hoverPoint=null
  if(view)view.pointed=null
  $('hover').hidden=true
}
function showHover(hit,e){
  if(!hit?.type){clearHover();return}
  const resident=hit.type==='person',label=$('hover')
  view.pointed=hit
  life.hovered=resident&&e.pointerType==='mouse'&&!mini&&!editor.enabled&&!ui.anchor?hit:null
  hoverPoint=life.hovered&&!e.target.closest('.overhead')?canvasXY(e):null
  label.classList.toggle('resident-hud',resident)
  if(resident)label.style.top=label.style.left=''
  else label.textContent=hit.name
  label.hidden=false
}
function release(){
  clearHover()
  keys.clear();pointers.clear();mini?.cancel()
  canvas.style.cursor='grab';toast('')
}
const zoomStops={wide:.5,normal:1,detail:2}
function syncPace(){
  const paused=!s.speed,button=$('pace')
  button.innerHTML=icon(paused?'pause':'play')
  button.title=paused?'已暂停，点击播放':s.clockRate+' 倍速播放中，点击暂停'
  button.setAttribute('aria-label',button.title)
  heads.layer.inert=$('indoors').inert=$('speech').inert=paused
  lastFrame=nextFrame=0
}
function syncZoom(){
  const button=$('rate')
  button.textContent=view.mapZoom+'×'
  button.classList.toggle('wide-zoom',view.mapZoom===.5)
  button.title='画面缩放 '+button.textContent+'，点击切换'
  button.setAttribute('aria-label',button.title)
  for(const el of ui.layer.querySelectorAll('[data-scale]')){
    el.setAttribute('aria-pressed',String(zoomStops[el.dataset.scale]===view.mapZoom))
  }
}
function setSpeed(speed){
  if(speed===s.speed)return
  if(speed)s.clockRate=speed
  s.speed=speed
  if(!speed){release();audio.stopVoice?.()}
  syncPace()
}
function zoom(mode){
  clearHover()
  const k=zoomStops[mode]
  if(!k||view.mapZoom===k)return
  view.mapZoom=k
  syncZoom()
  // Redraw the depth and hit buffers with the camera. The viewport stays put.
  view.draw(life,elapsed,0,mini)
  $('hover').hidden=true
  if(!slow.mode)heads.update(view,life)
}
function stepZoom(direction,cycle=false){
  clearHover()
  const modes=Object.keys(zoomStops)
  const next=modes.findIndex(id=>zoomStops[id]===view.mapZoom)+direction
  if(modes[next])zoom(modes[next])
  else if(cycle)zoom(modes[0])
}
let cameraMoved=false
function focus(){
  clearHover();view.focus(life.hero)
  cameraMoved=!s.speed
}
function toggleRoomLamp(){
  if(room?.house.id==='farmstead')s.lamps.farmstead=s.lamps.farmstead===false
  else if(room?.cottage){
    s.cottage.dark=!s.cottage.dark
    slow.invalidate()
  }else return
  save()
  address()
}
function address(){
  const id=life.room?.house.id
  if(id==='farmstead'||id==='home'&&!life.hero.level){
    const dark=id==='farmstead'?s.lamps.farmstead===false:s.cottage.dark
    const btn=$('room-lamp'),text=dark?'开灯':'关灯'
    if(btn.textContent!==text)btn.textContent=text
  }
  const use=life.room?.floors[life.hero.level]?.use||''
  if(room===life.room&&storey===life.hero.level&&(!room||$('storey').dataset.use===use))return
  $('storey').dataset.use=use
  room=life.room;storey=life.hero.level
  $('indoors').hidden=!room
  if(room)$('indoors').querySelector('[data-icon]').innerHTML=buildingIcon(id)
  $('address').textContent=room?.house.name||''
  $('house-plan').hidden=id!=='farmstead'
  $('room-lamp').hidden=id!=='farmstead'&&(id!=='home'||storey>0)
  const count=room?.floors.length||0
  $('storey').hidden=count<2
  $('storey').textContent=life.terrace?'晾衣阳台':(storey+1)+' 层'+(id==='home'&&!storey?' · 咖啡馆':use?' · '+use:storey>0&&guestHouses.includes(room?.house.id)?' · 客房':'')
  const toTerrace=room?.terrace&&storey+1===count
  $('upstairs').textContent=toTerrace?'上阳台':'上楼'
  $('upstairs').hidden=storey+1>=count&&!toTerrace
  $('downstairs').hidden=!storey
  save()
}
function stairs(dir){
  const floor=life.terrace||room?.floors[storey]
  const step=floor?.fixtures.find(o=>o.steps===dir)
  if(step&&!life.hero.flight)go(step)
}
function exitRoom(){
  if(room)go(room.house.door)
}
let requestOnArrival
function go(b,direct=false,invitation){
  if(b.removed||b.house?.removed)return toast('这个地点已移除')
  if(!s.speed){
    if(b===objects[seaside]){
      if(ui.open)ui.close()
      view.beach();cameraMoved=true
    }else toast('点双竖线继续，再出发。')
    return
  }
  if(mini)leaveGame(true)
  clearHover()
  if(ui.open||ui.anchor)ui.close()
  requestOnArrival=null
  // Route to the last flight, even if the player panned across town to tap
  // the terrace. Only a tap made up on the terrace starts collecting laundry.
  if(b.roof==='inn'&&!life.terrace){
    b=rooms[byId.inn.i].floors.at(-1).fixtures.find(o=>o.steps===1)
    view.follow=true
  }
  if(b.type==='game'&&(b.roof||direct&&!room&&!life.hero.flight))return play(b,direct)
  if(life.company?.joined&&b===life.company.person&&dist(b,life.hero)<2.5&&b.level===life.hero.level){
    ui.talk(b,invitation);return
  }
  // After a pan, keep the selected destination in sight until the walker
  // catches up. A fresh drag can still take over the camera at any point.
  view.followAt=direct&&b.type&&!view.follow?(b.door||b):null
  if(b.type&&!view.followAt)view.follow=true
  // Stop inside the boutique so the player can choose the rack in the room.
  const first=direct&&b.type==='house'&&b!==byId.cloth?rooms[b.i].fixtures[0]:null
  life.visit(first?.removed?rooms[b.i].entry:first||b)
  if(invitation)requestOnArrival={person:b,invitation}
  if(b.type&&!b.steps&&life.hero.path.length>8)toast('前往 '+b.name)
  $('hover').hidden=true
}
function travel(b){
  life.stand(true)
  const p=closest(b.door||b)
  Object.assign(life.hero,p,{path:[],walking:false,level:0,rise:0,flight:null});life.target=null
  life.locate();address()
  ui.close();focus();toast('到达'+b.name)
}
function arrive(o,inspect=true){
  toast('')
  const invitation=requestOnArrival?.person===o?requestOnArrival.invitation:null
  requestOnArrival=null
  if(slow.arrive(o))return
  const action=mapAction(ui.app.farm.game,o)
  if(action){
    if(action.msg)return toast(action.msg)
    return ui.app.perform(action.motion,()=>{
      const result=action.finish()
      if(result.ok){
        life.record(result.msg)
        save();refresh();beep(816)
      }
      toast(result.msg)
    },o)
  }
  const kind=inspect&&arrivalAction(o)
  if(kind&&!o.steps)ui.app.perform(kind,()=>openPlace(o,invitation),o)
  else openPlace(o,invitation)
}
function openPlace(o,invitation){
  switch(o.type){
    case 'junction':toast('到达'+o.name);save();break
    case 'discussion':ui.app.residents.listen(o.conversation,true);break
    case 'person':
    case 'visitor':return ui.talk(o,invitation)
    case 'acre':ui.app.farm.visit(o);break
    case 'house':save();break
    case 'furniture':
      if(o.steps)save()
      else if(room&&(o.level||o.i!==3))ui.furniture(room,o)
      break
    case 'object':
      if(o.kind==='beach'){
        view.beach()
        toast('椰湾沙滩 · 点小旗打球，沿潮线捡贝壳')
      }else if(o.kind==='park'){
        view.park(o)
        toast(o===windPark?'风铃公园 · 听合奏，下盘棋，去锦鲤湾喂鱼':'榉树公园 · 过桥赏花，池边喂鸭，草坪上放风筝')
      }else if(o.event)ui.gathering(o)
      else if(o.kind==='picnic')ui.picnic(o)
      else ui.object(o)
      break
    case 'game':ui.challenge(o);break
    case 'blocked':toast('前面走不通，换条路试试。');break
  }
  if(o.type)beep(698)
}
let streetZoom=1
function leaveGame(here=false){
  if(!mini)return
  const g=mini.game
  if(g.roof&&life.terrace){
    const {x,y,yaw}=mini.worker,k=mini.rule.surface.scale
    const pos=floorPoint({x:g.x+x*k,y:g.y+y*k},life.hero.level)
    Object.assign(life.hero,pos,{yaw})
    life.locate()
  }
  release();mini=null
  if(here&&!room&&!life.hero.flight){
    // A street gesture continues from the venue's walkable access point.
    // Do not send the player back across town or leave them in the river.
    Object.assign(life.hero,closest(g.door||g))
    life.locate()
    view.returnPoint=null
    view.follow=false;view.followAt=null
  }else view.mapZoom=streetZoom
  syncZoom()
  $('activity').hidden=true;$('indoors').hidden=!room
  cameraMoved=!s.speed
  address();save();refresh();canvas.focus({preventScroll:true})
}
function matchUI(){
  const write=(k,t)=>{if($(k).textContent!==t)$(k).textContent=t}
  write('score',mini.stats)
  write('prompt',mini.message)
  $('power').hidden=mini.meter==null||mini.over
  if(mini.meter!=null)$('power').value=mini.meter
  $('again').hidden=!mini.over
  if(mini.over&&!mini.saved){save();mini.saved=true}
}
function play(g,direct=false,participants){
  if(!s.speed)return toast('点双竖线继续，再开始比赛。')
  if(ui.open||ui.anchor)ui.close()
  const contest=contestFor(g)
  if(contest&&!participants){
    const previous=mini?.game===g?mini.participants:null
    return ui.app.residents.pickPlayers(g,contest,previous,picks=>play(g,direct,picks))
  }
  life.stand(true)
  release()
  if(!life.hero.flight)life.hero.path=[]
  life.hero.walking=false;life.target=null
  if(!mini){
    streetZoom=view.mapZoom
    captureView(s,view,elapsed)
  }
  const resume=g.roof&&!mini&&view.laundry instanceof Arcade&&!view.laundry.over
  mini=resume?view.laundry:new Arcade(g,life,beep,undefined,participants)
  if(g.roof){
    view.laundry=mini
    if(life.terrace){
      const {x,y,yaw}=life.hero,k=mini.rule.surface.scale
      Object.assign(mini.worker,{x:(x-g.x)/k,y:(y-g.y)/k,yaw})
    }
  }
  if(direct&&g.fixture){mini.down();mini.up()}
  view.mapZoom=g.roof?view.roofZoom:2
  syncZoom()
  $('indoors').hidden=true;$('activity').hidden=false
  $('sport').innerHTML=icon(gameArt[g.i]);$('gameName').textContent=g.name
  canvas.style.cursor='crosshair'
  matchUI();save();canvas.focus({preventScroll:true})
}
const ui=new TownUI(life,{get atTitle(){return !title.hidden},get mapZoom(){return view.mapZoom},get elapsed(){return elapsed},setSpeed,returnToTitle,go,travel,arrive,zoom,focus,listen,render:()=>view.draw(life,elapsed,0,mini),play,toast,refresh,beep,voice:(...lines)=>audio.voice(...lines),save,release,license,fontNotice,exitRoom,art:()=>view.art})
const heroActions=new HeroActions(ui,()=>view)
ui.app.panelLayout=()=>heroActions.layout()
ui.app.advanceMotion=dt=>{elapsed+=dt}
ui.app.perform=(kind,done,target)=>heroActions.start(kind,done,target)
function activateBadge(person,entry){
  if(!entry)return go(person,true)
  const chat=life.conversations.find(({p,q})=>p===person||q===person)
  if(chat&&entry===person.chatter)ui.app.residents.listen(chat)
  else toast('他们聊完了，可以到「街坊闲聊」看记录。')
}
const heads=new Overhead(ui,activateBadge)
const slow=ui.app.slow=new SlowLife(ui,()=>view)
const editor=ui.app.editor=new LayoutEditor(ui,()=>view,()=>{
  address()
  cameraMoved=true
  view.draw(life,elapsed)
  heads.update(view,life)
})
ui.app.residents=new ResidentUI(ui)
ui.app.farm=new FarmUI(ui)
ui.app.yard=new YardUI(ui,()=>view,async append=>{
  // A new pen can be stamped onto the existing map. Moving or removing
  // a site also needs the terrain and pick tags underneath it restored.
  if(!append)view.replaceScene(await townArt())
  ui.atlas=null
  view.cache=null;view.destination.source=null;view.picked=null
  for(const p of [life.hero,...life.townsfolk]){
    if(p.flight||p.y> -62||roomAt(p))continue
    if(!canStand(p,p.level))Object.assign(p,floorPoint(p,p.level))
  }
  life.hero.path=[];life.hero.walking=false;life.target=null
  life.locate();life.routeNPCs(true)
  cameraMoved=true
})
ui.app.house=new HouseUI(ui,()=>view,async(house,raised)=>{
  const changed=syncFarmhouse(house)
  view.prepared=view.prepared.filter(f=>!f.farm)
  view.cache=null;view.destination.source=null;view.picked=null
  for(const p of [life.hero,...life.townsfolk]){
    if(roomAt(p)!==changed||p.flight)continue
    if(!canStand(p,p.level))Object.assign(p,floorPoint(p,p.level))
    if(p===life.hero){p.path=[];p.walking=false;life.target=null}
  }
  life.locate()
  if(life.room===changed){storey=-1;address()}
  if(raised){
    view.replaceScene(await townArt())
    ui.atlas=null
  }
  cameraMoved=true
})
const version=$('town-version')
function showTitle(resume,pan){
  editor.lock()
  release()
  heads.clear()
  $('stage').inert=true
  $('town-hud').hidden=$('indoors').hidden=true
  title.hidden=false
  opening=new Opening(view,life,elapsed,pan,lastView(s))
  opening.resume=resume
  start.textContent=resume?'继续游戏':'开始游戏'
  start.disabled=false
  lastFrame=nextFrame=0
}
function returnToTitle(){
  if(mini)leaveGame()
  captureView(s,view,elapsed)
  ui.close()
  showTitle(true)
  start.focus({preventScroll:true})
}
function enterTown(){
  if(!opening||opening.trip)return
  if(opening.glide()){
    title.inert=true
    lastFrame=0
    return
  }
  finishEntry()
}
function finishEntry(){
  const firstVisit=!opening.resume,wasPaused=!s.speed
  opening.close()
  opening=null
  title.hidden=true
  title.inert=false
  $('stage').inert=false
  // Start the clock only after the title camera reaches the player.
  s.speed=s.clockRate
  syncPace();syncZoom()
  view.layout(view.mapZoom===.5)
  $('town-hud').hidden=false
  editor.render()
  address()
  $('indoors').hidden=!room
  view.draw(life,elapsed)
  heads.update(view,life)
  lastFrame=nextFrame=0
  if(firstVisit)s.saveId=crypto.getRandomValues(new Uint32Array(4)).join('-')
  if(firstVisit||wasPaused)save()
  lastSave=performance.now()
  canvas.focus({preventScroll:true})
}
const acts={
  enterTown,
  timber:()=>ui.app.farm.forest(),farm:()=>ui.app.farm.book(),farmLedger:()=>farmLedger(ui),
  slow:()=>slow.menu(),shutter:()=>slow.shoot(),cancelPhoto:()=>slow.exitMode(),
  minus:()=>stepZoom(-1),plus:()=>stepZoom(1),
  zoom:()=>stepZoom(1,true),
  housePlan:()=>ui.app.house.open(),roomLamp:toggleRoomLamp,upstairs:()=>stairs(1),downstairs:()=>stairs(-1),outside:exitRoom,
  weather:()=>ui.weather(),people:()=>ui.people(),map:()=>ui.map(),games:()=>ui.games(),
  me:()=>playerScreen(ui),help:()=>ui.help(),jobs:()=>ui.jobs(),bag:()=>ui.bag(),focus,
  exit:leaveGame,again:()=>{if(mini)play(mini.game)},
  speed:()=>{setSpeed(s.speed?0:s.clockRate);refresh();save()},
  settings:()=>slow.settings(),apiSettings:()=>slow.settings({initialTab:'game-api'})
}
// Icons and their keyboard shortcuts open the same view immediately.
function activate(action){acts[action]()}
for(const el of document.querySelectorAll('[data-icon]'))el.innerHTML=icon(el.dataset.icon)
document.addEventListener('click',e=>{
  if(!title.hidden&&!title.contains(e.target))return
  const button=e.target.closest('[data-act]:enabled'),action=button?.dataset.act
  if(slow.mode&&(!action||!['minus','plus','shutter','cancelPhoto'].includes(action)))return
  if((view||!title.hidden)&&action&&acts[action]&&!editor.busy){
    const inPlace=action==='speed'||action==='zoom'
    if(ui.open){
      if(!ui.controls.includes(button))return
      if(action==='focus')ui.close()
      else if(!inPlace&&!ui.switchShortcut(button))return
    }
    if(editor.selected&&!inPlace)editor.clear()
    if(s.speed&&mini&&!inPlace&&!['again','exit'].includes(action))leaveGame(true)
    if(ui.anchor&&!inPlace)ui.close()
    beep(587,.064)
    activate(action)
    // Weather also has its own pause, speed and time-skip buttons.
    if(action==='speed'&&ui.open&&ui.layer.querySelector('.weather')){
      const top=ui.layer.querySelector('.body').scrollTop
      ui.show()
      ui.layer.querySelector('.body').scrollTop=top
      button.focus({preventScroll:true})
    }
  }
})
function keydir(neg,pos){return Number(pos.some(k=>keys.has(k)))-Number(neg.some(k=>keys.has(k)))}
const left=['ArrowLeft','KeyA'],right=['ArrowRight','KeyD'],up=['ArrowUp','KeyW'],down=['ArrowDown','KeyS']
window.addEventListener('keydown',e=>{
  if(heroActions.current)return
  if(e.ctrlKey||e.metaKey||e.altKey)return
  if(view?.arrangement)return view.arrangement.key(e)
  if(editor.busy)return
  const c=e.code
  if(!e.repeat)audio.unlock()
  if(c==='Enter'&&version.contains(e.target))return
  if(slow.mode){
    if(e.repeat)return
    if(c==='Escape'||slow.mode==='quiet'){e.preventDefault();slow.exitMode()}
    else if((c==='Enter'||c==='Space'||c==='KeyC')&&!e.target.closest('button')){e.preventDefault();activate('shutter')}
    else if(c==='Equal'||c==='Minus'){e.preventDefault();stepZoom(c==='Equal'?1:-1)}
    return
  }
  if(ui.open){
    if(c==='Escape')ui.back()
    if(c==='Tab'){
      const els=[...ui.layer.querySelectorAll('button:enabled,a,input:enabled,select:enabled,textarea:enabled'),
        ...ui.controls,version.querySelector('a')].filter(el=>el.getClientRects().length&&getComputedStyle(el).visibility==='visible')
      if(els.length){
        e.preventDefault()
        const current=els.indexOf(document.activeElement)
        els[(current+(e.shiftKey?-1:1)+els.length)%els.length].focus()
      }
    }
    return
  }
  if((c==='Enter'||c==='Space')&&e.target.closest('button,a'))return
  if(!title.hidden){
    if(!e.repeat&&(c==='Enter'||c==='Space')){e.preventDefault();start.click()}
    return
  }
  clearHover()
  if(c==='Escape'&&editor.selected){editor.clear();return}
  if(c==='Digit0'){e.preventDefault();zoom('wide');return}
  const step={Equal:1,NumpadAdd:1,Minus:-1,NumpadSubtract:-1}[c]
  if(step){e.preventDefault();if(!e.repeat)stepZoom(step);return}
  const action={KeyF:'farm',KeyP:'people',KeyL:'slow',KeyM:'map',KeyB:'bag',KeyG:'games',KeyJ:'jobs',KeyN:'people',Space:'focus',Slash:'help'}[c]
  if(!s.speed){
    if(action&&!e.repeat){e.preventDefault();activate(action)}
    else if(c==='KeyC'&&!e.repeat)slow.camera()
    else if(c==='Escape'&&ui.anchor)ui.close()
    else if(c==='Escape'&&mini)leaveGame()
    return
  }
  if(mini){
    if(c==='Escape'){leaveGame();return}
    const motion=[...left,...right,...up,...down].includes(c)
    const steer=mini.id==='snowball-fight'||(!['laundry','stari-most','mini-ramp','angle','chime'].includes(mini.id)&&[...left,...right].includes(c))
    if(!mini.over&&((motion&&steer)||c==='Enter'||c==='ShiftRight')){
      e.preventDefault();keys.add(c);return
    }
    if(!mini.over&&(c==='Space'||/^Digit[1-5]$/.test(c))){
      e.preventDefault()
      if(!e.repeat){mini.key=c;mini.down(null,c)}
      return
    }
    if(motion||['KeyF','KeyP','KeyL','KeyM','KeyB','KeyG','KeyJ','KeyN','Slash','Space'].includes(c)){
      leaveGame(true)
      if(motion)view.follow=true
    }else return
  }
  if(c==='Escape'&&ui.anchor){ui.close();return}
  if(c==='Escape'&&(life.company||life.hero.rest||life.hero.lantern||life.appointment)){life.stand(true);life.target=null;life.hero.path=[];return}
  if(c==='Escape'&&room&&!mini){exitRoom();return}
  if([...left,...right,...up,...down].includes(c)){
    if(ui.anchor)ui.close()
    e.preventDefault();keys.add(c)
    if(!e.repeat)view.follow=true
    return
  }
  if(e.repeat)return
  if(c==='KeyC'){slow.camera();return}
  if(action){e.preventDefault();activate(action)}
  if(c==='Escape'){life.target=null;life.hero.path=[];toast('')}
  if(c==='KeyE'){
    const entries=room?[...(life.terrace||room.floors[storey]).fixtures,...life.townsfolk.filter(p=>view.visible(p))]:[...life.townsfolk.filter(p=>view.visible(p)),...sites,...places,...games.slice(0,8)]
    const score=a=>dist(a.door||a,life.hero)
    const a=entries.filter(a=>!a.removed).sort((a,b)=>score(a)-score(b))[0]
    if(score(a)<4.1)go(a);else toast('再走近一些，或直接点击想去的地方。')
  }
})
window.addEventListener('keyup',e=>{
  keys.delete(e.code)
  if(mini?.key===e.code){mini.key='';mini.up()}
})
window.addEventListener('blur',release)
// A browser can emit both events for the same exit. Encode the scene only once.
let savedOnHide=false
function saveOnExit(){
  if(savedOnHide||!title.hidden||!view)return
  savedOnHide=true
  if(!mini&&!view?.arrangement&&!view.workFrame?.zoom)captureView(s,view,elapsed)
  save()
}
window.addEventListener('pagehide',saveOnExit)
window.addEventListener('pageshow',()=>{savedOnHide=false})
document.addEventListener('visibilitychange',()=>{
  lastFrame=0
  if(document.hidden)saveOnExit()
  else savedOnHide=false
  release();audio.visibility()
})
for(const event of ['pointerdown','touchend'])window.addEventListener(event,()=>audio.unlock(),{passive:true})
let lastWheel=-Infinity,wheelDirection=0
$('stage').addEventListener('wheel',e=>{
  if(!view||!title.hidden||ui.open||view?.arrangement||slow.mode==='quiet'||!e.deltaY)return
  e.preventDefault()
  const direction=e.deltaY>0?-1:1
  if(e.timeStamp-lastWheel>115||direction!==wheelDirection)stepZoom(direction)
  lastWheel=e.timeStamp;wheelDirection=direction
},{passive:false})
let spread=0
const pinch=()=>{const [a,b]=pointers.values();return Math.hypot(a.x-b.x,a.y-b.y)}
// A label and the scene underneath it share one gesture. Capture on the
// canvas so the gesture survives a floating label moving out of the way.
function pointAt(e){
  return e.target.closest('.overhead')?.subject??view.hit(life,canvasXY(e),e.pointerType!=='mouse')
}
function press(e){
  if(!view||ui.open||editor.busy||e.button!==0)return
  if(slow.mode==='quiet'){slow.exitMode();return}
  if(ui.anchor)ui.close()
  canvas.setPointerCapture(e.pointerId)
  const x=e.clientX,y=e.clientY
  const local=s.speed&&mini&&!mini.over&&!pointers.size&&!e.target.closest('.overhead')&&mini.contains(view,canvasXY(e))
  const hit=(s.speed||editor.enabled)&&!local&&!slow.mode&&!pointers.size?pointAt(e):null
  const entry=e.target.closest('.overhead')?hit?.chatter:null
  pointers.set(e.pointerId,{x,y,hit,entry,moved:false,pan:!local})
  showHover(hit,e)
  if(pointers.size>=2){
    spread=pinch()
    for(const p of pointers.values()){p.moved=true;p.pan=false}
    if(mini){mini.cancel();mini.pointer=null}
  }else if(local){
    mini.pointer=e.pointerId;mini.down(mini.point(view,canvasXY(e)))
  }
}
function drag(e,p){
  if(!p.pan)return
  const dx=e.clientX-p.x,dy=e.clientY-p.y
  if(!p.moved){
    // Keep the original press until motion is deliberate. Include that
    // first stretch in the pan, even if the browser delivered only an up.
    if(Math.hypot(dx,dy)<(e.pointerType==='mouse'?4:8))return
    p.moved=true;clearHover()
    if(s.speed&&mini){
      leaveGame(true)
      if(e.type!=='pointerup')pointers.set(e.pointerId,p)
    }
    canvas.style.cursor='grabbing'
  }
  p.x=e.clientX;p.y=e.clientY
  if(dx||dy){
    const ratio=W/canvas.getBoundingClientRect().width
    view.pan(dx*ratio,dy*ratio)
    cameraMoved=!s.speed
  }
}
function move(e){
  if(!view||ui.open)return
  const p=pointers.get(e.pointerId)
  if(p&&pointers.size>=2){
    p.x=e.clientX;p.y=e.clientY
    const d=pinch()
    if(spread&&Math.abs(d-spread)>33){stepZoom(d<spread?-1:1);spread=0}
    return
  }
  if(s.speed&&mini&&!mini.over&&(e.pointerId===mini.pointer||!p&&e.pointerType==='mouse'&&mini.contains(view,canvasXY(e)))){
    mini.move(mini.point(view,canvasXY(e)))
    canvas.style.cursor='crosshair'
    if(view.pointed)clearHover()
    return
  }
  if(p)return drag(e,p)
  if(!s.speed&&!editor.enabled||slow.mode||e.pointerType!=='mouse')return
  const hit=pointAt(e)
  showHover(hit,e)
  canvas.style.cursor=hit?.type?'pointer':hit?'crosshair':'grab'
}
function cancelPress(e){
  if(!pointers.delete(e.pointerId))return
  if(mini?.pointer===e.pointerId)mini.cancel()
  if(!mini){clearHover();canvas.style.cursor='grab'}
}
function lift(e){
  const p=pointers.get(e.pointerId)
  pointers.delete(e.pointerId)
  if(mini?.pointer===e.pointerId){
    mini.pointer=null;mini.up(mini.point(view,canvasXY(e)));return
  }
  if(!p||ui.open)return
  drag(e,p)
  canvas.style.cursor='grab'
  clearHover()
  if(!p.moved&&!mini&&!slow.mode&&editor.click(p.hit,canvasXY(e)))return
  if(!s.speed)return
  if(!p.moved&&mini)leaveGame(true)
  if(!p.moved&&!slow.mode&&p.hit){beep(465,.05);activateBadge(p.hit,p.entry)}
}
for(const surface of [canvas,heads.layer]){
  surface.addEventListener('pointerdown',press)
  surface.addEventListener('pointermove',move)
  surface.addEventListener('pointerup',lift)
  surface.addEventListener('pointercancel',cancelPress)
  surface.addEventListener('pointerleave',()=>{if(!pointers.size)clearHover()})
}
canvas.addEventListener('lostpointercapture',cancelPress)
let nextFrame=0,activeUntil=0,period=0
function animate(now){
  requestAnimationFrame(animate)
  if(heroActions.current){
    if(!document.hidden)heroActions.tick(now)
    lastFrame=nextFrame=0
    return
  }
  if(document.hidden||editor.busy||view?.arrangement||ui.open&&(!title.hidden||!s.speed)){
    heads.clear();lastFrame=nextFrame=0;return
  }
  if(opening){
    if(opening.draw(lastFrame?Math.min(.1,(now-lastFrame)/1000):0))return finishEntry()
    lastFrame=now
    return
  }
  // Coalesce drag events into a single camera redraw. The world keeps
  // its exact animation time and the paused frame stays idle between gestures.
  if(!s.speed){
    if(cameraMoved)view.draw(life,elapsed,0,mini)
    if((cameraMoved||!lastFrame)&&!slow.mode)heads.update(view,life)
    cameraMoved=false
    lastFrame=now
    return
  }
  // Keep input, camera settling and conversations responsive. At rest,
  // residents still move at 30 Hz, with weather and water on their own clock.
  if(mini||keys.size||pointers.size||life.hero.path.length||life.hero.walking||ui.anchor)
    activeUntil=now+400
  const interval=1000/(now<activeUntil?60:30)
  if(period!==interval){period=interval;nextFrame=0}
  if(now+.8<nextFrame)return
  nextFrame=(Math.abs(nextFrame-now)<interval*.5?nextFrame:now)+interval
  const dt=lastFrame?Math.min(.1,(now-lastFrame)/1000):.016
  lastFrame=now
  const dx=keydir(left,right),dy=keydir(up,down)
  elapsed+=dt
  // The town clock runs behind a page. Keep the player's route and inputs on hold.
  if(ui.open){
    life.stepTown(dt)
    view.draw(life,elapsed,dt,mini)
    refresh()
    if(now-lastSave>6000){lastSave=now;save()}
    return
  }
  if(mini){
    life.stepTown(dt)
    mini.advance(dt,keys)
    matchUI()
  }else{
    const o=life.update(dt,dx+dy,dy-dx)
    address()
    if(o)arrive(o)
    if(ui.anchor?.event&&ui.groupState!==ui.outingLabel(ui.anchor))ui.show()
  }
  if(ui.open){heads.clear();return}
  if(life.notice&&!slow.mode&&!ui.anchor&&!mini){toast(life.notice);life.notice=null;save()}
  slow.plant()
  if(view.drift)view.drift.time+=dt
  if(editor.selected?.house&&(editor.selected.house!==life.room?.house||editor.selected.level!==life.hero.level))editor.clear()
  view.hideMarker=!!ui.anchor||!!slow.mode||!!life.hero.rest
  view.draw(life,elapsed,dt,mini)
  // A walking hero can move the camera away from a stationary pointer.
  if(life.hovered&&(!view.heads.has(life.hovered)||
      hoverPoint&&!pointers.size&&view.hit(life,hoverPoint)!==life.hovered))clearHover()
  audio.ambience?.update(life,climate(s),view.birds.visible)
  if(!slow.mode)heads.update(view,life)
  if(!slow.mode&&!ui.anchor&&!mini&&!ui.open&&life.company?.murmur){
    const {person,murmur}=life.company
    audio.voice([person,murmur])
    toast(person.name+' · '+murmur+(life.company.bonus?'　好感度 +1':''))
    life.company.bonus=false;life.company.murmur=null;save()
  }
  if(slow.mode)heads.clear()
  refresh()
  if(now-lastSave>6000){lastSave=now;save()}
}
window.addEventListener('resize',()=>{
  if(!view)return drawStill(still,firstPan,photo)
  if(opening){opening.layout();return}
  if(view?.arrangement)return view.arrangement.resize()
  clearHover();view.layout(view.mapZoom===.5)
  if(mini?.game.roof&&view.mapZoom>view.roofZoom){view.mapZoom=view.roofZoom;syncZoom()}
  view.draw(life,elapsed,0,mini)
  if(ui.open||heroActions.current)heroActions.layout()
  else if(!slow.mode)heads.update(view,life)
})
refresh()
let photo=previous
const source=loadPhoto(previous)
if(source){
  const fallback=still.src
  still.onerror=()=>{photo=null;still.onerror=null;still.src=fallback}
  still.src=source
}else photo=null
const paintStill=()=>drawStill(still,firstPan,photo)
if(still.complete&&still.naturalWidth)paintStill()
else still.onload=paintStill
requestAnimationFrame(async()=>{
  view=new View(await townArt())
  still.onload=still.onerror=null
  still.remove()
  showTitle(!!loaded,firstPan)
  document.body.classList.remove('preparing')
  requestAnimationFrame(animate)
})
