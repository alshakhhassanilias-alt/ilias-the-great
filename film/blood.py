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

def _soak(m, arrive, wet=.22, soak=.3, dark=1., grain=60., core=None, fuzz=.35):
    """blood over an existing material. arrive(nt) -> socket: the second at which it reaches this spot (0 = never)"""
    nt = NT(m.node_tree); b = [n for n in nt.n if n.type == 'BSDF_PRINCIPLED'][0]; T = nt.add('ShaderNodeValue'); _NOW.append(T); a = arrive(nt); no = nt.noise(coords(nt, 'Object'), grain, 5, .65)
    age = nt.math('ADD', nt.math('SUBTRACT', T.outputs[0], a), nt.math('MULTIPLY', nt.math('SUBTRACT', no, .5), fuzz * 2)); f = nt.math('MULTIPLY', nt.maprange(age, 0, soak, 0, 1, True), nt.math('GREATER_THAN', a, .01))
    link = lambda k: b.inputs[k].links[0].from_socket if b.inputs[k].links else (tuple(b.inputs[k].default_value) if hasattr(b.inputs[k].default_value, '__len__') else b.inputs[k].default_value)
    col = nt.mix(nt.maprange(no, .3, .7, 0, 1), (*[c * dark for c in FRESH], 1), (*[c * dark * .55 for c in FRESH], 1)); c0 = link('Base Color')
    if core: g = nt.maprange(nt.add('ShaderNodeAttribute', attribute_name='bl_d').outputs['Fac'], .0, 1., 0, 1); col = nt.mix(nt.math('MULTIPLY', g, .85), col, (.012, .0008, .0008, 1))
    nt.set(b, 'Base Color', nt.mix(nt.math('MULTIPLY', f, .94), c0, col)); r0 = link('Roughness'); nt.set(b, 'Roughness', nt.math('ADD', nt.math('MULTIPLY', r0, nt.math('SUBTRACT', 1., f)), nt.math('MULTIPLY', f, wet)))
    if 'Subsurface Weight' in b.inputs and not b.inputs['Subsurface Weight'].links: nt.set(b, 'Subsurface Weight', nt.math('MULTIPLY', b.inputs['Subsurface Weight'].default_value, nt.math('SUBTRACT', 1., f)))
    return f

def _attr(o, k, v): a = o.data.attributes.get(k) or o.data.attributes.new(k, 'FLOAT', 'POINT'); a.data.foreach_set('value', np.asarray(v, np.float32))

