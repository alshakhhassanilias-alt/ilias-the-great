"""The Flavian Amphitheatre, block by block. Units: metres. Outer ellipse 188 x 156 m, 80 bays, 3 arcaded orders + attic."""
from lib import *
A_, B_, NB = 94., 78., 80
TIERS = [(0., 10.5), (10.5, 11.8), (22.3, 11.6), (33.9, 14.0)]         # base, height

def _tables():
    s = np.linspace(0, 2 * np.pi, 20001); p = np.stack([A_ * np.cos(s), B_ * np.sin(s)], 1); d = np.r_[0, np.cumsum(np.linalg.norm(np.diff(p, axis=0), axis=1))]
    c = (np.arange(NB) + .5) / NB * d[-1]; e = np.arange(NB + 1) / NB * d[-1]; return np.interp(c, d, s), np.interp(e, d, s), d[-1]
TH, TE, PER = _tables(); BW = PER / NB          # bay width ~6.8

def bay_frame(i, inset=0.):
    t = TH[i % NB]; p = np.array([A_ * math.cos(t), B_ * math.sin(t), 0]); T = np.array([-A_ * math.sin(t), B_ * math.cos(t), 0]); T /= np.linalg.norm(T); N = np.array([T[1], -T[0], 0])
    return p - N * inset, T, N

# chamfered unit box: 24 verts / 26 faces, half-extents h, chamfer c
def _cbox():
    vs = []; idx = {}
    for sx in (-1, 1):
        for sy in (-1, 1):
            for sz in (-1, 1):
                for ax in range(3): idx[(sx, sy, sz, ax)] = len(vs); vs.append((sx, sy, sz, ax))
    f = []
    for ax in range(3):
        u, v = [(1, 2), (2, 0), (0, 1)][ax]
        for s in (-1, 1):
            q = []
            for a, b in ((-1, -1), (1, -1), (1, 1), (-1, 1)):
                k = [0, 0, 0]; k[ax] = s; k[u] = a; k[v] = b; q.append(idx[(*k, ax)])
            f.append(q if s > 0 else q[::-1])
    for ax in range(3):          # edges
        u, v = [(1, 2), (2, 0), (0, 1)][ax]
        for a in (-1, 1):
            for b in (-1, 1):
                k0 = [0, 0, 0]; k0[ax] = -1; k0[u] = a; k0[v] = b; k1 = list(k0); k1[ax] = 1
                q = [idx[(*k0, u)], idx[(*k1, u)], idx[(*k1, v)], idx[(*k0, v)]]; f.append(q if a * b < 0 else q[::-1])
    for sx in (-1, 1):
        for sy in (-1, 1):
            for sz in (-1, 1): t = [idx[(sx, sy, sz, a)] for a in range(3)]; t = t if sx * sy * sz > 0 else t[::-1]; f.append([t[0], t[1], t[2], t[2]])
    S = np.array([v[:3] for v in vs], float); AX = np.array([v[3] for v in vs]); M = np.ones((24, 3)); M[np.arange(24), AX] = 0
    return S, M, np.array(f)
CS, CM, CF = _cbox()

class Blocks:
    """a pile of individual stones in one mesh, each with its own tone and birth time"""
    def __init__(s): s.V = []; s.F = []; s.n = 0; s.id = []; s.c = []; s.k = 0; s.quads = []
    def box(s, cen, half, ch=.035, frame=None):
        v = CS * np.asarray(half) - CS * CM * min(ch, min(half) * .4) + np.asarray(cen); s._add(v, CF)
    def hexa(s, v8, shrink=.012):
        v = np.asarray(v8, float); c = v.mean(0); d = v - c; v = c + d * (1 - shrink / np.maximum(np.linalg.norm(d, axis=1, keepdims=True), .05))
        s._add(v, np.array([[0, 3, 2, 1], [4, 5, 6, 7], [0, 1, 5, 4], [1, 2, 6, 5], [2, 3, 7, 6], [3, 0, 4, 7]]))
    def _add(s, v, f): s.V.append(v); s.F.append(f + s.n); s.n += len(v); s.id.append(np.full(len(v), s.k)); s.c.append(v.mean(0)); s.k += 1
    def arrays(s): return np.concatenate(s.V), np.concatenate(s.F), np.concatenate(s.id), np.array(s.c)

