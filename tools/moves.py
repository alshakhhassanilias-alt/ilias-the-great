# Retargets action clips (Quaternius Universal Animation Library, CMU mocap) onto the game skeleton -> assets/moves.bin
import sys,json,struct,gzip,os,numpy as np
sys.path.insert(0,'tools')
from glb import GLB
from anim1b import BN,PAR
from scipy.spatial.transform import Rotation as Ro, Slerp
def L4(n):
    T=np.eye(4);T[:3,:3]=Ro.from_quat(n.get('rotation') or [0,0,0,1]).as_matrix();T[:3,3]=n.get('translation') or [0,0,0];return T
class Rig:
    def __init__(s,f):
        s.g=GLB(f);s.N=s.g.j['nodes'];s.par={c:i for i,n in enumerate(s.N) for c in n.get('children',[])};s.id={n.get('name'):i for i,n in enumerate(s.N)}
        s.ord=[];
        def go(i): s.ord.append(i);[go(c) for c in s.N[i].get('children',[])]
        for i in range(len(s.N)):
            if i not in s.par: go(i)
    def rest(s): return s.world({},1)[:,0]
    def world(s,ch,n):
        W=np.zeros((len(s.N),n,4,4))
        for i in s.ord:
            nd=s.N[i];L=np.tile(L4(nd),(n,1,1));sc=nd.get('scale')
            if (i,'rotation') in ch: L[:,:3,:3]=Ro.from_quat(ch[i,'rotation']).as_matrix()
            if (i,'translation') in ch: L[:,:3,3]=ch[i,'translation']
            W[i]=W[s.par[i]]@L if i in s.par else L
        return W
    def clip(s,name=None,fps=30):
        A=s.g.j['animations'];a=A[0] if name is None else next(x for x in A if x['name']==name);dur=max(s.g.j['accessors'][q['input']]['max'][0] for q in a['samplers']);n=max(2,int(round(dur*fps))+1);t=np.arange(n)/fps;ch={}
        for c in a['channels']:
            p=c['target']['path']
            if p=='scale': continue
            q=a['samplers'][c['sampler']];ti=s.g.acc(q['input'])[:,0];v=s.g.acc(q['output'])
            if q.get('interpolation')=='CUBICSPLINE': v=v.reshape(len(ti),3,-1)[:,1]
            tt=np.clip(t,ti[0],ti[-1])
            ch[c['target']['node'],p]=np.tile(v[0],(n,1)) if len(ti)<2 else Slerp(ti,Ro.from_quat(v))(tt).as_quat() if p=='rotation' else np.stack([np.interp(tt,ti,v[:,k]) for k in range(v.shape[1])],1)
        return s.world(ch,n)
UAL={'Pelvis':'DEF-hips','Spine':'DEF-spine.001','Spine1':'DEF-spine.002','Spine2':'DEF-spine.003','Neck':'DEF-neck','Head':'DEF-head'}
CMU={'Pelvis':'root','Spine':'lowerback','Spine1':'upperback','Spine2':'thorax','Neck':'lowerneck','Head':'head'}
for a,A,B in(('L','.L','l'),('R','.R','r')):
    for t,u,c in(('Clavicle','shoulder','clavicle'),('UpperArm','upper_arm','humerus'),('Forearm','forearm','radius'),('Hand','hand','hand'),('Thigh','thigh','femur'),('Calf','shin','tibia'),('Foot','foot','foot'),('Toe0','toe','toes')): UAL[f'{a} {t}']='DEF-'+u+A;CMU[f'{a} {t}']=B+c
UE={'Pelvis':'pelvis','Spine':'spine_01','Spine1':'spine_02','Spine2':'spine_03','Neck':'neck_01','Head':'Head'}
for a,b in(('L','l'),('R','r')):
    for t,u in(('Clavicle','clavicle'),('UpperArm','upperarm'),('Forearm','lowerarm'),('Hand','hand'),('Thigh','thigh'),('Calf','calf'),('Foot','foot'),('Toe0','ball')): UE[f'{a} {t}']=f'{u}_{b}'
CH={'Spine':'Spine1','Spine1':'Spine2','Spine2':'Neck','Neck':'Head'}
for a in 'LR':
    for x,y in(('Clavicle','UpperArm'),('UpperArm','Forearm'),('Forearm','Hand'),('Thigh','Calf'),('Calf','Foot'),('Foot','Toe0')): CH[f'{a} {x}']=f'{a} {y}'
