# Facade module baker: sculpts height fields -> albedo / normal+AO / masks atlas (8x5 @512)
import numpy as np,sys
from PIL import Image
from scipy import ndimage as nd
from multiprocessing import Pool
N=1024;OUTN=512
def load(p,sz): return np.asarray(Image.open(p).convert('RGB').resize((sz,sz),Image.LANCZOS)).astype(np.float32)/255
def noise(seed,scale,oct=5):
    r=np.random.RandomState(seed);o=np.zeros((N,N),np.float32);a=1;t=0
    for k in range(oct):
        n=max(2,int(scale*2**k));
        if n>N: break
        g=r.rand(n,n).astype(np.float32);g=np.pad(g,2,mode='wrap')
        z=nd.zoom(g,N/n,order=1)[int(2*N/n):int(2*N/n)+N,int(2*N/n):int(2*N/n)+N];o+=a*z;t+=a;a*=.55
    return o/t
# materials: name:(rgb, tint, glass, rough)
MAT=dict(stucco=((.93,.92,.90),1,0,.88),trim=((.88,.86,.81),.12,0,.8),glass=((.05,.06,.07),0,1,.06),wframe=((.82,.81,.78),0,0,.5),bframe=((.22,.13,.08),0,0,.5),dframe=((.07,.075,.08),0,0,.4),granite=((.36,.33,.32),0,0,.45),gdark=((.17,.165,.17),0,0,.35),stone=((.80,.76,.70),.75,0,.75),brick=((.8,.8,.8),1,0,.85),metal=((.45,.47,.5),0,0,.4),dmetal=((.10,.105,.11),0,0,.45),wood=((.30,.17,.09),0,0,.55),door=((.16,.09,.06),0,0,.45),concrete=((.62,.60,.57),.5,0,.9),sign=((.10,.10,.11),0,0,.4),white=((.95,.95,.94),0,0,.7),kbrick=((.52,.20,.14),0,0,.85),panel=((.80,.79,.76),.8,0,.85),spandrel=((.10,.13,.15),.25,.35,.12))
IDS=list(MAT)
class M:
    def __init__(s,w,h,seed=0,base='stucco'):
        s.w,s.h=w,h;s.H=np.zeros((N,N),np.float32);s.m=np.full((N,N),IDS.index(base),np.uint8);s.seed=seed
        y,x=np.mgrid[0:N,0:N].astype(np.float32);s.X=(x+.5)/N*w;s.Y=(1-(y+.5)/N)*h;s.dirt=np.zeros((N,N),np.float32)
        s.shade=np.ones((N,N),np.float32)
    def put(s,k,h=None,mat=None,add=False):
        if h is not None:
            if add: s.H=np.where(k,s.H+h,s.H)
            else: s.H=np.where(k,h,s.H)
        if mat: s.m[k]=IDS.index(mat);s.shade[k]=1
    def r(s,x0,y0,x1,y1): return (s.X>=x0)&(s.X<x1)&(s.Y>=y0)&(s.Y<y1)
    def rect(s,x0,y0,x1,y1,h=None,mat=None,bev=0,add=False):
        k=s.r(x0,y0,x1,y1)
        if bev and h is not None:
            d=np.minimum(np.minimum(s.X-x0,x1-s.X),np.minimum(s.Y-y0,y1-s.Y));hh=h*np.clip(d/bev,0,1) if add else h-bev*.6+bev*.6*np.clip(d/bev,0,1)
            s.put(k,hh,mat,add)
        else: s.put(k,h,mat,add)
    def archk(s,x0,y0,x1,y1,seg=1.0):  # opening with arched top, seg rise factor
        c=(x0+x1)/2;r=(x1-x0)/2;rise=r*seg;return (s.X>=x0)&(s.X<x1)&(s.Y>=y0)&(s.Y<y1-rise)|((((s.X-c)/r)**2+((s.Y-(y1-rise))/rise)**2<1)&(s.Y>=y1-rise))
    def rust(s,y0,y1,dy=.45,dx=1.07,g=.035,dep=.035,mat=None,h=.05,mask=None):
        k=(s.Y>=y0)&(s.Y<y1)
        if mask is not None:k&=mask
        s.put(k,h,mat);row=np.floor((s.Y-y0)/dy);fy=(s.Y-y0)-row*dy;fx=np.mod(s.X+(row%2)*dx/2,dx)
        d=np.minimum(np.minimum(fy,dy-fy),np.minimum(fx,dx-fx));s.H=np.where(k,s.H-dep*np.clip(1-d/g,0,1),s.H)
        rr=np.random.RandomState(s.seed+5).rand(64,16);s.shade=np.where(k,s.shade*(.93+.12*rr[(row.astype(int))%64,(np.floor((s.X+(row%2)*dx/2)/dx).astype(int))%16]),s.shade)
    def window(s,x0,y0,x1,y1,arch=0,fr='wframe',mx=1,tr=.72,dep=.2,fw=.055,gl=.02):
        k=s.archk(x0,y0,x1,y1,arch) if arch else s.r(x0,y0,x1,y1)
        s.put(k,-dep,fr)
        inn=s.archk(x0+fw,y0+fw,x1-fw,y1-fw,arch) if arch else s.r(x0+fw,y0+fw,x1-fw,y1-fw)
        g=inn.copy();w=x1-x0
        for i in range(1,mx+1):
            c=x0+w*i/(mx+1);g&=~((s.X>c-fw*.55)&(s.X<c+fw*.55))
        if tr: yt=y0+(y1-y0)*tr;g&=~((s.Y>yt-fw*.5)&(s.Y<yt+fw*.5))
        s.put(g,-dep-gl,'glass');return k
    def architrave(s,x0,y0,x1,y1,w=.17,h=.06,arch=0,mat='trim',base=False):
        o=s.archk(x0-w,y0-(w if base else 0),x1+w,y1+w,arch) if arch else s.r(x0-w,y0-(w if base else 0),x1+w,y1+w)
        i=s.archk(x0,y0,x1,y1,arch) if arch else s.r(x0,y0,x1,y1);k=o&~i
        d=nd.distance_transform_edt(~i)*s.w/N
        s.put(k,h*(.45+.55*(d>w*.45))-(d>w*.9)*h*.35,mat)
    def sill(s,x0,x1,y,h=.13,t=.09,mat='trim'):
        s.rect(x0,y-t,x1,y,h,mat,.02);k=s.r(x0,y-1.1,x1,y-t);n=noise(s.seed+91,24,3);s.dirt+=k*np.clip(1-(y-t-s.Y)/1.1,0,1)*np.clip(n-.42,0,1)*1.6
    def cornice(s,y0,y1,h=.18,x0=-9,x1=99,mat='trim',n=4):
        k=s.r(x0,y0,x1,y1);t=np.clip((s.Y-y0)/(y1-y0),0,1);s.put(k,h*(.35+.65*np.floor(t*n)/(n-1 if n>1 else 1)*np.where(np.floor(t*n)>n-1,1,1)),mat)
    def dent(s,y0,y1,p=.2,h=.1,x0=-9,x1=99,mat='trim'): s.put(s.r(x0,y0,x1,y1)&(np.mod(s.X,p)<p*.55),h,mat)
    def ped(s,x0,x1,y,rise,h=.14,seg=False,mat='trim'):
        c=(x0+x1)/2;hw=(x1-x0)/2;u=np.clip(np.abs(s.X-c)/hw,0,1);top=y+rise*(np.sqrt(np.clip(1-u*u,0,1)) if seg else 1-u)
        k=(np.abs(s.X-c)<hw)&(s.Y>=y)&(s.Y<top+.08);s.put(k,h,mat);k2=(np.abs(s.X-c)<hw-.13)&(s.Y>=y+.07)&(s.Y<top-.04);s.put(k2,h*.45,mat);s.rect(x0-.02,y,x1+.02,y+.08,h*1.15,mat)
    def pil(s,c,w=.42,y0=0,y1=99,h=.1,mat='trim',flute=False):
        s.rect(c-w/2,y0,c+w/2,y1,h,mat,.02)
        if flute: k=s.r(c-w/2+.05,y0+.1,c+w/2-.05,y1-.1);s.H=np.where(k,s.H-.025*(np.sin((s.X-c)/w*2*np.pi*5)*.5+.5),s.H)
    def bricks(s,mask,bw=.26,bh=.075,mat='brick',lo=.92,g=.008):
        row=np.floor(s.Y/bh);fx=np.mod(s.X+(row%2)*bw/2,bw);fy=s.Y-row*bh;d=np.minimum(np.minimum(fx,bw-fx),np.minimum(fy,bh-fy));mort=d<g
        r=np.random.RandomState(s.seed+3).rand(128,64);v=lo+(1.06-lo)*r[row.astype(int)%128,np.floor((s.X+(row%2)*bw/2)/bw).astype(int)%64]
        s.put(mask,None,mat);s.shade=np.where(mask,np.where(mort,1.05,v),s.shade);s.H=np.where(mask&mort,s.H-.008,s.H)
    def tiles(s,mask,tw,th,g=.01,mat=None,dep=.012,stag=0,var=.045):
        row=np.floor(s.Y/th);fx=np.mod(s.X+(row%2)*tw*stag,tw);fy=s.Y-row*th;d=np.minimum(np.minimum(fx,tw-fx),np.minimum(fy,th-fy))
        r=np.random.RandomState(s.seed+4).rand(128,64);v=1-var/2+var*r[row.astype(int)%128,np.floor((s.X+(row%2)*tw*stag)/tw).astype(int)%64]
        if mat: s.put(mask,None,mat)
        s.shade=np.where(mask,s.shade*np.where(d<g,.72,v),s.shade);s.H=np.where(mask&(d<g),s.H-dep,s.H)
    def balusters(s,x0,x1,y0,y1,h=.22,p=.2,mat='trim'):
        s.rect(x0,y0,x1,y1,-.02,None);s.dirt+=s.r(x0,y0,x1,y1)*.25
        u=(np.mod(s.X-x0,p)/p-.5)*2;v=(s.Y-y0)/(y1-y0);rad=.42+.28*np.sin(v*np.pi*2-.6);k=s.r(x0,y0,x1,y1)&(np.abs(u)<rad);s.put(k,h*np.sqrt(np.clip(1-(u/rad)**2,0,1)),mat)
        s.rect(x0-.05,y1-.02,x1+.05,y1+.12,h+.05,mat,.02);s.rect(x0-.05,y0-.12,x1+.05,y0+.02,h+.05,mat,.02)
    def out(s):
        n=noise(s.seed,6,6);f=noise(s.seed+1,90,4);H=s.H+(f-.5)*.004*(s.m!=IDS.index('glass'))
        px=s.w/N
        ao=np.ones((N,N),np.float32)
        for sg,k in((4,1.5),(12,1.6),(34,1.2)):
            b=nd.gaussian_filter(H,sg,mode='wrap');ao-=np.clip((b-H)*k/(sg*px*6),0,.45)*.62
        ao=np.clip(ao,.25,1)
        # baked soft contact shadow from top-lit sky (things under ledges darker)
        up=np.maximum.accumulate(H,axis=0) if False else None
        sh=np.zeros_like(H)
        for d in(8,20,44,80): sh=np.maximum(sh,np.clip((np.roll(H,d,axis=0)-H)/(d*px)*.55-.12,0,1))
        ao*=1-.55*nd.gaussian_filter(sh,3)
        gx=np.gradient(nd.gaussian_filter(H,.8),axis=1)/px;gy=np.gradient(nd.gaussian_filter(H,.8),axis=0)/px
        nx=-gx*.55;ny=gy*.55;L=np.sqrt(nx*nx+ny*ny+1);nx/=L;ny/=L
        A=np.zeros((N,N,3),np.float32);T=np.zeros((N,N),np.float32);G=T.copy();R=T.copy()
        for i,k in enumerate(IDS):
            q=s.m==i
            if q.any(): c,t,g,r=MAT[k];A[q]=c;T[q]=t;G[q]=g;R[q]=r
        gl=s.m==IDS.index('glass')
        A*=(.9+.2*n)[...,None]**(np.where(gl,0,1)[...,None]);A*=(.95+.1*f)[...,None];A*=s.shade[...,None]
        gm=(s.m==IDS.index('granite'))|(s.m==IDS.index('gdark'));sp=np.random.RandomState(s.seed+8).rand(N,N).astype(np.float32);sp=nd.gaussian_filter(sp,1.1);sp=(sp-.5)*3.2+1;A[gm]*=np.clip(sp[gm],.55,1.5)[:,None]
        d=np.clip(s.dirt,0,1)*(~gl);streak=nd.gaussian_filter(np.random.RandomState(s.seed+7).rand(N,N).astype(np.float32),(60,1.6));streak=(streak-streak.min())/(streak.max()-streak.min())
        d=np.clip(d+np.clip(streak-.62,0,1)*.5*(~gl),0,.8);A*=(1-.42*d)[...,None];A*=(1-.0*d)[...,None]
        A*=(.62+.38*ao)[...,None]
        S=lambda x:np.asarray(Image.fromarray((np.clip(x,0,1)*255).astype(np.uint8)).resize((OUTN,OUTN),Image.LANCZOS))
        a=S(A);b=S(np.stack([nx*.5+.5,ny*.5+.5,ao],-1));c=S(np.stack([T,G,R],-1));return a,b,c
