"""The dub: voice in front, everything else balanced shot by shot against loudness targets, then mastered to -16 LUFS."""
import numpy as np, soundfile as sf, glob, os, warnings; warnings.filterwarnings('ignore')
import pyloudnorm as pl
from scipy import signal as sg
from timeline import *; from sfx import verb, hp, lp, bp, WORK, SR, n_
M = pl.Meter(SR, block_size=.2)
SFX = dict(s01=-33, s02=-33, s03=-31, s04=-20, s05=-31, s06=-32, s07=-27, s08a=-25, s08=-26, s09=-20, s10=-22, s10b=-33, s11=-30, s12=-27, s13=-15, s14=-31, s15=-26, s16=-27, s17=-27, s18=-25, s19=-25, s20=-29, s21=-31, s22=-29, s23=-32, end=-38, credits=-60)
MUS = dict(s01=-28, s02=-26, s03=-22, s04=-27, s05=-20, s06=-26, s07=-28, s08a=-25, s08=-17, s09=-21, s10=-24, s10b=-31, s11=-28, s12=-28, s13=-19, s14=-26, s15=-24, s16=-26, s17=-22, s18=-24, s19=-23, s20=-26, s21=-17, s22=-25, s23=-27, end=-26, credits=-28)
STEMG = dict(str=1., pad=2.2, kbd=3.2, wood=2.4, brass=.8, perc=.75, bell=1.6, pluck=2.6, ost=1.3, q19=1.5)
HARD = {'s04', 's05', 's09', 's10b', 's12', 's13', 's18'}
def fit(x, n): return np.pad(x, ((0, max(0, n - len(x))), (0, 0)))[:n]
def level(x, target):
    """per-shot make-up gain, joined smoothly over the cuts"""
    g = []; names = [s for s, _ in SHOTS]
    for s in names: y = x[n_(T[s]):n_(T[s] + LEN[s])]; l = M.integrated_loudness(y) if len(y) > SR else -70; g.append(np.clip(target[s] - l, -40, 26) if np.isfinite(l) and l > -69 else -30 if target[s] < -50 else 0)
    t, v = [0], [g[0]]
    for i, s in enumerate(names[1:], 1): w = .02 if s in HARD else .30; t += [T[s] - w / 2, T[s] + w / 2]; v += [g[i - 1], g[i]]
    t.append(TOTAL + 9); v.append(g[-1]); return x * 10 ** (np.interp(np.arange(len(x)) / SR, t, v) / 20)[:, None], dict(zip(names, np.round(g, 1)))
def follow(x, a=.03, r=.35):
    e = np.abs(x).max(1); e = sg.sosfiltfilt(sg.butter(1, 12 / SR * 2, output='sos'), e); k = 240; q = e[::k]; o = np.zeros(len(q)); s = 0; ca, cr = np.exp(-k / SR / a), np.exp(-k / SR / r)
    for i, v in enumerate(q): s = max(v, s * cr + v * (1 - cr)) if v > s else s * cr + v * (1 - cr); o[i] = s
    return np.interp(np.arange(len(x)), np.arange(len(q)) * k, o)
def comp(x, thr=-24, ratio=2.6): e = 20 * np.log10(follow(x, .01, .15) + 1e-6); g = np.minimum(0, (thr - e) * (1 - 1 / ratio)); return x * 10 ** (g / 20)[:, None]
def limit(x, c=.89):
    k = 96; pk = np.abs(x).max(1); m = len(pk) // k + 1; q = np.pad(pk, (0, m * k - len(pk))).reshape(m, k).max(1); g = np.minimum(1, c / np.maximum(q, 1e-9)); from scipy.ndimage import minimum_filter1d, gaussian_filter1d
    g = gaussian_filter1d(minimum_filter1d(g, 13), 2.2); return np.clip(x * np.interp(np.arange(len(x)), np.arange(m) * k + k / 2, g)[:, None], -c, c)
