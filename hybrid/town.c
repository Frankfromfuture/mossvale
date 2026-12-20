// Dynamic native frame. All planes and the move list belong to one instance.
// Supported grids include non-multiples of 32 and partial rightmost spans.
typedef unsigned int u32;
typedef unsigned char u8;
static int W,H,N,cols;
static u32 *pix,*bakedPix,*beginLight,*endLight;
static float *zb,*bakedZ,*groundZ,*heights;
static unsigned short *tag;
static u8 *ground,*material,*inside,*dirty;
static int moveOffset;
void configure(int w,int h,u32 *color,u32 *base,u32 *start,u32 *end,
 float *depth,float *frozen,float *floor,float *elevation,unsigned short *ids,
 u8 *walk,u8 *mat,u8 *roof,u8 *blocks,int moves){
  W=w;H=h;N=w*h;cols=(w+31)/32;
  pix=color;bakedPix=base;beginLight=start;endLight=end;
  zb=depth;bakedZ=frozen;groundZ=floor;heights=elevation;tag=ids;
  ground=walk;material=mat;inside=roof;dirty=blocks;moveOffset=moves;
}
static inline u32 blend(u32 a,u32 b,u32 t) {
  u32 k=256-t;
  u32 rb=((a&0xff00ff)*k+(b&0xff00ff)*t)>>8;
  u32 g=((a&0xff00)*k+(b&0xff00)*t)>>8;
  return 0xff000000|(rb&0xff00ff)|(g&0xff00);
}
static inline int nearest(double a);
static u8 *surface;
#include "street.h"
void lighting(u32 alpha){
  typedef u32 four __attribute__((vector_size(16),may_alias,aligned(4)));
  int i=0;u32 k=256-alpha;
  for(;i+4<=N;i+=4){
    four a=*(four*)(beginLight+i),b=*(four*)(endLight+i);
    four rb=(((a&0xff00ffu)*k+(b&0xff00ffu)*alpha)>>8)&0xff00ffu;
    four g=(((a&0xff00u)*k+(b&0xff00u)*alpha)>>8)&0xff00u;
    *(four*)(pix+i)=*(four*)(bakedPix+i)=rb|g|0xff000000u;
  }
  for(;i<N;i++)pix[i]=bakedPix[i]=blend(beginLight[i],endLight[i],alpha);
}
typedef int i4 __attribute__((vector_size(16),may_alias,aligned(4)));
typedef float f4 __attribute__((vector_size(16),may_alias,aligned(4)));
typedef unsigned char b4 __attribute__((vector_size(4),may_alias,aligned(1)));
static inline i4 bytes4(u8 *src){return __builtin_convertvector(*(b4*)src,i4);}
static inline f4 read4(float *x){return *(f4*)x;}
typedef double d2 __attribute__((vector_size(16)));
typedef float f2 __attribute__((vector_size(8),aligned(4),may_alias));
static inline f2 project2(float *h,double base,double scale){
  d2 value=__builtin_convertvector(*(f2*)h,d2)*scale+base;
  return __builtin_convertvector(value,f2);
}
void depth(int l,int t,int r,int b,double oy,double slope,double scale){
  for(int y=t;y<b;y++){
    double base=(y+.5-oy)*slope;
    int i=y*W+l,stop=y*W+r;
    const f4 sky={-1e9,-1e9,-1e9,-1e9};
    for(;i+4<=stop;i+=4){
      f2 a=project2(heights+i,base,scale),b1=project2(heights+i+2,base,scale);
      f4 d=__builtin_shufflevector(a,b1,0,1,2,3);
      i4 valid=read4(heights+i)>=-90.f;
      i4 z=((i4)d&valid)|((i4)sky&~valid);
      i4 g=bytes4(ground+i);
      i4 mask=g!=0;
      *(i4*)(zb+i)=z;*(i4*)(bakedZ+i)=z;
      *(i4*)(groundZ+i)=(z&mask)|((i4)sky&~mask);
    }
    for(;i<stop;i++){
      double h=heights[i];
      float d=h< -90?-1e9:base+h*scale;
      zb[i]=d;bakedZ[i]=d;
      groundZ[i]=ground[i]?d:-1e9;
    }
  }
}

