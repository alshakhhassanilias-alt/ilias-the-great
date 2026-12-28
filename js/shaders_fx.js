// Sky, lighting and post-processing shaders.
import { chunks } from './gl.js';
export const fsVS = `out vec2 uv;void main(){vec2 p=vec2(float((gl_VertexID<<1)&2),float(gl_VertexID&2));uv=p;gl_Position=vec4(p*2.-1.,0,1);}`;
chunks.atmo = `
const float RG=6360.,RT=6460.;const vec3 bR=vec3(5.802,13.558,33.1)*1e-3;const float bMs=3.996e-3,bMa=4.4e-3;const vec3 bO=vec3(.650,1.881,.085)*1e-3;
void med(float h,out vec3 ray,out float mie,out vec3 ext){float r=exp(-h/8.),m=exp(-h/1.2)*uMie;ray=bR*r;mie=bMs*m;ext=ray+(bMs+bMa)*m+bO*max(0.,1.-abs(h-25.)/15.);}
float raySph(vec3 o,vec3 d,float R){float b=dot(o,d),c=dot(o,o)-R*R,q=b*b-c;if(q<0.)return -1.;q=sqrt(q);float a=-b-q;return a>0.?a:(-b+q>0.?-b+q:-1.);}
vec2 trUV(float r,float mu){float x=(mu+.2)/1.2;return vec2(sat01(x),sat01(sqrt(max(r-RG,0.)/(RT-RG))));}
`;
const s01 = 'float sat01(float x){return clamp(x,0.,1.);}\n';
export const trFS = `${s01}uniform float uMie;in vec2 uv;out vec4 o;
#include <atmo>
void main(){float mu=uv.x*1.2-.2,r=RG+uv.y*uv.y*(RT-RG)+.001;vec3 p=vec3(0,r,0),d=vec3(sqrt(max(0.,1.-mu*mu)),mu,0);float L=raySph(p,d,RT);vec3 od=vec3(0);for(int i=0;i<40;i++){float t=(float(i)+.5)/40.*L;vec3 a,e;float m;med(length(p+d*t)-RG,a,m,e);od+=e;}o=vec4(exp(-od*L/40.),1);}`;
export const msFS = `${s01}uniform float uMie;uniform sampler2D trT;in vec2 uv;out vec4 o;
#include <atmo>
void main(){float mu=uv.x*2.-1.;float r=RG+max(uv.y,.002)*(RT-RG);vec3 p=vec3(0,r,0),sd=vec3(sqrt(max(0.,1.-mu*mu)),mu,0);vec3 L2=vec3(0),f=vec3(0);
 for(int i=0;i<8;i++)for(int j=0;j<8;j++){float th=6.2831853*(float(i)+.5)/8.,c=1.-2.*(float(j)+.5)/8.,s=sqrt(1.-c*c);vec3 d=vec3(cos(th)*s,c,sin(th)*s);float g=raySph(p,d,RG),L=g>0.?g:raySph(p,d,RT);vec3 T=vec3(1),l=vec3(0),ff=vec3(0);float dt=L/20.;
  for(int k=0;k<20;k++){vec3 q=p+d*(float(k)+.3)*dt;float rr=length(q);vec3 a,e;float m;med(rr-RG,a,m,e);vec3 tr=exp(-e*dt),sc=a+m;vec3 up=q/rr;float ms=dot(up,sd);vec3 S=texture(trT,trUV(rr,ms)).rgb*(raySph(q,sd,RG)>0.?0.:1.);vec3 it=(1.-tr)/max(e,1e-6);l+=T*it*sc*S/(4.*3.14159);ff+=T*it*sc;T*=tr;}
  if(g>0.){vec3 up=normalize(p+d*g);l+=T*.2*max(dot(up,sd),0.)*texture(trT,trUV(RG,dot(up,sd))).rgb/3.14159;}L2+=l/64.;f+=ff/64.;}
 o=vec4(L2/(1.-f),1);}`;
chunks.skymap = `vec2 skyUV(vec3 d){float v=asin(clamp(d.y,-1.,1.))/1.5707963;v=.5+.5*sign(v)*sqrt(abs(v));return vec2(atan(d.z,d.x)*.15915494+.5,v);}`;
export const svFS = `${s01}uniform float uMie,uH;uniform sampler2D trT,msT;uniform vec3 uSun,uMoon,uSunI,uMoonI,uGlow;in vec2 uv;out vec4 o;
#include <atmo>
void main(){float v=uv.y*2.-1.;v=sign(v)*v*v*1.5707963;float a=(uv.x-.5)*6.2831853;vec3 d=vec3(cos(a)*cos(v),sin(v),sin(a)*cos(v));vec3 p=vec3(0,RG+uH,0);float g=raySph(p,d,RG),L=g>0.?g:raySph(p,d,RT);
 vec3 T=vec3(1),c=vec3(0);float cs=dot(d,uSun),cm=dot(d,uMoon);
 #define HG(c) (.0795775*(1.-.64)/pow(1.64-1.6*c,1.5))
 float t=0.;for(int i=0;i<32;i++){float t1=L*pow((float(i)+1.)/32.,2.),dt=t1-t;vec3 q=p+d*(t+dt*.4);t=t1;float r=length(q);vec3 up=q/r,ry,e;float m;med(r-RG,ry,m,e);vec3 tr=exp(-e*dt),it=(1.-tr)/max(e,1e-6);
  for(int k=0;k<2;k++){vec3 s=k==0?uSun:uMoon,I=k==0?uSunI:uMoonI;float mu=dot(up,s),ca=k==0?cs:cm;vec3 S=texture(trT,trUV(r,mu)).rgb*(raySph(q,s,RG)>0.?0.:1.);vec3 ms=texture(msT,vec2(mu*.5+.5,(r-RG)/(RT-RG))).rgb;c+=T*it*I*(S*(ry*.0596831*(1.+ca*ca)+m*HG(ca))+ms*(ry+m));}T*=tr;}
 c+=uGlow*(exp(-max(d.y,0.)*5.)+.12);o=vec4(c,1);}`;
