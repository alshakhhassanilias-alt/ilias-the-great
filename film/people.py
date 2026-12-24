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

# ------------------------------------------------------------------ walking: a foot that is down stays where it is
def _rq(ar, bone): return ar.pose.bones[bone].bone.matrix_local.to_quaternion()
def legik(ar, side, ankle, R3):
    """put an ankle somewhere (figure space) with the foot turned by R3 (3x3, figure space); the knee bends forward. The pelvis must not be posed."""
    B = ar.data.bones; H = B['thigh.' + side].head_local; K = B['shin.' + side].head_local; F = B['foot.' + side].head_local; L1 = (K - H).length; L2 = (F - K).length; d = Vector(ankle) - H; D = min(d.length, .9985 * (L1 + L2)); u = d.normalized()
    f = Vector((.10 if side == 'L' else -.10, -1, 0)); f = f @ Matrix.Identity(3); f = (R3 @ Vector((0, -1, 0))) * .35 + f; p = (f - u * f.dot(u)).normalized(); a = (L1 * L1 - L2 * L2 + D * D) / (2 * D); h = math.sqrt(max(0, L1 * L1 - a * a)); K2 = H + u * a + p * h; A2 = H + u * D
    def fr(y, fwd): y = y.normalized(); z = (fwd - y * fwd.dot(y)).normalized(); return Matrix((y.cross(z), y, z)).transposed()
    f0 = Vector((0, -1, 0)); R1 = fr(K2 - H, p) @ fr(K - H, f0).transposed(); R2 = fr(A2 - K2, p) @ fr(F - K, f0).transposed(); par = Matrix.Identity(3)
    for n, R in (('thigh.', R1), ('shin.', R2), ('foot.', R3)): r = _rq(ar, n + side); q = (par.transposed() @ R).to_quaternion(); ar.pose.bones[n + side].rotation_quaternion = r.inverted() @ q @ r; par = R

def _foot(q, S, duty, lift, strike, off):
    """where a foot is at phase q of its stride: (how far ahead of its mean place, height, pitch, pivot 0 heel .. 1 ball). q = 0 is the heel coming down."""
    A_ = S * duty / 2
    if q < duty:
        b = S * (duty / 2 - q); e = smooth((q / duty - .60) / .40); return b, 0., strike * (1 - smooth(q / (duty * .20))) - off * e ** 1.3, 0. if q < duty * .4 else 1.
    u = (q - duty) / (1 - duty); m = -S * (1 - duty); h = (2 * u ** 3 - 3 * u * u + 1) * -A_ + (u ** 3 - 2 * u * u + u) * m + (-2 * u ** 3 + 3 * u * u) * A_ + (u ** 3 - u * u) * m
    return h, lift * math.sin(math.pi * u) ** 1.5, -off + (strike + off) * smooth(u / .85), 1 - smooth(u / .7)

def _ankle(ar, side, b, z, pitch, piv, back):
    B = ar.data.bones; F = B['foot.' + side].head_local; T = B['foot.' + side].tail_local; R = Euler((-math.radians(pitch), 0, 0)).to_matrix(); g = Vector((0, -b + back, z)); out = None
    for y, w in ((F.y + .045, 1 - piv), (T.y - .042, piv)): P = Vector((F.x, y, 0)); q = P + R @ (F - P); out = q * w if out is None else out + q * w
    return out + g, R

_DROP = {}
def stride(ar, x, S=1.2, duty=.62, back=0., lift=.055, strike=17., off=30., arms=20., lean=3., twist=5.):
    """pose a figure that has come x metres along its way. The feet that are down do not move over the ground. Returns how far the hips sink: add it to the figure's height."""
    B = ar.data.bones; k = (ar.name, S, duty, back, lift, strike, off)
    if k not in _DROP:
        N = 96; dr = np.zeros(N)
        for i in range(N):
            m = 9.
            for s, o in (('L', 0.), ('R', .5)):
                a, _ = _ankle(ar, s, *_foot((i / N + o) % 1, S, duty, lift, strike, off), back); H = B['thigh.' + s].head_local; L = (B['shin.' + s].head_local - H).length + (B['foot.' + s].head_local - B['shin.' + s].head_local).length; r2 = (a.x - H.x) ** 2 + (a.y - H.y) ** 2; m = min(m, a.z + math.sqrt(max(1e-4, (.988 * L) ** 2 - r2)) - H.z)
            dr[i] = min(m, -.004)
        g = np.exp(-.5 * (np.arange(-12, 13) / 4.) ** 2); g /= g.sum(); sm = np.convolve(np.concatenate([dr[-12:], dr, dr[:12]]), g, 'valid'); _DROP[k] = sm - max(0, (sm - dr).max())
    p = (x / S) % 1; t = _DROP[k]; j = p * len(t); i = int(j); dz = float(t[i % len(t)] * (1 - j + i) + t[(i + 1) % len(t)] * (j - i)); sn, cs = math.sin(6.2832 * p), math.cos(6.2832 * p)
    pose(ar, {'spine': (lean, 0, twist * .4 * cs), 'chest': (lean * .4, 0, -twist * 1.2 * cs), 'head': (-lean * .95, 0, twist * .6 * cs)})
    if arms:
        for s, sg in (('.L', 1), ('.R', -1)): a = cs * sg; pose(ar, {'uarm' + s: (arms * a, 9 * sg, 0), 'farm' + s: (-18 - 14 * max(0, -a), 0, 0)})
    for s, o in (('L', 0.), ('R', .5)): a, R = _ankle(ar, s, *_foot((p + o) % 1, S, duty, lift, strike, off), back); legik(ar, s, a - Vector((0, 0, dz)), R)
    return dz

