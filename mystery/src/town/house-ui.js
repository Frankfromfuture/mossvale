import {canvas,W,H,S,COS,OX} from './vendor/engine.js'
import {canvasXY,roomScreenRect} from './frame.js'
import {shortage,saveBuild} from './materials.js'
import {stock,floorWood,columns,rows,unit,floorNames,prices,reserved,occupies,rearrange} from './farm-house.js'
import {farmPlan} from './farm-plan.js'
import {byId} from './world.js'
import {showInterior} from './cottage.js'
import {icon} from './sprites.js'
import {Art} from './raster.js'
import {farmFurniture} from './furniture.js'
import {furnishing} from './interiors.js'

// Shop thumbnails are rendered from the very same models as the preview.
const thumbnail=(kind,turn=0)=>'<canvas data-model="'+kind+'" data-turn="'+turn+'" aria-hidden="true"></canvas>'
const samples=new Map()
function drawModels(root){
  for(const canvas of root.querySelectorAll('[data-model]')){
    const {model:kind,turn}=canvas.dataset,key=kind+turn
    if(!samples.has(key)){
      const a=new Art(80,76,54)
      a.bulbs=[]
      farmFurniture(a,{decor:furnishing(byId.farmstead,0),fixtures:[{kind,i:0,piece:{turn:+turn,box:{x:0,y:0}}}]})
      a.finish()
      const picture=document.createElement('canvas')
      showInterior(picture,a)
      samples.set(key,picture)
    }
    canvas.width=80;canvas.height=76
    canvas.getContext('2d').drawImage(samples.get(key),0,0)
  }
}

const sections=[
  ['家具',['sofa','chair','desk','bed','meal']],
  ['收纳',['chest','books','screen']],
  ['灯具家电',['lamp','tv']],
  ['装饰',['flowers','palm','rug','globe']],
  ['储藏间',[]]
]
export const bill=(fee,wood)=>'<span class="materials" aria-label="'+fee+' 金币，'+wood+' 木材">'+icon('coin')+fee+icon('wood')+wood+'</span>'
export const balance=s=>bill(s.wallet,s.bag.wood||0)
export const btn=(act,text,selected=false,disabled=false)=>'<button data-plan="'+act+'"'+(selected?' class="chosen"':'')+
  (disabled?' disabled':'')+'>'+text+'</button>'
