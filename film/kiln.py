"""The lime kiln: what burns in it and how he works it.  python3 kiln.py sim   -> $WORK/kiln/wood.npz   (logs, branches and embers as solid bodies, moved by his pole)
Everything that lies in the fire is a scanned piece of wood.  The same pieces, built the same way, are simulated here and drawn in shots_c.s15."""
import os, sys, math, numpy as np
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from scipy.interpolate import PchipInterpolator as PCH
WORK = os.environ.get('SPOLIA_WORK', '/tmp/claude-0/s/085673141659/scratchpad'); OUT = f'{WORK}/kiln'; FPS = 24; N = 288; PRE = 72          # the pile settles for three seconds before the shot begins
KY, KQ = 2.70, 1.48 / 1.30; os.makedirs(OUT, exist_ok=True)

# ---------------------------------------------------------------- his work: where the tip of the pole is, and where his leading hand holds it
T_ = [0, .7, 1.5, 2.5, 3.1, 3.75, 4.25, 4.9, 5.9, 6.8, 7.5, 8.9, 9.6, 10.6, 11.4, 12.2]
TIP = np.array([(.42, 2.42, .34), (.56, 2.26, .42), (.58, 2.24, .36), (.10, 3.02, .205), (.08, 3.05, .25), (.02, 3.06, .50), (-.06, 3.30, .60), (.44, 2.42, .60), (.60, 2.22, .46), (.30, 2.56, .42), (-.14, 2.92, .24), (.24, 2.56, .27), (.46, 2.28, .36), (.16, 2.72, .32), (.02, 2.92, .30), (.05, 2.88, .28)])          # rests, draws back, drives in under the log, prises it up, heaves it over, jumps back from the heat, comes again, rakes the embers out, pushes in
HND = np.array([(.94, 1.66, 1.00), (1.06, 1.58, 1.04), (1.08, 1.56, 1.04), (.76, 1.92, .66), (.75, 1.93, .66), (.74, 1.90, .74), (.66, 2.06, .84), (1.04, 1.58, 1.06), (1.10, 1.54, 1.08), (.96, 1.66, 1.02), (.78, 1.86, .92), (.98, 1.64, .98), (1.04, 1.60, 1.02), (.86, 1.78, .94), (.78, 1.86, .92), (.80, 1.84, .93)])
tip_, hnd_ = PCH(T_, TIP), PCH(T_, HND); LEN = 2.45; RAD = .021
def pole(t): a = tip_(np.clip(t, 0, 12.2)); h = hnd_(np.clip(t, 0, 12.2)); d = h - a; l = np.linalg.norm(d); return a, h, d / l, l
def bed_z(x, y): from shots_a import np_fbm; x = np.asarray(x, float); y = np.asarray(y, float); e = (y - KY); return .02 + .15 * np.exp(-((e - .55) / .5) ** 2) + .05 * np_fbm(x * 3, e * 3, 77, 4, .65) - .10 * np.clip(-e * 3, 0, 1.)

