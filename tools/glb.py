import json,struct,io,numpy as np
from PIL import Image
CT={5120:np.int8,5121:np.uint8,5122:np.int16,5123:np.uint16,5125:np.uint32,5126:np.float32}
NC=dict(SCALAR=1,VEC2=2,VEC3=3,VEC4=4,MAT4=16)
class GLB:
    def __init__(s,f):
        d=open(f,'rb').read();l=struct.unpack('<I',d[12:16])[0];s.j=json.loads(d[20:20+l]);s.b=d[28+l:]
    def acc(s,i):
        a=s.j['accessors'][i];v=s.j['bufferViews'][a['bufferView']];t=np.dtype(CT[a['componentType']]);n=NC[a['type']];o=v.get('byteOffset',0)+a.get('byteOffset',0);st=v.get('byteStride',0)
        if st and st!=t.itemsize*n:
            r=np.frombuffer(s.b,np.uint8,a['count']*st-(st-t.itemsize*n),o);r=np.lib.stride_tricks.as_strided(r,(a['count'],t.itemsize*n),(st,1)).copy().view(t).reshape(-1,n)
        else: r=np.frombuffer(s.b,t,a['count']*n,o).reshape(-1,n)
        r=r.astype(np.float64) if t!=np.uint32 else r
        if a.get('normalized'): r=r/np.iinfo(t).max
        return r
    def img(s,t):
        T=s.j['textures'][t];im=s.j['images'][T['source'] if 'source' in T else T['extensions']['EXT_texture_webp']['source']];v=s.j['bufferViews'][im['bufferView']];o=v.get('byteOffset',0)
        return Image.open(io.BytesIO(s.b[o:o+v['byteLength']]))
    def prims(s):
        out=[]
        def M(n):
            if 'matrix' in n: return np.array(n['matrix'],float).reshape(4,4).T
            T=np.eye(4);x,y,z,w=n.get('rotation',[0,0,0,1]);R=np.array([[1-2*(y*y+z*z),2*(x*y-z*w),2*(x*z+y*w)],[2*(x*y+z*w),1-2*(x*x+z*z),2*(y*z-x*w)],[2*(x*z-y*w),2*(y*z+x*w),1-2*(x*x+y*y)]])
            T[:3,:3]=R*np.array(n.get('scale',[1,1,1]));T[:3,3]=n.get('translation',[0,0,0]);return T
        def go(i,P):
            n=s.j['nodes'][i];W=P@M(n)
            if 'mesh' in n:
                me=s.j['meshes'][n['mesh']]
                for p in me['primitives']:
                    if p.get('mode',4)!=4: continue
                    a=p['attributes'];v=s.acc(a['POSITION']);v=v@W[:3,:3].T+W[:3,3]
                    NM=np.linalg.inv(W[:3,:3]).T;nn=s.acc(a['NORMAL'])@NM.T if 'NORMAL' in a else np.zeros_like(v);nn/=np.linalg.norm(nn,axis=1,keepdims=True)+1e-9
                    uv=s.acc(a['TEXCOORD_0']) if 'TEXCOORD_0' in a else np.zeros((len(v),2))
                    ix=s.acc(p['indices']).astype(np.int64).reshape(-1,3) if 'indices' in p else np.arange(len(v)).reshape(-1,3)
                    if np.linalg.det(W[:3,:3])<0: ix=ix[:,::-1]
                    m=s.j['materials'][p['material']] if 'material' in p else {'name':'none'}
                    out.append(dict(name=(n.get('name') or '')+'|'+(me.get('name') or ''),mat=m,p=v,n=nn,uv=uv,ix=ix))
            for c in n.get('children',[]): go(c,W)
        for r in s.j['scenes'][s.j.get('scene',0)]['nodes']: go(r,np.eye(4))
        return out
