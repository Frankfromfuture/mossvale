// Original miniature illustrations. Strokes stay legible in a 40px pocket slot.
const ink='#472e39',white='#fff9dc',cream='#ffdf96',gold='#ffb32d',orange='#ea682a',red='#e74439',
  wine='#9b2445',rose='#ff9083',plum='#683865',leaf='#6fb642',lime='#bfdf56',pine='#29634b',teal='#239584',
  sky='#89dbed',sea='#367da6',ice='#dcffff',wood='#b16638',tan='#eaa558',brown='#753d2b'
const path=(d,fill='none',stroke=ink,width=1.8)=>'<path d="'+d+'" fill="'+fill+'" stroke="'+stroke+'" stroke-width="'+width+'"/>'
const fill=(c,d)=>path(d,c,'none')
const line=(c,d,w=1.6)=>path(d,'none',c,w)
const oval=(x,y,r,h,c,s=ink,w=1.7)=>'<ellipse cx="'+x+'" cy="'+y+'" rx="'+r+'" ry="'+h+'" fill="'+c+'" stroke="'+s+'" stroke-width="'+w+'"/>'
const dot=(x,y,r,c=white)=>oval(x,y,r,r,c,'none')
const group=(t,body)=>'<g transform="'+t+'">'+body+'</g>'
const rotated=(angle,body)=>group('rotate('+angle+' 22 22)',body)
const shine=(x,y)=>fill(white,'M'+x+' '+y+'l1 3 3 1-3 1-1 3-1-3-3-1 3-1z')
const sprig=path('M20 16Q16 7 7 7Q7 15 20 16Z',lime)+path('M21 15Q25 2 37 6Q34 15 21 15Z',leaf)+line(pine,'M14 11L21 16 31 9')
const stem=line(brown,'M22 16Q23 9 19 5',3)
const leafPair=(x,y,k=1)=>group('translate('+x+' '+y+') scale('+k+') translate(-22 -16)',sprig)
function fruit(c,shadow){
  return path('M21 13C8 6 1 18 8 32Q13 42 22 38C34 43 42 25 37 16Q32 8 21 13Z',c)+
    fill(shadow,'M8 26Q13 37 23 33Q36 35 37 19Q39 30 30 37Q26 39 22 37Q12 41 8 26')+
    line(white,'M11 22Q11 17 16 16',3)+dot(11,26,1.1)
}
const art={}
art.apple=fruit(red,wine)+stem+path('M22 12Q24 1 34 5Q33 12 22 12Z',leaf)+line(lime,'M25 9L30 6')
art.tomato=oval(22,25,17,14,red)+fill('#bf3133','M6 23Q12 37 23 34Q35 33 38 21A16 13 0 0 1 6 23')+
  line(rose,'M12 18Q6 28 17 35M29 18Q36 26 27 35',1.3)+path('M22 13L17 5L25 10L32 7L29 13L36 16L26 16L21 21L18 15L9 15L16 11Z',leaf)+dot(12,21,2.3)
art.turnip=leafPair(23,15)+path('M20 14Q13 5 22 2Q27 5 24 14Z',lime)+path('M22 14C5 10 3 30 16 33L20 36L21 41L25 35C40 30 38 12 22 14Z',rose)+
  fill('#ed365e','M10 22Q20 32 34 20Q35 29 24 34L21 37L17 32Q10 30 10 22')+
  fill(white,'M12 29Q22 33 31 28L24 34L21 38L18 33Z')+line(white,'M13 22Q13 18 18 18',2.5)
art.berry=leafPair(22,14)+[[14,20],[29,20],[22,30]].map(([x,y])=>
  oval(x,y,9,9,wine)+oval(x-1,y-1,7,6,'#ec3f63','none')+dot(x-3,y-3,2)+line(plum,'M'+x+' '+(y+2)+'l3 1m-2-2v3')).join('')
art.pea=rotated(35,path('M20 9Q8 1 10 10Q12 14 20 9M20 9Q30 0 33 6Q30 12 20 9',leaf)+
  path('M21 7Q37 17 23 39L17 42Q20 36 15 28Q10 17 21 7Z',leaf)+
  fill(pine,'M21 12Q35 22 20 38Q13 19 21 12')+[[21,16],[22,24],[22,32]].map(([x,y])=>oval(x,y,4.4,4.5,lime,pine,1.3)+dot(x-1.3,y-1.5,1.3)).join(''))
