// Geometry (G-buffer) shaders. Everything visible in the city is written by one of these.
import { chunks } from './gl.js';
chunks.frame = `
layout(std140) uniform Frame{ mat4 VP,V,P,iVP,pVP,uVP; vec4 cam,sunD,sunC,moonD,moonC,res,jit,wx,misc,wind,fog,fogC,day; mat4 CS[4]; vec4 csR; };
// cam.w time | sunD.w elevation | wx: wetness snow night rain | misc: frame near far dt | day: hour lampsOn windowsLit exposureHint
#define TIME cam.w
#define WET wx.x
#define SNOW wx.y
#define NIGHT wx.z
#define RAIN wx.w
#define LAMPS day.y
const float PI=3.14159265;
float sat(float x){return clamp(x,0.,1.);} vec3 sat3(vec3 x){return clamp(x,0.,1.);} float sq(float x){return x*x;}
float lum(vec3 c){return dot(c,vec3(.2126,.7152,.0722));}
uint ihash(int a,int b,int c){uint h=(uint(a)*0x9E3779B1u)^(uint(b)*0x85EBCA77u)^(uint(c)*0xC2B2AE3Du);h=(h^(h>>15))*0x2C1B3C6Du;h=(h^(h>>12))*0x297A2D39u;return h^(h>>15);}
float h01(int a,int b,int c){return float(ihash(a,b,c))/4294967296.;}
float hash12(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
vec2 hash22(vec2 p){vec3 q=fract(vec3(p.xyx)*vec3(.1031,.1030,.0973));q+=dot(q,q.yzx+33.33);return fract((q.xx+q.yz)*q.zy);}
float ign(vec2 p){return fract(52.9829189*fract(dot(p,vec2(.06711056,.00583715))));}
uniform sampler2D wnT;float vn(vec2 p){vec2 i=floor(p),f=p-i;f=f*f*(3.-2.*f);return textureLod(wnT,(mod(i,256.)+f+.5)*.00390625,0.).r;}
float fbm(vec2 p){return vn(p)*.5+vn(p*2.03+7.1)*.27+vn(p*4.1+3.3)*.15+vn(p*8.3+1.7)*.08;}
`;
chunks.gout = `
layout(location=0) out vec4 o0;layout(location=1) out vec4 o1;layout(location=2) out vec4 o2;layout(location=3) out vec4 o3;
vec2 octE(vec3 n){n/=abs(n.x)+abs(n.y)+abs(n.z);vec2 e=n.y>=0.?n.xz:(1.-abs(n.zx))*vec2(n.x>=0.?1.:-1.,n.z>=0.?1.:-1.);return e*.5+.5;}
vec3 pack24(vec2 e){uvec2 q=uvec2(e*4095.+.5);return vec3(float(q.x>>4),float(((q.x&15u)<<4)|(q.y>>8)),float(q.y&255u))/255.;}
// alb linear, ao, normal, roughness, metal, spec(1=4% F0), sss, emissive radiance scale (colour = albedo)
void G(vec3 a,float ao,vec3 n,float r,float m,float s,float t,float e,vec2 vel){o0=vec4(sqrt(sat3(a)),ao);o1=vec4(pack24(octE(normalize(n))),clamp(r,.02,1.));o2=vec4(m,sat(s*.25),t,sqrt(sat(e/64.)));o3=vec4(vel,0,1);}
#define VSTAT vec2(9.)
// the picture is drawn small and rebuilt at full size over several frames, so textures are read as sharply as the final picture needs
#define texture(a,b) texture(a,b,jit.z)
// snow and wetness are shared by everything that is outside
void weather(vec3 wp,vec3 n,inout vec3 a,inout float r,inout float m,float porous){
  if(SNOW>0.){float k=smoothstep(.45,.8,n.y+(vn(wp.xz*3.)-.5)*.35-(1.-SNOW)*.6)*SNOW;a=mix(a,vec3(.82,.86,.92)*(.9+.1*vn(wp.xz*9.)),k);r=mix(r,.75,k);m*=1.-k;}
  float w=WET*sat(n.y*.6+.55);a*=mix(1.,mix(1.,.62,porous),w);r=mix(r,min(r,mix(.35,.12,sat(n.y))),w*.75);
}
`;
chunks.velv = `out vec4 vCur,vPrv;`;
chunks.velf = `in vec4 vCur,vPrv; vec2 velo(){return (vCur.xy/vCur.w-vPrv.xy/vPrv.w)*.5;}`;
// ---------------------------------------------------------------- buildings
chunks.cells = `
//                      classic   eclectic   stalin     nouveau    soviet     constr     glass      brick      contemp    church     plain      garage     kremlin
const int LG[13]=int[13](0,        4,         8,         12,        15,        18,        19,        21,        24,        27,        15,        37,        38);
const int LM[13]=int[13](1,        5,         9,         13,        16,        18,        19,        22,        25,        27,        16,        37,        38);
const int L2[13]=int[13](2,        6,         10,        13,        17,        18,        20,        22,        25,        26,        16,        37,        38);
const int LT[13]=int[13](3,        7,         11,        14,        16,        18,        19,        23,        25,        27,        16,        37,        38);
uniform vec4 uRc;
// which facade module fills this bay of this storey; js/worker.js makes the same choice when it places the real geometry
int pick(ivec4 vA,vec3 vB,vec2 U,out int bay,out int f,out bool shop,out bool door){
  int sd=int(vB.x),st=min(vA.x,12),nb=max(vA.y,1),nf=max(vA.z,1),fl=vA.w&3,eid=(vA.w>>2)&31;bool part=(vA.w&128)!=0;float fh=vB.z/float(nf),bw=vB.y/float(nb);int L;
  bay=int(clamp(floor(U.x/bw),0.,float(nb-1)));f=int(clamp(floor(U.y/fh),0.,float(nf-1)));shop=false;door=false;
  if(U.y<0.)return 39;
  if(fl==2&&vB.y>6.&&f>0&&st!=6&&st!=9&&st<11&&h01(sd,eid,61)<.94&&(bay+int(ihash(sd,eid,62)%3u))%3==1)return LM[st];
  if(vB.y<1.5||fl==2)return st==7||(st==4&&(sd&1)==0)?35:st==4||st==5||st==8||st==11?36:st==12?38:34;
  if(f==0&&!part){L=LG[st];if(st==4&&nf>9&&(sd&7)<2)L=28;
    int db=nb<3?-1:int(ihash(sd,eid,77)%uint(nb));
    if(st!=11&&st!=12&&st!=6){if(fl==0&&nf>1&&st!=9&&h01(sd,eid,31)<(nf>2?.62:.3)&&bw>2.4){L=28+int(ihash(sd,eid,32)%3u);shop=true;}
    if(bay==db&&(fl==0||h01(sd,eid,5)<.5)){L=st==4||st==5||st==7||fl==1?32:31;shop=false;door=true;}else if(nb>8&&bay==nb/2&&h01(sd,eid,33)<.4&&st!=9){L=33;shop=false;}}}
  else if(f==nf-1&&nf>2)L=LT[st];
  else{L=LM[st];if(st==0){if(f==1&&nf>2)L=2;}else if(st==1){if((bay+int(ihash(sd,eid,6)&1u))%4<2&&(sd&1)==0||f==1&&(sd&1)==1)L=6;}else if(st==2){if(bay%5==2&&f%2==1&&nf<14)L=10;}else if(st==4){int o=int(ihash(sd,eid,8)%3u);if((bay+o)%4==1&&nf>4)L=17;}else if(st==6)L=(sd&1)==0?19:20;else if(st==9){L=(bay%2==0&&vB.y>4.)?26:27;}}
  if(st==12){L=(bay+f*2)%5==0&&vB.y>5.?22:38;}
  if(st==9&&(vB.y<3.4||part&&bw<2.)){L=vB.y<2.2?34:26;}
  return L;}
// true where real geometry stands in for the flat wall
bool cutCell(int L,vec3 W,vec3 N,vec2 U,float bw,float fh,int bay,int f){if(L>=34&&L!=37)return false;vec3 c=W+vec3(N.z,0.,-N.x)*((float(bay)+.5)*bw-U.x)+vec3(0,(float(f)+.5)*fh-U.y,0);vec3 d=c-uRc.xyz;return dot(d,d)<uRc.w*uRc.w;}
`;
export const bldVS = `
#include <frame>
#ifdef RELIEF
layout(location=0) in vec2 aV;layout(location=1) in float aZ;layout(location=2) in vec4 aM;layout(location=3) in uint aI;
uniform highp usampler2D uCel;uniform vec4 uRc;flat out ivec4 vCel;out vec2 vQ;
#else
layout(location=0) in ivec4 aP;layout(location=1) in vec4 aN;layout(location=2) in ivec2 aU;layout(location=3) in uvec4 aA;layout(location=4) in uvec2 aB;layout(location=5) in vec4 aC;layout(location=6) in vec4 aR;layout(location=7) in uint aS;
#endif
uniform vec4 org;uniform mat4 uSh;
ivec4 by4(uint a){return ivec4(a&255u,(a>>8)&255u,(a>>16)&255u,a>>24);}
out vec3 vW;out vec2 vU;flat out vec3 vN;out vec3 vNs;flat out ivec4 vA;flat out vec3 vB;flat out vec4 vC;flat out vec3 vR;flat out int vK;
void main(){
#ifdef RELIEF
int r=int(aI)*3;ivec2 t=ivec2(r%1536,r/1536);uvec4 a=texelFetch(uCel,t,0),b=texelFetch(uCel,t+ivec2(1,0),0),c=texelFetch(uCel,t+ivec2(2,0),0);
vec3 o=uintBitsToFloat(a.xyz);float fh=uintBitsToFloat(a.w);vec2 d=uintBitsToFloat(b.xy);float bw=length(d);vec3 T=vec3(d.x,0,d.y)/bw,N=vec3(-T.z,0,T.x);vCel=by4(b.z);ivec4 e=by4(b.w);
vec3 h=o+vec3(d.x,fh,d.y)*.5-uRc.xyz;float k=1.-smoothstep(.7,1.,length(h)/uRc.w);
float u=aV.x/16384.,v=max(aV.y/16384.,float(e.z)/255.),z=aZ/20000.*k;int fg=int(aM.w+.5);
float mu=z>0.?z*(float(e.y-128)/64.*u-float(e.x-128)/64.*(1.-u)):0.;
vec2 ov=vec2(u<1e-4?-.004:u>.9999?.004:0.,v<1e-4?-.004:v>.9999?.004:0.);vec3 p=o+T*(u*bw+mu+ov.x)+N*z+vec3(0,v*fh+ov.y,0);bool hid=fg>0&&(vCel.w&fg)==0;
vec3 n=aM.xyz/127.;vQ=vec2(u,v);if(n.z<.5)vQ=clamp(vQ-n.xy*.014/vec2(bw,fh),.002,.998);
vW=p;vU=(vec2(vCel.xy)+vQ)*vec2(bw,fh);vN=N;vNs=T*n.x+vec3(0,n.y,0)+N*n.z;vK=0;vA=by4(c.x);vB=vec3(float(c.w),vec2(c.y&65535u,c.y>>16)*.02);vC=vec4(by4(c.z))/255.;vR=vec3(0);
#else
vec3 p=vec3(aP.xyz)*.02+vec3(org.x,100.,org.y);vW=p;vU=vec2(aU)*.02;vN=aN.xyz*(128./127.);vNs=vN;vK=int(round(aN.w*127.));vA=ivec4(aA);vB=vec3(float(aS),vec2(aB)*.02);vC=aC;vR=aR.xyz;
#endif
#ifdef SHADOW
gl_Position=uSh*vec4(p,1);
#else
gl_Position=VP*vec4(p,1);
#endif
#ifdef RELIEF
if(hid)gl_Position=vec4(2,2,2,1); // off screen: a triangle squeezed to a point can still leak a pixel
#endif
}`;
export const depthFS = `
#ifdef RAILCUT
flat in int vK;in vec2 vU;flat in ivec4 vA;flat in vec3 vB;
void main(){if(vK==4){float s=float(vA.y)*.01,x=abs(fract(vU.x/s)-.5)*s;bool bar=x>s*.5-.014||vU.y>vB.z-.05||(vU.y>.08&&vU.y<.13);if(!bar)discard;}}
#elif defined(CUT)
#include <frame>
#include <cells>
in vec3 vW;in vec2 vU;flat in vec3 vN;flat in int vK;flat in ivec4 vA;flat in vec3 vB;
void main(){if(vK==0){int bay,f;bool a,b;int L=pick(vA,vB,vU,bay,f,a,b);if(cutCell(L,vW,normalize(vN),vU,vB.y/float(max(vA.y,1)),vB.z/float(max(vA.z,1)),bay,f))discard;}}
#else
void main(){}
#endif`;
export const bldFS = `
#include <frame>
#include <gout>
uniform sampler2DArray fA,fN,fM,gC,gN,fI;
in vec3 vW;in vec2 vU;flat in vec3 vN;in vec3 vNs;flat in ivec4 vA;flat in vec3 vB;flat in vec4 vC;flat in vec3 vR;flat in int vK;
#ifdef RELIEF
flat in ivec4 vCel;in vec2 vQ;
#endif
vec3 lin(vec3 c){return pow(c,vec3(2.2));}
#include <cells>
// rooms behind the glass: photographs of the game's own furnished rooms, laid on the walls of a box so they shift as you walk past
const float RDP[24]=float[24](1.6,1.9,1.85,1.65,1.85,1.9,1.9,1.65,1.45,1.9,1.45,1.9,1.55,2.1,1.65,1.65,1.45,1.45,1.45,1.45,1.45,1.65,1.65,1.65);
vec3 inside(vec2 q,vec2 sz,vec3 rd,int L,bool flip,float lod){
  float dep=sz.y*RDP[L]*1.35;vec3 r=vec3(rd.xy,max(rd.z,.06));vec3 ro=vec3(q*sz,0.),bx=vec3(sz,dep);vec3 t=(mix(vec3(0),bx,step(0.,r))-ro)/r;t=mix(t,vec3(1e5),lessThan(abs(r),vec3(1e-5)));
  vec3 u=clamp((ro+r*min(t.x,min(t.y,t.z)))/bx,0.,1.);vec2 v=(u.xy-.5)/(1.+u.z*RDP[L]);if(flip)v.x=-v.x;return textureLod(fI,vec3(v.x+.5,.5-v.y,float(L)),lod).rgb;}
uniform vec4 uDoA,uDoB; // the doorway of the open room: place, on | axis along the wall
void main(){
 if(uDoA.w>0.){vec3 q=vW-uDoA.xyz;float u=dot(q.xz,uDoB.xy),v=dot(q.xz,vec2(uDoB.y,-uDoB.x));if(abs(u)<.655&&q.y>-.02&&q.y<2.24&&v>-.9&&v<.8)discard;}

  vec3 N=normalize(vK==1?vNs:vN),wc=lin(vC.rgb),alb=wc,rd=normalize(vW-cam.xyz);float ro=.85,me=0.,sp=1.,ao=1.,em=0.,ss=0.;int sd=int(vB.x);float dist=length(vW-cam.xyz);
  if(vK==0){
    int st=min(vA.x,12),nb=max(vA.y,1),nf=max(vA.z,1),fl=vA.w&3,eid=(vA.w>>2)&31;float fh=vB.z/float(nf),bw=vB.y/float(nb);
    vec2 g=vec2(vU.x/bw,vU.y/fh);vec2 dx=dFdx(g),dy=dFdy(g);int bay,f;vec2 q;bool shop,door;float ht=vU.y/vB.z;
#ifdef RELIEF
    bay=vCel.x;f=vCel.y;q=vQ;int L=pick(vA,vB,(vec2(vCel.xy)+.5)*vec2(bw,fh),bay,f,shop,door);
#else
    q=fract(g);int L=pick(vA,vB,vU,bay,f,shop,door);
#ifdef CUT
    if(cutCell(L,vW,N,vU,bw,fh,bay,f))discard;
#endif
    if(L==39){q=vec2(fract(vU.x*.3),fract(vU.y*.3));dx=dFdx(vU*.3);dy=dFdy(vU*.3);}
#endif
    vec3 uv=vec3(q.x,1.-q.y,float(L));dy.y=-dy.y;dx.y=-dx.y;
    dx*=jit.w;dy*=jit.w;vec4 A=textureGrad(fA,uv,dx,dy),NM=textureGrad(fN,uv,dx,dy),M=textureGrad(fM,uv,dx,dy);
    float gls=M.g;
#ifdef RELIEF
    vec3 Ng=normalize(vNs);bool side=dot(Ng,N)<.5;if(side)gls=0.;
#endif
    vec3 T=vec3(N.z,0.,-N.x);
    vec3 tn=NM.xyz*2.-1.;vec2 nn=tn.xy*1.3;float mac=fbm(vec2(vU.x*.13+float(sd&255),vU.y*.11));
    vec3 tint=st==6?mix(vec3(1),wc*2.,.5):wc*1.08;if(fl==1)tint=mix(tint,vec3(lum(tint)),.35)*.92;
    alb=mix(A.rgb,A.rgb*tint*1.12,M.r);
    float grime=smoothstep(.0,1.,mac)*.32+.35*smoothstep(3.5,0.,vU.y)*vn(vec2(vU.x*1.7,vU.y*.6))+.22*smoothstep(.55,1.,vn(vec2(vU.x*2.3,vU.y*.09+float(sd&31))))*(st==6?0.:1.);
    alb*=1.-grime*(st==6?.25:.8);alb=mix(alb,alb*vec3(.93,.87,.78),grime*.6);
    // scanned plaster close up: fine grain, trowel marks and stains the paint has taken on
    float nd=sat(1.-dist/46.);if(gls<.5){vec2 pu=vec2(vU.x+float(sd&63)*.37,vU.y);float pl=texture(gC,vec3(pu*.31,8.)).g,pb=texture(gC,vec3(pu*.083+.4,8.)).g;float pk=mix(.45,1.,M.r);alb*=1.+((pl-.2)*1.5*nd+(pb-.2)*1.1)*pk;if(nd>0.){vec2 pn=texture(gN,vec3(pu*.62,8.)).xy*2.-1.;nn+=pn*vec2(1.,1.)*.55*nd*pk;}}
    ao=mix(1.,NM.b,.95)*mix(.62,1.,smoothstep(-.5,2.6,vU.y));ro=clamp(M.b+(1.-gls)*.05,.05,1.);
    vec3 n2=normalize(N+T*nn.x+vec3(0,1,0)*nn.y);
    if(gls>.02){
      vec3 rt=vec3(dot(rd,T),rd.y,-dot(rd,N));// two windows look into one room: a shop has one picture behind both, and neighbours in a flat share the light
      int rm=sd*7+eid*13+(bay/2)*3+f*131;float glow=shop?mix(2.2,1.25,NIGHT):1.7,lit,hh=h01(rm,f,601);
      vec2 rq=vec2((float(bay&1)+q.x)*.5,q.y);int LI=shop?int(h01(rm,f,610)*16.):st==6?21+int(h01(rm,f,611)*3.):16+int(h01(rm,f,611)*5.6);
      float fw0=max(max(abs(dx.x),abs(dy.x))*256.,max(abs(dx.y),abs(dy.y))*256.);vec3 c=inside(rq,vec2(bw*2.,fh),rt,min(LI,23),h01(rm,f,612)<.5,clamp(log2(max(fw0,1.))-.35,0.,7.));if(!shop)c*=mix(vec3(1),vec3(.75+.5*h01(rm,f,613),.95,.75+.5*h01(rm,f,614)),.45);
      float hr=day.x;float on=shop?1.:day.z*(st==6||st==8&&(sd&2)==0?.75:.62);lit=step(hh,on);
      {float fw=max(abs(dx.x)+abs(dy.x),abs(dx.y)+abs(dy.y));lit=mix(lit,on*.8,smoothstep(.35,1.1,fw));}if(door||L==33)lit=0.;
      vec3 lc=shop?vec3(1.,.95,.88):st==6?vec3(.95,.97,1.):mix(vec3(1.,.62,.3),vec3(1.,.9,.74),h01(rm,f,603));
      // curtains
      float cu=0.;vec3 cc=vec3(0);if(!shop&&st!=6){float cw=h01(rm,f,604),e=min(q.x,1.-q.x);float open_=.2+.3*cw*step(.35,cw);if(h01(rm,f,605)<.72){cu=step(e,open_+.02*sin(q.y*9.));cc=mix(vec3(.86,.8,.7),vec3(h01(rm,f,606),.5,.4),.35)*(.65+.35*sin(vU.x*70.));if(h01(rm,f,605)<.12)cu=step(.35+.4*cw,q.y);}}
      float dayin=.16+.2*max(sunD.w,0.);vec3 dc=c*glow*.1*dayin;
      if(cu>0.){dc=cc*.22;c=cc;glow=.55;}
      float br=(shop?mix(.12,.42,LAMPS):mix(.0,.2,smoothstep(.0,.5,NIGHT+.12*LAMPS)))*lit*(.55+.8*h01(rm,f,607));
      vec3 e3=c*lc*glow*br;if(shop)e3+=c*.02;
      float mx=max(e3.r,max(e3.g,e3.b));vec3 ga=mix(dc,vec3(.015,.02,.022),.35);
      float fl0=.02,li=step(.0005,lit);vec3 pane=mix(ga,e3/max(mx,fl0)*.14,li);float ge=li*max(mx,fl0)/.14;
      vec2 wob=(vec2(vn(vW.xy*.9+float(sd)),vn(vW.zy*.9+float(bay*7)))-.5)*.035+(vec2(h01(rm,f,608),h01(rm,f,609))-.5)*.03;
      alb=mix(alb,pane,gls);em=ge*gls;ro=mix(ro,.045,gls);sp=mix(sp,st==6?3.2:2.7,gls);me=0.;n2=normalize(mix(n2,N+T*wob.x+vec3(0,wob.y,0),gls));
      if(L==19||L==20){sp=mix(sp,3.6,gls);}
      if(shop&&LAMPS>0.&&dist<900.){float pn=smoothstep(.02,.0,abs(q.y-.86)-.05);}
    }
#ifdef RELIEF
    if(side){n2=Ng;ao=mix(ao,1.,.5)*(Ng.y<-.5?.6:.9);}
#endif
    // architectural flood-lighting, a Moscow signature
    if(LAMPS>.01&&gls<.5&&fl!=1&&st!=4&&st!=10&&st!=11&&nf>2&&(sd%5)<3){float u=fract(g.x)-.5;float a=exp(-abs(vU.y-fh*1.02)*.16)*step(fh*.98,vU.y)*(.35+.65*exp(-u*u*14.));float b=exp(-abs(vB.z-vU.y)*.35)*.7*(st==2||st==1?1.:.4);float k=(a+b)*LAMPS*(.4+.6*sat(n2.y*-1.+.8))*NIGHT;vec3 wl=(sd%7)<5?vec3(1.,.74,.42):vec3(.95,.95,1.);em=k*.55;alb=mix(alb,alb*wl,sat(k*3.));}
    N=n2;if(st==9&&LAMPS>.0&&em==0.){em=LAMPS*NIGHT*.16*smoothstep(-2.,14.,vU.y);alb*=mix(vec3(1),vec3(1.,.82,.58),NIGHT);}
    if(st==12&&L!=38)alb=mix(alb,alb*vec3(1.2,.75,.65),1.-gls);if(st==12&&LAMPS>0.&&em==0.){float bm=.5+.5*cos(vU.x*.7);em=LAMPS*NIGHT*.36*(.16+.84*exp(-max(vU.y,0.)*.075)*(.6+.4*bm*exp(-max(vU.y-3.,0.)*.12)));alb*=mix(vec3(1),vec3(1.,.82,.6),NIGHT);alb=mix(alb,vec3(lum(alb))*vec3(1.35,.95,.7),.3*NIGHT*LAMPS);}
    float w=WET*.35*smoothstep(6.,0.,vU.y);ro=mix(ro,ro*.6,w*(1.-gls));if(SNOW>0.){float k=SNOW*smoothstep(.25,.5,tn.y)*(1.-gls);alb=mix(alb,vec3(.85,.88,.93),k*.8);}
  }else if(vK==1){
    vec3 c=lin(vR);alb=c;vec2 u=vU;float n=fbm(vW.xz*.35);int m=vA.x;
    if(m==0){alb=mix(c,vec3(lum(c)),.5)*(.55+.4*n);ro=.93;float sm=abs(fract(u.x*.9)-.5);alb*=1.-.18*smoothstep(.47,.5,sm);}
    else if(m==1||m==4){float x=fract(u.x/.56);float s=smoothstep(.0,.05,x)*smoothstep(1.,.95,x);float fw=fwidth(u.x/.56);s=mix(s,1.,sat(fw*4.));alb=c*(.72+.35*n)*mix(.55,1.,s);ro=m==4?.42:.5;me=m==4?.2:.15;vec3 t=normalize(cross(vec3(0,1,0),N)+1e-4);N=normalize(N+t*(x<.05?-.6:x>.95?.6:0.)*(1.-sat(fw*4.)));float rs=smoothstep(.62,.85,fbm(vW.xz*.9+9.));alb=mix(alb,vec3(.2,.09,.04),rs*.45);}
    else if(m==2){vec2 g=vec2(u.x/.24,u.y/.32);g.x+=.5*mod(floor(g.y),2.);vec2 f=fract(g);float fw=max(fwidth(g.x),fwidth(g.y));float e=smoothstep(0.,.12,f.y)*smoothstep(0.,.1,f.x);e=mix(e,.9,sat(fw*2.));alb=c*(.6+.55*hash12(floor(g))*(1.-sat(fw))+.15*n)*mix(.4,1.,e);ro=.8;}
    else if(m==3){alb=vec3(1.,.72,.28);me=1.;ro=.17+.12*n;vec2 f=abs(fract(vec2(u.x*.8,u.y*.8))-.5);float e=smoothstep(.47,.5,max(f.x,f.y));alb*=1.-e*.3;if(LAMPS>0.){em=LAMPS*NIGHT*.12;}}
    else if(m>=6){ // Saint Basil's painted domes
      int k=m-6;vec2 g=vec2(u.x*1.15,u.y*1.05);float t=0.;vec3 A=vec3(.55,.06,.04),B=vec3(.85,.8,.68);if(k==1){A=vec3(.05,.22,.1);B=vec3(.8,.6,.12);}else if(k==2){A=vec3(.04,.12,.4);B=vec3(.85,.85,.82);}else if(k==3){A=vec3(.06,.3,.16);B=vec3(.6,.08,.05);}else if(k==4){A=vec3(.75,.5,.06);B=vec3(.06,.26,.2);}else if(k==5){A=vec3(.05,.3,.42);B=vec3(.82,.78,.6);}else if(k==6){A=vec3(.5,.07,.05);B=vec3(.07,.32,.14);}else if(k==7){A=vec3(.8,.62,.14);B=vec3(.1,.16,.42);}
      if(k%4==0)t=step(.5,fract(g.x*.8+g.y*.55));else if(k%4==1)t=step(.5,fract(g.x*.7));else if(k%4==2)t=step(abs(fract(g.x*.8)-.5)*1.4,fract(g.y*.9));else{vec2 f=fract(vec2(g.x*.9+.5*mod(floor(g.y*.9),2.),g.y*.9))-.5;t=step(abs(f.x)+abs(f.y),.36);N=normalize(N+vec3(f.x,.3,f.y)*.5);}
      alb=mix(A,B,t);ro=.42;sp=1.4;if(LAMPS>0.)em=LAMPS*NIGHT*.35;}
    else {alb=vec3(.02,.03,.035);ro=.06;sp=3.;vec2 f=abs(fract(u/1.4)-.5);float e=smoothstep(.46,.48,max(f.x,f.y));alb=mix(alb,vec3(.3),e);ro=mix(ro,.5,e);}
    if(!gl_FrontFacing&&false)N=-N;
    weather(vW,N,alb,ro,me,m==3?0.:.8);
  }else if(vK==3){
    int m=vA.x==0?0:vA.x==1?1:5;vec2 p=vW.xz*(m==0?.22:.4);vec4 a=texture(gC,vec3(p,m)),nr=texture(gN,vec3(p,m));if(m==0){/* bridges: the same even asphalt as the streets, cracked only here and there */float wo=smoothstep(.56,.74,fbm(vW.xz*.05))*.85+.06;vec4 c2=texture(gC,vec3(vW.xz*.27,2.)),n2=texture(gN,vec3(vW.xz*.27,2.));a=mix(vec4(c2.rgb*vec3(.86,.85,.83),1.),a,wo);nr=mix(n2,nr,wo);}alb=a.rgb;ro=nr.b;vec2 t=nr.xy*2.-1.;N=normalize(N+vec3(t.x,0,t.y));float pud=smoothstep(.56,.68,fbm(vW.xz*.19))*WET;weather(vW,vec3(0,1,0),alb,ro,me,1.);ro=mix(ro,.04,pud);N=normalize(mix(N,vec3(0,1,0),pud));
  }else{
    int m=vA.x;vec3 an=abs(N);vec2 p=an.y>.7?vW.xz:an.x>an.z?vW.zy:vW.xy;float n=fbm(p*.7+float(sd&63));
    if(vK==4){float s=float(vA.y)*.01,fw=fwidth(vU.x),x=abs(fract(vU.x/s)-.5)*s;float r=.014;float cov=vU.y>vB.z-.05||(vU.y>.08&&vU.y<.13)?1.:sat((x-(s*.5-r))/max(fw,1e-4)+.5);if(fw>s*.5)cov=max(cov*0.,2.*r/s);
#ifdef FENCE
    if(cov<=ign(gl_FragCoord.xy+5.588238*mod(misc.x,8.)))discard;
#endif
    ro=.55;me=.3;alb=wc*(.8+.4*n);}
    else if(m==3){alb=vec3(1.,.74,.3);me=1.;ro=.2;if(LAMPS>0.)em=.15*NIGHT;}
    else if(m==10){vec4 a=texture(fA,vec3(p*.31,34.));alb=a.rgb*wc*1.15*(.82+.25*n);ro=.88;alb*=1.-.3*smoothstep(.5,.9,vn(vec2(p.x*1.9,p.y*.12)));}
    else if(m==11){alb=wc*(.8+.3*n);ro=.42;me=.45;if(vC.a>.002){if(vC.a<.006){vec2 q=vU*vec2(1.,1.);alb*=.75+.25*step(.3,fract(vU.y*24.));float fan=length(vU-vec2(-.08,0.));if(an.y<.5&&fan<.21)alb*=.25+.3*step(.5,fract(fan*22.));me=.1;}else alb*=.75+.25*step(.4,fract(vU.y*9.));}}
    else if(m==12){vec2 u=p*vec2(.31,.31);vec4 a=texture(fA,vec3(u,35.)),q=texture(fN,vec3(u,35.));alb=a.rgb*wc*1.4;ro=.9;ao=q.b;}
    else if(m==13||m==18){vec2 u=m==18?vU*.3:p*.3;vec4 a=texture(fA,vec3(u.x,-u.y,39.)),q=texture(fN,vec3(u.x,-u.y,39.));alb=a.rgb*2.3*wc/max(lum(wc),.05)*.55;ro=.6;ao=q.b;if(m==18){float w=smoothstep(121.8,120.3,vW.y);alb*=1.-.6*w;alb=mix(alb,vec3(.05,.07,.02),w*.6*n);ro=mix(ro,.2,w);}}
    else if(m==14){alb=wc*(.8+.4*n);ro=.5;me=.35;}
    else if(m==15){vec4 a=texture(fA,vec3(p*.2,36.));alb=a.rgb*(.8+.3*n);ro=.9;alb*=1.-.35*smoothstep(.55,.9,vn(vec2(p.x*1.3,p.y*.1)));}
    else if(m==16){vec2 u=vU*.31;if(an.y>.5)u=p*.31;vec4 a=texture(fA,vec3(u.x,-u.y,38.)),q=texture(fN,vec3(u.x,-u.y,38.));alb=a.rgb*(.75+.4*n);ro=.88;ao=q.b;N=normalize(N+(q.x*2.-1.)*vec3(N.z,0,-N.x)*.8+vec3(0,(q.y*2.-1.)*.8,0));if(LAMPS>0.&&an.y<.5){em=LAMPS*NIGHT*.55*exp(-max(vU.y,0.)*.22);alb*=mix(vec3(1),vec3(1.,.85,.62),NIGHT);}}
    else if(m==17){float h=fbm(p*9.),h2=vn(p*31.);alb=wc*(.45+.9*h*h2+.3*h);ro=.8;ss=.5;ao=.5+.5*h;N=normalize(N+(vec3(vn(p*23.),vn(p*23.+5.),vn(p*23.+9.))-.5)*1.4);}
    else {alb=wc*(.8+.3*n);}
    weather(vW,N,alb,ro,me,.7);
  }
  G(alb,ao,N,ro,me,sp,ss,em,VSTAT);
}`;
// ---------------------------------------------------------------- ground
export const gndVS = `
#include <frame>
layout(location=0) in ivec2 aP;layout(location=1) in uint aY;layout(location=2) in uvec2 aL;layout(location=3) in vec4 aN;
uniform vec4 org;uniform mat4 uSh;out vec3 vW;out vec3 vN;flat out ivec2 vL;
void main(){vec3 p=vec3(float(aP.x)*.02+org.x,110.+float(aY)*.001,float(aP.y)*.02+org.y);vW=p;vN=aN.xyz;vL=ivec2(aL);
#ifdef SHADOW
gl_Position=uSh*vec4(p,1);
#else
gl_Position=VP*vec4(p,1);
#endif
}`;
export const gndFS = `
#include <frame>
#include <gout>
uniform sampler2DArray gC,gN;uniform sampler2D noiseT;uniform vec4 rsq,rmA,rmB; // rm: no pavement inside the open room
in vec3 vW;in vec3 vN;flat in ivec2 vL;
void samp(vec2 p,float l,out vec4 c,out vec4 n){c=texture(gC,vec3(p,l));n=texture(gN,vec3(p,l));vec2 p2=mat2(.8,.6,-.6,.8)*p*.71+.37;float k=smoothstep(.35,.65,texture(noiseT,p*.11).r);vec4 c2=texture(gC,vec3(p2,l)),n2=texture(gN,vec3(p2,l));n2.xy=(transpose(mat2(.8,.6,-.6,.8))*(n2.xy*2.-1.))*.5+.5;c=mix(c,c2,k);n=mix(n,n2,k);}
vec2 ripple(vec2 p,float t){vec2 o=vec2(0);for(int i=0;i<2;i++){vec2 q=p*(3.1+float(i)*1.7)+float(i)*7.3;vec2 c=floor(q),f=fract(q)-.5;float h=hash12(c+float(i)*31.);float ph=fract(t*1.3+h);vec2 o2=(hash22(c)-.5)*.5;float d=length(f-o2);float w=sin((d-ph*.45)*42.)*exp(-abs(d-ph*.45)*18.)*(1.-ph);o+=normalize(f-o2+1e-4)*w;}return o;}
void main(){
  if(rmB.w>0.){vec2 q=vW.xz-rmA.xy;float v=dot(q,vec2(rmA.w,-rmA.z)),u=dot(q,rmA.zw);if(v>.02&&v<rmB.z&&u>rmB.x&&u<rmB.y&&abs(vW.y-rmB.w)<3.)discard;}
  int l=vL.x;vec3 N=normalize(vN);float ro,ao=1.,me=0.,sp=1.,ss=0.;vec3 a;vec4 c,n;vec2 p=vW.xz;float dist=length(vW-cam.xyz);
  float mac=texture(noiseT,p*.0043).r,mid=texture(noiseT,p*.031).g;
  if(vL.y==1&&l!=6){vec2 q=abs(N.x)>abs(N.z)?vW.zy:vW.xy;c=texture(gC,vec3(q*.4,1.));a=c.rgb*.75;ro=.8;G(a,.7,N,ro,0.,1.,0.,0.,VSTAT);return;}
  float sc=l==0?.21:l==1?.3333:l==2?.23:l==3?.42:l==4?.38:l==5?.34:.6;
  if(l==6){c=texture(gC,vec3(p*.7,1.));n=texture(gN,vec3(p*.7,1.));a=vec3(.42,.4,.385)*(.75+.5*c.g);ro=.62;n.xy=mix(n.xy,vec2(.5),.6);}
  else if(l==0||l==2||l==3){samp(p*sc,float(l),c,n);a=c.rgb;ro=n.b;if(l==0){float wo=smoothstep(.5,.66,texture(noiseT,p*.0137+.23).b);vec4 c2=texture(gC,vec3(p*.27,2.)),n2=texture(gN,vec3(p*.27,2.));vec3 g2=c2.rgb*vec3(.86,.85,.83);wo=wo*.85+.08;c=mix(vec4(g2,1),c,wo);n=mix(n2,n,wo);a=c.rgb;ro=n.b;}}
  else{c=texture(gC,vec3(p*sc,float(l)));n=texture(gN,vec3(p*sc,float(l)));a=c.rgb;ro=n.b;}
  vec2 t=(n.xy*2.-1.)*(l==3?1.4:1.);
  if(l==0){a*=.68+.42*mac;float patch_=smoothstep(.61,.615,texture(noiseT,floor(p*.12+mid*.4)*.137).b);a*=mix(1.,.78,patch_);
    vec2 sg=floor(p*vec2(.02,.02));float cr=texture(noiseT,p*.021+.3).a;float ck=smoothstep(.012,.0,abs(cr-.5))*smoothstep(.45,.7,mac);a*=1.-.3*ck;
    vec2 mh=hash22(floor(p/19.)+3.)*13.+3.;float md=length(fract(p/19.)*19.-mh);if(md<.36){a=vec3(.09,.085,.08)*(.6+.5*step(.5,fract(md*17.)));me=.7;ro=.5;t*=.2;}else a*=mix(.6,1.,smoothstep(.36,.5,md));
    float oil=smoothstep(.72,.8,texture(noiseT,p*.09).b);a*=1.-.35*oil;}
  else if(l==3){a*=mix(vec3(.72,.85,.6),vec3(1.12,1.02,.72),mac)*(.8+.5*mid);ss=.35;ro=.9;}
  else if(l==2){float big=texture(noiseT,p*.0091+.41).r,st=texture(noiseT,p*.052+.7).b,fine=texture(noiseT,p*.37).g;a=mix(vec3(dot(a,vec3(.33))),a,.8)*(.62+.42*mac)*(.86+.3*big);a*=mix(vec3(1.05,.99,.93),vec3(.93,.97,1.04),smoothstep(.35,.65,big));a*=1.-.3*smoothstep(.56,.74,st)*(.6+.4*fine);
    vec2 q=mat2(.857,.515,-.515,.857)*p;vec2 g=abs(fract(q/vec2(24.,24.))-.5)*24.;float ln=max(smoothstep(.42,.36,abs(g.x-6.)),smoothstep(.42,.36,abs(g.y-6.)));a=mix(a,a*1.32+.03,ln*.6*step(.25,fine+.1));ro=mix(ro,ro*.82,smoothstep(.5,.8,mac));}
  else{float gb=texture(noiseT,p*.0091+.41).r;a*=(l==5||l==4?.78:.86)*(.78+.36*mac)*(.84+.32*gb);if(l==1){vec2 sid=floor(p/.6+.12);a*=.94+.12*hash12(sid);float gum=texture(noiseT,p*.52).b;a*=1.-.22*smoothstep(.6,.78,gum);}}
  a*=1.-.18*smoothstep(.55,.8,mid);
  N=normalize(N+vec3(t.x,0,t.y)*mix(1.,.35,sat(dist*.006)));
  if(SNOW>0.){float road=l==0?1.:0.;float k=SNOW*(l==0?smoothstep(.38,.75,mid+.25*mac)*.75:l==3?1.:smoothstep(.2,.6,mid+.35));vec4 s,sn;samp(p*.23,7.,s,sn);vec2 dr=vec2(texture(noiseT,p*.019).g-texture(noiseT,p*.019+vec2(.012,0)).g,texture(noiseT,p*.019).g-texture(noiseT,p*.019+vec2(0,.012)).g);
    float tr=l==1||l==5?smoothstep(.42,.62,texture(noiseT,p*.013+.6).b):0.,nr=sat(1.-dist/38.),lump=texture(noiseT,p*.83).g*.6+texture(noiseT,p*2.1).r*.4;s.rgb=mix(vec3(lum(s.rgb)),s.rgb,.6);s.rgb=mix(vec3(.76,.79,.84),s.rgb,mix(.06,l==3?.7:.34,nr));
    vec3 sc3=s.rgb*(l==0?vec3(.52,.5,.48):mix(vec3(.96,.98,1.01),vec3(.7,.68,.66)*(.82+.36*lump),tr))*(.92+.16*mac);k*=1.-.35*tr*smoothstep(.5,.75,lump);a=mix(a,sc3,k);ro=mix(ro,mix(.8,.55,tr),k);vec2 sb=(sn.xy*2.-1.)*mix(0.,l==3?.75:.28,nr)+dr*(l==0?1.5:4.);N=normalize(mix(N,normalize(vec3(sb.x,1.4,sb.y)),k));ss=mix(ss,.3,k);if(l==0){ro=mix(ro,.3,.4*SNOW*(1.-k));a*=mix(1.,.6,SNOW*(1.-k));}}
  if(WET>0.){float f=l==3?.35:1.;float pn=texture(noiseT,p*.017).g*.6+texture(noiseT,p*.0061+.2).r*.5+(l==1||l==5?-.05:0.)-(c.g-.3)*.12;float pud=smoothstep(.70-.1*WET,.78-.1*WET,pn)*f*(l==3?0.:1.)*sat(WET*1.6);a*=mix(1.,.5,WET*f);ro=mix(ro,ro*.42,WET*f);a*=mix(1.,.72,pud);ro=mix(ro,.025,pud);vec3 wn=vec3(0,1,0);if(RAIN>0.&&dist<45.){vec2 r=ripple(p,TIME)*RAIN*(1.-dist/45.);wn=normalize(vec3(r.x*.5,1.,r.y*.5));N=normalize(N+vec3(r.x,0,r.y)*.12);}N=normalize(mix(N,wn,pud));sp=mix(sp,1.,pud);ao=mix(ao,1.,pud);}
  G(a,ao,N,ro,me,sp,ss,0.,VSTAT);
}`;
// ---------------------------------------------------------------- road markings
export const mrkVS = `
#include <frame>
layout(location=0) in vec3 aP;layout(location=1) in vec3 aU;uniform vec4 org;out vec3 vW,vU;
void main(){vW=aP+vec3(org.x,0,org.y);vU=aU;gl_Position=VP*vec4(vW,1);gl_Position.z-=.00006*gl_Position.w;}`;
export const mrkFS = `
#include <frame>
#include <gout>
uniform sampler2D noiseT;in vec3 vW,vU;
void main(){float t=vU.z;float w=texture(noiseT,vW.xz*.37).g*.6+texture(noiseT,vW.xz*.05).r*.5;vec3 c=vec3(.72,.71,.68);
 if(t>.5&&t<1.5){if(fract(vU.x/6.)>.42)discard;}
 if(t>2.5){float s=fract(vU.x/1.0);if(s>.5)discard;c=mod(floor(vU.x),2.)<1.?vec3(.74,.73,.7):vec3(.74,.52,.08);}
 if(w>.74)discard;c*=.72+.4*w;float ro=.62;if(SNOW>0.){float m=texture(noiseT,vW.xz*.031).g+.25*texture(noiseT,vW.xz*.0043).r;if(m*SNOW>.52)discard;}
 float pn=texture(noiseT,vW.xz*.017).g*.6+texture(noiseT,vW.xz*.0061+.2).r*.5;float pud=smoothstep(.70-.1*WET,.78-.1*WET,pn)*sat(WET*1.6);c*=mix(1.,.65,WET);ro=mix(mix(ro,.3,WET),.03,pud);G(c,1.,vec3(0,1,0),ro,0.,1.,0.,0.,VSTAT);}`;