def bay(t, detail=1., rng=None, ragged=False):
    """one bay of tier t in local coords: x along the wall, y outward (+), z up from tier base"""
    b = Blocks(); H = TIERS[t][1]; w = BW / 2; D = 1.35                       # wall half-depth
    r = 2.12; spring = H * .40 if t else H * .42; ent = H - 1.95
    if t < 3:
        n = int(round(spring / .62)); h = spring / n; px = (w - r) / 2 + 0.; pc = r + px
        for k in range(n):
            for sg in (-1, 1):
                off = .22 if k % 2 else -.22
                b.box((sg * pc, 0, (k + .5) * h), (px, D, h / 2))
        b.box((-(r + px), .05, spring + .13), (px + .10, D + .10, .13)); b.box((r + px, .05, spring + .13), (px + .10, D + .10, .13))    # impost
        z0 = spring + .26; nv = 15; R2 = r + .95
        for k in range(nv):
            a0, a1 = math.pi * k / nv, math.pi * (k + 1) / nv
            q = lambda a, R, y: (R * math.cos(a), y, z0 + R * math.sin(a))
            b.hexa([q(a0, r, D), q(a1, r, D), q(a1, R2, D), q(a0, R2, D), q(a0, r, -D), q(a1, r, -D), q(a1, R2, -D), q(a0, R2, -D)][::1])
        z = z0; hh = .62
        while z < ent - .05:                                                  # spandrel courses
            h1 = min(hh, ent - z); zm = z + h1 / 2; 
            zz = max(0, z - z0); zt = z + h1 - z0; xi = max(math.sqrt(max(0, R2 ** 2 - zt ** 2)), (math.sqrt(max(0, r ** 2 - zz ** 2)) + .12) if zz < r else 0)
            for sg in (-1, 1):
                L = w - xi
                if L > .06:
                    m = 2 if L > 1.9 else 1
                    for q_ in range(m): b.box((sg * (xi + L * (q_ + .5) / m), -.02, zm), (L / m / 2, D - .02, h1 / 2))
            z += h1
    else:
        n = int(H / .68); h = (H - 1.6) / n; ent = H - 1.6
        for k in range(n):
            zc = (k + .5) * h
            for q_ in range(3):
                x = -w + (q_ + .5 + (.25 if k % 2 else 0)) * 2 * w / 3
                win = abs(zc - H * .42) < .85; x0, x1 = x - w / 3, x + w / 3
                if win and abs(x) < .9: continue
                if ragged: pass                                                                     # the attic as the earthquake was simulated on it (see collapse.build)
                elif win: x0, x1 = (x0, -.95) if x < 0 else (.95, x1)                                # the stones beside a window all end on its edge
                elif abs(zc - h - H * .42) < .85: x0, x1 = ((-w, -1.4), (-1.4, 1.4), (1.4, w))[q_]      # and one long stone carries the wall over it
                b.box(((x0 + x1) / 2, 0, zc), ((x1 - x0) / 2, .95, h / 2))
        for k in range(3): b.box((-w * .62 + k * w * .62, 1.05, H * .74), (.16, .35, .28))
    # entablature: architrave, frieze, cornice
    for j, (dz, hz, dy) in enumerate(((.0, .62, .10), (.62, .55, .04), (1.17, .30, .30), (1.47, .48 if t < 3 else .15, .62))):
        m = 2
        for q_ in range(m): b.box((-w + (q_ + .5) * 2 * w / m, dy / 2, ent + dz + hz / 2), (w / m, (D if t < 3 else .95) + dy / 2, hz / 2), .03)
    # engaged half-column on the bay's left edge (its right neighbour supplies the other)
    if t < 3:
        cr = .62; nd = 7; z0 = .55; hc = (ent - 1.0) / nd
        b.box((-w, D + .32, .27), (.82, .50, .27))
        for k in range(nd):
            n_ = 14; rr = cr * (1 - .10 * (k / nd) ** 1.5); r2 = cr * (1 - .10 * ((k + 1) / nd) ** 1.5); z = z0 + k * hc; vs = []
            for zz, R in ((z + .012, rr), (z + hc - .012, r2)):
                for i in range(n_ + 1): a = math.pi * i / n_; vs.append((-w + R * math.cos(a), D - .05 + R * 1.05 * math.sin(a), zz))
            m = n_ + 1; f = [[i + 1, i, i + m, i + m + 1] for i in range(n_)]; f = [q[::-1] for q in f]; b._add(np.array(vs), np.array(f))
        zc = z0 + nd * hc; b.box((-w, D + .28, zc + .12), (.72, .46, .12)); b.box((-w, D + .32, zc + .33), (.84, .56, .09))
        b.box((-w, D + .18, ent + 1.0), (.78, .50, .98), .03)                 # entablature breaks forward
    else: b.box((-w, 1.02, (ent) / 2), (.48, .22, ent / 2))
    return b.arrays()

