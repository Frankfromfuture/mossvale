import {yardGoods,newStock,stockName,stockNote,tierOf,batchSlots} from './yard-kit.js'
import {craftMotion} from './hero-gestures.js'
import {homeSpot,homeRecipes,kitchenFood,meal,treeState,logging,shopPrice,marketable,consignable,pending,proceeds,Homestead,title,crops,harvestable,calendarName,capacity,unlocked,activeField,level,projects,products,recipes,offers,price,bundles,seasons,fairs,chamber,neighbours,seam,dig} from './farm.js'
import {farmEntry,upperEntry,timberTrees,fieldCount,halfBeds,site,beds} from './highland.js'
import {homeBed} from './bedtime.js'
import {byId,objects,dist,fields,rooms} from './world.js'
import {icon} from './sprites.js'
import {purchaseFromPlayer} from './livelihood.js'
import {clock,climate,raining} from './life.js'
import {actions,meta,head,para} from './panels.js'

const pict={furrows:'soil',terrace:'soil',hive:'honey',fold:'fleece',coop:'egg',orchard:'apple',press:'juice',glass:'crocus',pick:'ore',can:'water',sprinkler:'well'}
const escapetext=t=>String(t).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;')
const fieldProject=i=>i>=fieldCount?'glass':i%halfBeds<9?'furrows':'terrace'
const state=b=>!b.key?'空地':harvestable(b)?'可收获':b.wet?'已浇水':'等浇水'
const groups=[['田地','wheat'],['牧场','egg'],['厨房','pie'],['扩建','wood'],['寄卖','coin'],['镇历','book']]

