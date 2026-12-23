import bpy,sys
from mathutils import Vector
for f in sys.argv[1:]:
    bpy.ops.wm.read_factory_settings(use_empty=True);bpy.ops.import_scene.gltf(filepath=f)
    print('ZZ=====',f)
    mt={}
    for o in bpy.context.scene.objects:
        if o.type!='MESH': continue
        bb=[o.matrix_world@Vector(c) for c in o.bound_box];mn=[min(v[i] for v in bb) for i in range(3)];mx=[max(v[i] for v in bb) for i in range(3)]
        cnt={}
        for p in o.data.polygons: cnt[p.material_index]=cnt.get(p.material_index,0)+len(p.vertices)-2
        ms=[]
        for i,n in cnt.items():
            m=o.data.materials[i] if i<len(o.data.materials) else None
            ms.append(f'{m.name if m else None}:{n}')
            if m and m.name not in mt:
                b=next((q for q in m.node_tree.nodes if q.type=='BSDF_PRINCIPLED'),None) if m.use_nodes else None
                if b: mt[m.name]=('T' if b.inputs['Base Color'].is_linked else '')+','.join(f'{x:.2f}' for x in b.inputs['Base Color'].default_value[:3])+f" a{b.inputs['Alpha'].default_value:.2f}{'L' if b.inputs['Alpha'].is_linked else ''} r{b.inputs['Roughness'].default_value:.2f} m{b.inputs['Metallic'].default_value:.1f}"
        print('ZZ',o.name[:44],[round(v,2) for v in mn],[round(v,2) for v in mx],' '.join(ms)[:150])
    print('ZZ MATS',mt)
