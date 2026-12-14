import * as E from './vendor/engine.js'
import {color} from './court.js'
import {look} from './wardrobe.js'
import {motion,footfall,smooth} from './motion.js'

const ink=0x302536,navy=0x283850,leather=0x68402c,wood=0xb0713d,cream=0xffedc8,gold=0xffcc4f
const {sin,cos,abs,max}=Math

// Coordinates are forward, sideways, up, in the walker's frame. Only the
// skeleton casts shadows. Small seams and props use the same depth buffer.
export function drawActor(p,x,y,z,k,time,talking,rain,dt,scale){
  const m=motion(p,dt,talking,E.STILL)
  const style=look(p)
  const {height,build:w,stance,stride,skin,coat,trim,prop}=style
  const shirt=p.color,fx=cos(m.yaw),fy=sin(m.yaw),fine=k>=1.1
  const P=(f,s,h)=>[x+(fx*f-fy*s)*k,y+(fy*f+fx*s)*k,z+h*k*height]
  const dot=(f,s,h,r,c)=>E.sphere(...P(f,s,h),r*k,color(c),'solid')
  const bone=(a,b,r,t,c)=>E.dynamicAdd(P(...a),P(...b),r*k,t*k,()=>color(c))
  // A single band of small overlapping samples is enough for a buckle or strap.
  function line(a,b,r,c,end=r){
    const df=b[0]-a[0],ds=b[1]-a[1],dh=b[2]-a[2]
    const n=Math.ceil(Math.hypot(df,ds,dh)/max(.075,Math.min(r,end)*.82))||1
    for(let i=0;i<=n;i++){
      const u=i/n
      dot(a[0]+df*u,a[1]+ds*u,a[2]+dh*u,r+(end-r)*u,c)
    }
  }

  const {walk,run,chat,play}=m
  const event=!talking&&!p.walking?(p.performing||(p.social>0?p.to?.kind:null)):null
  const dance=event==='dance'?sin(time*5+p.i%2*Math.PI):0
  const cycle=m.phase*Math.PI*2,step=cos(cycle-.22)*walk
  const t=time*(.9+stride*.12)+p.i*2.37
  const beat=sin(t*4),idle=(1-walk)*(1-chat)*(1-play)
  const pause=idle*max(0,cos(t*1.36))**3
  const skate=prop==='board',breath=sin(2.2*t)*(1-walk)
  const shift=sin(cycle)*(.052-.022*run)*walk
  const sway=shift+.019*breath+.13*dance
  const dip=.14*abs(dance)+(skate?.16+.04*beat:play*.15*(1+beat))+walk*(.045+.034*run)*(.94+cos(2*cycle-.83))
  const hip=1.23-dip,back=skate?-.11:0
  const lean=style.lean+.048*walk+.113*run+.029*chat*beat+((prop==='book'||prop==='paint')?.115*pause:0)
  const chest=back+sin(lean)*.94,sh=hip+cos(lean)*.94+.021*breath+dip*.18
  const jaw=chest+.045+sin(lean)*.33,head=sh+.46+.038*chat*beat+(prop==='scope'?.06*pause:0)
  const pants=coat==='bib'||coat==='belt'||coat==='vest'?0x483634:navy
  for(const side of [-1,1]){
    const {forward:f,heel,toe}=footfall(m,side,scale,skate?.32:.075)
    const s=side*stance,foot=[f,s,.12+heel]
    // Find a forward-facing knee between the hip and planted heel. The
    // extra bend on toe-off comes from the changing hip–ankle distance.
    const df=f-back,dh=hip-foot[2],span=Math.hypot(df,dh)
    const bend=Math.sqrt(max(.006,.58**2-.25*span*span))/span
    const knee=[back+df*.5+dh*bend,s+shift*.5,hip-dh*.5+df*bend]
    bone(foot,knee,.1,.127,coat==='sport'?skin:pants)
    bone(knee,[back,.16*w*side+shift,hip],.13,.156*w,pants)
    bone(foot,[f+.18,s*1.06,.105+toe],.108,.112,style.shoes||ink)
    if(fine)dot(f,s,.23+heel,.109,style.shoes?shirt:leather)
  }
  const wide=coat==='skirt'||coat==='sash',long=coat==='long'
  const low=wide?hip-.31:long?hip-.17:hip+.07
  bone([back,0,low],[chest,sway,sh-.1],(wide?.43:long?.365:.315)*w,.32*w,shirt)
  const shoulder=.335*w
  const twist=step*(.042+.036*run)
  bone([chest+twist,sway-shoulder*.77,sh-.06],[chest-twist,sway+shoulder*.77,sh-.06],.19,.19,shirt)
  bone([chest,sway,sh+.02],[jaw,sway,head-.12],.14,.15,skin)
  if(coat==='bib'){
    line([back+.25*w,0,hip-.1],[chest+.22*w,sway,sh-.18],.25*w,trim,.154*w)
    if(fine)for(const i of [-1,1])line([chest+.24*w,i*.14,sh-.25],[chest+.145*w,i*.22,sh+.055],.041,trim)
  }else if(coat==='sailor'){
    for(const u of [.25,.54])dot(back+u*(chest-back),0,hip+u,.342*w,cream)
  }else if(coat==='hood'||coat==='scarf'||long||wide){
    line([chest-.12,-.21,sh+.06],[chest-.12,.21,sh+.06],coat==='hood'?.212:.146,trim)
    line([chest+.18,-.185,sh+.045],[chest+.2,.18,sh+.04],.099,trim)
    if(long||coat==='scarf')line([chest+.22,.19,sh],[chest+.32,.14,sh-.42],.09,trim)
    if(coat==='sash')line([back+.05,-.19,hip+.23],[back+.05,.19,hip+.23],.267,trim)
  }else if(coat==='strap'||coat==='pack'){
    const pack=coat==='pack'
    const a=pack?back-.34:back,b=pack?0:-.41
    line([a,b,hip+.21],[a+.05,b,hip+(pack?.57:.35)],.267,pack?trim:leather)
    line([a-.05,b-.18,hip+(pack?.77:.48)],[a-.05,b+.18,hip+(pack?.77:.48)],.12,pack?cream:trim)
    if(pack){
      for(const i of [-1,1])line([chest+.11,i*.245,sh+.06],[back+.23,i*.22,hip+.22],.061,leather)
    }else{
      line([chest+.16,.244,sh+.08],[chest+.315,0,sh-.27],.057,trim)
      line([chest+.315,0,sh-.27],[back+.16,-.42,hip+.35],.057,trim)
    }
  }else if(coat==='vest'){
    for(const i of [-1,1])line([back+.23*w,i*.14,hip+.18],[chest+.14*w,i*.22,sh-.03],.158,trim,.136)
  }else if(coat==='belt'){
    line([back+.05,-.17*w,hip+.05],[back+.05,.17*w,hip+.05],.245*w,leather)
    dot(back+.31*w,0,hip+.08,.094,gold)
  }else if(coat==='sport'){
    line([chest+.15,-.24,sh],[chest+.15,.24,sh],.088,trim)
  }
  if(fine&&(coat==='belt'||coat==='vest'||coat==='long')){
    for(let j=1;j<=3;j++)dot(chest+(back-chest)*j*.19+.32*w,0,sh-.19*j,.043,gold)
  }
  const hatTop=drawHead(style,jaw,sway,head,dot,line,bone,fine,beat)

  // The left arm is free to gesture unless both hands support the prop.
  const reach=.4*w,body=chest+.44*w,lift=.08*step,handle=sh-.55
  const swing=side=>{
    const swingBy=.115+run*.21-side*step*(.5+.22*run)
    return [chest+sin(swingBy)*.86,sway+side*(reach+.035),sh-cos(swingBy)*(.89-run*.168)]
  }
  let right=swing(-1),left=swing(1)
  const item=rain||play>.5?null:prop
  switch(item){
    case 'book':case 'scope':case 'watch':case 'cup':case 'letter':
      right=[body+.067,-.23,handle+.17+pause*(item==='book'?.29:.56)]
      break
    case 'stack':case 'linen':case 'loaf':case 'sack':
      right=[body+.06,-.23,handle+lift]
      left=[body+.1,.235,handle+lift+.05]
      break
    case 'flowers':case 'flag':case 'pan':case 'rope':
      right=[body,-reach-.08,handle+.14+lift+.19*pause];break
    case 'case':case 'basket':case 'lamp':
      right=[chest+.15-.18*step,-reach-.132,sh-.826+.06*pause];break
    case 'wood':case 'board':
      right=[chest+.16,-reach-.04,sh-.7];break
    case 'keys':case 'purse':
      right=[body,-.23,handle-.09+.29*pause];break
    case 'cane':
      right=[chest+.18-.23*step,-reach-.07,1.32+max(0,step)*.11];break
    case 'paint':
      right=[body+.13,-.29+.09*beat,handle+.23+.19*beat]
      left=[body,.33,handle+.12];break
    case 'lute':
      right=[body+.14,-.14,handle+.16+.095*sin(7*t)]
      left=[body,.59,handle+.43];break
    case 'ball':
      right=[body,-reach-.13,handle+.13+.16*pause];break
  }
  function gesture(hand,f,s,h,amount){
    hand[0]+=(f-hand[0])*amount;hand[1]+=(s-hand[1])*amount;hand[2]+=(h-hand[2])*amount
  }
  if(chat>.001&&item!=='lute')gesture(left,chest+.49,reach+.17+.11*beat,sh+.035+.2*sin(4*t-.45),smooth(chat))
  if(play>.001)gesture(right,chest+.54,-reach,sh+.43*beat,smooth(play))
  if(event==='dance'||event==='band'){
    const pulse=event==='band'?sin(time*7+p.i):dance
    gesture(left,chest+.46,reach+.19,sh+.13+.34*pulse,1)
    gesture(right,chest+.53,-reach-.11,sh+.11-.34*pulse,1)
  }else if(event==='chess'||event==='sketch'||event==='teaTable'||event==='bonfire'){
    const turn=.5+.5*sin(time*2+(p.x<p.to.x?0:Math.PI))
    const up=event==='sketch'||event==='teaTable'
    gesture(left,chest+.31+turn*.49,reach*.71,sh-.57+(up?.65:-.18)*turn,1)
  }
  if(rain)right=[chest+.25,-reach,sh-.38]
  const sleeve=coat==='sport'||coat==='belt'||coat==='bib'||coat==='sailor'
  function arm(side,hand){
    const base=[chest-side*twist,sway+side*shoulder,sh-.05]
    const df=hand[0]-base[0],dh=hand[2]-base[2],span=Math.hypot(df,dh)
    const bend=Math.sqrt(max(.005,.449**2-.25*span*span))/max(.22,span)
    const elbow=[base[0]+df*.5+dh*bend,(base[1]+hand[1])*.5+side*.079,base[2]+dh*.5-df*bend]
    bone(base,elbow,.139*w,.113,shirt)
    bone(elbow,hand,.101,.078,sleeve?skin:shirt)
    if(fine)dot(...elbow,.114,coat==='sailor'||coat==='sport'?trim:shirt)
    dot(...hand,.113,skin)
  }
  arm(-1,right);arm(1,left)
  if(item)carry(item,right,left,{dot,line,fine,idle,step,beat,t,pause,chat,trim})

  if(rain){
    const canopy=head+hatTop+.27
    line(right,[jaw,-.36,canopy],.045,leather)
    for(let j=0;j<8;j++)dot(jaw+cos(j*Math.PI/4)*.39,sin(j*Math.PI/4)*.39,canopy,.355,shirt)
    dot(jaw,0,canopy+.16,.32,shirt)
    return E.project(...P(jaw,0,canopy+.53))
  }
  return E.project(...P(jaw,sway,head+hatTop))
}