static inline i4 higher(f4 a,f4 b,i4 leaves,double limit,double gradient){
  float regular=(float)(.28+gradient),leaf=(float)(limit+gradient);
  f4 hi={leaf,leaf,leaf,leaf},lo={regular,regular,regular,regular};
  f4 boundary=(f4)(((i4)hi&leaves)|((i4)lo&~leaves));
  f4 diff=a-b;
  i4 high=diff>boundary,tie=diff==boundary;
  if(__builtin_wasm_bitmask_i32x4(tie)){
    for(int l=0;l<4;l++)if(tie[l])high[l]=-((double)a[l]-b[l]-gradient>(leaves[l]?limit:.28));
  }
  return high;
}
// Bits 0..1 select ink. Bit 2 protects a live foreground pixel from
// depth of field. Bit 3 masks interiors and the horizon from weather.
// High nibble travels with the existing RGBA8UI upload. Class 0 = water,
// 1..11 = stepped elevations, 14 = leaves. Ink and focus keep their bits.
#include "shade.h"
static inline i4 surfaceClass(int i){return bytes4(surface+i)<<28;}
void visibility(double limit,double slope){
  for(int y=0;y<H;y++)for(int x=0,b=y*cols;x<W;x+=32,b++){
    int right=x+32<W?x+32:W,mark=dirty[b];
    int u=x,i=y*W+x;
    const f4 horizon={-1e8f,-1e8f,-1e8f,-1e8f};
    if(!mark||!y||y==H-1){
      // No dynamic edges here. Write just the two weather/focus flags.
      for(;u+4<=right;u+=4,i+=4){
        f4 d=read4(zb+i);
        i4 flags=((d!=read4(bakedZ+i))&0x04000000)|(((d<horizon)|(bytes4(inside+i)!=0))&0x08000000);
        *(i4*)(pix+i)=(*(i4*)(pix+i)|(-16777216))&~(flags|surfaceClass(i));
      }
    }
    for(;u+4<=right;u+=4,i+=4){
      f4 d=read4(zb+i);
      i4 changed=d!=read4(bakedZ+i);
      i4 flags=(changed&0x04000000)|(((d<horizon)|(bytes4(inside+i)!=0))&0x08000000);
      {
        i4 leaves=bytes4(material+i)==3;
        i4 visible=(changed|leaves)&(d>=horizon)&(d!=read4(groundZ+i));
        if(u==0)visible[0]=0;
        if(u+4==W)visible[3]=0;
        if(__builtin_wasm_bitmask_i32x4(visible)){
          f4 a=read4(zb+i-W),below=read4(zb+i+W),l=read4(zb+i-1),r=read4(zb+i+1);
          i4 floor=(a==read4(groundZ+i-W))|(below==read4(groundZ+i+W))|
                   (l==read4(groundZ+i-1))|(r==read4(groundZ+i+1));
          i4 warm=higher(d,a,leaves,limit,slope)|higher(d,l,leaves,limit,0);
          i4 cold=higher(r,d,leaves,limit,0)|higher(below,d,leaves,limit,slope);
          flags|=visible&((floor&0x01000000)|(~floor&((warm&0x02000000)|(~warm&cold&0x03000000))));
        }
      }
      *(i4*)(pix+i)=(*(i4*)(pix+i)|(-16777216))&~(flags|surfaceClass(i));
    }
    dirty[b]=0;
    for(;u<right;u++,i++){
      double d=zb[i];
      int flags=(d!=bakedZ[i]?4:0)|((d< -1e8||inside[i])?8:0);
      if(mark&&u>0&&u<W-1&&y>0&&y<H-1&&d>=-1e8&&d!=groundZ[i]&&((flags&4)||material[i]==3)){
        int a=i-W,bottom=i+W,l=i-1,r=i+1;
        double edge=material[i]==3?limit:.28;
        if(zb[a]==groundZ[a]||zb[bottom]==groundZ[bottom]||zb[l]==groundZ[l]||zb[r]==groundZ[r])flags|=1;
        else if(d-zb[a]-slope>edge||d-zb[l]>edge)flags|=2;
        else if(zb[r]-d>edge||zb[bottom]-slope-d>edge)flags|=3;
      }
      flags|=(surface[i]&15)<<4;
      pix[i]=(pix[i]&0xffffff)|((u32)(255-flags)<<24);
    }
  }
}
static inline int down(double a){return (int)__builtin_floor(a);}
static inline int nearest(double a){double b=__builtin_floor(a);return (int)b+(a-b>=.5);}
typedef struct __attribute__((packed,aligned(4))) {int dst;u32 color;double z;u16 x,y;} Move;
_Static_assert(sizeof(Move)==20,"wind move layout");
#define moves ((Move*)moveOffset)
static int used;
int spanCount(void){return used;}
void loadMoves(int count){used=count;}
__attribute__((import_module("env"),import_name("prepareTree"))) extern void prepareTree(int id);
double crown[6];
typedef struct {double u,v,h,dx,dy,palm;u32 frame;} Branch;
// Use a direct-mapped branch cache. A collision only refills the slot.
static Branch branches[512];
static u32 ids[512];
static u32 frame;