art.melon=oval(22,24,16,15,'#91cc76')+fill('#449a63','M7 23Q16 40 31 30Q37 26 36 18Q42 32 25 38Q9 40 7 23')+
  line('#d6ee91','M13 14L34 30M8 21L28 36M20 10L36 22M10 31L32 14M7 25L25 11M16 36L37 20',1.4)+
  line(pine,'M21 10Q4 25 21 38M24 10Q38 25 24 38')+stem+leafPair(21,10,.66)+dot(13,19,2)
art.squash=path('M19 16L20 6L27 4L29 8L24 10L25 16Z',leaf)+
  [[14,24,10,12],[30,24,10,12],[18,25,9,13],[26,25,9,13],[22,25,6,14]].map(([x,y,r,h],i)=>oval(x,y,r,h,i<2?orange:gold,i<2?ink:brown,1.5)).join('')+
  line(cream,'M20 16Q17 22 19 28M12 18L10 23',2.5)
art.cabbage=oval(22,22,15,15,lime)+path('M8 25Q11 10 24 13Q36 13 34 28Z','#d4f1a0')+line(leaf,'M14 19Q22 13 28 20M17 23Q20 20 23 22')+
  path('M25 38Q7 38 5 26Q1 24 6 19Q3 13 12 14Q19 15 25 38Z',leaf)+
  path('M14 38Q23 23 29 21Q29 15 36 16Q42 17 38 24Q43 31 33 34Q29 40 14 38Z','#69b981')+
  line('#e8ffa8','M12 21L19 32M10 26L15 27M20 36L35 21M28 28H34M26 30V26',2)
art.corn=rotated(24,oval(22,19,9,16,gold)+line(wood,'M18 5V29M24 4V28M29 10V25M15 10H29M14 15H30M14 20H30M14 25H28',1.1)+
  line(white,'M20 7V12M16 17V18',2)+path('M22 40Q8 31 9 17Q20 25 23 34Q26 23 36 16Q34 34 22 40Z',leaf)+line(lime,'M13 24L21 36L32 24',2))
art.wheat=[-26,26,0].map((a,i)=>rotated(a,line(brown,'M22 10V40',2.4)+
  [0,7,14].map(y=>group('translate(0 '+(y+(i<2?3:0))+')',path('M22 15Q15 14 15 7Q22 8 22 15Q29 14 29 7Q22 8 22 15',gold,brown,1.35)+dot(18,10,1))).join('')+
  path('M22 10Q16 6 22 1Q28 6 22 10',cream,brown,1.4))).join('')+path('M16 30L28 29V34H16Z',red)
art.crocus=line(pine,'M22 24L21 40',3)+path('M21 39Q6 37 6 23Q15 24 21 39Q27 28 38 25Q36 36 21 39Z',leaf)+
  path('M22 30Q9 24 10 7L16 11L22 3L28 11L35 7Q35 25 22 30Z','#b092f3')+
  fill('#7951ae','M11 10L22 18L34 10Q31 26 22 29Q14 25 11 10')+line(gold,'M22 24V14M18 17L22 24L27 16',2.2)+line(ice,'M20 10L22 7')
art.flower=leafPair(21,38)+line(pine,'M21 38L22 16',2.4)+Array.from({length:7},(_,i)=>group('rotate('+i*360/7+' 22 17)',oval(22,9,5,7,i%2?rose:'#ffb88f')+dot(22,7,1.5))).join('')+oval(22,17,6,6,gold)+dot(21,15,2)
art.herb=rotated(20,line(pine,'M22 10V41',2.5)+[0,10,20].map((y,i)=>leafPair(22,16+y,.85+i*.16)).join('')+line(lime,'M22 7V31',1))
art.morel=[[-9,6,.72],[6,0,1]].map(([x,y,k])=>group('translate('+(x+22)+' '+(y+19)+') scale('+k+') translate(-22 -19)',
  path('M17 22H26Q26 32 30 36C28 40 15 40 14 36Z',cream)+line(white,'M20 27L19 34',3)+
  path('M11 22C11 14 17 4 22 4C30 4 34 19 33 23Q25 29 11 22Z',tan)+
  [[22,9],[18,15],[25,15],[15,21],[22,22],[29,21]].map(([a,b])=>oval(a,b,2.3,3,brown,wood,1)).join(''))).join('')
