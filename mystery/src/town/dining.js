// Locations use the current street grid. Append the new addresses after the
// original roster so the saved room, job and roof identifiers stay stable.
export const diningRooms=[
  {id:'bluehour',name:'蓝调小酒吧',x:5.5,y:-12.5,w:6.5,lane:-9,
    style:'cafe',wall:0xe4b998,roof:0x374456,awning:0x76283f,
    sign:'BAR',counter:'黄铜吧台',side:'丝绒卡座',story:'靠墙那台唱机正放着一张旧爵士唱片。唱片封套上印着钟楼广场。',
    desc:'今晚的特调加了拍过的薄荷叶。杯沿那片青苹果，先蘸一点海盐再吃。',menu:[
      ['orchardFizz','青苹果气泡饮',5,8],['currantSour','黑醋栗特调',7,11]
    ]},
  {id:'fondue',name:'雪绒花奶酪锅',x:-9,y:-30.5,w:8,lane:-23.5,
    style:'bread',wall:0xffe6b2,roof:0x833829,awning:0xb22d2b,
    sign:'FONDUE',counter:'红铜奶酪锅',side:'壁炉长桌',story:'长叉的木柄各刻着一种山花。桌角那把刻着雪绒花的留给最后到的客人。',
    desc:'两种山地奶酪在铜锅里慢慢融化。拿长叉扎住面包，贴着锅底划个八字。',menu:[
      ['alpinePot','双酪面包锅',13,22],['rosti','金黄土豆饼',8,13]
    ]},
  {id:'pizzeria',name:'松果窑烤披萨',x:43.5,y:-32,w:7.5,lane:-27.5,
    style:'cafe',wall:0xffdcaa,roof:0xa84f36,awning:0x356448,
    sign:'PIZZA',signLift:1.05,counter:'橄榄木餐台',side:'红砖烤窑',story:'第一张披萨出炉时，炉边的小铜铃会响两声。',
    desc:'面团昨晚就揉好了。窑火把饼边烤出一圈小焦斑，出炉才撒上罗勒。',menu:[
      ['basilPie','番茄罗勒披萨',10,16],['porciniPie','山菌白酱披萨',12,20]
    ]},
  {id:'quaygrill',name:'白帆海鲜烧烤',x:-40.5,y:38,w:7.5,lane:43.5,
    style:'fish',wall:0xe4e3c4,roof:0x315465,awning:0x207584,
    sign:'GRILL',counter:'炭火烤架',side:'海蓝双人座',story:'窗台上摆着两枚帆船赛的奖杯。潮水涨起来时，从这里正好看见终点。',
    desc:'今天送来的是银皮鳟鱼。厨师把鱼皮烤脆，再挤几滴柠檬汁。',menu:[
      ['lemonTrout','柠檬烤鳟鱼',14,24],['scallops','香草烤扇贝',9,15]
    ]}
]
export const menus=Object.fromEntries(diningRooms.map(b=>[b.id,b.menu.map(([id])=>id)]))
