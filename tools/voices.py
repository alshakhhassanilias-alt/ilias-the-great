# Finds every spoken line of the story and the street, and packs the recordings for the game.
#   python tools/voices.py lines   -> $WORK/lines.json, all lines found in the scripts
#   python tools/voices_en.py PART PARTS   -> $WORK/en/<key>.ogg   (Chatterbox Turbo)
#   python tools/voices_ru.py PART PARTS   -> $WORK/ru/<key>.ogg   (Chatterbox Multilingual)
#   python tools/voices.py pack    -> assets/voice/*.bin + index.json
#   python tools/voices.py join    -> puts small packs together; last, after tools/street.py
# Who sounds like whom is in tools/voices_cast.json: every character has a different real person's voice sample.
import re,sys,os,json,subprocess,time
R=os.path.dirname(os.path.dirname(os.path.abspath(__file__)));T=os.environ.get('TTS','tts');W=os.environ.get('WORK',T+'/work');os.makedirs(W,exist_ok=True);sys.path.insert(0,T)
def key(who,t):
    h=2166136261
    for c in who+'|'+t: h=((h^ord(c))*16777619)&0xffffffff
    s='';d='0123456789abcdefghijklmnopqrstuvwxyz'
    while h: s=d[h%36]+s;h//=36
    return s or '0'
def cast():
    o=set()
    s=open(R+'/js/story/cast.js').read()
    for m in re.finditer(r"(?m)^  (\w+): \{ name: ",s): o.add(m[1])
    for f in('rides','strangers','phone'):
        for m in re.finditer(r"(\w+): P\('",open(f'{R}/js/story/{f}.js').read()): o.add(m[1])
    return o
def lines():
    C=cast();L=[];seen=set()
    def add(who,t,pk):
        t=t.strip()
        if re.fullmatch(r'[\s.]+',t): return
        k=key(who,t)
        if k in seen: return
        assert who in C,who; seen.add(k);L.append(dict(k=k,who=who,t=t,p=pk))
    for f in('days','act1','act2','act3','act4','act5','extra','legends','strangers','phone','rides'):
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
    s=open(R+'/js/story/react.js').read()
    for l in s[s.index('const T = `')+11:s.index('`;')].strip().split('\n'):
        h,*q=l.split('|')
        for t in q: add(h.split(' ')[0],t,'react')
    mood={};b=s[s.index('const MOOD'):s.index('const WHO')]
    for m in re.finditer(r"(?m)^  (\w+): \{ (.*) \},$",b): mood[m[1]]=[x.replace("\\'","'") for x in re.findall(r"'((?:[^'\\]|\\.)*)'",m[2])]
    for m in re.finditer(r"(\w+): '(cross|timid|jolly)'",s[s.index('const WHO'):]):
        for t in mood[m[2]]: add(m[1],t,'react')
    for b in re.finditer(r't: `([^`]*)`',s[s.index('export const DEEDS'):]):
        for l in b[1].strip().split('\n'): w,t=l.split(': ',1);add(w,t,'deeds')
    add('operator',re.search(r"'operator: ((?:[^'\\\n]|\\.)+)'",open(R+'/js/side.js').read())[1].replace("\\'","'"),'codes')
    # street lines: [text, sexes, kind, conversation, turn]
    s=open(R+'/js/talk.js').read();n={};conv=0;turn=0;end=0;cats=[(m.start(),m[1]) for m in re.finditer(r"(?m)^  (\w+): \[",s)]+[(s.index('export const CHATS'),'chat')]
    for m in re.finditer(r"\['((?:[^'\\]|\\.)*[а-яёА-ЯЁ](?:[^'\\]|\\.)*)', '(?:[^'\\]|\\.)*'(?:, '([^']*)')?\]",s):
        t=m[1].replace("\\'","'");x=m[2] or '';g='m' if 'M' in x else 'f' if 'F' in x else 'mf';c=[k for a,k in cats if a<m.start()][-1]
        if ']' in s[end:m.start()] or '[' in s[end:m.start()]: conv+=1;turn=0
        else: turn+=1
        end=m.end();o=n.get(t);n[t]=(''.join(q for q in 'mf' if q in (o[0] if o else '')+g),c,conv,turn) if not o else (''.join(q for q in 'mf' if q in o[0]+g),*o[1:])
    b=s[s.index('export const SEX'):];sx=dict(re.findall(r"'([^']+)': '([MF.]{2})'",b[:b.index('};')]));first={v[2]:t for t,v in n.items() if v[3]==0}
    for t,(g,c,cv,k) in list(n.items()):
        q=sx.get(first.get(cv),'..')[k%2]
        if c=='chat' and q!='.': n[t]=(q.lower(),c,cv,k)
    st=[[t,*v] for t,v in n.items()]
    json.dump(dict(story=L,street=st),open(W+'/lines.json','w'),ensure_ascii=False,indent=0);print(len(L),'story',len(st),'street')
def pack():
    J=json.load(open(W+'/lines.json'));D=R+'/assets/voice';os.makedirs(D,exist_ok=True);P=[];L={};B={};miss=[]
    for f in os.listdir(D): os.remove(D+'/'+f)
    def put(pk,k,f):
        if not os.path.exists(f): miss.append(k);return False
        if pk not in P: P.append(pk);B[pk]=bytearray()
        d=open(f,'rb').read();L[k]=[P.index(pk),len(B[pk]),len(d)];B[pk]+=d;return True
    for l in J['story']: put(l['p'],l['k'],f"{W}/en/{l['k']}.ogg")
    S={};q=json.load(open(W+'/best_ru.json')) if os.path.exists(W+'/best_ru.json') else {}  # how well a listener understood each recording: a garbled one goes when its twin is clear
    ok=lambda k,t,s: q.get(k,1)>=.6 or q[k]>=max(q.get(key(s+i,t),0) for i in'01') and q[k]>=.35
    for t,g,*_ in J['street']: S[t]=[['s'+k for k in(key(s+i,t) for i in'01') if s in g and ok(k,t,s) and put('street','s'+k,f'{W}/ru/{k}.ogg')] for s in'mf']
    for p in P: open(f'{D}/{p}.bin','wb').write(B[p])
    json.dump(dict(p=P,l=L,s=S),open(D+'/index.json','w'),ensure_ascii=False,separators=(',',':'));print(len(P),'packs',sum(map(len,B.values()))//1024,'KB','missing',len(miss))
def join(lim=720000):  # small packs that follow each other in the story go into one file: a browser host may allow only so many files
    D=R+'/assets/voice/';ix=json.load(open(D+'index.json'));assert 'f' not in ix;own={'street','rides','react'};F={};off={};cur=None;n=0
    for i,p in enumerate(ix['p']):
        b=open(f'{D}{p}.bin','rb').read()
        if p in own or len(b)>lim*.6: continue
        if cur is None or len(cur[1])+len(b)>lim:
            if cur: open(f'{D}{cur[0]}.bin','wb').write(cur[1])
            n+=1;cur=(f'v{n:02}',bytearray())
        F[p]=cur[0];off[i]=len(cur[1]);cur[1].extend(b)
    if cur: open(f'{D}{cur[0]}.bin','wb').write(cur[1])
    for v in ix['l'].values():
        if v[0] in off: v[1]+=off[v[0]]
    for p in F: os.remove(f'{D}{p}.bin')
    ix['f']=F;json.dump(ix,open(D+'index.json','w'),ensure_ascii=False,separators=(',',':'));print(len(F),'packs in',n,'files,',len(os.listdir(D)),'files in all')
{'lines':lines,'pack':pack,'join':join}[sys.argv[1]]()