const packets={seed:'wheat',radishSeed:'turnip',peaSeed:'pea',berrySeed:'berry',melonSeed:'melon',redSeed:'tomato',cornSeed:'corn',goldSeed:'squash',snowSeed:'cabbage',budSeed:'crocus'}
for(const [i,[k,plant]] of Object.entries(packets).entries()){
  const band=[gold,rose,leaf,'#bd3764','#82bb62',red,orange,'#da6a14',teal,'#9a77da'][i]
  art[k]=rotated(-8,path('M7 4H37L35 12V33L37 40H7L9 33V12Z',cream)+
    path('M7 4H37L36 10H8ZM9 33H35L37 40H7Z',band)+line(white,'M10 6H33M11 35H32')+
    oval(22,21.5,12.3,10.8,white,'#da9950',1)+group('translate(10 9) scale(.55)',art[plant]))+
    oval(33,35,3,4.5,tan,brown,1.2)+oval(38,38,3.8,2.6,gold,brown,1.2)+dot(32,34,1)
}

function jar(c,shade,label,lid){
  return path('M13 9H31V14Q37 15 37 21V34Q37 40 30 40H14Q7 40 7 34V21Q7 15 13 14Z',ice)+
    fill(c,'M9 21Q9 18 15 18H29Q35 18 35 22V34Q35 38 29 38H15Q9 38 9 34Z')+
    fill(shade,'M31 18Q35 18 35 22V34Q35 38 29 38H15Q11 38 10 35H26Q31 35 31 30Z')+
    oval(22,27,9,8,white,brown,1.3)+group('translate(14 19) scale(.36)',label)+
    path('M11 6Q22 3 33 6V12H11Z',lid)+line(white,'M14 7H25M11 21V29',2)+line(brown,'M16 10V12M21 10V12M26 10V12M31 10V12')
}
art.jam=jar(red,wine,art.apple,rose)
art.honey=jar(gold,orange,path('M22 3L39 13V31L22 41 5 31V13Z',gold,brown,4)+oval(22,22,8,9,orange),gold)+
  path('M11 13Q16 17 22 13Q29 12 28 18Q27 24 31 23Q36 23 33 13Z',gold,brown,1.3)
art.egg=path('M7 27C7 18 15 4 22 4C29 4 37 18 37 27C37 44 7 44 7 27Z','#ffdfb5')+
  fill('#e9a671','M9 28Q14 38 26 34Q37 29 29 10C40 23 38 37 23 38Q11 38 9 28')+line(white,'M13 22Q14 15 19 12',3)+dot(14,26,1.6)+dot(28,30,1.3,wood)+dot(30,27,.8,wood)
art.mayo=jar(cream,tan,art.egg,teal)
art.juice=path('M17 9H27V16C27 20 34 20 34 26V37Q34 40 22 40Q10 40 10 37V26C10 20 17 20 17 16Z',ice)+
  fill('#e44e73','M12 25Q17 21 22 24Q28 26 32 23V36Q25 41 12 36Z')+path('M16 4H28V10H16Z',tan)+line(white,'M15 26V34M20 13V17',2)+
  group('translate(16 19) scale(.52)',art.berry)+leafPair(27,15,.55)
art.water=path('M17 8H27V14Q37 19 37 29C37 43 7 43 7 29Q7 19 17 14Z',ice)+fill('#4abade','M9 25Q16 22 22 25Q31 27 35 23C42 42 2 43 9 25Z')+
  line(white,'M12 27Q12 22 17 19',3)+dot(26,31,2)+dot(30,28,1.3)+path('M16 4H28V10H16Z',wood)+path('M14 10H30V14H14Z',sky)+shine(34,12)
