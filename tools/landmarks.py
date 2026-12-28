# Scanned / modelled Moscow landmarks -> assets/landmarks.bin + assets/tex/lm_c.webp (sheet of 1024 px tiles, 4 across)
import sys,ctypes,json,gzip,struct,numpy as np,cv2,os,meshoptimizer as mo
sys.path[:0]=['tools'];from glb import GLB
OUT=sys.argv[1] if len(sys.argv)>1 else '/home/user/ilias-the-great/assets';LC=[];rng=np.random.default_rng(2)
import veh  # fixes the simplifier's binding
s2=lambda x:np.clip(x,0,1)**(1/2.2)
def tex(p,g):
    m=p['mat'];b=m.get('pbrMetallicRoughness',{});e=m.get('extensions',{}).get('KHR_materials_pbrSpecularGlossiness',{});t=b.get('baseColorTexture') or e.get('diffuseTexture');f=np.array((b.get('baseColorFactor') or e.get('diffuseFactor') or [1,1,1,1])[:3])
    return (np.array(g.img(t['index']).convert('RGB')) if t else None),f
def load(f):
    g=GLB(f'glb/{f}.glb');P,N,U,C,M,I=[],[],[],[],[],[];b=0;ly={};raw={}
    for p in g.prims():
        k=p['mat'].get('name')
        if k not in ly: ly[k]=tex(p,g)
        T,fc=ly[k];n=len(p['p']);flat=T is None or T.shape[0]<16
        if flat: c=fc*(np.ones(3) if T is None else (T.reshape(-1,3).mean(0)/255)**2.2);lay=255
        else:
            if k not in raw: raw[k]=len(LC);LC.append(cv2.resize(T,(1024,1024),interpolation=cv2.INTER_AREA).astype(np.float32))
            c=fc;lay=raw[k]
        P.append(p['p']);N.append(p['n']);U.append(p['uv']);gold=flat and c[0]>.3 and c[1]>.2 and c[2]<.35*c[0];l=c@[.21,.72,.07]
        if flat and not gold: c=(l+(c-l)*.72)*.7+.012
        if gold: c=np.array([.62,.37,.09])
        C.append(np.tile(s2(c),(n,1)));M.append(np.tile([lay,(.3 if gold else .5 if flat else .8)*255,(.75 if gold else 0)*255],(n,1)));I.append(p['ix']+b);b+=n
    return [np.concatenate(x) for x in (P,N,U,C,M,I)]+[list(raw.values())]
def crop(m,keep): I=m[5];q=m[0][I];m[5]=I[keep(q[...,0],q[...,1],q[...,2]).all(1)];return m
def desnow(m,H,spire,brick):
    """winter scan to summer: white tops become stone or copper, the overcast red gets its warmth back"""
    P,N,U,C,M,I,L=m
    for l in L:
        t=I[M[I[:,0],0]==l];e1,e2=U[t[:,1]]-U[t[:,0]],U[t[:,2]]-U[t[:,0]];a=np.abs(e1[:,0]*e2[:,1]-e1[:,1]*e2[:,0])/2*1024*1024;n=np.minimum(np.floor(a*2.5+rng.random(len(t))),4000).astype(int);i=np.repeat(np.arange(len(t)),n);r=rng.random((len(i),2)).astype(np.float32);f=r.sum(1)>1;r[f]=1-r[f];w=np.c_[1-r.sum(1),r]
        uv=np.einsum('ij,ijk->ik',w,U[t[i]]);y=(w*P[t[i]][...,1]).sum(1)/H;ny=np.cross(P[t[:,1]]-P[t[:,0]],P[t[:,2]]-P[t[:,0]]);ny=(ny[:,1]/(np.linalg.norm(ny,axis=1)+1e-12))[i];x=(np.floor(uv[:,0]*1024)%1024).astype(int);v=(np.floor(uv[:,1]*1024)%1024).astype(int);k=v*1024+x
        c=np.bincount(k,minlength=1<<20);Y=np.bincount(k,y,1<<20);Q=np.bincount(k,ny,1<<20);h=c>0;Y=np.where(h,Y/np.maximum(c,1),0).reshape(1024,1024);Q=np.where(h,Q/np.maximum(c,1),0).reshape(1024,1024);Q=cv2.GaussianBlur(Q,(0,0),1.5)
        T=LC[l];lum=T@np.array([.3,.6,.1]);sat=(T.max(2)-T.min(2))/(T.max(2)+1);sn=np.clip((lum-125)/45,0,1)*np.clip((.30-sat)/.12,0,1)
        up=np.clip((Q-.12)/.25,0,1);sp=np.clip((Y-spire)/.01,0,1);det=(.75+.5*(cv2.GaussianBlur(lum,(0,0),.6)-cv2.GaussianBlur(lum,(0,0),6))/60)[...,None]
        G=T*np.array([1.25,1.13,1.02]);red=(T[...,0]>T[...,2]*1.12)&(sp<.5);G=np.where(red[...,None],T*np.array(brick),G)
        roof=np.array([74,108,88.])*det;stone=np.array([172,158,140.])*det;k=(sn*np.where(sp>.5,1,up))[...,None];G=G*(1-k)+np.where(sp[...,None]>.5,roof,stone)*k
        if spire<1: k=(sp*.55*(sat<.3))[...,None];G=G*(1-k)+roof*k
        LC[l]=np.clip(G,0,235)
