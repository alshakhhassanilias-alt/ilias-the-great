"""The mark is cut by one man's recorded hammering (CMU 62_07, a nail driven into a board; mirrored, so he strikes with his left).  Every blow here falls when his fell.
Plain numbers, no Blender: the shot, the stone, the dust and the sound all ask this file.     python3 carve.py take <file.glb>   |   python3 carve.py stone <part> <of>"""
import os, sys, math, numpy as np
HERE = os.path.dirname(os.path.abspath(__file__)); TAKE = f'{HERE}/takes/carve.npz'; HZ = 60
HIT = (6.344, 6.697, 7.060, 7.416, 7.799, 8.201, 8.559, 8.935, 9.279, 9.649, 10.010, 10.366, 10.712, 11.068, 11.413, 11.760, 12.122, 12.474, 12.821, 13.182, 13.537)      # the moments of his blows in the recording
N1, N2 = 15, 11; C1, C2, CE = 6.214, 10.010 - 6.30, 13.537 - (11.413 - 6.214)          # shot time = recording time - C : first stroke; second stroke; how he lets go after the last blow of the first
BLOWS = [round(h - C1, 3) for h in HIT[:N1]] + [round(h - C2, 3) for h in HIT[-N2:]]; SEC = 11.6
unit = lambda v: np.asarray(v, float) / np.linalg.norm(v, axis=-1, keepdims=True)
sm = lambda x: (lambda u: u * u * (3 - 2 * u))(np.clip(x, 0, 1))

# ---------------------------------------------------------------- where the iron is
MC = np.array([0., .02]); CUT = (((-.125, .14), (-.004, -.034)), ((-.095, -.19), (.095, -.19)))                     # the two strokes he deepens; the other two are done
CL, GRIP, HL, DEEP = .27, .125, .205, .0125                                                                     # chisel; where the fist sits on it; mallet head to fist; how deep the edge stands
def done(i):
    """i blows struck -> (stroke, how much of it is cut)"""
    return (0, i / N1) if i <= N1 else (1, (i - N1) / N2)
def spot(k, u): a, b = (np.array(q) + MC for q in CUT[k]); p = a + (b - a) * u; return np.array([p[0], -.45 + DEEP, p[1]])
def travel(k): a, b = (np.array(q) for q in CUT[k]); d = unit(b - a); return np.array([d[0], 0, d[1]])
AX = [unit(np.array([-.22, -.67, .70])), unit(np.array([-.32, -.68, .64]))]
SH = [np.array([.95, -.20, .05]), np.array([.95, -.20, .05])]                                              # which way the shaft of the mallet lies when it strikes
_r = np.random.default_rng(4); JIT = _r.normal(0, 1, (len(BLOWS) + 1, 3))
def chisel(t):
    """tip, direction towards the struck end, direction of the edge; it goes forward when it is hit, not before"""
    i = sum(b <= t for b in BLOWS); wob = lambda j: JIT[min(j, len(BLOWS))] * (.022, .0, .022)
    def at(i, before=False):                                 # standing after blow i
        if i <= N1 and not (i == N1 and before): k, u = done(i)
        else: k, u = 1, max(0, i - N1) / N2
        return spot(k, u), AX[k] + wob(i), k
    t0 = BLOWS[i - 1] if i else -1.; p0, a0, k0 = at(max(i - 1, 0), before=i - 1 == N1); p1, a1, k1 = at(i); e = 1 - math.exp(-(t - t0) / .016); e2 = sm((t - t0 - .05) / .20); p = p0 + (p1 - p0) * e; a = a0 + (a1 - a0) * e2; ed = travel(k1)
    ring = math.exp(-(t - t0) / .035) * math.sin((t - t0) * 150) * .010 if i else 0; a = a + ring * np.array([.5, 0, 1.])
    if i == N1:                                              # lifted out, carried over and set down for the other stroke
        s = (t - BLOWS[N1 - 1]); u = sm((s - .24) / .62); q0, q1 = spot(0, 1.), spot(1, 0.); p = p + (q1 - p) * u + np.array([-.030, -.055, 0]) * (math.sin(math.pi * min(1, max(0, (s - .18) / .72))) ** 1.2); a = a + (AX[1] + wob(N1 + 1) * 0 - a) * sm((s - .24) / .55); ed = unit(travel(0) * (1 - u) + travel(1) * u)
    if i == len(BLOWS): s = t - BLOWS[-1]; u = sm((s - .22) / 1.25); p = p + np.array([-.02, -.05, .01]) * sm((s - .16) / .25) + np.array([-.62, -.34, -.10]) * u ** 1.15; a = a + np.array([-.25, .1, .25]) * u
    a = unit(a); ed = unit(ed - a * (ed @ a)); return p, a, ed

