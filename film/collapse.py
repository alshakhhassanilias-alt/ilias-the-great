"""The earthquake of 1349, simulated.  python3 collapse.py [seconds]  ->  $WORK/quake/sim.npz
The outer wall is cut along crack lines into a few huge sheets, each made of rubble-sized chunks, each made of its building blocks, each
block of sharp shards.  Everything starts whole.  A piece comes apart only where something hits it hard enough, and what is left of it keeps moving as one."""
import os, sys, time, math, numpy as np, numba as nb
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
WORK = os.environ.get('SPOLIA_WORK', '/tmp/claude-0/s/085673141659/scratchpad'); OUT = os.environ.get('QUAKE_OUT', f'{WORK}/quake'); TIP = float(os.environ.get('QUAKE_TIP', 1.8))
BAYS = list(range(63, 74)); MID = 68; FPS = 24; HZ = 288; T_HIT, T_FOOT = 1.5, 2.55; DUR = 9.4
os.makedirs(OUT, exist_ok=True)

def noise(p, seed=0):          # smooth value noise, any dimension 2..3, about -1..1
    p = np.asarray(p, float); i = np.floor(p).astype(np.int64); u = p - i; u = u * u * (3 - 2 * u); d = p.shape[1]; o = 0
    for c in range(2 ** d):
        b = np.array([(c >> k) & 1 for k in range(d)]); h = ((i + b) * np.array([73856093, 19349663, 83492791][:d])).sum(1) + seed * 2654435761; h = (h ^ (h >> 13)) * 1274126177 & 0x7fffffff; h = (h ^ (h >> 16)) & 0xffff
        o = o + (h / 32767.5 - 1) * np.prod(np.where(b, u, 1 - u), 1)
    return o

def shards(h, n, rng):
    """a block of half-size h broken into n sharp convex pieces: list of vertex arrays (Voronoi cells, clipped by the block)"""
    from scipy.spatial import HalfspaceIntersection, ConvexHull
    if n < 2: s = np.array([[a, b, c] for a in (-1, 1) for b in (-1, 1) for c in (-1, 1)]) * h; return [s]
    P = rng.uniform(-1, 1, (n, 3)) * h * .85; box = np.array([[1, 0, 0, -h[0]], [-1, 0, 0, -h[0]], [0, 1, 0, -h[1]], [0, -1, 0, -h[1]], [0, 0, 1, -h[2]], [0, 0, -1, -h[2]]]); out = []
    for k in range(n):
        d = np.delete(P, k, 0) - P[k]; l = np.linalg.norm(d, axis=1, keepdims=True); m = (np.delete(P, k, 0) + P[k]) / 2; nn = d / l; H = np.r_[box, np.c_[nn, -(nn * m).sum(1)]]
        try: v = HalfspaceIntersection(H, P[k]).intersections; v = v[np.isfinite(v).all(1)]; v = v[ConvexHull(v).vertices]; out.append(v)
        except Exception: pass
    return out

