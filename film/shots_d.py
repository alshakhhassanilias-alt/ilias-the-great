"""Act I opening, and Act IV: the basin, the water, the square, the hand, the grain."""
import faces as FC
from lib import *
from shots_a import update_mesh, gridfaces, np_fbm, cyl, skin_mat, caustic, _reed, verts_, calcite_grain
from shots_b import beam, wheel, attach, put
import plants as PL
import props as PR
from colosseum import set_mesh
from people import figure, pose, curl, ik, orient_hand, fist, in_fist, stride, legik, stand, plant, weave
import stone as ST

# ------------------------------------------------------------------ water
def water_mat(name='water', tint=(1, 1, 1), rough=.02, refr=False, depth=None, caustic=False):
    m = bpy.data.materials.new(name)
    if not m.node_tree: m.use_nodes = True
    nt = NT(m.node_tree); nt.n.clear(); out = nt.add('ShaderNodeOutputMaterial'); fr = nt.add('ShaderNodeFresnel', {'IOR': 1.33})
    g = nt.add('ShaderNodeBsdfGlossy', {'Color': (1, 1, 1, 1), 'Roughness': rough}); t = nt.add('ShaderNodeBsdfRefraction', {'Color': (*tint, 1), 'IOR': 1.33, 'Roughness': 0.}) if refr else nt.add('ShaderNodeBsdfTransparent', {'Color': (*tint, 1)})
    mx = nt.add('ShaderNodeMixShader', {0: nt.math('MULTIPLY', fr.outputs[0], 1.25, clamp=True), 1: t.outputs[0], 2: g.outputs[0]})
    lp = nt.add('ShaderNodeLightPath'); tr = nt.add('ShaderNodeBsdfTransparent', {'Color': nt.add('ShaderNodeAttribute', attribute_name='cau').outputs['Color'] if caustic else (*[.5 + .5 * c for c in tint], 1)}); m2 = nt.add('ShaderNodeMixShader', {0: lp.outputs['Is Shadow Ray'], 1: mx.outputs[0], 2: tr.outputs[0]}); nt.l.new(m2.outputs[0], out.inputs[0]); return m

class Film:
    """a sheet of water coming down a stone face (seen from -y)"""
    def __init__(s, objs, x0, x1, z0, z1, nx, nz, mat, seed=1, top=None, smoothpx=2.2, v0=.42, ragged=False):
        from mathutils.bvhtree import BVHTree
        from scipy import ndimage as ndi
        dg = bpy.context.evaluated_depsgraph_get(); s.x = np.linspace(x0, x1, nx); s.z = np.linspace(z0, z1, nz); s.nx, s.nz = nx, nz; Y = np.full((nx, nz), np.nan, np.float64)
        for o in objs:
            b = BVHTree.FromObject(o, dg); M = o.matrix_world.inverted(); d = (M.to_3x3() @ Vector((0, 1, 0))).normalized()
            for i, x in enumerate(s.x):
                for j, z in enumerate(s.z):
                    h = b.ray_cast(M @ Vector((x, -2, z)), d)[0]
                    if h is not None: y = (o.matrix_world @ h).y; Y[i, j] = np.nanmin([Y[i, j], y])
        yf = np.nanpercentile(Y, 20) + .045; Y = np.where(Y > yf, np.nan, Y); s.hit = np.isfinite(Y); Y = np.where(s.hit, Y, yf);          # rays that slip over the lip or through a hole do not count
        s.Y = Y; s.S = np.minimum(Y, ndi.gaussian_filter(Y, smoothpx) + .0004); groove = np.clip((Y - ndi.gaussian_filter(Y, 12)) / .008, 0, 1)
        X, Z = np.meshgrid(s.x, s.z, indexing='ij'); s.X, s.Z = X, Z; dz = s.z[1] - s.z[0]; dx = s.x[1] - s.x[0]
        n = np_fbm(X * 9, Z * 1.6, 81 + seed, 4, 1.); cost = np.exp(2.1 * n) * (1 - .80 * groove) / v0; T = np.zeros((nx, nz)); T[:, -1] = .5 * np.abs(np_fbm(s.x * 5, s.x * 0, 83 + seed, 4, 1.)) * 2 if top is None else top; turn, side, ext = 0., 1.6, 2
        if ragged:                                           # it hangs on every knob, runs into the hollows and comes down in tongues, not in columns
            bump = np.clip((Y - ndi.gaussian_filter(Y, 5)) / .0025, -1, 1); turn, side, ext = 1.5, 6., 3
            cost = np.exp(np_fbm(X * 9, Z * 4.5, 81 + seed, 4, 1.) + 1.1 * np_fbm(X * 42, Z * 26, 85 + seed, 4, 1.) - .45 * bump) * (1 - .80 * groove) / v0
        for j in range(nz - 2, -1, -1):
            best = np.full(nx, 1e9)
            for k in range(-3, 4):
                q = np.roll(T[:, j + 1], k); q[:max(k, 0)] = 1e9; q[nx + min(k, 0):] = 1e9; best = np.minimum(best, q + cost[:, j] * math.hypot(dz, k * dx) * (1 + turn * abs(k)))
            for _ in range(ext): best = np.minimum(best, np.minimum(np.roll(best, 1), np.roll(best, -1)) + side * cost[:, j] * dx)
            T[:, j] = best
        if ragged: T = np.where(T > 1.4, 1.4 + .62 * (1 - np.exp(-(T - 1.4) / .62)), T)      # the last dry islands close in time
        if ragged:                                           # at a deep pit (the letters are shallower) the water runs over the lip before it drops in
            gx, gz = np.gradient(Y); s.pit = ndi.maximum_filter(np.hypot(gx, gz) > .003, 3).astype(float); p_ = np.clip(ndi.gaussian_filter(ndi.maximum_filter((Y - ndi.median_filter(Y, 31) > .016).astype(float), 9), 1.2), 0, 1); s.S = s.S * (1 - p_) + np.minimum(s.S, ndi.gaussian_filter(ndi.minimum_filter(Y, 5), 1.3)) * p_
        s.thin = ragged; s.T = T; s.groove = groove; s.o = mesh('film', [(0, 0, 0)], [], mat); s.F = gridfaces(nx, nz, True)
    def settle(s, part=.94):
        """it has been running for centuries: only the places the water finds last stay dry"""
        from scipy import ndimage as ndi
        m = (np.quantile(s.T[s.hit], part) - s.T) / .16 + .5; a = np.clip(m, 0, 1); s.hold = ndi.gaussian_filter(a * a * (3 - 2 * a), .8); s.sink = ndi.gaussian_filter(np.clip(-m / 1.5, 0, 1), 2.5); return s.hold
    def step(s, t, flow=1., h0=.0016, touch=None, speed=.55, fine=1., roll=0., press=None):
        s.o.hide_render = bool((s.T > t).all()); a = np.clip((t - s.T) / .22, 0, 1); a = a * a * (3 - 2 * a); front = np.exp(-((t - s.T - .10) / .09) ** 2); held = getattr(s, 'hold', None) is not None
        if held: a = s.hold; front = 0.; s.o.hide_render = False
        w = np_fbm(s.X * 14, s.Z * 5 + t * speed * 5, 91, 3, 1.) * .5 + .30 * np_fbm(s.X * 46, s.Z * 20 + t * speed * 20 * 1.2, 92, 3, 1.) * fine + .16 * np_fbm(s.X * 120 + 3 * np.sin(s.Z * 30), s.Z * 70 + t * speed * 80, 93, 2, 1.) * fine
        if roll:                                             # running water on a wall comes down in trains of small steep-fronted waves
            if not hasattr(s, 'ph'): s.ph = [np_fbm(s.X * 4.5, s.Z * 1.2, 95 + k, 3, 1.) * .55 + np_fbm(s.X * 17, s.Z * 3., 195 + k, 2, 1.) * .13 for k in (0, 1, 2)]; s.rx = [np_fbm(np.linspace(0, 60, 4096), np.zeros(4096), 295 + k, 3, 1.) for k in (0, 1, 2)]
            for p_, r_, k_, v_, s_ in zip(s.ph, s.rx, (7.5, 12., 19.), (.46, .38, .30), (1., .8, .55)):
                q_ = s.Z * k_ + t * v_ * k_ + p_; n_ = np.floor(q_); c_ = q_ - n_                          # n_ = which wave it is: every one is broken in other places
                m_ = np.clip(r_[(((s.X + 1.5) * 260 * k_ / 12 + n_ * 611.) % 4096).astype(int)] * 1.7 + .15, 0, 1.3); w = w + roll * s_ * m_ * (np.where(c_ < .16, c_ / .16, ((1 - c_) / .84) ** 3.) - .2)
        h = np.maximum(a * h0 * flow * (1 + .95 * w), a * h0 * .12) + front * h0 * .9
        if touch is not None:
            for (px, pz, r) in touch: d = np.hypot(s.X - px, (s.Z - pz) * np.where(s.Z < pz, .45, 1.)) / r; h = h * np.clip((d - .8) / .5, 0, 1) + a * h0 * 1.6 * np.exp(-((d - 1.35) / .28) ** 2)
        if press is not None:                                # a whole hand laid on the stone: the water stops at it, piles up on the upper side, goes round, and leaves a thin shadow below
            from scipy.spatial import cKDTree; from scipy import ndimage as ndi
            pts, k = press; d = cKDTree(pts).query(np.stack([s.X.ravel(), s.Z.ravel()], 1))[0].reshape(s.X.shape); on_ = np.clip((d - .0045) / .004, 0, 1); m = 1 - on_; wk = m.copy(); dk = math.exp(-(s.z[1] - s.z[0]) / .10)
            for j in range(s.nz - 2, -1, -1): wk[:, j] = np.maximum(m[:, j], wk[:, j + 1] * dk)
            wk = ndi.gaussian_filter(wk, (2.2, 1.)); up = np.clip((np.roll(on_, 0) - ndi.shift(on_, (0, 5), order=0, mode='nearest')) + .35, 0, 1); rim = np.exp(-((d - .0105) / .0036) ** 2); h = h * (1 - k + k * on_ * (1 - .7 * wk * on_)) + k * a * h0 * rim * (.5 + .9 * ndi.gaussian_filter(up, 2) + .5 * w)
            h = np.maximum(h, a * h0 * .08 * (1 - k * m))
        if s.thin:                                           # the leading edge thins out to nothing; the sheet waits just under the skin of the stone and sinks away only well ahead of the water
            from scipy import ndimage as ndi
            e = np.clip((a - .02) / .4, 0, 1); e = e * e * (3 - 2 * e); d = s.sink if held else ndi.gaussian_filter(np.clip((s.T - t) / .4, 0, 1), 2.5); lo = s.Y + .0003 + .0057 * np.maximum(d * d, s.pit); Y = np.where(s.hit, (s.S - h) * e + lo * (1 - e), s.Y + .006)
        else: Y = np.where((a > .02) & s.hit, s.S - h, s.Y + .006)
        V = np.stack([s.X, Y, s.Z], -1).reshape(-1, 3); update_mesh(s.o, V, s.F); s.o.data.shade_smooth() if not s.o.data.polygons[0].use_smooth else None
        if roll:                                             # and each crest gathers the light on the stone under it
            from scipy import ndimage as ndi
            g_ = ndi.gaussian_filter(h, 1.6); lp_ = -ndi.laplace(g_) / h0; sd = max(1e-6, float(lp_[a > .5].std())) if (a > .5).any() else 1.
            cv = 1 - a * (.29 - .42 * np.clip(lp_ / sd * .5, -.6, .69)); cv = np.repeat(cv.reshape(-1, 1), 4, 1).astype(np.float32); me = s.o.data; at = me.attributes.get('cau') or me.attributes.new('cau', 'FLOAT_COLOR', 'POINT'); at.data.foreach_set('color', cv.ravel())
        return a
    def wet(s, a, V):
        """wetness at arbitrary points of the stone, from the state of the sheet"""
        i = np.clip(((V[:, 0] - s.x[0]) / (s.x[1] - s.x[0])), 0, s.nx - 1).astype(int); j = np.clip(((V[:, 2] - s.z[0]) / (s.z[1] - s.z[0])), 0, s.nz - 1).astype(int); return a[i, j]

