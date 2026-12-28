import bpy,sys
bpy.ops.wm.read_factory_settings(use_empty=True);bpy.ops.import_scene.fbx(filepath=sys.argv[1])
for o in bpy.context.scene.objects: print('ZZ',o.name,o.type,o.animation_data and o.animation_data.action and tuple(o.animation_data.action.frame_range),[round(v,3) for v in o.scale],[round(v,3) for v in o.rotation_euler])
a=[o for o in bpy.context.scene.objects if o.type=='ARMATURE']
if a:
    a=a[0];print('ZZ',bpy.context.scene.render.fps,len(a.data.bones))
    for n in ['Bip01','Bip01 Pelvis','Bip01 L Thigh','Bip01 L UpperArm','Bip01 Head']:
        for b in a.data.bones:
            if b.name==n: print('ZZ',n,[[round(v,3) for v in r] for r in b.matrix_local]);
