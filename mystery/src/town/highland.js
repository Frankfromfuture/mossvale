import {survey} from './survey.js'

// North of the old ridge. Keep all original house and street identifiers stable.
export const ridgeHouses=[
 ['farmstead','露珠农舍',-8,-63.5,5.6,0xffdb9d,0xa74030,'inn','松木餐桌','花格木床','窗边放着一张木床，电视机旁的餐桌上摆着刚烤好的面包。','收拾柴房','wood','捡到一块干燥的松木。'],
 ['forge','溪铁铺',-23,-76,4.3,0xc48665,0x405668,'wood','锻台','矿样柜','水槽里冒着白汽，几块铜锭在窗下慢慢凉透。','淘洗矿砂','ore','筛底有一粒沉甸甸的铜矿。'],
 ['sawyer','锯木场',-35,-76,5.3,0xe6aa70,0x327062,'wood','刨木台','板材架','地上全是卷曲的木屑，闻起来像刚剥开的橙子。','搬运松板','wood','师傅挑了一块直板送你。'],
 ['fieldlab','蕨叶标本所',-44,-63,4.3,0xf1dbab,0x54685a,'school','标本台','压花架','玻璃下压着一排细蕨。翻到背面，一簇簇孢子像肉桂粉。','整理菌篮','morel','篮底剩下一朵小羊肚菌。'],
 ['canteen','矿工饭铺',-23,-63,3.8,0xf6c78b,0x884534,'fish','长灶','饭桌','敲两下窗台，里面就递来一碗冒着热气的汤。','帮忙端汤','soup','送完最后一碗，掌柜也给你留了一份。'],
 ['nursery','青穗种行',22,-76,4.2,0xffe6a0,0x387969,'flower','种匣','试种盆','种子藏在纸折的小船里，船头写着适合下地的季节。','分装种子','seed','多了一小袋麦种。'],
 ['dairy','白绒牧社',34,-76,5.4,0xffdfa7,0xaa443e,'bee','牧场柜台','草料箱','门后挂着小小的黄铜铃，每只铃铛上都刻着名字。','裹一捆草','hay','带回了一捆晒透的草料。'],
 ['loom','风纹织坊',46,-76,4.5,0xf0b698,0x4c586e,'flower','织布机','线轴','窗边的羊毛线染成了山影的颜色。','绞一束丝线','flower','线筐里还藏着一小束蓝花。'],
 ['oven','麦浪寄卖行',22,-63,3.7,0xf7c186,0x287263,'shop','寄卖柜台','寄卖货架','货架上码着新收的果蔬和手作。每张货签都记着货主、件数和价钱。'],
 ['fairhall','风谷会馆',46,-63,5.8,0xfce4b4,0x28666c,'school','认捐簿','长椅','梁上挂满旧集市的彩旗，最短的那面是孩子们缝的。','印集市请帖','paper','留了一张，请朋友来赶集吧。']
]
export const ridgeRoads=[
 [-49,-57,50,-57,1.2],[-49,-70,50,-70,1.06],[-16,-78,-16,-57],[16,-78,16,-57],
 [-50,-70,-50,-49,.9],[-30,-70,-30,-57,.85],[-24,-57,-24,-46],[9,-57,9,-46],
 [28,-70,28,-57],[40,-70,40,-57],[25,-57,25,-46],[39,-57,39,-39],[51,-70,51,-39],
 [-8,-61,-8,-57,.8],[-1,-70,-1,-57,.79],[3,-81,3,-57,.85],[34,-70,34,-57,.86],
 [-15,-70,-15,-59,.76],[-10.4,-81,-10.4,-70,.64],[8.6,-81,8.6,-70,.71]
]
// The two stone pillars also anchor the garland at the south entrance.
export const farmGate=[-4.34,2.49].map(x=>({x,y:-63.8,z:2.94,r:.45}))
export const pathLights=[
  [-2.85,-68.45],[-11.5,-66],[2.13,-73.82],[-2.8,-76.86],[2.1,-80.15],
  [-10.65,-85.8],[2.1,-86],[-10.48,-90.7],[2.06,-93.35],[-10.54,-95.7],
  [2.07,-100],[-10.53,-104.5],[7.9,-107.94],[8.03,-83.2],[8.5,-75.2],[8.45,-90.45]
].map(([x,y])=>({x,y,z:1.03,r:.15}))

