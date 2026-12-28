import bpy,sys,math,os
from mathutils import Vector
def one(f,out):
    bpy.ops.wm.read_factory_settings(use_empty=True)
    sc=bpy.context.scene
    bpy.ops.import_scene.gltf(filepath=f)
    mn=Vector((1e9,)*3);mx=-mn;tri=0;mats=set()
    dg=bpy.context.evaluated_depsgraph_get()
    for o in sc.objects:
        if o.type=='MESH':
            for c in o.bound_box:
                w=o.matrix_world@Vector(c)
                mn=Vector(map(min,mn,w));mx=Vector(map(max,mx,w))
            tri+=sum(len(p.vertices)-2 for p in o.data.polygons)
            for m in o.data.materials: mats.add(m.name if m else '-')
    c=(mn+mx)/2;s=(mx-mn);R=s.length/2
    cam=bpy.data.objects.new('c',bpy.data.cameras.new('c'));sc.collection.objects.link(cam);sc.camera=cam
    cam.data.lens=50;d=R*2.9
    cam.location=c+Vector((0.75,-0.85,0.42)).normalized()*d
    cam.rotation_euler=(c-cam.location).to_track_quat('-Z','Y').to_euler();cam.data.clip_end=d*10;cam.data.clip_start=d/100
    w=bpy.data.worlds.new('w');sc.world=w;w.use_nodes=True
    w.node_tree.nodes['Background'].inputs[0].default_value=(.75,.8,.9,1)
    l=bpy.data.objects.new('l',bpy.data.lights.new('l','SUN'));l.data.energy=3;l.rotation_euler=(.7,.3,.5);sc.collection.objects.link(l)
    sc.render.engine='CYCLES';sc.cycles.samples=12;sc.cycles.use_denoising=False;sc.cycles.max_bounces=3
    sc.render.threads_mode='FIXED';sc.render.threads=1
    sc.render.resolution_x=400;sc.render.resolution_y=300;sc.view_settings.view_transform='Standard'
    sc.render.filepath=out;sc.render.image_settings.file_format='PNG';bpy.ops.render.render(write_still=True)
    print('INFO',os.path.basename(f),'size',[round(x,2) for x in s],'tri',tri,'mats',len(mats),'objs',sum(o.type=='MESH' for o in sc.objects),flush=True)
for f in sys.argv[2:]:
    try: one(f,sys.argv[1]+'/'+os.path.basename(f)[:-4]+'.png')
    except Exception as e: print('ERR',f,e)
