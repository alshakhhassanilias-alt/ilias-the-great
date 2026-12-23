import bpy,sys,json,numpy as np
from mathutils import Matrix
BN=['Pelvis','Spine','Spine1','Spine2','Neck','Head','L Clavicle','L UpperArm','L Forearm','L Hand','R Clavicle','R UpperArm','R Forearm','R Hand','L Thigh','L Calf','L Foot','L Toe0','R Thigh','R Calf','R Foot','R Toe0']
PAR=[-1,0,1,2,3,4,4,6,7,8,4,10,11,12,1,14,15,16,1,18,19,20]
C=np.array([[1,0,0,0],[0,0,1,0],[0,-1,0,0],[0,0,0,1]],float)
for f in sys.argv[1:]:
    bpy.ops.wm.read_factory_settings(use_empty=True);bpy.ops.import_scene.fbx(filepath=f'anim/{f}.fbx')
    sc=bpy.context.scene;a=next(o for o in sc.objects if o.type=='ARMATURE');fr=[int(v) for v in a.animation_data.action.frame_range];me=sc.objects.get('MotionExtractionHelper')
    st=2;fs=list(range(fr[0],fr[1]+1,st)) 
    if fs[-1]!=fr[1]: pass
    G=np.zeros((len(fs),22,4,4));mh=[]
    pb=[a.pose.bones['Bip01 '+b] for b in BN]
    for i,x in enumerate(fs):
        sc.frame_set(x);W=C@np.array(a.matrix_world)
        for k,b in enumerate(pb): G[i,k]=W@np.array(b.matrix)
        if me: mh.append(list(me.matrix_world.translation))
    sc.frame_set(fr[1]);e=list(me.matrix_world.translation) if me else [0,0,0]
    np.savez(f'anim/{f}.npz',G=G,mh=np.array(mh),dur=(fr[1]-fr[0])/30,end=np.array(e))
    print('ZZ',f,fr,G[0,0,:3,3].round(3),np.array(mh)[0].round(2) if mh else '',np.array(e).round(2))
