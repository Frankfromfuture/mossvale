// Stable roster ids keep a relationship through edits, moves and renames.
// At the family table the younger member speaks first.
export const families=[
  {members:['p14','p20'],home:'loom',roles:['父亲','儿子'],dinner:1134,
    memory:'{younger}的滑板底下画着一条鱼，{elder}一眼就认得出来。',
    talks:[
      ['末班车的汽笛','爸，今晚那声汽笛怎么短了一截？','在家也听出来了？司机知道你要早起练滑板，轻轻按了一下。'],
      ['滑板上的小鱼','爸，我把板底那条鱼又描了一遍。','难怪那么亮。明早我开站前，陪你到广场滑两圈。']
    ]},
  {members:['p2','p17'],home:'herbal',roles:['母亲','女儿'],dinner:1146,
    memory:'{younger}把浴巾叠成小船的手艺，是小时候跟{elder}学的。',
    talks:[
      ['毛巾小船','妈，你教我叠的那种小船，今天有个孩子一口气学会了。','你小时候可折了整整一篮子呢。明天再教她叠只小鸭子吧。'],
      ['晾衣绳上的木夹','妈，晒台上的木夹又少了两个。','在我围裙口袋里！收床单收得急，忘了放回去。']
    ]},
  {members:['p11','p22'],home:'luthier',roles:['哥哥','弟弟'],dinner:1158,
    memory:'{younger}常在咖啡馆打烊后试新曲，{elder}会用小勺给弟弟打拍子。',
    talks:[
      ['杯沿的节拍','哥，昨晚你敲杯子的那几下，我写进新曲子了。','那我得把那只蓝杯子留好，换个杯子音可就变了。'],
      ['打烊后的排练','哥，今晚打烊以后，我想试试新写的结尾。','行，我把磨豆机先关了。你慢慢弹，我来收杯子。']
    ]},
  {members:['p12','p21'],home:'studio',roles:['姐姐','妹妹'],dinner:1170,
    memory:'{younger}常把画剩的水彩纸裁成书签，{elder}替妹妹夹进借出的书里。',
    talks:[
      ['画着石桥的书签','姐，我画的石桥书签还剩几张？','只剩一张。我把它夹进了咱们小时候一起读的那本书。'],
      ['窗边的画架','姐，明天我能在窗边支一会儿画架吗？','可以，给我留半张桌子就好。等你画完，我帮你压平画纸。']
    ]}
]
const relationships=new Map()
for(const family of families)family.members.forEach((id,i)=>{
  relationships.set(id,{family,other:family.members[1-i],role:family.roles[i],relation:family.roles[1-i]})
})
export const kinship=id=>relationships.get(id)
