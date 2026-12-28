# Bullets passing by and glancing off, from two recordings (CC0): python bullets.py FLYBY RICOCHETS OUT.ogg
import subprocess,sys,numpy as np
R=44100
def rd(f): return np.frombuffer(subprocess.run(['ffmpeg','-loglevel','error','-i',f,'-ar',str(R),'-ac','1','-f','f32le','-'],capture_output=True,check=True).stdout,np.float32).copy()
def cut(x,a,b,out=.04):
    y=x[int(a*R):int(b*R)].copy();n=int(.002*R);y[:n]*=np.linspace(0,1,n);m=int(out*R);y[-m:]*=np.linspace(1,0,m)**2;return y/np.abs(y).max()*.8
a,b=rd(sys.argv[1]),rd(sys.argv[2]);P=[('by',cut(a,0,.115,.02))]+[('ric',cut(b,*q,.12)) for q in((.07,.62),(1.18,1.8),(2.06,2.62),(2.65,3.3))]
o=[];t=0;T={}
for k,y in P: T.setdefault(k,[]).append([round(t,3),round(len(y)/R,3)]);o+=[y,np.zeros(int(.1*R),np.float32)];t+=len(y)/R+.1
subprocess.run(['ffmpeg','-y','-loglevel','error','-f','f32le','-ar',str(R),'-ac','1','-i','-','-c:a','libvorbis','-q:a','5',sys.argv[3]],input=np.concatenate(o).tobytes(),check=True);print(T)
