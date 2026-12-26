# voices_en.py PART PARTS  English story lines, many at a time. Existing recordings are kept, except those listed in $WORK/redo.json
import sys,time,torch
sys.path.insert(0,__import__('os').path.dirname(__import__('os').path.abspath(__file__)))
from voices_base import *
from voices_base import a,b
import torch,torch.nn.functional as F
from transformers import StaticCache
@torch.inference_mode()
def tokens(t3,cond,tok,texts,seeds,temperature=.8,top_p=.95,rep=1.2,maxlen=420,dt=torch.bfloat16):
    ids=[tok(t,return_tensors='pt').input_ids for t in texts];B=len(ids);E=[]
    for i in ids:
        e,_=t3.prepare_input_embeds(t3_cond=cond,text_tokens=i,speech_tokens=t3.hp.start_speech_token*torch.ones_like(i[:,:1]),cfg_weight=0.);E.append(e[0])
    n=max(e.shape[0] for e in E);X=torch.zeros(B,n,E[0].shape[1],dtype=E[0].dtype);M=torch.zeros(B,n+maxlen+2,dtype=torch.long)
    for i,e in enumerate(E): X[i,n-e.shape[0]:]=e;M[i,n-e.shape[0]:]=1
    pos=(M.cumsum(1)-1).clamp(min=0);c=StaticCache(config=t3.tfmr.config,max_cache_len=n+maxlen+2);G=[torch.Generator().manual_seed(s) for s in seeds]
    out=torch.full((B,maxlen+1),t3.hp.stop_speech_token,dtype=torch.long);seen=None;done=torch.zeros(B,dtype=torch.bool);cp=torch.arange(n)
    o=t3.tfmr(inputs_embeds=X,attention_mask=M[:,:n],position_ids=pos[:,:n],past_key_values=c,use_cache=True,cache_position=cp);hist=torch.full((B,1),t3.hp.start_speech_token)
    for k in range(maxlen):
        L=t3.speech_head(o[0][:,-1:])[:,-1].float();g=L.gather(1,hist);g=torch.where(g<0,g*rep,g/rep);L=L.scatter(1,hist,g)
        L=L/temperature;v,ix=L.topk(1000,1);p=v.softmax(1);cut=(p.cumsum(1)-p)>top_p;p=p.masked_fill(cut,0);nx=torch.stack([ix[i,torch.multinomial(p[i],1,generator=G[i])] for i in range(B)])
        nx[done]=t3.hp.stop_speech_token;out[:,k]=nx[:,0];done|=nx[:,0]==t3.hp.stop_speech_token
        if done.all(): break
        hist=out[:,:k+1].clone() if k else nx.clone()
        o=t3.tfmr(inputs_embeds=t3.speech_emb(nx),attention_mask=M[:,:n+k+1],position_ids=pos[:,n+k:n+k+1],past_key_values=c,use_cache=True,cache_position=torch.tensor([n+k]))
    return [out[i][out[i]<6561] for i in range(B)]

from chatterbox.tts_turbo import punc_norm,S3GEN_SIL
m=T.from_local(D+'/dl/chatterbox-turbo','cpu');m.t3.to(torch.bfloat16);T.DEC_COND_LEN=5*24000;f=m.s3gen.flow_inference
def f2(*a,**k):
    with torch.autocast('cpu',torch.bfloat16): r=f(*a,**k)
    return (r[0].float(),r[1]) if isinstance(r,tuple) else r.float()
m.s3gen.flow_inference=f2;B=14;n=0;au=0;t0=time.time()
L=sorted(J['story'],key=lambda l:(l['who'],len(l['t'])));who=sorted({l['who'] for l in L},key=lambda w:-sum(l['who']==w for l in L));jobs=[]
for w in who:
    l=[x for x in L if x['who']==w]
    for i in range(0,len(l),B): jobs.append((w,l[i:i+B]))
load=[0]*b;mine=[]
for j in jobs:
    i=min(range(b),key=lambda i:load[i]);load[i]+=sum(len(l['t'])+25 for l in j[1]);(mine.append(j) if i==a else None)
cur=None
for w,ls in mine:
    ls=[l for l in ls if not os.path.exists(f"{W}/en/{l['k']}.ogg") or l['k'] in bad]
    if not ls: continue
    if w!=cur:
        r=C[w];m.prepare_conditionals(ref(r));cur=w
        for k,v in list(vars(m.conds.t3).items()):
            if torch.is_tensor(v) and v.is_floating_point(): setattr(m.conds.t3,k,v.to(torch.bfloat16))
    todo=ls
    for k in range(3):
        R=tokens(m.t3,m.conds.t3,m.tokenizer,[punc_norm(text(l['t'])) for l in todo],[(int(l['k'],36)+k*7919+len(bad)*31)%2**31 for l in todo],temperature=.8 if k==0 else .65);again=[]
        for l,x in zip(todo,R):
            t=re.sub(r'\[.*?\]','',text(l['t']));want=max(.5,len(t)/15);d=len(x)/25
            if not(.45*want<d<2.0*want+1) and k<2: again.append(l);continue
            if len(x)<4: again.append(l);continue
            v,_=m.s3gen.inference(speech_tokens=torch.cat([x,torch.tensor([S3GEN_SIL]*3)]),ref_dict=m.conds.gen,n_cfm_timesteps=2);ogg(v.squeeze(0).detach().numpy(),m.sr,f"{W}/en/{l['k']}.ogg");n+=1;au+=d
        todo=again
        if not todo: break
    for l in todo: print('LEFT',l['k'],l['who'],l['t'][:80],flush=True)
    print(a,n,w,round(au),'s audio in',round(time.time()-t0),flush=True)
print('DONE',a,n)
