import pickle,sys,math,collections,json,gzip,struct,time
sys.path.insert(0,'tools')
from proj import *
import numpy as np,shapely
from shapely.geometry import *
from shapely.geometry.polygon import orient
class O: pass
T0=time.time()
def log(*a): print(f'[{time.time()-T0:5.1f}]',*a,flush=True)
s1=pickle.load(open('osm/s1.pkl','rb'));s2=pickle.load(open('osm/s2.pkl','rb'));s3=pickle.load(open('osm/s3.pkl','rb'));s4=pickle.load(open('osm/s4.pkl','rb'))
R=s1['R']
CS=200;X0=-2600;Z0=-3000;NX=28;NZ=29;U=50  # 2cm units
OUT=sys.argv[1]
secs={};blob=[];pos_=0
def add(name,arr):
    global pos_
    arr=np.asarray(arr);b=arr.tobytes();pad=(-len(b))%4;secs[name]=[arr.dtype.name,pos_,len(arr)];blob.append(b+b'\0'*pad);pos_+=len(b)+pad
def polys(g):
    if g.is_empty: return []
    if g.geom_type=='Polygon': return [g]
    return [p for q in getattr(g,'geoms',[]) for p in polys(q)]
def lines(g):
    if g.is_empty: return []
    if g.geom_type in('LineString','LinearRing'): return [LineString(g.coords)]
    return [p for q in getattr(g,'geoms',[]) for p in lines(q)]
def q(v): return int(round(v*U))
def ring(o,c,x0,z0,close=True):
    c=list(c)
    if close: c=c[:-1]
    r=[(q(x-x0),q(z-z0)) for x,z,*_ in c];r2=[r[0]]
    for p in r[1:]:
        if p!=r2[-1]: r2.append(p)
    if close and len(r2)>1 and r2[-1]==r2[0]: r2.pop()
    if len(r2)<(3 if close else 2): return False
    o.append(len(r2))
    for a,b in r2:o+=[a,b]
    return True
