import cv2,sys
f=sys.argv[1];i=cv2.imread(f);h,w=i.shape[:2];W=min(w,int(h*float(sys.argv[2])));x=(w-W)//2;cv2.imwrite(f.replace('in_','rm_'),cv2.resize(i[:,x:x+W],(512,256),interpolation=cv2.INTER_AREA))
import cv2,numpy as np
L="bakery1 bank2 bar1 beauty0 books1 cafe0 cafe5 clothes0 flowers1 food1 gift2 hotel1 pharm1 rest0 shop3 wine1 flat9 flat14 flat33 flat51 flat70 office2 office9 studio3".split()
A=np.zeros((256*6,512*4,3),np.uint8)
for k,n in enumerate(L):
    A[k//4*256:k//4*256+256,k%4*512:k%4*512+512]=cv2.imread(f'v8/rm_{n}.png')
cv2.imwrite('/home/user/ilias-the-great/assets/tex/inside.webp',A,[cv2.IMWRITE_WEBP_QUALITY,84])
