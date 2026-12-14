// Runs only in the dedicated on-device worker. The build supplies a local
// decoder and the Simplified Chinese LSTM model, including in the offline file.
async function startReader(){
  const core=await TesseractCore({wasmBinary:bytes(wasmData)})
  core.FS.writeFile('/chi_sim.traineddata',bytes(chineseData))
  const api=new core.TessBaseAPI()
  if(api.Init('/','chi_sim',1)!==0)throw Error('reader')
  api.SetPageSegMode(core.PSM_SPARSE_TEXT)
  return {core,api}
}
function bytes(data){
  const raw=atob(data),result=new Uint8Array(raw.length)
  for(let i=0;i<raw.length;i++)result[i]=raw.charCodeAt(i)
  return result
}
function lines(tsv,width){
  const rows=new Map()
  for(const line of tsv.split('\n')){
    const fields=line.split('\t')
    if(fields[0]!=='5'||fields.length<12)continue
    const word=fields[11].trim()
    if(!word)continue
    const key=fields.slice(1,5).join('.'),x=Number(fields[6]),y=Number(fields[7])
    let row=rows.get(key)
    if(!row){row={left:x,right:x,y,text:''};rows.set(key,row)}
    row.left=Math.min(row.left,x);row.right=Math.max(row.right,x+Number(fields[8]))
    row.text+=(/[a-z0-9]$/i.test(row.text)&&/^[a-z0-9]/i.test(word)?' ':'')+word
  }
  return [...rows.values()].sort((a,b)=>a.y-b.y)
    .filter(r=>/[\p{L}\p{N}]/u.test(r.text)&&!/^\d{1,2}[：:]\d{2}$/.test(r.text))
    .map(r=>({side:r.left<=width-r.right?'left':'right',text:r.text.slice(0,300)})).slice(0,180)
}
let ready
self.onmessage=async({data})=>{
  try{
    const {api,core}=await (ready??=startReader())
    const {pixels,width,height}=data
    const ptr=core._malloc(pixels.length)
    try{
      core.HEAPU8.set(pixels,ptr)
      api.SetImage(ptr,width,height,1,width)
      api.SetSourceResolution(240)
      const result=lines(api.GetTSVText(0),width)
      self.postMessage({result})
    }finally{api.Clear();core._free(ptr)}
  }catch{self.postMessage({error:true})}
}
