import {tint} from './pack-kit.js'
// Figure details in the same forward / side / height coordinates as the
// skeleton. All the pieces share the street's depth buffer, even in the mirror.
import {mix} from './raster.js'
import {faceExpression} from './portraits.js'

const ivory=0xffefc9,brass=0xffbd49,ink=0x342337,hide=0x74412c,saddle=0xb86a36
const sides=[-1,1]

export function modelFace(style,r,{dot,line,fine,closed,lids=0,mouth,k}){
  const {skin,locks,beard,specs,cut,hat}=style
  const [eyes,slant,smile,mark]=faceExpression(style)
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
    const s=ear*.435,front=style.traveller?.242:.253
    if(specs){
      // Leave the centre open. The lid and pupil sit behind the wire rim.
      const rim=style.prop==='scope'?0x715335:ink
      if(close){
        let start
        for(let i=0;i<=12;i++){
          const a=i*Math.PI/6,y=Math.cos(a)
          const point=[.301-y*.026,s+side*.096*y,.003+.097*Math.sin(a)]
          if(start)line(start,point,.013,i>7&&i<11?hide:rim)
          start=point
        }
      }else{
        // At street size each lens spans only two or three pixels.
        line([.283,s-.073,.058],[.283,s+.073,.058],.021,rim)
      }
      line([.277,s+side*.094,.021],[.034,ear,.018],.016,rim)
    }
    if(lids>0&&!closed){
      const openness=1-lids
      line([front+.016,s,-.009+.04*openness],[front+.016,s,-.009],.012+.015*openness,ink)
      for(const d of sides)line([front+.017,s,-.01],[front+.012,s+d*.042*lids,.003],.012,ink)
    }else if(closed||eyes==='happy'){
      const top=closed?-.014:.027
      for(const d of sides)line([front+.019,s,top],[front+.017,s+d*.042,.003],.014,ink)
    }else{
      const size=eyes==='round'?.031:eyes==='steady'?.027:.021
      if(eyes==='narrow')line([front+.012,s-.021,.014],[front+.012,s+.021,.014],size,ink)
      else{
        line([front,s,.03],[front,s,.02-size],size,ink)
        if(close)dot(front+size,s+.008,.033,.012,ivory)
      }
    }
    if(!close)continue
    if(!specs)line([.268,side*.072,.092+slant*.009],[.221,side*.166,.106-slant*.009],style.build>1.12?.022:.016,locks,.011)
    if(mark==='lines')line([.224,side*.172,-.019],[.192,side*.209,-.031],.011,shadow)
    if(!beard){
      line([.22,side*.176,-.062],[.194,side*.204,-.062],.023,blush,.016)
      if(mark==='freckles'){
        dot(.24,side*.169,-.062,.012,shadow)
        dot(.221,side*.199,-.078,.01,shadow)
      }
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
    const front=style.traveller?.268:.251
    line([front,-.026,-.148],[front,.026,-.148],.038,0x883d36)
    if(close)line([front+.035,-.032,-.138],[front+.035,.032,-.138],smile==='grin'?.021:.014,ivory)
  }else if(!beard||beard==='chin'){
    const lip=mix(skin,0x652538,.76),corner=smile==='calm'?-.146:-.126
    for(const side of sides){
      if(style.traveller){
        // Follow the rounded jaw out to the corners of the smile.
        const mid=[.275,side*.035,-.146+(corner+.146)*.28]
        line([.275,0,-.146],mid,.014,lip,.013)
        line(mid,[corner===-.146?.267:.273,side*.065,corner],.013,lip,.01)
      }else line([.256,0,-.146],[.252,side*.062,corner],.015,lip,.012)
    }
  }
}

export function travelCap({hatColor:c,seam,trim,prop,traveller},{shape,line,dot,k,fine}){
  const piping=mix(c,seam,.55)
  // Raise the centre of the brim above the sight line of the town camera.
  const crown=[[.153,.322,.327],[.198,.342,.344,seam],[.251,.338,.34,c],
    [.352,.301,.306,c,-.012],[.429,.225,.229,c,-.024],[.47,.126,.13,c,-.027],[.479,0,0,c,-.027]]
  shape(0,0,0,crown)
  shape(.29,0,.219,[[-.025,.188,.269],[-.001,.205,.274,seam],
    [.014,.192,.261,c],[.028,0,0,c]],.22,.16)
  dot(-.027,0,.48,.033,seam)
  if(!fine)return .53
  if(k>=2.1){
    for(const side of sides){
      const row=traveller?crown.slice(1).map(([z,rf,rs,,offset=0])=>
        [offset+rf*Math.SQRT1_2,side*rs*Math.SQRT1_2,z]):[[-.028,0,.478],[.124,side*.162,.432],[.187,side*.224,.354],[.213,side*.264,.227]]
      for(let n=1;n<row.length;n++)line(row[n-1],row[n],.011,piping)
      dot(-.122,side*.299,.288,.016,seam)
    }
    line([-.337,-.087,.17],[-.337,.087,.17],.025,seam)
  }
  // The postal cap carries a sealed envelope in place of the sprout.
  if(prop==='letter'){
    line([.316,-.055,.311],[.316,.055,.311],.049,ivory)
    if(k>=2.1){
      for(const side of sides)line([.36,side*.072,.334],[.368,0,.301],.011,seam)
      dot(.372,0,.305,.021,0xbd3b2a)
    }
    return .53
  }
  line([.316,0,.29],[.292,0,.345],.058,ivory)
  if(k>=2.1){
    line([.369,0,.302],[.348,.029,.351],.014,trim,.02)
    line([.369,0,.302],[.366,-.028,.33],.013,trim,.016)
  }
  return .53
}