# ---------------------------------------------------------------- the wood: pieces cut from four scanned trees, each about its own middle
def pieces():
    """-> list of (mesh data, half size, kind) : thick logs, branches, bark"""
    from lib import real_model; import bpy, bmesh
    def cut(src, ax, a, b, L, thin=1.):
        o = src.copy(); o.data = src.data.copy(); me = o.data; co = np.empty(len(me.vertices) * 3, np.float32); me.vertices.foreach_get('co', co); co = co.reshape(-1, 3); lo, hi = co[:, ax].min(), co[:, ax].max(); bm = bmesh.new(); bm.from_mesh(me); e = np.zeros(3); e[ax] = 1
        for f, s in ((a, -1), (b, 1)):
            if 0 < f < 1:
                p = e * (lo + (hi - lo) * f); g = bmesh.ops.bisect_plane(bm, geom=bm.verts[:] + bm.edges[:] + bm.faces[:], plane_co=p, plane_no=(e * s + np.roll(e, 1) * .22 * s + np.roll(e, 2) * .12), clear_outer=True)['geom_cut']; bmesh.ops.holes_fill(bm, edges=[q for q in g if isinstance(q, bmesh.types.BMEdge)], sides=0)
        bm.to_mesh(me); bm.free(); co = np.empty(len(me.vertices) * 3, np.float32); me.vertices.foreach_get('co', co); co = co.reshape(-1, 3); co -= (co.max(0) + co.min(0)) / 2; k = L / np.ptp(co[:, ax]); s_ = np.full(3, k * thin); s_[ax] = k; co = co * s_
        if ax: co = np.roll(co, -ax, 1)                                  # long axis always x
        me.vertices.foreach_set('co', co.astype(np.float32).ravel()); me.update(); me.shade_smooth(); bpy.data.objects.remove(o); return me
    def loose(src, sizes):
        bm = bmesh.new(); bm.from_mesh(src.data); bm.verts.ensure_lookup_table(); seen = np.zeros(len(bm.verts), bool); G = []
        for v in bm.verts:
            if seen[v.index]: continue
            st = [v]; seen[v.index] = True; g = []
            while st:
                x = st.pop(); g.append(x.index)
                for e in x.link_edges:
                    y = e.other_vert(x)
                    if not seen[y.index]: seen[y.index] = True; st.append(y)
            if len(g) > 400: G.append(np.array(g))
        bm.free(); out = []
        for g, L in zip(sorted(G, key=len)[::-1], sizes):
            o = src.copy(); o.data = src.data.copy(); me = o.data; bm = bmesh.new(); bm.from_mesh(me); bm.verts.ensure_lookup_table(); keep = np.zeros(len(bm.verts), bool); keep[g] = True; bmesh.ops.delete(bm, geom=[bm.verts[i] for i in np.nonzero(~keep)[0]], context='VERTS'); bm.to_mesh(me); bm.free()
            co = np.empty(len(me.vertices) * 3, np.float32); me.vertices.foreach_get('co', co); co = co.reshape(-1, 3); co -= (co.max(0) + co.min(0)) / 2; co *= L / np.ptp(co, axis=0).max(); me.vertices.foreach_set('co', co.ravel()); me.update(); me.shade_smooth(); bpy.data.objects.remove(o); out.append(me)
        return out
    src = {k: real_model('src_' + k, k, res='1k') for k in ('dead_tree_trunk_02', 'dead_quiver_trunk', 'dead_quiver_branch_01', 'dead_quiver_branch_02', 'dry_branches_medium_01', 'bark_debris_01')}
    for o in src.values():                                               # enough faces for what is seen, no more
        if len(o.data.polygons) > 40000: m = o.modifiers.new('d', 'DECIMATE'); m.ratio = 40000 / len(o.data.polygons); me = bpy.data.meshes.new_from_object(o.evaluated_get(bpy.context.evaluated_depsgraph_get())); o.modifiers.clear(); o.data = me
    big = [cut(src['dead_tree_trunk_02'], 0, .02, .52, 1.10, .80), cut(src['dead_tree_trunk_02'], 0, .48, .98, .98, .80), cut(src['dead_quiver_trunk'], 2, .0, .62, .92, .72), cut(src['dead_quiver_trunk'], 2, .3, .97, .84, .9)]
    mid = [cut(src['dead_quiver_branch_01'], 2, 0., 1., .52), cut(src['dead_quiver_branch_02'], 2, 0., 1., .60), cut(src['dead_quiver_trunk'], 2, .5, .9, .40, .5)] + loose(src['dry_branches_medium_01'], (.62, .42, .30))
    sm = loose(src['bark_debris_01'], (.11, .10, .09, .085, .08, .08, .075)) + [cut(src['dead_quiver_trunk'], 2, a, a + .1, .085, .42) for a in (.1, .35, .6, .8)] + [cut(src['dead_tree_trunk_02'], 0, a, a + .06, .10, .40) for a in (.2, .5, .7)]
    for o in src.values(): bpy.data.objects.remove(o)
    return big, mid, sm

