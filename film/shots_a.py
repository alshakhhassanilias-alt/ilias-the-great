"""Act I: water, sediment, iron, light, the mark."""
import plants as PL
from lib import *
import stone as ST, props as PR
from shots_const import np_fbm

def update_mesh(o, v, f=None):
    """replace geometry in place (numpy)"""
    me = o.data
    same = f is None
    if not same and len(me.vertices) == len(v) and len(me.polygons) == len(f) and len(me.loops) == np.size(f):          # as many points and faces is not yet the same surface
        i = np.empty(len(me.loops), np.int32); me.loops.foreach_get('vertex_index', i); same = np.array_equal(i, np.asarray(f).ravel())
    if same:
        me.vertices.foreach_set('co', np.asarray(v, np.float32).ravel()); me.update(); return
    mats = list(me.materials); me.clear_geometry()
    f = np.asarray(f, np.int32); k = f.shape[1]
    me.vertices.add(len(v)); me.vertices.foreach_set('co', np.asarray(v, np.float32).ravel())
    me.loops.add(f.size); me.loops.foreach_set('vertex_index', f.ravel())
    me.polygons.add(len(f)); me.polygons.foreach_set('loop_start', np.arange(0, f.size, k, dtype=np.int32))
    me.update(); me.shade_smooth()

def verts_(o): v = np.zeros(len(o.data.vertices) * 3, np.float32); o.data.vertices.foreach_get('co', v); return v.reshape(-1, 3).astype(float)

def gridfaces(nx, ny, flip=False):
    i, j = np.meshgrid(np.arange(nx - 1), np.arange(ny - 1), indexing='ij'); a = (i * ny + j).ravel()
    f = np.stack([a, a + ny, a + ny + 1, a + 1], 1); return f[:, ::-1] if flip else f

# ------------------------------------------------------------------ 02 / 23  under the surface
def _bed(seed=0, focus=None, tile=2.04):
    m, nt, b, out = material('bed')
    v = coords(nt, 'World', 1 / 1.6)
    c = nt.mix(.5, boximg(nt, A.acg('Travertine009')['diff'], v), boximg(nt, A.ph_tex('coast_sand_01')['diff'], v))
    w = coords(nt, 'World'); sand = A.ph_tex('damp_sand', '4k'); vs = coords(nt, 'World', 1 / tile)            # sand that was photographed grain by grain, over the wide tones of the lake floor
    c = nt.mix(.62, c, nt.add('ShaderNodeHueSaturation', {'Color': boximg(nt, sand['diff'], vs), 'Saturation': .62, 'Value': 2.1}).outputs[0])
    t = _T()
    im = bpy.data.images.new('caustic', 512, 512, float_buffer=True); im.colorspace_settings.name = 'Non-Color'
    n = nt.add('ShaderNodeTexImage', {'Vector': nt.add('ShaderNodeMapping', {'Vector': w, 'Scale': (1 / 3.4,) * 3}).outputs[0]}, extension='REPEAT'); n.image = im
    ca = n.outputs[0]; t.caustic = im
    lit = nt.math('ADD', .34, nt.math('MULTIPLY', ca, 1.35))
    c = nt.mix(1., c, nt.add('ShaderNodeCombineColor', {0: lit, 1: lit, 2: lit}).outputs[0], 'MULTIPLY')
    nt.set(b, 'Base Color', c); nt.set(b, 'Roughness', .9); nt.set(b, 'Specular IOR Level', .1)
    low = nt.add('ShaderNodeBump', {'Height': nt.noise(w, 24, 3, .5), 'Strength': .5, 'Distance': .007}).outputs[0]
    nt.set(b, 'Normal', nt.add('ShaderNodeBump', {'Height': boximg(nt, sand['disp'], vs, True), 'Strength': .9, 'Distance': .0045 * tile / 2.04, 'Normal': low}).outputs[0])
    x = np.linspace(-7, 7, 420); y = np.linspace(-3, 11, 420)
    if focus: x0, x1, y0, y1, st = focus; ins = lambda q, a, b: np.sort(np.concatenate([q[(q < a) | (q > b)], np.arange(a, b, st)])); x = ins(x, x0, x1); y = ins(y, y0, y1)      # fine sand where something will touch it
    X, Y = np.meshgrid(x, y, indexing='ij')
    def H(X, Y):
        a = np_fbm(X, Y, 3 + seed, 5, .35) * .35; ter = a * 9; ter = (np.floor(ter) + np.clip((ter - np.floor(ter)) * 2.2 - .6, 0, 1)) / 9     # travertine terraces
        return .55 * a + .45 * ter + np_fbm(X, Y, 5, 4, 3.) * .018
    Z = H(X, Y); o = mesh('bed', [(0, 0, 0)], [], m); update_mesh(o, np.stack([X, Y, Z], -1).reshape(-1, 3), gridfaces(len(x), len(y))); t.X, t.Y, t.Z = X, Y, Z
    return o, t, H

class _T:            # carries the per-frame caustic map
    pass
_cw = None
_ci = {}
def caustic(im, t):
    '''light focused by a rippling surface: intensity = 1/|det(I + d*Hessian(h))|'''
    global _cw
    n = 512
    if _cw is None:
        r = np.random.default_rng(3); k = []
        while len(k) < 34:
            a, b = r.integers(-9, 10, 2); m = math.hypot(a, b)
            if 1.5 < m < 9.5: k.append((a, b, r.uniform(0, 6.28), r.uniform(.5, 1) / m ** 2.0, math.sqrt(m) * .95))
        _cw = k
    y, x = np.meshgrid(np.arange(n) / n * 2 * np.pi, np.arange(n) / n * 2 * np.pi); xx = yy = xy = 0
    for a, b, ph, am, w in _cw:
        s = am * np.sin(a * x + b * y + ph + w * t); xx = xx - a * a * s; yy = yy - b * b * s; xy = xy - a * b * s
    d = .42; J = np.abs((1 + d * xx) * (1 + d * yy) - (d * xy) ** 2); c = np.clip(.22 / (J + .05), 0, 2.6)
    from scipy import ndimage as ndi
    c = ndi.gaussian_filter(c, 1.2, mode='wrap').astype(np.float32); px = np.stack([c, c, c, np.ones_like(c)], -1); k = id(im)
    # the renderer keeps the pixels of an image it has already loaded, so every frame gets a new one
    if k not in _ci: _ci[k] = [n_ for m in bpy.data.materials if m.node_tree for n_ in m.node_tree.nodes if n_.type == 'TEX_IMAGE' and n_.image == im]
    old = _ci[k][0].image; new = bpy.data.images.new('caustic', n, n, float_buffer=True); new.colorspace_settings.name = 'Non-Color'; new.pixels.foreach_set(px.ravel()); new.update()
    for n_ in _ci[k]: n_.image = new
    bpy.data.images.remove(old)

