"""People, mostly shadows, silhouettes and hands; their faces are in faces.py. Rigged automatically from the CC0 Blender Studio base meshes."""
from lib import *
import heapq
SRC = f'{A.WORK}/dl/hbm/human-base-meshes-bundle-v1.4.1/human_base_meshes_bundle.blend'

def _geo(adj, co, src):
    d = np.full(len(co), 1e9); d[src] = 0; q = [(0., src)]
    while q:
        x, i = heapq.heappop(q)
        if x > d[i]: continue
        for j in adj[i]:
            y = x + np.linalg.norm(co[i] - co[j])
            if y < d[j]: d[j] = y; heapq.heappush(q, (y, j))
    return d

def joints(me):
    co = np.zeros(len(me.vertices) * 3); me.vertices.foreach_get('co', co); co = co.reshape(-1, 3)
    adj = [[] for _ in co]
    for e in me.edges: a, b = e.vertices; adj[a].append(b); adj[b].append(a)
    L = co[:, 0] > 0
    hand = L & (co[:, 0] > .3) & (co[:, 2] < 1.0) & (co[:, 2] > .6)
    # start: point furthest from the navel along the surface = a fingertip of the arm (restrict to the arm)
    crown = int(np.argmin(np.linalg.norm(co - np.array([0, 0, 1.6]), axis=1)))
    dn = _geo(adj, co, crown)
    # fingertips: local maxima of distance in the hand
    tips = [i for i in np.where(hand)[0] if all(dn[i] >= dn[j] for j in adj[i])]
    tips = sorted(tips, key=lambda i: -dn[i]); keep = []
    for i in tips:
        if all(np.linalg.norm(co[i] - co[k]) > .017 for k in keep): keep.append(i)
        if len(keep) == 5: break
    G = {i: _geo(adj, co, i) for i in keep}
    def ring(d, r, w=.008, lim=None):
        s = (np.abs(d - r) < w) & L; 
        if lim is not None: s &= lim
        return co[s].mean(0)
    # order front(-y)->back: thumb is the one furthest from the others
    P = np.array([co[i] for i in keep]); mid = np.median(P, 0)
    th = max(keep, key=lambda i: np.linalg.norm(co[i] - mid)); rest = sorted([i for i in keep if i != th], key=lambda i: co[i][1])
    J = {}
    lens = dict(index=(.0, .024, .046, .088), middle=(.0, .026, .052, .096), ring=(.0, .025, .048, .090), pinky=(.0, .020, .037, .070), thumb=(.0, .030, .062, .098))
    for n, i in zip(['thumb', 'index', 'middle', 'ring', 'pinky'], [th] + rest):
        near = np.linalg.norm(co - co[i], axis=1) < .11
        pts = [ring(G[i], r, .007, near) if r else co[i] for r in lens[n]]
        J[n] = pts[::-1]                 # knuckle .. tip
    dm = G[rest[1]]
    J['wrist'] = ring(dm, .185, .01); J['elbow'] = ring(dm, .425, .012, co[:, 0] > .2)
    arm = co[L & (np.abs(co[:, 2] - J['elbow'][2] - .2) < .05) & (co[:, 0] > .16)]
    J['shoulder'] = np.array([.165, .012, 1.345 if co[:, 2].max() > 1.66 else 1.30])
    leg = lambda z, w=.015: co[(np.abs(co[:, 2] - z) < w) & L & (co[:, 0] < .3) & (np.abs(co[:, 1]) < .3)].mean(0)
    J['ankle'] = leg(.09); J['knee'] = leg(.46); J['hip'] = np.array([.095, .0, .88]); f = co[(co[:, 2] < .05) & L]; J['toe'] = np.array([f[:, 0].mean(), f[:, 1].min() + .06, .025])
    return J

