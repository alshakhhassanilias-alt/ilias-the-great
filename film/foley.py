"""Real recordings for the effects track: public-domain (CC0) clips from Freesound, as collected in FSD50K.
Each maker keeps the name and arguments of the synthetic one it replaced, so the score of events in sfx.py stays as it was."""
import numpy as np, os, functools, soundfile as sf
from math import gcd
from scipy import signal as sg
import assets as A
SR = 48000; R = np.random.default_rng(23); n_ = lambda s: int(s * SR); DIR = f'{A.WORK}/assets/sound'
def _path(i):
    p = f'{DIR}/{i}.wav'
    if not os.path.exists(p):
        os.makedirs(DIR, exist_ok=True); err = None
        for half in ('dev', 'eval'):
            try: A._get(f'https://huggingface.co/datasets/Fhrozen/FSD50k/resolve/main/clips/{half}/{i}.wav', p); break
            except Exception as e: err = e
        else: raise err
    return p
def filt(x, lo=None, hi=None, o=2):
    if lo: x = sg.sosfiltfilt(sg.butter(o, lo / SR * 2, 'high', output='sos'), x, axis=0)
    if hi: x = sg.sosfiltfilt(sg.butter(o, min(hi, 23000) / SR * 2, output='sos'), x, axis=0)
    return x