static inline void placeRow(Move m,int row){
  int i=m.dst;
  if(zb[i]==bakedZ[i]||m.z>zb[i]){
    dirty[row*cols+((i-row*W)>>5)]=1;
    pix[i]=m.color;
    zb[i]=m.z;
  }
}
void wind(double ox,double oy,double step,double slope,int dx,int dy,int l,int t,int r,int b,int capacity,int live,int len,int px,int py){
  typedef struct {int cell; signed char ix,iy; u16 id;
    signed char p,q;u8 guardX,guardY;int weights;double fx,v;} Warp;
  Warp *plan=(Warp*)codes;
  int head=0,origin=px+py*W;
  int n=0,offset=dx+dy*W;
  double drop=dy*slope;
  if(r>l&&b>t)for(int j=0;j<used;j++){
    // The source coordinates fit in the existing four bytes. Scrolling
    // thousands of leaves no longer divides by viewport width for each.
    int x=moves[j].x-dx,y=moves[j].y-dy;
    if(((u32)(x-l)>=(u32)(r-l))|((u32)(y-t)>=(u32)(b-t)))continue;
    const int i=moves[j].dst-offset;
    const u32 c=moves[j].color;
    const double z=moves[j].z-drop;
    moves[n++]=(Move){i,c,z,x,y};
    if(live&&(zb[i]==bakedZ[i]||z>zb[i])){
      const int row=i==y*W+x?y:i/W;
      dirty[row*cols+((i-row*W)>>5)]=1;
      pix[i]=c;zb[i]=z;
    }
  }
  ++frame;
  for(int y=0;y<H;y++)for(int x=0;x<W;x++){
    int stop=W;
    if(y>=t&&y<b&&r>l){
      if(x==l)x=r;
      if(x<l)stop=l;
      if(x>=W)break;
    }
    int i=y*W+x;
    typedef unsigned short lanes8 __attribute__((vector_size(16),may_alias,aligned(2)));
    if(x+8<=stop&&__builtin_wasm_bitmask_i16x8(*(lanes8*)(tag+i))==0){x+=7;continue;}
    int id=tag[i];
    if(id<32768)continue;
    int ix,iy,p,q,wx,wy;
    double fx,v;
    int prior=i+origin;
    while(head<len&&plan[head].cell<prior)head++;
    Warp *op=plan+head;
    if(head<len&&op->cell==prior&&op->id==id&&(u32)(x+px)<(u32)W&&
       x>=op->guardX&&x<W-op->guardX&&y>=op->guardY&&y<H-op->guardY){
      if(op->weights<0)continue;
      ix=op->ix;iy=op->iy;p=op->p;q=op->q;fx=op->fx;v=op->v;
      wx=op->weights&1023;wy=op->weights>>10;
    }else{
    Branch *tree=&branches[id&511];
    if(tree->frame!=frame||ids[id&511]!=id){
      ids[id&511]=id;
      prepareTree(id-32768);
      *tree=(Branch){crown[0],crown[1],crown[2],crown[3],crown[4],crown[5],frame};
    }
      double rise=(tree->v-(oy+y)*step)/tree->h,side=((x+ox)*step-tree->u)/tree->h;
      double h=rise<0?0:rise>1.28?1.28:rise;
      if(tree->palm){h=1.65*side*side+2*rise*rise;if(h>1)h=1;}
      double u=tree->dx*h*(.48+.52*h)+tree->dy*side*h*.35;
      v=(tree->dy*h+tree->dx*side*.75)*h;
      double ax=__builtin_fabs(u),ay=__builtin_fabs(v);
      if(ax+ay<.055||x<ax+1||x>=W-ax-1||y<ay+1||y>=H-ay-1)continue;
      ix=nearest(u);iy=nearest(v);
      if(tree->palm&&!ix&&!iy)continue;
      p=down(-u);q=down(-v);fx=-u-p;wx=nearest(fx*256);wy=nearest((-v-q)*256);
    }
    int j=i-ix-iy*W,dst=i+ix+iy*W;
    if(n+2>capacity)__builtin_trap();
    if(tag[j]==id||(!tag[j]&&bakedZ[j]<bakedZ[i]&&bakedZ[j]>-1e8)){
      int a=i+p+q*W,k=a+W;
      u32 c=bakedPix[j];
      double z=bakedZ[j]+iy*slope;
      if(tag[a]==id&&tag[a+1]==id&&tag[k]==id&&tag[k+1]==id){
        double fy=-v-q;
        c=blend(blend(bakedPix[a],bakedPix[a+1],wx),blend(bakedPix[k],bakedPix[k+1],wx),wy);
        double lo=bakedZ[a]*(1-fx)+bakedZ[a+1]*fx,hi=bakedZ[k]*(1-fx)+bakedZ[k+1]*fx;
        z=lo*(1-fy)+hi*fy+v*slope;
      }
      moves[n]=(Move){i,c,z,x,y};if(live)placeRow(moves[n],y);n++;
    }
    if(tag[dst]!=id&&!inside[dst]&&bakedZ[i]+iy*slope>bakedZ[dst]){
      moves[n]=(Move){dst,bakedPix[i],bakedZ[i]+iy*slope,x,y};if(live)placeRow(moves[n],y+iy);n++;
    }
  }
  used=n;
}
void sway(void){
  for(int j=0;j<used;j++)placeRow(moves[j],moves[j].dst/W);
}