# ---------------------------------------------------------------- the mallet: his hammer
def _R(a, th): a = unit(a); K = np.array([[0, -a[2], a[1]], [a[2], 0, -a[0]], [-a[1], a[0], 0]]); return np.eye(3) + math.sin(th) * K + (1 - math.cos(th)) * K @ K
def _log(R): c = np.clip((np.trace(R) - 1) / 2, -1, 1); th = math.acos(c); v = np.array([R[2, 1] - R[1, 2], R[0, 2] - R[2, 0], R[1, 0] - R[0, 1]]); return v * (.5 if th < 1e-6 else th / (2 * math.sin(th)))
def _exp(v): th = np.linalg.norm(v); return np.eye(3) if th < 1e-9 else _R(v / th, th)
def frame(s, h): s = unit(s); h = unit(h - s * (h @ s)); return np.stack([s, h, np.cross(s, h)], 1)
class Mallet:
    def __init__(m):
        from scipy.interpolate import PchipInterpolator as PI
        z = np.load(TAKE); m.h, m.G = z['hand'].astype(float), z['turn'].astype(float); m.src = z['strike'], z['shaft']; n = len(m.h); tt = np.arange(n) / HZ; lp = lambda x: np.interp(x, tt, np.arange(n)); m.ti = tt
        F0 = frame(*m.src); at = lambda t: (lambda k, u: (m.h[k] * (1 - u) + m.h[k + 1] * u, m.G[k] * (1 - u) + m.G[k + 1] * u))(min(int(t * HZ), n - 2), min(t * HZ, n - 1.001) - min(int(t * HZ), n - 2)); m.at = at
        m.F0 = F0; B = np.array(BLOWS); raw = [m.local(b) for b in B]; off = np.array([p for p, R in raw]); rt = np.array([_log(R) for p, R in raw]); r = np.random.default_rng(7); T_ = np.r_[-1, B, 20]; pad = lambda x: np.r_[x[:1], x, x[-1:]]
        m.doff = PI(T_, pad(off + np.c_[np.zeros(len(B)), r.normal(0, .0035, len(B)), r.normal(0, .0035, len(B))])); m.drot = PI(T_, pad(rt * .85))      # his nail did not stand where my chisel stands: every blow is brought home to the iron, the way between is his
        hd = [chisel(b - 1e-4) for b in B]; m.anc = PI(np.r_[-1, B, B[-1] + 1.6, 20], np.array([hd[0][0] + hd[0][1] * CL] + [p + a * CL for p, a, e in hd] + [hd[-1][0] + hd[-1][1] * CL + (-.30, -.22, -.06)] * 2)); kb = np.array([0.] * N1 + [1.] * N2); m.k = PI(np.r_[-1, B, 20], pad(kb))
    def local(m, t):
        """the head of his hammer, seen from the strike: (place, turn) in the frame strike / shaft / side"""
        h, G = m.at(t); U, _, V = np.linalg.svd(G); R = U @ V; s, k = m.src; Rl = m.F0.T @ R @ m.F0; return m.F0.T @ (h + R @ k * HL), Rl
    def __call__(m, t):
        """centre of the struck face, direction the face looks, shaft from fist to head"""
        p, R = m.local(t); p = p - m.doff(t); R = _exp(-m.drot(t)) @ R; k = float(m.k(t)); a = unit(AX[0] * (1 - k) + AX[1] * k); sh = SH[0] * (1 - k) + SH[1] * k; F = frame(-a, sh); W = F @ R; return m.anc(t) + F @ p, W[:, 0], W[:, 1]

