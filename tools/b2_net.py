# Stage 2: traffic graph, signals, crosswalks, markings, curbs, parking, decks
import pickle,sys,math,collections,random,time
sys.path.insert(0,'tools')
from proj import *
import numpy as np,shapely
from shapely.geometry import *
from shapely.ops import unary_union,nearest_points
from shapely import STRtree
import mapbox_earcut as earcut
random.seed(7);T0=time.time()
def log(*a): print(f'[{time.time()-T0:5.1f}]',*a,flush=True)
s=pickle.load(open('osm/s1.pkl','rb'));nodes,ways,areas=pickle.load(open('osm/raw.pkl','rb'));del areas
R=s['R'];river=s['river'];road=s['layers']['road'];pos=s['pos'];nodey=s['nodey'];off=s['off']
class O: pass
roads=[]
for d in s['roads']:
    o=O();o.__dict__=d;roads.append(o)
G=np.load('dem/h.npy');STEP=16;HX=3600
def terr(x,z):
    u=min(max((x+HX)/STEP,0),449.99);v=min(max((z+HX)/STEP,0),449.99);i,j=int(v),int(u);a,b=v-i,u-j
    return float((G[i,j]*(1-b)+G[i,j+1]*b)*(1-a)+(G[i+1,j]*(1-b)+G[i+1,j+1]*b)*a)
def polys(g):
    if g.is_empty: return []
    if g.geom_type=='Polygon': return [g]
    return [p for q in getattr(g,'geoms',[]) for p in polys(q)]
def lines(g):
    if g.is_empty: return []
    if g.geom_type in('LineString','LinearRing'): return [LineString(g.coords)]
    return [p for q in getattr(g,'geoms',[]) for p in lines(q)]
# ---- graph
use=[o for o in roads if not o.tunnel]
deg=collections.Counter();hw={}
for o in use:
    for a,b in zip(o.refs,o.refs[1:]): deg[a]+=1;deg[b]+=1
    for r in o.refs: hw[r]=max(hw.get(r,0),o.w/2)
ends=collections.Counter()
for o in use: ends[o.refs[0]]+=1;ends[o.refs[-1]]+=1
junc={n for n in deg if deg[n]!=2 or ends[n]>0}
segs=[]
for o in use:
    cur=[o.refs[0]]
    for r in o.refs[1:]:
        cur.append(r)
        if r in junc: segs.append((o,cur));cur=[r]
# merge degree-2 same-layout chains
inc=collections.defaultdict(list)
for k,(o,c) in enumerate(segs): inc[c[0]].append(k);inc[c[-1]].append(k)
alive=[True]*len(segs)
for n in list(junc):
    if deg[n]==2 and len(inc[n])==2 and inc[n][0]!=inc[n][1]:
        a,b=inc[n];oa,ca=segs[a];ob,cb=segs[b]
        if (oa.lf,oa.lb,oa.ow,oa.park,oa.w)!=(ob.lf,ob.lb,ob.ow,ob.park,ob.w): continue
        if ca[-1]==n and cb[0]==n: c=ca+cb[1:]
        elif cb[-1]==n and ca[0]==n: c=cb+ca[1:]
        elif not oa.ow and oa.lf==oa.lb:
            if ca[-1]==n and cb[-1]==n: c=ca+cb[::-1][1:]
            elif ca[0]==n and cb[0]==n: c=ca[::-1]+cb[1:]
            else: continue
        else: continue
        if c[0]==c[-1]: continue
        segs[a]=(oa,c);alive[b]=False
        inc[c[0]]=[a if x==b else x for x in inc[c[0]]];inc[c[-1]]=[a if x==b else x for x in inc[c[-1]]];inc[n]=[]
segs=[x for x,l in zip(segs,alive) if l]
nid={}
def N(r):
    if r not in nid: nid[r]=len(nid)
    return nid[r]
