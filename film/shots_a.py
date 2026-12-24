"""Act I: water, sediment, iron, light, the mark."""
from lib import *
import stone as ST, props as PR
from shots_const import np_fbm

def update_mesh(o, v, f=None):
    """replace geometry in place (numpy)"""
    me = o.data
    if f is None or (len(me.vertices) == len(v) and len(me.polygons) == len(f)):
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
def _bed(seed=0, focus=None):
    m, nt, b, out = material('bed')
    v = coords(nt, 'World', 1 / 1.6)
    c = nt.mix(.5, boximg(nt, A.acg('Travertine009')['diff'], v), boximg(nt, A.ph_tex('coast_sand_01')['diff'], v))
    w = coords(nt, 'World')
    t = _T()
    im = bpy.data.images.new('caustic', 512, 512, float_buffer=True); im.colorspace_settings.name = 'Non-Color'
    n = nt.add('ShaderNodeTexImage', {'Vector': nt.add('ShaderNodeMapping', {'Vector': w, 'Scale': (1 / 3.4,) * 3}).outputs[0]}, extension='REPEAT'); n.image = im
    ca = n.outputs[0]; t.caustic = im
    lit = nt.math('ADD', .34, nt.math('MULTIPLY', ca, 1.35))
    c = nt.mix(1., c, nt.add('ShaderNodeCombineColor', {0: lit, 1: lit, 2: lit}).outputs[0], 'MULTIPLY')
    nt.set(b, 'Base Color', c); nt.set(b, 'Roughness', .9); nt.set(b, 'Specular IOR Level', .1)
    h = boximg(nt, A.acg('Travertine009')['disp'], v, True)
    nt.set(b, 'Normal', nt.add('ShaderNodeBump', {'Height': nt.math('ADD', h, nt.noise(w, 30, 4, .7)), 'Strength': .7, 'Distance': .02}).outputs[0])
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

def _leaf(name, L=.17, Wd=.055, col=(.30, .17, .05)):
    """a dead leaf: stem, midrib, side veins, a cupped blade with a slightly toothed edge"""
    vs = []; fs = []; n = 90; m_ = 9; P0 = .20                                    # the first fifth is stem
    for i in range(n + 1):
        u = i / n; q = max(0, (u - P0) / (1 - P0)); w = max(.0011 * (1.6 - u), Wd * math.sin(math.pi * q ** .72) ** .95 * .5 * (1 + .05 * abs(math.sin(q * 34)) + .04 * math.sin(q * 9 + 1)))
        for j in range(-m_, m_ + 1): s = j / m_; vs.append((u * L - L / 2, s * w + .006 * math.sin(u * 3.2), .018 * math.sin(u * 3) + .012 * max(0, .2 - u) * 4 + .25 * w * s * s + .0022 * math.sin(u * 23 + s) * abs(s) * min(1, q * 5)))
    k = 2 * m_ + 1
    for i in range(n):
        for j in range(k - 1): a = i * k + j; fs.append((a, a + 1, a + k + 1, a + k))
    m2, nt, b, out = material('leafm'); w_ = coords(nt, 'Object'); xy = nt.add('ShaderNodeSeparateXYZ', {0: w_}).outputs; M = nt.math
    y = M('ABSOLUTE', M('SUBTRACT', xy[1], M('MULTIPLY', .006, M('SINE', M('ADD', M('MULTIPLY', xy[0], 3.2 / L), 1.6))))); rib = M('SUBTRACT', 1., M('DIVIDE', y, .0011), clamp=True)
    ph = M('FRACT', M('DIVIDE', M('SUBTRACT', xy[0], M('MULTIPLY', y, .95)), .0125)); side = M('MULTIPLY', M('SUBTRACT', 1., M('DIVIDE', M('ABSOLUTE', M('SUBTRACT', ph, .5)), .07), clamp=True), .75); v = M('MAXIMUM', rib, side)
    c = nt.mix(nt.noise(w_, 25, 4), (*col, 1), (col[0] * .30, col[1] * .32, col[2] * .4, 1)); c = nt.mix(nt.ramp(nt.noise(w_, 60, 3), [(.60, (0, 0, 0)), (.68, (1, 1, 1))]), c, (col[0] * .18, col[1] * .22, col[2] * .5, 1)); c = nt.mix(M('MULTIPLY', v, .55), c, (min(1, col[0] * 1.5), col[1] * 1.9, col[2] * 2.6, 1))
    nt.set(b, 'Base Color', c); nt.set(b, 'Roughness', .5); nt.set(b, 'Normal', nt.add('ShaderNodeBump', {'Height': v, 'Strength': .6, 'Distance': .0012}).outputs[0])
    return mesh(name, vs, fs, m2, True)