def cl_g(q,arch=1):
    q.rust(.75,3.5,.42,1.07);q.rect(0,0,9,.72,.09,'granite',.02);q.rect(0,.70,9,.78,.12,'trim',.02)
    q.architrave(1.05,1.15,2.15,2.95,.13,.09,.5);q.window(1.05,1.15,2.15,2.95,.5);q.rect(1.48,2.8,1.72,3.2,.16,'trim',.03);q.sill(.92,2.28,1.15);q.cornice(3.5,3.9,.2)
def cl_m(q):
    q.architrave(1.0,.85,2.2,2.95,.18,.07);q.window(1.0,.85,2.2,2.95);q.sill(.78,2.42,.85,.16)
    q.rect(.78,3.12,2.42,3.3,.07,'trim');q.cornice(3.3,3.5,.22,.68,2.52);[q.rect(x,3.0,x+.12,3.3,.16,'trim',.02) for x in(.78,2.3)];q.rect(1.0,.2,2.2,.66,.03,'stucco',.03);q.cornice(0,.12,.08)
def cl_m2(q):
    q.architrave(1.0,.85,2.2,2.75,.18,.07);q.window(1.0,.85,2.2,2.75);q.sill(.78,2.42,.85,.16);q.rect(.78,2.93,2.42,3.05,.1,'trim');q.ped(.66,2.54,3.05,.5,.2)
    for c in(0,3.2): q.pil(c,.62,.0,3.9,.13,'trim')
    q.balusters(1.0,2.2,.2,.62,.12,.17)