def setattr_(o, k, v):
    at = o.data.attributes.get(k) or o.data.attributes.new(k, 'FLOAT', 'POINT'); at.data.foreach_set('value', np.asarray(v, np.float32))

def verts(o): v = np.zeros(len(o.data.vertices) * 3, np.float32); o.data.vertices.foreach_get('co', v); return v.reshape(-1, 3)

class Pool:
    """the surface in the basin: rings from the falling water plus a restless chop"""
    def __init__(s, mat, x=.865, y=.315, n=(240, 100)):
        s.x = np.linspace(-x, x, n[0]); s.y = np.linspace(-y, y, n[1]); s.X, s.Y = np.meshgrid(s.x, s.y, indexing='ij'); s.o = mesh('pool', [(0, 0, 0)], [], mat); s.F = gridfaces(*n); r = np.random.default_rng(4); s.k = [(r.normal(0, 26), r.normal(0, 26), r.uniform(0, 6.28)) for _ in range(44)]
    def step(s, t, z, amp=1., src=(0, .02), spill=False):
        d = np.hypot(s.X - src[0], s.Y - src[1]); th = np.arctan2(s.Y - src[1], s.X - src[0]); e = d + .010 * np.sin(3 * th + t * 1.3) + .014 * np.sin(11 * s.X + 7 * s.Y + t * 2.1) + .009 * np.sin(23 * s.X - 31 * s.Y - t * 3.3); h = .0075 * np.sin(e * 62 - t * 21) / (1 + d * 13) + .0045 * np.sin(e * 37 - t * 15 + 2 * s.X) / (1 + d * 9)
        for a, b, p in s.k: m = math.hypot(a, b) + 1; h = h + .0145 / m * np.sin(a * s.X + b * s.Y + p + t * math.sqrt(9.8 * m))
        h = h + .012 * np.exp(-(d / .05) ** 2) * np.sin(t * 31); update_mesh(s.o, np.stack([s.X, s.Y, z + h * amp], -1).reshape(-1, 3), s.F)

class Jet:
    """water leaving the spout: it runs along the bore, folds over the lip, and arrives as a torn, rounded front with a few drops thrown ahead of it"""
    IN, BORE, AX = .07, .0172, .952                          # how far inside the pipe it starts; the bore it has to stay in; the height of its axis
    def __init__(s, mat, p, v=.55, r=.0148):
        s.p = Vector(p); s.v = v; s.r = r; s.o = mesh('jet', [(0, 0, 0)], [], mat); s.n = 230; s.k = 36; g = np.random.default_rng(8); s.dr = [(g.uniform(-.05, .012), g.normal(0, .07), g.uniform(.75, 1.25), g.normal(.02, .10), g.uniform(.0016, .0046)) for _ in range(16)]
        bm = bmesh.new(); bmesh.ops.create_icosphere(bm, subdivisions=2, radius=1.); s.sv = np.array([q.co for q in bm.verts]); s.sf = np.array([[q.index for q in f.verts] for f in bm.faces]); bm.free()
    def step(s, t, t0, zend, power=1.):
        T = t - t0 + .21                                     # it is already in the pipe
        if T <= 0: s.o.hide_render = True; return None
        s.o.hide_render = False; pw = power * (.55 + .45 * smooth(T / 1.2)) * (1 + .05 * mnoise.noise((t * 6, 0, 0))); vy = s.v * pw; drop = max(.02, s.p.z - zend); tf = math.sqrt(2 * drop / 9.8); ti = s.IN / vy; te = min(tf, T - ti)
        if te <= -ti + .002: s.o.hide_render = True; return None
        u = np.concatenate([np.linspace(-ti, 0, 24)[:-1], np.linspace(0, max(te, .004), s.n - 23)]) if te > 0 else np.linspace(-ti, te, s.n); a = np.arange(s.k) / s.k * 2 * np.pi; up = np.maximum(u, 0)
        y = s.p.y - vy * u; z = s.p.z - 4.9 * up ** 2; rr = s.r * math.sqrt(min(pw, 1.1)) / np.sqrt(1 + up * 5.5); ph = (t - u)[:, None]; ca, sa = np.cos(a)[None], np.sin(a)[None]; g = np.clip(up * 9, 0, 1)[:, None]
        rag = .020 * np.sin(2 * a + 1.1)[None] + .014 * np.sin(5 * a + .4)[None]; front = np.sqrt(np.clip((T - ti - u[:, None] + rag * g) / .030, 0, 1))                                                          # only until it has reached the basin
        R = rr[:, None] * (1 + g * (.16 * np.sin(3 * a[None] + 5 * ph) + .07 * np.sin(5 * a[None] - 9 * ph + 1)) + g * (.10 + .8 * up[:, None]) * np_fbm(ph * 34 + 0 * a[None], ca * 1.6 + sa * .9 + ph * 9, 95, 3, 1.) + g * .05 * np_fbm(ph * 120 + 0 * a[None], ca * 3 + sa * 2 + ph * 20, 96, 2, 1.)) * front
        ty = -vy * np.ones_like(u); tz = -9.8 * up; L = np.hypot(ty, tz) + 1e-6; ny, nz = -tz / L, ty / L; X = R * ca * 1.12 + (s.p.x + .024 * np.sin(ph * 9) * up[:, None]); Q = R * sa; Y = y[:, None] + Q * ny[:, None]; Z = z[:, None] + Q * nz[:, None]
        ins = Y > s.p.y; d = np.hypot(X, Z - s.AX) + 1e-9; k = np.where(ins, np.minimum(1, s.BORE / d), 1); X = X * k; Z = s.AX + (Z - s.AX) * k
        V = np.stack([X, Y, Z], -1).reshape(-1, 3); i, j = np.meshgrid(np.arange(s.n - 1), np.arange(s.k), indexing='ij'); i = i.ravel(); j = j.ravel(); F = np.stack([i * s.k + j, i * s.k + (j + 1) % s.k, (i + 1) * s.k + (j + 1) % s.k, (i + 1) * s.k + j], 1); F = np.concatenate([F[:, [0, 1, 2]], F[:, [0, 2, 3]]]); W = [V]; G = [F]; m = len(V)
        for dt, vx, kv, vz, r in s.dr:                       # what the first cough of the pipe throws out
            q = T - ti - dt; h = s.p.z + vz * q - 4.9 * q * q
            if q <= 0 or h < zend: r = 1e-5; q = 0; h = s.p.z
            c = np.array((s.p.x + vx * q, s.p.y - s.v * .62 * kv * q, h)); W.append(c + s.sv * r * (1, 1, 1 + min(.5, q))); G.append(s.sf + m); m += len(s.sv)
        update_mesh(s.o, np.concatenate(W), np.concatenate(G)); return (s.p.x, float(y[-1]), T - ti >= tf)

# ------------------------------------------------------------------ the fountain, in its little square
GZ = -.75
MOUTH = (0, .115, .949)                                      # the lip of the spout
def _worn(P, o, sd):
    """how far a moulding has worn back: a little everywhere, and knocks along whatever sticks out"""
    n = np_fbm(P[:, 0] * 1.3 + 7 * sd, P[:, 2] * 1.3 + P[:, 1] * 2, 300 + sd, 4, 9.); k = np_fbm(P[:, 0] + 3 * sd, P[:, 2] + P[:, 1], 310 + sd, 4, 5.5); return .0022 * n + .016 * np.clip((k - .42) / .25, 0, 1) * np.clip(o / .10, 0, 1)

