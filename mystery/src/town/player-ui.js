import {validName} from '../../shared/town-special.mjs'
import {face} from './wardrobe.js'
import {playerProfile,traveller,wardrobe} from './player.js'
import {drawActor} from './actors.js'
import {portraitFrame,unproject} from './vendor/engine.js'
import {icon} from './sprites.js'
import {capacity,level,projects,products,title,activeField,harvestable,dateOf,farmDay} from './farm.js'

export function playerBadge(hero){
  document.getElementById('my-face').innerHTML=face(hero)
}
const count=lines=>lines.reduce((sum,n)=>sum+n,0)
const measure=(key,label,value)=>'<div>'+icon(key)+'<span>'+label+'<b>'+value+'</b></span></div>'
function statement(s){
  const f=s.farm,plots=f.soil.filter((_,i)=>activeField(f,i)),planted=plots.filter(b=>b.key)
  const due=count(Object.values(f.shipping).map(r=>r.amount))
  const total=count(Object.values(f.album))
  const owned=Object.keys(projects).filter(k=>f.built[k])
  const goods=Object.entries(products).filter(([id])=>f.built[id]).map(([id,k])=>{
    const animal=f.care[id]
    return measure(k,projects[id][0]+(animal?(animal.fed?' · 已喂':' · 待喂'):''),title(k)+' × '+(f.stock[id]||0))
  }).join('')
  const skills=[['farm','耕作','wheat'],['mine','采矿','ore'],['forest','采集','morel'],['care','畜养','egg']]
    .map(([id,label,k])=>{
      const n=level(f.xp[id])
      return '<div>'+icon(k)+label+'<strong>'+n+' 级</strong><meter min="0" max="5" value="'+n+'"></meter></div>'
    }).join('')
  return '<div class="my-totals">'+measure('coin','随身铜币',s.wallet)+measure('ship','明早到账',due)+measure('book','农庄累计收入',f.income)+'</div>'+
    '<h3>露珠农庄</h3><div class="my-holdings">'+
    measure('soil','已种 / 已开垦',planted.length+' / '+plots.length+' 块')+
    measure('wheat','成熟待收',planted.filter(harvestable).length+' 块')+
    measure('house','农舍',(f.house?.levels||1)+' 层')+
    measure('apple','累计收获',total+' 份')+measure('paper','完成订单',f.orders+' 单')+
    measure('prize','参展',f.medals.length+' / 4 季')+goods+'</div>'+
    '<p class="my-projects">'+(owned.length?'已建成或添置　'+owned.map(k=>projects[k][0]).join('、'):'扩建农庄后，这里会列出新设施和农具。')+'</p>'+
    '<h3>生活技能</h3><div class="my-skills">'+skills+'</div>'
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
  let tab='look',turn=0
  const change=next=>{tab=next;ui.show()}
  const save=()=>{
    if(!validName(draft.name)){
      ui.layer.querySelector('[data-name-error]').hidden=false
      ui.layer.querySelector('#my-name').focus()
      return
    }
    s.player=playerProfile(draft)
    Object.assign(life.hero,traveller(s.player))
    playerBadge(life.hero)
    ui.close();app.render()
  }
  function fitting(){
    const outfit=keys=>keys.map(k=>field(k,wardrobe[k][0],wardrobe[k].slice(1),draft.outfit[k])).join('')
    return '<div class="my-fitting"><div class="my-preview">'+
      '<div class="my-land"><canvas width="136" height="164" aria-label="人物全身预览"></canvas>'+
      '<button type="button" data-turn="-1" aria-label="向左转">‹</button><button type="button" data-turn="1" aria-label="向右转">›</button></div>'+
      '<div class="my-caption"><span class="my-portrait"></span><span><b id="my-display"></b><small>第 '+year+' 年 · '+season+' '+date+' 日</small></span></div></div>'+
      '<div class="my-editor"><div class="my-id"><label>名字<input id="my-name" maxlength="12" autocomplete="off"></label>'+
      '<div>性别<div class="my-gender">'+['男','女'].map(g=>pressed(g,g,draft.gender,'gender')).join('')+'</div></div>'+
      field('age','年龄',Array.from({length:110},(_,i)=>i+1+' 岁'),draft.age,1)+'</div>'+
      '<div hidden data-name-error role="alert">名字写 1 到 12 个字，可用汉字、字母或数字。</div>'+
      '<h3>外貌</h3><div class="my-selects">'+outfit(['cut','hair','skin','build','mood','beard'])+'</div>'+
      '<h3>服装与配饰</h3><div class="my-selects wear">'+outfit(['coat','color','hat','specs'])+'</div></div></div>'+
      '<div class="my-buttons">'+ui.btn('取消',()=>ui.close())+ui.btn('保存修改',save,'primary')+'</div>'
  }
  function ready(root){
    if(tab!=='look')return
    const name=root.querySelector('#my-name'),canvas=root.querySelector('canvas')
    const paint=portraitFrame(canvas)
    const caption=()=>{root.querySelector('#my-display').textContent=draft.name.trim()||'旅人'}
    const update=()=>{
      const p={...traveller(draft),i:25,step:0,walking:false,yaw:Math.PI/4*(1+turn)}
      root.querySelector('.my-portrait').innerHTML=face(p)
      paint(()=>{
        const {x,y}=unproject(canvas.width/2,143)
        drawActor(p,x,y,0,4.15,0,false,false,0,4.15)
      })
    }
    name.value=draft.name
    name.oninput=()=>{
      draft.name=name.value;caption()
      root.querySelector('[data-name-error]').hidden=true
    }
    for(const el of root.querySelectorAll('[data-attr]'))el.onchange=()=>{
      const k=el.dataset.attr
      if(k==='age')draft.age=+el.value
      else draft.outfit[k]=+el.value
      update()
    }
    const genders=root.querySelectorAll('[data-gender]')
    for(const el of genders)el.onclick=()=>{
      draft.gender=el.dataset.gender
      for(const other of genders)other.setAttribute('aria-pressed',String(el===other))
      update()
    }
    for(const el of root.querySelectorAll('[data-turn]'))el.onclick=()=>{turn=(turn+8+Number(el.dataset.turn))%8;update()}
    caption();update()
  }
  ui.push(()=>({title:'我',kind:'my-profile',badge:'leaf',ready,
    html:'<div class="my-summary"><span>'+icon('coin')+s.wallet+' 铜币</span><span>'+icon('leaf')+'体力 '+s.farm.energy+' / '+capacity(s.farm)+'</span></div>'+
    '<div class="setting-tabs">'+ui.btn('资料与换装',()=>change('look'),tab==='look'?'current':'')+
    ui.btn('农庄资产',()=>change('assets'),tab==='assets'?'current':'')+'</div>'+
    (tab==='look'?fitting():statement(s)+'<div class="my-buttons">'+ui.btn('打开背包',()=>ui.bag())+ui.btn('查看农事簿',()=>app.farm.book(),'primary')+'</div>')
  }))
}
