"""The darkroom: haze, steam, dust, embers, rain and snow placed in depth; bloom, film curve, colour, grain."""
import numpy as np, OpenEXR, json, os, sys, glob
from scipy import ndimage as ndi
import cv2
cv2.setNumThreads(2)
WORK = os.environ.get('SPOLIA_WORK', '/tmp/claude-0/s/085673141659/scratchpad')

def read_exr(p):
    c = {}
    for q in OpenEXR.File(p).parts: c.update({(q.name() + '.' if k in 'RGBAZV' or k == 'RGBA' else '') + k: v for k, v in q.channels.items()})
    z = next(v for k, v in c.items() if 'Depth' in k).pixels; z = z[..., 0] if z.ndim == 3 else z
    m = next((v for k, v in c.items() if 'Mist' in k), None); m = None if m is None else m.pixels if m.pixels.ndim == 2 else m.pixels[..., 0]
    return np.clip(np.nan_to_num(next(v for k, v in c.items() if 'Combined' in k).pixels[..., :3].astype(np.float32), nan=0, posinf=40), 0, 40), z.astype(np.float32), None if m is None else np.clip(m.astype(np.float32), 0, 1)

class Cam:
    def __init__(s, d, w, h):
        s.m = np.array(d['m']); s.inv = np.linalg.inv(s.m); s.f = d['lens'] / d['sensor'] * w; s.w, s.h = w, h; s.pos = s.m[:3, 3]
    def project(s, P):
        q = P @ s.inv[:3, :3].T + s.inv[:3, 3]; z = -q[:, 2]; zz = np.maximum(z, 1e-4)
        return s.w / 2 + s.f * q[:, 0] / zz, s.h / 2 - s.f * q[:, 1] / zz, z
    def world(s, Z):
        y, x = np.mgrid[0:s.h, 0:s.w].astype(np.float32)
        d = np.stack([(x + .5 - s.w / 2) / s.f, -(y + .5 - s.h / 2) / s.f, -np.ones_like(x)], -1)
        # Cycles Z is planar depth
        return (d * Z[..., None]) @ s.m[:3, :3].T.astype(np.float32) + s.pos.astype(np.float32), d

_n = {}; ZA = [None]
def noise2(n=512, seed=0, beta=1.8):
    k = (n, seed, beta)
    if k not in _n:
        r = np.random.default_rng(seed); f = np.hypot(*np.meshgrid(np.fft.fftfreq(n), np.fft.fftfreq(n))); f[0, 0] = 1
        a = np.fft.ifft2(np.fft.fft2(r.standard_normal((n, n))) / f ** beta).real; a = (a - a.min()) / (a.max() - a.min()); _n[k] = a.astype(np.float32)
    return _n[k]

def puff_sprite(i, n=128):
    k = ('puff', i)
    if k not in _n:
        y, x = np.mgrid[-1:1:n * 1j, -1:1:n * 1j]; r = np.hypot(x, y)
        t = noise2(512, 3 + i % 4, 1.7)[(i * 37) % 380:(i * 37) % 380 + n, (i * 91) % 380:(i * 91) % 380 + n]
        t = (t - t.min()) / (np.ptp(t) + 1e-6)
        _n[k] = (np.clip(1 - r, 0, 1) ** 1.2 * np.clip(t * 1.9 - .45 + .5 * (1 - r), 0, 1.4)).astype(np.float32)
    return _n[k]

