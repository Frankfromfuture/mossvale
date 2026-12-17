import {action,headIcon} from './action-icons.js'
import {sites} from './highland.js'
import {W,H,canvas} from './vendor/engine.js'
import {inFrame} from './frame.js'
import {icon,placeArt} from './sprites.js'
import {dist,clamp,games,objects,seaside,parkIndex,koi,gatherings} from './world.js'

// Position HTML controls on the same projected head/prop as the canvas. The
// triangle moves independently if the balloon hits a screen edge.
const glyph={
  game:'<path d="M3 2v12H1V1h11v2h3v2h-2v2h-2v2H3Z" stroke="#2b2b26" fill="#ffce4d"/><path fill="#c35035" d="M4 2h6v3H4z"/>'
}
const svg=k=>'<svg viewBox="0 0 16 16" width="24" height="24" shape-rendering="crispEdges" aria-hidden="true">'+glyph[k]+'</svg>'
export class Overhead{
  constructor(ui,activateBadge){
    this.ui=ui;this.activateBadge=activateBadge
    this.layer=document.getElementById('heads')
    this.box=document.getElementById('speech')
    this.active=new Map()
  }
  clear(){
    if(this.active.size){this.layer.replaceChildren();this.active.clear()}
  }
  point(item){
    const {view,rect}=this
    const point=view.heads.has(item)?view.head(item):view.project(item.x,item.y,item.z??(item.roof?12.1:view.height(item)+1.1))
    return {x:rect.left+point.sx*rect.width/W,y:rect.top+point.sy*rect.height/H}
  }
  anchor(scene){
    const {ui,box}=this
    const a=ui.anchor
    const subject=scene.speaker||a
    if(scene.speaker&&!this.view.visible(subject)){ui.close();return}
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
    const head=scene.speaker&&this.view.head(subject)
    const gap=head?.foot?(head.foot.sy-head.sy)*this.rect.height/H:9
    const above=head?38:17
    const below=y-above-h<top&&y+gap+18+h<bottom
    const yy=clamp(below?y+gap+17:y-h-above,top,Math.max(top,bottom-h))
    box.classList.toggle('below',below)
    box.classList.toggle('tucked',writing&&(y>=yy-16&&y<=yy+h+16||y>bottom))
    box.style.left=Math.round(at)+'px';box.style.top=Math.round(yy)+'px'
    box.style.setProperty('--tip',Math.round(clamp(x-at,13,w-13))+'px')
  }
  hover(scene){
    const {view,rect}=this,obj=view.pointed,t=document.getElementById('hover')
    if(!obj||t.hidden)return
    const badge=this.active.get(obj.id)
    const dest=view.destination
    let x,y
    const resident=obj.type==='person'
    if(resident){
      const foot=view.heads.get(obj)?.foot
      if(!foot||!inFrame(foot.sx,foot.sy)){t.hidden=true;return}
      // Use the rendered feet. Head badges can move sideways or up in a crowd.
      x=rect.left+foot.sx*rect.width/W
      y=rect.top+foot.sy*rect.height/H+5
      if(!t.firstElementChild)t.innerHTML='<b></b><small>'+icon('heart')+'<span></span></small>'
      const name=t.querySelector('b'),score=t.querySelector('small span')
      if(name.textContent!==obj.name)name.textContent=obj.name
      const value=String(scene.s.hearts[obj.id]||0)
      if(score.textContent!==value)score.textContent=value
    }else if(view.heads.has(obj)&&badge){
      x=badge.px;y=badge.py-32
      const label=badge.getAttribute('aria-label')
      if(t.textContent!==label)t.textContent=label
    }else if(dest.shown){
      x=rect.left+(dest.left+dest.w/2-view.cache.x)*rect.width/W
      y=rect.top+(dest.top-view.cache.y)*rect.height/H-6
    }else{
      const at=this.point(obj)
      x=at.x;y=at.y-16
    }
    const half=t.offsetWidth/2+6
    t.style.left=Math.round(clamp(x,half,innerWidth-half))+'px'
    t.style.top=Math.round(resident?clamp(y,4,innerHeight-t.offsetHeight-4):clamp(y,48,innerHeight-10))+'px'
  }
  mark(b,p,kind,label,half,code='',moving=false){
    let button=this.active.get(b.id)
    if(!button){
      button=document.createElement('button')
      button.className='overhead'
      if(kind==='prop'&&b.type==='furniture')button.classList.add('venue-pin')
      button.setAttribute('aria-label',label)
      // Pointer gestures are handled with the street. Keep native keyboard activation.
      button.onclick=e=>{if(!e.detail)this.activateBadge(button.subject,button.subject.chatter)}
      this.layer.append(button)
      this.active.set(b.id,button)
    }
    button.subject=b
    const {rect,view}=this
    const x=p.x-rect.left,y=p.y-rect.top,k=W/rect.width
    const across=view.destination.crosses(view.cache,(x-half)*k,(y-39)*k,(x+half)*k,y*k)
    button.classList.toggle('across-outline',across)
    if(button.getAttribute('aria-label')!==label)button.setAttribute('aria-label',label)
    if(button.dataset.kind!==kind||button.dataset.action!==code||button.moving!==moving){
      button.dataset.kind=kind;button.dataset.action=code
      button.moving=moving;button.classList.toggle('en-route',moving)
      button.innerHTML=b.kind==='suite'?label:code?headIcon(code,moving):glyph[kind]?svg(kind):icon(placeArt(b))+label
    }
    const px=Math.round(p.x),py=Math.round(p.y)
    if(px!==button.px||py!==button.py){
      button.px=px;button.py=py
      button.style.transform='translate('+px+'px,'+py+'px) translate(-50%,-100%)'
    }
    return button
  }
  update(view,scene){
    this.view=view;this.rect=canvas.getBoundingClientRect()
    if(this.ui.open){this.clear();return}
    if(this.ui.anchor)this.anchor(scene)
    const occupied=[],visible=new Set()
    const star=view.heroStar
    if(star){
      const {left,top,width,height}=this.rect
      occupied.push({x:left+star.sx*width/W,y:top+star.sy*height/H+13,half:star.r*width/W+2})
    }
    const add=(b,kind,label)=>{
      if(b.removed)return
      const p=this.point(b),half=b.kind==='suite'?19:kind==='prop'?(b.name.length===2?38:52):19
      const foot=view.project(b.x,b.y,b.roof?b.z-2.4:b.type==='furniture'?view.plane.z:view.height(b))
      if(!inFrame(foot.sx,foot.sy))return
      const compact=innerWidth<=635,short=innerHeight<=620
      if(p.x<half||p.x>innerWidth-half)return
      if(p.y<(short?86:compact&&view.room?151:107)||p.y>innerHeight-(short?60:compact?152:110))return
      const crowded=()=>occupied.some(v=>Math.abs(v.x-p.x)<v.half+half&&Math.abs(v.y-p.y)<35)
      if(view.level&&b.kind==='bed'&&crowded())p.y-=22
      if(crowded())return
      occupied.push({...p,half});visible.add(b.id);this.mark(b,p,kind,label,half)
    }
    // Reserve one marker for each visible neighbor. Stagger coincident
    // heads vertically instead of dropping the quieter people in a crowd.
    for(const [person,head] of view.heads){
      if(person===scene.hero||head.sx<0||head.sx>=W||head.foot.sy<0||head.sy>=H)continue
      const p=this.point(person)
      const [code,verb,moving]=action(scene,person),half=moving?15:12
      const label=person.name+' · '+verb
      p.x=clamp(p.x,half+2,innerWidth-half-2)
      p.y=clamp(p.y,28,innerHeight)
      const taken=()=>occupied.some(v=>Math.abs(v.x-p.x)<v.half+half&&Math.abs(v.y-p.y)<23)
      while(p.y>51&&taken())p.y-=24
      if(taken())p.x=clamp(p.x+(p.x>innerWidth/2?-30:30),half+2,innerWidth-half-2)
      occupied.push({...p,half});visible.add(person.id)
      const button=this.mark(person,p,'action',label,half,code,moving)
      const wish=scene.s.favours[person.id]===1&&scene.s.bag[person.want]
      button.classList.toggle('wish',!!wish)
      button.classList.toggle('starred',scene.starred(person))
    }
    if(!this.ui.anchor&&view.room&&!scene.hero.flight){
      for(const o of view.plane.fixtures){
        if(o.piece&&o.piece.index>2&&view.pointed!==o)continue
        if((o.kind==='kitchen'||o.kind==='table')&&view.pointed!==o&&
          scene.townsfolk.some(p=>p.stage&&p.to===o.house&&dist(p,o)<2))continue
        add(o,o.kind==='suite'?'key':'prop',o.name)
      }
    }
    if(!this.ui.anchor&&!view.room&&!view.game){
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
    this.hover(scene)
    for(const [id,el] of this.active)if(!visible.has(id)){el.remove();this.active.delete(id)}
  }
}