BONES = [('pelvis', None, (0, .01, .90), (0, .01, 1.02)), ('spine', 'pelvis', (0, .01, 1.02), (0, .02, 1.20)), ('chest', 'spine', (0, .02, 1.20), (0, .01, 1.40)),
         ('neck', 'chest', (0, .01, 1.40), (0, -.01, 1.49)), ('head', 'neck', (0, -.01, 1.49), (0, -.03, 1.68))]

def figure(name='man', sex='male', mat=None, level=1, col=None, tunic=None, hood=False, scale=1., hem=.50, flare=.27):
    with bpy.data.libraries.load(SRC) as (a, b): b.objects = [f'GEO-body_{sex}_realistic']
    o = b.objects[0]; o.name = name; o.location = (0, 0, 0); (col or bpy.context.scene.collection).objects.link(o)
    o.data.materials.clear(); o.data.shade_smooth()
    if mat: o.data.materials.append(mat)
    for m in o.modifiers: m.levels = m.render_levels = level
    J = joints(o.data)
    ad = bpy.data.armatures.new(name + 'Rig'); ar = obj(name + 'Rig', ad, col)
    bpy.context.view_layer.objects.active = ar; ar.select_set(True); bpy.ops.object.mode_set(mode='EDIT')
    def add(n, par, h, t, connect=False):
        e = ad.edit_bones.new(n); e.head = h; e.tail = t; e.parent = ad.edit_bones[par] if par else None; return e
    for n, p, h, t in BONES: add(n, p, h, t)
    for s, sx in (('.L', 1), ('.R', -1)):
        F = lambda p: (p[0] * sx, p[1], p[2])
        add('clav' + s, 'chest', F((.03, .0, 1.38)), F(J['shoulder'])); add('uarm' + s, 'clav' + s, F(J['shoulder']), F(J['elbow'])); add('farm' + s, 'uarm' + s, F(J['elbow']), F(J['wrist']))
        k = (np.array(J['middle'][0]) + np.array(J['ring'][0])) / 2
        add('hand' + s, 'farm' + s, F(J['wrist']), F(k))
        for f in ('thumb', 'index', 'middle', 'ring', 'pinky'):
            p = 'hand' + s
            for i in range(3): add(f'{f}{i}{s}', p, F(J[f][i]), F(J[f][i + 1])); p = f'{f}{i}{s}'
        add('thigh' + s, 'pelvis', F(J['hip']), F(J['knee'])); add('shin' + s, 'thigh' + s, F(J['knee']), F(J['ankle'])); add('foot' + s, 'shin' + s, F(J['ankle']), F(J['toe']))
    bpy.ops.object.mode_set(mode='OBJECT')
    mr = [(m.name, m.levels) for m in o.modifiers]
    bpy.ops.object.select_all(action='DESELECT'); o.select_set(True); ar.select_set(True); bpy.context.view_layer.objects.active = ar
    bpy.ops.object.parent_set(type='ARMATURE_AUTO')
    # armature first, then multires detail on top
    i = [m.type for m in o.modifiers].index('ARMATURE'); o.modifiers.move(i, 0)
    ar.scale = (scale,) * 3
    if tunic: _tunic(o, ar, tunic, col, hem, flare)
    for pb in ar.pose.bones: pb.rotation_mode = 'QUATERNION'
    return ar, o, J

