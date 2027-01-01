"""Act II: quarry, wall, arena."""
from lib import *
import os, json
from shots_a import update_mesh, gridfaces, np_fbm, cyl, skin_mat
from colosseum import *
import props as PR
from people import figure, pose, curl, ik, stride, legik, stand, plant, fist, in_fist, weave
from mathutils import Quaternion
import faces as FC, itertools, blood as BL

def attach(prop, ar, bone, axis=(0, 1, 0), up=(0, 0, 1), loc=(0, .05, 0)):
    """hold a prop in a hand: axis is the prop's long axis in bone space"""
    M = ar.matrix_world @ ar.pose.bones[bone].matrix; y = Vector(axis).normalized(); x = y.cross(Vector(up)).normalized(); z = x.cross(y)
    R = Matrix((x, y, z)).transposed().to_4x4(); R.translation = Vector(loc); prop.matrix_world = M @ R

def beam(name, a, b, r, mat, sq=False, col=None):
    a, b = Vector(a), Vector(b); v, f = cyl(r, (b - a).length, 4 if sq else 8); o = mesh(name, v, f, mat, not sq, col)
    o.location = (a + b) / 2; o.rotation_euler = (b - a).to_track_quat('Z', 'Y').to_euler(); return o

_ROPE = {}
def rope_mat(col=(.34, .275, .185)):
    """scanned hemp rope (ambientCG Rope001), dusted by its own work"""
    if col in _ROPE and _ROPE[col].name in bpy.data.materials: return _ROPE[col]
    T = A.acg('Rope001'); m, nt, b, out = material('rope'); uv = nt.add('ShaderNodeTexCoord').outputs['UV']; im = {}
    for k in ('diff', 'rough', 'disp'): n = nt.add('ShaderNodeTexImage', {'Vector': uv}); n.image = image(T[k], k != 'diff'); im[k] = n.outputs[0]
    w = coords(nt, 'Object'); base = nt.mix(1., im['diff'], (*[c / q for c, q in zip(col, (.27, .215, .13))], 1), 'MULTIPLY'); worn = nt.ramp(nt.noise(w, 9., 4, .6), [(.35, (.62, .60, .56)), (.65, (1.12, 1.10, 1.06))])
    c = nt.mix(1., base, worn, 'MULTIPLY'); at = nt.add('ShaderNodeAttribute'); at.attribute_name = 'fibre'; c = nt.mix(at.outputs['Fac'], c, (.62, .52, .34, 1)); nt.set(b, 'Base Color', c); nt.set(b, 'Roughness', .92); nt.set(b, 'Specular IOR Level', .2)
    nt.set(b, 'Normal', nt.add('ShaderNodeBump', {'Height': nt.math('ADD', im['disp'], nt.math('MULTIPLY', nt.noise(w, 900., 3, .7), .25)), 'Strength': .9, 'Distance': .0012}).outputs[0]); _ROPE[col] = m; return m

