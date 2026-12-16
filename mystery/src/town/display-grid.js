// The world pass visits a street texel once at 1× and twice per axis at
// 2×. Only the compositor maps that regular grid to screen pixels.
export function displayGrid(width,height,dpr,unit){
  const pitch=Math.max(1,Math.round(Math.max(width/480,height/420)*dpr))
  const exact=pitch/unit,whole=Math.round(exact)
  // Snap close fits without large changes to the field of view on phones.
  const pixel=Math.abs(whole-exact)<=exact*.05?whole:exact
  const cols=Math.ceil(width*dpr/(2*pixel))*2
  const rows=Math.ceil(height*dpr/(2*pixel))*2
  return {cols,rows,width:Math.round(cols*pixel),height:Math.round(rows*pixel)}
}

// Round only the translation. Every texel in a room must see the same
// scale, even while the camera is following the player across the street.
export function roomRect(layer,sx,sy){
  return [Math.round(layer.left*sx),Math.round(layer.top*sy),
    Math.round(layer.canvas.width*layer.unit*sx),Math.round(layer.canvas.height*layer.unit*sy)]
}
