// Traveller details in the same forward / side / height coordinates as the
// skeleton. All the pieces share the street's depth buffer, even in the mirror.
import {mix} from './raster.js'

const ivory=0xffefc9,brass=0xffbd49,ink=0x342337,hide=0x74412c,saddle=0xb86a36
const sides=[-1,1]

export function travellerFace(style,r,{dot,line,fine,closed,mouth,k}){
  const {skin,locks,beard,specs,cut,hat}=style
  const [eyes,slant,smile,mark]=style.expression||['round',0,'smile']
  const blush=mix(skin,0xde5b46,mark==='blush'?.55:.35)
  const shadow=mix(skin,0x9c4435,.42)
  const close=k>=2.1
  for(const side of sides){
    const ear=side*r
    if(!['long','bob','flower'].includes(cut)){
      dot(.003,ear,-.049,.061,skin)
      if(close)dot(.021,ear+side*.036,-.053,.026,blush)
      if(cut==='crop'||cut==='part'){
        line([.123,ear*.89,.133],[.093,ear*.97,-.023],.055,locks,.022)
        if(close)line([-.141,ear*.88,.093],[-.205,ear*.72,.023],.025,style.glint,.012)
      }
    }
    if(!fine)continue
    // Place each eye just inside the cheek surface, with a small catchlight.
    const s=ear*.435,front=.242
    if(specs){
      // Leave the centre open. The lid and pupil sit behind the wire rim.
      let start
      for(let i=0;i<=12;i++){
        const a=i*Math.PI/6,y=Math.cos(a)
        const point=[.301-y*.026,s+side*.096*y,.003+.097*Math.sin(a)]
        if(start)line(start,point,.013,i>7&&i<11?hide:ink)
        start=point
      }
      line([.277,s+side*.094,.021],[.034,ear,.018],.016,ink)
    }
    if(closed||eyes==='happy'){
      const top=closed?-.014:.027
      for(const d of sides)line([front+.019,s,top],[front+.017,s+d*.042,.003],.014,ink)
    }else{
      const size=eyes==='round'?.031:eyes==='steady'?.025:.02
      line([front,s,.03],[front,s,.02-size],size,ink)
      if(close)dot(front+size,s+.008,.033,.012,ivory)
    }
    if(!close)continue
    if(!specs)line([.268,side*.072,.092+slant*.009],[.221,side*.166,.106-slant*.009],.016,locks,.011)
    if(!beard){
      line([.22,side*.176,-.062],[.194,side*.204,-.062],.023,blush,.016)
      if(mark==='freckles')dot(.231,side*.175,-.062,.012,shadow)
    }
  }
  if(hat==='visor'&&cut==='crop'){
    // A few tapered locks peek out from under the raised bill.
    for(const side of sides)line([.168,side*.2,.164],[.14,side*.229,.064],.058,style.hair,.023)
    line([.235,.004,.161],[.217,.135,.111],.04,locks,.021)
  }
  if(!fine)return
  if(specs)line([.326,-.031,.024],[.326,.031,.024],.014,ink)
  dot(.279,0,-.057,.028,mix(skin,ivory,.19))
  if(close)line([.285,-.015,-.077],[.285,.014,-.077],.012,shadow)
  if(mouth||smile==='laugh'||smile==='grin'){
    line([.251,-.026,-.148],[.251,.026,-.148],.038,0x883d36)
    if(close)line([.286,-.032,-.138],[.286,.032,-.138],.014,ivory)
  }else if(!beard||beard==='chin'){
    const lip=mix(skin,0x652538,.76),corner=smile==='calm'?-.146:-.126
    for(const side of sides)line([.256,0,-.146],[.252,side*.062,corner],.015,lip,.012)
  }
}

export function travelCap({hatColor:c,seam,trim},{shape,line,dot,k,fine}){
  const piping=mix(c,seam,.55)
  // Raise the centre of the brim above the sight line of the town camera.
  shape(0,0,0,[[.153,.322,.327],[.198,.342,.344,seam],[.251,.338,.34,c],
    [.352,.301,.306,c,-.012],[.429,.225,.229,c,-.024],[.47,.126,.13,c,-.027],[.479,0,0,c,-.027]])
  shape(.29,0,.219,[[-.025,.188,.269],[-.001,.205,.274,seam],
    [.014,.192,.261,c],[.028,0,0,c]],.22,.16)
  dot(-.027,0,.48,.033,seam)
  if(!fine)return .53
  if(k>=2.1){
    for(const side of sides){
      const row=[[-.028,0,.478],[.124,side*.162,.432],[.187,side*.224,.354],[.213,side*.264,.227]]
      for(let n=1;n<row.length;n++)line(row[n-1],row[n],.011,piping)
      dot(-.122,side*.299,.288,.016,seam)
    }
    line([-.337,-.087,.17],[-.337,.087,.17],.025,seam)
  }
  // Embroidered sprout on an ivory patch.
  line([.316,0,.29],[.292,0,.345],.058,ivory)
  if(k>=2.1){
    line([.369,0,.302],[.348,.029,.351],.014,trim,.02)
    line([.369,0,.302],[.366,-.028,.33],.013,trim,.016)
  }
  return .53
}