def shell():
    """the kiln itself (a scan, CC0), its mouth opened"""
    import bpy, bmesh, assets as A; from lib import real_model
    KM = (0, KY, -.03); ks = 1.48; kl = real_model('kiln', A.objaverse('kiln')); me = kl.data; co = np.empty(len(me.vertices) * 3, np.float32); me.vertices.foreach_get('co', co); co = co.reshape(-1, 3); X_, Y_, Z_ = co.T
    slab = (X_ > 1.82) & (X_ < 2.70) & (Z_ > 5.50) & (Z_ < np.where(X_ > 2.28, 6.27, 6.40)) & (Y_ > 2.92) & (Y_ < 3.7); q_ = np.clip((X_ - 2.98) / .36, 0, 1); Y_ += 1.0 * q_ * q_ * (3 - 2 * q_) * (Y_ < 9)      # the right flank stands back, to leave him room
    co -= np.array([2.24, 3.12, 5.47], np.float32); co *= ks; co += np.array(KM, np.float32); me.vertices.foreach_set('co', co.ravel()); bm = bmesh.new(); bm.from_mesh(me); bm.verts.ensure_lookup_table(); bmesh.ops.delete(bm, geom=[bm.verts[i] for i in np.nonzero(slab)[0]], context='VERTS'); bm.to_mesh(me); bm.free(); me.update(); me.shade_smooth(); return kl

def ground(kl, x, y):
    """what lies under each place: the hearth, or the trodden earth before the mouth, whichever is higher"""
    from mathutils.bvhtree import BVHTree; me = kl.data; V = np.empty(len(me.vertices) * 3, np.float32); me.vertices.foreach_get('co', V); T = BVHTree.FromPolygons(V.reshape(-1, 3).tolist(), [tuple(p.vertices) for p in me.polygons]); out = bed_z(x, y)
    for i, (a, b) in enumerate(zip(x, y)):
        h = T.ray_cast((float(a), float(b), .62), (0, 0, -1))[0]
        if h is not None: out[i] = max(out[i], h.z)
    return out

EMB = 330; FO = os.environ.get('FIRE_OUT', OUT)
def layout(nb, nm, ns, seed=11):
    """where everything is dropped from, before the shot: (kind, which, size, place, turn)"""
    r = np.random.default_rng(seed); q = []
    for w, p, a in ((2, (-.36, 3.16, .30), 1.50), (3, (.42, 3.16, .30), 1.64), (0, (-.02, 3.00, .50), .06), (1, (.02, 3.38, .55), -.22), (2, (-.25, 3.40, .78), .55), (3, (.30, 3.26, .95), -.5), (2, (-.62, 3.10, .60), 1.1), (3, (.66, 3.14, .62), 2.0), (1, (.0, 3.55, .80), .1)): q.append((0, w, 1., p, (r.uniform(0, 6), 0, a)))
    for i in range(20): q.append((1, i % nm, r.uniform(.8, 1.25), (r.uniform(-.80, .80), r.uniform(2.85, 3.55), .75 + .06 * i), tuple(r.uniform(0, 6.28, 3))))
    for i in range(EMB): u = r.random(); q.append((2, int(r.integers(ns)), r.uniform(.55, 1.5), (r.uniform(-.82, .82), 2.56 + .95 * u ** .8, .26 + .0022 * i % .5), tuple(r.uniform(0, 6.28, 3))))
    return q

