# Machines and things of the big set pieces -> assets/legv.bin + veh/*.webp, assets/legp.bin + tex/leg_c.webp, tex/leg_n.webp
# Loaded only when a mission needs them. Run from the folder holding glb/<id8>.glb (Objaverse, CC BY 4.0).
import sys,struct,json,gzip,re,numpy as np
sys.path.insert(0,'/home/user/ilias-the-great/tools')
import veh,props as A
from skin import Rig,qm
OUT='/home/user/ilias-the-great/assets/'
veh.C.update({
'tank':dict(f='c49c38d0',L=6.1,F='+Z',nowheel=1,ex='^Object_2',M=(12000,5000,1500)),
'tankt':dict(f='c49c38d0',L=6.87,F='+Z',nowheel=1,sel=lambda p:p['name'].startswith('Object_2'),M=(5000,2400,700)),
'plow':dict(f='e86a62f4',L=7.35,F='+Z',ex='Bed_Top',hue=1,M=(14000,6000,1900),add=('dfb95ecc','-Z',.62,(3.72,.78,0),'^ladle')),
'metrocar':dict(f='7feaead4',L=19.2,F='+X',nowheel=1,M=(16000,6000,1600)),
'volga21':dict(f='12c33688',L=4.81,F='+Z',M=(11000,5000,1800)),
'gazaa':dict(f='6695044a',L=5.33,F='+X',M=(12000,5000,1800)),
})
G=dict(
atm=dict(f='22ca75eb',h=1.55,lod=(4700,700)),chute=dict(f='92386c23',h=6.9,lod=(9000,1800)),hat=dict(f='7010557b',h=.27,lod=(575,)),
gram=dict(f='a7508a42',h=.78,lod=(4500,700)),horn=dict(f='ee600f20',h=7.4,lod=(5200,700)),light=dict(f='45dc771c',h=2.2,lod=(9000,1500)),c4=dict(f='43d3b6a9',h=.26,lod=(2600,300)),
cannon=dict(f='84d7315b',h=1.35,lod=(9000,1400)),samovar=dict(f='83499690',h=.52,lod=(3500,500)),ring=dict(f='1c3ba52c',h=5.6,lod=(2300,600)),hedge=dict(f='483a5b96',h=1.35,lod=(2600,300)),
chain=dict(f='e028c056',h=.16,lod=(900,160)),helm=dict(f='4033cea4',h=.19,lod=(1500,400)),fur=dict(f='1046cd56',h=.25,lod=(399,)),
)
def dog(): # a stray, posed from the animations of the model: standing, sniffing, and two gaits. The trot is the gallop calmed down halfway to standing.
    f='c6baa697';import copy
    g={n:Rig(f'glb/{f}.glb',i) for i,n in enumerate(a['name'] for a in Rig(f'glb/{f}.glb').j['animations'])};print({n:round(float(q.dur),2) for n,q in g.items()})
    run=next(q for n,q in g.items() if 'running' in n);idle=next(q for n,q in g.items() if n.endswith('idle'));sn=next(q for n,q in g.items() if 'sniff' in n)
    P=[('dog0',idle.pose(0))]+[(f'dogi{i}',idle.pose(idle.dur*i/6)) for i in range(0,6,2)]+[(f'dogr{i}',run.pose(run.dur*i/10)) for i in range(10)]+[(f'dogs{i}',sn.pose(sn.dur*i/8)) for i in range(8)]+[(f'dogw{i}',mixed(run,idle,run.dur*i/10,.46)) for i in range(10)]
    rest=np.vstack([p[0] for p in P[0][1]]);print('dog rest',rest.min(0),rest.max(0));foot=rest[:,1].min();k=.66/(rest[:,1].max()-foot);c=(rest.max(0)+rest.min(0))/2;out=[];keep=None
    for n,ps in P:
        V,N,U,C,M,I=[],[],[],[],[],[];b=0
        for v,nn,uv,ix,m in ps: ly,fc,ro,me=A.layer(run,f,m);V.append(v);N.append(nn);U.append(uv);C.append(np.tile(np.r_[fc,1],(len(v),1)));M.append(np.tile([ly,ro*255,0,0],(len(v),1)));I.append(ix+b);b+=len(v)
        v=(np.vstack(V)-[c[0],foot,c[2]])*k;q=[v,np.vstack(N),np.vstack(U),np.vstack(C),np.vstack(M),np.vstack(I)]
        if keep is None: # every pose keeps the same corners
            d=np.zeros(q[5].size,np.uint32);r=np.zeros(1,np.float32);j=A.mo.simplify_with_attributes(d,q[5].astype(np.uint32).ravel(),q[0].astype(np.float32),np.hstack([q[1],q[2]]).astype(np.float32),np.array([.2,.2,.2,.1,.1],np.float32),target_index_count=2300*3,target_error=.03,result_error=r);keep=np.unique(d[:j].reshape(-1,3),return_inverse=True)
        us,rr=keep;q=tuple(a[us] for a in q[:5])+(rr.reshape(-1,3),);out.append((n,[q] if n!='dog0' else [q,A.simp(*q,700,.05)]))
    return out