def _gable(st, z0=2.12, X=1.65):
    """the head of the fountain: a run cornice, a raking one that mitres at the top, and between them a shell (a scanned scallop, CC0)"""
    ar = lambda a, b, c, d, n=9, q=1: [(a + (c - a) * (math.sin(t) if q > 0 else 1 - math.cos(t)), b + (d - b) * (1 - math.cos(t) if q > 0 else math.sin(t))) for t in np.linspace(0, math.pi / 2, n)]
    fine = lambda pr, h=.006: [tuple(np.array(a) + (np.array(b) - np.array(a)) * k / m) for a, b in zip(pr[:-1], pr[1:]) for m in [max(1, math.ceil(math.dist(a, b) / h))] for k in range(m)] + [pr[-1]]
    # out, up: fillet, ovolo, soffit, corona, fillet, cyma
    low = fine([(0, 0), (.012, 0), (.012, .014)] + ar(.014, .014, .046, .046) + [(.050, .046), (.050, .054), (.105, .054), (.105, .098), (.113, .100), (.113, .108)] + ar(.113, .108, .128, .128, 6, -1) + ar(.128, .128, .150, .150, 6) + [(.150, .162), (.02, .168)])
    U = np.array(low); m = len(U); path = []; hx, fy, bk = X, .23, .50; n = 230
    for o, u in low: path.append([(-hx - o, bk + (fy - o - bk) * k / 30, z0 + u) for k in range(30)] + [(-hx - o + 2 * (hx + o) * k / n, fy - o, z0 + u) for k in range(n)] + [(hx + o, fy - o + (bk - fy + o) * k / 30, z0 + u) for k in range(31)])
    P = np.array(path); c = P.shape[1]; w = _worn(P.reshape(-1, 3), np.repeat(U[:, 0], c), 1).reshape(m, c); fr = (np.abs(P[..., 0]) < hx); P[..., 1] += np.where(fr, w, 0); P[..., 0] -= np.where(fr, 0, np.sign(P[..., 0]) * w); grid = lambda m, c: [(j * c + i, j * c + i + 1, (j + 1) * c + i + 1, (j + 1) * c + i) for j in range(m - 1) for i in range(c - 1)]
    mesh('cornice', P.reshape(-1, 3), grid(m, c), st, True); zt = z0 + .160; hw = X + .150; sl = .40
    rk = fine([(0, 0), (.010, 0), (.010, .012)] + ar(.012, .012, .036, .036) + [(.040, .036), (.040, .044), (.098, .044), (.098, .084), (.106, .086), (.106, .094)] + ar(.106, .094, .122, .114, 6, -1) + ar(.122, .114, .146, .134, 6) + [(.146, .146), (-.30, .152)])
    U = np.array(rk); m = len(U); x = np.linspace(-hw, hw, 301); P = np.stack([np.stack([x, np.full(301, .20 - o), zt + sl * (hw - np.abs(x)) + u * math.hypot(1, sl) - .062], 1) for o, u in rk]); P[..., 1] += _worn(P.reshape(-1, 3), np.repeat(U[:, 0], 301), 2).reshape(m, 301); P[..., 2] = np.maximum(P[..., 2], zt - .004)
    mesh('raking', P.reshape(-1, 3), grid(m, 301), st, True)
    q = np.linspace(-hw, hw, 121); r_ = np.linspace(0, 1, 30); V = np.array([(a, .20, zt - .01 + b * max(sl * (hw - abs(a)) - .02, 0)) for b in r_ for a in q]); V[:, 1] += .004 * np_fbm(V[:, 0], V[:, 2], 320, 4, 4.); mesh('tympanum', V, grid(30, 121), st, True)
    sh = real_model('shell', A.objaverse('scallop'), mat=st); V = verts(sh); V -= (V.max(0) + V.min(0)) / 2; V *= .43 / np.ptp(V[:, 2]); V[:, 1] *= .115 / np.ptp(V[:, 1]); V[:, 1] += .20 - .115 / 2 + .012; V[:, 2] += zt + .43 / 2 + .012
    sh.matrix_world = Matrix.Identity(4); sh.data.vertices.foreach_set('co', V.astype(np.float32).ravel()); sh.data.update(); sh.data.shade_smooth()

def _fountain(plaster=(1.0, .72, .42), age=.35, wall='plastered_wall_04', wetattr=True, res='2k', wide=16., hero='basin', stone_age=.12):
    wl = pbr('plaster', A.ph_tex(wall), 3.2, .012, 'World', tint=plaster, var=.30, dirt=.35 * age); sm = stone_mat('b', age=stone_age, wetattr=wetattr); b = load_stone(hero, sm); st = travertine('st', 1.4, .7, age, jitter=True)
    w = mesh('wall', [(-wide, .47, GZ - 1), (wide, .47, GZ - 1), (wide, .47, 9), (-wide, .47, 9)], [(0, 1, 2, 3)], wl)
    pl = stone_block('step', (2.7, 1.45, .36), st, 60, .003, .012, 5, bevel=.016); pl.location = (0, -.16, GZ + .165)
    for sg in (-1, 1):
        k = 0
        for z0, z1, wd in ((GZ, GZ + .32, .50), (GZ + .32, .55, .38), (.55, 1.72, .38), (1.72, 1.90, .48)): q = stone_block(f'pil{sg}{k}', (wd, .30, z1 - z0 - .006), st, 44, .0016, .006, 20 + k + sg * 7, bevel=.008); q.location = (sg * 1.33, .36, (z0 + z1) / 2); k += 1
    q = stone_block('ent', (3.30, .36, .216), st, 90, .0009, .004, 19, bevel=.007); q.location = (0, .35, 2.01)
    _gable(st)
    back = stone_block('slab', (2.24, .10, 2.30), travertine('sl', 1.8, .6, age * 1.1, jitter=True), 40, .004, .01, 9, bevel=.006); back.location = (0, .44, .74)
    e, ob = append_model('lion_head', res); me = [o for o in ob if o.type == 'MESH']; bpy.context.view_layer.update(); c = np.array([o.matrix_world @ Vector(q) for o in me for q in o.bound_box]); sz = c.max(0) - c.min(0); mid = (c.max(0) + c.min(0)) / 2; e['_s'] = [float(q) for q in sz]
    k = .50 / sz[2]; e.scale = (k,) * 3; e.location = Vector((0, .36, 1.02)) - Vector(mid) * k
    lm = travertine('lionst', .9, .45, age * .9, bump=.006)
    for o in me:
        o.data.materials.clear(); o.data.materials.append(lm); bm = bmesh.new(); bm.from_mesh(o.data); bm.verts.ensure_lookup_table(); seen = set(); parts = []     # keep the lion, not its museum shelf
        for v in bm.verts:
            if v.index in seen: continue
            st_ = [v]; seen.add(v.index); isl = []
            while st_:
                q = st_.pop(); isl.append(q)
                for ed in q.link_edges:
                    r_ = ed.other_vert(q)
                    if r_.index not in seen: seen.add(r_.index); st_.append(r_)
            parts.append(isl)
        parts.sort(key=len); print('lion parts', [len(p) for p in parts]); bmesh.ops.delete(bm, geom=[v for p in parts[:-1] for v in p], context='VERTS'); bm.to_mesh(o.data); bm.free()
    sp = PR.spout(); sp.location = (0, MOUTH[1], .952)
    cb = pbr('cob', A.ph_tex('cobblestone_floor_08'), 1.9, .035, 'World', var=.25, val=.8, sat=.7); g = mesh('ground', [(-30, -40, GZ), (30, -40, GZ), (30, .5, GZ), (-30, .5, GZ)], [(0, 1, 2, 3)], cb)
    return b, wl, st, e, g

# ------------------------------------------------------------------ 01  before
def catkin(i, n=12):
    '''a bulrush head: a soft brown sausage, a bare gap, a thin spike above it, all of it slightly bent'''
    r = np.random.default_rng(40 + i); L = r.uniform(.11, .20); R = r.uniform(.0095, .0135); pr = [(0, .003)] + [(L * (.5 - .5 * math.cos(math.pi * u)), R * (math.sin(math.pi * min(1, max(0, .04 + .92 * u))) ** .32) * (1 + .05 * math.sin(u * 19 + i)) * (1.04 - .12 * u)) for u in np.linspace(.0, 1, 18)] + [(L + .004, .0022), (L + .02, .0020), (L + .028, .0036), (L + .07, .0030), (L + .10, .0006)]
    bx, by = r.normal(0, .35, 2); V = [(rr * math.cos(6.2832 * k / n) + bx * z * z, rr * math.sin(6.2832 * k / n) + by * z * z, z - L * .4) for z, rr in pr for k in range(n)]; m = len(pr)
    return V, [(j * n + k, j * n + (k + 1) % n, (j + 1) * n + (k + 1) % n, (j + 1) * n + k) for j in range(m - 1) for k in range(n)]