def voice(n):
    x = np.zeros((n, 2)); log = []
    def put(a, t):
        a = hp(a, 75); a = a + .35 * bp(a, 2200, 5200, 1) + .22 * bp(a, 110, 220, 1); a = comp(np.stack([a, a], 1)); l = pl.Meter(SR, block_size=min(.4, len(a) / SR * .9)).integrated_loudness(a); a = a * 10 ** ((-19 - l) / 20); k = 480; a[:k] *= np.linspace(0, 1, k)[:, None]; a[-k:] *= np.linspace(1, 0, k)[:, None]; i = n_(t); x[i:i + len(a)] += a
    def load(k, t): a, sr = sf.read(f'{WORK}/audio/vo/{k}_{t}.wav'); a = a if a.ndim == 1 else a.mean(1); return sg.resample_poly(a, SR // np.gcd(SR, sr), sr // np.gcd(SR, sr))
    def trim(a): e = sg.lfilter(np.ones(480) / 480, 1, np.abs(a)); w = np.where(e > e.max() * .03)[0]; return a[max(0, w[0] - 2400):w[-1] + 6000]
    for k, tk, s, dt in VO: a = trim(load(k, tk)); put(a, T[s] + dt); log.append((k, round(T[s] + dt, 2), round(T[s] + dt + len(a) / SR, 2)))
    a = trim(load('19', 0)); e = sg.lfilter(np.ones(960) / 960, 1, np.abs(a)); q = e < e.max() * .06; runs = []; i = 0                # one breath per century: cut the line at its three longest rests
    while i < len(q):
        if q[i]: j = i; 
        else: i += 240; continue
        while j < len(q) and q[j]: j += 240
        runs.append((j - i, (i + min(j, len(q))) // 2)) if i > 4800 and j < len(q) - 4800 else None; i = j
    c = sorted(x_[1] for x_ in sorted(runs)[-3:]); c = [0] + c + [len(a)]; print('line 19 cut at', [round(v / SR, 2) for v in c])
    for i in range(4): put(trim(a[c[i]:c[i + 1]]), T['s19'] + VO19[i])
    return x, log
def main():
    n = n_(TOTAL + 1.5); fx = sum(hp(fit(sf.read(f'{WORK}/audio/sfx_{k}.wav')[0], n), c) for k, c in (('amb', 45), ('fx', 34), ('close', 45), ('under', 62), ('hall', 40)))
    mu = sum(fit(sf.read(f'{WORK}/audio/score/{k}.wav')[0], n) * g for k, g in STEMG.items()); mu = verb(mu, 2.6, .42, 6500, .022, 3); mu = hp(mu, 30)
    fx, gf = level(fx, SFX); mu, gm = level(mu, MUS); print('fx gains', gf); print('mu gains', gm)
    vo, log = voice(n); vo = verb(vo, .9, .10, 5000, .012, 21); [print(*l) for l in log]
    d = np.clip(follow(vo, .02, .45) / .06, 0, 1); mu = mu * 10 ** (-6.5 * d / 20)[:, None]; fx = fx * 10 ** (-5 * d / 20)[:, None]
    m = mu + fx + vo; m *= np.interp(np.arange(n) / SR, [0, .8, TOTAL - 1.8, TOTAL + 1.2], [0, 1, 1, 0])[:, None]; m = m * 10 ** ((-16 - pl.Meter(SR).integrated_loudness(m)) / 20); m = limit(m); print('LUFS', round(pl.Meter(SR).integrated_loudness(m), 2), 'peak', abs(m).max())
    sf.write(f'{WORK}/audio/mix.wav', m.astype(np.float32), SR, subtype='PCM_24'); sf.write(f'{WORK}/audio/mix_vo.wav', vo.astype(np.float32), SR)
    for s in T: a, b = n_(T[s]), min(n, n_(T[s] + LEN[s])); L = lambda x: M.integrated_loudness(x[a:b]); print(f'{s:8s} mix {L(m):6.1f}  mu {L(mu):6.1f}  fx {L(fx):6.1f}  vo {L(vo):6.1f}')
if __name__ == '__main__': main()
