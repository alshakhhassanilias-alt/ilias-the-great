// compiles and links every shader pair in a folder through ANGLE's Direct3D 11 path: t.exe dir n
#include <windows.h>
#include <stdio.h>
#include <stdlib.h>
#include <string.h>
typedef void*(*GPA)(const char*);static GPA gpa;
#define F(r,n,a) static r (*n)a
F(void*,eGetPD,(int,void*,const int*));F(int,eInit,(void*,int*,int*));F(int,eChoose,(void*,const int*,void**,int,int*));F(void*,eCtx,(void*,void*,void*,const int*));F(void*,ePb,(void*,void*,const int*));F(int,eMC,(void*,void*,void*,void*));F(int,eErr,(void));F(int,eBind,(unsigned));
F(const unsigned char*,gStr,(unsigned));F(void,gInt,(unsigned,int*));F(unsigned,gCS,(unsigned));F(void,gSS,(unsigned,int,const char**,const int*));F(void,gComp,(unsigned));F(void,gSiv,(unsigned,unsigned,int*));F(void,gSil,(unsigned,int,int*,char*));F(unsigned,gCP,(void));F(void,gAt,(unsigned,unsigned));F(void,gLk,(unsigned));F(void,gPiv,(unsigned,unsigned,int*));F(void,gPil,(unsigned,int,int*,char*));F(void,gDel,(unsigned));F(unsigned,gE,(void));
static char*rd(const char*p){FILE*f=fopen(p,"rb");if(!f)return 0;fseek(f,0,2);long n=ftell(f);rewind(f);char*b=malloc(n+1);fread(b,1,n,f);b[n]=0;fclose(f);return b;}
int main(int c,char**v){setvbuf(stdout,0,_IONBF,0);HMODULE m=LoadLibraryA("av_libglesv2.dll");if(!m){printf("no dll %lu\n",GetLastError());return 1;}gpa=(GPA)GetProcAddress(m,"EGL_GetProcAddress");
#define G(x,n) *(void**)&x=(void*)gpa(n);if(!x)*(void**)&x=(void*)GetProcAddress(m,n);if(!x){printf("missing %s\n",n);return 1;}
G(eGetPD,"eglGetPlatformDisplayEXT")G(eInit,"eglInitialize")G(eChoose,"eglChooseConfig")G(eCtx,"eglCreateContext")G(ePb,"eglCreatePbufferSurface")G(eMC,"eglMakeCurrent")G(eErr,"eglGetError")G(eBind,"eglBindAPI")
G(gStr,"glGetString")G(gInt,"glGetIntegerv")G(gCS,"glCreateShader")G(gSS,"glShaderSource")G(gComp,"glCompileShader")G(gSiv,"glGetShaderiv")G(gSil,"glGetShaderInfoLog")G(gCP,"glCreateProgram")G(gAt,"glAttachShader")G(gLk,"glLinkProgram")G(gPiv,"glGetProgramiv")G(gPil,"glGetProgramInfoLog")G(gDel,"glDeleteProgram")G(gE,"glGetError")
int pa[]={0x3203,0x3208,0x3038};void*d=eGetPD(0x3202,0,pa);int a=0,b=0;if(!eInit(d,&a,&b)){printf("init fail %x\n",eErr());return 1;}eBind(0x30A0);
int ca[]={0x3033,1,0x3040,0x40,0x3024,8,0x3023,8,0x3022,8,0x3038};void*cf=0;int n=0;eChoose(d,ca,&cf,1,&n);int xa[]={0x3098,3,0x33AC,1,0x3038};void*x=eCtx(d,cf,0,xa);if(!x){printf("ctx fail %x\n",eErr());return 1;}int sa[]={0x3057,16,0x3056,16,0x3038};void*s=ePb(d,cf,sa);if(!eMC(d,s,s,x)){printf("mc fail %x\n",eErr());return 1;}
int u=0,vv=0;gInt(0x8872,&u);gInt(0x8DFC,&vv);printf("GPU %s | %s | textures at once %d varyings %d\n",gStr(0x1F01),gStr(0x1F02),u,vv);int from=c>3?atoi(v[3]):0,N=atoi(v[2]),step=c>4?atoi(v[4]):1,bad=0;
for(int i=from;i<N;i+=step){char p[300],*q[2],*nm;sprintf(p,"%s/%d.name",v[1],i);nm=rd(p);if(!nm)continue;DWORD t=GetTickCount();unsigned pr=gCP();static char lg[60000];lg[0]=0;for(int k=0;k<2;k++){sprintf(p,"%s/%d.%s",v[1],i,k?"fs":"vs");q[k]=rd(p);unsigned sh=gCS(k?0x8B30:0x8B31);gSS(sh,1,(const char**)&q[k],0);gComp(sh);int ok=0;gSiv(sh,0x8B81,&ok);if(!ok){int l=0;gSil(sh,sizeof lg,&l,lg);}gAt(pr,sh);}gLk(pr);int ok=0;gPiv(pr,0x8B82,&ok);if(!ok){int l=0;char*e=lg+strlen(lg);gPil(pr,sizeof lg-(e-lg)-1,&l,e);bad++;}printf("%s %-22s %5lu ms %.900s\n",ok?"ok  ":"FAIL",nm,GetTickCount()-t,ok?"":lg);gDel(pr);}
printf("done, failed %d\n",bad);return 0;}