def place(V, i, z, inset=0., squash=None):
    P, T, N = bay_frame(i, inset); return P + V[:, :1] * T * (squash or 1.) + V[:, 1:2] * N + np.array([0, 0, 1.]) * (V[:, 2:3] + z)

def set_mesh(o, V, F, attrs=None, smooth=False):
    me = o.data; mats = list(me.materials); me.clear_geometry(); F = np.asarray(F, np.int32)
    # quads whose last two indices repeat are triangles
    tri = F[:, 2] == F[:, 3]; loops = np.concatenate([F[~tri].ravel(), F[tri][:, :3].ravel()]); n4, n3 = (~tri).sum(), tri.sum()
    me.vertices.add(len(V)); me.vertices.foreach_set('co', V.astype(np.float32).ravel()); me.loops.add(len(loops)); me.loops.foreach_set('vertex_index', loops.astype(np.int32))
    me.polygons.add(n4 + n3); me.polygons.foreach_set('loop_start', np.concatenate([np.arange(n4) * 4, n4 * 4 + np.arange(n3) * 3]).astype(np.int32))
    for k, v in (attrs or {}).items(): a = me.attributes.get(k) or me.attributes.new(k, 'FLOAT', 'POINT'); a.data.foreach_set('value', v.astype(np.float32))
    me.update(calc_edges=True)
    if smooth: me.shade_smooth()
    else: me.set_sharp_from_angle(angle=math.radians(28))          # faces made this way start out smooth, which turned every cut stone into a pillow: keep the corners, only the column shafts stay round

def ring(bays, tiers=(0, 1, 2, 3), seed=1, keep=None, ragged=False):
    """-> V, F, block id per vertex, block centres, tone per vertex. keep(i, t, centres)->bool mask of blocks"""
    rng = np.random.default_rng(seed); VV = []; FF = []; II = []; CC = []; n = k = 0; cache = {t: bay(t, ragged=ragged) for t in tiers}
    for i in bays:
        for t in tiers:
            V, F, I, C = cache[t]; P = place(V, i, TIERS[t][0]); Cw = place(C, i, TIERS[t][0])
            if keep is not None:
                m = keep(i, t, C, Cw); vm = m[I]; 
                if not vm.any(): continue
                re = np.cumsum(vm) - 1; F = re[F[vm[F].all(1)]]; P = P[vm]; I2 = (np.cumsum(m) - 1)[I[vm]]; Cw = Cw[m]
            else: I2 = I
            VV.append(P); FF.append(F + n); II.append(I2 + k); CC.append(Cw); n += len(P); k += len(Cw)
    V, F, I, C = np.concatenate(VV), np.concatenate(FF), np.concatenate(II), np.concatenate(CC); return V, F, I, C, rng.random(len(C))[I]