def build():
    """the wall as data: blocks (box fitted to each), chunk and sheet of each, shards of each"""
    from colosseum import ring, bay_frame, BW
    V, F, I, C, T = ring(BAYS, ragged=True); n = len(C); P0, T0, N0 = bay_frame(MID); od = np.argsort(I, kind='stable'); st = np.searchsorted(I[od], np.arange(n + 1)); rng = np.random.default_rng(12)
    bays = np.array([bay_frame(i)[0] for i in BAYS]); near = np.argmin(np.linalg.norm(C[:, None, :2] - bays[None, :, :2], axis=2), 1); R = np.zeros((n, 3, 3)); H = np.zeros((n, 3)); O = np.zeros((n, 3))
    for k in range(n):
        _, t, nn = bay_frame(BAYS[near[k]]); B = np.stack([t, nn, [0, 0, 1.]], 1); B[:, 0] *= np.sign(np.linalg.det(B)); q = V[od[st[k]:st[k + 1]]]
        if abs((q @ B).ptp(0).prod() if hasattr(q, 'ptp') else np.ptp(q @ B, axis=0).prod()) > 0 and len(q) == 8:        # wedge stones of the arches: turn the box with the wedge
            m = q[:4].mean(0) + q[4:].mean(0); a = q[[0, 1, 4, 5]].mean(0); b = q[[2, 3, 6, 7]].mean(0); z = b - a; z /= np.linalg.norm(z); x = np.cross(nn, z); x /= np.linalg.norm(x); B = np.stack([x, nn, np.cross(x, nn)], 1)
        l = q @ B; lo, hi = l.min(0), l.max(0); R[k] = B; H[k] = np.maximum((hi - lo) / 2, .05); O[k] = B @ ((lo + hi) / 2)
    s = (O - P0) @ T0; s = np.sign(s) * np.maximum(0, np.abs(s)); z = O[:, 2]; W2 = np.stack([s, z], 1); wob = np.stack([noise(W2 / 3.1, 1) * 1.3 + noise(W2 / 1.2, 2) * .5, noise(W2 / 3.1, 3) * 1.1 + noise(W2 / 1.2, 4) * .4], 1)
    # what falls: a ragged V, wide at the top, and the stones beside it stay
    half = np.where(s < 0, 15 + .23 * z, 18 + .26 * z) + 3.4 * noise(np.stack([s * 0 + 5, z / 5.5], 1), 7) + 1.2 * noise(np.stack([s / 2, z / 1.6], 1), 8); loose = np.abs(s) < half
    seeds = []                                                           # sheets: biggest at the top, where the wall is plain
    for zc, w, off in ((5.2, 9.5, 0), (16.5, 14.5, 4), (28.5, 17., -3), (41., 21., 5)):
        for x in np.arange(-36, 37, w): seeds.append((x + off + rng.uniform(-2, 2), zc + rng.uniform(-2.4, 2.4)))
    seeds = np.array(seeds); q = W2 + wob * 1.5; sheet = np.argmin(((q[:, None] - seeds[None]) * np.array([1, 1.15])) .__pow__(2).sum(2), 1)
    cs = np.stack(np.meshgrid(np.arange(-38, 39, 3.4), np.arange(1.2, 49, 2.7), indexing='ij'), -1).reshape(-1, 2); cs = cs + rng.uniform(-1.25, 1.25, cs.shape); ch = np.argmin(((q[:, None] - cs[None]) ** 2).sum(2), 1); _, chunk = np.unique(sheet * 10000 + ch, return_inverse=True)
    S = []; vol = H.prod(1) * 8
    for k in range(n):
        m = int(np.clip(round(1.4 + vol[k] ** .62 * rng.uniform(.9, 1.7)), 2, 9)); a = np.argmax(H[k]); S.append(shards(H[k] * .985, m, rng) if loose[k] else [])
    # the stones as they are seen: round the attic windows they were recut after the fall was simulated. same stones, same order, same turn; each rides on the body it had in the simulation
    Vn, Fn, In, _, _ = ring(BAYS); assert len(Vn) == len(V) and (In == I).all(); Hn, On = H.copy(), O.copy()
    for k in np.unique(I[np.abs(Vn - V).max(1) > 1e-9]): l = Vn[od[st[k]:st[k + 1]]] @ R[k]; lo, hi = l.min(0), l.max(0); Hn[k] = np.maximum((hi - lo) / 2, .05); On[k] = R[k] @ ((lo + hi) / 2)
    return dict(Vn=Vn, Fn=Fn, Hn=Hn, On=On, V=V, F=F, I=I, C=C, T=T, R=R, H=H, O=O, s=s, sheet=sheet, chunk=chunk, loose=loose, S=S, P0=P0, T0=T0, N0=N0, vol=vol)

def neighbours(O, H, R, idx):
    from scipy.spatial import cKDTree
    e = np.abs(R[idx]) @ H[idx][:, :, None]; e = e[..., 0] + .07; t = cKDTree(O[idx]); p = t.query_pairs(7., output_type='ndarray'); d = np.abs(O[idx][p[:, 0]] - O[idx][p[:, 1]]); ok = (d < e[p[:, 0]] + e[p[:, 1]]).all(1); return idx[p[ok]]


# ---------------------------------------------------------------- rigid bodies.  Every ball and corner is stored where it sat in the standing wall; a body is a place, a turn and the point (ref) it turns about
jit = lambda f: nb.njit(fastmath=True, cache=True)(f)
@nb.njit(fastmath=True, inline='always')
def turn(R, x, y, z): return R[0, 0] * x + R[0, 1] * y + R[0, 2] * z, R[1, 0] * x + R[1, 1] * y + R[1, 2] * z, R[2, 0] * x + R[2, 1] * y + R[2, 2] * z

@jit
def rotations(q, R, I0, Iw, act):
    for b in range(len(q)):
        if not act[b]: continue
        w, x, y, z = q[b]; M = R[b]; M[0, 0] = 1 - 2 * (y * y + z * z); M[0, 1] = 2 * (x * y - w * z); M[0, 2] = 2 * (x * z + w * y); M[1, 0] = 2 * (x * y + w * z); M[1, 1] = 1 - 2 * (x * x + z * z); M[1, 2] = 2 * (y * z - w * x); M[2, 0] = 2 * (x * z - w * y); M[2, 1] = 2 * (y * z + w * x); M[2, 2] = 1 - 2 * (x * x + y * y)
        for i in range(3):
            for j in range(3):
                e = 0.
                for k in range(3):
                    for l in range(3): e += M[i, k] * I0[b, k, l] * M[j, l]
                Iw[b, i, j] = e