class Tgt:
    def __init__(s):
        r=Rig('rbp/male-adult-10.glb');W=r.rest_rb() if hasattr(r,'rest_rb') else s.w(r);s.G=np.stack([W[r.id['Bip01 '+b]] for b in BN]);sc=np.linalg.norm(s.G[:,:3,0],axis=1);s.G[:,:3,:3]/=sc[:,None,None]
        s.loc=np.array([np.linalg.inv(s.G[PAR[k]])[:3]@np.r_[s.G[k,:3,3],1] if PAR[k]>=0 else s.G[k,:3,3] for k in range(22)])
    def w(s,r):
        W={}
        def wd(i):
            if i not in W:
                n=r.N[i];L=L4(n);L[:3,:3]=L[:3,:3]*np.array(n.get('scale') or [1,1,1]);W[i]=wd(r.par[i])@L if i in r.par else L
            return W[i]
        for i in range(len(r.N)): wd(i)
        return W
def al(a,b):
    a=a/np.linalg.norm(a);b=b/np.linalg.norm(b);c=np.cross(a,b);d=a@b;s=np.linalg.norm(c);return np.eye(3) if s<1e-6 else Ro.from_rotvec(c/s*np.arctan2(s,d)).as_matrix()
def retarget(rig,mp,W,T,bind=None):
    R0=rig.rest() if bind is None else bind;n=W.shape[1];out=np.zeros((n,22,3,3));P=np.zeros((n,3));ix=[rig.id[mp[b]] for b in BN];pos=lambda b,Q:Q[ix[BN.index(b)]][...,:3,3]
    for k,b in enumerate(BN):
        A=np.eye(3)
        if b in CH and not b.startswith(('Spine','Neck')) and 'Clav' not in b:
            c=CH[b];A=al(T.G[BN.index(c),:3,3]-T.G[k,:3,3],pos(c,R0)-pos(b,R0))
        D=W[ix[k]][:,:3,:3]@R0[ix[k]][:3,:3].T;out[:,k]=D@A@T.G[k,:3,:3]
    for a in 'LR': # hands follow the forearm alignment
        k=BN.index(a+' Hand');f=BN.index(a+' Forearm');A=al(T.G[k,:3,3]-T.G[f,:3,3],R0[ix[k]][:3,3]-R0[ix[f]][:3,3]);out[:,k]=W[ix[k]][:,:3,:3]@R0[ix[k]][:3,:3].T@A@T.G[k,:3,:3]
    h0=R0[ix[0]][1,3]-min(R0[ix[17]][1,3],R0[ix[21]][1,3])+.02;h0=max(h0,.5);P=W[ix[0]][:,:3,3]*(.9/ h0);return out,P,h0
def fk(R,P,T):
    G=np.zeros((len(R),22,3));G[:,0]=P
    for k in range(1,22): G[:,k]=G[:,PAR[k]]+np.einsum('nij,j->ni',R[:,PAR[k]],T.loc[k]*(.9/T.G[0,1,3]))
    return G
def head(R): # facing from the hip axis
    f=R[:,14*0]; return f
def sheet(name,R,P,T,fps,step,o,cols=14,side=0):
    import cv2
    G=fk(R,P,T);ts=list(range(0,len(R),max(1,int(step*fps))));rows=(len(ts)-1)//cols+1;c=120;I=np.full((rows*170+18,cols*c,3),255,np.uint8);cv2.putText(I,name,(4,13),0,.45,(0,0,0),1)
    for q,t in enumerate(ts):
        g=G[t];x0=q%cols*c+c//2;y0=q//cols*170+18+150;v=np.radians(35+side);X=(g[:,0]-g[0,0])*np.cos(v)-(g[:,2]-g[0,2])*np.sin(v)
        for k in range(1,22):
            col=(40,40,220) if BN[k][0]=='R' else (200,90,20) if BN[k][0]=='L' else (30,30,30);a,b=PAR[k],k;cv2.line(I,(int(x0+X[a]*75),int(y0-g[a,1]*75)),(int(x0+X[b]*75),int(y0-g[b,1]*75)),col,2,cv2.LINE_AA)
        cv2.circle(I,(int(x0+X[5]*75),int(y0-g[5,1]*75-8)),7,(30,30,30),1,cv2.LINE_AA);cv2.line(I,(q%cols*c,y0),(q%cols*c+c,y0),(210,210,210),1);cv2.putText(I,f'{t/fps:.2f}',(q%cols*c+3,y0-138),0,.33,(120,120,120),1)
    cv2.imwrite(o,I)
