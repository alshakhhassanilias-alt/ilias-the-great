"""Fifty thousand Romans on their benches: real bodies (CC0 Blender Studio base meshes), posed, dressed and baked once, then instanced.
python crowd.py   bakes every body's loop into the cache (a few minutes, once)."""
from lib import *
from people import figure, pose
DIR = f'{A.WORK}/crowd'; PH = 12
SEAT = {'thigh.L': (-86, 0, 7), 'thigh.R': (-86, 0, -7), 'shin': (78, 0, 0)}
def _sit(lean=6, tw=0, **k): return SEAT | {'spine': (lean, 0, tw), 'chest': (lean * .8, 0, tw * .6)} | {a.replace('_', '.'): b for a, b in k.items()}
def _s(u, a=0.): return math.sin(6.2832 * (u + a))
# name: (sex, standing, long robe, pose at u in 0..1)
KIND = dict(
    a_knees=('male', 0, 0, lambda u: _sit(11 + 2 * _s(u), 4 * _s(u, .2), uarm=(-34, 0, 0), farm=(-38, 0, 0), head=(-10, 0, 6 * _s(u, .1)))),
    b_elbows=('male', 0, 0, lambda u: _sit(24 + 2 * _s(u), 3 * _s(u, .3), uarm=(-42, 0, 0), farm=(-74, 0, 0), head=(-26, 0, 8 * _s(u)))),
    c_talks=('male', 0, 1, lambda u: _sit(6, 14 + 5 * _s(u), uarm_L=(-40, 0, 0), farm_L=(-70 + 14 * _s(u, .1), 0, 0), uarm_R=(-18, 0, 0), farm_R=(-50, 0, 0), head=(0, 0, 34 + 6 * _s(u, .2)))),
    d_lap=('female', 0, 1, lambda u: _sit(5 + 1.5 * _s(u), 2 * _s(u, .2), uarm=(-22, 0, 0), farm_L=(-62, 0, -22), farm_R=(-62, 0, 22), head=(6, 0, 7 * _s(u, .4)))),
    e_turns=('female', 0, 1, lambda u: _sit(8, -16 + 4 * _s(u), uarm_L=(-26, 0, 0), farm_L=(-58, 0, -10), uarm_R=(-44, 0, 0), farm_R=(-92, 0, 12), head=(2, 0, -26 + 7 * _s(u, .1)))),
    f_points=('male', 0, 0, lambda u: _sit(16, -8, uarm_R=(-86 + 7 * _s(u), 0, 8), farm_R=(-14 + 8 * _s(u, .2), 0, 0), uarm_L=(-34, 0, 0), farm_L=(-40, 0, 0), head=(-6, 0, -8))),
    g_fist=('male', 0, 0, lambda u: _sit(8 + 4 * _s(u), 6 * _s(u), uarm_R=(-138 + 16 * _s(u), -10, 0), farm_R=(-58 + 24 * _s(u, .15), 0, 0), uarm_L=(-30, 0, 0), farm_L=(-44, 0, 0), head=(-12, 0, 0))),
    h_claps=('female', 0, 1, lambda u: _sit(9 + 2 * _s(2 * u), 0, uarm=(-52, 0, 0), farm_L=(-58, 0, -14 - 16 * _s(2 * u)), farm_R=(-58, 0, 14 + 16 * _s(2 * u)), head=(-4, 0, 4 * _s(u)))),
    i_wave=('female', 0, 1, lambda u: _sit(5, 5 * _s(u), uarm_L=(-150, 14 + 14 * _s(u), 0), farm_L=(-24, 14 * _s(u, .1), 0), uarm_R=(-24, 0, 0), farm_R=(-58, 0, 16), head=(-10, 0, 8))),
    j_up=('male', 1, 0, lambda u: {'spine': (4 + 4 * _s(u), 0, 0), 'uarm.L': (-152 + 10 * _s(u), 16, 0), 'uarm.R': (-152 + 10 * _s(u, .1), -16, 0), 'farm': (-24 + 16 * _s(u, .2), 0, 0), 'head': (-14, 0, 0), 'shin': (6 + 6 * _s(2 * u), 0, 0), 'thigh': (-6 - 4 * _s(2 * u), 0, 0)}),
    k_up=('male', 1, 1, lambda u: {'spine': (10 + 3 * _s(u), 0, 8 * _s(u)), 'uarm.R': (-128 + 26 * _s(u), -8, 0), 'farm.R': (-40 + 22 * _s(u, .2), 0, 0), 'uarm.L': (-20, 12, 0), 'farm.L': (-40, 0, 0), 'head': (-8, 0, 0)}))
NAMES = sorted(KIND)

def _hull(P):
    b = bmesh.new(); [b.verts.new(p) for p in P]; bmesh.ops.convex_hull(b, input=b.verts); return b