def s01():
    frames(int(10.5 * FPS)); N = bpy.context.scene.frame_end
    w = world_hdri('qwantani_dawn_puresky', .85, math.radians(-90 + 25), sat=1.05); sn = sun(3.2, 0, 1.6, (1, .55, .32), 1.2); sn.rotation_euler = Vector((-.30, -.95, -.07)).to_track_quat('-Z', 'Y').to_euler()
    m, nt, b, out = material('lake'); tv = nt.add('ShaderNodeValue'); co = coords(nt, 'World'); nt.set(b, 'Base Color', (.010, .030, .032, 1)); nt.set(b, 'Roughness', .035); nt.set(b, 'IOR', 1.33)
    n1 = nt.add('ShaderNodeTexNoise', {'Vector': nt.add('ShaderNodeMapping', {'Vector': co, 'Scale': (.9, 1.6, 1)}).outputs[0], 'W': nt.math('MULTIPLY', tv.outputs[0], .22), 'Scale': 1.1, 'Detail': 3}, noise_dimensions='4D').outputs[0]; n2 = nt.add('ShaderNodeTexNoise', {'Vector': co, 'W': nt.math('MULTIPLY', tv.outputs[0], .5), 'Scale': 7., 'Detail': 2}, noise_dimensions='4D').outputs[0]
    nt.set(b, 'Normal', nt.add('ShaderNodeBump', {'Height': nt.math('ADD', n1, nt.math('MULTIPLY', n2, .10)), 'Strength': .5, 'Distance': .055}).outputs[0]); grid('lake', 1200, 1200, 1, 1, None, m)
    # hills: three folds of the Tiburtine ridge
    for k, (y, h, sd, c, ox) in enumerate(((95, 7, 1, (.035, .045, .032), 0), (230, 26, 2, (.05, .065, .065), 40), (520, 74, 3, (.07, .085, .10), -60))):
        x = np.linspace(-1.3 * y - 60, 1.3 * y + 60, 700); z = h * (.40 + .55 * np_fbm(x / y * 2.2 + ox, 0 * x, sd, 6, 1.) + .35 * np.exp(-((x / y - .55) / .35) ** 2)) + (.9 * np.abs(np_fbm(x / y * 60, 0 * x, sd + 9, 3, 1.)) * y / 95 if k < 2 else 0); z = np.maximum(z, -.5)
        V = np.concatenate([np.stack([x, 0 * x + y, z], 1), np.stack([x, 0 * x + y - .3 * y, 0 * x - .5], 1)]); n = len(x); F = [(i, i + 1, n + i + 1, n + i) for i in range(n - 1)]; mesh('hill', V.tolist(), F, flat(f'h{k}', c, .95), True)
    # shelves of new travertine just breaking the surface
    tr = pbr('shelf', A.acg('Travertine009'), 1.6, .02, 'World', tint=(.95, .88, .75)); x = np.linspace(-9, 9, 420); y = np.linspace(1.5, 26, 420); X, Y = np.meshgrid(x, y, indexing='ij'); a = np_fbm(X, Y, 111, 5, .22); Z = np.floor(a * 7) / 7 * .22 - .04 + np_fbm(X, Y, 112, 4, 2.) * .012 - .22 * np.exp(-(X / 2.6) ** 2); o = mesh('shelf', [(0, 0, 0)], [], tr); update_mesh(o, np.stack([X, Y, Z], -1).reshape(-1, 3), gridfaces(420, 420))
    # reeds
    rm = PL.reedmat(); r = np.random.default_rng(5); G = []
    def bed(n, cx, cy, sx, sy, h, sd, w=.007, per=5):
        q = np.random.default_rng(sd); R0 = np.stack([q.normal(cx, sx, n), q.normal(cy, sy, n), np.full(n, -.08)], 1); g, V, U, R, ph = PL.reeds('reeds', R0, per, h, sd, w, .28, .07, rm); G.append((g, V, U, R, ph)); return R0
    P = [bed(90, -1.9, 2.3, .45, .9, 1.5, 1), bed(70, 2.35, 3.4, .5, 1.2, 1.7, 2), bed(420, -7, 12, 2.2, 4, 1.9, 3, .010), bed(420, 8, 16, 2.4, 5, 2.0, 4, .010), bed(1500, 0, 62, 34, 6, 2.6, 5, .03), bed(7, -.75, 1.75, .12, .15, .85, 7, .006, 3)]
    ct = flat('cattail', (.10, .05, .025), .95); sm_ = flat('stalk', (.13, .115, .045), .6); cat = []
    for i in range(26):
        q = P[i % 4][r.integers(0, len(P[i % 4]))]; h = r.uniform(1.2, 1.9); v, f = catkin(i); c_ = mesh('ct', v, f, ct, True); s_ = mesh('st', *cyl(.004, h, 6), sm_, True); setattr_(s_, 'tone', np.full(12, .5)); c_.location = (q[0], q[1], h); s_.location = (q[0], q[1], h / 2); cat.append((c_, s_, q, h, r.uniform(0, 6)))
    def upd(f):
        t = f / FPS; tv.outputs[0].default_value = t
        for g, V, U, R, ph in G: k = .06 * np.sin(t * 1.1 + V[:, 0] * .5 + ph * 2) + .02 * np.sin(t * 3 + ph * 9); W = V.copy(); W[:, 0] += k * U ** 1.7 * 1.5; g.data.vertices.foreach_set('co', W.astype(np.float32).ravel()); g.data.update()
        for c_, s_, q, h, p in cat: a = .03 * math.sin(t * 1.1 + q[0] * .5 + p * .3); c_.location.x = q[0] + a * h; c_.rotation_euler.y = a * 1.6; s_.rotation_euler.y = a; s_.location.x = q[0] + a * h / 2
    camera([(-.25, -2.4, 1.05), (-.10, -.4, .72), (.0, .75, .22)], [(.2, 20, 1.9), (.15, 20, 1.5), (.1, 12, -.45)], [27, 27], ease=lambda t: t ** 1.25, fstop=5.6, focus=[9., 8., 3.], shake=.0015)
    return dict(update=upd, spp=16)

