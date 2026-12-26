"""python conform.py s07 [--frames 1,40,80]   plates -> finished 1920x804 pictures at a true 24 fps, one near-lossless clip per shot.
In-betweens by optical flow; distance is carried along the same motion so haze and dust stay glued to things."""
import numpy as np, cv2, json, os, sys, subprocess, argparse, time
from functools import lru_cache
import comp as C, tween as TW, shots_const as K, blur as BL
from timeline import LEN, SHOTS, DISSOLVE
WORK = C.WORK; W, H = 1920, 804; FPS = 24
FRAMES, CLIPS = os.environ.get('SPOLIA_FRAMES', f'{WORK}/frames'), os.environ.get('SPOLIA_CLIPS', f'{WORK}/clips')
CUT = dict(s19=[e for e in K.ERA19[1:]], s12=[K.OUT12])                                                     # never tween across these times
JOLT = dict(s04=[(b, .8 + .5 * i / 6) for i, b in enumerate(K.BLOWS04)], s07=[(b, .10) for b in K.BLOW07], s08a=[(4.3, 1.3)], s10=[(b, .5) for b in K.CLASH10] + [(7.35, 1.1)], s12=[(b, .35) for b in K.HIT12], s13=[(1.5, 1.6)])
SHUTTER = float(os.environ.get('SHUTTER', .5)); SHARP = ('s13', 's02', 's03', 's23')          # the collapse is blurred by the renderer itself; under water the dancing light would be taken for movement, and the layers grow by time-lapse
OVER = dict(s13=1.035)                                                                                  # room for the frame to be shaken in
HOLD = dict(s22=K.LOOSE22 + .3)                                                                             # up to here a shot must stay in sync; its tail may slow down
names = [s for s, _ in SHOTS]
def tail(s): i = names.index(s); return DISSOLVE.get(names[i + 1], 0) if i + 1 < len(names) else 0
def source_time(s, t):
    """screen seconds -> scene seconds: a shot that dissolves out eases into slow motion so that it never freezes under the dissolve"""
    ov = tail(s); L = LEN[s]
    if not ov: return t
    t0 = HOLD.get(s, L * .35); R = L - t0; u = max(0, t - t0); k = ov / (R + ov) ** 2; return min(L, t if t < t0 else t0 + u - k * u * u)
@lru_cache(1)
def quake():
    """the camera stands on the same ground: every blow the falling stone deals it, frame by frame, rings through a stiff tripod"""
    import collapse as CO; sh = CO.shake() / 5000.; r = np.random.default_rng(6); n = 240 * 10; out = np.zeros((n, 3)); p = np.zeros(3); v = np.zeros(3); w = 2 * np.pi * np.array([5.2, 7.4, 3.6]); amp = np.array([6., 9.2, .0011]) * w * 1.5
    for k in range(n):
        t = k / 240; f = int(t * FPS); e = min(2.5, sh[f] if f < len(sh) else 0) ** 1.2 * .75 + .34 * np.interp(t, [1.45, 1.6, 2.6, 6.5, 8.8], [0, 1, .75, .55, 0])          # the blows, over the tremor itself
        if k % 5 == 0: v += amp * e * r.normal(0, 1, 3) * .5
        v -= (w * w * p + 2 * .16 * w * v) / 240; p = p + v / 240; out[k] = p
    return out

def shake(s, t):
    x = y = r = 0.; rg = lambda f, p: np.sin(t * f * 6.283 + p)
    for b, a in JOLT.get(s, []):
        g = t - b
        if g > 0: e = a * np.exp(-g * 7) * W / 1920; x += e * 5 * rg(9.3, b * 7); y += e * 8 * np.cos(g * 62); r += e * .0009 * rg(7.1, b * 3)
    if s == 's13': q = quake(); u = min(t * 240, len(q) - 1.001); i = int(u); v = q[i] * (1 - u + i) + q[i + 1] * (u - i); x += v[0] * W / 1920; y += v[1] * W / 1920; r += v[2]
    return x, y, r