def cl_t(q):
    q.architrave(1.05,.75,2.15,2.25,.15,.06,0,'trim',True);q.window(1.05,.75,2.15,2.25,tr=0);q.sill(.88,2.32,.75);q.cornice(2.75,2.9,.08);q.dent(3.12,3.3,.22,.14);q.cornice(3.3,3.9,.42)
def ec_g(q):
    q.rust(.8,3.3,.5,1.07,.05,.06,'stone',.09);q.rect(0,0,9,.8,.13,'granite',.02);q.architrave(.7,.95,2.5,3.0,.16,.14,1,'trim');q.window(.7,.95,2.5,3.0,1,'bframe',2,.55,.3);q.rect(1.45,2.85,1.75,3.3,.24,'trim',.04);q.cornice(3.3,3.7,.24)
def ec_m(q):
    q.tiles(q.r(0,0,9,9),1.07,.62,.012,None,.012,.5,.05);q.architrave(.95,.9,2.25,2.7,.2,.1);q.window(.95,.9,2.25,2.7,0,'bframe');q.sill(.7,2.5,.9,.2);q.rect(.75,2.9,2.45,3.02,.13,'trim');q.ped(.6,2.6,3.02,.42,.24,True)
    q.rect(.95,.2,2.25,.7,.07,'trim',.04);q.rect(1.08,.3,2.12,.6,.02,'stucco',.03);k=((q.X-1.6)/.16)**2+((q.Y-.45)/.12)**2<1;q.put(k,.12,'trim')
    k=((q.X-1.6)/.14)**2+((q.Y-3.2)/.13)**2<1;q.put(k,.3,'trim')
