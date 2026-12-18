// Preserve the appearance of packs already worn in saved games.
const ranks=['旧帆布包','农夫背包','旅行背包','工匠背包','探险家背包']
const fabrics=['帆布','斜纹布','油蜡皮']
const dyes=[['松绿',0x427966],['莓红',0xad4942],['海蓝',0x3b6e96],['麦黄',0xca8734],['栗棕',0x835342]]
const tools={hoe:'锄头',axe:'斧头',rod:'钓竿',can:'水壶'}
const charms={shell:'贝壳',star:'星图',prize:'金穗章',toy:'木船',crystal:'萤晶'}
export const tint=kit=>dyes[kit.dye][1]
export function readKit(raw={}){
  const index=(n,list)=>Number.isInteger(n)&&n>=0&&n<list.length?n:0
  return {rank:index(raw?.rank,ranks),dye:index(raw?.dye,dyes),fabric:index(raw?.fabric,fabrics),
    pockets:raw?.pockets===true,tool:Object.hasOwn(tools,raw?.tool)?raw.tool:'',
    charm:Object.hasOwn(charms,raw?.charm)?raw.charm:''}
}
