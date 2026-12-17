// Exterior trim, upholstery and joinery use one material schedule per address.
const palette=(name,wood,plaster,floor,cloth,trim,accent,tile=false)=>
  ({name,wood,plaster,floor,cloth,trim,accent,tile})
export const styles={
  chalet:palette('山地木屋',0x73432d,0xffe4b7,0xc18a56,0xb33c32,0x335d4e,0xf1b458),
  salon:palette('胡桃木沙龙',0x532f29,0xf0d5a0,0xa16c47,0x884156,0x284959,0xdcab58),
  lake:palette('湖畔别馆',0x815734,0xfff1cf,0xd3ab77,0x326181,0x366977,0xdd7046),
  garden:palette('花园暖房',0x806139,0xf6edc9,0xcbb586,0x527c54,0x386855,0xe47972,true),
  spa:palette('雪松温泉',0x88654a,0xf9eed7,0xe1ccb1,0x469184,0x38646a,0xc2815c,true),
  atelier:palette('山谷工坊',0x69442d,0xe6c49c,0xab7b55,0xb26430,0x394e50,0xe3b24f),
  pastry:palette('奶油甜品屋',0x975939,0xffe2bd,0xf1c492,0xb44d45,0x8f4237,0x698158,true)
}
// Local finishes keep the original floor plans and public room identities.
// Floor material, the upstairs desk and six local finishes.
// A run of # reserves that width for one built-in, without changing the aisle.
function finish(material,study,wood,plaster,floor,cloth,trim,accent){
  const tile=['check','mosaic','slate','brick'].includes(material)
  return {...palette(material,wood,plaster,floor,cloth,trim,accent,tile),material,study}
}
const finishes={
  home:finish('boards','letters',0x824d30,0xffebc4,0xc4925d,0x52756c,0x385f57,0xf8bd61),
  mill:finish('boards','journal',0x825233,0xf5d99c,0xc79959,0xc5832e,0x715439,0xffdb76),
  school:finish('parquet','lessons',0xa66838,0xf8e8b9,0xdba664,0x36967f,0x1b5652,0xffb444),
  inn:finish('runner','letters',0x603333,0xfde6b5,0xb88150,0xa32c43,0x60344b,0xf1be64),
  stars:finish('compass','stargazing',0x353453,0x657392,0x47506c,0x293564,0x172546,0xf4c973),
  wood:finish('boards','sketch',0x8a4f2c,0xe0ba86,0xbe8958,0x996440,0x50635a,0xf3ca69),
  bread:finish('check','tea',0xac6541,0xffeac3,0xf4cb8b,0xb24d33,0x9a5839,0xffca68),
  hall:finish('runner','ledger',0x594032,0xe5d9bb,0xc9b696,0x862d39,0x205461,0xf1c378),
  post:finish('check','letters',0x674833,0xffedc6,0xd7c9ac,0xbb3939,0x216483,0xffbf4d),
  bee:finish('mosaic','botany',0x915323,0xffefb3,0xecc681,0xf1a92b,0x70412c,0xffdd54),
  flower:finish('mosaic','botany',0x96704d,0xffe8df,0xd2dfb7,0xe98695,0x357865,0xffd176),
  cafe:finish('parquet','tea',0x57352b,0xefd4ad,0xaf7753,0x3a7266,0x763c2c,0xe2a958),
  books:finish('runner','binding',0x532f23,0xefd397,0xa17047,0x225948,0x782e31,0xe6b761),
  shop:finish('check','ledger',0x9b5b38,0xf9deab,0xd8c095,0x247c83,0xa83f28,0xeebb3b),
  station:finish('slate','tickets',0x553b34,0xefe6c5,0xbcc3bd,0x396c74,0x203947,0xffbd4b),
  beacon:finish('compass','map',0x466176,0xeaf6ff,0x8bafbe,0xb93b36,0x1d4f73,0xffda71),
  fish:finish('mosaic','tea',0x81533b,0xf0ebce,0x9cc9bc,0x235a79,0x116d77,0xf69554),
  bath:finish('mosaic','botany',0xb48358,0xeeebd4,0xa8d8cd,0x6dc8c1,0x3b837b,0xfbe4b0),
  boat:finish('boards','plans',0x784828,0xebdec5,0xb08c65,0x326988,0x214762,0xf5b94f),
  lodge:finish('kilim','map',0x593526,0xe1bc8b,0x98633d,0x962f2a,0x2e5343,0xeab062),
  sugar:finish('brick','tea',0x884130,0xf6c694,0xd29460,0xc9512c,0x883d21,0xffcf72),
  print:finish('slate','prints',0x4a3532,0xe8dfc5,0x9b9790,0x953d3c,0x323946,0xe1ad57),
  cloth:finish('mosaic','sewing',0x534343,0xe8e4d9,0x8bafbd,0x314b9a,0x203776,0x88d2df),
  kiln:finish('brick','clay',0x793f2d,0xeaba8b,0xbf805e,0xa1462b,0x357779,0xfac36e),
  herbal:finish('boards','botany',0x664630,0xdbe1b3,0xb7a365,0x758042,0x3a6042,0xaf87b9),
  chimes:finish('parquet','music',0x875a48,0xe6deef,0xc7af93,0x8766a6,0x416a7a,0xf1ce7f),
  nets:finish('boards','journal',0x94643c,0xeece91,0xc9a264,0xb7783a,0x4c7563,0xfacf6b),
  sails:finish('compass','sewing',0x835940,0xf8f3e2,0xc8b795,0x3b79a0,0x285477,0xe75739),
  jamhouse:finish('check','tea',0x9d4942,0xffe2c6,0xf7c8b4,0xad3655,0x85334b,0xf9a34e),
  ranger:finish('boards','map',0x5b432b,0xd9d4a4,0x9e8451,0x496331,0x2d5547,0xf4a353),
  tea:finish('tatami','tea',0x764f2d,0xebe4b1,0xc8bc77,0x688244,0x395a35,0xe8a35f),
  luthier:finish('parquet','music',0x512820,0xe7c292,0xb4794b,0x792336,0x402a39,0xecad50),
  studio:finish('boards','artist',0xac7752,0xfff6e1,0xe1c59b,0xe89450,0x417f96,0xdc5c64),
  go:finish('tatami','game',0x523328,0xf3e5c1,0xcfc287,0x384649,0x586346,0xcf8835),
  seedhouse:finish('brick','botany',0x8c6545,0xe7efc4,0xc99071,0x96bc69,0x49804c,0xff9d72),
  lens:finish('check','photos',0x533740,0xe3d8d3,0xd4c3b0,0x6e304f,0x373143,0xe17354),
  ice:finish('check','tea',0x528e94,0xfff4e3,0xd7eee7,0xee8c96,0x4ab2bd,0xffcf80),
  shellshop:finish('mosaic','sketch',0x927265,0xffede5,0xe3ceba,0xef9090,0x429698,0xfbdaa7),
  almanac:finish('kilim','binding',0x53322b,0xdec9a5,0xb99260,0x74406a,0x39385a,0xc99757),
  farmstead:finish('kilim','ledger',0x83482f,0xffdfae,0xc78748,0xb14433,0x456543,0xf2c268),
  forge:finish('slate','sketch',0x513631,0x978175,0x706a68,0x963e28,0x30313a,0xff8836),
  sawyer:finish('boards','plans',0x69412d,0xdcaf79,0xbf874a,0x956033,0x345854,0xf0a23d),
  fieldlab:finish('mosaic','specimen',0x7e6b46,0xe6edce,0xc1cbad,0x5f8763,0x2d5c52,0xe1b358),
  canteen:finish('slate','journal',0x6a3e2d,0xd6b585,0x908275,0xbd5627,0x453b36,0xf2b544),
  nursery:finish('boards','seed',0x86603c,0xf1e2ad,0xcab483,0x639c4d,0x316d55,0xf2b147),
  dairy:finish('check','ledger',0x977458,0xfdf5db,0xdfd2ab,0x6e9ec2,0x466b9c,0xe4be55),
  loom:finish('kilim','sewing',0x775143,0xf6daaf,0xb9835a,0x9f415b,0x2e6674,0xf6b048),
  oven:finish('brick','ledger',0x98472a,0xffd4a0,0xdc935f,0x9f3629,0x8b533f,0xffb145),
  fairhall:finish('runner','ledger',0x684831,0xefddac,0xb5a17c,0x30517c,0x5c3755,0xeabc4d),
  fondue:finish('kilim','tea',0x68382b,0xffddae,0xa26542,0xba3832,0x3d604c,0xffc65b),
  pizzeria:finish('check','tea',0x975031,0xffdeba,0xe6bd93,0xbe382b,0x4f7a43,0xffb74a),
  quaygrill:finish('boards','tea',0x875638,0xe6f3e6,0xbc9a73,0x256a91,0x235069,0xf58e46),
  clinic:palette('白瓷诊室',0xadbdc8,0xfaffff,0xe9f2f6,0xf4fbff,0x778897,0x96b2c6,true),
  bluehour:palette('蓝调酒廊',0x341937,0x211633,0x30213b,0x9c1559,0x58174b,0xf6b950,true)
}
// Island footprints, in local metres. The sign of a plan swaps the window
// and staircase sides. Align utility runs vertically but vary their use.
const islands=[
  [0,-.5,4.72,1.64], [0,-1.76,4.42,1.84],[-.66,.18,3.42,1.82],
  [.66,-1.33,3.28,2.02],[-1.22,-.69,1.93,4.14],[1.19,-.87,2.04,4.09],
  [0,-.72,3.02,2.48],[0,.46,4.38,1.75],[.48,-1.98,3.52,1.67],
  [0,-.44,1.91,3.62],[-.42,-1.1,3.9,1.73],[0,-.5,4.38,4.06],
  [0,-.46,4.32,2.02],[.59,.19,3.48,1.76],[-.7,-1.84,3.31,1.82]
]
// Scheme, plan, window bay offset, five back-wall bays, counter display,
// side furniture and the two low pieces beside the door. No random refurnishing.
const addresses={
  home:      ['chalet',  1, .05,'bwpwb','home','lounge','ps'],
  mill:      ['atelier', 5,-.55,'##wfg','mill','sacks','ct'],
  school:    ['chalet', -2, .26,'b###b','lessons','school','tp'],
  inn:       ['salon',  13,-.38,'bw##f','keys','lounge','sa'],
  stars:     ['lake',   -7, .48,'w###b','sky','scope','bp'],
  wood:      ['atelier', 8,-.81,'###wr','tools','wood','cb'],
  bread:     ['pastry', -1, .12,'d##ws','bread','oven','pc'],
  hall:      ['salon',   2,-.72,'b###b','ledger','clock','as'],
  post:      ['lake',  -11, .16,'m##wm','mail','mail','cb'],
  clinic:    ['spa',    -4,-.58,'swpws','medicine','bed','ap'],
  bee:       ['chalet',  3, .37,'###ws','honey','hive','tp'],
  flower:    ['garden', -6,-.18,'oww##','blooms','plants','pa'],
  cafe:      ['salon',   1,-.66,'d##fw','coffee','lounge','at'],
  books:     ['salon',  -5, .02,'bb##b','books','books','ba'],
  shop:      ['chalet', 14,-.76,'g##wg','goods','pantry','cp'],
  station:   ['lake',   11, .41,'###tw','ticket','bench','sc'],
  beacon:    ['lake',   10,-.49,'s##wt','lamp','lens','tc'],
  fish:      ['lake',   -8, .38,'wk###','soup','range','sp'],
  bath:      ['spa',    12,-.92,'o##wo','pool','linen','pt'],
  boat:      ['lake',    6, .13,'###wb','plans','boat','bc'],
  lodge:     ['chalet', -9, .55,'wf##b','keys','bed','as'],
  sugar:     ['pastry',  4,-.76,'dwf##','syrup','range','cp'],
  print:     ['atelier',-3,-.06,'r###b','prints','blocks','tc'],
  cloth:     ['garden',  5, .52,'###ws','tailor','cloth','bp'],
  kiln:      ['atelier',-7,-.74,'swf##','clay','oven','sc'],
  herbal:    ['garden', 15,-.26,'o###s','herbs','herbs','pt'],
  chimes:    ['salon',   9, .13,'##wtb','chimes','bells','ab'],
  nets:      ['lake',   -2,-.36,'g##ws','baskets','reeds','ct'],
  sails:     ['lake',   13, .39,'###wr','sails','cloth','sb'],
  jamhouse:  ['pastry', -4, .48,'d##wd','jam','range','pc'],
  ranger:    ['chalet', 11,-.51,'###ft','map','wood','bs'],
  tea:       ['garden', -7, .04,'owf##','tea','lounge','ap'],
  luthier:   ['salon',  -6, .34,'b###w','music','strings','ts'],
  studio:    ['garden',  8, .27,'###ow','artist','easel','bt'],
  go:        ['salon',   7,-.4, '##ftb','game','game','sa'],
  seedhouse: ['garden',-14,-.85,'o##ww','seed','plants','pc'],
  lens:      ['lake',   -9,-.82,'m###p','photos','camera','tb'],
  ice:       ['pastry',  3,-.54,'dww##','ice','lounge','pa'],
  shellshop: ['lake',  -10, .43,'s###s','shells','shells','bp'],
  almanac:   ['chalet', -1,-.61,'bpf##','binding','books','ta'],
  farmstead: ['chalet',  1,-.36,'gw##d','breakfast','stove','cs'],
  forge:     ['atelier',-13, .32,'##fws','forge','ore','bc'],
  sawyer:    ['atelier', 6,-.84,'##wrg','planes','planks','ct'],
  fieldlab:  ['garden',  2, .5, 'o###b','specimen','press','pb'],
  canteen:   ['chalet', -5,-.7, 'dkf##','stew','dining','ss'],
  nursery:   ['garden',-15, .16,'s##mg','seed','seedlings','cp'],
  dairy:     ['chalet',  8,-.64,'##gtd','cheese','hay','bt'],
  loom:      ['atelier',-10,-.21,'s###s','loom','spools','sb'],
  oven:      ['chalet',  5, .03,'ggw##','goods','pantry','pc'],
  bluehour:  ['salon',   1, .37,'vwkwv','cocktails','lounge','at'],
  fondue:    ['chalet', -7,-.29,'gdf##','fondue','dining','sp'],
  pizzeria:  ['pastry', 13, .31,'##fgw','pizza','oven','bp'],
  quaygrill: ['lake',  -11, .71,'d###k','grill','dining','cp'],
  fairhall:  ['salon',  -8,-.86,'bw##p','ledger','bench','ta']
}
export const styleFor=id=>styles[addresses[id][0]]
// Homes use the occupants' work and interests for their shelves and textiles.
const studies={
  botany:['oowso','boards'],seed:['owwog','parquet'],specimen:['obwpo','boards'],
  letters:['bmwpb','bedroom'],lessons:['bbwpb','parquet'],tickets:['bwtwm','runner'],
  ledger:['btwwb','runner'],sketch:['brpwb','boards'],journal:['bwpfb','bedroom'],
  map:['rpwwb','compass'],stargazing:['bwpwb','compass'],plans:['rpwpb','boards'],
  tea:['swowp','tatami'],sewing:['srwos','kilim'],music:['btwrb','parquet'],
  artist:['opwwp','parquet'],prints:['brpws','boards'],photos:['mpwwp','bedroom'],
  binding:['bbfwb','runner'],clay:['ssfwo','boards'],game:['btwwb','tatami']
}
const suites=['bwpfb','owpws','bfwtb']
const corners=['at','ps','sb','tp','bs','pa','ca','ap','tb','st','pc','ba']
export function furnishing(b,level){
  const [style,plan,offset,wall,display,side,pair]=addresses[b.id]
  const hand=Math.sign(plan),n=Math.abs(plan),i=b.i+level*13
  const [x,y,w,d]=islands[n-1]
  const middle={x:x*hand,y,w,d}
  const wing={x:-5.06*hand,y:offset,w:2.14,d:4.22}
  const desk={x:5.16*hand,y:.24+((b.i*3)%7-3)*.23,w:1.94,d:3.32}
  if(b.id==='home')desk.y=.24
  const swap=level===1&&([2,5,6,8,13].includes(n)&&b.i%3!==2||b.id==='beacon')
  const main=swap?wing:middle,sideUnit=swap?middle:wing
  // Upstairs, split the work bay into a writing desk and a separate end
  // cabinet. Their combined footprint keeps the circulation path below.
  let cabinet
  if(level){
    const along=main.w>main.d?'x':'y',size=along==='x'?'w':'d'
    const sign=i%2?1:-1,span=i%3===0?1.14:.92
    cabinet={...main,[size]:span,[along]:main[along]+sign*(main[size]-span)/2}
    main[size]-=span+.06
    main[along]-=sign*(span+.06)/2
  }
  const scheme=finishes[b.id]
  const [shelves,material]=studies[scheme.study]??[]
  const upper=level&&material?{...scheme,cloth:i%2?scheme.trim:scheme.accent,accent:scheme.cloth,
    material:b.id==='inn'?'runner':material,tile:false}:scheme
  return {style,address:b.id,scheme:upper,hand,desk,main,side:sideUnit,cabinet,
    wall:level?(b.id==='inn'?suites[level-1]:shelves??wall):wall,
    display:level?(scheme.study??'letters'):display,feature:level?'bed':side,
    corners:level?corners[i%corners.length]:pair,rug:i%4}
}
