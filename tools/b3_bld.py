import pickle,sys,math,collections,random,time,re
sys.path.insert(0,'tools')
from proj import *
import numpy as np,shapely
from shapely.geometry import *
from shapely.ops import unary_union
from shapely import STRtree
from PIL import ImageColor
T0=time.time()
def log(*a): print(f'[{time.time()-T0:5.1f}]',*a,flush=True)
s=pickle.load(open('osm/s1.pkl','rb'));R=s['R'];river=s['river']
G=np.load('dem/h.npy');STEP=16;HX=3600
def terr(x,z):
    u=min(max((x+HX)/STEP,0),449.99);v=min(max((z+HX)/STEP,0),449.99);i,j=int(v),int(u);a,b=v-i,u-j
    return float((G[i,j]*(1-b)+G[i,j+1]*b)*(1-a)+(G[i+1,j]*(1-b)+G[i+1,j+1]*b)*a)
def polys(g):
    if g.is_empty: return []
    if g.geom_type=='Polygon': return [g]
    return [p for q in getattr(g,'geoms',[]) for p in polys(q)]
def num(v,d=None):
    if v is None: return d
    m=re.match(r'\s*(-?\d+(?:[.,]\d+)?)',str(v));return float(m.group(1).replace(',','.')) if m else d
def col(v):
    if not v: return None
    v=v.split(';')[0].strip().lower().replace('_','').replace(' ','')
    try:return ImageColor.getrgb(v)[:3]
    except: 
        try:return ImageColor.getrgb('#'+v)[:3]
        except:return None
CH={'church','cathedral','chapel','temple','monastery','bell_tower','campanile'}
STY=dict(classic=0,eclectic=1,stalin=2,nouveau=3,soviet=4,constr=5,glass=6,brick=7,contemp=8,church=9,plain=10,garage=11,kremlin=12)
FH=[3.9,3.7,3.6,3.7,2.95,3.3,3.7,3.6,3.5,4.2,3.4,3.0,4.0]
PAL={0:['#e6c98a','#ecd9a8','#e8b98f','#cfd8c8','#f0ead8','#d9a58c','#bcd0d8','#e3cf9c','#eedfc0'],1:['#d8b48a','#c9b79c','#e2cfae','#b8c4b8','#d7c6b4','#c98f7a','#d9d2c0','#a9b8c0','#e0b878'],2:['#d8c4a0','#cdb894','#e0d0b0','#c8ae8c','#d4c8b4'],3:['#d9d4c4','#c8cfc0','#d8c8a8','#b9c6c4'],4:['#d6d0c4','#c4beb4','#d8c4a4','#b8b4ac','#cfd4d4'],5:['#d8d0c0','#c0b4a4','#d4c4ac','#b0a89c'],6:['#8fa4b0','#9ab0b8','#7c8c98','#a8b4b8'],7:['#a5553f','#9a4a38','#b0654a','#8c4a3c'],8:['#d8cfc0','#c0b8ac','#b0a090','#e0dcd4'],9:['#f4f2ec','#f0e8d8','#e8d8b0','#e8c0a8'],10:['#cfc8bc','#c4bcb0','#d8d0c4'],11:['#b0a8a0','#a89888'],12:['#f0c860']}
RP=['#5d7565','#7a4136','#868c90','#6e7276','#8a5a48','#565c60','#99a0a2']
hx=lambda c:ImageColor.getrgb(c)
B=[];P_=[]
seen=set()
for i,g,t in s['A']:
    if t.get('location')=='underground' or num(t.get('layer'),0)<0 or t.get('building')in('no',) or t.get('demolished'): continue
    isb='building' in t;isp=('building:part' in t and t['building:part']!='no')
    if not(isb or isp): continue
    if g.area<(3 if isb else .15): continue
    if not R.contains(g.representative_point()): continue
    for p in polys(g):
        (P_ if isp and not isb else B).append([i,p,t])
log('outlines',len(B),'parts',len(P_))
def year(t):
    m=re.search(r'(1[4-9]\d\d|20\d\d)',str(t.get('start_date','')));
    if m:return int(m.group(1))
    m=re.search(r'C(\d\d)',str(t.get('start_date','')));return (int(m.group(1))-1)*100+50 if m else None