# ------------------------------------------------------------------ 17  they cut away a third of me
def s17():
    import carve as CV; from mason import Job
    frames(int(11 * FPS)); N = bpy.context.scene.frame_end
    world_flat((.34, .40, .52), .95); sn = sun(30, 0, 9, (1, .82, .58), .5)
    fl = pbr('floor', A.ph_tex('stone_floor'), 2.4, .03, 'World', sat=.6, val=.8); wl = pbr('wall', A.ph_tex('plastered_wall_04'), 2.6, .02, 'World', tint=(.92, .80, .62), val=.8, dirt=.5)
    g = mesh('fl', [(-6, -6, -.95), (16, -6, -.95), (16, 2.6, -.95), (-6, 2.6, -.95)], [(0, 1, 2, 3)], fl); mesh('w', [(-6, 2.6, -1), (16, 2.6, -1), (16, 2.6, 5), (-6, 2.6, 5)], [(0, 1, 2, 3)], wl)
    # left wall with a tall window: the sun comes through it and goes round
    def quad(a, b, c, d): mesh('lw', [a, b, c, d], [(0, 1, 2, 3)], wl)
    X = -3.6
    for y0, y1, z0, z1 in ((-6.4, -5.9, -1, 5), (-.5, 2.6, -1, 5), (-5.9, -.5, -1, .1), (-5.9, -.5, 3.7, 5)): b_ = mesh('lw', *_box((X - .5, y0, z0), (X, y1, z1)), wl)
    ceil = mesh('ceil', *_box((-6, -6, 4.2), (16, 2.6, 4.4)), wl); wd = pbr('wood', A.ph_tex('rough_wood'), .9, .02, tint=(.62, .52, .42))
    for y in (-5.1, -4.3, -3.5, -2.7, -1.9, -1.1): beam('mullion', (X - .1, y, .1), (X - .1, y, 3.7), .05, wd, True)
    for z in (1.0, 1.9, 2.8): beam('mullion', (X - .1, -5.9, z), (X - .1, -.5, z), .04, wd, True)
    for y in (-3, -.6, 1.8): beam('rafter', (-6, y, 3.95), (6, y, 3.95), .14, wd, True)
    for x in (-.62, .62):                                                                  # trestle
        beam('bk', (x, -.62, -.485), (x, .62, -.485), .085, wd, True); [beam('lg', (x + sx * .06, sy * .5, -.5), (x + sx * .22, sy * .62, -.95), .05, wd, True) for sx in (-1, 1) for sy in (-1, 1)]
    sm = stone_mat('m', age=.15, dust=.10); hero = load_stone('old', sm); Z = [np.load(f'{A.WORK}/stone/carve_{k:02d}.npz') for k in range(65)]
    # what falls stays where it falls
    r = np.random.default_rng(8); tr = travertine('chip', .8, .5, 0, jitter=True, tint=(1.05, 1., .92)); src = []
    from shots_a import _rocks
    for i, (V_, F_) in enumerate(_rocks(700)):                # real broken stones, scanned; flat as flakes are, and sharp where they broke
        c_ = mesh(f'c{i}', [(0, 0, 0)], [], tr, False); k_ = .5 * r.uniform(.085, .17); update_mesh(c_, V_ * k_ * np.array([1, r.uniform(.7, 1), r.uniform(.45, .8)]), np.array(F_)); c_.data.shade_smooth(); c_.data.set_sharp_from_angle(angle=.5); src.append(c_)
    chips = []
    hm = np.zeros((170, 130)); gx, gy = np.meshgrid(np.arange(170) * .03 - 2.55, np.arange(130) * .03 - 1.95, indexing='ij'); B_ = [np.array([v.co[:] for v in c_.data.vertices]) for c_ in src]
    for i, at in enumerate(np.sort(r.uniform(0, 1, 520) ** .9)):                # in the order in which they fall: each comes to rest on what lies there already
        a = r.uniform(0, 6.283); d = 1 + abs(r.normal(0, .42)); x, y = math.cos(a) * 1.02 * d, math.sin(a) * .62 * d; k_ = int(r.integers(len(src))); s_ = r.uniform(.25, 1.15) ** 1.4; e_ = Euler((r.normal(0, .22), r.normal(0, .22), r.uniform(0, 6.28))); q_ = B_[k_] @ np.array(e_.to_matrix()).T * s_; w_ = np.hypot(gx - x, gy - y) < max(.022, .42 * np.ptp(q_[:, :2], axis=0).max())
        z0 = float(np.quantile(hm[w_], .6)) if w_.any() else 0.; o = bpy.data.objects.new('c', src[k_].data); bpy.context.scene.collection.objects.link(o); o.scale = (s_,) * 3; o.rotation_euler = e_; o.location = (x, y, -.95 + z0 - q_[:, 2].min() - .12 * np.ptp(q_[:, 2])); hm[w_] = np.maximum(hm[w_], z0 + .62 * np.ptp(q_[:, 2])); chips.append((o, float(at)))
    print('CHIPS highest pile %.3f m' % hm.max())
    for s_ in src: s_.location = (0, 0, -30)
    # drawings, tools, a half-made face in the corner
    e, ob = append_model('marble_bust_01', '1k'); me = [o for o in ob if o.type == 'MESH']; bpy.context.view_layer.update(); c = np.array([o.matrix_world @ Vector(q) for o in me for q in o.bound_box]); k = .62 / (c.max(0) - c.min(0))[2]; e.scale = (k,) * 3; e.location = (2.05, 1.7, -.05); e.rotation_euler = (0, 0, 2.7); pd = stone_block('pd', (.5, .5, .9), tr, 16, .01, .03, 4); pd.location = (2.05, 1.7, -.5)
    q = append_model('wooden_crate_01', '1k')[0]; q.location = (-2.4, 1.8, -.95); q.rotation_euler = (0, 0, .3); q = append_model('wooden_ladder', '1k')[0]; q.location = (1.0, 2.35, -.95); q.rotation_euler = (-.12, 0, 0)
    sk = flat('sk', (.2, .12, .08)); men = []
    for i, (x, y, h) in enumerate(((.95, -1.15, 180), (-1.25, -.75, 215))):
        ar, o, J = figure(f'm{i}', 'male', sk, 1, tunic=weave('c', (.2, .16, .12))); FC.face(ar, o, 'male', 51 + i, ((.03, .018, .010), (.09, .055, .028), (.012, .009, .007))[i % 3], (.5, 0., .8)[i % 3], 'long', .6, FC.skin(f'ms{i}', ((.42, .26, .17), (.46, .29, .20), (.33, .19, .12))[i % 3], dust=.25)); ar.location = (x, y, -.95); fd = (fist(ar, 'R', .013 if i == 0 else .010), fist(ar, 'L', .010 if i == 0 else .013)); men.append(0)
        ml = PR.mallet(wd); hh = PR.handle(); cz = PR.chisel(CV.CL); men[-1] = (ar, dict(R=fd[0], L=fd[1]), (cz, hh, ml), [o, ml, hh, cz] + list(ar.children))
        for z in [o, ml, hh, cz] + list(ar.children): z.visible_camera = False
    D1, D2 = .82 / 2.6 * 11, 1.82 / 2.6 * 11; ms = {}; M0, M1 = men[0][0], men[1][0]                       # the two nights
    jobs = ([(Job(M0, (.43, -.478, .12), -.95, .6, 4.2, True, turn=-6), 0., .6, 1.), (Job(M0, (.30, -.474, -.05), -.95, .2, 4.6, True, turn=4), D1, .3, 1.), (Job(M0, (.50, -.470, .05), -.95, 8.1, 11.5, True, turn=-10), D2, 9.827 - (9.45 - D2), 1.)],
            [(Job(M1, (-.38, -.478, -.02), -.95, 1.6, 5.2, False, turn=5), 0., 1.5, .94), (Job(M1, (-.47, -.474, .14), -.95, 6.2, 9.9, False, turn=12), D1, 6.1, .92), None])
    cur = [None]
    def upd(f):
        t = f / FPS; p = smooth((t - .9) / 8.6); k = min(64, int(p * 64.999))
        if cur[0] != k:
            z = Z[k]; update_mesh(hero, z['v'], z['f']); [setattr_(hero, a, z[a]) for a in ('cav', 'pit')]; hero.data.shade_smooth(); cur[0] = k
        for o, b in chips: o.hide_render = b > p * 1.02
        cyc = (.18 + t / 11 * 2.6); d = cyc % 1; el = 13 + 15 * math.sin(math.pi * d); az = lerp(14, 58, d); sn.rotation_euler = Vector((math.cos(math.radians(az)) * math.cos(math.radians(el)), math.sin(math.radians(az)) * math.cos(math.radians(el)), -math.sin(math.radians(el)))).to_track_quat('-Z', 'Y').to_euler(); sn.data.energy = 9.5 * min(1, 5 * math.sin(math.pi * d)); sn.data.color = (1, lerp(.62, .88, math.sin(math.pi * d)), lerp(.34, .70, math.sin(math.pi * d)))
        for i, (ar, fd, tools, sees) in enumerate(men):      # one man's recorded hammering, twice: a right-handed man at one end, a left-handed one at the other.  They take up a new place overnight, when nobody sees it
            j = jobs[i][min(2, int(cyc))]; on = j is not None
            for z in sees: z.visible_shadow = on; z.hide_render = not on
            if on: jb, t0, a0, sp = j; ms[i] = jb(min(a0 + (t - t0) * sp, CV.SEC - .02), fd, tools)
        if f % 24 == 1: print('MASONS', f, [tuple(round(q, 3) for q in m) for m in ms.values()])
    camera([(-1.55, -3.05, .72), (.15, -2.95, .66), (.95, -2.55, .50)], [(.0, 0, -.06), (0, 0, -.02), (0, 0, .02)], [33, 36], fstop=5.6, focus=(0, -.4, 0), shake=.003)
    return dict(update=upd, spp=15)

def _box(a, b):
    v = [(x, y, z) for z in (a[2], b[2]) for y in (a[1], b[1]) for x in (a[0], b[0])]; return v, [(0, 2, 3, 1), (4, 5, 7, 6), (0, 1, 5, 4), (2, 6, 7, 3), (0, 4, 6, 2), (1, 3, 7, 5)]

# ------------------------------------------------------------------ 18  and then they let the water in
def s18():
    import shots_const as K
    frames(int(13 * FPS)); N = bpy.context.scene.frame_end
    world_hdri('kloofendal_43d_clear_puresky', .34, .4); sn = sun(38, 0, 5.8, (1, .85, .64), .5); sn.rotation_euler = Vector((.66, .52, -.56)).to_track_quat('-Z', 'Y').to_euler()
    b, wl, st, lion, g = _fountain((1.02, .74, .44), .18, stone_age=.06); wm = water_mat(caustic=True); wr = water_mat('jet', refr=True); jet = Jet(wr, MOUTH); pool = Pool(water_mat('pool', (.80, .93, .88))); film = Film([b], -.98, .98, -.40, .392, 560, 300, wm, 1, ragged=True); V = verts(b); front = V[:, 1] < -.30; ins = (np.abs(V[:, 0]) < .90) & (np.abs(V[:, 1]) < .345); top = np.clip((V[:, 2] - .366 - .016 * np_fbm(V[:, 0] * 9, V[:, 1] * 9, 21, 4, 1.)) / .014, 0, 1).astype(np.float32)      # the top of the rim, with a soaked, uneven edge
    T0, LIP = K.WATER18, K.SPILL18
    def upd(f):
        t = (f - 1) / FPS; lv = -.19 + (.392 + .19) * smoother(min(1, max(0, (t - T0 - .5) / (LIP - T0 - .5)))) ** .8; pw = 1. if t < T0 + 1 else 1.12
        r = jet.step(t, T0, lv, pw); pool.o.hide_render = t < T0 + .55; pool.step(t, lv, min(1, max(0, t - T0) * 1.2), (0, r[1] if r else 0)); 
        if t > LIP: pool.o.scale = (1.085, 1.33, 1); pool.o.location.z = -.0 
        a = film.step(max(0, t - LIP), 1., roll=1.); w = np.zeros(len(V), np.float32); w[front] = film.wet(a, V[front]); w[ins & (V[:, 2] < lv + .015)] = 1; w = np.maximum(w, top * min(1, max(0, t - LIP) * 3)); setattr_(b, 'wetm', w); b.data.update()
    camera([(-.62, -1.30, .95), (-.52, -1.55, .72), (-.36, -1.90, .26), (-.26, -1.78, .08)], [(0, .1, .98), (0, 0, .70), (0, -.4, .20), (.0, -.45, .03)], [40, 38, 38, 42], ease=lambda t: smoother(max(0, (t - .22) / .62)), fstop=4., focus=[(0, .1, 1.), (0, -.2, .6), (0, -.45, .15), (0, -.45, .02)], shake=.004)
    return dict(update=upd, spp=16)

