"""Per-shot atmosphere and grade, applied in the darkroom. fn(img, Z, cam, frame, seconds, N) -> (img, grade)"""
from comp import *

def field(n, lo, hi, seed): return np.random.default_rng(seed).uniform(lo, hi, (n, 3))

def wrap(P, lo, hi): lo, hi = np.array(lo), np.array(hi); return lo + np.mod(P - lo, hi - lo)

def shafts(img, Z, cam, t, col, amt, ang=.35, seed=2, scale=1.4, top=1.0, zfar=6.):
    H, W = Z.shape; q = noise2(512, seed, 1.3); y, x = np.mgrid[0:H, 0:W].astype(np.float32); u = (x + y * ang) / W * 260 * scale
    a = cv2.remap(q, (u + t * 5) % 511, np.full_like(u, (40 + t * 4) % 511), cv2.INTER_LINEAR) * cv2.remap(q, (u * .37 + 200 - t * 3) % 511, np.full_like(u, (300 + t * 2.5) % 511), cv2.INTER_LINEAR)
    a = np.clip((a - .18) * 4.2, 0, 1) ** 1.4 * np.clip(1 - y / H * top, 0, 1) ** 1.1 * np.clip(Z / zfar, 0, 1)
    return img + a[..., None] * np.array(col, np.float32) * amt

def _under(img, Z, cam, f, t, N, seed=0):
    img = haze(img, Z, cam, (.035, .15, .145), .30, start=.3); img = shafts(img, Z, cam, t, (.45, .95, .78), .34)
    lo, hi = (-2.2, -1.2, -.2), (2.2, 5, 2.4); P = wrap(field(1500, lo, hi, 5 + seed) + np.array([.015, .02, -.075]) * t + .03 * np.sin(t * .7 + np.arange(1500))[:, None], lo, hi)
    r = np.random.default_rng(1).uniform(.0016, .0052, 1500); return splat(img, Z, cam, P, r, (.95, 1.05, .88), .75, sprite='dot', soft=3)

def s02(img, Z, cam, f, t, N):
    return _under(img, Z, cam, f, t, N), dict(exp=.86, sat=.95, vig=.5, contrast=1.08, fade=max(0, 1 - t / 1.2))
def s23(img, Z, cam, f, t, N):
    e = max(0, (t - (N / 24 - 1.4)) / 1.3); return _under(img, Z, cam, f, t + 50, N, 3), dict(exp=.86, sat=.95, vig=.5, contrast=1.08, fade=min(1, e))
def s03(img, Z, cam, f, t, N):
    img = haze(img, Z, cam, (.04, .17, .16), .36, start=1.9); img = shafts(img, Z, cam, t, (.55, 1., .85), .35, zfar=5.)
    n = 1800; lo, hi = (-2, -1.2, 0), (2, 1.6, 2.6); base = cam.pos[2] - 1.0
    P = wrap(field(n, lo, hi, 5) + np.array([.02, 0, -.9]) * t - np.array([0, 0, cam.pos[2]]), lo, hi) + np.array([0, 0, base])
    img = splat(img, Z, cam, P, np.random.default_rng(1).uniform(.0015, .005, n), (1., 1.02, .86), .7, sprite='dot', soft=2)
    return img, dict(exp=.88, vig=.45, contrast=1.08)

def s04(img, Z, cam, f, t, N):
    from shots_const import BLOWS04
    out = max(0, (t - 6.15) / .7); g = dict(exp=.95 + 5 * out ** 2, bloom=dict(thr=.8, amt=.30, hal=.22), contrast=1.05)
    P = []; D = []; R = []
    for i, b in enumerate(BLOWS04):
        a = t - b
        if 0 <= a < 2.2:
            r = np.random.default_rng(i); n = 26 + 10 * i; p = np.stack([r.normal(0, .05, n), r.uniform(-.25, 0, n), r.uniform(-.5 + .8 - i * .12, 1., n)], 1); v = np.stack([r.normal(0, .10, n), r.uniform(-.35, -.05, n), r.uniform(-.1, .05, n)], 1)
            P.append(p + v * a * np.exp(-a * .6)); R.append(r.uniform(.03, .11, n) * (1 + a)); D.append(np.full(n, .10 * np.exp(-a * 1.3)))
    if P: 
        P = np.concatenate(P); img = splat(img, Z, cam, P, np.concatenate(R), (1.1, .78, .45), np.concatenate(D), np.arange(len(P)))
    return img, g

