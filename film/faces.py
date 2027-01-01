"""Faces for the figures: eyes, hair, brows, beards, skin, and a different head for every man.
Everything is made on the body at rest (it looks towards -y) and then rides on the head bone."""
from lib import *

def _co(me): v = np.zeros(len(me.vertices) * 3, np.float32); me.vertices.foreach_get('co', v); return v.reshape(-1, 3).astype(float)
def _bump(q, w): return np.exp(-(q / w) ** 2)
def _s(q): q = np.clip(q, 0, 1); return q * q * (3 - 2 * q)
def _noise(P, seed, f):
    r = np.random.default_rng(seed); o = 0
    for k in range(4): K = r.normal(0, f * (1 + k * .7), (6, 3)); o = o + (np.sin(P @ K.T + r.uniform(0, 6.28, 6))).sum(1) * .5 ** k
    return o / 6

def masks(P, ez, seed=0, ear_top=.034):
    """where things grow, for points P on the resting body; ez = height of the eyes"""
    x, y, z = np.abs(P[:, 0]), P[:, 1], P[:, 2] - ez; n = _noise(P, seed, 60) * .004; head = _s((z + .125) / .01)
    ear = _s((x - .0795) / .003) * _s((y + .068) / .006) * _s((.030 - y) / .006) * _s((z + .050) / .006) * _s((ear_top - z) / .006)
    line = np.interp(y, [-.16, -.128, -.108, -.088, -.070, -.052, -.020, .004, .020, .036, .06], [.075, .062, .052, .036, -.004, -.008, .034, .004, -.050, -.078, -.082])
    scalp = _s((z - line + n) / .009 + .5) * (1 - ear) * head
    mouth = _bump(x, .030) * _bump(z + .0685, .0095) * _s((-.120 - y) / .01)
    low = np.interp(y, [-.17, -.13, -.09, -.055, -.03], [-.043, -.050, -.052, -.030, -.004]); under = np.interp(y, [-.15, -.08, -.03, 0], [-.118, -.108, -.082, -.06])
    beard = _s((low - z + n) / .010 + .5) * _s((z - under) / .012 + .4) * _s((-.052 - y) / .010) * (1 - np.clip(mouth * 1.6, 0, 1)) * (1 - ear) * (1 - _s((.0125 - x) / .004) * _s((z + .052) / .003))
    arch = .0185 + .0046 * np.sin(np.clip((x - .012) / .048, 0, 1) * 2.5); brow = _bump(z - arch, .0032 * (1.15 - .5 * np.clip((x - .02) / .04, 0, 1))) * _s((x - .010) / .006) * _s((.060 - x) / .010) * _s((-.092 - y) / .006)
    return dict(scalp=scalp, beard=beard, brow=brow, lip=mouth, ear=ear, sock=_bump(np.hypot(x - .033, (z - .001) * 1.3), .017) * _s((-.08 - y) / .01), cheek=_bump(np.hypot(x - .045, z + .032), .024) * _s((-.07 - y) / .02), nose=_bump(np.hypot(x, z + .036), .016) * _s((-.14 - y) / .006), head=head)

def shape(me, ez, seed):
    """a different skull: low, symmetrical changes, leaving the lids where the eyes need them"""
    P = _co(me); D, w, x, y, a, h = _morph(P, ez, seed); z = P[:, 2] - ez
    P += D * w[:, None]; e = np.hypot((a - .033) / .021, 1e-9) ; lid = np.clip(1 - e ** 2, 0, 1) ** .7 * _s((-.088 - y) / .012) * h
    P[:, 2] -= .0034 * lid * _s((z - .0008) / .0035) * _s((.0165 - z) / .009); P[:, 2] += .0009 * lid * _s((-.002 - z) / .003) * _s((z + .012) / .006)          # relaxed lids: the upper one comes down over the iris
    m_ = lid * _s((z - .0005) / .003) * _s((.012 - z) / .006); P[:, 1] -= .0006 * m_; me.vertices.foreach_set('co', P.astype(np.float32).ravel()); me.update(); return P

