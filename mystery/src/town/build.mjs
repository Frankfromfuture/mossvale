import {build} from 'esbuild'
import {readFile,writeFile,mkdir} from 'node:fs/promises'
import path from 'node:path'

// Keep the vendored classic script intact. Adapt its grid and contour threshold
// in esbuild's in-memory module. Each frame size gets the engine's own depth,
// colour, shadow and grass buffers, all pointing at the same DOM canvas.
const dir=import.meta.dirname
const engineApi=`W,H,S,OX,OY,COS,SIN,GRADIENT_Y,INK,SIGNAL,PAPER,KIND_GRASS,STILL,WIND_FPS,
canvas,pix,zb,groundZ,ground,bakedPix,bakedZ,image,ctx,fit,rgb,rampOf,bayerAt,lerp,
project,unproject,sphere,box,capsule,castShadow,applyShadows,shadeEdges,drawDots,
haloDots,drawArrow,figure,dynamicAdd,flushShadows,pendingShadows,tufts,leaves,
shadowMask,staticShadow,kinds,growGrass,growTree,bakeOcclusion,drawLeaves,drawTufts,plot,noise`
function engineModule(source){
  const dimensions='W = 360, H = 280'
  const outline='function shadeEdges() {'
  const visible='if (d < -1e8 || d === groundZ[i]) continue;'
  if(![dimensions,outline,visible].every(part=>source.includes(part))||source.match(/> EDGE/g)?.length!==4)
    throw new Error('Pixel Plays frame or contour pass has changed')
  // Keep the original comparison for actors and props. Wind can move leaf
  // samples off their baked depth, so include the foliage material explicitly.
  const engine=source.replace(dimensions,'W = width, H = height')
    .replace(outline,'function shadeEdges(mapEdge = EDGE, material) {')
    .replaceAll('> EDGE','> rimLimit')
    .replace(visible,visible+'\n    const rimLimit = d === bakedZ[i] || material?.[i] === 3 ? mapEdge : EDGE;')
  return `
    function createFrame(width,height){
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
  const [html,css,license]=await Promise.all(['index.html','style.css','vendor/LICENSE'].map(read))
  const page=html.replace('/*TOWN_STYLE*/',()=>css)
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
  const standalone=page.replace('<script src="./town.js" defer></script>',()=>'<script>'+js.replace(/<\/script/gi,'<\\/script')+'</script>')
  await Promise.all([
    writeFile(path.join(dist,'town.html'),page),writeFile(path.join(dist,'town.js'),js),
    writeFile(path.join(out,'Mossvale-Town.html'),standalone)
  ])
}
