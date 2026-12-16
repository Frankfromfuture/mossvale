import {sites} from './highland.js'
import {W,H,canvas} from './vendor/engine.js'
import {inFrame} from './frame.js'
import {icon,placeArt} from './sprites.js'
import {dist,clamp,games,objects,seaside,parkIndex,koi,gatherings} from './world.js'

// Position HTML controls on the same projected head/prop as the canvas. The
// triangle moves independently if the balloon hits a screen edge.
const glyph={
  talk:'<path d="M2 1h12v1h1v8h-1v1H9l-3 3H5v-3H2v-1H1V2h1Z" fill="#ffefb9" stroke="#362333"/><path d="M4 5h2v2H4zm3 0h2v2H7zm3 0h2v2h-2z"/>',
  wish:'<path d="M2 1h12v1h1v8h-1v1H9l-3 3H5v-3H2v-1H1V2h1Z" fill="#ffcd57" stroke="#362333"/><path d="M7 2h2v5H7zm0 6h2v2H7z"/>',
  game:'<path d="M3 2v12H1V1h11v2h3v2h-2v2h-2v2H3Z" stroke="#2b2b26" fill="#ffce4d"/><path fill="#c35035" d="M4 2h6v3H4z"/>'
}
const svg=k=>'<svg viewBox="0 0 16 16" width="24" height="24" shape-rendering="crispEdges" aria-hidden="true">'+glyph[k]+'</svg>'
export class Overhead{
  constructor(ui,go){
    this.ui=ui;this.go=go
    this.layer=document.getElementById('heads')
    this.box=document.getElementById('speech')
    this.active=new Map()
  }
  clear(){
    if(this.active.size){this.layer.replaceChildren();this.active.clear()}
  }
  point(item){
    const {view,rect}=this
    const point=item.type==='person'?view.head(item):view.project(item.x,item.y,item.z??(item.roof?12.1:view.height(item)+1.1))
    return {x:rect.left+point.sx*rect.width/W,y:rect.top+point.sy*rect.height/H}
  }
  anchor(scene){
    const {ui,box}=this
    const a=ui.anchor
    const subject=a.type==='person'?scene.people.find(q=>q.id===a.id&&this.view.visible(q)):a
    if(!subject){ui.close();return}
    const {x,y}=this.point(subject)
    const vv=window.visualViewport,viewH=vv?.height||innerHeight
    const writing=box.classList.contains('town-talk')&&(innerHeight-viewH>90||viewH<570)
    box.classList.toggle('writing',writing)
    const topEdge=vv?.offsetTop||0
    if(writing)box.style.setProperty('--visible',Math.floor(viewH)+'px')
    const w=box.offsetWidth,h=box.offsetHeight
    const short=innerHeight<=620,compact=innerWidth<=635
    const top=writing?topEdge+7:short?66:compact?(this.view.room?128:73):94
    const bottom=writing?topEdge+viewH-10:innerHeight-(short?65:compact?155:114)
    const at=clamp(x-w/2,8,innerWidth-w-8)
    const head=subject.type==='person'&&this.view.head(subject)
    const gap=head?.foot?(head.foot.sy-head.sy)*this.rect.height/H:9
    const below=y-17-h<top&&y+gap+18+h<bottom
    const yy=clamp(below?y+gap+17:y-h-17,top,Math.max(top,bottom-h))
    box.classList.toggle('below',below)
    box.classList.toggle('tucked',writing&&(y>=yy-16&&y<=yy+h+16||y>bottom))
    box.style.left=Math.round(at)+'px';box.style.top=Math.round(yy)+'px'
    box.style.setProperty('--tip',Math.round(clamp(x-at,13,w-13))+'px')
  }
  mark(b,p,kind,label,half){
    let button=this.active.get(b.id)
    if(!button){
      button=document.createElement('button')
      button.className='overhead'
      button.setAttribute('aria-label',label)
      // Pointer gestures are handled with the street. Keep native keyboard activation.
      button.onclick=e=>{if(!e.detail)this.go(button.subject,true)}
      this.layer.append(button)
      this.active.set(b.id,button)
    }
    button.subject=b
    const {rect,view}=this
    const x=p.x-rect.left,y=p.y-rect.top,k=W/rect.width
    const across=view.destination.crosses(view.cache,(x-half)*k,(y-39)*k,(x+half)*k,y*k)
    button.classList.toggle('across-outline',across)
    if(button.getAttribute('aria-label')!==label)button.setAttribute('aria-label',label)
    if(button.dataset.kind!==kind){
      button.dataset.kind=kind
      if(kind==='star')button.innerHTML=icon('star')
      else if(glyph[kind])button.innerHTML=svg(kind)
      else button.innerHTML=icon(placeArt(b))+label
    }
    button.style.transform='translate('+Math.round(p.x)+'px,'+Math.round(p.y)+'px) translate(-50%,-100%)'
  }
  update(view,scene){
    this.view=view;this.rect=canvas.getBoundingClientRect()
    if(this.ui.open){this.clear();return}
    if(this.ui.anchor){this.clear();this.anchor(scene);return}
    const occupied=[],visible=new Set()
    const add=(b,kind,label)=>{
      const p=this.point(b),half=kind==='star'?11:kind==='prop'?(b.name.length===2?38:52):19
      const foot=view.project(b.x,b.y,b.roof?11:b.type==='furniture'?view.plane.z:view.height(b))
      if(!inFrame(foot.sx,foot.sy))return
      const compact=innerWidth<=635,short=innerHeight<=620
      if(p.x<half||p.x>innerWidth-half)return
      if(kind==='star'?p.y<20||p.y>innerHeight:p.y<(short?86:compact&&view.room?151:107)||p.y>innerHeight-(short?60:compact?152:110))return
      const crowded=()=>occupied.some(v=>Math.abs(v.x-p.x)<v.half+half&&Math.abs(v.y-p.y)<35)
      if(view.level&&b.kind==='bed'&&crowded())p.y-=22
      if(kind!=='star'&&crowded())return
      occupied.push({...p,half});visible.add(b.id);this.mark(b,p,kind,label,half)
    }
    for(const p of scene.people)if(scene.starred(p)&&view.visible(p)&&view.heads.has(p))
      add(p,'star','和'+p.name+'聊天（已标星）')
    if(view.room&&!scene.hero.flight){
      const items=view.plane.fixtures
      for(const o of items)add(o,'prop',o.name)
    }
    const nearby=scene.people.filter(p=>!scene.starred(p)&&view.visible(p)&&view.heads.has(p)&&(!scene.target||scene.target.type!=='person'||scene.target.id===p.id))
      .sort((a,b)=>dist(a,scene.hero)-dist(b,scene.hero))
    const count=view.room?3:2
    for(const p of nearby.slice(0,count)){
      const favour=scene.s.favours[p.id]
      add(p,favour===1&&scene.s.bag[p.want]?'wish':'talk','和'+p.name+'聊天')
    }
    if(!view.room){
      for(const o of sites){
        if(o.kind==='soil'||dist(o,scene.hero)>(o.market?2.8:7))continue
        if(!scene.s.farm.built[o.id]&&['hive','fold','coop','press','glass','orchard'].includes(o.id)&&dist(o,scene.hero)>3.8)continue
        add(o,'prop',o.name)
      }
      for(const g of games)if(dist(g,scene.hero)<14)add(g,'game','去'+g.name)
      for(const o of gatherings)if(Math.abs(o.x-view.cx)<25&&Math.abs(o.y-view.cy)<25)add(o,'prop',o.name)
      if(view.cx>31)add(koi,'prop',koi.name)
      if(view.cx< -32)for(const o of objects.slice(parkIndex+1,parkIndex+4))add(o,'prop',o.name)
      if(view.cy>25)for(const o of objects.slice(seaside+1,parkIndex))add(o,'prop',o.name)
    }
    for(const [id,el] of this.active)if(!visible.has(id)){el.remove();this.active.delete(id)}
  }
}
