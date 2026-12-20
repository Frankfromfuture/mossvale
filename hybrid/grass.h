// Only the single-texel street uses this ordered list. Its append order and
// grass test match seedStrip and drawTufts, including the three-row margin.
__attribute__((import_module("env"),import_name("sin"))) extern double sine(double x);
typedef struct {int x,y; u32 bloom;u8 height,base,dark,pad;double phase;} Tuft;
static int blades;
static Tuft *tufts;
static u32 grassRGB[2][5];
void grassStorage(Tuft *data){
  tufts=data;
  const int rgb[][3]={{34,62,50},{52,88,52},{82,118,54},{124,146,62},{168,172,76}};
  for(int i=0;i<5;i++){
    u32 r=rgb[i][0],g=rgb[i][1],b=rgb[i][2];
    grassRGB[0][i]=0xff000000|r|(g<<8)|(b<<16);
    grassRGB[1][i]=0xff000000|(u32)(r*.54)|((u32)(g*.52)<<8)|((u32)(b*.72)<<16);
  }
}
void resetGrass(void){blades=0;}
void scrollGrass(int dx,int dy,int l,int t,int r,int b,int pl,int pt,int pr,int pb){
  int n=0;
  for(int i=0;i<blades;i++){
    Tuft a=tufts[i];a.x-=dx;a.y-=dy;
    if(a.x<l||a.x>=r||a.y<3||a.y<t||a.y>=b)continue;
    if(a.x>=pl&&a.x<pr&&a.y>=pt&&a.y<pb)continue;
    tufts[n++]=a;
  }
  blades=n;
}
static inline void plant(int x,int y,int u,int v,int shadow,double scale,double night){
  int dark=shadow||night>.17+.4*randomCell(u+26,v-8);
  u32 bloom=!dark&&randomCell(u*7,v)<.046?(v%2?0xffd2f8ff:0xffa4b3ff):0;
  int height=1+(int)(randomCell(v,u)*(scale*1.7>3?3:scale*1.7));
  tufts[blades++]=(Tuft){x,y,bloom,height,(int)(randomCell(u>>4,v>>3)*2.7),dark,0,u*.07+v*.14};
}
void drawGrass(double t,int kind){
  for(int i=0;i<blades;i++){
    const Tuft a=tufts[i];
    double gust=sine(t*.8+a.phase)+.5*sine(t*2.1+a.phase*2.3);
    for(int k=1;k<=a.height;k++){
      int x=a.x+nearest(gust*.95*k/3),y=a.y-k;
      if((u32)x>=(u32)W||y<0)continue;
      int j=y*W+x;
      if((kinds[j]!=kind&&kinds[j])||zb[j]!=groundZ[j])continue;
      int c=a.base+k+(gust>1?1:0);
      pix[j]=a.bloom&&k==a.height?a.bloom:grassRGB[a.dark][c>4?4:c];
    }
  }
}

void grassLight(int ox,int oy,double density,double scale,double night){
  blades=0;
  if(!density)return;
  typedef unsigned char lanes __attribute__((vector_size(16),aligned(1),may_alias));
  for(int y=3;y<H;y++)for(int x=0,i=y*W;x<W;x++,i++){
    if(x+16<=W&&!__builtin_wasm_bitmask_i8x16((*(lanes*)(material+i)&127)==8)){
      x+=15;i+=15;continue;
    }
    if((material[i]&127)!=8||randomCell(x+ox,y+oy)>=density)continue;
    if(blades<(N+7)/8)plant(x,y,x+ox,y+oy,material[i]&128,scale,night);
  }
}
