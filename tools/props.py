# Street furniture and landmark towers from scanned / hand-modelled open assets -> assets/props.bin + texture sheets.
# Run from a folder holding glb/<id8>.glb (Objaverse, CC-BY) and v3/ph/src/<name>/m.gltf (Poly Haven, CC0).
import sys,os,re,json,struct,gzip,io,numpy as np
sys.path.insert(0,'tools')
from glb import GLB
from PIL import Image
import meshoptimizer as mo
import veh  # argtypes fix + weld/seen helpers
OUT='/home/user/ilias-the-great/assets/';TS=512
class GLTF(GLB): # external buffers and images
    def __init__(s,d):
        s.d=d;s.j=json.load(open(d+'/m.gltf'));s.b=open(d+'/'+s.j['buffers'][0]['uri'],'rb').read()
    def img(s,t): return Image.open(s.d+'/'+s.j['images'][s.j['textures'][t]['source']]['uri'])
Z=[[1,0,0],[0,0,1],[0,-1,0]] # z-up to y-up
def yaw(a): c,s=np.cos(np.radians(a)),np.sin(np.radians(a));return [[c,0,-s],[0,1,0],[s,0,c]]
# id: src, up axis, yaw, real height h (or length l along x after yaw), lods, em: {material regex: class}, only/ex: node|mesh|material regex
P={
'lamp0':dict(f='17e2bc2e',yaw=180,h=9.5,lod=(972,300,70)),
'lamp1':dict(ph='street_lamp_01',h=3.9,lod=(5200,900),em={'glass|bulb':1}),
'lamp2':dict(f='6881aa1e',yaw=180,h=6.1,lod=(5200,1500),em={'light':1}),
'bench':dict(ph='modular_street_seating',only=r'^(crossbar|legs_double|legs_single|back_support_r|back_support_l|arm_rest_01|arm_rest_02|seat|seat_back)\|',yaw=90,h=.9,lod=(5200,1500)),
'bin':dict(ph='metal_trash_can',only=r'^metal_trash_can(_handle_left|_handle_right)?\|',h=.86,lod=(1800,420)),
'bollard':dict(f='f475b795',h=.82,lod=(900,260)),
'post':dict(ph='utility_box_01',yaw=90,h=1.35,lod=(2200,500)),
'bike':dict(f='467c6873',yaw=90,h=1.05,lod=(9000,1500)),
'fountain':dict(f='952a9c25',h=6.2,lod=(4540,1500)),
'column':dict(f='e1d69a4a',ex='ground',h=3.3,yaw=90,lod=(6000,900)),
'kiosk':dict(f='a04e69a8',yaw=270,h=2.95,lod=(1700,),em={'win_trans':5}),
'metro':dict(f='35c02eee',ex='Ground',yaw=-90,h=6.3,base=.505,lod=(3500,)),
'sig':dict(f='f337235e',only=r'^Cylinder\.483|^Cylinder_483',h=1.02,lod=(2600,900),em={'red_?OFF|red OFF':10,'ambero|amber':11,'green':12}),
'umbrella':dict(f='ca9bb8c8',h=.98,lod=(1189,)),
'phone':dict(f='c89817ce',R=Z,h=.15,lod=(400,)),
'bottle':dict(f='833ef9ce',only='Object_0',h=.26,lod=(500,),col=(.1,.2,.08)),
'cone':dict(f='8cdac192',h=.7,lod=(700,)),
'star':dict(f='482e8266',yaw=90,h=3.75,lod=(5200,1800),em={'red_glass|star_bulb':2}),
'scooter':dict(f='f102def7',h=1.2,lod=(7000,1400)),
'skip':dict(f='3836ff67',only=r'^(trash_can_finish|cap|wheel_[1234])_',box=(-.82,.85),h=1.35,lod=(2100,600)),
'cafe':dict(ph='outdoor_table_chair_set_01',h=.88,lod=(5200,1300)),
'barrier':dict(ph='concrete_road_barrier',h=.82,lod=(1500,300)),
'planter':dict(ph='planter_box_01',yaw=90,h=.52,lod=(6000,1500)),
'ac':dict(ph='exterior_aircon_unit',only=r'^exterior_aircon_unit\|',yaw=-90,h=.93,lod=(2600,320)),
'board':dict(ph='standing_chalkboard_01',yaw=-90,h=1.05,lod=(1600,260)),
'bag':dict(ph='trashbag',h=.62,lod=(1500,240)),
'crate':dict(ph='plastic_crate_02',h=.27,lod=(1700,200)),
'carton':dict(ph='cardboard_box_01',h=.38,lod=(900,120)),
'cover':dict(ph='covered_car',yaw=90,h=1.42,lod=(5200,700)),
'picnic':dict(ph='wooden_picnic_table',yaw=90,h=.76,lod=(2400,400)),
}
L=[];LN=[];key={}
def fact(m):
    pb=dict(m.get('pbrMetallicRoughness',{}));q=m.get('extensions',{}).get('KHR_materials_pbrSpecularGlossiness');sg=None
    if q:
        pb.setdefault('baseColorFactor',q.get('diffuseFactor',[1,1,1,1]));sg=q.get('specularGlossinessTexture')
        if 'diffuseTexture' in q: pb['baseColorTexture']=q['diffuseTexture']
        pb.setdefault('roughnessFactor',1-q.get('glossinessFactor',.4));pb.setdefault('metallicFactor',0)
    return pb,sg
