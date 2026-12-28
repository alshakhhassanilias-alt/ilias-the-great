import sys,json,io,struct,gzip,re,numpy as np,cv2
sys.path.insert(0,'tools')
from glb import GLB
from PIL import Image
from multiprocessing import Pool
import meshoptimizer as mo
from anim1b import BN,PAR
OUT=sys.argv[1] if len(sys.argv)>1 else '/home/user/ilias-the-great/assets'
S=14000.
FG=dict(np.load('anim/fingers.npz'))
def M(n):
    T=np.eye(4);x,y,z,w=n.get('rotation',[0,0,0,1]);R=np.array([[1-2*(y*y+z*z),2*(x*y-z*w),2*(x*z+y*w)],[2*(x*y+z*w),1-2*(x*x+z*z),2*(y*z-x*w)],[2*(x*z-y*w),2*(y*z+x*w),1-2*(x*x+y*y)]])
    T[:3,:3]=R*np.array(n.get('scale',[1,1,1]));T[:3,3]=n.get('translation',[0,0,0]);return T
def region(b): return {4:0,5:0}.get(b, 1 if b in(0,1,2,3,6,7,8,10,11,12) else 0 if b in(9,13) else 2 if b in(14,15,18,19) else 3)
def one(cid):
    g=GLB(f'rbp/{cid}.glb');j=g.j;N=j['nodes'];par={c:i for i,n in enumerate(N) for c in n.get('children',[])}
    J=j['skins'][0]['joints'];ibm=g.acc(j['skins'][0]['inverseBindMatrices']).reshape(-1,4,4).transpose(0,2,1)
    W0={};W1={}
    def wd(i,curl,C):
        if i in C: return C[i]
        L=M(N[i]);nm=N[i].get('name','')
        if curl and nm[6:] in FG: 
            a=FG[nm[6:]].copy();a[:3,3]=L[:3,3];L=a
        C[i]=(wd(par[i],curl,C)@L) if i in par else L;return C[i]
    names=[N[i]['name'] for i in J];Bw=np.stack([wd(i,True,W1)@ibm[k] for k,i in enumerate(J)])
    nid={n.get('name'):i for i,n in enumerate(N)}
    G=np.stack([wd(nid['Bip01 '+b],False,W0) for b in BN]);sc=np.linalg.norm(G[:,:3,0],axis=1);G[:,:3,:3]/=sc[:,None,None]
    # collapse joints
    mp=[]
    for i in J:
        k=i
        while k is not None and N[k].get('name','')[6:] not in BN: k=par.get(k)
        if k is None:
            k=int(np.argmin(np.linalg.norm(G[:,:3,3]-wd(i,False,W0)[:3,3],axis=1)));print(cid,'orphan',N[i]['name'],'->',BN[k]);mp.append(k);continue
        mp.append(BN.index(N[k]['name'][6:]))
    mp=np.array(mp)
    V=[];NN=[];UV=[];JW=[];T=[];rg=[];o=0;tex=[]
    ps=j['meshes'][0]['primitives'];mats=[j['materials'][p['material']] for p in ps]
    # atlas layout
    names2=[m['name'].split('_')[-1] for m in mats];big='body' if 'body' in names2 else names2[0]
    others=[n for n in names2 if n not in(big,'head','opacity')]
    slot={big:(0,0,1024,640),'head':(0,640,608,384),'opacity':(608,640,416,384 if not others else 192)}
    x=608
    for q,n in enumerate(others): w=416//len(others);slot[n]=(608+q*w,832,w,192)
    A=np.zeros((1024,1024,4),np.uint8);Nm=np.full((512,512,3),(128,128,200),np.uint8);head=None
    im={}
    for n,m in zip(names2,mats):
        im[n]=np.array(g.img(m['pbrMetallicRoughness']['baseColorTexture']['index']).convert('RGBA'))
    # skin tone from head centre
    skin=None
    if 'head' in im:
        h=im['head'];lab=cv2.cvtColor(h[...,:3],cv2.COLOR_RGB2LAB).astype(float).reshape(-1,3);m=(lab[:,1]>132)&(lab[:,2]>134)&(lab[:,0]>70);skin=np.median(lab[m],0) if m.sum()>500 else None
    for n,m in zip(names2,mats):
        x0,y0,w,h=slot[n];t=im[n];a=cv2.resize(t,(w,h),interpolation=cv2.INTER_AREA)
        if n=='opacity': al=np.where(a[...,3]>100,255*.52,a[...,3]*.45);
        elif n=='head': al=np.full((h,w),255*.52)
        else:
            lab=cv2.cvtColor(a[...,:3],cv2.COLOR_RGB2LAB).astype(float);d=np.full((h,w),99.) if skin is None else np.hypot(np.hypot(lab[...,1]-skin[1],lab[...,2]-skin[2]),np.maximum(0,np.abs(lab[...,0]-skin[0])-45)*.5)
            tint=np.clip((d-9)/10,0,1);tint=cv2.GaussianBlur(tint,(0,0),1.5);al=255*(.52+.48*tint)
        a=a.copy();a[...,3]=al;A[y0:y0+h,x0:x0+w]=a
        ni=m.get('normalTexture',{}).get('index')
        rgh=165 if n=='head' else 205
        if ni is not None:
            nn=np.array(g.img(ni).convert('RGB'));nn=cv2.resize(nn,(w//2,h//2),interpolation=cv2.INTER_AREA)
        else: nn=np.full((h//2,w//2,3),(128,128,255),np.uint8)
        nn=nn.copy();nn[...,2]=rgh;Nm[y0//2:y0//2+h//2,x0//2:x0//2+w//2]=nn
    ws=[]
    for p,n in zip(ps,names2):
        a=p['attributes'];v=g.acc(a['POSITION']);nn=g.acc(a['NORMAL']);uv=g.acc(a['TEXCOORD_0']);jj=g.acc(a['JOINTS_0']).astype(int);w=g.acc(a['WEIGHTS_0']);w=w/w.sum(1,keepdims=True)
        X=np.einsum('vk,vkij->vij',w,Bw[jj]);v=np.einsum('vij,vj->vi',X[:,:3,:3],v)+X[:,:3,3];nn=np.einsum('vij,vj->vi',X[:,:3,:3],nn);nn/=np.linalg.norm(nn,axis=1,keepdims=True)+1e-9
        bw=np.zeros((len(v),22));np.add.at(bw,(np.arange(len(v))[:,None],mp[jj]),w)
        x0,y0,sw,sh=slot[n];u=uv-np.floor(uv.min(0)+1e-3);u=np.clip(u,.002,.998);u=np.stack([(x0+u[:,0]*sw)/1024,(y0+u[:,1]*sh)/1024],1)
        r=np.array([region(b) for b in bw.argmax(1)]) if n not in('head','helmet','pistol','equipment') else np.zeros(len(v),int)
        ix=g.acc(p['indices']).astype(np.int64).reshape(-1,3)
        V.append(v);NN.append(nn);UV.append(u);JW.append(bw);rg.append(r);T.append((ix+o,n));o+=len(v)
    V=np.concatenate(V);NN=np.concatenate(NN);UV=np.concatenate(UV);JW=np.concatenate(JW);rg=np.concatenate(rg)
    foot=V[:,1].min();V[:,1]-=foot;G[:,1,3]-=foot
    t0=np.concatenate([t for t,_ in T]);p32=V.astype(np.float32)
    # positional weld for simplification quality
    def simp(tri,tg,err):
        at=np.concatenate([NN*.4,UV*2.],1).astype(np.float32);d=np.zeros(tri.size,np.uint32);r=np.zeros(1,np.float32)
        try: k=mo.simplify_with_attributes(d,tri.astype(np.uint32).ravel(),p32,at,np.ones(5,np.float32)*.5,target_index_count=int(tg*3),target_error=err,result_error=r)
        except Exception as e: k=mo.simplify(d,tri.astype(np.uint32).ravel(),p32,target_index_count=int(tg*3),target_error=err,result_error=r)
        return d[:k].reshape(-1,3).astype(np.int64)
    l1=np.concatenate([simp(t,max(60,len(t)*(.55 if n=='opacity' else .34)),.03) for t,n in T])
    weld={};key=np.round(V*250).astype(int);wi=np.array([weld.setdefault(tuple(k),i) for i,k in enumerate(key)])
    d=np.zeros(t0.size,np.uint32);k=mo.simplify_sloppy(d,t0.astype(np.uint32).ravel(),p32,target_index_count=520*3,target_error=.2);l2=d[:k].reshape(-1,3).astype(np.int64)
    lod=[];blob=b''
    for t in(t0,l1,l2):
        u,inv=np.unique(t,return_inverse=True);inv=inv.reshape(-1,3);R=np.full(len(u),-1);order=[];c=0
        flat=inv.ravel()
        for q in flat:
            if R[q]<0: R[q]=c;order.append(q);c+=1
        uu=u[order];tt=R[inv]
        w=JW[uu];top=np.argsort(-w,1)[:,:4];tw=np.take_along_axis(w,top,1);tw/=tw.sum(1,keepdims=True);wq=np.round(tw*255).astype(int);wq[:,0]+=255-wq.sum(1)
        dt=np.dtype([('p','<i2',3),('r','<u2'),('n','i1',4),('uv','<u2',2),('j','u1',4),('w','u1',4)])
        a=np.zeros(len(uu),dt);a['p']=np.round(V[uu]*S);a['r']=rg[uu];a['n'][:,:3]=np.round(NN[uu]*127);a['uv']=np.round(np.clip(UV[uu],0,1)*65535);a['j']=top;a['w']=wq
        i=tt.astype('<u2').tobytes();i+=b'\0'*(-len(i)%4);lod.append([len(uu),len(tt)]);blob+=a.tobytes()+i
    ib=np.linalg.inv(G);loc=np.stack([G[k]if PAR[k]<0 else np.linalg.inv(G[PAR[k]])@G[k] for k in range(22)])
    fl=np.concatenate([ib[:,:3,:4].reshape(-1),loc[:,:3,3].reshape(-1)]).astype('<f4').tobytes()
    Image.fromarray(A).save(f'{OUT}/chr/{cid}.webp',quality=86,method=6,exact=True,alpha_quality=80);Image.fromarray(Nm).save(f'{OUT}/chr/{cid}_n.webp',quality=80,method=6)
    return dict(id=cid,lod=lod,h=float(V[:,1].max()),pelvis=float(G[0,1,3])),fl+blob,loc[:,:3,:3],G
if __name__=='__main__':
    import os;os.makedirs(OUT+'/chr',exist_ok=True)
    ids=[l for l in open('cast.txt').read().split() if 'dog' not in l]
    with Pool(4) as p: R=p.map(one,ids,chunksize=1)
    H=[];B=b''
    for h,b,_,_ in R: h['off']=len(B);B+=b;H.append(h);print(h['id'],h['lod'],round(h['h'],2),round(h['pelvis'],2))
    # clips
    C=[];
    from scipy.spatial.transform import Rotation as Ro
    for a in open('anims.txt').read().split():
        z=np.load(f'anim/{a}.npz');G=z['G'];loco='_walk_' in a or '_run_' in a;n=len(G);dur=float(z['dur'])
        Rg=G[:,:,:3,:3]/np.linalg.norm(G[:,:,:3,:1],axis=2,keepdims=True);pos=G[:,0,:3,3].copy();dist=float(np.hypot(*z['end'][:2]))
        L=np.zeros_like(Rg)
        for k in range(22): L[:,k]=Rg[:,k] if PAR[k]<0 else np.einsum('tji,tjk->tik',Rg[:,PAR[k]],Rg[:,k])
        q=Ro.from_matrix(L.reshape(-1,3,3)).as_quat().reshape(n,22,4)
        for t in range(1,n):
            s=(q[t]*q[t-1]).sum(1)<0;q[t][s]*=-1
        if not loco and n>165:
            best=min(range(105,min(n-1,165)),key=lambda t:np.minimum(((q[t]-q[0])**2).sum(1),((q[t]+q[0])**2).sum(1)).sum());q=q[:best+1].copy();pos=pos[:best+1];n=best+1;dur=best/15
            m=12
            for t in range(m):
                f=(t+1)/m*0+((t+1)/m);i=n-m+t;qq=q[0]*np.sign((q[0]*q[i]).sum(1,keepdims=True));q[i]=q[i]*(1-f)+qq*f;pos[i]=pos[i]*(1-f)+pos[0]*f
            q/=np.linalg.norm(q,axis=2,keepdims=True)
        o=len(B);d=np.round(q*32767).astype('<i2').tobytes()+np.round(pos*8000).astype('<i2').tobytes();d+=b'\0'*(-len(d)%4);B+=d
        fps=30 if False else 15
        C.append(dict(name=a.replace('_01','').replace('gestic_','').replace('sit_chair_idle','sit').replace('cell_phone_','phone_'),n=n,dur=round(dur,4),off=o,dist=round(dist,3)))
    h=json.dumps(dict(bones=BN,par=PAR,S=S,chars=H,clips=C)).encode();h+=b' '*(-len(h)%4)
    out=b'CHR1'+struct.pack('<I',len(h))+h+B;open(OUT+'/chars.bin','wb').write(gzip.compress(out,9))
    # sanity: idle in anim vs rest direction
    print(len(out)/1e6,os.path.getsize(OUT+'/chars.bin')/1e6,sum(os.path.getsize(OUT+'/chr/'+f) for f in os.listdir(OUT+'/chr'))/1e6);print([c['name'] for c in C])
