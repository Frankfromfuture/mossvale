import {objectArt,gearArt} from './pack-art.js'
import {tools} from './pack-kit.js'
import {title} from './farm.js'

// A quick movement on the lining sorts stacks. Holding the object or
// carrying it over the seam of the bag exposes the world underneath.
export function bindCarry(ui,panel,{drop,swap,message,putBack}){
  const {life,app}=ui
  let grip,aim,ghost,timer,stifle=0
  const rows=()=>aim?.targets??[]
  function reset(){
    clearTimeout(timer)
    ghost?.remove();ghost=null
    if(grip?.active)stifle=performance.now()+400
    grip=null
    if(!aim)return
    const n=putBack()
    aim.layer.remove();aim=null
    ui.layer.classList.remove('carrying')
    app.packTargets(false)
    return n
  }
  function choose(hit){
    if(!aim)return
    const {k}=aim
    const n=reset()
    if(hit)drop(k,hit.o,n)
  }
  function highlight(x,y){
    let best,d=48
    for(const t of rows()){
      const r=Math.hypot(x-t.x,y-t.y)
      if(r<d){d=r;best=t}
    }
    for(const t of rows())t.button.classList.toggle('near',t===best)
    return best
  }
  function reveal(k){
    if(aim)return
    const layer=document.createElement('div')
    layer.className='drop-map'
    layer.onclick=e=>{if(e.target===layer)reset()}
    const targets=app.packTargets(true).filter(t=>t.o.type!=='acre'||!tools[k]||k==='can'||k==='hoe')
    aim={layer,targets,k}
    ui.layer.classList.add('carrying')
    ui.layer.append(layer)
    for(const t of targets){
      const {o,x,y}=t
      const self=o===life.hero,plot=o.type==='acre',agent=o===life.keepers.get('oven')
      const b=t.button=document.createElement('button')
      b.type='button'
      b.dataset.drop=self?'me':o.id
      b.className=plot?'patch-target':self?'self-target':'friend-target'
      b.style.left=x+'px';b.style.top=y+'px'
      const tag=document.createElement('span')
      tag.textContent=self?'我':plot?String(o.i+1):agent?o.name+' · 寄卖':o.name
      b.append(tag)
      b.setAttribute('aria-label',self?'交给自己':o.name)
      b.onclick=()=>choose(t)
      layer.append(b)
    }
    const cancel=document.createElement('button')
    cancel.className='return-bag'
    cancel.innerHTML=(tools[k]?gearArt(k):objectArt(k,1))+'<span>'+(tools[k]||title(k))+'　·　放回背包</span>'
    cancel.onclick=reset
    layer.append(cancel)
    cancel.focus({preventScroll:true})
  }
  function lift(){
    if(!grip||grip.active)return
    grip.active=true
    const k=grip.k
    ghost=document.createElement('div')
    ghost.className='pack-ghost'
    ghost.innerHTML=tools[k]?gearArt(k):objectArt(k,1)
    document.body.append(ghost)
    app.packSound('cloth')
    move(grip.x,grip.y)
  }
  function move(x,y){
    ghost.style.transform='translate('+x+'px,'+y+'px)'
    if(!aim){
      const r=grip.box
      if(x<r.left||x>r.right||y<r.top||y>r.bottom)reveal(grip.k)
    }
    highlight(x,y)
  }
  function down(e){
    const el=e.target.closest('[data-carry]')
    if(!el||el.closest('.reserve .book-fold')||!e.isPrimary||e.button!==0||aim||grip||panel.inert)return
    grip={id:e.pointerId,k:el.dataset.carry,x:e.clientX,y:e.clientY,box:panel.getBoundingClientRect()}
    el.setPointerCapture(e.pointerId)
    timer=setTimeout(()=>{
      if(!grip||grip.active)return
      lift();reveal(grip.k)
    },335)
  }
  function drag(e){
    if(!grip||grip.id!==e.pointerId)return
    if(!grip.active&&Math.hypot(e.clientX-grip.x,e.clientY-grip.y)>8)lift()
    if(grip.active)move(e.clientX,e.clientY)
  }
  function release(e){
    if(!grip||grip.id!==e.pointerId)return
    const {k,active}=grip
    if(!active)return reset()
    if(aim)return choose(highlight(e.clientX,e.clientY))
    const el=document.elementFromPoint(e.clientX,e.clientY)?.closest('[data-item]')
    reset()
    if(el&&el.dataset.item!==k&&!tools[k])swap(k,el.dataset.item)
    else message('长按物品，拖到地图上。')
  }
  function key(e){
    if(e.key==='Escape'&&(aim||grip)){e.preventDefault();e.stopImmediatePropagation();reset()}
  }
  function blockClick(e){
    if(performance.now()<stifle&&e.detail&&e.target.closest('[data-carry]')){e.preventDefault();e.stopImmediatePropagation()}
  }
  const resized=()=>{if(grip||aim)reset()}
  const bindings=[[panel,'pointerdown',down],[panel,'pointermove',drag],[panel,'pointerup',release],
    [panel,'pointercancel',reset],[window,'blur',e=>{if(e.target===window)reset()}],[window,'resize',resized],
    [window,'keydown',key],[panel,'click',blockClick]]
  for(const [el,type,fn] of bindings)el.addEventListener(type,fn,true)
  return {reveal,dispose(){
    reset()
    for(const [el,type,fn] of bindings)el.removeEventListener(type,fn,true)
  }}
}