void fleck(double x,double y,double size,double intensity,u32 gold){
  int first=down(y-size*.52);
  for(int v=first<0?0:first;v<H&&v<y+size*.52;v++){
    double dy=(v-y)/size,m=x+dy*size*.69;
    double off=dy*dy*3.7;
    if(off>=1)continue;
    double span=size*__builtin_sqrt(1-off);
    int start=down(m-span),end=(int)__builtin_ceil(m+span);
    if(end>W)end=W;
    for(int p=start<0?0:start;p<end;p++){
      int i=p+v*W;
      if(!(surface[i]&128)||zb[i]!=bakedZ[i])continue;
      double dx=(p-m)/size,d=dx*dx+off;
      if(d>=1)continue;
      double t=(1-d)*1.55;
      u32 a=nearest(intensity*(t<1?t:1));
      pix[i]=blend(pix[i],gold,a);
    }
  }
}


double spots[4096*4];
// Each tree needs the same 24 flecks across a pan. Screen origin and sun
// stay live. Only the local trigonometry is fixed between wind ticks.
__attribute__((import_module("env"),import_name("cos"))) extern double cosine(double x);
typedef struct {double x,y,dx[8],dy[8],light[8],r[24],off[24],scale,time,wind;int ready;} Pool;
static Pool pools[128];
void dapple(int n,u32 gold,double scale,double time,double wind){
  for(int i=0;i<n;i+=6){
    double x=spots[i],y=spots[i+1],sun=spots[i+2],tx=spots[i+3],ty=spots[i+4];
    Pool *p=pools+((int)spots[i+5]&127);
    if(!p->ready||p->x!=tx||p->y!=ty||p->scale!=scale||p->wind!=wind||p->time!=time){
      double phase=tx*.6+ty,sway=sine(time*1.61+phase*.19)*1.6*wind;
      p->x=tx;p->y=ty;p->time=time;p->scale=scale;p->wind=wind;p->ready=1;
      for(int j=0;j<8;j++){
        double a=phase+j*2.4,r=4+11*randomCell(j,(int)tx);
        p->dx[j]=(cosine(a)*r+sway)*scale;
        p->dy[j]=(sine(a)*r*.52+sway*.33)*scale;
        p->light[j]=.7+.3*cosine(time*1.86+a);
        for(int k=j*3;k<j*3+3;k++){
          double seed=randomCell(k,(int)ty);
          p->r[k]=(k==j*3?3.2+2.4*seed:1.2+1.4*seed)*scale;
          p->off[k]=(seed-.5)*6*scale;
        }
      }
    }
    for(int j=0;j<8;j++){
      double cx=x+p->dx[j],cy=y+p->dy[j],light=sun*p->light[j];
      int k=j*3;
      fleck(cx,cy,p->r[k],light*96,gold);
      fleck(cx+4*scale,cy+p->off[k+1],p->r[k+1],light*141,gold);
      fleck(cx-3*scale,cy+p->off[k+2],p->r[k+2],light*141,gold);
    }
  }
}