def inner_ring(bays, tiers=(0, 1, 2), d=7.4, deep=5.6, seed=7, keep=None):
    """what stands behind the outer ring: a corridor under a barrel vault, a second row of arches, and walls that run back into the dark. same output as ring(). keep(i, t, centres, part)->bool mask; part 0 arches, 1 vault, 2 walls"""
    rng = np.random.default_rng(seed); VV = []; FF = []; II = []; CC = []; n = k = 0; D = 1.35; w = BW / 2; cache = {}
    for t in tiers:
        V, F, I, C = bay(t); m = C[:, 1] < 1.; vm = m[I]; re = np.cumsum(vm) - 1; ar = [(V[vm] - [0, d, 0], re[F[vm[F].all(1)]], (np.cumsum(m) - 1)[I[vm]], C[m] - [0, d, 0])]          # plain arches, no half-columns
        b = Blocks(); H = TIERS[t][1]; y0, y1 = -D, -(d - D); R = (y0 - y1) / 2; yc = (y0 + y1) / 2; zs = H - .55 - R * .86; nv = 11
        for j in range(3):                                                    # the vault, in staggered rings of stones
            x0, x1 = -w + j * 2 * w / 3, -w + (j + 1) * 2 * w / 3
            for q_ in range(nv):
                a0, a1 = [math.pi * (q_ + e) / nv for e in (0, 1)]; p = lambda x, a, r: (x, yc + (R + r) * math.cos(a), zs + (R * .86 + r) * math.sin(a))
                b.hexa([p(x0, a0, 0), p(x1, a0, 0), p(x1, a1, 0), p(x0, a1, 0), p(x0, a0, .5), p(x1, a0, .5), p(x1, a1, .5), p(x0, a1, .5)])
        nc = int(round((H - .3) / 1.15)); h = (H - .3) / nc
        for c in range(nc):                                                   # radial walls behind the piers
            L = deep / 3; o = L * .5 * (c % 2)
            for q_ in range(3): b.box((-w, -(d + D) - (q_ + .5) * L - o, (c + .5) * h), (.62, L / 2, h / 2))
        ar.append(b.arrays()); cache[t] = ar
    for i in bays:
        P, T, N = bay_frame(i); th = TH[i % NB]; kap = A_ * B_ / ((A_ * math.sin(th)) ** 2 + (B_ * math.cos(th)) ** 2) ** 1.5
        f = lambda q, z: P + q[:, :1] * (1 + q[:, 1:2] * kap) * T + q[:, 1:2] * N + np.array([0, 0, 1.]) * (q[:, 2:3] + z)          # the ring is shorter further in
        for t in tiers:
            for part, (V, F, I, C) in enumerate(cache[t]):
                P_, Cw = f(V, TIERS[t][0]), f(C, TIERS[t][0])
                if part: pt = np.where(np.arange(len(C)) < 3 * nv, 1, 2)
                else: pt = np.zeros(len(C), int)
                if keep is not None:
                    m = keep(i, t, Cw, pt); vm = m[I]
                    if not vm.any(): continue
                    re = np.cumsum(vm) - 1; F = re[F[vm[F].all(1)]]; P_ = P_[vm]; I = (np.cumsum(m) - 1)[I[vm]]; Cw = Cw[m]
                VV.append(P_); FF.append(F + n); II.append(I + k); CC.append(Cw); n += len(P_); k += len(Cw)
    V, F, I, C = np.concatenate(VV), np.concatenate(FF), np.concatenate(II), np.concatenate(CC); return V, F, I, C, rng.random(len(C))[I]

def top_floor(bays, z=TIERS[3][0], y0=-1., y1=-14.6, seed=17):
    """the paving of the top gallery: it roofs the arches below, so no sun falls in behind them. same output as ring()"""
    rng = np.random.default_rng(seed); b = Blocks(); w = BW / 2; m = 6; L = (y0 - y1) / m
    for q_ in range(m):
        for j in range(2): b.box((-w + (j + .5) * w, y0 - (q_ + .5) * L, .25), (w / 2, L / 2, .25))
    V, F, I, C = b.arrays(); VV = []; FF = []; II = []; CC = []
    for e, i in enumerate(bays):
        P, T, N = bay_frame(i); th = TH[i % NB]; kap = A_ * B_ / ((A_ * math.sin(th)) ** 2 + (B_ * math.cos(th)) ** 2) ** 1.5
        f = lambda q: P + q[:, :1] * (1 + q[:, 1:2] * kap) * T + q[:, 1:2] * N + np.array([0, 0, 1.]) * (q[:, 2:3] + z)
        VV.append(f(V)); FF.append(F + e * len(V)); II.append(I + e * len(C)); CC.append(f(C))
    C = np.concatenate(CC); I = np.concatenate(II); return np.concatenate(VV), np.concatenate(FF), I, C, rng.random(len(C))[I]

def inner_mass(h=30., depth=(3.2, 46.), mat=None, n=160, top=None, arc=None, back=3.6):
    """everything behind the outer ring: the corridor back wall with its openings, as a dark, believable mass"""
    vs = []; fs = []; prof = [(back, 0), (back, h), (back + 4.4, h + 1.5), (44, 4), (47, 4), (47, 0)]
    s0, s1 = arc or (0, 2 * np.pi)
    for i in range(n + 1):
        t = s0 + (s1 - s0) * i / n; N = np.array([math.cos(t) / A_, math.sin(t) / B_]); N /= np.linalg.norm(N)
        for d, z in prof: vs.append((A_ * math.cos(t) - N[0] * d, B_ * math.sin(t) - N[1] * d, z if not top else min(z, top(t))))
    k = len(prof)
    for i in range(n):
        for j in range(k - 1): a = i * k + j; fs.append((a, a + 1, a + k + 1, a + k))
    return mesh('mass', vs, fs, mat)
