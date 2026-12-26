# Real tree models -> assets/trees.bin + assets/tex/tree_c.webp / tree_a.webp
# Near: the model itself. Middle: a thinned set of its own leaf sprays, each enlarged to keep the crown's cover.
# Far: one quad that turns to the camera, painted from the near model (summer and bare-branch versions).
import sys,json,gzip,struct,numpy as np,cv2,os
sys.path[:0]=['tools','v3']
from glb import GLB
from props import GLTF,simp
from splat import sample,splat
from scipy.sparse import coo_matrix
from scipy.sparse.csgraph import connected_components
from scipy.cluster.vq import kmeans2
OUT=sys.argv[1] if len(sys.argv)>1 else '/home/user/ilias-the-great/assets';S=512
rng=np.random.default_rng(5);LC,LA,NAMES=[],[],[]
lin=lambda c:(c/255.)**2.2
def dilate(c,a,n=40):
    c=c.copy().astype(np.float32);m=(a>90).astype(np.float32);C=c*m[...,None]
    for _ in range(9):
        k=cv2.blur(m,(9,9));B=cv2.blur(C,(9,9));f=(m<.5)&(k>.01);C[f]=B[f]/k[f][:,None];m[f]=1
    mean=(c*(a>90)[...,None]).sum((0,1))/max(1,(a>90).sum());C[m<.5]=mean;return C
def tile(name,c,a=None,n=None,mean=None,sat=1,tint=None):
    """c: BGR 0-255; mean: wanted linear luminance of the covered part"""
    c=cv2.resize(np.asarray(c,np.float32),(S,S),interpolation=cv2.INTER_AREA);a=np.full((S,S),255,np.float32) if a is None else cv2.resize(np.asarray(a,np.float32),(S,S),interpolation=cv2.INTER_AREA)
    if (a<250).any(): c=dilate(c,a)
    if sat!=1: g=c.mean(2,keepdims=True);c=g+(c-g)*sat
    if tint: c=c*np.array(tint,np.float32)
    if mean:
        l=lin(np.clip(c,0,255))@np.array([.07,.72,.21]);m=l[a>90].mean();c=c*(mean/m)**(1/2.2)
    q=np.full((S,S,3),128,np.float32);q[...,2]=a
    if n is not None: q[...,1]=n[...,0]*127+128;q[...,0]=n[...,1]*127+128
    LC.append(np.clip(c,0,255).astype(np.uint8));LA.append(np.clip(q,0,255).astype(np.uint8));NAMES.append(name);return len(LC)-1
def rgba(g,m):
    b=m.get('pbrMetallicRoughness',{}).get('baseColorTexture') or m['extensions']['KHR_materials_pbrSpecularGlossiness']['diffuseTexture'];t=b['index'];i=cv2.cvtColor(np.array(g.img(t).convert('RGBA')),cv2.COLOR_RGBA2BGRA);return i[...,:3],i[...,3]
def comps(P,t):
    k=np.round(P*2e3).astype(np.int64);_,w=np.unique(k,axis=0,return_inverse=True);w=w.ravel();q=w[t];n=w.max()+1
    G=coo_matrix((np.ones(2*len(t)),(np.r_[q[:,0],q[:,1]],np.r_[q[:,1],q[:,2]])),shape=(n,n));return connected_components(G,False)[1][q[:,0]]
class Tree: # bark: (p,n,uv,layer) ; leaves: triangles soup with component ids
    pass
def merge(L):
    b=0;P,N,U,I=[],[],[],[]
    for p in L: P.append(p['p']);N.append(p['n']);U.append(p['uv']);I.append(p['ix']+b);b+=len(p['p'])
    return np.vstack(P),np.vstack(N),np.vstack(U),np.vstack(I)
def crown(T): # centre and half size of the leaves
    lo,hi=np.percentile(T.lp.reshape(-1,3),[2,98],axis=0);T.c=(lo+hi)/2;T.h=(hi-lo)/2