@jit
def contacts(own, rest, rad, crn_own, crn, pos, R, ref, W, cell, back, CA, CB, CP, CN, CD, CS, maxc, big):
    """balls against balls of other bodies (found through a hashed grid), corners against the ground, balls against the building behind"""
    n = len(own); H = 1 << 17; head = -np.ones(H, np.int64); nxt = -np.ones(n, np.int64); m = 0
    for s in range(n):
        b = own[s]
        if b == -2: continue
        if b >= 0: x, y, z = turn(R[b], rest[s, 0] - ref[b, 0], rest[s, 1] - ref[b, 1], rest[s, 2] - ref[b, 2]); W[s, 0] = x + pos[b, 0]; W[s, 1] = y + pos[b, 1]; W[s, 2] = z + pos[b, 2]
        else: W[s] = rest[s]
        h = ((int(math.floor(W[s, 0] / cell)) * 73856093) ^ (int(math.floor(W[s, 1] / cell)) * 19349663) ^ (int(math.floor(W[s, 2] / cell)) * 83492791)) & (H - 1); nxt[s] = head[h]; head[h] = s
    for s in range(n):
        b = own[s]
        if b < 0: continue
        cx, cy, cz = int(math.floor(W[s, 0] / cell)), int(math.floor(W[s, 1] / cell)), int(math.floor(W[s, 2] / cell))
        for i in range(-1, 2):
            for j in range(-1, 2):
                for k in range(-1, 2):
                    t = head[(((cx + i) * 73856093) ^ ((cy + j) * 19349663) ^ ((cz + k) * 83492791)) & (H - 1)]
                    while t >= 0:
                        o = own[t]
                        if o != b and (t < s or o == -1) and not (o == -1 and big[b]):
                            dx, dy, dz = W[s, 0] - W[t, 0], W[s, 1] - W[t, 1], W[s, 2] - W[t, 2]; r = rad[s] + rad[t]; d2 = dx * dx + dy * dy + dz * dz
                            if d2 < r * r and d2 > 1e-8 and int(math.floor(W[t, 0] / cell)) == cx + i and int(math.floor(W[t, 1] / cell)) == cy + j and int(math.floor(W[t, 2] / cell)) == cz + k and m < maxc:
                                d = math.sqrt(d2); CA[m] = b; CB[m] = o; CN[m, 0] = dx / d; CN[m, 1] = dy / d; CN[m, 2] = dz / d; CD[m] = r - d; q = rad[t] - .5 * (r - d); CP[m, 0] = W[t, 0] + dx / d * q; CP[m, 1] = W[t, 1] + dy / d * q; CP[m, 2] = W[t, 2] + dz / d * q; CS[m, 0] = s; CS[m, 1] = t; m += 1
                        t = nxt[t]
        # the building: an elliptical wall 27 m high, its face 5 m behind the outer ring
        if W[s, 2] < 27.5:
            u, v = W[s, 0] / back[0], W[s, 1] / back[1]; e = math.sqrt(u * u + v * v); gx, gy = u / back[0], v / back[1]; g = math.sqrt(gx * gx + gy * gy) / max(e, 1e-6); d = (e - 1) / max(g, 1e-9); dep = rad[s] - d
            if dep > 0 and dep < 3 and m < maxc: l = math.sqrt(gx * gx + gy * gy); CA[m] = b; CB[m] = -1; CN[m, 0] = gx / l; CN[m, 1] = gy / l; CN[m, 2] = 0.; CD[m] = dep; CP[m] = W[s]; CS[m, 0] = s; CS[m, 1] = -1; m += 1
    for c in range(len(crn_own)):
        b = crn_own[c]
        if b < 0: continue
        x, y, z = turn(R[b], crn[c, 0] - ref[b, 0], crn[c, 1] - ref[b, 1], crn[c, 2] - ref[b, 2]); z += pos[b, 2]
        if z < 0 and m < maxc: CA[m] = b; CB[m] = -1; CN[m, 0] = 0.; CN[m, 1] = 0.; CN[m, 2] = 1.; CD[m] = -z; CP[m, 0] = x + pos[b, 0]; CP[m, 1] = y + pos[b, 1]; CP[m, 2] = z; CS[m, 0] = -2 - c; CS[m, 1] = -1; m += 1
    return m