@functools.lru_cache(None)
def raw(i, lo=35, hi=None):
    x, sr = sf.read(_path(i), always_2d=True); x = x.astype(np.float64); g = gcd(sr, SR)
    if sr != SR: x = sg.resample_poly(x, SR // g, sr // g, axis=0)
    x = np.repeat(x, 2, 1) if x.shape[1] == 1 else x[:, :2]; return filt(x, lo, hi)
def pitch(x, r):
    """slower and lower, or faster and higher, as a tape would"""
    if abs(r - 1) < .004: return x
    k = np.arange(0, len(x) - 1, r); i = k.astype(int); u = (k - i)[:, None]
    if r > 1: x = filt(x, None, 22000 / r)
    return x[i] * (1 - u) + x[i + 1] * u
def fade(x, a=.004, r=.03):
    x = x.copy(); k = min(len(x) // 2, max(1, n_(a))); x[:k] *= np.linspace(0, 1, k)[:, None]; k = min(len(x) // 2, max(1, n_(r))); x[-k:] *= np.linspace(1, 0, k)[:, None] ** 1.5; return x
@functools.lru_cache(None)
def hits(i, lo=35, thr=9, gap=.09, depth=20):
    """where things strike in a recording: a list of (start, end) in samples"""
    x = np.abs(raw(i, max(lo, 60))).max(1); k = n_(.004); m = len(x) // k; e = 20 * np.log10(x[:m * k].reshape(m, k).max(1) + 1e-6); on = []
    for j in range(m):
        b = e[max(0, j - 6):j].max() if j else -120
        if e[j] - b > thr and e[j] > e.max() - depth and (not on or (j - on[-1]) * .004 > gap): on.append(j)
    on = on or [int(np.argmax(e))]; return [(max(0, o * k - n_(.006)), (q * k - n_(.012)) if q else len(x)) for o, q in zip(on, on[1:] + [None])]
def cut(i, k=None, r=1., d=None, lo=35, hi=None, **kw):
    """one strike out of a recording, its peak at 1"""
    h = hits(i, lo, **kw); a, b = h[(R.integers(len(h)) if k is None else k) % len(h)]; x = pitch(raw(i, lo, hi)[a:b], r); x = x[:n_(d)] if d else x; return fade(x / (np.abs(x).max() + 1e-9), .002, min(.12, len(x) / SR * .3))
def bed(i, d, r=1., lo=60, hi=None, a=0., b=None, seed=0, L=3.2):
    """a recording stretched to any length: overlapping pieces from random places, power-crossfaded; rms 1"""
    x = pitch(raw(i, lo, hi)[n_(a):n_(b) if b else None], r); g = np.random.default_rng(seed); L = min(L, len(x) / SR * .8); w = n_(L); h = w // 2; W = np.sin(np.pi * (np.arange(w) + .5) / w)[:, None]; N = n_(d); y = np.zeros((N + 2 * w, 2)); last = -1
    if len(x) > N + 4800: s = g.integers(0, len(x) - N); y = x[s:s + N]; return y / (y.std() + 1e-9)
    for p in range(0, N + w, h):
        for _ in range(9):
            s = int(g.integers(0, len(x) - w))
            if abs(s - last) > w * .3: break
        last = s; y[p:p + w] += x[s:s + w] * W
    y = y[h:h + N]; return y / (y.std() + 1e-9)
def swap(x): return x[:, ::-1]
def mixd(*p):
    n = max(len(x) for x, _ in p); y = np.zeros((n, 2))
    for x, g in p: y[:len(x)] += x * g
    return y
def turn(x, pan=0.):
    """place a recorded sound left or right"""
    if x.ndim == 1: x = np.stack([x, x], 1)
    a = (pan + 1) * np.pi / 4; return x * np.array([np.cos(a), np.sin(a)]) * 1.41
# ---- strikes
def stone(size=1., hard=1., d=None):
    """stones dropped on the ground, slowed until they are as heavy as asked; the big ones carry a slab and a thump underneath, the sharp ones the tick of a small hammer"""
    s = float(np.clip(size, .03, 6)); r = np.clip(.88 / s ** .30, .42, 2.1) * R.uniform(.88, 1.14); p = [(cut('369981', r=r, lo=70 if s > 1 else 140, hi=2500 + 9000 * min(hard, 1)), 1.)]
    if hard > .8: p.append((filt(cut('389692', r=np.clip(.55 / s ** .3, .2, 1.) * R.uniform(.9, 1.1), d=.10, lo=300), None, 6500), .22))
    if s > .5: p.append((cut('342542', r=np.clip(.95 / s ** .3, .45, 1.2) * R.uniform(.9, 1.1), lo=90), .4))
    if s > 1.1: p += [(cut('321143', 0, r=np.clip(.8 / s ** .35, .36, .8), d=1.4, lo=45, hi=1700), .45), (cut('369073', 0, r=np.clip(1.2 / s ** .3, .5, 1), lo=30), .55)]
    y = mixd(*p); y = y[:n_(d)] if d else y; return fade(y / (np.abs(y).max() + 1e-9), .0005, .02) * 1.6
def grind(d, r=.6, seed=0):
    """stone dragged over stone"""
    return bed('164747', d, r, 70, 5000, seed=seed, L=2.4)
def ting(f=2900, dec=.35, d=.9):
    """iron on iron"""
    x = cut('182821', r=np.clip(f / 2700, .4, 1.5) * R.uniform(.97, 1.03), d=max(d, .25), lo=200); y = cut('319529', 0, r=np.clip(f / 2300, .5, 1.5) * R.uniform(.96, 1.04), d=max(d, .25), lo=200); z = mixd((x, .7), (y, .5)); t = np.arange(len(z)) / SR; z = z * np.exp(-t / max(.05, dec * 1.6))[:, None]; return fade(z / np.abs(z).max(), .0005, .03)
def debris(d, rate, size=.03, fall=1.):
    """grit and rubble: many small stones, and stones shaken together"""
    y = np.zeros((n_(d + .8), 2))
    for t in np.sort(R.exponential(d / 3 / fall, int(rate * d))):
        if t < d: s = np.clip(size * R.uniform(.5, 2.2), .02, 1.2); u = R.random(); q = cut('369981', r=np.clip(.95 / (s / .1) ** .28, .6, 2.4) * R.uniform(.8, 1.3), d=.3, lo=200) if u < .6 else cut('164747', r=R.uniform(.7, 1.3), d=.25, lo=250) if u < .9 else cut('204110', r=R.uniform(.55, 1.) * (.03 / s) ** .12, d=.4, lo=200, hi=6000); i = n_(t); q = turn(q, R.uniform(-.6, .6))[:len(y) - i]; y[i:i + len(q)] += q * R.uniform(.1, 1) ** 1.5 * np.exp(-t / d * 1.5)
    return y
def boom(d=2.5, f=46):
    """weight arriving: a slab dropped far away, with real thunder rolling out of it"""
    r = np.clip(f / 52, .5, 1.3); a = cut('332661', 0, r=r * .8, lo=24); b = pitch(raw('397952', 24)[n_(.64):n_(.64 + d * r + .1)], r); b = b / np.abs(b).max(); t = np.arange(len(b)) / SR; b = filt(b, None, 260) * (np.exp(-t / d * 3.2))[:, None]; y = mixd((a, .9), (b, .9)); return fade(y / np.abs(y).max(), .002, .2)
def step(g=1., kind='dirt'):
    ids = dict(dirt=('353799', '353799', '166510', '223154'), stone=('273112', '273104'))[kind]; return cut(ids[R.integers(len(ids))], r=R.uniform(.85, 1.08), d=.42, lo=70, hi=9000, gap=.25) * .55 * g
def clash(f=1., wood=1., ring=1.):
    """a blade or a trident on a shield: plywood and bronze"""
    return mixd((cut(['326782', '326795', '326800', '326841', '326848', '326851'][R.integers(6)], 0, r=.60 * f * R.uniform(.92, 1.08), lo=250, hi=9500), .55 * ring), (cut('54850', r=.85 * f * R.uniform(.9, 1.1), d=.7, lo=45, hi=5200), .9 * wood), (cut('340567', r=.8 * f, d=.4, lo=60), .4 * wood))
def swish(slow=.8): return cut(['372899', '395264', '395265', '388281'][R.integers(4)], 0, r=slow * R.uniform(.85, 1.15), lo=160)
def cloth(d=.4):
    x = raw('371717', 250, 9000); i = R.integers(0, len(x) - n_(d) - 1); y = x[i:i + n_(d)]; t = np.linspace(0, 1, len(y))[:, None]; return y / np.abs(y).max() * np.sin(np.pi * t ** .7) ** 1.5
def scuff(d=.5):
    """a foot dragged through sand"""
    h = hits('162254', 120, 7); a = h[R.integers(len(h))][0]; y = raw('162254', 150, 8000)[a:a + n_(d)]; t = np.linspace(0, 1, len(y))[:, None]; return y / np.abs(y).max() * np.sin(np.pi * np.clip(t, 0, 1) ** .6) ** 1.2
def stab(out=False):
    """a blade going in, and coming out again: a knife in a melon, a hard chop and its withdrawal, wet cloth under it"""
    if out: return mixd((cut('269483', 0, r=.85, d=.30, lo=250, hi=7000), .35), (swish(.9)[:n_(.4)], .45), (cut('328816', 0, r=.9, d=.45, lo=120, hi=6000), .7))
    return mixd((cut('411743', 1, r=.82, d=.30, lo=70, hi=8000), .9), (cut('269483', 0, r=.70, d=.35, lo=60, hi=5000), .5), (cut('328816', 0, r=.8, d=.4, lo=120, hi=5000), .35))
def grunt(): return cut('128227', 0, r=.92, d=.40, lo=90, hi=4200)
def fall(): return mixd((cut(['346692', '346693', '346694', '346695'][R.integers(4)], 0, lo=35), 1.), (cut('187136', 0, r=.8, lo=60), .5), (scuff(.7), .35))
# ---- places
def wind(d, seed=0, lo=180, hi=900, g=1.):
    a = bed('380941', d, 1., lo, None, .9, 7.1, seed=seed, L=4); b = swap(bed('244296', d, .9, 140, 1300, seed=seed + 1, L=5)); return (a * np.clip(hi / 900, .5, 1.3) + b * .55) * .45 * g
def leaves(d, seed=0): return bed('380941', d, 1.08, 500, None, .9, 7.1, seed=seed, L=4)
def fire(d, seed=0, g=1.):
    y = (bed('264312', d, .92, 45, None, seed=seed, L=6) * .7 + swap(bed('418274', d, .85, 90, None, seed=seed + 1, L=6)) * .6 + bed('363092', d, .8, 60, 5000, seed=seed + 2, L=6) * .35); return 5 * np.tanh(y / 5) * .35 * g          # no single crack louder than the fire
def fountain(d, amt=1., seed=0):
    """water falling on stones, a brook, a fountain in Lisbon"""
    return (bed('179361', d, .97, 160, None, 2.2, 11.5, seed=seed, L=5) * .65 + swap(bed('222752', d, 1., 160, None, seed=seed + 1)) * .5 + bed('156969', d, 1., 160, None, seed=seed + 2, L=6) * .4) * .20 * (.35 + .65 * amt)
def crowd(d, seed=0, bright=1.):
    """four real crowds, cheering and chanting, each several times over from a different place and at a slightly different size, until they fill an amphitheatre"""
    g = np.random.default_rng(seed); y = np.zeros((n_(d), 2)); src = (('184833', 1.), ('321578', .8), ('274516', .55), ('155639', .35))
    for k in range(3):
        for i, v in src: x = bed(i, d, g.uniform(.90, 1.02), 120, 9000 * bright, seed=int(g.integers(1e6)), L=g.uniform(2.5, 5)); y += turn(x, g.uniform(-.8, .8)) * v
    return y / y.std() * .7
def crickets(d, seed=0): return (bed('253645', d, 1., 1800, None, seed=seed, L=6) * .7 + swap(bed('220281', d, 1.06, 1800, None, seed=seed + 1, L=6)) * .5) * .5
def cicadas(d, seed=0): return bed('20062', d, .97, 2500, None, seed=seed, L=6) * .5
def birds(bus, a, b, rate, g, kind=0, seed=0):
    """kind 0: small birds round about; 1: swifts going over"""
    d = b - a; x = (bed('98447', d, 1.03, 1500, None, seed=seed + int(a * 7), L=2.4) * .6 + swap(bed('388072', d, 1., 1500, None, seed=seed + int(a * 3), L=5)) * .6 + bed('244357', d, .96, 1800, None, seed=seed + int(a), L=7) * .35) if kind == 0 else bed('395629', d, .98, 2500, None, 1.5, seed=seed + int(a * 5), L=7)
    bus.add(a, fade(x, min(1., d / 4), min(1., d / 4)), g * .30 * (.5 + min(rate, 2.5) / 2.5))
def bell(f=220, d=7.):
    i, a, r0 = (('56926', 21.30, 236.), ('394657', 11.78, 262.))[int(f > 200)]; r = np.clip(f / r0, .5, 1.5); x = pitch(raw(i, 120, 7000)[n_(a):], r)[:n_(d)]; return fade(x / np.abs(x).max(), .002, len(x) / SR * .45)
def creak(d=.8, f=170):
    """timber under load"""
    i, r = (('125956', .62), ('188204', .7), ('95264', .75), ('273466', .55))[R.integers(4)]; h = hits(i, 150, 7, .15); a = h[R.integers(len(h))][0]; r *= np.clip(f / 170, .7, 1.8) * R.uniform(.9, 1.1); x = pitch(raw(i, 170, 6000)[a:a + n_(d * r) + 2], r); return fade(x / (np.abs(x).max() + 1e-9), .05, .2) * .8
def bubbles(d, rate, fl=500, fh=4200, rise=.18, seed=0):
    """air let go under water: single bubbles picked out of recordings and laid down again as thick or as thin as the shot wants them"""
    g = np.random.default_rng(seed); N = n_(d + .3); y = np.zeros((N, 2)); c = np.sqrt(fl * fh); k = min(int(rate * d * .22) + 2, 900)
    for _ in range(k):
        i, f0 = (('411761', 676.), ('332658', 634.), ('423959', 477.))[g.integers(3)]; h = hits(i, 120); a, b = h[g.integers(len(h))]; r = np.clip(c / f0 * np.exp(g.normal(0, .28)), .35, 2.2); x = pitch(raw(i, 120)[a:min(b, a + n_(.45))], r); x = fade(x / (np.abs(x).max() + 1e-9), .002, .05); p = n_(g.uniform(0, d)); x = turn(x, g.uniform(-.8, .8))[:N - p]; y[p:p + len(x)] += x * g.uniform(.15, 1) ** 2 * .8
    return y
def scooter(d, tc, seed=0):
    """a scooter in a Genoa side street, its nearest moment moved to tc"""
    x = raw('55035', 70); e = sg.sosfiltfilt(sg.butter(1, 1.5 / SR * 2, output='sos'), np.abs(x).max(1)); p = int(np.argmax(e)); r = (.96, 1.05, 1.12)[seed % 3]; x = pitch(x, r); p = int(p / r); y = np.zeros((n_(d), 2)); a = p - n_(tc); s = max(0, -a); q = x[max(0, a):max(0, a) + len(y) - s]; y[s:s + len(q)] = q; pan = np.tanh((np.arange(len(y)) / SR - tc) * 1.6) * (1 if seed % 2 == 0 else -1); y = y.mean(1); an = (pan * .8 + 1) * np.pi / 4; return fade(np.stack([y * np.cos(an), y * np.sin(an)], 1) / (np.abs(y).max() + 1e-9), .15, .3)