def _morph(P, ez, seed):
    r = np.random.default_rng(seed); x, y, z = P[:, 0], P[:, 1], P[:, 2] - ez; h = _s((z + .115) / .035); a = np.abs(x); g = r.uniform(-1, 1, 10); keep = 1 - _bump(np.hypot(a - .033, z), .021) * _s((-.08 - y) / .01); w = h * keep; front = _s((-.06 - y) / .03)
    D = np.zeros_like(P); jaw = _bump(z + .080, .030); D[:, 0] += x * (.09 * g[0] * jaw + .05 * g[1] * _bump(z + .028, .026) + .03 * g[2] * _bump(z - .07, .05)) 
    chin = _bump(z + .098, .017) * _bump(a, .030) * front; D[:, 1] -= .0055 * g[3] * chin; D[:, 2] -= .0050 * g[4] * chin
    nose = _bump(a, .013) * _bump(z + .022, .024) * _s((-.125 - y) / .012); D[:, 1] -= (.0040 * g[5] + .0022) * nose; D[:, 0] += x * .22 * g[6] * _bump(z + .038, .010) * _bump(a, .024) * _s((-.12 - y) / .01); D[:, 1] -= .0030 * max(g[7], -.2) * _bump(a, .012) * _bump(z + .008, .011) * front
    D[:, 1] -= .0035 * g[8] * _bump(z - .024, .011) * _bump(a - .028, .024) * front; D[:, 1] += .0030 * (g[9] + .6) * _bump(a - .052, .014) * _bump(z + .055, .018) * front     # brow ridge, hollow of the cheek
    return D, w, x, y, a, h

def _eye_mat():
    m = bpy.data.materials.get('eye')
    if m: return m
    m, nt, b, out = material('eye'); M = nt.math; s = nt.add('ShaderNodeSeparateXYZ', {0: coords(nt, 'Object')}).outputs; r = M('SQRT', M('ADD', M('MULTIPLY', s[0], s[0]), M('MULTIPLY', s[2], s[2]))); r = nt.math('ADD', r, M('MULTIPLY', M('GREATER_THAN', s[1], 0.), 1.))
    streak = nt.noise(nt.add('ShaderNodeCombineXYZ', {0: M('MULTIPLY', M('ARCTAN2', s[0], s[2]), 9.), 1: M('MULTIPLY', r, 120.)}).outputs[0], 1.4, 4, .6)
    c = nt.ramp(M('DIVIDE', r, .0145), [(.0, (.002, .002, .002)), (.158, (.002, .002, .002)), (.185, (.055, .026, .010)), (.34, (.13, .066, .026)), (.405, (.022, .012, .008)), (.445, (.50, .43, .37)), (.75, (.46, .36, .30)), (1., (.34, .20, .16))])
    c = nt.mix(M('MULTIPLY', M('LESS_THAN', r, .0058), .55), c, nt.mix(1., c, nt.ramp(streak, [(.35, (.45, .45, .45)), (.65, (1.7, 1.6, 1.5))]), 'MULTIPLY')); nt.set(b, 'Base Color', c); nt.set(b, 'Roughness', .06); nt.set(b, 'Specular IOR Level', .55); nt.set(b, 'Subsurface Weight', .05); return m

def _hair_mat(name, col):
    m = bpy.data.materials.get(name)
    if m: return m
    m, nt, b, out = material(name); v = nt.noise(coords(nt, 'Object'), 160, 2); nt.set(b, 'Base Color', nt.mix(v, (*[c * .55 for c in col], 1), (*[c * 1.5 for c in col], 1))); nt.set(b, 'Roughness', .42); nt.set(b, 'Specular IOR Level', .35); return m

