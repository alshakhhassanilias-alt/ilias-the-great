"""Sound effects: the score of events. The sounds themselves are real recordings (foley.py); only the low rumbles under water and under the earthquake are made here."""
import numpy as np, os, sys
from scipy import signal as sg
from timeline import T, LEN, TOTAL, VO19
import shots_const as K, foley as Y
from foley import stone, debris, ting, boom, bubbles, fountain, wind, crowd, fire, bell, birds, crickets, step, creak, scooter, clash, swish, cloth, scuff, turn
WORK = os.environ.get('SPOLIA_WORK', '/tmp/claude-0/s/085673141659/scratchpad'); SR = 48000
R = np.random.default_rng(11); n_ = lambda s: int(s * SR); tt = lambda d: np.arange(n_(d)) / SR
def bp(x, lo, hi, o=2): return sg.sosfilt(sg.butter(o, [max(10, lo) / SR * 2, min(23000, hi) / SR * 2], 'band', output='sos'), x, axis=0)
def lp(x, f, o=2): return sg.sosfilt(sg.butter(o, f / SR * 2, output='sos'), x, axis=0)
def hp(x, f, o=2): return sg.sosfilt(sg.butter(o, f / SR * 2, 'high', output='sos'), x, axis=0)
def noise(d, col=0., seed=None):
    r = np.random.default_rng(seed) if seed is not None else R; n = n_(d); X = np.fft.rfft(r.standard_normal(n)); f = np.fft.rfftfreq(n, 1 / SR); f[0] = f[1]; x = np.fft.irfft(X * np.maximum(f, 20) ** (-col / 2), n); return x / (x.std() + 1e-9)
def st(x, pan=0., width=0.):                         # mono -> stereo
    if x.ndim == 2: return turn(x, pan)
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
def ir(d, col, seed, pre=.0, hf=5000):
    t = tt(d); x = wide(d, 0, seed) * np.exp(-6.9 * t / d)[:, None]; x = lp(x, hf, 1) * .6 + hp(lp(x, hf * .4, 1), 120, 1); x = np.concatenate([np.zeros((n_(pre), 2)), x]); return x / np.sqrt((x ** 2).sum(0).mean())
def verb(x, d=2., mix=.3, hf=5000, pre=.015, seed=7): I = ir(d, 0, seed, pre, hf); w = np.stack([sg.fftconvolve(x[:, i], I[:, i])[:len(x)] for i in (0, 1)], 1); return x + w * mix