# ---------------------------------------------------------------- the take
def take(path):
    import act; P, G = act.read(path); M = np.diag([-1., 1, 1]); sw = lambda k: ('r' if k[0] == 'l' else 'l') + k[1:] if k[0] in 'lr' and k[1:] in ('clavicle', 'humerus', 'radius', 'wrist', 'hand', 'femur', 'tibia', 'foot', 'toes', 'fingers_end', 'thumb_end') else k
    K = act.KEEP; p = np.stack([P[sw(k)] @ M for k in K] + [P[sw('lfingers_end')] @ M, P[sw('lthumb_end')] @ M], 1); g = np.stack([M @ G[sw(k)] @ M for k in K], 1)
    i0 = int(9 * HZ); h = p[i0, K.index('lfemur')] - p[i0, K.index('rfemur')]; y = -math.atan2(h[1], h[0]); R = np.array([[math.cos(y), -math.sin(y), 0], [math.sin(y), math.cos(y), 0], [0, 0, 1]]); p = p @ R.T; g = R @ g @ R.T; p[..., :2] -= p[i0, [K.index('lfemur'), K.index('rfemur')], :2].mean(0); ref = g[18].copy(); ref[:] = g[18]
    def src(s, X): x = np.clip(s * HZ, 0, len(X) - 1.001); k = x.astype(int); u = (x - k).reshape(-1, *[1] * (X.ndim - 1)); return X[k] * (1 - u) + X[k + 1] * u
    t = np.arange(int(SEC * HZ) + 2) / HZ; w1 = sm((t - 5.23) / .12); w2 = sm((t - 5.80) / .32); mix = lambda X: (lambda a, b, c: (lambda e, f: (a * (1 - e) + b * e) * (1 - f) + c * f)(w1.reshape(-1, *[1] * (X.ndim - 1)), w2.reshape(-1, *[1] * (X.ndim - 1))))(src(t + C1, X), src(t + CE, X), src(t + C2, X))
    Q = mix(p); O = act.ortho(mix(g)); n = len(K); lh = K.index('lhand'); d = unit(Q[:, n] - Q[:, lh]); k = Q[:, n + 1] - Q[:, lh]; k = unit(k - d * (k * d).sum(1)[:, None]); k = unit(k + .35 * d); B = [int(round(b * HZ)) for b in BLOWS]; Gh = O[:, lh]; U, _, V = np.linalg.svd(Gh[B].mean(0)); G0 = U @ V; kl = unit(np.einsum('tji,tj->ti', Gh, k)[B].mean(0)); hd = Q[:, lh] + np.einsum('tij,j->ti', Gh, kl) * HL; v = np.gradient(hd, 1 / HZ, axis=0); sp = np.linalg.norm(v, axis=1); dn = v[(v[:, 2] < -1.)]; st = unit(dn.mean(0))
    np.savez_compressed(TAKE, P=Q[:, :n].astype(np.float32), G=np.einsum('tkij,klj->tkil', O, ref).astype(np.float32), src=os.path.basename(path), cut=np.array([0, SEC]), hand=Q[:, lh].astype(np.float32), turn=np.einsum('tij,kj->tik', Gh, G0).astype(np.float32), strike=st, shaft=G0 @ kl); print('carve', Q.shape, 'blows', len(BLOWS), BLOWS, 'strike', st.round(2), 'shaft', (G0 @ kl).round(2), 'fastest %.1f m/s' % sp.max())