def leafmesh(T,keep=1.,spher=.75):
    """leaf triangles, thinned component by component and enlarged about each centre"""
    P,U,cid=T.lp,T.lu,T.lc;n=cid.max()+1
    if keep<1:
        o=T.order[:max(8,int(n*keep))];m=np.zeros(n,bool);m[o]=1;f=m[cid];P,U,cid=P[f],U[f],cid[f]
        cen=np.zeros((n,3));cnt=np.bincount(np.repeat(cid,3),minlength=n)
        for k in range(3): cen[:,k]=np.bincount(np.repeat(cid,3),P[...,k].ravel(),n)/np.maximum(cnt,1)
        P=cen[cid][:,None]+(P-cen[cid][:,None])*min(3.2,keep**-.5*.93)
    g=np.cross(P[:,1]-P[:,0],P[:,2]-P[:,0]);g/=np.linalg.norm(g,axis=1,keepdims=True)+1e-12
    q=(P.reshape(-1,3)-T.c)/T.h;d=np.linalg.norm(q,axis=1);o=q/(d[:,None]+1e-6)+[0,.25,0];gg=np.repeat(g,3,0);gg*=np.sign((gg*o).sum(1))[:,None]+.001
    N=o*spher+gg*(1-spher);N/=np.linalg.norm(N,axis=1,keepdims=True)+1e-9
    ao=np.clip(.25+.75*np.clip(d,0,1.05)**1.6,.2,1);ao*=.82+.18*np.clip(q[:,1]*.5+.5,0,1)
    V=dict(p=P.reshape(-1,3),n=N,uv=U.reshape(-1,2),ao=ao,layer=T.leaf,type=1,sway=.4+.6*np.clip(np.hypot(q[:,0],q[:,2]),0,1))
    # weld equal vertices
    k=np.round(np.c_[V['p']*1e3,V['uv']*4e3]).astype(np.int64);_,ix,inv=np.unique(k,axis=0,return_index=True,return_inverse=True)
    return {a:(v[ix] if isinstance(v,np.ndarray) else v) for a,v in V.items()},inv.reshape(-1,3)
def barkmesh(T,target,drop=0):
    out=[]
    for p,n,u,t,ly,w in T.bark:
        if drop and len(t)>40: # leave out twigs too thin to see
            c=comps(p,t);k=c.max()+1;a=np.bincount(c,np.linalg.norm(np.cross(p[t[:,1]]-p[t[:,0]],p[t[:,2]]-p[t[:,0]]),axis=1),k);t=t[a[c]>=np.quantile(a,1-1/drop) if k>8 else np.ones(len(t),bool)]
        z=np.zeros((len(p),4),np.float32);v,nn,uu,_,_,tt=simp(p,n,u,z,z,t,max(24,int(target*w)),.03,0)
        out.append((dict(p=v,n=nn,uv=uu,ao=np.full(len(v),.9),layer=ly,type=0,sway=np.zeros(len(v))),tt))
    return out
def pack(parts):
    V,I=[],[];b=0
    for v,t in parts:
        n=len(v['p']);r=np.zeros(n,dtype=[('p','<f4',3),('n','i1',4),('u','<i2',2),('k','u1',4)]);r['p']=v['p'];r['n'][:,:3]=np.round(v['n']*127);r['n'][:,3]=np.round(v['ao']*127);r['u']=np.clip(np.round(v['uv']*512),-32767,32767);r['k'][:,0]=v['layer'];r['k'][:,1]=v['type'];r['k'][:,2]=np.round(np.clip(v['sway'],0,1)*255);V.append(r);I.append(t+b);b+=n
    return np.concatenate(V),np.vstack(I).astype(np.uint32)