def ec_m2(q):
    for x in(.55,1.75):
        q.architrave(x,.9,x+.9,2.75,.12,.09,1);q.window(x,.9,x+.9,2.75,1,'bframe',0,.7)
    q.pil(1.6,.2,.9,2.2,.2,'trim',True);q.rect(1.44,2.2,1.76,2.4,.24,'trim',.03);q.sill(.35,2.85,.9,.24);q.balusters(.45,2.75,.2,.68,.2,.2);q.cornice(3.05,3.3,.2,.3,2.9);[q.pil(c,.5,0,3.7,.12,'trim') for c in(0,3.2)]
def ec_t(q):
    q.architrave(.95,.6,2.25,2.5,.2,.1,1);q.window(.95,.6,2.25,2.5,1,'bframe');q.sill(.7,2.5,.6,.16);q.rect(1.47,2.4,1.73,2.8,.2,'trim',.04);[q.pil(c,.5,0,2.75,.12,'trim') for c in(0,3.2)];q.cornice(2.75,2.9,.12)
    for x in np.arange(.13,3.2,.533): q.rect(x,2.9,x+.26,3.3,.28,'trim',.05)
    q.cornice(3.3,3.7,.5)
def st_g(q):
    q.rust(0,3.6,.6,1.6,.03,.04,'granite',.06);q.rect(0,0,9,.6,.12,'gdark',.02);q.architrave(.95,.9,2.25,3.05,.14,.1,0,'granite');q.window(.95,.9,2.25,3.05,0,'bframe',1,.75,.28);q.sill(.8,2.4,.9,.2,.1,'granite')
