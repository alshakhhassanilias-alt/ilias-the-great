import pickle,sys;from PIL import Image,ImageDraw
from shapely.geometry import *
s=pickle.load(open('osm/s1.pkl','rb'));L=s['layers']
def draw(cx,cz,half,px,out):
    k=px/(2*half);im=Image.new('RGB',(px,px),(30,30,30));d=ImageDraw.Draw(im);bb=box(cx-half,cz-half,cx+half,cz+half)
    f=lambda c:[((x-cx+half)*k,(z-cz+half)*k) for x,z,*_ in c]
    def g(geom,col):
        geom=geom.intersection(bb)
        for p in ([geom] if geom.geom_type=='Polygon' else getattr(geom,'geoms',[])):
            if p.geom_type!='Polygon' or p.is_empty: continue
            m=Image.new('L',(px,px),0);q=ImageDraw.Draw(m);q.polygon(f(p.exterior.coords),fill=255)
            for h in p.interiors:q.polygon(f(h.coords),fill=0)
            im.paste(col,(0,0),m)
    g(s['river'],(60,110,170))
    for p in s['ponds']:g(p,(60,110,170))
    for n,c in dict(yard=(120,115,110),walk=(170,165,160),green=(80,130,60),sett=(130,100,110),ped=(200,180,150),road=(60,60,66)).items():
        for p in L[n].geoms if hasattr(L[n],'geoms') else [L[n]]:
            if p.intersects(bb): g(p,c)
    for i,p,t in s['bld']:
        if p.intersects(bb): g(p,(215,200,160))
    g(s['deckroad'],(230,120,60))
    im.save(out)
a=sys.argv
draw(float(a[1]),float(a[2]),float(a[3]),int(a[4]),a[5])