def picture(T,bare=None):
    """the tree seen from the side, for the far quad"""
    H=T.H;lo=min(0,T.lp[...,1].min());half=max(H/2,np.abs(T.lp[...,[0,2]]).max())*1.03;px=2*half/S;dens=1.7/(px/1.6)**2;Ps=[]
    for v,t in barkmesh(T,1e9):
        c=LC[v['layer']].astype(np.float32);p,cc,n=sample(v['p'][t],v['uv'][t],None,c,None,dens*2,rng,4000);Ps.append((p,cc*.8,n))
    lv,lt=leafmesh(T,(1. if len(T.lp)<20000 else .5) if bare is None else min(.45,900/(T.lc.max()+1)));ly=T.leaf if bare is None else bare;P=lv['p'][lt];p,cc,n=sample(P,lv['uv'][lt],None,LC[ly].astype(np.float32),LA[ly][...,2],dens,rng,4000)
    q=(p-T.c)/T.h;d=np.linalg.norm(q,axis=1);o=q/(d[:,None]+1e-6)+[0,.25,0];n=n*np.sign((n*o).sum(1))[:,None];n=o*.75+n*.25;n/=np.linalg.norm(n,axis=1,keepdims=True)
    ao=np.clip(.25+.75*np.clip(d,0,1.05)**1.6,.2,1)*(.82+.18*np.clip(q[:,1]*.5+.5,0,1));Ps.append((p,cc*(ao[:,None]**.45),n))
    p,c,n=[np.concatenate(x) for x in zip(*Ps)];a=T.view;R=np.array([np.cos(a),0,np.sin(a)]);C,A,M=splat(p,c,n,R,np.array([0,1.,0]),np.array([0,half+lo,0]),half,S,2,2 if bare is None else 1)
    A=np.clip(A*(1.15 if bare is None else 1.5),0,1);return C,A*255,M,half
def far(T,name):
    C,A,M,h=picture(T);l=tile(name,C,A,M);T.half=h;T.far=l;T.farw=l
    if T.bare is not None: C,A,M,_=picture(T,T.bare);T.farw=tile(name+'_w',C,A,M)
    q=np.array([[-h,0,0],[h,0,0],[h,2*h,0],[-h,2*h,0]],float);e=.004;uv=np.array([[e,1-e],[1-e,1-e],[1-e,e],[e,e]]);v=dict(p=q,n=np.array([[-.7,-.3,.6],[.7,-.3,.6],[.6,.6,.5],[-.6,.6,.5]]),uv=uv,ao=np.ones(4),layer=l,type=2+(T.farw-l),sway=np.zeros(4))
    return pack([(v,np.array([[0,1,2],[0,2,3]]))])
def finish(T,cx=None):
    g=np.vstack([b[0] for b in T.bark]);f=g[g[:,1]<g[:,1].min()+.04*np.ptp(g[:,1])];return f.mean(0)*[1,0,1]+[0,g[:,1].min(),0]
def load(f,bark,leaf,H,barkL,leafL,bareL,sel=None,cut=None):
    g=GLB(f'glb/{f}.glb');L=[p for p in g.prims() if sel is None or sel in p['name']];B=[p for p in L if p['mat'].get('name')==bark];F=[p for p in L if p['mat'].get('name')==leaf]
    p,n,u,t=merge(B);lp,ln,lu,lt=merge(F);T=Tree();s=H/(max(p[:,1].max(),lp[:,1].max())-p[:,1].min());T.H=H
    T.bark=[(p,n,u,t,barkL,1.)];o=finish(T);u=u-np.floor(u.min(0));T.bark=[((p-o)*s,n,u,t,barkL,1.)];T.lp=(lp[lt]-o)*s;T.lu=lu[lt];T.lc=comps(T.lp.reshape(-1,3),np.arange(3*len(lt)).reshape(-1,3));T.leaf=leafL;T.bare=bareL;T.order=rng.permutation(T.lc.max()+1);T.view=.6;crown(T)
    print(f,sel,'bark',len(t),'leaf',len(lt),'sprays',T.lc.max()+1,'uv',lu.min(0).round(2),lu.max(0).round(2));return T
def cone(T,P,w):
    """a forest fir grows uneven; one that was planted in the open is a cone with hanging branches"""
    y=np.clip(P[...,1]/T.H,0,1);r=np.hypot(P[...,0],P[...,2]);k=np.interp(y,T.ry,T.rr);want=w*T.H/13.5*np.clip(1.02-y,0,1)**.82*np.clip(.72+y*3.2,0,1)*(1+.07*np.sin(P[...,1]*4.3));g=np.clip(want/k,.05,1.7);f=np.clip((r-.12)/.3,0,1);g=1+(g-1)*f;O=P.copy();O[...,0]*=g;O[...,2]*=g;O[...,1]-=.11*(r*g)**1.35*f*np.clip(1.1-y,0,1);return O