def st_m(q):
    q.tiles(q.r(0,0,9,9),.6,.3,.006,'stone',.008,.5,.045);q.architrave(1.0,.8,2.2,2.7,.12,.05,0,'stone');q.window(1.0,.8,2.2,2.7,0,'wframe',1,.72,.18);q.sill(.85,2.35,.8,.13,.08,'metal')
def st_m2(q):
    q.tiles(q.r(0,0,9,9),.6,.3,.006,'stone',.008,.5,.045);q.architrave(1.0,.25,2.2,2.7,.17,.09);q.window(1.0,.25,2.2,2.7,0,'wframe',1,.75,.2);q.balusters(.6,2.6,.2,.92,.42,.2,'stone');q.rect(.5,-.1,2.7,.14,.5,'trim',.03);q.cornice(2.95,3.2,.22,.75,2.45)
def st_t(q):
    q.tiles(q.r(0,0,9,9),.6,.3,.006,'stone',.008,.5,.045);q.architrave(.9,.6,2.3,2.65,.18,.09,1,'trim');q.window(.9,.6,2.3,2.65,1);q.sill(.7,2.5,.6,.14);[q.pil(c,.6,0,2.75,.12,'trim') for c in(0,3.2)];k=((q.X-1.6)/.2)**2+((q.Y-2.85)/.17)**2<1;q.put(k,.17,'trim');q.dent(3.0,3.15,.2,.2);q.cornice(3.15,3.6,.5)
def nv_g(q):
    q.tiles(q.r(0,0,9,9),.8,.4,.01,'granite',.015,.5,.12);q.architrave(.35,.6,2.85,3.1,.14,.09,.35,'granite');q.window(.35,.6,2.85,3.1,.35,'bframe',2,.68,.25)
def nv_m(q):
    q.bricks(q.r(0,0,9,9),.25,.07,'stone',.9);q.architrave(.45,.8,2.75,2.75,.16,.07,.25);q.window(.45,.8,2.75,2.75,.25,'bframe',3,.66,.18);q.sill(.3,2.9,.8,.15);q.rect(0,.1,9,.3,.05,'trim',.02);w=.05*np.sin(q.X/3.2*4*np.pi);k=(q.Y>3.12+w)&(q.Y<3.3+w);q.put(k,.09,'trim')
    for c in(.0,3.2):k=((q.X-c)/.17)**2+((q.Y-2.2)/.36)**2<1;q.put(k,.1,'trim')
