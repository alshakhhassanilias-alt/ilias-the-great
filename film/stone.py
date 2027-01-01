"""The hero stone, sculpted as a signed-distance volume. One block, every stage of its life.
   x: length 2.0   y: depth 0.9 (front face at y=-0.45)   z: height 0.8, centred on the origin."""
import numpy as np, os, sys
from scipy import ndimage as ndi
from skimage.measure import marching_cubes
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from assets import WORK
OUT = f'{WORK}/stone'; os.makedirs(OUT, exist_ok=True)
S = np.array([2.0, .9, .8])
# the mason's mark: a reed. Strokes in face coordinates (x, z) in metres, in cutting order.
MC = np.array([.0, .02])
MARK = [((0, -.19), (0, .215)), ((0, -.04), (-.125, .14)), ((0, -.04), (.125, .14)), ((-.095, -.19), (.095, -.19))]
HOLE = np.array([.80, .24])

def fnoise(shape, sig, seed):
    """unit-variance gaussian-filtered noise; sig in voxels per axis, computed coarse where it can be"""
    r = np.random.default_rng(seed)
    ds = [max(1, int(s // 2.5)) for s in sig]
    sh = [int(np.ceil(n / d)) + 3 for n, d in zip(shape, ds)]
    a = ndi.gaussian_filter(r.standard_normal(sh).astype(np.float32), [s / d for s, d in zip(sig, ds)], mode='wrap')
    a = np.clip((a - a.mean()) / a.std(), -2.6, 2.6)
    for ax, d in enumerate(ds):
        if d > 1:
            x = np.arange(shape[ax]) / d; i = x.astype(int); f = (x - i).astype(np.float32)
            f = f * f * (3 - 2 * f)
            sl = [None] * 3; sl[ax] = slice(None)
            a = np.take(a, i, ax) * (1 - f[tuple(sl)]) + np.take(a, i + 1, ax) * f[tuple(sl)]
        else: a = np.take(a, np.arange(shape[ax]), ax)
    return a

def seg(px, pz, a, b):
    a = np.array(a) + MC; b = np.array(b) + MC; d = b - a
    t = np.clip(((px - a[0]) * d[0] + (pz - a[1]) * d[1]) / (d @ d), 0, 1)
    return np.hypot(px - a[0] - t * d[0], pz - a[1] - t * d[1])

class Stone:
    def __init__(s, vox=.005, lo=None, hi=None, seed=4):
        pad = .05
        s.v = vox; s.lo = np.array(lo if lo is not None else -S / 2 - pad); hi = np.array(hi if hi is not None else S / 2 + pad)
        s.n = tuple(int(np.ceil((h - l) / vox)) for l, h in zip(s.lo, hi))
        s.X, s.Y, s.Z = [(s.lo[i] + np.arange(s.n[i]) * vox).astype(np.float32).reshape([-1 if j == i else 1 for j in range(3)]) for i in range(3)]
        s.seed = seed; s.pit = None
        s.low = np.clip(fnoise(s.n, [.22 / vox] * 3, seed), -1.5, 1.5); s.mid = fnoise(s.n, [.045 / vox] * 3, seed + 1); s.fin = fnoise(s.n, [.009 / vox] * 3, seed + 2)

    def box(s, raw=0.):
        """raw=1: split from the bed. raw=0: dressed with a point chisel."""
        X, Y, Z = s.X, s.Y, s.Z
        a = (.003 + .020 * raw) * s.low + (.0006 + .009 * raw) * s.mid + (.0005 + .002 * raw) * s.fin
        q = [np.abs(X) - S[0] / 2, np.abs(Y) - S[1] / 2, np.abs(Z) - S[2] / 2]
        r = .006
        d = np.maximum(np.maximum(q[0], q[1]), q[2])
        # a whisper of rounding on the arrises
        m = [np.maximum(k + r, 0) for k in q]
        d = np.sqrt(m[0] ** 2 + m[1] ** 2 + m[2] ** 2) + np.minimum(d + r, 0) - r
        g = np.sin((X * .62 + Z * .78) * 330 + 2.5 * s.mid + 3 * s.low) * .5 + .5      # diagonal tool strokes
        patch = np.clip(s.low * .5 + .5, 0, .7)
        d = d + a + (1 - raw) * .0026 * g ** 2 * patch
        s.d = d.astype(np.float32); return s

    def chips(s, n=60, size=(.02, .075), seed=11, k=1., rag=0.):
        r = np.random.default_rng(seed); h = S / 2
        for _ in range(n):
            ax = r.choice(3, p=[.55, .22, .23]); c = np.array([r.choice([-1, 1]) * h[i] for i in range(3)])
            c[ax] = r.uniform(-h[ax], h[ax])
            R = r.uniform(*size) * r.uniform(.6, 1.6) * k; out = np.sign(c); out[ax] = 0; out = out + r.normal(0, .45, 3); out /= np.linalg.norm(out)
            c = c + out * R * r.uniform(.45, .8)
            i0 = np.maximum(((c - R * 1.6 - s.lo) / s.v).astype(int), 0); i1 = np.minimum(((c + R * 1.6 - s.lo) / s.v).astype(int) + 1, s.n)
            if (i1 <= i0).any(): continue
            sl = tuple(slice(a, b) for a, b in zip(i0, i1)); st = r.uniform(.6, 1.3, 3)
            dd = np.sqrt(((s.X[sl[0]] - c[0]) * st[0]) ** 2 + ((s.Y[:, sl[1]] - c[1]) * st[1]) ** 2 + ((s.Z[:, :, sl[2]] - c[2]) * st[2]) ** 2) - R
            dd = dd + .10 * R * s.mid[sl] + .004 * s.fin[sl]
            if rag: tl = r.normal(0, 1, 3); tl /= np.linalg.norm(tl); w = tl[0] * (s.X[sl[0]] - c[0]) + tl[1] * (s.Y[:, sl[1]] - c[1]) + tl[2] * (s.Z[:, :, sl[2]] - c[2]); dd = dd + rag * (.22 * R * s.mid[sl] + .0035 * s.fin[sl] + .10 * R * np.abs(((w / R * 2.6 + .35 * s.mid[sl]) % 2) - 1))          # broken, not scooped: conchoidal steps across the scar
            s.d[sl] = np.maximum(s.d[sl], -dd)
        return s

    def vugs(s, amt=1.):
        v = s.v
        n1 = fnoise(s.n, [.017 / v, .017 / v, max(.0042 / v, .8)], s.seed + 5); n2 = fnoise(s.n, [.007 / v, .007 / v, max(.0026 / v, .6)], s.seed + 6)
        band = fnoise(s.n, [.5 / v, .5 / v, .035 / v], s.seed + 7)
        band = np.clip(band, -1.2, .9); th1 = 2.15 - .42 * band; th2 = 2.4 - .5 * band
        f = np.maximum((n1 - th1) * .012, (n2 - th2) * .006) * amt
        s.pit = f; s.d = np.maximum(s.d, f); return s

    def mark(s, p=1., w=.017, depth=.022):
        """p in 0..4: how many strokes have been cut (fractional = chisel still travelling)"""
        for i, (a, b) in enumerate(MARK):
            q = min(max(p - i, 0), 1)
            if q <= 0: continue
            b2 = np.array(a) + (np.array(b) - np.array(a)) * q
            ds = seg(s.X, s.Z, a, b2) + .0011 * s.fin + .0009 * s.mid
            g = (s.Y + S[1] / 2) - depth * (1 - ds / w)     # V-groove from the front face
            s.d = np.maximum(s.d, -np.maximum(g, ds - w))
        return s

    def hole(s, c=HOLE, R=.062, dep=.13):
        """where the iron was dug out"""
        dd = np.sqrt((s.X - c[0]) ** 2 + ((s.Z - c[1]) * 1.12) ** 2 + ((s.Y + S[1] / 2) * R / dep) ** 2) - R + .010 * s.mid + .004 * s.fin
        s.d = np.maximum(s.d, -dd); return s

    def weather(s, r=.008, amt=1.):
        b = ndi.gaussian_filter(s.d, r / s.v); s.d = s.d * (1 - amt) + b * amt + .0004 * s.fin; return s

    def basin_sdf(s):
        """the fountain the block becomes: hollowed, with a rolled lip and a tapering belly. Front keeps its mark."""
        X, Y, Z = s.X, s.Y, s.Z
        zt = np.clip((Z + S[2] / 2) / S[2], 0, 1)                         # 0 bottom, 1 top
        belly = .075 * np.clip(1 - zt / .28, 0, 1) ** 2                   # taper to the foot
        neck = .026 * np.exp(-((zt - .795) / .028) ** 2)                  # fillet under the lip
        foot = 0.
        t = belly + neck + foot
        rc = .16
        qx = np.abs(X) - S[0] / 2 + t + rc + .012; qy = np.abs(Y) - S[1] / 2 + t + rc + .004
        out = np.sqrt(np.maximum(qx, 0) ** 2 + np.maximum(qy, 0) ** 2) + np.minimum(np.maximum(qx, qy), 0) - rc
        lipz = np.abs(zt - .90) / .10
        out = out + .018 * np.clip(lipz, 0, 1) ** 3 * (zt > .80)
        out = np.maximum(out, np.abs(Z) - S[2] / 2 + .012)
        bx = np.abs(X) - (S[0] / 2 - .13); by = np.abs(Y) - (S[1] / 2 - .13); rb = .11
        inn = np.sqrt(np.maximum(bx + rb, 0) ** 2 + np.maximum(by + rb, 0) ** 2) + np.minimum(np.maximum(bx + rb, by + rb), 0) - rb
        zz = (-S[2] / 2 + .20) - Z
        k = .09; h = np.clip(.5 + .5 * (inn - zz) / k, 0, 1); inn = inn * h + zz * (1 - h) + k * h * (1 - h)
        return np.maximum(out, -inn).astype(np.float32)

    def save(s, name):
        air, _ = ndi.label(s.d > 0); s.d = np.where((s.d > 0) & (air != air[0, 0, 0]), -.001, s.d).astype(np.float32)   # drop sealed bubbles
        d = s.d.copy()
        for ax in range(3):                        # closed at the volume's edge
            for e in (0, -1):
                sl = [slice(None)] * 3; sl[ax] = e; d[tuple(sl)] = np.maximum(d[tuple(sl)], s.v)
        V, F, N, _ = marching_cubes(d, 0, spacing=(s.v,) * 3)
        F = F[:, ::-1]
        idx = np.clip((V / s.v + .5).astype(int), 0, np.array(s.n) - 1); ii = tuple(idx.T)
        cav = ndi.gaussian_filter(s.d, .012 / s.v)[ii]                   # <0 in hollows, >0 on ridges
        pit = np.clip(s.pit[ii] / .004 + .5, 0, 1) if s.pit is not None else np.zeros(len(V), np.float32)
        np.savez(f'{OUT}/{name}.npz', v=(V + s.lo).astype(np.float32), f=F.astype(np.int32), cav=cav.astype(np.float32), pit=pit.astype(np.float32))
        print(name, len(V), len(F), flush=True); return s

def build(which):
    if which == 'raw': Stone().box(1.).chips(34, (.03, .085), 22).vugs(.6).save('raw')
    if which == 'dressed': Stone().box().chips(46, (.012, .045)).vugs().save('dressed')
    if which == 'marked': Stone().box().chips(46, (.012, .045)).vugs().mark(4).save('marked')
    if which == 'old': Stone().box().chips(46, (.012, .045)).vugs(1.1).mark(4).hole().chips(70, (.02, .10), 33).weather(.007).save('old')
    if which == 'basin':
        s = Stone().box().chips(20, (.012, .03)).vugs().mark(4)
        s.d = np.maximum(s.d, s.basin_sdf() + .0008 * s.fin + .0006 * s.mid); s.d = np.maximum(s.d, s.pit * .8); s.weather(.004).save('basin')
    if which == 'face':      # close-up window around the mark, 2 mm voxels
        Stone(.0022, (-.46, -.50, -.36), (.46, -.30, .36)).box().vugs().mark(4).save('face')

def walls(vox=.004):
    """its neighbours in the wall: three other blocks from the same quarry, only the side that shows, pits and chips cut as deep as on the hero"""
    for i, sd in enumerate((23, 57, 91)):
        q = Stone(vox, (-1.05, -.50, -.45), (1.05, -.30, .45), seed=sd).box().chips(90, (.008, .035), 100 + sd, rag=1.).chips(9, (.03, .07), 300 + sd, rag=1.).vugs(1.1)
        if i: q.weather(.0045, .7)
        q.save(f'wall_{i}')

def arch(vox=.0048, R=3., D=.95, w=.165):
    """the wedge stones of the arch under the block, three of them, sculpted straight and then bent to the curve; the middle of the arch is the origin"""
    global S
    S0 = S
    for i, sd in enumerate((31, 64, 88)):
        S = np.array([w * (R + D / 2) - .009, .92, D - .004]); h = S / 2 + .03; q = Stone(vox, -h, h, seed=sd).box().chips(40, (.007, .030), 500 + sd, rag=1.).chips(5, (.025, .06), 700 + sd, rag=1.).vugs(1.1)
        if i: q.weather(.0045, .7)
        q.save(f'arch_{i}'); fn = f'{OUT}/arch_{i}.npz'; z = dict(np.load(fn)); v = z['v']; r = R + D / 2 + v[:, 2]; a = v[:, 0] / (R + D / 2); z['v'] = np.stack([r * np.sin(a), v[:, 1] - .01, r * np.cos(a)], 1).astype(np.float32); np.savez(fn, **z)
    S = S0

def face_series(part=0, of=1):
    s = Stone(.0025, (-.70, -.50, -.40), (.70, -.38, .40)).box(); b = s.d.copy()
    for i in range(21):
        if i % of != part: continue
        s.d = b.copy(); s.vugs().mark(i / 20 * 4).save(f'face_p{i:02d}')

if __name__ == '__main__':
    if sys.argv[1] == 'walls': walls(); sys.exit()
    if sys.argv[1] == 'arch': arch(); sys.exit()
    if sys.argv[1] == 'series': face_series(int(sys.argv[2]), int(sys.argv[3])); sys.exit()
    for w in sys.argv[1:]: build(w)