def rs(im,mode='RGB'): return np.asarray(im.convert(mode).resize((TS,TS),Image.LANCZOS)).astype(np.float32)/255
def metro_sign(c): # the original boards carry New York lettering
    from PIL import ImageDraw,ImageFont
    im=Image.fromarray((c*255).astype(np.uint8)).transpose(Image.FLIP_TOP_BOTTOM);d=ImageDraw.Draw(im);S=TS/512;F=ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf',int(30*S))
    d.rectangle([0,0,TS,int(131*S)],fill=(28,30,34))
    for y in(8,72): d.ellipse([14*S,(y+4)*S,54*S,(y+44)*S],fill=(214,24,28));d.text((21*S,(y+8)*S),'М',font=F,fill='white');d.text((72*S,(y+8)*S),'МЕТРО   Московский метрополитен',font=F,fill='white')
    return np.asarray(im.transpose(Image.FLIP_TOP_BOTTOM)).astype(np.float32)/255
def layer(g,k,m):
    pb,sg=fact(m);fc=np.array(pb.get('baseColorFactor',[1,1,1,1])[:3])**(1/2.2);mf,rf=pb.get('metallicFactor',1),pb.get('roughnessFactor',1)
    if 'baseColorTexture' not in pb: return 255,fc,rf,mf if 'metallicRoughnessTexture' not in pb else .3
    kk=(k,m.get('name'),json.dumps(m,sort_keys=True))
    if kk in key: return key[kk]
    c=rs(g.img(pb['baseColorTexture']['index']));n=np.zeros((TS,TS,3),np.float32);n[...,:2]=.5;n[...,2]=rf;me=mf
    if 'normalTexture' in m: n[...,:2]=rs(g.img(m['normalTexture']['index']))[...,:2]
    if 'metallicRoughnessTexture' in pb: q=rs(g.img(pb['metallicRoughnessTexture']['index']));n[...,2]=q[...,1]*rf;me=float(q[...,2].mean()*mf)
    elif sg: n[...,2]=1-rs(g.img(sg['index']),'RGBA')[...,3]*.9
    elif mf==1 and rf==1: me=0;n[...,2]=.7
    if k=='metro' and L and 'ntrance' in m.get('name',''): c=metro_sign(c)
    if k=='star': c=np.clip(c*[3.4,1.2,1.0],0,1)
    L.append(c);LN.append(n);key[kk]=(len(L)-1,fc,1.,me);return key[kk]
def simp(v,n,u,c,m,t,target,err=.02,sl=1):
    if len(t)<=target: return v,n,u,c,m,t
    r=np.zeros(1,np.float32);d=np.zeros(t.size,np.uint32);k=mo.simplify_with_attributes(d,t.astype(np.uint32).ravel(),v.astype(np.float32),np.hstack([n,u]).astype(np.float32),np.array([.3,.3,.3,.15,.15],np.float32),target_index_count=int(target*3),target_error=err,result_error=r);t2=d[:k].reshape(-1,3)
    if len(t2)>target*1.4 and sl:
        d=np.zeros(t.size,np.uint32);k=mo.simplify_sloppy(d,t2.astype(np.uint32).ravel().copy(),v.astype(np.float32),target_index_count=int(target*3),target_error=.06);t3=d[:k].reshape(-1,3);t2=t3 if len(t3)>target*.4 else t2
    us,rr=np.unique(t2,return_inverse=True);return v[us],n[us],u[us],c[us],m[us],rr.reshape(-1,3)