def _reed(name, L=1.1, mat=None):
    vs = []; fs = []; n = 40; k = 8
    for i in range(n + 1):
        u = i / n; r = .011 * (1 - .4 * u) * (1.35 if i % 9 == 0 else 1)
        for j in range(k): a = j / k * 2 * math.pi; vs.append((u * L, r * math.cos(a) + .03 * math.sin(u * 2.4), r * math.sin(a) + .05 * u * u))
    for i in range(n):
        for j in range(k): a = i * k + j; b = i * k + (j + 1) % k; fs.append((a, a + k, b + k, b))
    return mesh(name, vs, fs, mat or flat('reed', (.36, .28, .11), .6), True)

def _underwater(seed=0, focus=None, tile=2.04):
    world_flat((.10, .30, .33), 1.1)
    sun(66, -20, 5.2, (.80, 1., .92), 2.)
    return _bed(seed, focus, tile)

def _sand(t, Z):
    """height of the sand mesh at any point (bilinear on the uneven grid)"""
    from scipy.interpolate import RegularGridInterpolator
    f = RegularGridInterpolator((t.X[:, 0], t.Y[0]), Z, bounds_error=False, fill_value=None); return lambda x, y: f(np.stack([np.asarray(x, float).ravel(), np.asarray(y, float).ravel()], -1)).reshape(np.shape(x))

def _clearing(t, cx, cy, rx, ry, tilt=.10, amp=.0075, wl=.105):
    """a flatter patch of open sand, combed into ripples by the current"""
    X, Y = t.X, t.Y; w = np.clip(1.35 - np.hypot((X - cx) / rx, (Y - cy) / ry), 0, 1); w = w * w * (3 - 2 * w); m = w > .6; z0 = np.median(t.Z[m]) if m.any() else 0
    ph = (Y - cy + .22 * (X - cx) + .055 * np_fbm(X * 2.6, Y * 2.6, 41, 3, 1.)) / wl; r = ph - np.floor(ph); rip = np.where(r < .68, r / .68, (1 - r) / .32); rip = rip * rip * (3 - 2 * rip) - .5
    P = z0 + tilt * (Y - cy) + .018 * np_fbm(X * 1.7, Y * 1.7, 42, 3, 1.) + amp * 2 * rip * (.75 + .5 * np_fbm(X * 3, Y * 3, 43, 2, 1.)) + .0012 * np_fbm(X * 45, Y * 45, 44, 3, 1.); t.Z = t.Z * (1 - w) + P * w

def _lay_reed(t, x0, y0, ang, L=1.1):
    """the reed lies in the sand: a smooth line through the bed, the bed drifted up to it, and over it in places. returns new Z and the reed's points"""
    u = np.linspace(0, 1, 160); bend = .03 * np.sin(u * 2.4); px = x0 + u * L * math.cos(ang) - bend * math.sin(ang); py = y0 + u * L * math.sin(ang) + bend * math.cos(ang)
    h = _sand(t, t.Z)(px, py); ax = np.polyval(np.polyfit(u, h, 3), u) + .004; R = .011 * (1 - .4 * u)
    m = (t.X > px.min() - .3) & (t.X < px.max() + .3) & (t.Y > py.min() - .3) & (t.Y < py.max() + .3); X, Y = t.X[m], t.Y[m]; d = np.full(len(X), 9.); k = np.zeros(len(X), int)
    for i in range(160): q = np.hypot(X - px[i], Y - py[i]); b = q < d; d[b] = q[b]; k[b] = i
    side = np.sign((Y - py[k]) * math.cos(ang) - (X - px[k]) * math.sin(ang)); n = np_fbm(u * 9, u * 0, 21, 3, 1.)[k]; n2 = np_fbm(X * 22, Y * 22, 22, 3, 1.)
    bury = np.clip(-.30 + .95 * n + .2 * n2, -.6, 1.1)                                             # -1 bare ... 1 covered
    near = np.exp(-(d / .055) ** 2); drift = .010 * np.exp(-((d - .028) / .022) ** 2) * np.where(side > 0, 1., .35) * (.7 + .6 * n2)
    Z = t.Z.copy(); Z[m] = Z[m] * (1 - near) + (ax[k] + R[k] * bury) * near + drift; return Z, np.stack([px, py, ax], 1)

def _dent(t, d, depth, rim, r):
    """a dish pressed into the sand and the little rim pushed up around it; d = distance outside the footprint"""
    return -depth * (1 - np.clip(d / r + .5, 0, 1) ** 2 * (3 - 2 * np.clip(d / r + .5, 0, 1))) + rim * np.exp(-((d - r * .9) / (r * .55)) ** 2) * (.75 + .5 * np_fbm(t.X * 60, t.Y * 60, 31, 3, 1.))

_ROCK = {}
def _rocks(tris=56):
    """thirteen scanned stones (Poly Haven), brought down to the size of sand: (corners, triangles), half a unit wide at the widest"""
    if tris in _ROCK: return _ROCK[tris]
    R = _ROCK[tris] = []
    for k in ('namaqualand_stones_01', *(f'moon_rock_0{i}' for i in range(1, 8)), 'stone_01'):
        with bpy.data.libraries.load(A.ph_model(k)) as (a, b): b.objects = [n for n in a.objects if n.endswith('_LOD3')]
        for o in b.objects:
            bpy.context.scene.collection.objects.link(o); o.modifiers.clear(); d = o.modifiers.new('d', 'DECIMATE'); d.ratio = min(1., tris / len(o.data.polygons)); q = o.evaluated_get(bpy.context.evaluated_depsgraph_get()).to_mesh(); q.calc_loop_triangles()
            V = np.array([v.co[:] for v in q.vertices]); F = np.array([f.vertices[:] for f in q.loop_triangles]); V = V - (V.max(0) + V.min(0)) / 2; R.append((V / np.ptp(V, 0).max() * 2, F)); bpy.data.objects.remove(o)
    print('ROCKS', [len(f) for _, f in R]); return R

