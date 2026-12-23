"""Sound effects, synthesised from physics-flavoured parts: struck stone, bubbles, crowds, fire, falling masonry. Nothing sampled."""
import numpy as np, os, sys
from scipy import signal as sg
from timeline import T, LEN, TOTAL, VO19
import shots_const as K
WORK = os.environ.get('SPOLIA_WORK', '/tmp/claude-0/s/085673141659/scratchpad'); SR = 48000
R = np.random.default_rng(11); n_ = lambda s: int(s * SR); tt = lambda d: np.arange(n_(d)) / SR
def bp(x, lo, hi, o=2): return sg.sosfilt(sg.butter(o, [max(10, lo) / SR * 2, min(23000, hi) / SR * 2], 'band', output='sos'), x, axis=0)
def lp(x, f, o=2): return sg.sosfilt(sg.butter(o, f / SR * 2, output='sos'), x, axis=0)
def hp(x, f, o=2): return sg.sosfilt(sg.butter(o, f / SR * 2, 'high', output='sos'), x, axis=0)
def noise(d, col=0., seed=None):
    r = np.random.default_rng(seed) if seed is not None else R; n = n_(d); X = np.fft.rfft(r.standard_normal(n)); f = np.fft.rfftfreq(n, 1 / SR); f[0] = f[1]; x = np.fft.irfft(X * np.maximum(f, 20) ** (-col / 2), n); return x / (x.std() + 1e-9)
def st(x, pan=0., width=0.):                         # mono -> stereo
    a = (pan + 1) * np.pi / 4; return np.stack([x * np.cos(a), x * np.sin(a)], 1) * 1.2
def wide(d, col, seed): return np.stack([noise(d, col, seed), noise(d, col, seed + 1000)], 1)
def slow(d, rate, lo=0., hi=1., seed=0):             # wandering control signal
    m = int(d * rate) + 4; r = np.random.default_rng(seed).random(m); x = np.linspace(0, m - 3, n_(d)); i = x.astype(int); u = x - i; u = u * u * (3 - 2 * u); return lo + (hi - lo) * (r[i] * (1 - u) + r[i + 1] * u)
def env(d, a=.01, r=.05): e = np.ones(n_(d)); k = max(1, n_(a)); e[:k] *= np.linspace(0, 1, k); k = max(1, n_(r)); e[-k:] *= np.linspace(1, 0, k) ** 1.5; return e
class Bus:
    def __init__(s): s.x = np.zeros((n_(TOTAL + 8), 2))
    def add(s, t, y, g=1.):
        if y.ndim == 1: y = st(y)
        i = n_(t); 
        if i < 0: y = y[-i:]; i = 0
        k = min(len(y), len(s.x) - i); s.x[i:i + k] += y[:k] * g
def modal(freqs, decays, amps, d, r=R):
    t = tt(d); x = np.zeros(len(t))
    for f, q, a in zip(freqs, decays, amps): x += a * np.exp(-t / q) * np.sin(2 * np.pi * f * t + r.uniform(0, 6.28))
    return x
def stone(size=1., hard=1., d=None):                 # a struck or falling stone; size in metres-ish
    f0 = 620 / size ** .8 * R.uniform(.8, 1.25); m = 9; fr = f0 * np.cumsum(np.r_[1, R.uniform(.28, .75, m - 1)]); fr = np.minimum(fr, 15000); d = d or min(1.6, .12 + .4 * size); x = modal(fr, .045 * size ** .7 * R.uniform(.5, 1.3, m) / np.sqrt(np.arange(1, m + 1)), hard ** np.arange(m) / np.arange(1, m + 1) ** .8, d); c = noise(d, .6) * np.exp(-tt(d) / (.006 + .012 * size)); y = x + .8 * bp(c, 200 / size ** .6, 9000 / size ** .4); return y / (abs(y).max() + 1e-9)
def debris(d, rate, size=.03, fall=1.):
    x = np.zeros(n_(d + .5)); 
    for t in np.sort(R.exponential(d / 3 / fall, int(rate * d))):
        if t < d: s = stone(size * R.uniform(.5, 2.2), .9, .12); i = n_(t); x[i:i + len(s)] += s * R.uniform(.1, 1) * np.exp(-t / d * 1.5)
    return x
