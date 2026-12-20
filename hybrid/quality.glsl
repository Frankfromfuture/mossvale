#ifdef SECOND
uniform bool fxOn,fxLit,fxLite,fxWide;
uniform highp sampler2D fxCurve;
uniform vec4 fxFrame,fxLight,fxAir,fxGrid;
uniform highp sampler2D fxGlow;
// Coordinates are logical screen pixels, +Y down. Only the glow mask is
// linearly filtered. Neighbour samples never replace the centre silhouette.
ivec2 atPixel(ivec2 q){return clamp(q,ivec2(0),size-1);}
uint attributes(ivec2 q){return 255u-texelFetch(street,atPixel(q),0).a;}
float elevation(ivec2 q){
  uint b=attributes(q);
  return (b&8u)!=0u?0.:max(float(b>>4u),float(b&4u));
}
float blocked(ivec2 q, float h){
  return clamp((elevation(q)-h)*.36,0.,1.);
}
// Contact occlusion at two scales. A tiny near footprint under the eaves
// and a wider one at paving level stay registered to the source map.
float contact(ivec2 q,float h){
  int r=max(1,int(2./fxFrame.z));
  int d=max(2,int(5./fxFrame.z));
  float k=blocked(q+ivec2(-r,-1),h)+blocked(q+ivec2(r,-1),h)
          +blocked(q+ivec2(0,-r),h)+blocked(q+ivec2(0,r),h);
  if(h<3.) k+=.63*(blocked(q+ivec2(d,-d),h)+blocked(q-ivec2(d),h));
  return min(.24,k*.061);
}
// Find the first visible bank along a reflected ray, then sample the
// mirrored texel. Ignore the near lip of the viewport and fade gracefully.
vec3 river(ivec2 q,vec2 p,vec3 c){
  float t=fxFrame.w,stepSize=fxFrame.z;
  float wave=sin(p.y*.69+t*2.5+sin(p.x*.08+t*.69))+.62*sin(p.y*.26-t*1.9+p.x*.048);
  int x=clamp(q.x+int(round(wave*(1.25+fxAir.w)/stepSize)),0,size.x-1);
  int stride=max(2,int(6./stepSize)),d=0;
  for(int j=1;j<=9;j++){
    int checkY=q.y-stride*j;
    if(checkY<0)break;
    uint b=attributes(ivec2(x,checkY));
    if((b&8u)!=0u)break;
    if((b&240u)!=0u){d=j*stride;break;}
  }
  if(d>0){
    int lo=d-stride;
    for(int j=0;j<3;j++){
      int m=(lo+d)/2;
      if((attributes(ivec2(x,q.y-m))&240u)==0u)lo=m;else d=m;
    }
    int y=q.y-2*d+int(round(wave/stepSize));
    if(y>=0){
      vec3 seen=vec3(texelFetch(street,ivec2(x,y),0).rgb)/255.;
      float k=(1.-smoothstep(7.,54.,float(d)*stepSize))*smoothstep(0.,9.,float(y));
      vec3 reflection=seen*vec3(.78,.87,.96)+c*.16;
      c=mix(c,reflection,k*(.46+.07*wave-.10*fxAir.w));
    }
  }
  float crest=smoothstep(1.23,1.58,wave)*(.13+.14*fxLight.z);
  return c+mix(vec3(.72,.93,1.),vec3(1.,.79,.48),fxLight.z)*crest*(1.-fxLight.x*.78);
}
float rays(ivec2 q,vec2 p){
  float tilt=fxAir.z;
  vec2 dir=vec2(tilt,1.)/fxFrame.z;
  float lane=p.x-p.y*tilt+sin(fxFrame.w*.25)*3.;
  float band=.49+.29*sin(.054*lane)+.24*sin(.126*lane+.4)+.09*sin(.41*lane);
  float shafts=smoothstep(.49,1.,band);
  if(shafts<.005)return 0.;
  float canopy=blocked(q-ivec2(round(dir*9.)),4.)+
    blocked(q-ivec2(round(dir*23.)),4.)+blocked(q-ivec2(round(dir*42.)),4.);
  return shafts*(1.-.31*canopy)*fxAir.y;
}
vec3 finishPixel(ivec2 q,vec3 c,uint flags){
  if(!fxOn||(flags&8u)!=0u)return c;
  float night=fxLight.x,noon=fxLight.y,gold=fxLight.z;
  bool live=(flags&4u)!=0u;
  float h=float(flags>>4u);
  vec2 p=(vec2(q)+fxFrame.xy)*fxFrame.z;
  float t=fxFrame.w;
  if(!live&&!fxLite){
    if(h==0.)c=river(q,p,c);
    else if(!fxWide&&h<11.)c*=1.-contact(q,h)*vec3(1.,.92,.80);
  }
  // Filmic contrast around the midtones, cool toe and warm shoulder.
  float lum=dot(c,vec3(.24,.67,.09));
  vec2 grade=fxLite?texelFetch(fxCurve,ivec2(int(clamp(lum,0.,1.)*255.+.5),0),0).rg:
    vec2(1.-smoothstep(.12,.62,lum),smoothstep(.30,.93,lum));
  float low=grade.r,high=grade.g;
  vec3 curve=c*(1.-c)*(c-.43);
  // Retain time-of-day colours without crushing distant roof and leaf detail.
  vec3 mapped=c+curve*(fxWide?.19+.10*noon:.41+.22*noon);
  mapped+=vec3(-.018,.014,.036)*low*(1.-.5*night);
  mapped+=vec3(.029,.025,.082)*night*low;
  mapped+=vec3(.052,.014,-.035)*high*(1.-.65*night);
  mapped+=gold*(vec3(.136,.012,-.087)*(.3+.7*high)+vec3(.025,-.024,.009)*low);
  mapped+=vec3(-.033,.019,.039)*fxAir.w*(.5+.5*low);
  c=mix(c,mapped,live?.42:1.);
  if(fxAir.y>.01&&!live){
    float k=rays(q,p)*(.19+.09*gold);
    c+=vec3(1.,.84,.51)*k*(1.-c*.78);
  }
  // Two drifting, world-space scales with less mist on upper storeys.
  if(!fxLite&&fxAir.x>.019&&!live){
    float banks=sin(p.y*.043+sin(p.x*.017+t*.21)*1.8+t*.24);
    float veil=.48+.23*banks+.19*sin(p.x*.033+p.y*.087-t*.35)+.14*sin(p.x*.013-t*.17);
    float density=fxAir.x*(.26+smoothstep(.20,.94,veil))*(1.-min(.65,h*.055));
    vec3 tint=mix(vec3(.83,.90,.92),vec3(.33,.40,.63),night);
    c=mix(c,tint+vec3(.15,.022,-.08)*gold,density);
  }
  if(fxLit){
    float g=texture(fxGlow,(vec2(q)/8.+fxGrid.xy)*fxGrid.zw).r;
    c+=g*vec3(1.,.586,.224)*(.67+.29*high)*(1.-c*.76);
  }
  return clamp(c,0.,1.);
}
#endif
