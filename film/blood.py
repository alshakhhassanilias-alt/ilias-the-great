"""The wound in the arena: where the blade goes in, what runs from it, what lands on the sand. Times are seconds of shot 10."""
from lib import *
from colosseum import set_mesh
HIT, OUT = 6.5, 6.98                 # the blade is in, the blade is out
FRESH = (.115, .0035, .0025)

class Skin:
    """follow one place on a body that moves: its rest position, carried by the same bones as the skin round it"""
    def __init__(s, ar, o, near, front=True):
        P = np.empty(len(o.data.vertices) * 3, np.float32); o.data.vertices.foreach_get('co', P); P = P.reshape(-1, 3).astype(float); d = np.abs(P[:, 0] - near[0]) + np.abs(P[:, 2] - near[2]); c = np.where(d < .03)[0]; i = int(c[P[c, 1].argmin()]); s.ar, s.rest = ar, P[i]; nb = {g.index: g.name for g in o.vertex_groups}
        W = [(nb[g.group], g.weight) for g in o.data.vertices[i].groups if nb[g.group] in ar.data.bones]; t = sum(w for _, w in W); s.W = [(n, w / t) for n, w in W]; s.n0 = o.data.vertices[i].normal.copy()
    def at(s):
        p = Vector((0, 0, 0)); n = Vector((0, 0, 0))
        for b, w in s.W: pb = s.ar.pose.bones[b]; M = s.ar.matrix_world @ pb.matrix @ pb.bone.matrix_local.inverted(); p += w * (M @ Vector(s.rest)); n += w * (M.to_3x3() @ s.n0)
        return p, n.normalized()

_NOW = []
def now(t):
    """what time it is, for everything that is getting bloody"""
    for n in _NOW: n.outputs[0].default_value = t

class E:
    """arithmetic on shader sockets, so that a stain can be written down like a formula and is as sharp as the picture, not as the mesh"""
    nt = None
    def __init__(s, v): s.v = v.v if isinstance(v, E) else v
    def _o(s, op, b=0., rev=False): b = b.v if isinstance(b, E) else b; return E(s.nt.math(op, b, s.v) if rev else s.nt.math(op, s.v, b))
    def __add__(s, b): return s._o('ADD', b)
    __radd__ = __add__
    def __mul__(s, b): return s._o('MULTIPLY', b)
    __rmul__ = __mul__
    def __sub__(s, b): return s._o('SUBTRACT', b)
    def __rsub__(s, b): return s._o('SUBTRACT', b, True)
    def __truediv__(s, b): return s._o('DIVIDE', b)
    def __pow__(s, b): return s._o('POWER', b)
    def abs(s): return s._o('ABSOLUTE')
    def sin(s): return s._o('SINE')
    def min(s, b): return s._o('MINIMUM', b)
    def max(s, b): return s._o('MAXIMUM', b)
    def step(s, a, b): return E(s.nt.maprange(s.v, a, b, 0, 1, True))

def _soak(m, arrive, wet=.22, soak=.3, dark=1., grain=60., core=False, fuzz=.35, stain=0.):
    """blood over an existing material. arrive(nt) -> (the second at which it reaches this spot, how much of it there is: 0..1, how near the wound)"""
    nt = NT(m.node_tree); b = [n for n in nt.n if n.type == 'BSDF_PRINCIPLED'][0]; T = nt.add('ShaderNodeValue'); _NOW.append(T); E.nt = nt; a, cov, near = arrive(nt); no = E(nt.noise(coords(nt, 'Object'), grain, 5, .65))
    f = (E(T.outputs[0]) - a + (no - .5) * (fuzz * 2)).step(0, soak) * cov; thick = f.step(.45, 1.)
    link = lambda k: b.inputs[k].links[0].from_socket if b.inputs[k].links else (tuple(b.inputs[k].default_value) if hasattr(b.inputs[k].default_value, '__len__') else b.inputs[k].default_value)
    col = nt.mix(nt.maprange(no.v, .3, .7, 0, 1), (*[c * dark for c in FRESH], 1), (*[c * dark * .55 for c in FRESH], 1)); c0 = link('Base Color')
    if stain: col = nt.mix(thick.v, nt.mix(1., c0, (.42, .10, .07, 1), 'MULTIPLY'), col)             # where little has soaked in, the thing itself only darkens and reddens
    if core: col = nt.mix((near * .85).v, col, (.012, .0008, .0008, 1))
    nt.set(b, 'Base Color', nt.mix((f * .95).v, c0, col)); r0 = E(link('Roughness')); w = thick if stain else f; nt.set(b, 'Roughness', (r0 * (1. - w) + w * wet).v)
    if 'Subsurface Weight' in b.inputs and not b.inputs['Subsurface Weight'].links: nt.set(b, 'Subsurface Weight', ((1. - f) * b.inputs['Subsurface Weight'].default_value).v)
    return f.v

