"""People, mostly shadows, silhouettes and hands; their faces are in faces.py. Rigged automatically from the CC0 Blender Studio base meshes."""
from lib import *
import heapq, os
from mathutils import Quaternion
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
    if tunic: _tunic(o, ar, tunic, col, hem, flare, level)
    for pb in ar.pose.bones: pb.rotation_mode = 'QUATERNION'
    return ar, o, J

def weave(name, col, rough=.92, scale=.42, folds=0.):
    """dyed cloth: a scanned linen weave carried on the garment's own coordinates, so it never slides when the body moves"""
    t = A.ph_tex('rough_linen'); m, nt, b, out = material(name); uv = nt.add('ShaderNodeUVMap', uv_map='cloth').outputs[0]; M = nt.math
    v = nt.add('ShaderNodeMapping', {'Vector': uv, 'Scale': (1 / scale,) * 3}).outputs[0]
    def im(k, data): n = nt.add('ShaderNodeTexImage', {'Vector': v}); n.image = image(t[k], data); return n.outputs[0]
    lum = nt.maprange(nt.add('ShaderNodeRGBToBW', {0: im('diff', False)}).outputs[0], .10, .60, .62, 1.38); big = nt.maprange(nt.noise(uv, 2.2, 5, .6), .3, .7, .80, 1.16); f = M('MULTIPLY', lum, big)
    c = nt.mix(1., (*col, 1), nt.add('ShaderNodeCombineColor', {0: f, 1: f, 2: f}).outputs[0], 'MULTIPLY'); c = nt.mix(nt.maprange(nt.noise(uv, 5.5, 6, .7), .50, .78, 0, .5), c, (*[x * .45 + .03 * y for x, y in zip(col, (1.1, .9, .65))], 1))          # sweat, dust, old stains
    nt.set(b, 'Base Color', c); nt.set(b, 'Roughness', rough); nt.set(b, 'Specular IOR Level', .2); nt.set(b, 'Sheen Weight', .18); nt.set(b, 'Normal', nt.add('ShaderNodeBump', {'Height': im('disp', True), 'Strength': .8, 'Distance': .0035}).outputs[0])
    if folds:                                                        # worn cloth: long soft creases, sharper ones across them, and the grime that settles in both
        g = nt.add('ShaderNodeMapping', {'Vector': uv, 'Rotation': (0, 0, .35), 'Scale': (5.5, 2.1, 1.)}).outputs[0]; rid = lambda n_: M('SUBTRACT', 1., M('ABSOLUTE', M('SUBTRACT', M('MULTIPLY', n_, 2.), 1.))); h1 = M('POWER', rid(nt.noise(g, 1.5, 2, .45, .9)), 3.); g2 = nt.add('ShaderNodeMapping', {'Vector': uv, 'Rotation': (0, 0, -.9), 'Scale': (4., 9., 1.), 'Location': (3., 1., 0)}).outputs[0]; h2 = M('POWER', rid(nt.noise(g2, 1.7, 3, .5, 1.1)), 5.); h = M('ADD', h1, M('MULTIPLY', h2, .45))
        n0 = b.inputs['Normal'].links[0].from_socket; nt.set(b, 'Normal', nt.add('ShaderNodeBump', {'Height': h, 'Strength': min(1., folds), 'Distance': .030, 'Normal': n0}).outputs[0]); sh = nt.maprange(h, .0, .9, .66, 1.10); gr = nt.maprange(nt.noise(uv, 3.1, 7, .68, .4), .46, .66, 0., .6, True)
        c = nt.mix(1., nt.mix(gr, c, (*[x * .32 for x in col], 1)), nt.add('ShaderNodeCombineColor', {0: sh, 1: sh, 2: sh}).outputs[0], 'MULTIPLY'); nt.set(b, 'Base Color', c)
    return m

def _cloth_uv(me, uv):
    l = me.uv_layers.new(name='cloth'); vi = np.empty(len(me.loops), np.int32); me.loops.foreach_get('vertex_index', vi); l.data.foreach_set('uv', np.asarray(uv, np.float32)[vi].ravel())

