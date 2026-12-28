import osmium,pickle,collections,time,sys
from osmium.geom import WKBFactory
import shapely.wkb,shapely
from shapely.geometry import box
B=(37.560,55.722,37.672,55.782)
bb=box(*B)
wkb=WKBFactory()
nodes=[];ways=[];areas=[]
KN={'highway','natural','amenity','shop','railway','historic','tourism','barrier','entrance','emergency','man_made','public_transport','advertising','office','craft','name','artwork_type','crossing','leisure','addr:housenumber'}
t=time.time()
class H(osmium.SimpleHandler):
    def node(s,n):
        if n.location.valid() and B[0]<n.location.lon<B[2] and B[1]<n.location.lat<B[3] and len(n.tags):
            nodes.append((n.id,n.location.lon,n.location.lat,dict(n.tags)))
    def way(s,w):
        if len(w.tags)==0: return
        tg=w.tags
        if not any(k in tg for k in('highway','railway','barrier','waterway','natural','man_made','bridge')): return
        try: c=[(n.lon,n.lat) for n in w.nodes]
        except osmium.InvalidLocationError: return
        if len(c)<2 or not any(B[0]<x<B[2] and B[1]<y<B[3] for x,y in c): return
        ways.append((w.id,[n.ref for n in w.nodes],c,dict(tg)))
    def area(s,a):
        tg=a.tags
        if not any(k in tg for k in('building','building:part','natural','leisure','landuse','highway','man_made','amenity','place','waterway','water','area:highway','historic','tourism')): return
        try: g=shapely.wkb.loads(wkb.create_multipolygon(a),hex=True)
        except Exception: return
        if not g.intersects(bb): return
        areas.append((a.orig_id(),a.from_way(),g,dict(tg)))
H().apply_file('osm/Moscow.osm.pbf',locations=True)
pickle.dump((nodes,ways,areas),open('osm/raw.pkl','wb'))
print(time.time()-t,len(nodes),len(ways),len(areas))
c=collections.Counter()
for _,_,g,t in areas:
    for k in('building','building:part','natural','leisure','landuse','man_made','highway','area:highway'):
        if k in t: c[k+'='+t[k]]+=1
print(c.most_common(70))
c=collections.Counter()
for _,_,_,t in ways:
    for k in('highway','railway','barrier','man_made','natural'):
        if k in t: c[k+'='+t[k]]+=1
print(c.most_common(60))
c=collections.Counter()
for *_,t in nodes:
    for k in('highway','natural','amenity','shop','railway','historic','tourism','barrier','man_made','leisure','advertising'):
        if k in t: c[k+'='+t[k]]+=1
print(c.most_common(110))