def stand(ar, side, xy, yaw, z=0., pitch=0.):
    """world-space: the foot flat on the ground at xy (under the ankle), pointing along yaw (radians, 0 = -y)"""
    M = ar.matrix_basis if ar.parent is None else ar.matrix_world; F = ar.data.bones['foot.' + side].head_local; T = ar.data.bones['foot.' + side].tail_local; R = Euler((0, 0, yaw)).to_matrix() @ Euler((-math.radians(pitch), 0, 0)).to_matrix(); P = Vector((0, T.y - F.y - .042, -F.z)); a = Vector((xy[0], xy[1], z + F.z)) + Euler((0, 0, yaw)).to_matrix() @ (P - Euler((-math.radians(pitch), 0, 0)).to_matrix() @ P)
    I = M.inverted(); legik(ar, side, I @ a, I.to_3x3().normalized() @ R)

def plant(ar, f0, f1, ground=0., reach=.20, dur=7, until=None):
    """an animated figure whose feet slid: find where they wanted to be, let them stay put, and step when they must. Bakes the legs."""
    sc = bpy.context.scene; hid = [c for c in sc.objects if c.type != 'ARMATURE' and not c.hide_viewport]          # only the skeletons are needed here
    raw = {s: [] for s in 'LR'}; yw = []; M = []
    for c in hid: c.hide_viewport = True
    for f in range(f0, f1 + 1):
        sc.frame_set(f); W = ar.matrix_world.copy(); M.append(W); d = W.to_3x3() @ Vector((0, -1, 0)); yw.append(math.atan2(d.x, -d.y))
        for s in 'LR': raw[s].append((W @ ar.pose.bones['foot.' + s].head).copy())
    n = len(M); g = lambda s, i: raw[s][max(0, min(n - 1, i))]; st = {s: dict(P=g(s, 0).xy, yaw=yw[0], sw=None) for s in 'LR'}; out = []
    for i in range(n):
        row = {}
        for s in sorted('LR', key=lambda s: -(g(s, i + dur).xy - st[s]['P']).length):
            q = st[s]; o = st['R' if s == 'L' else 'L']; e = (g(s, i + dur).xy - q['P']).length
            if q['sw'] is None and ((e > reach and o['sw'] is None) or e > 2.4 * reach): q['sw'] = (i, q['P'].copy(), q['yaw'])
            if q['sw']:
                a, P0, y0 = q['sw']; u = (i - a) / dur; P1 = g(s, a + dur + 3).xy; y1 = yw[min(n - 1, a + dur + 3)]; w = smooth(u); q['P'] = P0.lerp(P1, w); q['yaw'] = y0 + (y1 - y0) * w; row[s] = (q['P'].copy(), q['yaw'], .07 * math.sin(math.pi * min(1, u)) ** 1.3, -22 * math.sin(math.pi * min(1, u * 1.5)) * (u < .667))
                if u >= 1: q['sw'] = None
            else: row[s] = (q['P'].copy(), q['yaw'], 0., 0.)
        out.append(row)
    # the hips come down until the legs can reach the ground
    B = ar.data.bones; F = lambda b: B[b].head_local; LL = {s: ((F('shin.' + s) - F('thigh.' + s)).length + (F('foot.' + s) - F('shin.' + s)).length) * .985 for s in 'LR'}; dr = np.zeros(n)
    for i in range(n):
        for s in 'LR':
            H = M[i] @ F('thigh.' + s); P = out[i][s]; h = min((H.xy - P[0]).length, .62 * LL[s]); dr[i] = min(dr[i], ground + P[2] + F('foot.' + s).z + math.sqrt(LL[s] ** 2 - h * h) - H.z)
    lo = np.array([dr[max(0, i - 4):i + 5].min() for i in range(n)]); g_ = np.exp(-.5 * (np.arange(-6, 7) / 2.5) ** 2); lo = np.convolve(np.concatenate([[lo[0]] * 6, lo, [lo[-1]] * 6]), g_ / g_.sum(), 'valid'); zs = []
    for i in range(n): sc.frame_set(f0 + i); zs.append(ar.location.z + lo[i] * (1. if until is None else 1 - smooth((f0 + i - until) / 8.)))
    for i in range(n): ar.location.z = zs[i]; ar.keyframe_insert('location', index=2, frame=f0 + i)
    for i in range(n):
        f = f0 + i; sc.frame_set(f); w = 1. if until is None else 1 - smooth((f - until) / 8.)
        for s in 'LR':
            q0 = {b: ar.pose.bones[b + s].rotation_quaternion.copy() for b in ('thigh.', 'shin.', 'foot.')}
            if w > 0: stand(ar, s, *out[i][s][:2], ground + out[i][s][2], out[i][s][3])
            for b, q in q0.items(): pb = ar.pose.bones[b + s]; k = pb.rotation_quaternion.copy(); k = -k if k.dot(q) < 0 else k; out[i][b + s] = q.slerp(k, w)
    for i in range(n):
        for s in 'LR':
            for b in ('thigh.', 'shin.', 'foot.'): pb = ar.pose.bones[b + s]; q = out[i][b + s]; p = out[i - 1][b + s] if i else q; q = -q if q.dot(p) < 0 else q; out[i][b + s] = q; pb.rotation_quaternion = q; pb.keyframe_insert('rotation_quaternion', frame=f0 + i)
    for c in hid: c.hide_viewport = False
    return out