def _bake(name):
    sex, stand, longr, fn = KIND[name]; ar, o, J = figure(name, sex, flat('x', (.5, .5, .5)), 0); ms = [m for m in o.modifiers if m.type == 'MULTIRES']
    gn = {g.index: g.name for g in o.vertex_groups}; dom = np.array([gn[max(v.groups, key=lambda g: g.weight).group].split('.')[0] if v.groups else '' for v in o.data.vertices])
    rest = np.zeros(len(o.data.vertices) * 3); o.data.vertices.foreach_get('co', rest); rest = rest.reshape(-1, 3); top = rest[:, 2].max()
    cuff = {'male': .55, 'female': .2}[sex]; res = []
    for m in ms: m.show_viewport = False
    for i in range(PH):
        pose(ar, fn(i / PH)); bpy.context.view_layer.update(); ev = o.evaluated_get(bpy.context.evaluated_depsgraph_get()); me = ev.to_mesh(); P = np.zeros(len(me.vertices) * 3); me.vertices.foreach_get('co', P); P = P.reshape(-1, 3); nn = np.zeros(len(P) * 3); me.vertices.foreach_get('normal', nn); nn = nn.reshape(-1, 3); F = [tuple(p.vertices) for p in me.polygons]; ev.to_mesh_clear()
        assert len(P) == len(rest)
        # skin and hair
        zz = rest[:, 2] - (top - 1.75); hair = np.isin(dom, ('head', 'neck')) & ((zz > 1.675 - .035 * (rest[:, 1] > -.06)) | ((rest[:, 1] > .015) & (zz > (1.50 if sex == 'male' else 1.44)))); S = P + nn * (hair * (.007 if sex == 'male' else .020))[:, None]
        # cloth: what it lies on, puffed up, with the lap and the shins bridged as wool bridges them, melted into one skin and smoothed
        ua = np.isin(dom, ('uarm',)) & (np.abs(rest[:, 0]) < .20 + .17 * cuff); base = np.isin(dom, ('pelvis', 'spine', 'chest', 'clav', 'thigh')) & (zz < 1.455)
        lo = np.isin(dom, ('shin',)) & (rest[:, 2] > (.12 if longr else .36)); cl = base | ua | lo; bm = bmesh.new(); vs = [bm.verts.new(p) for p in P + nn * .020]
        for f in F: bm.faces.new([vs[q] for q in f])
        bmesh.ops.delete(bm, geom=[v for v, k in zip(vs, cl) if not k], context='VERTS'); bmesh.ops.holes_fill(bm, edges=bm.edges, sides=0)
        for g in ([np.isin(dom, ('thigh', 'pelvis')) & (rest[:, 2] < 1.0)] + ([(np.isin(dom, ('shin',)) & (rest[:, 2] > .14)) | (np.isin(dom, ('thigh',)) & (rest[:, 2] < .60))] if longr or stand else [])):
            h = _hull((P + nn * .014)[g][::2]); t = bpy.data.meshes.new('t'); h.to_mesh(t); h.free(); bm.from_mesh(t); bpy.data.meshes.remove(t)
        bmesh.ops.recalc_face_normals(bm, faces=bm.faces); t = bpy.data.meshes.new('robe'); bm.to_mesh(t); bm.free(); r = obj('robe', t)
        q = r.modifiers.new('r', 'REMESH'); q.mode = 'VOXEL'; q.voxel_size = .017; q = r.modifiers.new('s', 'SMOOTH'); q.factor = .5; q.iterations = 7
        bpy.context.view_layer.update(); ev = r.evaluated_get(bpy.context.evaluated_depsgraph_get()); t2 = bpy.data.meshes.new_from_object(ev); C = np.zeros(len(t2.vertices) * 3); t2.vertices.foreach_get('co', C); C = C.reshape(-1, 3); cn = np.zeros(len(C) * 3); t2.vertices.foreach_get('normal', cn); cn = cn.reshape(-1, 3)
        # folds hang from the shoulder and run across the lap
        s1 = np.sin(C[:, 0] * 62 + 9 * C[:, 2] + 2.2 * np.sin(C[:, 2] * 7 + C[:, 1] * 5)); s2 = np.sin((C[:, 0] * .8 + C[:, 2]) * 47 + 1.7 * np.sin(C[:, 0] * 9)); C = C + cn * (.0075 * s1 + .006 * s2)[:, None]; t2.vertices.foreach_set('co', C.ravel()); t2.update(); r.modifiers.clear(); r.data = t2
        q = r.modifiers.new('d', 'DECIMATE'); q.ratio = min(1, 2600 / len(t2.polygons) / 2); bpy.context.view_layer.update(); t3 = bpy.data.meshes.new_from_object(r.evaluated_get(bpy.context.evaluated_depsgraph_get()))
        b = bmesh.new(); pa = b.verts.layers.float.new('part'); vs = [b.verts.new(p) for p in S]; [v.__setitem__(pa, 2. if h else 1.) for v, h in zip(vs, hair)]
        for f in F: b.faces.new([vs[q] for q in f])
        bmesh.ops.delete(b, geom=[v for v, k in zip(vs, base & ~(zz > 1.42)) if k], context='VERTS'); bpy.data.objects.remove(r)
        t4 = bpy.data.meshes.new('skin'); b.to_mesh(t4); b.free(); so = obj('skin', t4); q = so.modifiers.new('d', 'DECIMATE'); q.ratio = min(1, 3000 / max(1, 2 * len(t4.polygons))); bpy.context.view_layer.update(); t5 = bpy.data.meshes.new_from_object(so.evaluated_get(bpy.context.evaluated_depsgraph_get())); bpy.data.objects.remove(so)
        b = bmesh.new(); b.from_mesh(t5); pa = b.verts.layers.float.get('part'); n0 = len(b.verts); b.from_mesh(t3); b.verts.ensure_lookup_table(); [v.__setitem__(pa, 0. if (v.co.x * .75 + v.co.z) < 1.33 else .5) for v in b.verts[n0:]]          # .5: the end of the mantle, over one shoulder
        dz = 0. if stand else -float(P[np.isin(dom, ('pelvis',)), 2].min() - .012)
        for v in b.verts: v.co.z += dz
        bmesh.ops.triangulate(b, faces=b.faces); b.verts.index_update(); res += [np.array([v.co[:] for v in b.verts], np.float32), np.array([[v.index for v in f.verts] for f in b.faces], np.int32), np.array([v[pa] for v in b.verts], np.float32)]; b.free()
    os.makedirs(DIR, exist_ok=True); np.savez(f'{DIR}/{name}.tmp.npz', *res); os.replace(f'{DIR}/{name}.tmp.npz', f'{DIR}/{name}.npz'); print('BAKED', name, len(res[0]), len(res[1]), flush=True)
    for q in list(ar.children) + [ar]: bpy.data.objects.remove(q)