# ------------------------------------------------------------------ 20  children put their fingers in my name
def s20():
    frames(int(9 * FPS)); N = bpy.context.scene.frame_end
    world_hdri('kloofendal_43d_clear_puresky', .36, .4); sn = sun(38, 0, 6., (1, .84, .62), .5); sn.rotation_euler = Vector((.72, .55, -.50)).to_track_quat('-Z', 'Y').to_euler()
    b, wl, st, lion, g = _fountain((1.0, .60, .36), .7, stone_age=.45); wm = water_mat(caustic=True); pool = Pool(water_mat('pool', (.80, .93, .88))); pool.o.scale = (1.085, 1.33, 1); film = Film([b], -.80, .80, -.40, .392, 620, 330, wm, 1, ragged=True); V = verts(b); front = V[:, 1] < -.30; w = np.ones(len(V), np.float32) * (V[:, 2] > -.38); jet = Jet(water_mat('jet', refr=True), MOUTH)
    from scipy import ndimage as ndi; a0 = ndi.gaussian_filter(film.settle(.94), 4); w[front] = np.clip(film.wet(a0, V[front]) * 1.3, .25, 1); setattr_(b, 'wetm', w); b.data.update()
    ch, body, J = figure('child', 'male', skin_mat((.44, .25, .165), .04), 2, tunic=weave('shirt', (.40, .325, .215)), scale=.83); FC.face(ch, body, 'male', 61, (.035, .020, .011), 0., 'long', 1., child=True); ch.location = (.47, -.74, GZ - .06); ch.rotation_euler = (0, 0, math.radians(180 + 14)); tg = obj('t', None); ub_ = ch.pose.bones['uarm.L'].constraints.new('IK'); ub_.target = tg; ub_.chain_count = 1
    # the arm we see is a real child's (childarm.py); the figure keeps the shoulder, the sleeve and the shadow
    import childarm as CA; from scipy.interpolate import PchipInterpolator as PI
    gn = {g_.index: g_.name for g_ in body.vertex_groups}; ub = ch.data.bones['uarm.L']; ud = (ub.tail_local - ub.head_local); gone = []
    for v_ in body.data.vertices:
        q = {gn[g_.group]: g_.weight for g_ in v_.groups if g_.weight > .02}; k_ = max(q, key=q.get) if q else ''; along = (body.matrix_local @ v_.co - ub.head_local).dot(ud) / ud.length_squared
        if k_ in ('farm.L', 'hand.L') or (k_.endswith('.L') and k_[:5] in ('thumb', 'index', 'middl', 'ring0', 'ring1', 'ring2', 'pinky')) or (k_ == 'uarm.L' and along > .28): gone.append(v_.index)
    bm = bmesh.new(); bm.from_mesh(body.data); bm.verts.ensure_lookup_table(); bmesh.ops.delete(bm, geom=[bm.verts[q] for q in gone], context='VERTS'); bm.to_mesh(body.data); bm.free()
    arm = CA.build()
    for q in {arm.o.data.materials[0], *body.data.materials}:          # light glows through a thin hand, but only for the eye itself: mirrored in the wet stone that glow looks like blood
        nq = NT(q.node_tree); bq = [n for n in nq.n if n.type == 'BSDF_PRINCIPLED'][0]; so = bq.inputs['Subsurface Weight']; s0 = so.links[0].from_socket if so.links else so.default_value; nq.set(bq, 'Subsurface Weight', nq.math('MULTIPLY', s0, nq.math('MULTIPLY', nq.add('ShaderNodeLightPath').outputs['Is Camera Ray'], nq.math('SUBTRACT', 1., nq.add('ShaderNodeNewGeometry').outputs['Backfacing']))))
    ENV = ndi.gaussian_filter(ndi.median_filter(film.Y, 15), 1.2)
    def sy(x, z): return ndi.map_coordinates(ENV, [(np.atleast_1d(x) - film.x[0]) / (film.x[1] - film.x[0]), (np.atleast_1d(z) - film.z[0]) / (film.z[1] - film.z[0])], order=1, mode='nearest')
    cut_ = ndi.gaussian_filter(film.Y - ENV, 1.); ix = lambda x: int(round((x - film.x[0]) / (film.x[1] - film.x[0]))); iz = lambda z: int(round((z - film.z[0]) / (film.z[1] - film.z[0])))
    def snap(q): w_ = cut_[ix(q.x - .016):ix(q.x + .016) + 1, iz(q.z) - 2:iz(q.z) + 3].mean(1); return Vector((film.x[ix(q.x - .016) + int(w_.argmax())], 0, q.z))          # the bottom of the cut, where a chisel really left it
    M = [Vector((p[0] + ST.MC[0], 0, p[1] + ST.MC[1])) for st_ in ST.MARK[:3] for p in st_]; A_, B_, C_, D_ = M[0].lerp(M[1], .87), M[2], M[4], M[4].lerp(M[5], .95); A_, B_, C_, D_ = [snap(q) for q in (A_, B_, C_.lerp(D_, .06), D_)]; S0 = snap(Vector((0, 0, A_.z * .5 + C_.z * .5))); print('HAND cut', [tuple(round(a, 4) for a in q) for q in (A_, S0, C_, D_)])      # its strokes: stem, left arm, right arm
    F_ = dict(rest=((14, 16, 12, 0), (14, 20, 12, 2), (26, 32, 18, 0), (34, 38, 22, 0), (38, 38, 22, -3)), point=((24, 24, 18, 0), (3, 8, 5, 0), (40, 50, 28, 0), (52, 58, 32, -1), (50, 56, 32, -4)), jump=((-20, 4, 2, 6), (4, 26, 18, 4), (12, 26, 16, 0), (14, 26, 16, -5), (10, 22, 14, -12)),
              down=((20, 22, 16, 0), (12, 16, 9, 0), (40, 50, 28, 0), (50, 55, 31, -1), (48, 52, 30, -5)), low=((18, 20, 14, 0), (22, 20, 9, 0), (44, 52, 29, 0), (52, 56, 32, -1), (50, 53, 30, -5)), up=((16, 18, 14, 0), (3, 7, 5, 0), (38, 46, 26, 0), (46, 50, 28, -2), (44, 46, 26, -6)),
              open=((-22, 4, 2, 6), (2, 10, 6, 5), (3, 11, 7, 0), (5, 12, 8, -5), (6, 13, 8, -12)), palm=((-32, 2, 2, 4), (3, 4, 3, 4), (3, 4, 3, 0), (3, 4, 3, -4), (4, 5, 4, -10)), palm2=((-34, 0, 0, 10), (3, 4, 3, 7), (3, 4, 3, 0), (3, 4, 3, -6), (4, 5, 4, -15)), palm3=((-26, 8, 6, -8), (3, 5, 4, 6), (3, 5, 4, 0), (3, 5, 4, -6), (4, 6, 5, -14)))
    # time, fingertip x and z, how far off the stone, the hand, where the fingers point, what the palm faces
    K_ = [(0., .53, .02, .31, 'rest', (-.80, .30, .30), (.25, .80, -.45)), (.90, .50, .04, .26, 'rest', (-.80, .30, .30), (.25, .80, -.45)), (1.95, .085, A_.z + .02, .062, 'rest', (-.74, .34, .42), (.30, .80, -.42)), (2.40, .045, A_.z + .010, .040, 'point', (-.70, .42, .42), (.32, .80, -.42)),
          (2.80, A_.x, A_.z - .004, 0, 'point', (-.66, .50, .40), (.34, .78, -.44)), (2.90, A_.x, A_.z - .004, 0, 'point', (-.66, .50, .40), (.34, .78, -.44)), (3.05, .034, A_.z + .004, .040, 'jump', (-.70, .30, .52), (.30, .86, -.30)), (3.38, .036, A_.z + .002, .036, 'jump', (-.70, .33, .50), (.30, .85, -.32)),
          (3.80, A_.x, A_.z, 0, 'up', (-.66, .50, .42), (.34, .78, -.44)), (3.95, A_.x, A_.z - .002, 0, 'down', (-.66, .50, .42), (.34, .78, -.44)), (4.55, S0.x, S0.z, 0, 'down', (-.70, .50, .28), (.34, .78, -.36)), (5.10, lerp(S0.x, C_.x, .8) - .002, C_.z + .002, 0, 'low', (-.74, .50, .12), (.36, .78, -.26)), (5.22, lerp(S0.x, C_.x, .8) - .002, C_.z, 0, 'low', (-.74, .50, .12), (.36, .78, -.26)),
          (5.36, C_.x, C_.z + .004, .009, 'low', (-.72, .48, .18), (.36, .78, -.28)), (5.52, *C_.lerp(D_, .10).xz, 0, 'down', (-.70, .50, .24), (.34, .78, -.32)), (6.00, *C_.lerp(D_, .66).xz, 0, 'down', (-.62, .50, .46), (.34, .80, -.40)), (6.32, *D_.xz, 0, 'up', (-.56, .50, .58), (.32, .82, -.42)), (6.42, D_.x, D_.z, .001, 'up', (-.56, .48, .60), (.32, .82, -.42)),
          (6.75, .085, .135, .050, 'open', (-.70, .16, .68), (.10, .98, -.12)), (7.12, .05, .125, .012, 'open', (-.80, .03, .59), (.03, 1., -.02)), (7.32, .05, .125, 0, 'palm', (-.83, .0, .56), (0., 1., 0.)), (7.75, .05, .125, 0, 'palm', (-.83, .0, .56), (0., 1., 0.)), (8.25, .05, .125, 0, 'palm2', (-.83, .0, .56), (0., 1., 0.)), (8.85, .05, .125, 0, 'palm3', (-.83, .0, .56), (0., 1., 0.)), (9.6, .05, .125, 0, 'palm2', (-.83, .0, .56), (0., 1., 0.))]
    KT = [k[0] for k in K_]; ch_ = PI(KT, np.array([[*k[1:4], *np.ravel(F_[k[4]]), *k[5], *k[6]] for k in K_], float)); PC = np.array((.000, 0, .010))                  # PC: where the knuckles come to lie, over the crossing of the strokes
    palmv = np.nonzero(arm.dom == 'hand')[0]; fv = {n: np.nonzero(np.isin(arm.dom, (n + '1', n + '2')))[0] for n in CA.FING}; hv = np.nonzero(arm.hand)[0]; curlv = np.nonzero(arm.hand & ~np.isin(arm.dom, ('index0', 'index1', 'index2')))[0]; side = (arm.v - arm.W) @ arm.p; tipd = np.linalg.norm(arm.v - arm.J['index3'], axis=1); wn = np_fbm(arm.v[:, 0] * 60, arm.v[:, 2] * 60 + arm.v[:, 1] * 40, 77, 3, 1.)
    def tilt_(f):                                            # how much steeper the hand has to stand so that the curled fingers do not go into the stone
        t = (f - 1) / FPS; q = ch_(t); P = {n: np.array(q[3 + 4 * i:7 + 4 * i]) for i, n in enumerate(CA.FING)}; up_ = max(0, float(q[2])); lo_, hi_ = 0., 1.3
        if t < 2. or t > 6.9: return 0.
        def over(e): v = arm.pose(P, CA.unit(q[23:26] + (0, e, 0)), q[26:29], at=('index', (q[0], float(sy(q[0], q[1])[0]) + .0016 - up_, q[1])), shoulder=(.414, -.703, .21), pole=(.25, -.55, -1.))[curlv]; return float((v[:, 1] - sy(v[:, 0], v[:, 2])).max()) - .001
        if over(0.) <= 0: return 0.
        for _ in range(8): mid = (lo_ + hi_) / 2; lo_, hi_ = (mid, hi_) if over(mid) > 0 else (lo_, mid)
        return hi_
    tilt = np.array([tilt_(f) for f in range(N + 2)]); raw_ = tilt.copy(); tilt = ndi.gaussian_filter1d(ndi.maximum_filter1d(tilt, 9), 4.); print('HAND tilt', raw_[::6].round(2), tilt[::6].round(2))
    def upd(f):
        t = (f - 1) / FPS; q = ch_(t); lean = smooth((t - .9) / 1.3) + .35 * smooth((t - 6.5) / .8); ch.location = (.630 - .05 * lean, -.79 + .04 * lean, GZ - .13 + .003 * math.sin(t * 2.1)); pose(ch, {'spine': (8 + 6 * lean, 4 * lean, 0), 'chest': (4 * lean, 0, -10 * lean)}); bpy.context.view_layer.update()
        nz = lambda k, s_: s_ * float(np_fbm(np.array([t * 1.9]), np.array([k * 7.3]), 41, 3, 1.)[0]); P = {n: np.array(q[3 + 4 * i:7 + 4 * i]) + [nz(i, 2.4), nz(i + 9, 2.), 0, nz(i + 20, .8)] for i, n in enumerate(CA.FING)}; Dv, Nv = q[23:26], q[26:29]; Sh = np.array(ch.matrix_world @ ch.pose.bones['uarm.L'].head); pole = (.25, -.55, -1.)
        up_ = max(0, float(q[2])); x_, z_ = q[0] + nz(31, .0012) * min(1, up_ / .01), q[1] + nz(32, .0016) * min(1, up_ / .01); at = ('index', (x_, float(sy(x_, z_)[0]) + .0016 - up_, z_)); 
        Dv = CA.unit(np.array(Dv) + (0, float(np.interp(f, np.arange(N + 2), tilt)), 0))
        arm.pose(P, Dv, Nv, at=at, shoulder=Sh, pole=pole); w1 = arm.wrist; k = smooth((t - 6.42) / .62); land = smooth((t - 6.75) / .5)
        if k > 0:                                                                              # from a fingertip to the whole hand: the knuckles go to their place, the palm to the stone, and each finger feels for the surface by itself
            Rh = CA.frame(Dv, Nv) @ CA.frame(arm.d, arm.p).T; w2 = PC - Rh @ (arm.J['middle0'] - arm.W); w2[1] = -.5; v = arm.pose(P, Dv, Nv, wrist=w2, shoulder=Sh, pole=pole)[palmv]; w2[1] += np.min(sy(v[:, 0], v[:, 2]) - v[:, 1]) + .0030 - .055 * (1 - land) ** 1.5; wr = w1 + (w2 - w1) * k
            for _ in range(5):
                v = arm.pose(P, Dv, Nv, wrist=wr, shoulder=Sh, pole=pole)
                for n in CA.FING: i = fv[n]; g_ = float(np.min(sy(v[i, 0], v[i, 2]) - v[i, 1])) + .0016; j0 = arm.J[n + '0']; P[n][0] += np.clip(math.degrees(g_ / np.linalg.norm(arm.J[n + '2'] - j0)), -8, 8) * land * (.9 if n != 'thumb' else .5)
            v = arm.pose(P, Dv, Nv, wrist=wr, shoulder=Sh, pole=pole)
        else: v = arm.pose(P, Dv, Nv, wrist=w1, shoulder=Sh, pole=pole)
        s0 = sy(v[:, 0], v[:, 2]); deep = float((v[:, 1] - s0)[hv].max()); lim = s0 + .0012; v0_ = v.copy(); v[:, 1] = np.where(arm.hand & (v[:, 1] > lim), lim, v[:, 1])                      # soft flesh flattens where it meets the stone
        tg.location = arm.elbow; bpy.context.view_layer.update(); update_mesh(arm.o, v); near = v[hv][v[hv, 1] > s0[hv] - .0028]; tip = near.mean(0) if len(near) else None
        wet_ = smooth((t - 2.8) / .1) * np.clip((.026 - tipd) / .012, 0, 1); wet_ = np.maximum(wet_, smooth((t - 7.2) / .7) * arm.hand * np.clip((side - side[hv].min()) / np.ptp(side[hv]) * 1.6 + .25 + .8 * wn, 0, 1)); at_ = arm.o.data.attributes['wet']; at_.data.foreach_set('value', wet_.astype(np.float32))
        if os.environ.get('HANDLOG'): i2 = np.nonzero(arm.dom == 'index2')[0]; print('HL', f, *['%.4f' % (v0_[np.char.startswith(arm.dom.astype(str), n), 1] - s0[np.char.startswith(arm.dom.astype(str), n)]).max() for n in (*CA.FING, 'hand')], *['%.4f' % a for a in (*v[i2].mean(0), *arm.wrist, *arm.elbow)])
        if f % 12 == 1 or f < 0: print('HAND', f, 'deep %.4f' % deep, 'touching', len(near), 'twist %.0f' % arm.twist, 'reach %.3f' % np.linalg.norm(arm.wrist - Sh), 'elbow gap %.3f' % np.linalg.norm(arm.elbow - np.array(ch.matrix_world @ ch.pose.bones['farm.L'].head)), 'wrist', arm.wrist.round(3), 'S', Sh.round(3))
        jet.step(t + 9, 0, .392, 1.05); pool.step(t + 20, .392, 1., (0, -.0)); big = smooth((t - 6.95) / .35); film.step(t + 5, .9, touch=[(tip[0], tip[2], .011)] if tip is not None and big == 0 else None, roll=.8, press=(near[:, [0, 2]], 1.) if big > 0 and len(near) > 3 else None)
    camera([(-.46, -1.62, .14), (-.34, -1.46, .09)], [(-.06, -.45, .04), (-.07, -.45, .035)], [44, 46], fstop=3.2, focus=(0, -.46, 0), shake=.004)
    return dict(update=upd, spp=15)

