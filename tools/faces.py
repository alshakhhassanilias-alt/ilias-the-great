# Mouths and eyes: small per-vertex offsets taken from the avatars' own facial shapes (Rocketbox, MIT), matched to the
# vertices of assets/chars.bin -> assets/faces.bin. Shapes: open mouth, round lips, blink, smile, frown.
# Run from a folder holding rbm/<id>.glb (avatars unpacked with gltf-transform):  python tools/faces.py
import sys,json,gzip,struct,numpy as np
sys.path.insert(0,'/home/user/ilias-the-great/tools')
from glb import GLB
from scipy.spatial import cKDTree
from multiprocessing import Pool
OUT='/home/user/ilias-the-great/assets/';S=14000.;Q=2000.   # offsets in half millimetres, one signed byte
SH=[{'AA_VI_10_aa':.75,'AK_25_JawOpen':.25},{'AA_VI_13_O':.5,'AA_VI_14_U':.5},{'AK_09_EyeBlinkLeft':1,'AK_10_EyeBlinkRight':1},{'AK_44_MouthSmileLeft':1.25,'AK_45_MouthSmileRight':1.25,'AK_07_CheekSquintLeft':1,'AK_08_CheekSquintRight':1,'AK_19_EyeSquintLeft':.55,'AK_20_EyeSquintRight':.55,'AK_04_BrowOuterUpLeft':.45,'AK_05_BrowOuterUpRight':.45,'AK_03_BrowInnerUp':.3},{'AK_01_BrowDownLeft':1.7,'AK_02_BrowDownRight':1.7,'AK_30_MouthFrownLeft':1.15,'AK_31_MouthFrownRight':1.15,'AK_19_EyeSquintLeft':.6,'AK_20_EyeSquintRight':.6,'AK_50_NoseSneerLeft':.45,'AK_51_NoseSneerRight':.45}]
raw=gzip.open(OUT+'chars.bin').read();n=struct.unpack('<I',raw[4:8])[0];H=json.loads(raw[8:8+n]);o0=8+n
def M(n):
    T=np.eye(4);x,y,z,w=n.get('rotation',[0,0,0,1]);R=np.array([[1-2*(y*y+z*z),2*(x*y-z*w),2*(x*z+y*w)],[2*(x*y+z*w),1-2*(x*x+z*z),2*(y*z-x*w)],[2*(x*z-y*w),2*(y*z+x*w),1-2*(x*x+y*y)]])
    T[:3,:3]=R*np.array(n.get('scale',[1,1,1]));T[:3,3]=n.get('translation',[0,0,0]);return T
def one(c):
    g=GLB(f"rbm/{c['id']}.glb");j=g.j;N=j['nodes'];par={k:i for i,x in enumerate(N) for k in x.get('children',[])};C={}
    def wd(i):
        if i not in C: L=M(N[i]);C[i]=wd(par[i])@L if i in par else L
        return C[i]
    J=j['skins'][0]['joints'];ibm=g.acc(j['skins'][0]['inverseBindMatrices']).reshape(-1,4,4).transpose(0,2,1);Bw=np.stack([wd(i)@ibm[k] for k,i in enumerate(J)]);nm=j['meshes'][0]['extras']['targetNames'];P=[];D=[];ymin=9
    for p in j['meshes'][0]['primitives']:
        a=p['attributes'];v=g.acc(a['POSITION']);jj=g.acc(a['JOINTS_0']).astype(int);w=g.acc(a['WEIGHTS_0']);w=w/w.sum(1,keepdims=True);X=np.einsum('vk,vkij->vij',w,Bw[jj]);v=np.einsum('vij,vj->vi',X[:,:3,:3],v)+X[:,:3,3];d=np.zeros((len(v),len(SH),3))
        for s,q in enumerate(SH):
            for k,f in q.items(): d[:,s]+=np.einsum('vij,vj->vi',X[:,:3,:3],sparse(g,p['targets'][nm.index(k)]['POSITION']))*f
        P.append(v);D.append(d);ymin=min(ymin,v[:,1].min())
    P=np.concatenate(P);D=np.concatenate(D);o=o0+c['off']+22*48+22*12;out=[];t=None;r=[]
    for l,(nv,nt) in enumerate(c['lod']):
        a=np.frombuffer(raw,np.dtype([('p','<i2',3),('x','V18')]),nv,o);o+=nv*24+nt*6+(2 if nt*6%4 else 0)
        if l>1: continue
        v=a['p']/S
        if t is None:
            hd=v[v[:,1]>v[:,1].max()-.3];b=(1e9,0)
            for f in(0,-ymin): d,_=cKDTree(P+[0,f,0]).query(hd);b=min(b,(d.mean(),f))
            t=cKDTree(P+[0,b[1],0]);r.append(round(b[0]*1000,2))
        d,i=t.query(v);q=D[i];q[d>.02]=0;q[v[:,1]<v[:,1].max()-.45]=0;q=np.clip(np.round(q*Q),-127,127).astype(np.int8);r.append(int(np.abs(q).max()));out.append(q.reshape(nv,15))
    return c['id'],out,r
def sparse(g,i):
    a=g.j['accessors'][i];v=g.acc(i).copy() if 'bufferView' in a else np.zeros((a['count'],3))
    if 'sparse' in a:
        s=a['sparse'];n=s['count'];b=g.j['bufferViews'];ii=b[s['indices']['bufferView']];vv=b[s['values']['bufferView']];from glb import CT
        k=np.frombuffer(g.b,CT[s['indices']['componentType']],n,ii.get('byteOffset',0)+s['indices'].get('byteOffset',0));v[k]=np.frombuffer(g.b,np.float32,n*3,vv.get('byteOffset',0)+s['values'].get('byteOffset',0)).reshape(-1,3)
    return v
if __name__=='__main__':
    with Pool(4) as p: R=p.map(one,H['chars'],chunksize=1)
    B=b'';Hh=[]
    for c,L,r in R:
        e=[]
        for q in L:  # only the stretch of vertices that move at all
            k=np.flatnonzero(np.abs(q).max(1));a,b=(int(k[0]),int(k[-1])+1) if len(k) else (0,0);z=q[a:b];z=np.pad(z,((0,0),(0,1)));e.append([len(B),a,b-a]);B+=z.tobytes()
        Hh.append(dict(id=c,lods=e));print(c,r,e)
    h=json.dumps(Hh).encode();h+=b' '*(-len(h)%4);d=gzip.compress(b'FAC1'+struct.pack('<I',len(h))+h+B,9,mtime=0);open(OUT+'faces.bin','wb').write(d);print(len(d)//1024,'KB')