// tileable 3D noise for clouds
export const n3FS = `uniform float uZ;in vec2 uv;out vec4 o;
vec3 h3(vec3 p,float n){p=mod(p,n);p=vec3(dot(p,vec3(127.1,311.7,74.7)),dot(p,vec3(269.5,183.3,246.1)),dot(p,vec3(113.5,271.9,124.6)));return fract(sin(p)*43758.5453);}
float wor(vec3 p,float n){p*=n;vec3 i=floor(p),f=fract(p);float d=9.;for(int x=-1;x<2;x++)for(int y=-1;y<2;y++)for(int z=-1;z<2;z++){vec3 g=vec3(x,y,z);vec3 r=g+h3(i+g,n)-f;d=min(d,dot(r,r));}return 1.-sqrt(d);}
float per(vec3 p,float n){p*=n;vec3 i=floor(p),f=fract(p),u=f*f*(3.-2.*f);
#define D(a) dot(h3(i+a,n)*2.-1.,f-a)
return mix(mix(mix(D(vec3(0)),D(vec3(1,0,0)),u.x),mix(D(vec3(0,1,0)),D(vec3(1,1,0)),u.x),u.y),mix(mix(D(vec3(0,0,1)),D(vec3(1,0,1)),u.x),mix(D(vec3(0,1,1)),D(vec3(1,1,1)),u.x),u.y),u.z);}
void main(){vec3 p=vec3(uv,uZ);float pf=per(p,4.)*.55+per(p,8.)*.28+per(p,16.)*.14;pf=pf*.8+.5;float w=wor(p,4.)*.625+wor(p,8.)*.25+wor(p,16.)*.125;float b=clamp((pf-(w-1.)*.6)/(1.+.6),0.,1.);b=clamp((pf+w*.55)*.72,0.,1.);float e=wor(p,5.)*.5+wor(p,11.)*.33+wor(p,23.)*.17;o=vec4(b,e,w,1);}`;
chunks.cloudcov = `float cSm(sampler2D n,vec2 q,float l){float s=float(textureSize(n,0).x)/exp2(l);vec2 u=q*s+.5,i=floor(u),f=u-i;u=i+f*f*(3.-2.*f);return textureLod(n,(u-.5)/s,l).r;}
float cloudCov(vec2 km,sampler2D n){vec2 q=km*.021+uWindK;float a=cSm(n,q,2.)*.6+cSm(n,mat2(.8,.6,-.6,.8)*q*2.7+.3,2.)*.28+cSm(n,mat2(.45,-.893,.893,.45)*q*6.3+.7,2.)*.12;return smoothstep(1.-uCover,1.-uCover+.32,a+.06);}`;
export const cldFS = `uniform sampler3D n3;uniform sampler2D noiseT,trT,prevT;uniform float uMix,uJ;uniform float uCover,uDens,uTime,uMie;uniform vec2 uWindK;uniform vec3 uSun,uSunC,uAmb,uAmbL;uniform vec4 uTile;in vec2 uv;out vec4 o;
#include <cloudcov>
const float B=1.5,H=2.1,R=6360.;
float dens(vec3 p,float h,bool det){float c=cloudCov(p.xz,noiseT);if(c<.01)return 0.;float prof=smoothstep(0.,.14,h)*smoothstep(1.,.35+.3*c,h);vec3 q=vec3(p.x,p.y,p.z)*.19+vec3(uWindK*7.,0.).xzy;float b=texture(n3,q).r;float d=clamp((b*prof-(1.-c)*.72)/max(.08,1.-(1.-c)*.72)*1.4,0.,1.);d*=c;if(det&&d>0.){float e=texture(n3,q*1.83+uTime*.0006).g;d=max(0.,d-e*.36*(1.-d));}return d*uDens;}
float inter(vec3 d,float h){float b=(R)*d.y;return -b+sqrt(b*b+2.*R*h+h*h);}
void main(){vec2 q=uv*2.-1.;float r2=dot(q,q);if(r2>1.12){o=vec4(0,0,0,1);return;}float y=(1.-r2)/(1.+r2);vec3 d=normalize(vec3(q.x*(1.+y),max(y,.004),q.y*(1.+y)));
 float t0=inter(d,B),t1=min(inter(d,B+H),t0+22.);int N=44;float dt=(t1-t0)/float(N);float j=fract(uJ+52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))));vec3 L=vec3(0);float T=1.;float cs=dot(d,uSun);
 float ph=mix(.0795775*(1.-.6724)/pow(1.6724-1.64*cs,1.5),.0795775*(1.-.09)/pow(1.09+.6*cs,1.5),.45)*2.2+.04;float tw=0.,ts=0.;
 for(int i=0;i<N&&T>.01;i++){float t=t0+(float(i)+j)*dt;vec3 p=d*t;float alt=p.y+dot(p.xz,p.xz)/(2.*R);float h=(alt-B)/H;if(h<0.||h>1.)continue;float dn=dens(vec3(p.x,alt,p.z),h,true);if(dn>.001){float od=0.;float s=.09;vec3 pl=vec3(p.x,alt,p.z);for(int k=0;k<6;k++){pl+=uSun*s;od+=dens(pl,(pl.y-B)/H,k<2)*s;s*=1.6;}
   float be=exp(-od*26.)+.32*exp(-od*7.)+.12*exp(-od*2.);float pw=1.-exp(-dn*9.);vec3 S=uSunC*be*mix(1.,pw,.45)*ph*3.+mix(uAmbL,uAmb,smoothstep(0.,.9,h))*(.55+.45*h);float e=dn*22.;float tr=exp(-e*dt);L+=T*S*(1.-tr);tw+=T*(1.-tr);ts+=T*(1.-tr)*t;T*=tr;}}
 float dist=tw>0.?ts/tw:0.;float ae=exp(-dist*.028*(1.+uMie*.25));o=vec4(L*ae,mix(1.,T,ae));if(uMix<1.)o=mix(texture(prevT,uv),o,uMix);}`;
