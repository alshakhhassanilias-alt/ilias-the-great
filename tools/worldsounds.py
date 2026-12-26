# Recorded sounds of the city (crashes, doors, horns, engines, steps, animals, weather), cut and packed into one file: assets/world.ogg,
# with where each sound sits in js/worldsnd.js ([start, length], and a 1 when it is a loop). Every source is a field recording from FSD50K
# (Freesound); the numbers are the Freesound ids. All are CC0 except the tyre squeal (71738, 71739), which is CC BY: see licenses/SOUNDS.md.
# Run from the folder that holds the recordings as <id>.wav:  python3 -I tools/worldsounds.py
import subprocess,json,os,numpy as np
SR=44100;OUT='/home/user/ilias-the-great/';C={}
def rd(i):
    if i not in C: C[i]=np.frombuffer(subprocess.run(['ffmpeg','-v','error','-i',f'{i}.wav','-ac','1','-ar',str(SR),'-f','f32le','-'],capture_output=True).stdout,np.float32).copy()
    return C[i]
def band(x,lo,hi):
    N=1<<int(np.ceil(np.log2(max(2,len(x)))));X=np.fft.rfft(x,N);f=np.fft.rfftfreq(N,1/SR);k=np.ones_like(f)
    if lo: k*=1/np.sqrt(1+(lo/np.maximum(f,1))**6)
    if hi: k*=1/np.sqrt(1+(f/hi)**6)
    return np.fft.irfft(X*k,N)[:len(x)].astype(np.float32)
def cut(i,t,d,g=.8,fade=.25,drive=1.2,find=.12,lo=45,hi=0):
    x=rd(i);a=int(t*SR)
    if find:
        s=np.abs(x[max(0,a-int(find*SR)):a+int(find*SR)]);
        if len(s): a=max(0,a-int(find*SR))+int(np.argmax(s>.18*s.max()))
    a=max(0,a-int(.004*SR));y=x[a:a+int(d*SR)].copy();y=band(np.concatenate([y,np.zeros(int(.05*SR),np.float32)]),lo,hi)[:len(y)]
    n=min(len(y),int(fade*SR));y[-n:]*=np.linspace(1,0,n)**1.6;k=int(.002*SR);y[:k]*=np.linspace(0,1,k)
    y/=np.abs(y).max()+1e-9;y=np.tanh(y*drive);return y/np.abs(y).max()*g
def peak(i,t0,t1): x=np.abs(rd(i)[int(t0*SR):int(t1*SR)]);return t0+int(np.argmax(x))/SR
def lift(x):  # small speakers cannot play an engine's 30-70 Hz: bring its overtones up
    N=1<<int(np.ceil(np.log2(len(x))));X=np.fft.rfft(x,N);f=np.fft.rfftfreq(N,1/SR);return np.fft.irfft(X*np.clip(np.maximum(f,1)/60,1,14)**.8,N)[:len(x)].astype(np.float32)
def loop(i,t,d,g=.25,xf=.35,lo=30,hi=0,drive=0,even=0,up=0):   # g = loudness (rms)
    x=band(rd(i),lo,hi);x=lift(x) if up else x;a=int(t*SR);n=int(d*SR);k=int(xf*SR);y=x[a:a+n+k].copy()
    if even:  # level out slow swells, so that the loop does not pump
        w=int(even*SR);e=np.sqrt(np.convolve(y**2,np.ones(w)/w,'same'))+1e-5;y=y/e
    n=len(y)-k;w=np.sin(np.linspace(0,np.pi/2,k));z=y[:n].copy();z[:k]=y[:k]*w+y[n:n+k]*w[::-1]
    z*=g/np.sqrt((z**2).mean());m=np.abs(z).max()
    if drive or m>.95: z=np.tanh(z*(1+drive))/(1+drive)
    return z.astype(np.float32)