def _grainmat(t):
    """sand of many colours, standing in the same dancing light as the floor it lies on"""
    m, nt, b, out = material('grainm'); n = nt.add('ShaderNodeTexImage', {'Vector': nt.add('ShaderNodeMapping', {'Vector': coords(nt, 'World'), 'Scale': (1 / 3.4,) * 3}).outputs[0]}, extension='REPEAT'); n.image = t.caustic
    lit = nt.math('ADD', .34, nt.math('MULTIPLY', n.outputs[0], 1.35)); c = nt.ramp(nt.add('ShaderNodeAttribute', attribute_name='tone').outputs['Fac'], [(0, (.07, .055, .04)), (.07, (.13, .10, .07)), (.12, (.30, .20, .10)), (.35, (.36, .28, .18)), (.75, (.47, .40, .28)), (.95, (.58, .52, .41)), (1, (.70, .67, .59))])
    nt.set(b, 'Base Color', nt.mix(1., c, nt.add('ShaderNodeCombineColor', {0: lit, 1: lit, 2: lit}).outputs[0], 'MULTIPLY')); nt.set(b, 'Roughness', .62); nt.set(b, 'Specular IOR Level', .25); return m

class _Grains:
    """loose sand: every grain a scanned stone, bedded in the ground it lies on and going with it when it gives; those with a velocity are thrown up when something lands. P0 = x, y; r = half its width"""
    def __init__(s, P0, r, mat, ground, V=None, seed=0):
        g = np.random.default_rng(seed); n = len(P0); R = _rocks(); k = g.integers(0, len(R), n); o = np.argsort(k, kind='stable'); P0, r, k = np.asarray(P0)[o], np.asarray(r)[o], k[o]; s.V = None if V is None else V[o]; s.r = r; s.P0 = np.c_[P0[:, :2], np.zeros(n)]
        q = g.normal(size=(n, 4)); q /= np.linalg.norm(q, axis=1, keepdims=True); w, x, y, z = q.T; M = np.stack([1 - 2 * (y * y + z * z), 2 * (x * y - z * w), 2 * (x * z + y * w), 2 * (x * y + z * w), 1 - 2 * (x * x + z * z), 2 * (y * z - x * w), 2 * (x * z - y * w), 2 * (y * z + x * w), 1 - 2 * (x * x + y * y)], 1).reshape(n, 3, 3)
        S, F, I, c = [], [], [], 0
        for j, (v, f) in enumerate(R):
            i = np.where(k == j)[0]
            if len(i): S.append((np.einsum('nab,vb->nva', M[i], v) * r[i, None, None]).reshape(-1, 3)); F.append((f[None] + np.arange(len(i))[:, None, None] * len(v)).reshape(-1, 3) + c); I.append(np.repeat(i, len(v))); c += len(S[-1])
        s.S, s.F, s.I = np.concatenate(S), np.concatenate(F), np.concatenate(I); low = np.full(n, 9.); np.minimum.at(low, s.I, s.S[:, 2]); s.up = -low * g.uniform(.15, .8, n)            # how deep it sits
        s.o = mesh('grains', [(0, 0, 0)], [], mat); s.step(-1, ground); at = s.o.data.attributes.new('tone', 'FLOAT', 'POINT'); at.data.foreach_set('value', np.clip(g.beta(2.2, 1.7, n) + g.normal(0, .06, n), 0, 1)[s.I].astype(np.float32))
    def step(s, a, ground):
        P = s.P0.copy(); g = ground(P[:, 0], P[:, 1]) + s.up
        if s.V is not None and a > 0:
            k = 3.2; e = (1 - math.exp(-k * a)) / k; fall = .085 * np.clip(s.r / .0006, .35, 1.6); z = g + s.V[:, 2] * e - fall * (a - e); P[:, :2] += s.V[:, :2] * e; g = ground(P[:, 0], P[:, 1]) + s.up; air = np.linalg.norm(s.V, axis=1) > 0
            down = air & (z < g); T_ = np.linspace(0, a, 60)                                                             # a grain that has come down stays where it came down
            if down.any():
                i = np.where(down)[0]; E_ = (1 - np.exp(-k * T_)) / k; h = s.V[i, 2:3] * E_ - fall[i, None] * (T_ - E_); up_ = np.where(h > 0, np.arange(60), 0).max(1); X = s.P0[i, :2] + s.V[i, :2] * E_[up_][:, None]; P[i, :2] = X; g[i] = ground(X[:, 0], X[:, 1]) + s.up[i]
            P[:, 2] = np.where(air, np.maximum(z, g), g)
        else: P[:, 2] = g
        update_mesh(s.o, P[s.I] + s.S, s.F)

def _strew(n, box, seed, t, sigma=.45, clump=1.4, fine=9.):
    """where loose grains gather: in drifts and in the troughs of the ripples, not evenly. -> x, y"""
    g = np.random.default_rng(seed); x, y = g.uniform(box[0], box[1], n * 6), g.uniform(box[2], box[3], n * 6); w = np.exp(clump * (np_fbm(x * fine, y * fine, seed + 5, 4, 1.) + .6 * np_fbm(x * fine * 6, y * fine * 6, seed + 6, 3, 1.)))
    f = _sand(t, t.Z); e = .012; w *= np.exp(np.clip((f(x + e, y) + f(x - e, y) + f(x, y + e) + f(x, y - e) - 4 * f(x, y)) * 260, -1.6, 1.6)); i = g.choice(len(x), n, False, w / w.sum()); return np.stack([x[i], y[i]], 1)

