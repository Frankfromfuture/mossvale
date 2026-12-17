import {dyes,footwear} from './player.js'

// Small shop illustrations use the same fabric swatches as the street actor.
const ink='#392c3b',gold='#ffbe48',milk='#fff2ce',blue='#416797',red='#d64a47',pine='#28705d'
export const swatch=n=>'#'+n.toString(16).padStart(6,'0')
const path=(d,c='none',s=ink,w=1.75)=>'<path d="'+d+'" fill="'+c+'" stroke="'+s+'" stroke-width="'+w+'"/>'
const seam=(d,c=milk,w=1.6)=>path(d,'none',c,w)
const dot=(x,y,r,c)=>'<circle cx="'+x+'" cy="'+y+'" r="'+r+'" fill="'+c+'"/>'
function clothes(i,c){
  const flare=[3,4,7].includes(i),light=[2,5,9,10].includes(i)
  const sleeves=light?'L41 22L34 25L32 21':'L42 32L35 34L31 23'
  const other=light?'L10 25L3 22':'L9 34L2 32'
  const shape='M15 7L22 11L29 7L37 12'+sleeves+(flare?'L36 40H8L13 23':i===9?'V33H12V21':'V37H12V21')+other+'L7 12Z'
  const base=path(shape,c)+path('M15 7Q22 12 29 7Q22 20 15 7Z',milk)+
    seam('M9 14L6 21M14 24V30', '#ffffff77',2)+seam('M30 25L30 34H15','#30203847',3)
  const trim=seam('M13 34H31',milk)
  const buttons=dot(22,21,1.25,gold)+dot(22,26,1.25,gold)+dot(22,31,1.25,gold)
  const details=[
    path('M13 9Q12 1 22 3Q32 1 31 9L22 15Z',c)+seam('M18 13L18 21M26 13V19')+path('M18 25H26L29 31H15Z','#23173533',ink,1.1),
    path('M13 7Q22 13 31 7L32 13L26 16L29 29L22 31L21 16L12 13Z',gold)+seam('M23 25L28 24M13 11L22 14',red),
    path('M12 24H32V29H12Z','#71382a')+path('M19 23H25V30H19Z',gold)+seam('M21 26H23',ink),
    path('M14 7L18 5L22 12L26 5L31 8L25 19L22 16L19 19Z',milk)+seam('M22 16V39',ink)+buttons+seam('M12 29L17 26M27 26L32 29'),
    path('M13 23H31L36 39Q22 43 8 39Z',c)+seam('M12 26H31M10 36Q22 40 34 36',milk,2)+seam('M18 28L16 36M26 28L28 36','#32163266'),
    path('M14 8H17V17H27V8H30V21L34 36H10L14 21Z',milk)+path('M18 24H26V30H18Z',c)+seam('M15 22H29',red),
    path('M13 8L22 20L31 8V34L25 38L22 35L19 38L13 34Z',c)+seam('M16 8L22 18L28 8M22 18V34',ink)+buttons,
    seam('M15 9L30 24M29 9L14 24',milk,2.8)+path('M12 21H32V26H12Z',gold)+path('M24 23L34 30L29 34L23 27L21 35L17 32Z',red),
    seam('M13 9L30 30',ink,4)+seam('M13 9L30 30',gold,1.8)+path('M21 23L36 20L38 33L23 36Z','#b57042')+seam('M22 28L36 25',milk)+dot(30,27,1.8,gold),
    seam('M9 12L5 21M35 12L39 21M14 30H30',milk,2)+path('M18 16H26L21 26H18L22 19H18Z',milk,'none'),
    path('M12 9L16 6L22 13L28 6L32 9L22 21Z',blue)+seam('M14 10L22 17L30 10')+path('M22 16L26 20L22 28L18 20Z',red)+trim,
    seam('M14 9V30M30 9V30',ink,4)+seam('M14 10V29M30 10V29',pine,2)+path('M12 19H16V23H12ZM28 19H32V23H28Z',gold)
  ]
  return base+details[i]
}
function headwear(i,c){
  const crown=path('M6 26Q6 9 21 9Q37 9 37 26Z',c)+seam('M10 20Q12 14 17 13')
  const rim=path('M5 24H38L39 30Q23 34 5 30Z',c)
  switch(i){
    case 0:return path('M6 25Q8 10 22 10Q36 10 38 25V30H6Z','#d9e3ef')+seam('M7 36L37 6',red,4)
    case 1:case 6:return crown+path('M6 24H37V28L20 31Q10 35 2 32Z',c)+seam('M22 10Q17 15 18 24',ink,1.2)+dot(22,9,2,gold)
    case 2:return crown+seam('M14 12L12 24M20 11V24M26 11L28 24M31 14L34 24','#37263865')+rim+dot(21,8,6,ink)+dot(21,8,4,milk)
    case 3:return path('M20 11L22 6L25 7L24 11Q44 15 39 23L34 29L9 33Q-5 17 20 11Z',c)+path('M7 29L35 24V30L11 34Z',ink)+seam('M10 21Q15 15 21 15')
    case 4:case 5:return path('M2 27Q4 21 22 21Q39 21 42 27Q41 35 22 35Q4 35 2 27Z',c)+path('M9 26L12 12Q22 7 32 12L35 26Q23 32 9 26Z',c)+seam('M11 22Q22 26 33 22',i===4?red:ink,4)+seam('M15 15L14 19M6 29L14 32')
    case 7:return path('M6 31Q2 10 23 11Q41 13 37 31H31Q34 17 22 17Q10 17 12 31Z',c)+path('M12 16Q0 16 6 6L14 11Q23 5 24 10Q24 18 12 16Z',red)+dot(14,13,3,gold)
    case 8:return path('M6 14Q22 5 38 14L23 35L14 24L7 34L3 30L11 21Z',c)+seam('M9 16Q21 10 34 15L23 29L16 21')+dot(22,19,2.4,milk)
    case 9:return path('M11 24Q-2 20 6 10Q11 5 16 9Q23 0 30 9Q40 5 41 16Q41 23 33 24V35H11Z',milk)+seam('M12 26H32M16 23L14 16M26 23L28 14',gold,2)
    case 10:return path('M8 26L3 15L22 8L41 16L36 27Z',c)+path('M7 24H37Q37 35 22 34Q7 34 7 24Z',ink)+seam('M10 26H34',gold,2)+dot(22,18,4,gold)+dot(22,18,1.6,milk)
  }
}
function shoe(c){
  return path('M6 12Q14 18 20 10L30 22Q42 25 41 31L36 35H6L3 31Z',c)+path('M4 28L18 31L40 28V34L22 36L4 34Z',milk)+
    seam('M18 19L23 15M21 22L26 18M24 25L29 21M9 17V23',milk,2.1)+dot(13,24,2,gold)
}
const glasses=path('M3 18Q11 11 19 18Q21 31 11 31Q2 30 3 18ZM25 18Q33 11 41 18Q42 30 33 31Q23 31 25 18Z','#a6dfec',ink,2.6)+seam('M19 20Q22 17 25 20M4 19L1 13M40 19L43 13',ink,2.6)+seam('M7 23L11 19M29 23L33 19',milk,2.2)
export function garmentIcon(item,color){
  const i=item.index,c=swatch(dyes[color])
  const art=item.slot==='coat'?clothes(i,c):item.slot==='shoes'?shoe(swatch(footwear[i])):item.slot==='hat'?
    (i===6?'<g transform="translate(44) scale(-1 1)">':'')+headwear(i,i===9?milk:color===12&&i===1?gold:c)+(i===6?'</g>':''):
    glasses+(i?'':seam('M6 36L38 7',red,4))
  return '<svg class="garment" viewBox="0 0 44 44" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">'+art+'</svg>'
}
