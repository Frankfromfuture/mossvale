// Convert the original street survey once, before building the walk grid.
// A building keeps its footprint. Each park moves as a unit with its pond,
// bridges and seats. The riverside landings and central beach stay at water level.
export const half=n=>Math.round(n*2)/2
export const parkShift=4
export function blockX(x){
  const d=Math.abs(x)
  return x+Math.sign(x)*(Math.min(parkShift,d*.1)+Math.max(0,d-54)*.125)
}
export function blockY(y){
  if(y<0)return y*1.1
  if(y<=20||y>=49)return y
  return y+Math.min((y-20)*.15,2.5,(49-y)*.38)
}
export function survey(x,y){
  if(y<=8&&((x<=-37&&x>=-51&&y>=-16)||(x>=39&&x<=66&&y>=-21)))
    return {x:x+Math.sign(x)*parkShift,y}
  if(y>=34&&x>=-14&&x<=26)return {x,y}
  return {x:blockX(x),y:blockY(y)}
}
export function roadBounds([x1,y1,x2,y2,r]){
  return [half(blockX(x1)),half(blockY(y1)),half(blockX(x2)),half(blockY(y2)),Math.round(r*108)/100]
}