chunks.skycol = `
#include <skymap>
uniform sampler2D skyT,cldT;uniform vec3 uMoonDir;
vec4 cloudAt(vec3 d){vec2 q=d.xz/(1.+max(d.y,0.))*.5+.5,t=.8/vec2(textureSize(cldT,0));vec4 a=vec4(0);for(int i=0;i<4;i++)a+=textureLod(cldT,q+t*vec2(i&1,i>>1)*2.-t,0.);return a*.25;}
float seas(vec2 p){float v=0.,k=.5;for(int o=0;o<4;o++){vec2 i=floor(p),f=p-i;f=f*f*(3.-2.*f);v+=k*mix(mix(hash12(i),hash12(i+vec2(1,0)),f.x),mix(hash12(i+vec2(0,1)),hash12(i+1.),f.x),f.y);k*=.55;p=p*2.03+7.1;}return v;}
vec3 stars(vec3 d){if(NIGHT<.05||d.y<0.)return vec3(0);vec3 a=abs(d);vec2 q=a.y>a.x&&a.y>a.z?d.xz/a.y:a.x>a.z?d.yz/a.x+5.:d.xy/a.z+9.;q*=90.;vec2 c=floor(q);vec2 h=hash22(c);float m=hash12(c+7.);float s=smoothstep(.09,.0,length(fract(q)-.15-.7*h))*pow(m,22.)*7.;return mix(vec3(.7,.8,1.),vec3(1.,.85,.7),h.x)*s*NIGHT*smoothstep(0.,.35,d.y)*(.7+.3*sin(TIME*3.+m*60.));}
vec3 skyBase(vec3 d){vec3 c=textureLod(skyT,skyUV(d),0.).rgb;float k=(1.-NIGHT)*smoothstep(.05,.7,d.y);return mix(c,vec3(lum(c))*vec3(.9,1.,1.12),k*.2)*(1.+.55*k);}
vec3 skyFull(vec3 d,bool disc){vec3 c=skyBase(d);if(disc){float s=dot(d,sunD.xyz);c+=sunD.w*sunC.rgb*(smoothstep(.99994,.99997,s)*380.+pow(max(s,0.),1800.)*3.);float m=dot(d,uMoonDir);if(m>.9996){vec3 X=normalize(cross(uMoonDir,vec3(0,1,0))),Y=cross(X,uMoonDir);vec2 q=vec2(dot(d,X),dot(d,Y))/.0262;float r=dot(q,q);if(r<1.){vec3 n=vec3(q,sqrt(1.-r));float p=smoothstep(-.12,.35,dot(n,normalize(vec3(.55,.2,.7))));c+=vec3(1.,.96,.88)*p*(.55+.5*seas(q*3.+4.))*mix(.6,1.6,NIGHT);}}c+=vec3(.5,.6,.8)*pow(max(m,0.),900.)*.06*NIGHT;c+=stars(d)*.12;}
 if(d.y>-.02){vec4 k=cloudAt(d);float f=smoothstep(-.02,.045,d.y);c=mix(c,c*k.a+k.rgb,f);}
 if(moonC.b>.001&&d.y>-.05){float a=atan(d.z,d.x)-moonC.w;a=mod(a+3.1416,6.2832)-3.1416;float y=d.y,p=(seas(vec2(y*9.,moonC.w*7.))-.5)*.5+(seas(vec2(y*70.,moonC.w*3.))-.5)*.06,q=abs(a-p);c+=moonC.rgb*(.1+.7*exp(-abs(a)*1.6)*exp(-max(y,0.)*2.)+smoothstep(0.,.01,y)*smoothstep(.62,.4,y)*(9.*exp(-q*700.)+.5*exp(-q*50.)));}return c;}
`;
chunks.gbuf = `uniform sampler2D g0,g1,g2,dT;
vec3 octD(vec2 e){e=e*2.-1.;vec3 n=vec3(e.x,1.-abs(e.x)-abs(e.y),e.y);if(n.y<0.)n.xz=(1.-abs(n.zx))*vec2(n.x>=0.?1.:-1.,n.z>=0.?1.:-1.);return normalize(n);}
vec2 up24(vec3 c){uvec3 b=uvec3(c*255.+.5);return vec2(float((b.x<<4)|(b.y>>4)),float(((b.y&15u)<<8)|b.z))/4095.;}
vec3 wpos(vec2 u,float d){vec4 p=iVP*vec4(u*2.-1.,d*2.-1.,1);return p.xyz/p.w;}
float linz(float d){return 2.*misc.y*misc.z/(misc.z+misc.y-(d*2.-1.)*(misc.z-misc.y));}`;
chunks.shadow = `uniform sampler2DArrayShadow shT;
// smooth fixed kernels (tent filters built from hardware bilinear taps): no per-pixel noise, so nothing crawls when the camera moves
float sh3(vec2 c,float i,float z){vec2 q=c*SHR,b=floor(q+.5),f=q+.5-b;b-=.5;vec2 w0=3.-2.*f,w1=1.+2.*f,a=b+(2.-f)/w0-1.,d=b+f/w1+1.;return (w0.x*w0.y*texture(shT,vec4(a/SHR,i,z))+w1.x*w0.y*texture(shT,vec4(vec2(d.x,a.y)/SHR,i,z))+w0.x*w1.y*texture(shT,vec4(vec2(a.x,d.y)/SHR,i,z))+w1.x*w1.y*texture(shT,vec4(d/SHR,i,z)))/16.;}
float sh5(vec2 c,float i,float z){vec2 q=c*SHR,b=floor(q+.5),f=q+.5-b;b-=.5;vec2 W[3]=vec2[3](4.-3.*f,vec2(7),1.+3.*f),O[3]=vec2[3](b+(3.-2.*f)/W[0]-2.,b+(3.+f)/7.,b+f/W[2]+2.);float v=0.;for(int y=0;y<3;y++)for(int x=0;x<3;x++)v+=W[x].x*W[y].y*texture(shT,vec4(vec2(O[x].x,O[y].y)/SHR,i,z));return v/144.;}
float shadowAt(vec3 p,vec3 n,float nl,int taps){for(int i=0;i<4;i++){float tx=csR[i];vec3 q=p+n*tx*(1.2+2.2*(1.-nl))+sunD.xyz*tx*.8;vec4 s=CS[i]*vec4(q,1);vec3 c=s.xyz*.5+.5;vec2 e=abs(c.xy-.5);if(max(e.x,e.y)<.49&&c.z<1.)return taps>4&&i<2?sh5(c.xy,float(i),c.z-.00012):sh3(c.xy,float(i),c.z-.00012);}return 1.;}`;
// downsample linear depth
export const hzFS = `
#include <frame>
uniform sampler2D dT;out vec4 o;float linz(float d){return 2.*misc.y*misc.z/(misc.z+misc.y-(d*2.-1.)*(misc.z-misc.y));}
void main(){ivec2 p=ivec2(gl_FragCoord.xy)*2;ivec2 m=textureSize(dT,0)-1;float a=texelFetch(dT,min(p,m),0).r,b=texelFetch(dT,min(p+ivec2(1,1),m),0).r;bool k=((int(gl_FragCoord.x)+int(gl_FragCoord.y))&1)==0;o=vec4(linz(k?min(a,b):max(a,b)));}`;
export const aoFS = `
#include <frame>
#include <gbuf>
uniform sampler2D hzT;in vec2 uv;out vec4 o;
vec3 vp(vec2 u){float z=textureLod(hzT,u,0.).r;return vec3((u*2.-1.)*vec2(1./P[0][0],1./P[1][1])*z,-z);}
void main(){float z=textureLod(hzT,uv,0.).r;if(z>600.){o=vec4(1);return;}vec3 c=vp(uv),n=mat3(V)*octD(up24(textureLod(g1,uv,0.).rgb));vec3 vd=normalize(-c);c+=n*z*.002;float r=min(.34*P[1][1]*1.7/z,.22);float rn=ign(gl_FragCoord.xy+5.588238*mod(misc.x,8.)),rn2=fract(rn*7.31+misc.x*.618);float s=0.;float rad=1.7;
 for(int i=0;i<3;i++){float a=(float(i)+rn)*1.0471976;vec2 d=vec2(cos(a),sin(a));d.x*=res.y/res.x;vec2 hz=vec2(-1.);vec3 sd=vec3(cos(a),sin(a),0);vec3 ax=cross(sd,vd);vec3 pn=n-ax*dot(n,ax)/max(dot(ax,ax),1e-5);float pl=length(pn);float gm=sign(dot(pn,sd-vd*dot(sd,vd)))*acos(clamp(dot(pn,vd)/max(pl,1e-5),-1.,1.));
  for(int e=0;e<2;e++){float sg=e==0?-1.:1.;for(int k=1;k<=4;k++){float t=(float(k)-rn2*.9)/4.;t*=t;vec2 u=uv+d*sg*r*t;if(u.x<0.||u.y<0.||u.x>1.||u.y>1.)break;vec3 q=vp(u)-c;float l=length(q);float w=clamp(1.-l/rad,0.,1.);float h=dot(q/l,vd);h=mix(-1.,h,w);if(e==0)hz.x=max(hz.x,h);else hz.y=max(hz.y,h);}}
  float h1=-acos(hz.x),h2=acos(hz.y);h1=gm+max(h1-gm,-1.5707963);h2=gm+min(h2-gm,1.5707963);s+=pl*.25*((-cos(2.*h1-gm)+cos(gm)+2.*h1*sin(gm))+(-cos(2.*h2-gm)+cos(gm)+2.*h2*sin(gm)));}
 o=vec4(clamp(s/3.,0.,1.));}`;
