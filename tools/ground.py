import numpy as np,sys
from PIL import Image
from scipy import ndimage as nd
A=sys.argv[1]
def L(p): return np.asarray(Image.open(p).convert('RGB').resize((1024,1024))).astype(np.float32)/255
def sv(a,p,q=88): Image.fromarray((np.clip(a,0,1)*255).astype(np.uint8)).save(p,quality=q,method=5)
def lum(a): return (a*[.3,.59,.11]).sum(-1,keepdims=True)
G=[('asphalt_02',lambda c:c*.95),('granite_tile_03',lambda c:lum(c)*np.array([1.62,1.58,1.55])),('asphalt_04',lambda c:c*.72),('leafy_grass',None),('square_cobblestone',lambda c:(lum(c)*.75+c*.25)*np.array([.98,1.0,1.06])*1.05),('concrete_pavement_02',lambda c:lum(c)*.5+c*.5),('red_brick_03',lambda c:c),('snow_02',lambda c:np.clip(.86+(lum(c)-lum(c).mean())*.35,0,1)*np.array([.97,.985,1.]))]
def flat(c,s=90,k=.8):  # remove low-frequency blotches
    m=nd.gaussian_filter(c,(s,s,0),mode='wrap');return c*(1-k)+c/m*m.mean((0,1))*k
for i,(n,f) in enumerate(G):
    c=L(f't/{n}.jpg')
    if n=='leafy_grass':
        l=lum(c);l=l/l.mean();g=np.clip(l,.35,1.9);c=g*np.array([.235,.33,.115])*(1+.12*(c-c.mean((0,1)))[...,:1]*4);c=flat(c)
    else: c=flat(f(c))
    nn=L(f'n/{n}_n.jpg');r=L(f'n/{n}_r.jpg')[...,:1]
    h=lum(c);ao=np.clip(1+(nd.gaussian_filter(h,(3,3,0))-nd.gaussian_filter(h,(18,18,0)))*1.2,.5,1.15);c=c*ao
    sv(c,f'{A}/g{i}_c.webp',84);sv(np.concatenate([nn[...,:2],r],-1),f'{A}/g{i}_n.webp',84)
c=L('t/jolcham_oak_bark_01.jpg')