def wound(ar, body, others, sword):
    """mark where it will show. body = the skin, others = what he wears. returns the place on his skin"""
    from shots_a import np_fbm
    del _NOW[:]; sk = Skin(ar, body, (.055, 0, 1.115)); w = sk.rest; seen = set()
    for o in [body, *others]:
        P = np.empty(len(o.data.vertices) * 3, np.float32); o.data.vertices.foreach_get('co', P); P = P.reshape(-1, 3).astype(float); dx, dz = P[:, 0] - w[0], P[:, 2] - w[2]; d = np.hypot(dx, dz); fr = P[:, 1] < w[1] + .13; n = np_fbm(P[:, 0], P[:, 2], 77, 4, 26.)
        a = np.where(d < .085, HIT + .03 + 1.1 * (d / .085) ** 1.6 + .25 * n, 99.); a = np.where(fr, a, 99.)
        for k, (x0, wd, ln, v, t0) in enumerate(((0, .016, .62, .34, .05), (.034, .010, .40, .26, .35), (-.030, .011, .50, .30, .22), (-.062, .007, .26, .22, .6))):       # it finds its own ways down
            path = x0 + .012 * np.sin(-dz * 21 + k * 2) + .10 * (-dz) * (.25 - .2 * k); q = fr & (np.abs(dx - path) < wd * (1 + .5 * n)) & (dz < .02) & (dz > -ln); a = np.where(q, np.minimum(a, HIT + t0 + np.maximum(-dz, 0) / v), a)
        cloth = o is not body
        # and down the left thigh, the side we look down on. Every run fades in time, not in space: beside it the blood simply never gets there, so no edge follows the mesh
        up = lambda q, w_: 14 * np.maximum(q / w_ - 1, 0); lim = w[1] + .10 + .5 * np.clip(-dz - .08, 0, .25); late = up(1 + (P[:, 1] - lim) / .05, 1)
        for x0, x1, wd, ln, v, t0 in ((.05, .105, .022, .74, .55, .30), (.075, .150, .014, .60, .42, .50), (.02, .075, .017, .68, .46, .42)): u = np.clip(-dz / .45, 0, 1.6); off = np.abs(dx - x0 - (x1 - x0) * u - .010 * np.sin(-dz * 17 + x0 * 90)); a = np.minimum(a, HIT + t0 + np.abs(dz) / v + up(off, wd * (1 + .6 * n)) + up(np.maximum(-dz, 0), ln * (1 + .2 * n)) + 60 * np.maximum(dz - .02, 0) + late) if not cloth else a
        if cloth: a = np.minimum(a, np.where(fr & (dz < 0) & (np.abs(dx) < .055 + .20 * np.clip(-dz, 0, .2) + .02 * n), HIT + .25 + np.maximum(-dz, 0) / .20 + np.abs(dx) * 5, 99.))
        else:                                       # the hand that he presses on it
            hv = {g.index for g in o.vertex_groups if g.name.endswith('.R') and g.name.startswith(('hand', 'index', 'middle', 'ring', 'pinky', 'thumb'))}; h = np.array([sum(g.weight for g in v.groups if g.group in hv) > .5 for v in o.data.vertices]); nh = np_fbm(P[:, 0], P[:, 2] + P[:, 1], 78, 3, 40.); a = np.where(h, 7.35 + .9 * np.clip(nh + .4, 0, 1.2), a); fr = fr | h
        if cloth: R_ = np.hypot(np.where(dx > 0, dx / .25, dx / .13), np.where(dz > 0, dz / .05, dz / .34)) + .35 * n + .9 * np.maximum(P[:, 1] - w[1] - .20, 0) / .12; a = HIT + .20 + 1.0 * np.clip(R_, 0, 9) ** 1.5 + 6 * np.maximum(R_ - 1, 0)          # cloth drinks: one stain, growing
        a = np.minimum(a + 40 * np.maximum(a - HIT - (2.6 if cloth else 2.0), 0), 99.); fr = np.ones(len(a), bool)          # and then it stops running
        _attr(o, 'bl', np.where(fr, a, 99.)); _attr(o, 'bl_d', np.where(fr, np.exp(-(d / .013) ** 2), 0))
        for m in o.data.materials:
            if m and m.name not in seen: seen.add(m.name); _soak(m, lambda nt: nt.add('ShaderNodeAttribute', attribute_name='bl').outputs['Fac'], wet=.55 if cloth else .20, core=not cloth, dark=.8 if cloth else 1.)
    m = sword.data.materials[0].copy(); m.name = 'blade'; sword.data.materials[0] = m
    def on_blade(nt):                               # thick at the point, thinning into streaks where the blade was wiped on its way out
        O = coords(nt, 'Object'); y = nt.add('ShaderNodeSeparateXYZ', {0: O}).outputs[1]; st = nt.noise(nt.add('ShaderNodeMapping', {'Vector': O, 'Scale': (1., .10, 1.)}).outputs[0], 95, 4, .7); bl = nt.noise(O, 26, 4, .65); e = nt.math('ADD', y, nt.math('ADD', nt.math('MULTIPLY', nt.math('SUBTRACT', st, .5), .55), nt.math('MULTIPLY', nt.math('SUBTRACT', bl, .5), .30))); return nt.math('ADD', HIT + .02, nt.math('MULTIPLY', nt.maprange(e, .37, .33, 0, 1), 90.))
    f = _soak(m, on_blade, wet=.16, soak=.6, grain=90., fuzz=.02, dark=.62); nt = NT(m.node_tree); b = [n for n in nt.n if n.type == 'BSDF_PRINCIPLED'][0]; nt.set(b, 'Metallic', nt.math('MULTIPLY', b.inputs['Metallic'].default_value, nt.math('SUBTRACT', 1., f)))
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
    x = np.arange(box[0], box[1], px); y = np.arange(box[2], box[3], px); X, Y = np.meshgrid(x, y, indexing='ij'); a = np.full(X.shape, 99.); n = np_fbm(X, Y, 91, 5, 24.)
    for q in D:
        T = q[8] - q[0]; cx, cy = q[1] + q[4] * T, q[2] + q[5] * T; R = 2.4 * q[7] + .005; v = np.hypot(q[4], q[5]); c, s = (q[4] / v, q[5] / v) if v > 1e-6 else (1, 0); ln = R * (1 + min(1.6, v * .55)); i = slice(*np.searchsorted(x, (cx - 3 * ln, cx + 3 * ln))); j = slice(*np.searchsorted(y, (cy - 3 * ln, cy + 3 * ln)))
        dx, dy = X[i, j] - cx, Y[i, j] - cy; d = np.hypot((dx * c + dy * s) / ln, (dy * c - dx * s) / R) + .55 * n[i, j]; a[i, j] = np.minimum(a[i, j], q[8] + 9. * np.clip(d - .75, 0, 9))
    for px_, py, t0, dt, R in pools: d = np.hypot(X - px_, (Y - py) * 1.2) + R * .42 * np_fbm(X, Y, 92, 5, 5.) + .020 * n; a = np.minimum(a, t0 + dt * np.clip(d / R, 0, 9) ** 2 + 60 * np.clip(d / R - 1.7, 0, 9))
    im = bpy.data.images.new('drunk', len(x), len(y), float_buffer=True, is_data=True); im.pixels.foreach_set(np.repeat(np.minimum(a, 99.).T.ravel()[:, None], 4, 1).astype(np.float32).ravel()); im.update(); im.pack()
    def arrive(nt): w = nt.add('ShaderNodeMapping', {'Vector': coords(nt, 'World'), 'Location': (-box[0] / (len(x) * px), -box[2] / (len(y) * px), 0), 'Scale': (1 / (len(x) * px), 1 / (len(y) * px), 1)}); t = nt.add('ShaderNodeTexImage', {'Vector': w.outputs[0]}, extension='CLIP'); t.image = im; return t.outputs[0]
    _soak(o.data.materials[0], arrive, wet=.42, soak=.45, dark=.58, grain=70., fuzz=.12)
