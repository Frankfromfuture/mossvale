import {shortage,saveBuild} from './materials.js'
import {HouseUI,btn,bill,balance} from './house-ui.js'
import {canvas,W,H,S} from './vendor/engine.js'
import {canvasXY} from './frame.js'
import {Art,X} from './raster.js'
import {turnArt,relative} from './placement.js'
import {showInterior} from './cottage.js'
import {paintFacility,projectsOnMap} from './farm-buildings.js'
import {drawSite} from './ridge-art.js'
import {pot,crate} from './scenery.js'
import {sites,site,ridgeTag,farmBounds} from './highland.js'
import {projects} from './farm.js'
import {newStock,yardStock,stockNote,stockName,footprint,yardLimit,yardWest,yardNorth,yardSouth} from './yard-kit.js'
import {yardGrid,snapped,yardPieces,contains,placementError,syncYard,routesOpen,needsDoor} from './yard-world.js'
import {buying,adding,checkPlacement,purchase,nextId,quote,readyPrice,readyWood} from './yard-purchase.js'

const shelves=[
  ['禽畜栏',['hen','duck','goose','quail','sheep']],
  ['农用建筑',['silo','mill',...projectsOnMap]],
  ['庭院',['fence','flowers','paving','cedar']],
  ['场内',[]],['仓库',[]]
]
const samples=new Map()
function sample(p){
  const {kind,tier,turn}=p,key=kind+'-'+tier+'-'+turn
  if(samples.has(key))return samples.get(key)
  const a=new Art(244,180,110),model=turnArt(a,p)
  a.id=1
  if(newStock[kind]||projects[kind])paintFacility(model,kind,tier)
  else drawSite(model,{id:kind,kind,x:0,y:0},0,pot,crate)
  a.finish()
  const c=document.createElement('canvas')
  showInterior(c,a)
  let x=a.w,y=a.h,w=0,h=0
  for(let i=0;i<a.z.length;i++)if(a.z[i]>=-.4){
    const u=i%a.w,v=Math.floor(i/a.w)
    x=Math.min(x,u);y=Math.min(y,v);w=Math.max(w,u);h=Math.max(h,v)
  }
  w-=x-1;h-=y-1
  const img=document.createElement('canvas')
  img.width=w;img.height=h
  img.getContext('2d').drawImage(c,-x,-y)
  const result={href:img.toDataURL(),left:a.ox-x,top:a.oy-y,w,h}
  samples.set(key,result)
  return result
}
const label=p=>newStock[p.kind]?stockName(p):site[p.id].name
const equivalent=(a,b)=>a&&a.x===b.x&&a.y===b.y&&a.turn===b.turn&&a.tier===b.tier&&!a.stored
const zones=[{x:1,y:-82},{x:6,y:-100},{x:23,y:-99}]
const clamp=(x,l,h)=>Math.max(l,Math.min(h,x))

