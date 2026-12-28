import math,subprocess,numpy as np,os
from PIL import Image
from concurrent.futures import ThreadPoolExecutor
from scipy import ndimage as nd
import sys;sys.path.insert(0,'tools')
from proj import *
Z=14;n=2**Z
def t(lon,lat): return ((lon+180)/360*n,(1-math.asinh(math.tan(math.radians(lat)))/math.pi)/2*n)
x0,y0=map(int,t(37.53,55.80));x1,y1=map(int,t(37.71,55.70))
J=[(x,y) for x in range(x0,x1+1) for y in range(y0,y1+1)]
def g(j):
    f=f'dem/{j[0]}_{j[1]}.png'
    if not os.path.exists(f): subprocess.run(['curl','-sf','-o',f,f'https://elevation-tiles-prod.s3.amazonaws.com/terrarium/{Z}/{j[0]}/{j[1]}.png'])
with ThreadPoolExecutor(8) as e:list(e.map(g,J))
W=np.zeros(((y1-y0+1)*256,(x1-x0+1)*256),np.float32)
for x,y in J:
    a=np.asarray(Image.open(f'dem/{x}_{y}.png').convert('RGB')).astype(np.float32)
    W[(y-y0)*256:(y-y0+1)*256,(x-x0)*256:(x-x0+1)*256]=a[...,0]*256+a[...,1]+a[...,2]/256-32768
STEP=16;HX,HZ=3600,3600
xs=np.arange(-HX,HX+1,STEP);zs=np.arange(-HZ,HZ+1,STEP)
H=np.zeros((len(zs),len(xs)),np.float32)
for i,z in enumerate(zs):
    for k,x in enumerate(xs):
        lon,lat=inv(x,z);a,b=t(lon,lat);u=(a-x0)*256-.5;v=(b-y0)*256-.5
        H[i,k]=W[min(max(int(v),0),W.shape[0]-1),min(max(int(u),0),W.shape[1]-1)]
print(H.min(),H.max(),H.shape)
G=nd.gaussian_filter(nd.percentile_filter(H,25,size=7),4)
print(G.min(),G.max())
np.save('dem/h.npy',G)
def at(n,lon,lat):
    x,z=P(lon,lat);print(n,round(float(G[int((z+HZ)/STEP),int((x+HX)/STEP)]),1),round(float(H[int((z+HZ)/STEP),int((x+HX)/STEP)]),1),(round(x),round(z)))
for a in [('red sq',37.6205,55.7537),('kremlin',37.6176,55.7510),('river',37.6205,55.7480),('lubyanka',37.6262,55.7598),('tverskaya',37.6050,55.7650),('taganka',37.653,55.7415),('gorky',37.602,55.730),('arbat',37.5925,55.7495),('sukharev',37.632,55.772)]: at(*a)
im=((G-G.min())/(G.max()-G.min())*255).astype(np.uint8);Image.fromarray(im).save('dem/h.png')
