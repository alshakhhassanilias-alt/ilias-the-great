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

def _silt(img, Z, cam, a, c, R, n, amt, seed):
    """the fine stuff a landing lifts off the bed: rolls outward, rises a little, hangs, thins"""
    if a <= 0 or amt * np.exp(-a * .55) < .004: return img
    r = np.random.default_rng(seed); an = r.uniform(0, 6.283, n); sp = r.uniform(.35, 1., n); g = (1 - np.exp(-1.9 * a)); k = R * (.55 + 1.25 * sp * g)
    P = np.stack([c[0] + np.cos(an) * k, c[1] + np.sin(an) * k * .8, c[2] + R * (.10 + .55 * r.uniform(0, 1, n) * g + .10 * a * sp)], 1)
    return splat(img, Z, cam, P, R * r.uniform(.28, .60, n) * (1 + .9 * g + .12 * a), (.46, .60, .48), amt * np.clip(a / .12, 0, 1) * np.exp(-a * .55) * r.uniform(.5, 1., n), np.arange(n), rot=r.uniform(0, 6, n) + .25 * a)

def s02(img, Z, cam, f, t, N):
    from shots_const import LEAF02, LAND02
    img = _silt(img, Z, cam, t + 1 / 24 - LAND02, LEAF02, .13, 46, .085, 3)
    return _under(img, Z, cam, f, t, N), dict(exp=.86, sat=.95, vig=.5, contrast=1.08, fade=max(0, 1 - t / 1.2))
def s23(img, Z, cam, f, t, N):
    from shots_const import GRAIN23, LAND23
    img = _silt(img, Z, cam, t + 1 / 24 - LAND23, GRAIN23, .042, 34, .08, 5)
    e = max(0, (t - (N / 24 - 1.4)) / 1.3); return _under(img, Z, cam, f, t + 50, N, 3), dict(exp=.86, sat=.95, vig=.5, contrast=1.08, fade=min(1, e))
def s03(img, Z, cam, f, t, N):
    img = haze(img, Z, cam, (.04, .17, .16), .36, start=1.9); img = shafts(img, Z, cam, t, (.55, 1., .85), .35, zfar=5.)
    n = 1800; lo, hi = (-2, -1.2, 0), (2, 1.6, 2.6); base = cam.pos[2] - 1.0
    P = wrap(field(n, lo, hi, 5) + np.array([.02, 0, -.9]) * t - np.array([0, 0, cam.pos[2]]), lo, hi) + np.array([0, 0, base])
    img = splat(img, Z, cam, P, np.random.default_rng(1).uniform(.0015, .005, n), (1., 1.02, .86), .7, sprite='dot', soft=2)
    return img, dict(exp=.88, vig=.45, contrast=1.08)

def s04(img, Z, cam, f, t, N):
    from shots_const import BLOWS04, crack04
    out = max(0, (t - 6.15) / .7); lit_ = float(np.clip((t - 5.5) / .7, 0, 1)); g = dict(exp=.95 + 5 * out ** 2, bloom=dict(thr=.8, amt=.30, hal=.22 * (1 - .7 * min(1, out)), hue=.25 + .40 * lit_), contrast=1.05, white=.25 + .55 * lit_)
    P = []; D = []; R = []; G = []; GR = []
    lit = [.16, .22, .32, .5, .8, 1., 1.]          # dust shows only as brightly as the crack that lights it
    for i, b in enumerate(BLOWS04):
        a = t - b
        if 0 <= a < 2.2:
            r = np.random.default_rng(i); n = 26 + 10 * i; z = r.uniform(.45 - i * .13, .95, n); p = np.stack([crack04(z) + r.normal(0, .022, n), r.uniform(-.12, 0, n), z], 1); v = np.stack([r.normal(0, .11, n), r.uniform(-.35, -.05, n), r.uniform(-.16, .02, n)], 1)
            P.append(p + v * a * np.exp(-a * .6)); R.append(r.uniform(.02, .075, n) * (1 + 1.2 * a)); D.append(np.full(n, .11 * lit[i] * np.exp(-a * 1.5)))
            n = 34 + 22 * i; z = r.uniform(.5 - i * .15, .9, n); x = r.normal(0, 1, n); v = np.stack([x * .16, -r.uniform(.1, .6, n), r.uniform(-.2, .35, n)], 1)          # grit, thrown out and falling through the light
            q = np.stack([crack04(z), z * 0 - .01, z], 1) + v * a; q[:, 2] -= 4.9 * a * a; G.append(q); GR.append(r.uniform(.0007, .0024, n) * np.clip(1.15 - a, 0, 1))
    if P:
        P = np.concatenate(P); img = splat(img, Z, cam, P, np.concatenate(R), (1.1, .78, .45), np.concatenate(D), np.arange(len(P)))
        G = np.concatenate(G); near = np.exp(-np.abs(G[:, 0] - crack04(G[:, 2])) / .10)[:, None]; img = splat(img, Z, cam, G, np.concatenate(GR), np.array([1.5, 1.0, .5]) * near, .9, sprite='dot', soft=2)
    return img, g