export const aobFS = `uniform sampler2D tT,hzT;in vec2 uv;out vec4 o;void main(){vec2 px=1./vec2(textureSize(tT,0));float z=textureLod(hzT,uv,0.).r;float s=0.,w=0.;for(int y=-2;y<=1;y++)for(int x=-2;x<=1;x++){vec2 u=uv+(vec2(x,y)+.5)*px;float q=textureLod(hzT,u,0.).r;float k=max(.0001,1.-abs(q-z)/(z*.03+.05));s+=textureLod(tT,u,0.).r*k;w+=k;}o=vec4(s/w);}`;
export const ssrFS = `
#include <frame>
#include <gbuf>
uniform sampler2D hzT,hisT;in vec2 uv;out vec4 o;
void main(){float d=textureLod(dT,uv,0.).r;vec4 q=textureLod(g1,uv,0.);o=vec4(0);if(d>=1.||q.a>.42)return;vec3 wp=wpos(uv,d);float z0=linz(d);if(z0>900.)return;vec3 N=octD(up24(q.rgb)),Vv=normalize(wp-cam.xyz);float r1=ign(gl_FragCoord.xy+5.588238*mod(misc.x,64.)),r2=fract(r1*13.7+.31);
 float a=q.a*q.a;vec3 R=reflect(Vv,N);vec3 T=normalize(cross(abs(R.y)<.9?vec3(0,1,0):vec3(1,0,0),R)),B=cross(R,T);float ph=r1*6.283,rr=a*sqrt(r2)*.9;R=normalize(R+(T*cos(ph)+B*sin(ph))*rr);if(dot(R,N)<.02)R=normalize(R+N*.1);
 vec3 p0=wp+N*(.02+z0*.0015);float L=min(90.,8.+z0*2.5);vec4 a0=uVP*vec4(p0,1),a1=uVP*vec4(p0+R*L,1);if(a1.w<misc.y){float t=(a0.w-misc.y*1.2)/(a0.w-a1.w);a1=mix(a0,a1,t);}
 vec3 s0=vec3(a0.xy/a0.w*.5+.5,1./a0.w),s1=vec3(a1.xy/a1.w*.5+.5,1./a1.w);vec2 dl=(s1.xy-s0.xy)*res.xy;float ln=max(abs(dl.x),abs(dl.y));if(ln<1.)return;
 float mt=1.;for(int k=0;k<2;k++){float e=k==0?s1.x-s0.x:s1.y-s0.y,b=k==0?s0.x:s0.y;if(e>0.)mt=min(mt,(1.-b)/e);else if(e<0.)mt=min(mt,-b/e);}
 float pt=0.,hit=-1.;float n=float(SSRN);for(int i=1;i<=SSRN;i++){float t=(float(i)-r1)/n;t=mt*t*t*(1.6-.6*t);vec3 s=mix(s0,s1,t);float rz=1./s.z;float sz=textureLod(hzT,s.xy,0.).r;float th=.25+rz*.035+abs(rz-1./mix(s0,s1,pt).z)*1.2;if(rz>sz+.02&&rz-sz<th){float lo=pt,hi=t;for(int k=0;k<5;k++){float m=(lo+hi)*.5;vec3 g=mix(s0,s1,m);if(1./g.z>textureLod(hzT,g.xy,0.).r)hi=m;else lo=m;}hit=hi;break;}pt=t;}
 if(hit<0.)return;vec3 h=mix(s0,s1,hit);float hd=textureLod(dT,h.xy,0.).r;if(hd>=1.)return;vec3 hw=wpos(h.xy,hd);vec4 pc=pVP*vec4(hw,1);vec2 pu=pc.xy/pc.w*.5+.5;if(pu.x<0.||pu.y<0.||pu.x>1.||pu.y>1.)return;vec2 e=smoothstep(vec2(0),vec2(.07),h.xy)*smoothstep(vec2(0),vec2(.07),1.-h.xy);vec3 c=min(textureLod(hisT,pu,0.).rgb,vec3(60.));if(any(isnan(c)))return;o=vec4(c,e.x*e.y*smoothstep(.42,.25,q.a));}`;
