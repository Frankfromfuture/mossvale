// Separable 1:2:1 filter, integer rounding after each axis. The centre uses
// the depth gate. A foreground object can still affect its neighbour's colour.
uvec4 baseAt(ivec2 q){
  uvec4 c=texelFetch(street,q,0);
  c.a=255u-c.a;
  int ink=int(c.a&3u);
  if(ink!=0)c.rgb=paint(c.rgb,ink);
  return c;
}
#if !defined(SECOND) || defined(NARROW)
const int radius=1, threshold=0;
#else
const int radius=2, threshold=128;
#endif
uvec4 surfaceAt(ivec2 q){
#if defined(SECOND) && !defined(NARROW)
  return texelFetch(layer,q,0);
#else
  return baseAt(q);
#endif
}
uvec3 tent(uvec3 l,uvec3 m,uvec3 r){return (l+2u*m+r+2u)>>2u;}
uvec3 rowAt(ivec2 q,uvec3 center){
  uvec3 l=q.x<radius?center:surfaceAt(q-ivec2(radius,0)).rgb;
  uvec3 r=q.x+radius>=size.x?center:surfaceAt(q+ivec2(radius,0)).rgb;
  return tent(l,center,r);
}
uvec3 side(ivec2 q,uvec3 middle){
  if(q.y<0||q.y>=size.y)return middle;
  uvec3 c=surfaceAt(q).rgb;
  return int(texelFetch(falloff,q,0).r)>threshold?rowAt(q,c):c;
}
uvec4 focusAt(ivec2 q){
  uvec4 c=surfaceAt(q);
  int n=int(texelFetch(falloff,q,0).r)-threshold;
  if(n<=0||(c.a&4u)!=0u)return c;
  uvec3 m=rowAt(q,c.rgb);
  uvec3 b=tent(side(q-ivec2(0,radius),m),m,side(q+ivec2(0,radius),m));
  return uvec4(mix8(c.rgb,b,uint(min(256,n*2))),c.a);
}
#ifdef SECOND
out vec4 frag;
#else
out highp uvec4 pixel;
#endif