def s07(img, Z, cam, f, t, N):
    from shots_const import BLOW07; import carve as CV
    img = haze(img, Z, cam, (.75, .60, .42), .03)
    P = []; R = []; D = []; C = []; S = []; Rc = []
    for i, b in enumerate(BLOW07):
        a = t - b
        if a < 0 or a > 1.6: continue
        c = CV.spot(*CV.done(i + 1)); r = np.random.default_rng(i)
        n = 9; p = np.array([c[0], -.46, c[2]]); v = np.stack([r.normal(-.05, .10, n), r.uniform(-.22, -.03, n), r.uniform(-.10, .10, n)], 1)
        P.append(p + v * (1 - np.exp(-a * 3)) / 3 * 1.5 + np.array([-.02, 0, -.05]) * a); R.append(r.uniform(.022, .05, n) * (1 + 2.4 * a)); D.append(np.full(n, .060 * min(1, a / .06) * np.exp(-a * 2.2)))
        m = 16; v = np.stack([r.normal(0, .55, m), r.uniform(-1.3, -.2, m), r.uniform(-.2, 1.1, m)], 1); C.append(p + v * a * .8 + np.array([0, 0, -4.9]) * a * a); Rc.append(r.uniform(.0005, .0019, m))
    if P: P = np.concatenate(P); img = splat(img, Z, cam, P, np.concatenate(R), (.70, .57, .41), np.concatenate(D), np.arange(len(P)))
    if C: img = splat(img, Z, cam, np.concatenate(C), np.concatenate(Rc), (.80, .67, .50), 1., sprite='dot', soft=4)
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
    return img, dict(exp=.95, contrast=1.05, bloom=dict(hal=.03, hue=1.))          # no red in the dark gap

def s08(img, Z, cam, f, t, N):
    img = haze(img, Z, cam, (.70, .66, .60), .0022, h0=0, hfall=22., noise=.4, t=t * 4)
    r = np.random.default_rng(3); n = 40; import colosseum_lite as CL
    P0, T0, N0 = CL.P0, CL.T0, CL.N0; u = r.uniform(-45, 45, n); d = r.uniform(4, 40, n); P = P0 + T0 * (np.mod(u + t * 9 + 45, 90) - 45)[:, None] + N0 * d[:, None] + np.array([0, 0, 1.]) * r.uniform(.5, 4, n)[:, None]
    img = splat(img, Z, cam, P, r.uniform(3, 8, n), (.95, .80, .60), r.uniform(.05, .16, n) * np.clip(1.25 - t / 9, .15, 1), np.arange(n), rot=r.uniform(0, 6, n) + t * .4)
    return img, dict(exp=.92, contrast=1.05, sat=1.02, bloom=dict(hal=.03, hue=1.))

def s09(img, Z, cam, f, t, N):
    img = haze(img, Z, cam, (.55, .44, .30), .0013)
    r = np.random.default_rng(3); n = 26; P = np.stack([r.uniform(-20, 24, n), r.uniform(-12, 14, n), r.uniform(.5, 5, n)], 1) + np.array([.5, .2, .05]) * t; img = splat(img, Z, cam, P, r.uniform(4, 9, n), (1.1, .88, .58), r.uniform(.03, .09, n), np.arange(n), rot=r.uniform(0, 6, n) + t * .05)
    img = _sanddust(img, Z, cam, t, [(1.45, .64, -2.45, .4), (3.25, -1.0, -1.3, .5), (3.35, 2.1, -2.6, .45), (4.95, 1., -1.75, .4)])
    return img, dict(exp=.92, contrast=1.14, white=.35)

def _sanddust(img, Z, cam, t, events, col=(1.05, .80, .50)):
    for i, (b, x, y, k) in enumerate(events):
        a = t - b
        if 0 <= a < 3: r = np.random.default_rng(i); n = int(26 * k); p = np.stack([x + r.normal(0, .25, n), y + r.normal(0, .2, n), r.uniform(.02, .3, n)], 1); v = np.stack([r.normal(0, .8, n), r.normal(.25, .5, n), r.uniform(.1, .5, n)], 1); img = splat(img, Z, cam, p + v * (1 - np.exp(-a * 2.2)) / 2.2 * 1.6, r.uniform(.12, .36, n) * (1 + 1.1 * a), col, .22 * np.exp(-a * 1.35), np.arange(n))
    return img

