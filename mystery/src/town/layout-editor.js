import {S,COS} from './vendor/engine.js'
import {houses,roomAt,ground,edge,canStand,floorPoint,layoutChanged} from './world.js'
import {applyLayout,saveLayout,overrides,editable,descriptor,position,sizeAt,relative} from './placement.js'
import {townArt} from './scenery.js'

// This is a device-local editing switch. The code never travels with a save.
async function unlock(value){
  if(!/^\d{6}$/.test(value))return false
  const seed='mossvale/test-mode/'+value
  if(!crypto.subtle){
    // Plain HTTP previews on the local network lack Web Crypto.
    return [...seed].reduce((h,ch)=>Math.imul(h^ch.charCodeAt(0),16777619)>>>0,2166136261)===1232461461
  }
  const digest=await crypto.subtle.digest('SHA-256',new TextEncoder().encode(seed))
  return [...new Uint8Array(digest)].map(v=>v.toString(16).padStart(2,'0')).join('')===
    '6fe2b03ece27885fd74194a861ab717bf84c3a0a88b909191ffc0c46a2e7204c'
}

const snap=n=>Math.round(n*4)/4
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v))
function fit(o,pose,turning){
  if(pose.removed)return
  const {room,level,w,d}=descriptor(o)
  if(room){
    const hw=(pose.turn%2?d:w)/room.house.scale/2,hd=(pose.turn%2?w:d)/room.house.scale/2
    if(turning){
      pose.x=clamp(pose.x,-6.52+hw,6.52-hw)
      pose.y=clamp(pose.y,-4.76+hd,4.96-hd)
    }
    if(Math.abs(pose.x)+hw>6.53||pose.y-hd< -4.77||pose.y+hd>4.97)return '请把物件放在本层房间内'
    if(!level&&Math.abs(pose.x)<1.25+hw&&pose.y+hd>3.44)return '请留出进门的位置'
    const floor=room.floors[level]
    for(const p of floor.fixtures)if(p.steps){
      const q=room.local(p)
      if(Math.abs(q.x-pose.x)<hw+.63&&Math.abs(q.y-pose.y)<hd+2.07)return '请留出楼梯的位置'
    }
    if(floor.suites){
      const c=floor.suites.find(s=>s.i===(o.i+301)%10)?.cabin
      if(c&&(pose.x-hw<c.x||pose.x+hw>c.x+4.5||pose.y*c.dir-hd<1.15))return '请放在这间客房内'
    }
    for(const other of floor.parts.values()){
      if(other===o||other.removed)continue
      const q=room.local(other),b=descriptor(other),scale=2*room.house.scale
      if(Math.abs(q.x-pose.x)<hw+(other.turn%2?b.d:b.w)/scale-.08&&
         Math.abs(q.y-pose.y)<hd+(other.turn%2?b.w:b.d)/scale-.08)return '那里已有'+other.name+'，换个位置试试'
    }
    return
  }
  const {w:width,d:depth}=sizeAt(o,pose.turn),hw=width/2,hd=depth/2
  const building=o.type==='house'
  for(const x of [pose.x-hw,pose.x+hw])for(const y of [pose.y-hd,pose.y+hd]){
    if(edge(x,y)<.5||building&&ground(x,y)<0)return '请选择地图内的空地'
  }
  for(const b of houses){
    if(b===o||b.removed)continue
    const size=sizeAt(b)
    if(Math.abs(pose.x-b.x)<hw+size.w/2&&Math.abs(pose.y-b.y)<hd+size.d/2)return '这里与'+b.name+'重叠了'
    if(Math.abs(pose.x-b.door.x)<hw+.55&&Math.abs(pose.y-b.door.y)<hd+.55)return '请留出'+b.name+'的入口'
  }
  if(building){
    const p=relative(pose,0,o.d/2+1)
    if(ground(p.x,p.y)<0||edge(p.x,p.y)<1.3)return '门外需要留出一段陆地'
  }
}

