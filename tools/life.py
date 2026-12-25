# Small life: birds, winter hats, a cat, cassettes, payphones, New Year baubles -> assets/life.bin + tex/life_c.webp, tex/life_n.webp
# Birds are baked as a handful of poses from their own animation. Run from the folder holding glb/<id8>.glb (Objaverse, CC BY 4.0).
import sys,numpy as np
sys.path.insert(0,'/home/user/ilias-the-great/tools')
import props as A
from skin import Rig
S={
'ush':dict(f='1046cd56',h=.30,lod=(760,200)),'bean':dict(f='3724de1e',h=.2,lod=(900,160)),'knit':dict(f='25cb3b05',h=.21,lod=(1100,160)),
'tape':dict(f='11c329b7',h=.012,lod=(2600,200)),'payphone':dict(f='f5ba356c',h=.62,lod=(3200,300)),'matr':dict(f='1db8dacf',h=.16,lod=(900,)),'cat':dict(f='f668e55f',h=.46,lod=(4200,500)),
'snowman':dict(f='1390c6ca',h=1.35,lod=(9000,1300)),'elka':dict(f='f1c1e890',ex='pDisc1',h=9,lod=(99999,5200,1400)),
}
CROW=[7.56,7.66,7.76,7.92,8.08,8.24]
def rig(f,poses,length,an=0):
    """poses: [(name, time, flying)]"""
    g=Rig(f'glb/{f}.glb',an);rest=np.vstack([p[0] for p in g.pose(poses[0][1])]);k=length/(rest[:,2].max()-rest[:,2].min());foot=rest[:,1].min();half=np.abs(rest[:,0]-rest[:,0].mean()).max();core=np.abs(rest[:,0]-rest[:,0].mean())<half*.45;c0=rest[core].mean(0);out=[]
    for n,t,fly in poses:
        V,N,U,C,M,I=[],[],[],[],[],[];b=0
        for v,nn,uv,ix,m in g.pose(t): ly,fc,ro,me=A.layer(g,f,m);V.append(v);N.append(nn);U.append(uv);C.append(np.tile(np.r_[fc,1],(len(v),1)));M.append(np.tile([ly,ro*255,0,0],(len(v),1)));I.append(ix+b);b+=len(v)
        v=np.vstack(V);c=v[core].mean(0);v=(v-(np.array([c[0],c[1]+foot-c0[1],c[2]]) if fly else np.array([c0[0],foot,c0[2]])))*k;q=(v,np.vstack(N),np.vstack(U),np.vstack(C),np.vstack(M),np.vstack(I));out.append((n,[q,A.simp(*q,240,.2)]))
    return out
if __name__=='__main__':
    it=[]
    # one wing beat of each bird, evenly spread
    def beat(f,a,b,n=6):
        g=Rig(f'glb/{f}.glb');T=np.linspace(a,b,81);r=np.vstack([p[0] for p in g.pose(a)]);
        w=[np.vstack([p[0] for p in g.pose(t)]) for t in T];tip=np.argmax(np.abs(w[len(w)//2][:,0]-w[len(w)//2][:,0].mean()));mid=np.abs(r[:,0])<np.abs(r[:,0]).max()*.3;y=np.array([q[tip,1]-q[mid,1].mean() for q in w]);pk=[i for i in range(1,80) if y[i]>y[i-1] and y[i]>=y[i+1] and y[i]>y.mean()];print(f,'beats at',[round(T[i],2) for i in pk]);i,j=(pk[0],pk[1]) if len(pk)>1 else (0,80);return [T[i]+(T[j]-T[i])*k/n for k in range(n)]
    P=beat('5884a0f5',.75,2.1);it+=rig('5884a0f5',[('pig',0,0)]+[(f'pig{i}',t,1) for i,t in enumerate(P)],.31)
    g=Rig('glb/d5a9b0df.glb')
    if '-v' in sys.argv:
        for t in np.arange(6.6,10.5,.08): v=np.vstack([p[0] for p in g.pose(t)]);h=v[np.abs(v[:,0]).argmax()];print(round(t,2),h.round(1),v[np.abs(v[:,0])<6].mean(0).round(1))
    P=CROW;it+=rig('d5a9b0df',[('crow',0,0),('crowp',3.15,0),('crowl',1.05,0)]+[(f'crow{i}',t,1) for i,t in enumerate(P)]+[('crowg',9.2,1)],.46)
    P=beat('0bb61160',0,.83);it+=rig('0bb61160',[(f'ara{i}',t,1) for i,t in enumerate(P)],.85);it+=rig('0bb61160',[('ara',0,0)],.85,1)
    def parts(q,t): # a model in plain colours is thinned colour by colour, or the eyes run into the snow
        cs=np.unique(q[3],axis=0);o=[];b=0;n=len(q[5])
        for c in cs:
            f=(q[3][q[5][:,0]]==c).all(1);us,r=np.unique(q[5][f],return_inverse=True);p=A.simp(*[a[us] for a in q[:5]],r.reshape(-1,3),max(60,int(f.sum()*t/n)),.05);o.append([*p[:5],p[5]+b]);b+=len(p[0])
        return tuple(np.vstack([p[i] for p in o]) for i in range(6))
    for k,c in S.items():
        m=list(A.load(k,c));T=c['lod'];q=[A.simp(*m,T[0],.01)]
        for j in q if k in('ush','bean','knit','cat') else []: j[3][:,3]=1
        for t in T[1:]: q.append(parts(q[-1],t) if k=='snowman' else A.simp(*q[-1],t,.2))
        it.append((k,q))
    A.write('life.bin',it)
    # pictures; the needles of the tree keep their cut-out shape in the alpha of the second sheet
    import json;from PIL import Image
    A.sheets('life',84);n=np.array(Image.open(A.OUT+'tex/life_n.webp').convert('RGB'));al=np.full(n.shape[:2],255,np.uint8);g=A.GLB('glb/f1c1e890.glb')
    for (k,nm,js),v in A.key.items():
        m=json.loads(js)
        if k=='elka' and m.get('alphaMode')=='BLEND': i=v[0];y,x=i//8*A.TS,i%8*A.TS;q=A.rs(g.img(m['pbrMetallicRoughness']['baseColorTexture']['index']),'RGBA');al[y:y+A.TS,x:x+A.TS]=(q[...,3]*255).round()
    Image.fromarray(np.dstack([n,al])).save(A.OUT+'tex/life_n.webp',quality=84,method=5,exact=True)