export const volFS = `
#include <frame>
#include <gbuf>
#include <shadow>
uniform sampler2D hzT;in vec2 uv;out vec4 o;void main(){float z=min(textureLod(hzT,uv,0.).r,260.);vec3 f=wpos(uv,.9999);vec3 d=normalize(f-cam.xyz);float L=z/max(.2,dot(d,-vec3(V[0][2],V[1][2],V[2][2])));L=min(L,300.);float j=ign(gl_FragCoord.xy+5.588238*mod(misc.x,64.));float s=0.,w=0.;for(int i=0;i<14;i++){float t=(float(i)+j)/14.;t*=t;vec3 p=cam.xyz+d*L*t;float k=t+.05;float v=1.;for(int c=0;c<4;c++){vec4 q=CS[c]*vec4(p,1);vec3 e=q.xyz*.5+.5;vec2 b=abs(e.xy-.5);if(max(b.x,b.y)<.49&&e.z<1.){v=texture(shT,vec4(e.xy,float(c),e.z-.0002));break;}}s+=v*k;w+=k;}o=vec4(s/w,0,0,1);}`;
chunks.brdf = `
float D_(float nh,float a){float q=(nh*a-nh)*nh+1.;return a/(PI*q*q);}
float V_(float nv,float nl,float a){float l=nv*sqrt(nl*nl*(1.-a)+a),v=nl*sqrt(nv*nv*(1.-a)+a);return .5/(l+v+1e-5);}
vec3 spec(vec3 N,vec3 V,vec3 L,float r,vec3 f0,float nv,float nl){vec3 H=normalize(V+L);float a=max(r*r,.0016),nh=sat(dot(N,H)),lh=sat(dot(L,H));float a2=a*a;return f0*0.+(f0+(1.-f0)*pow(1.-lh,5.))*D_(nh,a2)*V_(nv,nl,a2)*nl;}
vec3 envB(vec3 f0,float r,float nv){vec4 c=r*vec4(-1,-.0275,-.572,.022)+vec4(1,.0425,1.04,-.04);float a=min(c.x*c.x,exp2(-9.28*nv))*c.x+c.y;vec2 k=vec2(-1.04,1.04)*a+c.zw;return f0*k.x+k.y;}`;
chunks.lamps = `uniform usampler2D lgT;uniform sampler2D liT,lmT;uniform vec4 lgO;uniform float lgS; // lgO: origin x,z, cell, n
vec3 lampAmb(vec3 p){vec2 u=(p.xz+vec2(2900.,3300.))/6400.;return textureLod(lmT,u,0.).rgb;}`;
export const litFS = `
#include <frame>
#include <gbuf>
#include <shadow>
#include <brdf>
#include <lamps>
#include <skycol>
uniform samplerCube env;uniform sampler2D aoT,ssT,vlT;uniform float uCover;uniform vec2 uWindK;uniform sampler2D noiseT;in vec2 uv;out vec4 o;
#include <cloudcov>
uniform vec4 rmA,rmB,rmC,rmL; // the open room: door point and wall axis | u0,u1,depth,on | floor,height,windows | light
bool inRoom(vec3 p,out float v){vec2 q=p.xz-rmA.xy;v=dot(q,vec2(rmA.w,-rmA.z));float u=dot(q,rmA.zw);return rmB.w>0.&&v>.02&&v<rmB.z+.06&&u>rmB.x-.06&&u<rmB.y+.06&&p.y>rmC.x-.1&&p.y<rmC.x+rmC.y+.1;}
// past the edge of the map the city goes on: districts and woods in the haze, lit windows and lamps at night
vec3 beyond(vec3 rd){float t=min((cam.y-122.)/-rd.y,60000.),px=t*.0016/max(-rd.y,.02);vec2 p=cam.xz+rd.xz*t;
 float wood=smoothstep(.44,.56,mix(.47,seas(p/1900.),1./(1.+px/2600.))),blk=mix(.5,seas(p/310.+9.),1./(1.+px/330.)),row=mix(.5,hash12(floor(p/74.)),1./(1.+px*px/9e3));
 vec3 alb=mix(mix(vec3(.13,.13,.125),vec3(.34,.325,.3),blk*.6+row*.4),vec3(.045,.066,.03),wood*.9);
 vec3 c=alb*(sunC.rgb*sunD.w*max(sunD.y,.04)*.32+skyBase(vec3(0,1,0))*.9+fogC.rgb*.6);c+=vec3(1.,.62,.3)*LAMPS*(1.-wood)*(.012+.07*pow(row,6.));
 float hb=max(fog.y,1e-4),dy=min(rd.y,-1e-4),fa=fog.x*exp(-(cam.y-120.)*hb),od=fa*(1.-exp(-dy*hb*t))/(dy*hb);vec3 fc=skyBase(normalize(vec3(rd.x,.055,rd.z)))*.93+fogC.rgb;return mix(fc,c,exp(-od-t*2.6e-5));}
void main(){ivec2 P=ivec2(gl_FragCoord.xy),E=ivec2(res.xy)-1;float d=texelFetch(dT,P,0).r;
 vec3 wp=wpos(uv,d),V0=wp-cam.xyz;float dist=length(V0);vec3 rd=V0/dist;
 if(d>=1.){vec3 far=wpos(uv,.9999);rd=normalize(far-cam.xyz);if(rd.y<-.0004&&cam.y>124.){o=vec4(beyond(rd),1);return;}vec3 c=skyFull(rd,true);float f=1.-exp(-fog.x*9000.*exp(-max(rd.y,0.)*22.));c=mix(c,skyBase(normalize(vec3(rd.x,.06,rd.z)))*.95+fogC.rgb,f*fog.z);o=vec4(c,1);return;}
 vec4 a0=texelFetch(g0,P,0),a1=texelFetch(g1,P,0),a2=texelFetch(g2,P,0);vec3 alb=a0.rgb*a0.rgb,N=octD(up24(a1.rgb)),Vv=-rd;float r=a1.a,m=a2.r,s=a2.g*4.,t=a2.b,e=a2.a*a2.a*64.;
 float ao=a0.a,sao=1.;{vec2 px=1./vec2(textureSize(aoT,0));sao=textureLod(aoT,uv,0.).r;}ao=min(ao,1.)*sao;float nv=max(dot(N,Vv),.02);vec3 f0=mix(vec3(min(.04*s,.3)),alb,m),dif=alb*(1.-m);float rnd=ign(gl_FragCoord.xy+5.588238*mod(misc.x,64.));
 vec3 c=alb*e;
 float rv;bool rm=inRoom(wp,rv);
 // key light: sun by day, moon by night
 float nl=dot(N,sunD.xyz),nls=sat(nl);float sh=0.;if(!rm&&(nl>-.3||t>0.)){sh=shadowAt(wp,N,nls,SHTAPS);
  #ifdef CONTACT
  if(sh>0.&&dist<70.&&nl>0.){vec3 q=wp+N*(.01+dist*.0012);float st=.035+dist*.0045;for(int i=0;i<7;i++){vec3 k=q+sunD.xyz*st*(float(i)+rnd);vec4 h=uVP*vec4(k,1);vec2 u=h.xy/h.w*.5+.5;float z=linz(textureLod(dT,u,0.).r);if(h.w>z+.012&&h.w-z<st*2.5+.05){sh*=.15;break;}}}
  #endif
  if(sunD.w>0.)sh*=1.-.86*cloudCov((wp.xz+sunD.xz/max(sunD.y,.1)*(1700.-wp.y))*.001,noiseT)*min(1.,uCover*1.3);}
 vec3 sc=sunC.rgb*sh;float wr=t>0.&&t<.99?t:0.;c+=sc*(dif/PI*(nls*(1.-.3*wr)+wr*.4*mix(vec3(1),vec3(1.05,1.,.45),sat(wr*2.))*(sat(-nl)*.8+pow(sat(dot(-Vv,sunD.xyz)),6.)*.7*sat(-nl*3.+.4)+.1)));if(nl>0.)c+=sc*spec(N,Vv,sunD.xyz,max(r,.05),f0,nv,nls);
 // ambient from the live reflection probe
 vec3 irr=textureLod(env,N,5.).rgb*.55+textureLod(env,normalize(N+vec3(0,.6,0)),6.).rgb*.45;vec3 mb=max(vec3(ao),((ao*2.0404*alb-.3324)*ao+(-4.7951*alb+.6417))*ao*ao+(2.7552*alb+.6903)*ao);irr=mix(vec3(lum(irr)),irr,mix(.42,.22,sat(N.y)))*vec3(1.56,1.47,1.35)*mix(1.,1.22,sat(N.y));{float bn=sat(.62-N.y*.62);irr+=sunC.rgb*max(sunD.y,0.)*(1.-.86*min(1.,uCover*uCover*1.1))*bn*vec3(.034,.0305,.0255);}irr=mix(irr,irr*2.2+vec3(.032,.031,.036),NIGHT)+moonC.rgb*(.3+.7*sat(N.y));
 vec3 inn=vec3(0);if(rm){vec3 od=vec3(-rmA.w,0.,rmA.z);inn=rmL.rgb*(N.y<-.5?1.25:.9+.2*N.y);irr=inn+irr*rmC.z*.5*exp(-max(rv-.3,0.)*.3)*(.25+.75*sat(dot(N,od)*.6+.4));}
 c+=dif*irr*mb;
 vec3 R=reflect(rd,N);vec3 eb=envB(f0,r,nv);float so=sat(pow(nv+ao,exp2(-16.*r-1.))-1.+ao);vec3 rf=textureLod(env,R,sqrt(r)*6.2-.4).rgb;if(rm)rf=inn*(.75+.35*R.y)+rf*rmC.z*.22*sat(dot(R,vec3(-rmA.w,0.,rmA.z)));
 #ifdef SSR
 vec4 sr=textureLod(ssT,uv,0.);{vec2 px=1./vec2(textureSize(ssT,0));float k=smoothstep(.02,.2,r);vec4 q=vec4(0);for(int i=0;i<4;i++)q+=textureLod(ssT,uv+px*(1.+2.*k)*(vec2(i&1,i>>1)*2.-1.),0.);sr=mix(sr,sr*.2+q*.2,.35+.65*k);}rf=mix(rf,sr.rgb/max(sr.a,1e-3),sr.a);
 #endif
 c+=rf*eb*mix(so,1.,.25);
 // street lamps, headlights, muzzle flashes: world-space light grid
 vec2 g=(wp.xz-lgO.xy)/lgO.z;if(g.x>=0.&&g.y>=0.&&g.x<lgO.w&&g.y<lgO.w){ivec2 gc=ivec2(g)*ivec2(3,1);for(int i=0;i<3;i++){uvec4 id=texelFetch(lgT,gc+ivec2(i,0),0);for(int k=0;k<4;k++){uint q=id[k];if(q==0u){i=9;break;}int li=int(q)-1;vec4 p0=texelFetch(liT,ivec2(li%256*3,li/256),0),p1=texelFetch(liT,ivec2(li%256*3+1,li/256),0),p2=texelFetch(liT,ivec2(li%256*3+2,li/256),0);
   if(p0.w<0.!=rm&&(rm?float(q)<=lgS:true))continue;vec3 l=p0.xyz-wp;float d2=dot(l,l);if(d2>p0.w*p0.w)continue;float dl=sqrt(d2);l/=dl;float at=sq(sat(1.-sq(d2/(p0.w*p0.w))))/(d2+.6);if(float(q)<=lgS)at*=LAMPS;float cn=dot(-l,p2.xyz);at*=smoothstep(p2.w,mix(p2.w,1.,p1.w),cn);float n2=dot(N,l);float dn=sat(n2)+wr*.4*sat(-n2);c+=p1.rgb*at*(dif/PI*dn+(n2>0.?spec(N,Vv,l,max(r,.12),f0,nv,n2):vec3(0)));}}}
 if(!rm){float far=smoothstep(380.,500.,max(abs(wp.x-cam.x),abs(wp.z-cam.z)));vec3 la=lampAmb(wp);float hh=wp.y-fogC.w;c+=la*LAMPS*dif*(far*.8*sat(N.y*.7+.45)+.22)*exp(-max(hh,0.)*.045);}
 // haze with volumetric sun shafts
 float hb=max(fog.y,1e-4),dy=rd.y;float fa=fog.x*exp(-(cam.y-120.)*hb);float od=abs(dy*hb*dist)>1e-3?fa*(1.-exp(-dy*hb*dist))/(dy*hb):fa*dist;float ft=exp(-od);vec3 fc=skyBase(normalize(vec3(rd.x,max(rd.y,0.)*.5+.05,rd.z)))*.9+fogC.rgb;float vs=1.;
 #ifdef VOL
 vs=textureLod(vlT,uv,0.).r;
 #endif
 float cs=dot(rd,sunD.xyz);float ph=.0795775*(1.-.5)/pow(1.5-1.414*cs,1.5);fc=fc*mix(.75,1.,vs)+sunC.rgb*ph*vs*.55*fog.w;fc+=lampAmb(cam.xyz)*LAMPS*.012;
 c=c*ft+fc*(1.-ft);
 o=vec4(max(c,vec3(0)),1);}`;