def _tunic(body, ar, mat, col, hem=.50, flare=.27, level=1):
    """a belted tunic: a sleeved shirt cut from the body's own surface, eased and creased; a pleated skirt; a leather belt. All skinned with the same rig"""
    from mathutils.kdtree import KDTree
    me = body.data; n0 = len(me.vertices); C = np.empty(n0 * 3); me.vertices.foreach_get('co', C); C = C.reshape(-1, 3); nm = {g.index: g.name for g in body.vertex_groups}; WT = [{nm[g.group]: g.weight for g in v.groups} for v in me.vertices]; sd = int(abs(hash(body.name)) % 97) if False else sum(map(ord, body.name)) % 97; r = np.random.default_rng(sd)
    B = ar.data.bones; dom = [max(w, key=w.get) if w else '' for w in WT]; arm = np.zeros(n0); on = np.zeros(n0, bool)
    for s_ in 'LR':
        a, b = np.array(B['uarm.' + s_].head_local), np.array(B['uarm.' + s_].tail_local); d = b - a; u = ((C - a) @ d) / (d @ d); k = np.array([x in ('uarm.' + s_, 'farm.' + s_) for x in dom]); arm = np.where(k, u, arm); on |= k & (u < .74)
    tor = np.array([x.split('.')[0] in ('pelvis', 'spine', 'chest', 'clav', 'neck') for x in dom]); neck = 1.418 - .030 * np.clip(-C[:, 1] / .08, 0, 1) + .10 * np.clip((np.abs(C[:, 0]) - .085) / .03, 0, 1); on |= tor & (C[:, 2] > 1.00) & (C[:, 2] < neck)
    P = [tuple(p.vertices) for p in me.polygons]; P = [p for p in P if all(on[q] for q in p)]; ids = np.unique(np.concatenate([np.array(p) for p in P])); inv = -np.ones(n0, int); inv[ids] = np.arange(len(ids)); F = [tuple(int(inv[q]) for q in p) for p in P]; V = C[ids].copy(); n = len(V)
    E = np.unique(np.sort(np.concatenate([np.stack([np.array(p), np.roll(p, -1)], 1) for p in F]), 1), axis=0, return_counts=True); ed, cnt = E; deg = np.bincount(ed.ravel(), minlength=n)[:, None].astype(float); rim = np.zeros(n, bool); rim[ed[cnt == 1].ravel()] = True
    def lap(X): S = np.zeros_like(X); np.add.at(S, ed[:, 0], X[ed[:, 1]]); np.add.at(S, ed[:, 1], X[ed[:, 0]]); return S / deg
    re_ = ed[cnt == 1]; rd = np.maximum(np.bincount(re_.ravel(), minlength=n), 1)[:, None].astype(float)
    for _ in range(24): S = np.zeros_like(V); np.add.at(S, re_[:, 0], V[re_[:, 1]]); np.add.at(S, re_[:, 1], V[re_[:, 0]]); V = np.where(rim[:, None], .5 * V + .5 * S / rd, V)          # even hems and an even neckline
    for _ in range(26): V = np.where(rim[:, None], V, .5 * V + .5 * lap(V))                         # cloth bridges the hollows between muscles
    tri = np.array([(p[0], p[q], p[q + 1]) for p in F for q in range(1, len(p) - 1)]); fn = np.cross(V[tri[:, 1]] - V[tri[:, 0]], V[tri[:, 2]] - V[tri[:, 0]]); N = np.zeros_like(V); [np.add.at(N, tri[:, q], fn) for q in range(3)]; N /= np.linalg.norm(N, axis=1, keepdims=True) + 1e-9
    a_ = arm[ids]; x, y, z = V.T; bl = np.exp(-((z - 1.085) / .045) ** 2) * (a_ == 0); q = r.uniform(0, 6.28, 6); th = np.arctan2(y - .01, x)
    crease = .0042 * np.sin(34 * z + 22 * np.abs(x) + 3 * np.sin(9 * y + q[0]) + q[1]) + .0036 * np.sin(-26 * z + 40 * x + 2.4 * np.sin(14 * z + q[2]) + q[3]) + bl * .011 * np.sin(15 * th + 2 * np.sin(3 * th + q[4])); ease = .013 + .020 * bl + np.where(a_ > 0, .022 * np.clip(a_, 0, .74) / .74, 0) + .006 * np.sin(np.clip(a_, 0, 1) * 30 + q[5]) * (a_ > .25)
    V = V + N * (ease + crease * np.clip((1.40 - z) / .05, .2, 1))[:, None]; V[:, 2] -= .012 * bl
    top = mesh('tunic', V.tolist(), F, mat, True, col); l_ = top.data.uv_layers.new(name='cloth'); fl_ = [(q, any(a_[w] > 0 for w in p)) for p in F for q in p]; l_.data.foreach_set('uv', np.array([(y[q] + .9 if k_ else th[q] * .19, z[q]) for q, k_ in fl_], np.float32).ravel())          # each face wholly sleeve or wholly shirt: no stretched weave between them
    kd = KDTree(n0); [kd.insert(c, i) for i, c in enumerate(C)]; kd.balance()
    def skin_of(p):
        W = {}
        for _, i, d in kd.find_n(p, 5):
            for g, w in WT[i].items(): W[g] = W.get(g, 0) + w / (d + .01)
        t = sum(W.values()) or 1; return {g: w / t for g, w in W.items() if w / t > .01}
    # the skirt hangs from the belt in pleats and widens to the hem
    ring = C[(np.abs(C[:, 2] - 1.02) < .03) & (np.abs(C[:, 0]) < .24)]; ang = np.arctan2(ring[:, 1] - .01, ring[:, 0]); rr = np.hypot(ring[:, 0], ring[:, 1] - .01); k = 168 if level else 112; m = (30 if hem >= .3 else 44) if level else (16 if hem >= .3 else 24); a = np.linspace(0, 2 * np.pi, k, endpoint=False)
    wr = np.array([np.percentile(h, 92) if len(h := rr[np.abs((ang - t + np.pi) % (2 * np.pi) - np.pi) < .22]) else .16 for t in a]); wr = np.mean([np.roll(wr, i) for i in range(-6, 7)], 0) + .015
    prof = [(1.03, None, None), (.98, .205, .150), (.85, .235, .180), (.70, .252, .200)] + ([(.50, .275, .228), (.30, lerp(.275, flare, .5), .26)] if hem < .3 else []) + [(hem, flare, .222 if hem >= .3 else flare * .85)]; pz = np.array([p[0] for p in prof])[::-1]; px = np.array([p[1] or 0 for p in prof])[::-1]; py = np.array([p[2] or 0 for p in prof])[::-1]
    zz = np.linspace(1.03, hem, m); G = []; UV = []; ph = r.uniform(0, 6.28, 5)
    for z_ in zz:
        if z_ > .98: w = (1.03 - z_) / .05; ex, ey = np.cos(a) * px[-2], np.sin(a) * py[-2]; X = wr * np.cos(a) * (1 - w) + ex * w; Y = wr * np.sin(a) * (1 - w) + ey * w
        else: X, Y = np.cos(a) * np.interp(z_, pz[:-1], px[:-1]), np.sin(a) * np.interp(z_, pz[:-1], py[:-1])
        u = (1.03 - z_) / (1.03 - hem); f_ = 11 * a + 1.6 * np.sin(2 * a + ph[0]) + 1.0 * np.sin(3 * a + ph[1]) + .6 * u; pl = 1 - 2 * np.abs(np.sin(f_)) ** .75; fd = u ** .75 * (.022 * pl + .012 * np.sin(17 * a + 3 * u + ph[2]) * u) + .0025 * np.sin(47 * a)
        G.append(np.stack([X + fd * np.cos(a), .01 + Y + fd * np.sin(a), z_ + u * (.014 * np.sin(3 * a + ph[3]) + .008 * np.sin(8 * a + ph[4]))], 1)); UV.append(np.stack([a * .24, np.full(k, z_)], 1))
    G = np.concatenate(G); quads = lambda m: [(i * k + c, i * k + (c + 1) % k, (i + 1) * k + (c + 1) % k, (i + 1) * k + c) for i in range(m - 1) for c in range(k)]; sk = mesh('tunicskirt', G.tolist(), quads(m), mat, True, col); UV = np.concatenate(UV); _cloth_uv(sk.data, UV)
    hide = bpy.data.materials.get('belt') or pbr('belt', A.ph_tex('brown_leather'), .5, .003, 'Generated', val=.8, var=0); zb = (-.024, -.019, .019, .024); ob = (.012, .021, .021, .012); H = np.concatenate([np.stack([(wr + o_) * np.cos(a), .01 + (wr + o_) * np.sin(a), np.full(k, 1.032 + q_)], 1) for q_, o_ in zip(zb, ob)]); be = mesh('tunicbelt', H.tolist(), quads(4), hide, True, col)
    band = [skin_of((wr[i] * math.cos(a[i]), .01 + wr[i] * math.sin(a[i]), 1.03)) for i in range(k)]
    def low(i):
        x, _, z = G[i]; w = smooth((1.0 - z) / .35) * .75; q = smooth(x / .2 + .5); t = min(1, (i // k) / 4); W = {g: v * (1 - t) for g, v in band[i % k].items()}
        for g, v in (('pelvis', 1 - w), ('thigh.L', w * q), ('thigh.R', w * (1 - q))): W[g] = W.get(g, 0) + v * t
        return W
    for o_, cnt_, fn_ in ((top, n, lambda i: WT[ids[i]]), (sk, len(G), low), (be, len(H), lambda i: band[i % k])):
        for i in range(cnt_):
            for g, v in fn_(i).items():
                if v > .001: (o_.vertex_groups.get(g) or o_.vertex_groups.new(name=g)).add([i], float(v), 'REPLACE')
        md = o_.modifiers.new('a', 'ARMATURE'); md.object = ar; o_.parent = ar
        if level and o_ is not be: so = o_.modifiers.new('s', 'SOLIDIFY'); so.thickness = .005; so.offset = 1.
    # what the cloth covers is taken away, so no hip or thigh can come through it
    names = [q.name for q in body.vertex_groups]; hid = body.vertex_groups.new(name='under'); lim = max(hem + .13, .30)
    for v in me.vertices:
        if v.co.z >= 1.34 and on[v.index] and v.co.z < neck[v.index] - .034 and arm[v.index] < .55: hid.add([v.index], 1., 'REPLACE'); continue          # nor a shoulder
        if not lim < v.co.z < 1.36 or not v.groups: continue
        b = dom[v.index]
        if b.split('.')[0] in ('pelvis', 'spine', 'chest', 'clav', 'thigh', 'root', 'hips') or (b.startswith('uarm') and arm[v.index] < .36): hid.add([v.index], 1., 'REPLACE')
    k_ = body.modifiers.new('under', 'MASK'); k_.vertex_group = 'under'; k_.invert_vertex_group = True; k_.threshold = .5
    return top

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
def legik(ar, side, ankle, R3, knee=None):
    """put an ankle somewhere (figure space) with the foot turned by R3 (3x3, figure space); the knee bends forward. The pelvis must not be posed."""
    B = ar.data.bones; H = B['thigh.' + side].head_local; K = B['shin.' + side].head_local; F = B['foot.' + side].head_local; L1 = (K - H).length; L2 = (F - K).length; d = Vector(ankle) - H; D = min(d.length, .9985 * (L1 + L2)); u = d.normalized()
    f = Vector((.10 if side == 'L' else -.10, -1, 0)); f = f @ Matrix.Identity(3); f = (R3 @ Vector((0, -1, 0))) * .35 + f; f = f.normalized() * .05 + knee if knee is not None else f; p = (f - u * f.dot(u)).normalized(); a = (L1 * L1 - L2 * L2 + D * D) / (2 * D); h = math.sqrt(max(0, L1 * L1 - a * a)); K2 = H + u * a + p * h; A2 = H + u * D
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
_WALK = {}
def _walks():
    if 'all' not in _WALK: import json; _WALK['all'] = [{k: np.array(v) if isinstance(v, list) else v for k, v in w.items()} for w in json.load(open(os.path.join(os.path.dirname(os.path.abspath(__file__)), 'walks.json')))]
    return _WALK['all']

def _steps(who, S):
    """the feet of a recorded walk, over one stride of length S: for each side (how far ahead, lift, pitch) at 96 moments. While a foot is down it is nailed to the ground."""
    if (who, S) in _WALK: return _WALK[who, S]
    w = _walks()[who]; n = 96; out = {}; ph = np.arange(n) / n
    for s, o in (('L', 0.), ('R', .5)):
        dn = w['down.' + s] > .5; best = max(((k, next(m for m in range(1, n + 1) if m == n or not dn[(k + m) % n])) for k in range(n) if dn[k] and not dn[k - 1]), key=lambda q: q[1]); k0, m = best; m = max(m, int(.56 * n)) if m < .56 * n else min(m, int(.66 * n)); ix = (k0 + np.arange(n)) % n
        A = w['ahead.' + s][ix] * S / w['S']; q = np.arange(n) / n; d = m / n; line = S * (d / 2 - q); c = np.mean(A[:m] - line[:m]); b = line + c; e0, e1 = b[m - 1] - A[m - 1], b[0] - A[0]; u = np.clip((np.arange(n) - m + 1) / (n - m + 1), 0, 1); b = np.where(np.arange(n) < m, b, A + e0 * (1 - u) + e1 * u)
        pit = w['pitch.' + s][ix]; pit = np.where(pit < 0, -44 * np.tanh(-pit / 50), 26 * np.tanh(pit / 30)); lift = w['lift.' + s][ix] * .86 * np.sin(np.pi * u) ** .5 + .02 * np.sin(np.pi * u) ** .5; lift[:m] = 0
        inv = np.empty(n, int); inv[ix] = np.arange(n); out[s] = np.stack([b, lift, pit], 1)[inv]
    _WALK[who, S] = out; return out

def _turned(ar, Q):
    """set bones by how far each is turned from its rest, in the figure's own space; bones between them follow along"""
    done = {}
    for b in ar.data.bones:
        P = done.get(b.parent.name, Quaternion()) if b.parent else Quaternion(); done[b.name] = Q.get(b.name, P)
        if b.name in Q: r = b.matrix_local.to_quaternion(); ar.pose.bones[b.name].rotation_quaternion = r.inverted() @ P.inverted() @ Q[b.name] @ r

def stride(ar, x, S=1.2, duty=.62, back=0., lift=.055, strike=17., off=30., arms=20., lean=3., twist=5., who=None):
    """pose a figure that has come x metres along its way. The feet that are down do not move over the ground. Returns how far the hips sink: add it to the figure's height.
    An upright walk is a real one, recorded from somebody (mocap.py); who picks the walker. A man bent to a load (back, or a deep lean) is worked out."""
    B = ar.data.bones; real = back == 0 and lean < 12
    if real: W_ = _walks(); who = sum(map(ord, ar.name)) % len(W_) if who is None else who % len(W_); st = _steps(who, S)
    def feet(p):
        r = []
        for s, o in (('L', 0.), ('R', .5)):
            if real: j = (p % 1) * 96; i = int(j); a, b_ = st[s][i % 96], st[s][(i + 1) % 96]; b, z, pt = a + (b_ - a) * (j - i) if abs(a[0] - b_[0]) < S / 2 else a; r.append((s, *_ankle(ar, s, b, z, pt, float(pt < 0), 0.)))
            else: r.append((s, *_ankle(ar, s, *_foot((p + o) % 1, S, duty, lift, strike, off), back)))
        return r
    k = (ar.name, S, duty, back, lift, strike, off, who)
    if k not in _DROP:
        N = 96; dr = np.zeros(N)
        for i in range(N):
            m = 9.
            for s, a, _ in feet(i / N): H = B['thigh.' + s].head_local; L = (B['shin.' + s].head_local - H).length + (B['foot.' + s].head_local - B['shin.' + s].head_local).length; r2 = (a.x - H.x) ** 2 + (a.y - H.y) ** 2; m = min(m, a.z + math.sqrt(max(.01, (.993 * L) ** 2 - r2)) - H.z)
            dr[i] = min(m, -.004)
        g = np.exp(-.5 * (np.arange(-12, 13) / 4.) ** 2); g /= g.sum(); sm = np.convolve(np.concatenate([dr[-12:], dr, dr[:12]]), g, 'valid'); _DROP[k] = sm - max(0, (sm - dr).max())
    p = (x / S) % 1; t = _DROP[k]; j = p * len(t); i = int(j); dz = float(t[i % len(t)] * (1 - j + i) + t[(i + 1) % len(t)] * (j - i)); sn, cs = math.sin(6.2832 * p), math.cos(6.2832 * p)
    if real:
        w = W_[who]; at = lambda q: q[i % 96] * (1 - j + i) + q[(i + 1) % 96] * (j - i); Q = {}
        for b, l_ in (('spine', lean), ('chest', lean * 1.3), ('head', lean * .3 + 2)): e = at(w[b]) - w[b].mean(0); Q[b] = Euler([math.radians(v) for v in (e[0] + l_, e[1], e[2])]).to_quaternion()
        for s, sg in (('.L', 1), ('.R', -1)) if arms else ():
            for b, o_ in (('uarm', .10), ('farm', .06)): d = Vector(at(w[b + s])) + Vector((sg * o_, 0, 0)); Q[b + s] = (B[b + s].tail_local - B[b + s].head_local).rotation_difference(d)
        _turned(ar, Q)
    else:
        pose(ar, {'spine': (lean, 0, twist * .4 * cs), 'chest': (lean * .4, 0, -twist * 1.2 * cs), 'head': (-lean * .95, 0, twist * .6 * cs)})
        if arms:
            for s, sg in (('.L', 1), ('.R', -1)): a = cs * sg; pose(ar, {'uarm' + s: (arms * a, 9 * sg, 0), 'farm' + s: (-18 - 14 * max(0, -a), 0, 0)})
    for s, a, R in feet(p): legik(ar, s, a - Vector((0, 0, dz)), R)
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
