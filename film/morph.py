"""The block becomes a basin: stages of the carving, chunk by chunk (run once)."""
import numpy as np, sys
from stone import *
N = 64
def cells(s, size, seed):
    """value constant inside irregular chunks: how masons take stone away"""
    r = np.random.default_rng(seed); n = [int(np.ceil(k * s.v / size)) + 3 for k in s.n]; J = r.uniform(.1, .9, (*n, 3)); val = r.random(n)
    g = np.stack(np.broadcast_arrays((s.X - s.lo[0]) / size + 1, (s.Y - s.lo[1]) / size + 1, (s.Z - s.lo[2]) / size + 1), -1).astype(np.float32); g += .12 * s.mid[..., None]; i0 = np.floor(g).astype(int); best = np.full(s.n, 9., np.float32); out = np.zeros(s.n, np.float32)
    for a in (-1, 0, 1):
        for b in (-1, 0, 1):
            for c in (-1, 0, 1):
                i = np.clip(i0 + np.array([a, b, c]), 0, np.array(n) - 1); q = (i[..., 0], i[..., 1], i[..., 2]); d = np.linalg.norm(i + J[q] - g, axis=-1); m = d < best; best[m] = d[m]; out[m] = val[q][m]
    return out
def main():
    s = Stone(.0075).box().chips(46, (.012, .045)).vugs(1.1).mark(4).hole().chips(70, (.02, .10), 33).weather(.007); old = s.d.copy(); X, Y, Z = s.X, s.Y, s.Z
    bas = np.maximum(old, s.basin_sdf() + .0008 * s.fin); inner = (np.abs(X) < S[0] / 2 - .10) & (np.abs(Y) < S[1] / 2 - .10)
    c = cells(s, .13, 3); c2 = cells(s, .05, 4)
    depth = (S[2] / 2 - Z) / S[2]                                        # hollowed from the top down, the belly dressed meanwhile
    tau = np.where(inner, .30 + .62 * np.clip(depth / .76, 0, 1), .04 + .55 * np.clip(.5 + .5 * X / (S[0] / 2), 0, 1)) + .20 * (c - .5) + .07 * (c2 - .5) + .012 * s.mid
    left = np.clip(tau, .02, .985)
    for k in range(N + 1):
        t = k / N; rest = (t - left) * .35 if t < 1 else np.full(s.n, 1., np.float32); s.d = np.maximum(old, np.minimum(bas, rest)).astype(np.float32); s.save(f'carve_{k:02d}')
if __name__ == '__main__': main()