// Keep the original plot IDs and the walk between the grain rows and the farmhouse.
export const farmEntry={x:-4,y:-78.5,name:'露珠农庄',id:'farm'}
// The south gate stays on the old street. A second strip of equal depth
// continues up the valley, with a gate directly onto the snowfield.
export const farmBounds={west:-16.1,east:15.6,south:-64.45,north:-116.15,ridgeEast:31.28,ridgeSouth:-90.9}
export function inFarm(x,y){
  const {west,east,south,north,ridgeEast,ridgeSouth}=farmBounds
  return x>=west&&y>=north&&y<=south&&x<=(y<=ridgeSouth?ridgeEast:east)
}
export const snowfield={x:-24,y:-96}
export const upperEntry={x:-4,y:-94.5,name:'山脚田',id:'farm'}
export const halfBeds=12,fieldCount=2*halfBeds
export const beds=Array.from({length:fieldCount},(_,i)=>({
  id:'soil'+i,name:'菜畦 '+(i+1),kind:'soil',type:'acre',i,x:-8.6+i%4*3,
  y:(i<halfBeds?-87.5:-103.5)+Math.floor(i%halfBeds/4)*3.5,r:0
}))
export const upperRoads=[
  [-17.5,-92,11.5,-92,.83],[-17.5,-94,-17.5,-92,.86],[-20,-94,-17.5,-94,.86],
  [-11.5,-106,-11.5,-89,.65],[3.5,-109,3.5,-89,.84],[9.5,-93,9.5,-89,.71],
  [-11.5,-106,3.5,-106,.64],[3.5,-109,16.5,-109,.85],[16.5,-109,16.5,-92,.59],[11.5,-92,16.5,-92,.59]
]
const marketIds=['seedbar','trade','parade','bistro']
const markers=[
 ['well','石砌水井',-14,-81.8,1],['porch','农场信箱',-6.1,-65.8,.32],
 ['coop','蛋鸡小舍',12.8,-86,1.6],['fold','绵羊棚',6,-87,1.65],['hive','蜂箱',13.5,-73,.85],
 ['press','酿造台',6.5,-73,1],['glass','玻璃暖房',-14,-87.5,1.85],['orchard','果园',11,-68,1],
 ['lode','萤石洞',-46,-76,2.55],['grove','松林伐木场',-36,-65,1.1],['glen','林下菌丛',-33,-60,.86],
 ['hayloft','山麓草棚',9,-111.7,1.96],
 ['seedbar','四季种子摊',31,-66.5,1.32],['trade','风谷收货摊',35.75,-65.6,1.32],
 ['parade','节庆花车',31,-60.5,1.4],['bistro','野餐小铺',37,-60.5,1.35]
].map(([id,name,u,v,r])=>{
  const {x,y}=Math.abs(u)>18?survey(u,v):{x:u,y:v}
  const market=marketIds.includes(id)
  return {id,name,kind:id,type:'acre',x,y,r,market,z:market||id==='hayloft'?3.6:1.9,door:{x,y:y+r+.64}}
})
// The roots are permanent landmarks. The crown is drawn from the save's game day.
export const timberTrees=Array.from({length:12},(_,i)=>{
  const row=Math.floor(i/4),x=18.5+i%4*3.5+(row%2)*.7,y=-106.4-row*3.8+(i%2)*.48
  return {id:'pine'+i,name:'后山松 · '+(i+1)+' 号',type:'acre',kind:'timber',
    x,y,r:.38,z:1.25,h:3.7+(i*7%5)*.28,door:{x,y:y+1.16}}
})
export const sites=[...beds,...markers,...timberTrees]
export const site=Object.fromEntries(sites.map(o=>[o.id,o]))
export const market=marketIds.map(id=>site[id])
export const marketFlags=[[28.5,-74.8,45],[28.5,-68.2,45],[18.7,-61.6,29.7]]
export const ridgeTag=600
export const districtName=o=>o.kind==='timber'||o.x>15.6&&inFarm(o.x,o.y)?'后山':o.id==='snowball-fight'?'农庄西门':o.x<-16?'萤石谷':o.x>16?'风谷集':o.y< -91?'山脚田':'露珠农庄'
const {west,east,north,ridgeEast,ridgeSouth}=farmBounds
export const rails=[[-15.5,-64.45,10],[-6.6,-64.45,5],[1.6,-64.45,3],[5,-64.45,19],
  [west,north,86],[west,north,40,true],[west,-90.3,21,true],[ridgeEast,north,46,true],[east,ridgeSouth,29],[east,ridgeSouth,23,true],
  [5.6,-106.5,18],[5.6,-106.5,18,true],[5.6,-93.45,18],[5.6,-94.8,3,true],
  [west,-75.1,19,true],[east,-75.1,19,true],[-44,-67.1,6]]
export const posts=rails.flatMap(([x,y,n,along])=>Array.from({length:n},(_,j)=>({x:x+(along?0:j*.56),y:y+(along?j*.56:0),r:.16})))

// Previous outdoor saves use the old land survey. The farmhouse and plots
// moved independently, so return those players to their own bed or doorway.
export function resurvey(p){
  const {x,y}=p
  if(x>=-6.6&&x<=4.55&&y>=-69&&y<=-59.25){
    const col=Math.min(3,Math.max(0,Math.round((x+5.1)/2.68))),row=Math.min(2,Math.max(0,Math.round((y+67.4)/3.25)))
    const b=beds[row*4+col]
    return {x:b.x+x-(-5.1+col*2.68),y:b.y+y-(-67.4+row*3.25)}
  }
  if(x>=-13&&x<=-2&&y>=-80&&y<=-70)return {x:-9,y:-65.5}
  return survey(x,y)
}
