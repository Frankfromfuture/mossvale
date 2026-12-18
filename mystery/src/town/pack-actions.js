import {crops,title,meal,consignable,price,activeField,harvestable} from './farm.js'
import {beds} from './highland.js'
import {climate,raining} from './life.js'
import {giveGift} from './company.js'
import {tools,charms} from './pack-kit.js'

export const seeds=Object.fromEntries(Object.values(crops).map(c=>[c.seed,c]))
export function bedAction(f,k,i){
  const b=f.soil[i]
  if(!activeField(f,i))return
  if(k==='can')return b.key&&!b.wet&&!harvestable(b)?'water':null
  if(k==='hoe')return harvestable(b)?'harvest':null
  if(k==='compost')return b.key&&!b.rich&&!harvestable(b)?'feed':null
  if(seeds[k]&&!b.key)return 'plant'
}
export function nearestBed(life,k){
  const dist=b=>Math.hypot(b.x-life.hero.x,b.y-life.hero.y)
  return beds.filter(b=>bedAction(life.s.farm,k,b.i)).sort((a,b)=>dist(a)-dist(b))[0]
}

export function packActions(ui,{card,button,notice,equip}){
  const {s,life,app}=ui,{farm}=app
  function carryTo(o,k,action,fn){
    if(!s.speed)return notice('先恢复时间，再出发。')
    app.go(o,false,{packVisit:target=>{
      if(!s.speed||!tools[k]&&!s.bag[k])return app.toast('请再核对背包和时间。')
      if(Math.hypot(target.x-life.hero.x,target.y-life.hero.y)>3.5)return app.toast('离得太远了，再走近一点。')
      app.perform(action,()=>{
        const result=fn()
        if(result?.ok)life.record(result.msg)
        app.save();app.refresh()
        app.packSound(action==='sell'?'coin':'cloth')
        app.toast(result?.msg||result||'今天已经送过礼物了。')
      },target)
    }})
  }
  return (k,o,n=1)=>{
    if(!o||!tools[k]&&!s.bag[k])return notice('这件东西已经用完了。')
    if(o===life.hero){
      if(tools[k]||charms[k])return equip(k)
      if(meal(k))return app.perform('eat',()=>farm.run(()=>farm.game.eat(k)))
      return notice('可以把它交给街坊。')
    }
    if(o.type==='acre'){
      const a=bedAction(s.farm,k,o.i)
      if(!a)return notice(k==='can'?'这里暂时不用浇水。':k==='hoe'?'这里还没有成熟的作物。':seeds[k]?'这块地已经种上了。':'把种子或腐叶肥拖到菜畦。')
      if(a==='plant'&&!seeds[k].season.includes(farm.game.today.season))return notice('这种种子要在'+seeds[k].season+'季播种。')
      return carryTo(o,k,a,()=>farm.game.tend(o.i,a,seeds[k]?.key,raining(climate(s))))
    }
    if(tools[k])return notice('把工具拖到主角身上就能装备。')
    if(o===life.keepers.get('oven')&&consignable(k)){
      const consigned=n=>carryTo(o,k,'consign',()=>farm.game.consign(k,n))
      const total=s.bag[k],v=price(s,k)
      n=Math.min(n,total)
      return card(k,'麦浪寄卖行','<p>交给'+o.name+'，明早按每份 '+v+' 币结账。</p>'+
        button('hand','交 '+n+' 份 · '+v*n+' 币','primary')+(n<total?button('lot','全部寄卖 · '+total*v+' 币'):''),id=>consigned(id==='lot'?total:n))
    }
    const offer=farm.quote(o).offers?.find(r=>r.k===k)
    const gave=life.today('gift'+o.id)
    card(k,'交给'+o.name,'<p>'+title(k)+' × 1</p>'+
      (offer?button('sell','卖给对方 · '+offer.cost+' 币','primary'):'<p>今天暂时不收这件东西。</p>')+
      button('gift',gave?'今天已送过':'送一份礼物','',gave),
      id=>id==='sell'?carryTo(o,k,'sell',()=>farm.sellOne(o,offer)):carryTo(o,k,'give',()=>giveGift(life,o,k)))
  }
}
