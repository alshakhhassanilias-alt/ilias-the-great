# Lawn patches from the scanned grass blades of Poly Haven's "Grass Medium 02" (CC0) -> assets/grass.bin
# Every blade is one of the real ones: cut out of its clump, thinned to a few triangles, coloured from the scan and planted.
import sys,json,gzip,struct,numpy as np
from PIL import Image
from scipy.sparse import coo_matrix
from scipy.sparse.csgraph import connected_components as cc
import meshoptimizer as mo
def thin(v,f,n):
    d=np.zeros(f.size,np.uint32);x=v.astype(np.float32);k=mo.simplify(d,f.astype(np.uint32).ravel(),x,target_index_count=n*3,target_error=.5);t=d[:k].reshape(-1,3).astype(int);u,r=np.unique(t,return_inverse=True);return v[u],r.reshape(-1,3)
SRC,OUT=sys.argv[1],sys.argv[2];a='grass_medium_02'
j=json.load(open(f'{SRC}/{a}_1k.gltf'));b=open(f'{SRC}/{a}.bin','rb').read();T={5121:'u1',5123:'<u2',5125:'<u4',5126:'<f4'};N={'SCALAR':1,'VEC2':2,'VEC3':3,'VEC4':4}
def g(i):
    q=j['accessors'][i];v=j['bufferViews'][q['bufferView']];return np.frombuffer(b,T[q['componentType']],q['count']*N[q['type']],v.get('byteOffset',0)+q.get('byteOffset',0)).reshape(q['count'],-1)
tex=np.asarray(Image.open(f'{SRC}/textures/{a}_diff_1k.jpg').convert('RGB'))/255.;tex=tex**2.2;H,W=tex.shape[:2]
B=[]
for n in j['nodes']:
    if 'mesh' not in n: continue
    p=j['meshes'][n['mesh']]['primitives'][0];t=p['attributes'];P=g(t['POSITION']).astype(float);U=g(t['TEXCOORD_0']);F=g(p['indices']).reshape(-1,3).astype(int)
    _,first,inv=np.unique(np.round(P,5),axis=0,return_index=True,return_inverse=True);inv=inv.ravel();E=inv[F];m=len(first);k,l=cc(coo_matrix((np.ones(len(E)*2),(np.r_[E[:,0],E[:,1]],np.r_[E[:,1],E[:,2]])),(m,m)),False)
    C=tex[np.clip((U[:,1]%1*H).astype(int),0,H-1),np.clip((U[:,0]%1*W).astype(int),0,W-1)]
    for i in range(k):
        f=E[l[E[:,0]]==i];f=f[(f[:,0]!=f[:,1])&(f[:,1]!=f[:,2])&(f[:,0]!=f[:,2])];u,f=np.unique(f,return_inverse=True);f=f.reshape(-1,3);v=P[first[u]];c=C[first[u]];c=c[c.sum(1)>.03].mean(0) if (c.sum(1)>.03).any() else np.array([.1,.1,.05])
        B.append((v-[v[v[:,1].argmin(),0],v[:,1].min(),v[v[:,1].argmin(),2]],f,c))
h=np.array([v[:,1].max() for v,f,c in B]);green=np.array([c[1]>c[0]*1.02 for v,f,c in B]);print(len(B),'blades',green.sum(),'green, height',np.percentile(h,[0,50,100]).round(2))
ok=[i for i in range(len(B)) if h[i]>.05];mean=np.mean([B[i][2] for i in ok if green[i]],0);rng=np.random.default_rng(7)
def patch(n,tris,wide,seed):
    r=np.random.default_rng(seed);V=[];I=[];o=0;gr=[i for i in ok if green[i]];dr=[i for i in ok if not green[i]];side=int(np.ceil(np.sqrt(n)))
    for q in range(n):
        i=r.choice(gr) if r.random()<.93 or not dr else r.choice(dr);v,f,c=B[i];v,f=thin(v,f,tris) if len(f)>tris else (v,f)
        s=(.06+.075*r.random()**1.6)/v[:,1].max();v=v*s
        ax=v-np.outer(v[:,1]/max(v[:,1].max(),1e-6),v[v[:,1].argmax()]);v=v+ax*(wide-1)*[1,0,1]          # a few triangles must do the work of a denser lawn
        y=r.random()*6.283;co,si=np.cos(y),np.sin(y);x=v[:,0]*co-v[:,2]*si;z=v[:,0]*si+v[:,2]*co;px=((q%side+r.random())/side-.5)*.8;pz=((q//side+r.random())/side-.5)*.8
        fn=np.cross(v[f[:,1]]-v[f[:,0]],v[f[:,2]]-v[f[:,0]]).sum(0);fn=np.array([fn[0]*co-fn[2]*si,abs(fn[1])+1e-9,fn[0]*si+fn[2]*co]);fn/=np.linalg.norm(fn)
        t=v[:,1]/v[:,1].max();col=np.clip(c/mean*.5*(.8+.4*r.random()),0,1);root=int(r.random()*255)
        for k in range(len(v)): V.append((x[k]+px,v[k,1],z[k]+pz,px,pz,fn,col,t[k],root))
        I+=[(f+o)];o+=len(v)
    I=np.concatenate(I).ravel().astype('<u2');buf=b''.join(struct.pack('<5hH4b4B',*[int(round(q*8000)) for q in (x,y,z,rx,rz)],ro,int(fn[0]*127),int(fn[1]*127),int(fn[2]*127),0,int(c[0]*255),int(c[1]*255),int(c[2]*255),int(t*255)) for x,y,z,rx,rz,fn,c,t,ro in V)
    print('patch',n,'blades',len(I)//3,'tris',len(V),'verts');return buf,I.tobytes(),len(V),len(I)
L=[patch(121,2,.72,1),patch(121,2,.72,2),patch(49,1,1.9,3)];head=[];D=b''
for v,i,nv,ni in L:
    head.append([len(D),nv,len(D)+len(v),ni]);D+=v+i;D+=b'\0'*(-len(D)%4)
J=json.dumps(head).encode();J+=b' '*(-(8+len(J))%4);z=gzip.compress(b'GRS1'+struct.pack('<I',len(J))+J+D,9,mtime=0);open(OUT,'wb').write(z);print(len(z),'bytes')