def _attr(o, k, v): a = o.data.attributes.get(k) or o.data.attributes.new(k, 'FLOAT', 'POINT'); a.data.foreach_set('value', np.asarray(v, np.float32))

def _place(nt, w):
    q = nt.add('ShaderNodeAttribute', attribute_name='rest0').outputs['Vector']; X = nt.add('ShaderNodeSeparateXYZ', {0: q}).outputs; nz = lambda sc, k, d=4, st=(1, 1, 1): E(nt.noise(nt.add('ShaderNodeMapping', {'Vector': q, 'Scale': st, 'Location': (k * 3.1, k * 1.7, k)}).outputs[0], sc, d, .6)) - .5
    return E(X[0]) - w[0], E(X[1]) - w[1], w[2] - E(X[2]), nz

def _skin(nt, w):
    """what runs down him: a few heavy trickles and many thin ones, each finding its own way, and a smear where he has held it"""
    x, y, d, nz = _place(nt, w); fine = nz(150, 1); mid = nz(38, 2); sway = nz(11, 3, 3, (.25, .25, 1)); sway2 = nz(30, 4, 2, (.25, .25, 1)); r = (x * x + d * d) ** .5; best = None; a = None
    # start, drift per metre, half width, length, metres a second, seconds after the blade
    R_ = [(0, .02, .0105, .60, .34, .05), (.024, -.05, .0060, .36, .26, .35), (-.024, .06, .0070, .46, .30, .22), (-.050, -.02, .0038, .24, .22, .6), (.012, .05, .0036, .52, .28, .75), (-.012, -.07, .0032, .40, .24, .9)] + [(.044, .11, .0125, .74, .55, .30), (.066, .17, .0072, .58, .42, .50), (.020, .12, .0088, .68, .46, .42), (.082, .10, .0038, .50, .38, .8), (.034, .16, .0040, .62, .40, .95), (.056, .06, .0032, .70, .36, 1.05)]
    for k, (x0, dr, wd, ln, v, t0) in enumerate(R_):
        u = d / ln; path = x0 + d.max(0.) * dr + (sway * (.055 + .012 * (k % 3)) + sway2 * (.018 * (1 if k % 2 else -1))) * d.step(0, .10); off = (x - path).abs(); wid = ((1.02 - u).max(0.) ** .45 * .85 + .15) * wd * (1. + mid * 1.1); sd = (wid - off).min(d + .015).min((ln - d) * .5); tk = d.max(0.) / v + (HIT + t0) + (sd * -1. - .003).max(0.) * 900.
        best = sd if best is None else best.max(sd); a = tk if a is None else a.min(tk)
    lim = (.10 + (d - .08).max(0.).min(.25) * .5 - y); best = best.min(lim); pud = (.034 + mid * .045 - r).min(lim); a = a.min(HIT + .03 + r * 9. + (pud * -1. - .003).max(0.) * 900.); best = best.max(pud); c1 = (best + fine * .0022).step(-.0012, .0018)
    sm = ((best * -1.) / .030); smear = (1. - sm).max(0.) * (nz(24, 6, 5, (1, 1, .35)) * 2.4 + .55).step(.35, .95) * .55 * (.62 - d).step(0, .2) * (d + .03).step(0, .03); a = a.min(HIT + .9 + d.max(0.) / .5 + (1. - (smear * 30.).min(1.)) * 50.)
    h = E(nt.add('ShaderNodeAttribute', attribute_name='blh').outputs['Fac']); hc = (h + mid * .9 + fine * .5).step(.55, .95) * .92; a = a.min(7.35 + (mid + .3).max(0.) * 1.4 + (1. - (hc * 30.).min(1.)) * 50.)
    return a, c1.max(smear).max(hc), (1. - (r / .015).min(1.)) ** .5

def _cloth(nt, w):
    """cloth drinks: one stain, growing, its rim wandering along the threads"""
    x, y, d, nz = _place(nt, w); wx = nt.math('MULTIPLY_ADD', nt.math('GREATER_THAN', x.v, 0.), .25 - .13, .13); wz = nt.math('MULTIPLY_ADD', nt.math('GREATER_THAN', d.v, 0.), .34 - .05, .05); X, Z = x / E(wx), d / E(wz)
    R_ = (X * X + Z * Z) ** .5 + nz(16, 1, 4) * .75 + nz(90, 2, 3, (1, 1, .3)) * .28 + (y - .20).max(0.) * 7.5; return R_.max(0.) ** 1.5 + (HIT + .20), 1. - R_.step(.72, 1.22), None