def splat(img, Z, cam, P, R, col, dens, seed=None, soft=.8, sprite='puff', add=False, rot=None, minpx=.6):
    """soft-edged camera-facing particles, depth-faded against the plate"""
    if sprite == 'puff' and ZA[0] is not None and ZA[0].shape == Z.shape: Z = ZA[0]
    x, y, z = cam.project(P); H, W = Z.shape; order = np.argsort(-z)
    col = np.broadcast_to(np.asarray(col, np.float32), (len(P), 3)); dens = np.broadcast_to(dens, len(P)); R = np.broadcast_to(R, len(P))
    for i in order:
        if z[i] < .05 or dens[i] < 1e-3: continue
        r = cam.f * R[i] / z[i]
        if x[i] + r < 0 or x[i] - r > W or y[i] + r < 0 or y[i] - r > H or r > 6 * W: continue
        d = dens[i]
        if r < minpx: d = d * (r / minpx) ** 2; r = minpx
        x0, x1, y0, y1 = int(max(0, x[i] - r)), int(min(W, x[i] + r + 1)), int(max(0, y[i] - r)), int(min(H, y[i] + r + 1))
        if x1 <= x0 or y1 <= y0: continue
        gx = (np.arange(x0, x1) + .5 - x[i]) / r; gy = (np.arange(y0, y1) + .5 - y[i]) / r
        if sprite == 'puff' and r > 3:
            s = puff_sprite(int(seed[i]) if seed is not None else i); n = s.shape[0]
            mx, my = np.meshgrid(((gx + 1) / 2 * (n - 1)).astype(np.float32), ((gy + 1) / 2 * (n - 1)).astype(np.float32))
            if rot is not None:
                c_, s_ = np.cos(rot[i]), np.sin(rot[i]); ax, ay = mx - n / 2, my - n / 2
                mx, my = (c_ * ax - s_ * ay + n / 2).astype(np.float32), (s_ * ax + c_ * ay + n / 2).astype(np.float32)
            a = cv2.remap(s, mx, my, cv2.INTER_LINEAR, borderValue=0)
        else: a = np.clip(1 - (gx[None] ** 2 + gy[:, None] ** 2), 0, 1) ** 1.5
        zz = Z[y0:y1, x0:x1]
        a = np.clip(a * d, 0, 1) * np.clip((zz - z[i]) / (soft * R[i]) + .5, 0, 1)
        if add: img[y0:y1, x0:x1] += a[..., None] * col[i]
        else: img[y0:y1, x0:x1] = img[y0:y1, x0:x1] * (1 - a[..., None]) + a[..., None] * col[i]
    return img

def soft_depth(Z, m, D):
    '''distance that is anti-aliased along thin things: reeds, ropes, leaves'''
    if m is None: return None
    d = D * m * m; return np.where((m > .985) & (Z > D * .95), Z, d).astype(np.float32)

CLEAN = {'s01', 's06', 's08', 's08a', 's09', 's10', 's10b', 's12', 's14', 's15', 's16'}             # where mist or dust meets thin stems, hair and beards
def follow(q, img, r=2, eps=4e-5):
    '''layers (h, w, n) worked out from grainy distances, made to follow the edges of the clean picture (a guided filter)'''
    I = np.clip(img, 0, 4) ** .4545; bx = lambda v: cv2.boxFilter(v.astype(np.float32), cv2.CV_32F, (2 * r + 1, 2 * r + 1), borderType=cv2.BORDER_REFLECT)
    h, w, n = q.shape; mI = bx(I); mq = np.stack([bx(q[..., k]) for k in range(n)], -1); R = np.empty((h, w, 3, n), np.float32); S = np.empty((h, w, 3, 3), np.float32)
    for i in range(3):
        for k in range(n): R[..., i, k] = bx(I[..., i] * q[..., k]) - mI[..., i] * mq[..., k]
        for j in range(i, 3): S[..., i, j] = S[..., j, i] = bx(I[..., i] * I[..., j]) - mI[..., i] * mI[..., j]
    S[..., range(3), range(3)] += eps; K = np.linalg.solve(S, R); b = mq - (K * mI[..., None]).sum(-2); K5 = np.ones((5, 5)); out = np.empty_like(q)
    for k in range(n): v = q[..., k].astype(np.float32); out[..., k] = np.clip((bx(K[..., k]) * I).sum(-1) + bx(b[..., k]), cv2.erode(v, K5), cv2.dilate(v, K5))
    return out