const part=(id,tag='div')=>{
  const node=document.createElement(tag)
  node.id=id
  document.body.append(node)
  return node
}
export class HouseUI{
  constructor(ui,view,update){
    this.ui=ui;this.view=view;this.update=update
  }
  get home(){return this.ui.s.farm.house}
  open(index){
    if(!this.begin('家具和装饰','家具分类','农舍地板'))return
    this.level=index!=null?this.home.items[index].level:this.ui.life.room?.house===byId.farmstead?this.ui.life.hero.level:0
    this.draft=index!=null?{index,piece:{...this.home.items[index]}}:null
    this.render(true)
  }
  begin(label,nav,grid){
    const {ui}=this,v=this.view()
    if(this.active)return
    if(ui.life.hero.flight){ui.app.toast('走完楼梯再布置吧。');return}
    ui.close()
    ui.app.release()
    this.active=true
    this.category=0
    this.expanding=false
    this.camera={cx:v.cx,cy:v.cy,mapZoom:v.mapZoom,hideMarker:v.hideMarker,room:v.room,
      openRoom:v.openRoom,cut:v.cut,level:v.level,plane:v.plane,deckAccess:v.deckAccess,lookingAtRoof:v.lookingAtRoof}
    v.arrangement=this;v.mapZoom=2;v.hideMarker=true
    document.body.classList.add('arranging')
    this.bar=part('room-tools')
    this.dock=part('furnishings','section')
    this.dock.setAttribute('aria-label',label)
    this.dock.innerHTML='<div class="piece-tools"></div><nav aria-label="'+nav+'"></nav><div class="pieces"></div>'
    this.grid=document.createElementNS('http://www.w3.org/2000/svg','svg')
    this.grid.id='room-grid'
    this.grid.setAttribute('aria-label',grid)
    canvas.parentElement.append(this.grid)
    for(const el of [this.bar,this.dock])el.onclick=e=>{
      const button=e.target.closest('[data-plan]')
      if(button&&!this.busy){
        ui.app.beep(570,.045)
        this.act(button.dataset.plan)
      }
    }
    this.grid.onpointerdown=e=>this.press(e)
    this.grid.onpointermove=e=>this.drag(e)
    this.grid.onpointercancel=this.grid.onlostpointercapture=()=>{this.pointer=null}
    this.grid.onpointerup=e=>{this.drag(e);this.pointer=null}
    return true
  }
  close(){
    if(this.busy)return
    const v=this.view()
    this.active=false;this.pointer=null;this.draft=null
    this.grid.remove();this.dock.remove();this.bar.remove()
    document.body.classList.remove('arranging','yard-edit')
    Object.assign(v,this.camera)
    v.arrangement=null;v.cache=null
    this.camera=this.plan=null
    this.grid=this.dock=this.bar=null
    v.prepared=v.prepared.filter(f=>!f.farm)
    this.ui.app.release()
    this.ui.app.render()
    canvas.focus({preventScroll:true})
  }
  key(e){
    if(this.busy)return
    const act={Escape:this.draft||this.expanding?'cancel':'done',KeyR:'rotate'}[e.code]
    if(act){e.preventDefault();if(!e.repeat)this.act(act)}
  }
  resize(){
    this.view().layout(false,true)
    this.render()
  }
  // Use the street camera and the actual floor renderer. The map remains
  // stationary while arranging, without moving the player to the preview.
  workSite(){return {...this.plan.world({x:0,y:2.6}),rise:this.view().plane.z}}
  frame(v){
    const room=this.plan,level=this.level,b=room.house
    v.room=v.openRoom=room;v.level=level;v.cut=1
    v.plane=room.floors[level]
    v.prepare(room,level)
    const r=canvas.getBoundingClientRect()
    const top=this.bar.getBoundingClientRect().bottom+8,bottom=this.dock.getBoundingClientRect().top-10
    const width=Math.min(innerWidth-16,970)*W/r.width
    const height=Math.max(90,bottom-top)*H/r.height
    const pixel=b.scale*S*v.scale/v.mapZoom
    v.mapZoom=Math.min(width/17.7,height/12.7)/pixel
    const x=OX,y=((top+bottom)/2-r.top)*H/r.height+1.85*COS*S*b.scale*v.scale
    const offset=v.unproject(x,y+v.plane.z*COS*S*v.scale)
    v.cx+=b.x-offset.x;v.cy+=b.y-offset.y
  }
  screen(x,y){
    const v=this.view(),r=canvas.getBoundingClientRect()
    const p=this.plan.world({x:x*unit-6,y:y*unit-4})
    const a=v.project(p.x,p.y,v.plane.z+.08*this.plan.house.scale)
    return (r.left+a.sx*r.width/W).toFixed(1)+','+(r.top+a.sy*r.height/H).toFixed(1)
  }
  cell(e){
    const v=this.view(),{sx,sy}=canvasXY(e)
    const p=this.plan.local(v.unproject(sx,sy+(v.plane.z+.08*this.plan.house.scale)*COS*S*v.scale))
    const x=Math.floor((p.x+6)/unit),y=Math.floor((p.y+4)/unit)
    if(x<0||x>=columns||y<0||y>=rows)return
    return {x,y}
  }
  press(e){
    if(!e.isPrimary||e.button!==0||this.busy||this.expanding)return
    const at=this.cell(e),v=this.view(),moving=!!this.draft
    if(!this.draft){
      // Also accept the part of a tall cabinet or television above its base.
      const {sx,sy}=canvasXY(e),j=Math.floor(sy)*W+Math.floor(sx)
      const hit=v.air.inside[j]&&v.plane.fixtures[v.tag[j]-301]?.piece
      const index=hit?hit.index:at?this.home.items.findIndex(p=>p.level===this.level&&occupies(p,at.x,at.y)):-1
      if(index<0)return
      this.draft={index,piece:{...this.home.items[index]}}
    }else if(!at)return
    const p=this.draft.piece
    const inside=at&&occupies(p,at.x,at.y)
    this.pointer={id:e.pointerId,dx:inside?at.x-p.x:0,dy:inside?at.y-p.y:0,cx:e.clientX,cy:e.clientY}
    this.grid.setPointerCapture(e.pointerId)
    if(moving&&!inside)Object.assign(p,at)
    this.render()
  }
  drag(e){
    const t=this.pointer
    if(!t||e.pointerId!==t.id||!this.draft||this.busy)return
    if(Math.hypot(e.clientX-t.cx,e.clientY-t.cy)<4)return
    const at=this.cell(e)
    if(!at)return
    const p=this.draft.piece,x=at.x-t.dx,y=at.y-t.dy
    if(p.x===x&&p.y===y)return
    Object.assign(p,{x,y})
    this.render(false,true)
  }
  // Paint only the exposed paving. Use a mask, not a hit-test clip, so a
  // press on a tall object can still select its entire visible silhouette.
  floorMask(){
    const v=this.view(),{w,h,tag,z}=v.plane.art
    const [left,top,width,height]=roomScreenRect(v.cache)
    const exposed=i=>!tag[i]&&z[i]>=0&&z[i]<=.04
    let path=''
    for(let y=0;y<h;y++){
      const row=y*w
      for(let x=0;x<w;){
        if(!exposed(row+x)){x++;continue}
        const start=x++
        while(x<w&&exposed(row+x))x++
        path+='M'+start+' '+y+'H'+x+'v1H'+start+'Z'
      }
    }
    return '<mask id="visible-floor" maskUnits="userSpaceOnUse" x="0" y="0" width="100%" height="100%">'+
      '<path fill="white" shape-rendering="crispEdges" transform="translate('+left+' '+top+') scale('+width/w+' '+height/h+')" d="'+path+'"/></mask>'
  }
  paintGrid(){
    const polys=[]
    for(let y=0;y<rows;y++)for(let x=0;x<columns;x++){
      const lock=reserved(x,y)
      const preview=this.draft&&occupies(this.draft.piece,x,y)
      const item=this.home.items.find((p,i)=>i!==this.draft?.index&&p.level===this.level&&occupies(p,x,y))
      const tone=preview?this.trial.error?'bad':'good':lock?'aisle':item?'occupied':'free'
      const points=[this.screen(x,y),this.screen(x+1,y),this.screen(x+1,y+1),this.screen(x,y+1)]
      polys.push('<polygon data-cell="'+x+','+y+'" class="'+tone+'" points="'+points.join(' ')+'"/>')
    }
    this.grid.innerHTML=this.floorMask()+'<g mask="url(#visible-floor)">'+polys.join('')+'</g>'
  }
  catalogue(reset){
    const list=this.dock.querySelector('.pieces'),scroll=reset?0:list.scrollLeft
    const pocket=this.category===sections.length-1
    this.dock.querySelector('nav').innerHTML=sections.map(([name],i)=>btn('group-'+i,name,this.category===i)).join('')
    const product=(kind,i=-1)=>{
      const [name,cost,w,d,wood]=stock[kind]
      const chosen=this.draft?.index===i&&this.draft.piece.kind===kind
      return btn(i<0?'buy-'+kind:'take-'+i,thumbnail(kind)+'<span><b>'+name+'</b><small>'+
        (i<0?bill(cost,wood):'已购 · '+w+'×'+d)+'</small></span>',chosen)
    }
    list.innerHTML=pocket?this.home.items.map((p,i)=>p.level<0?product(p.kind,i):'').join('')||
      '<span>点屋里的家具选「收起」，再到别的楼层摆放。</span>':sections[this.category][1].map(k=>product(k)).join('')
    drawModels(list)
    list.scrollLeft=scroll
  }
  choose(kind,index=-1){
    const piece={kind,turn:index<0?0:this.home.items[index].turn,level:this.level,x:0,y:0}
    for(let j=0;j<rows*columns;j++){
      const pos={x:j%columns,y:Math.floor(j/columns)}
      if(rearrange(this.home,index,{...piece,...pos}).house){Object.assign(piece,pos);break}
    }
    this.draft={piece,index}
  }
  render(reset=false,dragging=false){
    const {level,home,draft,ui}=this
    this.trial=draft?rearrange(home,draft.index,draft.piece):{house:home}
    this.plan=farmPlan({...byId.farmstead},this.trial.house||home)
    const cost=prices[home.levels],logs=floorWood[home.levels],next=floorNames[home.levels]
    const buying=draft?.index===-1
    const [,paid,,,wood]=buying?stock[draft.piece.kind]:[]
    const tools=this.dock.querySelector('.piece-tools')
    if(!dragging){
      const tabs=floorNames.slice(0,home.levels).map((t,i)=>btn('floor-'+i,t,i===level,this.busy)).join('')
      this.bar.innerHTML=balance(ui.s)+'<div>'+tabs+'</div>'+
        (cost?btn('expand','加盖'+next,false,this.busy):'')+btn('done','完成',true,this.busy)
      this.catalogue(reset)
    }
    let controls=''
    if(this.busy)controls='<b>正在布置农舍…</b>'
    else if(this.expanding){
      const issue=shortage(ui.s,cost,logs)
      controls='<b>加盖'+next+' · '+bill(cost,logs)+'</b>'+btn('build',issue||'确认建造',true,!!issue)+btn('cancel','取消')
    }else if(draft){
      const {piece,index}=draft,[name]=stock[piece.kind]
      const label=this.trial.error||name+' · '+piece.turn*90+'°'
      const issue=buying&&shortage(ui.s,paid,wood)
      const confirm=buying?issue||'买下 '+bill(paid,wood):'放置'
      controls='<b>'+label+'</b>'+btn('rotate','旋转 90°')+
        (index>=3&&home.items[index].level>=0?btn('store','收起'):'')+
        btn('place',confirm,true,!!this.trial.error||!!issue)+btn('cancel','取消')
    }else controls='<b>从下方挑家具，或点屋里的家具移动</b>'
    tools.innerHTML=controls
    this.ui.app.render()
    this.paintGrid()
  }
  act(action){
    if(this.busy)return
    if(action==='done')return this.close()
    if(action==='expand'||action==='cancel'){
      this.expanding=action==='expand'
      this.draft=null
      return this.render()
    }
    if(action==='build'){
      const n=this.home.levels
      if(this.expanding&&prices[n])this.commit({...this.home,levels:n+1},prices[n],floorWood[n],'加盖了'+floorNames[n]+'。',n)
      return
    }
    const [mode,id]=action.split('-')
    this.expanding=false
    if(mode==='floor'){
      this.draft=null
      this.level=+id
    }else if(mode==='group'){
      this.draft=null;this.category=+id
    }else if(mode==='buy')this.choose(id)
    else if(mode==='take')this.choose(this.home.items[id].kind,+id)
    else if(this.draft){
      const {index,piece}=this.draft,[name,cost,,,wood]=stock[piece.kind]
      if(action==='rotate')piece.turn=(piece.turn+1)%4
      if(action==='place'&&this.trial.house){
        return this.commit(this.trial.house,index<0?cost:0,index<0?wood:0,'摆好了'+name+'。')
      }
      if(action==='store'&&index>=3){
        const items=this.home.items.slice()
        items[index]={...items[index],level:-1}
        return this.commit({...this.home,items},0,0,name+'已收进储藏间。')
      }
    }
    this.render(mode==='group')
  }
  commit(house,cost,wood,message,level=this.level){
    const issue=shortage(this.ui.s,cost,wood)
    if(issue)return this.ui.app.toast(issue)
    const motion=house.levels!==this.home.levels?'build':house.items.some((item,i)=>item.level<0&&this.home.items[i]?.level>=0)?'take':'place'
    this.ui.app.perform(motion,()=>this.apply(house,cost,wood,message,level))
  }
  async apply(house,cost,wood,message,level){
    const {ui}=this,{life,s}=ui
    if(this.busy)return
    if(!s.speed)return ui.app.toast('恢复播放后就能动工。')
    const prev=this.home
    if(!saveBuild(ui,cost,wood,()=>{s.farm.house=house},()=>{s.farm.house=prev}))return
    this.busy=true;this.draft=null;this.expanding=false
    this.level=level
    if(prev.levels!==house.levels)this.render()
    try{
      life.record(message);ui.app.refresh()
      await this.update(house,prev.levels!==house.levels)
      ui.app.save();ui.app.beep(816)
    }finally{
      this.busy=false
      this.render()
    }
  }
}
