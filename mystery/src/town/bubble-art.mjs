// Build a single vector atlas. Each moving label only needs a shell, a sign and its glyph.
import {activityColors,icons,bubbleWidth} from './action-icons.js'

const colors={
  ivory:['fffef1','ffeab7','e6b372','a56038'],
  blue:['c6faff','57cefc','2484d4','284698'],
  navy:['a1d3f6','6187c5','344987','29234f'],
  red:['ffb78d','ff6042','cb2823','821735'],
  gold:['fff593','ffc12d','f2870d','ae3f11'],
  green:['dfff98','90d64b','369646','195b40'],
  mint:['cbffec','5cdebc','23a48d','1a5965'],
  rose:['ffdcea','ff87aa','df4766','9d2654'],
  wood:['ffd391','d98b4e','a9542d','653222'],
  violet:['f8ddff','c698f3','9567cb','5c3a92']
}
const stroke='#56332b',light='#fffef3'
const paint=name=>'url(#mv-paint-'+name+')'
const gradient=(name,stops,radial=false)=>{
  const tag=radial?'radialGradient':'linearGradient'
  return '<'+tag+' id="mv-paint-'+name+'" '+(radial?'cx=".32" cy=".19" r=".88"':'x1=".45" y1="0" x2=".55" y2="1"')+'>'+
    stops.map(([at,color])=>'<stop offset="'+at+'" stop-color="#'+color+'"/>').join('')+'</'+tag+'>'
}
const glaze=Object.entries(colors).map(([name,[shine,middle,shade,rim]])=>
  gradient(name,[[0,shine],[.36,middle],[.78,shade],[1,rim]],true)).join('')
const group=(id,body)=>'<g id="mv-bubble-'+id+'" stroke-linecap="round" stroke-linejoin="round">'+body+'</g>'
const path=(d,fill,edge='none',width=1)=>'<path d="'+d+'" fill="'+fill+'" stroke="'+edge+'" stroke-width="'+width+'"/>'
const line=(d,c=stroke,w=1.3)=>path(d,'none',c,w)
const bead=(x,y,r,c,edge='none',width=.8)=>'<circle cx="'+x+'" cy="'+y+'" r="'+r+'" fill="'+c+'" stroke="'+edge+'" stroke-width="'+width+'"/>'
const ball=(x,y,r,c)=>bead(x,y,r,paint(c),'#'+colors[c][3],.7)+bead(x-r*.34,y-r*.42,r*.19,light)
const shape=(d,c,w=.95)=>path(d,paint(c),'#'+colors[c][3],w)
const tile=(x,y,w,h,r,c)=>'<rect x="'+x+'" y="'+y+'" width="'+w+'" height="'+h+'" rx="'+r+'" fill="'+paint(c)+'" stroke="#'+colors[c][3]+'" stroke-width=".95"/>'

// Keep the same corner radius and centered tail when the travel marker widens the frame.
function shell(moving,visitor){
  const w=bubbleWidth(moving),m=w/2,c=visitor?'sky':'cream'
  const edge=visitor?'#374c76':'#613c2c'
  const contour='M5.7 1.3H'+(w-5.7)+'a4.5 4.5 0 0 1 4.5 4.5V20.6a4.5 4.5 0 0 1-4.5 4.5H'+(m+4.4)+
    'Q'+(m+3.35)+' 25.1 '+(m+2.6)+' 26.5L'+(m+1)+' 29.25Q'+m+' 31.2 '+(m-1)+' 29.25L'+
    (m-2.6)+' 26.5Q'+(m-3.35)+' 25.1 '+(m-4.4)+' 25.1H5.7a4.5 4.5 0 0 1-4.5-4.5V5.8a4.5 4.5 0 0 1 4.5-4.5Z'
  const face='<rect x="2.2" y="2.3" width="'+(w-4.4)+'" height="20.4" rx="3.5" fill="'+paint(c+'Face')+'"/>'
  return group(c+w,path(contour,paint(c+'Edge'),edge,1.48)+face+
    line('M3.9 7.2V6.3Q3.9 4 6.2 4H11',light,1.5)+bead(3.9,10,.75,light)+
    line('M'+(w-3.8)+' 18.5q0 2.5-2.5 2.5h-2.2',visitor?'#d6faff':'#fff7dc',1.12))
}
const porcelain=gradient('creamEdge',[[0,'fffcf4'],[.42,'ffedc5'],[.82,'e6ab62'],[1,'ffe6a4']])+
  gradient('creamFace',[[0,'ffffff'],[.45,'fffcf0'],[.78,'fff2d8'],[1,'ffdf9e']])+
  gradient('skyEdge',[[0,'effeff'],[.54,'87d8ff'],[.87,'5c8acc'],[1,'99e0ff']])+
  gradient('skyFace',[[0,'f7ffff'],[.4,'dcf7ff'],[.85,'ace4ff'],[1,'86c4f3']])

