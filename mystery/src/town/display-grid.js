// Round close fits to whole device pixels. For fractional fits use an odd
// denominator: a cell edge can never land on a destination pixel centre.
// This keeps nearest-neighbour selection unambiguous on both CPU and GPU.
const divisions=63
export function outputGrid(width,height,dpr,scale){
  const units=Math.max(1,Math.round(scale*divisions))
  const cells=size=>2*Math.ceil(Math.ceil(size*dpr)*divisions/(2*units))
  const cols=cells(width),rows=cells(height)
  // Leave the fractional right/bottom pixel outside the visible canvas.
  const span=count=>Math.floor(count*units/divisions)
  return {cols,rows,width:span(cols),height:span(rows),pixel:units/divisions}
}
export function displayGrid(width,height,dpr,unit){
  const pitch=Math.max(1,Math.round(Math.max(width/480,height/420)*dpr))
  const exact=pitch/unit,whole=Math.round(exact)
  return outputGrid(width,height,dpr,Math.abs(whole-exact)<=exact*.05?whole:exact)
}

// The source already starts at the camera cell. Restore its fractional
// offset so a fixed world edge moves only by whole device pixels.
export function pixelOffset(cell,pixel){
  const start=cell*pixel
  return start-Math.round(start)
}

export function roomRect(layer,sx,sy,origin){
  const x=origin?.x??0,y=origin?.y??0
  return [Math.round((layer.left+x)*sx)-Math.round(x*sx),
    Math.round((layer.top+y)*sy)-Math.round(y*sy),
    Math.round(layer.canvas.width*layer.unit*sx),Math.round(layer.canvas.height*layer.unit*sy)]
}