@jit
def solve(m, CA, CB, CP, CN, CD, JN, AV, pos, vel, om, im, Iw, dt, iters, mu, rest_, mu2, big):
    ra = np.empty((m, 3)); rb = np.empty((m, 3)); kn = np.empty(m); bias = np.empty(m); JT = np.zeros((m, 3)); ks = np.empty(m)
    def_ = np.zeros(3)
    for c in range(m):
        a, b = CA[c], CB[c]; n = CN[c]; ra[c] = CP[c] - pos[a]; rb[c] = CP[c] - pos[b] if b >= 0 else def_; k = im[a]; x = np.cross(ra[c], n); k += x @ (Iw[a] @ x)
        va = vel[a] + np.cross(om[a], ra[c]); 
        if b >= 0: k += im[b]; y = np.cross(rb[c], n); k += y @ (Iw[b] @ y); va = va - vel[b] - np.cross(om[b], rb[c])
        kn[c] = 1 / k; ks[c] = 1 / (k * 1.35); vn = va @ n; AV[c] = -vn; bias[c] = max(min(.8, max(0., CD[c] - .012) * .12 / dt), -rest_ * vn if vn < -2 else 0.); JN[c] = 0.
    for it in range(iters):
        for c in range(m):
            a, b = CA[c], CB[c]; nx, ny, nz = CN[c]; ax, ay, az = ra[c]; v, w = vel[a], om[a]; ux = v[0] + w[1] * az - w[2] * ay; uy = v[1] + w[2] * ax - w[0] * az; uz = v[2] + w[0] * ay - w[1] * ax
            if b >= 0: bx, by, bz = rb[c]; v2, w2 = vel[b], om[b]; ux -= v2[0] + w2[1] * bz - w2[2] * by; uy -= v2[1] + w2[2] * bx - w2[0] * bz; uz -= v2[2] + w2[0] * by - w2[1] * bx
            vn = ux * nx + uy * ny + uz * nz; j0 = JN[c]; j1 = max(0., j0 + (bias[c] - vn) * kn[c]); JN[c] = j1; d = j1 - j0; tx, ty, tz = ux - vn * nx, uy - vn * ny, uz - vn * nz
            qx, qy, qz = JT[c, 0] - tx * ks[c], JT[c, 1] - ty * ks[c], JT[c, 2] - tz * ks[c]; l = math.sqrt(qx * qx + qy * qy + qz * qz); g = (.04 if b >= 0 and big[a] and big[b] else mu2 if b >= 0 else mu) * j1
            if l > g: e = g / max(l, 1e-12); qx *= e; qy *= e; qz *= e
            px, py, pz = d * nx + qx - JT[c, 0], d * ny + qy - JT[c, 1], d * nz + qz - JT[c, 2]; JT[c, 0] = qx; JT[c, 1] = qy; JT[c, 2] = qz
            i = im[a]; v[0] += px * i; v[1] += py * i; v[2] += pz * i; hx, hy, hz = turn(Iw[a], ay * pz - az * py, az * px - ax * pz, ax * py - ay * px); w[0] += hx; w[1] += hy; w[2] += hz
            if b >= 0: i = im[b]; v2[0] -= px * i; v2[1] -= py * i; v2[2] -= pz * i; hx, hy, hz = turn(Iw[b], by * pz - bz * py, bz * px - bx * pz, bx * py - by * px); w2[0] -= hx; w2[1] -= hy; w2[2] -= hz

@jit
def advance(act, pos, q, vel, om, small, dt):
    for b in range(len(act)):
        if not act[b]: continue
        sp = math.sqrt(om[b, 0] ** 2 + om[b, 1] ** 2 + om[b, 2] ** 2); lim = 16. if small[b] else 7.
        if sp > lim: om[b] *= lim / sp
        vel[b, 2] = min(vel[b, 2], 7.5 if small[b] else 3.); sp = math.sqrt(vel[b, 0] ** 2 + vel[b, 1] ** 2 + vel[b, 2] ** 2); vel[b] *= min(1., 34. / max(sp, 1.)); pos[b] += vel[b] * dt; w, x, y, z = q[b]; a, c, d = om[b] * dt * .5; e = np.array([w - a * x - c * y - d * z, x + a * w + c * z - d * y, y + c * w + d * x - a * z, z + d * w + a * y - c * x]); q[b] = e / math.sqrt((e * e).sum())

