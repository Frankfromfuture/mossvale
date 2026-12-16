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
const finishes={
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
  home:      ['chalet',  1, .05,'bwpwb','home','bed','ps'],
  mill:      ['atelier', 5,-.55,'gswfg','mill','sacks','ct'],
  school:    ['chalet', -2, .26,'bkmwb','lessons','school','tp'],
  inn:       ['salon',  13,-.38,'bwfwt','keys','lounge','sa'],
  stars:     ['lake',   -7, .48,'bwpwl','sky','scope','bp'],
  wood:      ['atelier', 8,-.81,'rgwwr','tools','wood','cb'],
  bread:     ['pastry', -1, .12,'dwkds','bread','oven','pc'],
  hall:      ['salon',   2,-.72,'bpwpb','ledger','clock','as'],
  post:      ['lake',  -11, .16,'mtwmm','mail','mail','cb'],
  clinic:    ['spa',    -4,-.58,'swpws','medicine','bed','ap'],
  bee:       ['chalet',  3, .37,'dswpg','honey','hive','tp'],
  flower:    ['garden', -6,-.18,'owwpo','blooms','plants','pa'],
  cafe:      ['salon',   1,-.66,'dkwfd','coffee','lounge','at'],
  books:     ['salon',  -5, .02,'bbwbt','books','books','ba'],
  shop:      ['chalet', 14,-.76,'gmdwg','goods','pantry','cp'],
  station:   ['lake',   11, .41,'mwtwm','ticket','bench','sc'],
  beacon:    ['lake',   10,-.49,'swwtg','lamp','lens','tc'],
  fish:      ['lake',   -8, .38,'dwksr','soup','range','sp'],
  bath:      ['spa',    12,-.92,'owwso','pool','linen','pt'],
  boat:      ['lake',    6, .13,'rpwrb','plans','boat','bc'],
  lodge:     ['chalet', -9, .55,'tfwwb','keys','bed','as'],
  sugar:     ['pastry',  4,-.76,'dwfrd','syrup','range','cp'],
  print:     ['atelier',-3,-.06,'rpwpb','prints','blocks','tc'],
  cloth:     ['garden',  5, .52,'swowr','dye','cloth','bp'],
  kiln:      ['atelier',-7,-.74,'ssfwr','clay','oven','sc'],
  herbal:    ['garden', 15,-.26,'oswso','herbs','herbs','pt'],
  chimes:    ['salon',   9, .13,'btwrs','chimes','bells','ab'],
  nets:      ['lake',   -2,-.36,'grwws','baskets','reeds','ct'],
  sails:     ['lake',   13, .39,'rwprg','sails','cloth','sb'],
  jamhouse:  ['pastry', -4, .48,'ddwko','jam','range','pc'],
  ranger:    ['chalet', 11,-.51,'rpwft','map','wood','bs'],
  tea:       ['garden', -7, .04,'owfsd','tea','lounge','ap'],
  luthier:   ['salon',  -6, .34,'brpwb','music','strings','ts'],
  studio:    ['garden',  8, .27,'opwwp','artist','easel','bt'],
  go:        ['salon',   7,-.4, 'btfwb','game','game','sa'],
  seedhouse: ['garden',-14,-.85,'owwwo','seed','plants','pc'],
  lens:      ['lake',   -9,-.82,'mpwwp','photos','camera','tb'],
  ice:       ['pastry',  3,-.54,'dwwkd','ice','lounge','pa'],
  shellshop: ['lake',  -10, .43,'spwss','shells','shells','bp'],
  almanac:   ['chalet', -1,-.61,'bpfwb','binding','books','ta'],
  farmstead: ['chalet',  1,-.36,'gwpwd','breakfast','stove','cs'],
  forge:     ['atelier',-13, .32,'rgfws','forge','ore','bc'],
  sawyer:    ['atelier', 6,-.84,'rwgrg','tools','planks','ct'],
  fieldlab:  ['garden',  2, .5, 'obwpb','specimen','press','pb'],
  canteen:   ['chalet', -5,-.7, 'dkfwg','stew','dining','ss'],
  nursery:   ['garden',-15, .16,'sowmg','seed','seedlings','cp'],
  dairy:     ['chalet',  8,-.64,'gwtdg','cheese','hay','bt'],
  loom:      ['atelier',-10,-.21,'srwrs','loom','spools','sb'],
  oven:      ['pastry',  5, .03,'dkwfg','oven','dough','pc'],
  bluehour:  ['salon',   1, .37,'vwkwv','cocktails','lounge','at'],
  fondue:    ['chalet', -7,-.29,'gdfwg','fondue','dining','sp'],
  pizzeria:  ['pastry', 13, .31,'wkfgw','pizza','oven','bp'],
  quaygrill: ['lake',  -11, .71,'dwowk','grill','dining','cp'],
  fairhall:  ['salon',  -8,-.86,'bwtwp','ledger','bench','ta']
}
export const styleFor=id=>styles[addresses[id][0]]
const suites=['bwpfb','owpws','bfwtb','swowp','pwtws','btwwb','bwpso','pfwwo','spwwb']
const hobbies=['letters','botany','stargazing','watercolour','journal','tea','sewing','music']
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
  const scheme=finishes[b.id]??styles[style]
  const upper=level?{...scheme,cloth:i%2?scheme.trim:scheme.accent,accent:scheme.cloth}:scheme
  return {style,scheme:upper,hand,desk,main,side:sideUnit,cabinet,
    wall:level?suites[i%suites.length]:wall,
    display:level?hobbies[i%hobbies.length]:display,feature:level?'bed':side,
    corners:level?corners[i%corners.length]:pair,rug:i%4}
}