def nv_t(q):
    q.bricks(q.r(0,0,9,9),.25,.07,'stone',.9);q.architrave(.6,.5,2.6,2.6,.16,.08,1,'trim');q.window(.6,.5,2.6,2.6,1,'bframe',2,.55);q.sill(.45,2.75,.5);w=.16*np.cos(q.X/3.2*2*np.pi);k=(q.Y>3.0+w)&(q.Y<3.25+w);q.put(k,.14,'trim');q.cornice(3.42,3.7,.35)
def sv_g(q):
    q.tiles(q.r(0,0,9,9),.6,.3,.008,'concrete',.01,0,.08);q.rect(0,0,9,.55,.05,'granite');q.window(.95,.95,2.25,2.35,0,'wframe',1,0,.14);
    for x in np.arange(1.0,2.25,.13): q.rect(x,1.0,x+.018,2.3,-.02,'dmetal')
    for y in(1.0,1.65,2.3): q.rect(.95,y-.012,2.25,y+.012,-.01,'dmetal')
    q.sill(.85,2.35,.95,.08,.05,'metal')
def sv_m(q):
    q.bricks(q.r(0,0,9,9),.25,.085,'brick',.9,.006);q.window(.85,.85,2.35,2.35,0,'wframe',1,0,.13,.06);k=q.r(1.6,.85,1.62,2.35);q.sill(.78,2.42,.85,.08,.05,'metal')
    q.rect(2.52,.55,3.08,.95,.26,'white',.03);k=((q.X-2.73)**2+(q.Y-.75)**2<.15**2);q.put(k,.24,'dframe')
def sv_b(q):
    q.bricks(q.r(0,0,9,9),.25,.085,'brick',.9,.006);q.rect(.15,0,3.05,1.02,.55,'panel',.02);q.rect(.15,1.02,3.05,2.5,.5,'wframe');
    for i in range(4): x=.2+i*.715;q.rect(x,1.08,x+.66,2.42,.47,'glass')
    q.rect(.1,2.5,3.1,2.62,.58,'concrete',.02);q.tiles(q.r(.15,.02,3.05,1.0),.24,5,.012,None,.02);q.dirt+=q.r(.15,0,3.05,1)*.3
def cs_m(q):
    q.rect(0,0,9,9,0,'stucco');q.window(-.2,.95,3.4,2.45,0,'dframe',3,.0,.14,.05);k=q.r(0,.95,9,2.45)
    for x in(.0,.8,1.6,2.4,3.2): q.rect(x-.03,.95,x+.03,2.45,-.12,'dframe')
    q.rect(0,1.95,9,2.0,-.12,'dframe');q.sill(-1,9,.95,.1,.07,'metal');q.rect(0,2.45,9,2.55,.05,'stucco',.02)
def gl_m(q):
    q.rect(0,0,9,9,0,'spandrel');q.rect(0,.75,9,9,-.0,'glass')
    for x in(0,1.6,3.2): q.rect(x-.035,0,x+.035,9,.06,'metal',.01)
    for y in(0,.75,3.7): q.rect(0,y-.03,9,y+.03,.05,'metal',.01)
def gl_m2(q):
    q.rect(0,0,9,9,0,'glass');q.rect(0,0,9,.35,.02,'dframe')
    for x in(0,1.067,2.133,3.2): q.rect(x-.05,0,x+.05,9,.28,'dframe',.01)
    q.rect(0,.33,9,.38,.05,'metal')
def br_g(q):
    q.bricks(q.r(0,0,9,9));q.rect(0,0,9,.6,.06,'granite',.02);k=q.archk(.62,.85,2.58,3.0,.45);q.put(k,.05);q.window(.8,.9,2.4,2.8,.45,'dframe',3,.6,.25,.04);q.sill(.7,2.5,.9,.12,.1,'granite');q.cornice(3.35,3.6,.14,mat='brick')
def br_m(q):
    for c in(0,3.2): q.rect(c-.35,0,c+.35,9,.08,'brick')
    q.bricks(q.r(0,0,9,9));o=q.archk(.72,.75,2.48,2.98,.22)&~q.archk(.9,.75,2.3,2.78,.22);q.put(o,.09);q.window(.9,.75,2.3,2.78,.22,'dframe',2,.65,.24,.04);q.sill(.78,2.42,.75,.12,.1,'trim')