def skin(name, col, hair=(.02, .013, .008), dust=.15):
    """skin that knows where it is: redder cheeks, nose, ears and lips, darker lids, roots under the hair, stubble"""
    m, nt, b, out = material(name); m['col'] = col; M = nt.math; w = coords(nt, 'Generated'); at = lambda n: nt.add('ShaderNodeAttribute', attribute_name='f_' + n).outputs['Fac']; n1 = nt.noise(w, 14, 5, .6); mul = lambda c, k: (*[min(1, a * q) for a, q in zip(c, k)], 1)
    c = nt.mix(n1, mul(col, (1.12, 1.08, 1.04)), mul(col, (.86, .78, .72))); red = mul(col, (1.12, .70, .58)); f = M('MULTIPLY', M('ADD', M('ADD', at('cheek'), at('nose')), at('ear'), clamp=True), .55); c = nt.mix(f, c, red)
    c = nt.mix(M('MULTIPLY', at('sock'), .45), c, mul(col, (.62, .48, .45))); c = nt.mix(M('MULTIPLY', at('lip'), .85), c, mul(col, (1.0, .50, .44))); st = nt.noise(w, 700, 2); c = nt.mix(M('MULTIPLY', at('stub'), M('ADD', .35, M('MULTIPLY', st, .5))), c, (*[h * 1.6 + .02 for h in hair], 1)); c = nt.mix(M('MULTIPLY', at('scalp'), .9), c, (*hair, 1))
    c = nt.mix(nt.maprange(nt.noise(w, 30, 5, .7), .52, .78, 0, dust), c, (.55, .45, .34, 1)); nt.set(b, 'Base Color', c); r = nt.maprange(nt.noise(w, 60, 3), .3, .7, .40, .58); nt.set(b, 'Roughness', M('SUBTRACT', r, M('MULTIPLY', at('lip'), .10)))
    nt.set(b, 'Subsurface Weight', .16); nt.set(b, 'Subsurface Radius', (.010, .0032, .0016)); nt.set(b, 'Subsurface Scale', 1.)
    p = nt.add('ShaderNodeTexVoronoi', {'Vector': w, 'Scale': 520.}).outputs[0]; nt.set(b, 'Normal', nt.add('ShaderNodeBump', {'Height': M('ADD', M('MULTIPLY', p, .6), nt.noise(w, 90, 4, .6)), 'Strength': .22, 'Distance': .0008}).outputs[0]); return m

def _strands(P, N, D, L, w, seg=3, bend=None, lift_=.22):
    """flat tapering ribbons lying along the skin. P roots, N normals, D directions, L lengths, w width"""
    n = len(P); D = D - N * (D * N).sum(1, keepdims=True) * .8; D /= np.linalg.norm(D, axis=1, keepdims=True) + 1e-9; S = np.cross(D, N); V = []
    for i in range(seg + 1):
        u = i / seg; q = P + D * (L * u)[:, None] + N * (L * (lift_ * (1.5 * u - 1.35 * u * u)) + .0004)[:, None] + (bend * (u * u)[..., None] if np.ndim(u) else (bend * u * u if bend is not None else 0)); W = S * (w * (1 - .75 * u ** 2) / 2)[:, None]; V += [q - W, q + W]
    V = np.stack(V, 1).reshape(-1, 3); k = 2 * (seg + 1); f = np.array([(2 * i, 2 * i + 1, 2 * i + 3, 2 * i + 2) for i in range(seg)]); return V, (f[None] + np.arange(n)[:, None, None] * k).reshape(-1, 4)

def _comb(ez):
    """forward over the brow, and round a whorl at the crown behind it, so no part of the head is combed straight into the skull"""
    def f(p, N):
        front = np.stack([p[:, 0] * 5, np.full(len(p), -.75), np.full(len(p), -.35)], 1); q = p - np.array([.010, -.006, ez + .125]); q = q - N * (q * N).sum(1, keepdims=True); q = q / (np.linalg.norm(q, axis=1, keepdims=True) + .004); q = q + .35 * np.cross(N, q) * np.exp(-np.linalg.norm(p[:, :2] - np.array([.010, -.006]), axis=1) / .03)[:, None]
        w = _s((p[:, 1] + .065) / .045)[:, None]; return front * (1 - w) + q * w
    return f

