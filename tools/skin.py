# evaluate a skinned glb at time t -> list of (pos,nrm,uv,idx,mat)
import sys,numpy as np
sys.path.insert(0,'/home/user/ilias-the-great/tools')
from glb import GLB
def qm(q):
    x,y,z,w=q;return np.array([[1-2*(y*y+z*z),2*(x*y-z*w),2*(x*z+y*w)],[2*(x*y+z*w),1-2*(x*x+z*z),2*(y*z-x*w)],[2*(x*z-y*w),2*(y*z+x*w),1-2*(x*x+y*y)]])
class Rig(GLB):
    def __init__(s,f,a=0):
        super().__init__(f);s.an=s.j['animations'][a] if s.j.get('animations') else None;s.ch=[]
        if s.an:
            for c in s.an['channels']:
                q=s.an['samplers'][c['sampler']];s.ch.append((c['target']['node'],c['target']['path'],s.acc(q['input'])[:,0],s.acc(q['output'])))
        s.dur=max(c[2][-1] for c in s.ch)
    def world(s,t):
        n=[dict(x) for x in s.j['nodes']]
        for k,p,T,V in s.ch:
            if p not in('translation','rotation','scale'):continue
            if len(V)==3*len(T): V=V[1::3]
            i=np.clip(np.searchsorted(T,t)-1,0,len(T)-1);j=min(i+1,len(T)-1);u=0 if T[j]==T[i] else np.clip((t-T[i])/(T[j]-T[i]),0,1);a,b=V[i],V[j]
            if p=='rotation' and (a@b)<0:b=-b
            v=a*(1-u)+b*u
            if p=='rotation': v=v/np.linalg.norm(v)
            n[k][p]=v;n[k].pop('matrix',None)
        W={}
        def go(i,P):
            x=n[i]
            if 'matrix' in x: M=np.array(x['matrix'],float).reshape(4,4).T
            else: M=np.eye(4);M[:3,:3]=qm(x.get('rotation',[0,0,0,1]))*np.array(x.get('scale',[1,1,1]));M[:3,3]=x.get('translation',[0,0,0])
            W[i]=P@M
            for c in x.get('children',[]): go(c,W[i])
        for r in s.j['scenes'][s.j.get('scene',0)]['nodes']: go(r,np.eye(4))
        return W
    def pose(s,t):
        W=s.world(t);out=[]
        for i,x in enumerate(s.j['nodes']):
            if 'mesh' not in x: continue
            for p in s.j['meshes'][x['mesh']]['primitives']:
                a=p['attributes'];v=s.acc(a['POSITION']);n=s.acc(a['NORMAL']);uv=s.acc(a['TEXCOORD_0']) if 'TEXCOORD_0' in a else np.zeros((len(v),2));ix=s.acc(p['indices']).astype(np.int64).reshape(-1,3)
                if 'skin' in x:
                    sk=s.j['skins'][x['skin']];ib=s.acc(sk['inverseBindMatrices']).reshape(-1,4,4).transpose(0,2,1);J=np.array([W[j]@ib[k] for k,j in enumerate(sk['joints'])]);jn=s.acc(a['JOINTS_0']).astype(int);w=s.acc(a['WEIGHTS_0']);w=w/w.sum(1,keepdims=True);M=(J[jn]*w[...,None,None]).sum(1)
                else: M=np.repeat(W[i][None],len(v),0)
                v=np.einsum('nij,nj->ni',M[:,:3,:3],v)+M[:,:3,3];n=np.einsum('nij,nj->ni',M[:,:3,:3],n);n/=np.linalg.norm(n,axis=1,keepdims=True)+1e-9
                out.append((v,n,uv,ix,s.j['materials'][p['material']]))
        return out