export function walkingShoe(style,f,s,heel,toe,side,{shape,line,k}){
  const c=style.shoes,accent=mix(c,style.trim,.72)
  const pitch=(toe-heel)/.245,h=heel+pitch*.104
  // Roll the entire sole about the heel. The tongue, laces and ankle follow
  // that plane through toe-off, so the toe stays planted until the foot lifts.
  shape(f+.104,s,h,[
    [.006,.193,.102],[.036,.216,.116,0x946044],[.074,.214,.115,ivory],
    [.109,.208,.112,c],[.14,.168,.108,c,-.028],[.19,.118,.098,c,-.09],
    [.217,.105,.095,accent,-.1],[.219,0,0,accent,-.1]
  ],.25,pitch)
  if(k<2.1)return
  const at=(x,y,z)=>[f+x,s+y*side,heel+z+x*pitch]
  line(at(-.065,.084,.118),at(.087,.107,.105),.021,accent,.015)
  for(const x of [.098,.15]){
    const z=.211-(x-.098)*.54
    line(at(x,-.062,z),at(x,.062,z),.014,mix(c,hide,.54))
  }
}

export function travelPack(style,shirt,{back,chest,hip,sh,shift,sway,roll,waist,torso},{shape,line,dot,k,fine}){
  const {trim,fabric,build:w}=style,span=sh-hip
  const welt=mix(shirt,hide,.52),canvas=mix(trim,ivory,.24)
  // The pack leans with the spine. Each section sits behind the matching
  // chest/waist section, keeping the upper straps on the shoulders.
  const row=(u,depth,width,paint,extra=0)=>[u*span,depth,width*w,paint,
    back+(chest-back)*u-.322*w+extra,shift+(sway-shift)*u,roll*u*.65]
  shape(0,0,hip,[row(.091,.106,.215),row(.155,.16,.277,hide),row(.219,.166,.283,saddle),
    row(.661,.16,.28,trim),row(.71,.173,.295,fabric),row(.765,.18,.299,ivory),
    row(.856,.175,.29,canvas),row(.898,.115,.23,trim),row(.91,0,0,trim)],.31)
  if(fine){
    shape(0,0,hip,[row(.258,.048,.178,null,-.14),row(.299,.065,.202,fabric,-.14),
      row(.474,.069,.202,trim,-.145),row(.516,.067,.206,canvas,-.145),
      row(.535,.048,.193,canvas,-.14)],.32)
    const clasp=(u,f)=>[back+(chest-back)*u-.322*w-f,shift+(sway-shift)*u,hip+span*u]
    line(clasp(.805,.176),clasp(.584,.169),.043,hide)
    dot(...clasp(.614,.21),.034,brass)
    if(k>=2.1){
      const loop=s=>[chest-.31*w,sway+s,hip+span*.972]
      line(loop(-.067),loop(.067),.025,hide)
      for(const side of sides)line(loop(side*.067),[chest-.31*w,sway+side*.088,hip+span*.875],.025,hide)
      // Use the actual centre front of the jacket, including the waist pinch.
      const front=([h,depth,,,f,s])=>[f+depth,s,h]
      const waistline=front(torso[3]),bust=front(torso[4]),neck=front(torso[5])
      line(waistline,bust,.019,welt)
      line(bust,neck,.019,welt)
      for(const u of [.16,.59,1]){
        const button=bust.map((v,i)=>waistline[i]+(v-waistline[i])*u)
        dot(button[0]+.018,button[1],button[2],.024,brass)
      }
    }
  }
  for(const side of sides){
    const shoulder=sh+side*roll*.73
    const path=[
      [chest-.311*w,sway+side*.17*w,hip+span*.814],
      [chest-.178*w,sway+side*.202*w,shoulder-.011],
      [chest-.025*w,sway+side*.195*w,shoulder+.027],
      [chest+.126*w,sway+side*.19*w,shoulder+.003],
      [chest+.205*w,sway+side*.175*w,shoulder-.13],
      [chest+.231*w,sway+side*.184*w,sh-.303+side*roll*.35],
      [waist+.176*w,shift*.8+side*.205*w,hip+.274],
      [back+.102*w,shift+side*.305*w,hip+.176],
      [back-.215*w,shift+side*.267*w,hip+.155]
    ]
    for(let i=1;i<path.length;i++)line(path[i-1],path[i],i>6?.038:.045,hide)
    if(!fine)continue
    const slide=path[5]
    line([slide[0]+.029,slide[1]-.045,slide[2]],[slide[0]+.029,slide[1]+.045,slide[2]],.022,brass)
    line([chest+.063,sway+side*.12*w,sh+.066],
      [chest+.213*w,sway+side*.018,sh-.084],.036,welt,.024)
  }
}