# ---------------------------------------------------------------- the stone, one state for every blow
WIN = ((-.185, -.49, -.215), (.185, -.405, .270)); VOX = .00115
def stone(part=0, of=1):
    import stone as ST; from scipy import ndimage as ndi
    s = ST.Stone(.0025, (-.70, -.50, -.40), (.70, -.38, .40)).box(); s.vugs(); base, pit = s.d, s.pit; f = ST.Stone(VOX, *WIN, seed=12); g = [((WIN[0][i] + np.arange(f.n[i]) * VOX) - s.lo[i]) / s.v for i in range(3)]; G_ = np.meshgrid(*g, indexing='ij'); smp = lambda X: ndi.map_coordinates(X, G_, order=3, mode='nearest', output=np.float32); D0, f.pit = smp(base), smp(pit)
    ed = np.minimum(np.minimum(f.X - WIN[0][0], WIN[1][0] - f.X), np.minimum(f.Z - WIN[0][2], WIN[1][2] - f.Z)); D0 = D0 + .00035 * f.fin * np.clip(ed / .02, 0, 1)
    def groove(a, b, w, dp, seed, rough, steps):             # a cut made blow by blow: each leaves its own short facet and a broken lip
        r = np.random.default_rng(seed); a, b = np.array(a), np.array(b); L = np.linalg.norm(b - a); e = (b - a) / L; u = (f.X - a[0] - MC[0]) * e[0] + (f.Z - a[1] - MC[1]) * e[1]; v = -(f.X - a[0] - MC[0]) * e[1] + (f.Z - a[1] - MC[1]) * e[0]; out = None; h = L / steps
        for k in range(steps):
            c = (k + .5) * h + r.normal(0, .12 * h); dp_, w_ = dp * (1 + r.normal(0, .07)), w * (1 + r.normal(0, .08)); tl = r.normal(0, .16); vv = np.abs(v - r.normal(0, .0007) - tl * (u - c) * .25); uu = np.clip(np.abs(u - c) - h * .55, 0, None); q = (f.Y + .45) - dp_ * (1 - (vv + uu * .9) / w_) + rough * (.0016 * f.fin + .0011 * f.mid) + .0006 * np.abs(((u / h + k * .37) * 3 % 2) - 1)
            out = q if out is None else np.minimum(out, q)
        return out
    def chip(i, k, c):                                       # where the lip breaks away beside the blow
        r = np.random.default_rng(900 + i); o = None
        for _ in range(r.integers(1, 4)):
            p = c + np.array([r.normal(0, .010), 0, r.normal(0, .010)]); e = travel(k); sd = r.choice([-1, 1]) * r.uniform(.011, .017); p = p + np.array([-e[2], 0, e[0]]) * sd; R = r.uniform(.003, .0085); q = np.sqrt((f.X - p[0]) ** 2 + ((f.Y + .452) * 1.5) ** 2 + (f.Z - p[2]) ** 2) - R + .0011 * f.fin; o = q if o is None else np.minimum(o, q)
        return o
    done2 = np.minimum(groove(*ST.MARK[0], .0165, .0215, 21, 1., 26), groove(*ST.MARK[2], .0165, .0215, 22, 1., 15)); first = np.minimum(groove(*CUT[0], .0085, .0085, 31, 1.5, 17), groove(*CUT[1], .0085, .0085, 32, 1.5, 15))
    full = [groove(*CUT[0], .0165, .0215, 23, 1., N1), groove(*CUT[1], .0165, .0215, 24, 1., N2)]; ch = None
    for i in range(len(BLOWS) + 1):
        if i: k, u = done(i); c = chip(i, k, spot(k, u - .5 / (N1, N2)[k])); ch = c if ch is None else np.minimum(ch, c)
        if i % of != part: continue
        q = np.minimum(done2, first)
        for k in range(2):
            p = min(1., i / N1) if k == 0 else max(0., (i - N1) / N2)
            if p <= 0: continue
            a, b = np.array(CUT[k][0]), np.array(CUT[k][1]); e = (b - a) / np.linalg.norm(b - a); uu = (f.X - a[0] - MC[0]) * e[0] + (f.Z - a[1] - MC[1]) * e[1] - p * np.linalg.norm(b - a); q = np.minimum(q, np.maximum(full[k], uu * .8 + .0012 * f.fin + .0009 * f.mid))      # it ends where the edge last stood
        if ch is not None: q = np.minimum(q, ch)
        f.d = np.maximum(D0, -q).astype(np.float32); f.save(f'cut_{i:02d}')
        # where the iron has just been the stone is clean and pale; round it lies its own powder
        fn = f'{ST.OUT}/cut_{i:02d}.npz'; z = dict(np.load(fn)); m = (-q > D0 - .0002).astype(np.float32); ix = tuple(np.clip((z['v'] - f.lo) / f.v + .5, 0, np.array(f.n) - 1).astype(int).T); hard = ndi.gaussian_filter(m, 1.)[ix]; soft = np.clip(ndi.gaussian_filter(m, 7.)[ix] * 2.2, 0, 1); k = np.clip(np.maximum(np.clip(hard * 2.5, 0, 1), .6 * soft), 0, 1); z['cav'] = (z['cav'] * (1 - k) + .0045 * k).astype(np.float32); z['pit'] = (z['pit'] * (1 - .8 * k)).astype(np.float32); np.savez_compressed(fn, **z)

if __name__ == '__main__':
    if sys.argv[1] == 'take': take(sys.argv[2])
    if sys.argv[1] == 'stone': stone(int(sys.argv[2]), int(sys.argv[3]))
