import {icon} from './sprites.js'
import {itemDrawing,path,fill,line,oval,dot,group,shine} from './item-art.js'
const gold='#ffc756',oak='#b96131',leather='#754333',white='#fff0bd',steel='#8db1b9',pine='#2c7062'
const svg=body=>'<svg class="px pack-drawing" viewBox="0 0 44 44" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">'+body+'</svg>'
const handle=path('M5 37 30 9l5 4L10 41Q5 42 5 37Z',oak)+line('#e8a555','M9 37 29 14')
const brass=oval(14,17,10,10,gold)+oval(14,17,5,5,'#534039')
const art={
  key:path('M16 22l7-7 18 17-4 6-5-5-4 4-4-4 4-4-3-3-3 3Z',gold)+brass+line(white,'M8 16q1-6 7-5M23 19l13 13'),
  hoe:handle+path('M18 7l3-4 18 12-3 6-6-6-7 10-9-7 11-6Z',steel)+line('#e8ffea','M16 18l7 5')+path('M26 9l5 4-3 4-5-4Z',gold),
  axe:handle+path('M20 5l10 3 3 6 8 6q-2 8-11 11l-2-9-6-9-6-2Z',steel)+line('#e0f6ee','M39 21q-2 5-8 8',3)+path('M22 9l7 2 3 5-6 2Z',gold),
  can:path('M17 25Q14 4 24 5Q35 4 31 23H26Q29 9 24 10Q18 9 21 24Z',gold)+
    path('M29 14Q46 9 40 28L32 34V28Q43 16 31 18Z',pine)+path('M11 24L4 14l-2 3 11 17Q23 41 34 34L32 17H13Z',pine)+
    oval(22,17,10,3,'#234859')+path('M2 17l6-6 3 4-7 6Z',gold)+line('#95d3b0','M17 22v10M21 23v10',2)+dot(26,26,2,gold),
  rod:line(white,'M37 7l-1 24',1.4)+line('#452d27','M5 39Q16 8 37 6',4.8)+line('#edb464','M6 38Q17 9 37 6',2.1)+
    oval(15,29,5,5,oak)+dot(15,29,2,gold)+oval(36,30,3.6,6,'#e65b3d')+line(white,'M33 31h6',2.4),
  patch:path('M5 12l24-7 9 27-25 8Z',oak)+path('M9 14l18-5 6 21-19 5Z',pine)+line(white,'M12 16l13-4 4 15-12 4Z',1.2)+
    path('M15 30L34 5Q39 2 37 9Z',steel)+line('#ffcc58','M34 8Q48 2 39 18Q29 28 34 38'),
  lens:line('#432e2c','M25 26l12 12',9)+line(oak,'M25 26l12 12',5)+oval(17,17,13,13,gold)+oval(17,17,10,10,'#83c5cc')+line(white,'M11 17q1-6 6-6',3),
  purse:path('M14 6l8 4 8-4-2 9Q51 39 22 40Q-6 39 16 15Z',oak)+line(gold,'M13 15h17M18 16l-5 9',3)+oval(25,28,8,8,gold)+dot(25,28,4,oak),
  letter:path('M4 12h36v25H4Z',white)+path('M4 12L22 27 40 12Z','#ffe9a5')+oval(22,25,5,5,'#c84736')+dot(21,24,1.4,white),
  star:path('M22 3l6 12 13 2-10 10 2 13-11-7-12 7 2-13L3 17l13-2Z',gold)+line(white,'M10 19l8-1 4-9',2.8),
  truck:path('M3 9h23v23H3Z',oak)+path('M26 17h9l6 10v5H26Z',pine)+path('M29 19h5l4 7h-9Z','#a4e1db')+
    line(gold,'M6 14h17M6 20h17M6 26h17')+oval(11,33,5,5,'#4a3036')+oval(33,33,5,5,'#4a3036')+dot(11,33,2,white)+dot(33,33,2,white)
}
export const gearArt=k=>art[k]?svg(art[k]):icon(k)
const stack=(k,n)=>{
  const raw=itemDrawing(k)
  if(!raw)return icon(k)
  if(k==='apple'&&n>1)return svg(group('translate(1 9) scale(.68)',raw)+group('translate(15 5) scale(.68)',raw)+
    (n>2?group('translate(7 13) scale(.71)',raw):''))
  if(k==='wheat')return svg(group('translate(-4 6) rotate(-15 22 22) scale(.85)',raw)+group('translate(12 1) rotate(17 22 22) scale(.86)',raw)+
    group('translate(1 2) scale(.95)',raw)+path('M14 29l15 2-1 4-15-2Z',oak))
  return svg(raw+(k==='honey'?shine(30,24):''))
}
export const objectArt=(k,n)=>'<span class="carried-object obj-'+k+'">'+stack(k,n)+
  (k==='bread'?'<i></i><i></i>':'')+'</span>'