def crease(P,t,deg=42):
    """corner normals: faces round the same point that bend less than deg share one"""
    q=P[t];f=np.cross(q[:,1]-q[:,0],q[:,2]-q[:,0]);ar=np.linalg.norm(f,axis=1,keepdims=True);u=f/(ar+1e-12);_,g=np.unique(np.round(P*200).astype(np.int64),axis=0,return_inverse=True);g=g.ravel()[t].ravel();fi=np.repeat(np.arange(len(t)),3);o=np.argsort(g,kind='stable');gs=g[o];st=np.flatnonzero(np.r_[True,gs[1:]!=gs[:-1]]);en=np.r_[st[1:],len(gs)];N=np.zeros((len(g),3));c=np.cos(np.radians(deg))
    for a,b in zip(st,en):
        k=o[a:b];F=fi[k];m=(u[F]@u[F].T)>c;N[k]=m@f[F]
    return N/(np.linalg.norm(N,axis=1,keepdims=True)+1e-12)
def out(m,lods,errs,w=.3,tiled=()):
    P,_,U,C,M,I,_=m;R=[];tl=np.isin(M[:,0],tiled);U=np.where(tl[:,None],0,U)
    k=np.round(np.c_[P*200,U*4096,C*60,M[:,:1]]).astype(np.int64);_,ix,inv=np.unique(k,axis=0,return_index=True,return_inverse=True);t=inv.ravel()[I];ok=lambda t:t[(t[:,0]!=t[:,1])&(t[:,1]!=t[:,2])&(t[:,0]!=t[:,2])];t=ok(t);P,U,C,M=[x[ix] for x in (P,U,C,M)]
    for n,e in zip(lods,errs):
        d=np.zeros(t.size,np.uint32);r=np.zeros(1,np.float32);q=mo.simplify_with_attributes(d,t.astype(np.uint32).ravel().copy(),P.astype(np.float32),U.astype(np.float32),np.array([w,w],np.float32),target_index_count=int(n*3),target_error=float(e),options=mo.SIMPLIFY_PRUNE if n!=lods[-1] else 0,result_error=r);t=ok(d[:q].reshape(-1,3).astype(np.int64));nn=crease(P,t);q=P[t];f=np.abs(np.cross(q[:,1]-q[:,0],q[:,2]-q[:,0]));ax=np.where((f[:,1]>f[:,0])&(f[:,1]>f[:,2]),1,np.where(f[:,0]>f[:,2],0,2)).repeat(3);X=P[t.ravel()]*.4;bx=np.where((ax==0)[:,None],np.c_[X[:,2],-X[:,1]],np.where((ax==1)[:,None],np.c_[X[:,0],X[:,2]],np.c_[X[:,0],-X[:,1]])) # tiling brick, plaster and roof iron: laid on by direction
        c=t.ravel();tc=tl[c];key=np.c_[c,np.round(nn*24),np.where(tc,ax+1,0)].astype(np.int64);_,i2,v2=np.unique(key,axis=0,return_index=True,return_inverse=True);s=c[i2];V=np.zeros(len(s),dtype=[('p','<f4',3),('n','i1',4),('u','<f4',2),('c','u1',4),('m','u1',4)]);V['p']=P[s];V['n'][:,:3]=np.round(nn[i2]*127);V['u']=np.where(tc[i2][:,None],bx[i2],U[s]);V['c'][:,:3]=np.round(np.clip(C[s],0,1)*255);V['m'][:,:3]=np.round(M[s]);R.append((V,v2.reshape(-1,3).astype(np.uint32)))
    print([(len(x[1]),len(x[0])) for x in R],P[t].reshape(-1,3).min(0).round(1),P[t].reshape(-1,3).max(0).round(1));return R