const steam=line('#a66d59','M16 12C10 8 20 7 15 3M24 12C18 9 28 6 24 3')
function cup(c,drink,extra){
  return oval(22,35,19,5,cream)+oval(33,23,8,7,c)+oval(33,23,4,3,white)+
    path('M6 17H33Q34 35 21 36H17Q6 34 6 17Z',c)+fill('#56203935','M10 28Q27 34 31 20Q29 35 20 35Q13 35 10 28')+
    oval(19.5,17,13.5,5,white)+oval(19.5,18,11,3.2,drink,brown,1.1)+line(white,'M10 23L12 28',2.5)+extra
}
art.tea=cup('#e87954',brown,steam+line(cream,'M14 17Q22 15 25 18L20 19'))
art.teaLeaf=cup('#8ed8ad',leaf,leafPair(27,18,.77)+path('M23 24L29 23L30 29L24 30Z',cream,brown,1.2)+line(brown,'M26 24L27 19',1.1))
function soda(c,shade,topping){
  return line(ink,'M23 25L29 5L36 3',4)+line(red,'M23 25L29 5L36 3',1.8)+
    path('M8 10H36L31 38Q22 42 13 38Z',ice)+fill(c,'M11 16H33L30 36H14Z')+
    fill(shade,'M13 24Q23 29 32 20L30 36H15Z')+line(white,'M14 18L16 31M18 14L20 19L25 17L23 13',2)+
    dot(19,28,1.5)+dot(26,32,1)+dot(28,23,1.7)+topping
}
art.orchardFizz=soda('#c2e94e','#6bac3a',group('translate(0 1) scale(.51)',fruit('#9ac93c',leaf)+stem))
art.currantSour=soda('#e087c2','#893c8d',leafPair(11,14,.62)+oval(8,15,4,4,plum)+oval(15,12,4,4,plum)+oval(14,19,4,4,plum)+dot(7,14,1)+dot(14,11,1))
art.bread=rotated(-32,path('M2 23C2 8 40 4 42 22Q42 35 21 34Q2 34 2 23Z',tan)+fill(wood,'M3 24Q19 34 40 21Q42 33 20 33Q5 33 3 24')+
  line(cream,'M10 16L15 24M19 13L24 22M29 13L34 19',4)+line(brown,'M11 15L16 22M21 13L25 19M31 13L35 18',1.5)+dot(8,22,1.3))
art.pie=path('M5 21H39L34 33Q22 39 10 33Z',wood)+line(cream,'M10 23L14 32M17 24L20 34M25 24L24 34M33 24L30 32',2)+
  oval(22,20,19,10,gold)+oval(22,19,16,8,orange,brown,1.2)+line(cream,'M9 16L24 26M17 12L32 23M27 13L35 18M10 23L24 12M17 26L32 15M27 25L36 19',2.8)+dot(14,17,1.4)+dot(28,20,1.5)
function pot(c,broth,garnish){
  return path('M3 20H41V25H3Z',tan)+path('M6 19H38Q38 39 22 39Q6 39 6 19Z',c)+
    fill('#52263b55','M9 27Q20 36 36 24Q32 38 21 38Q12 37 9 27')+oval(22,19,16,7,white)+oval(22,20,14,5.3,broth,brown,1.2)+
    line(cream,'M12 28L16 31',2.4)+garnish
}
art.fish=rotated(-25,path('M28 21L39 12Q43 21 39 31L28 25M13 17L18 9L29 12L31 19M16 26L20 34L27 29Z',teal)+
  path('M3 23Q16 4 33 23Q17 40 3 23Z',sky)+fill(sea,'M5 22Q16 6 31 22Q17 16 5 22')+fill(white,'M6 25Q20 28 30 24Q19 35 6 25')+
  line(pine,'M14 17Q20 23 14 29M21 19Q24 21 21 23M26 21Q29 23 26 25')+oval(10,22,2.4,2.4,ink)+dot(9,21,1))
art.soup=pot('#71b4d0',cream,group('translate(9 7) scale(.55)',art.fish)+line(pine,'M11 19L15 21M25 22L27 20',2)+steam)
art.stew=pot('#c35940',orange,path('M11 20L14 14L20 16L19 22ZM21 18L25 13L31 15L30 21Z',gold,brown,1.4)+leafPair(26,22,.5)+steam)
art.alpinePot=pot(red,gold,path('M11 20L12 14L18 12L23 17L20 22Z',cream,brown,1.4)+line(brown,'M22 21L37 3',3)+
  path('M25 6L33 8L34 15L26 16L23 11Z',tan)+path('M24 11Q28 14 34 12L31 19L29 17L27 23L25 21Z',gold,brown,1.4))
const plate=oval(22,25,20,13,'#8eced3')+oval(22,24,17,10,white,sea,1.4)
art.omelet=plate+path('M6 25Q16 5 34 17Q43 24 29 29Q15 35 6 25Z',gold)+fill(orange,'M8 26Q19 30 35 21Q38 28 23 30Q13 32 8 26')+
  line(red,'M13 23L18 18L20 23L24 17L27 22L30 18',2.5)+leafPair(32,26,.55)