def simulate(stage):
    """stage 1: the logs and branches with a few embers, against the pole.  stage 2: all the embers, stirred by logs and pole that move exactly so (an ember weighs a few grams: it does not stop a log)"""
    import bpy, time; from mathutils import Vector, Euler; from lib import mesh, real_model; import assets as A; t0 = time.time(); global EMB; EMB = 30 if stage == 1 else 330; XA = None if stage == 1 else np.load(f'{OUT}/logs.npy')
    sc = bpy.context.scene; sc.render.fps = FPS; sc.frame_start = 1; sc.frame_end = PRE + N + 1; big, mid, sm = P = pieces(); print([len(x) for x in P], round(time.time() - t0), 's', flush=True)
    bpy.ops.rigidbody.world_add(); w = sc.rigidbody_world; w.substeps_per_frame = int(os.environ.get('SUB', 12)); w.solver_iterations = 20; w.point_cache.frame_start = 1; w.point_cache.frame_end = sc.frame_end; co = bpy.data.collections.new('rb'); w.collection = co
    def body(o, active, shape, mass=1., fr=.8, kin=False, margin=.002):
        co.objects.link(o); b = o.rigid_body; b.type = 'ACTIVE' if active or kin else 'PASSIVE'; b.kinematic = kin; b.collision_shape = shape; b.friction = fr; b.restitution = .05; b.use_margin = True; b.collision_margin = margin
        if active: b.mass = mass; b.linear_damping = .12; b.angular_damping = .25
    gx, gy = np.meshgrid(np.linspace(-1.6, 1.6, 90), np.linspace(1.9, 4.4, 70), indexing='ij'); z = bed_z(gx, gy) + .9 * np.clip(np.abs(gx) - .95, 0, 1) * 2.2 * (gy > KY + .35) + np.clip(gy - 3.75, 0, 1) * 2.2; I = np.arange(90 * 70).reshape(90, 70); F = np.stack([I[:-1, :-1], I[1:, :-1], I[1:, 1:], I[:-1, 1:]], -1).reshape(-1, 4)
    g = mesh('hearth', np.stack([gx, gy, z], -1).reshape(-1, 3).tolist(), F.tolist()); body(g, False, 'MESH', fr=.9); kl = shell(); body(kl, False, 'MESH', fr=.9)
    import bmesh; ms = []; obs = []
    u_ = np.random.default_rng(1).normal(0, 1, (64, 3)); u_ /= np.linalg.norm(u_, axis=1, keepdims=True)
    def hull(me, k):
        c_ = np.empty(len(me.vertices) * 3, np.float32); me.vertices.foreach_get('co', c_); c_ = c_.reshape(-1, 3); c_ = c_[np.unique((c_ @ u_[:k].T).argmax(0))]; bm = bmesh.new(); [bm.verts.new(q) for q in c_.tolist()]; r = bmesh.ops.convex_hull(bm, input=bm.verts[:]); v = bm.calc_volume(); h = bpy.data.meshes.new('h'); bm.to_mesh(h); bm.free(); return h, abs(v)
    H = [[hull(m, (64, 40, 18)[k]) for m in x] for k, x in enumerate(P)]; lay = layout(*[len(x) for x in P])
    for k, i, s, p, e in lay:
        h, v = H[k][i]; o = bpy.data.objects.new('p', h); sc.collection.objects.link(o); o.location = p; o.rotation_mode = 'QUATERNION'; o.rotation_quaternion = Euler(e).to_quaternion(); o.scale = (s,) * 3; lead = XA is not None and k < 2; o['lead'] = lead
        if lead:
            j_ = len(obs); q_ = XA[:, j_, 3:].copy()
            for f_ in range(1, len(q_)): q_[f_] *= 1 if (q_[f_] * q_[f_ - 1]).sum() >= 0 else -1
            for f_ in range(len(q_)): o.location = XA[f_, j_, :3]; o.rotation_quaternion = q_[f_]; o.keyframe_insert('location', frame=f_ + 1); o.keyframe_insert('rotation_quaternion', frame=f_ + 1)
        body(o, not lead, 'CONVEX_HULL', kin=lead, mass=max(.01, v * s ** 3 * (420 if k < 2 else 300)), fr=(1.1, .75, .9)[k]); obs.append(o)
    import math as m_; n_ = 10; c = [(RAD * m_.cos(6.2832 * i / n_) * k, RAD * m_.sin(6.2832 * i / n_) * k, zz) for zz, k in ((0, .6), (.06, 1.), (LEN, 1.)) for i in range(n_)]; pm = bpy.data.meshes.new('pole'); bm = bmesh.new(); [bm.verts.new(q) for q in c]; bmesh.ops.convex_hull(bm, input=bm.verts[:]); bm.to_mesh(pm); bm.free(); pk = bpy.data.objects.new('pole', pm); sc.collection.objects.link(pk); pk.rotation_mode = 'QUATERNION'
    for f in range(1, sc.frame_end + 1):
        t = max(0, (f - 1 - PRE) / FPS); a, h, d, l = pole(t); a = a + d * (1.2 * max(0, 1 - f / (PRE - 8)) if f < PRE - 8 else 0.); pk.location = a; pk.rotation_quaternion = Vector(d).to_track_quat('Z', 'Y'); pk.keyframe_insert('location', frame=f); pk.keyframe_insert('rotation_quaternion', frame=f)
    body(pk, False, 'CONVEX_HULL', fr=.6, kin=True); X = np.zeros((sc.frame_end, len(obs), 7), np.float32); print('bodies', len(obs), round(time.time() - t0), 's', flush=True)
    for f in range(1, sc.frame_end + 1):
        sc.frame_set(f); dg = bpy.context.evaluated_depsgraph_get()
        for j, o in enumerate(obs): M = o.evaluated_get(dg).matrix_world; q = M.to_quaternion(); X[f - 1, j] = (*M.translation, *q)
        if f % 48 == 0: print(f, round(time.time() - t0), 's', flush=True)
    if stage == 1: np.save(f'{OUT}/logs.npy', X)
    X = X[PRE:]; V = np.linalg.norm(np.diff(X[:, :, :3], axis=0), axis=2) * FPS; kd = np.array([q[0] for q in lay]); np.savez_compressed(f'{OUT}/wood.npz', X=X, kind=kd, which=np.array([q[1] for q in lay]), size=np.array([q[2] for q in lay], np.float32))
    print('saved', X.shape, 'moved over 5 cm: logs', int((np.ptp(X[:, kd == 0, :3], axis=0).max(1) > .05).sum()), 'branches', int((np.ptp(X[:, kd == 1, :3], axis=0).max(1) > .05).sum()), 'embers', int((np.ptp(X[:, kd == 2, :3], axis=0).max(1) > .05).sum()), 'fell through', int((X[-1, :, 2] < -.3).sum())); print('stir by half second', (V.sum(1)[:288].reshape(24, 12).mean(1)).round(1).tolist())