def s10(img, Z, cam, f, t, N):
    img = _sanddust(img, Z, cam, t, [(1.45, .72, .2, .55), (3.0, -.35, .25, .6), (3.12, -1.3, -.2, .35), (3.5, 1.45, .15, .45), (5.25, .85, .1, .6), (5.4, -1.6, -.2, .35), (6.4, .42, .15, .7), (6.6, 1.5, 0, .45), (7.35, 1.6, 0, 1.3), (7.36, 1.9, .75, .35), (8.1, 1.6, 0, .9)])
    return img, dict(exp=.98, contrast=1.10, vig=.38)

def s10b_pre(img, Z, cam):
    # the sun in the wet wound and on the thigh is far brighter than the skin and clips to plain white: keep it a wet red shine
    W = cam.world(Z)[0]; mx = img.max(-1); st = lambda v, lo, hi: (lambda u: u * u * (3 - 2 * u))(np.clip((v - lo) / (hi - lo), 0, 1))
    k = sum(1 - st(np.linalg.norm(W - np.array(c, np.float32), axis=-1), r * .7, r) for c, r in (((2.835, -.326, .238), .11), ((2.31, -.325, .325), .11))) * st(mx, .95, 1.45) * st(img[..., 1] / np.maximum(img[..., 0], 1e-4), .49, .58)
    k = cv2.GaussianBlur(cv2.dilate(k.astype(np.float32), np.ones((5, 5))), (0, 0), 1.)              # its soft rim too
    wet = np.array([.27, .030, .018]) + (cv2.GaussianBlur(np.clip((mx - 2.2) / 1.6, 0, 1), (0, 0), .7) * .34)[..., None] * np.array([1., .50, .34]); return (img + (wet - img) * k[..., None]).astype(np.float32)

def s10b(img, Z, cam, f, t, N):
    img = _sanddust(img, Z, cam, t + 1.2, [(0, 1.2, 0, 2.), (.4, 1.6, .3, 1.4)])
    r = np.random.default_rng(8); n = 24; P = np.stack([np.mod(r.uniform(-9, 9, n) + t * .55 + 9, 18) - 9, r.uniform(-2, 9, n), r.uniform(.1, .5, n)], 1); img = splat(img, Z, cam, P, r.uniform(.7, 1.8, n), (1.1, .76, .44), r.uniform(.03, .08, n), np.arange(n))
    return img, dict(exp=.90, contrast=1.12, vig=.42, fade=max(0, (t - (N / 24 - 1.0)) / 1.0))

def dots(img, Z, cam, t, n, lo, hi, vel, r, col, a, seed=3, wob=.0):
    P = wrap(field(n, lo, hi, seed) + np.array(vel) * t, lo, hi); P = P + wob * np.sin(t * 1.3 + np.arange(n) * 1.7)[:, None] if wob else P
    return splat(img, Z, cam, P, r, col, a, sprite='dot', soft=4)

