import {tailor} from './pack-tailor.js'
import {bands,garments,tryOn,wear,inBoutique} from './boutique.js'
import {wardrobe,dyes} from './player.js'
import {garmentIcon,swatch} from './garment-art.js'
import {fittingMirror,playerBadge} from './hero-view.js'
import {icon} from './sprites.js'

const groups={coat:'衣服',hat:'帽饰与眼镜',shoes:'鞋履'}
const names=wardrobe.color.slice(1)
const tabs=(key,labels)=>Object.entries(labels).map(([id,text])=>'<button data-'+key+'="'+id+'">'+text+'</button>').join('')
const filters=bands.map((label,i)=>{
  if(!i)return '全部价位'
  const prices=garments.filter(g=>g.band===i).map(g=>g.price)
  return label+' · '+Math.min(...prices)+'–'+Math.max(...prices)+' 币'
})
const palette=names.map((name,i)=>'<option value="'+i+'">'+name+'</option>').join('')
const rack=garments.filter(g=>g.price).sort((a,b)=>a.price-b.price)

export function openBoutique(ui,closet=false,view={turn:0}){
  const {life,s,app}=ui
  const shopping=!closet&&inBoutique(life)
  closet=!shopping
  const owned=g=>Object.hasOwn(s.closet,g.key)
  let group='coat',band=0,chosen,color
  const header=shopping?'<div class="setting-tabs">'+tabs('mode',{buy:'试衣间',own:'我的衣橱'})+
    '</div><span class="shop-cash">'+icon('coin')+'<b></b></span>':'已拥有 '+garments.filter(g=>!g.remove&&owned(g)).length+' 件衣物'
  const html='<div class="boutique-head">'+header+(shopping?ui.btn('改背包',()=>tailor(ui),'alter-kit'):'')+'</div>'+
    '<div class="boutique-floor"><div class="boutique-mirror">'+
      '<div class="fitting-label"><small></small><strong></strong><label><i></i>衣色<select aria-label="衣色">'+palette+'</select></label></div></div>'+
    '<div class="boutique-shelf"><div class="rack-tools"><div>'+tabs('rail',groups)+'</div>'+
      '<select aria-label="价格档次">'+filters.map((v,i)=>'<option value="'+i+'">'+v+'</option>').join('')+'</select></div>'+
      '<div class="rack-list"></div></div></div>'+
    '<div class="shop-checkout"><span role="status"></span><button class="purchase"></button></div>'
  function ready(root){
    const find=q=>root.querySelector(q),show=fittingMirror(root,view,app)
    const list=find('.rack-list'),filter=find('.rack-tools select'),dye=find('.fitting-label select')
    const button=find('.purchase'),message=find('[role=status]')
    const dyeFor=g=>g.slot==='coat'?s.closet[g.key]??g.color:s.player.outfit.color
    const wearing=g=>s.player.outfit[g.slot]===g.index
    const current=g=>g.remove?'未佩戴':'已穿戴'
    const pressed=(key,value)=>{
      for(const el of root.querySelectorAll('[data-'+key+']'))el.setAttribute('aria-pressed',String(el.dataset[key]===value))
    }
    function preview(note=''){
      const active=chosen&&wearing(chosen)&&(chosen.slot!=='coat'||s.player.outfit.color===color)
      const price=chosen&&!owned(chosen)?chosen.price:0
      const missing=price-s.wallet
      pressed('product',chosen?.key)
      if(shopping)find('.shop-cash b').textContent=s.wallet+' 铜币'
      find('.fitting-label small').textContent=chosen?(chosen.band?bands[chosen.band]+' · ':'')+
        (active?current(chosen):owned(chosen)?'已拥有':'试穿中'):'当前穿搭'
      find('.fitting-label strong').textContent=chosen?.name||'暂无款式'
      find('.fitting-label label').hidden=chosen?.slot!=='coat'
      if(chosen?.slot==='coat'){
        dye.value=String(color)
        find('.fitting-label i').style.background=swatch(dyes[color])
        list.querySelector('[aria-pressed=true] .garment').outerHTML=garmentIcon(chosen,color)
      }
      show(chosen?tryOn(s.player,chosen,color):s.player)
      message.textContent=note||(!chosen?'换一档价位看看。':missing>0?'还差 '+missing+' 枚铜币':price?'买完还剩 '+(s.wallet-price)+' 枚铜币':
        active?(chosen.remove?'已取下。':'已穿在身上。'):'衣橱里的衣物可以随时换穿。')
      button.disabled=!chosen||active||missing>0
      button.textContent=!chosen?'选款式':active?current(chosen):price?'买下并穿戴 · '+price+' 币':
        chosen.remove?chosen.name:chosen.slot==='coat'?'换上这件':'立即穿戴'
    }
    function stock(keep=false,note=''){
      const choices=(closet?garments.filter(owned):rack).filter(g=>g.group===group&&(closet||!band||band===g.band))
      const top=keep?list.scrollTop:0
      if(!keep||!choices.includes(chosen))chosen=choices.find(g=>closet?wearing(g):!owned(g))||choices[0]
      color=chosen&&dyeFor(chosen)
      pressed('mode',closet?'own':'buy');pressed('rail',group)
      filter.hidden=closet
      filter.value=String(band)
      list.innerHTML=choices.map(g=>'<button data-product="'+g.key+'">'+garmentIcon(g,dyeFor(g))+
        '<span>'+g.name+'</span><small class="quality-'+g.band+'">'+(wearing(g)?current(g):owned(g)?(g.remove?'取下':'已拥有'):
          bands[g.band]+' · '+g.price+' 币')+'</small></button>').join('')||'<div class="rack-empty">这档暂时没有新款。</div>'
      list.scrollTop=top
      preview(note)
    }
    for(const el of root.querySelectorAll('[data-mode]'))el.onclick=()=>{closet=el.dataset.mode==='own';band=0;stock()}
    for(const el of root.querySelectorAll('[data-rail]'))el.onclick=()=>{group=el.dataset.rail;stock()}
    filter.onchange=()=>{band=+filter.value;stock()}
    list.onclick=e=>{
      const target=e.target.closest('[data-product]')
      if(!target)return
      if(chosen?.key===target.dataset.product)return
      if(chosen?.slot==='coat')list.querySelector('[aria-pressed=true] .garment').outerHTML=garmentIcon(chosen,dyeFor(chosen))
      chosen=garments.find(g=>g.key===target.dataset.product)
      color=dyeFor(chosen)
      preview()
    }
    dye.onchange=()=>{color=+dye.value;preview()}
    button.onclick=()=>app.perform('dress',()=>{
      const cost=wear(life,chosen.key,color)
      if(cost===undefined){preview();return}
      playerBadge(life.hero)
      const stored=app.save()
      app.refresh();app.render();app.beep(820)
      stock(true,stored?(cost?'已买下'+chosen.name+'，花了 '+cost+' 币。':'穿搭已更新。'):'本次穿搭仅在当前页面保留。')
    })
    stock()
  }
  ui.push(()=>({title:shopping?life.room.house.name+' · '+life.keepers.get('cloth').name:'我的衣橱',kind:'boutique hero-sheet',badge:'shirt',html,ready}))
}