def turn(m,a): c,s=np.cos(a),np.sin(a);R=np.array([[c,0,-s],[0,1,0],[s,0,c]]);m[0]=m[0]@R.T;m[1]=m[1]@R.T
def squareness(m,lo,hi):
    """angle of the walls of a square tower"""
    P,I=m[0],m[5];q=P[I];y=q[...,1].mean(1);n=np.cross(q[:,1]-q[:,0],q[:,2]-q[:,0]);a=np.linalg.norm(n,axis=1);k=(y>lo)&(y<hi)&(np.abs(n[:,1])<.2*a);w=a[k];t=np.arctan2(n[k,2],n[k,0]);return np.angle((w*np.exp(4j*t)).sum())/4
if __name__=='__main__':
    R=[]
    b=load('33fea90e');P=b[0];top=P[P[:,1]>P[:,1].max()*.97+P[:,1].min()*.03].mean(0);P-=[top[0],P[:,1].min(),top[2]];P*=65./P[:,1].max();print('basil',P.min(0).round(1),P.max(0).round(1),len(b[5]))
    # clean the washed-out plaster and brick of the model a little
    for l in b[6]: T=LC[l];g=T.mean(2,keepdims=True);LC[l]=np.clip(((g+(T-g)*.86)*.92 if l!=b[6][0] else T*np.array([1.36,1.25,1.08])),0,232)
    R.append(['basil',out(b,(52000,15000,3500),(.0016,.006,.03),.3,b[6][:3]+[255])])
    s=load('0f1aaa45');P=s[0];top=P[P[:,1]>P[:,1].max()-.12].mean(0);P-=[top[0],0,top[2]];k=71./(P[:,1].max()-np.percentile(P[:,1],.5));P*=k;P[:,1]-=np.percentile(P[:,1],.5);a=squareness(s,36,44);turn(s,-a);P=s[0]
    # which way the lower front gate looks
    low=P[(P[:,1]>5)&(P[:,1]<15)];h=[(np.abs(low[:,1-0 if 0 else 2])<8).sum()]*0;d=[((np.abs(low@np.array([-np.sin(q),0,np.cos(q)]))<7)&((low@np.array([np.cos(q),0,np.sin(q)]))>11)&((low@np.array([np.cos(q),0,np.sin(q)]))<22)).sum() for q in (0,np.pi/2,np.pi,-np.pi/2)];print('gate votes',d,'angle',a)
    q=(0,np.pi/2,np.pi,-np.pi/2)[int(np.argmax(d))];turn(s,-q);P=s[0];np.save('v3/spas.npy',P[::7]);desnow(s,71.,.735,(1.3,.98,.9))
    crop(s,lambda x,y,z:(np.abs(z)<9.6)&(x>-9.8)&(x<(21.))&(y>-1.5)&(y<67.6));R.append(['spasskaya',out(s,(50000,14000,3000),(.002,.008,.04))])
    t=load('ddb6f1d3');P=t[0];top=P[P[:,1]>P[:,1].max()-.03].mean(0);P-=[top[0],0,top[2]];k=46.2/(P[:,1].max()-0);P*=k;P[:,1]-=np.percentile(P[np.hypot(P[:,0],P[:,2])<7][:,1],1);desnow(t,46.2,2,(1.22,.96,.88));
    def cyl(x,y,z): r=np.hypot(x,z);return r<np.where(y<20,5.6,6.3)
    crop(t,cyl);R.append(['beklemishev',out(t,(22000,6000,1300),(.003,.01,.04))])
    J,D=[],b''
    for n,l in R:
        e=[]
        for v,i in l: e.append([len(D),len(v),len(i)]);D+=v.tobytes()+i.tobytes()
        J.append(dict(id=n,lods=e))
    j=json.dumps(J,separators=(',',':')).encode();j+=b' '*(-(8+len(j))%4);z=gzip.compress(b'LMK1'+struct.pack('<I',len(j))+j+D,9,mtime=0);open(OUT+'/landmarks.bin','wb').write(z)
    while len(LC)%4: LC.append(np.zeros((1024,1024,3)))
    S=np.vstack([np.hstack(LC[i:i+4]) for i in range(0,len(LC),4)]);cv2.imwrite(OUT+'/tex/lm_c.webp',cv2.cvtColor(S.astype(np.uint8),cv2.COLOR_RGB2BGR),[cv2.IMWRITE_WEBP_QUALITY,84]);print(len(z)//1024,'KB',S.shape,os.path.getsize(OUT+'/tex/lm_c.webp')//1024)
