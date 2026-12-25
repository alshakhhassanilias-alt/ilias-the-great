"""Motion blur for finished plates: what moves smears along its own path for half a frame's time, as in a film camera with a 180 degree shutter.
After McGuire et al. 2012 ("A reconstruction filter for plausible motion blur"): near things smear over far ones, never the other way round."""
import math, numpy as np, cv2, numba as nb
TILE = 24

@nb.njit(parallel=True, fastmath=True, cache=True)
def tiles(V):
    """the longest movement in and around each tile"""
    h, w = V.shape[:2]; th, tw = (h + TILE - 1) // TILE, (w + TILE - 1) // TILE; M = np.zeros((th, tw, 2), np.float32); N = np.zeros((th, tw, 2), np.float32)
    for i in nb.prange(th):
        for j in range(tw):
            m = 0.
            for y in range(i * TILE, min(h, (i + 1) * TILE)):
                for x in range(j * TILE, min(w, (j + 1) * TILE)):
                    l = V[y, x, 0] ** 2 + V[y, x, 1] ** 2
                    if l > m: m = l; M[i, j, 0] = V[y, x, 0]; M[i, j, 1] = V[y, x, 1]
    for i in nb.prange(th):
        for j in range(tw):
            m = -1.
            for a in range(max(0, i - 1), min(th, i + 2)):
                for b in range(max(0, j - 1), min(tw, j + 2)):
                    l = M[a, b, 0] ** 2 + M[a, b, 1] ** 2
                    if l > m: m = l; N[i, j, 0] = M[a, b, 0]; N[i, j, 1] = M[a, b, 1]
    return N

@nb.njit(parallel=True, fastmath=True, cache=True)
def gather(I, Z, V, N, J, O):
    """V: whole path of each point while the shutter is open, in pixels; J: a random start for every pixel"""
    h, w = Z.shape
    for y in nb.prange(h):
        for x in range(w):
            ty = min(max(int((y + (J[y, x] - .5) * TILE * .5) / TILE), 0), N.shape[0] - 1); tx = min(max(int((x + (J[h - 1 - y, x] - .5) * TILE * .5) / TILE), 0), N.shape[1] - 1); vx, vy = N[ty, tx, 0], N[ty, tx, 1]; L = math.sqrt(vx * vx + vy * vy)
            if L < .7:
                for c in range(3): O[y, x, c] = I[y, x, c]
                continue
            z0 = Z[y, x]; l0 = max(.5, math.sqrt(V[y, x, 0] ** 2 + V[y, x, 1] ** 2) / 2); s = 1. / l0; a0, a1, a2 = I[y, x, 0] * s, I[y, x, 1] * s, I[y, x, 2] * s; n = min(27, 2 * int(L / 2.2) + 5)
            for k in range(n):
                t = (k + J[y, x]) / n - .5; px, py = int(x + vx * t + .5), int(y + vy * t + .5)
                if px < 0 or py < 0 or px >= w or py >= h or (px == x and py == y): continue
                d = math.sqrt((px - x) ** 2 + (py - y) ** 2); z1 = Z[py, px]; l1 = max(.5, math.sqrt(V[py, px, 0] ** 2 + V[py, px, 1] ** 2) / 2); e = .03 * min(z0, z1) + 1e-3
                near = min(max(1 - (z1 - z0) / e, 0.), 1.); far = min(max(1 - (z0 - z1) / e, 0.), 1.)          # is the other point in front of this one, or behind it?
                a = near * max(0., 1 - d / l1) + far * max(0., 1 - d / l0)
                c1 = min(max((1.05 * l1 - d) / (.1 * l1), 0.), 1.); c0 = min(max((1.05 * l0 - d) / (.1 * l0), 0.), 1.); a += 2 * c1 * c0
                s += a; a0 += a * I[py, px, 0]; a1 += a * I[py, px, 1]; a2 += a * I[py, px, 2]
            O[y, x, 0] = a0 / s; O[y, x, 1] = a1 / s; O[y, x, 2] = a2 / s

def smear(img, Z, V, seed=0):
    img = np.ascontiguousarray(img, np.float32); O = np.empty_like(img); gather(img, np.ascontiguousarray(Z, np.float32), np.ascontiguousarray(V, np.float32), tiles(np.ascontiguousarray(V, np.float32)), np.random.default_rng(seed).random(Z.shape).astype(np.float32), O); return O
