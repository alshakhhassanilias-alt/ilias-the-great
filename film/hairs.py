"""The artist's haircuts out of MakeHuman's hair editor pack (CC0), as plain points: python hairs.py hair.blend out.npz. Run by heads.py when needed."""
import bpy, sys, numpy as np, os
bpy.ops.wm.open_mainfile(filepath=sys.argv[1], use_scripts=False); D={}
dg=bpy.context.evaluated_depsgraph_get()
for n in ('basic_short_hair',):
    o=bpy.data.objects[n]; raw=o.data
    def get(c):
        P=np.zeros(len(c.points)*3,np.float32); c.points.foreach_get('position',P); off=np.array([q.first_point_index for q in c.curves]+[len(c.points)]); return P.reshape(-1,3),off
    P,off=get(raw); e=o.evaluated_get(dg); 
    try: Q,of2=get(e.data)
    except Exception as x: Q,of2=P,off; print(n,'eval failed',x)
    print('HAIR',n,'raw',len(off)-1,len(P),'eval',len(of2)-1,len(Q),'lo',P.min(0).round(3),'hi',P.max(0).round(3),'seg',np.unique(np.diff(off))[:6],'scale',tuple(o.scale),'loc',tuple(round(v,3) for v in o.location),'surf',o.data.surface)
    D[n+'_p'],D[n+'_o']=(Q,of2) if len(Q) else (P,off)
np.savez_compressed(sys.argv[2],**D)