def mixed(a,b,t,w): # halfway between two poses, bone by bone
    def loc(r,t):
        n=[dict(x) for x in r.j['nodes']]
        for k,p,T,V in r.ch:
            if p not in('translation','rotation','scale'): continue
            if len(V)==3*len(T): V=V[1::3]
            i=np.clip(np.searchsorted(T,t)-1,0,len(T)-1);j=min(i+1,len(T)-1);u=0 if T[j]==T[i] else np.clip((t-T[i])/(T[j]-T[i]),0,1);A_,B=V[i],V[j]
            if p=='rotation' and A_@B<0: B=-B
            n[k][p]=A_*(1-u)+B*u;n[k].pop('matrix',None)
        return n
    x,y=loc(a,t),loc(b,0);ch=[]
    for i,(p,q) in enumerate(zip(x,y)):
        for key in('translation','rotation','scale'):
            if key in p or key in q:
                d=dict(translation=[0,0,0],rotation=[0,0,0,1],scale=[1,1,1])[key];A_=np.array(p.get(key,d),float);B=np.array(q.get(key,d),float)
                if key=='rotation' and A_@B<0: B=-B
                v=A_*w+B*(1-w);ch.append((i,key,np.array([0.,1.]),np.array([v,v])))
    old=a.ch;a.ch=ch;r=a.pose(0);a.ch=old;return r
if __name__=='__main__':
    w=sys.argv[1:] or ['v','p']
    if 'v' in w:
        from multiprocessing import Pool
        H=[];B=[];o=0
        only=[k for k in w if k in veh.C];names=['tank','tankt','plow','metrocar','volga21','gazaa']
        if only: [print(veh.conv(k)[1]) for k in only];sys.exit()
        with Pool(4) as p:
            for k,h,b,n in p.imap(veh.conv,names): h['off']=o;H.append(h);B.append(b);o+=len(b);print(k,h['size'],len(h['wheels']),n,h.get('hl'),h.get('tl'),flush=True)
        j=json.dumps(H,separators=(',',':')).encode();j+=b' '*((-len(j))%4);d=gzip.compress(struct.pack('<4sI',b'VEH1',len(j))+j+b''.join(B),9,mtime=0);open(OUT+'legv.bin','wb').write(d);print('legv.bin',len(d)//1024,'KB')
    if 'p' in w:
        it=[]
        for k,c in G.items():
            m=A.load(k,c);T=c['lod'];q=[A.simp(*m,T[0],.006)]
            for t in T[1:]: q.append(A.simp(*q[-1],t,.12))
            it.append((k,q))
        it+=dog();A.write('legp.bin',it);A.TS=512;A.sheets('leg',82)
