# compose leaf-cluster cards (2x2 atlas 1024): 0 linden cluster,1 birch cluster,2 spruce branch,3 bare twig ; + bark
import numpy as np,random,math,sys
from PIL import Image,ImageDraw,ImageFilter,ImageEnhance
A=sys.argv[1];random.seed(4)
def leafs(n,grid,rot=0,up=False):
    import glob
    c=Image.open(glob.glob(f'{n}/*Color.jpg')[0]).convert('RGB');o=Image.open(glob.glob(f'{n}/*Opacity.jpg')[0]).convert('L');c.putalpha(o)
    W,H=c.size;gx,gy=grid;out=[]
    for j in range(gy):
        for i in range(gx):
            q=c.crop((i*W//gx,j*H//gy,(i+1)*W//gx,(j+1)*H//gy));b=q.getchannel('A').point(lambda v:255 if v>60 else 0).getbbox()
            if b and (b[2]-b[0])>40: out.append(q.crop(b))
    return out
def twig(d,x,y,a,l,w,dep,pts,rnd,col):
    if dep==0 or l<8: return
    n=6
    for i in range(n):
        x2=x+math.cos(a)*l/n;y2=y+math.sin(a)*l/n;d.line((x,y,x2,y2),fill=col,width=max(1,int(w)));x,y=x2,y2;a+=rnd.uniform(-.13,.13);w*=.94;pts.append((x,y,a))
        if rnd.random()<.75: twig(d,x,y,a+rnd.choice((-1,1))*rnd.uniform(.45,.95),l*rnd.uniform(.35,.6),w*.6,dep-1,pts,rnd,col)
def cluster(ls,size,n,tint,seed,twc):
    rnd=random.Random(seed);S=1024;im=Image.new('RGBA',(S,S),(0,0,0,0));d=ImageDraw.Draw(im);pts=[]
    for a in(-1.57,-1.05,-2.1): twig(d,S/2,S-6,a,S*.86 if a==-1.57 else S*.6,11,3,pts,rnd,twc)
    rnd.shuffle(pts);k=0
    for t in range(n*3):
        if k>=n: break
        x,y,a=rnd.choice(pts);x+=rnd.gauss(0,42);y+=rnd.gauss(0,42)
        dd=math.hypot((x-S/2)/(S*.49),(y-S*.47)/(S*.47))
        if dd>1: continue
        l=rnd.choice(ls);s=size*rnd.uniform(.75,1.2)/max(l.size);q=l.resize((max(4,int(l.width*s)),max(4,int(l.height*s))),Image.LANCZOS)
        q=q.resize((q.width,max(4,int(q.height*rnd.uniform(.55,1)))));q=q.rotate(rnd.uniform(0,360),expand=True,resample=Image.BICUBIC)
        b=(.55+.6*k/n)*rnd.uniform(.85,1.12);r,g,bb,al=q.split();q=Image.merge('RGBA',(r.point(lambda v:min(255,int(v*b*tint[0]))),g.point(lambda v:min(255,int(v*b*tint[1]))),bb.point(lambda v:min(255,int(v*b*tint[2]))),al))
        im.alpha_composite(q,(max(0,min(S-q.width,int(x-q.width/2))),max(0,min(S-q.height,int(y-q.height/2)))));k+=1
    return im
def bare(seed):
    rnd=random.Random(seed);S=1024;im=Image.new('RGBA',(S,S),(0,0,0,0));d=ImageDraw.Draw(im);pts=[]
    for a in(-1.57,-1.1,-2.05,-.8,-2.35): twig(d,S/2,S-6,a,S*.9 if a==-1.57 else S*.62,9,4,pts,rnd,(74,62,52,255))
    return im
def spruce():
    ls=leafs('LeafSet019',(1,3));S=1024;im=Image.new('RGBA',(S,S),(0,0,0,0));rnd=random.Random(3);ls=[l for l in ls if l.width>l.height*1.5]
    for i in range(46):
        t=i/46;y=20+t*(S-60);w=(S*.5)*(.12+.88*min(1,(t)*1.25))*rnd.uniform(.85,1.05)
        for sd in(1,-1):
            l=rnd.choice(ls);q=l.resize((int(w),int(max(30,l.height*w/l.width*1.0))),Image.LANCZOS)
            if sd<0: q=q.transpose(Image.FLIP_LEFT_RIGHT) if True else q
            # tip outward
            q=q.transpose(Image.FLIP_LEFT_RIGHT) if sd>0 else q
            q=q.rotate(sd*rnd.uniform(18,38)*-1*(-1),expand=True,resample=Image.BICUBIC);b=rnd.uniform(.7,1.25)
            r,g,bb,al=q.split();q=Image.merge('RGBA',(r.point(lambda v:min(255,int(v*b*1.05))),g.point(lambda v:min(255,int(v*b*1.12))),bb.point(lambda v:min(255,int(v*b*1.25))),al))
            x=S/2 if sd>0 else S/2-q.width;im.alpha_composite(q,(max(0,min(S-q.width,int(x))),max(0,min(S-q.height,int(y-q.height*.3)))))
    return im
lin=leafs('LeafSet024',(3,3));bir=leafs('LeafSet014',(3,2));print(len(lin),len(bir))
C=[cluster(lin,118,330,(.62,.72,.45),1,(70,56,42,255)),cluster(bir,84,420,(.70,.78,.42),2,(88,72,58,255)),spruce(),bare(5)]
at=Image.new('RGBA',(2048,2048))
for i,c in enumerate(C): at.paste(c,(i%2*1024,i//2*1024))
at=at.resize((1024,1024),Image.LANCZOS)
# bleed colour under alpha
a=np.asarray(at).astype(np.float32);rgb=a[...,:3]*(a[...,3:]/255);w=a[...,3]/255
from scipy import ndimage as nd
o=np.zeros_like(rgb);ww=np.zeros(w.shape)
for s in(1,3,8,24,60):
    b=np.stack([nd.gaussian_filter(rgb[...,k],s) for k in range(3)],-1);bw=nd.gaussian_filter(w,s);m=(ww<.02)&(bw>.003);o[m]=(b/np.maximum(bw,1e-4)[...,None])[m];ww=np.maximum(ww,m*1.)
f=np.where(w[...,None]>.35,a[...,:3],o)
Image.fromarray(f.clip(0,255).astype(np.uint8)).save(f'{A}/leaf_c.webp',quality=86,method=5);Image.fromarray((w*255).astype(np.uint8)).save(f'{A}/leaf_a.webp',quality=80,method=5)
bg=Image.new('RGB',at.size,(120,150,190));bg.paste(at,(0,0),at);bg.save('../leaf.png')
b=Image.open('t/jolcham_oak_bark_01.jpg').convert('RGB').resize((512,512));x=np.asarray(b).astype(np.float32);l=x.mean(-1,keepdims=True);x=l*np.array([1.0,.93,.85])*.9+x*.1
# birch bark procedural right half
rs=np.random.RandomState(1);bi=np.full((512,512,3),225,np.float32)*(.92+.1*nd.gaussian_filter(rs.rand(512,512),(3,30),mode='wrap')[...,None]*2)
for _ in range(120):
    y,xx=rs.randint(512),rs.randint(512);ln=rs.randint(8,70);h=rs.randint(1,5);yy,xg=np.mgrid[0:512,0:512];d=((np.minimum(abs(xg-xx),512-abs(xg-xx)))/ln)**2+((np.minimum(abs(yy-y),512-abs(yy-y)))/h)**2;bi[d<1]*=.28
out=np.concatenate([x,bi],1).clip(0,255).astype(np.uint8);Image.fromarray(out).save(f'{A}/bark.webp',quality=82)