// ---------------------------------------------------------------- water
export const watVS = `
#include <frame>
layout(location=0) in vec3 aP;out vec3 vW;void main(){vW=aP;gl_Position=VP*vec4(aP,1);}`;
export const watFS = `
#include <frame>
#include <gout>
uniform sampler2D noiseT;uniform vec2 uIce;uniform vec4 uHole[24];in vec3 vW;
vec2 w(vec2 p,float s,vec2 d){vec2 e=vec2(.004,0);vec2 q=p*s+d*TIME;float h=texture(noiseT,q).g;return vec2(texture(noiseT,q+e.xy).g-h,texture(noiseT,q+e.yx).g-h)/e.x;}
void main(){vec2 p=vW.xz;float d=length(vW-cam.xyz);vec2 g=w(p,.021,vec2(.006,.004))*.5+w(p,.063,vec2(-.012,.009))*.35+w(p,.17,vec2(.02,-.03))*.2*exp(-d*.01);g*=.052*(.6+wind.z*.6)*mix(1.,.35,sat(d*.002));if(RAIN>0.)g+=w(p,.9,vec2(.3,.2))*.03*RAIN*exp(-d*.03);
 vec3 N=normalize(vec3(-g.x,1.,-g.y));vec3 c=vec3(.012,.022,.018);float r=.04+.12*sat(d*.0015);
 if(uIce.x>.5){ // the whole river is frozen: trodden snow, bare black ice, long cracks, and holes with open water in them
  float m=texture(noiseT,p*.013).r*.7+texture(noiseT,p*.071).g*.3,k1=abs(texture(noiseT,p*.0085+.3).g-.5),k2=abs(texture(noiseT,p*.021+.7).r-.5),cr=smoothstep(.012,.0,k1)+.6*smoothstep(.009,.0,k2),sn=smoothstep(.46,.6,m),f=exp(-d*.004);
  vec3 ic=mix(vec3(.05,.085,.1),vec3(.17,.24,.27),texture(noiseT,p*.19).g);ic=mix(ic,vec3(.75,.8,.84),sat(cr*.75*f+sn*.92));float ri=mix(.09,.72,sat(sn+cr*.5));vec3 Ni=normalize(vec3(-(texture(noiseT,p*.4+.01).g-texture(noiseT,p*.4).g)*2.*sn,1.,-(texture(noiseT,p*.4+vec2(0,.01)).g-texture(noiseT,p*.4).g)*2.*sn));
  float o=0.,e=0.;for(int i=0;i<24;i++){if(float(i)>=uIce.y)break;vec4 h=uHole[i];vec2 q=p-h.xy;float l=length(q);if(l>h.z*2.6)continue;float a=atan(q.y,q.x)+h.w,R=h.z*(.82+.1*sin(a*5.+h.w)+.08*sin(a*11.));o=max(o,smoothstep(R+.05,R-.05,l));e=max(e,smoothstep(R+.9,R,l));float sp=abs(fract(a*1.114+.13*sin(l*2.1+h.w))-.5);e=max(e,smoothstep(.035,.0,sp*l*.12)*smoothstep(h.z*2.6,h.z,l));}
  ic=mix(ic,vec3(.82,.88,.92),e*.9);c=mix(ic,c,o);r=mix(mix(ri,.35,e),r,o);N=normalize(mix(Ni,N,o));
 }else if(SNOW>.5){float ice=smoothstep(.45,.62,texture(noiseT,p*.006).r+.2*texture(noiseT,p*.05).g);c=mix(c,vec3(.6,.66,.7),ice*SNOW);r=mix(r,.5,ice*SNOW);N=normalize(mix(N,vec3(0,1,0),ice));}
 G(c,1.,N,r,0.,1.1,.0,0.,VSTAT);}`;
