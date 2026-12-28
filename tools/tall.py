import osmium,pickle,shapely.wkb,sys;sys.path.insert(0,'tools')
from osmium.geom import WKBFactory
wkb=WKBFactory();o=[]
def f(s):
    try:return float(s.replace('m','').replace(',','.').strip())
    except: return 0
class H(osmium.SimpleHandler):
    def area(s,a):
        t=a.tags
        if 'building' in t or 'building:part' in t or t.get('man_made') in('tower','chimney'):
            h=f(t.get('height','0'))or f(t.get('building:levels','0'))*3.1
            if h<62: return
            try:g=shapely.wkb.loads(wkb.create_multipolygon(a),hex=True)
            except: return
            c=g.centroid
            if abs(c.x-37.619)<.2 and abs(c.y-55.751)<.11: o.append((a.orig_id(),a.from_way(),g,dict(t)))
H().apply_file('osm/Moscow.osm.pbf',locations=True)
print(len(o));pickle.dump(o,open('osm/tall.pkl','wb'))