def s02():
    import shots_const as K
    frames(int(9.5 * FPS)); N = bpy.context.scene.frame_end; LX, LY = K.LEAF02[:2]; TL = K.LAND02; AN = .42
    bed, t, H = _underwater(focus=(-1.15, 1.0, .35, 2.45, .0045), tile=1.5); _clearing(t, .02, 1.35, 1.15, 1.0); g = np.random.default_rng(8)
    t.Z, ax = _lay_reed(t, -.72, 1.42, AN); rd = _reed('reed', mat=pbr('reed', A.ph_tex('rough_wood'), .30, .012, val=1.5, sat=1.1, tint=(1., .76, .44), var=0.)); n, k = 41, 8; q = verts_(rd).reshape(n, k, 3); q = q - q.mean(1, keepdims=True); i = np.linspace(0, 159, n).round().astype(int)
    c, s_ = math.cos(AN), math.sin(AN); w = np.stack([q[..., 0] * c - q[..., 1] * s_, q[..., 0] * s_ + q[..., 1] * c, q[..., 2]], -1) + ax[i][:, None]; update_mesh(rd, w.reshape(-1, 3))
    lf = PL.fallen_leaf('leaf', val=1.12, sat=1.22, tint=(1., .82, .62)); base = verts_(lf) * 1.6; E = lambda s: Euler((.75 * math.cos(s * 1.25 + 2.) , .4 * math.sin(s * 1.6), 0))
    # the ground under it: the leaf ends up lying along the local slope
    G0 = _sand(t, t.Z); a_, b_ = np.meshgrid(np.linspace(-.11, .11, 9), np.linspace(-.11, .11, 9)); A_ = np.stack([a_.ravel(), b_.ravel(), np.ones(81)], 1); sl = np.linalg.lstsq(A_, G0(a_.ravel() + LX, b_.ravel() + LY), rcond=None)[0]
    slope = Vector((0, 0, 1)).rotation_difference(Vector((-sl[0], -sl[1], 1)).normalized()).to_matrix(); yaw = .8; loc = base @ np.array(Matrix.Rotation(yaw, 3, 'Z').transposed()); fx_, fy_ = loc[:, 0] + LX, loc[:, 1] + LY
    from scipy.spatial import cKDTree
    d = cKDTree(np.stack([fx_, fy_], 1)).query(np.stack([t.X.ravel(), t.Y.ravel()], 1))[0].reshape(t.X.shape); dish = _dent(t, d - .012, .011, .008, .030); Zend = t.Z + dish
    sm = _grainmat(t); p = np.concatenate([_strew(34000, (-1.2, 1.0, .25, 2.6), 11, t), ax[g.integers(0, 160, 2600), :2] + g.normal(0, .040, (2600, 2))]); r = np.minimum(np.exp(g.normal(math.log(.00075), .50, len(p))), .0042)
    q = cKDTree(np.stack([fx_, fy_], 1)); near = q.query(p)[0] < .09; _Grains(p[~near], r[~near], sm, G0, seed=1)              # what lies far off never moves
    m_ = 1100; j = g.integers(0, len(fx_), m_); pn = np.concatenate([p[near], np.stack([fx_[j], fy_[j]], 1) + g.normal(0, .018, (m_, 2))]); rn = np.concatenate([r[near], np.exp(g.normal(math.log(.0006), .40, m_))]); dn = q.query(pn)[0]
    dr = pn - (LX, LY); dr /= np.linalg.norm(dr, axis=1, keepdims=True) + .02; sp = g.gamma(1.6, .6, len(pn)) * np.exp(-(dn / .022) ** 2) * (g.random(len(pn)) < .75) * np.clip(.0007 / rn, .15, 1.3); sp[sp < .06] = 0
    hop = _Grains(pn, rn, sm, G0, np.c_[dr * (.17 * sp)[:, None] + g.normal(0, .03, (len(pn), 2)) * (sp > 0)[:, None], .13 * sp], 4)
    st = dict(k=-1.)
    def upd(f):
        s = f / FPS; caustic(t.caustic, s * .5); a = s - TL; u = min(1, s / TL); q = 1 - u; press = smooth(a / .55) if a > 0 else 0.
        if press != st['k']: st['k'] = press; st['Z'] = t.Z + dish * press; update_mesh(bed, np.stack([t.X, t.Y, st['Z']], -1).reshape(-1, 3)); st['G'] = _sand(t, st['Z'])
        G = st['G']; tilt = (.30 + .70 * smooth(q * 3)) if a <= 0 else .30 * math.exp(-2.4 * a) * math.cos(3.4 * a)               # comes down on one edge, rocks, lies still
        e = E(min(s, TL)); R = slope.lerp(Matrix.Identity(3), smooth(q * 2.5)) @ Matrix.Rotation(yaw + .5 * q * math.sin(s * .6), 3, 'Z') @ Euler((e.x * tilt, e.y * tilt, 0)).to_matrix(); W = base @ np.array(R).T
        lx = LX + .42 * math.sin(s * 1.25 + 2.) * q; ly = LY + .2 * math.cos(s * 1.1) * q; low = float((G(W[:, 0] + lx, W[:, 1] + ly) - W[:, 2]).max()) - .003       # the height at which it touches
        z = low + 1.35 * q ** 1.15; P = W + np.array([lx, ly, z])
        if a > 0: dr_ = .72 * smooth(a / 1.3); P[:, 2] += (G(P[:, 0], P[:, 1]) + .0022 + .35 * (base[:, 2] - base[:, 2].min()) - P[:, 2]) * dr_        # and goes limp over the sand
        lf.matrix_world = Matrix.Translation((lx, ly, z)) @ R.to_4x4(); update_mesh(lf, (P - np.array([lx, ly, z])) @ np.array(R)); hop.step(a, G)
    camera([(-1.0, -1.7, 1.05), (-.55, -.85, .70), (-.10, -.05, .50)], [(.0, 1.6, .55), (.10, 1.4, .10), (.20, 1.30, -.14)], [30, 34, 38], fstop=5.6, shake=.006)
    print('LEAFZ', round(float(G0(LX, LY)), 4)); return dict(update=upd, spp=12)

def calcite_grain(r):
    """One crumb of the stone: a scanned cleavage of calcite, which is what travertine is made of."""
    m, nt, b, out = material('calcite'); nz = nt.noise(coords(nt, 'Object'), .9 / r, 4, .6); nt.set(b, 'Base Color', nt.mix(nz, (.80, .68, .48, 1), (.96, .88, .72, 1))); nt.set(b, 'Roughness', .22); nt.set(b, 'Subsurface Weight', .55); nt.set(b, 'Subsurface Radius', (r, r * .7, r * .4)); nt.set(b, 'Subsurface Scale', .6)
    o = real_model('grain', A.objaverse('calcite'), mat=m); V = verts_(o); V = (V - (V.max(0) + V.min(0)) / 2); V *= r / np.abs(V).max(); o.data.vertices.foreach_set('co', V.astype(np.float32).ravel()); o.data.update(); return o

