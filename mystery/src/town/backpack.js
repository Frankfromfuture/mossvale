import {capacity,crops,items,meal,price,recipes,shippable,title,consignable} from './farm.js'
import {icon} from './sprites.js'
import {byId,objects} from './world.js'
import {site} from './highland.js'
import {openBoutique} from './boutique-ui.js'
import {inBoutique} from './boutique.js'
import {ranks,slots,stackKeys,tools,charms,fabrics} from './pack-kit.js'
import {packColor,tailor} from './pack-tailor.js'
import {gearArt,objectArt} from './pack-art.js'
import {packActions,seeds,nearestBed} from './pack-actions.js'
import {bindCarry} from './pack-drag.js'

const groups=['全部','常用','种子','收成','餐饮','材料','其他']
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
const button=(id,label,cls='',disabled=false)=>'<button type="button" data-pack="'+id+'" class="'+cls+'"'+(disabled?' disabled':'')+'>'+label+'</button>'
const brass='<i class="brass-pin"></i>'
const clasp='<i class="latch"><i></i></i>'
const toolKeys=Object.keys(tools)
const esc=t=>String(t).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;')
const slotName=(k,n)=>title(k)+' × '+n
const carry=(k,art,name)=>'<button type="button" data-carry="'+k+'" data-tool="'+k+'" aria-label="'+name+'" title="'+name+'">'+art+'</button>'
function shell(s){
  const kit=s.player.pack
  const tab=(i,k)=>'<button type="button" class="gusset" data-group="'+i+'" aria-label="'+groups[i]+'">'+
    '<span>'+gearArt(k)+'</span><small>'+groups[i]+'</small></button>'
  return '<div class="satchel fabric-'+kit.fabric+'" style="--canvas:'+packColor(kit)+'">'+
    '<div class="haul-loop"></div><div class="satchel-top">'+clasp+
      '<div class="emboss"><b>'+ranks[kit.rank]+'</b><span class="load-count"></span></div>'+clasp+'</div>'+
    '<div class="inner-flap">'+button('purse',gearArt('coin')+'<b>'+s.wallet+'</b>','cash-pocket')+
      '<span class="leaf-meter">'+icon('leaf')+s.farm.energy+' / '+capacity(s.farm)+'</span>'+
      ['key','letter','map','lens'].map((k,i)=>'<button data-pack="'+k+'" title="'+['农舍钥匙','信件','地图','搜索与整理'][i]+
        '" aria-label="'+['农舍钥匙','信件','地图','搜索与整理'][i]+'">'+gearArt(k)+(k==='letter'&&s.note?'<i></i>':'')+'</button>').join('')+'</div>'+
    '<div class="kit-belly">'+
      '<aside class="left-wing">'+tab(2,'seed')+tab(3,'wheat')+(kit.pockets?tab(5,'wood'):'')+'</aside>'+
      '<div class="book-fold"><section class="leaf-left"></section><section class="leaf-right"></section>'+
        '<i class="zipper"><i></i></i><div class="pack-zero" hidden></div></div>'+
      '<aside class="right-wing">'+tab(4,'bread')+tab(1,'star')+(kit.pockets?tab(6,'shell'):'')+'</aside></div>'+
    '<div class="pack-turn">'+button('prev','‹')+'<button data-pack="all-items"></button>'+button('next','›')+'</div>'+
    '<div class="tool-roll">'+brass+toolKeys.map(k=>carry(k,gearArt(k),tools[k])).join('')+brass+
      '<button data-pack="patch" aria-label="改造背包" title="改造背包">'+gearArt('patch')+'</button></div>'+
    '<div class="charm-loop"></div><p class="kit-hint" role="status"></p>'+
    '<div class="kit-pop" hidden></div></div>'
}
export function openBag(ui){
  const {s,app,life}=ui,stars=new Set((Array.isArray(s.starredItems)?s.starredItems:[]).filter(k=>Object.hasOwn(items,k)))
  let category=0,order=0,query='',page=0,amount=1,selected='',reserve=false
  function screen(){
    const kit=s.player.pack,limit=slots(kit)
    function ready(root){
      const panel=root.querySelector('.trail-bag'),find=q=>panel.querySelector(q)
      const bag=find('.satchel'),pop=find('.kit-pop'),hint=find('.kit-hint')
      const notice=text=>{hint.textContent=text}
      const name=k=>tools[k]||title(k)
      const sound=k=>app.packSound(['honey','jam','mayo','juice','water'].includes(k)?'glass':'cloth')
      const worth=k=>shippable(k)?price(s,k)*s.bag[k]:0
      const compare=[null,(a,b)=>s.bag[b]-s.bag[a],(a,b)=>worth(b)-worth(a),(a,b)=>title(a).localeCompare(title(b),'zh-CN'),(a,b)=>group(a)-group(b)]
      const keys=()=>stackKeys(s,items)
      const dismiss=()=>{
        selected='';amount=1;pop.hidden=true;pop.replaceChildren()
        for(const el of bag.querySelectorAll('[data-item][aria-pressed=true]'))el.setAttribute('aria-pressed','false')
      }
      const change=(i=0)=>{dismiss();category=i;page=0;query='';reserve=false;render(true)}
      function slot(k,locked){
        if(locked)return '<span class="sewn" aria-hidden="true"></span>'
        if(!k)return '<span class="vacant" aria-hidden="true"></span>'
        const n=s.bag[k]
        return '<button type="button" class="nest" data-carry="'+k+'" data-item="'+k+'" aria-pressed="'+(selected===k)+'" aria-label="'+slotName(k,n)+'" title="'+slotName(k,n)+'">'+
          objectArt(k,n)+'<b>'+n+'</b>'+(stars.has(k)?'<i>★</i>':'')+'</button>'
      }
      function render(animate=false){
        const stock=keys(),used=Math.min(stock.length,limit),extra=stock.length-used
        const all=stock.slice(0,limit)
        if(!extra)reserve=false
        bag.classList.toggle('reserve',reserve)
        let visible=reserve?stock.slice(limit):all.filter(k=>(!category||(category===1?stars.has(k):group(k)===category))&&title(k).includes(query.trim()))
        if(order)visible.sort(compare[order])
        const pages=Math.max(1,Math.ceil((reserve||category||query?visible.length:limit)/16))
        page=Math.max(0,Math.min(page,pages-1))
        const batch=visible.slice(page*16,page*16+16)
        for(let j=0;j<2;j++){
          const leaf=find(j?'.leaf-right':'.leaf-left')
          leaf.innerHTML=Array.from({length:8},(_,i)=>{
            const pos=Math.floor(i/2)*4+i%2+2*j
            return slot(batch[pos],!reserve&&page*16+pos>=limit)
          }).join('')
          if(animate&&!matchMedia('(prefers-reduced-motion: reduce)').matches)
            leaf.animate([{transform:'rotateY('+(j?-28:28)+'deg)',filter:'brightness(.72)'},{transform:'rotateY(0deg)',filter:'none'}],{duration:260})
        }
        const zero=find('.pack-zero')
        zero.hidden=!!batch.length
        zero.textContent=!visible.length?category===1?'点物品上的星，挂进常用袋。':'口袋里暂时没有东西。':'这页还空着。'
        find('.load-count').innerHTML=used+' / '+limit+' 格'+(extra?'<button data-pack="reserve">暂存 '+extra+'</button>':'')
        const pg=find('[data-pack="all-items"]')
        pg.innerHTML=(reserve?'暂存袋':query?'查找':category?groups[category]+'袋':'主仓')+'　'+(page+1)+' / '+pages
        for(const dir of ['prev','next']){
          const b=find('[data-pack="'+dir+'"]')
          b.setAttribute('aria-label',dir==='prev'?'上一页':'下一页')
          b.disabled=pages===1
        }
        for(const tab of bag.querySelectorAll('[data-group]'))tab.setAttribute('aria-pressed',String(+tab.dataset.group===category))
        for(const b of bag.querySelectorAll('[data-tool]'))b.setAttribute('aria-pressed',String(b.dataset.tool===kit.tool))
        find('.charm-loop').innerHTML=button('charms',gearArt(kit.charm||'star')+'<span>挂件</span>')
        notice(reserve?'选一件，与随身物品互换':category||query?'轻点袋签返回主仓':'轻点查看　·　长按拖到地图　·　双击使用')
      }
      function card(k,heading,html,choose){
        selected=k
        for(const el of bag.querySelectorAll('[data-item]'))el.setAttribute('aria-pressed',String(el.dataset.item===k))
        pop.hidden=false
        pop.innerHTML='<article class="packing-slip"><header>'+(k?gearArt(k):'')+'<strong>'+esc(heading)+'</strong>'+
          '<button aria-label="收起纸条" data-pack="dismiss">×</button></header>'+html+'</article>'
        pop.onclick=e=>{
          e.stopPropagation()
          const b=e.target.closest('[data-pack]')
          if(!b||b.disabled)return
          if(b.dataset.pack==='dismiss')dismiss()
          else choose(b.dataset.pack)
        }
        pop.onpointerdown=e=>{if(e.target===pop){e.stopPropagation();dismiss()}}
      }
      const save=()=>{app.save();app.refresh()}
      const swap=(a,b)=>{
        const seq=keys(),i=seq.indexOf(a),j=seq.indexOf(b)
        if(i<0||j<0)return
        ;[seq[i],seq[j]]=[b,a]
        s.packOrder=seq;order=0;save();change();page=Math.floor(Math.min(i,j)/16);render()
        notice(title(a)+' 与 '+title(b)+' 已换位。')
      }
      function equip(k){
        const type=tools[k]?'tool':'charm'
        app.perform('dress',()=>{
          if(type==='charm'&&!s.bag[k])return
          kit[type]=kit[type]===k?'':k
          save();dismiss();render()
          notice((kit[type]?'挂上了':'收起了')+name(k)+'。')
        })
      }
      const drop=packActions(ui,{button,card,equip,notice:text=>{dismiss();notice(text)}})
      const drag=bindCarry(ui,panel,{swap,drop,putBack:()=>{const n=amount;amount=1;return n},message:notice})
      const take=k=>{dismiss();drag.reveal(k)}
      const shipment=(k,n)=>app.perform('ship',()=>app.farm.run(()=>app.farm.game.ship(k,n)))
      function quick(k){
        if(reserve)return inspect(k)
        if(tools[k])return equip(k)
        if(meal(k))return drop(k,life.hero)
        if(seeds[k]||k==='compost'){
          const b=nearestBed(life,k)
          return b?drop(k,b):app.farm.book()
        }
        if(charms[k])return equip(k)
        if(shippable(k))return shipment(k,1)
        ui.item(k)
      }
      function inspect(k){
        if(pop.hidden||selected!==k)amount=1
        if(reserve){
          return card(k,'取回'+title(k),'<p>选一件放进暂存袋，腾出位置。</p><div class="swap-tray">'+
            keys().slice(0,limit).map(b=>button(b,icon(b)+title(b))).join('')+'</div>',other=>swap(k,other))
        }
        const n=s.bag[k],ship=shippable(k),v=price(s,k),star=stars.has(k)
        amount=Math.min(n,Math.max(1,amount))
        const quantities=['one','batch','all'].map((id,i)=>button(id,['一件','一组 5','全部'][i])).join('')
        card(k,slotName(k,n),'<div class="slip-info">'+notes(k)+'</div>'+
          ((ship||consignable(k))?'<div class="slip-n">'+button('less','−','',amount<=1)+'<b>'+amount+'</b>'+button('more','+','',amount>=n)+quantities+'</div>':'')+
          '<div class="slip-buttons">'+(ship?button('ship',gearArt('truck')+'装车 '+amount+' 件 · 明早收 '+v*amount+' 币','primary'):'')+
          (meal(k)?button('eat',s.farm.energy>=capacity(s.farm)?'体力已满':'吃一份','',s.farm.energy>=capacity(s.farm)):'')+
          (seeds[k]||k==='compost'?button('field',seeds[k]?'去播种':'去施肥'):'')+
          (charms[k]?button('equip',kit.charm===k?'取下挂件':'挂在包上'):'')+
          button('take','拿到地图')+button('star',star?'★ 常用':'☆ 常用')+button('source','来源')+
          (consignable(k)?button('agent','找老麦'):'')+'</div>',id=>{
          if(id==='star'){
            if(star)stars.delete(k);else stars.add(k)
            s.starredItems=[...stars];save();app.packSound('buckle');render();inspect(k)
          }else if(id==='ship')shipment(k,amount)
          else if(id==='eat'||id==='field')quick(k)
          else if(id==='take'){const n=amount;take(k);amount=n}
          else if(id==='agent')app.go(byId.oven)
          else if(id==='source')ui.item(k)
          else if(id==='equip')equip(k)
          else{amount=({one:1,batch:5,all:n,less:amount-1,more:amount+1})[id];inspect(k)}
        })
      }
      function tool(k){
        const actions={hoe:'翻开农事簿',axe:'去松林伐木',rod:'去河边垂钓',can:'浇下一块地'}
        card(k,tools[k],'<p>长按拖给主角，或双击挂在包上。</p>'+button('use',actions[k],'primary')+button('wear',kit.tool===k?'收起':'装备')+button('take','拿到地图'),id=>{
          if(id==='wear')return equip(k)
          if(id==='take')return take(k)
          if(k==='axe')return app.go(site.grove)
          if(k==='rod')return app.go(objects.find(o=>o.kind==='pier'))
          const b=k==='can'&&nearestBed(life,k)
          if(b)drop(k,b)
          else app.farm.book()
        })
      }
      function search(){
        card('lens','整理行囊','<input type="search" enterkeyhint="search" placeholder="找物品" aria-label="搜索物品">'+
          '<div class="slip-buttons">'+['随手放置','数量优先','货值优先','按名称','分类排列'].map((text,i)=>button('sort'+i,text,i===order?'primary':'')).join('')+
          button('materials','材料')+button('other','其他')+button('log','足迹')+button('help','用法')+'</div>',id=>{
          if(id==='log')return ui.log()
          if(id==='help')return help()
          if(id==='materials'||id==='other')return change(id==='materials'?5:6)
          query=input.value;category=0;order=Number(id.slice(-1));page=0;reserve=false
          dismiss();render(true)
        })
        const input=pop.querySelector('input')
        input.value=query
        input.onkeydown=e=>{if(e.key==='Enter'&&!e.isComposing)pop.querySelector('.primary').click()}
        input.focus()
      }
      function help(){
        card('book','旅行札记','<p>轻点查看，双击吃一份、播种、装车或装备。拖到另一件物品上能交换位置。</p><p>长按后松到主角身上可以吃东西、戴挂件。交给街坊可赠送或出售，交给老麦可寄卖。把种子拖到空菜畦即可播种。</p><p>同类物品叠在一格。暂存袋自动收起多出的物品，随时可换回。</p>'+button('ok','知道了'),dismiss)
      }
      function patch(){
        if(inBoutique(life))return tailor(ui)
        card('patch',ranks[kit.rank],'<p>'+fabrics[kit.fabric]+' · '+limit+' 格'+(kit.pockets?' · 双侧袋':'')+'</p><p>蓝靛服装店能扩容、染色、换布料，还能加装两只侧袋。</p>'+
          button('shop','去蓝靛服装店','primary')+button('closet','我的衣橱')+button('help','背包用法'),
          id=>id==='shop'?app.go(byId.cloth):id==='help'?help():openBoutique(ui,true))
      }
      function utility(id){
        if(id==='patch')return patch()
        if(id==='purse'){
          app.packSound('coin')
          return card('purse',s.wallet+' 枚铜币','<p>随身货物合计可装车 '+keys().slice(0,limit).reduce((v,k)=>v+worth(k),0)+' 币。</p>'+
            button('cart','出货车')+button('stall','杂货店')+button('lunch','野餐篮')+button('agent','寄卖行'),
            k=>k==='cart'?app.farm.book(4):k==='lunch'?app.farm.snack():app.go(k==='agent'?byId.oven:byId.shop))
        }
        if(id==='key')return card('key','农舍钥匙','<p>露珠农庄 · 我的家</p>'+button('home','回农舍')+button('farm','农事簿'),k=>k==='home'?app.go(byId.farmstead):app.farm.book())
        if(id==='map')return app.perform('map',()=>ui.map())
        if(id==='letter')return ui.push(()=>({title:'随身信件',badge:'paper',html:app.slow.note()||'<p>今天没有新信。</p>'+ui.go(byId.post,'去青鸟邮局')}))
        if(id==='lens')return search()
        if(id==='charms'){
          const list=Object.keys(charms).filter(k=>s.bag[k])
          return card('star','挂件与收藏','<p>捡到贝壳、星图、木船、萤晶或金穗章，就能挂在背包外侧。</p>'+
            list.map(k=>button(k,icon(k)+(kit.charm===k?'取下':'挂上')+title(k))).join('')+button('album','收获图鉴'),k=>k==='album'?app.farm.book(5):equip(k))
        }
        if(id==='reserve'){category=0;reserve=!reserve;page=0;query='';render(true);return}
        if(id==='all-items')return change()
        const count=Number(find('[data-pack="all-items"]').textContent.split('/').pop())
        page=(page+(id==='next'?1:-1)+count)%count
        app.packSound('cloth');render(true)
      }
      const click=e=>{
        if(pop.contains(e.target))return
        const b=e.target.closest('button')
        if(!b||b.disabled||!bag.contains(b))return
        const repeat=timer&&b.dataset.carry===last
        if(timer){
          clearTimeout(timer);timer=0
          bag.querySelector('.lifted')?.classList.remove('lifted')
        }
        if(b.hasAttribute('data-group')){
          const next=+b.dataset.group
          app.packSound('zip');change(category===next?0:next)
          b.animate?.([{transform:'translateY(0)'},{transform:'translateY(-6px)'},{transform:'translateY(0)'}],{duration:240})
        }else if(b.dataset.pack)utility(b.dataset.pack)
        else if(b.dataset.carry){
          const k=b.dataset.carry
          if(reserve||!e.detail)return tools[k]?tool(k):inspect(k)
          if(repeat)return quick(k)
          last=k;sound(k)
          b.classList.add('lifted')
          timer=setTimeout(()=>{timer=0;b.classList.remove('lifted');tools[k]?tool(k):inspect(k)},245)
        }
      }
      let last,timer=0
      const key=e=>{if(e.key==='Escape'&&!pop.hidden){e.stopImmediatePropagation();dismiss()}}
      bag.addEventListener('click',click)
      window.addEventListener('keydown',key,true)
      render()
      return ()=>{clearTimeout(timer);drag.dispose();window.removeEventListener('keydown',key,true)}
    }
    return {title:'背包',badge:'bag',kind:'trail-bag',html:shell(s),ready}
  }
  ui.push(screen)
}