def br_t(q):
    q.bricks(q.r(0,0,9,9));o=q.archk(.72,.55,2.48,2.6,1)&~q.archk(.9,.55,2.3,2.42,1);q.put(o,.09);q.window(.9,.55,2.3,2.42,1,'dframe',2,.6,.24,.04);q.sill(.78,2.42,.55,.12,.1,'trim')
    for i in range(3): q.put((q.Y>2.85+.13*i)&(np.mod(q.X+.1*i,.4)<.22),.05+.05*i)
    q.rect(0,3.24,9,3.6,.22,None,.02)
def co_g(q):
    q.tiles(q.r(0,0,9,9),1.6,.9,.01,'stone',.015,0,.06);q.window(.25,.1,2.95,3.0,0,'dframe',1,.8,.22,.05)
def co_m(q):
    q.tiles(q.r(0,0,9,9),1.6,.875,.01,'stone',.015,0,.06);q.window(.5,.35,1.45,3.1,0,'dframe',0,.28,.3,.05);q.window(1.75,.35,2.7,3.1,0,'dframe',0,.28,.3,.05)
def ch_w(q):
    [q.pil(c,.5,0,4.2,.12,'stucco') for c in(0,3.2)];q.architrave(1.25,1.0,1.95,3.1,.2,.09,1,'trim');q.window(1.25,1.0,1.95,3.1,1,'bframe',0,.6,.3);q.sill(1.0,2.2,1.0,.14);q.ped(.95,2.25,3.35,.4,.16);q.cornice(3.95,4.2,.2)
def ch_p(q):
    [q.pil(c,.5,0,4.2,.12,'stucco') for c in(0,3.2)];o=q.archk(.5,.5,2.7,3.7,1)&~q.archk(.68,.5,2.52,3.52,1);q.put(o,.1,'trim');k=q.archk(.68,.5,2.52,3.52,1);q.put(k,-.08);q.cornice(3.95,4.2,.2)
def shop(q,fr,band,mu=2):
    q.rect(0,0,9,9,.0,'stucco');q.rect(.08,0,3.12,3.0,.04,fr);q.rect(.08,0,3.12,.35,.08,'gdark',.02)
    n=mu;w=3.0/n
    for i in range(n): q.rect(.12+i*w,.4,.12+(i+1)*w-.06,2.35,-.05,'glass')
    q.rect(.08,2.42,3.12,3.0,.12,band,.02);q.cornice(3.2,3.6,.12)
def shop_c(q):
    q.rust(0,3.6,.45,1.07,.03,.03,'stone',.05);q.rect(0,0,9,.4,.08,'granite');k=q.window(.4,.35,2.8,3.0,1,'dframe',2,.55,.35,.05);q.architrave(.4,.35,2.8,3.0,.14,.1,1,'trim');q.rect(1.45,2.9,1.75,3.25,.2,'trim',.03)
def door_a(q):
    q.rust(0,3.6,.45,1.07,.03,.03,None,.05);[q.pil(c,.34,0,2.85,.2,'trim',True) for c in(.62,2.58)];q.rect(.85,0,2.35,2.75,-.3,'door');
    for x in(.9,1.62):
        q.rect(x,.05,x+.68,2.15,-.26,'door',.02);q.rect(x+.12,.3,x+.56,.95,-.29,'door',.04);q.rect(x+.12,1.1,x+.56,2.0,-.29,'glass')
    q.rect(.9,2.25,2.3,2.7,-.28,'glass');q.cornice(2.85,3.1,.3,.35,2.85);q.ped(.3,2.9,3.1,.38,.32);q.rect(1.53,.95,1.57,1.3,-.2,'metal');q.rect(1.63,.95,1.67,1.3,-.2,'metal')
