# Closed hands: how far every finger vertex moves when a hand grips something, from the avatars' own finger bones
# (Rocketbox, MIT), matched to the vertices of assets/chars.bin -> assets/hands.bin.
# Run from the folder that holds rbp/<id>.glb and anim/fingers.npz:  python tools/hands.py
import sys,json,gzip,struct,numpy as np
sys.path.insert(0,'/home/user/ilias-the-great/tools')
from glb import GLB
from scipy.spatial import cKDTree
from multiprocessing import Pool
OUT='/home/user/ilias-the-great/assets/';S=14000.;Q=1000.   # offsets in millimetres, one signed byte
FG=dict(np.load('anim/fingers.npz'))
raw=gzip.open(OUT+'chars.bin').read();n=struct.unpack('<I',raw[4:8])[0];H=json.loads(raw[8:8+n]);o0=8+n
def M(n):
    T=np.eye(4);x,y,z,w=n.get('rotation',[0,0,0,1]);R=np.array([[1-2*(y*y+z*z),2*(x*y-z*w),2*(x*z+y*w)],[2*(x*y+z*w),1-2*(x*x+z*z),2*(y*z-x*w)],[2*(x*z-y*w),2*(y*z+x*w),1-2*(x*x+y*y)]])
    T[:3,:3]=R*np.array(n.get('scale',[1,1,1]));T[:3,3]=n.get('translation',[0,0,0]);return T
def Z(a): c,s=np.cos(np.radians(a)),np.sin(np.radians(a));R=np.eye(4);R[0,0]=c;R[0,1]=-s;R[1,0]=s;R[1,1]=c;return R
def Y(a): c,s=np.cos(np.radians(a)),np.sin(np.radians(a));R=np.eye(4);R[0,0]=c;R[0,2]=s;R[2,0]=-s;R[2,2]=c;return R
# degrees added to the relaxed hand: knuckle, middle joint, last joint
BEND={'1':(12,48,22),'2':(34,56,34),'3':(36,56,34),'4':(36,52,32)};LEFT={'1':(34,50,30),'2':(38,52,30),'3':(40,52,30),'4':(42,52,30)}
def grip(nm):
    a=FG[nm].copy();s,f=nm[0],nm[8:]
    if f[0]=='0':
        k=1 if s=='R' else -1
        if f=='0': t=a[:3,3].copy();a=Z(30)@Y(8*k)@a;a[:3,3]=t
        elif f=='01': a=a@Z(-14)
        return a
    return a@Z((BEND if s=='R' else LEFT)[f[0]][len(f)-1])
def one(c):
    g=GLB(f"rbp/{c['id']}.glb");j=g.j;N=j['nodes'];par={k:i for i,x in enumerate(N) for k in x.get('children',[])}
    def wd(i,fn,C):
        if i in C: return C[i]
        L=M(N[i]);nm=N[i].get('name','')[6:]
        if nm in FG: a=fn(nm).copy();a[:3,3]=L[:3,3];L=a
        C[i]=wd(par[i],fn,C)@L if i in par else L;return C[i]
    J=j['skins'][0]['joints'];ibm=g.acc(j['skins'][0]['inverseBindMatrices']).reshape(-1,4,4).transpose(0,2,1)
    A={};B={};b0=np.stack([wd(i,lambda q:FG[q],A)@ibm[k] for k,i in enumerate(J)]);b1=np.stack([wd(i,grip,B)@ibm[k] for k,i in enumerate(J)])
    P=[];D=[];Nn=[];sd=[]
    side=np.array([1 if N[i].get('name','')[6:].startswith('R Finger') else -1 if N[i].get('name','')[6:].startswith('L Finger') else 0 for i in J])
    for p in j['meshes'][0]['primitives']:
        a=p['attributes'];v=g.acc(a['POSITION']);nn=g.acc(a['NORMAL']);jj=g.acc(a['JOINTS_0']).astype(int);w=g.acc(a['WEIGHTS_0']);w=w/w.sum(1,keepdims=True)
        X=np.einsum('vk,vkij->vij',w,b0[jj]);Y1=np.einsum('vk,vkij->vij',w,b1[jj]);q=lambda X:np.einsum('vij,vj->vi',X[:,:3,:3],v)+X[:,:3,3];P.append(q(X));D.append(q(Y1)-q(X))
        m=np.einsum('vij,vj->vi',Y1[:,:3,:3],nn);m/=np.linalg.norm(m,axis=1,keepdims=True)+1e-9;Nn.append(m);sd.append((side[jj]*w).sum(1))
    P=np.concatenate(P);D=np.concatenate(D);Nn=np.concatenate(Nn);sd=np.concatenate(sd);t=cKDTree(P);o=o0+c['off']+22*48+22*12;out=[];r=[]
    for l,(nv,nt) in enumerate(c['lod']):
        a=np.frombuffer(raw,np.dtype([('p','<i2',3),('r','<u2'),('n','i1',4),('x','V12')]),nv,o);o+=nv*24+nt*6+(2 if nt*6%4 else 0)
        if l>1: continue
        # of the vertices at the same place take the one with the same normal
        d,i=t.query(a['p']/S,k=4);nb=a['n'][:,:3]/127;i=i[:,0];r.append(round(float(d[:,0].max())*1000,2))
        z=np.zeros((nv,8),np.int8);on=np.abs(sd[i])>.02;z[:,:3]=np.clip(np.round(D[i]*Q),-127,127);z[:,3]=np.sign(sd[i])*127;z[:,4:7]=np.round(Nn[i]*127);z[~on]=0;out.append(z);r.append(int(on.sum()));r.append(int(np.abs(z[:,:3].astype(int)).max()))
    return c['id'],out,r
if __name__=='__main__':
    with Pool(4) as p: R=p.map(one,H['chars'],chunksize=1)
    B=b'';Hh=[]
    for c,L,r in R:
        e=[]
        for q in L:
            k=np.flatnonzero(q[:,3]);runs=[];
            if len(k):
                s=np.split(k,np.flatnonzero(np.diff(k)>24)+1)
                for u in s: a,b=int(u[0]),int(u[-1])+1;runs.append([len(B),a,b-a]);B+=q[a:b].tobytes()
            e.append(runs)
        Hh.append(dict(id=c,lods=e));print(c,r,[len(x) for x in e])
    h=json.dumps(Hh,separators=(',',':')).encode();h+=b' '*(-len(h)%4);d=gzip.compress(b'HND1'+struct.pack('<I',len(h))+h+B,9,mtime=0);open(OUT+'hands.bin','wb').write(d);print(len(d)//1024,'KB')