function drawHead(style,f,s,h,dot,line,bone,fine,beat){
  const {cut,hair,beard,skin,specs,hat,hatColor:c,trim}=style
  const r=.304+(style.build-1)*.07
  const crown=[f,s,h]
  bone(crown,crown,r,r,skin)
  dot(f-.086,s,h+.094,r+.016,hair)
  if(cut!=='receding')line([f+.125,s-.165,h+.194],[f+.166,s+.113,h+.235],.136,hair,.108)
  if(cut==='bun'){
    dot(f-.208,s,h+.365,.205,hair)
    dot(f-.173,s-.169,h+.326,.072,trim)
  }else if(cut==='braid'||cut==='pony'){
    dot(f-.304,s,h+.12,.136,trim)
    const braid=cut==='braid'
    for(let i=0;i<(braid?5:3);i++)dot(f-.34-.045*i,s+.055*beat*i,h+.104-i*.14,.15-i*.013,hair)
  }else if(cut==='curls'){
    for(let i=0;i<7;i++)dot(f-.08+.191*cos(i*.899),s+.211*sin(i*.899),h+.19+.053*(i%2),.183,hair)
  }else if(cut==='bob'||cut==='flower'){
    for(const side of [-1,1])line([f-.105,s+side*.216,h+.11],[f-.164,s+side*.223,h-.235],.161,hair,.139)
    if(cut==='flower'){
      dot(f+.14,s+.299,h+.169,.134,0xff6961)
      dot(f+.207,s+.344,h+.2,.074,cream)
    }
  }
  if(beard==='full')line([f+.136,s-.155,h-.135],[f+.136,s+.155,h-.135],.163,hair)
  if(beard==='full'||beard==='chin')dot(f+.2,s,h-.235,.137,hair)
  if(beard==='moustache'||beard==='full')line([f+.273,s-.112,h-.085],[f+.273,s+.112,h-.085],.064,hair)
  if(fine){
    for(const side of [-1,1]){
      dot(f+.04,s+side*r,h-.014,.07,skin)
      const eye=s+side*.129
      if(specs){
        dot(f+r-.019,eye,h+.035,.111,ink)
        dot(f+r+.032,eye,h+.04,.079,0xa2c4c7)
      }
      dot(f+r+(specs?.103:-.012),eye,h+.035,.041,ink)
    }
    dot(f+r+.014,s,h-.028,.063,skin)
  }
  if(!hat)return cut==='bun'?.621:.49
  if(hat==='toque'){
    dot(f,s,h+.39,.309,c)
    for(const side of [-1,0,1])dot(f+.035,s+side*.208,h+.56-abs(side)*.07,.201,c)
    return .818
  }
  if(hat==='beret'){
    dot(f-.035,s+.156,h+.333,.291,c)
    dot(f,s-.116,h+.298,.231,c)
    dot(f,s+.047,h+.607,.064,ink)
    return .705
  }
  if(hat!=='band')dot(f-.04,s,h+(hat==='flat'?.226:.309),hat==='flat'?.295:.321,c)
  const broad=hat==='straw',wool=hat==='wool',peak=hat==='peak'
  if(broad||wool||hat==='band'||hat==='wrap'||peak){
    const radius=broad?.454:.281
    for(let i=0;i<12;i++)dot(f+cos(i*Math.PI/6)*radius,s+sin(i*Math.PI/6)*radius,h+.204,broad?.118:.086,peak?trim:c)
    if(broad)line([f+.234,s-.181,h+.325],[f+.234,s+.181,h+.325],.067,0xa1492f)
    if(wool)dot(f-.083,s,h+.621,.118,c)
    if(hat==='wrap')dot(f-.352,s+.16,h+.163,.115,c)
  }
  if(hat==='visor'||peak||hat==='back'||hat==='flat'){
    const brim=f+(hat==='back'?-.36:.322)
    line([brim,s-.224,h+.214],[brim,s+.224,h+.214],.111,peak?navy:c)
    if(peak||hat==='visor')dot(f+.264,s,h+.39,.077,peak?gold:cream)
  }
  return wool?.775:hat==='band'?.495:.674
}

