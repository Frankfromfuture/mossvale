import {tailor} from './pack-tailor.js'
import {shopAction} from './action-patterns.js'
import {craftMotion} from './hero-gestures.js'
import {openInn} from './river-desk.js'
import {openBoutique} from './boutique-ui.js'
import {television} from './television.js'
import {capacity} from './farm.js'
import {remember} from './company.js'
import {icon,placeArt} from './sprites.js'
import {byId,objects,games,playSites,mod,rooms} from './world.js'
import {title,items,climate,clock,shelter} from './life.js'
import {Panels,goodsAt,recipes,venues,meta,actions,head,para,grid,costText} from './panels.js'

const stops=[byId.station,...objects.filter(o=>o.kind==='stop')]
const ferry=objects.filter(o=>o.kind==='ferry')
export class TownUI extends Panels{
  shop(list){return list.map(k=>this.deal(icon(k)+title(k)+' · '+items[k][1]+' 币',{}, {[k]:1},-items[k][1])).join('')}
  market(){
    this.push(()=>({title:'卖给杂货店',badge:'coin',html:meta('手头有 '+this.s.wallet+' 枚铜币。每次卖一件。')+actions(Object.entries(this.s.bag).filter(([k])=>items[k]).map(([k,n])=>{
      const price=Math.max(1,items[k][1]-1)
      return this.deal(icon(k)+title(k)+' × '+Number(n)+'　卖 '+price+' 币',{[k]:1},{},price)
    }).join('')||'背包已经空了。')}))
  }
  travel(from,sites){
    return sites.filter(b=>b!==from).map(b=>this.btn('去'+b.name,()=>{
      this.life.time(20);this.app.travel(b)
    })).join('')
  }
  riverInn(){openInn(this)}
  hotelRegister(){
    this.push(()=>{
      const floors=rooms[byId.inn.i].floors.slice(1)
      const occupied=new Map(this.life.visitors.filter(p=>p.room).map(p=>[p.room,p]))
      const total=floors.reduce((n,f)=>n+f.suites.length,0)
      const list=floors.map(({level,suites})=>'<div class="hotel-floor"><b>'+(level+1)+' 楼</b>'+
        suites.map(o=>{
          const guest=occupied.get(o.number)
          const label='<b>'+o.number+'</b><small>'+(guest?.name||'空房')+'</small>'
          return this.btn(label,()=>this.app.go(o),guest?'checked-in':'vacant')
        }).join('')+'</div>').join('')
      return {title:'山雀旅店 · 入住簿',badge:'people',kind:'hotel-register',html:
        '<div class="hotel-tally">共 '+total+' 间　已登记 '+occupied.size+' 间　空房 '+(total-occupied.size)+' 间</div>'+
        list+meta('点房号前往客房。住客离镇后，前台收回钥匙。')}
    })
  }
  service(b,spot){
    const {life,s}=this
    this.at(spot,()=>{
      const id=b.id,recipe=recipes[id]
      let html=''
      const keeper=life.keepers.get(id)
      let a=keeper?this.go(keeper,'找'+keeper.name):''
      const slow=this.app.slow
      const farm=this.app.farm
      if(id==='cloth')a+=this.btn('试衣服',()=>openBoutique(this))+this.btn('改背包',()=>tailor(this))
      if(id==='inn')a+=this.btn('查看入住簿',()=>this.hotelRegister(),'strong')
      if(id==='farmstead')a+=this.btn('看电视',()=>this.app.go(rooms[b.i].fixtures[2]))+this.btn('布置与扩建',()=>this.app.house.open())+this.btn('吃饭',()=>farm.snack())+this.btn('翻开农事簿',()=>farm.book(),'',false,'book')+this.btn('做饭',()=>farm.book(2))+this.btn('睡到明早',()=>farm.sleep(),'strong')
      if(id==='nursery'||id==='dairy')a+=this.btn('买种子和草料',()=>farm.market())
      if(id==='fairhall')a+=this.btn('节庆与共建',()=>farm.hall())
      if(id==='forge'||id==='sawyer')a+=this.btn('扩建与工具',()=>farm.book(3))
      if(id==='loom'||id==='canteen')a+=this.btn('厨房与工坊',()=>farm.book(2))
      if(id==='lens')a+=this.btn('拿起相机',()=>slow.camera(),'',false,'photo')+this.btn('翻回忆册',()=>slow.album())
      if(id==='wood')a+=this.btn('给咖啡馆挑木桌',()=>slow.decorate('table'))
      if(id==='post')a+=this.btn('寄照片',()=>slow.album())
      if(id==='cafe')a+=this.btn('坐下喝咖啡',()=>slow.start('coffee'),'',false,'drink')
      if(id==='books')a+=this.btn('坐下看书',()=>slow.start('read'))
      if(id==='bath')a+=this.btn('慢慢泡一会儿',()=>slow.start('bath'),'',false,'rest')
      if(b.job){
        html+=para(b.desc)
        a+=this.once('work-'+id,icon(b.reward)+b.job,()=>{
          life.add(b.reward);life.time(20)
          return b.result+'　'+title(b.reward)+' +1'
        },shopAction(b))
        if(id==='lodge')a+=this.btn('睡到天亮',()=>{life.time(mod(420-s.minutes,1440)||1440);this.close()},'',false,'rest')
        if(['go','luthier','studio','tea','ice','sails'].includes(id)){
          const kind={go:'chess',luthier:'band',studio:'sketch',tea:'teaTable',ice:'bonfire',sails:'dance'}[id]
          a+=this.go(objects.find(o=>o.kind===kind))
        }
      }
      if(b.menu){
        html+=para(b.desc)+head(b.sign+' · 今日菜单')
        for(const [key,name,price,energy] of b.menu){
          a+=this.deal(icon(key)+name+' · '+price+' 币 · 体力 +'+energy,{},{[key]:1},-price)
        }
        html+=meta('点单后放进背包，随时可以享用。体力 '+s.farm.energy+' / '+capacity(s.farm))
        a+=this.btn('吃点东西',()=>farm.snack())
      }else if(goodsAt[id])a+=this.shop(goodsAt[id])
      if(recipe){
        const [cost,k,label]=recipe
        a+=this.deal(icon(k)+label+' · 用'+costText(cost),cost,{[k]:1},0,craftMotion(k))
      }
      switch(id){
        case 'shop':a+=this.btn('卖东西',()=>this.market(),'strong',false,'bag');break
        case 'inn':
          a+=this.btn('睡到明早',()=>{life.time(1440-mod(s.minutes,1440)+420);this.close();this.app.toast('早上好。今天又有新鲜的果子可摘了。')},'',false,'rest')
          break
        case 'mill':a+=this.once('mill','帮忙装袋',()=>{life.add('wheat');life.time(35);return '装完最后一袋，'+life.people[0].name+'分了你一把小麦。'},'pack');break
        case 'school':a+=this.once('school','给孩子们读故事',()=>{life.time(40);life.add('paper');life.bond(life.people[1],1);return '孩子们画了一张杉树明信片送给你。'},'read');break
        case 'stars':a+=this.btn('等到观星时分',()=>{
          life.time(mod(1215-s.minutes,1440))
          if(climate(s)===0&&life.once('stars')){life.add('star');this.done('大熊座升起来了。你照着星空画了一张星图。')}
          else this.show(climate(s)===0?'星图已收好。':'云挡住了星光，可以去天气栏等个晴夜。')
        },'',false,'look');break
        case 'books':a+=this.once('read','翻一本河岸志',()=>{life.time(25);s.wallet+=3;return '书页夹着旧船票和 3 枚铜币。船票上写着“北岸免费换乘”。'},'read');break
        case 'station':a+=this.travel(b,stops);break
        case 'boat':a+=this.travel(b,ferry);break
        case 'hall':a+=this.btn('看委托',()=>this.jobs(),'strong')+this.btn('查看预报',()=>this.weather());break
        case 'post':a+=this.once('mail','整理投递袋',()=>{life.add('paper');life.time(20);s.wallet+=4;return '信件分好了。'+life.people[7].name+'送你一张明信片和 4 枚铜币。'},{key:'note',motion:'sort'});break
        case 'bath':a+=this.once('bath','泡一会儿温泉',()=>{life.time(60);life.add('teaLeaf');return '泡完温泉，窗边的茶壶里还温着薄荷茶。'},'rest');break
        case 'cafe':a+=this.once('cafe','在吧台帮工',()=>{s.wallet+=6;life.time(45);return '洗好一摞咖啡杯，挣了 6 枚铜币。'},'wash');break
        case 'beacon':
          a+=this.btn('点亮河岸路灯',()=>{for(const obj of objects)if(obj.kind==='lamp')s.lamps[obj.id]=true;life.time(mod(1120-s.minutes,1440));this.close();this.app.toast('两岸的路灯都亮了。')},'',false,'lamp')
          a+=this.btn('恢复自动照明',()=>{s.lamps={};this.done('路灯会在黄昏亮起，天亮熄灭。')},'',false,'lamp');break
      }
      html+=meta(icon('coin')+' 随身铜币 '+s.wallet)+actions(a)
      return {title:spot.name,detail:b.name+(keeper?' · '+keeper.name+'照看':''),html}
    })
  }
  furniture(room,spot){
    const b=room.house,id=b.id
    if(!spot.level&&id==='home'&&(spot.i===0||spot.i===1))return this.riverInn()
    if(id==='oven'&&[0,1].includes(spot.i))return this.app.farm.consignment()
    if(['stock','ledger','display'].includes(spot.kind)){
      const keeper=this.life.keepers.get(id)
      const store=room.floors[spot.level].use||'店面'
      const info=store==='资料室'?'桌上摊着登记簿，往年的卷宗按月份放在架上。':'货架上贴着手写的标签，桌上摆着今天的备货单。'
      return this.at(spot,()=>({title:spot.name,detail:b.name+' · '+store,html:para(info)+
        actions((keeper?this.btn('查看值班表',()=>this.profile(keeper)):'')+
          this.go(room.fixtures[0],'去'+room.fixtures[0].name)+(keeper?this.go(keeper,'找'+keeper.name):''))}))
    }
    if(spot.kind==='sofa'){
      const family=this.life.people.filter(p=>p.home===id)
      return this.at(spot,()=>({title:'客厅沙发',detail:b.name,html:head('住在这里的街坊')+
        family.map(p=>this.personRow(p,p.job,'去找',()=>this.app.go(p))).join('')+
        actions(this.btn('坐一会儿',()=>{this.life.time(15);this.close()},'',false,'rest'))}))
    }
    if(spot.kind==='suite'){
      this.at(spot,()=>{
        const guest=this.life.visitors.find(p=>p.room===spot.number)
        return {title:spot.number+' 号房',detail:'山雀旅店 · '+(spot.level+1)+' 楼',html:
          para(guest?'住客　'+guest.name:'这间客房已收拾好，钥匙在前台。')+
          actions((guest?this.btn('查看来客资料',()=>this.profile(guest)):'')+
            this.btn('查看入住簿',()=>this.hotelRegister())+
            this.btn('回到前台',()=>this.app.go(room.fixtures[0]))+
            (spot.level===room.floors.length-1?this.btn('上阳台',()=>this.app.go(room.floors[spot.level].fixtures.find(o=>o.steps===1))):''))}
      })
      return
    }
    if(spot.kind==='kitchen'||spot.kind==='table'){
      this.at(spot,()=>{
        const cooks=this.life.townsfolk.filter(p=>p.home===id&&p.stage&&p.stage!=='empty')
        const note=spot.kind==='kitchen'?'水槽旁是备菜的木案，铜锅搁在黑石灶上。':'菜做好了，就端到这张小桌上。'
        return {title:spot.name,detail:b.name+' · 一楼',html:para(note)+cooks.map(p=>
          this.personRow(p,p.path.length?'正在赶往'+p.to.name:p.task,'查看',()=>this.profile(p))).join('')}
      })
      return
    }
    if(id==='farmstead'&&spot.piece){
      const {index}=spot.piece
      if(spot.kind==='tv')return television(this,index)
      if(spot.kind==='bed')return this.app.farm.sleep()
      if(spot.kind==='meal')return this.service(b,spot)
      this.app.house.open(index)
      return
    }
    if(spot.level){
      const label=b.name+' · '+(spot.level+1)+' 层'
      if(spot.kind==='bed'){
        const rest=n=>{this.life.time(n);this.close();this.app.toast('醒来时是 '+clock(this.s.minutes))}
        this.at(spot,()=>({title:Math.abs(room.local(spot).x)>4?'窗边的床':'卧床',detail:label,html:para('枕边留着一盏小灯。想睡多久？')+
          actions(this.btn('小睡半小时',()=>rest(30),'',false,'rest')+this.btn('睡到早上七点',()=>rest(mod(420-this.s.minutes,1440)||1440),'strong',false,'rest'))}))
      }else{
        const game=games.find(g=>g.id===venues[id])
        this.at(spot,()=>({title:'窗边札记',detail:label,html:para(room.story)+
          actions(this.btn('翻日记',()=>this.log())+(game?this.btn(id==='inn'?'上屋顶':'去'+game.name,()=>this.challenge(game),'strong'):this.btn('看看街坊的心愿',()=>this.jobs())))}))
      }
      return
    }
    if(id==='cloth'&&!room.occupied){
      if(spot.i===1)return openBoutique(this)
      if(spot.i===0)return openBoutique(this)
    }
    if(spot.i===3){this.app.exitRoom();return}
    if(spot.i===0||b.menu&&spot.i===1){this.service(b,spot);return}
    const game=games.find(g=>g.id===venues[id])
    if(id==='inn'&&spot.i===2){this.challenge(game);return}
    this.at(spot,()=>{
      const side=spot.i===1
      const act=side?this.btn('去'+room.fixtures[0].name,()=>this.app.go(room.fixtures[0]),'strong')+
          this.btn('歇一会儿',()=>{this.life.time(30);this.close();this.app.toast('歇到了 '+clock(this.s.minutes))},'',false,'rest'):
        (game?this.go(game,'去'+game.name):this.btn('看看街坊的心愿',()=>this.jobs()))
      return {title:spot.name,detail:b.name,html:para(side?room.story:b.desc)+actions(act+(id==='cafe'?this.btn('坐下喝咖啡',()=>this.app.slow.start('coffee'),'',false,'drink'):''))}
    })
  }
  gathering(o){
    const {life}=this,e=o.event
    this.at(o,()=>{
      this.groupState=this.outingLabel(o)
      const guests=life.guests(o),travelling=guests.some(p=>p.path.length)
      const storm=shelter(climate(this.s))
      let a=this.btn(life.today(o.id)?'今天参加过了':e.join,()=>{
        if(life.today(o.id)||shelter(climate(this.s)))return
        const friends=life.guests(o).filter(p=>!p.path.length)
        if(!friends.length)return
        life.once(o.id)
        for(const p of friends){life.bond(p,1);remember(life,p,'party')}
        const names=friends.map(p=>p.name).join('和')
        life.record('在'+o.name+'和'+names+e.activity+'。')
        life.s.playing={id:o.id,until:life.s.minutes+35}
        this.app.save();this.close()
        this.app.beep(784,.15);this.app.toast(e.ending+'　好感 +1')
      },'strong',storm||life.today(o.id)||travelling||!guests.length,'greet')
      if(!storm&&!guests.length&&life.canInvite()&&!life.today(o.id)){
        a=this.btn('约两位街坊来',()=>{
          const pair=life.invitePair(o)
          this.close();this.app.toast(pair.map(p=>p.name).join('和')+'正往这边走。')
        },'strong',false,'invite')
      }
      const note=storm?'等雨雪停了再聚吧。':!guests.length&&!life.canInvite()?'晴天早上七点半到晚上九点，可以约街坊来。灯会当晚去广场碰头。':this.groupState
      return {title:o.name,detail:e.activity,html:para(e.story)+meta(note)+actions(a+this.btn('看其他聚会',()=>this.parks()))}
    })
  }
  garden(o){
    const {life,s}=this
    const finish=msg=>{life.record(msg);this.close();this.app.toast(msg)}
    this.at(o,()=>{
      let description,choice
      if(o.kind==='koi'){
        description='把鱼食撒在浅水边，找找看，哪条锦鲤背上有一道金线？'
        choice=this.btn(life.today(o.id)?'今天喂过啦':'撒一把鱼食',()=>{
          if(!life.once(o.id))return
          s.koiUntil=s.minutes+50
          finish('鱼群游向岸边，水面漾起一圈圈细纹。')
        },'strong',life.today(o.id),'feedFish')
      }else if(o.kind==='duck'){
        description='木盒里有一小勺燕麦。水草动了，瞧见那只绿脑袋了吗？'
        choice=this.btn(life.today(o.id)?'今天喂过啦':'撒一勺燕麦',()=>{
          if(!life.once(o.id))return
          s.ducksUntil=s.minutes+55
          finish('绿头鸭带着两只小鸭游过来了。')
        },'strong',life.today(o.id),'feedFish')
      }else if(o.kind==='kite'){
        const storm=shelter(climate(s)),flying=s.kiteUntil>s.minutes&&!storm
        description=storm?'风筝收在架子里，等天放晴再来吧。':'风筝线系在木架上。放出去，红尾巴能飘过树梢。'
        choice=this.btn(flying?'收线':'放风筝',()=>{
          s.kiteUntil=flying?0:s.minutes+120
          finish(flying?'风筝收好了。':'风筝升起来了，往树梢上看！')
        },'strong',storm,'kite')
      }else{
        description='格子布上摆着苹果和一壶热茶。坐坐吧，看看谁会路过。'
        choice=this.btn('野餐半小时',()=>{life.time(30);finish('喝完一杯茶，半小时就过去了。')},'strong',false,'eat')+
          this.go(games[0],'去掷球')
      }
      return {title:o.name,badge:placeArt(o),html:para(description)+actions(choice)}
    })
  }
  object(o){
    const {life,s}=this
    this.push(()=>{
      let description='',a=''
      const nearGame=()=>{
        const g=playSites.get(o)
        description=g.help
        a+=this.btn('玩'+g.name,()=>this.challenge(g),'strong')
      }
      const harvest=(key,label,n=1)=>{
        description='每天可以来取一次。'
        a+=this.once(o.id,label,()=>{life.add(key,n);return '收下'+title(key)+' × '+n+'。'},{key:'gather',motion:o.kind==='apple'?'pluck':o.kind==='rack'?'boards':'pick'})
      }
      switch(o.kind){
        case 'shells':
          harvest('shell','拾贝壳',2)
          description='潮水退去，碎珊瑚旁边露出两枚白贝壳。'
          a+=this.go(byId.boat,'去船坞');break
        case 'castle':
          description='有人留下半桶湿沙，城堡还缺一个塔尖。'
          a+=this.once(o.id,'堆一座塔楼',()=>{life.time(12);life.add('shell');return '你在塔尖插了小旗，还从沙里翻出一枚贝壳。'},{key:'make',motion:'sand'})
          break
        case 'parasol':
          description='遮阳伞下有两把空椅子，正好能看清海上的浮标。'
          a+=this.btn('躺着看云',()=>this.app.slow.start('nap'),'',false,'rest')+this.btn('听一会儿浪声',()=>{life.time(25);this.close();this.app.toast('海风吹过来，伞布轻轻响了两声。')},'',false,'rest')+this.go(games[5],'去打沙滩板球')
          break
        case 'apple':harvest('apple','摘苹果',2);nearGame();break
        case 'rack':harvest('wood','拾边角料',2);break
        case 'wild':harvest('flower','采花');break
        case 'herb':harvest('herb','采薄荷');break
        case 'bin':
          description='看看有没有能再用的木板。'
          a+=this.once(o.id,'分拣回收物',()=>{life.add('wood');s.wallet+=2;return '挑出一份木料，领了 2 枚铜币。'},'sort');break
        case 'well':case 'pump':
          description='井水清凉，可以浇地，也能泡茶。'
          a+=this.deal('装两壶水',{},{water:2},0,'fill');break
        case 'hydrant':
          description='检查消防栓的水压，顺便给菜地接上水管。'
          a+=this.once(o.id,'检查水压',()=>{for(const crop of Object.values(s.plots))crop.watered??=s.minutes;s.wallet+=3;return '水压正常，三块菜圃都浇过了。巡检收入 3 枚铜币。'},'all');break
        case 'box':
          description='挑一位街坊寄张明信片。每个邮筒每天收一次信。'
          a+=this.btn('寄照片',()=>this.app.slow.album())+this.btn('选收件人',()=>this.send(o),'strong',life.today(o.id))+this.go(byId.post,'去买明信片');break
        case 'board':description='告示栏上钉着街坊们的字条。';a+=this.btn('街坊的心愿',()=>this.jobs(),'strong')+this.btn('查看天气',()=>this.weather())+this.btn('比赛场地',()=>this.games());break
        case 'spring':
          description=s.festival?'沿河的灯笼都扎好了，傍晚来看看吧。':'水底亮闪闪的，躺着一层许愿币。'
          a+=this.once(o.id,'许个愿',()=>{life.add('shell');return '喷泉边有一枚带着水珠的贝壳。'})+this.btn('看看大家的心愿',()=>this.jobs())+this.btn('等到黄昏',()=>{life.time(mod(1130-s.minutes,1440));this.close()});break
        case 'bench':
          description='现在是 '+clock(s.minutes)+'。坐下歇一会儿？'
          a+=this.btn('在长椅上坐坐',()=>this.app.slow.start('sit',null,o),'strong',false,'rest')+this.btn('约人来坐',()=>this.app.slow.choose('sit',o))
          a+=[30,90,180].map(t=>this.btn('休息 '+t+' 分钟',()=>{life.time(t);this.close();this.app.toast('休息到了 '+clock(s.minutes))},'',false,'rest')).join('');break
        case 'lamp':
          description='天黑后会自动亮起。也可以单独控制这盏灯。'
          a+=this.btn('点亮',()=>{s.lamps[o.id]=true;this.close()},'',false,'lamp')+this.btn('熄灯',()=>{s.lamps[o.id]=false;this.close()},'',false,'lamp')+this.btn('自动',()=>{delete s.lamps[o.id];this.close()},'',false,'lamp');break
        case 'plot':{
          const crop=s.plots[o.id]
          if(!crop){
            description='播下一份麦种，浇水后等 90 分钟就能收麦子。'
            a+=this.btn('播种 · 麦种 × 1',()=>{
              if(!life.change({seed:1},{})){this.item('seed');return}
              life.time(5);s.plots[o.id]={watered:null};this.done('麦种已经埋进土里。')
            },'',false,'plant')+this.go(byId.shop,'买种子')
          }else if(crop.watered==null){
            description='刚播的种子得喝点水，下雨也管用。'
            a+=this.btn('浇水 · 清水 × 1',()=>{
              if(!life.change({water:1},{})){this.item('water');return}
              life.time(5);crop.watered=s.minutes;this.done('水渗进了泥土。')
            },'',false,'water')+this.go(objects.find(b=>b.kind==='well'))
          }else{
            const remain=Math.ceil(crop.watered+90-s.minutes)
            description=remain>0?'再等 '+remain+' 分钟，麦子就熟了。':'麦穗都垂下来了。'
            a+=remain>0?this.btn('等到成熟',()=>{life.time(remain);this.show()}):this.btn('收割',()=>{delete s.plots[o.id];life.time(5);life.add('wheat',3);this.done('收下了 3 份小麦。')},'strong',false,'harvest')
          }
          break
        }
        case 'cat':
          description=o.nap?o.name+'把鼻尖藏进尾巴里，睡得正香。':o.calico?
            '元宝翻了个身，露出圆滚滚的白肚皮。':'福宝轻巧地绕了你一圈，用银灰色的尾巴尖扫过你的脚踝。'
          a+=this.once(o.id,'挠挠下巴',()=>{life.add('flower');return o.name+'钻进花丛，叼着一枝花跑回来。'},'pet')
          a+=this.deal('喂一条鱼',{fish:1},{shell:2},0,'feedFish');break
        case 'pier':a+=this.btn('坐下垂钓',()=>this.app.slow.start('fish'),'',false,'fish')+this.btn('打水漂',()=>this.app.slow.start('skip'),'',false,'skip');nearGame();break
        case 'bell':nearGame();break
        case 'ferry':nearGame();a+=this.travel(o,ferry);break
        case 'stop':description='小巴免费搭乘，路上大约 20 分钟。';a+=this.travel(o,stops);break
        case 'stall':description='早市还在，挑点今天用得上的。';a+=this.shop(o.fruit?['apple','turnip','tomato','seed','wheat']:['fish','shell']);break
      }
      return {actionTarget:o,title:o.breed?o.name+' · '+o.breed:o.name,badge:placeArt(o),html:para(description)+actions(a)}
    })
  }
  send(o){
    this.push(()=>({title:'寄一张明信片',badge:'paper',html:meta('送达后好感 +2')+grid(this.life.people.map(p=>this.personRow(p,p.job,'寄出',()=>{
      if(!this.s.bag.paper){this.item('paper');return}
      if(!this.life.once(o.id))return
      remember(this.life,p,'mail');this.life.add('paper',-1);this.life.bond(p,2);this.stack.pop();this.done('明信片寄给了'+p.name+'。')
    },'note')).join(''))}))
  }
}