export class YardUI extends HouseUI{
  get farm(){return this.ui.s.farm}
  open(id){
    if(!this.begin('布置农场','农场设施分类','农场地格'))return
    document.body.classList.add('yard-edit')
    this.tiles=yardGrid()
    this.focus=zones[0];this.zoom=1;this.draft=null;this.original=null
    this.grid.onwheel=e=>{e.preventDefault();if(!this.busy)this.scale(e.deltaY<0?1:-1)}
    this.grid.onpointerup=e=>this.drop(e)
    if(id)this.pick(id,true)
    this.render(true)
  }
  frame(v){
    v.room=v.openRoom=v.plane=v.deckAccess=null
    v.level=v.cut=0;v.lookingAtRoof=false
    const r=canvas.getBoundingClientRect()
    const top=this.bar.getBoundingClientRect().bottom,bottom=this.dock.getBoundingClientRect().top
    const pixel=S*Math.SQRT1_2*v.scale/v.mapZoom*r.width/W
    v.mapZoom=this.zoom*(innerWidth<680?16:25)/pixel
    const origin=v.unproject((innerWidth/2-r.left)*W/r.width,((top+bottom)/2-r.top)*H/r.height)
    v.cx+=this.focus.x-origin.x;v.cy+=this.focus.y-origin.y
  }
  workSite(){
    const p=this.draft
    return p?relative(p,0,yardStock[p.kind].d/2+.65):this.focus
  }
  scale(step){
    this.zoom=clamp(this.zoom*1.22**step,.42,2.4)
    this.redraw()
  }
  point(e){
    const {sx,sy}=canvasXY(e)
    return this.view().unproject(sx,sy)
  }
  press(e){
    if(!e.isPrimary||e.button!==0||this.busy)return
    const at=this.point(e),{sx,sy}=canvasXY(e),p=this.draft
    const hit=sites[this.view().tag[Math.floor(sy)*W+Math.floor(sx)]-ridgeTag]
    const item=this.pieces.find(o=>o.id===hit?.id)||this.pieces.find(o=>contains(o,at.x,at.y))
    const moving=p&&contains(p,at.x,at.y,.5)
    this.pointer={id:e.pointerId,at,clientX:e.clientX,clientY:e.clientY,item,moving,
      dx:moving?at.x-p.x:0,dy:moving?at.y-p.y:0}
    this.grid.setPointerCapture(e.pointerId)
  }
  drag(e){
    const g=this.pointer
    if(!g||g.id!==e.pointerId)return
    if(!g.dragged&&Math.hypot(e.clientX-g.clientX,e.clientY-g.clientY)<5)return
    if(!g.dragged&&g.item&&!this.draft){
      this.pick(g.item.id,false)
      g.dx=g.at.x-g.item.x;g.dy=g.at.y-g.item.y;g.moving=true
      this.render()
    }
    g.dragged=true
    const at=this.point(e)
    if(g.moving){
      this.move(at.x-g.dx,at.y-g.dy)
    }else if(!this.panFrame){
      const focus={x:clamp(this.focus.x+g.at.x-at.x,yardWest,farmBounds.ridgeEast),y:clamp(this.focus.y+g.at.y-at.y,yardNorth,yardSouth)}
      this.panFrame=requestAnimationFrame(()=>{
        this.panFrame=null
        if(this.active){this.focus=focus;this.redraw()}
      })
    }
  }
  drop(e){
    const g=this.pointer
    if(!g||g.id!==e.pointerId)return
    this.pointer=null
    if(g.dragged){if(g.moving){const at=this.point(e);this.move(at.x-g.dx,at.y-g.dy)}return}
    if(this.draft)this.move(g.at.x,g.at.y)
    else if(g.item){this.pick(g.item.id,true);this.render()}
  }
  move(x,y){
    const p=snapped(this.draft,x,y)
    if(equivalent(this.draft,p))return
    this.draft=p
    this.tools()
    this.preview()
  }
  near(p){
    const pieces=yardPieces(this.farm)
    const distance=o=>(o.x-p.x)**2+(o.y-p.y)**2
    const tiles=this.tiles.filter(o=>!o.lock||o.lock===1&&newStock[p.kind]?.flat)
    tiles.sort((a,b)=>distance(a)-distance(b))
    for(const t of tiles){
      const q=snapped(p,t.x,t.y)
      if(!placementError(q,pieces,this.tiles))return q
    }
    return snapped(p,p.x,p.y)
  }
  pick(id,center){
    const f=this.farm
    this.original=f.yard[id]||yardPieces(f).find(p=>p.id===id)
    if(!this.original)return
    const p={...this.original,stored:false}
    this.draft=p
    if(this.original.stored)this.draft=this.near({...p,...this.focus})
    else if(buying(f,p))this.draft=this.near(p)
    if(center)this.focus={x:this.draft.x,y:this.draft.y}
  }
  choose(kind){
    if(!newStock[kind])return this.pick(kind,true)
    const id=nextId(this.farm)
    if(!id)return this.ui.app.toast('农场已有 '+yardLimit+' 件购置品。')
    this.original=null
    this.draft=this.near({id,kind,...this.focus,turn:0,tier:1,stored:false})
    this.focus={x:this.draft.x,y:this.draft.y}
  }
  catalogue(reset){
    const list=this.dock.querySelector('.pieces'),scroll=reset?0:list.scrollLeft
    this.dock.querySelector('nav').innerHTML=shelves.map(([k],i)=>btn('group-'+i,k,i===this.category)).join('')
    const f=this.farm,owned=this.category>=3
    let rows
    if(this.category===4)rows=Object.values(f.yard).filter(p=>p.stored)
    else if(owned)rows=this.pieces.filter(p=>!buying(f,p)).sort((a,b)=>Number(!!newStock[b.kind])-Number(!!newStock[a.kind])||(a.kind==='soil')-(b.kind==='soil'))
    else rows=shelves[this.category][1].filter(k=>newStock[k]||site[k]&&!site[k].removed).map(kind=>({kind,id:kind,tier:1,turn:0}))
    list.innerHTML=rows.map(p=>{
      const {kind,id}=p,model=sample(p),{w,d}=footprint(p)
      const built=projects[kind]&&f.built[id]
      const selected=owned?this.draft?.id===id:this.draft?.kind===kind
      const fee=owned?w+'×'+d:built?'已建':bill(readyPrice(kind),readyWood(kind))
      const name=owned?label(p):yardStock[kind].name||projects[kind][0]
      return btn((owned?'pick-':'buy-')+id,'<img alt="" src="'+model.href+'"><span><b>'+name+
        '</b><small>'+fee+'</small></span>',selected)
    }).join('')||'<span>收起的设施会放在这里，重新摆放免费。</span>'
    list.scrollLeft=scroll
  }
  tools(){
    const p=this.draft,f=this.farm,tools=this.dock.querySelector('.piece-tools')
    if(!p){
      tools.innerHTML='<b>点设施或拖动布置，拖空地移动地图</b>'
      return
    }
    const def=yardStock[p.kind],old=this.original
    const {w,d}=footprint(p),cost=quote(f,p),wood=quote(f,p,readyWood),buy=buying(f,p),expand=adding(f,p)
    this.error=checkPlacement(f,p,this.tiles)
    const issue=this.error||shortage(this.ui.s,cost,wood)
    const note=newStock[p.kind]?stockNote(p):p.kind==='press'?'可同时加工 '+(1+p.tier)+' 批':
      expand?'每次多收 1 份':projects[p.kind]?.[3]||'可免费移动'
    const title=(buy&&newStock[p.kind]?def.name:label(p))+(def.expand?' · '+p.tier+' 级':'')
    const action=expand?'确认加盖':buy?'买下':'放置'
    const store=old&&!old.stored&&newStock[p.kind]&&!expand
    tools.innerHTML='<b'+(issue?' class="warning"':'')+'>'+title+'　'+w+'×'+d+'　'+(issue||note)+'</b><div>'+
      btn('rotate','旋转')+(def.expand&&!buy&&!old?.stored&&(p.tier<3||expand)?btn('extend',expand?'撤销加盖':'加盖',expand):'')+
      (store?btn('store','收起'):'')+btn('cancel','取消')+
      btn('apply',action+(cost?' '+bill(cost,wood):''),true,!!issue||!buy&&equivalent(old,p))+'</div>'
  }
  render(reset=false){
    this.pieces=yardPieces(this.farm)
    this.bar.innerHTML=balance(this.ui.s)+btn('zone-0','屋后田')+btn('zone-1','山脚田')+btn('zone-2','后山')+
      btn('minus','−')+btn('plus','＋')+btn('done','完成',true)
    this.catalogue(reset)
    this.tools()
    this.redraw()
  }
  redraw(){
    this.ui.app.render()
    const v=this.view(),r=canvas.getBoundingClientRect(),origin=v.project(0,0,0),pt=v.project(1,0,0)
    const u=(pt.sx-origin.sx)*r.width/W,b=(pt.sy-origin.sy)*r.height/H
    const x0=r.left+origin.sx*r.width/W,y0=r.top+origin.sy*r.height/H
    this.unit=u
    this.screen=(x,y)=>[x0+(x-y)*u,y0+(x+y)*b]
    this.diamond=(x,y,w,d)=>{
      const [a,c]=this.screen(x-w/2,y-d/2)
      return 'M'+a.toFixed(1)+' '+c.toFixed(1)+'l'+(w*u).toFixed(1)+' '+(w*b).toFixed(1)+' '+(-d*u).toFixed(1)+' '+(d*b).toFixed(1)+' '+(-w*u).toFixed(1)+' '+(-w*b).toFixed(1)+'Z'
    }
    const free=[],reserved=[]
    for(const t of this.tiles){
      const [a,c]=this.screen(t.x,t.y)
      if(a< -u||a>innerWidth+u||c< -2*b||c>innerHeight||t.lock===2)continue
      if(this.pieces.some(p=>contains(p,t.x+.5,t.y+.5)))continue
      const set=t.lock?reserved:free
      set.push(this.diamond(t.x+.5,t.y+.5,1,1))
    }
    const occupied=this.pieces.map(p=>{const {w,d}=footprint(p);return this.diamond(p.x,p.y,w,d)})
    this.grid.innerHTML='<path class="lots" d="'+free.join('')+'"/><path class="paths" d="'+reserved.join('')+
      '"/><path class="sites" d="'+occupied.join('')+'"/><g></g>'
    this.preview()
  }
  preview(){
    const p=this.draft
    if(!p)return
    const {w,d}=footprint(p),[x,y]=this.screen(p.x,p.y),img=sample(p),scale=this.unit/X
    const door=relative(p,0,yardStock[p.kind].d/2+.5)
    const tone=this.error?'bad':'good'
    this.grid.querySelector('g').innerHTML='<path class="'+tone+'" d="'+this.diamond(p.x,p.y,w,d)+'"/>'+
      '<image href="'+img.href+'" opacity=".78" x="'+(x-img.left*scale)+'" y="'+(y-img.top*scale)+'" width="'+img.w*scale+'" height="'+img.h*scale+'"/>'+
      (!needsDoor(p)?'':'<path class="entry" d="'+this.diamond(door.x,door.y,.74,.74)+'"/>')
  }
  act(action){
    const [key,value]=action.split('-'),p=this.draft
    if(key==='done')return this.close()
    if(key==='plus'||key==='minus')return this.scale(key==='plus'?1:-1)
    if(key==='zone'){
      this.focus=zones[value]
      if(p)this.draft=this.near({...p,...this.focus})
    }else if(key==='group'){this.category=+value;this.draft=null}
    else if(key==='pick')this.pick(value,true)
    else if(key==='buy')this.choose(value)
    else if(key==='cancel')this.draft=null
    else if(p){
      if(key==='rotate')this.draft=snapped({...p,turn:(p.turn+1)%4},p.x,p.y)
      if(key==='extend'){
        this.draft=adding(this.farm,p)?{...this.original}:this.near({...p,tier:p.tier+1})
        this.focus={x:this.draft.x,y:this.draft.y}
      }
      if(key==='store'||key==='apply')return this.commit(key==='store'?{...this.original,stored:true}:p)
    }
    this.render(key==='group')
  }
  commit(p){
    const {ui}=this,{s}=ui
    if(!s.speed)return ui.app.toast('恢复播放后就能动工。')
    const result=purchase(s,p,this.tiles)
    if(result.error)return ui.app.toast(result.error)
    syncYard(result.next)
    const open=routesOpen()
    syncYard(s.farm)
    if(!open)return ui.app.toast('这会堵住去田地或设施的路，请留出通道。')
    this.focus={x:p.x,y:p.y}
    this.redraw()
    ui.app.perform(p.stored?'take':result.fee?'build':'place',()=>this.apply(p,result))
  }
  async apply(p,{next,fee,wood}){
    const {ui}=this,{life}=ui,f=this.farm
    const previous={...f},append=newStock[p.kind]&&!f.yard[p.id]
    if(!saveBuild(ui,fee,wood,()=>Object.assign(f,next),()=>Object.assign(f,previous)))return
    this.busy=true
    this.draft=null
    this.dock.querySelector('.piece-tools').textContent='正在更新农场…'
    try{
      syncYard(f)
      await this.update(append)
      const message=label(p)+(p.stored?'已收进仓库。':'已摆好。')
      life.record(message);ui.app.toast(message);ui.app.beep(816)
      ui.app.refresh();ui.app.save()
    }finally{
      this.busy=false
      this.render()
    }
  }
}