// cheap lighting for the reflection probe
export const penvFS = `
#include <frame>
#include <gbuf>
#include <shadow>
#include <lamps>
#include <skycol>
uniform samplerCube env;uniform mat4 uIV;uniform vec3 uO;in vec2 uv;out vec4 o;
void main(){float d=textureLod(dT,uv,0.).r;vec4 q=uIV*vec4(uv*2.-1.,d*2.-1.,1);vec3 wp=q.xyz/q.w;vec4 q2=uIV*vec4(uv*2.-1.,.9,1);vec3 rd=normalize(q2.xyz/q2.w-uO);if(d>=1.){o=vec4(min(skyFull(rd.y<0.?normalize(vec3(rd.x,.01,rd.z)):rd,false),vec3(40.)),1);return;}
 vec4 a0=textureLod(g0,uv,0.),a2=textureLod(g2,uv,0.);vec3 alb=a0.rgb*a0.rgb,N=octD(up24(textureLod(g1,uv,0.).rgb));float nl=sat(dot(N,sunD.xyz));vec3 c=alb*a2.a*a2.a*64.;c+=alb/PI*sunC.rgb*nl*shadowAt(wp,N,nl,2);c+=alb*textureLod(env,N,5.).rgb*1.05;c+=alb*lampAmb(wp)*LAMPS*sat(N.y*.7+.5)*1.1*exp(-max(wp.y-fogC.w,0.)*.05);
 float D=length(wp-uO);float ft=exp(-fog.x*D);c=mix(skyBase(normalize(vec3(rd.x,.05,rd.z)))+fogC.rgb,c,ft);o=vec4(min(c,vec3(40.)),1);}`;
export const taaFS = `
#include <frame>
uniform sampler2D cT,hT,vT,dT;uniform float uReset,uEx;in vec2 uv;out vec4 o;
vec3 yc(vec3 c){return vec3(dot(c,vec3(.25,.5,.25)),dot(c,vec3(.5,0,-.5)),dot(c,vec3(-.25,.5,-.25)));}vec3 cy(vec3 c){return vec3(c.x+c.y-c.z,c.x+c.z,c.x-c.y-c.z);}
vec3 tm(vec3 c){return c/(1.+max(c.r,max(c.g,c.b))*uEx);}vec3 it(vec3 c){return c/max(1.-max(c.r,max(c.g,c.b))*uEx,1e-3);}
vec3 hist(vec2 u){vec2 s=vec2(textureSize(hT,0)),p=u*s,c=floor(p-.5)+.5,f=p-c;vec2 w0=f*(-.5+f*(1.-.5*f)),w1=1.+f*f*(-2.5+1.5*f),w2=f*(.5+f*(2.-1.5*f)),w3=f*f*(-.5+.5*f),w12=w1+w2;vec2 t0=(c-1.)/s,t3=(c+2.)/s,t12=(c+w2/w12)/s;vec4 r=vec4(textureLod(hT,vec2(t12.x,t0.y),0.).rgb,1)*w12.x*w0.y+vec4(textureLod(hT,vec2(t0.x,t12.y),0.).rgb,1)*w0.x*w12.y+vec4(textureLod(hT,t12,0.).rgb,1)*w12.x*w12.y+vec4(textureLod(hT,vec2(t3.x,t12.y),0.).rgb,1)*w3.x*w12.y+vec4(textureLod(hT,vec2(t12.x,t3.y),0.).rgb,1)*w12.x*w3.y;return max(r.rgb/r.a,0.);}
uniform vec4 uO; // screen size, 1/size
void main(){ // rebuilds the picture at screen size from smaller, shifted ones; anything that moves leans on the current frame, so nothing trails
 ivec2 mx=ivec2(res.xy)-1;vec2 J=jit.xy*.5*res.xy,P=uv*res.xy;ivec2 p=clamp(ivec2(floor(P-J)),ivec2(0),mx),bp=p;float up=uO.x*res.z;
 float bd=texelFetch(dT,p,0).r;for(int i=0;i<4;i++){ivec2 q=clamp(p+ivec2((i&1)*2-1,(i>>1)*2-1),ivec2(0),mx);float d=texelFetch(dT,q,0).r;if(d<bd){bd=d;bp=q;}}
 vec3 m1=vec3(0),m2=m1,lo=vec3(1e5),hi=-lo,c=m1,so=m1;float ws=0.,ss=0.,cw=0.;float K=mix(1.1,2.2,sat((up-1.)*1.6));
 for(int y=-1;y<=1;y++)for(int x=-1;x<=1;x++){ivec2 q=clamp(p+ivec2(x,y),ivec2(0),mx);vec3 s=yc(tm(max(texelFetch(cT,q,0).rgb,0.)));vec2 d=vec2(q)+.5+J-P;float r=dot(d,d),w=exp(-r*K*1.6),v=exp(-r*1.1);
  m1+=s;m2+=s*s;lo=min(lo,s);hi=max(hi,s);c+=s*w;ws+=w;so+=s*v;ss+=v;if(x==0&&y==0)cw=exp(-r*up*up*.9);}
 c/=ws;vec3 soft=so/ss;vec2 v=texelFetch(vT,bp,0).xy;if(v.x>5.){vec2 bu=(vec2(bp)+.5)*res.zw;vec4 w=iVP*vec4(bu*2.-1.,bd*2.-1.,1);w/=w.w;vec4 a=uVP*w,b=pVP*w;v=(a.xy/a.w-b.xy/b.w)*.5;}
 vec2 h=uv-v;if(uReset>.5||h.x<0.||h.y<0.||h.x>1.||h.y>1.){o=vec4(it(cy(soft)),.25);return;}
 m1/=9.;vec3 sg=sqrt(max(m2/9.-m1*m1,0.));float mo=length(v*uO.xy),mv=sat(mo*.4),gm=mix(up>1.05?1.7:1.25,up>1.05?1.05:.85,mv);vec3 mn=max(m1-gm*sg,lo),mxx=min(m1+gm*sg,hi);vec3 H=yc(tm(hist(h)));vec3 ce=(mn+mxx)*.5,ex=(mxx-mn)*.5+1e-4,dv=H-ce;vec3 u=abs(dv/ex);float k=max(u.x,max(u.y,u.z));if(k>1.)H=ce+dv/k;
 // a sample that falls right on this screen pixel counts fully, one from between pixels only a little
 float un=max(mv,sat((k-1.)*1.5)),cf=up>1.05?mix(mix(.08,1.,cw*cw),.75,un):1.,N=min(textureLod(hT,h,0.).a,12.);c=mix(c,soft,un*sat((up-1.)*2.5)*.85);N=min(N,mix(11.,5.,mv))*(1.-.75*sat((k-1.)*.5)*mv);float al=cf/(N+cf);vec3 r=mix(H,mix(c,soft,sat((k-1.)*.6)*mv),min(al,.62));r=it(cy(r));if(any(isnan(r))||any(isinf(r)))r=it(cy(soft));o=vec4(min(max(r,0.),vec3(400.)),N+cf);}`;