export class FarmUI {
  constructor(ui){
    this.ui=ui;this.life=ui.life;this.s=ui.s;this.f=this.s.farm;this.game=new Homestead(this.life)
    this.btn=ui.btn.bind(ui)
  }
  screen(name,badge,html,actionTarget){
    const {s,f,game}=this
    return {title:name,badge,actionTarget,kind:'farmbook',html:'<div class="farmstrip"><span>'+calendarName(game.d)+'　'+clock(s.minutes)+'</span><span>'+icon('stamina')+f.energy+' / '+capacity(f)+'</span><span title="木材">'+icon('wood')+(s.bag.wood||0)+'</span><span>'+icon('coin')+s.wallet+'</span></div>'+html}
  }
  run(fn,exit=false){
    if(!this.s.speed)return this.ui.show('恢复播放后再干活。')
    const {ui}=this,r=fn()
    if(!r.ok){ui.show(r.msg);return}
    this.life.record(r.msg);ui.app.save();ui.app.refresh();ui.app.beep(816)
    ui.app.render()
    if(exit){ui.close();ui.app.toast(r.msg)}
    else ui.show(r.msg)
  }
  act(motion,label,fn,strong=false,disabled=false,exit=false){
    return this.btn(label,()=>this.run(fn,exit),strong?'strong':'',disabled,this.s.speed?motion:null)
  }
  stocked(cost){
    return Object.entries(cost).every(([k,n])=>(this.s.bag[k]||0)>=n)
  }
  needs(cost){
    return Object.entries(cost).map(([k,n])=>title(k)+' '+(this.s.bag[k]||0)+'/'+n).join('　')
  }
  row(k,name,sub,side,fn,motion){return this.ui.row(name,sub,side,fn,icon(k),this.s.speed?motion:null)}
  jump(o,open=true){
    if(!this.s.speed)return this.ui.show('恢复播放后再出发。')
    const local=dist(o,this.life.hero)<5
    if(!local)this.life.time(this.f.gifts[0]&&['lode','grove','glen'].includes(o.id)?0:15)
    this.ui.app.travel(o)
    if(open&&o.type==='acre')this.ui.app.arrive(o,false)
  }
  ride(o,label,open=true){return this.btn(icon(newStock[o.kind]?.product||o.id)+label,()=>this.jump(o,open))}
  trips(){
    return head('搭顺风车')+meta('远行花 15 分钟。也可以打开地图，沿路走过去。')+
      actions(this.ride(farmEntry,'回农庄',false)+this.ride(upperEntry,'到山脚',false)+
        this.btn(icon('snowball')+'杉林雪场',()=>this.jump(fields[7],false))+
        this.ride(site.seedbar,'买种子')+this.ride(site.trade,'逛集市')+
        this.ride(site.grove,'锯倒木')+this.btn(icon('wood')+'后山松林',()=>this.forest())+this.ride(site.glen,'采菌')+this.ride(site.lode,'进矿洞')+
        this.ride(objects[0],'去广场',false)+this.ride(byId.home,'河畔民宿',false))
  }
  book(tab=0){
    const {ui}=this
    let north=this.life.hero.y< -91
    const select=value=>{north=value;ui.show()}
    ui.push(()=>{
      const pages=[()=>this.fields(north,select),()=>this.animals(),()=>this.kitchen(),()=>this.build(),()=>this.orders(),()=>this.diary()]
      const nav=groups.map(([label,pic],i)=>this.btn(icon(pic)+label,()=>{tab=i;ui.show()},i===tab?'strong':'')).join('')
      return this.screen('露珠农庄','farm','<nav class="farmnav">'+nav+'</nav>'+pages[tab](),tab===2?homeSpot(this.life,'meal'):null)
    })
  }
  fields(north,select){
    const {game,f}=this
    const n=unlocked(f),ready=f.soil.filter(harvestable).length
    const dry=f.soil.filter(b=>b.key&&!harvestable(b)&&!b.wet).length
    const hint=f.xp.farm===0?'点金黄的小麦直接收割。点空地沿用上次的种子，想换种就在下方选一块空地。':
      ready+' 块可收，'+dry+' 块缺水。'+(game.today.date===10?'今天花车巡游，带上展品去赶集。':'再过 '+(13-game.today.date)+' 天换季。')
    const soil=f.soil.map((b,i)=>{
      const active=activeField(f,i)
      if(i<fieldCount&&(i>=halfBeds)!==north)return ''
      if(i>=fieldCount&&!active)return ''
      const label=active?(b.key?title(b.key):i>=fieldCount?'暖房':'空地'):(i%halfBeds<9?'北垄':'南垄')
      const cls=harvestable(b)?'ripe':b.wet?'wet':b.key?'dry':active?'empty':'future'
      const sub=!active?'待开垦':b.key?state(b):b.rich?'已施肥':'可播种'
      return this.btn(icon(active?b.key||'soil':'wood')+'<b>'+label+'</b><small>'+sub+'</small>',()=>active?this.bed(i):this.project(fieldProject(i)),'field '+cls)
    }).join('')
    const all=f.built.can?this.act('all','浇遍全田',()=>game.tend(0,'all'),true,!dry):''
    const switcher=actions(this.btn('屋后田',()=>select(false),north?'':'strong')+
      this.btn('山脚田',()=>select(true),north?'strong':'')+this.ride(north?upperEntry:farmEntry,'去田边',false))
    return actions(this.btn(icon('house')+'布置农场',()=>this.ui.app.yard.open(),'strong')+this.btn(icon('wood')+'后山伐木',()=>this.forest()))+para(hint)+switcher+'<div class="furrows">'+soil+'</div>'+actions(all+this.btn('吃点东西',()=>this.ui.bag('餐饮'))+this.btn(icon('bed')+(homeSpot(this.life,'bed')?'睡到明早':'回家睡觉'),()=>this.sleep(),'strong'))+
      this.trips()+meta('已开垦 '+n+' / '+fieldCount+' 块。地图上点空地会播'+(crops[f.choice]||crops.wheat).name+'。在这里选种、浇水或施肥。')
  }
  bed(i){
    const {f,s,game,ui}=this
    if(!activeField(f,i))return this.project(fieldProject(i))
    ui.push(()=>{
      const b=f.soil[i],c=crops[b.key],ripe=harvestable(b)
      const act=(label,a,yes=false)=>this.act(f.energy&&(a!=='feed'||s.bag.compost)?a:null,label,()=>game.tend(i,a),yes)
      let html=''
      if(c){
        const tip=ripe?'收成 '+(2+(b.rich?1:0)+(i>=fieldCount?tierOf(f,'glass')-1:0))+' 份。'+(c.again?'摘完留根，'+c.again+' 天后再熟。':'收完就能再种。'):
          '还有 '+(c.days-b.growth)+' 天可收获。'+(b.rich?'已经施过肥。':'')
        html='<div class="farmspec">'+icon(c.key)+'<span><b>'+c.name+' · '+state(b)+'</b><small>'+tip+'</small></span></div>'+
          actions(ripe?act('收获','harvest',true):(!b.wet?act('浇水','water',true):'')+(!b.rich?act('施肥','feed'):'')+this.btn('移除旧苗',()=>ui.push(()=>this.screen('把苗做成肥料？','compost',para('这株'+c.name+'会变成一份腐叶肥。')+actions(this.act('clear','确认移除',()=>game.tend(i,'clear'),true,false,true))))))
      }else{
        html=meta((i>=fieldCount?'暖房全年保温，播种后自动补水。':'选一包种子，播下后记得浇水。')+(b.rich?'已施肥。':''))
        const available=Object.values(crops).filter(v=>s.bag[v.seed]&&(i>=fieldCount||v.season.includes(game.today.season)))
        html+=available.map(v=>this.row(v.key,v.name+' × '+s.bag[v.seed],v.days+' 天成熟'+(v.again?'，每 '+v.again+' 天再收':''),'播种',()=>this.run(()=>game.tend(i,'plant',v.key,raining(climate(s)))),f.energy?'plant':null)).join('')||para('手边没有合适的种子了。')
        html+=actions(this.ride(site.seedbar,'去种子摊')+(!b.rich?act('施肥','feed'):''))
      }
      if(f.energy<4)html+=actions(this.btn('吃点东西',()=>this.ui.bag('餐饮')))
      return this.screen(i>=fieldCount?'暖房 '+(i-fieldCount+1):'菜畦 '+(i+1),b.key||'soil',html,beds[i])
    })
  }
  goHome(kind){
    const {ui}=this
    if(!this.s.speed)return ui.show('恢复播放后再出发。')
    const home=rooms[byId.farmstead.i],here=this.life.room===home&&home.floors[this.life.hero.level]
    const pick=floor=>floor.fixtures.find(o=>o.kind===kind&&o.piece&&!o.removed)
    const target=here&&pick(here)||pick(home.floors[0])
    if(!target||home.house.removed)return ui.app.toast('请先在农舍摆好'+(kind==='bed'?'床':'餐桌')+'。')
    // Keep the intent on this one walk. A different destination cancels it.
    ui.app.go(kind==='meal'?{...target,openKitchen:true}:target)
  }
  sleep(bed=homeSpot(this.life,'bed')){
    const {ui,f,life}=this
    if(!bed||!homeSpot(life,'bed',bed))return this.goHome('bed')
    const settle=nap=>{
      if(!this.s.speed)return ui.show('恢复播放后再睡觉。')
      if(!homeSpot(life,'bed',bed))return this.goHome('bed')
      ui.close()
      const berth=homeBed(life.room,bed,life.hero)
      let result
      // Advance the calendar once, in the dark between the two poses. The
      // morning report waits until the character has left the mattress.
      const rest=()=>{
        result=this.game.sleep(bed,nap)
        if(!result.ok){ui.app.toast(result.msg);return false}
        ui.app.save();ui.app.refresh()
        return true
      }
      ui.app.perform({key:'sleep',berth,rest},()=>{
        ui.app.beep(590)
        if(nap)return ui.app.toast('醒来时是 '+clock(this.s.minutes))
        ui.push(()=>this.screen('早上好','sun',para(result.msg)+actions(this.btn('去田里',()=>this.jump(farmEntry,false),'strong')+this.btn('查看农事',()=>{ui.close();this.book()}))))
      },bed)
    }
    ui.push(()=>this.screen('在农舍过夜','bed',para('一觉睡到明早七点。体力会回满，老麦会把寄卖款送到钱包里。')+
      meta('还有 '+f.soil.filter(b=>b.key&&!harvestable(b)&&!b.wet).length+' 块田缺水，'+Object.entries(f.care).filter(([id,a])=>!a.fed&&!f.yard?.[id]?.stored).length+' 处食槽空着。')+
      actions(this.btn('小睡半小时',()=>settle(true))+this.btn('熄灯睡觉',()=>settle(false),'strong')),bed))
  }
  animals(){
    const {f}=this
    return para('谷仓里有 '+(this.s.bag.hay||0)+' 捆干草。山麓草棚每天可取两捆，收麦和伐木也能补充。')+
      actions(this.btn('买禽畜栏',()=>this.ui.app.yard.open(),'strong'))+
      yardGoods(f).map(p=>this.row(newStock[p.kind].product,stockName(p),f.care[p.id]?f.care[p.id].fed?'喂过了':'等喂食':stockNote(p),
        f.stock[p.id]?'可收 '+f.stock[p.id]:'查看',()=>this.animal(p.id))).join('')+
      Object.keys(products).map(id=>this.row(products[id],projects[id][0],f.built[id]?(f.care[id]?f.care[id].fed?'喂过了':'等喂食':projects[id][3]):projects[id][3],f.built[id]?f.stock[id]?'可收 '+f.stock[id]:'照看':'建造',()=>this.animal(id))).join('')+
      actions(this.ride(site.hayloft,'捆干草')+this.ride(site.seedbar,'去买干草')+this.ride(site.grove,'锯倒木'))
  }
  animal(id){
    if(!this.f.built[id])return this.project(id)
    const {ui,f,game}=this
    ui.push(()=>{
      const p=f.yard[id],def=p&&newStock[p.kind]
      const a=f.care[id],k=products[id]||def.product,n=f.stock[id]||0
      const name=def?stockName(p):projects[id][0]
      const desc=def?stockNote(p):projects[id][3]+(tierOf(f,id)>1?'，加盖后每次多收 '+(p.tier-1)+' 份':'')
      const feed=a?para((def?name:id==='coop'?'麦粒和豆花':'小羊棉团')+'　亲密 '+a.love+'/5。亲密到 4 以后每次多收一份。')+
        actions(this.act('hay',a.fed?'今天喂过了':'喂干草 × 1',()=>game.care(id,'feed'),!a.fed,a.fed)+
          this.act('pet','摸摸它',()=>game.care(id,'pet'),false,this.life.today('pat-'+id))+this.ride(site.seedbar,'补充干草')):''
      return this.screen(name,k,para(desc+'。')+feed+actions(this.act('collect','收取'+title(k)+' × '+n,()=>game.care(id,'take'),true,!n)+this.ride(site[id],'去看看',false)+this.btn('移动或加盖',()=>ui.app.yard.open(id))),site[id])
    })
  }
  mealAction(key,mode){
    const spot=homeSpot(this.life,'meal')
    if(!spot||!this.s.speed)return mode==='eat'?{key:'eat',food:key}:null
    return {key:'cook',motion:mode,meal:{spot,key,mode}}
  }
  kitchen(){
    const {game,f,s}=this
    const queue=f.crates.map((q,i)=>{
      const left=Math.ceil(q.until-s.minutes)
      return this.act('take',title(q.k)+(left>0?' · 等 '+left+' 分':' · 取出'),()=>game.collect(i),left<=0,left>0)
    }).join('')
    const wait=f.crates.length&&f.crates.every(q=>q.until>s.minutes)?this.act('wait','等到出炉',()=>{
      this.life.time(Math.min(...f.crates.map(q=>q.until))-s.minutes);return {ok:true,msg:'这批做好了。'}
    }):''
    const home=homeSpot(this.life,'meal')
    const row=(k,name,cost,time=0,need,quick=false)=>{
      if(!home&&kitchenFood(k))return this.row(k,name,this.needs(cost),'回家做',()=>this.goHome('meal'))
      const locked=need&&!f.built[need]
      const ready=this.stocked(cost)&&(!time||f.crates.length<batchSlots(f))
      if(home&&!time&&kitchenFood(k)){
        const make=(dine)=>this.run(()=>game.cook(k,quick,dine))
        const store=ready?this.mealAction(k,'store'):null
        if(!meal(k)||!ready)return this.row(k,name,this.needs(cost),'制作',()=>make(false),store)
        const gain=Math.max(0,Math.min(meal(k),capacity(f)-f.energy))
        return '<div class="meal-options">'+this.row(k,name,this.needs(cost)+(gain?' · 体力 +'+gain:' · 体力已满'),
          '现做现吃',()=>make(true),this.mealAction(k,'dine'))+
          this.btn('做好收起',()=>make(false),'keep-dish',false,store)+'</div>'
      }
      return this.row(k,name,this.needs(cost),locked?'建酿造台':time?'开工':'制作',()=>locked?this.project(need):this.run(()=>game.cook(k,quick)),locked?'read':ready?craftMotion(k):null)
    }
    const list=Object.entries(recipes).map(([k,[cost,time,n,need]])=>
      row(k,title(k)+(n>1?' × '+n:'')+(time?' · '+time+' 分':''),cost,time,need)).join('')
    const simple=Object.entries(homeRecipes).map(([k,[cost,name]])=>row(k,name,cost,0,null,true)).join('')
    return actions(this.btn('吃点东西',()=>this.ui.bag('餐饮'),'strong')+queue+wait)+head('厨房与工坊')+
      (home?meta('现做现吃会用掉一份。想留着以后吃，点「做好收起」。'):actions(this.btn('回家做饭',()=>this.goHome('meal'),'strong')))+list+simple
  }
  forest(){
    const {s,ui,life}=this
    ui.push(()=>{
      const trees=timberTrees.filter(o=>!o.removed)
      const ready=trees.filter(o=>!treeState(s,o).left)
      const visit=o=>dist(o,life.hero)<12?ui.app.go(o):this.jump(o)
      const closest=ready.sort((a,b)=>dist(a,life.hero)-dist(b,life.hero))[0]
      const list=trees.map(o=>{
        const {label,left,wood}=treeState(s,o)
        return this.row('wood',o.name,label+(left?' · 再长 '+left+' 天':' · 木材 × '+wood),
          dist(o,life.hero)<12?'走过去':'搭车去',()=>visit(o))
      }).join('')
      return this.screen('后山松林','wood',
        head('可砍 '+ready.length+' / '+trees.length+' 棵')+
        meta('每棵耗 '+logging.energy+' 点体力、'+logging.minutes+' 分钟，得 3～4 份木材。采集 2 级起多得 1 份。砍后第 2 天发芽，第 4 天长成幼松，第 '+logging.regrow+' 天又能砍。')+
        actions((closest?this.btn('去最近的成松',()=>visit(closest),'strong'):'')+
          this.ride(site.grove,'锯倒木')+this.ride(site.seedbar,'去买木材'))+
        meta('远处可搭车，车程 15 分钟。点成松，走到树旁就会砍。')+list)
    })
  }
  build(){
    const {f}=this
    const ids=Object.keys(projects).sort((a,b)=>!!f.built[a]-!!f.built[b])
    return this.row('farm','布置农场','按格移动、购买禽畜栏和农用建筑','布置',()=>this.ui.app.yard.open())+
      this.row('house','农舍 · '+f.house.levels+' 层','加盖楼层、添置家具和摆件','布置',()=>this.ui.app.house.open())+
      this.row('wood','后山松林','背包里有 '+(this.s.bag.wood||0)+' 份木材','去伐木',()=>this.forest())+
      meta('矿洞有石料和铜矿。铜锭在厨房的工坊里熔炼。')+
      ids.map(id=>this.row(pict[id],projects[id][0],projects[id][3],f.built[id]?'建成':projects[id][1]+' 币',()=>this.project(id))).join('')
  }
  project(id){
    const [name,price,cost,desc,pre]=projects[id],{ui,game,f}=this
    ui.push(()=>this.screen(name,pict[id],para(desc+'。')+(f.built[id]?meta('第 '+f.built[id]+' 天落成。')+actions(this.ride(site[id]||site.well,'回农庄看看',false)):
      head(price+' 币 · 30 分钟')+para(this.needs(cost))+actions(pre&&!f.built[pre]?this.btn('先建'+projects[pre][0],()=>this.project(pre)):
        this.act('build','确认建造',()=>game.build(id),true,!this.stocked(cost)||this.s.wallet<price))+this.trips())))
  }
  market(food=false){
    const {ui,f,game}=this
    ui.push(()=>{
      const seeds=Object.values(crops).filter(c=>f.built.glass||c.season.includes(game.today.season))
      const goods=food?['bread','apple','soup','pie','herb']:['hay','compost','flower','wood','rock']
      const buy=(k,info,pic=k)=>this.row(pic,title(k)+' · '+shopPrice(this.s,k)+' 币',info,'买一份',()=>this.run(()=>game.buy(k)),'buy')
      const stock=seeds.map(c=>buy(c.seed,c.season+' · '+c.days+' 天成熟'+(c.again?'，可再收':'')+' · 现有 '+(this.s.bag[c.seed]||0),c.key)).join('')
      return this.screen(food?'野餐小铺':'四季种子摊',food?'bread':'seed',actions(this.ride(farmEntry,'回农庄',false)+this.btn('去麦浪寄卖行',()=>this.toCounter()))+(food?'':head('当季种子')+stock+head('农用杂货'))+goods.map(k=>buy(k,'背包里有 '+(this.s.bag[k]||0)+' 份')).join(''))
    })
  }
  toCounter(k,n){
    this.batch=k?{k,n}:null
    if(this.game.atCounter())return this.consignment()
    this.ui.app.go(byId.oven,true)
  }
  receipts(){
    const {f,life}=this
    if(!f.receipts.length)return ''
    return head('街坊最近买走的货')+f.receipts.map(r=>{
      const name=life.people.find(p=>p.id===r.buyer)?.name||'街坊'
      return meta(calendarName(r.day)+'　'+escapetext(name)+'买了'+escapetext(title(r.k))+' × '+r.n+'，付了 '+r.amount+' 币。')
    }).join('')
  }
  consignment(){
    if(!this.game.atCounter())return this.toCounter()
    const {ui,s,f,game,batch}=this,keeper=this.life.keepers.get('oven')
    this.batch=null
    ui.push(()=>{
      const stock=Object.entries(s.bag).filter(([k,n])=>n>0&&consignable(k))
      if(batch)stock.sort(([a],[b])=>Number(b===batch.k)-Number(a===batch.k))
      const goods=stock.map(([k,n])=>{
        const unit=price(s,k),count=batch?.k===k&&batch.n<=n?batch.n:1
        const handOver=m=>this.act('consign',(m===n&&m>1?'全交':'交 '+m+' 份')+' · '+m*unit+' 币',()=>game.consign(k,m))
        return '<div class="farmlot">'+icon(k)+'<span>'+title(k)+' × '+n+'<small>每份 '+unit+' 币</small></span>'+
          handOver(count)+(count!==n?handOver(n):count>1?handOver(1):'')+'</div>'
      }).join('')
      const left=Object.entries(f.consignment).map(([k,r])=>this.row(k,title(k)+' × '+r.n,
        '在售 · '+r.amount+' 币','取回',()=>this.run(()=>game.reclaim(k)),'take')).join('')
      return this.screen(byId.oven.name,'coin',
        ui.personRow(keeper,'今天加价收'+offers(game.d).map(title).join('、'),'交谈',()=>ui.app.go(keeper))+
        meta('交货时定价，街坊优先买你的货。卖剩的可以取回，打烊后由老麦按原价收下。')+
        (pending(f)?head('明早到账 '+pending(f)+' 币 · 已售 '+proceeds(f.sold)+' 币')+left:'')+
        head('背包里的货')+(goods||meta('收下的庄稼、做好的点心和手作都可以带来。'))+this.receipts())
    })
  }
  orders(atMarket=false){
    const {f,game,s}=this,hot=offers(game.d)
    const orders=[0,1].map(i=>{
      const {customer,k,n,value,done}=game.order(i)
      return this.row(k,escapetext(customer.name)+'要'+title(k)+' × '+n,'备好 '+(s.bag[k]||0)+' 份 · 好感 +2',done?'已交':value+' 币',()=>{if(!done)this.run(()=>game.deliver(i))},done?'read':'sell')
    }).join('')
    const intro=meta('今日加价收 '+hot.map(title).join('、')+'。'+(atMarket?'在摊前卖，现付现结。':'街坊先到寄卖行买你的货，次日结账。'))+
      actions(this.btn('去麦浪寄卖行'+(pending(f)?' · 待收 '+pending(f)+' 币':''),()=>this.toCounter(),'strong')+
        (atMarket?this.ride(site.seedbar,'去买种子')+this.ride(farmEntry,'回农庄',false):''))+
      head('街坊订单')+orders
    if(!atMarket)return intro+this.receipts()
    const sale=Object.keys(s.bag).filter(k=>marketable(k)&&s.bag[k]>0).map(k=>{
      const n=s.bag[k],p=price(s,k)
      return '<div class="farmlot">'+icon(k)+'<span>'+title(k)+' × '+n+'<small>每份 '+p+' 币</small></span>'+
        this.act('sell','卖 1 份',()=>game.sell(k,1))+(n>1?this.act('sell','全部',()=>game.sell(k,n)):'')+'</div>'
    }).join('')
    return intro+head('交给摊主')+(sale||meta('收获作物、采矿或加工之后，来这里卖货。'))
  }
  diary(){
    const {f,game}=this,{year,season,date}=game.today,index=seasons.indexOf(season)
    const skill=['耕作','采矿','采集','畜养'].map((label,i)=>label+' '+level(Object.values(f.xp)[i])+' 级').join('　')
    const person=this.life.people[Math.floor((game.d-1)%48/2)]
    const show=['wheat','berry','apple','fleece'][index]
    const collection=[...Object.keys(crops),...Object.values(products)].map(k=>'<span class="'+(f.album[k]?'found':'')+'">'+icon(k)+'<small>'+title(k)+' '+(f.album[k]||0)+'</small></span>').join('')
    return head('第 '+year+' 年 · '+season+'季')+meta('一季 12 天。换季后，过季幼苗做成肥料，成熟作物留在田里。')+
      '<div class="farmdays">'+Array.from({length:12},(_,i)=>'<span class="'+(date===i+1?'now':i===9?'showday':'')+'">'+(i+1)+(i===9?icon('lantern'):'')+'</span>').join('')+'</div>'+
      para('初十 · '+fairs[index]+'。带一份'+title(show)+'来农庄东边的风谷集。')+
      actions(this.ride(site.parade,'去看花车')+this.btn('小镇共建',()=>this.hall())+this.btn('去找'+escapetext(person.name),()=>this.ui.app.go(person)))+
      meta((game.d%2?'今天':'昨天')+'是'+escapetext(person.name)+'的生日，生日当天送礼多加 2 点好感。')+
      head('农场账本')+para('累计收款 '+f.income+' 币，交付 '+f.orders+' 单，参展 '+f.medals.length+' / 4 季。矿洞最深 '+f.depth+' / 15 层。')+
      meta(skill)+meta('耕作提高体力，采矿降低消耗，采集增加收获，畜养熟练后多收鸡蛋和羊毛。')+
      head('收获图鉴')+'<div class="farmalbum">'+collection+'</div>'+meta(escapetext(f.report||'第一笔寄卖款会记在这里。'))
  }
  hall(){
    const {ui,game,f}=this
    ui.push(()=>{
      const i=seasons.indexOf(game.today.season),k=['wheat','berry','apple','fleece'][i],can=game.today.date===10
      const list=bundles.map(([name,cost,benefit],j)=>head(name)+meta(benefit+'。')+(f.gifts[j]?para('已完工'):para(this.needs(cost))+actions(this.act('give','捐出物资',()=>game.donate(j))))).join('')
      return this.screen('风谷会馆','lantern',head('初十 · '+fairs[i])+para('展出一份'+title(k)+'，领取金穗章和 20 币。')+
        actions(this.act('give',this.life.today('show')?'已参展':can?'带展品上花车':'初十开场',()=>game.festival(),true,!can||this.life.today('show')))+list)
    })
  }
  mine(){
    const {game,ui,f}=this
    ui.push(()=>{
      const m=chamber(f),floor=m.floor
      const cells=Array.from({length:25},(_,i)=>{
        const type=seam(game.d,floor,i),opened=m.open.includes(i),near=neighbours(i).some(j=>m.open.includes(j))
        const k=type==='door'?'pin':opened?'':near?type:'rock'
        const hint=({rock:'石料',ore:'铜矿',crystal:'萤晶',stairs:'下层',treasure:'宝箱',spring:'泉水',scree:'碎石',door:'入口'})[k]||'已挖'
        return this.btn((k?icon(k):'')+'<small>'+(!near&&!opened?'石壁':hint)+'</small>',()=>this.run(()=>dig(game,i)),'vein '+(opened?'cut':near?'near':'sealed'),opened||!near,'mine')
      }).join('')
      return this.screen('萤石洞 · '+floor+' 层','crystal',meta('从下往上挖，相邻石块会露出纹理。石阶在最上排。每过三层，升降机就能到达下一层。')+
        '<div class="mineshaft">'+cells+'</div>'+meta('普通矿石消耗 '+Math.max(1,3-(f.built.pick?1:0)-(level(f.xp.mine)>=2?1:0))+' 点体力。碎石多花 2 点，泉水补 6 点。')+
        actions(this.btn('吃点东西',()=>this.ui.bag('餐饮'))+this.btn('打造铜镐',()=>this.project('pick'))+this.ride(farmEntry,'回农庄',false)))
    })
  }
  quote(p){
    const {s,life}=this,guest=p.type==='visitor'
    if(life.today('sale-'+p.id))return {line:'今天的份我已经买到了。明天再来问问吧。'}
    const wanted=guest?[p.want]:[...new Set([p.want,'bread','apple','turnip'])]
    const premium=guest?p.stars:0
    const offers=wanted.map(k=>({k,cost:price(s,k)+premium,day:this.game.d}))
    const affordable=offers.filter(o=>o.cost<=p.book.coins)
    if(!affordable.length)return {line:'我手头只剩 '+p.book.coins+' 枚铜币，今天先不买了。'}
    const stock=affordable.filter(o=>s.bag[o.k]>0)
    const {k,cost}=stock[0]||affordable[0]
    if(!stock.length)return {line:'我想买一份'+title(k)+'，愿意出 '+cost+' 枚铜币。你下次带来好不好？'}
    const line=stock.length===1?'正好缺一份'+title(k)+'，我出 '+cost+' 枚铜币，卖给我吗？':
      '我今天只买一份。'+stock.map(o=>title(o.k)+' '+o.cost+' 币').join('，')+'。你想卖哪样？'
    return {line,offers:stock}
  }
  sellOne(p,offer){
    const {k,cost,day}=offer,{life,s}=this
    const current=this.quote(p)
    if(day!==this.game.d||!current.offers?.some(o=>o.k===k&&o.cost===cost))
      return '刚才的报价变了，咱们重新谈吧。'
    const sale=this.game.sell(k,1,cost)
    if(!sale.ok)return sale.msg
    purchaseFromPlayer(p,s.minutes,k,cost)
    life.once('sale-'+p.id)
    const msg='卖给'+p.name+'一份'+title(k)+'，收到 '+cost+' 枚铜币。'
    life.record(msg)
    return msg
  }
  visit(o){
    const {ui,f}=this,id=o.id
    if(products[id]||newStock[o.kind]?.product)return this.animal(id)
    if(o.extra)return this.ui.app.yard.open(id)
    if(id==='lode')return this.mine()
    if(id==='parade')return this.hall()
    if(id==='trade')return ui.push(()=>this.screen(o.name,'coin',this.orders(true),o))
    if(id==='seedbar'||id==='bistro')return this.market(id==='bistro')
    if(id==='glass'||id==='press')return f.built[id]?this.book(id==='glass'?0:2):this.project(id)
    this.book()
  }
}
