import pickle,sys,math,collections,random,time,re
sys.path.insert(0,'tools')
from proj import *
import numpy as np,shapely
from shapely.geometry import *
from shapely.ops import unary_union
from shapely import STRtree
random.seed(11);T0=time.time()
def log(*a): print(f'[{time.time()-T0:5.1f}]',*a,flush=True)
class O: pass
s=pickle.load(open('osm/s1.pkl','rb'));s2=pickle.load(open('osm/s2.pkl','rb'));s3=pickle.load(open('osm/s3.pkl','rb'))
nodes,ways,_=pickle.load(open('osm/raw.pkl','rb'));del _
R=s['R'];river=s['river'];L=s['layers'];road=L['road'];BU=s['BU']
for g in(R,river,road,BU): shapely.prepare(g)
def polys(g):
    if g.is_empty: return []
    if g.geom_type=='Polygon': return [g]
    return [p for q in getattr(g,'geoms',[]) for p in polys(q)]
def lines(g):
    if g.is_empty: return []
    if g.geom_type in('LineString','LinearRing'): return [LineString(g.coords)]
    return [p for q in getattr(g,'geoms',[]) for p in lines(q)]
rb=road.boundary;RL=STRtree(RP:=[LineString([a,b]) for g in lines(rb) for a,b in zip(g.segmentize(12).coords,g.segmentize(12).coords[1:])])
wet=unary_union([river]+s['ponds']).buffer(.5);shapely.prepare(wet)
deck=unary_union([d['poly'] for d in s2['D']]).buffer(.5);shapely.prepare(deck)
free=lambda x,z:R.contains(p:=Point(x,z)) and not road.contains(p) and not BU.contains(p) and not wet.contains(p)
def sp(t):
    g=(t.get('genus','')+t.get('species','')+t.get('genus:ru','')+t.get('species:ru','')+t.get('taxon','')).lower()
    if any(k in g for k in('picea','ель','abies','larix','pinus','thuja','туя')) or t.get('leaf_type')=='needleleaved': return 2
    if 'betula' in g or 'берез' in g: return 1
    return 0
