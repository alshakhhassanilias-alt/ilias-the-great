import sys,re,json,struct,gzip,numpy as np
sys.path.insert(0,'tools')
from glb import GLB
from PIL import Image
import meshoptimizer as mo
from multiprocessing import Pool
import ctypes as ct,meshoptimizer.simplifier as _ms
_U=ct.POINTER(ct.c_uint);_F=ct.POINTER(ct.c_float);_z=ct.c_size_t
_ms.lib.meshopt_simplifyWithAttributes.argtypes=[_U,_U,_z,_F,_z,_z,_F,_z,_F,_z,ct.POINTER(ct.c_ubyte),_z,ct.c_float,ct.c_uint,_F];_ms.lib.meshopt_simplifyWithAttributes.restype=_z
# id: file, real length, front axis, exclude, options
C={
'sedan':dict(f='7fd6e157',L=4.45,F='-X'),
'hatch':dict(f='055ff8a2',L=3.95,F='-X'),
'suv':dict(f='2866efdf',L=4.35,F='-X'),
'xover':dict(f='edc994ad',L=4.68,F='+Z',ex='Shadow'),
'gwagon':dict(f='a7fdd688',L=4.65,F='+Z',nrm=1),
'mazda':dict(f='87208c27',L=4.6,F='+Z'),
'vaz05':dict(f='300e85f5',L=4.13,F='+Z',hue=1),
'volga':dict(f='784ffea5',L=4.76,F='+Z',ex='Icosphere'),
'buhanka':dict(f='4f45aa2e',L=4.36,F='+Z',hue=1),
'niva':dict(f='b67df18b',L=3.74,F='-X',hue=1),
'vaz99':dict(f='a2053323',L=4.2,F='+Z',tint=1),
'gazel':dict(f='f3daf79e',L=5.5,F='+Z'),
'truck':dict(f='3be03b6a',L=6.6,F='-X'),
'bus':dict(f='14fe03d7',L=11.8,F='+X'),
'super':dict(f='0a20e49a',L=4.6,F='-Z',ex='shadow'),
'coupe':dict(f='22abe528',L=4.4,F='+Z'),
'punto':dict(f='f57b9138',L=3.85,F='-X'),
'caddy':dict(f='1b3c8d3f',L=4.85,F='+Z'),
'vaz07':dict(f='91270dab',L=4.13,F='+Z',hue=1),
'tram':dict(f='dd4aeab1',L=10.4,F='-X',nowheel=1),
'heli':dict(f='91366449',L=0,F='-X',nowheel=1,W=2.1),
'yacht':dict(f='0dd451f2',L=34,F='+Z',nowheel=1),
'ak':dict(f='5c5c30e6',L=.88,F='+Z',nowheel=1,M=(4500,900,150)),
'pistol':dict(f='5f6ec542',L=.2,F='+Z',nowheel=1,M=(2500,500,80)),
'kedr':dict(f='974f6d83',L=.54,F='+Z',nowheel=1,M=(4500,900,150)),
# the file holds the gun twice: keep the one along the z axis
'pump':dict(f='9f647643',L=1.06,F='-Z',nowheel=1,M=(4600,900,150),sel=lambda p:p['p'][:,0].max()<-34.8 and p['p'][:,0].min()>-35.4 and p['p'][:,1].max()<42.95),
# without the silencer, with a PSO-1 sight on the rail (scale, position of the sight's centre)
'svd':dict(f='d4a94122',L=1.225,F='+Z',nowheel=1,ex='Icosphere|Obj\\.001',M=(6000,1000,160),add=('6826bb78','-X',.375,(-.115,.152,-.012))),
'busstop':dict(f='f0e7ff79',L=5.0,F='+X',nowheel=1,M=(6000,1500,200)),
}
ROT={'+X':[[1,0,0],[0,1,0],[0,0,1]],'-X':[[-1,0,0],[0,1,0],[0,0,-1]],'+Z':[[0,0,1],[0,1,0],[-1,0,0]],'-Z':[[0,0,-1],[0,1,0],[1,0,0]]}
def cls(n,m):
    n=n.lower();pb=m.get('pbrMetallicRoughness',{});a=pb.get('baseColorFactor',[1,1,1,1])[3]
    if re.search(r'glass_?rim|rubber|tire|tier|void|black|plastic|rezina|underbody|derma|default(?!$)|grill',n): return 6
    if re.search(r'chrom|metal|alloy|steel|rim|reflector|side_mirr|mirror',n) and not re.search('chrome_red|chrome_lights',n): return 5
    if re.search(r'tail|backlight|chrome_red|reverse',n): return 4
    if re.search(r'(head)?light_?glass|headlight_glass',n): return 2
    if re.search(r'headlight|^lights?$|light$|chrome_lights',n): return 3
    if re.search(r'orange|indicator',n): return 0
    if re.search(r'glass|window|details_transparent',n): return 2
    if re.search(r'body|paint|carcolor|clearcoat|standard1$|^standard$',n): return 1
    return 0
