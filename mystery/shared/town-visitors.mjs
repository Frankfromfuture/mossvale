// Upper floors only. Street-level business remains open to everyone.
export const guestHouses=['home','inn','lodge','almanac','print','chimes','sails','lens','kiln']
// One booking per satellite per cycle. Hotel rooms here are preferences.
// The front desk assigns a free key and holds it until the visitor leaves.
const specialty={1:'lodge',6:'almanac',10:'kiln',15:'chimes',18:'sails',23:'lens',29:'print'}
export const guestFloors=3
export const roomsPerFloor=4
export const roomNumber=(level,index)=>(level+1)*100+index+1
export const hotelKeys=Array.from({length:guestFloors*roomsPerFloor},(_,i)=>roomNumber(1+Math.floor(i/roomsPerFloor),i%roomsPerFloor))
const interests=[
 ['美食、逛集','bread','bread','尝一尝新出炉的面包','沿街的麦香把我引到这儿来了。那家面包房哪一炉最好吃？'],
 ['花草、园艺','flower','flower','挑一束花','窗台上的花开得真好。这儿的人都自己种花吗？'],
 ['陶艺、手作','rock','kiln','看师傅拉坯','我喜欢看陶轮上那团泥慢慢变成一只杯子。'],
 ['山景、摄影','apple','lens','挑选风景照','我想拍一张山和屋顶都在画面里的照片。你知道哪儿视野好吗？'],
 ['阅读、散步','book','books','翻看河岸志','我出门总爱找当地人写的书。你读过这里的河岸志吗？'],
 ['看海、垂钓','fish','boat','看船进港','我想在岸边坐一会儿，等第一条渔船回来。'],
 ['音乐、咖啡','flower','luthier','听人试琴','我喜欢隔着咖啡馆的玻璃听街上的乐声。'],
 ['绘画、河景','paper','studio','画一张河景','我带了几张空白明信片，想把这儿的老桥画下来。']
]
const characters=[
 '慢热，喜欢留意光影和声音，先说一个细节再说感受',
 '健谈，爱跟人打听当地的小店，开心时会接着问一句',
 '好奇，喜欢弄明白手艺和风俗的来历，爱追问缘由',
 '性子爽快，喜欢直说哪儿值得再去，遇到拥挤会想换地方',
 '随和，喜欢慢慢走，常想起和家人出游的趣事',
 '幽默，爱拿旅途中的小意外打趣，对气味和口感很敏锐'
]
// Names and ids remain stable across stays and existing photo albums.
const roster=[
 ['麦芽','女',25,3,2,0],['云婶','女',54,4,3,1],['陶青','男',32,3,1,2],['松露','女',27,5,2,0],
 ['芋头','男',22,2,1,6],['阿绿','女',30,3,2,1],['小檀','女',24,1,3,4],['银禾','女',38,4,2,7],
 ['叶婆婆','女',73,3,3,5],['荞子','女',29,4,1,0],['贝安','男',31,2,2,2],['蓝溪','女',34,5,3,1],
 ['乔风','男',39,4,2,3],['陆岩','男',42,3,1,2],['南星','男',26,2,2,3],['满枝','女',47,3,3,1],
 ['初九','男',21,1,1,3],['文杏','女',33,4,3,4],['阿槐','男',56,3,2,5],['桃夭','女',28,5,1,0],
 ['兰姨','女',56,4,3,3],['七巧','女',36,3,2,4],['乌米','女',23,2,3,7],['季川','男',44,4,1,5],
 ['飞絮','女',32,3,2,3],['远山','男',48,5,3,5],['竹芽','女',26,2,1,1],['米糕','男',24,3,2,7],
 ['栗伯','男',68,4,2,6],['莲生','男',35,3,1,2],['石榴','女',31,5,3,6],['星子','女',27,2,2,6]
]
export const dayVisitors=roster.map(([name,gender,age,stars,nights,k],i)=>{
  const [likes,want,visit,task,line]=interests[k]
  const home=specialty[i]||'inn'
  const room=home==='inn'?roomNumber(1+i%guestFloors,Math.floor(i/guestFloors)%roomsPerFloor):null
  return {id:'roamer'+i,name,gender,age,stars,nights,likes,want,visit,interestTask:task,line,
    personality:characters[(i*5+k)%characters.length],home,room}
})
export const starsOf=p=>'★'.repeat(p.stars)+'☆'.repeat(5-p.stars)

// The server and the offline dialogue use the same finite set of impressions.
const stops={
  home:'河畔民宿的咖啡馆里飘着现磨咖啡的香味',
  bread:'面包房里飘着刚出炉的麦香',flower:'花铺的橱窗里摆着一排鲜花',kiln:'赤陶窑里透出暖光',
  lens:'照相馆里挂着晾晒的照片',books:'图书馆窗边很适合看书',boat:'船坞边停着一排小船',
  luthier:'琴行的木头琴箱很漂亮',studio:'画室里摆着河景写生',bluehour:'酒吧里有老唱片的声音',
  fish:'食堂里有鱼汤的香味',fondue:'奶酪锅的香气很浓',pizzeria:'披萨店的砖窑烤得人暖洋洋的',
  quaygrill:'海边的烤架上有柠檬和炭火的香味'
}
const scenes=['沿街的小店挨得近','河边能听到水声','海风里有一点咸味','公园里有树叶的沙沙声',
  '山坡望出去能看见屋顶','广场上能听到报时的钟声','坐在室内，街上的声音轻了些','在楼上的客房歇脚']
const skyNotes=['日头正好','云影在山坡上慢慢挪','雨点落在屋檐上','雪把远处的声音都压低了','外面雷雨声很响','雾里只看得见近处的屋顶']
export function impressions(p,state){
  const v=state.trip||{}
  const here=Number.isInteger(v.scene)&&scenes[v.scene]
  const last=Object.hasOwn(stops,v.stop)?stops[v.stop]:''
  const night=state.minute>=1120||state.minute<360
  const air=!state.sky&&night?'街灯亮着':skyNotes[state.sky]
  return {here,last,air,crowd:v.busy===true?'附近人声热闹':'周围人不多',
    feeling:v.busy===true?(/健谈|幽默/.test(p.personality)?'我挺喜欢这种热闹劲儿。':'我想再找个清静点儿的去处。'):
      /好奇|健谈/.test(p.personality)?'你平时最爱往哪儿走？':'在这儿慢慢逛很舒服。'}
}
