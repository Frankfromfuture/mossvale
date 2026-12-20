// Daylight street cache. Each resident texel has an absolute coordinate.
// Ring collisions evict data, never substitute another street's pixels.
// Rows are shared by the current and next sun position. Colour functions
// are tabulated from JS so that every channel retains its original rounding.
typedef unsigned short u16;
typedef struct {
  u32 key;
  float z;
  u32 pigment;
  u16 id,stamp;
  u8 floorAndWater,focus,mat,beam;
  u32 wetSlot;
} Texel;
_Static_assert(sizeof(Texel)==24,"texel layout");
static Texel *world;
typedef struct {u32 owner;float x,band,grain;} Wet;
static Wet *wet;
static int wetCapacity;
void waterCache(Wet *data,int count){wet=data;wetCapacity=count;}
static inline int validSurface(Texel *p,u32 key){
  return p->key==key&&(!(p->floorAndWater>>1)||(p->wetSlot<(u32)wetCapacity&&wet[p->wetSlot].owner==key));
}
static u32 *ahead,*past;
static int pitch,rows;
static u32 *miss,*cells,*colors,*source,*slots,*codes,*pending;
static float *waterX,*band,*grain;
static u8 *type,*focus,*kinds;
static int missing;
u32 tones[64][7][256];
u8 shadow[64];
void bindStreet(int w,int h,Texel *bank,u32 *preview,u32 *requests,u8 *blur,u8 *grass,
  u32 *indices,u32 *paint,u32 *atlas,float *x,float *d,float *noise,u8 *kind,
  u32 *ids,u32 *previous,u32 *plan,u32 *fallback){
  pitch=w;rows=h;world=bank;ahead=preview;miss=requests;focus=blur;kinds=grass;
  cells=indices;colors=paint;source=atlas;waterX=x;band=d;grain=noise;
  type=kind;slots=ids;past=previous;codes=plan;pending=fallback;
}
void invalidateStreet(void){
  for(int i=0;i<pitch*rows;i++)world[i].key=0;
}
static inline int positive(int a,int m){int r=a%m;return r<0?r+m:r;}
static inline u32 shade(u32 c,int row,int beam){
  const u32 *table=tones[row][c>>24];
  u32 value=0xff000000|(table[c>>16&255]&255)|(table[c>>8&255]&65280)|(table[c&255]&0xff0000);
  return beam?blend(value,0xffc5f6ff,beam):value;
}
int fetchStrip(int ox,int oy,int l,int t,int r,int b,int atlasW,int from,int to,int count){
  int shift=2*(from/4),next=2*(to/4);
  int base=(from%4)*16,end=(to%4)*16;
  missing=0;
  int first=positive(ox+l,pitch);
  for(int y=t;y<b;y++){
    int v=y+oy,row=positive(v,rows)*pitch,col=first;
    for(int x=l,i=y*W+l;x<r;x++,i++){
      int u=x+ox,addr=row+col;
      if(++col==pitch)col=0;
      Texel *p=world+addr;
      u32 key=((u32)(v+32768)<<16)|(u32)(u+32768);
      if(!validSurface(p,key)){
        p->key=key;ahead[addr]=0;
        miss[missing++]=i;miss[missing++]=addr;
        continue;
      }
      int start=base+((p->stamp>>shift)&15),finish=end+((p->stamp>>next)&15);
      int water=p->floorAndWater>>1;
      heights[i]=p->z;tag[i]=p->id;focus[i]=p->focus;
      ground[i]=p->floorAndWater&1;inside[i]=0;
      material[i]=p->mat|((p->mat==8)?(shadow[start]&128):0);
      beginLight[i]=shade(p->pigment,start,p->beam);
      endLight[i]=shade(p->pigment,finish,p->beam);
      if(water){
        int j=count++;
        Wet a=wet[p->wetSlot];
        cells[j]=i;waterX[j]=a.x;band[j]=a.band;grain[j]=a.grain;
        type[j]=water;source[j]=(u+v*atlasW)*8+(shadow[start]&7);
      }
    }
  }
  return count;
}
// At each half-hour the old end texture is the new starting texture.
// Preview a few rows at a time in the world ring, preserving camera motion.
// A new texel or an abrupt jump gets the exact same calculation on demand.
void previewSun(int fromRow,int until,int at,int token){
  int shift=2*(at/4),base=(at%4)*16;
  if(until>rows)until=rows;
  for(int i=fromRow*pitch;i<until*pitch;i++){
    Texel *p=world+i;
    if(!p->key)continue;
    int phase=base+((p->stamp>>shift)&15);
    // The sun endpoint and the new grass-shadow flag are ready together.
    int now=at-1;
    int code=(now%4)*16+((p->stamp>>(2*(now/4)))&15);
    ahead[i]=(shade(p->pigment,phase,p->beam)&0xffffff)|((u32)(token|(shadow[code]&128))<<24);
  }
}
static inline int slotAt(int u,int v){return positive(v,rows)*pitch+positive(u,pitch);}
void advanceSun(int ox,int oy,int l,int t,int r,int b,int at,int token,int count){
  const int shift=2*(at/4),base=(at%4)*16;
  const int first=positive(ox+l,pitch);
  for(int y=t;y<b;y++){
    int row=positive(oy+y,rows)*pitch,col=first;
    for(int x=l,i=y*W+l;x<r;x++,i++){
      int a=row+col;
      if(++col==pitch)col=0;
      u32 c=ahead[a];
      if(((c>>24)&127)!=(u32)token){
        Texel *p=world+a;
        c=shade(p->pigment,base+((p->stamp>>shift)&15),p->beam);
        if((material[i]&127)==8){
          int now=at-1;
          int code=(now%4)*16+((p->stamp>>(2*(now/4)))&15);
          material[i]=8|(shadow[code]&128);
        }
      }else if((material[i]&127)==8)material[i]=8|((c>>24)&128);
      endLight[i]=c|0xff000000;
    }
  }
  int now=at-1;
  for(int j=0;j<count;j++){
    int y=cells[j]/W,x=cells[j]-y*W;
    Texel *p=world+slotAt(x+ox,y+oy);
    int code=(now%4)*16+((p->stamp>>(2*(now/4)))&15);
    source[j]=(source[j]&~7u)|(shadow[code]&7);
  }
}
#include "dusk.h"
int missed(void){return missing;}
static inline double randomCell(u32 x,u32 y){
  u32 n=(x*1597334677u)^(y*3812015801u);
  n=(n^(n>>16))*2246822507u;
  return (n^(n>>13))*(1.0/4294967296.0);
}
#include "grass.h"
int seedStrip(int l,int t,int r,int b,int ox,int oy,double grass,double leaves,int kind,double scale,double night){
  int n=0;
  for(int y=t;y<b;y++)for(int i=y*W+l;i<y*W+r;i++){
    int m=material[i]&127;
    float z=heights[i];
    int band=(m==1||m==9)?0:m==3?14:1+(z>.18f)+2*(z>.6f)+3*(z>1.6f)+4*(z>3.f);
    // Bits above the GPU elevation nibble describe static receivers.
    const int point=(m==0||m==5||m==8)&&z>=-.01f;
    int solar=m!=1&&m!=4&&m!=9&&m!=3&&m!=12&&m!=14;
    surface[i]=band|(point?(z==0?16:32):0)|(solar?64:0)|(ground[i]&&!inside[i]&&m!=1&&m!=4&&m!=9?128:0);
  }
  typedef unsigned char u8x16 __attribute__((vector_size(16),may_alias,aligned(1)));
  for(int y=t;y<b;y++)for(int i=y*W+l;i<y*W+r;i++){
    if(i+16<=y*W+r){
      u8x16 a=(*(u8x16*)(material+i))&127;
      if(!__builtin_wasm_bitmask_i8x16((a==3)|(a==8))){
        __builtin_memset(kinds+i,1,16);
        i+=15;continue;
      }
    }
    int m=material[i]&127;
    kinds[i]=1;
    if(m!=8&&(m!=3||tag[i]>=32768))continue;
    if(grass>=0){
      int u=i-y*W+ox,v=y+oy;
      if(m==8){
        if(!grass)continue;
        kinds[i]=kind;
        if(y<3||randomCell(u,v)>=grass)continue;
        if(blades<(N+7)/8){plant(i-y*W,y,u,v,material[i]&128,scale,night);continue;}
      }else if(leaves<0||heights[i]<=.9||randomCell(u>>2,v>>2)>leaves)continue;
    }
    miss[n++]=i;
  }
  return n;
}
int scrollWater(int count,int dx,int dy,int limit,int last){
  int n=0;
  for(int j=0;j<count;j++){
    int i=cells[j],y=i/W,x=i-y*W;
    if((u32)(x-dx)>=(u32)W||(u32)(y-dy)>=(u32)H)continue;
    cells[n]=i-dx-dy*W;
    colors[n]=colors[j];source[n]=source[j];type[n]=type[j];
    waterX[n]=waterX[j];band[n]=band[j];grain[n]=grain[j];
    if(limit)slots[n]=j<limit?slots[j]:0;
    if(last)past[n]=j<last?past[j]:0;
    n++;
  }
  return n;
}
void restoreWater(int n){for(int j=0;j<n;j++)pix[cells[j]]=colors[j];}
void saveWater(int first,int n){for(int j=first;j<n;j++)colors[j]=pix[cells[j]];}
// A forecast describes operations, not a snapshot of yesterday's colours.
// Water always starts from the current daylight mix.
static inline u32 tintWater(u32 base,u32 pigment,double t){
  double k=1-t;
  u32 r=(base&255)*k+(pigment&255)*t;
  u32 g=(base>>8&255)*k+(pigment>>8&255)*t;
  u32 b=(base>>16&255)*k+(pigment>>16&255)*t;
  return 0xff000000|r|(g<<8)|(b<<16);
}
int prepareWater(int count){
  int n=0;
  for(int j=0;j<count;j++){
    if(type[j]!=1&&type[j]!=9){slots[j]=0;continue;}
    float *point=(float*)(codes+n*4);
    point[0]=waterX[j];point[1]=band[j];point[2]=grain[j];
    codes[n*4+3]=source[j];
    slots[j]=++n;
  }
  return n;
}
// Keep both sparse mappings aligned as the camera moves. Only slots
// containing an actual visible wave cross the worker boundary.
void flipWater(void){u32 *p=past;past=slots;slots=p;}
int waterPlan(int count,int limit,int replay,double night,double dusk,double shine,u32 ripple){
  int n=0;
  u32 *ids=replay?past:slots;
  for(int j=0;j<count;j++){
    int id=j<limit?ids[j]:0;
    if(!id||type[j]!=1){pending[n++]=j;continue;}
    int i=cells[j];
    u32 *record=codes+(id-1)*4;
    u32 op=record[0],mode=record[1],c=pix[i];
    if(mode&8){pending[n++]=j;continue;}
    if(op>>24){
      double v=.91-.49*night,b=.98-.29*night;
      u32 r=(op>>16&255)*v+night*9,g=(op>>8&255)*b,blue=(op&255)*b+night*29;
      c=blend(c,r|(g<<8)|(blue<<16),op>>24);
    }
    double light=shine*(1-.93*((source[j]&7)*.25));
    if(dusk>.04){
      double wave=*(double*)(record+2);
      double sun=1-__builtin_fabs((double)waterX[j]-band[j]-10+.38*wave)/7.8;
      if(sun>0)c=tintWater(c,0xff62aeff,dusk*light*sun*(.35+.13*wave));
    }
    if(mode&3){
      int crest=mode&3;
      if(crest==3)c=tintWater(c,0xff58352a,.24);
      else c=tintWater(c,ripple,light*(crest==2?.68:.32));
    }
    if(mode&4)c=tintWater(c,0xffd9eba6,.46*shine);
    colors[j]=pix[i]=c;
  }
  return n;
}

// The GPU only needs the maximum active radius, not an array of CPU spans.
int blurLevel(void){
  typedef int lanes __attribute__((vector_size(16),may_alias,aligned(4)));
  lanes flags={0,0,0,0};
  for(int i=0;i<N;i+=16)flags|=*(lanes*)(focus+i);
  u32 bits=__builtin_reduce_or(flags);
  return bits&0x80808080?2:bits?1:0;
}
