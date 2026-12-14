// Shared cast, work and item facts. Keep ids stable across town saves and conversations.
export const weather=['晴天','多云','阵雨','落雪','雷雨','海雾']
export const items={
 apple:['苹果',3,'苹果树、果园接苹果'],wheat:['小麦',3,'菜圃、三桥杂货店'],flour:['面粉',5,'风车磨坊'],bread:['面包',7,'麦穗面包房'],
 tea:['咖啡',5,'桥头咖啡馆'],flower:['鲜花',4,'河岸花丛、铃兰花铺'],herb:['薄荷',4,'薄荷丛、白桦诊所'],honey:['蜂蜜',5,'蜂蜜小院'],
 fish:['河鱼',7,'河湾垂钓、河鲜摊'],soup:['鱼汤',11,'鲈鱼食堂'],wood:['木料',4,'木料堆、榉木工坊'],paper:['明信片',3,'青鸟邮局'],
 book:['故事书',4,'旧河图书馆'],seed:['麦种',1,'果蔬摊、三桥杂货店'],water:['清水',1,'石井、手压水泵'],shell:['贝壳',5,'椰湾潮间带、河道划艇、小舟船坞'],
 star:['星图',6,'北山天文台'],jam:['苹果酱',9,'河畔小屋'],teaLeaf:['薄荷茶',7,'白桦诊所'],toy:['木船',10,'榉木工坊']
}
export const title=k=>items[k]?.[0]||k
export const residents=[
 ['石叔','磨坊主','mill','bread','bread','第一袋新麦磨出来，总要留一捧做酵头。','想尝尝阿梨今天烤的面包，能替我捎一个吗？',0x97603b],
 ['小陶','老师','school','books','book','今天教孩子们量影子。大家都挑了钟楼，没人肯量自己。','学校缺一本能读给一年级听的故事书。',0x377b74],
 ['方婶','旅店老板','inn','bath','flower','要住阁楼吗？天一亮，燕子就贴着窗子飞。','有对新婚夫妇傍晚到，想给床头添朵花。',0x9f4151],
 ['林遥','观星人','stars','beacon','tea','满月适合散步。要找暗星，得挑没月亮的夜晚。','今晚要守一夜的望远镜，想喝杯咖啡提神。',0x4b547c],
 ['陈榫','木匠','wood','boat','wood','木头也有脾气。顺着年轮推刨子，声音就变轻了。','西桥有块板松了，帮我带一份木料来吧。',0x9d5231],
 ['阿梨','面包师','bread','mill','flour','黑麦那炉刚出。掰开闻闻，有股烤坚果味。','明早要多做二十个小圆面包，还差一袋面粉。',0xe78737],
 ['闻舟','钟楼管理员','hall','post','paper','镇上几只表都比钟楼快半分。大家怕赶不上车。','想给搬去海边的朋友寄张镇上的明信片。',0x4c6852],
 ['小满','邮差','post','station','apple','邮袋最沉的日子？每个月发杂志那天。','爬完北坡我就想吃个酸脆的苹果。',0x286388],
 ['顾宁','医生','clinic','flower','herb','桥边那条小路很适合饭后走一圈，来回刚好。','药柜只剩半把干叶子，有新鲜薄荷吗？',0xd4d9cf],
 ['岑爷爷','养蜂人','bee','mill','flower','离开花丛的蜜蜂会绕两个圈。你看，它在认路。','想看看南岸的花开到哪一步了，带一枝来吧。',0xdaa035],
 ['夏青','花匠','flower','bee','water','花茎斜着剪，放水里能多挺两天。','窗边这盆铃兰渴了，能帮我打壶水吗？',0xa64962],
 ['乔木','咖啡师','cafe','fish','honey','今天这壶带点橘皮味。等凉一点更明显。','冰咖啡换个配方试试，正好缺一罐蜂蜜。',0x654338],
 ['苏页','图书管理员','books','school','star','窗边那张椅子一直空着，太阳到三点才照过去。','孩子们总问北斗在哪，借我张星图好不好？',0x5a7192],
 ['钱多','杂货店主','shop','post','wheat','货架上有个小抽屉，专放客人落下的纽扣。','下回进货想对对麦粒大小，帮我带一把小麦。',0xc4523b],
 ['老路','站长','station','inn','teaLeaf','列车进站以前，铁轨会先响。','昨天喊站名喊哑了，想喝杯薄荷茶。',0x304866],
 ['南星','守塔人','beacon','stars','soup','夜里河面黑得很，只有桥上的灯看着像星星。','换班时想喝口热的，帮我捎碗鱼汤吧。',0xdd6b3e],
 ['鱼伯','厨师','fish','boat','fish','小鱼先煎再下锅，汤就白了。','今天客人多，厨房还缺一条河鱼。',0x458e96],
 ['温棠','浴场掌柜','bath','clinic','herb','靠窗那个池子水浅，傍晚能看见燕子喝水。','想试一池薄荷浴，帮我摘一把嫩叶吧。',0x8665a1],
 ['阿汀','船工','boat','wood','toy','风从东边来时，贴着北岸划最省力。','妹妹过生日，想送她一条巴掌大的木船。',0x336067],
 ['果果','果农','shop','bee','jam','苹果转半圈再摘，明年枝头还会结果。','想尝尝今年头一锅苹果酱，家里有吗？',0xb8433a],
 ['冬仔','滑手','school','station','shell','半管边上那道白印是我练了两周才滑出来的。','打算拿贝壳给滑板做个挂件。',0x47733a],
 ['七月','画师','inn','books','tea','老桥一到傍晚就变成粉红色，你留意过吗？','再画十分钟就收笔，来杯咖啡刚刚好。',0xdd9c42],
 ['莫笛','乐手','hall','cafe','bread','码头那四口钟，敲得好能跟汽笛和声。','排练赶不上吃饭，给我留个面包吧。',0x8a3740],
 ['周圆','球场看守','station','school','apple','刮风时把球打低一点，过网就好。','跟孩子们跑了一下午，嘴里干得能冒火，来个苹果吧。',0x2d84a2]
].map(([name,job,work,visit,want,line,request,color],i)=>({i,name,job,work,visit,want,line,request,color,type:'person',id:'p'+i,
  home:['inn','school','bath','bee','inn','bread','books','station','clinic','bee','flower','cafe','books','shop','station','beacon','fish','bath','boat','shop','inn','lodge','inn','shop'][i]}))
