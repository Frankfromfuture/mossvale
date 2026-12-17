// Miniatures use the same 44-unit ink drawings as the inventory. Draw each
// shop's sign and merchandise in front of the windows, clear of the roofline.
import {path,fill,line,oval,dot,group,shine,itemDrawing} from './item-art.js'

const ink='#472e39',paper='#fffbe6',cream='#ffde9a',butter='#fff384',gold='#ffb72e',
  red='#e54a39',wine='#a02e3a',pink='#ff978e',teal='#238987',pine='#225648',
  green='#65af43',lime='#bcde56',blue='#3476a5',sky='#8addf1',ice='#e4ffff',
  plum='#785181',slate='#495579',wood='#b56137',oak='#e8a259',brown='#804032'
const svg=(cls,body)=>'<svg class="px '+cls+'" viewBox="0 0 44 44" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">'+body+'</svg>'
const at=(x,y,k,body)=>group('translate('+x+' '+y+') scale('+k+')',body)
const box=(x,y,w,h,c,r=0,s=ink,t=1.7)=>'<rect x="'+x+'" y="'+y+'" width="'+w+'" height="'+h+'" rx="'+r+'" fill="'+c+'" stroke="'+s+'" stroke-width="'+t+'"/>'
const round=(x,y,r,c)=>oval(x,y,r,r,c)
const shadow=oval(22,39,20,2.4,'#50233432','none')
const panes=box(0,0,9,10,sky,1)+fill(ice,'M1 6L6 1H8L1 8Z')+line(ink,'M4.5 1V9M1 5H8',1.35)
const door=path('M0 13V4C0-1 9-1 9 4V13Z',wood)+fill(brown,'M5 2Q8 2 8 5V12H5Z')+dot(6.6,8,1.1,butter)
const chimney=box(27,4,6,12,wood)+box(26,3,8,4,oak,1)
const clock=round(22,12,6.3,paper)+line(ink,'M22 8V12L25 14',1.9)+dot(22,12,1.1,red)
const shrub=path('M2 38Q0 32 5 32Q6 26 10 30Q16 30 13 38Z',green)+dot(7,32,1.7,lime)
const spruce=path('M8 8L2 20H5L1 28H5L1 36H15L11 28H15L11 20H14Z',teal)+line(pine,'M8 19V34',2)+line(lime,'M6 18L8 14M5 26L8 22')
const flag=line(brown,'M22 4V13',2)+path('M22 2L33 5L22 9Z',red)
const smoke=line('#79a4ae','M10 13C5 7 14 7 10 2M17 12C13 9 20 6 17 4',2.3)
function gable(roof,wall,top=chimney){
  return top+path('M6 20L20 7L35 20V38H6Z',wall)+fill('#6b354038','M7 20L20 7L34 20V25L20 14L7 25Z')+
    path('M2 19L20 4L39 19L36 23L20 10L5 23Z',roof)+line('#fff6cf','M7 17L20 6L29 13',1.4)+
    round(20,18,3.2,sky)+dot(19,17,1,ice)+at(10,25,1,door)+at(22,25,.9,panes)+
    line(ink,'M4 38H37',2.2)
}
function shop(c,wall=cream){
  return box(5,11,31,27,wall,1.5)+box(7,6,27,8,c,2)+line(paper,'M12 10H25',1.8)+
    at(9,24,1.06,door)+at(22,24,1.1,panes)+
    path('M3 18L7 12H34L38 18V21H3Z',paper)+
    [0,1,2,3,4].map(i=>group('translate('+i*7+' 0)',
      path('M3 18Q3 25 10 21V18L'+(12-i*1.8)+' 12H'+(7-i*1.8)+'Z',i%2?paper:c,ink,1.2))).join('')+
    line(ink,'M3 38H38',2.4)
}
function shed(roof,wall=oak){
  return chimney+box(5,15,31,23,wall,1)+fill('#85433b44','M6 16H35V24L6 29Z')+
    path('M2 20L7 8H31L38 19V22H2Z',roof)+line('#fff4d486','M9 17L12 10M16 17L18 10M23 17V10M29 17L28 10',1.6)+
    box(8,25,12,13,brown)+line(cream,'M10 27L18 36M18 27L10 36',1.6)+at(23,26,.9,panes)+line(ink,'M3 38H38',2)
}
function arcade(roof,wall,top){
  return box(5,15,34,22,wall,1)+fill('#6c303833','M6 17H38V23H6Z')+
    at(17,23,1.1,door)+at(9,24,.66,panes)+at(29,24,.66,panes)+
    path('M2 19L7 10H37L42 19Z',roof)+line(paper,'M9 13H34',1.3)+
    box(3,36,38,3,paper,1)+top
}
const pediment=path('M3 18L22 5L41 18Z',cream)+line(red,'M5 16L22 4L39 16',3)
const pillars=[7,14,27,34].map(x=>box(x,19,3,17,paper,0,ink,1.35)).join('')
const townHall=arcade(red,cream,pediment+pillars+clock)
const chalet=gable(red,cream)+shrub+at(27,9,.95,spruce)
const hotel=box(4,11,34,27,cream,1.5)+path('M2 13L7 5H35L40 13Z',red)+line(pink,'M9 8H30',2)+
  [8,20].map(x=>at(x,16,.75,panes)+at(x,27,.75,panes)).join('')+box(30,9,11,26,teal,2)+
  line(paper,'M33 16V28M38 16V28M33 22H38',2.1)+line(brown,'M2 38H41',2)