def fir(tag,shift,H,rot,barkL,k,wide=2.75):
    g=GLTF('v3/ph/src/fir_tree_01');L=[p for p in g.prims() if tag in p['name']];tr=[p for p in L if 'trunk' in p['mat']['name']];br=[p for p in L if p['mat']['name'].endswith('_bark')];tw=[p for p in L if 'twig' in p['mat']['name']]
    T=Tree();tp,tn,tu,tt=merge(tr);bp,bn,bu,bt=merge(br);q=tp[tp[:,1]<.4];o=np.array([q[:,0].mean(),shift,q[:,2].mean()]);p,n,u,t=merge(tw);top=p[:,1].max();s=H/(top-shift);c,si=np.cos(rot),np.sin(rot);R=np.array([[c,0,-si],[0,1,0],[si,0,c]])*s
    keep=tp[tt][:,:,1].max(1)>shift-.3;T.bark=[((tp-o)@R.T,tn@R.T/s,tu*[2,3],tt[keep],barkL,.35),((bp-o)@R.T,bn@R.T/s,bu*3,bt,barkL,.65)];T.H=H
    tex=cv2.imread('v3/ph/src/fir_tree_01/textures/fir_tree_01_twig_diff_1k.jpg');P=((p-o)@R.T)[t];U=u[t];C=P.mean(1);r=np.hypot(C[:,0],C[:,2]);T.ry=np.linspace(0,1,15);T.rr=np.array([np.percentile(r[m],93) if (m:=np.abs(C[:,1]/H-q)<.05).sum()>200 else .3 for q in T.ry]);T.rr[0]=T.rr[1];T.P0=P;P=cone(T,P,wide);T.bark=[(cone(T,b[0],wide),*b[1:]) for b in T.bark];C=P.mean(1);w=[1,1.7,1];sub=C[rng.choice(len(C),50000,False)]*w;cen,_=kmeans2(sub,k,12,minit='++',seed=3)
    from scipy.spatial import cKDTree
    lab=cKDTree(cen).query(C*w)[1];cards=[];
    for j in range(k):
        m=np.flatnonzero(lab==j)
        if len(m)<60: continue
        X=C[m];mu=X.mean(0);e=np.linalg.eigh(np.cov((X-mu).T))[1][:,::-1].T;out=mu*[1,0,1];out/=np.linalg.norm(out)+1e-6
        # along the branch: outward direction inside the flat plane of the spray
        nrm=e[2]*np.sign(e[2][1]+1e-9);a=out-nrm*(out@nrm);a=a/np.linalg.norm(a) if np.linalg.norm(a)>.25 else e[0];b=np.cross(nrm,a);A,B=(X-mu)@a,(X-mu)@b
        a0,a1=np.percentile(A,[.5,99.5]);b0,b1=np.percentile(B,[.5,99.5]);cards.append((mu+a*(a0+a1)/2+b*(b0+b1)/2,a*(a1-a0)/2,b*(b1-b0)/2,nrm,len(m),m))
    n0=np.array([x[4]/(np.linalg.norm(x[1])*np.linalg.norm(x[2])) for x in cards]);asp=np.array([np.linalg.norm(x[1])/np.linalg.norm(x[2]) for x in cards]);sc=np.abs(asp-np.median(asp))/np.median(asp)-n0/np.percentile(n0,90)*1.2;X0=T.P0.mean(1);R=[spray(X0,c[5]) for c in cards if .2<c[0][1]/H<.7];flat=[abs(np.linalg.eigvalsh(np.cov((X0[q[5]]-q[0]).T))[0])**.5/np.linalg.norm(q[1])-min(q[4],9000)/3e4 for q in R];T.reps=[R[i] for i in np.argsort(flat)[:3]];T.P,T.U,T.tex=P,U,tex;T.cards=cards;T.view=.4;T.bare=None;return T