export function walkingShoe(style,f,s,heel,toe,side,{shape,line,k}){
  // Work shoes keep the dark upper and leather sole from the original outfit.
  const c=style.shoes??0x302536,accent=style.shoes?mix(c,style.trim,.72):hide
  const pitch=(toe-heel)/.245,h=heel+pitch*.104
  // Roll the entire sole about the heel. The tongue, laces and ankle follow
  // that plane through toe-off, so the toe stays planted until the foot lifts.
  shape(f+.104,s,h,[
    [.006,.193,.102],[.036,.216,.116,0x946044],[.074,.214,.115,style.shoes?ivory:hide],
    [.109,.208,.112,c],[.14,.168,.108,c,-.028],[.19,.118,.098,c,-.09],
    [.217,.105,.095,accent,-.1],[.219,0,0,accent,-.1]
  ],.25,pitch)
  if(k<2.1)return
  const at=(x,y,z)=>[f+x,s+y*side,heel+z+x*pitch]
  line(at(-.065,.084,.118),at(.087,.107,.105),.021,accent,.015)
  for(const x of [.098,.15]){
    const z=.211-(x-.098)*.54
    line(at(x,-.062,z),at(x,.062,z),.014,style.shoes?mix(c,hide,.54):saddle)
  }
}

export function travelPack(style,shirt,{back,chest,hip,sh,shift,sway,roll,waist,torso,loose=false},{shape,line,dot,k,fine}){
  const {kit,build:w}=style,span=sh-hip
  const trim=kit?tint(kit):style.trim,fabric=kit?mix(trim,hide,[.16,.33,.53][kit.fabric]):style.fabric
  const welt=mix(shirt,hide,.52),canvas=mix(trim,ivory,.24)
  // The pack leans with the spine. Each section sits behind the matching
  // chest/waist section, keeping the upper straps on the shoulders.
  const row=(u,depth,width,paint,extra=0)=>[u*span,depth,width*w,paint,
    back+(chest-back)*u-.322*w+extra,shift+(sway-shift)*u,roll*u*.65]
  shape(0,0,hip,[row(.091,.106,.215),row(.155,.16,.277,hide),row(.219,.166,.283,saddle),
    row(.661,.16,.28,trim),row(.71,.173,.295,fabric),row(.765,.18,.299,ivory),
    row(.856,.175,.29,canvas),row(.898,.115,.23,trim),row(.91,0,0,trim)],.31)
  if(kit){
    const at=(u,s=0,d=.17)=>[back+(chest-back)*u-.322*w-d,shift+(sway-shift)*u+s*w,hip+u*span]
    for(let i=0;i<kit.rank;i++)dot(...at(.32+i*.088,.212,.149),.033,brass)
    if(kit.pockets||kit.rank>=2)for(const side of sides){
      line(at(.23,side*.29,.022),at(.55,side*.29,.022),.103,fabric)
      dot(...at(.56,side*.29,.026),.107,canvas)
      dot(...at(.5,side*.34,.112),.032,brass)
    }
    if(kit.tool){
      const rod=kit.tool==='rod',end=rod?1.53:1.11
      line(at(.1,-.25,.08),at(end,-.4,.06),rod?.021:.036,saddle)
      if(rod)line(at(end,-.4,.06),at(.95,-.51,.07),.01,ivory)
      else if(kit.tool==='can'){
        dot(...at(.84,-.41,.12),.15,trim)
        line(at(.8,-.45,.13),at(.96,-.64,.13),.037,ivory)
      }else line(at(end,-.34,.06),at(end-.03,-.56,.09),.046,kit.tool==='hoe'?0x748694:0xbac4c4,kit.tool==='axe'?.12:.071)
    }
    if(kit.charm){
      line(at(.77,.24),at(.48,.34,.18),.018,brass)
      dot(...at(.45,.35,.18),.082,({crystal:0x87f7f2,shell:0xffc6ac,toy:0xe06434})[kit.charm]||brass)
    }
  }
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
    }
    if(k>=2.1&&!loose){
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
  if(loose){
    for(const side of sides){
      const y=side*.16*w
      line([.12,y,hip+.765],[.24,y,hip+.46],.036,hide)
      line([.24,y,hip+.46],[.12,y,hip+.18],.036,hide)
    }
    return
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

// Stitch onto the actual rings of the coat. A fractional row lies between
// two seams, and side is a fraction of the local width. Nothing is attached
// to a fixed world height when the wearer turns, leans or lifts a shoulder.
export function garmentDetails({coat,trim,fabric,prop},rows,{dot,line}){
  const chest=rows.length-4
  const at=(row,side=0,lift=.008)=>{
    const i=Math.floor(row),u=row-i,a=rows[i],b=rows[i+1]
    const along=j=>(a[j]||0)*(1-u)+(b[j]||0)*u
    return [along(4)+along(1)*Math.sqrt(1-side*side)+lift,along(5)+along(2)*side,along(0)+along(6)*side]
  }
  const red=0xc54838
  if(coat==='bib'){
    // Folded apron pocket, with a seam at each side.
    for(const side of sides){
      const corner=at(2.68,side*.49)
      line(at(2.68),corner,.019,fabric)
      line(corner,at(1.81,side*.42),.012,fabric)
    }
    line(at(3.95,-.4),at(3.95,.4),.022,trim)
    return
  }
  if(coat==='strap'){
    const clasp=at(4,0,.024)
    line(at(5.7,.7),at(5,.38),.046,trim)
    line(at(5,.38),clasp,.046,trim)
    line(clasp,at(3.46,-.56),.047,trim)
    line(at(3.46,-.56),at(3,-.98),.047,trim)
    dot(clasp[0]+.037,clasp[1],clasp[2],.048,brass)
    return
  }
  if(coat==='hood'||coat==='scarf'){
    if(coat==='hood')for(const side of sides){
      const tip=at(3.9,side*.32,.026)
      line(at(5.7,side*.34),at(5,side*.27,.029),.02,ivory)
      line(at(5,side*.27,.029),tip,.021,ivory)
      dot(...tip,.03,brass)
    }
    else line(at(4.11,.15,.088),at(4.11,.54,.11),.022,fabric)
    return
  }
  if(coat==='skirt'||coat==='sash'){
    if(coat==='skirt'){
      const knot=at(5,0,.034)
      for(const side of sides)line(knot,at(5.18,side*.38,.032),.026,fabric,.056)
      dot(knot[0]+.026,knot[1],knot[2],.04,brass)
    }else{
      line(at(5.65,.55),at(4,.04),.053,trim)
      line(at(4,.04),at(3,-.48),.048,trim)
      const knot=at(2.64,-.58,.025)
      dot(...knot,.056,fabric)
      for(const side of sides)line(knot,at(1.48,-.49+side*.16),.034,trim,.047)
    }
    return
  }
  if(coat==='sport'||coat==='sailor'){
    if(coat==='sport'){
      line(at(4.49,.34),at(4.49,.57),.045,ivory)
      dot(...at(4.49,.45,.052),.022,trim)
    }else{
      for(const side of sides)line(at(chest+1,side*.12),at(chest+1.46,side*.51),.024,ivory)
      dot(...at(chest+.92,0,.058),.044,red)
    }
    return
  }
  if(coat==='belt'){
    line(at(2.45,-.19,.02),at(2.45,.19,.02),.04,brass)
    line(at(2.45,-.11,.044),at(2.45,.11,.044),.02,hide)
    if(prop==='wood')line(at(5.65,.59),at(4,.48),.054,hide)
  }else if(coat==='long'||coat==='vest'){
    for(const side of sides)line(at(5.42,side*.54),at(4.34),.044,trim,.025)
    if(prop==='purse')for(const side of sides)line(at(5.16),at(5.2,side*.21),.028,red,.048)
  }
  for(const row of [3.19,3.7,4.2])dot(...at(row,0,.018),.029,prop==='case'?trim:brass)
  if(prop==='watch'){
    line(at(3.7),at(3.49,.33),.014,brass)
    line(at(3.49,.33),at(3.72,.58),.014,brass)
  }else if(prop==='case'){
    line(at(4.39,-.58),at(4.39,-.29),.062,ivory)
    line(at(4.39,-.56,.066),at(4.39,-.31,.066),.017,red)
    line(at(4.19,-.44,.066),at(4.59,-.44,.066),.017,red)
  }else if(prop==='flag'){
    line(at(4.46,.27),at(4.46,.66),.032,brass)
  }
}
