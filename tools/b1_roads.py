# Stage 1: road network, elevations, decks, ground polygons, markings
import pickle,sys,math,collections,heapq,random,time
sys.path.insert(0,'tools')
from proj import *
import numpy as np, shapely
from shapely.geometry import *
from shapely.ops import unary_union,linemerge
from shapely import STRtree
T0=time.time()
def log(*a): print(f'[{time.time()-T0:5.1f}]',*a,flush=True)
nodes,ways,areas=pickle.load(open('osm/raw.pkl','rb'))
RING=pickle.load(open('osm/ring.pkl','rb')); R=RING.buffer(280).simplify(5)
G=np.load('dem/h.npy');STEP=16;HX=3600
WATER_Y=120.3
def terr(x,z):
    u=min(max((x+HX)/STEP,0),449.99);v=min(max((z+HX)/STEP,0),449.99);i,j=int(v),int(u);a,b=v-i,u-j
    return float((G[i,j]*(1-b)+G[i,j+1]*b)*(1-a)+(G[i+1,j]*(1-b)+G[i+1,j+1]*b)*a)
def pg(g): return shapely.transform(g,lambda c:np.column_stack([(c[:,0]-LON0)*KX,-(c[:,1]-LAT0)*KY]))
def polys(g):
    if g.is_empty: return []
    if g.geom_type=='Polygon': return [g]
    return [p for p in getattr(g,'geoms',[]) for p in polys(p)]
def lines(g):
    if g.is_empty: return []
    if g.geom_type in('LineString','LinearRing'): return [LineString(g.coords)]
    return [p for q in getattr(g,'geoms',[]) for p in lines(q)]
A=[(i,pg(g).buffer(0),t) for i,fw,g,t in areas]
A=[x for x in A if x[1].intersects(R)]
log('areas',len(A))
# ---------- water
wat=[g for i,g,t in A if (t.get('natural')=='water' or 'waterway' in t) and t.get('intermittent')!='yes']
river=unary_union([g for i,g,t in A if t.get('natural')=='water' and t.get('water') in('river','canal') or (t.get('natural')=='water' and g.area>60000)])
allw=unary_union(wat).intersection(R.buffer(400))
ponds=[p for p in polys(allw.difference(river.buffer(1))) if p.area>60]
river=river.intersection(R.buffer(400))
log('river',river.area,'ponds',len(ponds),[round(p.area) for p in ponds][:20])
# ---------- roads
MAIN={'trunk':5,'primary':4,'secondary':3,'tertiary':2,'residential':1,'unclassified':1,'living_street':1,'primary_link':2,'secondary_link':2,'tertiary_link':1,'trunk_link':2}
class W: pass
roads=[]
def num(s,d=0):
    try:return float(str(s).split(';')[0].replace('m','').replace(',','.'))
    except: return d