def simulate(dur=DUR, seed=4, verbose=True):
    from scipy.sparse import coo_matrix; from scipy.sparse.csgraph import connected_components
    from colosseum import A_, B_
    w = build(); O, H, R0, loose, sheet, chunk, vol, S = [w[k] for k in ('O', 'H', 'R', 'loose', 'sheet', 'chunk', 'vol', 'S')]; P0, T0, N0 = w['P0'], w['T0'], w['N0']; rng = np.random.default_rng(seed); n = len(O); RHO = 2.3; DT = 1 / HZ; UPZ = np.array([0, 0, 1.])
    NB_ = neighbours(O, H, R0, np.arange(n)); NB_ = NB_[loose[NB_].all(1)]
    # balls and corners. unit u = block (0..n-1) or shard (n..)
    br, bp, bu, cp, cu = [], [], [], [], []; nearloose = np.zeros(n, bool); from scipy.spatial import cKDTree; nearloose[cKDTree(O[loose]).query(O, distance_upper_bound=5.)[0] < 5] = True
    for k in range(n):
        if not nearloose[k]: continue
        h = H[k]; r = float(np.clip(h.min(), .16, .42)) * .97; m = [max(1, int(math.ceil((q - r) / r * .8)) + (q > r * 1.3)) for q in h]; ax = [np.linspace(-(q - r), q - r, j) if j > 1 else np.zeros(1) for q, j in zip(h, m)]; g = np.stack(np.meshgrid(*ax, indexing='ij'), -1).reshape(-1, 3); 
        if min(m) > 2: e = np.zeros(len(g), bool); [e.__ior__(np.abs(np.abs(g[:, a]) - (h[a] - r)) < 1e-6) for a in range(3)]; g = g[e]
        bp.append(O[k] + g @ R0[k].T); br.append(np.full(len(g), r)); bu.append(np.full(len(g), k)); 
        if loose[k]: c = np.array([[a, b, d] for a in (-1, 1) for b in (-1, 1) for d in (-1, 1)]) * h; cp.append(O[k] + c @ R0[k].T); cu.append(np.full(8, k))
    SO, SV, SB, piece = [], [], [], [[] for _ in range(n)]
    for k in range(n):
        for v in S[k]:
            c = v.mean(0); u = n + len(SO); piece[k].append(u); SO.append(O[k] + R0[k] @ c); vl = float(np.prod(np.ptp(v, axis=0)) * .48); SV.append(vl); SB.append(k); d = np.linalg.norm(v - c, axis=1); r = float(np.clip(np.percentile(d, 15) * .62, .08, .5)); e = np.ptp(v, axis=0); a = int(np.argmax(e)); q = np.zeros((3 if e[a] > 3.2 * r else 1, 3)); 
            if len(q) == 3: q[0, a] = -(e[a] / 2 - r) * .7; q[2, a] = -q[0, a]
            bp.append(O[k] + (c + q) @ R0[k].T); br.append(np.full(len(q), r)); bu.append(np.full(len(q), u)); cp.append(O[k] + v @ R0[k].T); cu.append(np.full(len(v), u))
    bp, br, bu, cp, cu = map(np.concatenate, (bp, br, bu, cp, cu)); nu = n + len(SO); Uo = np.r_[O, np.array(SO)]; Uv = np.r_[vol, SV]; Um = Uv * RHO; Ub = -2 * np.ones(nu, np.int64); Ub[:n][~loose] = -1; Ub[:n][loose] = -1          # everything starts as standing wall
    MB = 14000; act = np.zeros(MB, bool); small = np.zeros(MB, bool); big = np.zeros(MB, bool); pos, vel, om, ref = [np.zeros((MB, 3)) for _ in range(4)]; q = np.zeros((MB, 4)); im = np.zeros(MB); I0 = np.zeros((MB, 3, 3)); Iw = I0.copy(); R = I0.copy(); born = np.zeros(MB); mem = {}; free = list(range(MB - 1, -1, -1)); evs = []; Ublk = np.r_[np.arange(n), np.array(SB, int)]; Uh = np.r_[H, np.repeat((np.array(SV) ** (1 / 3) / 2)[:, None], 3, 1)]
    def mk(us, p, Q, v, o, rf):
        us = np.asarray(us); b = free.pop(); m = Um[us]; M = m.sum(); c0 = (Uo[us] * m[:, None]).sum(0) / M; w_, x, y, z = Q; Rm = np.array([[1 - 2 * (y * y + z * z), 2 * (x * y - w_ * z), 2 * (x * z + w_ * y)], [2 * (x * y + w_ * z), 1 - 2 * (x * x + z * z), 2 * (y * z - w_ * x)], [2 * (x * z - w_ * y), 2 * (y * z + w_ * x), 1 - 2 * (x * x + y * y)]]); d = Rm @ (c0 - rf)
        pos[b] = p + d; vel[b] = v + np.cross(o, d); om[b] = o; q[b] = Q; ref[b] = c0; im[b] = 1 / M; e = Uo[us] - c0; I = (m[:, None, None] * ((e * e).sum(1)[:, None, None] * np.eye(3) - e[:, :, None] * e[:, None, :])).sum(0); hh = Uh[us] ** 2; I += np.eye(3) * (m * hh.sum(1) * 2 / 9 * 1.1).sum() ; I0[b] = np.linalg.inv(I); act[b] = True; small[b] = us[0] >= n; big[b] = len(us) > 60; born[b] = step; mem[b] = us; Ub[us] = b; return b
    def rm(b): act[b] = False; free.append(b); return mem.pop(b), pos[b].copy(), q[b].copy(), vel[b].copy(), om[b].copy(), ref[b].copy()
    def comps(us):
        ix = -np.ones(n, int); ix[us] = np.arange(len(us)); e = NB_[(ix[NB_] >= 0).all(1)]; nc, lb = connected_components(coo_matrix((np.ones(len(e)), (ix[e[:, 0]], ix[e[:, 1]])), shape=(len(us),) * 2), directed=False); return [us[lb == c] for c in range(nc)]
    def world(u, st): p, Q, v, o, rf = st; w_, x, y, z = Q; d = Uo[u] - rf; t = 2 * np.cross([x, y, z], d); return p + d + w_ * t + np.cross([x, y, z], t)
    def shatter(k, st, J):
        p, Q, v, o, rf = st; c = world(k, st); Ub[k] = -2; vk = v + np.cross(o, c - p)
        for u in piece[k]: x = world(u, st); d = x - c; d /= np.linalg.norm(d) + 1e-6; b = mk([u], p, Q, v, o, rf); vel[b] += d * rng.uniform(.1, 1.) * min(3.5, .16 * J) + rng.normal(0, .25, 3); om[b] += rng.normal(0, .22 * min(12, J), 3)
    def split(b, hot):
        us, *st = rm(b); ch = {}
        for k, J in hot.items(): ch[chunk[k]] = max(ch.get(chunk[k], 0), J)
        one = len(set(chunk[us])) == 1; hit = np.array([chunk[k] in ch for k in us])
        for c, J in ch.items():
            m = us[chunk[us] == c]; [evs.append((step * DT, *world(k, st), J, vol[k], 1)) for k in m]
            if one or J > 11:
                for k in m:
                    if len(piece[k]) > 1 and hot.get(k, 0) > tough[k]: shatter(k, st, hot[k])
                    else: mk([k], *st)
            else: mk(m, *st)
        rst = us[~hit]
        if len(rst):
            for g in comps(rst):
                if len(g) > 50 and rng.random() < .45:                  # a slab that has just been struck cracks right through
                    a = rng.uniform(0, math.pi); s_ = (O[g] - P0) @ T0; z = O[g][:, 2]; e = s_ * math.cos(a) + z * math.sin(a); cl = np.array([np.mean(e[chunk[g] == chunk[k]]) for k in g]); h = cl > np.median(cl); [mk(q_, *st) for h_ in (g[h], g[~h]) if len(h_) for q_ in comps(h_)]
                else: mk(g, *st)
    def crack(b):
        """stones laid without mortar: a slab that leans far over parts along its joints"""
        us, *st = rm(b); a = rng.uniform(0, math.pi); s_ = (O[us] - P0) @ T0; z = O[us][:, 2]; e = s_ * math.cos(a) + z * math.sin(a); cid, inv = np.unique(chunk[us], return_inverse=True); ce = np.bincount(inv, e) / np.bincount(inv); h = (ce > np.quantile(ce, rng.uniform(.35, .65)))[inv]
        for g_ in (us[h], us[~h]):
            for q_ in comps(g_) if len(g_) else []: b2 = mk(q_, *st); vel[b2] += rng.normal(0, .35, 3); om[b2] += rng.normal(0, .10, 3); [evs.append((step * DT, *world(k, st), 5., vol[k], 0)) for k in q_[rng.random(len(q_)) < .25]]
    tough = rng.uniform(7, 19, n); step = 0; ids = np.unique(sheet[loose]); cen = {s: np.average(O[loose & (sheet == s)], 0, weights=vol[loose & (sheet == s)]) for s in ids}; rel = {}
    for s in ids: a = (cen[s] - P0) @ T0; z = cen[s][2]; rel[s] = T_FOOT + (0 if z < 11 else .06 + .006 * z) + .030 * max(0, abs(a - 1.5) - 5) + rng.uniform(0, .08)
    early = {}; edge = np.zeros(n, bool); cr = NB_[sheet[NB_[:, 0]] != sheet[NB_[:, 1]]]; edge[cr.ravel()] = True; cand = np.nonzero(loose & edge & (vol < 2.5) & (O[:, 2] > 8))[0]; top = np.nonzero(loose & (O[:, 2] > 46) & (vol < 6))[0]
    for k in np.r_[rng.choice(cand, 26, replace=False), rng.choice(top, min(10, len(top)), replace=False)]: early[k] = rng.uniform(T_HIT + .15, T_FOOT + .25)
    held = {s: True for s in ids}; gone = set(); F = int(dur * FPS) + 1; X = np.full((F, n, 7), np.nan, np.float32); Y = np.full((F, len(SO), 7), np.nan, np.float32); WS = np.zeros((len(bp), 3)); MC = 400000; CA, CB = np.zeros(MC, np.int64), np.zeros(MC, np.int64); CP, CN = np.zeros((MC, 3)), np.zeros((MC, 3)); CD, JN, AV = np.zeros(MC), np.zeros(MC), np.zeros(MC); quiet = np.zeros(nu); load = np.zeros(nu); smooth_ = lambda x: float(np.clip(x, 0, 1) ** 2 * (3 - 2 * np.clip(x, 0, 1))); CS = np.zeros((MC, 2), np.int64); acc = np.zeros(nu); IDQ = np.array([1., 0, 0, 0]); back = np.array([A_ - 5., B_ - 5.]); t0 = time.time(); every = HZ // FPS
    for step in range((F - 1) * every + 1):
        t = step * DT
        for k, tr in list(early.items()):
            if t >= tr: early.pop(k); gone.add(k); mk([k], O[k], IDQ, N0 * rng.uniform(.8, 2.4) + T0 * rng.normal(0, .3), rng.normal(0, .8, 3), O[k]); evs.append((t, *O[k], 4., vol[k], 0))
        for s in ids:
            if held[s] and t >= rel[s]:
                held[s] = False; bl = np.array([k for k in np.nonzero(loose & (sheet == s))[0] if k not in gone and k not in early]); c = cen[s]; z = c[2]; a = (c - P0) @ T0; [evs.append((t, *O[k], 5., vol[k], 0)) for k in bl[edge[bl]]]
                if z < 11:                                               # the foot is crushed: its chunks burst outward from under the load
                    for h in set(chunk[bl]): 
                        for g in comps(bl[chunk[bl] == h]): mk(g, c, IDQ, N0 * rng.uniform(1.5, 4.5) + T0 * rng.normal(0, .5) - UPZ * .4, rng.normal(0, .4, 3), c)
                else: v = N0 * (.30 + .045 * z) + T0 * (-.012 * a + rng.normal(0, .15)) - UPZ * .3; o = np.cross(UPZ, N0) * (.035 + .0026 * z) * rng.uniform(.8, 1.3) + rng.normal(0, .015, 3); [mk(g, c, IDQ, v, o, c) for g in comps(bl)]
        if step % every == 0:
            f = step // every; X[f, :, :3] = O; X[f, :, 3:] = IDQ; X[f, Ub[:n] == -2] = np.nan
            for b, us in mem.items():
                Rm = quat_m(q[b]); xx = (Uo[us] - ref[b]) @ Rm.T + pos[b]
                if us[0] < n: X[f, us, :3] = xx; X[f, us, 3:] = q[b]
                else: Y[f, us - n, :3] = xx; Y[f, us - n, 3:] = q[b]
            if verbose and f % 6 == 0: L = X[f, loose]; print(f'{t:.2f}s bodies {len(mem)} slabs {sum(len(u) > 60 for u in mem.values())} chunks {sum(1 < len(u) <= 60 for u in mem.values())} shards {int(np.isfinite(Y[f, :, 0]).sum())} contacts {nc_ if step else 0} blows {len(evs)} top {np.nanmax(L[:, 2]):.1f} fastest {np.sqrt((vel[act] ** 2).sum(1).max()) if act.any() else 0:.0f} m/s  {time.time() - t0:.0f}s', flush=True)
        if TIP and T_FOOT < t < T_FOOT + 1.5:                            # the upper storeys do not drop straight: their feet are gone in front, so they tip out over them, slowly at first
            for b, us in mem.items():
                if len(us) > 40 and ref[b, 2] > 20: g_ = TIP * min(1, (t - T_FOOT) / .5) * min(1, (ref[b, 2] - 14) / 26); om[b] += np.cross(UPZ, N0) * .26 * g_ * DT; vel[b] += N0 * 2.7 * g_ * DT
        vel[act, 2] -= 9.81 * DT; vel[act] *= 1 - .01 * DT; rotations(q, R, I0, Iw, act); nc_ = contacts(Ub[bu], bp, br, Ub[cu], cp, pos, R, ref, WS, 1.0, back, CA, CB, CP, CN, CD, CS, MC, big); solve(nc_, CA, CB, CP, CN, CD, JN, AV, pos, vel, om, im, Iw, DT, 9, .75, .10, .22 + .45 * smooth_((t - 4.8) / 1.5), big); vel[act, 2] = np.minimum(vel[act, 2], np.clip(1.1 * im[act] ** .45, .5, 5.)); advance(act, pos, q, vel, om, small, DT)
        # how fast was each stone struck, by something heavy enough to matter
        i = CS[:nc_, 0]; j = CS[:nc_, 1]; ua = np.where(i >= 0, bu[np.maximum(i, 0)], cu[np.maximum(-2 - i, 0)]); av = AV[:nc_]; mA = 1 / im[CA[:nc_]]; cb = CB[:nc_]; mB = np.where(cb >= 0, 1 / np.maximum(im[np.maximum(cb, 0)], 1e-9), 1e9); acc[:] = 0; sel = (av > 2.5) & (mB > .35 * np.minimum(Um[ua], mA)); np.maximum.at(acc, ua[sel], av[sel]); ub = bu[np.maximum(j, 0)]; sel = (j >= 0) & (cb >= 0) & (av > 2.5) & (mA > .35 * np.minimum(Um[ub], mB)); np.maximum.at(acc, ub[sel], av[sel])
        load[:] *= .85; np.add.at(load, ua, JN[:nc_] * .15); np.add.at(load, ub[j >= 0], JN[:nc_][j >= 0] * .15)          # and how hard is it pressed
        g_ = np.unique(CA[:nc_][CD[:nc_] > 0]); g_ = g_[small[g_]]; om[g_] *= 1 - 2.2 * DT; vel[g_] *= 1 - .35 * DT          # gravel grinds to a halt
        lead = np.nonzero((Ub >= 0) & (acc > 2.5))[0]
        if len(lead):
            by = {}
            for u in lead: by.setdefault(Ub[u], []).append(u)
            for b, L in by.items():
                us = mem.get(b)
                if us is None: continue
                if small[b] or len(us) == 1:
                    u = us[0]; J = acc[u]
                    if J > 4 and t > quiet[u]: evs.append((t, *pos[b], J, Uv[u], 2 if small[b] else 1)); quiet[u] = t + .25
                    if u < n and J > tough[u] and len(piece[u]) > 1 and step - born[b] > 6: r_ = rm(b); shatter(u, r_[1:], J)
                    continue
                if step - born[b] < 5: continue
                hot = {u: acc[u] for u in L if acc[u] > (4.6 if len(us) > 60 else 6.5)}
                if hot: split(b, hot)
        if step % 24 == 0 and t > T_FOOT:
            for b in [b for b, us in mem.items() if len(us) > 14 and chunk[us].min() != chunk[us].max()]:
                lean = 1 - 2 * (q[b, 1] ** 2 + q[b, 2] ** 2)               # cosine of the angle it has tipped
                if lean < .86 and rng.random() < min(.55, .10 + .9 * (.86 - lean)): crack(b)
        if step % 4 == 0 and t > T_FOOT:                                 # crushed under a load no pile of loose stones can carry
            pr = load / (Um * 9.81 * DT); hot_ = np.nonzero((Ub[:n] >= 0) & (pr[:n] > 45))[0]
            for b in set(Ub[hot_].tolist()):
                us = mem.get(b)
                if us is None or small[b] or step - born[b] < 10 or len(us) > 60: continue
                L = [u for u in us if pr[u] > 45]
                if len(us) == 1:
                    if pr[us[0]] > 160 and len(piece[us[0]]) > 1: r_ = rm(b); shatter(us[0], r_[1:], 4.)
                else: split(b, {u: 6. for u in L}); load[us] = 0
    np.savez_compressed(f'{OUT}/sim.npz', X=X, Y=Y, ev=np.array(evs, np.float32), sb=np.array(SB), so=np.array(SO)); print('saved', X.shape, Y.shape, len(evs), round(time.time() - t0), 's')