# name, source, t0, t1, options: loop, rm (root motion moves the actor), cyc (find a clean loop of that length range), end (face +Z at the end), pp (ping-pong loop), rate
C='c';U='u';V='v'
LIST=[('x_guard',C,'143_23',6.15,6.77,dict(loop=1,pp=1)),('x_jab',C,'143_23',.22,.82,{}),('x_cross',C,'143_23',.95,1.5,{}),('x_hook',C,'143_23',1.6,2.2,{}),('x_body',C,'143_23',2.4,3.05,{}),('x_upper',C,'143_23',4.7,5.35,{}),
('x_kick',C,'143_24',4.75,5.75,{}),('x_kick2',C,'143_24',2.0,3.05,{}),('x_kick3',C,'143_24',1.1,1.95,{}),('x_block',C,'76_04',.6,2.0,{}),
('x_pull',C,'18_03',.95,3.1,dict(rm=1,pair='x_pulled')),('x_pulled',C,'19_03',.95,3.1,dict(rm=1)),
('x_hitchest',U,'Hit_Chest',0,9,{}),('x_hithead',U,'Hit_Head',0,9,{}),('x_knock',V,'Hit_Knockback_RM',0,9,dict(rm=1)),('x_die',U,'Death01',0,1.8,dict(rm=1)),('x_slip',C,'90_18',.55,1.7,dict(rm=1)),
('x_upback',V,'LayToIdle',0,9,dict(rm=1,end=1,lie=1)),('x_upback2',C,'140_08',1.1,5.3,dict(rm=1,end=1,lie=1,rate=1.7)),('x_upfront',C,'140_01',1.5,5.1,dict(rm=1,end=1,lie=1,rate=1.7)),
('x_limp',C,'139_19',1.0,3.4,dict(cyc=(.8,1.7),loco=1)),
('x_drive',U,'Driving_Loop',0,9,dict(loop=1)),('x_fold',V,'Idle_FoldArms_Loop',0,9,dict(loop=1)),('x_call',V,'Idle_TalkingPhone_Loop',0,9,dict(loop=1)),
('x_jump',U,'Jump_Start',.25,9,{}),('x_air',U,'Jump_Loop',0,9,dict(loop=1)),('x_land',U,'Jump_Land',0,.8,{}),('x_roll',U,'Roll_RM',0,9,dict(rm=1)),('x_sprint',U,'Sprint_Loop',0,9,dict(loop=1)),
('x_swim',U,'Swim_Fwd_Loop',0,9,dict(loop=1)),('x_tread',U,'Swim_Idle_Loop',0,9,dict(loop=1)),('x_sitdown',U,'Sitting_Enter',0,9,{}),('x_situp',U,'Sitting_Exit',0,9,{}),('x_reload',U,'Pistol_Reload',0,9,{}),('x_grab',U,'PickUp_Table',0,9,{}),('x_throw',V,'OverhandThrow',0,9,{})]
def facing(P): # P: joints (n,22,3) -> heading of the hips (0 = +Z)
    v=P[:,14]-P[:,18];return np.arctan2(-v[:,2],v[:,0]) # left minus right
