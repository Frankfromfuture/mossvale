import {Interior,icon} from './room.js'
import {Overhead} from './overhead.js'
import {FieldRound,atField} from './field-play.js'
import {canvas} from './vendor/engine.js'
import license from './vendor/LICENSE'
import {View,layout,canvasXY} from './view.js'
import {Life,day,clock,weather,climate} from './life.js'
import {dist,mod,places,games,closest,houses} from './world.js'
import {TownUI} from './shops.js'
import {Arcade} from './arcade.js'
import {$} from './panels.js'

const slot='mossvale.pixel-town.v1'
let loaded,toastId,audio,mutedStore=false
try{
  const save=JSON.parse(localStorage.getItem(slot))
  if(save&&Number.isFinite(save.minutes)&&save.hero&&Number.isFinite(save.hero.x)&&Number.isFinite(save.hero.y))loaded=save
}catch{}
const life=new Life(loaded),s=life.s
let view,room=null,mini=null,clockKey='',lastFrame=0,lastSave=0,elapsed=0
const keys=new Set(),pointers=new Map()
function toast(msg){
  clearTimeout(toastId);$('toast').textContent=msg
  if(msg)toastId=setTimeout(()=>$('toast').textContent='',2300)
}
function save(){
  try{localStorage.setItem(slot,JSON.stringify(s))}
  catch{if(!mutedStore){mutedStore=true;toast('此窗口只保留本次游玩进度。')}}
}
function unlock(){
  if(!s.sound)return
  try{audio??=new AudioContext();if(audio.state==='suspended')audio.resume().catch(()=>{})}catch{}
}
function beep(hz,duration=.095){
  if(!s.sound||!audio||document.hidden)return
  const at=audio.currentTime,o=audio.createOscillator(),g=audio.createGain()
  o.type='triangle';o.frequency.value=hz;g.gain.setValueAtTime(.001,at)
  g.gain.exponentialRampToValueAtTime(.062,at+.009)
  g.gain.exponentialRampToValueAtTime(.0001,at+duration)
  o.connect(g);g.connect(audio.destination);o.start(at);o.stop(at+duration+.01)
}
function refresh(){
  const sky=climate(s),h=mod(s.minutes,1440)/60,night=h<6||h>=19
  const key=[day(s),clock(s.minutes),sky,night,s.speed,s.wallet,s.sound,Object.values(s.favours).join()].join('|')
  if(key===clockKey)return
  clockKey=key
  const sign=sky===0&&night?'moon':['sun','cloud','rain','snow'][sky]
  $('sky').innerHTML=icon(sign,sky===0?(night?'#627390':'#e7a437'):['','#929d9c','#547e9b','#759bb4'][sky])+
    '<span><strong>'+clock(s.minutes)+'</strong><small>第 '+day(s)+' 天 · '+weather[sky]+'</small></span>'
  $('pace').textContent=s.speed===0?'Ⅱ':s.speed+'×'
  $('wallet').textContent=Number(s.wallet)
  $('wallet').parentElement.title='背包 · '+s.wallet+' 枚铜币'
  $('sound').innerHTML=icon(s.sound?'on':'off')
  $('sound').title=s.sound?'关闭音效':'开启音效'
  $('dot').hidden=!Object.values(s.favours).includes(1)
}
function release(){
  keys.clear();pointers.clear();$('hover').hidden=true
  canvas.style.cursor='grab';toast('')
}
function resized(){
  layout(!mini&&!room&&view?.level===0)
  view?.invalidate()
}
function full(){
  if(room)exitRoom()
  if(ui.anchor)ui.close()
  view.reset();resized()
}
function focus(){
  if(room){view.enter(room);return}
  view.focus(life.hero);resized()
}
function zoom(n,at){
  if(ui.anchor)ui.close()
  if(!room&&!at&&!view.level&&n>0){view.zoom(n);view.follow=true}
  else view.zoom(n,at)
  resized()
}
function enter(b,restored=null){
  release();heads.clear()
  life.hero.walking=false;life.hero.path=[];life.target=null
  Object.assign(life.hero,closest(b.door))
  s.hero={x:life.hero.x,y:life.hero.y}
  room=new Interior(life,b,restored)
  view.enter(room)
  $('indoors').hidden=false;$('address').textContent=b.name
  $('tip').textContent='点地板走动 · 点击家具使用'
  resized();save()
}
function exitRoom(){
  if(!room)return
  if(ui.anchor||ui.open)ui.close()
  heads.clear();release()
  Object.assign(life.hero,closest(room.house.door),{path:[],walking:false,yaw:1.5})
  life.guest=null;room=null;delete s.interior
  s.hero={x:life.hero.x,y:life.hero.y}
  $('indoors').hidden=true;$('tip').textContent='点屋顶进门 · 点气泡聊天'
  view.outside(life.hero);resized();save()
}
function go(b){
  if(ui.open||ui.anchor)ui.close()
  if(room){
    if(b.type==='house'&&b.id===room.house.id){view.enter(room);return}
    if(!b.type||b.type==='furniture'||room.people.some(q=>q.id===b.id)){
      if(b.type)view.enter(room)
      room.visit(b);return
    }
    exitRoom()
  }
  if(b.type&&!view.level)focus()
  else if(b.type)view.follow=true
  life.visit(b)
  if(b.type&&life.hero.path.length>8)toast('前往 '+b.name)
  $('hover').hidden=true
}
function travel(b){
  if(room)exitRoom()
  const p=closest(b.door||b)
  Object.assign(life.hero,p,{path:[],walking:false});life.target=null;s.hero=p
  ui.close();focus();toast('到达'+b.name)
}
function field(g,note=''){
  view.field(g)
  atField(ui,g,startRound,()=>{ui.close();focus()},note)
}
function startRound(g){
  ui.close();release();heads.clear()
  view.court=new FieldRound(g,beep);view.field(g)
  $('round').hidden=false;$('eventName').textContent=g.name+' · '+view.court.name
  document.querySelectorAll('.town').forEach(el=>el.hidden=true)
  resized()
}
function stopRound(completed=false){
  const round=view.court
  if(!round)return
  view.court=null
  $('round').hidden=true;release()
  document.querySelectorAll('.town').forEach(el=>el.hidden=false)
  if(completed){field(round.g,round.settle(life));save();refresh()}
  else focus()
}
function arrive(o){
  toast('')
  switch(o.type){
    case 'person':
      if(o.inside&&o.to?.type==='house'){
        enter(o.to);room.visit(o);return
      }
      if(!room){
        view.level=Math.max(view.level,3);view.follow=false
        view.cx=o.x-4;view.cy=o.y-4
      }
      ui.talk(o);break
    case 'house':enter(o);break
    case 'furniture':ui.furniture(room,o);break
    case 'object':ui.object(o);break
    case 'game':if(o.official)field(o);else ui.challenge(o);break
    case 'blocked':toast('前面走不通，换条路试试。');break
  }
  if(o.type)beep(698)
}
function leaveGame(){
  mini=null;release();view.invalidate()
  $('mini').hidden=true
  document.querySelectorAll('.town').forEach(el=>el.hidden=false)
  resized();refresh();canvas.focus({preventScroll:true})
}
function play(g){
  if(ui.open||ui.anchor)ui.close()
  heads.clear();release()
  $('mini').hidden=false;document.querySelectorAll('.town').forEach(el=>el.hidden=true)
  $('gameName').textContent=g.name
  $('prompt').textContent=g.help
  mini=new Arcade(g,(score,turn,text)=>{
    const key=score+' · '+turn
    if($('score').dataset.key!==key){$('score').dataset.key=key;$('score').innerHTML=score+' 分<small>'+turn+'</small>'}
    if($('prompt').textContent!==text)$('prompt').textContent=text
  },beep,(game,score,item)=>{leaveGame();ui.result(game,score,item)},day(s))
  resized();canvas.focus({preventScroll:true})
}
const ui=new TownUI(life,{go,travel,full,play,toast,refresh,beep,save,release,license,exitRoom})
const heads=new Overhead(ui,go)
const acts={
  outside:exitRoom,stopRound:()=>stopRound(),
  weather:()=>ui.weather(),people:()=>ui.people(),map:()=>ui.map(),games:()=>ui.games(),
  help:()=>ui.help(),jobs:()=>ui.jobs(),bag:()=>ui.bag(),focus:()=>view.follow?full():focus(),
  plus:()=>zoom(1),minus:()=>zoom(-1),exit:leaveGame,again:()=>{if(mini)play(mini.game)},
  speed:()=>{s.speed=({1:4,4:12,12:0,0:1})[s.speed]??1;refresh();save()},
  sound:()=>{s.sound=!s.sound;unlock();beep(688);refresh();save()}
}
for(const el of document.querySelectorAll('[data-icon]'))el.innerHTML=icon(el.dataset.icon)
document.addEventListener('click',e=>{
  const action=e.target.closest('[data-act]')?.dataset.act
  if(view&&action&&acts[action]&&!ui.open){
    if(ui.anchor&&!['sound','speed'].includes(action))ui.close()
    if(action!=='sound')beep(587,.064)
    acts[action]()
  }
})
function keydir(neg,pos){return Number(pos.some(k=>keys.has(k)))-Number(neg.some(k=>keys.has(k)))}
const left=['ArrowLeft','KeyA'],right=['ArrowRight','KeyD'],up=['ArrowUp','KeyW'],down=['ArrowDown','KeyS']
window.addEventListener('keydown',e=>{
  if(!view||e.ctrlKey||e.metaKey||e.altKey)return
  const c=e.code
  if(ui.open){
    if(c==='Escape')ui.back()
    if(c==='Tab'){
      const els=ui.layer.querySelectorAll('button:not([disabled]),a,iframe')
      if(els.length&&(document.activeElement===els[e.shiftKey?0:els.length-1])){
        e.preventDefault();els[e.shiftKey?els.length-1:0].focus()
      }
    }
    return
  }
  if(c==='Enter'&&e.target.closest('button,a'))return
  if(!e.repeat)unlock()
  if(view.court){
    if(c==='Escape')stopRound()
    else if(!e.repeat&&(c==='Space'||/^Digit[1-5]$/.test(c))){
      e.preventDefault();view.court.down(view,null,c==='Space'?null:Number(c.slice(-1))-1)
    }
    return
  }
  if(c==='Escape'&&ui.anchor){ui.close();return}
  if(c==='Escape'&&room){exitRoom();return}
  if([...left,...right,...up,...down].includes(c)){
    if(ui.anchor)ui.close()
    e.preventDefault();keys.add(c)
    if(!mini&&!e.repeat&&!room){if(!view.level)focus();view.follow=true}
    return
  }
  if(e.repeat)return
  if(mini){
    if(c==='Escape')leaveGame()
    if(c==='Space'&&mini?.id==='angle'){e.preventDefault();mini.press(180)}
    if(mini?.id==='chime'&&/^Digit[1-4]$/.test(c))mini.press(null,Number(c.at(-1))-1)
    return
  }
  const action={KeyM:'map',KeyB:'bag',KeyG:'games',KeyJ:'jobs',KeyN:'people',Space:'focus',Equal:'plus',Minus:'minus',Slash:'help'}[c]
  if(action){e.preventDefault();acts[action]()}
  if(c==='Digit0')full()
  if(c==='Escape'){life.target=null;life.hero.path=[];toast('')}
  if(c==='KeyE'){
    const entries=room?room.targets:[...life.people.filter(p=>!p.inside),...places,...games.slice(0,8)]
    const score=a=>dist(a.door||a,(room||life).hero)
    const a=entries.sort((a,b)=>score(a)-score(b))[0]
    if(score(a)<4.1)go(a);else toast('再走近一些，或直接点击想去的地方。')
  }
})
window.addEventListener('keyup',e=>{keys.delete(e.code);if(e.code==='Space')view?.court?.up()})
window.addEventListener('blur',release)
window.addEventListener('pagehide',save)
document.addEventListener('visibilitychange',()=>{lastFrame=0;release();if(document.hidden)save()})
window.addEventListener('pointerdown',unlock,{passive:true})
canvas.addEventListener('wheel',e=>{
  if(!view||mini||ui.open||view.court)return
  e.preventDefault()
  if(e.timeStamp-(canvas.lastWheel??-1000)<135)return
  canvas.lastWheel=e.timeStamp
  zoom(e.deltaY>0?-1:1,canvasXY(e))
},{passive:false})
let spread=0
const pinch=()=>{const [a,b]=pointers.values();return Math.hypot(a.x-b.x,a.y-b.y)}
canvas.addEventListener('pointerdown',e=>{
  if(!view||ui.open||e.button!==0)return
  if(ui.anchor)ui.close()
  canvas.setPointerCapture(e.pointerId)
  if(view.court){view.court.down(view,canvasXY(e));return}
  const x=e.clientX,y=e.clientY
  pointers.set(e.pointerId,{x,y,startX:x,startY:y,moved:false})
  if(mini){mini.press(canvasXY(e).sx);return}
  $('hover').hidden=true
  if(pointers.size===2){spread=pinch();for(const p of pointers.values())p.moved=true}
})
canvas.addEventListener('pointermove',e=>{
  if(!view||ui.open||view.court)return
  const p=pointers.get(e.pointerId),pos=canvasXY(e)
  if(mini){if(p||e.pointerType==='mouse')mini.direct(pos.sx);return}
  if(!p){
    if(e.pointerType!=='mouse')return
    const hit=view.hit(room||life,pos)
    canvas.style.cursor=hit?.type?'pointer':hit?'crosshair':'grab'
    const t=$('hover')
    t.hidden=!hit?.type
    if(hit?.type){
      t.textContent=hit.name+(hit.type==='person'?' · '+hit.job:'')
      t.style.left=Math.max(82,Math.min(innerWidth-82,e.clientX))+'px'
      t.style.top=Math.max(58,e.clientY-15)+'px'
    }
    return
  }
  const dx=e.clientX-p.x,dy=e.clientY-p.y
  p.x=e.clientX;p.y=e.clientY
  if(pointers.size>=2){
    const d=pinch()
    if(Math.abs(d-spread)>33){zoom(d>spread?1:-1);spread=d}
    return
  }
  if(Math.hypot(p.x-p.startX,p.y-p.startY)>5)p.moved=true
  if(p.moved){
    const scale=canvas.getBoundingClientRect().width/canvas.width
    view.pan(dx/scale,dy/scale);canvas.style.cursor='grabbing'
  }
})
canvas.addEventListener('pointercancel',e=>{pointers.delete(e.pointerId);if(view?.court)view.court.hold=null})
canvas.addEventListener('pointerup',e=>{
  if(view?.court){view.court.up();return}
  const p=pointers.get(e.pointerId)
  pointers.delete(e.pointerId)
  if(!p||mini||ui.open)return
  canvas.style.cursor='grab'
  if(!p.moved){
    const hit=view.hit(room||life,canvasXY(e),e.pointerType!=='mouse')
    if(hit){beep(465,.05);go(hit)}
  }
})
canvas.addEventListener('pointerleave',()=>$('hover').hidden=true)
function animate(now){
  requestAnimationFrame(animate)
  if(document.hidden||ui.open){heads.clear();lastFrame=0;return}
  if(now-lastFrame<1000/(mini||view.court||(room||life).hero.walking||keys.size?55:30))return
  const dt=lastFrame?Math.min(.1,(now-lastFrame)/1000):.016
  lastFrame=now
  const dx=keydir(left,right),dy=keydir(up,down)
  if(mini){mini.frame(dt,dx);return}
  if(s.speed)elapsed+=dt
  const round=view.court
  if(round){
    round.advance(dt)
    if(!round.active){stopRound(true);return}
    $('roundScore').textContent=round.score+' 分 · '+(round.turn+1)+' / '+round.total
    if($('instructions').textContent!==round.message)$('instructions').textContent=round.message
    view.draw(life,elapsed);return
  }
  const o=(room||life).update(dt,dx+dy,dy-dx)
  if(o)arrive(o)
  if(mini||ui.open){heads.clear();return}
  view.hideMarker=!!ui.anchor
  view.draw(room||life,elapsed);heads.update(view,room||life);refresh()
  if(now-lastSave>6000){lastSave=now;save()}
}
window.addEventListener('resize',resized)
refresh()
requestAnimationFrame(()=>{
  view=new View()
  const restored=houses.find(b=>b.id===s.interior?.id)
  if(restored&&Number.isFinite(s.interior.x)&&Number.isFinite(s.interior.y))enter(restored,s.interior)
  else if(innerWidth<=600)view.focus(life.hero)
  resized();$('loading').hidden=true
  view.draw(room||life,0)
  requestAnimationFrame(animate)
})