def style(t,lv,area,rnd,parent=None):
    b=t.get('building','yes');a=t.get('building:architecture','');y=year(t);m=t.get('building:material','')
    if b in CH or t.get('amenity')=='place_of_worship': return 9
    if b in('garages','garage','shed','carport','hangar'): return 11
    if b in('kiosk','roof','service','guardhouse','transformer_tower','toilets','ventilation_shaft','gatehouse') : return 10
    if m=='glass' : return 6
    if 'stalin' in a or 'postconstr' in a: return 2
    if 'constructiv' in a: return 5
    if a in('art_nouveau','modern','modernism','nothern_modern'): return 3
    if 'brutal' in a: return 4
    if 'classic' in a or a in('empire','baroque','renaissance'): return 0 if lv<=4 else 1
    if a in('eclectic','pseudo-russian','neo-gothic','pseudo-gothic'): return 1
    if m=='brick' and lv<=6 and rnd.random()<.75: return 7
    if y:
        if y<1865: return 0
        if y<1918: return rnd.choice([1,1,1,3,0]) if lv>2 else rnd.choice([0,0,1])
        if y<1935: return 5
        if y<1958: return 2 if lv>3 else 0
        if y<1992: return 4
        return rnd.choice([8,8,6]) if lv>3 else 8
    r=rnd.random()
    if b=='industrial' or b=='warehouse' : return 7 if r<.6 else 4
    if b in('apartments','residential','dormitory','house'):
        if lv<=3: return 0
        if lv<=6: return 1 if r<.72 else (3 if r<.85 else 5)
        if lv<=8: return [1,2,3,5][int(r*4)]
        if lv<=14: return 2 if r<.6 else 4
        return 4 if r<.6 else 8
    if lv<=3: return 0 if r<.75 else (7 if r<.87 else 8)
    if lv<=5: return 1 if r<.5 else (0 if r<.65 else (3 if r<.75 else (8 if r<.92 else 2)))
    if lv<=9: return 2 if r<.4 else (8 if r<.7 else (6 if r<.82 else 1))
    return 6 if r<.45 else (8 if r<.75 else 2)
# match parts to outlines
bt=STRtree([b[1] for b in B]);kids=collections.defaultdict(list);orph=[]
for k,(i,p,t) in enumerate(P_):
    rp=p.representative_point();c=[j for j in bt.query(rp,predicate='intersects')]
    if c: kids[max(c,key=lambda j:B[j][1].area if len(c)<2 else -abs(B[j][1].area))].append(k)
    else: orph.append(k)
log('with parts',len(kids),'orphans',len(orph))
kremlin=Polygon([P(*q) for q in [(37.6115,55.7485),(37.6165,55.7565),(37.6235,55.7525),(37.6255,55.7488),(37.6150,55.7470)]])
S=[]   # solids
fp=[]  # footprints for collision: poly,ybase,ytop
def solid(p,t,base,mn,ht,rs,rh,st,c,rc,seed,ori,part,bid,lv,rdir=None,mat=''):
    S.append(dict(p=p,base=base,mn=mn,h=ht,rs=rs,rh=rh,st=st,c=c,rc=rc,seed=seed,ori=ori,part=part,b=bid,lv=lv,rd=rdir,mat=mat,name=t.get('name','')))
