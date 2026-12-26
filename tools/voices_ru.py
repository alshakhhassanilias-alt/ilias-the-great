# voices_ru.py PART PARTS [LIMIT]  Russian street lines: every line by two men and two women out of 14 + 7 real voices
import sys,time,torch
sys.path.insert(0,__import__('os').path.dirname(__import__('os').path.abspath(__file__)))
from voices_base import *
from voices_base import a,b
CS=json.load(open(os.path.dirname(os.path.abspath(__file__))+'/voices_cast.json'))['street']
from chatterbox.mtl_tts import ChatterboxMultilingualTTS as MT,punc_norm
from chatterbox.tts_turbo import S3GEN_SIL
from chatterbox.models.t3.modules.cond_enc import T3Cond
from transformers import StaticCache
os.makedirs(W+'/ru',exist_ok=True);torch.manual_seed(0)
_l=torch.nn.Module.load_state_dict
def _ls(self,sd,strict=True,**k):
    r=_l(self,sd,strict=False,**k);bad_=[x for x in list(r.missing_keys)+list(r.unexpected_keys) if not x.endswith(('_mel_filters','window'))]
    if bad_: raise RuntimeError(str(bad_[:5]))
    return r
torch.nn.Module.load_state_dict=_ls
mt=MT.from_local(D+'/dl/chatterbox-mtl','cpu');t3=mt.t3;dt=torch.bfloat16;t3.to(dt)
m=T.from_local(D+'/dl/chatterbox-turbo','cpu');T.DEC_COND_LEN=5*24000;f=m.s3gen.flow_inference;m.t3=None
def f2(*a,**k):
    with torch.autocast('cpu',dt): r=f(*a,**k)
    return (r[0].float(),r[1]) if isinstance(r,tuple) else r.float()
m.s3gen.flow_inference=f2
def key(who,t):
    h=2166136261
    for c in who+'|'+t: h=((h^ord(c))*16777619)&0xffffffff
    s='';d='0123456789abcdefghijklmnopqrstuvwxyz'
    while h: s=d[h%36]+s;h//=36
    return s or '0'