const arrow=group('arrow',shape('M3 4.5Q3.4 3.2 5 4.2L10 8.4Q11.7 10 10 11.6L5 15.8Q3 17 3 14.8Q4.2 10 3 5Z','red',1.05)+line('M4.6 5.9L7.3 8.3','#ffd895',1.15))
const steam=line('M7 5Q5.6 4 7 2M11.5 5Q10 3.8 11.5 1.7','#9e6241',1.25)
const handle=line('M6 8V6C6 1 14 1 14 6V8','#6c4127',2)
const glint=line('M4.9 10Q5.2 7.4 7.5 7.1',light,1.25)
const roof=shape('M1.6 8.2L8 2.8Q10 .9 12 2.8L18.4 8.2Q20 10.5 17.5 11.2L10 5.8L2.5 11.2Q0 10.5 1.6 8.2Z','red')

// Simplified miniatures with larger, softly rounded pieces for the most common street actions.
const mini={
  chat:[4,10,16].map((x,i)=>ball(x,10,2.35,i===1?'blue':'navy')).join(''),
  friends:tile(9,10,10,7.5,3.7,'gold')+ball(14,7,3.4,'gold')+tile(1.2,9,10.8,8.5,4.2,'blue')+ball(6.6,6,4,'blue'),
  pin:shape('M8.6 17.8C3.8 13 2.6 10.4 2.9 7C3.7-.7 16.3-.7 17.1 7C17.4 10.4 16.2 13 11.4 17.8Q10 19.4 8.6 17.8Z','red')+
    bead(10,8,3,light,'#b7352e')+line('M5.5 6Q6.5 3.8 9 3.7','#fff3db'),
  home:tile(3.7,7.6,12.6,10,2,'gold')+tile(8,11,4.5,6.8,1.8,'wood')+bead(9.3,14.8,.65,light)+roof+line('M4 8L9 3.9','#ffd69f'),
  apple:shape('M10 6C18 .4 20 12 15 17C12.6 19.4 11 17.6 10 17.6S7.4 19.4 5 17C0 12 2 .4 10 6Z','red')+
    line('M10 6Q10 3 8.3 1.6',stroke,1.8)+shape('M10 5Q10.4 .4 16 1.4Q15 6 10 5Z','green',.72)+glint,
  shop:handle+ball(7,7.7,3.65,'red')+ball(12.6,7,3.7,'green')+
    shape('M1.6 10Q1 8.5 3 8.5H17Q19 8.5 18.4 10L16.8 16Q16.2 18 14 18H6Q3.8 18 3.2 16Z','gold')+
    tile(1,8,18,2.8,1.4,'gold')+line('M6 12.6L6.5 15.5M10 12.6V15.5M14 12.6L13.5 15.5','#a24b19',1.45),
  meal:bead(10,10,7.15,paint('blue'),'#2c5677')+bead(10,9.6,5.9,light)+ball(10,9.5,3.5,'gold')+
    line('M1.3 4.5V9L2.2 10V16M18.7 16V4.5L17.3 9H18.6',stroke,1.4),
  breakfast:shape('M2 11Q2 6 7 6Q12 1 16 7Q20 11 16 15Q11 18 7 16Q2 16 2 11Z','ivory')+ball(10,10,4.2,'gold'),
  soup:steam+tile(6.6,15,6.8,3,1.5,'wood')+shape('M1.5 9Q1.5 7 10 7T18.5 9C18.4 20 1.6 20 1.5 9Z','red')+
    tile(1.4,6.9,17.2,3.4,1.7,'gold')+line('M4.4 11.7L6 13.6',light),
  coffee:steam+tile(10,7.6,8.7,6.5,3,'blue')+bead(15,10.8,1.7,light)+tile(2,15.5,15,2.2,1.1,'wood')+
    shape('M2.5 8Q2.5 6 8 6T14 8C14 20 2.5 20 2.5 8Z','blue')+
    tile(2.5,6.3,11.4,3.2,1.6,'ivory')+line('M5 7.9H11.4','#773e25',1.45)+line('M4.9 11L5.6 13',light),
  tea:tile(12.5,7.4,6.6,6.6,3.3,'mint')+bead(16,10.7,1.7,light)+shape('M6 10L1 7.5Q2.2 15 8 15Z','mint')+
    tile(4,6.1,12,11.5,5,'mint')+tile(5.5,5.3,9,2.7,1.3,'mint')+ball(10,4,1.8,'gold')+ball(10,12.5,2.35,'ivory'),
  walk:shape('M3 5Q3 2 5 2H9Q11 2 11 4V7Q11 10 15 10Q19 10 18.5 16Q18 18 16 18H4Q1.5 18 2 15L3 8Z','gold')+
    tile(2,2,10,4,1.9,'red')+tile(1.7,14,17.3,3.9,1.7,'wood')+line('M8 8L11 7M9 11L12 10',stroke),
  run:shape('M2 13L4 6Q5 4 8 7L10 8L12 5Q13 4 14 7L16 10Q21 12 18 16H4Q1 16 2 13Z','red')+
    tile(1.6,13.4,17,3.3,1.6,'ivory')+line('M10 9L12 7.7M12 11L14 9.7',light)+line('M1.5 3H7M1 6H3','#a14e31'),
  sleep:shape('M9.9 2A8.2 8.2 0 1 0 18 12C10 15 5.9 8 9.9 2Z','gold')+line('M4 9Q4.4 6 6.3 5',light)+
    line('M5 11Q6 12.6 7.3 11',stroke,1.1)+line('M12.4 3.4H18L12.4 9H18','#493573',2),
  sit:line('M5 8V17M15 8V17',stroke,2.1)+tile(2.6,3,14.8,7,2.5,'wood')+
    line('M4 6.8H16','#95431e',1)+tile(1,11.2,18,3.7,1.8,'gold'),
  book:shape('M1.2 5Q4 .9 10 4Q16 .9 18.8 5V17Q13.5 15.2 10 18Q6.5 15.2 1.2 17Z','blue')+
    shape('M2 3Q7 1.5 10 4Q13 1.5 18 3V14Q13 13.2 10 16Q7 13.2 2 14Z','ivory')+
    line('M10 4.2V15M4 6.4L7.4 7.4M4 9L7.4 10M12.6 7.4L16 6.4M12.6 10L16 9','#884932',1.16),
  health:handle+tile(1.3,5,17.4,12.7,3.6,'red')+line('M4 8.3Q4 7 6 7','#ffd7c9',1)+
    line('M10 8.1V14.6M6.75 11.4H13.25',light,2.45),
  camera:tile(6,2,8,5,2,'wood')+tile(1.2,4.8,17.6,12.2,3.3,'gold')+tile(1.5,8.5,17,7.3,2.4,'navy')+
    bead(10,10.8,5,light,stroke)+ball(10,10.8,3.85,'blue')+bead(10.7,11.5,2,'#293c6c')+bead(15.9,6.9,.93,light),
  bed:tile(4,6,6,5,2.4,'ivory')+tile(9,5.8,9,6,2.7,'rose')+
    tile(2,10,16,4.3,2,'blue')+tile(1.2,3.4,3.9,13.2,1.8,'blue')+tile(15,9.4,3.9,7.2,1.8,'blue'),
  letter:tile(1.3,3.6,17.4,13,3,'ivory')+line('M2.6 5L8.5 10Q10 11.5 11.5 10L17.4 5M3 15L7 11M17 15L13 11','#995328')+ball(10,10.5,2.7,'red'),
  cash:tile(1,3.9,18,12.3,3,'mint')+line('M4 9V11M16 9V11','#136455',1.55)+ball(10,10,4.4,'gold')+line('M10 8.6V11.4','#ad5b14',1.55),
  loaf:shape('M2 12Q5 2 14 3Q20 4 17 10Q14 17 6 17Q1 17 2 12Z','gold',1.15)+
    line('M6 6.7L8.6 9.7M10.3 4.6L12.8 7.6M4.2 10.6L6.6 13.3','#ad4511',1.65)+line('M13.8 4.6Q15.7 4.3 16 6.1',light),
  flower:line('M10 10V18','#2b783e',2)+shape('M10 17Q12 13 17 14Q16 18 10 17Z','green')+
    [[10,4],[14.6,7],[13,11.8],[7.3,11.8],[5.4,7]].map(([x,y])=>ball(x,y,3.2,'rose')).join('')+ball(10,8,3.05,'gold'),
  case:handle+tile(1.2,5.8,17.6,11.5,3,'wood')+line('M5.8 6.4V16.5M14.2 6.4V16.5','#ffdf85',1.8)+tile(8.7,9,2.6,3,1,'gold'),
  clock:ball(10,10,8.65,'red')+bead(10,9.55,6.7,light,'#ce4321',.75)+line('M10 5V10L13.3 11.4',stroke,1.8)+bead(10,10,1,'#db4827'),
  wait:shape('M4 3H16Q15.5 7 12 10Q15.5 13 16 17H4Q4.5 13 8 10Q4.5 7 4 3Z','blue')+
    tile(2.7,1.3,14.6,3.2,1.6,'wood')+tile(2.7,15.7,14.6,3.2,1.6,'wood')+
    path('M6.7 6.2H13.3L10 9.7ZM6.1 15.3L10 11L13.9 15.3Z','#ffdc55','#ad530e',.65),
  idle:shape('M4 15C-1 7 7 3 16 1.8Q18 1.4 17.8 4C17.3 13 12.5 19 4 15Z','green')+
    line('M2 18L13 7M7 13L6.5 9M10 10L14 11','#215e3d',1.5)+line('M5.6 7.2Q8 4.8 11.6 4.7',light),
  files:tile(2,2.7,8.5,7,2,'blue')+tile(2,5,16,12,2,'blue')+tile(4,4.3,12,10,2,'ivory')+
    shape('M1.6 10Q1 8 3 8H17Q19 8 18.4 10L17 15Q16.5 17 14.5 17H5.5Q3.5 17 3 15Z','gold')+line('M4.5 10H9.4',light),
  pine:tile(8,12,4,6.7,1.5,'wood')+
    shape('M2.2 12.7L8.5 4.6Q10 2.6 11.5 4.6L17.8 12.7Q20.3 16 10 16Q-.3 16 2.2 12.7Z','green')+
    shape('M4 7.7L8.6 2Q10 .2 11.4 2L16 7.7Q18 11 10 11Q2 11 4 7.7Z','green')+line('M7 6.7L9.3 3.8',light),
  lantern:handle+tile(4.5,5.4,11,11.4,4.6,'gold')+ball(10,12.4,2.9,'ivory')+
    tile(4.1,4.7,11.8,3.3,1.5,'red')+tile(4.1,15.4,11.8,2.9,1.4,'red'),
  music:line('M7 14V6L16 3V12.4','#284698',2.7)+shape('M6 5L17 1.7V6L6 9Z','blue')+
    ball(4.8,14.8,3.4,'blue')+ball(13.9,12.8,3.4,'blue'),
  fish:shape('M7 8Q16 .2 19 10Q16 19.8 7 12Q-.5 18 2 10Q-.5 2 7 8Z','blue')+
    line('M13.2 5.6Q10.3 10 13.2 14.4','#2251a3')+bead(15.5,9.4,1.05,'#23324d')+line('M8 9L9.9 7.6',light),
  flag:line('M4 3V18',stroke,2)+shape('M4 3Q8 1 11 3Q16 5 18.3 3.2L16 7L18 11Q15 13 11 11Q7 9 4 11Z','red')+
    line('M6 4.8Q8 4 10 5','#ffd9bb')+ball(4,2.5,1.45,'gold')
}


// Other jobs use the same silhouettes as the agenda, with a rounded lip and a shaded underside.
const pigments=new Map(Object.entries(activityColors).map(([name,color])=>[color,name]))
function sculpt({fill,shape:d,lines,details}){
  const c=pigments.get(fill),edge='#'+colors[c][3]
  const parts=details.replace(/fill="(#[a-f\d]{6})"/g,(attr,color)=>
    pigments.has(color)?'fill="'+paint(pigments.get(color))+'"':attr)
  return '<g transform="translate(0 .6)">'+path(d,edge,edge,1.8)+'</g>'+
    path(d,paint(c),edge,1.05)+(lines?line(lines,stroke,1.24):'')+
    (parts?'<g stroke="'+stroke+'" stroke-width="1.06">'+parts+'</g>':'')
}

export function bubbleArt(){
  return glaze+porcelain+shell(false,false)+shell(true,false)+shell(false,true)+shell(true,true)+arrow+
    Object.entries(icons).map(([code,glyph])=>group(code,mini[code]??sculpt(glyph))).join('')
}