def wound(ar, body, others, sword):
    """mark where it will show. body = the skin, others = what he wears. returns the place on his skin"""
    from shots_a import np_fbm
    del _NOW[:]; sk = Skin(ar, body, (.055, 0, 1.115)); w = sk.rest; seen = set()
    for o in [body, *others]:
        P = np.empty(len(o.data.vertices) * 3, np.float32); o.data.vertices.foreach_get('co', P); at = o.data.attributes.get('rest0') or o.data.attributes.new('rest0', 'FLOAT_VECTOR', 'POINT'); at.data.foreach_set('vector', P); cloth = o is not body
        if not cloth:                               # the hand that he presses on it
            hv = {g.index for g in o.vertex_groups if g.name.endswith('.R') and g.name.startswith(('hand', 'index', 'middle', 'ring', 'pinky', 'thumb'))}; _attr(o, 'blh', [min(1., sum(g.weight for g in v.groups if g.group in hv)) for v in o.data.vertices])
        for m in o.data.materials:
            if m and m.name not in seen: seen.add(m.name); _soak(m, (lambda nt: _cloth(nt, w)) if cloth else (lambda nt: _skin(nt, w)), wet=.62 if cloth else .17, core=not cloth, dark=.62 if cloth else .85, fuzz=.10, soak=.35 if cloth else .22, stain=1. if cloth else 0.)
    m = sword.data.materials[0].copy(); m.name = 'blade'; sword.data.materials[0] = m
    def on_blade(nt):                               # thick at the point, thinning into streaks where the blade was wiped on its way out
        O = coords(nt, 'Object'); y = nt.add('ShaderNodeSeparateXYZ', {0: O}).outputs[1]; st = nt.noise(nt.add('ShaderNodeMapping', {'Vector': O, 'Scale': (1., .10, 1.)}).outputs[0], 95, 4, .7); bl = nt.noise(O, 26, 4, .65); e = nt.math('ADD', y, nt.math('ADD', nt.math('MULTIPLY', nt.math('SUBTRACT', st, .5), .55), nt.math('MULTIPLY', nt.math('SUBTRACT', bl, .5), .30))); return nt.math('ADD', HIT + .02, nt.math('MULTIPLY', nt.maprange(e, .37, .33, 0, 1), 90.))
    f = _soak(m, lambda nt: (E(on_blade(nt)), E(1.), None), wet=.16, soak=.6, grain=90., fuzz=.02, dark=.62); nt = NT(m.node_tree); b = [n for n in nt.n if n.type == 'BSDF_PRINCIPLED'][0]; nt.set(b, 'Metallic', nt.math('MULTIPLY', b.inputs['Metallic'].default_value, nt.math('SUBTRACT', 1., f)))
    return sk

def drops(track):
    """track(t) -> (wound, outward, blade direction, blade tip). every drop: born, where, how fast, how big"""
    r = np.random.default_rng(17); D = []
    def burst(t0, dur, n, along, up, side, size, src='wound'):
        for _ in range(n):
            t = t0 + dur * r.random() ** 1.4; w, o, d, tip = (np.array(q) for q in track(t)); v = -d * r.uniform(*along) + np.array([0, 0, r.uniform(*up)]) + r.normal(0, side, 3); D.append((t, *((w + o * .01) if src == 'wound' else tip), *v, float(np.clip(size * np.exp(r.normal(0, .75)), .0014, .016))))
    burst(HIT + .03, .10, 44, (.2, 1.5), (.2, 1.5), .40, .0045); burst(OUT - .02, .24, 170, (.1, 1.9), (-.2, 1.1), .33, .0042)
    for k, t0 in enumerate((7.24, 7.52, 7.84, 8.2)): burst(t0, .16, 34 - 5 * k, (.0, .40), (-.1, .30), .13, .0052)
    burst(7.1, 1.4, 46, (0, .12), (-.2, 0), .05, .005); burst(OUT + .10, 1.0, 26, (-.3, .5), (-.2, .3), .18, .0042, 'tip')
    D = np.array(D); z, vz = D[:, 3], D[:, 6]; fall = (vz + np.sqrt(vz ** 2 + 2 * 9.81 * np.maximum(z, .01))) / 9.81; return np.c_[D, D[:, 0] + fall]

