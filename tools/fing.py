import bpy,numpy as np
bpy.ops.wm.read_factory_settings(use_empty=True);bpy.ops.import_scene.fbx(filepath='anim/m_idle_neutral_01.fbx')
a=next(o for o in bpy.context.scene.objects if o.type=='ARMATURE');bpy.context.scene.frame_set(30);r={}
for s in 'LR':
    for f in ['0','01','02','1','11','12','2','21','22','3','31','32','4','41','42']:
        b=a.pose.bones[f'Bip01 {s} Finger{f}'];m=b.parent.matrix.inverted()@b.matrix;r[f'{s} Finger{f}']=np.array(m)
np.savez('anim/fingers.npz',**r);print('ZZ',r['R Finger1'].round(3))
