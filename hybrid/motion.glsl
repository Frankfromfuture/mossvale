#ifdef SECOND
uniform highp usampler2D fxTrees;
uniform highp sampler2D fxShapes;
uniform vec4 fxWind;
// Keep the original phase, flexibility and trunk anchor of each tree.
// The CPU depth pass has already marked moving people, signs and grass.
uvec4 panLeaves(ivec2 q,uvec4 c){
  if(fxWind.x==0.||(c.a&12u)!=0u)return c;
  uint tag=texelFetch(fxTrees,q,0).r;
  if(tag<32768u)return c;
  int id=int(tag)-32768;
  ivec2 record=ivec2((id&255)*2,id>>8);
  vec4 a=texelFetch(fxShapes,record,0);
  if(a.z<=0.)return c;
  vec4 b=texelFetch(fxShapes,record+ivec2(1,0),0);
  float t=fxWind.w;
  // A far-view sample spans multiple source texels. Tree anchors always
  // use the original map coordinates, including during a drag.
  vec2 local=((vec2(q)+fxFrame.xy)*fxFrame.z-a.xy)/a.z;
  float side=local.x, rise=-local.y;
  float h=clamp(rise,0.,1.28);
  vec2 d;
  if(b.w>0.){
    float age=t-b.x;
    float beat=.99*age+.39*sin(.45*age)+.16*sin(.19*age);
    float g=.5-.5*cos(beat),sway=age*b.w+b.y;
    float push=(2.34+.22*sin(.43*age))*g*g-.31+.51*sin(sway);
    d=(.62*fxWind.x+.38*fxWind.y)*a.w*vec2(push,push*(.12+b.z)+.24*sin(beat-.4)+.18*cos(sway));
    h=min(1.,1.65*side*side+2.*rise*rise);
  }else{
    float wave=t*1.61-b.x,osc=sin(t*2.41+b.y);
    float push=.18+.78*sin(wave)+.23*sin(wave*.54+.7);
    d=fxWind.y*a.w*vec2(push+.17*osc,push*(fxWind.z+b.z)+.14*osc);
  }
  vec2 offset=h*vec2(d.x*(.48+.52*h)+d.y*side*.35,d.y*h+d.x*side*.75);
  if(abs(offset.x)+abs(offset.y)<.055)return c;
  ivec2 j=q-ivec2(floor(offset+.5));
  if(any(lessThan(j,ivec2(0)))||any(greaterThanEqual(j,size)))return c;
  if(texelFetch(fxTrees,j,0).r!=tag)return c;
  uvec4 src=baseAt(j);
  if((src.a&12u)!=0u)return c;
  // Follow the same four-pixel interpolation inside a crown. Use the
  // nearest owned pixel where the footprint touches the outer silhouette.
  ivec2 p=q+ivec2(floor(-offset));
  if(any(lessThan(p,ivec2(0)))||any(greaterThanEqual(p+1,size)))return src;
  ivec2 r=p+ivec2(1,0),l=p+ivec2(0,1),s=p+ivec2(1,1);
  if(texelFetch(fxTrees,p,0).r!=tag||texelFetch(fxTrees,r,0).r!=tag||
     texelFetch(fxTrees,l,0).r!=tag||texelFetch(fxTrees,s,0).r!=tag)return src;
  uvec4 m=baseAt(p),n=baseAt(r),o=baseAt(l),z=baseAt(s);
  if(((m.a|n.a|o.a|z.a)&12u)!=0u)return src;
  uvec2 f=uvec2(floor(fract(-offset)*256.+.5));
  c.rgb=mix8(mix8(m.rgb,n.rgb,f.x),mix8(o.rgb,z.rgb,f.x),f.y);
  return c;
}
#endif
