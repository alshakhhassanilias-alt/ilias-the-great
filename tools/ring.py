import pickle,sys;sys.path.insert(0,'tools')
from proj import *
from shapely.geometry import *
from shapely.ops import unary_union,transform
n,w,a=pickle.load(open('osm/raw.pkl','rb'))
K=['Садовая-','Смоленский бульвар','Смоленская-Сенная','Зубовский бульвар','Зубовская площадь','Крымский Вал','Крымский мост','Житная','Валовая','Зацепский Вал','Краснохолмск','Народная улица','Таганская площадь','Верхняя Радищевская','Земляной Вал','Сухаревская площадь','Большая Садовая','Новинский бульвар','Кудринская площадь','Смоленская площадь','Калужская площадь','Серпуховская площадь','Садовая-Кудринская','Триумфальная']
pts=[];names={}
for i,_,c,t in w:
    nm=t.get('name','')
    if t.get('highway') in('primary','trunk','secondary') and any(k in nm for k in K):
        names[nm]=names.get(nm,0)+1; pts+=[P(*q) for q in c]
print(names)
import math
# angular sort hull (star-shaped)
bins={}
for x,z in pts:
    d=math.hypot(x,z);b=int((math.atan2(z,x)+math.pi)/(2*math.pi)*72)
    if 1200<d<3400: bins.setdefault(b,[]).append((d,x,z))
ring=[sorted(bins[b])[len(bins[b])//2][1:] for b in sorted(bins)]
R=Polygon(ring).buffer(0);print(len(bins),R.area/1e6,R.bounds)
pickle.dump(R,open('osm/ring.pkl','wb'))
