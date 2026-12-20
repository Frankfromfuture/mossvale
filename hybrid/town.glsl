precision highp float;
precision highp int;
precision highp usampler2D;
uniform usampler2D street,falloff,layer,tones,cloudGrid;
uniform ivec2 size,pitch;
uniform ivec3 mist;
uniform int alpha[7];
uniform bool soft,cloudy;
uvec3 mix8(uvec3 a,uvec3 b,uint f){return (a*(256u-f)+b*f)>>8u;}
uvec3 paint(uvec3 c,int row){
  return uvec3(texelFetch(tones,ivec2(int(c.r),row),0).r,
    texelFetch(tones,ivec2(int(c.g),row),0).g,texelFetch(tones,ivec2(int(c.b),row),0).b);
}
/* FOCUS */
void main(){
  ivec2 q=ivec2(gl_FragCoord.xy);
#ifdef SECOND
  q.y=size.y-1-q.y;
  uvec4 c=panLeaves(q,soft?focusAt(q):baseAt(q));
  if(cloudy&&(c.a&8u)==0u){
    const int bayer[16]=int[16](0,8,2,10,12,4,14,6,3,11,1,9,15,7,13,5);
    int f=int(texelFetch(cloudGrid,q/pitch,0).r);
    int threshold=bayer[(q.x&3)+(q.y&3)*4];
    c.rgb=mix8(c.rgb,uvec3(mist),uint(alpha[(f+threshold)>>4]));
  }
  frag=vec4(finishPixel(q,vec3(c.rgb)/255.,c.a),1.);
#else
  pixel=focusAt(q);
#endif
}