class Plates:
    def __init__(s, shot):
        s.d = f'{FRAMES}/{shot}'; s.shot = shot; m = json.load(open(s.d + '/meta.json')); s.N, s.step, s.D = m['frames'], m['step'], m.get('mist', 60); s.key = [f for f in range(1, s.N + 2, s.step)]; s.load = lru_cache(3)(s._load); s.flow = lru_cache(2)(s._flow)
    def _load(s, f): i, Z, m = C.read_exr(f'{s.d}/{f:04d}.exr'); c = json.load(open(f'{s.d}/{f:04d}.json')); m = np.minimum(Z / s.D, 1) ** .5 if m is None else m; return TW.enc(i).astype(np.float32), np.minimum(Z, 1e5), m, np.array(c['m']), c['lens'], c['sensor']
    def _flow(s, a, b):
        g = lambda q: (np.clip(q.mean(-1), 0, 1) ** .8 * 255).astype(np.uint8); A, B = g(s.load(a)[0]), g(s.load(b)[0]); d = cv2.DISOpticalFlow_create(cv2.DISOPTICAL_FLOW_PRESET_MEDIUM); return d.calc(A, B, None), d.calc(B, A, None)
    def at(s, f):
        f = min(max(f, 1.), s.key[-1]); a = s.key[min(int((f - 1) // s.step), len(s.key) - 1)]; b = min(a + s.step, s.key[-1]); u = (f - a) / s.step if b > a else 0.
        for c in CUT.get(s.shot, []):
            cf = c * FPS + 1
            if a < cf <= b: u = 0. if f < cf else 1.
        if u < .02 or u > .98: e, Z, m, M, l, sn = s.load(a if u < .5 else b); return TW.dec(e), Z, m, C.Cam(dict(m=M, lens=l, sensor=sn), *Z.shape[::-1])
        A, B = s.load(a), s.load(b); e = TW.tween(A[0], B[0], u); fa, fb = s.flow(a, b); h, w = A[1].shape; gy, gx = np.mgrid[0:h, 0:w].astype(np.float32)
        wa = lambda q, i: cv2.remap(q, gx - fa[..., 0] * u, gy - fa[..., 1] * u, i, borderMode=cv2.BORDER_REPLICATE); wb = lambda q, i: cv2.remap(q, gx - fb[..., 0] * (1 - u), gy - fb[..., 1] * (1 - u), i, borderMode=cv2.BORDER_REPLICATE)
        Z = wa(A[1], 0) if u < .5 else wb(B[1], 0); m = wa(A[2], 1) * (1 - u) + wb(B[2], 1) * u
        M = A[3] * (1 - u) + B[3] * u; q, _ = np.linalg.qr(M[:3, :3]); q = q * np.sign((q * M[:3, :3]).sum(0)); M[:3, :3] = q; return TW.dec(e), Z, m, C.Cam(dict(m=M, lens=A[4] * (1 - u) + B[4] * u, sensor=A[5]), w, h)
def still(P, a, b, c=None):
    """how the picture would move from a to b if nothing in it moved but the camera: known exactly, from distance and the two cameras.  And where that is the truth: seen in the frame after (b) or the one before (c)"""
    A = P.load(a); h, w = A[1].shape; ca = C.Cam(dict(m=A[3], lens=A[4], sensor=A[5]), w, h); X = ca.world(A[1])[0].reshape(-1, 3); gy, gx = np.mgrid[0:h, 0:w].astype(np.float32); u = None; ok = np.zeros((h, w), bool); exact = np.ones((h, w), bool)
    for o, d in ((b, lambda: P.flow(a, b)[0]), (c, lambda: P.flow(c, a)[1])):
        if o is None: continue
        B = P.load(o); mx, my, z = [q.reshape(h, w).astype(np.float32) for q in C.Cam(dict(m=B[3], lens=B[4], sensor=B[5]), w, h).project(X)]; mx -= .5; my -= .5; d = d(); g = lambda x, y, q, i=1: cv2.remap(q, x, y, i, borderMode=cv2.BORDER_REPLICATE)
        if u is None: u = np.stack([mx - gx, my - gy], -1)
        r = lambda x, y: cv2.GaussianBlur(np.abs(g(x, y, B[0]) - A[0]).mean(-1), (0, 0), 2.); e = np.abs(g(mx, my, B[1], 0) - z) / np.maximum(z, 1e-3); ok |= (e < .006) & (r(mx, my) < r(gx + d[..., 0], gy + d[..., 1]) * 1.25 + .010); exact &= e < .0012          # a shadow may pass over ground that itself stays where it is
    k = cv2.medianBlur((ok | exact | (A[1] > 9e4)).astype(np.uint8), 5).astype(np.float32); return u, cv2.GaussianBlur(k, (0, 0), 1.)[..., None]
def paths(P, s, f, dt):
    """how far every point travels, in final pixels, while the shutter is open (half of a frame); nothing is measured across a cut"""
    a = P.key[min(int((min(max(f, 1.), P.key[-1]) - 1) // P.step), len(P.key) - 2)]; b = a + P.step
    if any(a < c * FPS + 1 <= b for c in CUT.get(s, [])): a, b = a - P.step, a
    v = cv2.medianBlur(np.ascontiguousarray(P.flow(a, b)[0]), 5); u, k = still(P, a, b, a - P.step if a > P.key[0] and not any(a - P.step < c * FPS + 1 <= a for c in CUT.get(s, [])) else None); v = u * k + v * (1 - k); return cv2.resize(v.astype(np.float32), (W, H), interpolation=cv2.INTER_LINEAR) * (W / v.shape[1] * SHUTTER * dt / P.step)
def picture(P, s, i):
    """output frame i (0-based) of the shot"""
    t = i / FPS; ts = source_time(s, t); f = ts * FPS + 1; img, Z, m, cam = P.at(f)
    e = cv2.resize(TW.enc(img).astype(np.float32), (W, H), interpolation=cv2.INTER_LANCZOS4); e = np.clip(e + (.35 if img.shape[1] < W else .18) * (e - cv2.GaussianBlur(e, (0, 0), 1.1)), 0, 1.2); img = np.maximum(TW.dec(e), 0).astype(np.float32)          # upscale and a little acutance, in log
    Z = cv2.resize(Z, (W, H), interpolation=cv2.INTER_NEAREST); m = cv2.resize(m, (W, H), interpolation=cv2.INTER_LINEAR); cam = rescale(cam)
    if s not in SHARP: V = paths(P, s, f, (source_time(s, max(t, .5 / FPS) + .5 / FPS) - source_time(s, max(t, .5 / FPS) - .5 / FPS)) * FPS); img = BL.smear(img, Z, V, i)
    x, y, r = shake(s, t); post = None
    if abs(x) + abs(y) > .05: A = cv2.getRotationMatrix2D((W / 2, H / 2), np.degrees(r), OVER.get(s, 1.012)); A[:, 2] += (x, y); post = lambda o: np.clip(cv2.warpAffine(o.astype(np.float32), A, (W, H), flags=cv2.INTER_CUBIC, borderMode=cv2.BORDER_REFLECT), 0, 1)
    elif s in JOLT and s not in ('s07',): A = cv2.getRotationMatrix2D((W / 2, H / 2), 0, OVER.get(s, 1.012)); post = lambda o: np.clip(cv2.warpAffine(o.astype(np.float32), A, (W, H), flags=cv2.INTER_CUBIC, borderMode=cv2.BORDER_REFLECT), 0, 1)
    return C.finish(img, Z, cam, s, f, P.N, m=m, D=P.D, post=post, gf=names.index(s) * 1000 + i)
def rescale(c): k = W / c.w; n = object.__new__(C.Cam); n.__dict__.update(c.__dict__); n.f = c.f * k; n.w, n.h = W, H; return n
def frames_of(s): return int(round((LEN[s] + tail(s)) * FPS))
if __name__ == '__main__':
    p = argparse.ArgumentParser(); p.add_argument('shot'); p.add_argument('--frames'); p.add_argument('--threads', type=int, default=2); a = p.parse_args(); s = a.shot; P = Plates(s); TW.sess(a.threads); cv2.setNumThreads(a.threads); os.makedirs(CLIPS, exist_ok=True)
    if a.frames:
        from PIL import Image
        for i in map(int, a.frames.split(',')): t0 = time.time(); Image.fromarray((picture(P, s, i) * 255).astype('uint8')).save(f'{WORK}/test/c_{s}_{i:04d}.png'); print(s, i, round(time.time() - t0, 1), 's')
        sys.exit()
    n = frames_of(s); out = f'{CLIPS}/{s}.mkv'; t0 = time.time()
    ff = subprocess.Popen(['ffmpeg', '-v', 'error', '-y', '-f', 'rawvideo', '-pix_fmt', 'rgb48le', '-s', f'{W}x{H}', '-r', '24', '-i', '-', '-vf', 'scale=out_color_matrix=bt709:out_range=tv', '-c:v', 'libx264', '-preset', 'veryfast', '-crf', '6', '-pix_fmt', 'yuv444p10le', '-threads', '2', '-colorspace', 'bt709', '-color_range', 'tv', out + '.tmp.mkv'], stdin=subprocess.PIPE)
    for i in range(n):
        ff.stdin.write((picture(P, s, i) * 65535 + .5).astype('<u2').tobytes())
        if i % 24 == 0: print(f'CONF {s} {i}/{n} {(time.time() - t0) / (i + 1):.1f}s/f', flush=True)
    ff.stdin.close(); assert ff.wait() == 0; os.replace(out + '.tmp.mkv', out); print('CLIP', s, n)