export const mbFS = `
#include <frame>
uniform sampler2D cT,dT;uniform vec4 uDof;in vec2 uv;out vec4 o; // uDof focus dist, strength
float linz(float d){return 2.*misc.y*misc.z/(misc.z+misc.y-(d*2.-1.)*(misc.z-misc.y));}
void main(){float d=textureLod(dT,uv,0.).r;vec3 c=textureLod(cT,uv,0.).rgb;
 if(uDof.y>0.){float z=linz(d);float coc=clamp(abs(1./uDof.x-1./z)*uDof.y,0.,14.);vec3 s=c;float w=1.;for(int i=1;i<40;i++){float r=sqrt(float(i)/40.)*14.,a=float(i)*2.39996;vec2 u=uv+vec2(cos(a),sin(a))*r*res.zw*(res.y/1080.);float zz=linz(textureLod(dT,u,0.).r);float cc=clamp(abs(1./uDof.x-1./zz)*uDof.y,0.,14.);if(zz>z)cc=min(cc,coc*2.);float k=smoothstep(r-1.5,r+.5,cc);vec3 q=textureLod(cT,u,0.).rgb;k*=1.+lum(q)*.15;s+=q*k;w+=k;}c=s/w;o=vec4(c,1);return;}
 o=vec4(c,1);}`;
export const bdnFS = `uniform sampler2D tT;uniform float uFirst;in vec2 uv;out vec4 o;void main(){vec2 p=1./vec2(textureSize(tT,0));
#define S(x,y) textureLod(tT,uv+p*vec2(x,y),0.).rgb
if(uFirst>.5){vec3 r=vec3(0);float w=0.;for(int i=0;i<4;i++){vec3 q=S(float(i&1)*2.-1.,float(i>>1)*2.-1.);float k=1./(1.+max(q.r,max(q.g,q.b))*.05);r+=q*k;w+=k;}o=vec4(r/w,1);return;}
vec3 a=(S(-1.,-1.)+S(1.,-1.)+S(-1.,1.)+S(1.,1.))*.125,b=(S(-2.,-2.)+S(2.,-2.)+S(-2.,2.)+S(2.,2.))*.03125,c=(S(0.,-2.)+S(0.,2.)+S(-2.,0.)+S(2.,0.))*.0625+S(0.,0.)*.125;o=vec4(a+b+c,1);}`;
export const bupFS = `uniform sampler2D tT;uniform float uR;in vec2 uv;out vec4 o;void main(){vec2 p=uR/vec2(textureSize(tT,0));vec3 s=textureLod(tT,uv,0.).rgb*4.;s+=(S2(1.,0.)+S2(-1.,0.)+S2(0.,1.)+S2(0.,-1.))*2.+S2(1.,1.)+S2(-1.,1.)+S2(1.,-1.)+S2(-1.,-1.);o=vec4(s/16.,1);}`.replace('void main', '\n#define S2(x,y) textureLod(tT,uv+p*vec2(x,y),0.).rgb\nvoid main');
export const expFS = `uniform sampler2D tT,pT;uniform float uDt,uKey,uMin,uMax;in vec2 uv;out vec4 o;void main(){float s=0.,w=0.;for(int y=0;y<12;y++)for(int x=0;x<16;x++){vec2 u=(vec2(x,y)+.5)/vec2(16,12);float k=1.-.7*length(u-.5);vec3 c=textureLod(tT,u,0.).rgb;s+=log(max(dot(c,vec3(.2126,.7152,.0722)),1e-4))*k;w+=k;}float e=clamp(uKey/exp(s/w),uMin,uMax);float p=texelFetch(pT,ivec2(0),0).r;if(!(p>0.))p=e;o=vec4(mix(p,e,1.-exp(-uDt*(e<p?2.6:1.3))));}`;
export const finFS = `
#include <frame>
uniform sampler2D cT,bT,eT;uniform vec4 uG,uFx;uniform vec2 uOut;in vec2 uv;out vec4 o; // uG sat contrast warmth fade ; uFx bloom sharpen vignette grain
vec3 aces(vec3 c){const mat3 A=mat3(.59719,.076,.0284,.35458,.90834,.13383,.04823,.01566,.83777),B=mat3(1.60475,-.10208,-.00327,-.53108,1.10813,-.07276,-.07367,-.00605,1.07602);c=A*c;c=(c*(c+.0245786)-.000090537)/(c*(.983729*c+.4329510)+.238081);return clamp(B*c,0.,1.);}
vec3 g(vec2 u){return min(textureLod(cT,u,0.).rgb,vec3(200.));}
void main(){vec2 px=1./vec2(textureSize(cT,0)),q=uv-.5;vec3 c=g(uv);float ex=texelFetch(eT,ivec2(0),0).r*1.35;
 #define L(v) (1.-1./(1.+lum(v)*ex*1.6))
 float x0=L(c),n=L(g(uv+vec2(0,px.y))),s=L(g(uv-vec2(0,px.y))),e=L(g(uv+vec2(px.x,0))),w=L(g(uv-vec2(px.x,0)));float mn=min(x0,min(min(n,s),min(e,w))),mx=max(x0,max(max(n,s),max(e,w)));
 float wt=-sqrt(clamp(min(mn,1.-mx)/max(mx,1e-3),0.,1.))*uFx.y,x1=clamp((x0+(n+s+e+w)*wt)/(1.+4.*wt),mn*.7,min(mx*1.15,.995));c*=(x1/max(1.-x1,.004))/max(x0/max(1.-x0,.004),1e-4);
 vec3 x=pow(aces(mix(c,textureLod(bT,uv,0.).rgb,uFx.x)*ex),vec3(1./2.2));
 float l=lum(x);x=mix(vec3(l),x,uG.x);x=mix(x,x*x*(3.-2.*x),uG.y);x*=vec3(1.+uG.z*.08,1.,1.-uG.z*.1);x+=vec3(-.012,.004,.016)*(1.-l)*(1.-l);
 x*=1.-uFx.z*smoothstep(.25,.95,length(q*vec2(1.15,1.)));x*=1.-uG.w;
 float gr=hash12(gl_FragCoord.xy+fract(TIME)*917.)-.5;x+=gr*(uFx.w*(1.-l*.6)+1./255.);o=vec4(x,1);}`;
