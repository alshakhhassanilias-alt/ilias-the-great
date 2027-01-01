"""Timings shared by picture, atmosphere and sound."""
import numpy as np
BLOWS04 = [2.0, 2.75, 3.5, 4.2, 4.85, 5.4, 5.85]
from carve import BLOWS as BLOW07            # the recorded man's blows
HIT12 = [1.29, 3.08, 4.89]
OUT12 = 5.75
WATER18 = 2.9
SPILL18 = 7.4
LOOSE22 = 5.6
ERA19 = [0., 3.35, 6.15, 9.1]
# depth of the anti-aliased distance pass, metres (about 1.4 / haze density)
MIST = dict(s01=400, s02=5, s23=40, s03=14, s04=20, s06=190, s08=650, s09=520, s11=230, s13=650, s14=280, s15=26, s16=140, s17=28, s21=900)
# frames between rendered plates (24 fps film; the rest is motion-interpolated)
STEP = dict(s01=4, s02=4, s23=4, s05=4, s06=4, s14=4, s10b=4, s08a=4, s21=4)
CLASH10 = [1.55, 3.1, 3.6, 5.35, 6.5]
# every footfall of the two fighters, read from the animation: seconds, speed of the foot just before (m/s)
FEET09 = {'net': [(0.46, 1.7), (0.79, 1.9), (1.12, 2.2), (1.42, 3.5), (2.04, 4.4), (2.25, 3.4), (2.67, 1.7), (3.08, 1.9), (3.21, 4.3), (3.54, 3.0), (3.92, 1.7), (4.25, 2.6), (4.54, 3.0), (4.83, 3.9), (5.0, 2.4), (5.58, 1.5), (5.58, 4.2), (5.92, 2.2), (6.25, 2.0), (6.58, 2.3), (6.92, 1.5)], 'sword': [(0.5, 1.8), (0.83, 2.2), (1.17, 2.1), (1.5, 1.2), (1.83, 2.1), (2.17, 2.0), (2.5, 2.1), (2.83, 2.2), (3.04, 3.3), (3.21, 3.7), (3.83, 4.7), (4.08, 2.3), (4.33, 2.9), (4.67, 1.8), (5.33, 1.9), (5.67, 2.0), (6.0, 1.7), (6.33, 1.7), (6.67, 2.2)]}
FEET10 = {'net': [(1.04, 1.4), (1.33, 3.4), (1.42, 3.4), (1.54, 1.3), (2.0, 2.4), (2.33, 2.2), (2.75, 2.1), (3.08, 1.6), (3.46, 3.9), (3.58, 1.8), (4.25, 1.3), (5.17, 1.6), (5.46, 1.3), (6.58, 1.0), (6.62, 1.6)], 'sword': [(0.5, 1.4), (0.83, 2.1), (1.17, 1.5), (2.33, 1.3), (2.67, 1.3), (3.0, 3.2), (3.04, 2.8), (3.42, 3.5), (3.67, 2.6), (3.96, 1.6), (5.12, 1.2), (5.71, 1.7), (6.04, 1.2), (6.38, 4.0), (6.38, 4.2), (6.71, 1.1), (7.21, 2.2), (7.54, 1.9), (7.88, 1.7)]}
# the kill: shield sweeps the shaft aside, blade in, blade out, trident on the sand, his knees
KILL10 = dict(sweep=6.12, hit=6.5, out=6.98, trident=7.08, knees=7.60)
# what lands on the lake bed: x, y, ground height; and when
LEAF02, LAND02 = (.35, 1.25, -.151), 5.7
GRAIN23, LAND23 = (.05, .55, .118), 7.7
# final pass: every frame rendered; a shot named here would get every second one
FULL2 = ()                                              # all measured under 80 s a frame: nothing is filled in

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