def load(k,c):
    g=GLTF('v3/ph/src/'+c['ph']) if 'ph' in c else GLB(f"glb/{c['f']}.glb");R=np.array(yaw(c.get('yaw',0)))@np.array(c.get('R',np.eye(3)),float);V=[];N=[];U=[];Cc=[];M=[];I=[];b=0
    for p in g.prims():
        nm=p['name']+'|'+p['mat'].get('name','')
        if 'only' in c and not re.search(c['only'],nm) or 'ex' in c and re.search(c['ex'],nm): continue
        if 'box' in c and not c['box'][0]<p['p'][:,0].mean()<c['box'][1]: continue
        cl=next((v for q,v in c.get('em',{}).items() if re.search(q,p['mat'].get('name',''))),0);ly,fc,ro,me=layer(g,k,p['mat'])
        if 'col' in c: fc=np.array(c['col'])
        n=len(p['p']);nn=p['n'];bad=np.linalg.norm(nn,axis=1)<.3
        if bad.any():
            t=p['ix'];fn=np.cross(p['p'][t[:,1]]-p['p'][t[:,0]],p['p'][t[:,2]]-p['p'][t[:,0]]);nn=np.zeros_like(p['p'])
            for q in range(3): np.add.at(nn,t[:,q],fn)
            nn/=np.linalg.norm(nn,axis=1,keepdims=True)+1e-9
        V.append(p['p']@R.T);N.append(nn@R.T);U.append(p['uv']);Cc.append(np.tile(np.r_[fc,0],(n,1)));M.append(np.tile([ly,ro*255,me*255,cl],(n,1)));I.append(p['ix']+b);b+=n
    v=np.vstack(V);s=c['h']/(v[:,1].max()-v[:,1].min());v=v*s
    v[:,1]-=v[:,1].min()+c.get('base',0)*c['h']
    if k in('lamp0','lamp1','lamp2'): q=v[v[:,1]<.5];v[:,0]-=(q[:,0].min()+q[:,0].max())/2;v[:,2]-=(q[:,2].min()+q[:,2].max())/2
    else: v[:,0]-=(v[:,0].max()+v[:,0].min())/2;v[:,2]-=(v[:,2].max()+v[:,2].min())/2
    v,n,u,cc,m,t=v,np.vstack(N),np.vstack(U),np.vstack(Cc),np.vstack(M),np.vstack(I)
    key=np.hstack([np.round(v*4000),np.round(n*50),np.round(u*8192),np.round(cc*255),m]).astype(np.int64);_,fi,iv=np.unique(key,axis=0,return_index=True,return_inverse=True);t=iv.ravel()[t];
    if 'base' in c: t=t[v[fi][t][:,:,1].max(1)>.02]
    t=t[(t[:,0]!=t[:,1])&(t[:,1]!=t[:,2])&(t[:,0]!=t[:,2])]
    return v[fi],n[fi],u[fi],cc[fi],m[fi],t
def pack(v,n,u,c,m,t):
    a=np.zeros(len(v),dtype=[('p','<f4',3),('n','i1',4),('u','<f4',2),('c','u1',4),('m','u1',4)]);a['p']=v;a['n'][:,:3]=np.round(n*127);a['n'][:,3]=m[:,3];a['u']=u;a['c']=np.round(c.clip(0,1)*255);a['m'][:,0]=m[:,0];a['m'][:,1]=m[:,1].clip(0,255);a['m'][:,2]=m[:,2].clip(0,255)
    return a.tobytes(),t.astype(np.uint32).tobytes()
def write(name,items):
    H=[];o=0;B=[]
    for k,parts in items:
        h=dict(id=k,lods=[]);
        for q in parts:
            a,b=pack(*q);h['lods'].append([o,len(q[0]),len(q[5])]);B+= [a,b];o+=len(a)+len(b)
        A=parts[0][0];h['bb']=[[round(float(x),2) for x in A.min(0)],[round(float(x),2) for x in A.max(0)]];H.append(h);print(k,[l[2] for l in h['lods']],h['bb'],sorted(set(parts[0][4][:,0].astype(int))))
    j=json.dumps(H,separators=(',',':')).encode();j+=b' '*((-len(j))%4);d=gzip.compress(struct.pack('<4sI',b'PRP1',len(j))+j+b''.join(B),9,mtime=0);open(OUT+name,'wb').write(d);print(name,len(d)//1024,'KB')
def sheets(name,q=82):
    n=len(L);W=8;h=(n+W-1)//W;a=np.zeros((h*TS,W*TS,3),np.uint8);b=a.copy()
    for i in range(n): y,x=i//W*TS,i%W*TS;a[y:y+TS,x:x+TS]=(L[i]*255).round();b[y:y+TS,x:x+TS]=(LN[i].clip(0,1)*255).round()
    Image.fromarray(a).save(OUT+f'tex/{name}_c.webp',quality=q,method=5);Image.fromarray(b).save(OUT+f'tex/{name}_n.webp',quality=q,method=5);print(name,n,'layers',[os.path.getsize(OUT+f'tex/{name}_{s}.webp')//1024 for s in 'cn'])
if __name__=='__main__':
    it=[]
    for k,c in P.items():
        m=load(k,c);T=c['lod'];q=[simp(*m,T[0],.004)]
        for t in T[1:]: q.append(simp(*q[-1],t,.05 if t>150 else .2,k not in('lamp1','lamp2','bench','bike')))
        it.append((k,q))
    write('props.bin',it);sheets('props')