// Props follow the wrist, including when a stride lifts the shoulders.
function carry(item,[f,s,h],left,{dot,line,fine,idle,step,beat,t,pause,chat,trim}){
  const bead=(a,b,c,r,col)=>dot(f+a,s+b,h+c,r,col)
  const bar=(a,b,c,d,e,g,r,col,end)=>line([f+a,s+b,h+c],[f+d,s+e,h+g],r,col,end)
  const book=(z,c)=>{
    bar(.04,.016,z,.04,.45,z,.1,c)
    if(fine)bar(.115,.03,z,.115,.4,z,.046,cream)
  }
  switch(item){
    case 'sack':
      bead(.012,.23,.21,.311,trim)
      bead(.012,.23,.47,.119,leather)
      bead(.012,.23,.566,.132,cream)
      break
    case 'book':
      bar(.05,-.052,.014,.05,.285,.128,.114,0x993931)
      bar(.04,-.052,.086,.04,.285,.199,.096,cream)
      break
    case 'keys':
      bead(.091,0,-.117,.114,gold)
      for(const side of [-1,1])bar(.1,0,-.158,.1,side*.096+step*.082,-.334,.042,gold)
      break
    case 'scope':
      bar(-.08,.1,.09,.35,-.34,.19+.29*pause,.095,leather,.134)
      bead(.35,-.34,.19+.29*pause,.14,gold)
      bead(.413,-.4,.2+.29*pause,.1,0x6ea8c3)
      break
    case 'wood':
      for(const v of [0,.22]){
        bar(-.69,-.156,v,.577,-.156,v,.116,wood)
        bead(.58,-.156,v,.116,0xe7b478)
      }
      break
    case 'loaf':
      bar(.048,-.124,.046,.028,.639,.282,.148,0xe39039,.165)
      if(fine)for(let j=0;j<3;j++)bead(.133,.083+j*.174,.214+j*.052,.072,cream)
      break
    case 'watch':
      bar(-.127,.116,-.34,0,0,0,.033,gold)
      bead(.09,0,.12,.144,gold)
      bead(.147,0,.17,.099,cream)
      if(fine)bead(.225,0,.213,.034,ink)
      break
    case 'letter':
      bar(.055,-.148,.115,.055,.159,.115,.109,cream)
      bead(.156,0,.113,.049,0xb64031)
      break
    case 'case':
      bar(0,0,-.04,0,0,-.242,.067,leather)
      bar(-.162,0,-.308,.173,0,-.308,.211,0x853634)
      for(const side of [-1,1]){
        bar(.009,.19*side,-.42,.009,.19*side,-.209,.046,cream)
        bar(-.094,.19*side,-.318,.106,.19*side,-.318,.046,cream)
      }
      break
    case 'cane':
      bar(.05,0,.09,.18-.21*step,0,-h+.048,.055,leather)
      bar(-.059,0,.026,.162,0,.026,.071,wood)
      break
    case 'flowers':
      bar(0,0,-.14,0,-.145,.34,.078,0x557c34,.15)
      bead(-.068,-.25,.393,.132,0xffc832)
      bead(.097,-.102,.41,.144,0xff7264)
      bead(.056,-.26,.535,.111,cream)
      break
    case 'cup':
      bar(.022,.105,.04,.022,.105,.205,.137,cream,.157)
      bead(.022,.105,.261,.105,leather)
      break
    case 'stack':case 'linen':
      book(.098,item==='stack'?0xac4e38:cream)
      book(.274,item==='stack'?0x3d745d:0x9cd7cb)
      if(item==='stack')book(.45,0xe3a343)
      break
    case 'purse':
      bead(.027,.009,-.161,.192,0x603336)
      bead(.11,0,.028,.099,gold)
      break
    case 'flag':
      bar(.03,.02,-.129,.07,-.165,.79,.047,wood)
      for(let j=0;j<3;j++)bar(.07,-.168,.744-j*.107,.09,-.5,.72-j*.107+.067*beat,.08,0xdf4132)
      break
    case 'lamp':
      bar(0,0,0,0,0,-.208,.049,navy)
      bead(0,0,-.213,.144,navy)
      bead(0,0,-.38,.176,0xffdd65)
      bead(0,0,-.547,.143,navy)
      break
    case 'pan':
      bar(0,0,0,.4,-.125,.145,.07,leather)
      bar(.448,-.292,.14,.448,.016,.14,.142,navy)
      bead(.449,-.12,.255,.106,0xf1c277)
      break
    case 'rope':
      for(let j=0;j<12;j++)bead(.235*sin(j*.524),-.084,-.204+.255*cos(j*.524),.093,0xdea95f)
      break
    case 'basket':
      for(const i of [-1,1])bar(0,0,0,.233*i,0,-.333,.041,wood)
      bar(-.118,0,-.457,.118,0,-.457,.217,wood)
      bead(-.132,-.047,-.26,.129,0xdc4731)
      bead(.112,.02,-.251,.119,0x9fb832)
      break
    case 'board':
      bar(-.553,-.172,-.505,.473,-.172,.53,.16,0xf09c32)
      for(const i of [-1,1])bead(i*.325,-.326,.014+i*.33,.093,navy)
      break
    case 'paint':
      bar(-.063,-.082,-.162,.073,.104,.341,.037,wood)
      bead(.076,.104,.372,.081,0xd3443e)
      if(chat<.5){
        const [x,y,z]=left
        line([x,y-.094,z+.026],[x,y+.188,z+.026],.126,cream)
        dot(x,y-.048,z+.141,.059,0x318297)
        dot(x,y+.13,z+.141,.062,0xdf5a32)
      }
      break
    case 'lute':{
      const [x,y,z]=left,v=z-.3
      line([x,y-.78,v],[x,y+.14,z+.05],.083,leather)
      dot(x,y-.73,v,.258,wood)
      dot(x,y-.484,v+.095,.19,0xcf8140)
      dot(x+.225,y-.63,v+.086,.09,ink)
      dot(x,y+.161,z+.05,.105,wood)
      break
    }
    case 'ball':{
      const flight=idle*(1-(t%1.56/.78-1)**2)
      bead(.019,-.077,.26+.79*flight,.258,0xf78232)
      if(fine)bar(.209,-.173,.26+.79*flight,.214,.032,.26+.79*flight,.044,leather)
      break
    }
  }
}