for j,(i,p,t) in enumerate(B):
    rnd=random.Random(i);seed=rnd.randrange(65536)
    p=p.simplify(.12)
    if p.is_empty or p.geom_type!='Polygon': continue
    lv=num(t.get('building:levels'));h=num(t.get('height'));b=t.get('building','yes');rl=num(t.get('roof:levels'),0)
    area=p.area
    if lv is None:
        if h: lv=max(1,round((h-1)/3.6))
        elif b in('garages','garage','kiosk','roof','service','guardhouse','shed','toilets','ventilation_shaft') or area<45: lv=1
        elif b in CH: lv=3
        else: lv=rnd.choice([2,3,3,4]) if area<700 else rnd.choice([3,4,5])
    st=style(t,lv,area,rnd)
    if kremlin.contains(p.representative_point()) and st not in(9,10,11) and t.get('building')not in('tower',): st=0
    pts=np.array(p.exterior.coords);ty=[terr(x,z) for x,z in pts[::max(1,len(pts)//24)]];base=min(ty);bmax=max(ty)
    if h is None: h=(bmax-base)*.6+lv*FH[st]+(1.0 if lv>1 else .4) if b not in CH else 9+min(12,math.sqrt(area)*.4)
    mn=num(t.get('min_height'),0) or (num(t.get('building:min_level'),0)*FH[st])
    c=col(t.get('building:colour')) or hx(rnd.choice(PAL[st]))
    rc=col(t.get('roof:colour')) or hx(rnd.choice(RP))
    mat=t.get('building:material','')
    rs=t.get('roof:shape');rh=num(t.get('roof:height'))
    ks=kids.get(j,[]);rest=[p]
    if ks:
        U=unary_union([P_[k][1] for k in ks]);cov=U.intersection(p).area/area
        gr=unary_union([P_[k][1] for k in ks if (num(P_[k][2].get('min_height'),0) or num(P_[k][2].get('building:min_level'),0))<1.5])
        cg=gr.intersection(p).area/area if not gr.is_empty else 0
        if cg>.55: rest=[]
        elif cov>.05: rest=[q for q in polys(p.difference(gr.buffer(.05)).buffer(-.25).buffer(.25)) if q.area>8]
        for k in ks:
            _,q,u=P_[k];q=q.simplify(.03 if q.area<60 else .1)
            if q.is_empty or q.geom_type!='Polygon': continue
            l2=num(u.get('building:levels'));ph=num(u.get('height'));ml=num(u.get('building:min_level'),0);pm=num(u.get('min_height'))
            if pm is None: pm=ml*FH[st]
            r2=num(u.get('roof:height'));s2=u.get('roof:shape')
            if ph is None: ph=(l2*FH[st]+(1 if s2 in(None,'flat') else 0)) if l2 else (h if pm<h else pm+2)
            if s2 and s2!='flat' and r2 is None:
                w=math.sqrt(max(q.minimum_rotated_rectangle.area,1));r2=min(ph-pm,num(u.get('roof:levels'),0)*2.5 or min(w*.35,4))
            cc=col(u.get('building:colour')) or (c if q.area>30 or st!=9 else c);rr=col(u.get('roof:colour')) or (rc if not col(u.get('building:colour')) or s2 not in(None,'flat') else cc)
            m2=u.get('building:material','') or mat;s3=st
            if m2=='glass': s3=6
            solid(q,u,base,pm,ph,s2 or 'flat',r2 or 0,s3,cc,rr,seed,u.get('roof:orientation'),1,j,l2 or 0,num(u.get('roof:direction')),m2)
    for q in rest:
        r2=rs;h2=rh
        if not r2 or r2=='many':
            if st in(0,1,2,7,3,9) and lv<=9 and q.area>70 and h>5 and rnd.random()<(.93 if st in(0,1,9) else .7): r2='inset'
            else: r2='flat'
        if r2 in('hipped','half-hipped','mansard','side_hipped','quadruple_saltbox') and len(q.exterior.coords)>5: r2='inset'
        if r2!='flat' and not h2: h2=min(4.0,math.sqrt(q.minimum_rotated_rectangle.area)*.16)
        if rs and rs!='flat' and num(t.get('height')) is None: h+=0
        elif r2=='inset' and num(t.get('height')) is None: h+=h2
        solid(q,t,base,mn,h,r2,h2 or 0,st,c,rc,seed,t.get('roof:orientation'),0,j,lv,num(t.get('roof:direction')),mat)
    if mn<2.5: fp.append((p,base+mn-1,base+h,b,t.get('name','')))
for k in orph:
    _,q,u=P_[k];q=q.simplify(.05)
    if q.geom_type!='Polygon' or q.is_empty: continue
    ph=num(u.get('height')) or num(u.get('building:levels'),1)*3.5;pm=num(u.get('min_height'),0)
    x,z=q.representative_point().coords[0]
    solid(q,u,terr(x,z),pm,ph,u.get('roof:shape','flat'),num(u.get('roof:height'),0),10,col(u.get('building:colour')) or (200,195,185),col(u.get('roof:colour')) or (120,125,130),1,u.get('roof:orientation'),1,-1,0,num(u.get('roof:direction')),u.get('building:material',''))
log('solids',len(S),collections.Counter(x['st'] for x in S),collections.Counter(x['rs'] for x in S).most_common(30))
# ---- edges flags + party walls
ST=STRtree([x['p'] for x in S])
wk=unary_union([s['layers']['road'],s['layers']['ped'],s['layers']['sett']]);wkb=wk.buffer(13);shapely.prepare(wkb)
PX=[];own=[]
for k,x in enumerate(S):
    x['fl']=[]
    p=orient(x['p'],1.0)  if False else shapely.geometry.polygon.orient(x['p'],1.0);x['p']=p
    for ring in [p.exterior]+list(p.interiors):
        c=list(ring.coords);f=[0]*(len(c)-1);x['fl'].append(f)
        for e,(a,b) in enumerate(zip(c,c[1:])):
            L=math.dist(a,b)
            if L<1e-6: continue
            nx,nz=(b[1]-a[1])/L,-(b[0]-a[0])/L   # outward for ccw(shapely sense)
            PX.append(Point((a[0]+b[0])/2+nx*.35,(a[1]+b[1])/2+nz*.35));own.append((k,x['fl'].index(f) if False else len(x['fl'])-1,e))
log('edges',len(PX))
pi,si=ST.query(PX,predicate='intersects')
hit=collections.defaultdict(list)
for a,b in zip(pi,si): hit[a].append(b)
inw=shapely.contains(wkb,np.array(PX))
sk=0
for a,(k,r,e) in enumerate(own):
    x=S[k];fl=0 if inw[a] else 1
    top=x['base']+x['h']-(x['rh'] if x['rs'] not in('flat',) else 0);bot=x['base']+x['mn']
    for j in hit.get(a,[]):
        if j==k: continue
        y=S[j];yt=y['base']+y['h']-(y['rh'] if y['rs']!='flat' else 0);yb=y['base']+y['mn']
        if yt>=top-.4 and yb<=bot+.4: fl=3;break
        if yt>bot+1.5 and yb<=bot+1: fl=max(fl,2)
    if fl==3: sk+=1
    x['fl'][r][e]=fl
log('skipped edges',sk)
# ---- inset roofs
for x in S:
    if x['rs']!='inset': continue
    p=x['p'];lv=[];pitch=.52;H=x['rh'] or 2.5;n=max(2,min(4,int(H/pitch/1.8)+1));dd=H/pitch/n
    prev=p
    for i in range(1,n+1):
        q=p.buffer(-dd*i,join_style=2,mitre_limit=3).simplify(.15);qs=[w for w in polys(q) if w.area>1.2]
        lv.append((dd*i*pitch,qs))
        if not qs: break
    x['ins']=lv
# ---- signs
nodes,_,_=pickle.load(open('osm/raw.pkl','rb'))
cat={}
def C(t):
    a=t.get('amenity');h=t.get('shop')
    if a in('cafe',): return 'cafe'
    if a in('restaurant',): return 'rest'
    if a in('fast_food',): return 'fast'
    if a in('bar','pub','nightclub','hookah_lounge'): return 'bar'
    if a=='pharmacy': return 'pharm'
    if a in('bank',): return 'bank'
    if a in('theatre','cinema'): return 'theatre'
    if t.get('tourism')in('hotel','hostel'): return 'hotel'
    if h in('supermarket','convenience'): return 'food'
    if h=='florist': return 'flowers'
    if h in('alcohol','wine'): return 'wine'
    if h=='bakery' or h=='confectionery': return 'bakery'
    if h in('beauty','hairdresser','cosmetics','massage'): return 'beauty'
    if h in('clothes','shoes','boutique','jewelry','bag'): return 'clothes'
    if h=='books': return 'books'
    if h=='tobacco': return 'tobacco'
    if h in('mobile_phone','electronics','computer'): return 'phone'
    if h in('gift','souvenir','antiques'): return 'gift'
    if h=='outpost': return 'pickup'
    if h: return 'misc'
SG=[];bT=STRtree([f[0] for f in fp]);occ=collections.defaultdict(list)
for i,lo,la,t in nodes:
    c=C(t)
    if not c or num(t.get('level'),0)<0 or num(t.get('level'),0)>1: continue
    x,z=P(lo,la);q=Point(x,z)
    if not R.contains(q): continue
    js=bT.query(q.buffer(4),predicate='intersects')
    if len(js)==0: continue
    best=None
    for j in js:
        c0=list(shapely.geometry.polygon.orient(fp[j][0],1.0).exterior.coords)
        for a,b in zip(c0,c0[1:]):
            L=math.dist(a,b)
            if L<4: continue
            u=((x-a[0])*(b[0]-a[0])+(z-a[1])*(b[1]-a[1]))/L/L;hw=2.2/L;u=min(max(u,hw),1-hw)
            if u<hw: continue
            px,pz=a[0]+(b[0]-a[0])*u,a[1]+(b[1]-a[1])*u;nx,nz=(b[1]-a[1])/L,-(b[0]-a[0])/L
            d=math.dist((x,z),(px,pz))+(0 if wkb.contains(Point(px+nx,pz+nz)) else 25)
            if best is None or d<best[0]: best=(d,px,pz,nx,nz,min(L,6),j)
    if best and best[0]<22:
        d,px,pz,nx,nz,L,j=best
        kc=(int(px//6),int(pz//6))
        if any(math.dist((px,pz),q)<5.2 for a in(-1,0,1) for b in(-1,0,1) for q in occ[(kc[0]+a,kc[1]+b)]): continue
        occ[kc].append((px,pz));SG.append((px,pz,nx,nz,c,i,terr(px+nx,pz+nz)))
log('signs',len(SG),collections.Counter(q[4] for q in SG))
pickle.dump(dict(S=S,fp=fp,signs=SG),open('osm/s3.pkl','wb'))
