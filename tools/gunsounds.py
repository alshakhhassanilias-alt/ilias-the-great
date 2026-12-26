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
o=[];T={};p=0;g=int(.06*SR)
for k,L in S.items():
    T[k]=[]
    for x in L: T[k].append([round(p/SR,4),round(len(x)/SR,3)]);o+=[x,np.zeros((g,2),np.float32)];p+=len(x)+g
b=np.concatenate(o).astype('<f4').tobytes()
subprocess.run(['ffmpeg','-v','error','-y','-f','f32le','-ac','2','-ar',str(SR),'-i','-','-c:a','libvorbis','-q:a','3.5',OUT+'assets/guns.ogg'],input=b,check=True)
open(OUT+'js/gunsnd.js','w').write('// where each recorded sound sits in assets/guns.ogg: [start, length] in seconds (made by tools/gunsounds.py)\nexport const CUTS = '+json.dumps(T,separators=(',',':'))+';\n')
print(p/SR,os.path.getsize(OUT+'assets/guns.ogg')//1024,'KB')
for k,L in S.items(): print(k,[(round(len(x)/SR,2),round(float(np.sqrt((x[:int(.15*SR)]**2).mean())),2)) for x in L])