export class LayoutEditor{
  constructor(ui,view,refresh){
    this.ui=ui
    this.view=view
    this.refresh=refresh
    this.history=[]
    this.bar=document.createElement('aside')
    this.bar.id='layout-tools'
    this.bar.hidden=true
    this.bar.setAttribute('aria-label','测试模式工具')
    document.body.append(this.bar)
    this.bar.onclick=e=>{
      const act=e.target.closest('button')?.dataset.edit
      if(act&&!this.busy)this.action(act)
    }
  }
  pane(root){
    root.innerHTML=this.enabled?
      '<p><b>测试模式已开启</b><br>选中物件后可移动、旋转或删除。布局保存在本机，刷新后重新上锁。</p>'+
      '<button data-lock>关闭测试模式</button> <button data-restore>恢复原始布局</button>':
      '<p>解锁后，点击建筑、家具或景观就能调整布局。改动保存在当前浏览器。</p>'+
      '<form><input type="password" autocomplete="off" inputmode="numeric" maxlength="6" placeholder="6 位密码" aria-label="测试模式密码"><button type="submit">解锁</button></form><small role="alert"></small>'
    if(this.enabled){
      root.querySelector('[data-lock]').onclick=()=>{this.lock();this.pane(root)}
      const reset=root.querySelector('[data-restore]')
      reset.disabled=!overrides().size||this.ui.app.atTitle
      reset.onclick=()=>{
        if(!reset.dataset.ready){reset.dataset.ready=1;reset.textContent='确认恢复全部？';return}
        this.ui.close()
        this.selected=null
        this.commit(new Map())
      }
      return
    }
    const input=root.querySelector('input')
    root.querySelector('form').onsubmit=async e=>{
      e.preventDefault()
      const ok=await unlock(input.value.trim())
      if(!root.isConnected||root.hidden||this.enabled)return
      input.value=''
      if(!ok){
        root.querySelector('small').textContent='密码有误，请重新输入'
        input.focus();return
      }
      this.enabled=true
      this.view().editing=true
      this.ui.close()
      this.clear()
      this.ui.app.toast(this.ui.app.atTitle?'测试模式已解锁，进入小镇即可编辑':'测试模式已解锁')
    }
  }
  lock(){
    this.enabled=false
    if(this.view())this.view().editing=false
    this.history=[]
    this.clear()
  }
  clear(){
    this.selected=null
    this.state=''
    this.render()
  }
  render(){
    const {bar,selected:o,state}=this
    if(this.view())this.view().picked=this.selected
    bar.hidden=!this.enabled||this.ui.app.atTitle
    bar.classList.toggle('busy',!!this.busy)
    if(bar.hidden)return
    const button=(act,name)=>'<button data-edit="'+act+'">'+name+'</button>'
    let label='测试模式 · 点击物件',controls=''
    if(this.busy)label='正在更新布局…'
    else if(state==='delete'){
      label='删除「'+o.name+'」？'
      controls=button('confirm','确认删除')+button('cancel','取消')
    }else if(state==='move'){
      label='移动「'+o.name+'」· 点击新位置'
      controls=button('cancel','取消')
    }else{
      if(o){
        label=o.name+' · '+(o.turn||0)*90+'°'
        controls=button('move','移动')+button('rotate','旋转')+button('delete','删除')
      }
      if(this.history.length)controls+=button('undo','撤销')
      controls+=o?button('done','完成'):button('settings','设置')+button('exit','退出测试')
    }
    bar.innerHTML='<b aria-live="polite"></b><div>'+controls+'</div>'
    bar.firstChild.textContent=label
  }
  action(act){
    if(act==='settings')return this.ui.app.slow.settings()
    if(act==='exit')return this.lock()
    if(act==='done')return this.clear()
    if(act==='undo')return this.commit(this.history.at(-1),true)
    if(act==='confirm')return this.edit({removed:true})
    if(act==='rotate')return this.edit({turn:((this.selected.turn||0)+1)%4})
    this.state=act==='cancel'?'':act
    this.render()
  }
  click(hit,screen){
    if(!this.enabled)return false
    if(this.busy)return true
    if(this.state==='move'){
      const v=this.view(),{room,level}=descriptor(this.selected)
      if(room&&(v.openRoom!==room||level!==v.level)){this.clear();return true}
      const z=room?room.floors[level].z:0
      const ground=v.unproject(screen.sx,screen.sy+z*COS*S*v.scale)
      const p=room?room.local(ground):ground
      this.edit({x:snap(p.x),y:snap(p.y)})
      return true
    }
    if(hit?.kind==='suite')hit=this.view().plane?.parts.get(330+hit.i)
    if(editable(hit)&&!hit.removed){
      this.selected=hit
      this.state=''
      this.render()
      return true
    }
    if(this.selected){this.clear();return true}
    return false
  }
  edit(delta){
    const o=this.selected,b=descriptor(o),pose={...position(o),...delta}
    const message=fit(o,pose,delta.turn!=null)
    if(message){this.ui.app.toast(message);return}
    const next=overrides()
    if(!pose.removed&&!pose.turn&&Math.hypot(b.x-pose.x,b.y-pose.y)<1e-6)next.delete(b.key)
    else next.set(b.key,pose)
    this.commit(next)
  }
  async commit(next,undo=false){
    if(!this.enabled||!next||this.busy)return
    const {life,app}=this.ui,hero=life.hero,v=this.view(),before=overrides()
    if(hero.flight){app.toast('走完楼梯后再调整');return}
    const occupants=[hero,...life.townsfolk].map(p=>{
      const room=roomAt(p)
      return {p,room,local:room?.local(p)}
    })
    app.release()
    this.busy=true
    this.render()
    let stored=false
    try{
      const affected=applyLayout(next)
      const street=layoutChanged(affected)
      v.prepared=v.prepared.filter(f=>f.art)
      const art=street?await townArt():null
      saveLayout()
      stored=true
      if(art){v.replaceScene(art);this.ui.atlas=null}
      v.cache=null;v.destination.source=null
      if(undo)this.history.pop()
      else if(affected.size){this.history.push(before);if(this.history.length>24)this.history.shift()}
      if(hero.rest)life.stand(true)
      life.target=null;hero.path=[];hero.walking=false
      for(const {p,room,local} of occupants){
        if(room&&affected.has(room.house)){
          if(room.house.removed){
            Object.assign(p,room.house.door,{level:0,rise:0,inside:false})
          }else Object.assign(p,room.world(local))
          p.flight=null
        }
        if(!p.flight&&!canStand(p,p.level))Object.assign(p,floorPoint(p,p.level,!life.canEnterFarm(p)))
      }
      life.locate()
      life.routeNPCs(true)
      if(this.selected?.removed||undo)this.selected=v.picked=null
      this.refresh()
      app.save()
    }catch(error){
      if(!stored){
        layoutChanged(applyLayout(before))
        v.cache=null
      }
      console.error(error)
      app.toast(stored?'布局已保存，请刷新后查看':'更新失败，已保留原布局')
    }finally{
      this.state=''
      this.busy=false
      this.render()
    }
  }
}
