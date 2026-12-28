# Shared by voices_en.py and voices_ru.py. $TTS holds dl/chatterbox-turbo, dl/chatterbox-mtl (Resemble AI, MIT) and the voice
# samples ref2/ (Kyutai voice donations, CC0) and ref3/ (VCTK, CC BY 4.0); $WORK holds lines.json and the recordings.
import sys,time,json,os,re,torch,warnings,subprocess;warnings.filterwarnings('ignore');torch.set_num_threads(int(os.environ.get('TH','2')))
sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
import numpy as np
from chatterbox.tts_turbo import ChatterboxTurboTTS as T
_n=T.norm_loudness;T.norm_loudness=lambda s,w,sr,*a,**k:np.asarray(_n(s,w,sr,*a,**k),dtype=np.float32)
D=os.environ.get('TTS','tts');W=os.environ.get('WORK',D+'/work');os.makedirs(W+'/en',exist_ok=True);a,b=int(sys.argv[1]),int(sys.argv[2]);lim=int(sys.argv[3]) if len(sys.argv)>3 else 10**9
J=json.load(open(W+'/lines.json'));C=json.load(open(os.path.dirname(os.path.abspath(__file__))+'/voices_cast.json'))['cast'];bad=set(json.load(open(W+'/redo.json'))) if os.path.exists(W+'/redo.json') else set()
SAY=[('Lyoshenka','Lyoshenka'),('Misha','Meesha'),('Mikhail','Meekhail'),('Dasha','Dahsha'),('Rustam','Roostam'),('Lubyanka','Loobyanka'),('Ustinsky','Oostinsky'),('Edik','Eddik'),('Vika','Veeka'),('Zinaida','Zeenaida'),('Tula','Toola'),('ZIL','Zeel'),('MGU','M G U'),('FSB','F S B'),('GUM','Goom')]
def ogg(a,sr,out,br='30k'):
    e=np.abs(a);th=.012;i=np.flatnonzero(e>th);a=a[max(0,i[0]-int(.03*sr)):i[-1]+int(.1*sr)] if len(i) else a;n=int(.012*sr);a=a.copy();a[:n]*=np.linspace(0,1,n);a[-n:]*=np.linspace(1,0,n)
    f=a[:len(a)//480*480].reshape(-1,480);r=np.sqrt((f**2).mean(1));r=np.sqrt((r[r>r.max()*.15]**2).mean());a=a*(.13/max(r,1e-4));a=np.tanh(a*1.05)/1.05
    subprocess.run(['ffmpeg','-loglevel','error','-y','-f','f32le','-ar',str(sr),'-ac','1','-i','-','-c:a','libopus','-b:a',br,'-application','voip',out+'.t.ogg'],input=a.astype('<f4').tobytes(),check=True);os.replace(out+'.t.ogg',out)
def text(t):
    for x,y in SAY: t=re.sub(r'\b'+x+r'\b',y,t)
    t=re.sub(r'^\s*(\.\.\.|…)\s*','',t).replace('…','...').replace('—',', ');return t

import glob
ref=lambda r: next(iter(glob.glob(f'{D}/ref2/*{r}.wav')+glob.glob(f'{D}/ref3/*{r}.wav')))   # the sample whose file name ends in this code
