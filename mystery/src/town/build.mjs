import {build} from 'esbuild'
import {bubbleArt} from './bubble-art.mjs'
import {readFile,writeFile,copyFile,mkdir,rm} from 'node:fs/promises'
import path from 'node:path'

// Keep the vendored classic script intact. Adapt its grid and contour threshold
// in esbuild's in-memory module. Each frame size gets the engine's own depth,
// colour, shadow and grass buffers, all pointing at the same DOM canvas.
const dir=import.meta.dirname
const engineApi=`W,H,S,OX,OY,COS,SIN,GRADIENT_Y,INK,SIGNAL,PAPER,KIND_GRASS,STILL,WIND_FPS,
canvas,pix,zb,groundZ,ground,bakedPix,bakedZ,image,ctx,fit,rgb,rampOf,bayerAt,lerp,
project,unproject,sphere,box,capsule,castShadow,applyShadows,shadeEdges,drawDots,
haloDots,drawArrow,figure,dynamicAdd,flushShadows,pendingShadows,tufts,leaves,markEdge,
shadowMask,staticShadow,kinds,growGrass,growTree,bakeOcclusion,drawLeaves,drawTufts,plot,noise`
function engineModule(source){
  const dimensions='W = 360, H = 280'
  const outline='function shadeEdges() {'
  const visible='if (d < -1e8 || d === groundZ[i]) continue;'
  if(![dimensions,outline,visible].every(part=>source.includes(part))||source.match(/> EDGE/g)?.length!==4)
    throw new Error('Pixel Plays frame or contour pass has changed')
  // Run the vendor's existing pixel passes on newly exposed rectangles.
  // Their one- and four-pixel neighbourhoods still read the complete frame.
  const region=(source,guard)=>{
    const loop='for (let iy = '+guard+'; iy < H - '+guard+'; iy++) for (let ix = '+guard+'; ix < W - '+guard+'; ix++) {'
    if(!source.includes(loop))throw new Error('Pixel Plays raster loop has changed')
    return source.replace(loop, 'const pad='+guard+';'+
      'const x0=Math.max(pad,rect?.[0]??0), x1=Math.min(W-pad,rect?.[2]??W);'+
      'const y0=Math.max(pad,rect?.[1]??0), y1=Math.min(H-pad,rect?.[3]??H);'+
      'for(let iy=y0;iy<y1;iy++)for(let ix=x0;ix<x1;ix++){')
  }
  // The map keeps static rim colours. Moving leaves and raised geometry
  // get a separate pass each frame, without applying the static tint twice.
  // Dynamic silhouettes are local. Track the 32-pixel spans that actually
  // receive a new depth, and queue a shadow cell once even if feet overlap.
  const spans=`
    const spansPerRow=Math.ceil(W/32),dirty=new Uint8Array(spansPerRow*H)
    function markEdge(i){const y=i/W|0;dirty[y*spansPerRow+((i-y*W)>>5)]=1}
    const shadeCells=[]
  `
  const engine=region(region(source,1),4).replace(dimensions,'W = width, H = height')
    .replace("const canvas = document.getElementById('c');","const canvas = target || document.getElementById('c');")
    .replace('const shadowMask =',spans+'const shadowMask =')
    .replaceAll('zb[i] = ','markEdge(i); zb[i] = ')
    .replace('if (shadowMask[i] < strength)', 'if (!shadowMask[i]) shadeCells.push(i); if (shadowMask[i] < strength)')
    .replace('for (let i = 0; i < pix.length; i++) {\n    const s = shadowMask[i];',
      'while(shadeCells.length){const i=shadeCells.pop(); const s=shadowMask[i];')
    .replace('const i = iy * W + ix, d = zb[i];',`
      if(!rect){
        const region=iy*spansPerRow+(ix>>5)
        if(!dirty[region]){ix|=31;continue}
        if((ix&31)===31||ix===x1-1)dirty[region]=0
      }
      const i = iy * W + ix, d = zb[i];`)
    .replace('offsets.push([Math.round(Math.cos(k * Math.PI / 4) * r), Math.round(Math.sin(k * Math.PI / 4) * r * .7)]);',
      'offsets.push(Math.round(Math.cos(k*Math.PI/4)*r)+W*Math.round(Math.sin(k*Math.PI/4)*r*.7));')
    .replace('for (const [ox, oy] of offsets) {\n      const j = (iy + oy) * W + ix + ox;', 'for (let k=0;k<offsets.length;k++){const j=i+offsets[k];')
    .replace('function bakeOcclusion() {','function bakeOcclusion(rect) {')
    .replace(outline,'function shadeEdges(mapEdge = EDGE, material, rect) {')
    .replaceAll('> EDGE','> rimLimit')
    .replace(visible,visible+'\n    if (rect ? material[i] === 3 : d === bakedZ[i] && material?.[i] !== 3) continue;'+
      '\n    const rimLimit = rect || material?.[i] === 3 ? mapEdge : EDGE;')
  return `
    function createFrame(width,height,target){
      ${engine}
      return {${engineApi}}
    }
    export let {${engineApi}}=createFrame(360,280)
    export function resizeFrame(width,height){
      if(W===width&&H===height)return false
      ;({${engineApi}}=createFrame(width,height))
      return true
    }`
}
const read=f=>readFile(path.join(dir,f),'utf8')
export async function buildTown(dist){
  const horizon=await build({entryPoints:[path.join(dir,'horizon-worker.js')],bundle:true,
    format:'iife',target:'es2022',write:false,minify:true,charset:'utf8'})
  const [html,css,engineLicense,lighting]=await Promise.all(['index.html','style.css','vendor/LICENSE','vendor/PIXELCORE-LICENSE'].map(read))
  const license=engineLicense+'\n'+lighting
  const theme=await readFile(path.join(dir,'town-theme.m4a'))
  const [symbols,controls,stickers,farmSticker,logo,opening,icon,sign,ridge,buttonInk]=await Promise.all([
    read('vendor/phosphor.css'),read('pocket.css'),readFile(path.join(dir,'town-stickers.webp')),
    readFile(path.join(dir,'town-farm-sticker.webp')),
    readFile(path.join(dir,'town-logo.webp')),readFile(path.join(dir,'town-opening.webp')),
    readFile(path.join(dir,'town-icon.png')),readFile(path.join(dir,'town-sign.svg')),readFile(path.join(dir,'town-ridge.svg')),
    read('town-button.svg')
  ])
  const matteButton=buttonInk
    .replace(/<path id="paper-highlight"[^>]*\/>/,'')
    .replace('stroke="#95662b" stroke-opacity=".38"','stroke="#fff"')
  const {version}=JSON.parse(await read('../../package.json'))
  const belongings=await read('belongings.css')
  let folio=await read('folio.css')
  for(const art of ['folio','bridge','sprig','corners','interaction','apricot']){
    const ext=art==='interaction'||art==='apricot'?'.webp':'.svg'
    const asset=await readFile(path.join(dir,'town-'+art+ext),'base64')
    folio=folio.replace('TOWN_'+art.toUpperCase(),()=>asset)
  }
  const page=html.replace('{{TOWN_VERSION}}',version.replace(/\.0$/,''))
    .replace('<!--ACTIVITY_BUBBLES-->',bubbleArt)
    .replace('TOWN_FAVICON',()=>icon.toString('base64'))
    .replace('TOWN_OPENING',()=>opening.toString('base64'))
    .replace('TOWN_LOGO',()=>logo.toString('base64')).replace('/*TOWN_STYLE*/',()=>[css.replace('TOWN_SIGN',()=>sign.toString('base64')),symbols,
    controls.replace('TOWN_RIDGE',()=>ridge.toString('base64'))
      .replace('TOWN_BUTTON',()=>Buffer.from(buttonInk).toString('base64'))
      .replace('TOWN_MATTE_BUTTON',()=>Buffer.from(matteButton).toString('base64'))
      .replace('TOWN_STICKERS',()=>stickers.toString('base64'))
      .replace('TOWN_FARM_STICKER',()=>farmSticker.toString('base64')),belongings,folio].join('\n'))
  const result=await build({
    entryPoints:[path.join(dir,'main.js')],bundle:true,format:'iife',target:'es2022',write:false,
    minify:true,charset:'utf8',loader:{'.woff2':'binary','.txt':'text'},banner:{js:'/*! Pixel Plays engine.js\n'+license+'*/'},
    plugins:[{name:'pixel-plays',setup(build){
      build.onLoad({filter:/[/\\]vendor[/\\]engine\.js$/},async args=>({
        contents:engineModule(await readFile(args.path,'utf8')),loader:'js'
      }))
      build.onLoad({filter:/[/\\]vendor[/\\]LICENSE$/},()=>({contents:license,loader:'text'}))
    }}]
  })
  const js=result.outputFiles[0].text
  const out=path.resolve(dir,'../../../output')
  await mkdir(out,{recursive:true})
  const standalone=page.replaceAll('./town-icon.png','data:image/png;base64,'+icon.toString('base64'))
    .replace('<script src="./town.js" defer></script>',()=>'<script id="local-theme" type="text/plain">'+theme.toString('base64')+'</script><script>'+js.replace(/<\/script/gi,'<\\/script')+'</script>')
  await Promise.all([
    rm(path.join(dist,'town-ocr.js'),{force:true}), // Remove the obsolete worker from earlier builds.
    writeFile(path.join(dist,'town-horizon.js'),horizon.outputFiles[0].text),
    writeFile(path.join(dist,'town-theme.m4a'),theme),
    writeFile(path.join(dist,'town-icon.png'),icon),
    copyFile(path.join(dir,'town-share.png'),path.join(dist,'town-share.png')),
    writeFile(path.join(dist,'town.html'),page),writeFile(path.join(dist,'town.js'),js),
    writeFile(path.join(out,'Mossvale-Town.html'),standalone)
  ])
}