// ---------------------------------------------------------------- instanced props / vehicles / characters
chunks.lin = `vec3 lin(vec3 c){return c*c*(c*.305306011+.682171111)+c*.012522878;}`;
export const propVS = `
#include <frame>
layout(location=0) in vec3 aP;layout(location=1) in vec4 aN;layout(location=2) in vec4 aC;layout(location=3) in vec4 aM;layout(location=9) in vec2 aU; // normal+class | texture layer (255 none), rough, metal, wind
layout(location=4) in vec4 iP;layout(location=5) in vec4 iC; // pos+yaw, tint/scale
uniform mat4 uSh;out vec3 vW,vN;out vec4 vC;out vec2 vU;flat out vec4 vM;flat out float vL;flat out vec4 vI;
void main(){float c=cos(iP.w),s=sin(iP.w);vec3 q=aP*iC.w;vec3 p=vec3(q.x*c-q.z*s,q.y,q.x*s+q.z*c)+iP.xyz;vN=vec3(aN.x*c-aN.z*s,aN.y,aN.x*s+aN.z*c);
 if(aM.w>0.){float a=aM.w*(.5+wind.z);p.xz+=wind.xy*a*(.35+.25*sin(TIME*3.1+iP.x+p.y))*q.y*.12;p.y+=sin(TIME*5.+iP.z+q.x*2.)*a*.04;}
 vW=p;vC=aC;vM=vec4(aM.yz,aN.w*127.,aM.w);vU=aU;vL=aM.x*255.+.5;vI=iC;
#ifdef SHADOW
gl_Position=uSh*vec4(p,1);
#else
gl_Position=VP*vec4(p,1);
#endif
}`;
// free rigid props (knocked-over lamps, weapons in hands, umbrellas): full matrix per instance
export const propdVS = `
#include <frame>
layout(location=0) in vec3 aP;layout(location=1) in vec4 aN;layout(location=2) in vec4 aC;layout(location=3) in vec4 aM;layout(location=9) in vec2 aU;
layout(location=4) in vec4 m0;layout(location=5) in vec4 m1;layout(location=6) in vec4 m2;layout(location=7) in vec4 iC;
uniform mat4 uSh;out vec3 vW,vN;out vec4 vC;out vec2 vU;flat out vec4 vM;flat out float vL;flat out vec4 vI;
void main(){vec4 h=vec4(aP,1);vec3 p=vec3(dot(m0,h),dot(m1,h),dot(m2,h));vN=vec3(dot(m0.xyz,aN.xyz),dot(m1.xyz,aN.xyz),dot(m2.xyz,aN.xyz));vW=p;vC=aC;vM=vec4(aM.yz,aN.w*127.,aM.w);vU=aU;vL=aM.x*255.+.5;vI=iC;
#ifdef SHADOW
gl_Position=uSh*vec4(p,1);
#else
gl_Position=VP*vec4(p,1);
#endif
}`;
export const propFS = `
#include <frame>
#include <gout>
#include <lin>
uniform sampler2DArray pC,pN;uniform float uFl;in vec3 vW,vN;in vec4 vC;in vec2 vU;flat in vec4 vM;flat in float vL;flat in vec4 vI;
void main(){vec3 a=lin(vC.rgb);if(vC.a>.5)a*=abs(vI.rgb);float r=vM.x,m=vM.y,e=0.;vec3 N=normalize(vN);if(!gl_FrontFacing)N=-N;int k=int(vM.z+.5);bool tx=vL<255.;vec3 T=vec3(1);
 if(tx){vec3 u=vec3(vU,floor(vL));T=texture(pC,u).rgb;vec4 q=texture(pN,u);
 #ifdef ROOM
 if(vC.a>.1&&vC.a<.4)T=clamp(T/max(textureLod(pC,u,12.).rgb,vec3(.004)),0.,2.4);
 if(q.a<.42)discard;
 #else
 if(vI.a>.05&&vI.a<.25&&q.a<.4)discard;
 #endif
 a*=T;r*=q.b;vec3 p1=dFdx(vW),p2=dFdy(vW);vec2 u1=dFdx(vU),u2=dFdy(vU);vec3 c1=cross(p2,N),c2=cross(N,p1),t=c1*u1.x+c2*u2.x,b=c1*u1.y+c2*u2.y;float s=inversesqrt(max(max(dot(t,t),dot(b,b)),1e-20));vec2 n=q.xy*2.-1.;n*=step(.02,dot(n,n)+.0201);N=normalize(N+(t*n.x-b*n.y)*s);r=clamp(r,.08,1.);}
 if(k==1){e=LAMPS*22.;a=vC.a>.5?vI.rgb:vec3(1.,.84,.6);if(LAMPS<.01)a=vec3(.6);}      // lamp glass
 else if(k==2)e=mix(1.5,3.,NIGHT);                                                       // screens, always on
 else if(k>=10&&k<20){int s=int(vI.r*255.+.5);bool on=k==10?(s==0||s==3):k==11?(s==1||s==3):k==12?s==2:k==13?s!=2:s==2;vec3 c=k==10||k==13?vec3(1.,.05,.02):k==11?vec3(1.,.55,.03):vec3(.05,1.,.35);float g=tx?.35+1.3*lum(T):1.;if(on){a=c*g;e=mix(26.,9.,NIGHT);}else a=c*.06*g;}
 else if(k==3)e=LAMPS*NIGHT*3.;
 #ifdef ROOM
 else if(k==6){a=vec3(1.,.8,.55);e=9.;}
 else if(k==7){a=lin(vC.rgb);e=7.;}
 #endif
 else if(k==5){r=.12;e=.25+LAMPS*2.2;}                                                       // kiosk window, goods lit from inside
 else if(tx){}
 else a*=.85+.25*vn(vW.xz*3.+vW.y*2.);
 #ifndef ROOM
 if(e==0.&&vI.a>.25)weather(vW,N,a,r,m,.4);
 #endif
 if(vI.r<0.)a=a.bgr;
 if(uFl>0.&&e==0.){e=LAMPS*NIGHT*uFl*(.55+.45*sat(.4-N.y));a*=mix(vec3(1),vec3(1.05,.9,.7),NIGHT);}G(a,1.,N,r,m,1.,0.,e,VSTAT);}`;