def s07(img, Z, cam, f, t, N):
    from shots_const import BLOW07; import stone as ST
    img = haze(img, Z, cam, (.75, .60, .42), .03)
    P = []; R = []; D = []; C = []; S = []; Rc = []
    for i, b in enumerate(BLOW07):
        a = t - b
        if a < 0 or a > 1.6: continue
        q = min((i + 1) / 20 * 4, 3.99); k = int(q); A_, B_ = [np.array(x) for x in ST.MARK[k]]; c = A_ + (B_ - A_) * (q - k) + ST.MC; r = np.random.default_rng(i)
        n = 9; p = np.array([c[0], -.46, c[1]]); v = np.stack([r.normal(-.05, .10, n), r.uniform(-.22, -.03, n), r.uniform(-.10, .10, n)], 1)
        P.append(p + v * (1 - np.exp(-a * 3)) / 3 * 1.5 + np.array([-.02, 0, -.05]) * a); R.append(r.uniform(.018, .05, n) * (1 + 1.6 * a)); D.append(np.full(n, .20 * np.exp(-a * 2.6)))
        m = 16; v = np.stack([r.normal(0, .55, m), r.uniform(-1.3, -.2, m), r.uniform(-.2, 1.1, m)], 1); C.append(p + v * a * .8 + np.array([0, 0, -4.9]) * a * a); Rc.append(r.uniform(.0005, .0019, m))
    if P: P = np.concatenate(P); img = splat(img, Z, cam, P, np.concatenate(R), (1.05, .86, .62), np.concatenate(D), np.arange(len(P)))
    if C: img = splat(img, Z, cam, np.concatenate(C), np.concatenate(Rc), (1.1, .92, .70), 1., sprite='dot', soft=4)
    P = wrap(field(170, (-.7, -1.2, -.5), (.7, -.46, .5), 3) + np.array([.02, .01, -.012]) * t, (-.7, -1.2, -.5), (.7, -.46, .5)); img = splat(img, Z, cam, P, .0007, (1.4, 1.05, .7), .6, sprite='dot', soft=4)
    return img, dict(exp=.95, temp=.03, contrast=1.06)

def dir_to_sun(v): return -np.array(v, np.float32)

def s06(img, Z, cam, f, t, N):
    img = haze(img, Z, cam, (.95, .66, .42), .0075, h0=0, hfall=6., sun=(.93, .42, .24), suncol=(1.6, .85, .35), sunp=8, sunamt=.8, noise=.5, t=t)
    r = np.random.default_rng(3); n = 46; P = np.stack([r.uniform(-24, 24, n), r.uniform(8, 48, n), r.uniform(.3, 2.2, n)], 1) + np.array([.35, 0, .03]) * t; img = splat(img, Z, cam, P, r.uniform(1.6, 4.5, n), (1.25, .82, .48), r.uniform(.05, .15, n), np.arange(n), rot=r.uniform(0, 6, n) + t * .03)
    P = wrap(field(260, (-3, -2, 0), (4, 6, 4), 3) + np.array([.10, .02, -.01]) * t, (-3, -2, 0), (4, 6, 4)); img = splat(img, Z, cam, P, .0022, (2., 1.2, .6), .7, sprite='dot', soft=4)
    return img, dict(exp=1.0, contrast=1.04, bloom=dict(thr=1.0, amt=.14, hal=.12), fade=max(0, 1 - t / .5))

