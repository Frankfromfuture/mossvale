// PixelCore keyLight (Shikhar, MIT) adapted to the town's east/south axes.
// Elevation controls throw. Azimuth locates the light, not the shadow.
// https://github.com/xikhar/pixelcore/blob/main/skills/pixelcore/assets/engine/gfx/lightenv.js
function keyLight(azimuth,elevation){
  const rad=Math.PI/180,angle=azimuth*rad
  const reach=Math.min(3,1/Math.tan(elevation*rad))
  return {x:-Math.cos(angle)*reach,y:-Math.sin(angle)*reach}
}

// 06:30 ... 18:30. Seven two-bit exposures share one 16-bit texel.
// Two neighbouring samples blend as the clock advances.
export const sunTrack=[[5,32],[19,40],[42,54],[90,69],[138,54],[161,40],[175,32]]
  .map(([az,el])=>keyLight(az,el))
export const sunIndex=hour=>Math.max(0,Math.min(6,(hour-6.5)*.5))
export function direction(at){
  const i=Math.min(5,Math.floor(at)),f=at-i,a=sunTrack[i],b=sunTrack[i+1]
  return {x:a.x+(b.x-a.x)*f,y:a.y+(b.y-a.y)*f}
}
export function exposure(at){
  const i=Math.min(5,Math.floor(at)),shift=2*i,f=(at-i)/3
  return stamp=>((stamp>>shift)&3)*(1/3-f)+((stamp>>(shift+2))&3)*f
}
export function fadeSun(a,b,weight){
  let result=0
  for(let bit=0;bit<14;bit+=2)result|=Math.round(((a>>bit&3)+(b>>bit&3))*weight)<<bit
  return result
}
export function combineSun(a,b){
  let result=0
  for(let bit=0;bit<14;bit+=2)result|=Math.max(a>>bit&3,b>>bit&3)<<bit
  return result
}