export const treeVS = `
#include <frame>
layout(location=0) in vec3 aP;layout(location=1) in vec4 aN;layout(location=2) in vec2 aU;layout(location=3) in vec4 aK; // normal+occlusion | uv·512 | layer, kind (0 bark 1 leaf 2+ far picture), sway
layout(location=4) in vec4 iP;layout(location=5) in vec4 iC;uniform mat4 uSh;out vec3 vW,vN;out vec4 vT;flat out vec3 vI;
void main(){float ly=aK.x,k=aK.y,sg=1.;vec3 p;
 if(k>1.5){vec2 d; // the far picture turns to whoever is looking (the sun, for shadows)
#ifdef SHADOW
  d=-normalize(sunD.xz+1e-4);
#else
  d=normalize(iP.xz-cam.xz+1e-4);
#endif
  sg=fract(iP.w)<.5?1.:-1.;vN=vec3(-d.y,0,d.x)*sg;p=iP.xyz+vN*aP.x*iC.w+vec3(0,aP.y*iC.w*iC.z,0);
#ifdef SHADOW
  p-=sunD.xyz*6.*iC.w;                                                                              // behind the crown, so the picture does not shade itself
#endif
  if(SNOW>.35)ly+=k-2.;k=sg>0.?2.:3.;}
 else{float c=cos(iP.w),s=sin(iP.w);vec3 q=aP*iC.w;q.y*=iC.z;p=vec3(q.x*c-q.z*s,q.y,q.x*s+q.z*c)+iP.xyz;vN=vec3(aN.x*c-aN.z*s,aN.y,aN.x*s+aN.z*c);
  float g=.5+.5*sin(TIME*.7+iP.x*.05+iP.z*.04);float h=q.y*q.y*.0011;p.xz+=wind.xy*wind.z*h*(.5+g);float w=aK.z/255.*.55*wind.z;p+=vec3(sin(TIME*2.3+p.x*1.7+p.y),sin(TIME*2.9+p.z*1.9),cos(TIME*2.1+p.y*1.4))*w*.09;
  if(SNOW>.35&&ly>4.5&&ly<8.5)ly=ly==7.?10.:9.;}                                                        // bare twigs in winter
 vW=p;vT=vec4(aU/512.,ly,aN.w);vI=vec3(iC.xy,k);
#ifdef SHADOW
gl_Position=uSh*vec4(p,1);
#else
gl_Position=VP*vec4(p,1);
#endif
}`;
export const treeFS = `
#include <frame>
uniform sampler2DArray leafC,leafA;in vec3 vW,vN;in vec4 vT;flat in vec3 vI;
#ifdef SHADOW
void main(){if(vI.z>.5&&texture(leafA,vec3(vT.xy,floor(vT.z+.5))).r<.4)discard;}
#else
#include <gout>
void main(){vec3 N=normalize(vN);vec3 u=vec3(vT.xy,floor(vT.z+.5));float r=.85,s=0.,ao=mix(.35,.95,vT.w),sp=.25;vec3 a=texture(leafC,u).rgb;
 if(vI.z>.5){vec3 q=texture(leafA,u).rgb;vec2 ts=fwidth(vT.xy)*float(textureSize(leafA,0).x);float lod=max(0.,.5*log2(dot(ts,ts)+1e-6));if(q.r*(1.+lod*.2)<.45)discard;bool ever=u.z>10.5;
  if(vI.z>1.5){vec3 n=vec3((q.yz*2.-1.)*.62,0);n.z=sqrt(max(.05,1.-dot(n.xy,n.xy)));N=normalize(N*n.x+vec3(0,n.y,0)+vec3(-N.z,0,N.x)*(vI.z>2.5?-1.:1.)*n.z);ao=.72;}
  else{a*=.5+.5*vT.w;if(!gl_FrontFacing)N=mix(-N,N,.7);}
  if(SNOW<.35)a*=mix(vec3(.88,.94,.86),vec3(1.12,1.02,.8),vI.x);s=SNOW>.35?.05:ever&&vI.z<1.5?.08:.3;}
 else r=.92;
 if(SNOW>0.){float k=smoothstep(.1,.55,N.y+.25*vn(vW.xz*7.))*SNOW*(vI.z>.5?.8:.6);a=mix(a,vec3(.84,.88,.93),k);}
 a*=mix(1.,.72,WET);r=mix(r,.38,WET*.7);G(a,ao,normalize(N),r,0.,sp,s,0.,VSTAT);}
#endif`;
export const carVS = `
#include <frame>
layout(location=0) in vec3 aP;layout(location=1) in vec3 aN;layout(location=2) in vec2 aU;layout(location=3) in vec4 aC;
layout(location=4) in vec4 m0;layout(location=5) in vec4 m1;layout(location=6) in vec4 m2;layout(location=7) in vec4 pv;layout(location=8) in vec4 iC;layout(location=9) in vec4 iS;layout(location=10) in vec4 iD;layout(location=11) in vec4 iE;
// iE how far the front, the back, the +z and the -z side are pushed in
// m0..m2 rows of world matrix; pv prev position delta + yaw delta; iC paint + dirt; iS lights(brake, head, indicator, damage); iD dent local pos + depth
uniform mat4 uSh;uniform float uS;uniform vec3 uBx;out vec3 vW,vN,vL,vLN;out vec2 vU;out vec4 vC;flat out vec4 vP,vS;flat out int vK;
#include <velv>
float hs(vec3 p){return fract(sin(dot(floor(p*3.7),vec3(12.98,78.23,37.71)))*43758.5);}
void main(){vec3 q=aP*uS;vC=aC;vK=int(round(aC.a*255./20.));vec3 n=aN;
 if(iD.w>0.){float d=length(q-iD.xyz);float f=iD.w*exp(-d*d*1.1);vec3 c=normalize(vec3(-q.x*.6,.0,-q.z)+vec3(0,-.25,0));q+=c*f*(.6+.7*hs(q));n=normalize(n+(vec3(hs(q),hs(q+3.),hs(q+7.))-.5)*f*2.6);}
 if(iE.x+iE.y+iE.z+iE.w>.01){float a=q.x/uBx.x,H=q.y/uBx.y,k=hs(q),k2=hs(q*.6+5.);float e=a>0.?iE.x:iE.y,t=smoothstep(.42,1.,abs(a));if(e>.01&&t>0.){float c=e*t;q.x-=sign(a)*c*(.34+.3*k);q.y+=c*(.30*sin(t*3.1)*smoothstep(.35,.75,H)+(k2-.5)*.16)*step(.12,H);q.z*=1.-c*(.10*k2);n=normalize(n+(vec3(k,hs(q+3.),hs(q+7.))-.5)*c*1.7);}
  float g=q.z>0.?iE.z:iE.w,z=abs(q.z)/uBx.z;if(g>.01&&z>.45){float c=g*exp(-a*a*2.2)*smoothstep(.45,1.,z)*step(.12,H);q.z-=sign(q.z)*c*(.2+.2*k);n=normalize(n+(vec3(k2,hs(q+3.),hs(q+7.))-.5)*c*1.5);}}
 vL=q;vLN=aN;vec4 h=vec4(q,1);vec3 p=vec3(dot(m0,h),dot(m1,h),dot(m2,h));vN=vec3(dot(m0.xyz,n),dot(m1.xyz,n),dot(m2.xyz,n));vW=p;vU=aU;vP=iC;vS=iS;
#ifdef SHADOW
gl_Position=uSh*vec4(p,1);
#else
vec3 o=vec3(m0.w,m1.w,m2.w),r=p-o;float c=cos(pv.w),s=sin(pv.w);vec3 pr=vec3(r.x*c-r.z*s,r.y,r.x*s+r.z*c)+o+pv.xyz;vCur=uVP*vec4(p,1);vPrv=pVP*vec4(pr,1);gl_Position=VP*vec4(p,1);
#endif
}`;
export const carFS = `
#include <frame>
#include <gout>
#include <lin>
#include <velf>
uniform sampler2D tx,tLiv;uniform vec3 uBx;uniform float uTex,uWheel,uClear;uniform vec4 uDoor;uniform vec2 uDoorM;in vec3 vW,vN,vL,vLN;in vec2 vU;in vec4 vC;flat in vec4 vP,vS;flat in int vK;
// uDoor: rear edge, hinge, sill, top (local metres) | uDoorM: 0 closed, 1 body with a hole, 2 the door leaf; side
bool door(){float y=(vL.y-uDoor.z)/(uDoor.w-uDoor.z),b=sat((y-.52)/.48);return vL.x>uDoor.x&&vL.x<uDoor.y-b*.62&&y>0.&&y<1.&&vL.z*uDoorM.y>uBx.z*mix(.7,.45,b);}
void main(){if(uDoorM.x>.5&&door()==(uDoorM.x<1.5))discard;vec3 N=normalize(vN);if(!gl_FrontFacing)N=-N;vec4 t=uTex>.5?texture(tx,vU):vec4(1,1,1,.5);vec3 a=lin(vC.rgb)*lin(t.rgb);float r=.5,m=0.,s=1.,e=0.,ao=1.;vec3 pc=lin(vP.rgb);
 float mk=sat((t.a-.5)*2.);int lv=int(vP.a*.5);float dA=vP.a-2.*float(lv);vec3 V=normalize(cam.xyz-vW);
 if(vK==1||vK==8){vec3 c=vK==1?pc:mix(a,pc*lin(t.rgb)*1.1,mk);float pm=vK==1?1.:mk;a=c;float fl=vn(vL.xy*190.)*vn(vL.zy*170.);r=mix(.5,.13,max(pm,.55));m=0.;s=mix(1.1,1.9,pm);a*=1.+.25*(fl-.25)*pm;if(vK==8&&pm<.5){r=.42;}if(lv>0&&uWheel<.5&&pm>.3){float sd=smoothstep(.45,.7,abs(vLN.z)),yy=vL.y/uBx.y;if(lv==1){float bd=step(.40,yy)*step(yy,.56);vec3 bl=vec3(.012,.06,.42);a=mix(a,bl,bd*sd);a=mix(a,vec3(.35,.02,.02),step(.575,yy)*step(yy,.592)*sd);vec2 u=vec2(.5+vL.x*sign(vL.z)/1.5,(yy-.41)/.14);if(u.x>0.&&u.x<1.&&u.y>0.&&u.y<1.){float k=texture(tLiv,vec2(u.x,.5-u.y*.5)).r;a=mix(a,vec3(.9),k*sd);}float hd=step(uBx.x*.42,vL.x)*smoothstep(.6,.8,vLN.y);vec2 h=vec2(.5-vL.z/1.1,.5+(vL.x-uBx.x*.68)/.3);if(h.x>0.&&h.x<1.&&h.y>0.&&h.y<1.)a=mix(a,bl,texture(tLiv,vec2(h.x,.5-h.y*.5)).r*hd);}else{float bd=step(.44,yy)*step(yy,.52);vec2 g=floor(vec2(vL.x/.062,(yy-.44)/.04));a=mix(a,mix(vec3(.9),vec3(.015),mod(g.x+g.y,2.)),bd*sd);}}}
 else if(vK==2){if(uClear>.5)discard;a=vec3(.012,.016,.018);r=.03;s=2.2;}
 else if(vK==3){a=mix(vec3(.75),a,.3);r=.1;s=2.;if(vS.y>.01&&vL.x>0.){a=vec3(1.,.95,.86);e=vS.y*mix(18.,26.,NIGHT);}}
 else if(vK==4){a=vec3(.35,.012,.008);r=.12;s=2.;if(vL.x<0.){float k=max(vS.x,vS.y*.18);if(k>.01){a=vec3(1.,.03,.015);e=k*mix(14.,16.,NIGHT);}}}
 else if(vK==5){a=max(a,vec3(.45));r=.2;m=.95;}
 else if(vK==6){a=min(a,vec3(.045));r=.72;}
 else r=.55;
 if(uDoorM.x>.5&&!gl_FrontFacing){a=vec3(.035,.034,.036);r=.8;m=0.;s=.6;e=0.;}
 if(uWheel>.5&&vK==5){a=vec3(.29,.295,.3);r=.36;}
 if(uWheel>.5&&vK!=5){if(lum(a)<.06)r=.85;else{a=mix(vec3(lum(a)),a,.4)*.42;m=.75;r=max(r,.28);}}
 float dirt=dA*(smoothstep(.9,.1,vL.y)*.8+.25)*(.4+.9*vn(vL.xz*5.+vL.y*3.));if(vK!=2||true){a=mix(a,vec3(.16,.135,.11),dirt*(vK==2?.25:.75));r=mix(r,.85,dirt*.8);}
 if(vS.w>.01){float b=sat(vS.w*1.3-.3)*smoothstep(.2,.7,vn(vL.xy*3.+vL.z));a=mix(a,vec3(.02),b);r=mix(r,.9,b);}
 if(SNOW>0.&&uWheel<.5){float k=smoothstep(.75,.95,N.y)*SNOW*.7*step(.02,dA);a=mix(a,vec3(.84,.88,.92),k);r=mix(r,.8,k);}
 if(RAIN>0.&&uWheel<.5){vec2 g=vL.xz*26.;vec2 id=floor(g);float d=length(fract(g)-.3-.4*hash22(id));if(d<.18&&hash12(id+floor(TIME*.4+hash12(id)*9.))<.5*RAIN)N=normalize(N+vec3((fract(g)-.5).x,0,(fract(g)-.5).y)*.5);}
 G(a,ao,N,r,m,s,0.,e,velo());}`;
