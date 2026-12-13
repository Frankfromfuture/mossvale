import {byId,objects,houses,dist,games,mod} from './world.js'
import {title,items,clock,weather,climate,shelter,raining,day,jobsDone} from './life.js'
import {face} from './room.js'

export const $=id=>document.getElementById(id)
const esc=x=>String(x).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;')
const costText=cost=>Object.entries(cost).map(([k,n])=>title(k)+(n>1?' × '+n:'')).join('、')
const where=p=>p.social>0?'和'+p.friend+'聊天':p.inside?p.to.name+'内':p.path.length?'去'+p.to.name:p.to!==p.goal?'在'+p.to.name+'附近':p.task
const meta=t=>'<div class="meta">'+t+'</div>'
const para=t=>'<p>'+t+'</p>'
const head=t=>'<h3>'+t+'</h3>'
const grid=t=>'<div class="grid">'+t+'</div>'
const actions=t=>'<div class="actions">'+t+'</div>'
const goodsAt={mill:['wheat','flour'],bread:['bread'],post:['paper'],flower:['flower','seed'],cafe:['tea'],shop:['seed','wheat','apple','water'],clinic:['herb'],bee:['honey'],fish:['fish'],wood:['wood'],boat:['shell'],books:['book'],stars:['star']}
const recipes={home:[{apple:2},'jam','熬果酱'],mill:[{wheat:1},'flour','磨面粉'],bread:[{flour:1},'bread','烤面包'],clinic:[{herb:1,water:1},'teaLeaf','泡薄荷茶'],wood:[{wood:2},'toy','做小木船'],fish:[{fish:1},'soup','熬鱼汤']}
const venues={inn:'laundry',school:'cricket',station:'tie-break',bath:'frescobol',boat:'slalom',beacon:'stari-most',bee:'orchard',fish:'angle',hall:'chime',wood:'mini-ramp',flower:'balote',stars:'snowball-fight'}
const source={apple:'apple',herb:'herb',water:'well',wood:'rack',flower:'wild',shell:'boat',fish:'fish',seed:'shop'}
const provider=k=>objects.find(o=>o.kind===source[k])||byId[source[k]]||byId[Object.keys(goodsAt).find(a=>goodsAt[a].includes(k))]||byId[Object.keys(recipes).find(a=>recipes[a][1]===k)]
export class Panels{
  constructor(life,app){
    this.life=life;this.s=life.s;this.app=app;this.layer=$('layer')
    this.stack=[];this.seq=0;this.handlers=new Map()
    this.speech=$('speech')
    const select=e=>{
      if(e.target===this.layer){this.close();return}
      const key=e.target.closest('[data-ui]')?.dataset.ui
      if(key){this.app.beep(570,.052);this.handlers.get(+key)?.()}
    }
    for(const root of [this.layer,this.speech])root.addEventListener('click',select)
  }
  get open(){return !this.layer.hidden}
  bind(fn){this.handlers.set(++this.seq,fn);return ' data-ui="'+this.seq+'"'}
  btn(label,fn,style='',disabled=false){
    return '<button'+this.bind(fn)+' class="'+style+'"'+(disabled?' disabled':'')+'>'+label+'</button>'
  }
  row(label,sub,side,fn,front=''){
    return this.btn(front+'<span><b>'+label+'</b>'+(sub?'<small>'+sub+'</small>':'')+'</span><em>'+side+'</em>',fn,'row')
  }
  go(b,label){return this.btn(label||'去'+b.name,()=>this.app.go(b))}
  close(){
    this.speech.hidden=true;this.speech.replaceChildren()
    this.anchor=null;this.life.speaker=null
    this.layer.hidden=true;this.layer.replaceChildren();this.stack=[];this.handlers.clear()
    this.app.save();this.app.refresh();$('c').focus({preventScroll:true})
  }
  back(){
    if(this.stack.length<2){this.close();return}
    this.stack.pop();this.show()
  }
  at(anchor,fn){
    if(this.anchor||this.open)this.close()
    this.app.release()
    this.anchor=anchor
    if(anchor.type==='person')this.life.speaker=anchor.person||anchor
    this.stack=[fn];this.show()
  }
  push(fn){if(this.anchor)this.close();if(!this.open)this.app.release();this.stack.push(fn);this.show()}
  show(note=''){
    if(!this.stack.length)return
    this.handlers.clear()
    const screen=this.stack.at(-1)()
    const {title,html,big,detail,heart}=screen
    if(this.anchor){
      const caption='<b>'+title+(detail?'<small>'+detail+'</small>':'')+'</b>'+(heart!=null?'<em>♥ '+Number(heart)+'</em>':'')
      this.speech.innerHTML='<div class="caption">'+caption+'<button aria-label="收起气泡"'+this.bind(()=>this.close())+'>×</button></div><div class="words">'+(note?'<div class="note">'+esc(note)+'</div>':'')+html+'</div>'
      this.speech.hidden=false
      this.app.refresh()
      return
    }
    const back=this.stack.length>1?this.btn('‹',()=>this.back(),'back'):''
    this.layer.innerHTML='<section class="dialog'+(big?' big':'')+'" role="dialog" aria-modal="true" aria-labelledby="panelTitle"><div class="heading">'+back+'<h2 id="panelTitle">'+title+'</h2><button aria-label="关闭"'+this.bind(()=>this.close())+'>×</button></div><div class="body">'+(note?'<div class="note" role="status">'+esc(note)+'</div>':'')+html+'</div></section>'
    this.layer.hidden=false;$('hover').hidden=true
    this.layer.querySelector('[aria-label="关闭"]').focus({preventScroll:true})
    this.app.refresh()
  }
  done(msg){
    this.life.record(msg);this.app.save();this.show(msg)
  }
  once(id,label,fn){
    const used=this.life.today(id)
    return this.btn(used?'今天已完成':label,()=>{if(this.life.once(id))this.done(fn())},'strong',used)
  }
  deal(label,cost,gain,coins=0){
    const {s,life}=this
    const miss=Object.entries(cost).find(([k,n])=>(s.bag[k]||0)<n)
    return this.btn(label,()=>{
      if(miss){this.item(miss[0]);return}
      if(!life.change(cost,gain,coins)){this.show('还差 '+(-coins-s.wallet)+' 枚铜币。可以到杂货店卖东西。');return}
      this.done((Object.keys(gain).length?'得到'+costText(gain):'卖出'+costText(cost))+(coins?'，'+(coins>0?'收入 ':'花了 ')+Math.abs(coins)+' 枚铜币':'')+'。')
    })
  }
  map(tab=0){
    this.push(()=>{
      const tabs=['建筑','街边设施','交通']
      const list=tab===0?houses:tab===1?objects.filter(b=>!['stop','ferry'].includes(b.kind)):objects.filter(b=>['stop','ferry'].includes(b.kind))
      const buttons=tabs.map((t,i)=>this.btn(t,()=>{tab=i;this.show()},i===tab?'strong':'')).join('')
      const district=o=>o.y>16?'南岸':o.y<-15?'北山':o.x<-12?'西街':o.x>11?'东街':'广场'
      const nearest=o=>houses.slice().sort((a,b)=>dist(a,o)-dist(b,o))[0].name
      return {title:'青苔镇地图',big:true,html:meta('选一栋房子，沿路走进门。')+actions(buttons+this.btn('看全景',()=>{this.close();this.app.full()}))+grid(list.slice().sort((a,b)=>dist(a,this.life.hero)-dist(b,this.life.hero)).map(o=>this.row(o.name,tab===0?district(o):nearest(o)+'附近',Math.round(dist(o.door||o,this.life.hero))+' m',()=>this.app.go(o))).join(''))}
    })
  }
  people(){
    this.push(()=>({title:'镇上居民 · '+this.life.people.length,big:true,html:meta('选中一个人，就会走到对方身旁。')+grid(this.life.people.map(p=>this.row(p.name+' · '+p.job,where(p),this.s.favours[p.id]===1?'有约':'›',()=>this.app.go(p),face(p))).join(''))}))
  }
  jobs(){
    const {s,life}=this
    this.push(()=>{
      const n=jobsDone(s)
      const pending=life.people.filter(p=>s.favours[p.id]===1)
      const open=life.people.filter(p=>!s.favours[p.id])
      return {title:'河灯会 · '+n+' / 24',html:para(s.festival?'河灯已经挂好。天气晴好时，傍晚六点来喷泉边看灯。':'帮 6 位街坊办完心愿，就能点亮两岸的河灯。')+actions(this.btn('看足迹',()=>this.log())+this.go(objects[0],'去广场'))+
        head('答应过的事')+(pending.map(p=>this.row(p.name+'想要'+title(p.want),items[p.want][2],s.bag[p.want]?'去交给对方':'找材料',()=>s.bag[p.want]?this.app.go(p):this.item(p.want))).join('')||meta('手头正好有空。'))+
        (open.length?head('街坊的心愿')+open.map(p=>this.row(p.name,p.request,'去聊聊',()=>this.app.go(p),face(p))).join(''):'')+
        (n?head('已经帮过')+para(life.people.filter(p=>s.favours[p.id]===2).map(p=>p.name).join('、')):'')}
    })
  }
  log(){this.push(()=>({title:'最近的足迹',html:this.s.log.map(t=>meta('第 '+Number(t.d)+' 天　'+esc(t.t))+para(esc(t.msg))).join('')||para('从广场开始逛吧。')}))}
  item(k){
    const b=provider(k),make=Object.values(recipes).find(a=>a[1]===k)
    this.push(()=>({title:title(k)+' × '+(this.s.bag[k]||0),html:para('去哪里找　'+items[k][2])+(make?para('材料　'+costText(make[0])):'')+meta('杂货店收购价 '+Math.max(1,items[k][1]-1)+' 枚铜币')+
      actions((b?this.go(b):'')+(make?Object.keys(make[0]).map(a=>this.btn('找'+title(a),()=>this.item(a))).join(''):'')+this.go(byId.shop,'去卖东西'))}))
  }
  bag(){
    this.push(()=>({title:'背包 · '+this.s.wallet+' 枚铜币',html:meta('背包、关系和小镇进度会保存在这台设备的浏览器里。')+grid(Object.entries(this.s.bag).filter(([k,n])=>items[k]&&n>0).map(([k,n])=>this.row(title(k)+' × '+Number(n),items[k][2],'›',()=>this.item(k))).join(''))+actions(this.go(byId.shop,'去杂货店')+this.btn('看足迹',()=>this.log()))}))
  }
  talk(subject){
    const {s,life}=this,p=subject.person||subject,w=p.want
    const previous=()=>s.favours[p.id]===2?'那天多亏你送来的'+title(w)+'。今天去哪儿逛了？':p.line
    let line=previous(),page='hello',giftPage=0
    const say=(value,state='hello',note='')=>{line=value;page=state;this.app.save();this.show(note)}
    const ask=()=>{
      if(!s.favours[p.id]){
        if(page!=='wish')return this.btn('问心愿',()=>say(p.request,'wish'),'strong')
        return this.btn('答应帮忙',()=>{
          s.favours[p.id]=1
          life.record('接下'+p.name+'的心愿，找'+title(w)+'。')
          say('多谢！我常去'+byId[p.work].name+'。到时候来找我就好。','hello','心愿已记下')
        },'strong')
      }
      if(s.favours[p.id]===1){
        if(!s.bag[w]){
          const b=provider(w)
          return page==='need'?this.go(b):this.btn('找'+title(w),()=>say('去'+items[w][2]+'找找看吧。','need'),'strong')
        }
        return this.btn('交给对方 · '+title(w),()=>{
          if(life.deliver(p))say('对，就是这个！我正等着呢。下回去广场，记得叫我。','hello','铜币 +12　好感 +3'+(jobsDone(s)===6?'　河灯会已开放':''))
        },'strong')
      }
      return this.btn('约去广场',()=>{
        if(shelter(climate(s))){say('咱们等天晴了再去吧。');return}
        life.invite=p.id;life.inviteUntil=s.minutes+60;life.go(p,objects[0]);p.social=0
        this.app.go(objects[0])
      })
    }
    const gift=()=>{
      const keys=Object.keys(s.bag).filter(k=>items[k]&&s.bag[k]>0)
      const list=keys.slice(giftPage*4,giftPage*4+4).map(k=>this.btn(title(k)+' × '+Number(s.bag[k]),()=>{
        if(!life.once('gift'+p.id))return
        life.add(k,-1);life.bond(p,k===w?3:1)
        life.record('送给'+p.name+'一份'+title(k)+'。')
        say(k===w?'我最喜欢'+title(k)+'了，你怎么知道的？':'谢谢！这份'+title(k)+'我收下啦。','hello','好感 +'+(k===w?3:1))
      })).join('')
      return list+(keys.length>4?this.btn('换一页',()=>{giftPage=(giftPage+1)%Math.ceil(keys.length/4);this.show()}):'')+this.btn('返回',()=>say(previous()))
    }
    this.at(subject,()=>{
      const question=this.btn('聊聊近况',()=>{
        const first=life.once('chat'+p.id)
        if(first)life.bond(p,1)
        const visits=byId[p.visit].name
        const news=shelter(climate(s))?'等'+(raining(climate(s))?'雨':'雪')+'小些，我就去'+visits+'。':(p.social>0?'刚才和'+p.friend+'说起了你。':'')+'我今天还想去一趟'+visits+'，你也去看看吧。'
        say(page==='news'?p.line:news,page==='news'?'hello':'news',first?'好感 +1':'')
      })
      let options=''
      if(page==='gift')options=gift()
      else if(page==='news')options=this.go(byId[p.visit])+question+this.btn('返回',()=>say(previous()))
      else if(page==='wish'||page==='need')options=ask()+this.btn('再想想',()=>say(previous()))
      else options=ask()+question+this.btn('送礼',()=>say(Object.keys(s.bag).length?'给我的吗？':'等你下次来。','gift'),'',life.today('gift'+p.id))
      return {title:p.name,detail:p.job,heart:s.hearts[p.id]||0,html:para(line)+actions(options)}
    })
  }
  weather(){
    const {s,life}=this
    this.push(()=>{
      const t=s.minutes,h=Math.floor(t/180)*180+180
      return {title:'第 '+day(s)+' 天 · '+clock(t)+'　'+weather[climate(s)],html:
        para('雨会浇透菜圃，街坊会进屋避雨。想看潮水和风浪，去南边的椰湾沙滩。')+
        meta(s.mode<0?'下一段预报　'+clock(h)+' '+weather[climate(s,h)]+'　'+clock(h+180)+' '+weather[climate(s,h+180)]:'天气已固定，选“自然变化”恢复预报。')+
        actions(['自然变化',...weather].map((n,i)=>this.btn(n,()=>{s.mode=i-1;life.time(0);life.routeNPCs(true);this.app.save();this.close()},s.mode===i-1?'strong':'')).join(''))+
        head('等到')+actions([['清晨',6.5],['正午',12],['黄昏',18.5],['夜里',21]].map(([n,h])=>this.btn(n+' '+clock(h*60),()=>{life.time(mod(h*60-t,1440)||1440);this.close()})).join(''))+
        head('时间流速')+actions([0,1,4,12].map(n=>this.btn(n?n+'×':'暂停',()=>{s.speed=n;this.close()},s.speed===n?'strong':'')).join(''))}
    })
  }
  help(){
    this.push(()=>({title:'在青苔镇散步',html:para('黄箭头指着你。点街道走过去，点屋顶进门，点屋外的街道走出来。村民头顶的气泡可以点开聊天。缩放后，门前的邮筒、路边的长椅和河岸的钓台也都能用。')+
      head('先试试送个苹果')+para('背包里有两个苹果。找邮差小满，点“问心愿”，答应帮忙，再交给她一个。办完六件事，河灯就能亮起来。')+
      actions(this.go(this.life.people[7],'找小满')+this.btn('去玩游戏',()=>this.games()))+
      head('怎么操作')+para('拖动画面，滚轮或双指缩放。方向键或 WASD 走路，E 和身边的人或物互动。空格回到身边，0 看全景。按 M 查看地图，G 打开游乐场，Esc 返回。')+
      head('沿着南堤逛逛')+para('点下方的沙滩，去潮间带捡贝壳。点小旗，走到场地后就能玩 Pixel Plays 官网原作。')+
      head('时间与存档')+para('点左上角调整时间和天气。翻菜单或去游乐场时，小镇会等你。进度自动保存在浏览器里。')+
      meta('Mossvale · v0.18.0　原作与引擎 <a href="https://github.com/amirmushichge/pixel-plays" target="_blank" rel="noopener noreferrer">Pixel Plays</a> · Amir Mushich 及贡献者')+
      actions(this.btn('引擎许可',()=>this.push(()=>({title:'Pixel Plays · MIT',html:'<p lang="en" style="white-space:pre-line">'+esc(this.app.license)+'</p>'}))))}))
  }
  games(){
    this.push(()=>({title:'游乐场 · 12 项',big:true,html:meta('点场地出发。走到小旗旁，就会联网载入作者的游戏。')+
      head('Pixel Plays · 作者原版')+grid(games.slice(0,8).map(g=>this.row(g.name,g.district,'出发',()=>this.app.go(g))).join(''))+
      head('青苔镇 · 本地游戏')+grid(games.slice(8).map(g=>this.row(g.name,['西岸钓台','西街果树','南岸渡口','码头铜钟'][g.i-8],'最佳 '+(this.s.records[g.id]||0),()=>this.app.go(g))).join(''))}))
  }
  challenge(g){
    if(g.official){
      if(this.anchor||this.open)this.close()
      this.app.save();this.app.release()
      const url='https://pixelplays.games/'+g.id+'/'
      this.handlers.clear();this.stack=[]
      const again=()=>{const f=this.layer.querySelector('iframe');f.src=url}
      this.layer.innerHTML='<div class="visit" style="--ratio:'+Math.min(3,devicePixelRatio||1)+'"><section>'+this.btn('‹ 回小镇',()=>this.close())+'<b>'+g.name+'</b>'+
        this.btn('玩法',()=>{const el=$('rules');el.hidden=!el.hidden})+
        this.btn('缩放',()=>this.layer.querySelector('.visit').classList.toggle('native'),'resize')+
        '<a href="'+url+'" target="_blank" rel="noopener noreferrer">官网打开 ↗</a></section>'+
        '<section hidden id="rules">'+g.help+this.btn('重新载入',again)+'</section>'+
        '<iframe title="'+g.name+'" referrerpolicy="no-referrer" sandbox="allow-scripts allow-same-origin allow-popups allow-popups-to-escape-sandbox" allow="fullscreen" src="'+url+'"></iframe></div>'
      this.layer.hidden=false
      const frame=this.layer.querySelector('iframe')
      frame.addEventListener('load',()=>frame.focus({preventScroll:true}))
      return
    }
    this.app.play(g)
  }
  result(g,score,item){
    const s=this.s,life=this.life
    const best=s.records[g.id]||0
    s.records[g.id]=Math.max(best,score)
    const n=g.id==='angle'?score:1
    if(item){life.add(item,n);s.wallet+=score}
    const prize=item?'得到'+title(item)+' × '+n+'，铜币 +'+score:'再试一次，找到节奏就好。'
    life.record(g.name+'得了 '+score+' 分。'+(item?prize:''));this.app.save()
    this.push(()=>({title:g.name+' · '+score+' 分',html:meta((score>best?'新纪录　':'')+'个人最佳 '+s.records[g.id])+para(prize)+actions(this.btn('再来一局',()=>this.app.play(g),'strong')+this.btn('回小镇',()=>this.close())+this.btn('换个游戏',()=>this.games()))}))
  }
}
export {goodsAt,recipes,venues,meta,actions,head,para,grid,costText}