const windmill=path('M10 38L15 13H29L34 38Z',cream)+path('M11 15L22 5L33 15Z',red)+at(18,27,.85,door)+
  [0,90,180,270].map(a=>group('rotate('+a+' 22 19)',line(ink,'M22 19L9 6',2.5)+path('M6 8L11 3L20 12L15 17Z',paper)+line(oak,'M11 7L16 12',2))).join('')+
  round(22,19,3.6,gold)+shrub
const beacon=path('M4 38L11 32L18 34L27 32L38 38Z',slate)+path('M13 37L17 13H27L31 37Z',paper)+
  fill(red,'M16 20L27 15L28 21L15 27ZM15 31L28 25L29 31L14 37Z')+
  box(15,8,14,8,butter)+line(ink,'M19 8V15M25 8V15M12 16H32',2)+path('M12 8L22 2L32 8Z',red)+
  line(gold,'M4 12H10M34 12H40',2.5)+line(blue,'M2 39Q8 42 14 39Q20 42 26 39Q32 42 41 39',2.4)
const observatory=box(7,21,28,17,cream)+path('M5 22C5 0 37 0 37 22Z',teal)+
  path('M14 20Q14 6 22 6Q27 7 27 22Z',slate)+box(4,20,34,4,sky,1)+at(15,26,.9,door)+
  group('rotate(-34 26 12)',box(21,10,17,6,gold)+box(36,8,4,10,blue,1))+shine(6,7)+shrub
const hothouse=path('M4 37V19L14 6H30L40 19V37Z',sky)+fill(ice,'M5 27L23 7H29L5 34ZM23 36L39 19V23L28 36Z')+
  line(teal,'M4 19H40M12 37V19L18 7M22 36V7M32 36V19L26 7',2)+box(3,35,38,4,pine,1)+shrub
const kiln=chimney+path('M4 38V24Q4 11 20 11Q36 11 36 24V38Z','#ce6943')+
  line(brown,'M7 19H33M5 25H35M11 19V25M20 13V19M27 19V25')+
  path('M11 38V30C11 18 29 18 29 30V38Z',ink)+fill('#ff7536','M13 37Q11 31 16 29L18 33L21 25Q28 30 26 37Z')+dot(20,34,3,butter)

// Merchandise, tools and signs drawn at full scale before fitting to the storefront.
const handSaw=path('M3 23L29 8L36 20L9 36L8 31L4 32Z',ice)+line(blue,'M9 24L27 14',2)+
  path('M25 8L34 4L42 16L32 23Z',oak)+path('M31 10L34 9L37 15L34 16Z',ink)
const hammer=group('rotate(38 22 21)',box(18,11,8,31,oak,3)+box(6,5,31,13,slate,2)+line(ice,'M9 9H31',2.2)+box(5,5,6,14,sky,1))
const camera=box(4,11,36,26,slate,4)+box(12,6,17,7,blue,2)+box(5,14,34,7,ice,0,ink,1.2)+
  round(23,25,11,teal)+round(23,25,7,ink)+dot(25,22,3,ice)+dot(34,17,2,red)
