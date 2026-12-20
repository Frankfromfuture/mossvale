// Shared occlusion scratch. Each list is consumed before the next light.
static u8 *mask;
void bindMasks(u8 *m,u8 *s){mask=m;surface=s;}
static inline double unitRange(double v){return v<0?0:v>1?1:v;}
int directShade(int n,int left,int top,int right,int bottom,double ox,double oy,double S,
 double scale,double slope,double row,double start,double end,double low,double high,
 double lx,double ly,double up,double x,double y,double tx,double ty,double reciprocal,
 double dx,double dy,double ra,double rb,double height,double dz,double inv,double norm,double sinY){
  const double step=1/S;
  const double startPx=S*start,endPx=S*end;
  for(int v=top;v<bottom;v++){
    const double base=(v+.5-oy)*row-y,origin=ox+(v+.5-oy)*slope;
    int first=(int)__builtin_floor(origin+startPx),last=(int)__builtin_ceil(origin+endPx);
    if(first<left)first=left;
    if(last>right)last=right;
    for(int u=first,i=v*W+u;u<last;u++,i++){
      if(!(surface[i]&64)||mask[i]==2||zb[i]!=bakedZ[i])continue;
      const double z=heights[i]*scale;
      if(z<low||z>high)continue;

      double px=(u+.5-ox)*step+lx*z-x,py=base+up*z;
      double t=unitRange((px*tx+py*ty)*reciprocal);
      double rx=px-t*dx,ry=py-t*dy,dot=rx*lx+ry*ly;
      double radius=ra+t*(rb-ra),drop=height+t*dz-z,bh=drop+dot*inv;
      double behind=bh<0?bh:0;
      if(rx*rx+ry*ry-dot*dot*inv+behind*behind*norm>radius*radius)continue;
      if(z>0)for(double rise=.24*scale;rise<drop;rise+=.24*scale){
        int col=u-nearest(lx*S*rise),line=v-nearest(up*sinY*S*rise);
        if(col<0||col>=W||line<0||line>=H)break;
        if(heights[line*W+col]*scale>z+rise+.10*scale)goto blocked;
      }
      if(!mask[i])miss[n++]=i;
      mask[i]=drop<radius*1.35?2:1;
      blocked:;
    }
  }
  return n;
}
void finishDirect(int n,double power){
  for(int j=0;j<n;j++){
    int i=miss[j],hit=mask[i]==2;
    double direct=material[i]==6?.54:power,weight=hit?.73+.27*direct:direct;
    u32 c=pix[i];
    if(weight){
      u32 red=(c&255)*(1-weight*(hit?.64:.46));
      u32 green=(c>>8&255)*(1-weight*(hit?.66:.48));
      u32 blue=(c>>16&255)*(1-weight*(hit?.44:.28));
      pix[i]=0xff000000|red|(green<<8)|(blue<<16);
    }
    mask[i]=0;
  }
}
int pointShade(int n,int left,int top,int right,int bottom,double x,double y,double k,double cut,double topZ,
 double h,double gx,double gy,double dx,double dy,double invLength,double ra,double rb,double az,double bz,double S,double sinY){
  // The pavement slice of the projected bone is usually much smaller
  // than its full bounding rectangle. Traverse only those columns there.
  // For raised receivers retain the full per-pixel perspective test.
  typedef u8 lane16 __attribute__((vector_size(16),may_alias,aligned(1)));
  const double pad=(ra>rb?ra:rb)+1.00001;
  const double near=gy+sinY*((dy<0?dy:0)-pad),far=gy+sinY*((dy>0?dy:0)+pad);
  for(int row=top;row<bottom;row++){
    double vert=row+.5-y;
    int flat=vert>=near&&vert<=far;
    int lo=right,hi=right;
    if(flat){
      double t0=0,t1=1;
      if(__builtin_fabs(dy)>1e-9){
        const double rel=(vert-gy)/sinY;
        t0=unitRange((rel-(dy>0?pad:-pad))/dy);
        t1=unitRange((rel+(dy>0?pad:-pad))/dy);
      }
      lo=(int)__builtin_floor(x+gx+dx*(dx<0?t1:t0)-pad);
      hi=(int)__builtin_ceil(x+gx+dx*(dx<0?t0:t1)+pad);
    }
    for(int col=left,i=row*W+left;col<right;col++,i++){
    if(col+16<=right&&(col+16<=lo||col>=hi)){
      lane16 flags=*(lane16*)(surface+i);
      if(!__builtin_wasm_bitmask_i8x16((flags&32)!=0)){i+=15;col+=15;continue;}
    }
    int flags=surface[i];
    if(!(flags&48)||((flags&16)&&(col<lo||col>=hi)))continue;
    if(mask[i]==255||zb[i]!=bakedZ[i])continue;
    double z=heights[i]*k;
    if(z<-.001||z>=cut||z>topZ)continue;
    int m=material[i];if(m!=0&&m!=5&&m!=8)continue;
    double f=z?h/(h-z):1;
    double rx=(col+.5-x)*f-gx,ry=((row+.5-y)*f-gy)/sinY;
    double a=unitRange((rx*dx+ry*dy)*invLength),radius=ra+(rb-ra)*a;
    if(z>az+(bz-az)*a+radius/(S*f))continue;
    double ex=rx-a*dx,ey=ry-a*dy,d=ex*ex+ey*ey;
    if(d>(radius+1)*(radius+1))continue;
    int shade=nearest(255*(radius+1-__builtin_sqrt(d))/(1.5+radius*.19));
    if(shade<=mask[i])continue;
    if(!mask[i])miss[n++]=i;
    mask[i]=shade<255?shade:255;
    }
  }
  return n;
}
