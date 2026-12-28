# Weapons: real models (see licenses/VEHICLES.md) turned into light game versions: assets/arms.bin and assets/arm/*.webp.
# Run from the folder that holds glb/ :  python tools/arms.py [names]     The five oldest guns stay in vehicles.bin.
import sys,json,struct,gzip,re,io,os,numpy as np
R0='/home/user/ilias-the-great/';sys.path.insert(0,R0+'tools')
from glb import GLB
from PIL import Image
import veh
from multiprocessing import Pool
# f: file, L: real length in metres, s: which way the business end points in a side view (L/R), t: tilt to take out in degrees,
# keep: box in finished metres (x0,x1,y0,y1,z0,z1) that holds the weapon when the file has more in it, T: triangles
C={
'knife':dict(f='b3c3a8c7',L=.30,s='L',T=1500),'machete':dict(f='340a3bed',L=.62,s='L',T=1200),'bat':dict(f='2669cf86',L=.86,s='L',T=1000),
'crowbar':dict(f='4cf60a8a',L=.75,s='R',T=700),'axe':dict(f='735fe0bd',L=.88,s='L',T=1500),'sledge':dict(f='20a24cef',L=.92,s='R',T=1500),
'shovel':dict(f='b76e467a',L=1.02,s='L',T=1800),'katana':dict(f='5d51e5d1',L=1.0,s='R',T=2200),'baton':dict(f='fcb66e56',L=.61,s='L',T=1400),
'tt':dict(f='e96197a0',L=.196,s='L',T=2400),'deagle':dict(f='cabde59f',L=.273,s='L',T=2600),'nagant':dict(f='d8ce5431',L=.235,s='R',T=2800),
'aps':dict(f='cf1a6e7c',L=.225,s='R',T=2400),'apb':dict(f='036a8c99',L=.78,s='R',T=2600),'flare':dict(f='ca3695b7',L=.24,s='L',T=2200),'taser':dict(f='5c233a5e',L=.19,s='R',T=1500),
'uzi':dict(f='a6bdc3ec',L=.47,s='L',T=3000),'mp5':dict(f='c503d961',L=.68,s='L',T=3200),'ppsh':dict(f='089bdfb0',L=.843,s='L',T=3200),'bizon':dict(f='bb157e50',L=.68,s='L',T=3200),
'p90':dict(f='8ce430b8',L=.66,s='R',T=3200),'vector':dict(f='47e55aec',L=.72,s='L',T=3400),
'sawn':dict(f='99734ee3',L=.52,s='R',T=2400),'saiga':dict(f='15b495fd',L=.95,s='R',T=3200),'spas':dict(f='a0f118ec',L=.84,s='L',T=3200),'aa12':dict(f='fd2da447',L=.97,s='L',T=2800),
'aksu':dict(f='14648d9c',L=.73,s='R',T=3200),'ak12':dict(f='f78ad7ae',L=.94,s='R',T=3400),'m4':dict(f='50d33435',L=.84,s='R',T=3400),'scar':dict(f='2de2a57a',L=.93,s='R',T=3400),
'famas':dict(f='7713cba4',L=.86,s='R',T=3400),'val':dict(f='19866d2c',L=.875,s='R',T=3200),'sks':dict(f='ea48b79a',L=1.02,s='R',T=2800),
'pkm':dict(f='79bc67a7',L=1.17,s='L',T=3400),'rpk':dict(f='e2a9707c',L=1.06,s='R',T=3200),'dp':dict(f='525c4c36',L=1.27,s='R',T=3200),'minigun':dict(f='8f008c3e',L=.92,s='L',T=3800),
'mosin':dict(f='70b0851b',L=1.23,s='R',T=2800),'awp':dict(f='b7101f03',L=1.2,s='L',T=3200),'barrett':dict(f='451c6472',L=1.25,s='R',T=3400),'vss':dict(f='18e1f602',L=.894,s='R',T=3200),
'rpg':dict(f='99c0af8a',L=.95,s='R',T=2800),'rocket':dict(f='99c0af8a',L=.92,s='R',T=900),'m79':dict(f='7f060586',L=.73,s='R',T=2800),
'f1':dict(f='020f6d63',H=.117,s='R',T=1100),'molotov':dict(f='ed00b521',H=.27,s='R',T=900),'smoke':dict(f='6dbb4815',H=.146,s='R',T=800),'flash':dict(f='2799b0b8',H=.135,s='R',T=1100),'c4':dict(f='1136e574',L=.24,s='R',T=1400),
}
# files that hold more than the weapon, or hold it askew. drop: boxes round loose pieces to leave out
FIX={
'knife':dict(roll=90,keep=(-1,1,.155,1,-1,1),t=5),'crowbar':dict(roll=-90),'katana':dict(drop=[(-1,1,.15,1,-1,1)],roll=0),'tt':dict(roll=-90,yaw=11),
'deagle':dict(drop=[(.02,.1,.05,.09,-1,1)]),'nagant':dict(drop=[(-.2,-.03,-1,.045,-1,1)],t=-17),'flare':dict(keep=(-.06,1,-1,1,-1,-.02),t=-28,keep2=(-1,.092,-1,1,-1,1),L=.24),
'taser':dict(drop=[(.03,1,-1,1,-1,1)]),'scar':dict(drop=[(-.32,-.24,-1,.06,-1,1)],unfold=((-1,-.36,-1,1,-.065,1),-.395,-.105),L=.98),'ak12':dict(t=13.5),'val':dict(drop=[(.38,1,-1,1,-1,1)]),
'dp':dict(drop=[(-1,1,-1,.08,-1,1),(.18,.34,-1,.33,-1,1)]),'barrett':dict(drop=[(-1,-.5,-1,1,-1,1),(.28,.33,-1,.125,-1,1)]),'rpg':dict(drop=[(-1,1,.23,1,-1,1)]),'rocket':dict(keep=(-1,1,.23,1,-1,1)),'m79':dict(drop=[(.17,.25,.15,1,-1,1)]),'sawn':dict(t=-6),
}
TS=512
def conv(k):
    c={**C[k],**FIX.get(k,{})};g=GLB(f"glb/{c['f']}.glb");P=g.prims()
    if 'ex' in c: P=[p for p in P if not re.search(c['ex'],p['name']+'|'+p['mat'].get('name',''))]
    P=[p for p in P if len(p['ix'])]
    A=np.vstack([p['p'] for p in P]);e=A.max(0)-A.min(0)
    if 'F' in c: F=c['F']
    else:
        lx,lz,ly=e[0],e[2],e[1]
        F=('+X' if c['s']=='R' else '-X') if lx>=lz*.98 else ('-Z' if c['s']=='R' else '+Z')
    R=np.array(veh.ROT[F],float)
    if c.get('roll'): a=np.radians(c['roll']);R=np.array([[1,0,0],[0,np.cos(a),-np.sin(a)],[0,np.sin(a),np.cos(a)]])@R # round the long axis first, then up or down
    if c.get('yaw'): a=np.radians(c['yaw']);R=np.array([[np.cos(a),0,np.sin(a)],[0,1,0],[-np.sin(a),0,np.cos(a)]])@R
    if c.get('t'): a=np.radians(c['t']);R=np.array([[np.cos(a),np.sin(a),0],[-np.sin(a),np.cos(a),0],[0,0,1]])@R
    texs=[];V=[];N=[];U=[];Cc=[];K=[];I=[];b=0
    for p in P:
        m=p['mat'];pb=dict(m.get('pbrMetallicRoughness',{}));nm=m.get('name','')
        q=m.get('extensions',{}).get('KHR_materials_pbrSpecularGlossiness')
        if q:
            pb.setdefault('baseColorFactor',q.get('diffuseFactor',[1,1,1,1]))
            if 'diffuseTexture' in q: pb['baseColorTexture']=q['diffuseTexture']
        fc=np.array(pb.get('baseColorFactor',[1,1,1,1])[:3],float);t=-1
        if 'baseColorTexture' in pb:
            ti=(g.j['textures'][pb['baseColorTexture']['index']]['source'],tuple(np.round(fc,3)))
            if ti not in texs: texs.append(ti)
            t=texs.index(ti);fc=np.ones(3)
        V.append(p['p']@R.T);N.append(p['n']@R.T);U.append((p['uv'],t));Cc.append(np.tile(np.clip(fc,0,1)**(1/2.2),(len(p['p']),1)));K.append(np.full(len(p['p']),0));I.append(p['ix']+b);b+=len(p['p'])
    v=np.vstack(V);n=np.vstack(N);col=np.vstack(Cc);kk=np.concatenate(K);ix=np.vstack(I)
    def norm(v,u):
        w=v[np.unique(u)];s=c['L']/(w[:,0].max()-w[:,0].min()) if 'L' in c else c['H']/(w[:,1].max()-w[:,1].min())
        o=np.array([(w[:,0].max()+w[:,0].min())/2,w[:,1].min(),(w[:,2].max()+w[:,2].min())/2]);return (v-o)*s
    v=norm(v,ix)
    if 'keep' in c or 'drop' in c: # whole loose pieces, judged by their middle
        cp=veh.comps(veh.weld(v,ix),ix);nc=cp.max()+1;lo=np.full((nc,3),1e9);hi=-lo;tv=v[ix];np.minimum.at(lo,cp,tv.min(1));np.maximum.at(hi,cp,tv.max(1));ce=(lo+hi)/2
        ins=lambda B:np.all([(ce[:,i]>=B[2*i])&(ce[:,i]<=B[2*i+1]) for i in range(3)],0)
        ok=ins(c['keep']) if 'keep' in c else np.ones(nc,bool)
        for B in c.get('drop',[]): ok&=~ins(B)
        if 'unfold' in c: # a stock folded to the side is swung back into line
            B,hx,hz=c['unfold'];w=np.unique(ix[ins(B)[cp]]);dx,dz=v[w,0]-hx,v[w,2]-hz;v[w,0]=hx-dz;v[w,2]=hz+dx;nx,nz=n[w,0].copy(),n[w,2].copy();n[w,0]=-nz;n[w,2]=nx
        ix=ix[ok[cp]];v=norm(v,ix)
    if 'keep2' in c: cp=veh.comps(veh.weld(v,ix),ix);tv=v[ix][:,:,0].mean(1);mid=np.bincount(cp,tv)/np.bincount(cp);ix=ix[mid[cp]<c['keep2'][1]];v=norm(v,ix)
    if c.get('cut'): x0,x1=c['cut'];q=v[ix][:,:,0].mean(1);ix=ix[(q>=x0)&(q<=x1)];v=norm(v,ix)
    nt=len(texs);gn=1 if nt<=1 else 2 if nt<=4 else 3 if nt<=9 else 4;A=TS*(2 if gn>1 else 1);cs=A//gn;at=np.ones((A,A,3),np.float32)
    uv=np.zeros((len(v),2))+(A-2.5)/A
    for i,(ti,fc) in enumerate(texs):
        im=g.j['images'][ti];bv=g.j['bufferViews'][im['bufferView']];o=bv.get('byteOffset',0)
        a=np.asarray(Image.open(io.BytesIO(g.b[o:o+bv['byteLength']])).convert('RGB').resize((cs,cs),Image.LANCZOS)).astype(np.float32)/255
        x,y=i%gn*cs,i//gn*cs;at[y:y+cs,x:x+cs]=a*np.array(fc)**(1/2.2)
    b=0
    for (u,t) in U:
        m=len(u)
        if t>=0:
            w=u-np.floor(np.median(u,0));w=np.where((w<-.002)|(w>1.002),w%1.0,w).clip(0,1);w=w*(cs-3)/cs+1.5/cs;uv[b:b+m]=(np.array([t%gn,t//gn])+w)/gn
        b+=m
    if nt: at[A-6:,A-6:]=1
    lift=c.get('lift',1);at=np.clip(at,0,1)**(1/lift) if lift!=1 else at
    os.makedirs(R0+'assets/arm',exist_ok=True)
    if nt: Image.fromarray((at.clip(0,1)*255).astype(np.uint8)).resize((TS,TS),Image.LANCZOS).save(R0+f'assets/arm/{k}.webp',quality=c.get('q',74),method=6)
    pack,lod=mk(v,n,uv,col,kk);T=c['T'];body=pack(ix);parts=[('b0',lod(body,T,.004)),('b1',lod(body,max(260,T//5),.012)),('b2',lod(body,110,.05))]
    hd=dict(id=k,wheels=[],size=[float(q) for q in (v[np.unique(ix)].max(0)-v[np.unique(ix)].min(0)).round(3)],tex=int(nt>0),arm=1,parts={});out=[]
    for nm,(vv,nn,uu,cc,qq,t) in parts:
        S=30000. if np.abs(vv).max()<1 else 3000.
        a=np.zeros(len(vv),dtype=[('p','<i2',3),('k','<u2'),('n','i1',3),('_','i1'),('u','<u2',2),('c','u1',4)]);a['p']=np.round(vv*S);a['n']=np.round(nn*127);a['u']=np.round(uu.clip(0,1)*65535);a['c'][:,:3]=np.round(cc.clip(0,1)*255)
        t,a=order(t,a);hd['parts'][nm]=[len(a),len(t),S]
        # bytes of one kind side by side, each as the difference from the one before: half the size once zipped
        B=np.frombuffer(a.tobytes(),np.uint8).reshape(-1,20).T;d=np.diff(B.astype(np.int16),axis=1,prepend=0).astype(np.uint8);x=t.astype(np.int32).ravel();dx=np.diff(x,prepend=0).astype(np.int16);z=((dx<<1)^(dx>>15)).astype(np.uint16)
        out+=[d.tobytes(),(z&255).astype(np.uint8).tobytes(),(z>>8).astype(np.uint8).tobytes()]
    return k,hd,b''.join(out),{nm:len(p[5]) for nm,p in parts}
def order(t,a):
    import meshoptimizer as mo
    i=t.astype(np.uint32).ravel();d=np.zeros_like(i);mo.optimize_vertex_cache(d,i,len(i),len(a));u,first=np.unique(d,return_index=True);o=u[np.argsort(first)];r=np.zeros(len(a),np.int64);r[o]=np.arange(len(o));return r[d].reshape(-1,3),a[o]
def mk(v,n,uv,col,kk): # the two helpers of veh.py, made for one mesh
    src=open(R0+'tools/veh.py').read();a=src.index('    def pack(tri');b=src.index('    body=pack(ix[wi<0])');import textwrap
    ns=dict(np=np,mo=veh.mo,v=v,n=n,uv=uv,col=col,kk=kk);exec(textwrap.dedent(src[a:b]),ns);return ns['pack'],ns['lod']
if __name__=='__main__':
    only=sys.argv[1:];OUT=R0+'assets/arms.bin';old={}
    if only and os.path.exists(OUT):
        d=gzip.decompress(open(OUT,'rb').read());n=struct.unpack('<I',d[4:8])[0];o_=json.loads(d[8:8+n]);D=d[8+n:]
        for i,h in enumerate(o_): old[h['id']]=(h['id'],h,D[h['off']:o_[i+1]['off'] if i+1<len(o_) else len(D)],{})
    with Pool(4) as p: r=p.map(conv,only or list(C),1)
    if old: N={x[0]:x for x in r};r=[N.pop(k,old[k]) for k in old]+list(N.values())
    H=[];o=0;B=[]
    for k,h,b,t in r:
        h['off']=o;H.append(h);B.append(b);o+=len(b)
        if t: print(k,t,h['size'])
    j=json.dumps(H,separators=(',',':')).encode();j+=b' '*((-len(j))%4)
    open(OUT,'wb').write(gzip.compress(struct.pack('<4sI',b'ARM1',len(j))+j+b''.join(B),9,mtime=0))
    print('arms.bin',os.path.getsize(OUT)//1024,'KB, textures',sum(os.path.getsize(R0+'assets/arm/'+f) for f in os.listdir(R0+'assets/arm'))//1024,'KB')