def weld(P,Ix):
    q=np.round(P*2000).astype(np.int64);_,inv=np.unique(q,axis=0,return_inverse=True);return inv.ravel()
def comps(inv,ix):
    import scipy.sparse as sp,scipy.sparse.csgraph as cg
    t=inv[ix];n=inv.max()+1;g=sp.coo_matrix((np.ones(len(t)*2),(np.r_[t[:,0],t[:,1]],np.r_[t[:,1],t[:,2]])),(n,n));return cg.connected_components(g,False)[1][t[:,0]]
def seen(v,ix,kk,keep,strict=0):
    # painter's-algorithm visibility from all around: hidden inner shells cost triangles and poke through when simplified
    import cv2
    g=kk[ix[:,0]]==2;op=np.where(~g)[0];cnt=np.zeros(len(ix),int);S=1100;e=np.abs(v).max();D=[]
    for el,na in((-.5,5),(-.05,14),(.25,16),(.6,12),(1.0,7),(1.5,1)):
        for a in range(na): D.append((el,(a+.5*(el>0))/na*6.2832))
    for el,a in D:
        d=np.array([np.cos(el)*np.cos(a),np.sin(el),np.cos(el)*np.sin(a)]);s_=np.array([-np.sin(a),0,np.cos(a)]);u=np.cross(s_,d);q=np.stack([v@s_,v@u],1);q=((q/e*.5+.5)*S*16).astype(np.int32)
        z=(v@d)[ix[op]].mean(1);o=op[np.argsort(z)];im=np.zeros((S,S,3),np.uint8);T=q[ix[o]]
        for i,t in zip(o.tolist(),T): j=i+1;cv2.fillConvexPoly(im,t,(j&255,j>>8&255,j>>16),shift=4)
        ids=im[...,0].astype(int)|im[...,1].astype(int)<<8|im[...,2].astype(int)<<16;b=np.bincount(ids.ravel(),minlength=len(ix)+1)[1:];cnt+=b[:len(ix)]
    vis=cnt>=2
    # keep whole neighbourhoods of what is visible, so no pinholes appear at panel gaps
    inv=weld(v,ix);t=inv[ix];nv=np.zeros(inv.max()+1,bool);nv[t[cnt>12].ravel()]=1;body=np.isin(kk[ix[:,0]],(1,8));return g|keep|(vis&body)|(cnt>=(10 if strict else 2))|(body&(nv[t].sum(1)>=2))
def renorm(v,n,ix,deg=38):
    # smooth normals inside a crease angle, per corner
    inv=weld(v,ix);t=inv[ix];fn=np.cross(v[ix[:,1]]-v[ix[:,0]],v[ix[:,2]]-v[ix[:,0]]);ar=np.linalg.norm(fn,axis=1);u=fn/(ar[:,None]+1e-12)
    ref=n[ix].mean(1);fl=(ref*u).sum(1)<0;u[fl]*=-1;adj=[[] for _ in range(inv.max()+1)]
    for f in range(len(t)):
        for q in t[f]: adj[q].append(f)
    c=np.cos(np.radians(deg));out=np.zeros((len(t),3,3))
    for f in range(len(t)):
        for j in range(3):
            A=np.array(adj[t[f,j]]);w=(u[A]@u[f]>c)*ar[A];w[A==f]=max(ar[f],1e-12);q=(u[A]*w[:,None]).sum(0);out[f,j]=q/(np.linalg.norm(q)+1e-12)
    return out.reshape(-1,3)