art.rosti=plate+[[17,24],[27,21],[22,14]].map(([x,y])=>oval(x,y,11,6,wood)+oval(x,y-2,10,5,gold,brown,1.4)+line(wood,'M'+(x-5)+' '+(y-2)+'l3 -2m2 4 4-3',1.5)).join('')+leafPair(31,28,.54)
function pizza(sauce,top){
  return rotated(16,path('M4 12Q22 -1 40 12L22 41Z',sauce)+path('M3 13Q22 -3 41 13L38 18Q22 8 6 18Z',tan)+
    line(cream,'M10 11Q21 5 30 9',2)+fill(orange,'M9 21L22 38L34 20L27 33L23 34L21 39Z')+top)
}
art.basilPie=pizza(gold,oval(15,20,4,4,red,brown,1)+oval(28,18,4,4,red,brown,1)+oval(23,30,3,3,red,brown,1)+leafPair(23,26,.47)+dot(16,19,1.2))
const mushroom=path('M-5 0Q-4 -8 1 -6Q6 -5 5 0H2L3 4H-2L-1 0Z',cream,brown,1.3)+line(wood,'M-3 0H3')
art.porciniPie=pizza(white,group('translate(15 20) rotate(20)',mushroom)+group('translate(27 19) rotate(-26)',mushroom)+group('translate(22 29) scale(.8)',mushroom)+dot(21,17,1.6,leaf))
art.lemonTrout=plate+group('translate(3 3) scale(.84)',art.fish.replaceAll(sky,tan).replaceAll(sea,wood))+
  path('M24 14Q29 1 39 13Q34 22 24 14Z',gold)+line(cream,'M31 14L27 11M31 14L32 8M31 14L36 10',1.6)+leafPair(13,31,.52)
art.scallops=plate+[[14,24],[29,24],[21,16]].map(([x,y])=>oval(x,y,7,6,tan)+oval(x,y-2,7,5,cream,brown,1.4)+line(wood,'M'+(x-4)+' '+y+'l4 -5m0 6 4 -5')).join('')+leafPair(22,30,.48)

function sack(c,shade,mark){
  return path('M15 14L11 5L19 7L23 3L28 6L34 5L30 14C37 18 44 36 34 39Q22 42 9 39C0 36 7 19 15 14Z',c)+
    fill(shade,'M29 16Q37 34 28 36Q15 40 7 34Q7 40 26 39Q48 40 29 16M15 7L18 12L23 12Z')+
    path('M13 12Q22 14 32 12L31 16H14Z',brown)+line(white,'M10 30Q10 23 15 20',2.5)+group('translate(12 17) scale(.48)',mark)
}
art.flour=sack(white,cream,art.wheat)
art.compost=sack('#a87a50',brown,path('M4 35Q4 12 37 6Q36 40 4 35Z',lime,pine,3)+line(pine,'M4 38L27 17',3))
art.hay=rotated(-25,path('M7 5L13 7L18 4L22 8L31 4L37 7L34 19L38 37L31 35L25 40L18 36L8 39L10 22Z',gold)+
  line(cream,'M12 9L15 22L12 35M19 8V33M26 9L24 23L27 35M31 12L30 24L33 33',2.1)+line(wood,'M15 11L16 16M22 25V34M29 28L30 36')+
  path('M8 16Q20 20 36 16V20Q24 24 8 20ZM9 23Q22 27 35 23L36 27Q22 31 9 27Z',teal))
art.wood=[[1,7],[12,11],[6,-1]].map(([x,y])=>group('translate('+x+' '+y+')',
  path('M4 20L21 7Q30 8 29 17L12 30Z',wood)+line(tan,'M9 19L22 10M15 24L26 15',2)+oval(8,25,6,6,tan)+oval(8,25,3,3,cream,brown,1.3)+dot(7,25,1,brown))).join('')
art.rock=path('M4 30L9 16L19 8L30 10L39 22L36 33L23 37L10 36Z','#8b8fa0')+
  fill('#c4ccd3','M10 17L20 9L29 11L25 19L16 23Z')+fill('#5f6074','M16 23L26 20L38 23L35 32L23 36L20 28Z')+
  line('#45465d','M9 17L16 23L13 32M16 23L25 19L29 11M25 19L38 22')+line(ice,'M14 16L20 12L24 13',2)
