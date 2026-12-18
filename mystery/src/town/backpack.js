import {purseStrip} from './player-ui.js'
import {capacity,crops,items,meal,price,recipes,shippable,title} from './farm.js'
import {icon} from './sprites.js'
import {byId} from './world.js'

const seeds=Object.fromEntries(Object.values(crops).map(c=>[c.seed,c]))
const groups=['全部','常用','种子','收成','餐饮','材料','其他']
const groupArt=['bag','residentStar','seed','apple','bread','wood','toy']
const group=k=>seeds[k]?2:crops[k]||['apple','morel','honey','fish','egg','fleece','flower','herb'].includes(k)?3:
  meal(k)||['tea','jam','mayo'].includes(k)?4:['wood','rock','ore','crystal','bar','hay','cloth','flour','water','compost'].includes(k)?5:6
const uses={
  compost:'拌进未成熟的菜畦，收获时多得一份作物。',hay:'每天给鸡舍和羊棚各备一份。',prize:'可交给小镇共建的夜市项目。',
  crystal:'建玻璃暖房或点亮夜市。',water:'给镇里的菜圃浇水，也能泡薄荷茶。',paper:'可以在相册里选一张照片寄给街坊。',toy:'送给喜欢木船的街坊。',
  cloth:'可交给小镇共建的夜市项目。',bar:'用来打造铜镐、长嘴壶或引泉水车。',flower:'建蜂箱要用两朵鲜花。'
}
function notes(k){
  const c=seeds[k],make=Object.entries(recipes).filter(([,r])=>r[0][k]).map(([id])=>title(id))
  const lines=[items[k][2]]
  if(c)lines.push(c.season+'播种，浇水 '+c.days+' 晚成熟'+(c.again?'，之后每 '+c.again+' 晚再收一次':'')+'。')
  if(uses[k])lines.push(uses[k])
  if(make.length)lines.push('可做'+make.join('、'))
  if(meal(k))lines.push('每份恢复 '+meal(k)+' 点体力')
  return lines.map(t=>'<p>'+t+'</p>').join('')
}
const action=(id,label,cls='',disabled=false)=>'<button type="button" data-pack="'+id+'" class="'+cls+'"'+(disabled?' disabled':'')+'>'+label+'</button>'
export function openBag(ui){
  const {s,app}=ui,stars=new Set(Array.isArray(s.starredItems)?s.starredItems.filter(k=>Object.hasOwn(items,k)):[])
  let category=0,order=0,query='',selected='',amount=1,scroll=0
  function screen(){
    const stock=Object.keys(s.bag).filter(k=>Object.hasOwn(items,k)&&s.bag[k]>0)
    const total=stock.reduce((sum,k)=>sum+s.bag[k],0)
    const value=stock.reduce((sum,k)=>sum+(shippable(k)?s.bag[k]*price(s,k):0),0)
    const html=purseStrip(s)+
      '<div class="pack-tools"><input type="search" placeholder="找物品" aria-label="搜索物品" autocomplete="off">'+
      '<select aria-label="背包排序"><option>分类排列</option><option>数量优先</option><option>货值优先</option><option>名称排序</option></select></div>'+
      '<div class="pack-tabs" role="group" aria-label="物品分类">'+groups.map((name,i)=>'<button data-group="'+i+'">'+icon(groupArt[i])+name+'</button>').join('')+'</div>'+
      '<div class="pack-layout"><div class="pack-list" aria-label="随身物品"></div><div class="pack-details"></div></div>'+
      '<div class="pack-count"><span>'+stock.length+' 种 · '+total+' 件</span><span>可出货物共 '+value+' 铜币</span></div>'+
      '<div class="pack-links">'+ui.btn('野餐篮',()=>app.farm.snack())+ui.btn('出货车',()=>app.farm.book(4))+
      ui.go(byId.shop,'杂货店')+ui.btn('足迹',()=>ui.log())+'</div>'
    function ready(root){
      const find=q=>root.querySelector(q),list=find('.pack-list'),details=find('.pack-details')
      const search=find('.pack-tools input'),sort=find('.pack-tools select')
      const tabs=root.querySelectorAll('[data-group]')
      const worth=k=>shippable(k)?price(s,k)*s.bag[k]:0
      const compare=[(a,b)=>group(a)-group(b),(a,b)=>s.bag[b]-s.bag[a],(a,b)=>worth(b)-worth(a),(a,b)=>title(a).localeCompare(title(b),'zh-CN')]
      function describe(){
        const k=selected,n=s.bag[k]
        if(!k){
          details.innerHTML='<div class="pack-empty">'+icon('bag')+(query?'没有找到这件物品。':category===1?'选中物品后点星号，常用的东西就会放在这里。':category?'这个分类里还没有物品。':'背包空了，去河边采些花吧。')+'</div>'
          return
        }
        amount=Math.max(1,Math.min(amount,n))
        const star=stars.has(k),canShip=shippable(k),v=canShip?price(s,k):0
        const eat=meal(k),full=s.farm.energy>=capacity(s.farm)
        details.innerHTML='<div class="pack-item"><div class="item-seal">'+icon(k)+'</div><span><b>'+title(k)+' × '+n+'</b><small>'+
          (canShip?'出货 '+v+' 币 / 件':'杂货店 '+Math.max(1,items[k][1]-1)+' 币 / 件')+'</small></span>'+
          '<button data-pack="star" aria-label="'+(star?'取消常用':'标为常用')+'" aria-pressed="'+star+'">'+(star?'★':'☆')+'</button></div>'+
          '<div class="pack-info"><b>'+icon(groupArt[group(k)])+groups[group(k)]+'</b>'+notes(k)+'</div>'+
          (canShip?'<div class="pack-quantity">'+action('less','−','',amount===1)+'<output>'+amount+'</output>'+action('more','+','',amount===n)+action('all','全部','',amount===n)+'</div>'+
            action('ship','装车 '+amount+' 件 · 明早收 '+v*amount+' 币','pack-action primary'):'')+
          '<div class="pack-use">'+(eat?action('eat',full?'体力已满':'吃一份','pack-action',full):'')+
          (seeds[k]?action('field','去田里','pack-action'):'')+action('source','查看来源','pack-action')+'</div>'
      }
      function update(reset=false){
        for(const tab of tabs)tab.setAttribute('aria-pressed',String(+tab.dataset.group===category))
        const visible=stock.filter(k=>(!category||(category===1?stars.has(k):group(k)===category))&&title(k).includes(query.trim())).sort(compare[order])
        if(!visible.includes(selected)){selected=visible[0]||'';amount=1}
        list.innerHTML=visible.map(k=>'<button class="pack-slot" data-item="'+k+'" aria-pressed="'+(selected===k)+'">'+
          icon(k)+'<span>'+title(k)+'</span><b>×'+s.bag[k]+'</b>'+(stars.has(k)?'<i>★</i>':'')+'</button>').join('')+
          '<span class="pack-blank" aria-hidden="true"></span>'.repeat(Math.max(0,12-visible.length))
        list.scrollTop=reset?0:scroll
        describe()
      }
      list.onscroll=()=>{scroll=list.scrollTop}
      list.onclick=e=>{
        const target=e.target.closest('[data-item]')
        if(!target)return
        selected=target.dataset.item;amount=1
        for(const el of list.querySelectorAll('button'))el.setAttribute('aria-pressed',String(el===target))
        describe()
      }
      const use=(id,k,keyboard)=>{
        if(id==='star'){
          if(stars.has(k))stars.delete(k);else stars.add(k)
          s.starredItems=[...stars];app.save();update()
        }else if(id==='ship'){
          const n=amount;amount=1
          app.farm.run(()=>app.farm.game.ship(k,n))
        }else if(id==='eat')app.farm.run(()=>app.farm.game.eat(k))
        else if(id==='source')ui.item(k)
        else if(id==='field')app.farm.book()
        else{amount=id==='all'?s.bag[k]:amount+(id==='more'?1:-1);describe()}
        if(keyboard)find('[data-pack="'+id+'"]:enabled')?.focus({preventScroll:true})
      }
      const motions={ship:'ship',eat:'eat'}
      details.onclick=e=>{
        const id=e.target.closest('[data-pack]')?.dataset.pack,k=selected
        if(!id||!k)return
        app.perform(motions[id],()=>use(id,k,e.detail===0))
      }
      for(const el of tabs)el.onclick=()=>{
        category=+el.dataset.group;selected='';query=search.value='';update(true)
      }
      search.value=query;sort.selectedIndex=order
      search.oninput=()=>{query=search.value;selected='';update(true)}
      sort.onchange=()=>{order=sort.selectedIndex;selected='';update(true)}
      update()
    }
    return {title:'背包',badge:'bag',kind:'inventory',html,ready}
  }
  ui.push(screen)
}
