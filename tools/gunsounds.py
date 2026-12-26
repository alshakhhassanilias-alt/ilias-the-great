# Recorded gunshots, reloads and bullet impacts, cut and packed into one file: assets/guns.ogg, with where each sound sits in
# js/gunsnd.js. Sources (all CC0): The Free Firearm Sound Library, "Shotgun reload sound effects", "Gun reload sounds",
# "75 CC0 breaking / falling / hit sfx" from OpenGameArt. Run from the folder that holds them:  python3 -I tools/gunsounds.py
import subprocess,json,numpy as np,os
F='ffsl_x/Prepared SFX Library/';B='imp/bf/bfh1_';SR=44100;OUT='/home/user/ilias-the-great/'
def rd(f):
    b=subprocess.run(['ffmpeg','-v','error','-i',f,'-ac','2','-ar',str(SR),'-f','f32le','-'],capture_output=True).stdout;return np.frombuffer(b,np.float32).reshape(-1,2).copy()
C={}
def cut(f,t,d,fade=.35,pre=.004,find=.09):
    if f not in C: C[f]=rd(f)
    a=C[f];i=int(t*SR)
    if find: s=np.abs(a[max(0,i-int(find*SR)):i+int(find*SR)]).max(1);p=s.max();i=max(0,i-int(find*SR))+int(np.argmax(s>.22*p))
    i=max(0,i-int(pre*SR));x=a[i:i+int(d*SR)].copy();n=int(fade*SR);n=min(n,len(x));x[-n:]*=np.linspace(1,0,n)[:,None]**2;k=int(.002*SR);x[:k]*=np.linspace(0,1,k)[:,None];return x
def loud(x,drive=3.6,pk=.95): x=x/np.abs(x).max();x=np.tanh(x*drive);return x/np.abs(x).max()*pk
A='AK-47/C_31P.wav','AK-47/C_28P.wav'
S={'pistol':[loud(cut(F+'Walther PPQ/'+f,t,1.0)) for f,t in [('X_31P.wav',1.08),('X_31P.wav',5.24),('X_39P.wav',6.44),('X_39P.wav',10.66)]],
 'kedr':[loud(cut(F+'Carl Gustav M45/'+f,t,.8),3.2) for f,t in [('G_31P.wav',.31),('G_31P.wav',3.5),('G_31P.wav',6.73),('G_20P.wav',5.26)]],
 'pump':[loud(cut(F+'Mossberg/'+f,t,1.5),4.4) for f,t in [('N_26P.wav',.79),('N_30P.wav',1.7),('N_30P.wav',4.96)]],
 'ak':[loud(cut(F+f,t,1.1),4) for f,t in [(A[0],.34),(A[0],4.42),(A[1],3.25),(A[1],6.02)]],
 'svd':[loud(cut(F+'Mosin Nagant/'+f,t,1.9,.8),4.4) for f,t in [('M_21P.wav',5.01),('M_21P.wav',9.15),('M_26P.wav',6.1)]],
 'rl_mag':[loud(cut('rl2/ar.wav',0,1.55,.1,0,0),1.3,.6)],'rl_pi':[loud(cut('rl2/pi.wav',0,1.5,.1,0,0),1.3,.55)],'rack':[loud(cut('rl2/cock.wav',0,.47,.08,0,0),1.3,.6)],
 'shell':[loud(cut('rl3/x/ShotgunSounds/Subsequent Shells.mp3',.62,.5,.1,.02,0),1.3,.5),loud(cut('rl3/x/ShotgunSounds/5 Shell Reload.mp3',3.02,.45,.1,.02,0),1.3,.5)],
 'dry':[loud(cut('rl2/ar.wav',1.2,.09,.03),1,.4)],'draw':[loud(cut('rl2/pi.wav',1.29,.25,.1),1,.35)],
 'stone':[loud(cut(B+f'{n}.ogg',0,.5,.25,0,0),1.2,.6) for n in ['rock_hit_01','rock_falling_06','rock_falling_04']],
 'metal':[loud(cut(B+f'metal_hit_0{n}.ogg',0,.55,.3,0,0),1.2,.6) for n in (1,3,4,5)],
 'glass':[loud(cut(B+f'glass_breaking_0{n}.ogg',0,.9,.4,0,0),1.2,.6) for n in (1,3,5)],
 'body':[loud(cut(B+f'hit_{n}.ogg',0,.4,.2,0,0),1.2,.6) for n in ('05','09','11')]}
