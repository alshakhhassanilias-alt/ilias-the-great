# Speaks every line of the story and the street with offline speech synthesis and packs the result for the game.
#   python tools/voices.py lines            -> work/lines.json, all lines found in the scripts
#   python tools/voices.py say PART PARTS   -> work/<key>.ogg
#   python tools/voices.py check PART PARTS -> work/check<PART>.json, speech recognition against the script
#   python tools/voices.py pack             -> assets/voice/*.bin + index.json
# Needs Kokoro-82M (Apache-2.0) and the Piper voices ru_RU denis and dmitri (CC0) in $TTS, plus ffmpeg.
import re,sys,os,json,subprocess,time
R=os.path.dirname(os.path.dirname(os.path.abspath(__file__)));T=os.environ.get('TTS','tts');W=os.environ.get('WORK',T+'/work');os.makedirs(W,exist_ok=True);sys.path.insert(0,T)
SAY=[('Lyoshenka','Lee-aw-shenka'),('Lyosha','Lee-awsha'),('Misha','Meesha'),('Mikhail','Meekha-eel'),('Kostya','Kostia'),('Konstantin','Konstan-teen'),('Tamaz','Tamahz'),('Rustam','Roostam'),('Alimov','Aleemoff'),('Savin','Sahvin'),('Koltso','Koltso'),('Dasha','Dahsha'),('syrniki','seernikee'),('Arbat','Are-baht'),('Lubyanka','Loobyanka'),('Kursky','Koorsky'),('Ustinsky','Oostinsky'),('Galina','Gahleena'),('Sergeyevna','Sergay-evna'),('Gelendwagen','Gellend-vahgen'),('Orlov','Orloff'),('Arkadyevich','Arkahdye-vitch'),('Pavel','Pahvell'),('Chistye Prudy','Cheestye Proody'),('Zinaida','Zeena-eeda'),('Petrovna','Petrohvna'),('Arkasha','Arkahsha'),('Arkady','Arkahdy'),('Vika','Veeka'),('Edik','Eddik'),('Timur','Teemoor'),('Gennady','Gennahdy'),('Stepan','Stepahn'),('Katya','Kahtya'),('Alyosha','Alyawsha'),('Dostoevsky','Dostoyevsky'),('Krymsky','Krimsky'),('Vereya','Vereya'),('Tula','Toola'),('Smolenskaya','Smolenska-ya')]
def key(who,t):
    h=2166136261
    for c in who+'|'+t: h=((h^ord(c))*16777619)&0xffffffff
    s='';d='0123456789abcdefghijklmnopqrstuvwxyz'
    while h: s=d[h%36]+s;h//=36
    return s or '0'
def cast():
    s=open(R+'/js/story/cast.js').read();o={}
    for m in re.finditer(r"(?m)^  (\w+): \{ name: .*?voice: '([^']+)', sp: ([\d.]+)(?:, pit: ([\d.]+))?",s): o[m[1]]=(m[2],float(m[3]),float(m[4] or 1))
    for f in('rides','strangers','phone'):
        s=open(f'{R}/js/story/{f}.js').read()
        for m in re.finditer(r"(\w+): P\('(?:[^'\\]|\\.)*', '([^']*)', '([^']+)', ([\d.]+)(?:, '[^']*')?(?:, \{[^}]*?pit: ([\d.]+))?",s): o[m[1]]=(m[3],float(m[4]),float(m[5] or 1))
    return o
def lines():
    C=cast();L=[];seen=set()
    def add(who,t,pk):
        t=t.strip()
        if re.fullmatch(r'[\s.]+',t): return
        k=key(who,t)
        if k in seen: return
        assert who in C,who; seen.add(k);L.append(dict(k=k,who=who,t=t,p=pk))
    for f in('act1','act2','act3','act4','act5','extra','strangers','phone','rides'):
        s=open(f'{R}/js/story/{f}.js').read();pk='rides' if f=='rides' else None;pos=0
        ids=[(m.start(),m[1]) for m in re.finditer(r"\{ id: '(\w+)'",s)]+([(s.index('export async function FINALE'),'finale')] if 'async function FINALE' in s else [])+[(m.start(),'codes') for m in re.finditer(r'export const (?:HOURS|MINUTES|CODES)\b',s)]+[(m.start(),'zero') for m in re.finditer(r'export const FETCH\b',s)];ids.sort()
        for b in re.finditer(r'`([^`]*)`',s):
            p=pk or [i for a,i in ids if a<b.start()][-1]
            for l in b[1].replace('\\n','\n').split('\n'):
                m=re.match(r'\s*(\w+): (.+)$',l)
                if m and m[1] in C: add(m[1],m[2],p)
        for b in re.finditer(r"'(\w+): ((?:[^'\\\n]|\\.)+)'",s):
            for l in (b[1]+': '+b[2]).replace("\\'","'").split('\\n'):
                m=re.match(r'\s*(\w+): (.+)$',l)
                if m and m[1] in C and (pk or ids): add(m[1],m[2],pk or [i for a,i in ids if a<b.start()][-1])
    add('operator',re.search(r"'operator: ((?:[^'\\\n]|\\.)+)'",open(R+'/js/side.js').read())[1].replace("\\'","'"),'codes')
    s=open(R+'/js/talk.js').read();n=set();st=[]
    for m in re.finditer(r"\['((?:[^'\\]|\\.)*[а-яёА-ЯЁ](?:[^'\\]|\\.)*)', '",s):
        t=m[1].replace("\\'","'")
        if t not in n: n.add(t);st.append(t)
    json.dump(dict(story=L,street=st),open(W+'/lines.json','w'),ensure_ascii=False,indent=0);print(len(L),'story',len(st),'street')