def ropeline(name, pts, r, mat, closed=False, hairs=420):
    """a laid rope through points: three strands twisted together, wearing the scanned surface groove for groove, with loose fibres standing off it"""
    P = [Vector(p) for p in pts]; Q = []; P = P + [P[0]] if closed else P
    for a, b in zip(P, P[1:]): n = max(1, int((b - a).length / (r * .42))); Q += [a.lerp(b, i / n) for i in range(n)]
    Q.append(P[-1]); Q = np.array([tuple(q) for q in Q]); K = 9                                       # corners ease round
    if len(Q) > 3 * K: q2 = np.stack([np.convolve(np.pad(Q[:, i], K // 2, 'edge'), np.ones(K) / K, 'valid') for i in range(3)], 1); q2[0], q2[-1] = Q[0], Q[-1]; Q = q2
    d = np.gradient(Q, axis=0); d /= np.linalg.norm(d, axis=1, keepdims=True); S = np.concatenate([[0], np.cumsum(np.linalg.norm(np.diff(Q, axis=0), axis=1))]); n = len(Q); m = 42; U = np.zeros((n, 3)); u = Vector(d[0]).orthogonal().normalized()
    for i, t in enumerate(d): t = Vector(t); u = (u - t * u.dot(t)).normalized(); U[i] = u
    B = np.cross(d, U); phi = S / (r * 8.) * 6.28319; h = np.arange(m) / m * 6.28319; wob = 1 + .035 * np.sin(S / r * .37 + 1.3) * np.sin(S / r * .11)
    k = r * (.74 + .30 * np.sqrt(np.abs(np.cos(1.5 * (h[None] - phi[:, None]))))) * wob[:, None]
    V = Q[:, None] + (U[:, None] * np.cos(h)[None, :, None] + B[:, None] * np.sin(h)[None, :, None]) * k[..., None]
    F = [(j * m + i, j * m + (i + 1) % m, (j + 1) * m + (i + 1) % m, (j + 1) * m + i) for j in range(n - 1) for i in range(m)]; tu = (3 * phi / 6.28319 + .5) / 8; uv = [(tu[a], 1 - 3 * b / m / 7) for j in range(n - 1) for i in range(m) for a, b in ((j, i), (j, i + 1), (j + 1, i + 1), (j + 1, i))]
    V = [tuple(q) for q in V.reshape(-1, 3)]; nb = len(V); g = np.random.default_rng(int(S[-1] * 1e4) % 9973)
    for _ in range(int(min(hairs * S[-1], 2500))):          # loose fibres: thin curved blades
        i = g.integers(0, n); a = g.uniform(0, 6.283); o = U[i] * np.cos(a) + B[i] * np.sin(a); q = Q[i] + o * r * .95; along = d[i] * g.choice((-1, 1)) * g.uniform(.5, 1.6) + np.cross(d[i], o) * g.normal(0, .5); L = r * g.uniform(.35, 1.1); wd = np.cross(o, d[i]); wd = wd * r * .011; b0 = len(V)
        for s_ in (0, .5, 1): c = q + along * L * s_ + o * L * (.55 * s_ - .22 * s_ * s_) + np.array([0, 0, -1]) * L * .12 * s_ * s_; V += [tuple(c - wd * (1.05 - s_)), tuple(c + wd * (1.05 - s_))]
        F += [(b0, b0 + 1, b0 + 3, b0 + 2), (b0 + 2, b0 + 3, b0 + 5, b0 + 4)]; uv += [(tu[i], .5)] * 8
    o = mesh(name, V, F, rope_mat(tuple(mat) if isinstance(mat, tuple) else (.34, .275, .185)), True); o.data.uv_layers.new(name='uv').data.foreach_set('uv', np.asarray(uv, np.float32).ravel())
    at = o.data.attributes.new('fibre', 'FLOAT', 'POINT'); at.data.foreach_set('value', np.r_[np.zeros(nb), np.full(len(V) - nb, .7)].astype(np.float32)); return o

def taut(o, x, r, ends=None):
    """how a tight rope lies round stone o in the plane x (world): hugging its outline, or drawn over it between two end points (y, z)"""
    bpy.context.view_layer.update(); mi = o.matrix_world.inverted(); c = o.matrix_world @ Vector((sum(q[0] for q in o.bound_box) / 8, sum(q[1] for q in o.bound_box) / 8, sum(q[2] for q in o.bound_box) / 8)); pts = []
    for i in range(180):
        a = i / 180 * 6.28319; d = Vector((0, math.cos(a), math.sin(a))); p = Vector((x, c.y, c.z)) + d * 3; h, loc, *_ = o.ray_cast(mi @ p, (mi.to_3x3() @ -d).normalized())
        if h: q = o.matrix_world @ loc + d * r * .8; pts.append((q.y, q.z))
    pts = sorted(set(pts + list(ends or []))); cr = lambda o_, a, b: (a[0] - o_[0]) * (b[1] - o_[1]) - (a[1] - o_[1]) * (b[0] - o_[0]); H = []
    for seq in (pts, pts[::-1]):
        L = []
        for p in seq:
            while len(L) > 1 and cr(L[-2], L[-1], p) <= 0: L.pop()
            L.append(p)
        H += L[:-1]
    if ends: i, j = H.index(ends[0]), H.index(ends[1]); H = H[i:] + H[:i]; j = (j - i) % len(H); a_, b_ = H[:j + 1], [H[0]] + H[j:][::-1]; H = max((a_, b_), key=lambda q: max(z for _, z in q[1:-1]) if len(q) > 2 else -9)
    return [(x, y, z) for y, z in H]

def plank(name, lo, hi, mat):
    (a, b, c), (d, e, f) = lo, hi; o = mesh(name, [(x, y, z) for x in (a, d) for y in (b, e) for z in (c, f)], [(0, 1, 3, 2), (4, 6, 7, 5), (0, 4, 5, 1), (2, 3, 7, 6), (0, 2, 6, 4), (1, 5, 7, 3)], mat); m = o.modifiers.new('b', 'BEVEL'); m.width = .006; m.segments = 2; return o

def wheel(name, R, mat, spokes=8, w=.09):
    V = []; F = []; n = 72
    def add(v, f): k = len(V); V.extend(v); F.extend([tuple(i + k for i in q) for q in f])
    v = []; 
    for i in range(n):
        a = 2 * math.pi * i / n
        for r, y in ((R, -w / 2), (R, w / 2), (R * .86, w / 2), (R * .86, -w / 2)): v.append((r * math.cos(a), y, r * math.sin(a)))
    add(v, [(i * 4 + j, i * 4 + (j + 1) % 4, ((i + 1) % n) * 4 + (j + 1) % 4, ((i + 1) % n) * 4 + j) for i in range(n) for j in range(4)])
    for s in range(spokes):
        a = 2 * math.pi * s / spokes; c, s_ = math.cos(a), math.sin(a); t = .035
        add([(r * c - q * s_, y, r * s_ + q * c) for r in (.05, R * .9) for q, y in ((-t, -t), (t, -t), (t, t), (-t, t))], [(0, 1, 5, 4), (1, 2, 6, 5), (2, 3, 7, 6), (3, 0, 4, 7)])
    v, f = cyl(R * .16, w * 2.2, 12); add([(x, z, y) for x, y, z in v], f)
    return mesh(name, V, F, mat)

def crowd_of(n_types, mat_list, poses, col):
    """a few posed bodies baked to plain meshes, for instancing far from camera"""
    out = []
    for i, p in enumerate(poses):
        ar, o, _ = figure(f'w{i}', 'male', mat_list[0], 0, tunic=mat_list[1 + i % (len(mat_list) - 1)]); pose(ar, p); bpy.context.view_layer.update()
        dg = bpy.context.evaluated_depsgraph_get(); bm = bmesh.new(); parts = [o] + [c for c in ar.children if c.name.startswith('tunic')]; mats = []
        for q in parts:
            me = bpy.data.meshes.new_from_object(q.evaluated_get(dg)); k = len(bm.faces); bm.from_mesh(me); bm.faces.ensure_lookup_table()
            for f in bm.faces[k:]: f.material_index = len(mats); f.smooth = True
            mats.append(q.data.materials[0])
        me = bpy.data.meshes.new(f'worker{i}'); bm.to_mesh(me); bm.free(); [me.materials.append(m) for m in mats]; out.append(me)
        for q in parts: bpy.data.objects.remove(q)
        bpy.data.objects.remove(ar)
    return out

WORK_POSES = [{'uarm.R': (-120, 0, 10), 'farm.R': (-60, 0, 0), 'uarm.L': (-50, 0, 0), 'farm.L': (-50, 0, 0), 'spine': (18, 0, 0), 'thigh.L': (-20, 0, 0), 'shin.L': (25, 0, 0)},
              {'spine': (38, 0, 0), 'chest': (15, 0, 0), 'uarm': (-70, 0, 0), 'farm': (-25, 0, 0), 'thigh.L': (-40, 0, 0), 'shin.L': (45, 0, 0), 'thigh.R': (15, 0, 0)},
              {'uarm.L': (0, 18, 0), 'uarm.R': (0, -18, 0), 'thigh.L': (-22, 0, 0), 'thigh.R': (18, 0, 0), 'shin.R': (18, 0, 0)},
              {'uarm.R': (-150, 0, 0), 'uarm.L': (0, 20, 0), 'head': (-12, 0, 0)}]

class Loop:
    """one body, and where each of its points is at every step: whole bodies for every step would fill the memory"""
    def __init__(self): self.me, self.co = None, []
    def add(self, me):
        c = np.empty(len(me.vertices) * 3, np.float32); me.vertices.foreach_get('co', c); self.co.append(c)
        if self.me is None: self.me = me; return
        assert len(me.loops) == len(self.me.loops) and len(c) == len(self.co[0]), 'a body changed its make-up between two steps'; bpy.data.meshes.remove(me)
    def body(self): return self.me.copy()                      # everyone who is at a step of his own needs a body of his own
    def show(self, o, k):
        if o.get('step') == k: return
        o.data.vertices.foreach_set('co', self.co[k]); o.data.update(); o['step'] = k

def cycle(name, cloth, posefn, n=24, prop=None, level=0, who=0, fine=.14):
    """one body's loop (walking, heaving, picking) baked step by step, feet always on the ground"""
    import heads; heads.RIBBONS = True
    col, hc, beard = MEN[who % len(MEN)]; ar, o, _ = figure(name, 'male', None, level, tunic=cloth); parts = [o] + [c for c in ar.children if c.name.startswith('tunic')] + FC.face(ar, o, 'male', 11 + who, hc, beard, 'short', fine, FC.skin(f'{name}sk', col, hc, .3)); heads.RIBBONS = False; T = {k: obj('tg' + k, None) for k in 'LR'}; ik_ = [ik(ar, k, T[k]) for k in 'LR']; out = Loop(); dz = 0.; ms = [m for m in o.modifiers if m.type == 'MULTIRES']; vis = [q for q in parts[1:]]
    for i in range(n):
        if os.environ.get('QUICK') and i % 12: out.co.append(out.co[-1]); continue                                # tests only
        for m in ms: m.levels = 0                                                                       # find the ground on the coarse body, then bake the fine one
        for q in vis: q.hide_viewport = True
        for it in range(3 if i == 0 else 2):
            hands = posefn(ar, i / n)
            for c in ik_: c.influence = 1. if hands else 0.
            if hands: T['L'].location, T['R'].location = [Vector(h) + Vector((0, 0, dz)) for h in hands[:2]]
            bpy.context.view_layer.update(); ev = o.evaluated_get(bpy.context.evaluated_depsgraph_get()); me = ev.to_mesh(); v = np.zeros(len(me.vertices) * 3, np.float32); me.vertices.foreach_get('co', v); dz = float(v.reshape(-1, 3)[:, 2].min()); ev.to_mesh_clear()
        for m in ms: m.levels = level
        for q in vis: q.hide_viewport = False
        bpy.context.view_layer.update(); dg = bpy.context.evaluated_depsgraph_get()
        bm = bmesh.new(); mats = []
        for q in parts:
            m_ = bpy.data.meshes.new_from_object(q.evaluated_get(dg)); m_.transform(q.evaluated_get(dg).matrix_world); k = len(bm.faces); bm.from_mesh(m_); bm.faces.ensure_lookup_table()
            for f in bm.faces[k:]: f.material_index = len(mats); f.smooth = True
            mats.append(q.data.materials[0]); bpy.data.meshes.remove(m_)
        bmesh.ops.translate(bm, verts=bm.verts[:], vec=(0, 0, -dz))
        if prop and hands: 
            uv = bm.loops.layers.uv.active.name if bm.loops.layers.uv.active else None
            for src, M_ in prop(*hands):
                m_ = src.copy(); m_.transform(M_); k = len(bm.faces)
                if uv and m_.uv_layers: m_.uv_layers[0].name = uv
                bm.from_mesh(m_); bm.faces.ensure_lookup_table()
                for f in bm.faces[k:]: f.material_index = len(mats); f.smooth = True
                mats.append(src.materials[0]); bpy.data.meshes.remove(m_)
        me = bpy.data.meshes.new(f'{name}{i}'); bm.to_mesh(me); bm.free(); [me.materials.append(m) for m in mats]; out.add(me)
    for q in parts: bpy.data.objects.remove(q)
    bpy.data.objects.remove(ar); return out

STRIDE = 1.22
MEN = [((.33, .185, .115), (.012, .008, .005), .45), ((.42, .25, .16), (.040, .022, .011), 0.), ((.24, .13, .080), (.008, .006, .005), .8), ((.38, .22, .14), (.018, .012, .008), .25), ((.44, .27, .185), (.075, .045, .022), .5), ((.30, .165, .10), (.10, .092, .085), .6)]     # skin, hair, beard
def gait(ar, p):
    stride(ar, p * STRIDE, STRIDE)
    for s in 'LR': curl(ar, s, {k: (22 + 6 * i, 34, 20) for i, k in enumerate(('index', 'middle', 'ring', 'pinky'))} | {'thumb': (8, 10, 8)})          # a hand at rest is half closed
HEAVE = .60                                                     # short driving steps, all from behind
GRASP = (.74, .44)                                              # how far each man's feet stay behind the stone: one at arm's length, one close up with bent elbows, so that two men are seen and not one with two heads
def heave(ar, p): stride(ar, p * HEAVE, HEAVE, .66, .27, .045, 4., 26., 0, 30., 3.); return (.13, -GRASP[0], .92), (-.13, -GRASP[0], .87), None
def heave_near(ar, p): stride(ar, p * HEAVE, HEAVE, .66, .17, .045, 4., 26., 0, 15., 3.); return (.20, -GRASP[1], .93), (-.18, -GRASP[1], .88), None
def picking(ar, p):
    """up slowly, down hard, a breath"""
    k = smooth(p / .58) if p < .58 else 1 - min(1, (p - .58) / .10) ** 2 if p < .68 else 0.; pose(ar, {'spine': (30 - 26 * k, 0, 0), 'chest': (10 - 12 * k, 0, 0), 'head': (4 - 6 * k, 0, 0), 'thigh.L': (-26, 0, 0), 'shin.L': (26, 0, 0), 'thigh.R': (12, 0, 0), 'shin.R': (6, 0, 0)})
    a = math.radians(lerp(-14, 118, k)); d = Vector((0, -math.cos(a), math.sin(a))); c = Vector((0, lerp(-.60, -.34, k), lerp(1.02, 1.62, k))); return c - d * .02 + Vector((.02, 0, 0)), c + d * lerp(.22, .34, k) + Vector((-.02, 0, 0)), d

def put(me, loc, rz, s=1., name='p'):
    o = bpy.data.objects.new(name, me); o.location = loc; o.rotation_euler = (0, 0, rz); o.scale = (s,) * 3; bpy.context.scene.collection.objects.link(o); return o

# ------------------------------------------------------------------ 06  the quarry
def s06():
    frames(int(9 * FPS)); N = bpy.context.scene.frame_end
    world_hdri('qwantani_sunrise_puresky', .8, math.radians(200)); s = sun(9, 0, 6.5, (1, .66, .38), .8); s.rotation_euler = Vector((-.93, -.42, -.24)).to_track_quat('-Z', 'Y').to_euler()
    q = pbr('quarry', A.ph_tex('quarry_wall'), 7., .12, 'World', tint=(1.05, .95, .80), sat=.75, var=.3)
    fl = pbr('floor', A.ph_tex('dry_ground_rocks'), 4., .05, 'World', tint=(1.1, 1., .85), sat=.6, val=1.25)
    tr = travertine('tq', 1.5, .7, .15, kind='Object', jitter=True)
    x = np.linspace(-75, 75, 700); y = np.linspace(-6, 130, 620); X, Y = np.meshgrid(x, y, indexing='ij')
    def H(X, Y):
        cx = np.floor(X / 3.1 + .8 * np.sin(np.floor(Y / 5) * 2.1)) * 3.1; cy = np.floor(Y / 2.7 + .7 * np.sin(np.floor(X / 6) * 1.7)) * 2.7
        d = np.hypot(cx * .82 - 3, (cy - 34) * 1.05) + 5.5 * np_fbm(cx, cy, 31, 3, .05)
        lv = np.clip((d - 33) / 4.6, 0, 7); r = np.random.default_rng(4).uniform(0, .35, (400, 400)); j = r[(np.floor(cx).astype(int) % 400), (np.floor(cy).astype(int) % 400)]
        z = (np.floor(lv) + j * (lv > .2)) * 2.7 + np_fbm(X, Y, 6, 4, .5) * .12; near = np.clip((14 - Y) / 6, 0, 1); return z * (1 - near) + near * np_fbm(X, Y, 6, 4, .4) * .15
    Z = H(X, Y); Z = np.where(Z < .5, -.6, Z); o = mesh('pit', [(0, 0, 0)], [], q); update_mesh(o, np.stack([X, Y, Z], -1).reshape(-1, 3), gridfaces(len(x), len(y))); o.data.shade_flat()
    f = mesh('fl', [(-75, -20, .16), (75, -20, .16), (75, 60, .16), (-75, 60, .16)], [(0, 1, 2, 3)], fl)
    hero = load_stone('raw', stone_mat('raw', dust=.1)); HA = -.42; hd = Vector((math.cos(HA), math.sin(HA), 0)); H0 = Vector((1.25, 3.55, .80)); hero.rotation_euler = (0, 0, HA)
    wd = pbr('wood', A.ph_tex('rough_wood'), .8, .02, tint=(.8, .7, .6)); rp = flat('rope', (.33, .25, .14), .95); rolls = []
    for k in range(5): r_ = PR.log('roller', .115, 1.5, k * 70); r_.rotation_mode = 'QUATERNION'; rolls.append((r_, H0 + hd * (-.36 + k * .64)))
    WALK = [((-6.5, 21), (.64, -.77), 1.15), ((12, 24), (-.95, -.30), 1.25), ((-12, 16), (.99, .12), 1.05), ((-1, 33), (.95, .25), 1.2), ((.2, 16.5), (.62, -.78), 1.10), ((17, 19), (-.93, .1), 1.2)]; PICK = [(5, 17, 2.8), (9.5, 21, .4), (3, 27, 1.), (-9, 13, .3), (-4.4, 14.2, -.9), (16, 31, 1.), (6.8, 12.2, 2.3), (-20, 24, 1.)]
    CLEAR = [(p[0] + d[0] * v * k * .75, p[1] + d[1] * v * k * .75) for p, d, v in WALK for k in range(-1, 14)] + [(x_ + math.sin(r_) * q, y_ - math.cos(r_) * q) for x_, y_, r_ in PICK for q in (0, 1.6)]
    rng = np.random.default_rng(8); HW = [PR.hewn(f's{i}', i, (rng.uniform(1.6, 2.4), rng.uniform(.8, 1.2), rng.uniform(.75, .95))) for i in range(5)]; srcs = [put(m_, (0, 0, 0), 0) for m_, _ in HW]
    for i in range(70):
        px, py = rng.uniform(-26, 30), rng.uniform(9, 50); z = float(H(np.array(px), np.array(py)))
        if abs(px - 1) < 3 and py < 12: continue
        if min([(Vector((px, py)) - Vector(q)).length for q in CLEAR]) < 1.9: continue
        o_ = bpy.data.objects.new('blk', srcs[i % 5].data); bpy.context.scene.collection.objects.link(o_); o_.location = (px, py, max(z, .16) + .42); o_.rotation_euler = (0, 0, rng.uniform(0, 3.1))
        if i % 4 == 0: o2 = o_.copy(); bpy.context.scene.collection.objects.link(o2); o2.location.z += .88; o2.rotation_euler.z += .1
    for s_ in srcs: s_.location = (0, 0, -50)
    for i in range(900):                                                            # what the picks leave behind
        px, py = (rng.uniform(-24, 26), rng.uniform(7, 44)); sc_ = min(.75, .10 * rng.pareto(1.5) + .06)
        if min([(Vector((px, py)) - Vector(q)).length for q in CLEAR]) < .5 + sc_ or (abs(px - 1.5) < 5 and py < 8) or (-15 < px < 0 and 15 < py < 26 and sc_ > .4): continue
        o_ = put(HW[i % 5][1], (px, py, max(float(H(np.array(px), np.array(py))), .16) + sc_ * .10), 0, sc_, 'rub'); o_.rotation_euler = tuple(rng.uniform(0, 6.28, 3))
    # the crane: sheer-legs with a treadwheel
    cx, cy = -9., 24.; top = Vector((cx + 5.2, cy - 3, 11.5))
    for dx in (-1.6, 1.6): beam('leg', (cx, cy + dx, 0), top + Vector((0, dx * .15, 0)), .19, wd)
    beam('cross', (cx + .2, cy - 1.6, .5), (cx + .2, cy + 1.6, .5), .15, wd); beam('cross2', (cx + 2.6, cy - 2.2, 5.6), (cx + 2.6, cy - .5, 5.6), .1, wd)
    tm = PR.wheel_mat('tm', (.8, .7, .6)); w1 = PR.cartwheel('tread', 2.1, tm, .55); w1.location = (cx + .9, cy - 2.1, 2.2); w2 = PR.cartwheel('tread2', 2.1, tm, .55); w2.location = (cx + .9, cy - 1.0, 2.2)
    for k in range(20): a = k / 20 * 6.283; beam('slat', (cx + .9 + 1.95 * math.cos(a), cy - 2.1, 2.2 + 1.95 * math.sin(a)), (cx + .9 + 1.95 * math.cos(a), cy - 1.0, 2.2 + 1.95 * math.sin(a)), .05, wd)
    hb = bpy.data.objects.new('hang', srcs[2].data); bpy.context.scene.collection.objects.link(hb)
    beam('stay', top, (cx - 13, cy + 5, 6), .035, rp); beam('stay2', top, (cx - 12, cy - 8, 0), .035, rp); fall = beam('fall', top, top - Vector((0, 0, 6)), .03, rp)
    sk = flat('sk', (.25, .14, .085), .6); C = [weave('c1', (.40, .33, .24)), weave('c2', (.25, .13, .08)), weave('c3', (.52, .46, .36))]; iron = flat('iron', (.05, .045, .04), .5); ws = crowd_of(4, [sk, *C], WORK_POSES[3:], None)
    zg = lambda a, b: max(.16, float(H(np.array(a), np.array(b)))); [put(ws[0], (a, b, zg(a, b)), r) for a, b, r in ((-14, 28, 2), (20, 26, 2))]
    PK = PR.pickaxe(iron)
    for o_ in PK: o_.location = (0, 0, -50)
    def pickaxe(l, r, d): x = Vector((1, 0, 0)); y = d.cross(x); M = Matrix.Translation(Vector(l) - d * .06) @ Matrix((x, y, d)).transposed().to_4x4(); return [(o_.data, M) for o_ in PK]           # the point of it goes in first
    NH = 60; cyW = [cycle(f'wk{i}', C[i], gait, 48, who=i + 1) for i in (0, 2)]; cyH = [cycle(f'hv{i}', C[1 - i], (heave, heave_near)[i], NH, level=1, who=4 * i, fine=.4) for i in (0, 1)]; cyP = [cycle(f'pk{i}', C[2 - i], picking, prop=pickaxe, who=3 + 2 * i) for i in (0, 1)]
    walk = [(put(cyW[i % 2].body(), (*p, 0), 0), Vector((*p, 0)), Vector((*d, 0)).normalized(), v, i * .37) for i, (p, d, v) in enumerate(WALK)]; pick = []; side = Vector((-hd.y, hd.x, 0)); push = [(put(cyH[i].body(), (0, 0, 0), HA + math.pi / 2), side * sg * .36) for i, sg in enumerate((-1, 1))]
    for i, (a, b, r) in enumerate(PICK): pick.append((put(cyP[i % 2].body(), (a, b, zg(a, b)), r), i * .31, 1.75 + .13 * (i % 4))); q = bpy.data.objects.new('wk', srcs[i % 5].data); bpy.context.scene.collection.objects.link(q); a += math.sin(r) * 1.62; b -= math.cos(r) * 1.62; q.location = (a, b, zg(a, b) + .42); q.rotation_euler = (0, 0, r)
    def upd(f):
        s_ = f / FPS; h = 5.2 + 1.3 * smooth(s_ / 9); sw = .10 * math.sin(s_ * .8)
        hb.location = (top.x + sw, top.y, h); hb.rotation_euler = (0, .03 * math.sin(s_), .5 + s_ * .05); fall.location = (top.x + sw / 2, top.y, (top.z + h + .5) / 2); fall.scale = (1, 1, (top.z - h - .5) / 6)
        for w in (w1, w2): w.rotation_euler = (0, s_ * .35, 0)
        for i, (o_, p, d, v, ph) in enumerate(walk): x_ = v * s_; q = p + d * x_; k_ = (x_ / STRIDE + ph) * 48; cyW[i % 2].show(o_, round(k_) % 48); q += d * (round(k_) - k_) / 48 * STRIDE; o_.location = (q.x, q.y, zg(q.x, q.y)); o_.rotation_euler = (0, 0, math.atan2(d.y, d.x) + math.pi / 2)
        for i, (o_, ph, T_) in enumerate(pick): cyP[i % 2].show(o_, int(((s_ / T_ + ph) % 1) * 24))
        D = .16 * s_ + .022 * math.sin(s_ * 2 * math.pi / 1.7) + .05; hero.location = H0 + hd * D; ph = D / HEAVE                  # it goes in heaves, on rollers that travel half as fast
        for r_, p in rolls: c = p + hd * D / 2; r_.location = (c.x, c.y, .275); r_.rotation_quaternion = Quaternion(side, D / 2 / .115) @ Euler((math.pi / 2, 0, HA)).to_quaternion()
        for i, (o_, off) in enumerate(push): k_ = (ph + i * .43) * NH; cyH[i].show(o_, round(k_) % NH); c = hero.location - hd * (1.0 + GRASP[i] - (round(k_) - k_) / NH * HEAVE) + off; o_.location = (c.x, c.y, .16)
    camera([(-1.6, -3.4, .95), (-1.2, -3.1, 1.6), (-.7, -3.3, 2.6)], [(1.7, 9, 1.8), (1.5, 9.5, 1.8), (1.0, 9.5, 1.6)], [27, 26], fstop=8, focus=(1.3, 3.4, .8), shake=.003)
    return dict(update=upd, spp=14)

# ------------------------------------------------------------------ 08a  set in the wall
def _wall_set(age=0., stage='marked', holes=False, tone_seed=3, open_arch=False):
    """The second ring: our stone sits above the keystones of an arch, neighbours either side. y- is outward here."""
    m = travertine('wall', 1.5, .8, age, kind='Object', jitter=True, bump=.014)
    rng = np.random.default_rng(tone_seed); sx, sy, sz = 2.0, .9, .8; J = .012
    out = []
    for r in range(-1, 4):
        off = 0 if r % 2 == 0 else 1.0
        for k in range(-4, 5):
            if r == 0 and k == 0: continue
            x = k * (sx + J) + off + (0 if r % 2 == 0 else J)
            if r < 0: continue
            b = stone_block(f'n{r}_{k}', (sx, sy, sz), m, 30, .010, .014 + .02 * age, int(rng.integers(1e4)), bevel=.012); b.location = (x, rng.uniform(-.012, .012), r * (sz + J)); out.append(b)
    if os.path.exists(f'{A.WORK}/stone/wall_0.npz'):              # what the lens sees of them is sculpted like our own stone, not painted: real pits, real chips
        ms = [stone_mat(f'wall{i}', age=max(age, .15), val=v_, grit=.7) for i, v_ in enumerate((.94, 1.03, .86))]; src = [load_stone(f'wall_{i}', ms[i]) for i in range(3)]; q_ = np.random.default_rng(tone_seed + 40); last = -1
        def sculpt(b, dy=0.):
            nonlocal last; i = int(q_.integers(3)); i = (i + 1) % 3 if i == last else i; last = i; o = bpy.data.objects.new(b.name + '_f', sd_[i]); bpy.context.scene.collection.objects.link(o); o.location = b.location; o.location.y += dy; o.rotation_euler.y = math.pi * int(q_.integers(2)); o.scale.x = (-1, 1)[int(q_.integers(2))]; out.append(o); b.location.y += .05; b.scale = (.985, .96, .975)
        sd_ = [o.data for o in src]
        for b in list(out):
            if abs(b.location.x) <= 7.5: sculpt(b)
        [bpy.data.objects.remove(o) for o in src]
    # voussoirs under our course
    R = 3.0; cz = -.40 - J - .95 - R; fine = os.path.exists(f'{A.WORK}/stone/arch_0.npz') and os.path.exists(f'{A.WORK}/stone/wall_0.npz')
    if fine: av = [load_stone(f'arch_{i}', ms[i]) for i in range(3)]; last = -1
    for k in range(-7, 8):
        if fine: i = int(q_.integers(3)); i = (i + 1) % 3 if i == last else i; last = i; o = bpy.data.objects.new('v', av[i].data); bpy.context.scene.collection.objects.link(o); o.location = (0, 0, cz); o.rotation_euler.y = k * .165; o.scale.x = (-1, 1)[int(q_.integers(2))]; out.append(o); continue
        a0, a1 = (k - .5) * .165, (k + .5) * .165; b = Blocks(); q = lambda a, r_, y: (r_ * math.sin(a), y, cz + r_ * math.cos(a)); D = .47
        b.hexa([q(a0, R, -D), q(a1, R, -D), q(a1, R + .95, -D), q(a0, R + .95, -D), q(a0, R, .45), q(a1, R, .45), q(a1, R + .95, .45), q(a0, R + .95, .45)]); V, F, I, C = b.arrays()
        o = mesh('v', [(0, 0, 0)], [], m); set_mesh(o, V, F); bv = o.modifiers.new('b', 'BEVEL'); bv.width = .02; bv.segments = 2; out.append(o)
    if fine: [bpy.data.objects.remove(o) for o in av]
    for r in range(-6, 0):                                    # spandrel courses either side of the arch
        for sg in (-1, 1):
            zb = r * (sz + J); y_ = zb + .4 - cz; xi = math.sqrt(max(0, (R + .95) ** 2 - max(0, y_ - .0) ** 2)) if y_ < R + .95 else 0
            x = xi + 1.0
            while x < 9: b = stone_block('sp', (sx, .86, sz), m, 26, .010, .014, int(rng.integers(1e4)), bevel=.012); b.location = (sg * x, .03, zb); x += sx + J; sculpt(b, .05) if fine else None
    for r in range(-1, 4):                                    # the backing course, a hand's breadth behind
        for k in range(-4, 5): b = stone_block('bk', (sx, .8, sz), m, 22, .012, .02, int(rng.integers(1e4)), bevel=.014); b.location = (k * (sx + J) + (.5 if r % 2 else -.4), .90, r * (sz + J) - .06)
    core = mesh('core', [(-9, 1.2, -9), (9, 1.2, -9), (9, 1.2, 5), (-9, 1.2, 5)], [(0, 1, 2, 3)], flat('dk', (.03, .025, .02), .9)); core.hide_render = open_arch
    return m, out

def s08a():
    frames(int(6.5 * FPS)); N = bpy.context.scene.frame_end
    world_hdri('kloofendal_43d_clear_puresky', .42, 1.2); s = sun(40, 0, 6., (1, .87, .70), .5); s.rotation_euler = Vector((.62, .60, -.66)).to_track_quat('-Z', 'Y').to_euler()
    m, nb = _wall_set()
    for o in list(nb):
        if o.name.startswith('n') and (o.name[1] in '123' or o.name.startswith('n0_1') or o.name.startswith('n0_2') or o.name.startswith('n0_3') or o.name.startswith('n0_4')): bpy.data.objects.remove(o)
    hero = load_stone('marked', stone_mat('m', dust=.08)); rope = flat('rope', (.40, .30, .17), .95); iron = flat('iron', (.09, .085, .08), .45, Metallic=.8)
    rs = []
    for x in (-.55, .55):                                # a sling right round the stone, and its two legs up to the hook
        H = taut(hero, x, .015); top = max(q[2] for q in H); fr = min((q for q in H if q[2] > top - .05), key=lambda q: q[1]); bk = max((q for q in H if q[2] > top - .05), key=lambda q: q[1]); rs += [ropeline('r', H, .015, rope, True), ropeline('r', [fr, (0, 0, 2.2)], .015, rope), ropeline('r', [bk, (0, 0, 2.2)], .015, rope)]
    rs.append(ropeline('r', (( 0, 0, 2.2), (0, 0, 4.5)), .022, rope)); par = obj('H', None); hero.parent = par
    for r in rs: r.parent = par
    sk = skin_mat(); cloth = weave('cl', (.36, .27, .18)); man, body, J = figure('setter', 'male', sk, 2, tunic=cloth); man.location = (2.08, -.30, -.42 + .0); man.rotation_euler = (0, 0, math.radians(-90))
    pose(man, {'spine': (24, 0, 0), 'chest': (12, 0, 0), 'head': (-5, 0, 0), 'thigh.L': (-35, 0, 0), 'shin.L': (30, 0, 0), 'thigh.R': (22, 0, 0)}); tl, tr = obj('a', None), obj('b', None); ik(man, 'L', tl); ik(man, 'R', tr); pose(man, {'hand': (-45, 0, 0)})
    sl = stone_block('ledge', (2.0, .9, .8), m, 30, .010, .014, 77, bevel=.012); sl.location = (2.012, 0, -.812)
    def upd(f):
        t = f / FPS; land = 4.3; h = .62 * (1 - smooth(t / land)) if t < land else 0
        if t >= land: h = .006 * math.exp(-(t - land) * 9) * abs(math.cos((t - land) * 26))
        sw = .035 * math.sin(t * 1.5) * min(1, h / .25)
        par.location = (sw, 0, h); par.rotation_euler = (0, 0, .025 * math.sin(t * 1.1) * min(1, h / .3))
        tl.location = (1.13 + sw, -.18, h + .22); tr.location = (1.13 + sw, .18, h + .24)
    camera([(-1.35, -2.75, -.10), (-.95, -2.55, .02)], [(-.34, 0, .24), (-.24, 0, .08)], [36, 38], fstop=5.6, focus=(0, -.45, .1), shake=.004)
    return dict(update=upd, spp=14)

# ------------------------------------------------------------------ 08  a building rises
WHO08 = (0, 1, 8, 3, 4, 5)                                      # six different men, one of them bald
def s08():
    frames(int(11 * FPS)); N = bpy.context.scene.frame_end
    w = world_hdri('kloofendal_43d_clear_puresky', .40, .6); sn = sun(20, 0, 5.5, (1, .84, .64), .7)
    bays = [i % 80 for i in range(51, 90)]
    V, F, I, C, T = ring(bays); nB = len(C); rng = np.random.default_rng(2); Vi, Fi, Ii, Ci, Ti = inner_ring(bays)
    ang = np.arctan2(C[:, 1], C[:, 0]); birth = C[:, 2] / 48.5 + .10 * np_fbm(ang * 6, C[:, 2] * 0, 3, 3, 1.) * np.clip(1.2 - C[:, 2] / 48.5, 0, 1) + rng.uniform(0, .018, nB)
    lo, hi = birth.min(), birth.max(); birth = (birth - lo) / (hi - lo) * 7.6 + .15
    r2 = np.random.default_rng(12); a2 = np.arctan2(Ci[:, 1], Ci[:, 0]); b2 = Ci[:, 2] / 48.5 + .10 * np_fbm(a2 * 6, Ci[:, 2] * 0, 3, 3, 1.) * np.clip(1.2 - Ci[:, 2] / 48.5, 0, 1) + r2.uniform(0, .018, len(Ci)); b2 = np.maximum(.15, (b2 - lo) / (hi - lo) * 7.6 + .15 - .12)          # the inside goes up with the outside
    F = np.concatenate([F, Fi + len(V)]); I = np.concatenate([I, Ii + nB]); V = np.concatenate([V, Vi]); T = np.concatenate([T, Ti]); birth = np.concatenate([birth, b2])
    Vf, Ff, If, Cf, Tf = top_floor(bays); b3 = 6.0 + .5 * np.random.default_rng(13).random(len(Cf))          # the gallery floor behind the top wall
    F = np.concatenate([F, Ff + len(V)]); I = np.concatenate([I, If + len(birth)]); V = np.concatenate([V, Vf]); T = np.concatenate([T, Tf]); birth = np.concatenate([birth, b3])
    tr = travertine('tr', 1.8, .5, 0., blocks='tone', bump=.015, kind='World'); o = mesh('ring', [(0, 0, 0)], [], tr)
    VI = birth[I]; FB = birth[I[F[:, 0]]]
    mass = inner_mass(0.1, mat=flat('mass', (.10, .082, .062), .95), n=200, back=14.2); mv = np.zeros(len(mass.data.vertices) * 3); mass.data.vertices.foreach_get('co', mv); mv = mv.reshape(-1, 3); prof = np.array([0, 1, 1, .2, .2, 0]); PH = np.tile([0, 37, 37.5, 4, 4, 0], len(mv) // 6)
    grid('g', 700, 700, 2, 2, None, pbr('gr', A.ph_tex('dry_ground_rocks'), 7, .05, 'World', sat=.6, val=1.2, tint=(1.05, .97, .85)))
    P0, T0, N0 = bay_frame(70); P0, T0, N0 = Vector(P0), Vector(T0), Vector(N0)
    wd = pbr('wood', A.ph_tex('rough_wood'), 1.2, .02, tint=(.8, .7, .6))
    r3 = np.random.default_rng(31); srcs = [put(PR.hewn(f's{i}', i, (r3.uniform(1.7, 2.3), r3.uniform(.85, 1.1), .86))[0], (0, 0, 0), 0) for i in range(5)]          # the same scanned stone as in the quarry
    piles = []
    for i in range(46):
        p = P0 + N0 * rng.uniform(16, 44) + T0 * rng.uniform(-42, 42); piles.append(p); q = bpy.data.objects.new('b', srcs[i % 5].data); bpy.context.scene.collection.objects.link(q); q.location = (p.x, p.y, .42); q.rotation_euler = (0, 0, rng.uniform(0, 3))
        if i % 3 == 0: q2 = q.copy(); bpy.context.scene.collection.objects.link(q2); q2.location.z = 1.28; q2.rotation_euler.z += .2
    for s in srcs: s.location = (0, 0, -40)
    # scaffolding climbs with the wall
    sc_ = []
    for i in range(51, 90):
        P, Tn, Nn = [Vector(q) for q in bay_frame(i)]
        for L in range(8):
            z0 = L * 5.6; bt = 7.6 * (z0 + 1) / 52 - .25; a = P + Nn * 3.1 - Tn * 3.3
            for u in (0, 3.4): 
                q = beam('pole', a + Tn * u + Vector((0, 0, z0)), a + Tn * u + Vector((0, 0, z0 + 5.9)), .10, wd); sc_.append((q, bt, L))
            sc_.append((beam('led', a + Vector((0, 0, z0 + 5.5)), a + Tn * 6.8 + Vector((0, 0, z0 + 5.5)), .08, wd), bt + .1, L))
            if (i + L) % 2: sc_.append((beam('br', a + Vector((0, 0, z0)), a + Tn * 3.4 + Vector((0, 0, z0 + 5.5)), .06, wd), bt + .15, L))
            pl = beam('plank', a + Vector((0, 0, z0 + 5.62)) - Nn * .7, a + Tn * 6.8 + Vector((0, 0, z0 + 5.62)) - Nn * .7, .42, wd, True); pl.scale = (.12, 1.4, 1); sc_.append((pl, bt + .2, L))
    # the years run, and so do the people: whole bodies on real errands between the piles and the wall, at three times life
    CC = [weave('c1', (.40, .33, .24)), weave('c2', (.19, .090, .065)), weave('c3', (.52, .46, .36)), weave('c4', (.22, .20, .17)), weave('c5', (.30, .24, .16)), weave('c6', (.46, .42, .36))]; cy = [cycle(f'wk{i}', CC[i], gait, 48, who=w, fine=.10) for i, w in enumerate(WHO08)]; TT = np.arange(0, N / FPS, 1 / 12)
    men = []; ways = []; tries = 0
    while len(men) < 44 and tries < 40000:
        tries += 1; a = P0 + N0 * rng.uniform(7, 50) + T0 * rng.uniform(-40, 40); h = rng.uniform(0, 6.283); d = (N0 * math.cos(h) + T0 * math.sin(h)).normalized(); L = rng.uniform(9, 24); b = a + d * L; nb = (b - P0).dot(N0)
        if not 6 < nb < 52 or abs((b - P0).dot(T0)) > 44: continue
        if min((q - (a + d * min(L, max(0, (q - a).dot(d))))).length for q in piles) < 1.75: continue           # nobody walks through a stone
        v_, ph = rng.uniform(3.2, 4.6), rng.uniform(0, 100); x = np.mod(TT * v_ + ph, 2 * L); W = np.array(a)[None, :2] + np.array(d)[None, :2] * np.where(x > L, 2 * L - x, x)[:, None]
        if any(np.hypot(*(W - w).T).min() < 1.15 for w in ways): continue                                      # and nobody through another man
        ways.append(W); men.append((put(cy[len(men) % len(cy)].body(), a, 0), a, d, L, v_, ph))
    masts = []
    for i in range(51, 90):
        P, Tn, Nn = [Vector(q) for q in bay_frame(i)]
        for u in (-.62, 0, .62): masts.append(beam('mast', P + Nn * 1.25 + Tn * (u * 3.4) + Vector((0, 0, 43)), P + Nn * 1.25 + Tn * (u * 3.4) + Vector((0, 0, 53.)), .16, wd))
    def upd(f):
        t = f / FPS; age = t - VI; k = np.clip(age / .32, 0, 1); drop = (1 - k * k * (3 - 2 * k)) * 3.2
        keep = FB <= t; v = V.copy(); v[:, 2] += drop * (age > 0)
        used = age > 0; re = np.cumsum(used) - 1; set_mesh(o, v[used], re[F[keep]], {'tone': T[used]}) if keep.any() else None
        h = np.clip((t - .5) / 7.3, 0.01, 1); m2 = mv.copy(); m2[:, 2] = PH * h; mass.data.vertices.foreach_set('co', m2.astype(np.float32).ravel()); mass.data.update()
        for i, (q, b, L) in enumerate(sc_): q.hide_render = not (b < t < 8.15 + .13 * (7 - L) + .012 * (i * 37 % 11))          # it stands until the wall is up, then comes down from the top
        for i, (q, a, d, L, v_, ph) in enumerate(men):
            x = (t * v_ + ph) % (2 * L); back = x > L; dd = -d if back else d; p = a + d * (2 * L - x if back else x); k_ = x / STRIDE * 48; q.location = p + dd * (round(k_) - k_) / 48 * STRIDE; q.rotation_euler = (0, 0, math.atan2(dd.x, -dd.y)); cy[i % len(cy)].show(q, round(k_) % 48); q.hide_render = t > 8.3 + i * .04 and i % 4 != 0
        for i, q in enumerate(masts): q.hide_render = t < 8.0 + .008 * (i * 37 % 100)
        a = smooth(t / 10.5); el = 13 + 42 * math.sin(math.pi * (.08 + .74 * a)); az = lerp(-95, 62, a); base = math.atan2(-N0.y, -N0.x)
        d = Vector((math.cos(base + math.radians(az)) * math.cos(math.radians(el)), math.sin(base + math.radians(az)) * math.cos(math.radians(el)), -math.sin(math.radians(el)))); sn.rotation_euler = d.to_track_quat('-Z', 'Y').to_euler(); sn.data.energy = sn['k'] * 5.5; sn.data.color = (1, lerp(.70, .88, math.sin(math.pi * a)), lerp(.45, .72, math.sin(math.pi * a)))
        if N < 0: pass
    c0 = P0 + N0 * 60 - T0 * 30; c1 = P0 + N0 * 82 + T0 * 4; c0.z = 2.2; c1.z = 3.2
    l0 = P0 + Vector((0, 0, 13)); l1 = P0 - N0 * 20 - T0 * 2 + Vector((0, 0, 24.5))
    camera([c0, c1], [l0, l1], [24, 24], fstop=None)
    return dict(update=upd, spp=12)

# ------------------------------------------------------------------ 09 / 10  the arena
def _sand(mat_only=False):
    m = pbr('sand', A.ph_tex('coast_sand_02'), 3.2, .05, 'World', tint=(1.10, 1.0, .82), sat=.6, val=1.5, var=.12); return m

def _co(o): v = np.empty(len(o.data.vertices) * 3, np.float32); o.data.vertices.foreach_get('co', v); return v.reshape(-1, 3)
def _lighter(o, faces):
    """a museum scan with no more faces than the picture can show (worked out once, then remembered)"""
    n = len(o.data.polygons)
    if n <= faces: return o
    p = f'{A.WORK}/lite/{o.name.split(".")[0]}_{n}_{faces}.npz'; ms = list(o.data.materials)
    if not os.path.exists(p):
        m = o.modifiers.new('d', 'DECIMATE'); m.ratio = faces / n; bpy.context.view_layer.update(); me = bpy.data.meshes.new_from_object(o.evaluated_get(bpy.context.evaluated_depsgraph_get())); o.modifiers.clear(); me.calc_loop_triangles(); v = np.empty(len(me.vertices) * 3, np.float32); me.vertices.foreach_get('co', v); f = np.empty(len(me.loop_triangles) * 3, np.int32); me.loop_triangles.foreach_get('vertices', f); os.makedirs(os.path.dirname(p), exist_ok=True); np.savez(p + '.tmp.npz', v=v.reshape(-1, 3), f=f.reshape(-1, 3)); os.replace(p + '.tmp.npz', p)
    z = np.load(p); me = bpy.data.meshes.new(o.name); me.from_pydata(z['v'], [], z['f']); me.update(); [me.materials.append(q) for q in ms]; o.data = me; return o

def _armik(ar, side, W, pole, R3=None):
    """bring a wrist to W (world) with the elbow towards pole (world direction); R3 turns the hand (world, from rest). returns how far short the arm fell"""
    from people import _rq
    B = ar.data.bones; g = lambda n: B[n + side]; I = ar.matrix_world.inverted(); J = I.to_3x3().normalized(); pb = ar.pose.bones['uarm.' + side]; S = pb.head.copy(); pa = pb.parent; Rp = (pa.matrix @ pa.bone.matrix_local.inverted()).to_3x3().normalized()
    H, K, F = g('uarm.').head_local, g('farm.').head_local, g('hand.').head_local; L1, L2 = (K - H).length, (F - K).length; d = I @ W - S; D = max(.12, min(d.length, .985 * (L1 + L2))); short = d - d.normalized() * D; u = d.normalized(); p = J @ Vector(pole); p = (p - u * p.dot(u)).normalized()
    a = (L1 * L1 - L2 * L2 + D * D) / (2 * D); K2 = S + u * a + p * math.sqrt(max(0, L1 * L1 - a * a)); A2 = S + u * D; q0 = (F - K).normalized(); p0 = Vector((0, 1, 0))
    def fr(y, z): y = y.normalized(); z = (z - y * z.dot(y)).normalized(); return Matrix((y.cross(z), y, z)).transposed()
    R1 = fr(K2 - S, p) @ fr(K - H, p0).transposed(); R2 = fr(A2 - K2, p) @ fr(F - K, p0).transposed(); par = Rp
    for n, R in (('uarm.', R1), ('farm.', R2), ('hand.', J @ R3 if R3 is not None else R2)): r = _rq(ar, n + side); ar.pose.bones[n + side].rotation_quaternion = r.inverted() @ (par.transposed() @ R).to_quaternion() @ r; par = R
    return ar.matrix_world.to_3x3() @ short

def _turnhand(ar, side, D, n):
    """rotation (world, from rest) that points the fingers along D with the palm facing n"""
    B = ar.data.bones; fr = lambda d, p: Matrix((d, p, d.cross(p))).transposed(); d0 = (B['hand.' + side].tail_local - B['hand.' + side].head_local).normalized(); ip = B['index0.' + side].head_local - B['pinky0.' + side].head_local; n0 = d0.cross(ip) * (1 if side == 'L' else -1); n0 = (n0 - d0 * n0.dot(d0)).normalized()
    D = Vector(D).normalized(); n = Vector(n); n = (n - D * n.dot(D)).normalized(); return fr(D, n) @ fr(d0, n0).transposed()

def _bear(ar, gear):
    """the long shield in the left hand: held before him, swung out to his left when the sword goes past it, driven back when it is struck. The arm follows the shield"""
    ar_m = ar.matrix_world.to_3x3(); F = ar_m @ Vector((0, -1, 0)); F.z = 0; F.normalize(); L = Vector((-F.y, F.x, 0)); Z = Vector((0, 0, 1)); cb = ar.pose.bones['chest']; C = ar.matrix_world @ cb.head; Q = (ar.matrix_world @ cb.matrix @ cb.bone.matrix_local.inverted()).to_3x3(); cf = Q @ Vector((0, -1, 0)); up = Q @ Z; lean = math.atan2(up.dot(F), up.z)
    tw = math.degrees(math.atan2(cf.dot(L), Vector((cf.x, cf.y, 0)).dot(F))); w = max(smooth((tw + 12) / 34), gear['swing']); k = gear['knock']; mx = lambda a, b: a + (b - a) * w; fd = gear['fdL']
    if gear['ground']:                             # the fight is over: it stands on the sand, his hand on its rim
        n = (L * .93 + F * .36).normalized(); c = C + L * .455 + F * .10; c.z = .53; tilt = -.07; grip = Vector((0, .02, .53))
    else:
        n = (F * mx(1., .86) + L * mx(-.06, .50)).normalized(); c = C + F * (mx(.50, .47) - .07 * k) + L * mx(.13, .47) + Z * mx(-.02, .02); tilt = mx(.10, .16) * (lean / .5) - .16 * k; c.z = max(c.z, .60); grip = Vector((0, .065, 0))
    z = (Z + n * tilt).normalized(); n = (n - z * n.dot(z)).normalized(); x = n.cross(z); M = Matrix((x, -n, z)).transposed().to_4x4(); M.translation = c; ip = -L if gear['ground'] else -x if x.dot(L) > 0 else x
    if gear['ground']: ip = F
    for _ in range(2):
        bar = M @ grip; D = (Vector((0, 0, -1)) if gear['ground'] else (n * .80 - Z * .60)).normalized(); D = (D - ip * D.dot(ip)).normalized(); pn = D.cross(ip); s_ = _armik(ar, 'L', bar - D * fd[0] - pn * fd[1], L * .55 - Z * .75 - F * .35, _turnhand(ar, 'L', D, pn))
        if s_.length < .002: break
        if not gear['ground']: M.translation -= s_
    gear['shield'].matrix_world = M

ARMS = [(0, b) for b in ('uarm.L', 'farm.L', 'hand.L', 'uarm.R', 'farm.R', 'hand.R')] + [(1, b) for b in ('uarm.R', 'farm.R', 'hand.R')]
def _keep(men, rows, bones=ARMS):
    """what the arms did, frame by frame, written down as keys: a pose that is only set by hand is lost when the picture is made"""
    for k, (m, b) in enumerate(bones):
        pb = men[m].pose.bones[b]; p = None
        for i, row in enumerate(rows): q = row[k]; q = -q if p is not None and q.dot(p) < 0 else q; p = q; pb.rotation_quaternion = q; pb.keyframe_insert('rotation_quaternion', frame=i + 1)
def _keep_shield(A1, hold, N, b=ARMS[:3]):
    sc = bpy.context.scene; rows = []
    for f in range(1, N + 2): sc.frame_set(f); hold(); rows.append([A1.pose.bones[k].rotation_quaternion.copy() for _, k in b])
    _keep((A1,), rows, b)

def _gladiators():
    sk = skin_mat((.33, .18, .11), .4); br = PR.bronze(k=.72); st = flat('steel', (.27, .26, .245), .44, Metallic=.92); lc = flat('loin', (.45, .10, .06), .85); sh = flat('scutum', (.38, .05, .035), .5)
    A1, B1, _ = figure('sec', 'male', sk, 2); A2, B2, _ = figure('ret', 'male', sk, 2); FC.face(A2, B2, 'male', 23, (.018, .011, .007), .2, 'short', .8, FC.skin('retsk', (.36, .195, .12), (.018, .011, .007), .35)); B1.data.materials.clear(); B1.data.materials.append(FC.skin('secsk', (.29, .155, .095), dust=.35))
    gear = {}
    # secutor: smooth helmet with a low crest, long shield, short sword
    # helmet and sword are museum scans (CC0): a ridged closed steel cap and a worn iron blade, set in the body's own space
    gear['helm'] = real_model('helm', A.objaverse('sallet'), Matrix.Translation((0, .012, 1.688)) @ Matrix.Scale(.0108, 4)); gear['crest'] = obj('crest', None)
    # the long shield: a real modelled wooden one (boards, iron rim, clamps, back braces) brought to the Roman outline, and a boss that a smith really hammered (Hunt Museum scan)
    gear['shield'] = s_ = PR.scutum()
    bo = _lighter(real_model('boss', A.objaverse('boss')), 90000); v_ = _co(bo); v_ -= (v_.max(0) + v_.min(0)) / 2; r_ = np.hypot(v_[:, 0], v_[:, 2]); v_ /= r_.max(); r_ /= r_.max()
    if np.median(v_[r_ < .3, 1]) > np.median(v_[r_ > .9, 1]): v_[:, [0, 1]] *= -1
    v_[:, 1] *= 1.35; v_[:, 1] -= np.median(v_[r_ > .9, 1]); v_ *= .155; v_[:, 1] += .95 * v_[:, 0] ** 2 - .014; bo.data.vertices.foreach_set('co', v_.astype(np.float32).ravel()); bo.data.update(); bo.data.materials.clear(); bo.data.materials.append(br); bo.data.polygons.foreach_set('material_index', [0] * len(bo.data.polygons)); bo.data.shade_smooth(); bo.parent = s_
    sw = real_model('sword', A.objaverse('sword'), Matrix(((0, 1, 0, 0), (-1, 0, 0, 0), (0, 0, 1, 0), (0, 0, 0, 1)))); v_ = np.empty(len(sw.data.vertices) * 3, np.float32); sw.data.vertices.foreach_get('co', v_); v_ = v_.reshape(-1, 3); v_ -= (v_.max(0) + v_.min(0)) / 2; k_ = .70 / (v_[:, 1].max() - v_[:, 1].min()); v_ *= k_; v_[:, 0] *= 1.25; v_[:, 1] += .35 - .10; sw.data.vertices.foreach_set('co', v_.ravel()); sw.data.update(); sw.data.materials.clear(); sw.data.materials.append(st); sw.data.polygons.foreach_set('material_index', [0] * len(sw.data.polygons)); gear['sword'] = sw
    # the trident: an ash pole, a forged yoke, and three javelin heads dug out of the ground (Wirtualne Muzea Malopolski scan)
    wd = pbr('shaft', A.ph_tex('rough_wood'), .5, .004, 'Object', tint=(.95, .78, .58), val=.9, var=.2, rot=(0, 0, math.pi / 2)); V = []; m_ = 14
    for k in range(61):
        t = k / 60; r_ = .0165 + .0025 * math.sin(t * 9) + .0015 * math.sin(t * 31); V += [(r_ * math.cos(6.2832 * i / m_) + .006 * math.sin(t * 5), -.9 + 2. * t, r_ * math.sin(6.2832 * i / m_) + .005 * math.sin(t * 7 + 1)) for i in range(m_)]
    gear['trident'] = tr_ = mesh('trident', V, [(k * m_ + i, (k + 1) * m_ + i, (k + 1) * m_ + (i + 1) % m_, k * m_ + (i + 1) % m_) for k in range(60) for i in range(m_)] + [tuple(range(m_)), tuple(range(60 * m_ + m_ - 1, 60 * m_ - 1, -1))], wd, True)
    ja = _lighter(real_model('prong', A.objaverse('javelin')), 14000); v_ = _co(ja); v_[:, :2] -= np.median(v_[:, :2], axis=0); v_[:, 2] -= v_[:, 2].min(); v_ = np.stack([v_[:, 0], v_[:, 2], -v_[:, 1]], 1) / v_[:, 2].max(); ja.data.vertices.foreach_set('co', (v_ * (.42 * 1.15, .42, .42 * 1.15)).astype(np.float32).ravel()); ja.data.update(); ja.data.materials.clear(); ja.data.materials.append(st); ja.data.polygons.foreach_set('material_index', [0] * len(ja.data.polygons)); ja.data.shade_smooth()
    for i, (x, y) in enumerate(((0, 1.05), (-.105, 1.10), (.105, 1.10))):
        q = ja if i == 0 else ja.copy()
        if i: bpy.context.scene.collection.objects.link(q)
        q.location = (x, y, 0); q.scale = (1, 1 if i == 0 else .82, 1); q.parent = tr_
    cu = bpy.data.curves.new('yoke', 'CURVE'); cu.dimensions = '3D'; cu.bevel_depth = .011; sp = cu.splines.new('POLY'); sp.points.add(20); [setattr(p, 'co', (.105 * math.sin(a), 1.13 - .11 * math.cos(a), 0, 1)) for p, a in zip(sp.points, np.linspace(-math.pi / 2, math.pi / 2, 21))]; cu.materials.append(st); q = bpy.data.objects.new('yoke', cu); bpy.context.scene.collection.objects.link(q); q.parent = tr_
    # galerus: a beaten bronze shield (scan), cut down and bent round the shoulder; its face looks along -y, its height is z
    ga = real_model('galerus', A.objaverse('yetholm')); v_ = np.empty(len(ga.data.vertices) * 3, np.float32); ga.data.vertices.foreach_get('co', v_); v_ = v_.reshape(-1, 3); v_ -= (v_.max(0) + v_.min(0)) / 2; e_ = np.argsort(np.ptp(v_, axis=0)); print('yetholm', np.ptp(v_, axis=0), e_)
    v_ = v_[:, [e_[1], e_[0], e_[2]]] / np.ptp(v_[:, e_[2]]); x_, y_, z_ = v_[:, 0] * .38, v_[:, 1] * .38, v_[:, 2] * .50; v_ = np.stack([x_, y_ + 2.4 * x_ ** 2 + .5 * np.maximum(z_, 0) ** 2, z_], 1); ga.data.vertices.foreach_set('co', v_.astype(np.float32).ravel()); ga.data.update(); ga.data.materials.clear(); ga.data.materials.append(br); ga.data.polygons.foreach_set('material_index', [0] * len(ga.data.polygons)); ga.data.shade_smooth(); gear['galerus'] = ga
    # subligaculum: a pleated wrap of madder-dyed linen under a broad leather belt (scanned weave, scanned hide)
    dye = [pbr('madder', A.ph_tex('rough_linen'), .55, .004, 'Object', sat=0., val=1.5, tint=(.27, .046, .030), var=.35, dirt=.45), pbr('ochre', A.ph_tex('rough_linen'), .55, .004, 'Object', sat=.3, val=1.35, tint=(.62, .46, .27), var=.35, dirt=.5)]; hide = pbr('belt', A.ph_tex('brown_leather'), .5, .003, 'Object', val=.8, var=.3, dirt=.3)
    for w_, ar in enumerate((A1, A2)):
        k, m = 144, 24; a = np.linspace(0, 2 * np.pi, k, endpoint=False)[None]; u = np.linspace(0, 1, m)[:, None]; s_ = 3.1 * w_
        rx = np.interp(u, [0, .30, .62, 1], [.170, .200, .232, .252]); ry = np.interp(u, [0, .30, .62, 1], [.128, .156, .176, .190])
        ph = 13 * a + 1.5 * np.sin(2 * a + s_) + .9 * np.sin(3 * a + 1 + s_) + .5 * u; pl = 1 - 2 * np.abs(np.sin(ph / 2)) ** .7; fd = u ** .8 * (.016 * pl + .009 * np.sin(29 * a + 4 * u + s_) * u) + .003 * np.sin(41 * a + 9 * u)
        z = 1.035 - .355 * u + u * (.016 * np.sin(3 * a + s_) + .010 * np.sin(7 * a + 1)) - .012 * u * pl; V = np.stack([(rx + fd) * np.cos(a), .01 + (ry + fd) * np.sin(a), np.broadcast_to(z, (m, k))], -1).reshape(-1, 3)
        bd = (B1, B2)[w_]; C = _co(bd).astype(float); from mathutils.kdtree import KDTree
        nb = {g.index: g.name for g in bd.vertex_groups}; ring = C[(np.abs(C[:, 2] - 1.018) < .045) & (np.abs(C[:, 0]) < .24)]; ang = np.arctan2(ring[:, 1] - .01, ring[:, 0]); rr = np.hypot(ring[:, 0], ring[:, 1] - .01); a0 = a[0]
        wr = np.array([np.percentile(q, 92) if len(q := rr[np.abs((ang - x + np.pi) % (2 * np.pi) - np.pi) < .22]) else .16 for x in a0]); wr = np.mean([np.roll(wr, i) for i in range(-5, 6)], 0) + .006; r0 = np.hypot(rx[0] * np.cos(a0), ry[0] * np.sin(a0)); fit = wr[None] / r0[None]; sw_ = 1 + (fit - 1) * (1 - u) ** 1.5; V[:, 0] *= sw_.ravel(); V[:, 1] = .01 + (V[:, 1] - .01) * sw_.ravel()
        kd = KDTree(len(C)); [kd.insert(c, i) for i, c in enumerate(C)]; kd.balance()
        def skin_of(p):
            W = {}; near = kd.find_n(p, 6)
            for _, i, d in near:
                for g in bd.data.vertices[i].groups: W[nb[g.group]] = W.get(nb[g.group], 0) + g.weight / (d + .01)
            t_ = sum(W.values()); return {n: x / t_ for n, x in W.items() if x / t_ > .01}
        l_ = mesh('loin', V.tolist(), [(r * k + i, r * k + (i + 1) % k, (r + 1) * k + (i + 1) % k, (r + 1) * k + i) for r in range(m - 1) for i in range(k)], dye[w_], True); md = l_.modifiers.new('s', 'SOLIDIFY'); md.thickness = .004
        zb = np.array([-.036, -.030, .030, .036]); ob = np.array([.003, .011, .011, .003]); B = np.stack([(wr[None] + ob[:, None]) * np.cos(a0), .01 + (wr[None] + ob[:, None]) * np.sin(a0), np.broadcast_to((1.018 + zb)[:, None], (4, k))], -1).reshape(-1, 3)
        b_ = mesh('strap', B.tolist(), [(r * k + i, r * k + (i + 1) % k, (r + 1) * k + (i + 1) % k, (r + 1) * k + i) for r in range(3) for i in range(k)], hide, True)
        hang = np.clip((V[:, 2] * -1 + .98) / .30, 0, 1) * .62; sd = np.clip(V[:, 0] / .10, -1, 1); L_ = 'L' if ar.data.bones['thigh.L'].head_local.x > 0 else 'R'; R_ = 'R' if L_ == 'L' else 'L'
        rows = [skin_of(V[i]) for i in range(5 * k)]; band = [skin_of((wr[i] * math.cos(a0[i]), .01 + wr[i] * math.sin(a0[i]), 1.018)) for i in range(k)]          # one weight set round the belt, so leather bends but never stretches
        low = lambda i: {'pelvis': 1 - hang[i], 'thigh.' + L_: hang[i] * (.5 + .5 * sd[i]), 'thigh.' + R_: hang[i] * (.5 - .5 * sd[i])}
        def cloth(i):
            r = i // k
            if r >= 5: return low(i)
            q = r / 5; W = {n: x * (1 - q) for n, x in rows[i].items()}
            for n, x in low(i).items(): W[n] = W.get(n, 0) + x * q
            return W
        for o_, n_, fn in ((l_, len(V), cloth), (b_, len(B), lambda i: band[i % k])):
            for i in range(n_):
                for nm, x in fn(i).items():
                    if x > .001: (o_.vertex_groups.get(nm) or o_.vertex_groups.new(name=nm)).add([i], float(x), 'REPLACE')
            md = o_.modifiers.new('a', 'ARMATURE'); md.object = ar; o_.parent = ar
        gear['worn'] = [l_, b_]; b_.data.materials[0] = hide.copy()
    gear['body2'] = B2; gear['fd'] = {ar.name: fist(ar, 'R', r) for ar, r in ((A1, .013), (A2, .0175))}; gear['fdL'] = fist(A1, 'L', .012); gear['swing'] = gear['knock'] = 0.; gear['ground'] = False; curl(A2, 'L', {k: (22 + 6 * i, 34, 20) for i, k in enumerate(('index', 'middle', 'ring', 'pinky'))} | {'thumb': (8, 10, 8)})
    def hold():
        bpy.context.view_layer.update()
        attach(gear['sword'], A1, 'hand.R', (0, .8, .0), (0, 0, 1), (0, .07, 0)); _bear(A1, gear)
        pb = A1.pose.bones['head']; gear['helm'].matrix_world = A1.matrix_world @ pb.matrix @ pb.bone.matrix_local.inverted()
        attach(gear['trident'], A2, 'hand.R', (0, 1, 0), (0, 0, 1), (0, .07, 0)); attach(gear['galerus'], A2, 'uarm.L', (1, 0, 0), (0, 0, 1), (.09, .02, 0))
    return A1, A2, gear, hold

GUARD1 = {'spine': (14, 0, -12), 'chest': (8, 0, -8), 'head': (4, 0, 18), 'uarm.L': (-62, 0, 14), 'farm.L': (-62, 0, 0), 'uarm.R': (18, -8, 0), 'farm.R': (-78, 0, 0), 'hand.R': (-10, 0, 0), 'thigh.L': (-42, 0, 0), 'shin.L': (42, 0, 0), 'thigh.R': (20, 0, 0), 'shin.R': (28, 0, 0), 'foot.R': (-20, 0, 0)}
LUNGE1 = GUARD1 | {'spine': (28, 0, 18), 'chest': (16, 0, 14), 'uarm.R': (-88, 0, 0), 'farm.R': (-8, 0, 0), 'uarm.L': (-20, 0, 40), 'thigh.L': (-68, 0, 0), 'shin.L': (62, 0, 0), 'thigh.R': (42, 0, 0), 'shin.R': (8, 0, 0)}
HIGH1 = GUARD1 | {'spine': (2, 0, -20), 'uarm.R': (-165, 0, 0), 'farm.R': (-62, 0, 0), 'uarm.L': (-72, 0, 0)}
STAND1 = {'spine': (6, 0, 0), 'chest': (6, 0, 0), 'head': (24, 0, 0), 'uarm.L': (-8, 10, 0), 'farm.L': (-22, 0, 0), 'uarm.R': (4, -10, 0), 'farm.R': (-12, 0, 0), 'thigh.L': (-10, -5, 0), 'thigh.R': (8, 5, 0), 'shin.L': (6, 0, 0), 'shin.R': (6, 0, 0), 'hand.R': (-50, 0, 0), 'foot.R': (0, 0, 0)}
GUARD2 = {'spine': (18, 0, 12), 'chest': (8, 0, 10), 'head': (2, 0, -16), 'uarm.R': (10, -10, 0), 'farm.R': (-82, 0, 0), 'uarm.L': (-66, 0, 0), 'farm.L': (-30, 0, 0), 'thigh.R': (24, 0, 0), 'shin.R': (22, 0, 0), 'thigh.L': (-46, 0, 0), 'shin.L': (44, 0, 0)}
THRUST2 = GUARD2 | {'spine': (32, 0, 22), 'uarm.R': (-82, 0, 0), 'farm.R': (-12, 0, 0), 'uarm.L': (-90, 0, 0), 'farm.L': (-10, 0, 0), 'thigh.L': (-66, 0, 0), 'shin.L': (56, 0, 0), 'thigh.R': (40, 0, 0), 'shin.R': (6, 0, 0)}
HIT2 = GUARD2 | {'spine': (-22, 0, 0), 'chest': (-14, 0, 0), 'head': (-26, 0, 0), 'uarm.R': (-30, -55, 0), 'uarm.L': (-30, 60, 0), 'farm.L': (-30, 0, 0), 'thigh.L': (-20, 0, 0), 'shin.L': (40, 0, 0), 'thigh.R': (-10, 0, 0), 'shin.R': (50, 0, 0)}
KNEEL2 = {'spine': (26, 0, 0), 'chest': (22, 0, 0), 'head': (34, 0, 0), 'uarm.R': (-14, -8, 0), 'farm.R': (-14, 0, 0), 'uarm.L': (-20, 8, 0), 'farm.L': (-40, 0, 0), 'thigh.L': (-8, 0, 0), 'shin.L': (92, 0, 0), 'thigh.R': (-8, 0, 0), 'shin.R': (92, 0, 0)}
PULL1 = LUNGE1 | {'spine': (22, 0, 2), 'chest': (12, 0, 4), 'uarm.R': (4, -10, 0), 'farm.R': (-66, 0, 0)}
STRUCK2 = GUARD2 | {'spine': (20, 0, 4), 'chest': (18, 0, 2), 'head': (-16, 0, 0), 'uarm.R': (-46, -26, 0), 'farm.R': (-50, 0, 0), 'uarm.L': (-30, 26, 0), 'farm.L': (-62, 0, 0), 'thigh.L': (-44, 0, 0), 'shin.L': (56, 0, 0), 'thigh.R': (4, 0, 0), 'shin.R': (40, 0, 0)}
FOLD2 = STRUCK2 | {'spine': (30, 0, 2), 'chest': (24, 0, 0), 'head': (22, 0, 0), 'uarm.L': (-26, 16, 0), 'farm.L': (-70, 0, 0), 'thigh.L': (-34, 0, 0), 'shin.L': (84, 0, 0), 'thigh.R': (-16, 0, 0), 'shin.R': (84, 0, 0)}
REST = {k: (0, 0, 0) for k in set(GUARD1) | set(GUARD2)}

def _act(ar, keys):
    """keys: (t, pose, x, y, z, heading, pitch)"""
    ar.rotation_mode = 'XYZ'
    for t, P, x, y, z, h, p in keys:
        f = 1 + t * FPS; pose(ar, REST | P, f); ar.location = (x, y, z); ar.rotation_euler = (math.radians(p), 0, math.radians(h)); ar.keyframe_insert('location', frame=f); ar.keyframe_insert('rotation_euler', frame=f)

def _bowl_sand():
    """sixty metres of raked sand with a day's work written on it: rake rings, scuffs, damp patches, a drag mark to the gate"""
    m = _sand(); nt = NT(m.node_tree); b = nt.n[m['_b']]; src = b.inputs['Base Color'].links[0].from_socket; at = nt.add('ShaderNodeVertexColor', layer_name='stain').outputs[0]; q = nt.add('ShaderNodeSeparateColor', {0: at}).outputs; w = coords(nt, 'World')
    c = nt.mix(nt.math('MULTIPLY', q[0], .75), src, (.20, .145, .085, 1)); c = nt.mix(nt.math('MULTIPLY', q[1], nt.maprange(nt.noise(w, 5., 5, .7), .35, .6, .35, 1.)), c, (.13, .028, .014, 1)); c = nt.mix(nt.maprange(nt.noise(w, .22, 6, .65), .42, .66, 0, .38), c, (.33, .25, .155, 1)); nt.set(b, 'Base Color', c)
    nx, ny = 760, 520; x = np.linspace(-43, 43, nx); y = np.linspace(-27, 27, ny); X, Y = np.meshgrid(x, y, indexing='ij'); r = np.random.default_rng(4); e = np.sqrt((X / 41.5) ** 2 + (Y / 25.5) ** 2)
    wob = np_fbm(X, Y, 51, 4, .12); Z = np_fbm(X, Y, 52, 5, .16) * .07 + np_fbm(X, Y, 53, 3, 1.3) * .022; worn = np.clip(np_fbm(X, Y, 54, 4, .16) * 1.2 + 1.5 * np.exp(-((X / 9) ** 2 + (Y / 6.5) ** 2)), 0, 1); Z += .014 * np.sin((e * 41.5 + wob * 1.5) * 2 * np.pi / .62) * (1 - worn)
    dirt = np.clip(np_fbm(X, Y, 55, 5, .30) * 1.3 - .25, 0, 1) * .8; blood = np.zeros_like(X)
    for _ in range(1500): cx, cy = r.normal(0, 7.5), r.normal(0, 5); s = r.uniform(.12, .34); i0, i1 = np.searchsorted(x, (cx - 1, cx + 1)); j0, j1 = np.searchsorted(y, (cy - 1, cy + 1)); g = np.exp(-((X[i0:i1, j0:j1] - cx) ** 2 + (Y[i0:i1, j0:j1] - cy) ** 2 * r.uniform(.5, 2)) / s ** 2); Z[i0:i1, j0:j1] -= .035 * g; dirt[i0:i1, j0:j1] = np.maximum(dirt[i0:i1, j0:j1], .55 * g)
    for cx, cy, s in ((3.4, 3.2, .75), (-5.2, 1.4, .55), (6.8, -3.1, .6), (1.0, 6.4, .8), (-9, -4.5, .5)): d = np.hypot(X - cx, (Y - cy) * 1.4) / s + np_fbm(X, Y, 56, 4, 1.6) * .55; blood = np.maximum(blood, np.clip(1.5 - d, 0, 1))
    tr = np.linspace(0, 1, 60); px, py = 1.0 + 3.5 * np.sin(tr * 2.2), 6.4 + 18.6 * tr          # what was dragged to the gate
    for a, c_ in zip(px, py): d = np.hypot(X - a, Y - c_); dirt = np.maximum(dirt, .9 * np.exp(-(d / .55) ** 2)); blood = np.maximum(blood, .55 * np.exp(-(d / .30) ** 2)); Z -= .004 * np.exp(-(d / .4) ** 2)
    o = mesh('sand', [(0, 0, 0)], [], m); update_mesh(o, np.stack([X, Y, Z], -1).reshape(-1, 3), gridfaces(nx, ny)); o.data.shade_smooth(); co = o.data.color_attributes.new('stain', 'FLOAT_COLOR', 'POINT'); co.data.foreach_set('color', np.stack([dirt, blood, dirt * 0, dirt * 0 + 1], -1).astype(np.float32).ravel()); return o

def _podium(a0, b0):
    """the arena wall as writers describe it: coloured marbles between engaged columns, under a cornice, and timber doors for the beasts"""
    M = lambda n, t, s=1.3, **k: pbr(n, A.ph_tex(t), s, .004, 'Object', **k); white = pbr('pale', A.acg('Travertine003'), 1.6, .006, 'World', tint=(1.1, 1.05, .98), sat=.55, val=1.12, var=.18, dirt=.38)
    red = pbr('porphyry', A.ph_tex('marble_01'), 1.7, .003, 'World', tint=(.36, .165, .135), sat=.5, val=1., var=.4, dirt=.35); cip = pbr('cipollino', A.ph_tex('marble_01'), 1.3, .003, 'World', tint=(.66, .635, .55), sat=.45, val=1., var=.4, dirt=.35); gold = pbr('giallo', A.ph_tex('marble_01'), 2.1, .003, 'World', tint=(.84, .68, .45), sat=.6, val=1., var=.35, dirt=.3)
    s_ = np.linspace(0, 2 * np.pi, 8001); d_ = np.r_[0, np.cumsum(np.hypot(np.diff(a0 * np.cos(s_)), np.diff(b0 * np.sin(s_))))]; per = d_[-1]; ang = lambda q: np.interp(np.asarray(q) % per, d_, s_)
    def at(q, off, z): t = ang(q); nx, ny = np.cos(t) / a0, np.sin(t) / b0; k = np.hypot(nx, ny); return np.stack([a0 * np.cos(t) - off * nx / k, b0 * np.sin(t) - off * ny / k, np.broadcast_to(z, t.shape)], -1)
    def sweep(name, prof, mat, q0=0, q1=None, step=.45, close=True):
        q = np.linspace(q0, per if q1 is None else q1, max(3, int((per if q1 is None else q1 - q0) / step)) + 1); V = np.stack([at(q, o_, z_) for o_, z_ in prof], 1); return V.reshape(-1, 3), np.array(gridfaces(len(q), len(prof)))
    def many(name, parts, mat, smooth_=False):
        V, F, k = [], [], 0
        for v, f in parts: V.append(v); F.append(np.asarray(f) + k); k += len(v)
        o = mesh(name, [(0, 0, 0)], [], mat, smooth_); update_mesh(o, np.concatenate(V), np.concatenate(F)); return o
    arc = lambda c, r, a, b, n: [(c[0] + r * math.cos(t), c[1] + r * math.sin(t)) for t in np.linspace(a, b, n)]
    base = [(.02, 0), (.24, 0), (.24, .20)] + arc((.20, .25), .055, -1.2, 1.5, 6) + [(.15, .31), (.13, .40), (.09, .46), (.08, .50), (.02, .50)]
    corn = [(.02, 2.86), (.10, 2.86), (.10, 2.94), (.13, 2.95), (.13, 3.06), (.17, 3.08)] + arc((.17, 3.18), .10, -1.5, -.1, 6) + [(.34, 3.19), (.35, 3.30), (.38, 3.34), (.40, 3.42), (-.5, 3.45)]
    many('pod_mould', [sweep('b', base, white), sweep('c', corn, white)], white)
    n = 56; bay = per / n; gates = {int(round(np.interp(a, s_, d_) / bay - .5)) % n for a in (.02, math.pi / 2 + .03, math.pi)}; P = {k: [] for k in range(4)}
    for i in range(n):
        q0, q1 = i * bay + .34, (i + 1) * bay - .34
        if i in gates: continue
        fr = [(.02, .62), (.075, .62), (.075, .70), (.045, .72)]; P[2] += [sweep('', [(.02, .60), (.07, .60), (.07, .70), (.03, .72)], None, q0, q1), sweep('', [(.03, 2.60), (.07, 2.62), (.07, 2.72), (.02, 2.72)], None, q0, q1)]
        P[i % 2].append(sweep('', [(.035, .70), (.035, 2.62)], None, q0 + .10, q1 - .10)); mid = (q0 + q1) / 2; rr = .62          # a roundel of the other marble
        th = np.linspace(0, 2 * np.pi, 41)[:-1]; ring_ = [at(mid + r_ * np.cos(th), o_, 1.66 + r_ * np.sin(th)) for r_, o_ in ((0.001, .055), (rr - .08, .055))]; P[0 if i % 2 else 3].append((np.concatenate(ring_), [(j, (j + 1) % 40, 40 + (j + 1) % 40, 40 + j) for j in range(40)]))
        rg = [at(mid + r_ * np.cos(th), o_, 1.66 + r_ * np.sin(th)) for r_, o_ in ((rr - .08, .05), (rr - .06, .085), (rr, .085), (rr + .02, .03))]; P[2].append((np.concatenate(rg), [(k * 40 + j, k * 40 + (j + 1) % 40, (k + 1) * 40 + (j + 1) % 40, (k + 1) * 40 + j) for k in range(3) for j in range(40)]))
    many('pod_a', P[0], red); many('pod_b', P[1], cip); many('pod_c', P[3], gold); many('pod_fr', P[2], white)
    # engaged columns: a shaft that swells as Roman shafts do, and a real capital (museum scan)
    H0, H1 = .50, 2.48; prof = [(.200, H0), (.205, H0 + .05)] + arc((.165, H0 + .085), .040, -1.2, 1.4, 5) + [(.150, H0 + .14)] + [(.145 - .020 * u ** 2.2, H0 + .16 + u * (H1 - H0 - .18)) for u in np.linspace(0, 1, 9)] + [(.140, H1 - .01), (.125, H1)]
    k = 24; pa = np.linspace(0, 2 * np.pi, k + 1)[:-1]; V = np.array([(r_ * math.cos(a), r_ * math.sin(a), z_) for r_, z_ in prof for a in pa]); F = [(j * k + i, j * k + (i + 1) % k, (j + 1) * k + (i + 1) % k, (j + 1) * k + i) for j in range(len(prof) - 1) for i in range(k)]
    sh = mesh('shaft', V, F, white, True); cp = _lighter(real_model('cap', A.objaverse('capital'), mat=white), 9000); v_ = _co(cp); v_ -= [np.median(v_[:, 0]), np.median(v_[:, 1]), v_[:, 2].min()]; v_ *= (.40 / np.ptp(v_[:, 2])); cp.data.vertices.foreach_set('co', (v_ + [0, 0, H1 - .01]).astype(np.float32).ravel()); cp.data.update(); cp.data.shade_smooth()
    xf = [(Vector(at(np.array([i * bay]), .14, 0.)[0]), (0, 0, float(ang(i * bay))), 1.) for i in range(n)]; instancer('sh', sh, xf); instancer('cp', cp, xf); [setattr(o, 'hide_render', True) for o in (sh, cp)]
    wood = pbr('door', A.ph_tex('green_rough_planks'), 1.6, .012, 'World', sat=.15, val=.55, tint=(.75, .50, .30), var=.4, dirt=.4); dk = flat('iron_', (.05, .045, .04), .6)
    for g in gates:
        q0, q1 = g * bay + .30, (g + 1) * bay - .30; m0 = (q0 + q1) / 2; w = 1.15; ar_ = [(m0 - w, .02)] + [(m0 - w * math.cos(t), 1.55 + w * .92 * math.sin(t)) for t in np.linspace(0, math.pi, 19)] + [(m0 + w, .02)]
        lf = np.stack([at(np.array([a]), .05, z_)[0] for a, z_ in ar_]); mesh('leaf', lf, [tuple(range(len(ar_)))], wood); out_ = [(m0 + (a - m0) * 1.24, z_ if z_ < .1 else 1.55 + (z_ - 1.55) * 1.24 if z_ > 1.55 else z_) for a, z_ in ar_]
        L4 = [np.stack([at(np.array([a]), o_, z_)[0] for a, z_ in pts]) for pts, o_ in ((ar_, .05), (ar_, .20), (out_, .20), (out_, .02))]; m_ = len(ar_); mesh('arch', np.concatenate(L4), [(r_ * m_ + i, r_ * m_ + i + 1, (r_ + 1) * m_ + i + 1, (r_ + 1) * m_ + i) for r_ in range(3) for i in range(m_ - 1)], white)
        for z_ in (.45, 1.2, 1.95): v, f = sweep('', [(.05, z_ - .05), (.085, z_ - .05), (.085, z_ + .05), (.05, z_ + .05)], None, m0 - w * (.97 if z_ < 1.6 else .85), m0 + w * (.97 if z_ < 1.6 else .85), .2); mesh('strap', v, [tuple(q) for q in f], dk)

def s09():
    """the bowl"""
    import crowd as CR
    frames(int(7 * FPS)); N = bpy.context.scene.frame_end
    world_hdri('kloofendal_43d_clear_puresky', 1.05, .6); sn = sun(38, 0, 1.7, (1, .86, .66), .5); sn.rotation_euler = Vector((.70, .42, -.62)).to_track_quat('-Z', 'Y').to_euler()
    a0, b0 = 41.5, 25.5; _bowl_sand(); _podium(a0, b0)
    st = travertine('steps', 2.2, .4, .25, kind='World', bump=.01, tint=(1.0, .95, .88)); n = 260; r, z = 3.2, 3.5
    prof = [(0, 0), (0, 3.42), (.0, 4.2), (.05, 4.26), (.34, 4.26), (.38, 4.2), (.38, 3.5), (.95, 3.5), (.95, 3.95), (1.55, 3.95), (1.55, 3.5), (2.10, 3.5), (2.10, 3.95), (2.70, 3.95), (2.70, 3.5), (3.2, 3.5)]; rows = [(1.40, 3.95), (2.55, 3.95)]          # senators have the marble terrace to themselves
    for k in range(52):
        if k in (14, 32): prof += [(r + .1, z), (r + .1, z + 1.9), (r + 2., z + 1.9)]; r += 2.; z += 1.9
        rows.append((r + .45, z + .45)); prof += [(r, z + .45), (r + .78, z + .45)]; r += .78; z += .45
    prof += [(r, z + 9.5), (r + 1.2, z + 9.5), (r + 1.2, 0)]; Rm, Zm = r, z + 9.5
    th = np.linspace(0, 2 * np.pi, n, endpoint=False); vs = [((a0 + d) * math.cos(t), (b0 + d) * math.sin(t), q) for t in th for d, q in prof]; k = len(prof)
    mesh('cavea', vs, [(i * k + j, ((i + 1) % n) * k + j, ((i + 1) % n) * k + j + 1, i * k + j + 1) for i in range(n) for j in range(k - 1)], st)
    # the people: real bodies, dressed, each its own colour, each restless (crowd.py)
    rng = np.random.default_rng(6); pos = []; hd = []; wool = []
    for i, (d, q) in enumerate(rows):
        per = 2 * math.pi * math.sqrt(((a0 + d) ** 2 + (b0 + d) ** 2) / 2); m = int(per / (.92 if i < 2 else .64))
        t = (np.arange(m) + rng.uniform(-.22, .22, m)) / m * 2 * np.pi; ok = (rng.random(m) < (.80 if i < 2 else .94)) & (np.abs(((t / (2 * np.pi) * 16) % 1) - .5) > .035)
        t = t[ok]; pos.append(np.stack([(a0 + d) * np.cos(t), (b0 + d) * np.sin(t), np.full(len(t), q)], 1)); hd.append(np.arctan2(np.sin(t) * (a0 + d), np.cos(t) * (b0 + d))); u = rng.random(len(t)); wool.append(u * .26 if i < 2 else np.where(rng.random(len(u)) < .72, u * .45, u) if i < 16 else u)
    pos, hd, wool = map(np.concatenate, (pos, hd, wool)); vis = pos[:, 1] > -b0 - 14; pos, hd, wool = pos[vis], hd[vis], wool[vis]; print('spectators', len(pos)); cr = CR.Crowd(pos, hd, 6, 1.25, wool)
    # velarium: sailcloth drawn in on ropes from the masts, each length with its own belly; some are still furled
    cv, nt, b, out = material('canvas'); w = coords(nt, 'World'); c = nt.mix(nt.maprange(nt.noise(w, .5, 6, .65), .35, .7, 0, .5), (.80, .69, .51, 1), (.62, .48, .31, 1)); nt.set(b, 'Base Color', c); nt.set(b, 'Roughness', .9); tl = nt.add('ShaderNodeBsdfTranslucent', {'Color': (.85, .62, .38, 1)}); mx = nt.add('ShaderNodeMixShader', {0: .55, 1: b.outputs[0], 2: tl.outputs[0]}); nt.l.new(mx.outputs[0], out.inputs[0])
    vv = []; ff = []; nS = 72; rv = np.random.default_rng(9); nu, nw = 25, 7
    hit = []          # where the sun must come through for the light to fall on the two men
    for s_ in np.linspace(20, 120, 1200):
        x, y, z_ = -.70 * s_, -.42 * s_, .62 * s_; d = np.linspace(-6, Rm, 400); d = d[np.argmin(np.abs((x / (a0 + d)) ** 2 + (y / (b0 + d)) ** 2 - 1))]; q = (Rm - d) / (Rm + 6); hit.append((abs(z_ - (Zm - 2.6 * math.sin(math.pi * q) - 6 * q)), q, math.atan2(y / (b0 + d), x / (a0 + d)) % (2 * math.pi)))
    _, qh, th_ = min(hit); print('sun hole', _, qh, math.degrees(th_))
    for i in range(nS):
        full = 1. if rv.random() > .07 else rv.uniform(.25, .6); wd = rv.uniform(.985, 1.07); sk = rv.normal(0, .010); near = abs((2 * math.pi * (i + .5) / nS - th_ + math.pi) % (2 * math.pi) - math.pi) / (2 * math.pi / nS)
        if near < 2.6: full = max(.12, qh - .10 - .03 * (i % 2))
        f1, f2 = rv.uniform(0, 6.28, 2); o0 = len(vv)
        for u in range(nu):
            q = u / (nu - 1) * full * rv.uniform(.995, 1.005); d = Rm - q * (Rm + 6); sag = -2.6 * math.sin(math.pi * q) - 6 * q
            for j in range(nw): s_ = j / (nw - 1) - .5; edge = 1 - .05 * abs(math.sin(q * 22 + f1)); t = 2 * math.pi * (i + .5 + sk + s_ * wd * edge) / nS; wid = (a0 + b0 + 2 * d) / 2 * 2 * math.pi / nS; vv.append(((a0 + d) * math.cos(t), (b0 + d) * math.sin(t), Zm + sag - wid * .16 * (1 - (2 * s_) ** 2) * (1 + .3 * math.sin(q * 15 + f2)) - (.5 * math.sin(q * 60 + s_ * 3) if full < 1 else 0)))
        ff += [(o0 + u * nw + j, o0 + u * nw + j + 1, o0 + (u + 1) * nw + j + 1, o0 + (u + 1) * nw + j) for u in range(nu - 1) for j in range(nw - 1)]
    mesh('velarium', vv, ff, cv, True)
    A1, A2, gear, hold = _gladiators(); N1 = N + 1
    # they circle one another, each step planted; two jabs caught on the shield and one rush that finds only air
    TURN = [(0, -62), (1.2, -46), (1.75, -43), (2.7, -28), (3.6, -20), (4.7, -8), (5.3, -5), (7.1, 14)]; C = (-.25, -1.6); BRACE = GUARD1 | {'uarm.L': (-84, 0, 0), 'spine': (10, 0, -18)}
    def walk(ar, keys, sg, h0):
        """keys: (t, pose, distance from the middle, lean); between them the man keeps moving round the circle"""
        ts = sorted({k[0] for k in keys}); out = []
        for t, P, r, p in keys: a = math.radians(_ease(t, TURN)); out.append((t, P, C[0] + sg * r * math.cos(a), C[1] + sg * r * math.sin(a), .0, h0 + math.degrees(a), p))
        _act(ar, out)
    G1 = [GUARD1, GUARD1 | {'spine': (18, 0, -16), 'uarm.R': (24, -10, 0)}]; G2 = [GUARD2, GUARD2 | {'spine': (22, 0, 6), 'uarm.L': (-56, 0, 0)}]
    walk(A1, [(0, G1[0], 2.0, 0), (.5, G1[1], 1.95, 0), (1.0, G1[0], 1.85, 0), (1.45, BRACE, 1.70, 3), (1.68, BRACE, 1.86, -3), (2.2, G1[1], 1.95, 0), (2.75, HIGH1, 1.70, 0), (3.0, HIGH1, 1.35, 2), (3.3, LUNGE1, .85, 6), (3.45, LUNGE1, .82, 6), (4.0, G1[0], 1.6, 0), (4.5, G1[1], 1.85, 0), (4.95, BRACE, 1.72, 3), (5.2, BRACE, 1.90, -3), (5.8, G1[0], 2.0, 0), (6.4, G1[1], 1.9, 0), (7.1, G1[0], 1.85, 0)], -1, 90)
    walk(A2, [(0, G2[0], 2.0, 0), (.6, G2[1], 1.9, 0), (1.15, G2[0], 1.8, 0), (1.5, THRUST2, 1.25, 8), (1.63, THRUST2, 1.25, 8), (2.2, G2[1], 1.9, 0), (2.9, G2[0], 1.95, -2), (3.3, G2[0], 2.55, -6), (3.6, G2[1], 2.65, -3), (4.2, G2[0], 2.2, 0), (4.65, G2[1], 1.8, 0), (5.0, THRUST2, 1.27, 8), (5.13, THRUST2, 1.27, 8), (5.7, G2[1], 1.95, 0), (6.4, G2[0], 2.05, 0), (7.1, G2[1], 1.9, 0)], 1, -90)
    plant(A1, 1, N1); plant(A2, 1, N1); _keep_shield(A1, hold, N)
    def upd(f):
        cr.at(f / FPS); t = (f - 1) / FPS; hold(); H = in_fist(A2, 'R', gear['fd'][A2.name])[0]; boss = gear['shield'].matrix_world @ Vector((.10, -.035, .20)); K = (A1.matrix_world @ A1.pose.bones['chest'].matrix).translation + Vector((0, 0, .18 + .07 * math.sin(t * 2.9)))
        jab = max(_hit(t, 1.5, .2), _hit(t, 5.0, .2)); K = K.lerp(boss, jab); D = (K - H).normalized(); _point(gear['trident'], H, D, jab * max(-.20, min(.42, (boss - H).length - 1.47)))
    camera([(-39, -34, 20), (-31, -28, 14.5)], [(9, 10, 2.5), (5, 6, 1.0)], [23, 26], shake=.0012)
    return dict(update=upd, spp=12, region=[(x, y, z) for x in (-4.6, 5.6) for y in (-5.0, 3.4) for z in (0, 2.7)])

CLASH10 = [1.55, 3.1, 3.6, 5.35, 6.5]
def _ease(t, keys):
    """smooth value through (time, value) keys"""
    if t <= keys[0][0]: return keys[0][1]
    for (a, u), (b, v) in zip(keys, keys[1:]):
        if t < b: return u + (v - u) * smooth((t - a) / (b - a))
    return keys[-1][1]
def _hit(t, at, up=.16, stay=.05, down=.24): return _ease(t, [(at - up, 0.), (at, 1.), (at + stay, 1.), (at + stay + down, 0.)])
def _point(prop, H, D, slide=0., up=(0, 0, 1)):
    """a weapon through the fist at H, pointing along D"""
    y = D.normalized(); x = y.cross(Vector(up)).normalized(); z = x.cross(y); M = Matrix((x, y, z)).transposed().to_4x4(); M.translation = H + y * slide; prop.matrix_world = M

def _stop(sh, H, D, reach=1.47):
    """how far a shaft held at H can run along D before its points meet the boards"""
    I = sh.inverted(); h = I @ H; d = I.to_3x3() @ D
    if d.y < .05: return 9.
    s = (-.035 - h.y) / d.y; q = h + d * s; w = smooth((.60 - abs(q.x)) / .14) * smooth((.72 - abs(q.z)) / .14)
    return max(-.75, s - reach) if w >= 1 else max(-.75, s - reach) * w + .5 * (1 - w) if w > 0 else 9.

X10 = dict(jab=1.25, cut=-.79, jab2=1.95, thrust=1.36, kill=-.02); LIE10 = Matrix.Translation((.98, 1.12, .05)) @ Euler((.02, 0, .30)).to_matrix().to_4x4()          # where each man must stand for iron to meet iron
def s10():
    """two men, two shadows"""
    frames(int(8.5 * FPS)); N = bpy.context.scene.frame_end; sc = bpy.context.scene
    world_hdri('kloofendal_43d_clear_puresky', .85, .6); sn = sun(15, 0, 3.0, (1, .80, .54), .35); sn.rotation_euler = Vector((.10, .87, -.485)).to_track_quat('-Z', 'Y').to_euler()
    level, press = _arena_sand(); A1, A2, gear, hold = _gladiators()
    g = 90; X = X10; BRACE = GUARD1 | {'uarm.L': (-84, 0, 0), 'spine': (10, 0, -18)}
    _act(A1, [(0, GUARD1, -2.3, 0, -.06, g, 0), (1.1, GUARD1, -1.75, 0, -.06, g + 6, 0), (1.5, BRACE, -1.70, 0, -.08, g, 3), (1.72, BRACE, -1.86, 0, -.08, g, -3), (2.6, HIGH1, -1.55, .1, -.02, g - 6, 0), (2.8, HIGH1, -1.45, .1, -.02, g - 6, 0), (3.1, LUNGE1, X['cut'], .1, -.20, g, 6), (3.25, LUNGE1, X['cut'] + .03, .1, -.20, g, 6), (3.6, BRACE, -1.35, 0, -.07, g, 2), (3.8, BRACE, -1.45, 0, -.07, g, -2), (4.6, GUARD1, -1.45, 0, -.05, g - 4, 0), (5.3, BRACE, -1.25, 0, -.10, g + 4, 4), (5.5, BRACE, -1.36, 0, -.10, g + 4, -3), (6.05, HIGH1 | {'thigh.L': (-50, 0, 0)}, -1.0, 0, 0, g, 0), (6.2, HIGH1 | {'thigh.L': (-50, 0, 0)}, -.92, 0, 0, g, 0), (6.5, LUNGE1, X['kill'], 0, -.22, g, 8), (6.92, LUNGE1, X['kill'] + .05, 0, -.22, g, 8), (7.2, PULL1, X['kill'] - .16, 0, -.17, g, 4), (7.8, GUARD1, X['kill'] - .36, 0, -.06, g, 0), (8.6, GUARD1 | {'uarm.L': (-44, 0, 14), 'farm.R': (-46, 0, 0), 'head': (14, 0, 12)}, X['kill'] - .38, 0, -.05, g, 0)])
    h = -90
    _act(A2, [(0, GUARD2, 2.1, .1, -.05, h, 0), (1.2, GUARD2, 1.8, .1, -.05, h - 5, 0), (1.55, THRUST2, X['jab'], .1, -.18, h, 8), (1.68, THRUST2, X['jab'], .1, -.18, h, 8), (2.5, GUARD2, 1.75, .1, -.05, h + 6, 0), (3.1, GUARD2 | {'spine': (-6, 0, 16)}, 1.0, .1, -.05, h, -4), (3.6, THRUST2, X['jab2'], .05, -.12, h, 4), (3.7, THRUST2, X['jab2'], .05, -.12, h, 4), (4.5, GUARD2, 1.7, 0, -.05, h, 0), (4.95, GUARD2, 1.75, 0, -.08, h, -3), (5.35, THRUST2, X['thrust'], 0, -.18, h, 8), (5.5, THRUST2, X['thrust'], 0, -.18, h, 8), (6.2, GUARD2, 1.25, 0, -.05, h, 0), (6.48, GUARD2 | {'spine': (12, 0, 4), 'chest': (4, 0, 2), 'head': (-4, 0, -8)}, 1.27, 0, -.05, h, 0), (6.60, STRUCK2, 1.36, 0, -.10, h, -2), (6.95, STRUCK2 | {'head': (4, 0, 0)}, 1.42, 0, -.16, h, 0), (7.36, FOLD2, 1.52, 0, -.38, h, 0), (7.75, KNEEL2 | {'spine': (34, 0, 0), 'chest': (28, 0, 0)}, 1.55, 0, -.44, h, 4), (8.6, KNEEL2 | {'spine': (42, 0, 4), 'chest': (32, 0, 0), 'head': (40, 0, 0)}, 1.55, 0, -.44, h, 7)])
    feet = _marks(A1, plant(A1, 1, N), 1, N) + _marks(A2, plant(A2, 1, N, until=1 + 6.75 * FPS), 1, 1 + 6.75 * FPS); level([q[:2] for q in feet])
    json.dump([[round(float(v), 4) for v in q[:3]] for q in feet], open(os.path.join(os.path.dirname(os.path.abspath(__file__)), 'prints10.json'), 'w'))
    grip = lambda ar: in_fist(ar, 'R', gear['fd'][ar.name]); at = lambda ar, b: (ar.matrix_world @ ar.pose.bones[b].matrix).translation; rep = {}
    REL = 6.58; lie = LIE10; sk = BL.wound(A2, gear['body2'], gear['worn'], gear['sword']); film = []
    curl(A2, 'R', {k: (16 + 5 * i, 24, 14) for i, k in enumerate(('index', 'middle', 'ring', 'pinky'))} | {'thumb': (6, 8, 6)}, 1 + 6.72 * FPS); fist(A2, 'R', .0175, 1 + REL * FPS)
    dodge = []
    def clear(H2, D, sl):
        """how far the shaft must turn in his hand (down at the point, outward at the butt) to stay clear of his own legs and hip"""
        J = lambda b: np.array(at(A2, b)); ends = [(J('thigh.' + q), J('shin.' + q), .118) for q in 'LR'] + [(J('shin.' + q), J('foot.' + q), .085) for q in 'LR'] + [(J('thigh.L'), J('thigh.R'), .155)]; y = np.linspace(-.90, -.16, 24)[:, None] + sl; u = np.linspace(0, 1, 14)[None, :, None]; H = np.array(H2); best = (9, 0., 0.)
        for p_ in np.radians(np.arange(-16, 17, 2)):
            for w_ in np.radians(np.arange(-16, 17, 2)):
                c_ = abs(p_) + abs(w_)
                if c_ >= best[0]: continue
                X_ = D.cross(Vector((0, 0, 1))).normalized(); d = np.array(Quaternion(X_, p_) @ Quaternion((0, 0, 1), w_) @ D); L_ = (H + d * y)[:, None]
                if all(np.linalg.norm(L_ - (a_[None, None] * (1 - u) + b_[None, None] * u), axis=2).min() > r_ for a_, b_, r_ in ends): best = (c_, p_, w_)
        return best[1:] if best[0] < 9 else None
    def lead(t): gear['swing'] = max(_hit(t, 3.04, .50, .20, .50), _hit(t, 6.40, .50, .82, .75)); gear['knock'] = max(_hit(t, q + .03, .05, .02, .26) for q in (1.55, 3.6, 5.35))
    def arms(t):
        """weapons go where they are aimed: points to the shield, edge to the shaft, the point of the sword into the belly"""
        lead(t); hold(); T = gear['trident']; S = gear['sword']; up = lambda: bpy.context.view_layer.update()
        ks = _ease(t, [(6.24, 0.), (6.46, 1.), (7.02, 1.), (7.34, 0.)]); W, wn = sk.at(); dS = Vector((1, 0, 0))
        if ks > 0:                                 # the arm drives the blade in along one line, and draws it out along the same line
            Sh = at(A1, 'uarm.R'); dS = (W - Sh).normalized(); far = _ease(t, [(6.24, .92), (6.5, .47), (6.90, .45), (7.08, .70), (7.34, .86)]); hq = A1.pose.bones['hand.R'].rotation_quaternion.copy(); go = grip(A1)[0].lerp(W - dS * far, ks)
            for _ in range(2): _armik(A1, 'R', at(A1, 'hand.R') + go - grip(A1)[0], Vector((-.35, -.55, -.75))); A1.pose.bones['hand.R'].rotation_quaternion = hq; up()
            attach(S, A1, 'hand.R', (0, .8, .0), (0, 0, 1), (0, .07, 0))
        kh = _ease(t, [(6.88, 0.), (7.24, 1.)])
        if kh > 0:                                 # his hand goes to the place
            bs = ('uarm.R', 'farm.R', 'hand.R'); q0 = [A2.pose.bones[k].rotation_quaternion.copy() for k in bs]; Dh = (A2.matrix_world @ A2.pose.bones['chest'].matrix @ A2.pose.bones['chest'].bone.matrix_local.inverted()).to_3x3() @ Vector((.92, 0, .10)); Dh = (Dh - wn * Dh.dot(wn)).normalized(); _armik(A2, 'R', W + wn * .040 - Dh * .085, Vector((.25, .75, -.60)), _turnhand(A2, 'R', Dh, -wn))
            for k, q in zip(bs, q0): pb = A2.pose.bones[k]; q1 = pb.rotation_quaternion.copy(); pb.rotation_quaternion = q.slerp(-q1 if q1.dot(q) < 0 else q1, kh)
            up()
        H2 = grip(A2)[0]; H1 = grip(A1)[0]; sh = gear['shield'].matrix_world; jab = max(_hit(t, 1.55, .2), _hit(t, 3.6, .18), _hit(t, 5.35, .22, .08)); par = _hit(t, 3.1, .3, .08, .28); boss = sh @ Vector((.10, -.035, .20))
        K = at(A1, 'chest') + Vector((0, -.12 + .05 * math.sin(t * 2.1), .12 + .06 * math.sin(t * 2.9))); K = K.lerp(boss, jab); D = (K - H2).normalized(); D = D.lerp(Vector((-.42, -.86, .30)).normalized(), par).normalized()
        thrown = _ease(t, [(6.04, 0.), (6.36, 1.)]); D = D.lerp(Vector((-.22, .95, .16)), thrown).normalized()          # the shield swings out and sweeps the shaft aside with it
        if len(dodge): e = dodge[int(min(len(dodge) - 1, round(t * FPS)))]; X_ = D.cross(Vector((0, 0, 1))).normalized(); D = (Quaternion(X_, e[0]) @ Quaternion((0, 0, 1), e[1]) @ D).normalized()
        slide = min(jab * max(-.20, min(.42, (boss - H2).length - 1.47)), _stop(sh, H2, D)) * (1 - thrown) + .40 * thrown; _point(T, H2, D, slide); rep['jab'] = (boss - T.matrix_world @ Vector((0, 1.47, 0))).length
        cut = _hit(t, 3.1, .16, .06, .2); D0 = (S.matrix_world.to_3x3() @ Vector((0, 1, 0))).normalized()
        if cut + ks > 0: q = H2 + D * .62 if cut > 0 else W; _point(S, H1, D0.lerp((q - H1).normalized(), max(cut, ks)), 0., (0, -1, .2)); rep['cut' if cut > 0 else 'kill'] = (q - H1).length - (.50 if cut > 0 else .60)
        return W, wn, (S.matrix_world.to_3x3() @ Vector((0, 1, 0))).normalized(), S.matrix_world @ Vector((0, .60, 0))
    # the wrists turn so that each fist really lies along what it holds
    hid = [c for c in sc.objects if c.type != 'ARMATURE' and not c.hide_viewport]
    for c in hid: c.hide_viewport = True
    turn = []; need = []
    for f in range(1, N + 2):
        sc.frame_set(f); t = (f - 1) / FPS; film.append([tuple(v) for v in arms(t)]); row = []
        for ar, k in ((A1, 'sword'), (A2, 'trident')):
            pb = ar.pose.bones['hand.R']; ip = grip(ar)[1]; d = (gear[k].matrix_world.to_3x3() @ Vector((0, 1, 0))).normalized(); q = ip.rotation_difference(d); ang = q.angle; q = Quaternion(q.axis, min(ang, math.radians(62))) if ang > 1e-4 else q
            if ar is A2 and t > REL: q = Quaternion.slerp(q, Quaternion(), min(1, (t - REL) / .1))
            L = (ar.matrix_world @ pb.matrix).to_quaternion(); row.append(pb.rotation_quaternion @ (L.inverted() @ q @ L))
        M_ = gear['trident'].matrix_world; dy = (M_.to_3x3() @ Vector((0, 1, 0))).normalized(); H_ = grip(A2)[0]; turn.append(row); need.append(clear(H_, dy, (M_.translation - H_).dot(dy)) if t < REL else (0., 0.))
    ok_ = [i for i, q in enumerate(need) if q is not None]; print('shaft: no way round in frames', [i + 1 for i, q in enumerate(need) if q is None]); nd = np.stack([np.interp(range(len(need)), ok_, [need[i][k] for i in ok_]) for k in (0, 1)], 1); g_ = np.exp(-.5 * (np.arange(-7, 8) / 2.6) ** 2); g_ /= g_.sum(); wd_ = np.stack([[max(nd[max(0, i - 3):i + 4, k], key=abs) for i in range(len(nd))] for k in (0, 1)], 1); dodge[:] = [tuple(np.convolve(np.pad(wd_[:, k], 7, 'edge'), g_, 'valid')[i] for k in (0, 1)) for i in range(len(nd))]; print('shaft turned by up to', np.degrees(np.abs(dodge).max(0)).round(1))
    _keep((A1, A2), turn, [(0, 'hand.R'), (1, 'hand.R')]); film.clear(); rows = []; held_ = []
    for f in range(1, N + 2):                      # with the wrists right, once more: this is the take
        sc.frame_set(f); film.append([tuple(v) for v in arms((f - 1) / FPS)]); rows.append([(A1, A2)[m].pose.bones[b].rotation_quaternion.copy() for m, b in ARMS]); held_.append({k: gear[k].matrix_world.copy() for k in ('shield', 'sword', 'trident')})
    _keep((A1, A2), rows)
    for c in hid: c.hide_viewport = False
    held = held_[round(REL * FPS)]['trident']; film = np.array(film); track = lambda t: film[int(min(len(film) - 1, max(0, round(t * FPS))))]
    DR = BL.drops(track); PO = [(film[int(8.1 * FPS)][0][0] - .05, film[int(8.1 * FPS)][0][1] - .03, 7.05, 1.25, .21)]; BL.sand(*press.ground, DR, PO); wet = BL.liquid(); np.savez_compressed(os.path.join(os.path.dirname(os.path.abspath(__file__)), 'blood10.npz'), drops=DR.astype(np.float32), pool=np.array(PO))
    def upd(f):
        t = (f - 1) / FPS; bpy.context.view_layer.update(); lead(t); hold(); [setattr(gear[k], 'matrix_world', M) for k, M in held_[f - 1].items()]; BL.now(t); BL.show(wet, DR, t); press([(x, y, w, smooth((f - on + 2) / 3), smooth((f - off) / 3)) for x, y, w, on, off in feet if f > on - 2])
        if t > REL:                                            # it leaves the hand, turns over once in the air and lies down in the sand
            u = min(1, (t - REL) / .50); p = held.translation.lerp(lie.translation, u); z0, z1 = held.translation.z, lie.translation.z; p.z = z0 + (z1 - z0) * u * u + .5 * u * (1 - u); q = held.to_quaternion().slerp(lie.to_quaternion(), u); b = max(0, t - REL - .50); wob = .05 * math.exp(-b * 9) * abs(math.sin(b * 24)); p.z += wob
            gear['trident'].matrix_world = Matrix.Translation(p) @ q.to_matrix().to_4x4()
    camera([(-.9, -5.4, 6.9), (.55, -4.9, 6.3)], [(-.10, .86, .40), (.42, .80, .40)], [47, 47], shake=.006, roll=[.03, -.02])
    return dict(update=upd, spp=12, rep=rep, men=(A1, A2), gear=gear, region=lambda: [A2.matrix_world @ A2.pose.bones['head'].head + Vector(q) for q in itertools.product((-.30, .30), repeat=3)])

def _arena_sand():
    """sand fine enough, where they fight, to take a footprint. returns press(prints): the marks, each (x, y, yaw, how deep 0-1, left behind 0-1)"""
    m = _sand(); r = np.random.default_rng(12); L_ = lambda a, b, n: np.linspace(a, b, n, endpoint=False)
    x = np.concatenate([L_(-11, -3.4, 190), L_(-3.4, 3.2, 600), np.linspace(3.2, 11, 195)]); y = np.concatenate([L_(-7, -1.2, 150), L_(-1.2, 1.3, 230), np.linspace(1.3, 13, 300)]); nx, ny = len(x), len(y)
    X, Y = np.meshgrid(x, y, indexing='ij'); Z = np_fbm(X, Y, 41, 5, .5) * .05 + np_fbm(X, Y, 42, 3, 6.) * .006
    wear = np_fbm(X, Y, 44, 4, 9.)
    for _ in range(170):                                       # older marks, half blown over
        cx, cy = r.normal(0, 2.6), r.normal(0, 1.5); a = r.uniform(0, 3.14); L, Wd = r.uniform(.10, .30), r.uniform(.05, .09); u = (X - cx) * math.cos(a) + (Y - cy) * math.sin(a); v = -(X - cx) * math.sin(a) + (Y - cy) * math.cos(a); d = np.sqrt((u / L) ** 2 + (v / Wd) ** 2) + .45 * wear; k = r.uniform(.3, 1)
        Z += np.where(d < 2.2, k * (-.013 * np.exp(-(d / .8) ** 2) + .004 * np.exp(-((d - 1.35) / .35) ** 2)), 0)
    o = mesh('sand', [(0, 0, 0)], [], m); update_mesh(o, np.stack([X, Y, Z], -1).reshape(-1, 3), gridfaces(nx, ny)); grid('far', 200, 200, 1, 1, None, m, loc=(0, 0, -.06)); Zb = [Z]; crumb = np_fbm(X, Y, 43, 4, 22.)
    def win(cx, cy, w): return slice(*np.searchsorted(x, (cx - w, cx + w))), slice(*np.searchsorted(y, (cy - w, cy + w)))
    def level(spots):
        """the ground comes up (or down) to where the feet will stand"""
        num = np.zeros_like(Z); den = np.zeros_like(Z)
        for cx, cy in spots: q = win(cx, cy, .9); g = np.exp(-((X[q] - cx) ** 2 + (Y[q] - cy) ** 2) / .20 ** 2); h = win(cx, cy, .12); num[q] -= g * Z[h].mean(); den[q] += g
        Zb[0] = Z + num / np.maximum(1, den)
    def press(prints):
        H = Zb[0].copy()
        for cx, cy, yaw, k, gone in prints:
            q = win(cx, cy, .42); dx, dy = math.sin(yaw), -math.cos(yaw); a, b = X[q] - cx, Y[q] - cy; u = a * dx + b * dy - .072; v = a * -dy + b * dx; wd = .047 + .016 * np.clip(u / .13, -1, 1); d = (np.abs(u / .138) ** 2.6 + np.abs(v / wd) ** 2.6) ** (1 / 2.6) + .10 * crumb[q]
            inn = np.clip((1.12 - d) / .22, 0, 1); H[q] = H[q] * (1 - inn * k) + inn * k * (-.009 - .010 * gone * np.clip(u / .13 + .4, 0, 1))          # the ball of the foot digs in as it leaves
            H[q] += k * .010 * np.exp(-((d - 1.38) / .24) ** 2) * (1 + .5 * crumb[q]) + k * gone * .012 * np.exp(-((u + .17) / .05) ** 2 - (v / .055) ** 2) * (1 + crumb[q])
        co = np.stack([X, Y, H], -1).astype(np.float32); o.data.vertices.foreach_set('co', co.ravel()); o.data.update()
    press.ground = (o, X, Y); return level, press

def _marks(ar, rows, f0, end):
    """from the baked steps: where each foot stood, when it came down, when it left"""
    out = []
    for s in 'LR':
        on = None
        for i, row in enumerate(rows + [None]):
            up = row is None or row[s][2] > .002 or f0 + i > end
            if on is None and not up: on = i
            elif on is not None and up: P, yaw = rows[on][s][:2]; out.append((P.x, P.y, yaw, f0 + on if on else -99, f0 + i if row is not None and f0 + i <= end else 9999)); on = None
    return out

def s10b():
    """one shadow"""
    frames(int(7 * FPS)); N = bpy.context.scene.frame_end
    world_hdri('kloofendal_43d_clear_puresky', .75, .6); sn = sun(11, 0, 3.1, (1, .70, .42), .35); sn.rotation_euler = Vector((.10, .93, -.38)).to_track_quat('-Z', 'Y').to_euler()
    level, press = _arena_sand(); feet = json.load(open(os.path.join(os.path.dirname(os.path.abspath(__file__)), 'prints10.json'))); level([q[:2] for q in feet]); press([(*q, 1, 1) for q in feet]); A1, A2, gear, hold = _gladiators(); STAND = STAND1 | {'uarm.R': (-6, 24, 0), 'farm.R': (-26, 0, 0), 'thigh.L': (-10, -9, 0), 'thigh.R': (8, 9, 0)}
    _act(A1, [(0, STAND, -.42, 0, 0, 78, 0), (1.6, STAND | {'chest': (12, 0, 0)}, -.42, 0, 0, 78, 0), (3.2, STAND | {'chest': (3, 0, 0)}, -.42, 0, 0, 78, 0), (4.6, STAND | {'chest': (10, 0, 0), 'head': (30, 0, 0)}, -.42, 0, 0, 78, 0), (7, STAND | {'chest': (4, 0, 0), 'head': (-8, 0, 20)}, -.42, 0, 0, 80, 0)])
    lie = {'spine': (6, 0, 0), 'head': (10, 0, 30), 'uarm.R': (-20, -70, 0), 'uarm.L': (-10, 40, 0), 'farm.L': (-40, 0, 0), 'thigh.L': (-24, 0, 0), 'shin.L': (44, 0, 0)}
    _act(A2, [(0, lie, 1.75, -.10, .14, -96, -90), (7, lie, 1.75, -.10, .14, -96, -90)])
    gear['ground'] = True; sk = BL.wound(A2, gear['body2'], gear['worn'], gear['sword']); bpy.context.scene.frame_set(1); bpy.context.view_layer.update(); W = sk.at()[0]; q = np.load(os.path.join(os.path.dirname(os.path.abspath(__file__)), 'blood10.npz')); BL.sand(*press.ground, q['drops'].astype(float), [(*p[:4], p[4] * .74) for p in q['pool']] + [(W.x + .02, W.y - .15, 1., 11., .30)])
    _keep_shield(A1, hold, N)
    def upd(f):
        hold(); BL.now(12 + f / FPS); gear['trident'].matrix_world = LIE10
    camera([(.60, -4.9, 6.4), (.75, -7.6, 11.6)], [(.78, .66, .30), (.85, 1.12, 0)], [44, 44], shake=.003, roll=[-.02, .03])
    def region():
        bpy.context.view_layer.update(); P = [A1.matrix_world @ A1.pose.bones[k].matrix.translation for k in ('uarm.R', 'farm.R', 'hand.R')]; S = gear['sword'].matrix_world; P += [S.translation, S @ Vector((0, .62, 0))]
        P += [p + Vector((.10, .93, -.38)) * (p.z / .38) for p in P]; return [p + Vector((a, b, c)) for p in P for a in (-.22, .22) for b in (-.22, .22) for c in (-.1, .2)]
    return dict(update=upd, spp=12, region=region)