def quat_m(Q): w, x, y, z = Q; return np.array([[1 - 2 * (y * y + z * z), 2 * (x * y - w * z), 2 * (x * z + w * y)], [2 * (x * y + w * z), 1 - 2 * (x * x + z * z), 2 * (y * z - w * x)], [2 * (x * z - w * y), 2 * (y * z + w * x), 1 - 2 * (x * x + y * y)]])

@jit
def _fly(P, V, born, r, out, spin, F, fps, sub):
    dt = 1. / fps / sub
    for i in range(len(P)):
        x, y, z = P[i]; u, v, w = V[i]; a = 0.; k = .10 / (r[i] + .06)      # small stones feel the air more
        for f in range(F):
            if f / fps < born[i]: out[f, i, 0] = np.nan; continue
            for s in range(sub):
                sp = math.sqrt(u * u + v * v + w * w); d = max(0., 1 - .02 * k * sp * dt); u *= d; v *= d; w = w * d - 9.81 * dt; x += u * dt; y += v * dt; z += w * dt; a += spin[i] * dt
                if z < r[i] * .5:
                    z = r[i] * .5
                    if w < -1.2: w *= -.22; u *= .62; v *= .62; spin[i] *= .6
                    else: w = 0.; u *= 1 - 5. * dt; v *= 1 - 5. * dt; spin[i] *= 1 - 7. * dt
            out[f, i, 0] = x; out[f, i, 1] = y; out[f, i, 2] = z; out[f, i, 3] = a