def s23():
    """same water, a hundred thousand years from now: one grain of the stone comes to rest on the bed"""
    import shots_const as K
    frames(int(11 * FPS)); N = bpy.context.scene.frame_end; GX, GY = K.GRAIN23[:2]; TL = K.LAND23; rnd = np.random.default_rng(9)
    bed, t, H = _underwater(4, focus=(-.30, .40, .10, .95, .0022), tile=.62); _clearing(t, .05, .60, .42, .42, .06, .0032, .048)
    go = calcite_grain(.021); base = verts_(go)
    G0 = _sand(t, t.Z); gz = float(G0(GX, GY)) + .013; d = np.hypot(t.X - GX, t.Y - GY); dish = _dent(t, d - .014, .0065, .0055, .014)
    sm = _grainmat(t); p = np.concatenate([_strew(30000, (-.34, .44, .05, 1.0), 21, t, fine=16.), _strew(16000, (GX - .16, GX + .16, GY - .20, GY + .16), 22, t, fine=26.)]); r = np.minimum(np.exp(rnd.normal(math.log(.00034), .52, len(p))), .0024)
    dn = np.hypot(p[:, 0] - GX, p[:, 1] - GY); near = dn < .055; _Grains(p[~near], r[~near], sm, G0, seed=2)
    m_ = 1500; an = rnd.uniform(0, 6.283, m_); ra = .034 * np.sqrt(rnd.random(m_)); pn = np.concatenate([p[near], np.stack([GX + ra * np.cos(an), GY + ra * np.sin(an)], 1)]); rn = np.concatenate([r[near], np.exp(rnd.normal(math.log(.00028), .42, m_))])
    dr = pn - (GX, GY); dn = np.linalg.norm(dr, axis=1); dr = dr / (dn[:, None] + .003); sp = rnd.gamma(1.6, .6, len(pn)) * np.exp(-(np.maximum(dn - .010, 0) / .010) ** 2) * (rnd.random(len(pn)) < .8) * np.clip(.0004 / rn, .15, 1.3); sp[sp < .06] = 0
    hop = _Grains(pn, rn, sm, G0, np.c_[dr * (.10 * sp)[:, None] + rnd.normal(0, .02, (len(pn), 2)) * (sp > 0)[:, None], .11 * sp], 4); st = dict(k=-1.)
    def upd(f):
        s = f / FPS; caustic(t.caustic, s * .5 + 40); a = s - TL; q = max(0, 1 - s / TL); press = smooth(a / .30) if a > 0 else 0.
        if press != st['k']: st['k'] = press; st['Z'] = t.Z + dish * press; update_mesh(bed, np.stack([t.X, t.Y, st['Z']], -1).reshape(-1, 3)); st['G'] = _sand(t, st['Z'])
        th = min(s, TL) + (.35 * (1 - math.exp(-3 * a)) if a > 0 else 0); R = Euler((th * .5, th * .35, 0)).to_matrix(); W = base @ np.array(R).T; x = GX + .05 * math.sin(s * .9) * q; y = GY + .04 * math.cos(s * .7) * q
        low = float((st['G'](W[:, 0] + x, W[:, 1] + y) - W[:, 2]).max()) - .001 - .003 * press; go.matrix_world = Matrix.Translation((x, y, low + 1.0 * q)) @ R.to_4x4(); hop.step(a, st['G'])
    camera([(-.05, -.75, 1.12), (-.02, -.40, .42 + gz), (.0, -.16, .20 + gz)], [(.05, .55, 1.0 + gz), (.05, .55, .30 + gz), (.05, .55, .012 + gz)], [42, 50], ease=lambda x: min(1, x / .72) ** 1.0, fstop=2.8, focus=[(.05, .55, 1. + gz), (.05, .55, .3 + gz), (.05, .55, gz)], shake=.004)
    print('GRAINZ', round(gz, 4)); return dict(update=upd, spp=12)

# ------------------------------------------------------------------ 03  a hundred thousand years
def s03():
    frames(int(8 * FPS)); N = bpy.context.scene.frame_end
    world_flat((.12, .30, .32), .9); sun(48, -35, 5., (.95, 1., .88), 1.5); lamp('AREA', (-1.5, -2.2, 1.), 60, (1, .82, .6), 2., (0, 0, 0))
    m, nt, b, out = material('strata')
    w = coords(nt, 'World'); v = coords(nt, 'World', 1 / 1.1)
    c = nt.mix(.55, boximg(nt, A.acg('Travertine001')['diff'], v), boximg(nt, A.acg('Travertine009')['diff'], v))
    warp = nt.math('MULTIPLY', nt.noise(w, 1.1, 4), .22)
    z = nt.math('ADD', nt.add('ShaderNodeSeparateXYZ', {0: w}).outputs[2], warp)
    band = nt.noise(nt.add('ShaderNodeCombineXYZ', {2: z}).outputs[0], 9., 6, .75)
    c = nt.mix(1., c, nt.ramp(band, [(.30, (.33, .22, .13)), (.45, (.95, .82, .62)), (.55, (1.15, 1.05, .9)), (.68, (.62, .44, .27))]), 'MULTIPLY')
    nt.set(b, 'Base Color', c); nt.set(b, 'Roughness', .75)
    nt.set(b, 'Normal', nt.add('ShaderNodeBump', {'Height': nt.math('ADD', band, nt.noise(nt.add('ShaderNodeMapping', {'Vector': w, 'Scale': (20, 20, 70)}).outputs[0], 1., 4, .7)), 'Strength': .8, 'Distance': .02}).outputs[0])
    o = mesh('strata', [(0, 0, 0)], [], m)
    x = np.linspace(-1.9, 1.9, 720); DZ = .0024; nz = 720; D = 90
    wx = np_fbm(x, x * 0 + 3, 2, 4, .55) * .2          # how the beds undulate; the grid's rows follow it, so no ledge ever steps across the grid
    ln = np.random.default_rng(5).uniform(0, 1, 4000)
    def layer(z): q = z * 38; i = np.floor(q).astype(int); u = q - i; return ln[i % 4000] * (1 - smoother_np(u)) + ln[(i + 1) % 4000] * smoother_np(u)
    def smoother_np(u): u = np.clip(u * 3 - 1, 0, 1); return u * u * (3 - 2 * u)
    R0, R1 = 0., 3.9
    def upd(f):
        e = f / N; h = R0 + (R1 - R0) * (e + .035 * math.sin(e * 40) / 6)
        top = h + np_fbm(x, h * .8 + 0 * x, 8, 5, 1.6) * .075
        cap = top + wx; k1 = int(math.ceil(cap.max() / DZ)); zz = np.minimum(np.arange(k1 - nz + 1, k1 + 1)[None] * DZ, cap[:, None]); Z = zz - wx[:, None]; X = np.broadcast_to(x[:, None], Z.shape)
        Y = .055 * layer(zz) + np_fbm(X, Z, 11, 5, 2.2) * .05 + .02 * np.clip(1 - (top[:, None] - Z) / .026, 0, 1) ** 2
        d = np.linspace(0, 1, D)[1:] ** 1.6 * 5
        XT = np.broadcast_to(x[:, None], (len(x), D - 1)); YT = Y[:, -1:] + d[None]; ZT = top[:, None] + np_fbm(XT, YT, 21, 5, 1.2) * .10 * np.minimum(d * 2, 1)[None]
        V = np.stack([np.concatenate([X, XT], 1), np.concatenate([Y, YT], 1), np.concatenate([Z, ZT], 1)], -1)
        update_mesh(o, V.reshape(-1, 3), gridfaces(len(x), nz + D - 1))
    camera([(-.55, -2.1, .12), (.35, -1.75, 4.05)], [(0, 0, -.22), (.1, 0, 3.72)], 35, ease=lambda t: t, fstop=4., focus=[(0, 0, 0.), (.1, 0, 3.8)])
    return dict(update=upd, spp=12)