def spray(X0,m):
    X=X0[m];mu=X.mean(0);e=np.linalg.eigh(np.cov((X-mu).T))[1][:,::-1].T;out=mu*[1,0,1];out/=np.linalg.norm(out)+1e-6;n=e[2]*np.sign(e[2][1]+1e-9);a=out-n*(out@n);a=a/np.linalg.norm(a) if np.linalg.norm(a)>.25 else e[0];b=np.cross(n,a);s=max(np.percentile(np.abs((X-mu)@a),97),np.percentile(np.abs((X-mu)@b),97));return mu,a*s,b*s,n,len(m),m
def firtiles(T):
    ids=[]
    for i,(c,a,b,nr,_,m) in enumerate(T.reps):
        la,lb=np.linalg.norm(a),np.linalg.norm(b);h=1.06;C=T.P0.mean(1)-c;x,y,z=C@(b/lb**2),C@(a/la**2),C@nr;near=(np.abs(x)<1.1)&(np.abs(y)<1.1)&(np.abs(z)<.3*max(la,lb));P=T.P0[near];U=T.U[near]
        # whole needles are kept or left out, so the outline of the spray is needles too, never a cut
        k=comps(P.reshape(-1,3),np.arange(3*len(P)).reshape(-1,3));n=np.bincount(k);x,y=[np.bincount(k,v[near])/n for v in (x,y)]
        w=np.clip((y+1.02)/.55+.25,0,1)*np.clip(1-np.clip((y+.25)/1.27,0,1)**1.5,0,1);d=(y-np.abs(x)*.75)*(4.2+i*.6)+(x>0)*.45+i*.31;w=w*(.62+.42*np.abs(2*(d-np.floor(d))-1));keep=(np.abs(x)<w)&(rng.random(len(n))<.8);P,U=P[keep[k]],U[keep[k]]
        r=b/lb;up=a/la;Q=np.stack([(P-c)@r/lb,(P-c)@up/la,(P-c)@nr/la],-1);p,cc,nn=sample(Q,U,None,T.tex.astype(np.float32),None,9*(S/2/h)**2,rng,4000)
        # new growth at the ends is lighter
        cc=cc*(.72+.62*np.clip(.35*p[:,1:2]+.65*np.abs(p[:,:1])+.3,0,1));C,A,M=splat(p,cc,nn,np.array([1,0,0.]),np.array([0,1.,0]),np.zeros(3),h,S,2,2);ids.append(tile(f'fir{i}',C,np.clip(A*1.35,0,1)*255,None,.06,.85,(1.16,1.03,.92)))
    return ids
def firleaves(T,ids,frac,grow=1.08,cross=.6):
    o=rng.permutation(len(T.cards));o=np.array(sorted(o,key=lambda i:T.cards[i][0][1]<.8*T.H))[:int(len(T.cards)*frac)];P,U,Ly=[],[],[];s=grow*max(1,frac**-.5*.95)
    for j,i in enumerate(o):
        c,a,b,n,_,_=T.cards[i];e=np.clip((c[1]/T.H-.8)/.12,0,1);z=max(1,(.34-.16*e)/np.linalg.norm(a)) if e else 1;a,b=a*(s+(1.15-s)*e)*z,b*(s+(1.15-s)*e)*z*(1 if rng.random()<.5 else -1)
        for w in ([b,n*np.linalg.norm(b)*.75] if rng.random()<cross else [b]):
            q=[c-a-w,c-a+w,c+a+w,c+a-w];uv=np.array([[0,1],[1,1],[1,0],[0,0]])*.992+.004;P+=[[q[0],q[1],q[2]],[q[0],q[2],q[3]]];U+=[uv[[0,1,2]],uv[[0,2,3]]];Ly+=[ids[j%len(ids)]]*2
    return np.array(P),np.array(U),np.array(Ly)
def firmesh(T,ids,frac,cross):
    P,U,Ly=firleaves(T,ids,frac,cross=cross);p=P.reshape(-1,3);r=np.hypot(p[:,0],p[:,2]);R=np.interp(p[:,1]/T.H,[0,.1,1],[2.6,2.6,.3])*T.H/13.5;x=np.clip(r/R,0,1.1);n=np.c_[p[:,0]/(r+.05),np.full(len(p),.55),p[:,2]/(r+.05)];n/=np.linalg.norm(n,axis=1,keepdims=True)
    V=dict(p=p,n=n,uv=U.reshape(-1,2),ao=np.clip(.22+.78*x**1.2,0,1),layer=np.repeat(Ly,3),type=1,sway=.15+.3*np.clip(x,0,1));k=np.round(np.c_[V['p']*1e3,V['uv']*4e3]).astype(np.int64);_,ix,inv=np.unique(k,axis=0,return_index=True,return_inverse=True)
    return {a:(v[ix] if isinstance(v,np.ndarray) else v) for a,v in V.items()},inv.reshape(-1,3)
