import {actions,meta,para} from './panels.js'
import {stock,columns,rows,floorNames,prices,reserved,occupies,size,rearrange} from './farm-house.js'
import {farmPlan} from './farm-plan.js'
import {byId} from './world.js'
import {makeRoom} from './room.js'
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

export class HouseUI{
  constructor(ui,update){
    this.ui=ui;this.update=update
    this.btn=ui.btn.bind(ui)
  }
  get home(){return this.ui.s.farm.house}
  open(index){
    const {ui}=this
    this.level=index!=null?this.home.items[index].level:ui.life.room?.house===byId.farmstead?ui.life.hero.level:0
    this.draft=index!=null?{index,piece:{...this.home.items[index]}}:null
    ui.push(()=>this.page())
  }
  select(index,piece){
    this.draft={index,piece:{...piece}}
    this.ui.show()
  }
  pick(x,y){
    if(this.draft){
      const {index,piece}=this.draft
      this.select(index,{...piece,x,y})
    }else{
      const i=this.home.items.findIndex(p=>p.level===this.level&&occupies(p,x,y))
      if(i>=0)this.select(i,this.home.items[i])
      else this.shop(x,y)
    }
  }
  shop(x,y,stored=false){
    const {ui}=this
    const choose=(kind,index=-1)=>{
      const piece={kind,turn:index<0?0:this.home.items[index].turn,level:this.level,x,y}
      // A purchase opened from the catalogue starts at the first free spot.
      if(x==null){
        for(let j=0;j<rows*columns;j++){
          piece.x=j%columns;piece.y=Math.floor(j/columns)
          if(rearrange(this.home,index,piece).house)break
        }
      }
      this.draft={index,piece};ui.back()
    }
    ui.push(()=>{
      const row=(kind,i)=>{
        const [name,price,w,d]=stock[kind]
        return ui.row(name,w+' × '+d+' 格',stored?'摆放':price+' 币',()=>choose(kind,i),thumbnail(kind))
      }
      const list=stored?this.home.items.map((p,i)=>p.level<0?row(p.kind,i):'').join(''):Object.keys(stock).map(k=>row(k,-1)).join('')
      return {title:stored?'储藏间':'家具铺',badge:stored?'house':'wood',kind:'house-shop',ready:root=>{drawModels(root)},
        html:meta(floorNames[this.level]+' · '+ui.s.wallet+' 枚铜币'+(stored?'':'　选好位置再付款'))+(list||para('收起的家具会放在这里。'))}
    })
  }
  build(){
    const {ui}=this,level=this.home.levels,cost=prices[level]
    if(!cost)return
    ui.push(()=>({
      title:'加盖'+floorNames[level],badge:'house',
      html:para('新楼层有一间空屋，木梯通到'+floorNames[level-1]+'。原来的家具都留在原位。')+
        meta('需要 '+cost+' 枚铜币，手头有 '+ui.s.wallet+' 枚。')+
        actions(this.btn('确认建造 · '+cost+' 币',async()=>{
          if(this.busy||this.home.levels!==level)return
          const button=ui.layer.querySelector('.house-build')
          button.disabled=true;button.textContent='木工正在搭屋顶…'
          if(!await this.commit({...this.home,levels:level+1},cost,'农舍盖好了'+floorNames[level]+'。'))return
          this.level=level;this.draft=null
          if(ui.open&&ui.layer.querySelector('.house-build'))ui.back()
        },'strong house-build',this.busy||ui.s.wallet<cost)+this.btn('再想想',()=>ui.back()))
    }))
  }
  async commit(house,cost,message){
    const {ui}=this,s=ui.s,life=ui.life
    if(this.busy)return false
    if(life.hero.flight){ui.show('请先走完楼梯。');return false}
    if(!s.speed){ui.show('恢复播放后就能动工。');return false}
    if(!life.change({},{},-cost)){ui.show('还差 '+(cost-s.wallet)+' 枚铜币。');return false}
    this.busy=true
    const prev=this.home
    s.farm.house=house
    try{
      if(!ui.app.save()){
        s.wallet+=cost;s.farm.house=prev
        ui.show('存档空间不足，铜币已退回。')
        return false
      }
      life.record(message)
      ui.app.refresh()
      await this.update(house,prev.levels!==house.levels)
      ui.app.save();ui.app.beep(816);ui.app.toast(message)
      return true
    }finally{this.busy=false}
  }
  async place(house,price,msg){
    if(await this.commit(house,price,msg)){
      this.draft=null
      if(this.ui.layer.querySelector('.house-plan'))this.ui.show()
    }
  }
  grid(){
    const {draft,level,home}=this
    const result=draft?rearrange(home,draft.index,draft.piece):{house:home}
    let html='<div class="floor-grid" aria-label="农舍平面图">'
    for(let y=0;y<rows;y++)for(let x=0;x<columns;x++){
      const lock=reserved(x,y),hover=draft&&occupies(draft.piece,x,y)
      const p=hover?draft.piece:home.items.find((p,i)=>i!==draft?.index&&p.level===level&&occupies(p,x,y))
      const label=p?stock[p.kind][0]:lock||'空格'
      const status=hover?result.error?'invalid':'selected':lock?'reserved':p?'furnished':''
      const art=p?p.x===x&&p.y===y?thumbnail(p.kind,p.turn)+'<i>'+['↓','←','↑','→'][p.turn]+'</i>':'·':
        lock==='梯'?x===6&&y===2?'木':x===7&&y===2?'梯':'':lock==='门'?(level?'通':'门'):lock?'·':''
      html+='<button class="'+status+'" aria-label="'+label+' 第'+(y+1)+'行第'+(x+1)+'列"'+
        (lock?' disabled':this.ui.bind(()=>this.pick(x,y)))+'>'+art+'</button>'
    }
    return {html:html+'</div>',...result}
  }
  page(){
    const {ui,level,home,draft}=this,btn=this.btn
    const preview=this.grid()
    let note,tools
    if(draft){
      const {piece,index}=draft,[name,cost]=stock[piece.kind],{w,d}=size(piece)
      const price=index<0?cost:0
      note=preview.error||(price>ui.s.wallet?'还差 '+(price-ui.s.wallet)+' 枚铜币。':'点格子换位置，箭头表示朝向。')
      tools='<b>'+name+'　'+w+' × '+d+' 格</b>'+actions(
        btn('旋转 90°',()=>this.select(index,{...piece,turn:(piece.turn+1)%4}))+
        btn(price?'买下 · '+price+' 币':'放在这里',()=>this.place(preview.house,price,(price?'买下了':'摆好了')+name+'。'),'strong',!preview.house||price>ui.s.wallet)+
        (index>=3&&home.items[index].level>=0?btn('收起',()=>{
          const items=home.items.slice();items[index]={...items[index],level:-1}
          this.place({...home,items},0,name+'已放进储藏间。')
        }):'')+btn('取消',()=>{this.draft=null;ui.show()}))
    }else{
      note='点家具移动或旋转，点空格挑家具。'
      tools=actions(btn('家具铺',()=>this.shop(),'strong')+btn('储藏间',()=>this.shop(null,null,true))+
        (prices[home.levels]?btn('加盖'+floorNames[home.levels]+' · '+prices[home.levels]+' 币',()=>this.build()):''))
    }
    const tabs=floorNames.slice(0,home.levels).map((t,i)=>btn(t,()=>{this.level=i;this.draft=null;ui.show()},i===level?'strong':'',!!draft)).join('')
    return {title:'布置农舍',badge:'house',big:true,kind:'house-plan',
      html:'<header>'+actions(tabs)+'<span>'+icon('coin')+ui.s.wallet+'</span></header>'+
        '<div class="house-studio"><canvas aria-label="本层预览"></canvas>'+preview.html+'</div>'+
        '<div class="plan-tools">'+tools+'</div>'+meta(note),
      ready:root=>{
        const plan=farmPlan({...byId.farmstead,turn:0},preview.house||home)
        showInterior(root.querySelector('.house-studio>canvas'),makeRoom(plan,level))
        drawModels(root)
      }}
  }
}