# ------------------------------------------------------------------ 04  iron, then light
BLOWS04 = [2.0, 2.75, 3.5, 4.2, 4.85, 5.4, 5.85]           # seconds; sound design hangs off these
def _height(path, blur=0):
    import cv2
    h = cv2.imread(path, -1); h = (h if h.ndim == 2 else h[..., 0]).astype(np.float32); h = (h - h.min()) / np.ptp(h)
    return cv2.GaussianBlur(h, (0, 0), blur, borderType=cv2.BORDER_REFLECT) if blur else h          # eight-bit steps melt away; the bump map puts the edge back
def _sample(h, u, v):
    from scipy.ndimage import map_coordinates
    n, k = h.shape; return map_coordinates(h, [(-v % 1) * n, (u % 1) * k], order=1, mode='grid-wrap')
def _splitrock(name, tm):
    """travertine as it breaks: scanned colour, scanned fracture, crystal grain that catches a raking light"""
    m, nt, b, out = material(name); w = coords(nt, 'World'); rf, rs = A.ph_tex('rock_face_03'), A.ph_tex('rock_surface')
    c = nt.mix(1., boximg(nt, tm['diff'], coords(nt, 'World', 1 / 1.1)), (.95, .86, .72, 1), 'MULTIPLY')
    k = nt.add('ShaderNodeRGBToBW', {'Color': boximg(nt, rf['diff'], coords(nt, 'World', 1 / 1.7, loc=(.30, 0, .42)))}).outputs[0]
    c = nt.mix(nt.maprange(k, .10, .30, .62, 0), c, (.17, .12, .075, 1))          # earth in the seams
    g1 = nt.noise(w, 520., 3, .75); g2 = nt.maprange(nt.noise(w, 170., 4, .7), .50, .72, 0, 1); c = nt.mix(nt.maprange(g1, .56, .74, 0, .35), c, (.93, .88, .78, 1)); c = nt.mix(nt.math('MULTIPLY', g2, .35), c, (.28, .21, .13, 1))
    h1 = boximg(nt, rf['disp'], coords(nt, 'World', 1 / 1.7, loc=(.30, 0, .42)), True); h2 = boximg(nt, rs['disp'], coords(nt, 'World', 1 / .55), True)
    b1 = nt.add('ShaderNodeBump', {'Height': h1, 'Strength': .7, 'Distance': .10}); b2 = nt.add('ShaderNodeBump', {'Height': h2, 'Strength': .9, 'Distance': .022, 'Normal': b1.outputs[0]})
    b3 = nt.add('ShaderNodeBump', {'Height': nt.math('ADD', nt.math('MULTIPLY', g1, .55), nt.math('MULTIPLY', g2, -.5)), 'Strength': .9, 'Distance': .0028, 'Normal': b2.outputs[0]})
    nt.set(b, 'Base Color', c); nt.set(b, 'Roughness', .8); nt.set(b, 'Specular IOR Level', .4); nt.set(b, 'Normal', b3.outputs[0]); return m
def s04():
    frames(int(7 * FPS)); N = bpy.context.scene.frame_end
    world_flat((.012, .011, .012), 1.)
    bk = mesh('sky', [(-6, 2.6, -5), (6, 2.6, -5), (6, 2.6, 5), (-6, 2.6, 5)], [(0, 1, 2, 3)], emit('sky', (1., .72, .38), 9.))
    s = sun(20, 0, 30, (1, .70, .36), 1.5); s.rotation_euler = Vector((.10, -1, -.35)).to_track_quat('-Z', 'Y').to_euler()
    bk.visible_shadow = False
    lamp('AREA', (-2.3, -1.0, 1.7), 21, (.62, .74, 1), .8, (.1, 0, .1))          # just enough to know that the dark is stone
    tm = A.acg('Travertine009'); m = _splitrock('rock', tm)
    nd, nx = 90, 430; z = np.concatenate([np.linspace(-1.5, -.62, 60)[:-1], np.linspace(-.62, .92, 900), np.linspace(.92, 1.5, 40)[1:]]); nz = len(z)
    big, fine = _height(A.ph_tex('rock_face_03')['disp'], 2), _height(A.ph_tex('rock_surface')['disp'], 1)          # the scans' own relief, as real geometry
    from shots_const import crack04; crack = crack04(z)
    L, R, LF, RF = [mesh(n, [(0, 0, 0)], [], m) for n in ('L', 'R', 'LF', 'RF')]          # walls of the crack, and the dark face on either side of it
    walls = bpy.data.collections.new('walls'); walls.objects.link(L); walls.objects.link(R); s.light_linking.receiver_collection = walls; bk.light_linking.receiver_collection = walls          # sun and sky are behind the rock: they may touch the walls, never the face
    def gap(t):
        g = np.zeros(nz)
        for i, b in enumerate(BLOWS04):
            if t < b: continue
            a = 1 - math.exp(-(t - b) * 26); reach = [1.2, 1.38, 1.58, 1.85, 2.3, 3.2, 4][i]; w = [.0042, .0036, .005, .009, .018, .034, .10][i]
            g += a * w * np.clip((z - (1.5 - reach)) / .5, 0, 1) ** 1.3
        if t > BLOWS04[-1]: g += (t - BLOWS04[-1]) ** 2 * .55
        return g
    dep0 = np.linspace(0, 1, nd) ** 1.3
    def side(sg, t):
        g = gap(t); dep = dep0[None] * np.clip(.02 + 11 * g, .02, .9)[:, None]          # daylight has only worked its way as deep as the crack is wide: the first hairline already glows
        edge = crack[:, None] + np_fbm(np.repeat(z[:, None], nd, 1), dep, 15, 5, 5.) * .028 * np.clip(dep * 2.6, .02, 1)
        XI = edge + sg * g[:, None]; YI = dep; ZI = np.broadcast_to(z[:, None], XI.shape)
        s = np.concatenate([np.linspace(0, 1, nx - 20)[1:] ** 1.25 * 1.35, np.linspace(1.35, 2.6, 21)[1:]]); XF = XI[:, :1] + sg * s[None]; ZF = np.broadcast_to(z[:, None], XF.shape)
        XR = XF - sg * g[:, None]; YF = -(np_fbm(XR, ZF, 16, 3, 1.2) * .06 + (_sample(big, XR / 1.7 + .30, ZF / 1.7 + .42) - .5) * .20 + (_sample(fine, XR / .9 + .1, ZF / .9 + .6) - .5) * .022) * np.minimum(s * 9, 1)[None]
        XF, YF, ZF = [np.concatenate([a[:, :1], b], 1) for a, b in ((XI, XF), (YI, YF), (ZI, ZF))]
        return (np.stack([XI[:, ::-1], YI[:, ::-1], ZI[:, ::-1]], -1).reshape(-1, 3), gridfaces(nz, nd, sg < 0)), (np.stack([XF, YF, ZF], -1).reshape(-1, 3), gridfaces(nz, nx, sg < 0))
    def upd(f):
        t = (f - 1) / FPS
        for o, of, sg in ((L, LF, -1), (R, RF, 1)): a, b = side(sg, t); update_mesh(o, *a); update_mesh(of, *b)
    camera([(.14, -1.75, .10), (.02, -1.25, .05)], [(0, 0, .28), (0, 0, .05)], 32, ease=lambda t: t ** 1.4)
    return dict(update=upd, spp=16)

