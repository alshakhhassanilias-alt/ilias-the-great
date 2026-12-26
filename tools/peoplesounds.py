# Real people without words (hurt, falling, frightened, out of breath, laughing, coughing, sneezing, sighing, crying), cut and packed into
# assets/people.ogg, with where each sits in js/peoplesnd.js: men under 'x', women under 'xF'. Sources, all CC0: FSD50K / Freesound (numbers)
# and OpenGameArt (thebardofblasphemy, AuraVoice, WuxiaScrub, EmoPreben, HaelDB, exewin): see licenses/SOUNDS.md.
# Run from the folder that holds fsd/w/<id>.wav and oga/...:  python3 -I tools/peoplesounds.py
import subprocess,json,os,numpy as np
SR=32000;OUT='/home/user/ilias-the-great/';C={}
Y='oga/x_yelling_sounds/yelling sounds/';G='oga/death_pain_grunts.wav';F='oga/female_hurt_grunts_groans_1.ogg';P='oga/x_painsounds/Painsounds v2 - Track '
def rd(f):
    f=f'fsd/w/{f}.wav' if isinstance(f,int) else f
    if f not in C: C[f]=np.frombuffer(subprocess.run(['ffmpeg','-v','error','-i',f,'-ac','1','-ar',str(SR),'-af','highpass=f=70','-f','f32le','-'],capture_output=True,check=True).stdout,np.float32)
    return C[f]
def c(f,t,d,g=.8,fade=.12):
    x=rd(f)[int(max(0,t-.01)*SR):int((t+d+.04)*SR)].copy();n=min(len(x),int(fade*SR));x[-n:]*=np.linspace(1,0,n);k=int(.004*SR);x[:k]*=np.linspace(0,1,k)
    w=int(.05*SR);r=np.sqrt(np.convolve(x**2,np.ones(w)/w,'same').max());x=np.tanh(x/r*.42)  # one loudness for all, soft peaks
    return x/max(1e-6,np.abs(x).max())*g
S={
 'pain':[c(G,6.96,.4),c(G,8.38,.68),c(G,29.86,.4),c(G,38.84,.56),c(G,40.42,.58),c(P+'1 - Arrrch.ogg',.06,.44),c(P+'4 - Arrggh .ogg',.12,.45),c(P+'5 - Urggh.ogg',0,.55),c(Y+'1yell1.wav',.32,.3),c(Y+'1yell15.wav',.3,.3),c(Y+'1yell9.wav',.26,.24),c(Y+'3yell3.wav',.26,.32),c(Y+'3yell4.wav',.26,.38),c('oga/hurt_01_0.mp3',.02,.22),c('oga/hurt_03.mp3',.02,.15),c('oga/hurt_05.mp3',0,.34)],
 'painF':[c(F,.35,.78),c(F,2.11,.58),c(F,3.73,.4),c(F,7.34,.74),c(F,11.7,.8),c(318078,0,.95)],
 'die':[c(G,.52,1.26),c(G,14.48,1.58),c(G,20.44,1.26),c(G,23.9,1.74),c(G,33.74,1),c(G,47.42,1.4),c(345450,0,1.55),c(P+'2 - Hurgh.ogg',0,.56),c(P+'6 - hyyrdhh.ogg',.16,.64),c('oga/x_exewinDeathSoundsPack/exewinDeathSoundsPack/6.ogg',.04,1.06)],
 'dieF':[c(F,4.93,1.15),c(F,9.33,.94)],
 'scream':[c(203594,.02,.9),c(243376,.3,2),c(166157,.6,2.2),c(220818,0,.82),c(416537,.02,1),c(416538,.02,.5),c(416545,0,.93),c(Y+'yell1.wav',1.48,1.14),c(Y+'yell4.wav',.48,1),c(Y+'3yell1.wav',.38,1.4)],
 'screamF':[c(219693,.06,1.85),c(219666,0,2.05),c(220646,0,1.32),c(220822,0,.72),c(82418,.2,1.5),c('oga/female_scream_1.ogg',.46,.89),c('oga/screams_0.ogg',.08,1.22),c('oga/screams_0.ogg',3.44,1.3)],
 'gasp':[c(344407,.1,.45,.5),c(344415,.08,.55,.5),c(344416,.16,.52,.5),c(344417,.04,.47,.5),c(271245,0,.55,.5),c(401333,.22,.68,.5)],
 'gaspF':[c(180005,.26,.76,.5),c(414213,.44,.5,.5),c(204606,.38,.6,.5),c(360469,.12,.8,.5)],
 'laugh':[c(154504,0,1.28,.6),c(154507,.02,2,.6),c(154508,0,1.88,.6),c(154510,0,1.35,.6),c(154580,.08,1.45,.6),c(166141,.14,.9,.6),c(241160,.2,.82,.6),c(267159,0,2.8,.6)],
 'laughF':[c(235097,.02,.9,.6),c(235099,.02,1.65,.6),c(235100,0,1.05,.6),c(235101,0,2.25,.6),c(235102,0,1.2,.6),c(235104,.02,1.48,.6),c(241481,.06,1.05,.6),c(433921,.26,1.8,.6)],
 'cough':[c(272029,0,.82,.55),c(337678,.06,1.05,.55),c(348364,2.26,1.1,.55)],'coughF':[c(240373,.1,.88,.55),c(343880,0,.72,.55),c(219768,.6,1.3,.5)],
 'sneeze':[c(156843,.3,.48,.6),c(254884,.88,1.1,.6),c(130977,.16,.9,.6)],'sneezeF':[c(380807,.12,1.6,.6)],
 'sigh':[c(154453,0,1.05,.4),c(154456,0,1.02,.4),c(275055,.04,.82,.4),c(318087,.02,1.15,.4)],'sighF':[c(242625,.02,1.33,.4),c(242690,.04,1.2,.4),c(403936,.26,.84,.4),c(403937,.02,.84,.4)],
 'cryF':[c(364481,.02,2.1,.55),c(257711,1,2.4,.55)],
 'hit':[c(Y+'3grunt1.wav',.54,.34),c(Y+'3grunt3.wav',0,.44),c(Y+'3grunt4.wav',.28,.2),c(Y+'3grunt5.wav',.16,.34),c(Y+'3yell3.wav',.26,.32)],
}
if __name__=='__main__':
    o=[];T={};p=0;g=int(.04*SR)
    for k,L in S.items():
        T[k]=[]
        for x in L: T[k].append([round(p/SR,4),round(len(x)/SR,3)]);o+=[x.astype(np.float32),np.zeros(g,np.float32)];p+=len(x)+g
    subprocess.run(['ffmpeg','-v','error','-y','-f','f32le','-ac','1','-ar',str(SR),'-i','-','-c:a','libvorbis','-q:a','3',OUT+'assets/people.ogg'],input=np.concatenate(o).astype('<f4').tobytes(),check=True)
    open(OUT+'js/peoplesnd.js','w').write("// where each recorded human sound sits in assets/people.ogg: [start, length] in seconds; F = a woman (made by tools/peoplesounds.py)\nexport const PEOPLE = "+json.dumps(T,separators=(',',':'))+';\n')
    print(round(p/SR),'s',os.path.getsize(OUT+'assets/people.ogg')//1024,'KB',sum(map(len,S.values())))