const envelope=box(3,9,38,27,paper,3)+line(oak,'M5 34L19 21M39 34L25 21',2)+
  path('M3 11L22 26L41 11V9H3Z',cream)+round(22,25,5,red)+dot(21,23,1.5,paper)
const cross=path('M15 4H29V15H40V29H29V40H15V29H4V15H15Z',red)+line(pink,'M18 11V19H11',2.8)
const jersey=path('M13 6H16Q22 15 28 6H31L42 15L35 24L31 21V40H13V21L9 24L2 15Z',blue)+
  line(ice,'M13 7Q21 20 31 7M15 34H29M32 16L37 20',2.9)+fill(gold,'M23 19H29V25L26 27L23 25Z')
const note=path('M13 31V10L37 4V28H32V13L18 16V34Z',plum)+oval(11,34,8,6,red)+oval(30,29,8,6,red)+line(pink,'M7 33L12 31M27 28L32 26',2.6)
const palette=path('M22 3C-6 4-2 42 21 41C29 40 21 25 32 28C46 30 43 3 22 3Z',cream)+
  round(12,16,4,teal)+round(22,10,3.5,red)+round(12,27,4,gold)+round(31,17,3.6,blue)+dot(21,21,3,paper)
const board=box(4,5,36,34,oak,2)+line(brown,'M12 6V38M22 6V38M32 6V38M5 12H39M5 22H39M5 32H39',1.45)+
  round(12,12,5,paper)+round(22,22,5,ink)+round(32,12,5,ink)+round(32,32,5,paper)+dot(20,20,1.5,ice)
const bell=path('M6 31L10 26V18Q10 9 19 7V3H25V7Q34 10 34 18V26L38 31Z',gold)+
  path('M17 32Q22 43 27 32Z',oak)+line(paper,'M15 22V16L19 12',3)+line(brown,'M9 27H35',2)
const snow=line(blue,'M22 3V41M5 12L39 32M5 32L39 12M15 7L22 13L29 7M15 37L22 31L29 37M6 20L13 17L12 9M38 24L31 27L32 35M6 24L13 27L12 35M38 20L31 17L32 9',3.3)+round(22,22,5,ice)
const hive=path('M4 35Q1 29 6 26Q1 20 10 16Q7 9 16 9Q22 0 28 9Q36 9 34 16Q42 19 38 26Q43 29 39 35Z',gold)+
  line(wood,'M10 16H34M6 25H37M16 9H28',2.2)+path('M16 35V30Q22 21 28 30V35Z',brown)+line(brown,'M2 36H42',3)
const sheep=path('M10 22L1 16Q1 30 13 28M34 22L43 16Q43 30 31 28',pink)+oval(22,25,14,15,cream)+
  path('M10 21Q-1 14 9 9Q11 2 19 6Q25 0 31 7Q43 9 37 20Q31 24 27 19Q20 25 17 19Z',paper)+
  dot(16,27,2.1,ink)+dot(28,27,2.1,ink)+oval(22,33,5,3,pink,ink,1.1)
const flames=path('M22 2C27 14 43 19 36 33C29 48 3 40 6 23L13 13L15 22Z',red)+fill(gold,'M22 17Q42 40 20 38Q12 34 16 27L20 31Z')
const basket=path('M4 17H40L35 37H9Z',oak)+line(brown,'M8 23H36M9 29H35M13 19L16 35M22 19V35M31 19L28 35',2)+
  path('M3 14H41V19H3Z',cream)+line(ink,'M11 14Q22 -4 33 14',3)
const bowl=path('M3 19H41Q39 38 22 38Q5 38 3 19Z',red)+oval(22,19,19,5,butter)+line(cream,'M9 29H35',2)+
  line(green,'M12 18L16 20M24 17L27 20',2.7)+line(brown,'M22 18L35 3M26 19L41 7',2.6)+line(teal,'M9 13Q16 10 10 5M17 11Q22 7 18 3',2)
const printed=box(4,4,36,36,wood,2)+box(8,8,28,28,sky)+dot(28,15,4,butter)+path('M8 31L19 15L25 25L30 20L36 30V36H8Z',teal)+fill(ice,'M15 23L19 17L22 23L19 21Z')
const train=box(6,3,32,33,teal,7)+box(10,10,24,13,ice,2)+line(ink,'M22 10V23M14 36L9 42M30 36L35 42',3)+
  line(gold,'M17 7H27',2)+round(14,29,3,butter)+round(30,29,3,butter)+line(ink,'M13 40H31',1.8)