// see-through car windows: blended over the lit picture with reflections of the surroundings
export const glsFS = `
#include <frame>
uniform samplerCube env;uniform vec3 uBx;uniform vec4 uDoor;uniform vec2 uDoorM;in vec3 vW,vN,vL,vLN;in vec4 vC;in vec2 vU;flat in vec4 vP,vS;flat in int vK;in vec4 vCur,vPrv;out vec4 o;
bool door(){float y=(vL.y-uDoor.z)/(uDoor.w-uDoor.z),b=sat((y-.52)/.48);return vL.x>uDoor.x&&vL.x<uDoor.y-b*.62&&y>0.&&y<1.&&vL.z*uDoorM.y>uBx.z*mix(.7,.45,b);}
void main(){if(vK!=2)discard;if(uDoorM.x>.5&&door()==(uDoorM.x<1.5))discard;vec3 N=normalize(vN),V=normalize(cam.xyz-vW);if(dot(N,V)<0.)N=-N;float nv=sat(dot(N,V)),F=.05+.95*pow(1.-nv,5.);vec3 R=reflect(-V,N);vec3 c=textureLod(env,R,0.).rgb;vec3 H=normalize(V+sunD.xyz);c=c*F*1.25+sunC.rgb*pow(sat(dot(N,H)),900.)*6.*step(0.,dot(N,sunD.xyz));float d=sat(vP.a-2.*floor(vP.a*.5));float al=mix(.5,.93,F)+d*.12*vn(vL.xy*9.);o=vec4(min(c,vec3(60.)),min(al,.95));}`;
export const chrVS = `
#include <frame>
layout(location=0) in vec3 aP;layout(location=1) in uint aR;layout(location=2) in vec3 aN;layout(location=3) in vec2 aU;layout(location=4) in uvec4 aJ;layout(location=5) in vec4 aWt;
layout(location=6) in vec4 iA;layout(location=7) in vec4 iT;layout(location=8) in vec4 iB;layout(location=9) in vec4 iF;layout(location=10) in vec4 m0;layout(location=11) in vec4 m1;layout(location=12) in vec4 m2;layout(location=13) in vec4 m3;layout(location=14) in vec4 h0;layout(location=15) in vec4 h1; // h: how a closed hand moves this vertex (metres/.127, side) and its normal then | iF: open, round, blink, smile/frown | m: five face shapes | iA: row,hasPrev,fade+wound size,wound place | iT upper tint | iB lower tint
uniform sampler2D bones,bonesP;uniform float uS;uniform mat4 uSh;out vec3 vW,vN,vL;out vec2 vU;flat out vec4 vT,vB;flat out int vR;flat out vec2 vD;
#include <velv>
mat3x4 bm(sampler2D t,int j,int r){return mat3x4(texelFetch(t,ivec2(j*3,r),0),texelFetch(t,ivec2(j*3+1,r),0),texelFetch(t,ivec2(j*3+2,r),0));}
mat3x4 sk(sampler2D t,int r){return bm(t,int(aJ.x),r)*aWt.x+bm(t,int(aJ.y),r)*aWt.y+bm(t,int(aJ.z),r)*aWt.z+bm(t,int(aJ.w),r)*aWt.w;}
void main(){vec4 h=vec4(aP*uS,1);int r=int(iA.x);mat3x4 M=sk(bones,r);
#ifndef SHADOW
h.xyz+=(m0.xyz*iF.x+vec3(m0.w,m1.xy)*iF.y+vec3(m1.zw,m2.x)*iF.z+m2.yzw*max(iF.w,0.)+m3.xyz*max(-iF.w,0.))*.0005;
#endif
if(iT.w>1.5&&(aR==1u||aR==2u))h.xyz+=normalize(aN)*(iT.w>2.5?.009:.021)*(aR==1u?1.:smoothstep(.83,.9,h.y)); // winter coats: thicker than what is underneath
vec3 nn=aN;
#ifndef SHADOW
if(h0.w!=0.){float c=floor(iA.y*.5),g=h0.w>0.?mod(c,16.):floor(c/16.);g/=15.;h.xyz+=h0.xyz*.127*g;nn=mix(aN,h1.xyz,g);}
#endif
vec3 p=h*M;vW=p;vL=h.xyz;vN=vec4(nn,0)*M;vU=aU;vT=iT;vB=iB;vR=int(aR);vD=iA.zw;
#ifdef SHADOW
gl_Position=uSh*vec4(p,1);
#else
vec3 q=h*sk(bonesP,r);if(mod(iA.y,2.)<.5)q=p;vCur=uVP*vec4(p,1);vPrv=pVP*vec4(q,1);gl_Position=VP*vec4(p,1);
#endif
}`;
export const chrFS = `
uniform sampler2D tx;in vec2 vU;
#ifdef SHADOW
void main(){if(texture(tx,vU).a<.45)discard;}
#else
#include <frame>
#include <gout>
#include <lin>
#include <velf>
uniform sampler2D txN;in vec3 vW,vN,vL;flat in vec4 vT,vB;flat in int vR;flat in vec2 vD;
void main(){float fa=mod(vD.x,2.);if(fa<.99&&fa<ign(gl_FragCoord.xy+5.588238*mod(misc.x,64.)))discard;vec4 t=texture(tx,vU);if(t.a<.47)discard;vec3 a=lin(t.rgb);float k=sat((t.a-.52)/.48);vec4 q=vR==1?vT:vR==2?vB:vec4(1,1,1,0);float L=lum(a),coat=vT.w>1.5?vT.w:0.;if(coat>0.){if(vR==1)q.a=0.;bool on=vR==0?abs(vL.x)>.25:vR==1||vR==2&&vL.y>.865;if(!on)coat=0.;else if(vR==2)q.a=0.;}a=mix(a,mix(a*q.rgb*1.6,q.rgb*(L*1.6+.02),.75),k*q.a);a=mix(vec3(dot(a,vec3(.35,.5,.15))),a,mix(.7,1.,k));
 vec3 N=normalize(vN);if(!gl_FrontFacing)N=-N;vec4 nm=texture(txN,vU);vec3 dp=dFdx(vW),dq=dFdy(vW);vec2 du=dFdx(vU),dv=dFdy(vU);vec3 T=dp*dv.y-dq*du.y,B=-dp*dv.x+dq*du.x;float il=1./max(sqrt(max(dot(T,T),dot(B,B))),1e-9);vec2 n2=(nm.xy*2.-1.)*(coat>0.&&k>.5?.55:1.);float det=du.x*dv.y-du.y*dv.x;N=normalize(N+(T*n2.x-B*n2.y)*il*sign(det)*.9);
 if(coat>0.){a=mix(a,vT.rgb*(.72+L*1.1),k);float ax=abs(vL.x)-.2,u=ax>0.?(ax+1.42-vL.y)*.707:1.5-vL.y;if(coat<2.5){float w=fwidth(u),s=abs(sin(u*41.)),f=k*smoothstep(.034,.008,w),h=sqrt(s+.02)*.011*f;vec3 r1=cross(dq,N),r2=cross(N,dp);float dt=dot(dp,r1);N=normalize(abs(dt)*N-sign(dt)*(dFdx(h)*r1+dFdy(h)*r2)*.9);a*=mix(1.,.5+.5*smoothstep(0.,.45,s),f);if(ax<0.&&vL.z>0.&&abs(vL.x)<.006)a=mix(a,vec3(.16),f);}}
 float skin=(1.-k)*step(float(vR),.5);float hr=step(float(vR),.5)*(1.-smoothstep(.02,.16,L))*smoothstep(1.44,1.49,vL.y);float r=mix(nm.b,.48,skin);r=mix(r,max(r,.78),hr);if(coat>0.)r=mix(r,coat>2.5?.92:.46,k);r=mix(r,r*.55,WET*RAIN);a*=mix(1.,.75,WET*RAIN*(1.-skin));if(SNOW>0.)a=mix(a,vec3(.85),smoothstep(.75,.95,N.y)*SNOW*.4);
 if(vD.y>0.){float c=vD.y-1.,sz=floor(vD.x*.5)-1.;vec3 q=vec3(mod(c,256.),mod(floor(c/256.),256.),floor(c/65536.))/255.*vec3(2,2,1)-vec3(1,0,.5),d=(vL-q)*vec3(1,.75,1);float w=length(d)+(sin(vL.x*61.)*sin(vL.y*47.)+sin(vL.x*23.+vL.y*31.))*.012,R0=.03+.11*sz/100.;float b=1.-smoothstep(R0*.7,R0,w);a=mix(a,vec3(.1,.004,.004),b*.94);r=mix(r,.25,b*.8);}
 G(a,1.,N,r,0.,1.,skin*.75,0.,velo());}
#endif`;
// signs & billboards: textured quads with emission
export const sgnVS = `
#include <frame>
layout(location=0) in vec3 aP;layout(location=1) in vec3 aN;layout(location=2) in vec4 aU;uniform vec4 org;out vec3 vW,vN;out vec4 vU;void main(){vW=aP+vec3(org.x,0,org.y);vN=aN;vU=aU;gl_Position=VP*vec4(vW,1);}`;
export const sgnFS = `
#include <frame>
#include <gout>
uniform sampler2D tx;in vec3 vW,vN;in vec4 vU;
void main(){vec4 t=texture(tx,vU.xy);vec3 a=t.rgb;if(vU.w<0.){if(t.a<.4)discard;}float e=vU.z*mix(.0,1.,LAMPS)*mix(1.,.5,NIGHT)*(abs(vU.w)>1.5?1.:sat(lum(a)*3.));G(a,1.,normalize(vN),.42,0.,1.,0.,e*3.,VSTAT);}`;
// ---------------------------------------------------------------- lawns: blades take the colour of the ground they grow on, their own shade from the scan
export const grsVS = `
#include <frame>
layout(location=0) in vec3 aP;layout(location=1) in vec2 aR;layout(location=2) in float aH;layout(location=3) in vec4 aN;layout(location=4) in vec4 aC;layout(location=5) in vec4 iP;
uniform sampler2DArray gC;uniform sampler2D noiseT;uniform vec4 uR,uWalk;out vec3 vW,vN,vA;out float vT;
void main(){float yaw=floor(iP.w)*.02464,k=fract(iP.w),c=cos(yaw),s=sin(yaw),t=aC.a;vec3 q=aP/8000.;vec2 r=aR/8000.;float d=distance(iP.xyz,cam.xyz);
 float mid=textureLod(noiseT,(iP.xz)*.031,0.).g,mac=textureLod(noiseT,iP.xz*.0043,0.).r;
 q.y*=(.7+.6*k)*(.75+.6*mid)*smoothstep(uR.x,uR.y,d)*smoothstep(uR.w,uR.z,d);
 vec2 h=vec2(r.x*c-r.y*s,r.x*s+r.y*c)+iP.xz;vec3 p=vec3(q.x*c-q.z*s,q.y,q.x*s+q.z*c)+iP.xyz;
 float g=.5+.5*sin(TIME*1.1+h.x*.35+h.y*.28);p.xz+=(wind.xy*(.35+g)+vec2(sin(TIME*3.1+aH*.4),cos(TIME*2.7+aH*.7))*.25)*wind.z*t*t*.022;
 vec2 w=h-uWalk.xz;float l=length(w),f=smoothstep(uWalk.w,uWalk.w*.3,l)*step(abs(uWalk.y-iP.y),.9)*t;p.xz+=w/(l+.05)*f*.09;p.y-=q.y*f*.65;
 vec3 b=textureLod(gC,vec3(h*.42,3.),4.).rgb*mix(vec3(.72,.85,.6),vec3(1.12,1.02,.72),mac)*(.8+.5*mid);
 vA=b*mix(vec3(1),aC.rgb*2.,.75)*mix(.62,1.4,t);vT=t;vW=p;vN=vec3(aN.x*c-aN.z*s,aN.y,aN.x*s+aN.z*c);gl_Position=VP*vec4(p,1);}`;
export const grsFS = `
#include <frame>
in vec3 vW,vN,vA;in float vT;
#include <gout>
void main(){vec3 n=normalize(vN);if(!gl_FrontFacing)n=-n;n.y=abs(n.y);G(vA*mix(1.,.68,WET),mix(.55,1.,vT),normalize(vec3(0,1,0)+n*.55),mix(.8,.42,WET*.8),0.,.35,.4,0.,VSTAT);}`;
