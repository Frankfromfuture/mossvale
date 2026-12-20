// Absolute atlas keys protect this ring from horizontal wrap and teleports.
// A byte on each colour names the ten-minute light endpoint. The current
// colour, its neighbour and the forecast rotate without moving the atlas.
static u32 *lightWheel[3];
static u8 cover[16];
static int epoch;
static int coldBox[8];
void duskBuffers(u32 *a,u32 *b){
  lightWheel[0]=ahead;lightWheel[1]=a;lightWheel[2]=b;
}
static inline int wheelIndex(int phase){return phase%3;}
static inline u32 worldKey(int x,int y){return ((u32)(y+32768)<<16)|(u32)(x+32768);}
static inline int duskCode(u16 stamp){return cover[(stamp>>10)&15];}
static inline void duskColour(u32 *p,u32 c,int tick){*p=(c&0xffffff)|((u32)tick<<24);}
static inline void touchMaterial(int i,Texel *p){
  material[i]=p->mat|(p->mat==8?(duskCode(p->stamp)&128):0);
}
void duskPhase(int tick,double f){
  epoch=tick;
  for(int j=0;j<16;j++){
    double a=(j&3)*(1./3.-f)+(j>>2)*f;
    cover[j]=(int)__builtin_floor(a*4+.5)|(a>.44?128:0);
  }
}
// Reuse strips including their lamp spill. Only the bounding rectangle
// around misses visits the JS rasteriser. Never double-paint a warm pixel.
int duskRead(int ox,int oy,int l,int t,int r,int b,int atlasW,int count){
  u32 *lo=lightWheel[wheelIndex(epoch)],*hi=lightWheel[wheelIndex(epoch+1)];
  int x0=r,y0=b,x1=l,y1=t,first=positive(ox+l,pitch);
  u32 *later=lightWheel[wheelIndex(epoch+2)];
  int a0=r,b0=b,a1=l,b1=t;
  for(int y=t;y<b;y++){
    int v=y+oy,row=positive(v,rows)*pitch,col=first;
    for(int x=l;x<r;x++){
      int a=row+col;
      if(++col==pitch)col=0;
      if(validSurface(world+a,worldKey(ox+x,v))&&lo[a]>>24==(u32)epoch&&hi[a]>>24==(u32)(epoch+1)){
        if((later[a]>>24)!=(u32)(epoch+2)){
          if(x<a0)a0=x;if(x>=a1)a1=x+1;if(y<b0)b0=y;b1=y+1;
        }
        continue;
      }
      if(x<x0)x0=x;if(x>=x1)x1=x+1;if(y<y0)y0=y;y1=y+1;
    }
  }
  coldBox[0]=x0;coldBox[1]=y0;coldBox[2]=x1;coldBox[3]=y1;
  coldBox[4]=a0;coldBox[5]=b0;coldBox[6]=a1;coldBox[7]=b1;
  missing=0;
  for(int y=t;y<b;y++){
    int v=y+oy,row=positive(v,rows)*pitch,col=first;
    for(int x=l,i=y*W+l;x<r;x++,i++){
      int u=x+ox,a=row+col;
      if(++col==pitch)col=0;
      Texel *p=world+a;
      if(x>=x0&&x<x1&&y>=y0&&y<y1){
        p->key=worldKey(u,v);
        lightWheel[wheelIndex(epoch+2)][a]=0;
        miss[missing++]=i;miss[missing++]=a;
        continue;
      }
      heights[i]=p->z;tag[i]=p->id;focus[i]=p->focus;
      ground[i]=p->floorAndWater&1;inside[i]=0;touchMaterial(i,p);
      beginLight[i]=lo[a]|0xff000000;endLight[i]=hi[a]|0xff000000;
      int water=p->floorAndWater>>1;
      if(water){
        int j=count++;
        Wet item=wet[p->wetSlot];
        cells[j]=i;waterX[j]=item.x;band[j]=item.band;grain[j]=item.grain;
        type[j]=water;source[j]=(u+v*atlasW)*8+(duskCode(p->stamp)&7);
      }
    }
  }
  return count;
}
int duskBox(int k){return coldBox[k];}
// Store only the endpoint that was actually painted. -1 writes the pair.
void duskStore(int ox,int oy,int l,int t,int r,int b,int which){
  u32 *lo=lightWheel[wheelIndex(epoch)],*hi=lightWheel[wheelIndex(epoch+1)];
  u32 *next=lightWheel[wheelIndex(epoch+2)];
  int first=positive(ox+l,pitch);
  for(int y=t;y<b;y++){
    int row=positive(y+oy,rows)*pitch,col=first;
    for(int x=l,i=y*W+l;x<r;x++,i++){
      int a=row+col;
      if(++col==pitch)col=0;
      if(which==2)duskColour(next+a,pix[i],epoch+2);
      else{
        duskColour(lo+a,beginLight[i],epoch);duskColour(hi+a,endLight[i],epoch+1);
        if(which<0)next[a]=0;
      }
    }
  }
}
// An occupancy or switch change invalidates only the world-space footprint.
void duskClear(int l,int t,int r,int b,int ox,int oy){
  for(int y=t;y<b;y++)for(int x=l;x<r;x++){
    int a=slotAt(x,y);
    // Visible changes refresh all three colours directly after scroll.
    if((x<ox||x>=ox+W||y<oy||y>=oy+H)&&world[a].key==worldKey(x,y))
      lightWheel[0][a]=lightWheel[1][a]=lightWheel[2][a]=0;
  }
}
int duskSwap(int ox,int oy,int l,int t,int r,int b,int count){
  u32 *hi=lightWheel[wheelIndex(epoch+1)];
  int first=positive(ox+l,pitch),x0=r,y0=b,x1=l,y1=t;
  for(int y=t;y<b;y++){
    int v=oy+y,row=positive(v,rows)*pitch,col=first;
    for(int x=l,i=y*W+l;x<r;x++,i++){
      int a=row+col;
      if(++col==pitch)col=0;
      Texel *p=world+a;
      touchMaterial(i,p);
      if(p->key==worldKey(ox+x,v)&&(hi[a]>>24)==(u32)(epoch+1))endLight[i]=hi[a]|0xff000000;
      else{
        if(x<x0)x0=x;if(x>=x1)x1=x+1;if(y<y0)y0=y;y1=y+1;
      }
    }
  }
  for(int j=0;j<count;j++){
    int y=cells[j]/W,x=cells[j]-y*W;
    Texel *p=world+slotAt(x+ox,y+oy);
    source[j]=(source[j]&~7u)|(duskCode(p->stamp)&7);
  }
  coldBox[0]=x0;coldBox[1]=y0;coldBox[2]=x1;coldBox[3]=y1;
  return x0<x1;
}