# ------------------------------------------------------------------ 07  the mark
def s07():
    """a left-handed mason deepens the last two strokes of the sign.  His body, his blows and their rhythm are one man's recorded hammering (carve.py); the arms are manarm.py; every blow has its own state of the stone"""
    from people import figure, weave
    import faces as FC, act as AC, carve as CV, manarm as MA
    frames(int(11.5 * FPS)); N = bpy.context.scene.frame_end
    world_hdri('qwantani_puresky', .32, 2.1); s = sun(26, 0, 6.5, (1, .80, .56), .35); d = Vector((-.88, .92, -.44)); s.rotation_euler = d.to_track_quat('-Z', 'Y').to_euler()
    sm = stone_mat('fresh', dust=.10, val=1.02, grit=1.)
    def without(o, f): bm = bmesh.new(); bm.from_mesh(o.data); bmesh.ops.delete(bm, geom=[v for v in bm.verts if f(v.co)], context='VERTS'); bm.to_mesh(o.data); bm.free()
    big = load_stone('dressed', sm); without(big, lambda c: abs(c.x) < .69 and abs(c.z) < .39 and c.y < -.42); (x0, _, z0), (x1, _, z1) = CV.WIN; e = .0030
    near = load_stone('face_p00', sm); without(near, lambda c: x0 + e < c.x < x1 - e and z0 + e < c.z < z1 - e)                                     # close to the sign the stone is sculpted twice as fine, and again after every blow
    cuts = [np.load(f'{A.WORK}/stone/cut_{i:02d}.npz') for i in range(len(CV.BLOWS) + 1)]; cuts = [{k: z[k] for k in ('v', 'f', 'cav', 'pit')} for z in cuts]; face = load_stone('cut_00', sm); cur = [0]
    man, body, J = figure('mason', 'male', skin_mat((.24, .125, .075), .3), 2, tunic=weave('cloth', (.42, .34, .24))); FC.face(man, body, 'male', 71, (.03, .02, .012), .6, 'short', .4); B = man.data.bones; gn = {g.index: g.name for g in body.vertex_groups}; gone = []
    for v in body.data.vertices:                             # his own arms from the sleeve down
        q = {gn[g.group]: g.weight for g in v.groups if g.weight > .02 and gn[g.group] in B}; k = max(q, key=q.get) if q else ''
        if k[:4] in ('farm', 'hand', 'thum', 'inde', 'midd', 'pink') or k[:4] == 'ring': gone.append(v.index)
        elif k[:4] == 'uarm': b = B[k]; u = b.tail_local - b.head_local; gone += [v.index] if (body.matrix_local @ v.co - b.head_local).dot(u) / u.length_squared > .28 else []
    bm = bmesh.new(); bm.from_mesh(body.data); bm.verts.ensure_lookup_table(); bmesh.ops.delete(bm, geom=[bm.verts[q] for q in gone], context='VERTS'); bm.to_mesh(body.data); bm.free()
    print('CARVE arms taken off:', len(gone), 'left', len(body.data.vertices)); ln = lambda n: (B[n].tail_local - B[n].head_local).length; arm = {sd: MA.build(sd, r, sl, dust=.75, over=int(sd == 'R'), upper=ln('uarm.' + sd), fore=ln('farm.' + sd)) for sd, r, sl in (('R', .0095, 24), ('L', .0150, 18))}; tg = {}
    for sd, a in arm.items(): MA.hairs(a, seed=5 + (sd == 'L')); tg[sd] = obj('t' + sd, None); c = man.pose.bones['uarm.' + sd].constraints.new('IK'); c.target = tg[sd]; c.chain_count = 1
    wood = pbr('wood', A.ph_tex('rough_wood'), .35, .01); ch = PR.chisel(CV.CL); hh = PR.handle(); hm = PR.mallet(wood); ham = CV.Mallet()                       # a real worn iron, a real old handle, a head that has been used
    # where he stands: so that the hand with the iron is where his hand with the nail was; for the lower stroke he goes down in the knees and comes along
    ST_ = dict(yaw=158., lean=48., sh=(-.38, -.30, -.14)); K = AC.KEEP.index; tt = np.arange(int(CV.SEC * AC.HZ) + 2) / AC.HZ; LEGS = ('femur', 'tibia', 'foot', 'toes'); w_ = (tt > .3) & (tt < 5); T = AC.Take('carve', ST_['yaw'])
    def stand():                                             # the recorded man bent over a bench; this one stands up to a wall: the same back, straightened at the hips by so many degrees
        R_ = CV._R(T.R @ np.array([1., 0, 0]), -math.radians(ST_['lean'])) if ST_['lean'] else np.eye(3); hc = (T.P[:, K('lfemur')] + T.P[:, K('rfemur')]) / 2
        for i, n in enumerate(AC.KEEP):
            if n != 'root' and n[1:] not in LEGS: T.P[:, i] = hc + (T.P[:, i] - hc) @ R_.T; T.G[:, i] = R_ @ T.G[:, i]
        for v in ('bend', 'ball', 'sole'): T.__dict__.pop(v, None)
        gr = np.array([(lambda p, a, e: p + a * CV.GRIP)(*CV.chisel(min(t, CV.BLOWS[-1] + .15))) for t in tt]); w0 = gr[w_].mean(0); AC.play(man, T, 2.5, 0.); S = np.array(man.matrix_basis @ man.pose.bones['uarm.R'].head); dv = w0 + ST_['sh'] - S; G0[0] = float(dv[2]); go = AC.smooth_(gr - w0, 15) * (.75, .5, .85); go += np.array([-.30, -.26, .06]) * CV.sm((tt - CV.BLOWS[-1] - .25) / 1.9)[:, None]; go += (dv[0], dv[1], 0)
        for i, n in enumerate(AC.KEEP): T.P[:, i] += go * ((0., 0., 0.) if n[1:] in ('foot', 'toes') else (.5, .5, .5) if n[1:] == 'tibia' else (1., 1., 1.)) + np.array([dv[0], dv[1], 0]) * (1. if n[1:] in ('foot', 'toes') else .5 if n[1:] == 'tibia' else 0.)
        for v in ('bend', 'ball'): T.__dict__.pop(v, None)
    G0 = [0.]; stand()
    PL_ = {q: np.array(v) for q, v in dict(R=(0, 0, -1.), L=(-.3, 0, -.6)).items()}; mat = lambda x, y, z, p: Matrix(((x[0], y[0], z[0], p[0]), (x[1], y[1], z[1], p[1]), (x[2], y[2], z[2], p[2]), (0, 0, 0, 1)))
    def upd(f):
        t = (f - 1) / FPS; k = sum(b <= t for b in CV.BLOWS)
        if cur[0] != k:
            z = cuts[k]; update_mesh(face, z['v'], z['f'])
            for n in ('cav', 'pit'): at = face.data.attributes.get(n) or face.data.attributes.new(n, 'FLOAT', 'POINT'); at.data.foreach_set('value', z[n])
            cur[0] = k
        tip, a, ed = CV.chisel(t); c, fc, sh = ham(t); AC.play(man, T, t, G0[0], look=tuple(tip), lw=.6)
        ch.matrix_world = mat(np.cross(ed, a), ed, a, tip + a * CV.CL / 2); x = np.cross(sh, fc); hc = c - fc * .060; hm.matrix_world = mat(sh, np.cross(fc, sh), fc, hc); hh.matrix_world = mat(fc, np.cross(sh, fc), sh, hc - sh * .145)
        for sd, at, ip in (('R', tip + a * CV.GRIP, a), ('L', hc - sh * CV.HL, sh)):
            r = arm[sd]; S = np.array(man.matrix_basis @ man.pose.bones['uarm.' + sd].head); cc = AC._side(sd); el = T.at(t, cc + 'radius'); pole = AC._bend(T, cc)[min(int(round(t * AC.HZ)), T.n - 1)]; el = el + S - T.at(t, cc + 'humerus'); pole = CV.unit(pole) * .5 + PL_[sd]
            for _ in range(3): v = r.hold(at, ip, at - el, S, pole); el = r.elbow
            update_mesh(r.o, v); r.hair(v); tg[sd].location = r.elbow; r.miss = float(np.linalg.norm(r.wrist - S) - (r.L1 + r.L2)); r.at = at
        bpy.context.view_layer.update()
        for r in arm.values(): u0, u1 = CV.unit(r.wrist - r.elbow), r.Rh @ r.d; r.wb = math.degrees(math.acos(max(-1, min(1, float(u0 @ u1)))))
        if f % 24 == 1 or os.environ.get('CARVELOG'): print('CARVE', f, *['%s: reach left %.3f forearm turned %.0f wrist bent %.0f |' % (q, -r.miss, r.twist, r.wb) for q, r in arm.items()])
    way = lambda t: (lambda q: .30 * smooth(q / 5.3) + .25 * smooth((q - 4.9) / 1.6) + .12 * smooth((q - 6.2) / 3.8) + .33 * smooth((q - 9.5) / 2.0))(t * 11.5)
    camera([(.42, -1.44, .20), (.46, -1.48, .14), (.40, -1.60, .02), (.34, -1.86, .06)], [(-.115, -.50, .165), (-.08, -.50, .115), (-.02, -.48, -.035), (.03, -.45, .02)], [44, 46], fstop=4., focus=[(-.07, -.50, .10), (-.03, -.50, .02), (.0, -.48, -.14), (0, -.45, 0)], shake=.004, ease=way)
    return dict(update=upd, spp=14, man=man, arm=arm, T=T, PL=PL_, ham=ham, ST=ST_, stand=stand)