def yawm(a): return Ro.from_euler('y',a).as_matrix()
def build(out,T):
    rigs={};H=[];B=b'';pairs={};S={}
    for name,src,k,t0,t1,o in LIST:
        f=f'an2/sk/{k}.glb' if src==C else 'an2/u1/AnimationLibrary_Godot_Standard.glb' if src==U else 'an2/u2/UAL2_Standard.glb'
        if f not in rigs: rigs[f]=r=Rig(f);r.b=None if src==C else r.clip('A_TPose')[:,0]
        r=rigs[f];mp={C:CMU,U:UAL,V:UE}[src];R,P,h=retarget(r,mp,r.clip(None if src==C else k),T,r.b);a=int(round(t0*30));b=min(len(R)-1,int(round(t1*30)));hs=.9/h
        if name=='x_die': pass
        G=fk(R,P,T);fl=0
        if src==C: fl=np.percentile(np.minimum(G[:,17,1],G[:,21,1]),4) if not o.get('lie') and name!='x_slip' else np.percentile(np.minimum(G[-20:,17,1],G[-20:,21,1]) if o.get('lie') else np.minimum(G[:15,17,1],G[:15,21,1]),50);P[:,1]-=fl-.03
        R=R[a:b+1].copy();P=P[a:b+1].copy()
        if 'cyc' in o:
            lo,hi=o['cyc'];best=None
            for i in range(0,len(R)-int(lo*30)):
                for j in range(i+int(lo*30),min(len(R),i+int(hi*30))):
                    d=((R[j]-R[i])**2).sum()
                    if best is None or d<best[0]: best=(d,i,j)
            _,i,j=best;R=R[i:j+1];P=P[i:j+1];print(name,'cycle',i/30,j/30,round(best[0],2))
        G=fk(R,P,T);fa=facing(G)
        if o.get('loco'): d=P[-1]-P[0];y=np.arctan2(d[0],d[2])
        else: y=np.median(fa[-3:]) if o.get('end') else np.median(fa[:3])
        if src==C or o.get('loco'):
            if name=='x_pulled': pairs[name]=(y,P[0].copy()/hs)
            if name=='x_pull': pairs[name]=(y,P[0].copy()/hs)
            Y=yawm(-y);R=np.einsum('ij,nkjl->nkil',Y,R);P=P@Y.T
        lo_=G[:,:,1].min(1);P[:,1]+=np.maximum(0,.035-lo_) if name not in('x_swim','x_tread','x_air','x_jump') else 0
        P-= [P[0,0],0,P[0,2]];n=len(R);fps=30*o.get('rate',1);dist=0
        if o.get('loco'):
            dist=float(np.hypot(P[-1,0],P[-1,2]));P[:,[0,2]]-=np.linspace(0,1,n)[:,None]*P[-1,[0,2]]
        elif not o.get('rm'):
            c=P[:,[0,2]];P[:,[0,2]]=c*(.6 if src==C else 1)
        if o.get('pp'): R=np.concatenate([R,R[-2:0:-1]]);P=np.concatenate([P,P[-2:0:-1]]);n=len(R)
        L=np.zeros_like(R)
        for q in range(22): L[:,q]=R[:,q] if PAR[q]<0 else np.einsum('tji,tjk->tik',R[:,PAR[q]],R[:,q])
        q=Ro.from_matrix(L.reshape(-1,3,3)).as_quat().reshape(n,22,4)
        for t in range(1,n): s=(q[t]*q[t-1]).sum(1)<0;q[t][s]*=-1
        if o.get('loco'):
            m=6
            for t in range(m):
                w=(t+1)/m;i=n-m+t;qq=q[0]*np.sign((q[0]*q[i]).sum(1,keepdims=True));q[i]=q[i]*(1-w)+qq*w;P[i]=P[i]*(1-w)+P[0]*w
            q/=np.linalg.norm(q,axis=2,keepdims=True)
        if o.get('loop') or o.get('loco'): q=q[:-1] if not o.get('pp') else q;P=P[:len(q)];n=len(q)
        G=fk(R,P if len(P)==len(R) else np.pad(P,((0,len(R)-len(P)),(0,0)),mode='edge'),T);v=G[0,5]-G[0,0]
        d=np.round(q*32767).astype('<i2').tobytes()+np.round(np.clip(P,-4,4)*8000).astype('<i2').tobytes();d+=b'\0'*(-len(d)%4)
        e=dict(name=name,n=n,dur=round((n if o.get('loop') or o.get('loco') else n-1)/fps,4),off=len(B),dist=round(dist,3),fps=round(fps,3),once=0 if o.get('loop') or o.get('loco') else 1);B+=d
        if o.get('rm'): e['rm']=1
        if o.get('lie'): e['lie']=round(float(np.arctan2(v[0],v[2])),3)
        H.append(e);print(name,n,e['dur'],e['dist'],'end',P[-1].round(2),'low',round(float(G[:,:,1].min()),2));S[name]=(R,P)
    (ya,pa),(yb,pb)=pairs['x_pull'],pairs['x_pulled'];d=yawm(-yb)@(pa-pb);pr=dict(x=round(float(d[0]),3),z=round(float(d[2]),3),yaw=round(float((ya-yb+np.pi)%(2*np.pi)-np.pi),3));print('pair: puller relative to pulled',pr)
    h=json.dumps(dict(clips=H,pair=pr)).encode();h+=b' '*(-len(h)%4);open(out,'wb').write(gzip.compress(b'MOV1'+struct.pack('<I',len(h))+h+B,9));print(os.path.getsize(out)/1e3,'KB')
    return S
if __name__=='__main__':
    T=Tgt();S=build(sys.argv[1],T)
    import cv2
    I=[]
    for n,(R,P) in S.items():
        P=P if len(P)==len(R) else np.pad(P,((0,len(R)-len(P)),(0,0)),mode='edge');sheet(n,R,P,T,30,max(.067,len(R)/30/13.5),'v2/_t.png');I.append(cv2.imread('v2/_t.png')[:188])
    w=max(i.shape[1] for i in I);h=(len(I)+1)//2;J=np.full((h*188,w*2,3),255,np.uint8)
    for q,i in enumerate(I): J[q%h*188:q%h*188+i.shape[0],q//h*w:q//h*w+i.shape[1]]=i
    cv2.imwrite('v2/moves.png',cv2.resize(J,None,fx=.6,fy=.6,interpolation=cv2.INTER_AREA))
