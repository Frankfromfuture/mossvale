// The farm's bag is still the only count ledger. A slot references a stack
// by item key. The reserve keeps existing saves and unattended rewards safe.
export const ranks=['旧帆布包','农夫背包','旅行背包','工匠背包','探险家背包']
export const fees=[0,18,38,68,115]
export const fabrics=['帆布','斜纹布','油蜡皮']
export const dyes=[['松绿',0x427966],['莓红',0xad4942],['海蓝',0x3b6e96],['麦黄',0xca8734],['栗棕',0x835342]]
export const tools={hoe:'锄头',axe:'斧头',rod:'钓竿',can:'水壶'}
export const charms={shell:'贝壳',star:'星图',prize:'金穗章',toy:'木船',crystal:'萤晶'}
export const slots=kit=>16+8*kit.rank
export const tint=kit=>dyes[kit.dye][1]
export function readKit(raw={}){
  const index=(n,list)=>Number.isInteger(n)&&n>=0&&n<list.length?n:0
  return {rank:index(raw?.rank,ranks),dye:index(raw?.dye,dyes),fabric:index(raw?.fabric,fabrics),
    pockets:raw?.pockets===true,tool:Object.hasOwn(tools,raw?.tool)?raw.tool:'',
    charm:Object.hasOwn(charms,raw?.charm)?raw.charm:''}
}
export function stackKeys(s,items){
  const available=Object.keys(s.bag).filter(k=>Object.hasOwn(items,k)&&s.bag[k]>0)
  const order=Array.isArray(s.packOrder)?s.packOrder.filter(k=>available.includes(k)):[]
  return [...new Set([...order,...available])]
}
export function repairPrice(kit,next){
  return (fees[next.rank]||0)*(next.rank>kit.rank?1:0)+(next.dye!==kit.dye?3:0)+
    (next.fabric!==kit.fabric?[4,6,10][next.fabric]:0)+(next.pockets&&!kit.pockets?8:0)
}
export function tailorPack(s,choice){
  const old=s.player.pack,next=readKit(choice)
  if(next.rank<old.rank||next.rank>old.rank+1||old.pockets&&!next.pockets)return false
  const fee=repairPrice(old,next)
  if(!fee||s.wallet<fee)return false
  s.wallet-=fee
  Object.assign(old,{rank:next.rank,dye:next.dye,fabric:next.fabric,pockets:next.pockets})
  return true
}