def haze(img, Z, cam, col, dens, h0=None, hfall=None, start=0., sun=None, suncol=(1, .7, .4), sunp=8, sunamt=0., maxa=1., noise=0., t=0.):
    Z = ZA[0] if ZA[0] is not None and ZA[0].shape == Z.shape else Z
    Zc = np.minimum(Z, 4000); L = np.maximum(Zc - start, 0); W_, d = cam.world(Zc)
    if hfall:
        z0 = float(cam.pos[2]); k = 1 / hfall; a0 = float(np.clip((z0 - h0) * k, -3, 30)); a1 = np.clip((W_[..., 2].astype(np.float64) - h0) * k, -3, 30); x = (W_[..., 2].astype(np.float64) - z0) * k; flat_ = np.abs(x) < 1e-3
        I = np.exp(-a0) * np.where(flat_, 1 - x / 2, -np.expm1(-(a1 - a0)) / np.where(flat_, 1, x)); od = (dens * L * np.clip(I, 0, 20)).astype(np.float32)          # looking level, the haze is simply as thick as it is here
    else: od = dens * L
    if noise:
        q = noise2(512, 9, 1.6); od = od * (1 + noise * (cv2.remap(q, ((W_[..., 0] * 3 + t * 9) % 511).astype(np.float32), ((W_[..., 1] * 3 + W_[..., 2] * 5) % 511).astype(np.float32), cv2.INTER_LINEAR) - .5) * 2 * np.clip(1.5 - Zc / 160, 0, 1))
    a = np.minimum(1 - np.exp(-od), maxa)[..., None]; c = np.asarray(col, np.float32) * np.ones(3, np.float32)
    if sun is not None and sunamt:
        dd = d @ cam.m[:3, :3].T; dd = dd / np.linalg.norm(dd, axis=-1, keepdims=True); s = np.asarray(sun, np.float32); s = s / np.linalg.norm(s)
        g = np.clip(dd @ s, 0, 1) ** sunp; c = c + g[..., None] * np.asarray(suncol, np.float32) * sunamt
    return img * (1 - a) + a * c

def bloom(img, thr=1., amt=.12, tint=(1, .55, .28), hal=.10, hue=0.):
    s = cv2.resize(img, None, fx=.25, fy=.25, interpolation=cv2.INTER_AREA); x = s.max(-1, keepdims=True); b = np.maximum(s - thr, 0); b = b * (1 - hue) + hue * s * np.maximum(1 - thr / np.maximum(x, 1e-4), 0) if hue else b; b = np.minimum(b, 12)          # hue: a glow keeps the colour of the light that made it
    o = sum(w * cv2.GaussianBlur(b, (0, 0), r) for r, w in ((3, .5), (12, .3), (40, .2)))
    h = cv2.GaussianBlur(b, (0, 0), 6) * np.array(tint, np.float32)
    return img + cv2.resize(o * amt * 4 + h * hal * 3, (img.shape[1], img.shape[0]), interpolation=cv2.INTER_LINEAR)

def curve(x):       # filmic shoulder and toe
    x = np.maximum(x, 0); return np.clip((x * (2.51 * x + .03)) / (x * (2.43 * x + .59) + .14), 0, 1)

def grade(img, exp=1., sat=1., temp=0., lift=(0, 0, 0), gain=(1, 1, 1), gamma=1., contrast=1., vig=.22, fade=0., white=0.):
    img = img * exp * np.array([1 + temp, 1, 1 - temp], np.float32) * np.array(gain, np.float32)
    if white: x = img.max(-1, keepdims=True); k = white * np.clip((x - .8) / (x + 1.2), 0, 1); img = img * (1 - k) + x * k          # overexposed film runs out of colour on its way to white
    if contrast != 1: img = .18 * np.power(np.maximum(img, 1e-6) / .18, contrast)
    H, W = img.shape[:2]; y, x = np.mgrid[-1:1:H * 1j, -1:1:W * 1j]; img = img * (1 - vig * np.clip((x ** 2 * .75 + y ** 2 * .45), 0, 1.4))[..., None].astype(np.float32)
    o = curve(img * .62); L = o @ np.array([.2126, .7152, .0722], np.float32); o = L[..., None] + (o - L[..., None]) * sat
    # shadows breathe a little blue-green, highlights a little warm: one print stock for two thousand years
    s = (1 - L[..., None]) ** 3 * np.clip(L[..., None] * 14, 0, 1); h = L[..., None] ** 2
    o = o + s * np.array([-.004, .002, .008], np.float32) + h * np.array([.010, .002, -.016], np.float32) + np.array(lift, np.float32) * (1 - o)
    return np.clip(o, 0, 1) ** (1 / 2.2 / gamma) * (1 - fade)