def firfar(T,name,ids):
    v,t=firmesh(T,ids,1.,1.);H=T.H;half=H/2*1.03;px=2*half/S;Ps=[]
    for b,bt in barkmesh(T,1e9): p,c,n=sample(b['p'][bt],b['uv'][bt],None,LC[b['layer']].astype(np.float32),None,1.7/(px/1.6)**2,rng,4000);Ps.append((p,c*.6,n))
    for l in ids:
        m=v['layer'][t[:,0]]==l;p,c,n=sample(v['p'][t[m]],v['uv'][t[m]],None,LC[l].astype(np.float32),LA[l][...,2],1.7/(px/1.6)**2,rng,4000);r=np.hypot(p[:,0],p[:,2]);R=np.interp(p[:,1]/H,[0,.1,1],[2.6,2.6,.3])*H/13.5;x=np.clip(r/R,0,1.1);o=np.c_[p[:,0]/(r+.05),np.full(len(p),.55),p[:,2]/(r+.05)];o/=np.linalg.norm(o,axis=1,keepdims=True);Ps.append((p,c*(np.clip(.22+.78*x**1.2,0,1)**.45)[:,None],o))
    p,c,n=[np.concatenate(x) for x in zip(*Ps)];a=T.view;C,A,M=splat(p,c,n,np.array([np.cos(a),0,np.sin(a)]),np.array([0,1.,0]),np.array([0,half,0]),half,S,2,2);l=tile(name,C,np.clip(A*1.25,0,1)*255,M);h=half;T.half=h
    q=np.array([[-h,0,0],[h,0,0],[h,2*h,0],[-h,2*h,0]],float);e=.004;uv=np.array([[e,1-e],[1-e,1-e],[1-e,e],[e,e]]);return pack([(dict(p=q,n=np.array([[-.7,-.3,.6],[.7,-.3,.6],[.6,.6,.5],[-.6,.6,.5]]),uv=uv,ao=np.ones(4),layer=l,type=2,sway=np.zeros(4)),np.array([[0,1,2],[0,2,3]]))])
