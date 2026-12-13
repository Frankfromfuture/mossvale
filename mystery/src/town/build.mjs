import {build} from 'esbuild'
import {readFile,writeFile,mkdir} from 'node:fs/promises'
import path from 'node:path'

// Keep the upstream classic script intact. Append exports only to the in-memory
// copy seen by esbuild, so our module and every local game share one renderer.
const dir=import.meta.dirname
const engineApi=`W,H,S,OX,OY,COS,SIN,GRADIENT_Y,INK,SIGNAL,PAPER,KIND_GRASS,STILL,WIND_FPS,
canvas,pix,zb,groundZ,ground,bakedPix,bakedZ,image,ctx,fit,rgb,rampOf,bayerAt,lerp,
project,unproject,sphere,box,capsule,castShadow,applyShadows,shadeEdges,drawDots,
haloDots,drawArrow,figure,dynamicAdd,flushShadows,pendingShadows,tufts,leaves,
shadowMask,staticShadow,kinds,growGrass,growTree,bakeOcclusion,drawLeaves,drawTufts,plot,noise`
const read=f=>readFile(path.join(dir,f),'utf8')
export async function buildTown(dist){
  const [html,css,license]=await Promise.all(['index.html','style.css','vendor/LICENSE'].map(read))
  const page=html.replace('/*TOWN_STYLE*/',()=>css)
  const result=await build({
    entryPoints:[path.join(dir,'main.js')],bundle:true,format:'iife',target:'es2022',write:false,
    minify:true,charset:'utf8',banner:{js:'/*! Pixel Plays engine.js\n'+license+'*/'},
    plugins:[{name:'pixel-plays',setup(build){
      build.onLoad({filter:/[/\\]vendor[/\\]engine\.js$/},async args=>({
        contents:await readFile(args.path,'utf8')+'\nexport {'+engineApi+'}',loader:'js'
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