export const workLines=['筛麦子','备课','换床单','擦镜片','修椅子','揉面','校钟','分信','整理药柜','照看蜂箱','剪花枝','煮咖啡','给书贴签','理货','查时刻表','擦灯罩','洗菜','叠毛巾','补船缝','挑果子','练滑板','画速写','排练','捡球']

// Stored events use fixed vocabulary shared by the diary and the model prompt.
export const pastimes={
 sit:'并肩坐了一会儿',tea:'一起喝了杯茶',coffee:'一起喝了咖啡',read:'一起看书',
 nap:'躺着看云',paint:'一起写生',bath:'一起泡了温泉',picnic:'一起野餐',
 walk:'一起散步',lantern:'提灯散步',fish:'在岸边钓鱼',boat:'一起坐船看风景',skip:'在河边打水漂',
 home:'到河畔小屋做客',photo:'一起拍了张照片',mail:'收到一张明信片',
 party:'参加了街坊小聚',wish:'一起办完了心愿',gift:'收到一份礼物'
}
export const corners=['街角','河边','椰湾沙滩','榉树公园','风铃公园','北山','河畔小屋','桥头咖啡馆','旧河图书馆','暖泉浴场','窗边','广场']
export const keepsakes={lamp:'暖灯',herb:'薄荷盆栽',flower:'花瓶',shell:'贝壳风铃',toy:'木船',book:'故事书',apple:'果篮',star:'星图',tea:'茶壶',photo:'墙上的照片'}
export function memoryText(m){
  if(!m||!Object.hasOwn(pastimes,m.act)||!Number.isInteger(m.place)||!corners[m.place]||
    !Number.isInteger(m.sky)||!weather[m.sky]||!Number.isInteger(m.day)||m.day<1||m.day>999999)return ''
  const detail=Object.hasOwn(keepsakes,m.detail)?keepsakes[m.detail]:''
  return '第 '+m.day+' 天 · '+weather[m.sky]+' · '+corners[m.place]+' · '+pastimes[m.act]+(detail?'（'+detail+'）':'')
}