S={
 'crash':[cut(346299,2.55,2.6,.95,.9,2),cut(346300,3.62,2.2,.95,.9,2),cut(426021,peak(426021,.8,2.6)-.03,1.7,.95,.7,1.8),cut(131385,peak(131385,8,18)-.03,1.9,.95,.8,1.8)],
 'bump':[cut(54850,t,.45,.85,.3,1.8) for t in (.18,1.48,2.92,4.34)]+[cut(414848,0,.6,.8,.4,1.4)],
 'pane':[cut(371091,0,.75,.7),cut(371092,.06,.7,.7),cut(371093,.12,.85,.7),cut(233605,.44,.5,.7),cut(174747,.6,1.2,.7,.6)],
 'dopen':[cut(170575,.7,.62,.6,.2),cut(242815,.74,.66,.6,.2),cut(404300,.12,.55,.6,.2)],
 'dclose':[cut(335092,.48,.62,.85),cut(170575,2.04,.55,.85),cut(242815,3.6,.8,.85),cut(387983,2.48,.75,.85),cut(387981,2.24,.42,.85)],
 'start':[cut(401558,.24,2.2,.7,.5,1,0,30),cut(362942,4.9,2.6,.6,.8,1,0,30)],'startd':[cut(379382,1.0,2.4,.7,.6,1,0,30)],
 'horn':[cut(125520,.2,1.0,.7,.06),cut(125520,4.58,1.0,.7,.06),cut(182474,.8,.9,.7,.06),cut(379034,1.3,.95,.7,.06),cut(178402,.12,.9,.7,.06),cut(66585,.04,.85,.7,.05),cut(371833,0,1.1,.7,.06),cut(175855,.18,1.0,.7,.06)],
 'hornl':[loop(182474,1.0,1.6,.3,.2)],
 'toot':[cut(254678,.4,.42,.7,.05),cut(431841,.44,.3,.7,.05),cut(322130,1.16,.44,.7,.05),cut(431841,1.94,.48,.7,.05)],
 'hornbig':[cut(346108,.5,1.3,.8,.12,1.4),cut(68999,.28,1.2,.8,.12,1.2)],
 'punch':[cut(348243,0,.22,.9,.12,1.8),cut(348244,0,.2,.9,.12,1.8),cut(209393,.22,.24,.9,.12,1.6),cut(209627,.2,.26,.9,.14,1.6),cut(210897,.3,.2,.9,.12,1.6)],
 'heavy':[cut(187136,.36,.5,.95,.3,1.8),cut(209392,.18,.3,.9,.15,1.6),cut(209490,.26,.24,.9,.12,1.6)],
 'slap':[cut(166972,.02,.24,.7,.15),cut(166973,.02,.2,.7,.12),cut(166971,.02,.35,.7,.2)],
 'fall':[cut(346692,.48,.4,.9,.2,1.8),cut(346693,.8,.35,.9,.2,1.8),cut(346694,.48,.42,.9,.2,1.8),cut(346695,.62,.3,.9,.15,1.8),cut(345440,.02,.34,.9,.2,1.6)],
 'step':[cut(166509,0,.28,.5,.15,1,.02,70),cut(422756,.04,.14,.5,.06,1,.03),cut(422756,.52,.12,.5,.05,1,.03),cut(422762,.04,.12,.5,.05,1,.03),cut(431902,1.14,.14,.5,.08,1,.05,90),cut(431902,1.7,.14,.5,.08,1,.05,90),cut(431902,2.22,.16,.5,.08,1,.05,90)],
 'snow':[cut(262699,.04,.34,.5,.15,1,.03),cut(262699,1.06,.3,.5,.12,1,.03),cut(382275,1.78,.34,.5,.12,1,.05),cut(382275,2.4,.36,.5,.12,1,.05),cut(382275,3.64,.4,.5,.12,1,.05),cut(231852,.44,.44,.5,.15,1,.03)],
 'icestep':[cut(405634,0,.28,.5,.12,1,.02),cut(405633,.02,.26,.5,.12,1,.02),cut(405632,.1,.28,.5,.12,1,.03)],
 'ice':[cut(177214,.6,1.4,.9,.6),cut(262635,.5,.35,.8,.2),cut(263905,0,1.08,.95,.4),cut(263920,.18,1.4,.95,.5),cut(263925,.68,2.6,.95,1)],
 'splash':[cut(398032,.04,1.2,.8,.5),cut(143257,.06,.9,.8,.4),cut(250317,.12,1.8,.8,.8)],
 'flap':[cut(207387,.32,1.3,.6,.5),cut(330965,.3,1.1,.6,.4),cut(330966,.28,.9,.6,.3),cut(330963,.64,1.6,.6,.6)],
 'coo':[cut(319512,1.98,.95,.5,.2),cut(319512,3.5,1.1,.5,.2),cut(319512,4.94,1.0,.5,.2)],
 'caw':[cut(54973,0,.42,.6,.1),cut(361470,.08,.32,.6,.08),cut(418181,.7,1.4,.6,.2),cut(387543,.14,1.7,.6,.2)],
 'meow':[cut(372900,0,.6,.5,.1),cut(262312,.02,.52,.5,.08),cut(138044,.08,.92,.5,.15),cut(110011,.18,1.05,.5,.15),cut(338273,.1,.68,.5,.1),cut(66510,.1,1.1,.5,.2)],
 'purr':[loop(126150,8.2,3,.12)],
 'bark':[cut(118961,.18,.5,.8,.12),cut(118963,.04,.34,.8,.1),cut(420447,0,.34,.8,.1),cut(420448,.02,.38,.8,.1),cut(332176,.14,1.25,.8,.2),cut(277058,0,.2,.8,.06),cut(118964,.16,.9,.8,.15)],
 'growl':[cut(157890,.22,1.28,.6,.3),cut(337167,3.08,2.2,.6,.4)],'whine':[cut(208031,3.16,.3,.5,.1),cut(208031,.68,.42,.5,.1)],'howl':[cut(398430,1.0,4.2,.6,1)],
 'thunder':[cut(332543,3.0,6,.95,3,1.6,.3,25),cut(319934,3.06,6,.95,3,1.6,.3,25)],
 'knock':[cut(256513,1.82,1.2,.8,.15),cut(342551,0,1.3,.8,.15)],
 'buzz':[cut(256210,0,.92,.6,.05,1,0),cut(256210,1.14,1.2,.6,.05,1,0)],
 'chain':[cut(147589,.22,.34,.6,.15),cut(147589,.94,.34,.6,.15),cut(386172,0,.5,.6,.15)],'drag':[loop(340521,2.9,3.4,.2)],
 'tbell':[cut(110378,4.0,1.4,.6,.3)],'cbell':[cut(219047,.1,3.4,.8,1.4)],
 'cheer':[cut(433721,.08,.95,.7,.2),cut(102106,.34,3.4,.7,.8)],'crowd':[loop(397434,1.2,6,.2)],
 'fw':[cut(325663,1.7,1.4,.9,.5,1.6),cut(325664,1.6,.9,.9,.4,1.6),cut(83968,.24,1.6,.9,.6,1.4),cut(336008,1.16,.9,.9,.4,1.4),cut(335983,.2,3.2,.9,.9,1.4)],
 'cannon':[cut(186929,0,2.2,.97,1,2.4,.05,28),cut(186949,0,3,.97,1.4,2.4,.05,28),cut(186952,0,1.6,.97,.8,2.4,.05,28)],
 'cam':[cut(119903,.6,.2,.6,.06),cut(398412,0,.3,.6,.08)],
 'swish':[cut(388281,.04,.26,.5,.08),cut(395368,.04,.16,.5,.06),cut(394877,.1,.2,.5,.08)],
 'cash':[cut(209578,.08,1.5,.5,.3)],'keys':[cut(402298,.3,.9,.4,.2)],'clink':[cut(404477,.12,.5,.5,.2),cut(233715,1.6,.6,.5,.2)],'cork':[cut(434143,2.08,.5,.6,.2)],
 'steam':[cut(405753,.84,3.2,.7,1.4)],'alarm':[cut(185474,.1,5,.5,.4)],'beep':[cut(396137,5.8,.3,.4,.05)],'wiper':[cut(50903,.6,1.6,.35,.2)],
 'idle':[loop(401552,.05,2.6,.22,up=1)],'mid':[loop(401555,.05,2.3,.22,up=1)],'high':[loop(401551,.05,1.55,.22,.3,up=1)],
 'v8':[loop(113216,2,4,.22,up=1)],'diesel':[loop(379383,1,4,.22)],'tankeng':[loop(187676,.1,5,.24)],
 'skid':[loop(71738,peak(71738,3,11)-.8,1.8,.24,.4,300,0,0,.25)],
 'siren':[loop(223824,1,10.4,.2,.05)],'heli':[loop(184412,.1,5.4,.24)],
 'rain':[loop(320520,.1,5.2,.2,.6)],'rainin':[loop(369492,6,7,.16,1,0,0,0,.4)],'wind':[loop(113173,.5,9,.16,1.2,0,0,0,.8)],
 'city':[loop(394913,1,14,.16,2,0,0,0,1)],'wetcity':[loop(396489,.5,9,.16,1.5,0,0,0,1)],'train':[loop(363737,8,8,.18,1.5,0,0,0,1)],
}
if __name__=='__main__':
    o=[];T={};p=0;G=int(.05*SR)
    for k,L in S.items():
        T[k]=[]
        for x in L:
            lp=k in('hornl','purr','drag','crowd','idle','mid','high','v8','diesel','tankeng','skid','siren','heli','rain','rainin','wind','city','wetcity','train')
            pre=x[-G:] if lp else np.zeros(G,np.float32);post=x[:G] if lp else np.zeros(0,np.float32);p+=len(pre);T[k].append([round(p/SR,4),round(len(x)/SR,4)]+([1] if lp else []));o+=[pre,x,post];p+=len(x)+len(post)
    b=np.concatenate(o).astype('<f4').tobytes()
    subprocess.run(['ffmpeg','-v','error','-y','-f','f32le','-ac','1','-ar',str(SR),'-i','-','-c:a','libvorbis','-q:a','1',OUT+'assets/world.ogg'],input=b,check=True)
    open(OUT+'js/worldsnd.js','w').write('// where each recorded sound sits in assets/world.ogg: [start, length, loop] in seconds (made by tools/worldsounds.py)\nexport const WORLD = '+json.dumps(T,separators=(',',':'))+';\n')
    print(round(p/SR),'s',os.path.getsize(OUT+'assets/world.ogg')//1024,'KB',sum(map(len,S.values())),'sounds')
    for k in('idle','mid','high','v8','diesel','tankeng'):  # the pitch of each engine loop
        x=S[k][0];x=band(x,20,400);n=len(x);F=np.fft.rfft(x*np.hanning(n),4*n);a=np.fft.irfft(np.abs(F)**2);i0=int(SR/220);i1=int(SR/14);a=a/a[0];j=i0+int(np.argmax(a[i0:i1]));print(k,round(SR/j,1),'Hz',round(float(a[j]),2),end='  ')