def door_b(q):
    q.rect(0,0,9,.5,.05,'granite');q.rect(1.0,0,2.2,2.3,-.12,'dmetal');q.rect(1.05,.04,1.98,2.24,-.08,'door',.02);q.rect(1.35,1.3,1.65,1.9,-.1,'glass');q.rect(1.86,1.0,1.9,1.35,-.02,'metal');q.rect(2.32,1.25,2.5,1.65,.05,'metal',.02);q.rect(.7,2.55,2.5,2.68,.7,'dmetal',.02);q.rect(1.5,2.4,1.7,2.52,.12,'white',.03)
def gate(q):
    q.rust(0,3.6,.45,1.07,.03,.03,None,.05);q.architrave(.3,0,2.9,3.1,.18,.1,1,'trim');k=q.archk(.3,0,2.9,3.1,1);q.put(k,-.6,'dmetal');q.shade=np.where(k,.35,q.shade)
    b=k&((np.mod(q.X-.3,.14)<.03)|(np.abs(q.Y-1.0)<.03)|(np.abs(q.Y-1.9)<.03)|(np.abs(q.X-1.6)<.035));q.put(b,-.3,'dmetal');q.shade=np.where(b,1.3,q.shade)
def blank(q,k):
    if k==0: q.cornice(0,.06,.02,mat='stucco')
    if k==1: q.bricks(q.r(0,0,9,9))
    if k==2: q.tiles(q.r(0,0,9,9),1.6,1.65,.015,'concrete',.02,0,.07);q.dirt+=noise(5,5,4)*.35
def garage(q):
    q.rect(0,0,9,9,0,'concrete');q.rect(.2,0,3.0,2.5,-.12,'dmetal');k=q.r(.25,0,2.95,2.45);q.put(k,-.1+.02*np.sign(np.sin(q.X*2*np.pi/.28)),'metal');q.shade=np.where(k,.6,q.shade);q.rect(1.58,0,1.62,2.45,-.13,'dmetal')
def kwall(q): q.bricks(q.r(0,0,9,9),.3,.09,'kbrick',.75,.009);q.dirt+=noise(9,4,4)*.4
def granite(q): q.tiles(q.r(0,0,9,9),1.6,.8,.012,'granite',.02,.5,.12)
L=[(3.2,3.9,cl_g),(3.2,3.9,cl_m),(3.2,3.9,cl_m2),(3.2,3.9,cl_t),(3.2,3.7,ec_g),(3.2,3.7,ec_m),(3.2,3.7,ec_m2),(3.2,3.7,ec_t),(3.2,3.6,st_g),(3.2,3.6,st_m),(3.2,3.6,st_m2),(3.2,3.6,st_t),(3.2,3.7,nv_g),(3.2,3.7,nv_m),(3.2,3.7,nv_t),(3.2,2.95,sv_g),(3.2,2.95,sv_m),(3.2,2.95,sv_b),(3.2,3.3,cs_m),(3.2,3.7,gl_m),(3.2,3.7,gl_m2),(3.2,3.6,br_g),(3.2,3.6,br_m),(3.2,3.6,br_t),(3.2,3.5,co_g),(3.2,3.5,co_m),(3.2,4.2,ch_w),(3.2,4.2,ch_p),(3.2,3.6,lambda q:shop(q,'dframe','sign')),(3.2,3.6,lambda q:shop(q,'wood','wood',3)),(3.2,3.6,shop_c),(3.2,3.6,door_a),(3.2,3.6,door_b),(3.2,3.6,gate),(3.2,3.6,lambda q:blank(q,0)),(3.2,3.6,lambda q:blank(q,1)),(3.2,3.3,lambda q:blank(q,2)),(3.2,3.0,garage),(3.2,3.6,kwall),(3.2,3.2,granite)]
def do(i):
    w,h,f=L[i];q=M(w,h,i*13+1);f(q);return q.out()
if __name__=='__main__':
    with Pool(4) as p: r=p.map(do,range(len(L)))
    for j,n in enumerate(('a','n','m')):
        im=Image.new('RGB',(8*OUTN,5*OUTN))
        for i,x in enumerate(r): im.paste(Image.fromarray(x[j]),(i%8*OUTN,i//8*OUTN))
        im.save(f'{sys.argv[1]}/facade_{n}.webp',quality=88 if n!='n' else 90,method=5)
        if j==0: im.resize((2048,1280)).save('facade.png')
