import {yardGoods,newStock,stockName} from './yard-kit.js'
import {validName} from '../../shared/town-special.mjs'
import {defaultPlayerName,playerProfile,traveller} from './player.js'
import {playerBadge,fittingMirror} from './hero-view.js'
import {byId} from './world.js'
import {openBoutique} from './boutique-ui.js'
import {icon} from './sprites.js'
import {capacity,items,pending,level,projects,products,title,activeField,harvestable,dateOf,farmDay} from './farm.js'

export function purseStrip(s){
  const max=capacity(s.farm),energy=s.farm.energy
  return '<div class="my-summary purse-strip">'+
    '<span>'+icon('coin')+s.wallet+' 铜币</span>'+
    '<span>'+icon('stamina')+'体力 '+energy+' / '+max+'<i aria-hidden="true" style="--level:'+100*energy/max+'%"></i></span></div>'
}

const count=lines=>lines.reduce((sum,n)=>sum+n,0)
const measure=(key,label,value)=>'<div>'+icon(key)+'<span>'+label+'<b>'+value+'</b></span></div>'
function statement(s){
  const f=s.farm,plots=f.soil.filter((_,i)=>activeField(f,i)),planted=plots.filter(b=>b.key)
  const due=pending(f)
  const lots=(ledger,status)=>Object.entries(ledger).map(([k,r])=>'<span>'+status+' · '+
    (Object.hasOwn(items,k)?title(k):'货物')+' × '+Number(r.n)+' · '+Number(r.amount)+' 币</span>').join('')
  const cargo=lots(f.sold,'已售')+lots(f.consignment,'在售')
  const total=count(Object.values(f.album))
  const owned=Object.keys(projects).filter(k=>f.built[k])
  const goods=[...Object.entries(products).filter(([id])=>f.built[id]),
    ...yardGoods(f).map(p=>[p.id,newStock[p.kind].product])].map(([id,k])=>{
    const animal=f.care[id]
    return measure(k,(projects[id]?.[0]||stockName(f.yard[id]))+(animal?(animal.fed?' · 已喂':' · 待喂'):''),title(k)+' × '+(f.stock[id]||0))
  }).join('')
  const skills=[['farm','耕作','wheat'],['mine','采矿','ore'],['forest','采集','morel'],['care','畜养','egg']]
    .map(([id,label,k])=>{
      const n=level(f.xp[id])
      return '<div>'+icon(k)+label+'<strong>'+n+' 级</strong><meter min="0" max="5" value="'+n+'"></meter></div>'
    }).join('')
  return '<h3>经营统计</h3><div class="my-totals">'+measure('coin','随身铜币',s.wallet)+measure('coin','明早到账',due+' 币')+measure('book','农庄累计收入',f.income+' 币')+'</div>'+
    '<div class="my-holdings">'+measure('apple','累计收获',total+' 份')+measure('paper','完成订单',f.orders+' 单')+
    measure('prize','参展',f.medals.length+' / 4 季')+'</div>'+
    (cargo?'<div class="farm-cargo"><b>待结算</b>'+cargo+'</div>':'')+
    '<h3>农场资产</h3><div class="my-holdings">'+
    measure('soil','已种 / 已开垦',planted.length+' / '+plots.length+' 块')+
    measure('wheat','成熟待收',planted.filter(harvestable).length+' 块')+
    measure('house','农舍',(f.house?.levels||1)+' 层')+goods+'</div>'+
    '<p class="my-projects">'+(owned.length?'已完成　'+owned.map(k=>projects[k][0]).join('、'):'还没有添置设施和农具。')+'</p>'+
    '<h3>生活技能</h3><div class="my-skills">'+skills+'</div>'
}
export function farmLedger(ui){
  const {s,app}=ui
  ui.push(()=>{
    const {year,season,date}=dateOf(farmDay(s))
    return {title:'农场账本',badge:'farm',kind:'my-profile farm-ledger',
      html:'<div class="my-summary"><span>露珠农庄 · 第 '+year+' 年 · '+season+' '+date+' 日</span>'+
        '<span>'+icon('stamina')+'体力 '+s.farm.energy+' / '+capacity(s.farm)+'</span></div>'+
        ui.row('后山松林','木材 '+(s.bag.wood||0)+' 份','去伐木',()=>app.farm.forest(),icon('wood'))+
        '<div class="yard-entries">'+ui.btn(icon('farm')+'布置农场',()=>app.yard.open(),'strong')+
        ui.btn(icon('house')+'布置农舍',()=>app.house.open())+'</div>'+statement(s)+'<div class="my-buttons">'+ui.btn('去麦浪寄卖行',()=>app.farm.toCounter())+ui.btn('寄卖与订单',()=>app.farm.book(4))+
        ui.btn('查看农事簿',()=>app.farm.book(),'primary',false,'book')+'</div>'}
  })
}
function field(key,label,choices,selected,offset=0){
  return '<label>'+label+'<select data-attr="'+key+'">'+choices.map((v,i)=>
    '<option value="'+(i+offset)+'"'+(i+offset===selected?' selected':'')+'>'+v+'</option>').join('')+'</select></label>'
}
function pressed(label,value,active,key){
  return '<button type="button" data-'+key+'="'+value+'" aria-pressed="'+(active===value)+'">'+label+'</button>'
}
export function playerScreen(ui){
  const {s,life,app}=ui,draft=playerProfile(s.player)
  const {year,season,date}=dateOf(farmDay(s))
  const view={turn:0}
  let tab='look'
  const change=next=>{tab=next;ui.show()}
  const save=()=>{
    if(!validName(draft.name)){
      ui.layer.querySelector('[data-name-error]').hidden=false
      ui.layer.querySelector('#my-name').focus()
      return
    }
    s.player=playerProfile({...draft,nameSet:true,outfit:s.player.outfit,pack:s.player.pack})
    Object.assign(life.hero,traveller(s.player))
    playerBadge(life.hero)
    ui.close();app.render()
  }
  function fitting(){
    return '<div class="my-fitting">'+
      '<div class="my-caption"><span class="my-portrait"></span><span><b id="my-display"></b><small>第 '+year+' 年 · '+season+' '+date+' 日</small></span></div>'+
      '<div class="my-editor"><div class="my-id"><label>名字<input id="my-name" maxlength="12" autocomplete="off"></label>'+
      '<div>性别<div class="my-gender">'+['男','女'].map(g=>pressed(g,g,draft.gender,'gender')).join('')+'</div></div>'+
      field('age','年龄',Array.from({length:110},(_,i)=>i+1+' 岁'),draft.age,1)+'</div>'+
      '<div hidden data-name-error role="alert">名字写 1 到 12 个字，可用汉字、字母或数字。</div>'+
      '<div class="my-wardrobe">'+ui.btn(icon('shirt')+'我的衣橱',()=>openBoutique(ui,true,view))+
      ui.btn(icon('map')+'去服装店',()=>ui.app.go(byId.cloth))+'</div></div></div>'+
      '<div class="my-buttons">'+ui.btn('取消',()=>ui.close())+ui.btn('保存修改',save,'primary',false,'dress')+'</div>'
  }
  function ready(root){
    draft.outfit=s.player.outfit;draft.pack=s.player.pack
    const show=fittingMirror(root,view,app)
    if(tab!=='look')return show(draft)
    const name=root.querySelector('#my-name')
    const caption=()=>{root.querySelector('#my-display').textContent=draft.name.trim()||defaultPlayerName}
    const update=()=>show(draft)
    name.value=draft.name
    name.oninput=()=>{
      draft.name=name.value;caption()
      root.querySelector('[data-name-error]').hidden=true
    }
    const age=root.querySelector('[data-attr=age]')
    age.onchange=()=>{draft.age=+age.value;update()}
    const genders=root.querySelectorAll('[data-gender]')
    for(const el of genders)el.onclick=()=>{
      draft.gender=el.dataset.gender
      for(const other of genders)other.setAttribute('aria-pressed',String(el===other))
      update()
    }
    caption();update()
  }
  ui.push(()=>({title:'我',kind:'my-profile hero-sheet',badge:'leaf',ready,
    html:purseStrip(s)+
    '<div class="setting-tabs">'+ui.btn(icon('book')+'个人资料',()=>change('look'),tab==='look'?'current':'')+
    ui.btn(icon('farm')+'农庄资产',()=>change('assets'),tab==='assets'?'current':'')+'</div>'+
    (tab==='look'?fitting():statement(s)+'<div class="my-buttons">'+ui.btn('打开背包',()=>ui.bag(),'',false,null)+ui.btn('查看农事簿',()=>app.farm.book(),'primary',false,'book')+'</div>')
  }))
}