// Beam strength and COLOUR are endpoint-specific. Use the same integer
// screen blend as the other passes, without JS row views or temporary RGBA.
float shafts[1024];
void duskWash(int left,int top,int right,int bottom,double ox,double oy,double power,u32 tint){
  for(int y=top;y<bottom;y++){
    double v=oy+y;
    for(int x=left,i=y*W+left;x<right;x++,i++){
      double u=ox+x;
      double a=shafts[((int)__builtin_floor(u-1.17*v))&1023];
      double b=shafts[((int)__builtin_floor(.75*u+1.3*v))&1023];
      int f=(int)__builtin_floor(.5+power*a*(.51+.64*b));
      if(f)pix[i]=blend(pix[i],tint,f);
    }
  }
}
// Rectangles here are disjoint, and colours are already in the light buffer
// unless this is the deferred third endpoint. The miss list is scratch then.
void duskCopy(int l,int t,int r,int b,int phase,int restore){
  u32 *src=phase?endLight:beginLight;
  for(int y=t;y<b;y++){
    int j=y*W+l;
    unsigned len=(r-l)*4;
    if(restore==0)__builtin_memcpy(pix+j,src+j,len);
    else{
      if(phase!=2)__builtin_memcpy(src+j,pix+j,len);
      if(restore==2)__builtin_memcpy(pix+j,miss+j,len);
    }
  }
}