// ---------------------------------------------------------------- what tyres and feet leave behind (multiplied over the lit ground)
export const trkVS = `
#include <frame>
layout(location=0) in vec3 aP;layout(location=1) in vec4 aQ;uniform float uT;out vec4 vQ;out float vK;out vec3 vW;
void main(){vec3 p=aP,e=cam.xyz-p;float d=length(e);p+=e/max(d,.1)*min(.05,.004+d*.0012);vQ=aQ;vW=aP;vK=(1.-smoothstep(45.,85.,d))*(1.-smoothstep(70.,150.,uT-aQ.w));gl_Position=VP*vec4(p,1);}`;
export const trkFS = `
#include <frame>
in vec4 vQ;in float vK;in vec3 vW;out vec4 o;
void main(){float x=abs(vQ.x),s=abs(vQ.z)*vK;
 if(vQ.z>0.){float r=.55+.45*vn(vW.xz*vec2(7.)),t=smoothstep(1.,.72,x)*(.82+.18*sin(vQ.x*13.));o=vec4(mix(vec3(1),vec3(.30,.29,.29),s*t*r),1);return;}
 if(vQ.y!=0.){vec2 c=vQ.xy;c.x*=c.y>-.2?1.:1.25;float g=step(.12,abs(c.y+.28)),f=smoothstep(1.,.7,length(vec2(c.x,pow(abs(c.y),2.2))))*g*(.85+.15*sin(c.y*38.));o=vec4(mix(vec3(1),vec3(.66,.69,.74),f*s),1);return;}
 float g=smoothstep(1.,.8,x)*(.78+.22*step(.0,sin(vQ.x*9.4)))*(.8+.2*vn(vW.xz*3.));o=vec4(mix(vec3(1),vec3(.63,.65,.69),g*s),1);}`;
// ---------------------------------------------------------------- particles (premultiplied)
export const parVS = `
#include <frame>
layout(location=4) in vec4 iP;layout(location=5) in vec4 iC;layout(location=6) in vec4 iV; // pos size | colour alpha | stretch vec, type
out vec2 q;out vec4 vC;flat out int vT;out float vZ;out vec4 vA;flat out float vF;
// filmed sequences (type 10 up): iV.x which frame, iV.y turn. Where each lies on the sheet: corner, columns, rows
const vec4 SH[5]=vec4[5](vec4(0,0,5,5),vec4(.5,0,5,5),vec4(0,.5,16,2),vec4(0,.75,8,4),vec4(.5,.75,8,4));
void main(){vec2 c=vec2(float(gl_VertexID&1),float((gl_VertexID>>1)&1))*2.-1.;q=c;vC=iC;vT=int(iV.w);vA=vec4(0);vF=0.;
if(vT>=10){int k=vT-10;vec4 s=SH[k];vec2 z=k<2?vec2(.1):k==2?vec2(.0625,.125):vec2(.0625),u=vec2(c.x,-c.y)*.485+.5;float n=s.z*s.w,a=floor(iV.x),b=k<2?min(a+1.,n-1.):mod(a+1.,n);a=mod(a,n);vF=fract(iV.x);vA=vec4(s.xy+(vec2(mod(a,s.z),floor(a/s.z))+u)*z,s.xy+(vec2(mod(b,s.z),floor(b/s.z))+u)*z);
vec3 R=vec3(V[0][0],V[1][0],V[2][0]),U=vec3(V[0][1],V[1][1],V[2][1]),p=iP.xyz;if(k==2)p+=(normalize(vec3(R.x,0,R.z))*c.x+vec3(0,c.y+.9,0)*2.)*iP.w;else{float w=cos(iV.y),i=sin(iV.y);c=vec2(c.x*w-c.y*i,c.x*i+c.y*w);p+=(R*c.x+U*c.y)*iP.w;}vec4 h=VP*vec4(p,1);vZ=h.w;gl_Position=h;return;}
vec3 R=vec3(V[0][0],V[1][0],V[2][0]),U=vec3(V[0][1],V[1][1],V[2][1]);vec3 p=iP.xyz;float l=dot(iV.xyz,iV.xyz);if(l>1e-6){vec3 d=normalize(iV.xyz),vv=normalize(p-cam.xyz),s=normalize(cross(d,vv));p+=s*c.x*iP.w+iV.xyz*c.y*.5;}else p+=(R*c.x+U*c.y)*iP.w;vec4 h=VP*vec4(p,1);vZ=h.w;gl_Position=h;}`;
export const parFS = `
#include <frame>
uniform sampler2D dT,noiseT;uniform sampler2D fxT;in vec2 q;in vec4 vC;flat in int vT;in float vZ;in vec4 vA;flat in float vF;out vec4 o;float linz(float d){return 2.*misc.y*misc.z/(misc.z+misc.y-(d*2.-1.)*(misc.z-misc.y));}
void main(){float z=linz(texelFetch(dT,ivec2(gl_FragCoord.xy),0).r);float r=length(q);
 if(vT>=10){float soft=sat((z-vZ)*(vT==12?6.:1.1)+(vT==12?.9:0.))*sat(vZ*.8-.3);if(soft<=0.)discard;vec4 m=mix(texture(fxT,vA.xy),texture(fxT,vA.zw),vF);vec3 c=m.rgb*m.rgb;
  if(vT==12){o=vec4(c*vC.rgb*vC.a*soft,m.a*.12*soft*vC.a);return;}
  float a=m.a*vC.a*soft;if(vT<12){float e=max(smoothstep(.12,.55,m.r-m.b),smoothstep(.6,.9,m.b));o=vec4((c*vC.rgb*2.2*(1.-e)+c*vec3(15.,9.5,6.)*e)*a,a);return;}
  o=vec4(m.rgb*2.9*vC.rgb*a,a);return;}
 if(vT==0){if(z<vZ-.35)discard;float g=exp(-r*r*5.)-.0067;g=max(g,0.);o=vec4(vC.rgb*g,0.);} // glow
 else if(vT==1){if(r>1.||z<vZ)discard;float n=texture(noiseT,q*.12+vC.rg*3.+vec2(TIME*.01,vC.a)).r;float a=vC.a*smoothstep(1.,.2,r+n*.5-.2)*sat((z-vZ)*1.5)*sat(vZ*.7-.35);vec3 amb=vC.rgb;o=vec4(amb*a,a);}            // smoke
 else if(vT==2){if(z<vZ)discard;float a=(1.-abs(q.x))*(1.-q.y*q.y)*sat(vZ*.5);o=vec4(vC.rgb*a*vC.a,0.);}                         // spark / tracer
 else if(vT==3){if(z<vZ)discard;float a=(1.-abs(q.x))*(1.-abs(q.y))*vC.a;o=vec4(vC.rgb*a,a*.3);}                      // rain
 else if(vT==4){if(r>1.||z<vZ)discard;float a=smoothstep(1.,.3,r)*vC.a;o=vec4(vC.rgb*a,a);}                          // snowflake
 else {if(r>1.||z<vZ-.2)discard;float a=vC.a*(smoothstep(1.,.9,r)*smoothstep(.72,.84,r)+.22*r);o=vec4(vC.rgb*a,0.);}   // marker ring
}`;
// the two newest cloud maps, faded into one, so that the lighting needs a single texture for them
export const cmixFS = `uniform sampler2D cldA,cldB;uniform float uCB;in vec2 uv;out vec4 o;void main(){ivec2 p=ivec2(gl_FragCoord.xy);o=mix(texelFetch(cldA,p,0),texelFetch(cldB,p,0),uCB);}`;
export const copyFS = `uniform sampler2D tT;in vec2 uv;out vec4 o;void main(){o=textureLod(tT,uv,0.);}`;