def cloth_mat():
    m, nt, b, out = material('people'); inst = lambda n: nt.add('ShaderNodeAttribute', attribute_name=n, attribute_type='INSTANCER').outputs['Fac']
    part = nt.add('ShaderNodeAttribute', attribute_name='part').outputs['Fac']; t1, t2, t3 = inst('tone'), inst('tone2'), inst('skin'); w = coords(nt, 'Object')
    wool = [(0, (.60, .54, .43)), (.22, (.70, .65, .55)), (.40, (.50, .42, .30)), (.54, (.36, .26, .17)), (.64, (.56, .47, .32)), (.74, (.40, .15, .08)), (.81, (.46, .29, .09)), (.87, (.17, .20, .22)), (.92, (.27, .28, .15)), (.96, (.33, .09, .12)), (1., (.14, .10, .08))]
    c1, c2 = nt.ramp(t1, wool), nt.ramp(t2, wool); c = nt.mix(nt.maprange(part, .2, .3, 0, 1), c1, c2); f = nt.maprange(nt.noise(w, 7., 4, .6), .3, .7, .80, 1.1); c = nt.mix(1., c, nt.add('ShaderNodeCombineColor', {0: f, 1: f, 2: f}).outputs[0], 'MULTIPLY')
    c = nt.mix(nt.maprange(part, .7, .8, 0, 1), c, nt.ramp(t3, [(0, (.42, .25, .155)), (.5, (.33, .18, .11)), (.85, (.22, .115, .066)), (1., (.10, .05, .03))]))
    c = nt.mix(nt.maprange(part, 1.45, 1.6, 0, 1), c, nt.ramp(t2, [(0, (.035, .022, .014)), (.6, (.05, .03, .017)), (.8, (.12, .07, .035)), (.93, (.30, .28, .25)), (1., (.40, .38, .35))])); nt.set(b, 'Base Color', c); nt.set(b, 'Roughness', .88); nt.set(b, 'Specular IOR Level', .25); return m