LAY=dict(road=0,walk=1,yard=2,green=3,sett=4,ped=5)
G=collections.defaultdict(lambda:[0,[]]);Cb=collections.defaultdict(lambda:[0,[]]);Mk=collections.defaultdict(lambda:[0,[]])
def cells(b):
    for cz in range(int((b[1]-Z0)//CS),int((b[3]-Z0)//CS)+1):
        for cx in range(int((b[0]-X0)//CS),int((b[2]-X0)//CS)+1):
            if 0<=cx<NX and 0<=cz<NZ: yield cx,cz
for n,l in LAY.items():
    for p in polys(s1['layers'][n]):
        for cx,cz in cells(p.bounds):
            x0,z0=X0+cx*CS,Z0+cz*CS
            for w in polys(p.intersection(box(x0,z0,x0+CS,z0+CS))):
                if w.area<.4: continue
                o=[];k=0;w=orient(w,1.0)
                if not ring(o,w.exterior.coords,x0,z0): continue
                k=1
                for h in w.interiors:
                    if ring(o,h.coords,x0,z0):k+=1
                g=G[cx+cz*NX];g[0]+=1;g[1]+=[l,k]+o
def linecells(c,store,head):
    l=LineString(c)
    for cx,cz in cells(l.bounds):
        x0,z0=X0+cx*CS,Z0+cz*CS
        for w in lines(l.intersection(box(x0,z0,x0+CS,z0+CS))):
            if w.length<.3: continue
            o=[]
            if ring(o,w.coords,x0,z0,False): g=store[cx+cz*NX];g[0]+=1;g[1]+=head+o
for c in s2['curbs']: linecells(c,Cb,[])
for ty,w,c in s2['M']: linecells(c,Mk,[ty,int(w*100)])
for a,b,c,d in s2['SL']: linecells([(a,b),(c,d)],Mk,[2,40])
log('ground cells',len(G))
def rgb(c): return (c[0]<<8|c[1])-32768 , c[2]
RS=dict(flat=0,inset=1,gabled=2,hipped=3,pyramidal=4,dome=5,onion=6,round=7,skillion=8,cone=9,mansard=2,gambrel=7,saltbox=2,apse_gabled=2,gabled_row=2);RS['half-dome']=5;RS['half-hipped']=3;RS['quadruple_saltbox']=3;RS['side_hipped']=3
Bd=collections.defaultdict(lambda:[0,[]]);lm=[]
cl=lambda v:max(-32767,min(32767,int(round(v))))
for i,x in enumerate(s3['S']):
    p=x['p'];c=p.centroid;cx=int((c.x-X0)//CS);cz=int((c.y-Z0)//CS)
    if not(0<=cx<NX and 0<=cz<NZ): continue
    x0,z0=X0+cx*CS,Z0+cz*CS
    o=[x['st'],x['part'],cl((x['base']-100)*100),cl(x['mn']*100),cl(x['h']*100),RS.get(x['rs'],0),cl(x['rh']*100),cl(x['lv']*10),x['seed']-32768,*rgb(x['c']),*rgb(x['rc']),cl(x['rd'] if x['rd'] is not None else -1),1 if x['ori']=='across' else 0]
    rs=[];k=0
    for r,f in zip([p.exterior]+list(p.interiors),x['fl']):
        co=list(r.coords)[:-1];rr=[];ff=[]
        for (a,b),e in zip(co,f):
            v=(cl((a-x0)*U),cl((b-z0)*U))
            if rr and rr[-1]==v: continue
            rr.append(v);ff.append(e)
        if len(rr)<3: continue
        rs+=[len(rr)]+[w for v in rr for w in v]+ff;k+=1
    if not k: continue
    o+=[k]+rs
    ins=x.get('ins',[]);o.append(len(ins))
    for h,qs in ins:
        o+=[int(h*100),len(qs)]
        for w in qs:
            w=orient(w,1.0);t=[];k=0
            for r in [w.exterior]+list(w.interiors):
                if ring(t,r.coords,x0,z0):k+=1
            o+=[k]+t
    b=Bd[cx+cz*NX];b[0]+=1;b[1]+=o
for nm,st in(('g',G),('c',Cb),('m',Mk),('b',Bd)):
    A=[];ix=[]
    for k in range(NX*NZ):
        ix.append(len(A))
        if k in st: A+= [st[k][0]]+st[k][1]
        else: A+=[0]
    add(nm,np.array(A,np.int16));add(nm+'i',np.array(ix,np.int32));log(nm,len(A)*2//1024,'KB')
H=np.load('dem/h.npy');add('h',np.round((H-100)*100).astype(np.int16).ravel())
def f32(n,a): add(n,np.array(a,np.float32).ravel())
i16=lambda n,a:add(n,np.array(a,np.int16).ravel())
Tz=[];
for x,z,k,sz in s4['T']: Tz+=[cl(x*10),cl(z*10),k,int(sz*100)]
i16('tree',Tz)
o=s4['out'];ang=lambda a:int(((a+math.pi)%(2*math.pi)-math.pi)*10000)
for k in('bench','bin','fountain','flag','bollard','post','bike'): i16('p_'+k,[v for r in o.get(k,[]) for v in(cl(r[0]*10),cl(r[1]*10),ang(r[2]))])
i16('p_lamp',[v for r in o['lamp'] for v in(cl(r[0]*10),cl(r[1]*10),ang(r[2]),r[3])])
i16('sig',[v for r in s4['SGN'] for v in(cl(r[0]*10),cl(r[1]*10),ang(r[2]),r[3],r[4],r[5])])
i16('xw',[v for r in s2['Xw'] for v in(*[cl(q*10) for q in r[:4]],r[4],r[5])])
i16('park',[v for r in s2['park']+s4['lots'] for v in(cl(r[0]*10),cl(r[1]*10),ang(r[2]))])
F=[]
for k,h,c in s4['F']: F+=[k,int(h*100),len(c)]+[cl(v*10) for p in c for v in p]
i16('fence',F)
i16('bank',[v for c in s4['bank'] for v in [len(c)]+[cl(w*10) for p in c for w in p]])
i16('tram',[v for r,c in s4['tram'] for v in [len(c)]+[cl(w*10) for p in c for w in p]])
# ped graph
i16('pn',[cl(v*10) for p in s4['NP'] for v in p])
E=[]
for a,b,m,f,sg,ph in s4['PE']: E+=[a,b,f,sg,ph,len(m)]+[cl(v*10) for p in m for v in p]
i16('pe',E)
# traffic graph
i16('tn',[cl(v*10) for p in s2['npos'] for v in p]);E=[]
nm=sorted({e['nm'] for e in s2['E'] if e['nm']});ni={n:i for i,n in enumerate(nm)}
for e in s2['E']:
    E+=[e['a'],e['b'],e['n'],cl(e['o0']*100),cl(e['lw']*100),e['cls'],e['sg'],e['ph'],1 if e['ok'] else 0,cl(e['ta']*100),cl(e['tb']*100),ni.get(e['nm'],-1),cl(e['w']*100),len(e['p'])]
    for p in e['p']: E+=[cl(p[0]*10),cl(p[1]*10),cl((p[2]-100)*100),1 if p[3] else 0]
i16('te',E)
i16('ctl',[v for c in s2['C'] for v in(cl(c['x']*10),cl(c['z']*10))])
# decks
dk=[];dv=[];dt=[];dr=[];drl=[]
WY=100
for d in s2['D']:
    dk.append(dict(n=d['n'],foot=d['foot'],v0=len(dv)//4,nv=len(d['V']),t0=len(dt),nt=len(d['T'])*3,x0=d['x0'],z0=d['z0'],nx=d['nx'],nz=d['nz'],r0=len(dr),pil=[[round(v,1) for v in p] for p in d['pil']],rl0=len(drl)))
    for (x,y,z),l in zip(d['V'],d['L']): dv+=[x,y,z,l]
    for t in d['T']: dt+=list(t)
    dr+=[r-5000 if r else -32768 for r in d['ras']]
    for pts,th,fl in d['rails']:
        drl.append(len(pts))
        for (x,y,z),t,f in zip(pts,th,fl+[0]): drl+=[x,y,z,t,f]
    dk[-1]['rl1']=len(drl)
f32('dv',dv);add('dt',np.array(dt,np.uint16));i16('dr',dr);f32('drl',drl)
dm=[]
for ty,w,c in s2['deckM']: dm+=[ty,w,len(c)]+[v for p in c for v in p]
f32('dm',dm)
# water
def wp(ps,y=None):
    a=[]
    for p in ps:
        a+=[1+len(p.interiors)]
        for r in [p.exterior]+list(p.interiors): c=list(r.coords)[:-1];a+=[len(c)]+[cl(v*8) for w in c for v in w]
    return a
raw=pickle.load(open('osm/raw.pkl','rb'))[2]
pg=lambda g:shapely.transform(g,lambda c:np.column_stack([(c[:,0]-LON0)*KX,-(c[:,1]-LAT0)*KY]))
big=shapely.union_all([pg(g).buffer(0) for i,f,g,t in raw if t.get('natural')=='water' and (t.get('water')in('river','canal') or g.area*7e9>60000)]).simplify(.3).intersection(box(-4000,-4000,4000,4000))
i16('river',wp(polys(big)));i16('pond',wp([p.simplify(.2) for p in s1['ponds']]))
# far buildings
tall=pickle.load(open('osm/tall.pkl','rb'))
def num(v):
    try:return float(str(v).replace('m','').replace(',','.').split(';')[0])
    except:return 0
fr=[];nf=0;Rb=R.buffer(-5);shapely.prepare(Rb)
def far(p,h,mn=0):
    global nf
    if h>320: h=h
    p=orient(p.simplify(1.2 if p.area<4000 else 2),1.0)
    if p.geom_type!='Polygon' or p.is_empty: return
    c=list(p.exterior.coords)[:-1]
    if len(c)<3: return
    fr.extend([cl(h*20) if h<1600 else 32000,cl(mn*20),len(c)]+[cl(v*2) for w in c for v in w]);nf+=1
ids=set()
bp=[pg(g) for i,f,g,t in tall if 'building:part' in t];bt=shapely.STRtree(bp)
for i,f,g,t in tall:
    p=pg(g);c=p.centroid
    if Rb.contains(c): continue
    ids.add((i,f))
    h=num(t.get('height'))or num(t.get('building:levels'))*3.1
    if 'building:part' not in t and 'building' in t and len(bt.query(p,predicate='contains'))>0: continue
    for w in polys(p):
        if w.area>(60 if math.hypot(c.x,c.y)<6000 else 150) or h>150: far(w,h,num(t.get('min_height')))
log('tall far',nf)
for i,f,g,t in raw:
    if 'building' not in t or (i,f) in ids or g.area*7e9<180: continue
    p=pg(g);c=p.centroid
    if Rb.contains(c): continue
    h=num(t.get('height')) or num(t.get('building:levels'))*3.5 or 9
    for w in polys(p): far(w,h)
log('far total',nf)
i16('far',fr)
i16('ring',[cl(v*4) for p in R.exterior.coords for v in p])
i16('rq',[cl(v*8) for p in s1['redsq'][0].exterior.coords for v in p])
cats=sorted({q_[4] for q_ in s3['signs']})
i16('sign',[v for r in s3['signs'] for v in(cl(r[0]*10),cl(r[1]*10),int(r[2]*1000),int(r[3]*1000),cats.index(r[4]),r[5]%30000)])
names=[[round(p.centroid.x),round(p.centroid.y),n,round(t-b)] for p,b,t,k,n in s3['fp'] if n and p.area>250]
# street name lookup from edges is via 'nm'
meta=dict(CS=CS,X0=X0,Z0=Z0,NX=NX,NZ=NZ,U=U,HX=3600,HS=16,HN=451,waterY=120.3,secs=secs,streets=nm,cats=cats,decks=dk,stops=[[round(a,1),round(b,1),round(c,3),n] for a,b,c,n in o['stop']],metro=[[round(a,1),round(b,1),round(c,3),n,int(i)] for a,b,c,n,i in o['metro']],stations=[[a,round(b),round(c),d] for a,b,c,d in s4['st']],statue=[[round(a,1),round(b,1),round(c,3),n,k] for a,b,c,n,k in o['statue']],adv=[[round(a,1),round(b,1),round(c,3),n] for a,b,c,n in o['adv']],names=names)
hj=json.dumps(meta,ensure_ascii=False,separators=(',',':')).encode();hj+=b' '*((-len(hj))%4)
data=struct.pack('<4sI',b'MSK1',len(hj))+hj+b''.join(blob)
open(OUT,'wb').write(gzip.compress(data,9,mtime=0))
log('raw',len(data)//1024,'KB gz',len(gzip.compress(data,9))//1024,'KB')
for k,v in secs.items(): print(k,v[2],end='; ')
