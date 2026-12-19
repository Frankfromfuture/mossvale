import {byId,rooms,roomAt} from './world.js'
import {clock} from './life.js'
import {farmDay} from './farm.js'
import {payKey,roomPrice,cupPrice,dayWage,eligible,ledger,atCafe,working,waiting,shiftOpen,serve} from './river-inn.js'
import {icon} from './sprites.js'
import {actions,meta,head} from './panels.js'

function hire(ui){
  const {life,s}=ui
  ui.push(()=>({
    title:'雇佣店员',kind:'residents',badge:'people',
    html:meta('每天 9:00–12:00、14:00–18:00 到店冲咖啡。每天首次到岗领 '+dayWage+' 枚铜币，其他时间照常生活。')+
      '<div class="grid">'+life.people.filter(eligible).map(p=>ui.personRow(p,p.job,'雇佣',()=>{
        if(!s.speed)return ui.show('恢复播放后再雇佣。')
        if(s.wallet<dayWage&&!life.today(payKey(p)))return ui.show('雇佣前先备好 '+dayWage+' 枚铜币的日薪。')
        s.riverInn.worker=p.id
        life.record('河畔民宿 · 雇佣了'+p.name+'。')
        life.routeNPCs()
        ui.app.save();ui.back()
      })).join('')+'</div>'
  }))
}

export function openInn(ui){
  const {s,life,app}=ui,room=rooms[byId.home.i]
  ui.push(()=>{
    const b=ledger(s),net=b.nights*roomPrice+b.cups*cupPrice-b.wages
    const staff=life.people.find(p=>p.id===b.worker)
    const guest=life.visitors.find(p=>p.home==='home')
    const bar=atCafe(life.hero),queue=life.visitors.filter(waiting)
    const status=staff?(!eligible(staff)?'无法排班':working(life,staff)?'在岗':!shiftOpen(s)?'休班':
      s.wallet<dayWage&&!life.today(payKey(staff))?'日薪不足':'待到岗'):''
    const pay=staff?ui.btn('结束雇佣',()=>{
      b.worker=null
      life.record('河畔民宿 · '+staff.name+' 结束了店里的工作。')
      life.routeNPCs()
      ui.app.save();ui.show()
    },'',!s.speed):ui.btn('雇佣村民',()=>hire(ui),'strong')
    const orders=queue.map(p=>ui.btn('给'+p.name+'冲咖啡',()=>{
      if(s.speed&&atCafe(life.hero)&&serve(life,p)){
        ui.app.save();ui.app.refresh();ui.show(p.name+' 接过咖啡，付了 '+cupPrice+' 枚铜币。')
      }
    },'strong',!s.speed,'coffee')).join('')
    const roomInfo=guest?guest.name+' · '+(guest.bed?'已入睡':roomAt(guest)===room&&guest.level?'在房间':'已订房')+
      ' · 第 '+(Math.floor(guest.departure/1440)+1)+' 天 '+clock(guest.departure)+' 离镇':'空房 · 下一位订房的游客会自动入住'
    return {title:'河畔民宿',kind:'river-desk',badge:'house',html:
      '<div class="inn-book">'+[['今日咖啡',b.cups+' 杯'],['入住',b.nights+' 晚'],['日薪',b.wages+' 币'],['今日净收',net+' 币']].map(([k,v])=>
        '<div><small>'+k+'</small><b>'+v+'</b></div>').join('')+'</div>'+
      meta('第 '+farmDay(s)+' 天　累计净收入 '+b.balance+' 币　'+icon('coin')+' 钱包 '+s.wallet+' 币')+
      actions(ui.go(life.keepers.get('home'),'找'+life.keepers.get('home').name)) +
      head('一楼 · 河畔咖啡馆')+meta('每杯 '+cupPrice+' 币　'+(queue.length?queue.map(p=>p.name).join('、')+' 正在等咖啡':'目前没有待做的咖啡'))+
      actions((bar?orders+ui.btn('坐下喝咖啡',()=>app.slow.start('coffee'),'',false,'drink'):ui.btn('去咖啡馆',()=>app.go(byId.home),'strong'))+
        ui.btn('布置咖啡馆',()=>app.slow.decorate())+ui.btn('请朋友做客',()=>app.slow.choose('home')))+
      head('店员 · '+(staff?staff.name+'　'+status:'自己照看'))+
      meta('9:00–12:00、14:00–18:00　每天 '+dayWage+' 币。店员在岗时会自动接单。')+
      actions(pay)+
      head('二楼 · 河景客房')+meta(roomInfo)+meta('每晚 '+roomPrice+' 币，客人上床休息后收取房费。')+
      actions((guest?ui.btn('查看住客',()=>ui.profile(guest)):'')+
        (life.room===room&&life.hero.level===1?'':ui.btn('去客房',()=>app.go(room.floors[1].fixtures[0])))+
        ui.btn('翻日记',()=>ui.log()))+
      (bar?actions(ui.btn('回家做果酱',()=>app.farm.goHome('meal'))):'')
    }
  })
}