def _reed(name, L=1.1, mat=None):
    vs = []; fs = []; n = 40; k = 8
    for i in range(n + 1):
        u = i / n; r = .011 * (1 - .4 * u) * (1.35 if i % 9 == 0 else 1)
        for j in range(k): a = j / k * 2 * math.pi; vs.append((u * L, r * math.cos(a) + .03 * math.sin(u * 2.4), r * math.sin(a) + .05 * u * u))
    for i in range(n):
        for j in range(k): a = i * k + j; b = i * k + (j + 1) % k; fs.append((a, a + k, b + k, b))
    return mesh(name, vs, fs, mat or flat('reed', (.36, .28, .11), .6), True)

def _underwater(seed=0, focus=None):
    world_flat((.10, .30, .33), 1.1)
    sun(66, -20, 5.2, (.80, 1., .92), 2.)
    return _bed(seed, focus)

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

class _Grains:
    """loose sand: some of it lies there, some jumps when something lands. one mesh of small rough octahedra"""
    def __init__(s, P0, r, mat, V=None, seed=0):
        g = np.random.default_rng(seed); n = len(P0); s.P0, s.V, s.r = P0, V, r; o = np.array([(1, 0, 0), (-1, 0, 0), (0, 1, 0), (0, -1, 0), (0, 0, 1), (0, 0, -1)], float)
        s.shape = (o[None] * g.uniform(.65, 1.25, (n, 6, 1)) + g.normal(0, .12, (n, 6, 3))) * r[:, None, None]; f = np.array([(0, 2, 4), (2, 1, 4), (1, 3, 4), (3, 0, 4), (2, 0, 5), (1, 2, 5), (3, 1, 5), (0, 3, 5)])
        s.F = (f[None] + np.arange(n)[:, None, None] * 6).reshape(-1, 3); s.o = mesh('grains', [(0, 0, 0)], [], mat); s.step(-1, None)
    def step(s, a, ground):
        P = s.P0.copy()
        if s.V is not None and a > 0:
            k = 3.2; P = P + s.V * (1 - math.exp(-k * a)) / k + np.array([0, 0, -.085]) * max(0, a - (1 - math.exp(-k * a)) / k); g = ground(P[:, 0], P[:, 1]) + s.r * .3; P[:, 2] = np.maximum(P[:, 2], g)
        update_mesh(s.o, (P[:, None] + s.shape).reshape(-1, 3), s.F)

