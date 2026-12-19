// The plan, walkable floor and renderer all use the same 8 × 6 bays.
// Reserve the staircase even before raising the roof, so building never
// displaces a purchase. x and y refer to the north-west tile after rotation.
export const columns=8,rows=6,unit=1.5
export const prices=[0,80,180,360]
export const floorWood=[0,8,12,16]
// Name, coins, width, depth, wood.
export const stock={
  meal:['松木餐桌',26,2,2,4],
  bed:['花格木床',32,2,1,3],
  tv:['胡桃木电视',38,2,1,2],
  sofa:['松绿沙发',24,2,1,2],
  desk:['靠窗书桌',19,2,1,3],
  chair:['藤椅',8,1,1,1],
  books:['藏书架',22,2,1,4],
  chest:['樱桃木斗柜',16,2,1,3],
  lamp:['琥珀落地灯',12,1,1,1],
  flowers:['雏菊陶盆',6,1,1,1],
  palm:['散尾葵',10,1,1,1],
  rug:['织花地毯',14,2,2,1],
  globe:['星图地球仪',18,1,1,1],
  screen:['竹编屏风',15,2,1,2]
}
export const floorNames=['一楼','二楼','三楼','四楼']
export const size=p=>{
  const [,,a,b]=stock[p.kind]
  return p.turn%2?{w:b,d:a}:{w:a,d:b}
}
export function rect(p){
  const {w,d}=size(p)
  return {x:(p.x+w/2)*unit-6,y:(p.y+d/2)*unit-4,w:w*unit,d:d*unit}
}
export const reserved=(x,y)=>x>=6?'梯':y===5&&(x===3||x===4)?'门':x===5&&(y===1||y===4)?'过道':''
export function occupies(p,x,y){
  const {w,d}=size(p)
  return x>=p.x&&y>=p.y&&x<p.x+w&&y<p.y+d
}
export function checkFloor(items,level){
  const taken=new Map(),pieces=items.filter(p=>p.level===level)
  for(const p of pieces){
    const {w,d}=size(p)
    if(p.x<0||p.y<0||p.x+w>columns||p.y+d>rows)return '家具超出房间了。'
    for(let y=p.y;y<p.y+d;y++)for(let x=p.x;x<p.x+w;x++){
      if(reserved(x,y))return '给门口和木梯留条路吧。'
      const key=y*columns+x
      if(taken.has(key))return '这里已经摆了东西。'
      taken.set(key,p)
    }
  }
  // Flood from the entrance. Each item needs a reachable side and the
  // two ends of the stairs must remain connected to the same aisle.
  const seen=new Set([43]),reachable=new Set()
  for(const i of seen){
    const x=i%columns,y=Math.floor(i/columns)
    for(const [u,v] of [[x-1,y],[x+1,y],[x,y-1],[x,y+1]]){
      if(u<0||u>=6||v<0||v>=rows)continue
      const k=v*columns+u,obj=taken.get(k)
      if(obj)reachable.add(obj)
      if(!obj||obj.kind==='rug')seen.add(k)
    }
  }
  for(let y=0;y<rows;y++)for(let x=0;x<6;x++){
    const k=y*columns+x
    if(!seen.has(k)&&!taken.has(k))return '这里会留下一块走不到的空地。'
  }
  if(reachable.size!==pieces.length)return '这会挡住通道，换个位置试试。'
  return ''
}
export function newHouse(legacy=false){
  const items=[
    {kind:'meal',level:0,x:3,y:2,turn:0},
    {kind:'bed',level:0,x:0,y:0,turn:1},
    {kind:'tv',level:0,x:3,y:0,turn:0}
  ]
  if(legacy)items.push({kind:'desk',level:1,x:2,y:0,turn:0},{kind:'bed',level:1,x:0,y:1,turn:1})
  return {levels:legacy?2:1,items}
}
export function loadHouse(saved,legacy){
  if(!saved)return newHouse(legacy)
  const base=newHouse(),{items,levels}=saved
  if(!Number.isInteger(levels)||levels<1||levels>prices.length||!Array.isArray(items))return base
  if(!base.items.every((p,i)=>items[i]?.kind===p.kind&&items[i].level===0))return base
  if(items.some(p=>!p||!Object.hasOwn(stock,p.kind)||![p.level,p.x,p.y,p.turn].every(Number.isInteger)||
    p.level< -1||p.level>=levels||p.turn<0||p.turn>3))return base
  for(let i=0;i<levels;i++)if(checkFloor(items,i))return base
  return saved
}
export function rearrange(house,index,piece){
  const items=house.items.slice()
  if(index===-1)items.push(piece)
  else items[index]=piece
  const error=checkFloor(items,piece.level)
  return error?{error}:{house:{...house,items}}
}
