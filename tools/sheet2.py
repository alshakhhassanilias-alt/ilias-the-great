import sys,glob,os
from PIL import Image,ImageDraw
fs=sorted(sys.argv[2:]);n=12;W,H=160,200
im=Image.new('RGB',(n*W,-(-len(fs)//n)*H),'white');d=ImageDraw.Draw(im)
for i,f in enumerate(fs):
    a=Image.open(f).convert('RGB').resize((W,H));x,y=i%n*W,i//n*H;im.paste(a,(x,y));d.text((x+4,y+4),os.path.basename(f)[:-4],fill='red')
im.save(sys.argv[1])