def skin_mat(col=(.30, .165, .10), dust=.25):
    m, nt, b, out = material('skin'); w = coords(nt, 'Object')
    c = nt.mix(nt.noise(w, 9, 5, .6), (*[x * 1.15 for x in col], 1), (col[0] * .8, col[1] * .68, col[2] * .6, 1))
    c = nt.mix(nt.maprange(nt.noise(w, 26, 5, .7), .5, .75, 0, dust), c, (.62, .52, .40, 1))
    nt.set(b, 'Base Color', c); nt.set(b, 'Roughness', nt.maprange(nt.noise(w, 40, 3), .3, .7, .42, .62)); nt.set(b, 'Subsurface Weight', .08); nt.set(b, 'Subsurface Radius', (.012, .004, .002))
    h = nt.add('ShaderNodeTexVoronoi', {'Vector': w, 'Scale': 420.}).outputs[0]
    nt.set(b, 'Normal', nt.add('ShaderNodeBump', {'Height': nt.math('ADD', h, nt.noise(w, 60, 4, .6)), 'Strength': .35, 'Distance': .0012}).outputs[0]); return m

def cyl(r, L, n=12, r2=None):
    r2 = r if r2 is None else r2
    v = [(r * math.cos(2 * math.pi * i / n), r * math.sin(2 * math.pi * i / n), -L / 2) for i in range(n)] + [(r2 * math.cos(2 * math.pi * i / n), r2 * math.sin(2 * math.pi * i / n), L / 2) for i in range(n)]
    f = [(i, (i + 1) % n, n + (i + 1) % n, n + i) for i in range(n)] + [tuple(range(n))[::-1], tuple(range(n, 2 * n))]
    return v, f