# ---- the second set: more guns, silenced shots, blasts, blades. All made from the same recordings: layered, slowed down, filtered
def rate(x,r): n=int(len(x)/r);t=np.arange(n)*r;return np.stack([np.interp(t,np.arange(len(x)),x[:,c]) for c in (0,1)],1).astype(np.float32)
def band(x,lo,hi):
    X=np.fft.rfft(x,axis=0);f=np.fft.rfftfreq(len(x),1/SR);k=np.ones_like(f)
    if lo: k*=1/np.sqrt(1+(lo/np.maximum(f,1))**6)
    if hi: k*=1/np.sqrt(1+(f/hi)**6)
    return np.fft.irfft(X*k[:,None],len(x),axis=0).astype(np.float32)
def lay(*L):
    n=max(int(d*SR)+len(x) for x,g,d in L);o=np.zeros((n,2),np.float32)
    for x,g,d in L: i=int(d*SR);o[i:i+len(x)]+=x*g
    return o
def tail(x,d,att=0):
    x=x[:int(d*SR)].copy();n=len(x);x*=(np.linspace(1,0,n)**1.6)[:,None]
    if att: k=int(att*SR);x[:k]*=np.linspace(0,1,k)[:,None]**1.5
    return x
def dec(x,t): return x*np.exp(-np.arange(len(x))/SR/t)[:,None].astype(np.float32)
P=F+'Walther PPQ/';M=F+'Mossberg/';K=F+'Model 12/';TK=F+'Tikka/';SK=F+'SKS/';PS=F+'PPSh/';NG=F+'Mosin Nagant/'
pq=[cut(P+'X_31P.wav',1.08,1.2),cut(P+'X_39P.wav',6.44,1.2)];mo=[cut(M+'N_26P.wav',.79,2.2,1),cut(M+'N_30P.wav',4.96,2.2,1)];tk=[cut(TK+'W_24P.wav',.75,2.2,.9),cut(TK+'W_24P.wav',5.37,2.2,.9),cut(TK+'W_29P.wav',.57,2.2,.9)];ak=[cut(F+A[0],.34,1.4),cut(F+A[0],4.42,1.4),cut(F+A[1],3.25,1.4)];sk=[cut(SK+'U_19P.wav',t,1.4) for t in (2.61,8.01,12.78)];ng=[cut(NG+'M_21P.wav',5.01,1.4),cut(NG+'M_26P.wav',6.1,1.4)]
nz=lambda x:x/np.abs(x).max();pq,mo,tk,ak,sk,ng=[[nz(x) for x in L] for L in (pq,mo,tk,ak,sk,ng)];hit=lambda n:nz(cut(B+n+'.ogg',0,.5,.25,0,0));clk=nz(cut('rl2/ar.wav',1.2,.09,.03));rk=nz(cut('rl2/cock.wav',0,.47,.08,0,0))
deb=[nz(band(cut(B+f'falling_0{n}.ogg',0,1.2,.5,0,0),0,2600)) for n in (1,3,5)]
S2={'m12':[loud(cut(K+f,t,.75),3.4) for f,t in [('K_17P.wav',.9),('K_17P.wav',7.05),('K_22P.wav',.84)]],
 'ppsh':[loud(cut(PS+f,t,.7),3.6) for f,t in [('P_30P.wav',.96),('P_30P.wav',8.24),('P_32P.wav',.8)]],
 'sks':[loud(tail(x,1.2),4) for x in sk],'tikka':[loud(tail(x,1.7),4.4) for x in tk[:2]],
 'deag':[loud(tail(lay((rate(a,.72),1,0),(rate(b,1.25),.6,0)),1.2),3.8) for a,b in zip(pq,mo)],
 'big':[loud(tail(lay((rate(a,.66),1,0),(rate(b,.62),.7,.004)),2),4.8) for a,b in zip(tk,mo)],
 'mg':[loud(tail(lay((rate(a,.93),1,0),(rate(b,.9),.7,0)),.6),4.2) for a,b in zip(ng+[tk[2]],ak)],
 'mini':[loud(tail(rate(x,1.1),.17),3.6,.8) for x in sk],
 'sil':[loud(lay((dec(band(rate(a,r),180,1500),.05)[:int(.32*SR)],1,0),(band(clk,1500,0),.35,.035)),1.6,.6) for a,r in ((pq[0],1),(pq[1],.92))],
 'silr':[loud(lay((dec(band(rate(a,r),120,1900),.075)[:int(.42*SR)],1,0),(band(clk,1500,0),.3,.03)),1.8,.7) for a,r in ((ak[0],.9),(ak[1],.86))],
 'thump':[loud(tail(band(rate(mo[0],.62),60,1100),.7),2.6,.9)],
 'launch':[loud(lay((tail(rate(mo[1],.6),1.2),1,0),(tail(band(rate(tk[2],.3),500,6000),1.8,.05),.8,.02)),3)],
 'boom':[loud(tail(lay((rate(a,.27),1,0),(rate(b,.36),.8,.01),(deb[0],.05,.6),(deb[1],.05,1.0),(deb[2],.03,1.6)),3.4),5) for a,b in zip(mo,tk)],
 'whoof':[loud(tail(band(rate(tk[0],.3),70,1300),1.5,.12),2.4,.85)],
 'pin':[loud(lay((rate(clk,1.3),.7,0),(rate(hit('metal_hit_03'),1.9),.5,.05)),1.2,.5)],
 'slash':[loud(lay((hit(a),1,.012),(band(hit(m),1800,0),.4,0)),1.6,.7) for a,m in (('hit_05','metal_hit_01'),('hit_09','metal_hit_04'))],
 'blunt':[loud(lay((rate(hit(a),.8),1,0),(rate(hit('rock_hit_01'),.8),.45,0)),2,.75) for a in ('hit_05','hit_11')],
 'zap':[loud(np.concatenate([np.vstack([band(clk,900,0)[:900],np.zeros((int(500+(i*137)%420),2),np.float32)])*(1-.6*i/34) for i in range(34)]),1.5,.45)],
 'spin':[loud(np.concatenate([rate(rk,1.6+.05*i)[:int(SR*max(.03,.1-.005*i))] for i in range(14)]),1.2,.35)]}
