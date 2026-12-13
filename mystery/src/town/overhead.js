import {W,H} from './vendor/engine.js'
import {frameRect} from './frame.js'
import {dist,clamp,games,objects,seaside,parkIndex} from './world.js'

// Position HTML controls on the same projected head/prop as the canvas. The
// triangle moves independently if the balloon hits a screen edge.
const glyph={
  talk:'<path d="M2 1h12v1h1v8h-1v1H9l-3 3H5v-3H2v-1H1V2h1Z" fill="#fffcef" stroke="#252923"/><path d="M4 5h2v2H4zm3 0h2v2H7zm3 0h2v2h-2z"/>',
  wish:'<path d="M2 1h12v1h1v8h-1v1H9l-3 3H5v-3H2v-1H1V2h1Z" fill="#ffdd70" stroke="#372d25"/><path d="M7 2h2v5H7zm0 6h2v2H7z"/>',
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
    const w=box.offsetWidth,h=box.offsetHeight
    const top=innerHeight<540?42:61,bottom=innerHeight-(innerHeight<540?49:innerWidth<681?128:66)
    const at=clamp(x-w/2,8,innerWidth-w-8)
    const gap=subject.type==='person'?this.rect.height/H*24*Math.max(.5,.76*this.view.scale):9
    const below=y-17-h<top&&y+gap+18+h<bottom
    const yy=clamp(below?y+gap+17:y-h-17,top,Math.max(top,bottom-h))
    box.classList.toggle('below',below)
    box.style.left=Math.round(at)+'px';box.style.top=Math.round(yy)+'px'
    box.style.setProperty('--tip',Math.round(clamp(x-at,13,w-13))+'px')
  }
  mark(b,p,kind,label){
    let button=this.active.get(b.id)
    if(!button){
      button=document.createElement('button')
      button.className='overhead'
      button.title=label
      button.setAttribute('aria-label',label)
      button.onclick=()=>this.go(button.subject)
      this.layer.append(button)
      this.active.set(b.id,button)
    }
    button.subject=b
    if(button.dataset.kind!==kind){
      button.dataset.kind=kind
      if(glyph[kind])button.innerHTML=svg(kind)
      else button.textContent=label
    }
    button.style.transform='translate('+Math.round(p.x)+'px,'+Math.round(p.y)+'px) translate(-50%,-100%)'
  }
  update(view,scene){
    this.view=view;this.rect=frameRect()
    if(this.ui.open){this.clear();return}
    if(this.ui.anchor){this.clear();this.anchor(scene);return}
    if(view.thumbnail){this.clear();return}
    const occupied=[],visible=new Set()
    const add=(b,kind,label)=>{
      const p=this.point(b),half=kind==='prop'?40:17
      const foot=view.project(b.x,b.y,b.roof?11:view.height(b))
      if(!view.edge.contains(foot.sx,foot.sy))return
      if(p.x<half||p.x>innerWidth-half||p.y<85||p.y>innerHeight-(innerWidth<681?132:54))return
      if(occupied.some(v=>Math.abs(v.x-p.x)<v.half+half&&Math.abs(v.y-p.y)<35))return
      occupied.push({...p,half});visible.add(b.id);this.mark(b,p,kind,label)
    }
    if(view.room)for(const o of view.room.fixtures)add(o,'prop',o.name)
    const nearby=scene.people.filter(p=>view.visible(p)&&(!scene.target||scene.target.type!=='person'||scene.target.id===p.id))
      .sort((a,b)=>dist(a,scene.hero)-dist(b,scene.hero))
    const count=view.room?3:2
    for(const p of nearby.slice(0,count)){
      const favour=scene.s.favours[p.id]
      add(p,favour===1&&scene.s.bag[p.want]?'wish':'talk','和'+p.name+'聊天')
    }
    if(!view.room){
      for(const g of games)if(dist(g,scene.hero)<14)add(g,'game','去'+g.name)
      if(view.cx< -32)for(const o of objects.slice(parkIndex+1,parkIndex+4))add(o,'prop',o.name)
      if(view.cy>25)for(const o of objects.slice(seaside+1,parkIndex))add(o,'prop',o.name)
    }
    for(const [id,el] of this.active)if(!visible.has(id)){el.remove();this.active.delete(id)}
  }
}