art.ore=art.rock+path('M10 26L14 18L20 19L23 26L17 32L12 31ZM22 15L25 7L33 8L35 17L30 21ZM26 30L31 25L38 28L35 35L28 35Z',orange)+
  fill(tan,'M11 26L15 20H19L16 26ZM24 14L26 9H32L28 14ZM29 30L32 27L36 29Z')+line(cream,'M15 21L13 24M27 10L30 10M32 28L34 29',2)
art.bar=path('M4 26L8 16L29 9L38 14L41 26L18 36L4 30Z',wood)+path('M8 16L29 9L38 14L18 22Z','#ffbc77')+
  path('M18 22L38 14L41 26L18 36Z','#db713c')+line(cream,'M11 16L29 11M20 24L35 18',2)+line(brown,'M23 31L37 25')+shine(33,6)
art.crystal=[[-9,5,-31,.82],[10,6,33,.74],[1,-2,6,1]].map(([x,y,a,k])=>group('translate('+(22+x)+' '+(22+y)+') rotate('+a+') scale('+k+') translate(-22 -22)',
  path('M15 13L23 5L30 14L29 36L22 40L15 36Z','#83e7f1')+fill('#4086cd','M24 17L29 14L28 35L22 39Z')+line(sea,'M16 14L23 17L29 14M23 17V37')+line(ice,'M18 16V30M19 12L22 9',2.4))).join('')+shine(29,6)
art.fleece=path('M9 30C0 28 1 16 9 16C6 9 15 5 19 9C22 1 34 6 33 14C42 12 45 24 38 27C41 37 29 41 23 36C18 43 6 39 9 30Z',white)+
  fill('#e8c8ad','M9 27Q18 35 22 30Q29 36 32 28Q38 27 40 20L37 27Q39 37 29 37L23 34Q15 42 10 33Z')+
  line('#bf8e78','M10 18Q11 12 16 14M23 17Q19 25 25 25Q31 25 29 19M15 23Q12 28 18 28',2)
art.cloth=rotated(-16,path('M6 11H32Q41 10 39 24V33H7Z','#4384aa')+path('M6 11H32Q25 13 28 20V32H6Z','#87e4cf')+
  line(white,'M7 19L12 16L18 19L24 16L27 18M7 24L12 21L18 24L24 21L27 23',2)+path('M6 29H28V35H6Z',teal)+
  oval(33,18,6,7,sky)+oval(33,18,3,3.7,teal,pine,1.3)+line(pine,'M11 34V38M16 34V38M21 34V38M26 34V38',2))
art.paper=rotated(-12,path('M4 9H40V35H4Z',white)+path('M7 13H22V31H7Z',sky,brown,1.3)+
  fill(leaf,'M8 26L13 20L17 25L21 22V30H8Z')+dot(17,17,2.5,gold)+path('M30 12H37V19H30Z',rose,brown,1.2)+line(wood,'M26 22H36M26 26H36M26 30H32')+dot(33,15,1.5))
art.book=rotated(12,path('M7 8Q7 4 12 4H36V36H8Z',teal)+path('M8 34Q9 31 13 31H36V39H12Q8 39 8 34Z',white)+
  line(pine,'M13 5V30M12 35H33')+path('M23 32H29V42L26 39L23 42Z',red)+leafPair(24,22,.57)+line(gold,'M18 11H31M19 26H30',1.7))
art.star=rotated(-9,path('M5 7L16 4L28 8L39 5V36L28 39L16 35L5 39Z','#434984')+
  line('#788ac7','M16 5V34M28 9V38')+line(sky,'M10 28L15 18L21 25L31 14L34 24')+shine(15,14)+shine(31,10)+dot(21,25,2,gold)+dot(10,28,2,gold)+dot(34,24,2,gold)+dot(10,10,1)+dot(23,31,1))
art.toy=path('M21 30V4L33 8L22 12Z',red)+path('M19 9L4 26H19ZM24 14L37 26H24Z',white)+
  path('M3 29H41L34 37H11Z',tan)+line(brown,'M8 32H36',2)+line(sea,'M5 39Q11 42 16 39Q23 42 28 39Q34 42 39 39',2)
art.shell=rotated(14,path('M15 36L5 24Q0 15 9 15Q7 7 15 10Q21 0 28 9Q37 6 36 15Q45 15 38 25L28 36L29 39H14Z','#ffbf9b')+
  line('#c96c65','M9 15L18 33M15 10L21 34M28 10L24 33M36 15L26 34',2)+line(white,'M12 14L18 26M21 10V28M32 13L27 26',2)+oval(22,33,6,5,ice,brown,1.4)+dot(20,31,2))