# ------------------------------------------------------------------ 22  a grain at a time
def macro():
    """the foot of the mark, thirteen centimetres across, half a millimetre deep in detail"""
    p = f'{ST.OUT}/macro.npz'
    if not os.path.exists(p): 
        s = ST.Stone(.00085, (-.13, -.475, -.235), (.13, -.415, -.095)); s.box(); s.d += .0016 * ST.fnoise(s.n, [3.4] * 3, 77) * np.clip(ST.fnoise(s.n, [14] * 3, 78) * .5 + .7, 0, 1) + .0009 * ST.fnoise(s.n, [7] * 3, 79); s.vugs(.9).mark(4); s.weather(.0009, .35); s.save('macro')
def s22():
    macro(); frames(int(11 * FPS)); N = bpy.context.scene.frame_end
    world_hdri('kloofendal_43d_clear_puresky', .40, .4); sn = sun(38, 0, 7., (1, .82, .58), .5); sn.rotation_euler = Vector((.66, .50, -.62)).to_track_quat('-Z', 'Y').to_euler()
    sm = stone_mat('mac', age=.25, wet=.85, bump=.0009); nt = NT(sm.node_tree); im = bpy.data.images.new('caustic', 512, 512, float_buffer=True); im.colorspace_settings.name = 'Non-Color'                       # light bent by the skin of the water
    cn = nt.add('ShaderNodeTexImage', {'Vector': nt.add('ShaderNodeMapping', {'Vector': nt.add('ShaderNodeCombineXYZ', {0: nt.add('ShaderNodeSeparateXYZ', {0: coords(nt, 'World')}).outputs[0], 1: nt.add('ShaderNodeSeparateXYZ', {0: coords(nt, 'World')}).outputs[2]}).outputs[0], 'Scale': (13, 9, 1)}).outputs[0]}, extension='REPEAT'); cn.image = im
    bs = next(n for n in sm.node_tree.nodes if n.type == 'BSDF_PRINCIPLED'); src = bs.inputs['Base Color'].links[0].from_socket; sunk = nt.maprange(nt.add('ShaderNodeSeparateXYZ', {0: coords(nt, 'World')}).outputs[1], -.4490, -.4462, 1, 0, True); lit = nt.math('ADD', .74, nt.math('MULTIPLY', nt.math('MULTIPLY', cn.outputs[0], sunk), .62))
    # a hand's breadth of stone fills the frame: it needs the grain a photograph would show, crystals, laminae, pinholes
    ow = coords(nt, 'Object'); L = lambda c: nt.add('ShaderNodeRGBToBW', {0: c}).outputs[0]; t9 = A.acg('Travertine009'); rk = A.ph_tex('rock_surface'); rf = A.ph_tex('rock_face_03'); M_ = nt.math
    run = []                                                 # everything that travels with the water: (node, how fast)
    q_ = np.random.default_rng(12); kx, ky = np.meshgrid(np.fft.fftfreq(512, 1 / 512), np.fft.fftfreq(512, 1 / 512)); kk = np.hypot(kx, ky); fl_ = np.exp(-((kk - 7) / 5.) ** 2) + .16 * np.exp(-((kk - 24) / 12.) ** 2); fl_[0, 0] = 0; rp = np.stack([np.fft.ifft2(np.fft.fft2(q_.normal(0, 1, (512, 512))) * fl_).real for _ in range(3)] + [np.zeros((512, 512))], -1); rp = rp / rp[..., :3].std() * .16 + .5; rp[..., 3] = 1
    ri = bpy.data.images.new('ripple', 512, 512, float_buffer=True); ri.colorspace_settings.name = 'Non-Color'; ri.pixels.foreach_set(rp.astype(np.float32).ravel()); ri.update(); fx = nt.add('ShaderNodeSeparateXYZ', {0: ow}); fx = nt.add('ShaderNodeCombineXYZ', {0: fx.outputs[0], 1: fx.outputs[2]}).outputs[0]      # ripples, drawn once and sent down the stone
    def rip(w_, h_, v_): m_ = nt.add('ShaderNodeMapping', {'Vector': fx, 'Scale': (1 / w_, 1 / h_, 1)}); run.append((m_, v_ / h_)); return nt.add('ShaderNodeTexImage', {'Vector': m_.outputs[0]}, image=ri, extension='REPEAT').outputs[0]
    bn = nt.add('ShaderNodeVectorMath', {0: rip(.062, .098, .024), 1: (.5, .5, .5)}, operation='SUBTRACT').outputs[0]      # the skin of the water bends what lies under it
    bent = lambda v_, sc: nt.add('ShaderNodeVectorMath', {0: v_, 1: nt.add('ShaderNodeVectorMath', {0: bn, 3: .00042 * sc}, operation='SCALE').outputs[0]}, operation='ADD').outputs[0]
    v1 = bent(coords(nt, 'Object', 1 / .17, loc=(.31, .2, .57)), 1 / .17); v2 = bent(coords(nt, 'Object', 1 / .095, loc=(.7, .1, .33)), 1 / .095); v3 = bent(coords(nt, 'Object', 1 / .034, loc=(.2, .6, .9)), 1 / .034); d1 = L(boximg(nt, t9['diff'], v1)); d2 = L(boximg(nt, rk['diff'], v2)); d3 = L(boximg(nt, rf['diff'], v3))      # the same stone photographed close, and two scanned rock faces for the grain finer than that
    lam = nt.noise(nt.add('ShaderNodeMapping', {'Vector': ow, 'Scale': (18, 18, 210)}).outputs[0], 1., 5, .62); sp = nt.noise(ow, 1500., 3, .7); ph = nt.maprange(nt.noise(nt.add('ShaderNodeMapping', {'Vector': ow, 'Scale': (1, 1, 1.9)}).outputs[0], 240., 3, .6), .66, .72, 0, 1, True)
    src = nt.mix(nt.maprange(lam, .40, .64, 0, .34), src, (.50, .35, .20, 1)); k_ = M_('MULTIPLY', M_('MULTIPLY', nt.maprange(d1, .25, .72, .66, 1.24), nt.maprange(d2, .08, .42, .78, 1.20)), nt.maprange(d3, .10, .50, .80, 1.20)); src = nt.mix(1., src, nt.add('ShaderNodeCombineColor', {0: k_, 1: k_, 2: k_}).outputs[0], 'MULTIPLY')
    src = nt.mix(nt.maprange(sp, .56, .74, 0, .30), src, (.92, .86, .72, 1)); src = nt.mix(M_('MULTIPLY', ph, .75), src, (.16, .10, .05, 1))
    hgt = M_('SUBTRACT', M_('ADD', M_('ADD', M_('MULTIPLY', boximg(nt, rk['disp'], v2, True), 2.6), M_('MULTIPLY', boximg(nt, rf['disp'], v3, True), 1.2)), M_('ADD', M_('MULTIPLY', d1, .7), M_('MULTIPLY', sp, .12))), M_('MULTIPLY', ph, .8)); bp = nt.add('ShaderNodeBump', {'Height': hgt, 'Strength': .9, 'Distance': .0011})
    if bs.inputs['Normal'].is_linked: sm.node_tree.links.new(bs.inputs['Normal'].links[0].from_socket, bp.inputs['Normal'])
    nt.set(bs, 'Normal', bp.outputs[0]); nt.set(bs, 'Roughness', .38); nt.set(bs, 'Base Color', nt.mix(1., src, nt.add('ShaderNodeCombineColor', {0: lit, 1: lit, 2: lit}).outputs[0], 'MULTIPLY'))
    # the water itself: a skin a third of a millimetre deep that follows every bump, so it lives in the stone's own clear coat; ripples run down it
    ch3 = lambda c: nt.add('ShaderNodeSeparateColor', {0: c}).outputs[2]; wh = M_('ADD', M_('ADD', ch3(rip(.071, .110, .020)), M_('MULTIPLY', ch3(rip(.029, .043, .031)), .42)), M_('MULTIPLY', ch3(rip(.0104, .0151, .040)), .13))
    under = nt.add('ShaderNodeMix', {0: .25, 4: nt.add('ShaderNodeNewGeometry').outputs['Normal'], 5: bp.outputs[0]}, data_type='VECTOR').outputs[1]; wb = nt.add('ShaderNodeBump', {'Height': wh, 'Strength': 1., 'Distance': .0095, 'Normal': under})
    nt.set(bs, 'Roughness', .30); nt.set(bs, 'Coat Weight', 1.); nt.set(bs, 'Coat Roughness', .035); nt.set(bs, 'Coat IOR', 1.33); nt.set(bs, 'Coat Normal', wb.outputs[0]); nt.set(bs, 'Subsurface Weight', 0.)
    b = load_stone('macro', sm); mesh('behind', [(-.3, -.4165, -.4), (.3, -.4165, -.4), (.3, -.4165, .05), (-.3, -.4165, .05)], [(0, 1, 2, 3)], sm); film = Film([b], -.122, .122, -.228, -.102, 980, 506, water_mat(refr=False, rough=.05), 1, smoothpx=3); film.T[:] = -5
    from scipy import ndimage as ndi; g_ = ndi.gaussian_filter; dk_ = np.hypot(*np.mgrid[-21:22, -21:22]) < 21.5; y4 = ndi.grey_opening(np.pad(g_(film.Y, 1.5)[::4, ::4], 24, mode='edge'), footprint=dk_)[24:-24, 24:-24]; full_ = g_(ndi.zoom(y4, (film.nx / y4.shape[0], film.nz / y4.shape[1]), order=1), 10); dip = np.clip(film.Y - full_, 0, None); lvl = full_ + .0030 * np.tanh(dip / .0030); S_ = g_(lvl, 9); film.S = g_(np.minimum(S_, g_(film.Y, 2.) - .0001), 6.) - .00016; film.hit[:] = True             # it fills the pits and most of the cut, and only dips over them
    next(n for n in film.o.data.materials[0].node_tree.nodes if n.type == 'BSDF_GLOSSY').inputs['Color'].default_value = (.78, .80, .84, 1)
    go = calcite_grain(.0024); gx, gz = -.030, -.150
    def Yat(x, z): i = int(np.clip((x - film.x[0]) / (film.x[1] - film.x[0]), 0, film.nx - 1)); j = int(np.clip((z - film.z[0]) / (film.z[1] - film.z[0]), 0, film.nz - 1)); return float(film.S[i, j])
    LOOSE = 5.6
    # its way down, fixed beforehand: carried by a skin of water it never leaves the stone, so it goes down into the cut and climbs out again, at the water's pace along the surface
    from scipy import ndimage as nd_; dg = film.x[1] - film.x[0]; rr_ = max(1, int(round(.0017 / dg))); yy_, xx_ = np.mgrid[-rr_:rr_ + 1, -rr_:rr_ + 1]; YS = nd_.gaussian_filter(nd_.minimum_filter(film.Y, footprint=xx_ ** 2 + yy_ ** 2 <= rr_ ** 2, mode='nearest'), .0009 / dg)
    v_ = np.linspace(0, 6, 1201); zv = gz - .0045 * v_ - .0022 * v_ ** 2; xv = gx + .004 * np.sin(v_ * 3.1) * np.minimum(1, v_) + .0018 * v_; yv = nd_.map_coordinates(YS, [(xv - film.x[0]) / dg, (np.maximum(zv, film.z[2]) - film.z[0]) / (film.z[1] - film.z[0])], order=1, mode='nearest'); yv = nd_.gaussian_filter1d(yv, 5)
    ar_ = np.r_[0, np.cumsum(np.sqrt(np.diff(zv) ** 2 + np.diff(yv) ** 2 + np.diff(xv) ** 2))]; pace = (.0045 * v_ + .0022 * v_ ** 2); pace = pace / pace[1080] * ar_[1080]; way = lambda u: float(np.interp(np.interp(u, v_, pace), ar_, v_)); wsm = nd_.gaussian_filter1d(np.array([way(q) for q in v_]), 90, mode='nearest'); wayc = lambda u: float(np.interp(u, v_, wsm)) if u > 0 else 0.
    film.o.hide_render = True
    def upd(f):
        t = (f - 1) / FPS; caustic(im, t * .8); [setattr(m_.inputs['Location'], 'default_value', (0, (t * k_) % 1., 0)) for m_, k_ in run]
        # the stone's own texture scale differs, so the sheet is slower and finer here
        wob = min(1, max(0, (t - 2.5) / 3)) * .00022 * math.sin(t * 19) if t < LOOSE else 0; u = max(0, t - LOOSE); k_ = way(u); x, y_, z = (float(np.interp(k_, v_, q)) for q in (xv, yv, zv))
        go.location = (x + wob, y_ - .0007, z); go.rotation_euler = (-u * 7, wob * 90 + u * 2, u * 1.3); film_touch = None
    PL, LL, FL = [], [], []
    for k in range(23):
        t = k / 22 * 11; u = wayc(max(0, t - LOOSE)); q = smooth(min(1, t / 5.6)); zl = max(-.207, gz - .0045 * u - .0022 * u * u + .0036 * u) + .004 * (1 - q); x = -.024 - .003 * q + .0015 * u
        PL.append((x - .031 + .016 * q + .002 * u, -.600 + .030 * q, zl + .018 - .010 * q)); LL.append((x, -.45, zl)); FL.append((-.03, -.449, zl))
    camera(PL, LL, [58, 62], ease=lambda t: t, fstop=26., focus=FL, shake=.0015)
    return dict(update=upd, spp=15)