def conv(k):
    c=C[k];g=GLB(f"glb/{c['f']}.glb");P=[p for p in g.prims() if not('ex' in c and re.search(c['ex'],p['name']+p['mat'].get('name',''))) and c.get('sel',lambda p:1)(p)]
    R=np.array(ROT[c['F']],float)
    texs=[];V=[];N=[];U=[];Cc=[];K=[];I=[];b=0
    if 'add' in c: # another model fixed to this one, given in the finished model's own metres
        f2,F2,L2,at2=c['add'][:4];g2=GLB(f'glb/{f2}.glb');Q=[q for q in g2.prims() if len(c['add'])<5 or re.search(c['add'][4],q['name'])];R2=np.array(ROT[F2],float);a=np.vstack([q['p']@R2.T for q in Q]);b2=np.vstack([p['p']@R.T for p in P]);s1=c['L']/(b2[:,0].max()-b2[:,0].min());s2=L2/(a[:,0].max()-a[:,0].min());c1=np.array([(b2[:,0].max()+b2[:,0].min())/2,b2[:,1].min(),(b2[:,2].max()+b2[:,2].min())/2]);ca=(a.max(0)+a.min(0))/2
        for q in Q: q['p']=(((q['p']@R2.T-ca)*s2+at2)/s1+c1)@R;q['n']=(q['n']@R2.T)@R;q['g']=g2
        P+=Q
    for p in P:
        m=p['mat'];pb=m.get('pbrMetallicRoughness',{});nm=m.get('name','')
        if m.get('extensions',{}).get('KHR_materials_pbrSpecularGlossiness'):
            q=m['extensions']['KHR_materials_pbrSpecularGlossiness'];pb=dict(pb);pb.setdefault('baseColorFactor',q.get('diffuseFactor',[1,1,1,1]))
            if 'diffuseTexture' in q: pb['baseColorTexture']=q['diffuseTexture']
        fc=np.array(pb.get('baseColorFactor',[1,1,1,1])[:3]);t=-1
        if 'baseColorTexture' in pb:
            g_=p.get('g',g);ti=(g_,g_.j['textures'][pb['baseColorTexture']['index']]['source'])
            if ti not in texs: texs.append(ti)
            t=texs.index(ti)
        kl=cls(nm,m)
        if t>=0 and kl==1: kl=8 if (c.get('hue') or c.get('tint')) else (1 if k in() else 8)
        if c.get('hue') and t>=0 and kl!=2: kl=8
        if c.get('tint') and kl!=2: kl=8
        V.append(p['p']@R.T);N.append(p['n']@R.T);U.append((p['uv'],t));Cc.append(np.tile(fc**(1/2.2),(len(p['p']),1)));K.append(np.full(len(p['p']),kl));I.append(p['ix']+b);b+=len(p['p'])
    v=np.vstack(V);n=np.vstack(N);col=np.vstack(Cc);kk=np.concatenate(K);ix=np.vstack(I)
    if k=='heli':
        s=2.05/ (np.percentile(v[:,2],80)-np.percentile(v[:,2],20)) if False else 13.0/(v[:,0].max()-v[:,0].min())
    else: s=c['L']/(v[:,0].max()-v[:,0].min())
    v=v*s;v[:,0]-=(v[:,0].max()+v[:,0].min())/2;v[:,2]-=(v[:,2].max()+v[:,2].min())/2;v[:,1]-=v[:,1].min()
    inv=weld(v,ix);cp=comps(inv,ix);nc=cp.max()+1
    wh=[];wi=np.zeros(len(ix),int)-1
    if not c.get('nowheel'):
        lo=np.full((nc,3),1e9);hi=-lo;tv=v[ix]
        np.minimum.at(lo,cp,tv.min(1));np.maximum.at(hi,cp,tv.max(1));sz=hi-lo;ce=(hi+lo)/2
        cand=[i for i in range(nc) if .42<sz[i,0]<1.12 and abs(sz[i,0]-sz[i,1])<.07*max(sz[i,0],.7) and lo[i,1]<.09 and sz[i,2]<.62 and abs(ce[i,2])>.35]
        cand.sort(key=lambda i:-sz[i,0]);cl=[]
        for i in cand:
            for q in cl:
                if abs(q[0]-ce[i,0])<.3 and np.sign(q[1])==np.sign(ce[i,2]): break
            else: cl.append((ce[i,0],ce[i,2],sz[i,0]/2,lo[i,1],i))
        for w,(x,z,r,y0,i0) in enumerate(cl[:6]):
            y=y0+r
            sel=[i for i in range(nc) if np.hypot(max(abs(lo[i,0]-x),abs(hi[i,0]-x)),max(abs(lo[i,1]-y),abs(hi[i,1]-y)))<r*1.45 and max(abs(lo[i,0]-x),abs(hi[i,0]-x))<r*1.06 and max(abs(lo[i,1]-y),abs(hi[i,1]-y))<r*1.06 and np.sign(ce[i,2])==np.sign(z) and abs(ce[i,2]-z)<.45]
            for i in sel: wi[cp==i]=w
            tw=v[ix[wi==w]].reshape(-1,3);wh.append([float(x),float(y),float((tw[:,2].min()+tw[:,2].max())/2),float(r),float(tw[:,2].max()-tw[:,2].min())])
    if k=='super': # the textured shell repeats every painted panel just under the clear coat
        from scipy.spatial import cKDTree as KD
        A=v[ix[kk[ix[:,0]]==1]];rg=np.random.default_rng(1);ar=np.linalg.norm(np.cross(A[:,1]-A[:,0],A[:,2]-A[:,0]),axis=1);j=rg.choice(len(A),600000,p=ar/ar.sum());b_=rg.random((600000,2));fl=b_.sum(1)>1;b_[fl]=1-b_[fl]
        T=KD(np.vstack([A[j,0]+(A[j,1]-A[j,0])*b_[:,:1]+(A[j,2]-A[j,0])*b_[:,1:],A.reshape(-1,3)]));B=v[ix];pt=np.stack([B[:,0],B[:,1],B[:,2],B.mean(1),(B[:,0]+B[:,1])/2,(B[:,1]+B[:,2])/2,(B[:,0]+B[:,2])/2],1);D=T.query(pt.reshape(-1,3))[0].reshape(-1,7)
        dup=(kk[ix[:,0]]==8)&(wi<0)&(D.max(1)<.013);print('duplicate shell',dup.sum(),'of',(kk[ix[:,0]]==8).sum());ix=ix[~dup];wi=wi[~dup]
    if not c.get('M') and k not in('busstop','yacht','tram'):
        ok=seen(v,ix,kk,wi>=0,k=='super');print(k,'visible',ok.sum(),'of',len(ok));ix=ix[ok];wi=wi[ok]
    if c.get('nrm'):
        nn=renorm(v,n,ix);f=ix.ravel();v=v[f];n=nn;col=col[f];kk=kk[f];src=f;ix=np.arange(len(f)).reshape(-1,3)
    else: src=None
    # atlas
    nt=len(texs);gn=1 if nt<=1 else 2 if nt<=4 else 3 if nt<=9 else 4;A=1024;cs=A//gn;at=np.zeros((A,A,4),np.float32);at[...,:3]=1
    uv=np.zeros((len(v),2))+[(A-2.5)/A,(A-2.5)/A] ;b=0
    for i,ti in enumerate(texs):
        g_,ti=ti;im=g_.j['images'][ti];bv=g_.j['bufferViews'][im['bufferView']];import io
        a=np.asarray(Image.open(io.BytesIO(g_.b[bv.get('byteOffset',0):bv.get('byteOffset',0)+bv['byteLength']])).convert('RGBA').resize((cs,cs),Image.LANCZOS)).astype(np.float32)/255
        rgb=a[...,:3].copy();mask=np.zeros((cs,cs))
        if c.get('hue'):
            sat=rgb.max(-1)-rgb.min(-1);L=rgb.mean(-1);w=np.clip(sat/np.maximum(rgb.max(-1),.05)-.12,0,1)*(L>.06)
            h=np.arctan2(np.sqrt(3)*(rgb[...,1]-rgb[...,2]),2*rgb[...,0]-rgb[...,1]-rgb[...,2]);hist,ed=np.histogram(h,72,weights=w*sat);j=hist.argmax();h0=(ed[j]+ed[j+1])/2;dh=np.abs((h-h0+np.pi)%(2*np.pi)-np.pi)
            mask=np.clip((.42-dh)/.12,0,1)*np.clip((sat/np.maximum(rgb.max(-1),.05)-.18)/.12,0,1)*(L>.05)
            ref=np.median(rgb.max(-1)[mask>.6]) if (mask>.6).sum()>50 else 1;gr=np.clip(rgb.max(-1)/ref*.85,0,1.0)[...,None];rgb=rgb*(1-mask[...,None])+gr*mask[...,None]
        elif c.get('tint'):
            sat=rgb.max(-1)-rgb.min(-1);L=rgb.mean(-1);mask=np.clip((.2-sat)/.08,0,1)*np.clip((L-.38)/.1,0,1)
        x,y=i%gn*cs,i//gn*cs;at[y:y+cs,x:x+cs,:3]=rgb;at[y:y+cs,x:x+cs,3]=mask
    b=0
    for (u,t) in U:
        m=len(u)
        if t>=0:
            w=u-np.floor(np.median(u,0)) if True else u
            w=np.where((w<-.002)|(w>1.002),w%1.0,w).clip(0,1);w=w*(cs-3)/cs+1.5/cs
            uv[b:b+m]=(np.array([t%gn,t//gn])+w)/gn
        b+=m
    if src is not None: uv=uv[src]
    if nt<gn*gn or nt==0: at[A-6:,A-6:,:3]=1;at[A-6:,A-6:,3]=0
    else: at[A-6:,A-6:,:3]=1;at[A-6:,A-6:,3]=0
    al=Image.fromarray((np.dstack([at[...,:3],.5+.5*at[...,3]]).clip(0,1)*255).astype(np.uint8),'RGBA')
    AT='/home/user/ilias-the-great/assets/veh/';al.resize((1024,1024) if nt>1 or k in('gazel','super') else (1024,1024)).save(AT+k+'.webp',quality=82,method=5) if nt else None
    # reclassify beacons/lights for single-texture cars by position? -> handled in runtime with light quads
    def pack(tri,center=None):
        used,re_=np.unique(tri,return_inverse=True);re_=re_.reshape(-1,3);vv=v[used].copy()
        if center is not None: vv-=center
        nn=n[used];bad=np.linalg.norm(nn,axis=1)<.3
        if bad.any():
            fn=np.cross(vv[re_[:,1]]-vv[re_[:,0]],vv[re_[:,2]]-vv[re_[:,0]]);nn=np.zeros_like(vv)
            for q in range(3): np.add.at(nn,re_[:,q],fn)
            nn/=np.linalg.norm(nn,axis=1,keepdims=True)+1e-9
        key=np.hstack([np.round(vv*2500),np.round(nn*60),np.round(uv[used]*8192),np.round(col[used]*255),kk[used][:,None]]).astype(np.int64)
        _,fi,iv=np.unique(key,axis=0,return_index=True,return_inverse=True);re_=iv.ravel()[re_]
        return vv[fi],nn[fi],uv[used][fi],col[used][fi],kk[used][fi],re_
    def lod(m,target,err=.02):
        vv,nn,uu,cc,qq,t=m
        if len(t)<=target: return m
        d=np.zeros(t.size,np.uint32);p=vv.astype(np.float32);at_=np.hstack([nn*.4,uu*1.5,cc*.6]).astype(np.float32)
        r=np.zeros(1,np.float32)
        k_=mo.simplify_with_attributes(d,t.astype(np.uint32).ravel(),p,np.hstack([nn,cc]).astype(np.float32),np.array([.35,.35,.35,.5,.5,.5],np.float32),target_index_count=int(target*3),target_error=err,result_error=r);t2=d[:k_].reshape(-1,3)
        if len(t2)>target*1.35:
            d=np.zeros(t.size,np.uint32);k_=mo.simplify_sloppy(d,t2.astype(np.uint32).ravel().copy(),p,target_index_count=int(target*3),target_error=.08);t3=d[:k_].reshape(-1,3)
            if len(t3)>target*.4: t2=t3
        us,rr=np.unique(t2,return_inverse=True);return vv[us],nn[us],uu[us],cc[us],qq[us],rr.reshape(-1,3)
    body=pack(ix[wi<0]);parts=[]
    big=k in('tram','yacht','heli','bus','truck')
    M0={'super':32000}.get(k,20000)
    M0,M1,M2=c.get('M',(M0,14000 if k=='super' else 9000,5000 if k=='super' else 3200));parts.append(('b0',lod(body,M0,.006)));parts.append(('b1',lod(body,M1,.008)));parts.append(('b2',lod(body,M2,.03)))
    if wh:
        w0=min(range(len(wh)),key=lambda i:(wh[i][2]<0,-wh[i][0])) # front right (z>0)
        cw=np.array(wh[w0][:3]);w=pack(ix[wi==w0],cw)
        parts.append(('w0',lod(w,1500,.01)));parts.append(('w1',lod(w,260,.05)))
    out=[];hd=dict(id=k,wheels=[[round(q,3) for q in w] for w in wh],size=[float(q) for q in (v.max(0)-v.min(0)).round(3)],tex=int(nt>0),parts={})
    # light positions: extremes of class 3/4 verts
    for nm,kl in(('hl',3),('tl',4)):
        q=v[kk==kl]
        if len(q): 
            q=q[(q[:,0]>v[:,0].max()*.6) if kl==3 else (q[:,0]<v[:,0].min()*.6)]
            q=q[q[:,2]>.2] if len(q) else q
            if len(q): hd[nm]=[float(x) for x in np.median(q,0).round(2)]
    for nm,(vv,nn,uu,cc,qq,t) in parts:
        S=30000. if np.abs(vv).max()<1 else 3000. if np.abs(vv).max()<10.8 else 1500. if np.abs(vv).max()<21 else 1000.
        a=np.zeros(len(vv),dtype=[('p','<i2',3),('k','<u2'),('n','i1',3),('_','i1'),('u','<u2',2),('c','u1',4)])
        a['p']=np.round(vv*S);a['k']=qq;a['n']=np.round(nn*127);a['u']=np.round(uu.clip(0,1)*65535);a['c'][:,:3]=np.round(cc.clip(0,1)*255);a['c'][:,3]=qq*20
        o=mo.optimize_vertex_cache if False else None
        hd['parts'][nm]=[len(vv),len(t),S];out.append(a.tobytes()+t.astype(np.uint16 if len(vv)<65536 else np.uint32).tobytes()+(b'\0\0' if len(t)*3%2 and len(vv)<65536 else b''))
    return k,hd,b''.join(out),{nm:len(p[5]) for nm,p in parts}
if __name__=='__main__':
    import os;os.makedirs('/home/user/ilias-the-great/assets/veh',exist_ok=True)
    only=sys.argv[1:];OUT='/home/user/ilias-the-great/assets/vehicles.bin' # with names: convert just those and keep the rest as it is
    old={}
    if only:
        d=gzip.decompress(open(OUT,'rb').read());n=struct.unpack('<I',d[4:8])[0];o_=json.loads(d[8:8+n]);D=d[8+n:]
        for i,h in enumerate(o_): old[h['id']]=(h['id'],h,D[h['off']:o_[i+1]['off'] if i+1<len(o_) else len(D)],{})
    with Pool(4) as p: r=p.map(conv,only or list(C),1)
    if only: N={x[0]:x for x in r};r=[N.pop(k,old[k]) for k in old]+list(N.values())
    H=[];o=0;B=[]
    for k,h,b,t in r: h['off']=o;H.append(h);B.append(b);o+=len(b);print(k,t,'wheels',len(h['wheels']),[w[:4] for w in h['wheels'][:2]],h['size'],h.get('hl'),h.get('tl'))
    j=json.dumps(H,separators=(',',':')).encode();j+=b' '*((-len(j))%4)
    open(OUT,'wb').write(gzip.compress(struct.pack('<4sI',b'VEH1',len(j))+j+b''.join(B),9,mtime=0))
