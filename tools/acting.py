# Packs the acting of the story scenes (Microsoft Rocketbox motion capture, MIT) into assets/acting.bin.
# Run from the folder that holds anim/<name>.npz (made by anim1.py):  python acting.py act.txt OUT
import sys,json,gzip,struct,numpy as np
from scipy.spatial.transform import Rotation as Ro
PAR=[-1,0,1,2,3,4,4,6,7,8,4,10,11,12,1,14,15,16,1,18,19,20];C=[];B=b''
for a in open(sys.argv[1]).read().split():
    z=np.load(f'anim/{a}.npz');G=z['G'];n=len(G);dur=float(z['dur']);once=any(k in a for k in('shrug','accept','deny','cough','touch_face'))
    Rg=G[:,:,:3,:3]/np.linalg.norm(G[:,:,:3,:1],axis=2,keepdims=True);pos=G[:,0,:3,3].copy();L=np.zeros_like(Rg)
    for k in range(22): L[:,k]=Rg[:,k] if PAR[k]<0 else np.einsum('tji,tjk->tik',Rg[:,PAR[k]],Rg[:,k])
    q=Ro.from_matrix(L.reshape(-1,3,3)).as_quat().reshape(n,22,4)
    for t in range(1,n):
        s=(q[t]*q[t-1]).sum(1)<0;q[t][s]*=-1
    if n>195:
        best=min(range(120,min(n-1,195)),key=lambda t:np.minimum(((q[t]-q[0])**2).sum(1),((q[t]+q[0])**2).sum(1)).sum());q=q[:best+1].copy();pos=pos[:best+1];n=best+1;dur=best/15;m=12
        for t in range(m):
            f=(t+1)/m;i=n-m+t;qq=q[0]*np.sign((q[0]*q[i]).sum(1,keepdims=True));q[i]=q[i]*(1-f)+qq*f;pos[i]=pos[i]*(1-f)+pos[0]*f
        q/=np.linalg.norm(q,axis=2,keepdims=True)
    o=len(B);d=np.round(q*32767).astype('<i2').tobytes()+np.round(pos*8000).astype('<i2').tobytes();d+=b'\0'*(-len(d)%4);B+=d
    nm=a.replace('_01','').replace('gestic_','').replace('sit_chair_','sit_').replace('self_assured','sure').replace('self-assured','sure')
    C.append(dict(name=nm,n=n,dur=round(dur,4),off=o,dist=0,fps=15,**({'one':1} if once else {})))
h=json.dumps(dict(clips=C)).encode();h+=b' '*(-len(h)%4);out=b'ACT1'+struct.pack('<I',len(h))+h+B;open(sys.argv[2],'wb').write(gzip.compress(out,9));print(len(C),[(c['name'],round(c['dur'],1)) for c in C])