def _tunic(body, ar, mat, col, hem=.50, flare=.27):
    """a belted wool tunic: torso shell plus a folded skirt, skinned with the same rig"""
    vs = []; fs = []; n = 56; rings = []
    prof = [(1.43, .115, .085), (1.40, .185, .11), (1.33, .225, .135), (1.2, .205, .145), (1.05, .185, .135), (1.01, .175, .128), (.98, .20, .15), (.85, .225, .175), (.70, .245, .195)] + ([(.50, .27, .225), (.30, lerp(.27, flare, .5), .26)] if hem < .3 else []) + [(hem, flare, .215 if hem >= .3 else flare * .85)]
    for k, (z, rx, ry) in enumerate(prof):
        for i in range(n):
            a = 2 * math.pi * i / n; fold = (.0 if z > 1.02 else .035 * (1.02 - z) / .5) * (math.sin(a * 9 + 1.3 * math.sin(a * 2)) + .5 * math.sin(a * 17 + z * 3))
            vs.append(((rx + fold) * math.cos(a), .0 + (ry + fold) * math.sin(a), z + .01 * math.sin(a * 5)))
    for k in range(len(prof) - 1):
        for i in range(n): a = k * n + i; b_ = k * n + (i + 1) % n; fs.append((a, b_, b_ + n, a + n))
    t = mesh('tunic', vs, fs, mat, True, col)
    for s in (1, -1):                                   # sleeves
        pass
    g = {b: t.vertex_groups.new(name=b) for b in ('pelvis', 'spine', 'chest', 'thigh.L', 'thigh.R', 'uarm.L', 'uarm.R')}
    for i, (x, y, z) in enumerate(vs):
        if z > 1.27: 
            w = smooth((abs(x) - .15) / .1) * .6; g['chest'].add([i], 1 - w, 'REPLACE'); g['uarm.L' if x > 0 else 'uarm.R'].add([i], w, 'REPLACE')
        elif z > 1.03: g['spine'].add([i], 1., 'REPLACE')
        else:
            w = smooth((1.0 - z) / .35) * .75; q = smooth(x / .2 + .5)
            g['pelvis'].add([i], 1 - w, 'REPLACE'); g['thigh.L'].add([i], w * q, 'REPLACE'); g['thigh.R'].add([i], w * (1 - q), 'REPLACE')
    # what the cloth covers is taken away, so no hip or thigh can come through it
    nm = [q.name for q in body.vertex_groups]; hid = body.vertex_groups.new(name='under'); top = max(hem + .13, .30)
    for v in body.data.vertices:
        if not top < v.co.z < 1.30 or not v.groups: continue
        b = nm[max((q for q in v.groups if q.group < len(nm)), key=lambda q: q.weight).group]
        if b.split('.')[0] in ('pelvis', 'spine', 'chest', 'thigh', 'root', 'hips'): hid.add([v.index], 1., 'REPLACE')
    k = body.modifiers.new('under', 'MASK'); k.vertex_group = 'under'; k.invert_vertex_group = True; k.threshold = .5
    m = t.modifiers.new('a', 'ARMATURE'); m.object = ar; t.parent = ar
    so = t.modifiers.new('s', 'SOLIDIFY'); so.thickness = .008
    return t

def pose(ar, P, frame=None):
    """P: {bone: (rx, ry, rz)} degrees about the figure's own axes (x: its left, y: behind it, z: up)."""
    for n, r in P.items():
        for nm in ([n] if '.' in n or n in ar.pose.bones else [n + '.L', n + '.R']):
            pb = ar.pose.bones[nm]; rest = pb.bone.matrix_local.to_quaternion()
            R = Euler([math.radians(x) for x in r]).to_quaternion()
            pb.rotation_quaternion = rest.inverted() @ R @ rest
            if frame is not None: pb.keyframe_insert('rotation_quaternion', frame=frame)

def bendaxis(ar, bone, deg, axis, frame=None):
    """curl a finger bone about an arbitrary axis given in figure space"""
    pb = ar.pose.bones[bone]; rest = pb.bone.matrix_local.to_quaternion()
    from mathutils import Quaternion
    pb.rotation_quaternion = rest.inverted() @ Quaternion(Vector(axis).normalized(), math.radians(deg)) @ rest
    if frame is not None: pb.keyframe_insert('rotation_quaternion', frame=frame)

def curl(ar, side, amounts, frame=None):
    """amounts: dict finger->(a,b,c) degrees. Axis: across the knuckles."""
    b = ar.data.bones; k = (b['pinky0.' + side].head_local - b['index0.' + side].head_local).normalized()
    if side == 'R': k = -k
    for f, abc in amounts.items():
        for i, a in enumerate(abc): bendaxis(ar, f'{f}{i}.{side}', a, k, frame)