# ---------------------------------------------------------------- the fire, fed by that wood wherever it lies at the moment
YB = 4.35; SIZE = (2.4, 2.4, 2.24)                                       # the grid: from the back of the chamber to half a metre in front of the mouth; its y runs towards us
def quat_rot(q, v): u = q[..., 1:]; w = q[..., :1]; a = np.cross(u, v); return v + 2 * (w * a + np.cross(u, a))
def load():
    z = np.load(f'{OUT}/wood.npz'); X = z['X']; X[:, X[0, :, 2] > .95, 2] = -40; return X, z['kind'], z['which'], z['size']          # what landed on the roof of the kiln while the pile was dropped is taken away

def fire(dx=.016, sub=2, warm=60, frames_=N + 1, a0=0):
    import flames as FL, cv2, time; t0 = time.time(); X, kind, which, size = load(); r = np.random.default_rng(4); P = pieces(); pt, ow = [], []
    for j in range(len(kind)):
        me = P[kind[j]][which[j]]; co = np.empty(len(me.vertices) * 3, np.float32); me.vertices.foreach_get('co', co); co = co.reshape(-1, 3); n = (34, 13, 1)[kind[j]]; pt.append(co[r.integers(0, len(co), n)] * size[j]); ow.append(np.full(n, j))
    pt, ow = np.concatenate(pt), np.concatenate(ow); n = len(pt); k = kind[ow]; R = np.where(k == 0, r.uniform(.024, .060, n), np.where(k == 1, r.uniform(.020, .045, n), r.uniform(.016, .030, n))); ph = r.uniform(0, 6.28, (n, 3)); w = r.uniform(.6, 7, (n, 3)); base = np.where(k == 0, r.uniform(-.7, .75, n), np.where(k == 1, r.uniform(-.7, .7, n), r.uniform(-1.3, .35, n)))
    F = FL.Fire((-SIZE[0] / 2, 0, 0), SIZE, dx, 2, lift=float(os.environ.get('LIFT', 32)), rate=float(os.environ.get('RATE', 1.40)), whirl=float(os.environ.get('WHIRL', 22)), small=.13); GUST = float(os.environ.get('GUST', .4)); WOOD = float(os.environ.get('WOOD', 1.12)); gx, gy, gz = np.meshgrid(*[F.lo[a] + (np.arange(F.N[a]) + .5) * dx for a in range(3)], indexing='ij'); wy = YB - gy; az = 1.36 - .30 * np.clip(np.abs(gx) / .9, 0, 1) ** 3          # the front of the kiln with its mouth, and the round chamber behind it
    F.solid = (((wy > 2.66) & (wy < 3.0) & ((gz > az) | (np.abs(gx) > .92))) | ((wy >= 3.0) & (np.hypot(gx, (wy - 3.1)) > 1.16))).astype(np.float32); SP = np.zeros((0, 9), np.float32); V = np.zeros_like(X[:, :, :3]); V[1:] = np.diff(X[:, :, :3], axis=0) * FPS; lt = []; dt = 1 / FPS / sub
    cw, ch = 220, 190; cx = (np.arange(cw) + .5) / cw * 2.2 - 1.1; cz = (ch - np.arange(ch) - .5) / ch * 1.9; eye = np.array([0, YB + 2.0, .95]); D = np.stack(np.broadcast_arrays(cx[None, :], np.float64(YB - 3.05) - eye[1], cz[:, None] - eye[2]), -1).astype(float); big = np.full((ch, cw), 9.); C0 = np.zeros((ch, cw, 3), np.float32); T0 = np.zeros((ch, cw), np.float32)
    for f in range(-warm, frames_):
        g = max(f, 0); Q = X[g, ow]; W_ = quat_rot(Q[:, 3:], pt) + Q[:, :3]; L = np.stack([W_[:, 0], YB - W_[:, 1], W_[:, 2]], 1); v = np.linalg.norm(V[g, ow], axis=1) if f > 0 else np.zeros(n); inn = np.exp(-(np.abs(W_[:, 0]) / .80) ** 6) * np.clip((W_[:, 1] - 2.50) / .22, 0, 1) * np.clip((3.95 - W_[:, 1]) / .3, 0, 1) * (W_[:, 2] > -.1)
        for q in range(sub):
            t = f / FPS + q * dt; A = np.clip((base + .40 * np.sin(ph[:, 0] + w[:, 0] * t) + .35 * np.sin(ph[:, 1] + w[:, 1] * t) + .25 * np.sin(ph[:, 2] + 2 * w[:, 2] * t) + .30 + 1.1 * np.minimum(v, 1.2)) * inn, 0, 1.15); m = A > .02; F.U += GUST * dt / dx * (2.6 * math.sin(t * 1.9 + 1) * math.sin(t * .83) + 1.6 * math.sin(t * 4.7)) * np.clip(gz / .8, 0, 1).astype(np.float32); F.V += GUST * dt / dx * (1.2 + 1.5 * math.sin(t * 2.6)) * np.clip(gz - .5, 0, 1).astype(np.float32); F.step(dt, L[m], WOOD * R[m] * (1 + .5 * np.minimum(v[m], 1)), A[m])
            if f >= -24:                                                 # sparks: thrown off where wood strikes wood, a few at all times, carried by the same air as the flames
                av = np.linalg.norm(V[g] - V[max(g - 1, 0)], axis=1) if f > 0 else np.zeros(len(kind)); sp = np.linalg.norm(V[g], axis=1); ok = (X[g, :, 2] > -.1) & (X[g, :, 1] > 2.2); lam = ok * np.where(kind == 0, 26., np.where(kind == 1, 9., 2.2)) * np.minimum(np.maximum(av - .12, 0) * 1.1 + np.maximum(sp - .12, 0) * .35, 3.) / sub + ok * np.where(kind == 2, .006, .05); c = np.minimum(r.poisson(lam), 60); j = np.repeat(np.arange(len(kind)), c); m_ = len(j)
                if m_: b = X[g, j, :3] + r.normal(0, 1, (m_, 3)) * np.where(kind[j] == 0, .16, .05)[:, None]; u = V[g, j] * .5 + r.normal(0, .55, (m_, 3)) + np.stack([0 * b[:, 0], -np.abs(r.normal(0, .5, m_)), np.abs(r.normal(.5, .7, m_))], 1); life = r.uniform(.35, 2.4, m_) ** 1.1; SP = np.r_[SP, np.c_[b, u, life, life, r.uniform(.5, 1.5, m_)].astype(np.float32)]
                if len(SP):
                    i3 = ((np.stack([SP[:, 0], YB - SP[:, 1], SP[:, 2]], 1) - F.lo) / dx).astype(int); in_ = ((i3 >= 0) & (i3 < np.array(F.N))).all(1); i3 = np.clip(i3, 0, np.array(F.N) - 1); a_ = np.stack([F.U[tuple(i3.T)], -F.V[tuple(i3.T)], F.W[tuple(i3.T)]], 1) * dx; a_[~in_] = (.12, -.05, .9); h_ = 1 - np.exp(-5.5 * dt); SP[:, 3:6] += (a_ + r.normal(0, .9, (len(SP), 3)) - SP[:, 3:6]) * h_ + np.array([0, 0, -1.6]) * dt; SP[:, :3] += SP[:, 3:6] * dt; z_ = bed_z(SP[:, 0], SP[:, 1]); lo_ = SP[:, 2] < z_; SP[lo_, 2] = z_[lo_]; SP[lo_, 3:6] *= .3; SP[:, 6] -= dt; SP = SP[SP[:, 6] > 0]
        if f >= 0:
            np.savez_compressed(f'{FO}/fire_{f:04d}.npz', H=np.round(np.clip(F.H, 0, 1) * 255).astype(np.uint8), S=SP); FL.march_fire(F.H, eye, D, big, F.lo, dx / 2, 9., 1.0, .012, np.full((ch, cw), .5), C0, T0); cv2.imwrite(f'{FO}/card_{f:04d}.hdr', C0[:, :, ::-1]); y = C0.mean(2); lt.append((y.mean(), (y.sum(0) * cx).sum() / max(y.sum(), 1e-6), (y.sum(1) * cz).sum() / max(y.sum(), 1e-6)))
        if f % 24 == 0: print(f, 'flame', round(float((F.H > .1).sum() * (dx / 2) ** 3 * 1000), 1), 'litres', 'sparks', len(SP), 'speed', round(float(np.abs(F.W).max() * dx), 1), round(time.time() - t0), 's', flush=True)
    np.save(f'{FO}/light.npy', np.array(lt))
if __name__ == '__main__':
    if sys.argv[1][:3] == 'sim': simulate(int(sys.argv[1][3:]))
    else: fire(float(sys.argv[2]) if len(sys.argv) > 2 else .016, warm=int(os.environ.get('WARM', 60)), frames_=int(os.environ.get('FR', N + 1)))
