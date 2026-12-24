"""Timings shared by picture, atmosphere and sound."""
import numpy as np
BLOWS04 = [2.0, 2.75, 3.5, 4.2, 4.85, 5.4, 5.85]
BLOW07 = [round(1.0 + i * .47, 3) for i in range(20)]
HIT12 = [1.3, 2.35, 3.4, 4.4]
OUT12 = 5.1
WATER18 = 2.9
SPILL18 = 7.4
LOOSE22 = 5.6
ERA19 = [0., 3.35, 6.15, 9.1]
# depth of the anti-aliased distance pass, metres (about 1.4 / haze density)
MIST = dict(s01=400, s02=5, s23=40, s03=14, s04=20, s06=190, s08=650, s09=520, s11=230, s13=650, s14=280, s15=26, s16=140, s17=28, s21=900)
# frames between rendered plates (24 fps film; the rest is motion-interpolated)
STEP = dict(s01=4, s02=4, s23=4, s05=4, s06=4, s14=4, s10b=4, s08a=4, s21=4)
CLASH10 = [1.55, 3.1, 3.6, 5.35, 6.5]
# what lands on the lake bed: x, y, ground height; and when
LEAF02, LAND02 = (.35, 1.25, -.151), 5.7
GRAIN23, LAND23 = (.05, .55, .118), 7.7
# final pass: every frame rendered, except where one costs over two minutes (those can be filled in later: render.py resumes)
FULL2 = ('s17', 's18', 's19', 's20', 's22')

def np_fbm(x, y, seed=0, oct=5, base=1.):
    """vectorised value noise"""
    r = np.random.default_rng(seed); o = 0; a = 1.
    for k in range(oct):
        T = r.uniform(-1, 1, (256, 256)); X = np.asarray(x) * base + 71.3 * k; Y = np.asarray(y) * base + 13.7 * k
        i = np.floor(X).astype(int); j = np.floor(Y).astype(int); u = X - i; v = Y - j; u = u * u * (3 - 2 * u); v = v * v * (3 - 2 * v)
        g = lambda p, q: T[(i + p) % 256, (j + q) % 256]
        o = o + a * ((g(0, 0) * (1 - u) + g(1, 0) * u) * (1 - v) + (g(0, 1) * (1 - u) + g(1, 1) * u) * v); a *= .5; base *= 2.03
    return o

def crack04(z): return np_fbm(z, np.asarray(z) * 0 + .3, 14, 6, 1.3) * .16