def build():
    B = {k: Bus() for k in ('amb', 'fx', 'close', 'under', 'hall')}; amb, fx, cl, un, hall = B['amb'], B['fx'], B['close'], B['under'], B['hall']; F = lambda s: T[s]
    # 01
    t = F('s01'); amb.add(t, wind(11.4, 1) * env(11.4, 2.5, .8)[:, None], .10); amb.add(t, Y.leaves(11.4, 1) * env(11.4, 2.5, .8)[:, None], .035); w = Y.bed('364694', 11.4, .9, 140, 5000, seed=3, L=7); amb.add(t, w * env(11.4, 2, .6)[:, None], .045); amb.add(t, crickets(9, 3) * env(9, 3, 3)[:, None], .010); birds(amb, t + 2, t + 9.6, .8, .035, 0)
    amb.add(t + 10.0, bubbles(1.0, 160, 200, 1500, .3, 5) * env(1.3, .02, .8)[:, None], .5); fx.add(t + 9.95, lp(noise(1.6, 1.5), 260) * env(1.6, .05, 1.3), .3); cl.add(t + 9.93, Y.cut('189504', 0, r=.7, lo=80), .5)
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
    t = F('s06'); amb.add(t, wind(27, 5) * env(27, .5, 1.)[:, None], .07); birds(amb, t, t + 9, 1., .02, 0); amb.add(t, Y.cicadas(9.2, 6) * env(9.2, .5, .3)[:, None], .018); cl.add(t, Y.grind(9.1, .55, 6) * env(9.1, .4, .3)[:, None], .030); [cl.add(t + s, st(creak(1.2, 110)), .06) for s in np.arange(.6, 8.2, 1.7)]; [cl.add(t + s, st(step(), 0), .07) for s in np.arange(.2, 8.8, .56)]; [hall.add(t + s, st(stone(.6, 1.), R.uniform(-.8, .8)), R.uniform(.03, .10)) for s in np.arange(.3, 9.0, .31) + R.uniform(-.05, .05, 29)[:len(np.arange(.3, 9.0, .31))]]; [hall.add(t + s, st(ting(R.uniform(2300, 3400), .16, .5), R.uniform(-.8, .8)), R.uniform(.008, .03)) for s in np.arange(.4, 9, .43)]; [amb.add(t + s, st(creak(1.1, 120), -.6), .035) for s in (.8, 2.9, 5.1, 7.2)]
    t = F('s07')
    for i, b in enumerate(K.BLOW07): v = R.uniform(.75, 1.05); cl.add(t + b, st(ting(3300 * R.uniform(.96, 1.04), .13, .4), .05), .17 * v); cl.add(t + b, st(stone(.35, .9), .05), .34 * v); cl.add(t + b, lp(st(stone(.9, .5)), 700), .3 * v); cl.add(t + b + .03, st(debris(.5, 34, .012, 2), .1), .12)
    # 08a, 08
    t = F('s08a'); [cl.add(t + s, st(creak(1.3, 95), p), .10) for s, p in ((.2, -.3), (1.5, .3), (2.8, 0), (3.6, .2))]; hall.add(t + 4.3, st(boom(2.4, 40)), .9); hall.add(t + 4.3, st(stone(3.4, .7)), .7); cl.add(t + 4.35, st(debris(1.5, 60, .05)), .25); cl.add(t + 3.9, st(bp(noise(.5, .5), 300, 2500) * env(.5, .3, .1)), .20)
    t = F('s08'); 
    for s in np.sort(R.uniform(.1, 8.3, 210)): hall.add(t + s, st(stone(R.uniform(.7, 2.6), .8), R.uniform(-.9, .9)), R.uniform(.03, .16))
    amb.add(t, Y.bed('266192', 10.8, .92, 180, 4000, seed=3) * env(10.8, 1, .4)[:, None] * np.linspace(.3, 1, n_(10.8))[:, None], .030); fx.add(t + 7.9, st(boom(4, 34)), .7); amb.add(t, wind(11, 7) * env(11, .4, .3)[:, None], .06)
    # 09, 10
    t = F('s09'); c = crowd(15.6, 9); lv = np.interp(tt(15.6), [0, .15, 1.2, 1.5, 2.1, 3., 3.3, 3.9, 5.0, 5.4, 7, 7.2, 8.5, 10.1, 10.4, 12, 12.4, 13.4, 13.6, 14.6, 15.6], [.0, 1, .8, .8, 1.05, .85, .85, 1.1, .85, 1.1, .85, .30, .22, .22, .34, .24, .36, .50, .95, .6, .05]); c = c * lv[:, None]; k = n_(7.); low = lp(c, 900); x = np.interp(np.arange(len(c)), [k - 2000, k + 2000], [0, 1])[:, None]; hall.add(t, c * (1 - x) + low * x * 1.3, .30)
    amb.add(t, wind(7.1, 27) * env(7.1, .2, .1)[:, None], .05)
    for b, f in ((1.5, 1.), (5.0, .9)): hall.add(t + b, st(clash(f, 1., 1.), -.1), .34); hall.add(t + b - .16, st(swish(.8), .1), .05)                    # far below: two hits on the shield, the feet between
    for who, p in (('net', .15), ('sword', -.15)): [hall.add(t + b, st(step(), p), .035 + .018 * v) for b, v in K.FEET09[who]]
    t = F('s10'); amb.add(t, wind(8.6, 28) * env(8.6, .1, .1)[:, None], .07)
    for i, b in enumerate(K.CLASH10):                                                          # trident on shield, blade on shaft, trident twice more, the blade home
        p = [-.15, .15, -.2, -.1, .2][i]
        if i < 4: y = clash([1., 1.12, .94, .88][i], [1., .55, 1., 1.15][i], [.9, .8, .8, 1.][i]); hall.add(t + b, st(y, p), .30); cl.add(t + b, st(y, p), .62); fx.add(t + b, st(boom(1.2, 62), p), .22)
        else:                                                                                   # the shaft knocked aside, the blade in, the breath out of him, the blade out, his knees
            k = K.KILL10; cl.add(t + k['sweep'], st(clash(1.05, 1., .5), -.05), .34); cl.add(t + k['hit'], st(Y.stab(), p), 1.05); cl.add(t + k['hit'] + .02, st(Y.cut('340567', r=.62, d=.45, lo=45, hi=1800), p), .42); fx.add(t + k['hit'], st(boom(1.2, 50), p), .30)
            cl.add(t + k['hit'] + .06, st(Y.grunt(), p), .34); cl.add(t + k['out'] - .06, st(Y.stab(out=True), p * .6), 1.0); cl.add(t + k['knees'], st(Y.fall(), .25), .55)
        cl.add(t + b - [.30, .24, .26, .30, .34][i], st(swish([.62, .9, .66, .6, .85][i]), p), .16)
    for who, p in (('net', .32), ('sword', -.32)):
        for b, v in K.FEET10[who]: cl.add(t + b - .015, st(step(), p * R.uniform(.7, 1.3)), .30 + .11 * v); v > 2.4 and cl.add(t + b - .06, st(scuff(.45), p), .05 * v); cl.add(t + b - .12, st(cloth(.34), p), .045 + .015 * v)
    for b, p in ((2.1, .3), (4.2, -.3), (4.7, .3), (6.0, -.3)): cl.add(t + b, st(scuff(.5), p), .10)
    cl.add(t + K.KILL10['trident'], st(Y.cut('340567', r=.9, d=.4, lo=80), .3), .42); cl.add(t + K.KILL10['trident'], st(ting(1700, .3, .8), .3), .14); [cl.add(t + K.KILL10['trident'] + q, st(ting(1500, .12, .3), .3), .05 / (1 + i)) for i, q in enumerate((.13, .22))]                              # the trident comes down in the sand
    cl.add(t + 7.35, st(Y.fall(), .3), .85); fx.add(t + 7.35, st(boom(1.6, 55), .2), .60); cl.add(t + 7.45, st(scuff(.9), .3), .26); cl.add(t + 7.5, st(debris(.7, 26, .02), .3), .05)
    t = F('s10b'); amb.add(t, wind(8, 9, 250, 1100) * env(8, .3, 1.)[:, None], .16); hall.add(t, lp(crowd(3, 14), 500) * env(3, .02, 2.9)[:, None], .16); [cl.add(t + s, st(cloth(1.1)), .05) for s in (.3, 1.9, 3.7)]
    # 11: wind goes round the year
    t = F('s11'); amb.add(t, wind(13.2, 12, 200, 1200) * env(13.2, .6, .8)[:, None], .15); birds(amb, t + 2.5, t + 7.6, 2.2, .045, 0); birds(amb, t + 4, t + 7.4, .9, .012, 1); amb.add(t + 4.2, bp(wide(3.4, 0, 88), 4200, 7800) * (.55 + .45 * np.sin(2 * np.pi * 21 * tt(3.4)))[:, None] * env(3.4, 1., 1.)[:, None], .018); amb.add(t + 8.6, wind(4.6, 13, 500, 1700) * env(4.6, .8, 1.4)[:, None], .20); amb.add(t + 7.2, bp(wide(1.8, 0, 91), 2500, 9000) * slow(1.8, 14, 0, 1, 4)[:, None] ** 2 * env(1.8, .5, .6)[:, None], .05)
    for s in (5.9, 6.25): d = .30; q = tt(d); amb.add(t + s, st(bp(sg.sawtooth(2 * np.pi * np.cumsum(620 + 240 * np.sin(np.pi * q / d)) / SR) + .5 * noise(d), 700, 2600) * np.sin(np.pi * q / d), .5), .018)       # a fox, far off
    # 12
    t = F('s12'); amb.add(t, crickets(8.2, 5) * env(8.2, .5, .5)[:, None], .010); cl.add(t, fire(8.2, 4) * env(8.2, .3, .3)[:, None], .10); amb.add(t, wind(8.2, 15, 120, 500) * env(8.2, .4, .4)[:, None], .06)
    for b in K.HIT12: hall.add(t + b, st(ting(1200, .18, .6), .35), .13); cl.add(t + b, st(stone(.7, .9), .35), .42); cl.add(t + b + .03, st(debris(.7, 40, .02), .4), .20)
    for s in (1.45, 3.25, 5.02, 5.4): cl.add(t + s, st(creak(.5, 420), .4), .05)
    cl.add(t + K.OUT12, st(ting(1650, .5, 1.4), .4), .12); [cl.add(t + K.OUT12 + .62 + s, st(ting(1650 * m, .7 / (1 + i), 1.6), .3), .30 / (1 + i)) for i, (s, m) in enumerate(((0, 1), (.23, 1.02), (.36, .99), (.43, 1.01)))]
    # 13.  (The first version of this shot drew its chances from the same bowl as every later one: draw them again, unheard, so that nothing after it changes.)
    import foley as FL; loud, fx = fx, type('Mute', (), dict(add=lambda *a: None))()
    t = F('s13'); z = np.load(f'{WORK}/stone/collapse.npz')['M']; V = np.diff(z, axis=0) * 24; jerk = np.linalg.norm(np.diff(V, axis=0), axis=2); ev = np.argwhere(jerk > 5.5); w = jerk[ev[:, 0], ev[:, 1]]; o = R.permutation(len(ev))[:1500]; ev, w = ev[o], w[o]; lib = [stone(q, .75) for q in np.exp(np.linspace(np.log(.8), np.log(5), 24)) for _ in range(2)]; P0 = z[0].mean(0)
    for (f, k), q in zip(ev, w): fx.add(t + 1.5 + f / 24 / .92, st(lib[R.integers(0, 48)], np.clip((z[f, k] - P0) @ np.array([-.5, .5, 0]) / 40, -.8, .8)), min(.30, .012 * q))
    q = lp(wide(10, 2.2, 61), 95) * np.interp(tt(10), [0, .4, 1.5, 3.5, 6, 9.5], [0, .25, .8, 1.3, .8, 0])[:, None]; fx.add(t, q, .85); fx.add(t + 1.4, lp(wide(8.5, 1.1, 63), 1500) * np.interp(tt(8.5), [0, .4, 2.5, 4.5, 8.4], [0, .4, 1, .7, 0])[:, None], .32); [fx.add(t + s, st(boom(3, 30 + 3 * i)), 1.0) for i, s in enumerate((1.5, 2.6, 3.1, 3.9, 4.4, 5.2))]
    fx.add(t + 5, st(debris(4, 60, .15)), .22); fx.add(t + 1.4, Y.bed('164764', 8.4, .5, 60, 5000, seed=13, L=6) * np.interp(tt(8.4), [0, .4, 2.5, 4.5, 8.3], [0, .5, 1, .8, 0])[:, None], .22); [fx.add(t + s, Y.pitch(Y.raw('132929', 40, 6000)[n_(3.3):], r), g) for s, r, g in ((1.7, .7, .5), (3.0, .55, .6), (4.3, .62, .5))]
    keep_ = R.bit_generator.state, FL.R.bit_generator.state; fx = loud
    # 13 : every blow in the simulation makes a noise, as loud, as deep and from as far left or right as it was
    import collapse as CO; from colosseum_lite import frame_of
    t = F('s13'); ev = np.load(f'{CO.OUT}/sim.npz')['ev']; P0, T0, _ = frame_of(CO.MID); en = np.minimum(ev[:, 4], 22) * np.minimum(ev[:, 5], 12) ** .6; ev, en = ev[en > 4], en[en > 4]; o = R.choice(len(ev), 2200, replace=False, p=en / en.sum()); ev, en = ev[o], en[o]; lib = [[stone(q * m, .75) for m in (.9, 1., 1.15)] for q in np.exp(np.linspace(np.log(.9), np.log(6.5), 14))]
    for e, q in zip(ev, en): fx.add(t + .05 + e[0], st(lib[int(np.clip(4 + 4.2 * np.log(max(e[5], .05) * 1.4), 0, 13))][R.integers(3)], np.clip((e[1:4] - P0) @ T0 / 32, -.85, .85)), min(.34, .0065 * q))
    sh = CO.shake(); sm_ = np.convolve(sh, np.hanning(9) / np.hanning(9).sum(), 'same'); big = sm_ / sm_.max(); env_ = lambda n: np.interp(tt(n), np.arange(len(big)) / 24 + .05, big); pk = [i for i in range(2, len(big) - 2) if big[i] == big[max(0, i - 7):i + 8].max() and big[i] > .16]
    q = lp(wide(10, 2.2, 61), 95) * (np.interp(tt(10), [0, .4, 1.5, 2.6, 8, 9.8], [0, .15, .8, .75, .35, 0]) * (.55 + 1.1 * env_(10)))[:, None]; fx.add(t, q, .85); fx.add(t + .02, lp(wide(9.4, 1.1, 63), 1500) * (env_(9.4) ** .8 * np.interp(tt(9.4), [0, 1.4, 1.6, 9.3], [0, 0, 1, .2]))[:, None], .42)
    fx.add(t + 1.5, st(boom(3, 30)), .8); [fx.add(t + .05 + i / 24, st(boom(3.4, 27 + 9 * (1 - big[i]))), .35 + 1.0 * big[i]) for i in pk]; print('s13 blows at', [(round(i / 24, 2), round(float(big[i]), 2)) for i in pk])
    fx.add(t + 5.2, st(debris(4, 90, .15)), .24); fx.add(t + 1.4, Y.bed('164764', 8.4, .5, 60, 5000, seed=13, L=6) * (np.interp(tt(8.4), [0, .4, 1.4, 4.2, 5.5, 8.3], [0, .35, .8, 1.15, .8, .12]))[:, None], .26); [fx.add(t + s, Y.pitch(Y.raw('132929', 40, 6000)[n_(3.3):], r), g) for s, r, g in ((1.7, .7, .45), (2.75, .55, .7), (3.9, .62, .5), (5.35, .45, .8))]
    R.bit_generator.state, FL.R.bit_generator.state = keep_
    # 14
    t = F('s14'); amb.add(t - .2, crickets(9.9, 8) * env(9.9, 1.5, .8)[:, None], .035); amb.add(t, wind(9.7, 18, 250, 1500) * env(9.7, 1, .6)[:, None], .13); amb.add(t + 5.2, st(bell(196, 5), -.6), .022); [amb.add(t + s, st(bell(900 * m, 1.2), .6), .006) for s, m in ((1.4, 1), (1.9, 1.2), (3.3, 1), (6.6, 1.2), (7.1, 1))]
    # 15
    t = F('s15'); cl.add(t, fire(12.1, 9) * env(12.1, .5, .6)[:, None], .30); fx.add(t, lp(wide(12.1, 1.7, 71), 170) * slow(12.1, 3, .5, 1, 5)[:, None] * env(12.1, .5, .6)[:, None], .34)
    for s, g in ((.79, .34), (.88, .20), (.97, .14), (1.75, .11), (2.08, .09), (2.25, .19), (2.58, .08), (3.12, .11), (3.92, .14), (5.24, .21), (5.42, .25), (6.27, .23)): cl.add(t + s, st(stone(.5, .7), .08), g); cl.add(t + s, lp(st(stone(.8, .5), .08), 500), g * 1.1)          # the pole against wood, when it touches it in the picture (kiln.py), as hard as the wood is stopped
    for s, d, g in ((.55, .7, .10), (1.4, .5, .06), (3.9, .5, .09), (5.15, .9, .10), (6.0, .5, .08), (10.0, .4, .06), (10.9, .55, .07)): cl.add(t + s, st(bp(noise(d, .6), 500, 3800) * env(d, d * .35, d * .5), .04), g); cl.add(t + s + .1, st(debris(d, 26, .012, 1.5), .04), g * .8)          # drawn through the embers
    for s, d, g in ((.70, 1.6, .22), (5.25, 2.0, .24), (6.2, 1.5, .14)): cl.add(t + s, fire(d, int(s * 10)) * env(d, .10, d * .7)[:, None], g)          # stirred, it burns up
    # 16
    t = F('s16'); 
    for s in np.arange(.1, 6.9, .68): cl.add(t + s, st(creak(.62, R.choice([150, 185, 210])), R.uniform(-.3, .1)), .11)
    cl.add(t, Y.bed('406883', 7.1, .72, 90, 2600, seed=7) * env(7.1, .15, .2)[:, None], .06); cl.add(t, Y.bed('53488', 7.1, .8, 90, 5000, seed=8, L=5) * env(7.1, .15, .2)[:, None], .035); cl.add(t + 3.1, st(Y.cut('233137', 0, r=.9, d=1.6, lo=120), .5), .06); [cl.add(t + s, lp(st(stone(1.6, .5)), 600), R.uniform(.1, .35)) for s in R.uniform(0, 6.8, 15)]; [cl.add(t + s, st(step(), -.3), .22) for s in np.arange(.2, 6.8, .683)]; [cl.add(t + s, st(step(1.3), .5), .30) for s in np.arange(.1, 6.8, .41)]; birds(amb, t, t + 7, 1.6, .03, 0); amb.add(t, wind(7.1, 22) * env(7.1, .2, .2)[:, None], .06)
    # 17
    t = F('s17')
    for s in np.arange(1.0, 9.5, .22 / 1.0): k = R.random(); cl.add(t + s + R.normal(0, .006), st(ting(2900 * R.uniform(.9, 1.15), .10, .3), R.uniform(-.5, .5)), .055 * (.5 + k)); cl.add(t + s, st(stone(.4, .9), R.uniform(-.5, .5)), .15 * (.4 + k)); (k > .6) and cl.add(t + s + .05, st(debris(.6, 30, .03), R.uniform(-.6, .6)), .13)
    [cl.add(t + s, st(stone(1.2, .7), .2), .25) for s in (2.3, 4.1, 5.8, 7.4)]
    # 18, 19, 20, 21, 22 : the fountain
    t = F('s18'); a = K.WATER18; amb.add(t, wind(13, 25, 250, 800) * env(13, .4, .5)[:, None], .05); birds(amb, t, t + 13, .7, .022, 0); [cl.add(t + s, bubbles(.06, 40, 900, 1600, .2, i), .5) for i, s in enumerate((.9, 1.7, 2.2, 2.5))]; cl.add(t + 2.1, bp(noise(1., 1.), 90, 420) * env(1., .7, .1), .25); [cl.add(t + s, st(Y.cut('166950', 0, r=q), .1), .16) for s, q in ((.9, 1.), (1.7, .92), (2.2, 1.06), (2.5, .97))]
    x = fountain(TOTAL * 0 + 10.1, 1., 1); x *= np.interp(tt(10.1), [0, .25, .8, 4, 10.1], [0, .5, .9, .75, .8])[:, None]; sh = lp(x, 1500); m = np.interp(tt(10.1), [0, 3, 5], [0, .0, .25])[:, None]; cl.add(t + a + .32, x * (1 - m) + sh * m, .42); cl.add(t + K.SPILL18, bubbles(5.6, 150, 900, 6000, .1, 4)[:n_(5.6)] * env(5.6, 1., .2)[:, None], .22)
    t = F('s19'); g = np.interp(tt(12.5), [0, 3.2, 3.5, 6.0, 6.3, 12.5], [.8, .8, 1, 1, .7, .7])[:, None]; cl.add(t, fountain(12.5, .9, 2) * g, .24); [hall.add(t + s, st(bell(174, 5), -.3), .10) for s in (.1, 1.7)]; [cl.add(t + s, lp(st(step(1, 'stone'), R.uniform(-.5, .5)), 1200), g_) for s, g_ in [(.17, .13), (.25, .08), (.5, .15), (1.04, .13), (1.17, .08), (1.33, .15), (1.92, .13), (2.17, .15), (2.58, .08), (2.75, .13), (3.0, .10)]]
    t2 = t + K.ERA19[1]; hall.add(t2 + .1, st(bell(98, 5)), .22); [cl.add(t2 + s, st(stone(.22, .7), -.2 + .2 * i), .18) for i, s in enumerate((.5, 2.21))]; [cl.add(t2 + s, lp(st(step(.9, 'stone'), -.2 + .15 * i), 1500), .17) for i, s in enumerate((.5, 1.38, 2.21))]; amb.add(t2, wind(2.9, 31, 150, 600) * env(2.9, .2, .3)[:, None], .22)
    t3 = t + K.ERA19[2]; bt = .2945          # the drum keeps the step of the shadows
    for i in range(-1, 9):
        s = t3 + .44 + i * bt; [cl.add(s + R.uniform(0, .03), st(step(.8, 'stone'), R.uniform(-.7, .7)), .20) for _ in range(6)] if i % 2 == 0 else None
        for j, v in ((0, 1.), (.5, .4), (.75, .5)) if i % 4 != 3 else ((0, 1), (.25, .5), (.5, .7), (.75, .6)): y = Y.cut(('375715', '375721')[R.integers(2)], 0, r=R.uniform(.92, 1.02), d=.5, lo=150); cl.add(s + j * bt, st(y, .15), .13 * v)
    t4 = t + K.ERA19[3]; cl.add(t4 - .2, scooter(3.6, 1.05, 0), .55); cl.add(t4 - .2, scooter(3.6, 2.05, 1), .5); cl.add(t4 - .2, scooter(3.6, 3.0, 2), .5); [cl.add(t4 + s, st(modal([415, 830, 1245, 1660, 2075], [9] * 5, [1, .8, .6, .4, .3], .16) * env(.16, .01, .03), -.3), .035) for s in (.75, .97)]
    t = F('s20'); cl.add(t, fountain(9.1, .9, 3), .20); birds(amb, t, t + 9, 1.6, .03, 0); birds(amb, t, t + 9, .4, .012, 1); amb.add(t, wind(9.1, 35, 300, 900), .04); [cl.add(t + s, bubbles(.35, 90, 900, 3500, .2, 9 + i), .25) for i, s in enumerate((2.80, 3.80, 4.45, 5.52, 6.05, 7.12, 7.24, 7.40))]
    t = F('s21'); cl.add(t, fountain(7., .9, 4) * np.interp(tt(7), [0, 1.5, 7], [1, .8, 0])[:, None], .22); amb.add(t, wind(15.5, 41, 180, 900) * np.interp(tt(15.5), [0, 5, 9, 15.5], [.2, .6, 1, .9])[:, None], .13); [hall.add(t + s, st(bell(f, 6), p), g) for s, f, p, g in ((5.2, 220, -.5, .05), (6.9, 220, -.5, .06), (8.6, 220, -.5, .06), (7.6, 164.8, .6, .05), (9.7, 164.8, .6, .05), (11.8, 164.8, .6, .05), (10.3, 220, -.5, .05), (12.6, 293.7, .1, .03))]; birds(amb, t + 5.5, t + 15.3, 2.4, .02, 1); birds(amb, t, t + 7, 1.6, .025, 0)
    f = Y.leaves(9, 95) * (.6 + .4 * slow(9, 3, 0, 1, 12)[:, None]) * np.interp(tt(9), [0, 3, 6, 9], [0, 1, .8, .6])[:, None]; amb.add(t + 6.4, f, .035)
    t = F('s22'); cl.add(t, bubbles(11, 60, 380, 2400, .15, 21) * env(11.3, .4, 1.2)[:, None], .34); cl.add(t, Y.bed('394304', 11.2, .6, 200, 2600, seed=97) * slow(11.2, 2, .5, 1, 14)[:, None] * env(11.2, .4, 1.2)[:, None], .035); cl.add(t + K.LOOSE22, st(stone(.05, 1., .1)), .22)
    under(F('s23') - .4, 11.6, 6); un.add(F('s23') + 7.72, lp(st(stone(.25, .8, .5)), 1800), .5); under(F('end') - .5, 5., 8)
    out = {}
    out['amb'] = verb(amb.x, 1.6, .22, 6000); out['fx'] = verb(fx.x, 2.6, .28, 3500); out['close'] = verb(cl.x, .7, .16, 6500, .006); out['under'] = verb(un.x, 3., .5, 900); out['hall'] = verb(hall.x, 2.8, .55, 4200, .03); return out
if __name__ == '__main__':
    import soundfile as sf; o = build(); mix = sum(o.values()); [sf.write(f'{WORK}/audio/sfx_{k}.wav', v.astype(np.float32), SR, subtype='FLOAT') for k, v in o.items()]
    for s in T: a, b = n_(T[s]), n_(T[s] + LEN[s]); x = mix[a:b]; print(f'{s:8s} rms {20 * np.log10(x.std() + 1e-9):6.1f} dB  peak {abs(x).max():.2f}')
