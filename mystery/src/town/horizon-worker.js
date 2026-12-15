import {paintHorizon} from './horizon.js'
import {Art} from './raster.js'

// One narrow strip travels back and forth. The worker never allocates a
// second town atlas, and a slow phone naturally limits the work in flight.
let tile
self.onmessage=async({data})=>{
  const {left,width,height,oy,stride}=data
  if(left>=width){
    tile=null
    const {data:sky,ink}=await paintHorizon(()=>{})
    self.postMessage({data:sky,ink},[sky.buffer,ink.buffer])
    return
  }
  if(!tile){
    tile=new Art(stride,height,oy)
    tile.ox=width/2
    tile.bankShade=[]
  }else{
    tile.z=data.z
    tile.color=data.color
    tile.mat=data.mat
    tile.z.fill(-99)
    tile.bankShade.length=0
  }
  tile.terrain(left,Math.min(left+stride,width),left)
  const {color,z,mat,bankShade}=tile
  self.postMessage({left,color,z,mat,bankShade},[z.buffer,color.buffer,mat.buffer])
}