def gravel(N=26000, seed=8):
    """what is too small to simulate stone by stone: thrown from every break and blow, falls, skips, lies still"""
    z = np.load(f'{OUT}/sim.npz'); ev = z['ev']; w = build(); rng = np.random.default_rng(seed); p = np.minimum(ev[:, 4], 14) * np.minimum(ev[:, 5], 4) ** .5; k = rng.choice(len(ev), N, p=p / p.sum()); e = ev[k]; J = np.minimum(e[:, 4], 14)
    r = np.clip(.045 * rng.pareto(1.9, N) + .03, .03, .30); a = rng.uniform(0, 6.283, N); s = rng.uniform(.1, 1, N) * (1 + .42 * J) * (.10 / r) ** .15; V = np.stack([np.cos(a) * s, np.sin(a) * s, rng.uniform(-.2, .55, N) * s], 1) + w['N0'] * (rng.uniform(0, .5, N) * J)[:, None]; V[:, 2] = np.clip(V[:, 2], -8, 6)
    P = e[:, 1:4] + rng.normal(0, .5, (N, 3)); P[:, 2] = np.maximum(P[:, 2], .2); F = len(z['X']); G = np.zeros((F, N, 4), np.float32); _fly(P.astype(float), V.astype(float), (e[:, 0] + rng.uniform(0, .05, N)).astype(float), r, G, rng.uniform(-14, 14, N), F, FPS, 4); np.savez_compressed(f'{OUT}/gravel.npz', G=G, r=r.astype(np.float32)); print('gravel', G.shape)

def shake():
    """how hard the ground is struck, frame by frame (tonnes brought to a stop, times their speed)"""
    ev = np.load(f'{OUT}/sim.npz')['ev']; e = ev[(ev[:, 6] > 0) & (ev[:, 3] < 14)]; return np.bincount((e[:, 0] * FPS).astype(int), e[:, 4] * np.minimum(e[:, 5], 12) * 2.3, minlength=int(DUR * FPS) + 2)

if __name__ == '__main__': simulate(float(sys.argv[1]) if len(sys.argv) > 1 else DUR); gravel(); print(np.round(shake()).astype(int).tolist())