const station=arcade(teal,cream,clock)+at(18,16,.62,train)
const clinic=arcade('#90bace',paper,box(12,3,20,18,paper,2)+at(14,3,.38,cross))
const bath=shed(teal,cream)+at(10,1,.87,smoke)+oval(26,33,15,7,sky)+line(ice,'M15 33Q22 30 28 33T39 33',2.2)+at(21,13,.82,smoke)
const tavern=shop(slate,'#e9b194')+path('M23 21H42L33 31V38H37V41H27V38H31V31Z',ice)+fill(wine,'M26 24H39L32 30Z')+round(37,21,3,gold)
const logs=round(29,36,4,oak)+round(37,36,4,oak)+round(33,29,4,cream)+
  dot(29,36,1.6,wood)+dot(37,36,1.6,wood)+dot(33,29,1.6,wood)
const openBook=path('M3 11Q12 8 22 15Q31 8 41 11V37Q31 34 22 40Q12 34 3 37Z',teal)+
  path('M5 7Q13 5 22 11Q31 5 39 7V32Q29 30 22 36Q15 30 5 32Z',paper)+line(brown,'M22 12V35M9 14L17 16M9 20L17 22M9 26L15 27M27 25L35 22',1.7)

// Keep tall signs to the right of the doorway.
const front=(house,detail,k=.61,x=17,y=16)=>house+at(x,y,k,detail)
const cargo=(house,key,k)=>front(house,itemDrawing(key),k)
const places={
  square:at(0,0,.76,spruce)+box(12,13,20,25,cream)+path('M8 15L22 3L36 15Z',red)+
    at(0,6,1,clock)+at(18,26,.94,door)+at(28,1,1,spruce)+box(4,37,36,3,oak,1),
  park:oval(22,36,20,4,lime)+at(27,0,1,spruce)+box(10,17,5,20,oak,1)+
    path('M4 24Q-1 18 5 13Q4 3 13 3Q22 3 21 13Q29 22 19 26Q12 29 4 24Z',green)+
    line(lime,'M8 14Q8 8 13 8',2.6)+box(21,27,17,5,oak,1)+box(19,33,21,3,wood,1)+line(ink,'M23 36V39M36 36V39',2),
  beach:round(34,10,6,gold)+oval(22,34,20,6,sky)+oval(17,33,15,5,cream)+
    line(ink,'M24 6L15 33',3)+path('M4 16Q24 -8 37 26L26 21L15 18Z',red)+
    path('M15 18Q20 8 24 7Q28 12 26 21Z',paper)+line(ice,'M24 36Q27 34 30 36T37 36',1.8),
  home:chalet,mill:windmill,school:arcade(wood,'#ffcb68',flag+at(14,7,.37,bell)),
  inn:hotel,stars:observatory,wood:front(shed(slate),hammer),
  bread:cargo(shop(red),'bread'),hall:townHall,post:front(arcade(slate,oak,flag),envelope),
  clinic,bee:front(gable(wood,gold),hive),flower:cargo(shop('#e35c78','#ffcbc2'),'flower'),
  cafe:cargo(shop(teal),'tea'),books:front(arcade(blue,cream,pediment),openBook),
  shop:front(shop('#ed702c'),basket),station,beacon,fish:cargo(shop(blue,oak),'fish'),
  bath,boat:cargo(shed(brown),'toy'),lodge:gable(slate,oak)+line(ice,'M5 18L20 5L31 14',2.6)+shrub+logs,
  sugar:cargo(shed(red,cream),'honey'),print:front(shed(teal),printed),cloth:front(shop(blue,paper),jersey),
  kiln:front(kiln,path('M10 6H34L31 14C49 28 32 40 22 40C10 40-3 26 13 14Z','#ce6a39')+
    line(cream,'M12 10H32M10 23H34M13 30H31',2.7),.47,23,20),
  herbal:cargo(shop(pine),'herb'),chimes:front(gable(red,paper,flag),bell),
  nets:front(shed(blue,'#deb887'),basket),sails:cargo(shop(teal,paper),'toy'),
  jamhouse:cargo(gable(red,cream),'jam'),ranger:shed(pine,oak)+at(1,-1,.9,flag)+at(24,0,1.13,spruce),
  tea:cargo(gable(teal,cream),'teaLeaf'),luthier:front(shop(wood,'#ffd499'),note),
  studio:front(gable(plum,paper),palette),go:front(gable(slate,cream)+at(0,0,.74,spruce),board),
  seedhouse:cargo(hothouse,'crocus'),lens:front(shop(slate,oak),camera),ice:front(shop('#43b6c4',ice),snow),
  shellshop:cargo(shop('#e5745b',paper),'shell'),almanac:cargo(gable(slate,ice)+line(paper,'M6 16L20 5L35 17',3),'book'),
  farmstead:front(gable(red,oak)+shrub,itemDrawing('wheat')),forge:front(shed(slate,'#ad6547'),flames),
  sawyer:front(shed(pine),handSaw),fieldlab:cargo(arcade(pine,cream,at(12,0,.45,printed)),'morel'),
  canteen:front(shed(wood),bowl),nursery:cargo(shop(green),'seed'),dairy:front(shed(red,paper),sheep),
  loom:cargo(shed(slate,oak),'cloth'),oven:front(shop(green,oak),basket),
  fairhall:arcade(teal,cream,pillars+flag+box(11,11,22,8,red,1)+line(gold,'M15 15H29',2)),
  bluehour:tavern,fondue:cargo(gable(wine,paper),'alpinePot'),
  pizzeria:cargo(shop(red,paper),'basilPie'),quaygrill:cargo(shop(blue,ice),'lemonTrout')
}

