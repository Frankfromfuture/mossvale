import {dyes,fabrics,fees,ranks,repairPrice,slots,tailorPack,tint} from './pack-kit.js'
import {gearArt} from './pack-art.js'
import {inBoutique} from './boutique.js'
import {traveller} from './player.js'
import {byId} from './world.js'
export const packColor=kit=>'#'+tint(kit).toString(16).padStart(6,'0')
export function tailor(ui){
  const {life,s,app}=ui,kit=s.player.pack
  if(!inBoutique(life))return app.go(byId.cloth)
  const draft={...kit}
  ui.push(note=>{
    const price=repairPrice(kit,draft)
    const option=(name,fn,active)=>ui.btn(name,()=>{fn();ui.show()},active?'strong':'',false,'sort')
    return {title:'蓝靛 · 背包裁缝台',badge:'cloth',kind:'pack-tailor',
      html:'<div class="atelier">'+
      '<div class="sample-pack fabric-'+draft.fabric+'" style="--canvas:'+packColor(draft)+'">'+
       '<i></i>'+(draft.pockets?'<b></b>':'')+'</div><div><strong>'+ranks[draft.rank]+' · '+slots(draft)+' 格</strong><p>'+fabrics[draft.fabric]+' · '+dyes[draft.dye][0]+(draft.pockets?' · 双侧袋':'')+'</p></div></div>'+
      '<h3>扩容与加袋</h3><div class="actions">'+
        (kit.rank<4?option(ranks[kit.rank+1]+' +8 格 · '+fees[kit.rank+1]+' 币',()=>draft.rank=draft.rank===kit.rank?kit.rank+1:kit.rank,draft.rank!==kit.rank):'已扩到 48 格')+
        (kit.pockets?'已装双侧袋':option('双侧袋 · 8 币',()=>draft.pockets=!draft.pockets,draft.pockets))+'</div>'+
      '<h3>换布料</h3><div class="actions">'+fabrics.map((v,i)=>option(v+(i===kit.fabric?'':' · '+[4,6,10][i]+' 币'),()=>draft.fabric=i,draft.fabric===i)).join('')+'</div>'+
      '<h3>染色 · 3 币</h3><div class="actions">'+dyes.map(([v,c],i)=>option('<i class="dye-dot" style="background:#'+c.toString(16)+'"></i>'+v,()=>draft.dye=i,draft.dye===i)).join('')+'</div>'+
      '<p>带了 '+s.wallet+' 枚铜币'+(price>s.wallet?'，还差 '+(price-s.wallet)+' 枚。':'')+'</p><div class="actions">'+
      ui.btn(gearArt('patch')+'缝制 · '+price+' 币',()=>{
        if(!inBoutique(life)||!tailorPack(s,draft))return ui.show('请再核对布料和铜币。')
        Object.assign(life.hero,traveller(s.player))
        life.record('在蓝靛服装店改好了'+ranks[kit.rank]+'，用了 '+price+' 枚铜币。')
        app.save();app.refresh();app.packSound('coin');ui.show('背包改好了，打开看看吧。')
      },'strong',!price||price>s.wallet||!s.speed,'sew')+ui.btn('打开背包',()=>ui.bag(),'',false,null)+'</div>'}
  })
}