def fist(ar, side, r=.010, frame=None):
    """close the hand round a bar of radius r; the thumb comes across to meet the fingers. returns where the bar runs: (along the hand, off the palm)"""
    k = min(1, max(0, (r - .008) / .012)); curl(ar, side, {q: (62 - 6 * k, 88 - 14 * k, 54 - 8 * k) for q in ('index', 'middle', 'ring', 'pinky')}, frame)
    B = ar.data.bones; g = lambda n: B[n + '.' + side]; d = (g('hand').tail_local - g('hand').head_local).normalized(); ip = g('index0').head_local - g('pinky0').head_local; ip = (ip - d * ip.dot(d)).normalized(); n = d.cross(ip) * (1 if side == 'L' else -1)
    for i, w in enumerate(((.42, .72, .55), (.66, .78, .10), (.95, .22, -.20))):
        b = g(f'thumb{i}'); t = (b.tail_local - b.head_local).normalized(); w = (d * w[0] + n * w[1] + ip * w[2]).normalized()
        if i: t = pt.rotation_difference(pw).to_matrix() @ t            # already carried round by the joint before it
        ax = t.cross(w); q = pt.rotation_difference(pw).inverted() if i else None; bendaxis(ar, f'thumb{i}.{side}', math.degrees(t.angle(w)), (q @ ax if i else ax).normalized(), frame)
        t0 = (b.tail_local - b.head_local).normalized(); pt, pw = t0, w
    return .030, .017 + r * .4

def in_fist(ar, side, fd):
    """where a held bar runs, in the world: a point on it and its direction (towards the thumb). fd is what fist() returned"""
    B = ar.data.bones; g = lambda n: B[n + '.' + side]; d = (g('hand').tail_local - g('hand').head_local).normalized(); ip = g('index0').head_local - g('pinky0').head_local; ip = (ip - d * ip.dot(d)).normalized(); n = d.cross(ip) * (1 if side == 'L' else -1)
    pb = ar.pose.bones['hand.' + side]; M = ar.matrix_world @ pb.matrix @ pb.bone.matrix_local.inverted(); R = M.to_3x3(); return ar.matrix_world @ pb.head + (R @ d) * fd[0] + (R @ n) * fd[1], (R @ ip).normalized()

def ik(ar, side, target, limb='arm', pole=None):
    pb = ar.pose.bones[('farm.' if limb == 'arm' else 'shin.') + side]
    c = pb.constraints.new('IK'); c.target = target; c.chain_count = 2
    if pole: c.pole_target = pole; c.pole_angle = 0
    return c

def orient_hand(ar, side, D, n):
    """world-space: D = where the fingers point, n = what the palm faces"""
    B = ar.data.bones; pb = ar.pose.bones['hand.' + side]; s = 1 if side == 'L' else -1
    def frame(d, p): d = Vector(d).normalized(); p = Vector(p); p = (p - d * p.dot(d)).normalized(); return Matrix((d, p, d.cross(p))).transposed()
    d0 = B['hand.' + side].tail_local - B['hand.' + side].head_local; ip = B['index0.' + side].head_local - B['pinky0.' + side].head_local; n0 = d0.cross(ip) * s
    W = ar.matrix_world.to_3x3().normalized(); R = (W.inverted() @ frame(D, n)) @ frame(d0, n0).inverted(); M = R.to_4x4() @ pb.bone.matrix_local.to_3x3().to_4x4(); M.translation = pb.matrix.translation; pb.matrix = M

def grasp(ar, side, tgt, at, ip, away, fd):
    """bring a closed fist to a bar and lay it round it: at = point on the bar, ip = its direction on the thumb side, away = roughly where the forearm comes from (all world)"""
    ip = ip.normalized(); D = -(away - ip * away.dot(ip)).normalized(); n = D.cross(ip) * (1 if side == 'L' else -1); tgt.location = at - D * fd[0] - n * fd[1]; bpy.context.view_layer.update(); orient_hand(ar, side, D, n)