for i,refs,c,t in ways:
    h=t.get('highway')
    if h not in MAIN: continue
    p=[P(*q) for q in c]; l=LineString(p)
    if not l.intersects(R): continue
    o=W();o.id=i;o.refs=refs;o.p=p;o.t=t;o.cls=MAIN[h];o.h=h;o.name=t.get('name')
    tn=t.get('tunnel');o.tunnel=bool(tn and tn!='building_passage')
    o.bridge='bridge' in t; o.layer=int(num(t.get('layer',0)))
    ow=t.get('oneway')in('yes','1','true')or t.get('junction')=='roundabout'
    if t.get('oneway')=='-1': ow=True;o.refs=refs[::-1];o.p=p[::-1]
    o.ow=ow
    L=int(num(t.get('lanes'),0)) or (o.cls if ow else max(2,o.cls))
    if ow:o.lf,o.lb=L,0
    else:
        o.lb=int(num(t.get('lanes:backward'),0)) or max(1,L//2);o.lf=int(num(t.get('lanes:forward'),0)) or max(1,L-o.lb)
    o.lw=3.4 if o.cls>=3 else 3.2
    park=2.1 if o.h in('residential','unclassified','living_street') and not o.bridge else 0
    o.park=park
    o.w=(o.lf+o.lb)*o.lw+0.7+park*(1 if ow else 2 if (o.lf+o.lb)<=2 else 0)
    roads.append(o)
log('roads',len(roads))
# ---------- elevation: find grade-separated crossings
LS=[LineString(o.p) for o in roads]; tr=STRtree(LS)
adj=collections.defaultdict(list); pos={}
for k,o in enumerate(roads):
    if o.tunnel: continue
    for a,b,pa,pb in zip(o.refs,o.refs[1:],o.p,o.p[1:]):
        d=math.dist(pa,pb);adj[a].append((b,d,k));adj[b].append((a,d,k));pos[a]=pa;pos[b]=pb
need={}
def req(n,h):
    if h>need.get(n,0): need[n]=h
cross=0
for k,o in enumerate(roads):
    if not o.bridge or o.tunnel: continue
    s=set(o.refs)
    for m in tr.query(LS[k]):
        q=roads[m]
        if q.tunnel or m==k or s&set(q.refs) or q.layer>=o.layer: continue
        x=LS[k].intersection(LS[m])
        if x.is_empty: continue
        c=x.centroid; cross+=1
        for r,p in zip(o.refs,o.p): req(r,max(0,6.0-0.05*max(0,c.distance(Point(p))-12)))
    # over river: modest clearance
    if LS[k].intersects(river):
        for r,p in zip(o.refs,o.p):
            if river.contains(Point(p)): req(r,2.0)
log('grade crossings',cross)
off=collections.defaultdict(float);hq=[(-h,n) for n,h in need.items()];heapq.heapify(hq)
while hq:
    h,n=heapq.heappop(hq);h=-h
    if h<=off[n]: continue
    off[n]=h
    for b,d,k in adj[n]:
        g=0.055 if roads[k].cls>=2 or roads[k].bridge else 0.09
        nh=h-g*d
        if nh>off[b]+.05: heapq.heappush(hq,(-nh,b))
log('raised nodes',sum(v>.35 for v in off.values()))
# base height for nodes: over water interpolate bank heights
from functools import lru_cache
bank=river.boundary
def basey(x,z):
    p=Point(x,z)
    return terr(x,z)
nodey={n:basey(*pos[n])+off[n] for n in pos}
# smooth bridge decks: relax heights of raised nodes
for it in range(60):
    for n in list(off):
        if off[n]>.4 and len(adj[n])==2:
            (a,da,_),(b,db,_)=adj[n]
            m=(nodey[a]*db+nodey[b]*da)/(da+db+1e-6)
            nodey[n]=max(nodey[n]*.6+m*.4, terr(*pos[n])+off[n]*.8 if off[n]>4.5 else -1e9)
# densified centreline samples for every road, with y; flag elevated
wetb=river.buffer(5);shapely.prepare(wetb)
CL=[]  # per road list of (x,z,y,el)
for o in roads:
    out=[]
    for j in range(len(o.p)-1):
        a,b=o.p[j],o.p[j+1];d=math.dist(a,b);n=max(1,int(d//6)+1)
        ya=nodey.get(o.refs[j],terr(*a));yb=nodey.get(o.refs[j+1],terr(*b));ea=off.get(o.refs[j],0);eb=off.get(o.refs[j+1],0)
        for s in range(n+(j==len(o.p)-2)):
            f=s/n;x=a[0]+(b[0]-a[0])*f;z=a[1]+(b[1]-a[1])*f;e=ea+(eb-ea)*f
            y=ya+(yb-ya)*f if e>.02 else terr(x,z)
            el=e>.35 and not o.tunnel
            if e<=.35 and e>.02: y=terr(x,z)+e*0
            if o.bridge and not o.tunnel: # a straight bridge can have no map point over the water
                y=max(terr(x,z),ya+(yb-ya)*f);el=el or wetb.contains(Point(x,z)) or y-terr(x,z)>.35
            out.append((x,z,y,el))
    o.s=out
# ---------- polygons
def buf(l,w,cap=2): return l.buffer(w/2,quad_segs=3,cap_style=cap,join_style=1)
surf=[];deck=[]
for o in roads:
    run=[];last=None
    def flush():
        if len(run)>1:
            g=buf(LineString([q[:2] for q in run]),o.w,1 if not o.tunnel else 2)
            (deck if last else surf).append(g)
    for q in o.s:
        if last is not None and q[3]!=last and run:
            run.append(q);flush();run=[run[-1]]
        run.append(q);last=q[3]
    flush()
bld=[(i,g,t) for i,g,t in A if 'building' in t and t['building']not in('no','roof') and not t.get('location')=='underground' and num(t.get('min_height'),0)<2.5 and num(t.get('building:min_level'),0)<1]
BU=unary_union([g.buffer(.4) for i,g,t in bld])
deckroad=unary_union(deck)
road=unary_union(surf).buffer(3.5,quad_segs=3).buffer(-3.5,quad_segs=3)
road=road.difference(river).difference(BU).buffer(-.6).buffer(.6).intersection(R)
road=unary_union([p for p in polys(road) if p.area>40]).simplify(.12)
log('road area',road.area,'deck',deckroad.area)
FOOT={'footway','path','steps','pedestrian','cycleway','living_street'}
foots=[];svc=[]
for i,refs,c,t in ways:
    h=t.get('highway')
    if h not in FOOT and h!='service': continue
    if t.get('indoor')=='yes' or t.get('tunnel') in('yes','culvert') or num(t.get('layer'),0)<0 or num(t.get('level'),0)<0 or t.get('location')=='underground': continue
    l=LineString([P(*q) for q in c])
    if not l.intersects(R): continue
    (svc if h=='service' else foots).append((i,refs,l,t))
paths=unary_union([l.buffer(num(t.get('width'),2.4)/2,cap_style=2) for i,r,l,t in foots if not t.get('bridge')])
svcp=unary_union([l.buffer(2.1 if t.get('service')=='driveway' else 2.6,cap_style=2) for i,r,l,t in svc])
pedst=unary_union([l.buffer(4.5,cap_style=2) for i,r,l,t in foots if t['highway']=='pedestrian']+[g for i,g,t in A if t.get('highway')=='pedestrian' or t.get('area:highway')=='pedestrian' or (t.get('place')=='square')])
log('paths')
grn=[];wood=[]
for i,g,t in A:
    if t.get('landuse')in('grass','flowerbed','village_green') or t.get('leisure')in('garden','park') or t.get('natural')in('wood','scrub','shrubbery','grassland'):
        grn.append(g)
        if t.get('natural')=='wood': wood.append(g)
sett=unary_union([g for i,g,t in A if t.get('surface')in('sett','cobblestone','unhewn_cobblestone') and ('highway' in t or 'place' in t or 'area:highway' in t)]+[l.buffer(4) for i,r,l,t in foots+svc if t.get('surface')=='sett'])
redsq=[g for i,g,t in A if t.get('name')=='Красная площадь'];log('redsq',[round(g.area) for g in redsq])
sett=unary_union([sett]+redsq)
land=R.difference(river).difference(unary_union(ponds))
road=road.difference(unary_union(redsq))
green=unary_union(grn).difference(paths).difference(svcp).difference(pedst).buffer(-.3).buffer(.3)
rest=land.difference(road)
green=green.intersection(rest).difference(sett)
rest=rest.difference(green)
sett=sett.intersection(rest);rest=rest.difference(sett)
ped=pedst.intersection(rest);rest=rest.difference(ped)
walk=unary_union([unary_union(surf).buffer(7.5),river.buffer(9)]).intersection(rest)
yard=rest.difference(walk)
Ls={}
for n,g in (('road',road),('walk',walk),('yard',yard),('green',green),('sett',sett),('ped',ped)):
    g=unary_union([p for p in polys(g.simplify(.15)) if p.area>1.5]);Ls[n]=g;log(n,round(g.area),'polys',len(polys(g)),'verts',sum(len(p.exterior.coords)+sum(len(h.coords) for h in p.interiors) for p in polys(g)))
pickle.dump(dict(R=R,roads=[o.__dict__ for o in roads],river=river,ponds=ponds,layers=Ls,deckroad=deckroad,BU=BU,foots=foots,svc=svc,wood=wood,off=dict(off),nodey=nodey,pos=pos,redsq=redsq,bld=bld,A=A,svcp=svcp,paths=paths),open('osm/s1.pkl','wb'))
log('saved')
