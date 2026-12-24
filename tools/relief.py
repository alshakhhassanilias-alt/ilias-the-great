# Facade relief baker: turns the sculpted height fields of facade.py into real meshes, so that windows, sills, pilasters,
# cornices and balconies near the viewer are geometry and not pictures. Two levels of detail per module.
#   python tools/relief.py assets/relief.bin
import sys,json,gzip,struct,numpy as np,cv2,mapbox_earcut as ec
from multiprocessing import Pool
import facade as F
N=F.N
def levels(H,K,eps):
    q=np.round(H/.002).astype(int);v,c=np.unique(q,return_counts=True);v=v*.002;c=c.astype(float);g=[[a,b] for a,b in zip(v,c)]
    while len(g)>1:
        cost=[(min(g[i][1],g[i+1][1])**.5*(g[i+1][0]-g[i][0]),i) for i in range(len(g)-1)];tight=[(g[i+1][0]-g[i][0],i) for i in range(len(g)-1)];t=min(tight)
        if t[0]<eps: i=t[1]
        elif len(g)>K: i=min(cost)[1]
        else: break
        a,b=g[i],g[i+1];w=a[1]+b[1];g[i:i+2]=[[(a[0]*a[1]+b[0]*b[1])/w,w]]
    return np.array([x[0] for x in g])
def rings(m,tol,mina):
    M=np.zeros((N+2,N+2),np.uint8);M[1:-1,1:-1]=m;cs,hi=cv2.findContours(M,cv2.RETR_CCOMP,cv2.CHAIN_APPROX_NONE);out=[]
    if hi is None: return out
    def ring(c,hole):
        if cv2.contourArea(c)<mina: return None
        p=cv2.approxPolyDP(c,tol,True)[:,0].astype(float)
        if len(p)<3: return None
        g=.5 if not hole else -.5;d=np.roll(p,-1,0)-p;A=np.sum(p[:,0]*np.roll(p[:,1],-1)-np.roll(p[:,0],-1)*p[:,1]);s=1 if A>0 else -1
        # grow outwards by half a pixel: contours run through pixel centres
        n=np.stack([d[:,1],-d[:,0]],1)*s;n/=np.maximum(np.linalg.norm(n,axis=1,keepdims=True),1e-6);b=n+np.roll(n,1,0);k=np.maximum(np.sum(b*np.roll(n,1,0),1,keepdims=True),.35);p=p-.5+b/k*g
        p[p<1.3]=0;p[p>N-1.3]=N;p=p/N;p[:,1]=1-p[:,1];return p if s<0 else p[::-1]   # counter-clockwise with y up
    for i,c in enumerate(cs):
        if hi[0][i][3]>=0: continue
        o=ring(c,False)
        if o is None: continue
        hs=[];j=hi[0][i][2]
        while j>=0:
            h=ring(cs[j],True)
            if h is not None: hs.append(h[::-1])
            j=hi[0][j][0]
        out.append((o,hs))
    return out