class Crowd:
    """pos: seat tops, hd: rotation about z that turns -y to the arena"""
    def __init__(s, pos, hd, seed=6, mood=1., wool=None):
        r = np.random.default_rng(seed); s.n = n = len(pos); s.pos, s.hd = pos.astype(float), hd; mat = cloth_mat(); col = bpy.data.collections.new('bodies')
        for a in NAMES:
            if not os.path.exists(f'{DIR}/{a}.npz'): raise SystemExit('run crowd.py first')
            z = np.load(f'{DIR}/{a}.npz')
            for i in range(PH):
                v, f, p = (z[f'arr_{i * 3 + j}'] for j in range(3)); me = bpy.data.meshes.new(f'{a}{i:02d}'); me.vertices.add(len(v)); me.vertices.foreach_set('co', v.ravel()); me.loops.add(f.size); me.loops.foreach_set('vertex_index', f.ravel()); me.polygons.add(len(f)); me.polygons.foreach_set('loop_start', np.arange(len(f)) * 3); me.update(calc_edges=True)
                me.attributes.new('part', 'FLOAT', 'POINT').data.foreach_set('value', p); me.shade_smooth(); me.materials.append(mat); col.objects.link(bpy.data.objects.new(f'{a}{i:02d}', me))
        w = np.array([dict(zip('abcdefghijk', (20, 13, 10, 13, 9, 5, 7 * mood, 6 * mood, 5 * mood, 5 * mood, 4 * mood)))[a[0]] for a in NAMES], float); s.kind = r.choice(len(NAMES), n, p=w / w.sum()); s.up = np.array([KIND[a][1] for a in NAMES])[s.kind] > 0; s.ph = r.random(n); s.sp = np.where(s.kind < 5, r.uniform(.16, .34, n), r.uniform(.7, 1.25, n)); s.sc = r.normal(1., .045, n).clip(.88, 1.1); s.yaw = r.normal(0, .16, n); s.a = r.uniform(0, 6.28, (n, 3))
        me = bpy.data.meshes.new('seats'); me.vertices.add(n); s.o = obj('seats', me)
        for k, v in dict(tone=r.random(n) if wool is None else wool, tone2=r.random(n), skin=r.random(n) ** 1.3, sc=s.sc).items(): me.attributes.new(k, 'FLOAT', 'POINT').data.foreach_set('value', v.astype(np.float32))
        me.attributes.new('kind', 'INT', 'POINT'); me.attributes.new('rot', 'FLOAT_VECTOR', 'POINT')
        g = bpy.data.node_groups.new('sit', 'GeometryNodeTree'); g.interface.new_socket('Geometry', in_out='INPUT', socket_type='NodeSocketGeometry'); g.interface.new_socket('Geometry', in_out='OUTPUT', socket_type='NodeSocketGeometry'); N = g.nodes.new; L = g.links.new
        def attr(n_, ty): q = N('GeometryNodeInputNamedAttribute'); q.data_type = ty; q.inputs['Name'].default_value = n_; return q.outputs['Attribute']
        gi, go, ip, ci = N('NodeGroupInput'), N('NodeGroupOutput'), N('GeometryNodeInstanceOnPoints'), N('GeometryNodeCollectionInfo'); ci.inputs['Collection'].default_value = col; ci.inputs['Separate Children'].default_value = True; ci.inputs['Reset Children'].default_value = True
        L(gi.outputs[0], ip.inputs['Points']); L(ci.outputs[0], ip.inputs['Instance']); ip.inputs['Pick Instance'].default_value = True; L(attr('kind', 'INT'), ip.inputs['Instance Index']); L(attr('rot', 'FLOAT_VECTOR'), ip.inputs['Rotation']); L(attr('sc', 'FLOAT'), ip.inputs['Scale']); L(ip.outputs[0], go.inputs[0]); md = s.o.modifiers.new('g', 'NODES'); md.node_group = g
    def at(s, t, surge=0.):
        """surge: 0..1, how far the whole bowl is on its feet"""
        n = s.n; u = (t * s.sp + s.ph) % 1; k = s.kind * PH + (u * PH).astype(int) % PH; sw = np.sin(t * s.sp[:, None] * 6.283 * np.array([1., .7, 1.3]) + s.a); f = np.stack([-np.cos(s.hd - np.pi / 2 + np.pi / 2), -np.sin(s.hd - np.pi / 2 + np.pi / 2)], 1)          # towards the sand
        p = s.pos.copy(); p[:, :2] += f * (.17 + .012 * sw[:, :1]); up = s.up; hop = np.abs(np.sin((t * s.sp + s.ph) * 6.283)); p[up, :2] += f[up] * .36; p[up, 2] += -.45 + .05 * hop[up]
        R = np.stack([.018 * sw[:, 0], .022 * sw[:, 1], s.hd - np.pi / 2 + s.yaw + .05 * sw[:, 2]], 1); me = s.o.data; me.vertices.foreach_set('co', p.astype(np.float32).ravel()); me.attributes['kind'].data.foreach_set('value', k.astype(np.int32)); me.attributes['rot'].data.foreach_set('vector', R.astype(np.float32).ravel()); me.update()

if __name__ == '__main__':
    for a in (sys.argv[1:] or NAMES):
        if os.path.exists(f'{DIR}/{a}.npz') and not sys.argv[1:]: continue
        reset(); _bake(a)