art.prize=path('M14 18L6 40L15 36L20 41L24 26L29 41L33 36L40 39L31 17Z',red)+
  oval(22,18,15,15,gold)+oval(22,18,12,12,cream,wood)+group('translate(12 8) scale(.46)',art.wheat)+shine(32,5)

// Small wax strokes break up the highlights. Keep the M and the bent arm
// as solid silhouettes so they also read on the smaller ledger lines.
const coinFace='M21 2C32 1 41 9 41 20C42 31 33 39 22 39C10 40 3 31 3 21C2 11 10 3 21 2Z'
const mintMark='M12.8 28.6L14.4 12.7 21.6 23.6 29.6 12 31.2 28'
art.coin=
  path('M3 20C2 8 13 4 22 4C35 4 42 12 41 24C41 34 33 42 22 42C11 43 2 35 3 20Z','#cf711b','#693512',2.2)+
  line('#ffb22d','M10 34L11 37M15 36L16 39M22 37L22 40M28 36L28 39M34 33L34 36',1.6)+
  path(coinFace,'#ffdc37','#8d4b13',2.2)+
  fill('#ffbe1c','M6 24Q14 31 29 24Q37 20 40 15Q44 34 23 38Q9 38 6 24Z')+
  path('M21 6C30 5 37 12 37 20C37.7 28 30 35 21 35C12 35 7 28 7 20C7 13 13 7 21 6Z','#ffce24','#e59216',1.7)+
  line('#fff59c','M5.7 16Q9.6 5.3 20 4.5M24 4.2L28 5.2M8 26L9.3 29M31 32Q35 29 36 25',2.1)+
  line('#ffeb69','M10 16L18 9M10 21L24 9M11 23L29 10M16 25L32 11M16 30L33 16M23 30L34 21',1.4)+
  group('translate(.2 1.4)',line('#fff395',mintMark,5.1))+
  line('#8e4312',mintMark,4.7)+
  line('#b85c0c','M12 27L14 13 21 24M22 23L29 12 30.7 24M31.8 19L32 28',1.45)+
  line('#82380b','M11 27L13 13M15 13L21 22M23 20L30 11M29 16L30 27',.9)+
  line('#ffc557','M13 25L13.6 22M17 16L18.4 18M26 17L27.8 14.5M31 22L31 24',.85)+
  shine(8,9)+dot(33.5,8.5,1.5)
art.trade=art.coin
const muscle='M7 16L6 10 10 4 17 3 23 7 22 12 18 14 14 13 16 25C19 18 25 16 31 20Q35 16 40 19L41 33Q38 36 33 36C26 41 12 41 5 36Q2 34 3 30Z'
art.stamina=
  line('#e0ffff',muscle,4.2)+path(muscle,'#36e2ef','#123e4c',2.4)+
  fill('#00a6c6','M5 30Q11 35 18 32Q24 35 31 30Q35 27 34 20L39 19 40 32 33 35Q21 43 5 35Z')+
  fill('#0ebcd6','M8 16L13 13 15 25 11 29Q13 22 8 16M8 11L15 11 21 9 22 12 17 14 14 13 8 16Z')+
  line('#8ffafe','M6 29L9 23M7 31L11 24M18 28L26 20M21 29L30 21M27 26L30 23M10 9L13 6M14 9L16 6',1.6)+
  line('#108da6','M9 35L13 34M14 37L19 35M23 37L29 34M32 33L38 28M36 33L39 31',1.35)+
  line('#164553','M7 16L13 13M14 13L15 9 19 9M16 25L14 28M31 20Q33 21 34 24M20 32Q25 34 30 30',1.8)+
  line('#e3fffd','M9 10L11 7 15 6M6 26L8 19M20 24Q24 20 28 22M35 21L37 20',2.2)+
  line('#176774','M9 30L11 29M25 25L29 24M7 14L10 13',.9)+dot(6,29,1.1)

export const itemArt=Object.fromEntries(Object.entries(art).map(([key,body])=>[key,
  '<svg class="px item-art" viewBox="0 0 44 44" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">'+body+'</svg>']))

// Share the original drawings with the miniature shop fronts.
export {path,fill,line,oval,dot,group,shine}
export const itemDrawing=key=>art[key]
