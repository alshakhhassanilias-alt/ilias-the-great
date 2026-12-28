# The people in the street are real people. Every line in tools/street.json is one recording of somebody saying exactly that:
#   cv…  Mozilla Common Voice 22, Russian (CC0): volunteers reading a sentence at home
#   re…  RESD, Russian Emotional Speech Dialogs, by Aniemore (MIT): actors playing a scene
#   dl…  Dialogs, by Shigabeev & Latyshev (OpenRAIL): two actresses talking
#   sw…  Russian Swears Voice Pack, by Reactorcore (CC0)
# This trims them, brings them to one loudness, packs them into assets/voice/street.bin and writes js/streettalk.js.
# Run from the folder that holds cv/, resd/, dlg/, swears/:  python3 tools/street.py
import json,os,unicodedata,subprocess,sys,glob,numpy as np
from concurrent.futures import ThreadPoolExecutor
R=os.path.dirname(os.path.dirname(os.path.abspath(__file__)));J=json.load(open(R+'/tools/street.json'));D=R+'/assets/voice';SR=24000;os.makedirs('enc',exist_ok=True)
F={}
for f in glob.glob('cv/*/*.mp3'): F['cv'+f.split('_')[-1][:-4]]=f
for f in glob.glob('resd/*.wav'): p=os.path.basename(f)[:-4].split('_');F['re'+p[0]+p[-2]+p[-1]]=f
for f in glob.glob('dlg/*.wav'): F['dl'+os.path.basename(f)[:-4]]=f
for f in sorted(glob.glob('swears/*.mp3')): n=unicodedata.normalize('NFC',os.path.basename(f)).split('_')[4].split('.')[0].split(' (')[0];F[f"sw{n}{sum(k.startswith('sw'+n) for k in F)}"]=f
def run(a,b=None): return subprocess.run(['ffmpeg','-v','error','-y',*a],input=b,capture_output=True,check=True).stdout
def one(k):
    o=f'enc/{k}.ogg'
    x=np.frombuffer(run(['-i',F[k],'-ac','1','-ar',str(SR),'-af','highpass=f=85,afftdn=nr=10:nf=-42','-f','f32le','-']),np.float32).copy();n=SR//100;m=len(x)//n;e=np.sqrt((x[:m*n].reshape(m,n)**2).mean(1))+1e-7
    s=np.convolve(e,np.ones(5)/5,'same');t=max(np.percentile(s,95)*.055,np.percentile(s,8)*1.9);on=np.where(s>t)[0];a,b=max(0,on[0]-6),min(m,on[-1]+14);x=x[a*n:b*n];e=e[a:b]
    v=e[e>np.percentile(e,95)*.2];x=x*(.11/np.sqrt((v**2).mean()))  # speech, not the pauses, sets the loudness
    k1=int(.02*SR);x[:k1]*=np.linspace(0,1,k1);k2=int(.09*SR);x[-k2:]*=np.linspace(1,0,k2);p=np.abs(x);x=np.where(p>.5,np.sign(x)*(.5+.45*np.tanh((p-.5)/.45)),x)
    f=np.abs(np.fft.rfft(x*np.hanning(len(x)),1<<18));z=np.lib.stride_tricks.sliding_window_view(x,1024)[::480];z=z[(z**2).sum(1)>np.percentile((z**2).sum(1),60)]*np.hanning(1024);q=np.fft.irfft(np.abs(np.fft.rfft(z,2048))**2)[:,:700];r=q[:,60:340]/(q[:,:1]+1e-9);h=r.argmax(1)[r.max(1)>.45]
    f0=SR/(60+np.median(h)) if len(h)>4 else 0
    run(['-f','f32le','-ac','1','-ar',str(SR),'-i','-','-c:a','libopus','-b:a','20k','-vbr','on','-application','voip','-frame_duration','60',o],x.astype('<f4').tobytes());return k,round(len(x)/SR,2),int(round(12*np.log2(f0/100))) if f0 else 0
if __name__=='__main__':
    K=sorted({l[4] for l in J['lines']}|{x[2] for c in J['conv'] for x in c});miss=[k for k in K if k not in F];print(len(K),'clips, missing',miss[:9])
    done=json.load(open('enc/q.json')) if os.path.exists('enc/q.json') else {}
    with ThreadPoolExecutor(4) as e: Q={k:(d,p) for k,d,p in e.map(one,[k for k in K if k in F and k not in done])}|{k:done[k] for k in K if k in done}
    json.dump(Q,open('enc/q.json','w'));print(round(sum(d for d,_ in Q.values())/60,1),'min',sum(os.path.getsize(f'enc/{k}.ogg') for k in Q)//1024,'KB')
    # what is spoken in reaction to the player's own story cannot exist as a recording: those few conversations (CHATS in js/talk.js) keep their made voices
    ix=json.load(open(D+'/index.json'));pi=ix['p'].index('street');old=open(D+'/street.bin','rb').read();t=open(R+'/js/talk.js').read();B=bytearray();S={r:v for r,v in ix['s'].items() if "'"+r.replace("'","\\'")+"'" in t};keep={k for v in S.values() for L in v for k in L}
    L={k:v for k,v in ix['l'].items() if v[0]!=pi}
    for k,(q,a,n) in ix['l'].items():
        if q==pi and k in keep: L[k]=[pi,len(B),n];B+=old[a:a+n]
    ai=len(B)
    for k in Q: d=open(f'enc/{k}.ogg','rb').read();L[k]=[pi,len(B),len(d)];B+=d
    open(D+'/street.bin','wb').write(B);ix['l']=L;ix['s']=S;json.dump(ix,open(D+'/index.json','w'),ensure_ascii=False,separators=(',',':'))
    T={}
    for sit,ru,en,f,k in J['lines']: T.setdefault(sit,[]).append([ru,en,f,k,Q[k][1],Q[k][0]])
    V=[[''.join(next((x[3] for x in c if x[4]==i),'.') for i in(0,1)),*[[x[0],x[1],x[4],x[2],Q[x[2]][1],Q[x[2]][0]] for x in c]] for c in J['conv']]
    js=lambda o:json.dumps(o,ensure_ascii=False,separators=(',',':'))
    open(R+'/js/streettalk.js','w').write("// Real people, recorded (made by tools/street.py from tools/street.json). A line: [Russian, English, conditions, clip, pitch in semitones over 100 Hz, seconds];\n// in an overheard conversation the third place says who speaks (0 or 1), and the first item who they are: M a man, F a woman.\nexport const LINES = {\n"+',\n'.join(f'{k}: ['+',\n  '.join(map(js,v))+']' for k,v in T.items())+'\n};\nexport const HEARD = [\n'+',\n'.join(map(js,V))+'\n];\n')
    print('street.bin',len(B)//1024,'KB, of it made voices',ai//1024,'KB;',sum(map(len,T.values())),'lines,',len(V),'conversations')