S.update({k:[(x.mean(1,keepdims=True)*np.ones((1,2),np.float32)) if k in ('sil','silr','pin','slash','blunt','zap','spin') else x for x in L] for k,L in S2.items()})
o=[];T={};p=0;g=int(.06*SR)
for k,L in S.items():
    T[k]=[]
    for x in L: T[k].append([round(p/SR,4),round(len(x)/SR,3)]);o+=[x,np.zeros((g,2),np.float32)];p+=len(x)+g
b=np.concatenate(o).astype('<f4').tobytes()
subprocess.run(['ffmpeg','-v','error','-y','-f','f32le','-ac','2','-ar',str(SR),'-i','-','-c:a','libvorbis','-q:a','3.5',OUT+'assets/guns.ogg'],input=b,check=True)
open(OUT+'js/gunsnd.js','w').write('// where each recorded sound sits in assets/guns.ogg: [start, length] in seconds (made by tools/gunsounds.py)\nexport const CUTS = '+json.dumps(T,separators=(',',':'))+';\n')
print(p/SR,os.path.getsize(OUT+'assets/guns.ogg')//1024,'KB')
for k,L in S.items(): print(k,[(round(len(x)/SR,2),round(float(np.sqrt((x[:int(.15*SR)]**2).mean())),2)) for x in L])