# directed edges
E=[]
def yat(r): return nodey[r] if off.get(r,0)>.05 else terr(*pos[r])
for o,c in segs:
    pts=[(pos[r][0],pos[r][1],yat(r),off.get(r,0)>.35) for r in c]
    fine=[pts[0]] # follow the ground between far-apart map points
    for p,q in zip(pts,pts[1:]):
        n=int(math.dist(p[:2],q[:2])//12)+1
        for i in range(1,n):
            f=i/n;x=p[0]+(q[0]-p[0])*f;z=p[1]+(q[1]-p[1])*f;y=p[2]+(q[2]-p[2])*f;t=terr(x,z);up=p[3] or q[3]
            if o.bridge: y=max(y,t);up=up or y-t>.35
            elif not up: y=t
            if abs(y-(fine[-1][2]+(q[2]-fine[-1][2])*(math.dist(fine[-1][:2],(x,z))/max(.1,math.dist(fine[-1][:2],q[:2])))))>.2: fine.append((x,z,y,up))
        fine.append(q)
    pts=fine
    ln=sum(math.dist(p[:2],q[:2]) for p,q in zip(pts,pts[1:]))
    if ln<.5: continue
    d0=(o.lb-o.lf)/2*o.lw
    ow1=o.lb==0
    if o.lf: E.append(dict(a=N(c[0]),b=N(c[-1]),p=pts,n=o.lf,o0=(-(o.lf*o.lw)/2-o.park/2 if ow1 else d0),lw=o.lw,cls=o.cls,w=o.w,ln=ln,nm=o.name,road=o,ra=c[0],rb=c[-1],ow=ow1))
    if o.lb: E.append(dict(a=N(c[-1]),b=N(c[0]),p=pts[::-1],n=o.lb,o0=-d0,lw=o.lw,cls=o.cls,w=o.w,ln=ln,nm=o.name,road=o,ra=c[-1],rb=c[0],ow=False))
log('edges',len(E),'nodes',len(nid))
# SCC
import networkx as nx
E2=E
g=nx.DiGraph();[g.add_edge(e['a'],e['b']) for e in E]
big=max(nx.strongly_connected_components(g),key=len)
for e in E: e['ok']=e['a'] in big and e['b'] in big
log('scc nodes',len(big),'edges ok',sum(e['ok'] for e in E))
npos=[None]*len(nid)
for r,i in nid.items(): npos[i]=pos[r]
# signals: cluster junction nodes
sig=[P(lo,la) for i,lo,la,t in nodes if t.get('highway')=='traffic_signals' or t.get('crossing')=='traffic_signals']
xsig=[P(lo,la) for i,lo,la,t in nodes if t.get('highway')=='crossing' and (t.get('crossing') in('traffic_signals',) or t.get('crossing:signals')=='yes')]
st=STRtree([Point(p) for p in sig+xsig])
ndeg=collections.Counter()
for e in E: ndeg[e['a']]+=1;ndeg[e['b']]+=1
nb=collections.defaultdict(set)
for e in E: nb[e['a']].add(e['b']);nb[e['b']].add(e['a'])
sigN={i for i,p in enumerate(npos) if len(nb[i])>=3 and len(st.query(Point(p).buffer(32),predicate='intersects'))>0}
par={i:i for i in sigN}
def f(i):
    while par[i]!=i: i=par[i]
    return i
for e in E:
    if e['a'] in sigN and e['b'] in sigN and e['ln']<48: par[f(e['a'])]=f(e['b'])
ctl={};C=[]
for i in sigN:
    r=f(i)
    if r not in ctl: ctl[r]=len(C);C.append(dict(n=[],ax=None))
    C[ctl[r]]['n'].append(i)
nctl={i:ctl[f(i)] for i in sigN}
for ci,c in enumerate(C):
    c['x']=sum(npos[i][0] for i in c['n'])/len(c['n']);c['z']=sum(npos[i][1] for i in c['n'])/len(c['n'])
def ang(e):  # direction at end
    p,q=e['p'][-2],e['p'][-1]
    return math.atan2(q[1]-p[1],q[0]-p[0])
inE=collections.defaultdict(list)
for k,e in enumerate(E): e['sg']=-1;e['ph']=0;inE[e['b']].append(k)
for ci,c in enumerate(C):
    ap=[k for i in c['n'] for k in inE[i] if not(E[k]['a'] in nctl and nctl[E[k]['a']]==ci and E[k]['ln']<48)]
    if not ap: continue
    m=max(ap,key=lambda k:(E[k]['cls'],E[k]['n']));ax=ang(E[m])
    c['ax']=ax
    for k in ap:
        d=abs((ang(E[k])-ax+math.pi/2)%math.pi-math.pi/2)
        E[k]['sg']=ci;E[k]['ph']=0 if d<math.pi/4 else 1
log('controllers',len(C),'signal edges',sum(e['sg']>=0 for e in E))
# trims
wn=collections.defaultdict(list)
for k,e in enumerate(E): wn[e['a']].append((k,e));wn[e['b']].append((k,e))
def dirv(e,n):
    p=e['p'] if e['a']==n else e['p'][::-1]
    a,b=p[0],p[1];d=math.dist(a[:2],b[:2]) or 1
    return ((b[0]-a[0])/d,(b[1]-a[1])/d)
for e in E:
    for key,n in(('ta',e['a']),('tb',e['b'])):
        v=dirv(e,n);t=0
        if len(nb[n])>=3 or (len(nb[n])==2 and False):
            for k,q in wn[n]:
                u=dirv(q,n);cr=abs(v[0]*u[1]-v[1]*u[0]);dt=v[0]*u[0]+v[1]*u[1]
                if cr>.35: t=max(t,q['w']/2/cr*.9+1.5+(3 if q['cls']>1 else 1.5))
        e[key]=min(t,e['ln']*.42,24)
# ---- crosswalks
SR=[LineString([p[:2] for p in o.s]) for o in use];tr=STRtree(SR)
junctree=STRtree([Point(npos[i]) for i in range(len(npos))])
Xw=[];seen=[]
deckroad=s['deckroad']
for i,refs,l,t in s['foots']:
    if t.get('footway')!='crossing': continue
    for g in lines(l.intersection(road)):
        if g.length<3.5 or g.length>45: continue
        c=g.centroid
        if any(math.dist((c.x,c.y),q)<5 for q in seen): continue
        a,b=g.coords[0],g.coords[-1]
        if math.dist(a,b)<3: continue
        near=[C[k] for k in range(len(C)) if math.dist((c.x,c.y),(C[k]['x'],C[k]['z']))<48]
        sg=-1;ph=0
        if near:
            q=min(near,key=lambda k:math.dist((c.x,c.y),(k['x'],k['z'])));sg=C.index(q)
            an=math.atan2(b[1]-a[1],b[0]-a[0])
            d=abs((an-(q['ax'] or 0)+math.pi/2)%math.pi-math.pi/2);ph=0 if d<math.pi/4 else 1  # ped walks parallel to phase traffic
        seen.append((c.x,c.y));Xw.append((a[0],a[1],b[0],b[1],sg,ph))
log('crosswalks',len(Xw))
XU=unary_union([LineString([(a,b),(c,d)]).buffer(2.6,cap_style=2) for a,b,c,d,*_ in Xw])
# ---- markings
M=[]
def strip(ty,l,w,ys=None):
    for g in lines(l):
        g=g.simplify(.05)
        if g.length<1.5: continue
        M.append((ty,w,[tuple(p) for p in g.coords]))
jd=[]
for i in range(len(npos)):
    if len(nb[i])>=3:
        ws=sorted([e['w'] for k,e in wn[i]],reverse=True);jd.append(Point(npos[i]).buffer(ws[0]/2+3.5 if len(ws)>1 else 0))
JD=unary_union(jd).union(XU.buffer(.6))
SL=[]
deckM=[]
def smp(e):
    return [(p[0],p[1]) for p in e['p']]
done=set()
for o,c in segs:
    l=LineString([pos[r] for r in c])
    if l.length<8: continue
    el=any(off.get(r,0)>.35 for r in c)
    def lane(dx): # right positive
        try: return l.offset_curve(-dx) if abs(dx)>.01 else l   # shapely left=+; z-down flips handedness
        except Exception: return LineString()
    out=[]
    n=o.lf+o.lb
    if o.lb==0:
        o0=-(o.lf*o.lw)/2-o.park/2
        for i in range(1,o.lf): out.append((1,.14,o0+i*o.lw))
        if o.park: out.append((1,.1,o0+o.lf*o.lw))
    else:
        d0=(o.lb-o.lf)/2*o.lw
        if n>=2 and (o.cls>1 or o.w>7):
            if n>=4: out+= [(0,.14,d0-.17),(0,.14,d0+.17)]
            else: out.append((0 if o.cls>1 else 1,.14,d0))
        for i in range(1,o.lf): out.append((1,.14,d0+i*o.lw))
        for i in range(1,o.lb): out.append((1,.14,d0-i*o.lw))
    for ty,w,dx in out:
        q=lane(-dx) # because z is south, right-hand (−dz,dx) equals shapely's left(+)
        q=q.difference(JD)
        for g in lines(q):
            if g.length<4: continue
            (deckM if el else M).append((ty,w,[tuple(p) for p in g.simplify(.04).coords]))
for e in E:
    if e['sg']>=0 and e['ln']>14:
        l=LineString([p[:2] for p in e['p']]);d=l.length-e['tb'];p=l.interpolate(d);q=l.interpolate(d-1)
        dx,dz=p.x-q.x,p.y-q.y;L=math.hypot(dx,dz) or 1;dx/=L;dz/=L;rx,rz=-dz,dx
        a=e['o0'];b=a+e['n']*e['lw']
        SL.append((p.x+rx*a,p.y+rz*a,p.x+rx*b,p.y+rz*b))
log('marks',len(M),'deck',len(deckM),'stop',len(SL))
# ---- curbs
cut=unary_union([s['svcp'].buffer(.8),XU])
cb=[]
for g in lines(road.boundary.difference(cut)):
    if g.length>1.2: cb.append([tuple(p) for p in g.coords])
log('curbs',len(cb),sum(len(c) for c in cb))
# ---- parking
Pk=[]
JP=unary_union([Point(npos[i]).buffer(13) for i in range(len(npos)) if len(nb[i])>=3]).union(XU.buffer(5)).union(s['svcp'].buffer(3.2))
shapely.prepare(JP);shapely.prepare(road)
for o in use:
    if not o.park: continue
    l=LineString(o.p)
    if l.length<20: continue
    sides=[1] if o.lb==0 else ([1,-1] if o.lf+o.lb<=2 else [])
    for sd in sides:
        d=6+random.random()*4
        while d<l.length-6:
            p=l.interpolate(d);q=l.interpolate(d+.5);dx,dz=q.x-p.x,q.y-p.y;L=math.hypot(dx,dz) or 1;dx/=L;dz/=L
            r=sd*(o.w/2-1.25);x=p.x-dz*r;z=p.y+dx*r
            if random.random()<.72 and not JP.contains(Point(x,z)) and road.contains(Point(x,z).buffer(.9)):
                Pk.append((x,z,math.atan2(dz*sd,dx*sd)))
            d+=6.1+random.random()*.8
log('parking',len(Pk))
# ---- decks
par={}
def fr(i):
    par.setdefault(i,i)
    while par[i]!=i: i=par[i]
    return i
runs=[]
for o in use:
    run=[]
    for q in o.s+[(0,0,0,None)]:
        if run and q[3]!=True:
            if q[3] is False: run.append(q)
            if len(run)>1: runs.append((o,run))
            run=[]
        elif q[3]: 
            run.append(q)
key=lambda q:(round(q[0],1),round(q[1],1))
for k,(o,r) in enumerate(runs):
    for q in (r[0],r[-1]): par[fr(('r',k))]=fr(key(q))
    for q in r: 
        if key(q) in par: par[fr(('r',k))]=fr(key(q))
grp=collections.defaultdict(list)
for k in range(len(runs)): grp[fr(('r',k))].append(k)
# foot bridges over water
fb=[]
mb={t.get('name'):g for i,g,t in s['A'] if t.get('man_made')=='bridge'}
for i,refs,l,t in s['foots']:
    if t.get('bridge') and l.intersects(river) and l.length>12 and t['highway'] in('footway','pedestrian'):
        if any(l.distance(LineString([q[:2] for q in r]))<9 for o,r in runs): continue
        fb.append((l,t))
log('foot bridges',[(t.get('name'),round(l.length)) for l,t in fb][:40], 'deck groups',len(grp))
D=[]
WY=120.3
def tri(poly):
    rings=[np.array(poly.exterior.coords)[:-1]]+[np.array(h.coords)[:-1] for h in poly.interiors]
    v=np.vstack(rings).astype(np.float64);e=np.cumsum([len(r) for r in rings]).astype(np.uint32)
    return v,earcut.triangulate_float64(v,e).reshape(-1,3)
def grid(poly,s=7):
    out=[];x0,z0,x1,z1=poly.bounds
    for i in range(int(x0//s),int(x1//s)+1):
        col=poly.intersection(box(i*s,z0-1,i*s+s,z1+1))
        for c in polys(col):
            a,b=c.bounds[1],c.bounds[3]
            for j in range(int(a//s),int(b//s)+1):
                out+=[p for p in polys(c.intersection(box(i*s-1,j*s,i*s+s+1,j*s+s))) if p.area>.02]
    return out
def mkdeck(rn,name,foot=False):
    rp=unary_union([LineString([q[:2] for q in r]).buffer(w/2,cap_style=2 if True else 1,join_style=1,quad_segs=3) for w,r in rn]).buffer(1.6).buffer(-1.6)
    sw=0 if foot else 2.3
    if sw:
        full=unary_union([LineString([q[:2] for q in r]).buffer(w/2+sw,cap_style=2,join_style=1,quad_segs=3) for w,r in rn]).buffer(1.6).buffer(-1.6)
        side=full.difference(rp).difference(road.buffer(.05)).buffer(-.2).buffer(.2)
        full=rp.union(side).buffer(.05)
    else: full=rp;side=Polygon()
    sg=[];
    for w,r in rn:
        for a,b in zip(r,r[1:]): sg.append((a,b))
    A0=np.array([a[:3] for a,b in sg]);B0=np.array([b[:3] for a,b in sg])
    def Y(x,z):
        d=B0[:,:2]-A0[:,:2];t=np.clip(((x-A0[:,0])*d[:,0]+(z-A0[:,1])*d[:,1])/np.maximum((d**2).sum(1),1e-6),0,1)
        px=A0[:,0]+d[:,0]*t-x;pz=A0[:,1]+d[:,1]*t-z;D2=px*px+pz*pz;y=A0[:,2]+(B0[:,2]-A0[:,2])*t
        w=1/(D2+4)**2;m=D2<(math.sqrt(D2.min())+6)**2
        return float((y*w*m).sum()/(w*m).sum())
    V=[];T=[];Lr=[]
    for lay,g,dy in((0,rp,0),(1,side,.15)):
        for p in polys(g):
            for q in grid(p.simplify(.05)):
                v,t=tri(q);b=len(V)
                for x,z in v: V.append((x,Y(x,z)+dy,z));Lr.append(lay)
                T+= [(a+b,c+b,d+b) for a,c,d in t]
    # outline rails
    rails=[]
    ends_=road.buffer(1.2)
    for p in polys(full):
        for ring in [p.exterior]+list(p.interiors):
            r=ring.segmentize(5)
            pts=[(x,Y(x,z)+(0 if foot else .15),z) for x,z in r.coords]
            thick=[]
            for x,y,z in pts:
                P0=Point(x,z);t=terr(x,z)
                if river.contains(P0):
                    db=river.boundary.distance(P0);u=max(0,1-db/45);thick.append(y-(1.0+(0 if foot else 2.6)*u*u))
                else: thick.append(t-.6 if y-t<3.6 else y-1.3)
            fl=[0 if ends_.contains(LineString([(a[0],a[2]),(b[0],b[2])])) else 1 for a,b in zip(pts,pts[1:])]
            rails.append(([(round(a,2),round(b,2),round(c,2)) for a,b,c in pts],[round(q,2) for q in thick],fl))
    pil=[]
    for w,r in rn:
        L=LineString([q[:2] for q in r]);d=14
        while d<L.length-10:
            p=L.interpolate(d);y=Y(p.x,p.y);t=terr(p.x,p.y)
            if y-t>4.6 and not road.buffer(1).contains(p) and not river.buffer(2).contains(p): pil.append((p.x,p.y,t-.5,y-1.2,min(1.1,w*.09)))
            d+=22
    x0,z0,x1,z1=full.bounds;gs=2;x0=math.floor(x0/gs)*gs;z0=math.floor(z0/gs)*gs
    nx_=int((x1-x0)/gs)+2;nz=int((z1-z0)/gs)+2;fb_=full.buffer(.8);shapely.prepare(fb_);rb_=rp.buffer(-.2);shapely.prepare(rb_)
    ras=[]
    for j in range(nz):
        for i in range(nx_):
            x,z=x0+i*gs,z0+j*gs;p=Point(x,z);ras.append(int(round((Y(x,z)+(0 if foot or rb_.contains(p) else .15))*50)) if fb_.contains(p) else 0)
    D.append(dict(n=name,foot=foot,V=V,T=T,L=Lr,rails=rails,pil=pil,x0=x0,z0=z0,gs=gs,nx=nx_,nz=nz,ras=ras,poly=full))
for k,ks in grp.items(): mkdeck([(runs[i][0].w,runs[i][1]) for i in ks],runs[ks[0]][0].name)
log('road decks',len(D))
# foot bridges: merge connected
ls=[l for l,t in fb];used=set()
for i,(l,t) in enumerate(fb):
    if i in used: continue
    g=[i];used.add(i);ch=True
    while ch:
        ch=False
        for j,(m,u) in enumerate(fb):
            if j not in used and any(m.distance(ls[q])<4 for q in g): g.append(j);used.add(j);ch=True
    rn=[]
    for j in g:
        l,t=fb[j];l=l.segmentize(6);r=[]
        # clearance: rises to +4.5 above bank, slope 10%
        e0=Point(l.coords[0]);e1=Point(l.coords[-1]);w=float(str(t.get('width','5')).split()[0].replace(',','.')) if str(t.get('width','5'))[0].isdigit() else 5
        for x,z in l.coords:
            r.append([x,z,None,True])
        rn.append((max(w,4.5),r))
    U=unary_union([ls[q] for q in g])
    crossR=[c for c in [U.intersection(LineString(o.p)) for o in use if LineString(o.p).intersects(U)] if not c.is_empty]
    ep=[Point(c) for q in g for c in(ls[q].coords[0],ls[q].coords[-1])]
    for w,r in rn:
        for q in r:
            p=Point(q[0],q[1]);de=min(p.distance(e) for e in ep if not river.buffer(3).contains(e)) if any(not river.buffer(3).contains(e) for e in ep) else 30
            b=[terr(e.x,e.y) for e in ep if not river.buffer(3).contains(e)] or [terr(q[0],q[1])]
            base=np.average([terr(e.x,e.y) for e in ep],weights=[1/(p.distance(e)+3) for e in ep])
            q[2]=float(base+min(5.8 if crossR else 1.0,de*.11))
    mkdeck(rn,fb[g[0]][1].get('name'),True)
log('all decks',len(D),sum(len(d['V']) for d in D),'verts',sum(len(d['ras']) for d in D),'raster')
for d in D: print(d['n'],d['foot'],len(d['V']),d['nx'],d['nz'],len(d['pil']))
pickle.dump(dict(E=E,npos=npos,C=C,Xw=Xw,M=M,deckM=deckM,SL=SL,curbs=cb,park=Pk,D=[{k:v for k,v in d.items()} for d in D],nctl=nctl,XU=XU),open('osm/s2.pkl','wb'))