def s02():
    import shots_const as K
    frames(int(9.5 * FPS)); N = bpy.context.scene.frame_end; LX, LY = K.LEAF02[:2]; TL = K.LAND02; AN = .42
    bed, t, H = _underwater(focus=(-1.15, 1.0, .35, 2.45, .0045)); _clearing(t, .02, 1.35, 1.15, 1.0); g = np.random.default_rng(8)
    t.Z, ax = _lay_reed(t, -.72, 1.42, AN); rd = _reed('reed', mat=flat('reed', (.23, .13, .035), .6)); n, k = 41, 8; q = verts_(rd).reshape(n, k, 3); q = q - q.mean(1, keepdims=True); i = np.linspace(0, 159, n).round().astype(int)
    c, s_ = math.cos(AN), math.sin(AN); w = np.stack([q[..., 0] * c - q[..., 1] * s_, q[..., 0] * s_ + q[..., 1] * c, q[..., 2]], -1) + ax[i][:, None]; update_mesh(rd, w.reshape(-1, 3))
    lf = _leaf('leaf', col=(.46, .17, .03)); base = verts_(lf) * 1.6; E = lambda s: Euler((.75 * math.cos(s * 1.25 + 2.) , .4 * math.sin(s * 1.6), 0))
    # the ground under it: the leaf ends up lying along the local slope
    G0 = _sand(t, t.Z); a_, b_ = np.meshgrid(np.linspace(-.11, .11, 9), np.linspace(-.11, .11, 9)); A_ = np.stack([a_.ravel(), b_.ravel(), np.ones(81)], 1); sl = np.linalg.lstsq(A_, G0(a_.ravel() + LX, b_.ravel() + LY), rcond=None)[0]
    slope = Vector((0, 0, 1)).rotation_difference(Vector((-sl[0], -sl[1], 1)).normalized()).to_matrix(); yaw = .8; loc = base @ np.array(Matrix.Rotation(yaw, 3, 'Z').transposed()); fx_, fy_ = loc[:, 0] + LX, loc[:, 1] + LY
    from scipy.spatial import cKDTree
    d = cKDTree(np.stack([fx_, fy_], 1)).query(np.stack([t.X.ravel(), t.Y.ravel()], 1))[0].reshape(t.X.shape); dish = _dent(t, d - .012, .011, .008, .030); Zend = t.Z + dish
    sm = flat('grainm', (.62, .56, .42), .8); m_ = 5200; p = np.stack([g.uniform(-1.05, .85, m_), g.uniform(.3, 2.6, m_), np.zeros(m_)], 1); near = g.integers(0, 160, 1500); p[:1500, :2] = ax[near, :2] + g.normal(0, .045, (1500, 2)); r = np.exp(g.normal(math.log(.0016), .38, m_)); p[:, 2] = _sand(t, Zend)(p[:, 0], p[:, 1]) + r * .3; _Grains(p, r, sm)
    m_ = 900; j = g.integers(0, len(fx_), m_); out = np.stack([fx_[j] - LX, fy_[j] - LY], 1); dr = out / (np.linalg.norm(out, axis=1, keepdims=True) + .02); p = np.stack([fx_[j] + dr[:, 0] * .012, fy_[j] + dr[:, 1] * .012, np.zeros(m_)], 1); p[:, 2] = G0(p[:, 0], p[:, 1]) - .001
    sp = g.gamma(2., .5, m_); hop = _Grains(p, np.exp(g.normal(math.log(.0013), .35, m_)), sm, np.stack([dr[:, 0] * .20 * sp + g.normal(0, .04, m_), dr[:, 1] * .20 * sp + g.normal(0, .04, m_), .16 * sp + .02], 1), 4)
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
    bed, t, H = _underwater(4, focus=(-.30, .40, .10, .95, .0022)); _clearing(t, .05, .60, .42, .42, .06, .0032, .048)
    go = calcite_grain(.021); base = verts_(go)
    G0 = _sand(t, t.Z); gz = float(G0(GX, GY)) + .013; d = np.hypot(t.X - GX, t.Y - GY); dish = _dent(t, d - .014, .0065, .0055, .014)
    sm = flat('grainm', (.60, .54, .41), .8); m_ = 6000; p = np.stack([rnd.uniform(-.30, .40, m_), rnd.uniform(.10, .95, m_), np.zeros(m_)], 1); r = np.exp(rnd.normal(math.log(.0009), .4, m_)); p[:, 2] = _sand(t, t.Z + dish)(p[:, 0], p[:, 1]) + r * .3; _Grains(p, r, sm)
    m_ = 420; an = rnd.uniform(0, 6.283, m_); sp = rnd.gamma(2., .5, m_); p = np.stack([GX + .017 * np.cos(an), GY + .017 * np.sin(an), np.zeros(m_)], 1); p[:, 2] = G0(p[:, 0], p[:, 1]) - .0008
    hop = _Grains(p, np.exp(rnd.normal(math.log(.0008), .35, m_)), sm, np.stack([.13 * sp * np.cos(an), .13 * sp * np.sin(an), .13 * sp + .02], 1), 4); st = dict(k=-1.)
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
BLOW07 = [round(1.0 + i * .47, 3) for i in range(20)]
def s07():
    from people import figure, pose, fist, ik, orient_hand, weave
    import faces as FC
    from mathutils import Quaternion
    face_of = lambda a, o: FC.face(a, o, 'male', 71, (.03, .02, .012), .6, 'short', .4)
    frames(int(11.5 * FPS)); N = bpy.context.scene.frame_end
    world_hdri('qwantani_puresky', .32, 2.1); 
    s = sun(26, 0, 6.5, (1, .80, .56), .35); d = Vector((-.88, .92, -.44)); s.rotation_euler = d.to_track_quat('-Z', 'Y').to_euler()
    sm = stone_mat('fresh', dust=.10, val=1.02, grit=1.)
    big = load_stone('dressed', sm); bm = bmesh.new(); bm.from_mesh(big.data)      # everything outside the close-up window
    bmesh.ops.delete(bm, geom=[v for v in bm.verts if abs(v.co.x) < .69 and abs(v.co.z) < .39 and v.co.y < -.42], context='VERTS'); bm.to_mesh(big.data); bm.free()
    faces = [np.load(f'{A.WORK}/stone/face_p{i:02d}.npz') for i in range(21)]
    face = load_stone('face_p00', sm); 
    skin = skin_mat(); cloth = weave('cloth', (.42, .34, .24))
    man, body, J = figure('mason', 'male', skin, 2, tunic=cloth); face_of(man, body)
    iron = flat('iron', (.10, .095, .09), .38, Metallic=.9); wood = pbr('wood', A.ph_tex('rough_wood'), .35, .01)
    CL, GRIP, HL = .27, .105, .25                        # chisel length, where the fist sits on it, mallet head to fist
    ch = PR.chisel(CL); hh = PR.handle(); hm = PR.mallet(wood)                    # a real worn iron, a real old handle, a head that has been used
    tl = obj('tL', None); tr = obj('tR', None)
    ik(man, 'L', tl); ik(man, 'R', tr)
    FD = {'L': fist(man, 'L', .0085), 'R': fist(man, 'R', .012)}
    def grasp(sd, tgt, at, ip, away):                    # fist closed round a bar: at = point on the bar, ip = the end on the thumb side, away = where the forearm comes from
        ip = ip.normalized(); D = -(away - ip * away.dot(ip)).normalized(); n = D.cross(ip) * (1 if sd == 'L' else -1)
        tgt.location = at - D * FD[sd][0] - n * FD[sd][1]; bpy.context.view_layer.update(); orient_hand(man, sd, D, n)
    cur = [None]
    def prog(t): return sum(1 for b in BLOW07 if t >= b)
    def tip(p):                                          # p blows -> position on the strokes
        q = min(p / 20 * 4, 3.999); i = int(q); a, b = ST.MARK[i]; u = q - i; return Vector((a[0] + (b[0] - a[0]) * u + ST.MC[0], -.45, a[1] + (b[1] - a[1]) * u + ST.MC[1])), i, u
    def upd(f):
        t = (f - 1) / FPS; p = prog(t)
        if cur[0] != p:
            z = faces[min(p, 20)]; update_mesh(face, z['v'], z['f'])
            for k in ('cav', 'pit'):
                at = face.data.attributes.get(k) or face.data.attributes.new(k, 'FLOAT', 'POINT'); at.data.foreach_set('value', z[k])
            cur[0] = p
        tp, i, u = tip(min(p, 19.99)); a, b = ST.MARK[i]
        if t > BLOW07[-1] + .35: k = smooth((t - BLOW07[-1] - .35) / .9); tp = tp + Vector((-.45, -.34, -.10)) * k
        ax = Vector((-.12, -.86, .40)).normalized()          # the chisel stands off the face, struck from above and outside
        nxt = [b_ for b_ in BLOW07 if b_ > t]
        if nxt: ph = 1 - min(1, (nxt[0] - t) / .47); lift = math.sin(math.pi * min(1, ph) ** 1.6) ** 1.0 if ph < 1 else 0
        else: lift = .25 * smooth((t - BLOW07[-1]) / .5)
        bk = smooth((t - BLOW07[-1] - .5) / 1.8); man.location = (-.47 - .75 * bk, -.88 - .20 * bk, -1.13); man.rotation_euler = (0, 0, math.radians(118)); pose(man, {'spine': (10 - 12 * bk, 0, 0), 'chest': (8, 0, 0), 'head': (18 - 10 * bk, 0, 0)})
        ch.location = tp + ax * CL / 2; ch.rotation_euler = ax.to_track_quat('Z', 'X').to_euler()
        # the mallet turns about the wrist: at rest its face is flat on the chisel head
        side = Vector((-.80, -.16, -.10)); side = (side - ax * side.dot(ax)).normalized(); pv = side.cross(ax).normalized(); q = Quaternion(pv, -math.radians(58) * lift)
        hx = q @ ax; hd = q @ side; fist = tp + ax * (CL + .06) + side * HL + (ax * .085 + side * .02) * lift; sw = fist - hd * HL
        hm.location = sw; hm.rotation_euler = hx.to_track_quat('Z', 'X').to_euler(); hh.location = sw + hd * .14; hh.rotation_euler = hd.to_track_quat('Z', 'X').to_euler()
        grasp('L', tl, tp + ax * GRIP, ax, Vector((-.80, -.25, -.35))); grasp('R', tr, fist, -hd, Vector((-.45, -.55, .10)))
    camera([(.42, -1.02, -.06), (.40, -1.32, .02), (.34, -1.86, .06)], [(.02, -.45, -.06), (.03, -.45, .0), (.03, -.45, .02)], [46, 46], fstop=4., focus=(0, -.45, 0), shake=.004)
    return dict(update=upd, spp=14)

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