def dust(img, Z, cam, t, n, lo, hi, vel, r, col, a, seed=3):
    """motes that shine only as much as the light around them: bright in a sunbeam, all but gone in the shade"""
    P = wrap(field(n, lo, hi, seed) + np.array(vel) * t, lo, hi); H, W = Z.shape; k = 8
    L = cv2.GaussianBlur(cv2.resize(img.mean(-1), (W // k, H // k), interpolation=cv2.INTER_AREA), (0, 0), 24 / k * W / 1920); x, y, z = cam.project(P)
    X = np.clip(np.nan_to_num(x) / k, 0, W // k - 1).astype(int); Y = np.clip(np.nan_to_num(y) / k, 0, H // k - 1).astype(int); q = np.clip((L[Y, X] - .03) / .40, 0, 1)
    return splat(img, Z, cam, P, r, np.array(col)[None] * q[:, None], a * q, sprite='dot', soft=4)

def s01(img, Z, cam, f, t, N):
    img = haze(img, Z, cam, (.42, .36, .36), .0034, h0=0, hfall=14, sun=(.30, .95, .10), suncol=(1.5, .62, .30), sunp=10, sunamt=.75, noise=.4, t=t)
    r = np.random.default_rng(3); n = 210; y = r.uniform(0, 1, n) ** 1.6 * 55 + 2.6; P = np.stack([r.uniform(-1, 1, n) * (4 + y * .9), y, r.uniform(.0, 1, n) ** 2 * (.3 + y * .030)], 1); P[:, 0] += t * .16 + .2 * np.sin(t * .3 + np.arange(n)); P[:, 2] += .05 * np.mod(t + np.arange(n) * .37, 7) / 7 * 5
    sun = np.exp(-((P[:, 0] / P[:, 1] - .30) / .42) ** 2)[:, None]; col = np.array([.50, .45, .48]) + sun * np.array([1.0, .52, .24]); life = np.sin(np.pi * np.mod(t + np.arange(n) * .37, 7) / 7)
    img = splat(img, Z, cam, P, .5 + y * .075, col, r.uniform(.14, .44, n) * (.35 + .65 * life), np.arange(n), rot=r.uniform(0, 6, n) + t * .06 * r.choice([-1, 1], n), soft=1.2)
    return img, dict(exp=.66, contrast=1.10, sat=1.02, bloom=dict(thr=.9, amt=.16, hal=.12), fade=max(0, 1 - t / 2.2))

def s11(img, Z, cam, f, t, N):
    img = haze(img, Z, cam, (.60, .62, .64), .006); sn = np.clip((t - 8.5) / .6, 0, 1) * np.clip((11.6 - t) / 1.2, 0, 1)
    if sn > 0:
        n = 2600; g = np.random.default_rng(5); lo, hi = np.array((-2.6, -2.1, -1.6)), np.array((2.6, -.47, 2.2)); u = g.random(n); vz = g.uniform(.65, 1.45, n); vx = .35 + g.normal(0, .16, n); ph = g.uniform(0, 6.28, (n, 2)); size = .0013 + .0042 * g.random(n) ** 2.6; m = u < sn; S = 5      # flakes of every size, each tumbling at its own pace, drawn as long as the shutter was open
        for k in range(S):
            a = t * 3.0 + (k / (S - 1) - .5) * .0058; P = wrap(field(n, lo, hi, 5) + np.stack([vx * a, .05 * a + 0 * vx, -vz * a], 1), lo, hi) + np.stack([.035 * np.sin(a * 2.1 + ph[:, 0]), .03 * np.cos(a * 1.7 + ph[:, 1]), 0 * a + 0 * vx], 1)
            img = splat(img, Z, cam, P[m], size[m], (.95, 1.0, 1.08), .26 + .14 * u[m], sprite='dot', soft=3)
    return img, dict(exp=1.02, contrast=1.08, sat=1.04, fade=max(0, (t - (N / 24 - .9)) / .9))

def _embers(img, Z, cam, t, lo, hi, n, v=(.15, 0, .9), seed=4, r=.0045, col=(14, 4.2, .7)):
    q = np.random.default_rng(seed).random(n); P = wrap(field(n, lo, hi, seed) + np.array(v) * t * (.6 + q[:, None]), lo, hi); P += np.stack([np.sin(t * 2.3 + q * 40), np.cos(t * 1.7 + q * 60), 0 * q], 1) * .09; h = (P[:, 2] - lo[2]) / (hi[2] - lo[2]); a = np.clip(1.25 - h * (1 + q), 0, 1) * (.55 + .45 * np.sin(t * 13 + q * 90)) * np.clip(h * 8, 0, 1)
    return splat(img, Z, cam, P, r * (.5 + q), np.array(col), a, sprite='dot', soft=6, add=True)

def _sparks(img, Z, cam, t, org, spread, n, dur, poke, seed=9, r=.0034, col=(15, 4.6, .75)):
    """sparks thrown out of a fire: born in the flames, lifted by the heat, tossed about, cooling to red; each one a short streak, as long as the shutter was open"""
    g = np.random.default_rng(seed); b = g.uniform(-2.6, dur, n); u = g.random(n); push = .5 - .5 * np.cos(b * poke); keep = u < .28 + .72 * push ** 3; L = g.uniform(.5, 2.6, n) ** 1.15; P0 = np.array(org) + (g.random((n, 3)) - .5) * np.array(spread); v = np.stack([g.normal(0, .42, n), -g.uniform(.05, .95, n), g.uniform(.5, 1.7, n)], 1); w = g.uniform(.5, 1.5, n); ph = g.uniform(0, 6.3, (n, 6)); fq = g.uniform(3., 11., (n, 6)); am = g.uniform(.012, .055, (n, 1)); S = 9
    size = r * (.35 + .95 * g.random(n) ** 2.2); hot = g.uniform(.5, 1.3, n)
    for k in range(S):
        a = t + (k / (S - 1) - .5) / 45 - b; m = keep & (a > 0) & (a < L)
        if not m.any(): continue
        a = np.maximum(a, 0)[:, None]; q = P0 + v * (1 - np.exp(-1.5 * a)) / 1.5 + np.stack([.10 * a[:, 0] ** 1.3, 0 * a[:, 0], w * a[:, 0]], 1) + am * np.stack([np.sin(fq[:, j] * a[:, 0] + ph[:, j]) + .5 * np.sin(2.3 * fq[:, j + 3] * a[:, 0] + ph[:, j + 3]) for j in range(3)], 1) * np.minimum(a * 2, 1); q[:, 2] = np.maximum(q[:, 2], .03); f = np.clip(1 - a[:, 0] / L, 0, 1)
        c = np.array(col)[None] * np.stack([f ** .5, f ** 1.1, f ** 1.8], 1) * hot[:, None]; img = splat(img, Z, cam, q[m], size[m], c[m], (np.minimum(a[:, 0] * 14, 1) * .44 * np.sin(np.pi * (k + .7) / (S + .4)))[m], sprite='dot', soft=6, add=True)
    return img

def s12(img, Z, cam, f, t, N):
    from shots_const import OUT12, HIT12
    img = haze(img, Z, cam, (.10, .055, .025), .10); img = _embers(img, Z, cam, t, (-1.2, -1.6, -.4), (.6, -.7, 1.1), 26, r=.0022, col=(9, 2.8, .5))
    for i, b in enumerate(HIT12 + [OUT12]):
        a = t - b
        if 0 <= a < 1.6:
            r = np.random.default_rng(i); n = 14 if i < len(HIT12) else 30; p = np.stack([.80 + r.normal(0, .05, n), np.full(n, -.48), .24 + r.normal(0, .05, n)], 1); v = np.stack([r.normal(0, .16, n), r.uniform(-.35, -.05, n), r.uniform(-.2, .12, n)], 1)
            img = splat(img, Z, cam, p + v * (1 - np.exp(-a * 3)) * .7 + np.array([0, 0, -.08]) * a, r.uniform(.03, .08, n) * (1 + a), (1.0, .50, .20), .12 * np.exp(-a * 2), np.arange(n)); m = 26; v = np.stack([r.normal(-.1, .5, m), r.uniform(-1.4, -.2, m), r.uniform(-.2, 1., m)], 1)
            img = splat(img, Z, cam, np.array([.80, -.48, .24]) + v * a * .8 + np.array([0, 0, -4.9]) * a * a, r.uniform(.001, .004, m), (1.4, .7, .3), 1., sprite='dot', soft=4)
    return img, dict(exp=1.28, contrast=1.10, sat=.95, vig=.45, bloom=dict(thr=.7, amt=.16, hal=.16))

_Q = {}
def _dust13(i):
    """one frame of the simulated dust, and the sun that is left inside it"""
    import dust as DU
    if i not in _Q:
        for k in list(_Q):
            if abs(k - i) > 2: del _Q[k]
        D = (np.load(f'{DU.OUT}/{i:04d}.npz')['D'].astype(np.float32) / 255) ** 2 * 4; g_ = ndi.gaussian_filter(D[:, :, :14], (1., 1., 1.6)); k_ = np.clip((np.arange(14) - 6) / 7., 0, 1); D[:, :, :14] = D[:, :, :14] * k_ + g_ * (1 - k_); s = np.array([-.75, .55, .48]); s /= np.linalg.norm(s); L = np.zeros(tuple(n // 2 for n in D.shape), np.float32); DU.light(D, s.astype(np.float32), 2.4, .36 * DU.DX / DU.UP, L); _Q[i] = (D, L)
    return _Q[i]

SIG13 = float(__import__('os').environ.get('SIG13', .085))
def s13(img, Z, cam, f, t, N):
    import collapse as CO, dust as DU; from colosseum_lite import frame_of
    P0, T0, N0 = frame_of(CO.MID); B = np.stack([T0, N0, [0, 0, 1.]], 1); i = int(np.clip(round(f - 1), 0, 225)); D, L = _dust13(i); z = ZA[0] if ZA[0] is not None and ZA[0].shape == Z.shape else Z
    d = np.stack(np.broadcast_arrays((np.arange(Z.shape[1])[None] + .5 - cam.w / 2) / cam.f, -(np.arange(Z.shape[0])[:, None] + .5 - cam.h / 2) / cam.f, np.float64(-1)), -1) @ (cam.m[:3, :3].T @ B); o = (cam.pos - P0) @ B; cell = DU.DX / DU.UP
    # what stands in the shadow of the cloud darkens
    W_ = (o + d * np.minimum(Z, 400)[..., None] - DU.LO) / cell / 2 - .5; ins = ((W_ > -1) & (W_ < np.array(L.shape))).all(-1); l = ndi.map_coordinates(L, np.moveaxis(W_, -1, 0), order=1, mode='nearest'); img = img * (1 - .55 * (1 - np.where(ins, l, 1)))[..., None].astype(np.float32)
    img = haze(img, Z, cam, (.62, .57, .50), .0022, h0=0, hfall=25); c = np.zeros(img.shape, np.float32); T = np.zeros(Z.shape, np.float32); j = np.random.default_rng(int(f)).random(Z.shape).astype(np.float32)
    DU.march(D, L, o, d.astype(np.float64), z.astype(np.float64), 0., DU.LO, cell, SIG13, .55, j, np.array([.86, .68, .47]), np.array([.170, .160, .150]), np.array([.035, .029, .021]), c, T); s = .9
    c, T = cv2.GaussianBlur(c, (0, 0), s), cv2.GaussianBlur(T, (0, 0), s); return img * T[..., None] + c, dict(exp=1.02, contrast=1.10, sat=.92)

def s14(img, Z, cam, f, t, N):
    img = haze(img, Z, cam, (.62, .44, .38), .0050, h0=0, hfall=16, sun=(-.80, -.50, .16), suncol=(1.4, .62, .30), sunp=4, sunamt=.35)
    r = np.random.default_rng(3); n = 28; P = np.stack([r.uniform(-30, 34, n), r.uniform(26, 62, n), r.uniform(-1, 3.0, n)], 1) + np.array([.3, 0, 0]) * t; img = splat(img, Z, cam, P, r.uniform(4, 9, n), (.95, .62, .48), r.uniform(.05, .16, n), np.arange(n))
    img = dots(img, Z, cam, t, 90, (-3, -1.6, 2.2), (4, 5, 4.6), (.12, .02, .015), .0055, (2.6, 1.5, .7), .75, 9, .12)      # insects in the last light
    return img, dict(exp=1.05, contrast=1.06, bloom=dict(thr=1., amt=.14, hal=.03, hue=1.))

GAIN15 = float(__import__('os').environ.get('GAIN15', 4.))
def s15(img, Z, cam, f, t, N):
    import flames as FL, kiln as KL; i = int(np.clip(round(f - 1), 0, N)); q = np.load(f'{KL.OUT}/fire_{i:04d}.npz'); H = q['H'].astype(np.float32) / 255; S = q['S']; cell = KL.SIZE[0] / H.shape[0]; fl = np.array([1., -1., 1.])
    d = (np.stack(np.broadcast_arrays((np.arange(Z.shape[1])[None] + .5 - cam.w / 2) / cam.f, -(np.arange(Z.shape[0])[:, None] + .5 - cam.h / 2) / cam.f, np.float64(-1)), -1) @ cam.m[:3, :3].T) * fl; o = np.array([cam.pos[0] + KL.SIZE[0] / 2, KL.YB - cam.pos[1], cam.pos[2]])
    img = haze(img, Z, cam, (.13, .055, .022), .045); c = np.zeros(img.shape, np.float32); T = np.ones(Z.shape, np.float32); j = np.random.default_rng(int(f)).random(Z.shape).astype(np.float32); FL.march_fire(H, o, d, np.minimum(Z, 50.).astype(np.float64), np.zeros(3), cell, GAIN15, 1.0, .011, j, c, T); c = cv2.GaussianBlur(c, (0, 0), .7); img = img * T[..., None] + c
    if len(S):                                                           # every spark a streak as long as the shutter was open, cooling from yellow to red
        a = np.clip(S[:, 6] / S[:, 7], 0, 1); col = np.array([30., 10., 1.8])[None] * np.stack([a ** .5, a ** 1.2, a ** 2.], 1) * S[:, 8:9]
        for k in range(7): img = splat(img, Z, cam, S[:, :3] - S[:, 3:6] * (k / 6 / 48), .0016 + .0016 * S[:, 8] * a, col, np.full(len(S), .34), sprite='dot', soft=6, add=True)
    return img, dict(exp=1.06, contrast=1.08, sat=.98, vig=.42, bloom=dict(thr=.9, amt=.16, hal=.08, hue=.5), fade=max(0, (t - (N / 24 - .6)) / .6))

def s16(img, Z, cam, f, t, N):
    za = ZA[0]; ZA[0] = np.where(cv2.dilate(Z, np.ones((3, 3))) > 1e5, 1e6, za if za is not None and za.shape == Z.shape else Z).astype(np.float32)      # the pixels where stone and sky meet take the sky's air, or a blue line stays round the block
    d = 1.15 * t; img = haze(img, Z, cam, (.86, .62, .43), .0007, maxa=.42); ZA[0] = za; r = np.random.default_rng(3); n = 90; b = r.uniform(-1.5, 7, n); g = t - b; ok = (g > 0) & (g < 3.0)
    P = np.stack([1.15 * b + r.normal(0, .25, n), np.where(r.random(n) < .5, -1.42, .08) + r.normal(0, .08, n), .05 + .16 * g], 1); img = splat(img, Z, cam, P[ok], (.10 + .22 * g)[ok], (1.15, .88, .60), (.26 * np.exp(-np.maximum(g, 0) * 1.1))[ok], np.arange(n)[ok])
    img = dust(img, Z, cam, t, 120, (cam.pos[0] - 2, -2.6, 0), (cam.pos[0] + 2, .5, 2.4), (.10, 0, .02), .0016, (1.8, 1.3, .8), .6, 3)
    return img, dict(exp=1.0, contrast=1.06)

def s17(img, Z, cam, f, t, N):
    img = haze(img, Z, cam, (.16, .13, .10), .05); r = np.random.default_rng(3); p = np.clip((t - .9) / 8.6, 0, 1); act = np.sin(np.pi * np.clip(p, 0, 1)) ** .4 if 0 < p < 1 else 0
    if act > 0:
        n = 60; q = np.random.default_rng(int(t * 8)); P = np.stack([r.uniform(-1.1, 1.1, n) , r.uniform(-.7, .5, n), r.uniform(-.4, .55, n)], 1) ; g = np.mod(t / 3 + r.random(n), 1); P = P + np.array([.1, 0, .05]) * (3 * g[:, None]); img = splat(img, Z, cam, P, r.uniform(.12, .34, n), (.60, .50, .38), 1.5 * r.uniform(.02, .07, n) * np.sin(np.pi * g) * act, np.arange(n), rot=r.uniform(0, 6, n) + t)
    img = dust(img, Z, cam, t * 2, 420, (-3, -2.6, -.9), (2.4, 2, 2.4), (.05, .02, -.05), .0022, (2.2, 1.7, 1.1), .55, 3)
    return img, dict(exp=1.12, contrast=1.05, vig=.35)

def _spray(img, Z, cam, t, src, n=60, seed=3, col=(1.6, 1.6, 1.55), v=.8):
    r = np.random.default_rng(seed); T = .34; g = np.mod(t / T + r.random(n), 1) * T; q = np.random.default_rng(seed + 1).random((n, 3)); a = q[:, 0] * 6.283; s = v * q[:, 1]
    P = np.stack([src[0] + np.cos(a) * s * g, src[1] + np.sin(a) * s * g, src[2] + (.5 + 1.1 * q[:, 2]) * g - 4.9 * g * g], 1); return splat(img, Z, cam, P, .0012 + .0016 * q[:, 0], col, .85, sprite='dot', soft=6)

def s18(img, Z, cam, f, t, N):
    from shots_const import WATER18, SPILL18
    a = t - WATER18
    if a > .45: lv = -.19 + .58 * np.clip((a - .5) / (SPILL18 - WATER18 - .5), 0, 1); img = _spray(img, Z, cam, t, (0, -.12, lv), 70)
    img = dust(img, Z, cam, t, 90, (-1, -1.4, -.4), (1, -.4, 1.4), (.03, 0, -.012), .0010, (1.5, 1.25, .9), .5, 3)
    return img, dict(exp=.80, contrast=1.12, bloom=dict(thr=1.2, amt=.14, hal=.08))

def s20(img, Z, cam, f, t, N): return dust(img, Z, cam, t, 60, (-.7, -1.2, -.5), (.7, -.5, .5), (.02, 0, -.01), .0007, (1.5, 1.2, .8), .5, 3), dict(exp=.95, contrast=1.06, bloom=dict(thr=1.2, amt=.12, hal=.08))
def s22(img, Z, cam, f, t, N):
    # sun glints ride down with the water, some 13 px a frame: over an open shutter each one is a short soft streak, not a hard dot
    k = img.shape[0] / 804; img = np.ascontiguousarray(img, np.float32); calm = np.dstack([cv2.medianBlur(cv2.medianBlur(img[..., c].copy(), 5), 5) for c in range(3)]); L = img.max(-1); hot = cv2.dilate(((L > 2.0) | (L > 3 * calm.max(-1) + .25)).astype(np.float32), np.ones((3, 3))); hot = cv2.GaussianBlur(hot, (0, 0), .6)[..., None]; base = img + (calm - img) * np.clip(hot * 1.3, 0, 1)
    n = max(3, int(round(13 * k)) | 1); w = np.hanning(n + 2)[1:-1].astype(np.float32); w /= w.sum(); ex = cv2.GaussianBlur(cv2.filter2D(np.minimum(np.maximum(img - base, 0), 5.), -1, w[:, None]), (0, 0), .8 * k); img = base + .30 * np.tanh(ex / .60)
    return img, dict(exp=.95, contrast=1.08, vig=.35, bloom=dict(thr=1.1, amt=.16, hal=.03, hue=1.), fade=0)          # hue: glow in the colour of the light itself; without it only the red passes the threshold and fills the small holes with what looks like blood

def s05(img, Z, cam, f, t, N):
    img = dust(img, Z, cam, t, 160, (-1.4, -1.6, -.6), (1.4, -.05, .6), (.03, 0, -.012), .0010, (1.6, 1.2, .8), .6, 3)
    return img, dict(exp=.86, contrast=1.10, vig=.55, fade=max(0, (t - (N / 24 - .6)) / .6), bloom=dict(hal=.03, hue=1.))
def s19(img, Z, cam, f, t, N): return dust(img, Z, cam, t, 90, (-3, -3, -.7), (3, .3, 2.2), (.05, 0, -.02), .0022, (1.4, 1.1, .7), .5, 3), dict(exp=1.0, contrast=1.08, vig=.35)

_flock = {}
def flock(t):
    """a murmuration: birds as tracers in a folding, breathing flow, all of them on one long leash"""
    n = 5200
    if 'P' not in _flock:
        r = np.random.default_rng(21); q = r.normal(0, 1, (n, 3)); q /= np.linalg.norm(q, axis=1, keepdims=True); _flock['P'] = q * r.random(n)[:, None] ** (1 / 2.4); _flock['w'] = r.random(n)
    P = _flock['P'].copy(); w = _flock['w']; T = t * .55
    for k, (a, b, s, v) in enumerate(((0, 1, 1.6, .9), (1, 2, 2.1, 1.3), (2, 0, 1.3, .7), (0, 2, 2.7, 1.1), (1, 0, 3.3, 1.6))): P[:, a] += .42 / (1 + .35 * k) * np.sin(P[:, b] * s + T * v * 2 + k * 1.9)
    a = .9 * np.sin(T * .8) + 1.1 * P[:, 0]; c, s = np.cos(a), np.sin(a); y, z = P[:, 1].copy(), P[:, 2].copy(); P[:, 1] = c * y - s * z; P[:, 2] = (s * y + c * z)
    S = np.array([44 + 12 * np.sin(T * 1.3), 22, 13 + 6 * np.sin(T * 1.7 + 1)]); C = np.array([14 + 26 * np.sin(T * .55 - .6), 150 + 14 * np.cos(T * .5), 47 + 6 * np.sin(T * .9)]); return P * S + C, w
def s21(img, Z, cam, f, t, N):
    img = haze(img, Z, cam, (.66, .47, .38), .0021, h0=0, hfall=34, sun=(.62, .78, .135), suncol=(1.5, .74, .34), sunp=7, sunamt=.55, noise=.0)
    r = np.random.default_rng(3); n = 34; P = np.stack([r.uniform(-260, 300, n), r.uniform(150, 560, n), r.uniform(-2, 12, n)], 1) + np.array([1.2, 0, 0]) * t; img = splat(img, Z, cam, P, r.uniform(22, 60, n), (1.05, .72, .52), r.uniform(.05, .18, n), np.arange(n), soft=1.5)
    if t > 5.0:
        P, w = flock(t); P2, _ = flock(t + 1 / 24); flap = .55 + .45 * np.sin(t * 60 + w * 90); x, y, z = cam.project(P); H, W = Z.shape; a = np.clip((t - 5.0) / 1.5, 0, 1); size = cam.f * .30 / np.maximum(z, 1); ok = (z > 1) & (x > 2) & (x < W - 3) & (y > 2) & (y < H - 3); dens = np.zeros((H, W), np.float32); X, Y, S_, F_ = x[ok], y[ok], size[ok], flap[ok]; zi = Z[Y.astype(int), X.astype(int)]; vis = zi > z[ok]; X, Y, S_, F_ = X[vis], Y[vis], S_[vis], F_[vis]
        area = np.clip(S_ * S_ * 1.5 * F_, .10, 3.0)
        for dx in (0, 1):
            for dy in (0, 1): np.add.at(dens, (Y.astype(int) + dy, X.astype(int) + dx), area * np.abs(1 - dx - (X % 1)) * np.abs(1 - dy - (Y % 1)))
        k = 1 - np.exp(-cv2.GaussianBlur(dens, (0, 0), .55) * 1.5); img = img * (1 - (k * a * .86)[..., None]) + (k * a * .86)[..., None] * np.array([.10, .075, .07], np.float32)
    q = np.clip((t - 5.6) / 3.2, 0, 1); q = q * q * (3 - 2 * q); return img, dict(exp=2.0 * (1 - q) + .95 * q, contrast=1.08, sat=1.02, bloom=dict(thr=1., amt=.16, hal=.14), fade=0)