const island=path('M3 10L15 4L29 9L41 4V34L29 40L15 35L3 40Z',lime)+
  fill(sky,'M4 16L15 9L29 16L40 10V17L29 23L15 16L4 24Z')+
  line(pine,'M15 5V34M29 10V38',1.3)+line(paper,'M7 31L16 22L26 28L38 22',3)+
  path('M30 29Q15 13 25 7Q31 2 37 8Q42 15 30 29Z',red)+round(30,13,3.9,paper)
const village=at(0,1,.74,gable(teal,cream))+at(16,10,.72,gable(red,paper))+shrub
const shopping=path('M7 13H34L38 39H4Z',gold)+path('M28 13H35L41 36L35 39H26Z',oak)+
  line(ink,'M13 17V10Q13 2 19 2Q25 2 25 10V17',2.7)+
  dot(13,17,1.6,brown)+dot(25,17,1.6,brown)+path('M11 26Q11 20 17 23Q24 19 24 26L17 33Z',red)
const key=group('rotate(41 27 27)',box(24,23,6,18,gold,1)+box(28,34,7,5,gold)+
  round(27,18,9,gold)+round(27,18,3,paper)+line(paper,'M22 17L25 13',1.6))
const publicHall=path('M3 15L22 3L41 15V18H3Z',teal)+
  box(5,18,34,18,cream)+pillars+box(2,35,40,5,oak,1)+at(17,22,1,door)+round(22,12,4,butter)
const pad=path('M4 19Q5 9 14 10L19 12H26L32 10Q39 10 40 19L43 32Q43 43 34 37L27 30H17L10 37Q1 42 2 31Z',blue)+
  path('M5 18Q7 9 15 11L19 13H27Q38 5 40 21L41 31Q41 36 36 34L28 27H16L7 34Q3 34 4 29Z',sky)+
  path('M11 15H15V19H19V23H15V27H11V23H7V19H11Z',slate)+round(29,22,3,gold)+round(35,17,3,red)+
  line(ice,'M20 16H25',2)+line(ink,'M21 24H24',1.8)
const categories={
  '':island,建筑:village,餐饮:bowl,商店:shopping,住宅旅宿:at(0,1,.84,gable(red,cream))+at(6,4,.89,key),
  工坊:at(-1,7,.88,handSaw)+hammer,农牧:at(-3,0,.9,itemDrawing('wheat'))+at(15,13,.65,sheep),
  文化休闲:openBook+at(19,0,.55,note),公共服务:publicHall,游乐场:pad
}

export const buildingIcon=id=>svg('building-art',shadow+places[id])
export const categoryIcon=type=>svg('category-art',shadow+categories[type])