if __name__=='__main__':
    gm,gb,go,gc,gp=[GLB(f'glb/{x}.glb') for x in ('4b27adcf','de6263e5','d841c3bc','caf08182','ec7c1d30')];mt=lambda g,n:rgba(g,next(m for m in g.j['materials'] if m['name']==n))
    bm=tile('bark_maple',mt(gm,'sugar_maple_bark')[0],mean=.11);bb=tile('bark_birch',mt(gb,'bark')[0]);bo=tile('bark_oak',mt(go,'bark1')[0],mean=.10);bp=tile('bark_poplar',mt(gp,'Material.002')[0],mean=.2,sat=.8);f=cv2.imread('v3/ph/src/fir_tree_01/textures/fir_tree_01_bark_diff_1k.jpg');bf=tile('bark_fir',f,mean=.055)
    c,a=mt(gm,'sugar_maple_leaf');g=cv2.GaussianBlur(c,(0,0),1.2).astype(float);k=((g[...,1]<92)&(g[...,1]>g[...,2]+4)&(g[...,1]>g[...,0]+6)).astype(np.uint8)*255;k=cv2.morphologyEx(k,cv2.MORPH_CLOSE,np.ones((7,7)));q,lab,st,_=cv2.connectedComponentsWithStats(k);k[np.isin(lab,np.flatnonzero(st[:,4]<.02*k.size))]=0;a=cv2.GaussianBlur(k,(0,0),1.);lm=tile('leaf_maple',c,a,mean=.085,sat=.85);c,a=mt(gb,'leaves');lb=tile('leaf_birch',c,a,mean=.125,sat=.75,tint=(.62,1,1.12));c,a=mt(gc,'Leaf');lc=tile('leaf_oak',c,a,mean=.105,sat=.85);c,a=mt(gp,'Material.001');lp=tile('leaf_poplar',c,a,mean=.10,sat=.9)
    c,a=mt(go,'leaf1');h,w=a.shape;c,a=c[int(h*.7):,int(w*.42):],a[int(h*.7):,int(w*.42):];ys,xs=np.where(a>60);c,a=c[ys.min():ys.max()+1,xs.min():xs.max()+1],a[ys.min():ys.max()+1,xs.min():xs.max()+1] # a bare twig, stem at the right
    tw=tile('twig_v',np.rot90(c),np.clip(np.rot90(a)*1.6,0,255),mean=.07,sat=.7);th=tile('twig_h',np.rot90(c,2),np.clip(np.rot90(a,2)*1.6,0,255),mean=.07,sat=.7)
    A=load('4b27adcf','sugar_maple_bark','sugar_maple_leaf',10.5,bm,lm,tw);B=load('caf08182','Oak_Bark','Leaf',13.5,bo,lc,th);C=load('ec7c1d30','Material.002','Material.001',19,bp,lp,tw)
    W=[load('de6263e5','bark','leaves',h,bb,lb,tw,sel=s) for s,h in (('birch-1',13),('birch-2',15.5),('birch-4',14))]
    F=[fir('_a_LOD0',5.3,13.5,0,bf,620,2.75),fir('_b_LOD0',3.4,12.5,1.,bf,560,2.35),fir('_a_LOD0',7.2,12.,2.4,bf,560,2.6)];ids=firtiles(F[0])
    R=[]
    for n,T,l0,l1,b0,b1 in (('maple',A,1,.16,4500,420),('linden',B,min(1,2600/(B.lc.max()+1)),500/(B.lc.max()+1),4200,420),('poplar',C,1,.3,3380,420),('birch1',W[0],1,.4,2200,260),('birch2',W[1],1,.36,2700,300),('birch4',W[2],1,.36,2500,280)): R.append([pack(barkmesh(T,b0,1 if b0>2000 and n!='linden' else 6)+[leafmesh(T,l0)]),pack(barkmesh(T,b1,8)+[leafmesh(T,l1)]),far(T,n)])
    for i,T in enumerate(F): R.append([pack(barkmesh(T,2600)+[firmesh(T,ids,1.,.45)]),pack(barkmesh(T,260,8)+[firmesh(T,ids,.62,.35)]),firfar(T,f'spruce{i}',ids)])
    J,D=[],b''
    for r in R:
        e=[]
        for v,i in r: e.append([len(D),len(v),len(i)]);D+=v.tobytes()+i.tobytes()
        J.append(e)
    print([[x[2] for x in e] for e in J]);j=json.dumps(J,separators=(',',':')).encode();j+=b' '*(-(8+len(j))%4);b=gzip.compress(b'TRE1'+struct.pack('<I',len(j))+j+D,9,mtime=0);open(OUT+'/trees.bin','wb').write(b)
    while len(LC)%8: LC.append(np.zeros((S,S,3),np.uint8));LA.append(np.zeros((S,S,3),np.uint8))
    sh=lambda L:np.vstack([np.hstack(L[i:i+8]) for i in range(0,len(L),8)]);cv2.imwrite(OUT+'/tex/tree_c.webp',sh(LC),[cv2.IMWRITE_WEBP_QUALITY,86]);cv2.imwrite(OUT+'/tex/tree_a.webp',sh(LA),[cv2.IMWRITE_WEBP_QUALITY,88]);print(NAMES,len(b)//1024,'KB',os.path.getsize(OUT+'/tex/tree_c.webp')//1024,os.path.getsize(OUT+'/tex/tree_a.webp')//1024)
    a=sh(LA)[...,2:]/255.;cv2.imwrite('v3/tt.png',cv2.resize((sh(LC)*a+150*(1-a)).astype(np.uint8),None,fx=.5,fy=.5,interpolation=cv2.INTER_AREA))