def ting(f=2900, dec=.35, d=.9): m = np.array([1, 1.51, 2.32, 2.93, 3.91, 5.2]); x = modal(f * m * R.uniform(.99, 1.01, 6), dec / m ** .7, [1, .6, .5, .35, .22, .15], d); return x / abs(x).max()
def boom(d=2.5, f=46): t = tt(d); x = np.sin(2 * np.pi * (f * t + 26 * (1 - np.exp(-t * 9)) / 9 * 2)) * np.exp(-t * 2.6); return x + .5 * lp(noise(d, 1.5), 140) * np.exp(-t * 4)
def bubbles(d, rate, fl=500, fh=4200, rise=.18, seed=0):    # Minnaert: each bubble a small rising chirp
    r = np.random.default_rng(seed); x = np.zeros((n_(d + .3), 2))
    for _ in range(int(rate * d)):
        f = np.exp(r.uniform(np.log(fl), np.log(fh))); q = r.uniform(.8, 2.4) * 9 / f * 4 + .003; L = min(.22, q * 7); t = tt(L); y = np.sin(2 * np.pi * f * (t + rise * t * t * r.uniform(0, 14))) * np.exp(-t / q) * np.minimum(1, t / .0008) * (700 / f) ** .5 * r.uniform(.2, 1) ** 2; i = n_(r.uniform(0, d)); a = r.uniform(.2, 1.35); x[i:i + len(y), 0] += y * np.cos(a); x[i:i + len(y), 1] += y * np.sin(a)
    return x
def fountain(d, amt=1., seed=0): t = n_(d); b = bubbles(d, 420 * amt, 420, 5200, seed=seed)[:t]; h = bp(wide(d, .4, 50 + seed), 900, 9000) * .055 * slow(d, 7, .7, 1.2, seed)[:, None]; return b * .30 + h * amt
def wind(d, seed=0, lo=180, hi=900, g=1.):
    x = wide(d, 1., 100 + seed); a = slow(d, .55, .25, 1, seed)[:, None]; b = slow(d, .4, .1, 1, seed + 5)[:, None]; return (bp(x, lo, hi) * a + .5 * bp(x, hi, hi * 3) * b ** 2) * g * .5
def crowd(d, seed=0, bright=1.):
    r = np.random.default_rng(seed); x = np.zeros((n_(d), 2)); t = tt(d)
    for _ in range(90):                               # ninety throats standing in for fifty thousand
        f0 = r.uniform(95, 320); f = f0 * (1 + .06 * slow(d, 3, -1, 1, r.integers(1e9))); ph = 2 * np.pi * np.cumsum(f) / SR; s = sg.sawtooth(ph) * slow(d, r.uniform(1.5, 4), 0, 1, r.integers(1e9)) ** 2; F = r.choice([[700, 1200, 2600], [450, 900, 2400], [600, 1700, 2500], [350, 800, 2300]]); y = sum(bp(s, q * .88, q * 1.14, 1) * g for q, g in zip(F, (1, .6 * bright, .28 * bright))); a = r.uniform(0, 1.57); x[:, 0] += y * np.cos(a); x[:, 1] += y * np.sin(a)
    x = x / x.std() * .5; h = bp(wide(d, .9, seed + 77), 250, 3200); return x + h / h.std() * .5
def fire(d, seed=0, g=1.):
    r = np.random.default_rng(seed); x = lp(wide(d, 1.4, 200 + seed), 420) * slow(d, 6, .4, 1, seed)[:, None] * .5; x += bp(wide(d, 0, 300 + seed), 1500, 7000) * .03
    for _ in range(int(26 * d)): i = r.integers(0, len(x) - 3000); L = r.integers(60, 900); y = r.standard_normal(L) * np.exp(-np.arange(L) / L * 5) * r.uniform(.05, 1) ** 3 * 2.6; a = r.uniform(.2, 1.35); x[i:i + L, 0] += y * np.cos(a); x[i:i + L, 1] += y * np.sin(a)
    return hp(x, 40) * g