def mesh(q,lod,mul):
    H=cv2.GaussianBlur(q.H.astype(np.float32),(0,0),.7 if lod==0 else 1.6);H=np.where(np.abs(H-q.H)<.004,H,q.H);K,eps,tol,r,mina=((9,.011,1.2,1,90),(5,.03,3.2,4,900))[lod]
    lv=levels(H,K,eps);b=(lv[1:]+lv[:-1])/2;V=[];I=[]
    def add(p,z,n,f=0): V.append((p[0],p[1],z,n[0],n[1],n[2],f));return len(V)-1
    Z=[float(z)*(mul if z<0 or mul>1.3 else 1) for z in lv];Z=[0. if abs(z)<.012 else z for z in Z]
    prev=np.ones((N,N),np.uint8);el=np.ones((3,3),np.uint8);T=np.zeros((N,N),int)
    for l,z in enumerate(Z):
        m=np.ones((N,N),np.uint8) if l==0 else (H>=b[l-1]).astype(np.uint8)
        if l:
            if r: P=cv2.copyMakeBorder(m,16,16,16,16,cv2.BORDER_REPLICATE);P=cv2.morphologyEx(P,cv2.MORPH_CLOSE,el,iterations=r);P=cv2.morphologyEx(P,cv2.MORPH_OPEN,el,iterations=r);m=P[16:-16,16:-16]
            m&=prev
        prev=m;T[m>0]=l
        for o,hs in rings(m,tol,mina):
            pts=np.concatenate([o]+hs);e=np.cumsum([len(o)]+[len(h) for h in hs]).astype(np.uint32);t=ec.triangulate_float64(pts.astype(np.float64),e)
            k=[add(p,z,(0,0,1)) for p in pts]
            for a in range(0,len(t),3):
                x,y,w=(int(t[a+j]) for j in range(3));A=(pts[y]-pts[x]);B=(pts[w]-pts[x]);c=A[0]*B[1]-A[1]*B[0]
                if abs(c)<1e-9: continue
                I.extend((k[x],k[y],k[w]) if c>0 else (k[x],k[w],k[y]))
            if l==0: continue
            z0=Z[l-1]
            for rg in [o]+hs:
                for a in range(len(rg)):
                    p,s=rg[a],rg[(a+1)%len(rg)];d=(s-p)*[q.w,q.h];L=np.hypot(*d)
                    if L<1e-4: continue
                    if any(p[j]==s[j] and p[j] in(0,1) for j in(0,1)) and z<=0: continue
                    n=(d[1]/L,-d[0]/L,0);i=[add(p,z0,n),add(s,z0,n),add(s,z,n),add(p,z,n)];I.extend((i[0],i[1],i[2],i[0],i[2],i[3]))
    # closing faces where a recess runs out of the module: thresholds and lintels always, side reveals only at the end of a wall
    def close(line,mk,n,f):
        s=0
        for i in range(1,N+1):
            if i==N or line[i]!=line[s]:
                z=Z[line[s]]
                if z<-.02 and i-s>6: a,c=mk(s/N),mk(i/N);k=[add(a,z,n,f),add(c,z,n,f),add(c,0,n,f),add(a,0,n,f)];cr=n[1]!=0;o=(0,1,2,0,2,3) if (n[0]<0 or n[1]>0) else (0,2,1,0,3,2);I.extend(k[j] for j in o)
                s=i
    close(T[N-1],lambda t:(t,0),(0,1,0),0);close(T[0],lambda t:(t,1),(0,-1,0),0);close(T[::-1,0],lambda t:(0,t),(1,0,0),1);close(T[::-1,-1],lambda t:(1,t),(-1,0,0),2)
    # weld
    m={};R=[];J=[]
    for v in V:
        k=(round(v[0]*16384),round(v[1]*16384),round(v[2]*20000),round(v[3]*127),round(v[4]*127),round(v[5]*127),v[6])
        if k not in m: m[k]=len(R);R.append(k)
        J.append(m[k])
    # outward faces: fix any triangle that disagrees with its normal
    X=np.array(R,float);O=[]
    for a in range(0,len(I),3):
        i,j,k=J[I[a]],J[I[a+1]],J[I[a+2]]
        if i==j or j==k or i==k: continue
        P=X[[i,j,k],:3]*[q.w/16384,q.h/16384,1/20000];c=np.cross(P[1]-P[0],P[2]-P[0])
        if np.dot(c,X[i,3:6])<0: j,k=k,j
        O+= [i,j,k]
    return R,O,Z
def do(i):
    w,h,f=F.L[i];q=F.M(w,h,i*13+1);f(q);mul=1.35 if i==17 else 1.25;return i,w,h,[mesh(q,l,mul) for l in(0,1)]
if __name__=='__main__':
    with Pool(4) as p: r=p.map(do,range(len(F.L)))
    head=[];vb=b'';ib=b'';nv=0
    for i,w,h,ms in r:
        e=[]
        for R,O,Z in ms:
            e.append([nv,len(R),len(ib)//2,len(O)]);vb+=b''.join(struct.pack('<HHhHbbbB',a,b,c,0,d,x,y,f) for a,b,c,d,x,y,f in R);ib+=np.array(O,np.uint16).tobytes();nv+=len(R)
        head.append(e);print(i,[(len(R),len(O)//3) for R,O,Z in ms],[round(z,3) for z in ms[0][2]])
    j=json.dumps(head,separators=(',',':')).encode();j+=b' '*(-len(j)%4);open(sys.argv[1],'wb').write(gzip.compress(b'RLF1'+struct.pack('<III',len(j),len(vb),len(ib))+j+vb+ib,9))