def ogg(a,sr,out,br):
    import numpy as np
    e=np.abs(a);th=.012;i=np.flatnonzero(e>th);a=a[max(0,i[0]-int(.03*sr)):i[-1]+int(.09*sr)] if len(i) else a;n=int(.012*sr);a=a.copy();a[:n]*=np.linspace(0,1,n);a[-n:]*=np.linspace(1,0,n)
    f=a[:len(a)//480*480].reshape(-1,480);r=np.sqrt((f**2).mean(1));r=np.sqrt((r[r>r.max()*.15]**2).mean());a=a*(.13/max(r,1e-4));a=np.tanh(a*1.05)/1.05
    subprocess.run(['ffmpeg','-loglevel','error','-y','-f','f32le','-ar',str(sr),'-ac','1','-i','-','-c:a','libopus','-b:a',br,'-application','voip',out],input=a.astype('<f4').tobytes(),check=True)
def res(a,k):
    import numpy as np
    n=int(len(a)/k);return np.interp(np.arange(n)*k,np.arange(len(a)),a)
class Piper:
    def __init__(s,n):
        import onnxruntime as ort
        o=ort.SessionOptions();o.intra_op_num_threads=1;s.m=ort.InferenceSession(f'{T}/pv/{n}.onnx',o,providers=['CPUExecutionProvider']);s.c=json.load(open(f'{T}/pv/{n}.onnx.json'))
    def say(s,ph,ls):
        import numpy as np
        M=s.c['phoneme_id_map'];i=[*M['^'],0]
        for c in ph:
            if c in M: i+=[*M[c],0]
        i+=M['$'];return s.m.run(None,{'input':np.array([i],np.int64),'input_lengths':np.array([len(i)],np.int64),'scales':np.array([.6,ls,.75],np.float32)})[0].ravel()
def say(a,b):
    import numpy as np
    from say import K
    J=json.load(open(W+'/lines.json'));C=cast();k=K(1);t0=time.time();n=0
    for l in J['story'][a::b]:
        o=f"{W}/{l['k']}.ogg"
        if os.path.exists(o): continue
        v,sp,pit=C[l['who']];t=l['t']
        for x,y in SAY: t=re.sub(r'\b'+x+r'\b',y,t)
        t=re.sub(r'^\s*(\.\.\.|…)\s*','',t).replace('...','…').replace('…',', … ');w,_=k.say(t,v,sp/pit);w=res(w,pit) if pit!=1 else w;ogg(w,24000,o,'30k');n+=1
    P=[Piper('dmitri'),Piper('denis')]
    for t in J['street'][a::b]:
        ph=k.t.phonemize(t,'ru')
        for i,(p,ls,pi) in enumerate([(0,1.,1.),(1,1.02,1.),(1,1.16,1.24),(0,1.2,1.34)]):
            o=f"{W}/s{key(str(i),t)}.ogg"
            if not os.path.exists(o): w=P[p].say(ph,ls);w=res(w,pi) if pi!=1 else w;ogg(w,P[p].c['audio']['sample_rate'],o,'24k')
    print('part',a,n,'lines',round(time.time()-t0),'s')
def pack():
    J=json.load(open(W+'/lines.json'));D=R+'/assets/voice';os.makedirs(D,exist_ok=True);P=[];L={};B={}
    for f in os.listdir(D): os.remove(D+'/'+f)
    def put(pk,k,f):
        if pk not in P: P.append(pk);B[pk]=bytearray()
        d=open(f,'rb').read();L[k]=[P.index(pk),len(B[pk]),len(d)];B[pk]+=d
    for l in J['story']: put(l['p'],l['k'],f"{W}/{l['k']}.ogg")
    S={}
    for t in J['street']:
        ks=['s'+key(str(i),t) for i in range(4)]
        for k in ks: put('street',k,f'{W}/{k}.ogg')
        S[t]=[ks[:2],ks[2:]]
    for p in P: open(f'{D}/{p}.bin','wb').write(B[p])
    json.dump(dict(p=P,l=L,s=S),open(D+'/index.json','w'),ensure_ascii=False,separators=(',',':'));print(len(P),'packs',sum(map(len,B.values()))//1024,'KB')
def check(a,b):
    import numpy as np
    from faster_whisper import WhisperModel
    from acc import wer
    J=json.load(open(W+'/lines.json'));m=WhisperModel(T+'/wh',device='cpu',compute_type='int8',cpu_threads=1);o=[];t0=time.time();C=f'{W}/check{a}.json';D={x[0]:x for x in json.load(open(C))} if os.path.exists(C) else {}
    for l in J['story'][a::b]:
        f=f"{W}/{l['k']}.ogg"
        if not os.path.exists(f): continue
        if l['k'] in D and D[l['k']][4]==os.path.getmtime(f): o.append(D[l['k']]);continue
        a=np.frombuffer(subprocess.run(['ffmpeg','-loglevel','error','-i',f,'-ar','16000','-ac','1','-f','f32le','-'],capture_output=True,check=True).stdout,np.float32);s,_=m.transcribe(a,language='en',beam_size=1);x=' '.join(q.text for q in s).strip();o.append([l['k'],round(float(wer(l['t'],x)),2),l['t'],x,os.path.getmtime(f)])
    json.dump(o,open(C,'w'),ensure_ascii=False);print('part',a,len(o),round(time.time()-t0),'s')
c=sys.argv[1];{'lines':lines,'pack':pack}[c]() if len(sys.argv)<3 else {'say':say,'check':check}[c](int(sys.argv[2]),int(sys.argv[3]))