EX={'flee':.8,'cower':.8,'hit':.75,'fight':.75,'near':.75,'jack':.75,'crash':.7,'bump2':.65,'driver':.65,'help':.75,'wreck':.75,'heard':.6,'body':.65,'armed':.6,'known':.65,'cop':.6}
MEN,WOM=CS['m'],CS['f'];mix=lambda n:(n*2654435761)&0xffffffff
def voices(l):
    t,g,c,cv,k=l;o=[]
    for s,P in(('m',MEN),('f',WOM)):
        if s not in g: continue
        n=len(P);h=mix(cv*2+(k%2) if c=='chat' else int(key('v',t),36))%n;q=(h+n//2)%n
        o+=[(s+'0',P[h]),(s+'1',P[q])]
    return o
V={}
for l in J['street']:
    for s,r in voices(l): V.setdefault(r,[]).append((key(s,l[0]),l[0],EX.get(l[2],.5)))
@torch.inference_mode()
def tokens(cond,items,seeds,cfg=float(os.environ.get('CFG','.4')),temp=.8,maxlen=330):
    hp=t3.hp;E=[]
    for _,t,ex in items:
        i=mt.tokenizer.text_to_tokens(punc_norm(t),language_id='ru');i=F.pad(F.pad(i,(1,0),value=hp.start_text_token),(0,1),value=hp.stop_text_token).long()
        c=T3Cond(speaker_emb=cond.speaker_emb.to(dt),cond_prompt_speech_tokens=cond.cond_prompt_speech_tokens,emotion_adv=ex*torch.ones(1,1,1,dtype=dt))
        e,_=t3.prepare_input_embeds(t3_cond=c,text_tokens=torch.cat([i,i]),speech_tokens=hp.start_speech_token*torch.ones(2,1,dtype=torch.long),cfg_weight=cfg)
        b=t3.speech_emb(torch.tensor([[hp.start_speech_token]]))+t3.speech_pos_emb.get_fixed_embedding(0);E.append(torch.cat([e,torch.cat([b,b])],1))
    B=len(E);n=max(e.shape[1] for e in E);X=torch.zeros(2*B,n,E[0].shape[2],dtype=dt);M=torch.zeros(2*B,n+maxlen+2,dtype=torch.long)
    for i,e in enumerate(E):
        for q in(0,1): X[i+q*B,n-e.shape[1]:]=e[q];M[i+q*B,n-e.shape[1]:]=1
    pos=(M.cumsum(1)-1).clamp(min=0);ca=StaticCache(config=t3.tfmr.config,max_cache_len=n+maxlen+2);G=[torch.Generator().manual_seed(s) for s in seeds];stop=hp.stop_speech_token
    out=torch.full((B,maxlen+1),stop,dtype=torch.long);done=torch.zeros(B,dtype=torch.bool);hist=torch.full((B,1),hp.start_speech_token)
    o=t3.tfmr(inputs_embeds=X,attention_mask=M[:,:n],position_ids=pos[:,:n],past_key_values=ca,use_cache=True,cache_position=torch.arange(n))
    for k in range(maxlen):
        L=t3.speech_head(o[0][:,-1:])[:,-1].float();L=L[:B]+cfg*(L[:B]-L[B:]);g=L.gather(1,hist);L=L.scatter(1,hist,torch.where(g<0,g*1.3,g/1.3))/temp
        p=L.softmax(1);p=p.masked_fill(p<.05*p.max(1,keepdim=True)[0],0);nx=torch.stack([torch.multinomial(p[i],1,generator=G[i]) for i in range(B)]);nx[done]=stop;out[:,k]=nx[:,0];done|=nx[:,0]==stop
        if done.all(): break
        hist=out[:,:k+1].clone();e=t3.speech_emb(nx)+t3.speech_pos_emb.get_fixed_embedding(k+1);o=t3.tfmr(inputs_embeds=torch.cat([e,e]),attention_mask=M[:,:n+k+1],position_ids=pos[:,n+k:n+k+1],past_key_values=ca,use_cache=True,cache_position=torch.tensor([n+k]))
    return [out[i][out[i]<6561] for i in range(B)]
import torch.nn.functional as F
if __name__=='__main__':
    lim=int(sys.argv[3]) if len(sys.argv)>3 else 10**9;n=0;au=0;t0=time.time();B=10
    for r in sorted(V,key=lambda r:r)[a::b]:
        ls=[x for x in V[r] if not os.path.exists(f'{W}/ru/{x[0]}.ogg') or x[0] in bad];ls.sort(key=lambda x:len(x[1]))
        if not ls: continue
        p=ref(r);mt.prepare_conditionals(p)
        import librosa;w,_=librosa.load(p,sr=24000);gen=m.s3gen.embed_ref(w[:T.DEC_COND_LEN],24000,device='cpu')
        for i in range(0,len(ls),B):
            todo=ls[i:i+B]
            for k in range(4):
                R=tokens(mt.conds.t3,todo,[(int(x[0],36)+k*7919+len(bad)*31)%2**31 for x in todo],temp=.8 if k==0 else .65);again=[]
                for x,s in zip(todo,R):
                    want=max(.5,len(x[1])/14);d=len(s)/25
                    if not(.45*want<d<1.9*want+.8) and k<3: again.append(x);continue
                    v,_=m.s3gen.inference(speech_tokens=torch.cat([s,torch.tensor([S3GEN_SIL]*3)]),ref_dict=gen,n_cfm_timesteps=2);ogg(v.squeeze(0).detach().numpy(),m.sr,f'{W}/ru/{x[0]}.ogg','24k');n+=1;au+=d
                todo=again
                if not todo: break
            print(a,n,r,round(au),'s audio in',round(time.time()-t0),flush=True)
            if n>=lim: sys.exit()
    print('DONE',a,n)