T=[];occ=set()
def tree(x,z,k,size=None,force=False,md=2.4):
    c=(int(x//md),int(z//md))
    if any((c[0]+a,c[1]+b) in occ for a in(-1,0,1) for b in(-1,0,1)) and not force: return
    if not free(x,z): return
    occ.add(c);T.append((x,z,k,size or .8+random.random()*.45))
for i,lo,la,t in nodes:
    if t.get('natural')=='tree': tree(*P(lo,la),sp(t),md=2.4)
log('mapped trees',len(T))
for i,refs,c,t in ways:
    if t.get('natural')=='tree_row':
        l=LineString([P(*q) for q in c]);d=2
        while d<l.length: p=l.interpolate(d);tree(p.x,p.y,sp(t));d+=6.5
def scatter(g,dens,kinds):
    x0,z0,x1,z1=g.bounds;shapely.prepare(g)
    for _ in range(int(g.area/dens)):
        x,z=random.uniform(x0,x1),random.uniform(z0,z1)
        for _ in range(6):
            if g.contains(Point(x,z)): break
            x,z=random.uniform(x0,x1),random.uniform(z0,z1)
        else: continue
        tree(x,z,random.choice(kinds),md=3.2)
for g in s['wood']:
    for p in polys(g.intersection(R)):
        if p.area>40: scatter(p,55,[0,0,0,0,1,1,2])
tt=STRtree([Point(a,b) for a,b,*_ in T])
for i,g,t in s['A']:
    if t.get('leisure') in('park','garden') or t.get('landuse')=='grass':
        for p in polys(g.intersection(R)):
            if p.area<150: continue
            n=len(tt.query(p,predicate='contains'))
            if n<p.area/260: scatter(p,300,[0,0,0,1,1,2])
log('trees',len(T),collections.Counter(q[2] for q in T))
foots=s['foots'];FL=[f[2] for f in foots];FT=STRtree(FL)
def facing(x,z):
    k=FT.nearest(Point(x,z));p=FL[k].interpolate(FL[k].project(Point(x,z)));return math.atan2(p.y-z,p.x-x)
def curbdir(x,z):  # nearest road boundary normal pointing to road
    k=RL.nearest(Point(x,z));l=RP[k];p=l.interpolate(l.project(Point(x,z)));d=math.dist((x,z),(p.x,p.y));a=math.atan2(p.y-z,p.x-x);return a,d,(p.x,p.y)
out=collections.defaultdict(list)
for i,lo,la,t in nodes:
    x,z=P(lo,la);p=Point(x,z)
    if not R.contains(p): continue
    def nm(): return t.get('name','')
    if t.get('level') and float(re.match(r'-?\d+',t['level']+'0').group(0) if re.match(r'-?\d+',t['level']) else 0)<0: continue
    ok=free(x,z) or deck.contains(p)
    if t.get('amenity')=='bench' and ok:
        out['bench'].append((x,z,math.radians(float(t['direction'])-90) if str(t.get('direction','')).isdigit() else facing(x,z)))
    elif t.get('amenity')=='waste_basket' and ok: out['bin'].append((x,z,0))
    elif t.get('highway')=='street_lamp' and ok: a,d,_=curbdir(x,z);out['lamp'].append((x,z,a if d<8 else facing(x,z),0 if d<6 else 1))
    elif t.get('highway')=='bus_stop': 
        a,d,q=curbdir(x,z)
        if d<14: 
            x2,z2=q[0]-math.cos(a)*2.6,q[1]-math.sin(a)*2.6
            if free(x2,z2): out['stop'].append((x2,z2,a,nm()))
    elif t.get('amenity')=='fountain': out['fountain'].append((x,z,0))
    elif t.get('man_made')=='flagpole': out['flag'].append((x,z,0))
    elif t.get('barrier')=='bollard' and ok: out['bollard'].append((x,z,0))
    elif t.get('amenity')=='post_box' and ok: out['post'].append((x,z,facing(x,z)))
    elif t.get('advertising') and ok: a,d,_=curbdir(x,z);out['adv'].append((x,z,a,t['advertising']))
    elif t.get('amenity') in('bicycle_parking','kick-scooter_parking') and ok: out['bike'].append((x,z,facing(x,z)))
    elif t.get('railway')=='subway_entrance' : out['metro'].append((x,z,facing(x,z),nm(),BU.contains(p)))
    elif t.get('historic') in('monument','memorial') or t.get('tourism')=='artwork':
        k=t.get('memorial') or t.get('artwork_type') or t.get('historic')
        if ok and k in('statue','sculpture','monument','bust','obelisk','stele','memorial'): out['statue'].append((x,z,facing(x,z),nm(),k))
        elif k=='plaque': pass
log({k:len(v) for k,v in out.items()})
# metro stations
st=[(t.get('name',''),*P(lo,la),t.get('colour','')) for i,lo,la,t in nodes if t.get('railway')=='station' and t.get('station')=='subway']
log('stations',len(st),[q[0] for q in st][:80])
# synthetic lamps along curbs
XU=s2['XU'].buffer(1.5);shapely.prepare(XU);svcb=s['svcp'].buffer(1.2);shapely.prepare(svcb)
lt=[(q[0],q[1]) for q in out['lamp']];lk=collections.defaultdict(list)
for q in lt: lk[(int(q[0]//20),int(q[1]//20))].append(q)
def nearl(x,z,d): return any(math.dist((x,z),q)<d for a in(-1,0,1,2,-2) for b in(-1,0,1,2,-2) for q in lk[(int(x//20)+a,int(z//20)+b)])

for sidei,o in enumerate(s['roads']):
    if o['tunnel']: continue
    l=LineString(o['p'])
    big=o['cls']>=2
    for sd in(1,-1):
        d=8 if sd>0 else 22
        while d<l.length-3:
            p=l.interpolate(d);q=l.interpolate(d+.5);dx,dz=q.x-p.x,q.y-p.y;h=math.hypot(dx,dz) or 1;dx/=h;dz/=h
            for r in(o['w']/2+1.0,o['w']/2+1.8):
                x=p.x-dz*r*sd;z=p.y+dx*r*sd;P0=Point(x,z)
                if (free(x,z) or deck.contains(P0) and not road.contains(P0)) and not XU.contains(P0) and not svcb.contains(P0) and not nearl(x,z,24 if big else 19):
                    out['lamp'].append((x,z,math.atan2(-dx*sd,dz*sd),0 if big else 2));lk[(int(x//20),int(z//20))].append((x,z));break
            d+=30 if big else 26
# park lamps along footpaths in green
gr=L['green'].buffer(3);shapely.prepare(gr)
for i,refs,l,t in foots:
    if l.length<20 or t.get('footway')in('crossing',): continue
    d=10
    while d<l.length:
        p=l.interpolate(d)
        if gr.contains(p):
            q=l.interpolate(d+.5);dx,dz=q.x-p.x,q.y-p.y;h=math.hypot(dx,dz) or 1;x=p.x-dz/h*2;z=p.y+dx/h*2
            if free(x,z) and not nearl(x,z,17): out['lamp'].append((x,z,math.atan2(-dx,dz),1));lk[(int(x//20),int(z//20))].append((x,z))
        d+=22
log('lamps',len(out['lamp']))
# signals: heads at approach + ped heads
SGN=[]
for k,e in enumerate(s2['E']):
    if e['sg']<0 or e['ln']<10: continue
    l=LineString([p[:2] for p in e['p']]);dd=l.length-e['tb'];p=l.interpolate(dd);q=l.interpolate(dd-1);dx,dz=p.x-q.x,p.y-q.y;h=math.hypot(dx,dz) or 1;dx/=h;dz/=h
    r=e['o0']+e['n']*e['lw']+(1.2 if e['road'].park and e['ow'] else 0)
    done=False
    for ex in(1.0,1.8,3.2):
        x=p.x-dz*(r+ex);z=p.y+dx*(r+ex)
        if not road.contains(Point(x,z)): done=True;break
    SGN.append((x,z,math.atan2(dz,dx),e['sg'],e['ph'],e['n']))
log('signals',len(SGN))
# fences
F=[];tc=STRtree([Point(0,0)])
KT={'fence':0,'wall':1,'retaining_wall':2,'hedge':3,'handrail':4,'guard_rail':4,'city_wall':5,'chain':6}
rdi=road.buffer(-.4);shapely.prepare(rdi)
for i,refs,c,t in ways:
    b=t.get('barrier')
    if b not in KT: continue
    try: lay=float(t.get('layer',0) or 0)
    except: lay=0
    if lay<0 : continue
    l=LineString([P(*q) for q in c])
    if not l.intersects(R): continue
    if t.get('barrier')=='city_wall': log('citywall',t.get('name'),t.get('height'),round(l.length))
    ho=re.match(r'[\d.]+',t.get('height',''));h=float(ho.group(0)) if ho and ho.group(0)!='.' else {0:1.9,1:2.2,2:1.0,3:1.1,4:1.0,5:9,6:.7}[KT[b]]
    ft=t.get('fence_type','')
    for g in lines(l.intersection(R).difference(rdi).difference(wet).simplify(.12)):
        if g.length<.8: continue
        k=KT[b]
        if k==0 and ft in('concrete','solid','metal_sheet','corrugated_metal'): k=1
        if k==0 and h<1.3: k=4
        F.append((k,h,[tuple(p) for p in g.coords]))
log('fences',len(F),collections.Counter(f[0] for f in F),sum(len(f[2]) for f in F))
# embankment parapets
mainbank=[]
for g in lines(river.buffer(.5).boundary.intersection(R).difference(deck.buffer(.3)).difference(road.buffer(.3))):
    if g.length>4: mainbank.append([tuple(p) for p in g.simplify(.3).coords])
# tram
tram=[]
for i,refs,c,t in ways:
    if t.get('railway')=='tram' and not t.get('tunnel') and not t.get('service'):
        l=LineString([P(*q) for q in c])
        if l.intersects(R): tram.append((refs,[P(*q) for q in c]))
log('tram',len(tram),sum(LineString(q[1]).length for q in tram))
# parking lots
lots=[]
for i,g,t in s['A']:
    if t.get('amenity')=='parking' and t.get('parking','surface') in('surface','street_side','lane') and R.contains(g):
        for p in polys(g):
            m=p.minimum_rotated_rectangle
            if m.geom_type!='Polygon': continue
            c=list(m.exterior.coords);a,b,d=c[0],c[1],c[2];W=math.dist(a,b);H=math.dist(b,d)
            if W<H: a,b,d=c[1],c[2],c[3];W,H=H,W
            if H<2 or W<4: continue
            ux,uz=(b[0]-a[0])/W,(b[1]-a[1])/W;vx,vz=(d[0]-b[0])/H,(d[1]-b[1])/H
            rows=[H/2] if H<8 else ([2.6,H-2.6] if H<20 else [2.6+k*8 for k in range(int((H-3)//8)+1)])
            per=H>=4.4 
            for r in rows:
                u=1.6
                while u<W-1.4:
                    x=a[0]+ux*u+vx*r;z=a[1]+uz*u+vz*r
                    if random.random()<.68 and p.contains(Point(x,z)) and not BU.contains(Point(x,z)): lots.append((x,z,math.atan2(vz,vx)+(math.pi if random.random()<.4 else 0) if per else math.atan2(uz,ux)))
                    u+=2.75 if per else 5.8
log('lot cars',len(lots))
# ---- pedestrian graph
PN={};PP=[];PE=[]
def pn(r,p):
    if r not in PN: PN[r]=len(PP);PP.append(p)
    return PN[r]
cnt=collections.Counter()
for i,refs,l,t in foots:
    for r in refs: cnt[r]+=1
    cnt[refs[0]]+=1;cnt[refs[-1]]+=1
CC=s2['C']
for i,refs,l,t in foots:
    c=list(l.coords)
    if t.get('highway')=='living_street' or t.get('access') in('private','no') and False: continue
    cr=t.get('footway')=='crossing';br=1 if t.get('bridge') else 0;stp=t['highway']=='steps'
    cur=[0]
    for k in range(1,len(refs)):
        cur.append(k)
        if cnt[refs[k]]>1:
            pts=[c[j] for j in cur];ln=sum(math.dist(a,b) for a,b in zip(pts,pts[1:]))
            mid=LineString(pts).interpolate(ln/2)
            if ln>.3 and R.contains(mid):
                sg=-1;ph=0
                if cr:
                    q=min(CC,key=lambda k:math.dist((mid.x,mid.y),(k['x'],k['z'])))
                    if math.dist((mid.x,mid.y),(q['x'],q['z']))<48 and q['ax'] is not None:
                        sg=CC.index(q);an=math.atan2(pts[-1][1]-pts[0][1],pts[-1][0]-pts[0][0]);ph=0 if abs((an-q['ax']+math.pi/2)%math.pi-math.pi/2)<math.pi/4 else 1
                bad=(not cr) and ln>4 and BU.contains(mid)
                if not bad: PE.append((pn(refs[cur[0]],pts[0]),pn(refs[k],pts[-1]),pts[1:-1],(1 if cr else 0)|(2 if br else 0)|(4 if stp else 0),sg,ph))
            cur=[k]
import networkx as nx
g=nx.Graph();g.add_edges_from((a,b) for a,b,*_ in PE)
comp=sorted(nx.connected_components(g),key=len,reverse=True);log('ped comps',[len(c) for c in comp[:8]],len(PP),len(PE))
keep=set().union(*[c for c in comp if len(c)>60])
PE=[e for e in PE if e[0] in keep and e[1] in keep]
mp={};NP=[]
for e in PE:
    for n in e[:2]:
        if n not in mp: mp[n]=len(NP);NP.append(PP[n])
PE=[(mp[a],mp[b],m,f,sg,ph) for a,b,m,f,sg,ph in PE]
log('ped graph',len(NP),len(PE))
pickle.dump(dict(T=T,out=dict(out),st=st,SGN=SGN,F=F,bank=mainbank,tram=tram,lots=lots,NP=NP,PE=PE),open('osm/s4.pkl','wb'))