def bell(f=220, d=7.): m = np.array([.5, 1, 1.19, 1.5, 2, 2.51, 2.66, 3.01, 4.1, 5.4]); a = np.array([.5, .8, .55, .4, .9, .3, .25, .35, .18, .1]); x = modal(f * m, 3.4 / m ** .8, a, d) + modal(f * m * 1.003, 3. / m ** .8, a * .6, d); x[:n_(.004)] *= np.linspace(0, 1, n_(.004)); return x / abs(x).max()
def bird(kind=0):
    if kind == 0:                                     # sparrow
        d = R.uniform(.05, .11); t = tt(d); f = R.uniform(3000, 4600) * (1 + .25 * np.sin(np.pi * t / d * R.uniform(.8, 2))); return np.sin(2 * np.pi * np.cumsum(f) / SR) * np.sin(np.pi * t / d) ** .7
    d = R.uniform(.4, .8); t = tt(d); f = 5200 - 1300 * t / d + 180 * np.sin(2 * np.pi * 32 * t); return (np.sin(2 * np.pi * np.cumsum(f) / SR) + .3 * np.sin(4 * np.pi * np.cumsum(f) / SR)) * np.sin(np.pi * t / d)      # swift
def birds(bus, a, b, rate, g, kind=0, seed=0):
    t = a
    while t < b:
        t += R.exponential(1 / rate); k = R.integers(1, 6) if kind == 0 else 1; p = R.uniform(-.9, .9); v = R.uniform(.2, 1)
        for i in range(k):
            if t + i * .13 < b: bus.add(t + i * .13 * R.uniform(.9, 1.1), st(bird(kind), p), g * v)
def crickets(d, seed=0):
    x = np.zeros((n_(d), 2)); t = tt(d); r = np.random.default_rng(seed)
    for _ in range(7): f = r.uniform(3900, 4900); per = r.uniform(.45, .8); ph = (t + r.uniform(0, 1)) % per; y = np.sin(2 * np.pi * f * t) * (np.sin(2 * np.pi * 34 * t) > 0) * (ph < .16); a = r.uniform(0, 1.57); x += lp(y, 9000)[:, None] * np.array([np.cos(a), np.sin(a)]) * r.uniform(.2, 1)
    return x
def creak(d=.8, f=170): t = tt(d); q = f * (1 + .35 * slow(d, 6, -1, 1, R.integers(1e9))); x = sg.sawtooth(2 * np.pi * np.cumsum(q) / SR) * slow(d, 14, 0, 1, R.integers(1e9)) ** 2; return sum(bp(x, c * .9, c * 1.12, 1) for c in (480, 930, 1700, 2600)) * env(d, .08, .2)
def step(g=1.): d = .16; return (lp(noise(d, 1.), 420) * np.exp(-tt(d) / .025) * .7 + bp(noise(d, 0), 900, 5000) * np.exp(-tt(d) / .02) * .12) * g
def scooter(d, tc, seed=0):
    t = tt(d); rel = (t - tc); v = 5.; dist = np.sqrt((v * rel) ** 2 + 9); dop = 1 / (1 + v * v * rel / dist / 343); f = 78 * (1 + .10 * slow(d, 2, -1, 1, seed)) * dop * (1 + .10 * np.clip(rel, -1, 1)); ph = np.cumsum(f) / SR; pul = np.exp(-((ph % 1) * 14)) * (1 + .3 * slow(d, 30, -1, 1, seed + 1)); x = sum(bp(pul + .15 * noise(d, .3) * np.exp(-((ph % 1) * 6)), c * .85, c * 1.18, 1) * g for c, g in ((190, 1), (420, 1.), (1150, .8), (2400, .45))); g = 9 / dist ** 2; a = np.clip(v * rel / 9, -1, 1) * (1 if seed % 2 == 0 else -1); a = (a + 1) * np.pi / 4; return np.stack([x * np.cos(a), x * np.sin(a)], 1) * g[:, None]
def ir(d, col, seed, pre=.0, hf=5000):
    t = tt(d); x = wide(d, 0, seed) * np.exp(-6.9 * t / d)[:, None]; x = lp(x, hf, 1) * .6 + hp(lp(x, hf * .4, 1), 120, 1); x = np.concatenate([np.zeros((n_(pre), 2)), x]); return x / np.sqrt((x ** 2).sum(0).mean())