def s08a(img, Z, cam, f, t, N):
    img = haze(img, Z, cam, (.55, .62, .70), .004)
    a = t - 4.3
    if a > 0:
        r = np.random.default_rng(2); n = 60; p = np.stack([r.uniform(-1., 1., n), np.full(n, -.47), np.full(n, -.40)], 1); v = np.stack([r.normal(0, .12, n), r.uniform(-.5, -.1, n), r.uniform(-.12, .10, n)], 1)
        img = splat(img, Z, cam, p + v * (1 - np.exp(-a * 3)) * .8 + np.array([0, 0, -.06]) * a, r.uniform(.05, .13, n) * (1 + a), (1.0, .88, .70), .30 * np.exp(-a * 1.5), np.arange(n))
    P = wrap(field(120, (-1.6, -2, -1), (1.6, -.5, 1.4), 3) + np.array([.05, .02, -.03]) * t, (-1.6, -2, -1), (1.6, -.5, 1.4)); img = splat(img, Z, cam, P, .0012, (1.3, 1.1, .85), .6, sprite='dot', soft=4)
    return img, dict(exp=.95, contrast=1.05)

def s08(img, Z, cam, f, t, N):
    img = haze(img, Z, cam, (.70, .66, .60), .0022, h0=0, hfall=22., noise=.4, t=t * 4)
    r = np.random.default_rng(3); n = 40; import colosseum_lite as CL
    P0, T0, N0 = CL.P0, CL.T0, CL.N0; u = r.uniform(-45, 45, n); d = r.uniform(4, 40, n); P = P0 + T0 * (np.mod(u + t * 9 + 45, 90) - 45)[:, None] + N0 * d[:, None] + np.array([0, 0, 1.]) * r.uniform(.5, 4, n)[:, None]
    img = splat(img, Z, cam, P, r.uniform(3, 8, n), (.95, .80, .60), r.uniform(.05, .16, n) * np.clip(1.25 - t / 9, .15, 1), np.arange(n), rot=r.uniform(0, 6, n) + t * .4)
    return img, dict(exp=.92, contrast=1.05, sat=1.02)

def s09(img, Z, cam, f, t, N):
    img = haze(img, Z, cam, (.55, .44, .30), .0026)
    r = np.random.default_rng(3); n = 26; P = np.stack([r.uniform(-20, 24, n), r.uniform(-12, 14, n), r.uniform(.5, 5, n)], 1) + np.array([.5, .2, .05]) * t; img = splat(img, Z, cam, P, r.uniform(4, 9, n), (1.1, .88, .58), r.uniform(.03, .09, n), np.arange(n), rot=r.uniform(0, 6, n) + t * .05)
    return img, dict(exp=1.15, contrast=1.16)

def _sanddust(img, Z, cam, t, events, col=(1.05, .80, .50)):
    for i, (b, x, y, k) in enumerate(events):
        a = t - b
        if 0 <= a < 3: r = np.random.default_rng(i); n = int(26 * k); p = np.stack([x + r.normal(0, .25, n), y + r.normal(0, .2, n), r.uniform(.02, .3, n)], 1); v = np.stack([r.normal(0, .8, n), r.normal(.25, .5, n), r.uniform(.1, .5, n)], 1); img = splat(img, Z, cam, p + v * (1 - np.exp(-a * 2.2)) / 2.2 * 1.6, r.uniform(.12, .36, n) * (1 + 1.1 * a), col, .22 * np.exp(-a * 1.35), np.arange(n))
    return img

def s10(img, Z, cam, f, t, N):
    img = _sanddust(img, Z, cam, t, [(1.5, 0, 0, 1), (2.6, -1.4, 0, .7), (3.05, -.6, 0, 1.2), (4.5, 1.6, 0, .6), (5.3, .4, 0, 1.1), (6.45, 0, 0, 1.4), (7.35, 1.6, 0, 1.5), (8.1, 1.6, 0, 1.2)])
    return img, dict(exp=.98, contrast=1.10, vig=.38)

def s10b(img, Z, cam, f, t, N):
    img = _sanddust(img, Z, cam, t + 1.2, [(0, 1.2, 0, 2.), (.4, 1.6, .3, 1.4)])
    r = np.random.default_rng(8); n = 24; P = np.stack([np.mod(r.uniform(-9, 9, n) + t * .55 + 9, 18) - 9, r.uniform(-2, 9, n), r.uniform(.1, .5, n)], 1); img = splat(img, Z, cam, P, r.uniform(.7, 1.8, n), (1.1, .76, .44), r.uniform(.03, .08, n), np.arange(n))
    return img, dict(exp=.90, contrast=1.12, vig=.42, fade=max(0, (t - (N / 24 - 1.0)) / 1.0))