def grain(o, f, amt=.022):
    r = np.random.default_rng(f * 7919); H, W = o.shape[:2]
    g = cv2.resize(r.standard_normal((int(H / 1.35), int(W / 1.35))).astype(np.float32), (W, H), interpolation=cv2.INTER_CUBIC); L = o.mean(-1)
    c = cv2.resize(r.standard_normal((H // 2, W // 2, 3)).astype(np.float32), (W, H), interpolation=cv2.INTER_LINEAR) * .35
    return np.clip(o + ((g[..., None] * .85 + c) * (amt * (.35 + 1.3 * np.sqrt(np.clip(L, 0, 1)) * (1 - .75 * L)))[..., None]), 0, 1)

def finish(img, Z, cam, shot, f, N, fx=True, m=None, D=60, post=None, gf=None):
    """linear plate -> display image. f counts 24 fps frames from 1."""
    import fx as FX
    fn = getattr(FX, shot, None); g = {}; ZA[0] = soft_depth(Z, m, D)
    img = np.nan_to_num(img, nan=0, posinf=50, neginf=0); pre = getattr(FX, shot + '_pre', None)
    if pre and fx: img = pre(img, Z, cam)                # touches the picture itself, before anything is laid over it
    if fn and fx: 
        go = lambda im: (lambda r: r if isinstance(r, tuple) else (r, {}))(fn(im, Z, cam, f, (f - 1) / 24., N))
        if shot in CLEAN:              # all it does is veil the picture: find the veil and its colour, tidy both, lay them on
            B, g = go(np.zeros_like(img)); A = go(np.ones_like(img))[0] - B; q = follow(np.concatenate([A[..., 1:2], B], -1), img); img = img * q[..., :1] + q[..., 1:]
        else: img, g = go(img.copy())
    b = dict(thr=1.1, amt=.10, hal=.08); b.update(g.pop('bloom', {})); img = bloom(img, **b)
    o = grade(img, **g); o = post(o) if post else o
    return grain(o, int(gf if gf is not None else f))

if __name__ == '__main__':      # contact sheet of preview stills:  comp.py s07 [--w 960]
    from PIL import Image
    sys.path.insert(0, os.path.dirname(os.path.abspath(__file__))); W = 960; rows = []
    for shot in sys.argv[1:]:
        d = f'{WORK}/frames/{shot}_prev'; MT = json.load(open(d + '/meta.json')); N = MT['frames']
        fs = sorted(glob.glob(d + '/*.exr'), key=os.path.getmtime)[-3:]
        for p in sorted(fs):
            f = int(os.path.basename(p)[:4]); img, Z, m = read_exr(p); img = np.maximum(cv2.resize(img, (W, int(W * img.shape[0] / img.shape[1])), interpolation=cv2.INTER_CUBIC), 0); m = m if m is None else cv2.resize(m, img.shape[1::-1], interpolation=cv2.INTER_LINEAR); Z = cv2.resize(Z, img.shape[1::-1], interpolation=cv2.INTER_NEAREST)
            rows.append(finish(img, Z, Cam(json.load(open(p[:-4] + '.json')), *img.shape[1::-1]), shot, f, N, m=m, D=MT.get('mist', 60)))
    if len(rows) > 3: rows = [np.hstack(rows[i:i + 2] + ([np.zeros_like(rows[0])] if len(rows[i:i + 2]) < 2 else [])) for i in range(0, len(rows), 2)]
    Image.fromarray((np.vstack(rows) * 255).astype('uint8')).save(f'{WORK}/test/sheet.png')