def verb(x, d=2., mix=.3, hf=5000, pre=.015, seed=7): I = ir(d, 0, seed, pre, hf); w = np.stack([sg.fftconvolve(x[:, i], I[:, i])[:len(x)] for i in (0, 1)], 1); return x + w * mix

def build():
    B = {k: Bus() for k in ('amb', 'fx', 'close', 'under', 'hall')}; amb, fx, cl, un, hall = B['amb'], B['fx'], B['close'], B['under'], B['hall']; F = lambda s: T[s]
    # 01
    t = F('s01'); amb.add(t, wind(11.4, 1) * env(11.4, 2.5, .8)[:, None], .10); amb.add(t, bubbles(11, 16, 240, 900, .1, 1) , .16); w = lp(wide(11.4, 1.2, 9), 700) * slow(11.4, .7, .1, 1, 3)[:, None] ** 2; amb.add(t, w * env(11.4, 2, .6)[:, None], .10); amb.add(t, crickets(9, 3) * env(9, 3, 3)[:, None], .010); birds(amb, t + 2, t + 9.6, .8, .035, 0)
    amb.add(t + 10.0, bubbles(1.0, 160, 200, 1500, .3, 5) * env(1.3, .02, .8)[:, None], .5); fx.add(t + 9.95, lp(noise(1.6, 1.5), 260) * env(1.6, .05, 1.3), .5)
    # 02, 03, 22b, 23 under water
    def under(t, d, seed): x = lp(wide(d, 1.8, 400 + seed), 260) * slow(d, .5, .5, 1, seed)[:, None]; un.add(t, x * env(d, .8, .8)[:, None], .42); un.add(t, bubbles(d, 7, 260, 1100, .5, seed), .16)
    under(F('s02'), 9.8, 1); under(F('s03') - .3, 8.1, 2); [un.add(F('s03') + i * .56, lp(st(stone(3., .6)), 420), .20) for i in range(13)]; un.add(F('s02') + 5.95, lp(noise(.7, 1.), 500) * env(.7, .02, .6), .06)
    # 04
    t = F('s04'); fx.add(t + .02, st(boom(3., 32)), .30); amb.add(t, lp(wide(7, 2., 21), 110) * env(7, .4, .3)[:, None], .20)
    for i, b in enumerate(K.BLOWS04):
        k = i / 6; hall.add(t + b, st(stone(2.6, .8)), .50 + .4 * k); hall.add(t + b, st(ting(1500, .28)), .10 + .10 * k); hall.add(t + b, st(boom(1.8, 50)), .45 + .5 * k); fx.add(t + b + .04, st(debris(1.4, 12 + 16 * i, .05), .2), .16 + .14 * k)
    fx.add(t + 5.9, st(debris(2.2, 90, .3)), .5); fx.add(t + 5.85, wide(1.2, .7, 31) * (tt(1.2)[:, None] / 1.2) ** 2, .10)
    # 05
    amb.add(F('s05'), wind(5.6, 4, 250, 700) * env(5.6, .3, .8)[:, None], .05); fx.add(F('s05') + .0, st(boom(3.5, 38)), .5)
    # 06, 07
    t = F('s06'); amb.add(t, wind(27, 5) * env(27, .5, 1.)[:, None], .07); birds(amb, t, t + 9, 1., .02, 0); [hall.add(t + s, st(stone(.6, 1.), R.uniform(-.8, .8)), R.uniform(.03, .10)) for s in np.arange(.3, 9.0, .31) + R.uniform(-.05, .05, 29)[:len(np.arange(.3, 9.0, .31))]]; [hall.add(t + s, st(ting(R.uniform(2300, 3400), .16, .5), R.uniform(-.8, .8)), R.uniform(.008, .03)) for s in np.arange(.4, 9, .43)]; [amb.add(t + s, st(creak(1.1, 120), -.6), .035) for s in (.8, 2.9, 5.1, 7.2)]
    t = F('s07')
    for i, b in enumerate(K.BLOW07): v = R.uniform(.75, 1.05); cl.add(t + b, st(ting(3300 * R.uniform(.96, 1.04), .13, .4), .05), .17 * v); cl.add(t + b, st(stone(.35, .9), .05), .34 * v); cl.add(t + b, lp(st(stone(.9, .5)), 700), .3 * v); cl.add(t + b + .03, st(debris(.5, 34, .012, 2), .1), .12)
    # 08a, 08
    t = F('s08a'); [cl.add(t + s, st(creak(1.3, 95), p), .10) for s, p in ((.2, -.3), (1.5, .3), (2.8, 0), (3.6, .2))]; hall.add(t + 4.3, st(boom(2.4, 40)), .9); hall.add(t + 4.3, st(stone(3.4, .7)), .7); cl.add(t + 4.35, st(debris(1.5, 60, .05)), .25); cl.add(t + 3.9, st(bp(noise(.5, .5), 300, 2500) * env(.5, .3, .1)), .20)
    t = F('s08'); 
    for s in np.sort(R.uniform(.1, 8.3, 210)): hall.add(t + s, st(stone(R.uniform(.7, 2.6), .8), R.uniform(-.9, .9)), R.uniform(.03, .16))
    amb.add(t, crowd(10.8, 3, .8) * env(10.8, 1, .4)[:, None] * np.linspace(.3, 1, n_(10.8))[:, None], .045); fx.add(t + 7.9, st(boom(4, 34)), .7); amb.add(t, wind(11, 7) * env(11, .4, .3)[:, None], .06)
    # 09, 10
    t = F('s09'); c = crowd(15.6, 9); lv = np.interp(tt(15.6), [0, .15, 1.2, 3., 5.5, 7, 7.2, 8.5, 12, 13.4, 13.6, 14.6, 15.6], [.0, 1, .85, 1., .8, .85, .30, .22, .30, .55, .95, .6, .05]); c = c * lv[:, None]; k = n_(7.); low = lp(c, 900); x = np.interp(np.arange(len(c)), [k - 2000, k + 2000], [0, 1])[:, None]; hall.add(t, c * (1 - x) + low * x * 1.3, .30)
    t = F('s10')
    for i, b in enumerate(K.CLASH10): p = [-.1, .1, -.2, .1, 0][i]; hall.add(t + b, st(ting([1900, 2300, 1500, 2100, 900][i], .5 if i < 4 else .2, 1.6), p), .30); hall.add(t + b, st(modal([210, 340, 560, 880], [.12, .09, .06, .04], [1, .7, .5, .3], .5), p), .26); fx.add(t + b, st(boom(1.2, 62)), .35)
    for b in np.r_[.3, .75, 1.2, 1.4, 2.0, 2.45, 2.9, 3.3, 4.0, 4.4, 4.9, 5.2, 5.8, 6.3, 6.9, 7.3]: cl.add(t + b, st(bp(noise(.22, .4), 300, 4200) * env(.22, .03, .16), R.uniform(-.4, .4)), .10); cl.add(t + b, st(step()), .25)
    for b in np.arange(.2, 8.2, .85): cl.add(t + b, st(bp(noise(.42, .6), 500, 1900) * np.sin(np.pi * tt(.42) / .42) ** 2, -.25), .045); cl.add(t + b + .41, st(bp(noise(.36, .6), 380, 1500) * np.sin(np.pi * tt(.36) / .36) ** 2, .25), .04)
    fx.add(t + 7.35, st(boom(1.6, 55)), .7); cl.add(t + 7.4, st(bp(noise(.9, .6), 200, 3500) * env(.9, .02, .8)), .22)
    t = F('s10b'); amb.add(t, wind(8, 9, 250, 1100) * env(8, .3, 1.)[:, None], .16); hall.add(t, lp(crowd(3, 14), 500) * env(3, .02, 2.9)[:, None], .16); [cl.add(t + s, st(bp(noise(1.1, .6), 420, 1500) * np.sin(np.pi * tt(1.1) / 1.1) ** 2), .045) for s in (.3, 1.9, 3.7)]
    # 11: wind goes round the year
    t = F('s11'); amb.add(t, wind(13.2, 12, 200, 1200) * env(13.2, .6, .8)[:, None], .15); birds(amb, t + 2.5, t + 7.6, 2.2, .045, 0); birds(amb, t + 4, t + 7.4, .9, .012, 1); amb.add(t + 4.2, bp(wide(3.4, 0, 88), 4200, 7800) * (.55 + .45 * np.sin(2 * np.pi * 21 * tt(3.4)))[:, None] * env(3.4, 1., 1.)[:, None], .018); amb.add(t + 8.6, wind(4.6, 13, 500, 1700) * env(4.6, .8, 1.4)[:, None], .20); amb.add(t + 7.2, bp(wide(1.8, 0, 91), 2500, 9000) * slow(1.8, 14, 0, 1, 4)[:, None] ** 2 * env(1.8, .5, .6)[:, None], .05)
    for s in (5.9, 6.25): d = .30; q = tt(d); amb.add(t + s, st(bp(sg.sawtooth(2 * np.pi * np.cumsum(620 + 240 * np.sin(np.pi * q / d)) / SR) + .5 * noise(d), 700, 2600) * np.sin(np.pi * q / d), .5), .018)       # a fox, far off
    # 12
    t = F('s12'); amb.add(t, crickets(8.2, 5) * env(8.2, .5, .5)[:, None], .010); cl.add(t, fire(8.2, 4) * env(8.2, .3, .3)[:, None], .10); amb.add(t, wind(8.2, 15, 120, 500) * env(8.2, .4, .4)[:, None], .06)
    for b in K.HIT12: hall.add(t + b, st(ting(1200, .18, .6), .35), .13); cl.add(t + b, st(stone(.7, .9), .35), .42); cl.add(t + b + .03, st(debris(.7, 40, .02), .4), .20)
    for s in (1.2, 2.6, 3.7, 4.6): cl.add(t + s, st(creak(.5, 420), .4), .05)
    cl.add(t + K.OUT12, st(ting(1650, .5, 1.4), .4), .12); [cl.add(t + K.OUT12 + .62 + s, st(ting(1650 * m, .7 / (1 + i), 1.6), .3), .30 / (1 + i)) for i, (s, m) in enumerate(((0, 1), (.23, 1.02), (.36, .99), (.43, 1.01)))]
    # 13 : every landing in the simulation makes a noise
    t = F('s13'); z = np.load(f'{WORK}/stone/collapse.npz')['M']; V = np.diff(z, axis=0) * 24; jerk = np.linalg.norm(np.diff(V, axis=0), axis=2); ev = np.argwhere(jerk > 5.5); w = jerk[ev[:, 0], ev[:, 1]]; o = R.permutation(len(ev))[:1500]; ev, w = ev[o], w[o]; lib = [stone(q, .75) for q in np.exp(np.linspace(np.log(.8), np.log(5), 24)) for _ in range(2)]; P0 = z[0].mean(0)
    for (f, k), q in zip(ev, w): fx.add(t + 1.5 + f / 24 / .92, st(lib[R.integers(0, 48)], np.clip((z[f, k] - P0) @ np.array([-.5, .5, 0]) / 40, -.8, .8)), min(.30, .012 * q))
    q = lp(wide(10, 2.2, 61), 95) * np.interp(tt(10), [0, .4, 1.5, 3.5, 6, 9.5], [0, .25, .8, 1.3, .8, 0])[:, None]; fx.add(t, q, .85); fx.add(t + 1.4, lp(wide(8.5, 1.1, 63), 1500) * np.interp(tt(8.5), [0, .4, 2.5, 4.5, 8.4], [0, .4, 1, .7, 0])[:, None], .32); [fx.add(t + s, st(boom(3, 30 + 3 * i)), 1.0) for i, s in enumerate((1.5, 2.6, 3.1, 3.9, 4.4, 5.2))]
    fx.add(t + 5, st(debris(4, 60, .15)), .22)
    # 14
    t = F('s14'); amb.add(t - .2, crickets(9.9, 8) * env(9.9, 1.5, .8)[:, None], .035); amb.add(t, wind(9.7, 18, 250, 1500) * env(9.7, 1, .6)[:, None], .13); amb.add(t + 5.2, st(bell(196, 5), -.6), .022); [amb.add(t + s, st(bell(900 * m, 1.2), .6), .006) for s, m in ((1.4, 1), (1.9, 1.2), (3.3, 1), (6.6, 1.2), (7.1, 1))]
    # 15
    t = F('s15'); cl.add(t, fire(12.1, 9) * env(12.1, .5, .6)[:, None], .30); fx.add(t, lp(wide(12.1, 1.7, 71), 170) * slow(12.1, 3, .5, 1, 5)[:, None] * env(12.1, .5, .6)[:, None], .34); [cl.add(t + s, st(stone(.6, .7), .5), .12) for s in (2.1, 4.9, 7.5, 10.3)]; [cl.add(t + s, st(ting(4200, .05, .3) + stone(.1, 1., .3), -.3), .10) for s in (3.2, 6.8, 9.1)]
    # 16
    t = F('s16'); 
    for s in np.arange(.1, 6.9, .68): cl.add(t + s, st(creak(.62, R.choice([150, 185, 210])), R.uniform(-.3, .1)), .11)
    cl.add(t, bp(wide(7.1, .8, 81), 150, 2600) * (.4 + .6 * slow(7.1, 9, 0, 1, 7)[:, None] ** 2) * env(7.1, .15, .2)[:, None], .09); [cl.add(t + s, lp(st(stone(1.6, .5)), 600), R.uniform(.1, .35)) for s in R.uniform(0, 6.8, 15)]; [cl.add(t + s, st(step(), -.3), .22) for s in np.arange(.2, 6.8, .683)]; [cl.add(t + s, st(step(1.3), .5), .30) for s in np.arange(.1, 6.8, .41)]; birds(amb, t, t + 7, 1.6, .03, 0); amb.add(t, wind(7.1, 22) * env(7.1, .2, .2)[:, None], .06)
    # 17
    t = F('s17')
    for s in np.arange(1.0, 9.5, .22 / 1.0): k = R.random(); cl.add(t + s + R.normal(0, .006), st(ting(2900 * R.uniform(.9, 1.15), .10, .3), R.uniform(-.5, .5)), .055 * (.5 + k)); cl.add(t + s, st(stone(.4, .9), R.uniform(-.5, .5)), .15 * (.4 + k)); (k > .6) and cl.add(t + s + .05, st(debris(.6, 30, .03), R.uniform(-.6, .6)), .13)
    [cl.add(t + s, st(stone(1.2, .7), .2), .25) for s in (2.3, 4.1, 5.8, 7.4)]
    # 18, 19, 20, 21, 22 : the fountain
    t = F('s18'); a = K.WATER18; amb.add(t, wind(13, 25, 250, 800) * env(13, .4, .5)[:, None], .05); birds(amb, t, t + 13, .7, .022, 0); [cl.add(t + s, bubbles(.06, 40, 900, 1600, .2, i), .5) for i, s in enumerate((.9, 1.7, 2.2, 2.5))]; cl.add(t + 2.1, bp(noise(1., 1.), 90, 420) * env(1., .7, .1), .25)
    x = fountain(TOTAL * 0 + 10.1, 1., 1); x *= np.interp(tt(10.1), [0, .25, .8, 4, 10.1], [0, .5, .9, .75, .8])[:, None]; sh = lp(x, 1500); m = np.interp(tt(10.1), [0, 3, 5], [0, .0, .25])[:, None]; cl.add(t + a + .32, x * (1 - m) + sh * m, .42); cl.add(t + K.SPILL18, bubbles(5.6, 150, 900, 6000, .1, 4)[:n_(5.6)] * env(5.6, 1., .2)[:, None], .22)
    t = F('s19'); g = np.interp(tt(12.5), [0, 3.2, 3.5, 6.0, 6.3, 12.5], [.8, .8, 1, 1, .7, .7])[:, None]; cl.add(t, fountain(12.5, .9, 2) * g, .24); [hall.add(t + s, st(bell(174, 5), -.3), .10) for s in (.1, 1.7)]; [cl.add(t + s, lp(st(step()), 300), .12) for s in np.arange(.2, 3.1, .56)]
    t2 = t + K.ERA19[1]; hall.add(t2 + .1, st(bell(98, 5)), .22); [cl.add(t2 + s, st(stone(.22, .7), -.2 + .1 * i), .16) for i, s in enumerate((.35, 1.15, 1.95, 2.6))]; amb.add(t2, wind(2.9, 31, 150, 600) * env(2.9, .2, .3)[:, None], .22)
    t3 = t + K.ERA19[2]; bt = .2375
    for i in range(12):
        s = t3 + .1 + i * bt; [cl.add(s + R.uniform(0, .03), st(step(.8), R.uniform(-.7, .7)), .20) for _ in range(6)] if i % 2 == 0 else None
        for j, v in ((0, 1.), (.5, .4), (.75, .5)) if i % 4 != 3 else ((0, 1), (.25, .5), (.5, .7), (.75, .6)): y = (bp(noise(.13, 0), 900, 8000) * np.exp(-tt(.13) / .035) * .5 + modal([190, 330], [.03, .02], [1, .5], .13)); cl.add(s + j * bt, st(y, .15), .13 * v)
    t4 = t + K.ERA19[3]; cl.add(t4 - .2, scooter(3.6, 1.15, 0), .55); cl.add(t4 - .2, scooter(3.6, 2.05, 1), .5); cl.add(t4 - .2, scooter(3.6, 3.0, 2), .5); [cl.add(t4 + s, st(modal([415, 830, 1245, 1660, 2075], [9] * 5, [1, .8, .6, .4, .3], .16) * env(.16, .01, .03), -.3), .035) for s in (.75, .97)]
    t = F('s20'); cl.add(t, fountain(9.1, .9, 3), .20); birds(amb, t, t + 9, 1.6, .03, 0); birds(amb, t, t + 9, .4, .012, 1); amb.add(t, wind(9.1, 35, 300, 900), .04); [cl.add(t + s, bubbles(.35, 90, 900, 3500, .2, 9 + i), .25) for i, s in enumerate((2.95, 3.6, 4.3, 5.8, 6.5))]
    t = F('s21'); cl.add(t, fountain(7., .9, 4) * np.interp(tt(7), [0, 1.5, 7], [1, .8, 0])[:, None], .22); amb.add(t, wind(15.5, 41, 180, 900) * np.interp(tt(15.5), [0, 5, 9, 15.5], [.2, .6, 1, .9])[:, None], .13); [hall.add(t + s, st(bell(f, 6), p), g) for s, f, p, g in ((5.2, 220, -.5, .05), (6.9, 220, -.5, .06), (8.6, 220, -.5, .06), (7.6, 164.8, .6, .05), (9.7, 164.8, .6, .05), (11.8, 164.8, .6, .05), (10.3, 220, -.5, .05), (12.6, 293.7, .1, .03))]; birds(amb, t + 5.5, t + 15.3, 2.4, .02, 1); birds(amb, t, t + 7, 1.6, .025, 0)
    f = bp(wide(9, .2, 95), 1200, 6000) * (.5 + .5 * slow(9, 9, 0, 1, 12)[:, None]) * np.interp(tt(9), [0, 3, 6, 9], [0, 1, .8, .6])[:, None]; amb.add(t + 6.4, f, .035)
    t = F('s22'); cl.add(t, bubbles(11, 60, 380, 2400, .15, 21) * env(11.3, .4, 1.2)[:, None], .34); cl.add(t, bp(wide(11.2, .7, 97), 250, 2600) * slow(11.2, 2, .5, 1, 14)[:, None] * env(11.2, .4, 1.2)[:, None], .035); cl.add(t + K.LOOSE22, st(stone(.05, 1., .1)), .22)
    under(F('s23') - .4, 11.6, 6); un.add(F('s23') + 7.72, lp(st(stone(.25, .8, .5)), 1800), .5); under(F('end') - .5, 5., 8)
    out = {}
    out['amb'] = verb(amb.x, 1.6, .22, 6000); out['fx'] = verb(fx.x, 2.6, .28, 3500); out['close'] = verb(cl.x, .7, .16, 6500, .006); out['under'] = verb(un.x, 3., .5, 900); out['hall'] = verb(hall.x, 2.8, .55, 4200, .03); return out
if __name__ == '__main__':
    import soundfile as sf; o = build(); mix = sum(o.values()); [sf.write(f'{WORK}/audio/sfx_{k}.wav', v.astype(np.float32), SR, subtype='FLOAT') for k, v in o.items()]
    for s in T: a, b = n_(T[s]), n_(T[s] + LEN[s]); x = mix[a:b]; print(f'{s:8s} rms {20 * np.log10(x.std() + 1e-9):6.1f} dB  peak {abs(x).max():.2f}')