def face(ar, o, sex='male', seed=0, hair=(.020, .012, .007), beard=0., cut='short', fine=1., mat=None, gaze=(0, 0), child=False):
    """give a figure its face. beard 0..1 (0 = stubble); cut None = shaved head; fine 1 = close-up, .15 = far away. returns the new parts"""
    if sex == 'male' and not child:                              # grown men: a real portrait (heads.py)
        import heads
        if mat: o.data.materials.clear(); o.data.materials.append(mat)
        r = np.random.default_rng(seed + 5); return heads.wear(ar, o, seed, tuple(mat['col']) if mat and 'col' in mat else (.36, .21, .13), hair, max(beard, .16), ('basic_short_hair', 'basic_short_hair', 'basic_short_hair', None)[int(r.integers(4))] if cut else None, fine, gaze)
    from people import SRC
    r = np.random.default_rng(seed); ez = 1.574 if sex == 'male' else 1.534; me = o.data; P = shape(me, ez, seed); n = len(P); m = masks(P, ez, seed)
    if cut is None: m['scalp'] *= .25
    m['stub'] = np.clip(m['beard'] * (.55 + .4 * beard) + m['brow'] * .38, 0, 1)
    for k in ('scalp', 'stub', 'lip', 'ear', 'sock', 'cheek', 'nose'): a = me.attributes.get('f_' + k) or me.attributes.new('f_' + k, 'FLOAT', 'POINT'); a.data.foreach_set('value', m[k].astype(np.float32))
    if mat: me.materials.clear(); me.materials.append(mat)
    parts = []; H = ar.pose.bones['head'].bone
    def ride(q): q.parent = ar; q.parent_type = 'BONE'; q.parent_bone = 'head'; q.matrix_parent_inverse = (Matrix.Translation((0, H.length, 0)).inverted() if False else (H.matrix_local @ Matrix.Translation((0, H.length, 0))).inverted()); parts.append(q); return q
    for sx, nm in ((1, 'L'), (-1, 'R')):
        e = bpy.data.meshes.get('eyeball')
        if e is None:
            bm = bmesh.new(); bmesh.ops.create_uvsphere(bm, u_segments=32, v_segments=24, radius=.0140)
            for v in bm.verts:
                rr = math.hypot(v.co.x, v.co.y)
                if v.co.z > 0 and rr < .0062: v.co.z += .0011 * (1 - (rr / .0062) ** 2)                             # the cornea stands proud
            bmesh.ops.rotate(bm, verts=bm.verts[:], cent=(0, 0, 0), matrix=Matrix.Rotation(math.pi / 2, 3, 'X')); e = bpy.data.meshes.new('eyeball'); bm.to_mesh(e); bm.free(); e.shade_smooth(); e.materials.append(_eye_mat())
        q = bpy.data.objects.new('eye' + nm, e); bpy.context.scene.collection.objects.link(q); q.location = (sx * .0330, -.1196, ez - .0004); q.rotation_euler = (math.radians(gaze[1]), 0, math.radians(gaze[0])); ride(q)
    me.calc_loop_triangles(); t = np.zeros(len(me.loop_triangles) * 3, np.int32); me.loop_triangles.foreach_get('vertices', t); t = t.reshape(-1, 3); T = P[t]; fn = np.cross(T[:, 1] - T[:, 0], T[:, 2] - T[:, 0]); ar_ = np.linalg.norm(fn, axis=1) / 2 + 1e-12; vn = np.zeros((n, 3)); [np.add.at(vn, t[:, i], fn) for i in range(3)]; vn /= np.linalg.norm(vn, axis=1, keepdims=True) + 1e-12
    def grow(mask, count, L, w, comb, wild, bend, name, lift=0.):
        q = ar_ * np.clip(mask[t].mean(1), 0, 1) ** 1.5; count = max(60, int(count * fine)); i = r.choice(len(t), count, p=q / q.sum()); b = r.dirichlet((1, 1, 1), count); p = (T[i] * b[..., None]).sum(1); N = (vn[t[i]] * b[..., None]).sum(1); N /= np.linalg.norm(N, axis=1, keepdims=True); D = comb(p, N) + r.normal(0, wild, (count, 3)) + N * lift * .3
        cl = np.stack([_noise(p, seed + 5 + k, 75) for k in range(3)], 1); D = D / (np.linalg.norm(D, axis=1, keepdims=True) + 1e-9) + cl * wild * 3.; LL = L * r.uniform(.6, 1.25, count); V, F = _strands(p, N, D, LL, np.full(count, w / max(fine, .05) ** .42), 3, cl * (LL * bend)[:, None], lift_=lift); g = bpy.data.meshes.new(name); g.from_pydata(V.tolist(), [], F.tolist()); g.update(); g.shade_smooth(); g.materials.append(_hair_mat('hair%.3f' % hair[0], hair)); h = bpy.data.objects.new(name, g); bpy.context.scene.collection.objects.link(h); ride(h)
    if cut: grow(m['scalp'], 24000, .020 if cut == 'short' else .034, .00055, _comb(ez), .15, .45, 'hair', .24)
    grow(m['brow'], 950, .0068, .00026, lambda p, N: np.stack([np.sign(p[:, 0]) * 1., 0 * p[:, 0], .42 - 12 * (np.abs(p[:, 0]) - .012)], 1), .12, .1, 'brow', .12)
    if beard > .15: grow(m['beard'], 9000 * beard, .006 + .016 * beard, .00045, lambda p, N: np.stack([p[:, 0] * 2, 0 * p[:, 0] - .25, 0 * p[:, 0] - 1.], 1), .20, .6, 'beard', .34)
    # lashes: a dark edge to the upper lid
    return parts