_ICO = None
def show(o, D, t):
    """the drops that are in the air now, drawn out along their way"""
    global _ICO
    if _ICO is None: bm = bmesh.new(); bmesh.ops.create_icosphere(bm, subdivisions=2, radius=1); _ICO = np.array([v.co[:] for v in bm.verts]), np.array([[v.index for v in f.verts] + [f.verts[2].index] for f in bm.faces]); bm.free()
    q = D[(D[:, 0] <= t) & (D[:, 8] > t)]; V, F = _ICO
    if not len(q): set_mesh(o, np.array([(0, 0, -9), (0, .001, -9), (.001, 0, -9)], float), np.array([(0, 1, 2, 2)])); return
    a = (t - q[:, 0])[:, None]; P = q[:, 1:4] + q[:, 4:7] * a + np.array([0, 0, -4.905]) * a * a; v = q[:, 4:7] + np.array([0, 0, -9.81]) * a; s = np.linalg.norm(v, axis=1, keepdims=True); u = v / (s + 1e-6); k = 1 + np.minimum(s * .45, 1.5) * (.3 + 1.4 * np.mod(q[:, 0:1] * 977., 1)); rad = q[:, 7:8]; al = V @ u.T          # (verts, drops)
    W = P[:, None] + rad[:, None] * (V[None] / np.sqrt(k)[:, None] + (al.T[..., None] * u[:, None]) * (k - 1 / np.sqrt(k))[:, None]); set_mesh(o, W.reshape(-1, 3), (F[None] + np.arange(len(q))[:, None, None] * len(V)).reshape(-1, 4), None, True)

def liquid():
    m, nt, b, out = material('blood'); nt.set(b, 'Base Color', (*FRESH, 1)); nt.set(b, 'Roughness', .08); nt.set(b, 'Specular IOR Level', .55); nt.set(b, 'Subsurface Weight', .25); nt.set(b, 'Subsurface Radius', (.004, .0004, .0003)); o = mesh('drops', [(0, 0, -9), (0, .001, -9), (.001, 0, -9)], [(0, 1, 2)], m, True); return o

def sand(o, X, Y, D, pools, box=(-1.3, 3.3, -1.5, 1.7), px=.0035):
    """what the ground has drunk: a mark for every drop, and the pools under him: (x, y, first second, seconds, radius). Painted finer than the sand itself is modelled"""
    from shots_a import np_fbm
    x = np.arange(box[0], box[1], px); y = np.arange(box[2], box[3], px); X, Y = np.meshgrid(x, y, indexing='ij'); a = np.full(X.shape, 99.); c_ = np.zeros(X.shape); n = np_fbm(X, Y, 91, 5, 24.)
    for q in D:
        T = q[8] - q[0]; cx, cy = q[1] + q[4] * T, q[2] + q[5] * T; R = 2.4 * q[7] + .005; v = np.hypot(q[4], q[5]); c, s = (q[4] / v, q[5] / v) if v > 1e-6 else (1, 0); ln = R * (1 + min(1.6, v * .55)); i = slice(*np.searchsorted(x, (cx - 3 * ln, cx + 3 * ln))); j = slice(*np.searchsorted(y, (cy - 3 * ln, cy + 3 * ln)))
        dx, dy = X[i, j] - cx, Y[i, j] - cy; d = np.hypot((dx * c + dy * s) / ln, (dy * c - dx * s) / R) + .55 * n[i, j]; a[i, j] = np.minimum(a[i, j], q[8] + 1.6 * np.clip(d - .75, 0, 9)); c_[i, j] = np.maximum(c_[i, j], np.clip((1.45 - d) / .75, 0, 1))
    for px_, py, t0, dt, R in pools: d = np.hypot(X - px_, (Y - py) * 1.2) + R * .42 * np_fbm(X, Y, 92, 5, 5.) + .020 * n; a = np.minimum(a, t0 + dt * np.clip(d / R, 0, 9) ** 2); c_ = np.maximum(c_, np.clip((1.95 - d / R) / .60, 0, 1))
    im = bpy.data.images.new('drunk', len(x), len(y), float_buffer=True, is_data=True); im.pixels.foreach_set(np.stack([np.minimum(a, 99.).T.ravel(), c_.T.ravel(), 0 * a.ravel(), 0 * a.ravel() + 1], 1).astype(np.float32).ravel()); im.update(); im.pack()
    def arrive(nt): w = nt.add('ShaderNodeMapping', {'Vector': coords(nt, 'World'), 'Location': (-box[0] / (len(x) * px), -box[2] / (len(y) * px), 0), 'Scale': (1 / (len(x) * px), 1 / (len(y) * px), 1)}); t = nt.add('ShaderNodeTexImage', {'Vector': w.outputs[0]}, extension='CLIP'); t.image = im; q = nt.add('ShaderNodeSeparateColor', {0: t.outputs[0]}).outputs; g = E(nt.noise(coords(nt, 'World'), 210., 3, .7)) - .5; return E(q[0]), (E(q[1]) + g * E(q[1]).step(0, .12) * .9).step(.10, .85), None
    _soak(o.data.materials[0], arrive, wet=.40, soak=.45, dark=.50, grain=70., fuzz=.12, stain=1.)
