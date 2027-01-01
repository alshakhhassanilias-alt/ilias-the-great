"""Flames: burning gas on a grid, hot and light, pulled up by its own heat and torn by its own whirls.
Axes: x across the mouth of the kiln, y out of it towards the camera, z up.  Closed at the ground and at the back, open elsewhere.
One field h: how much of the gas is still to burn, 1 where it leaves the wood, 0 when it is spent.  Heat, light and colour all follow from it."""
import os, sys, time, math, numpy as np, numba as nb
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from dust import tri, adv_vel, adv_dens, eddies, project, comb, curl, jit

@jit
def feed(H, P, R, A, lo, dx, t):
    """gas leaves the glowing faces of the wood (points P, reach R, strength A), in patches that wander"""
    nx, ny, nz = H.shape
    for i in nb.prange(nx):
        for s in range(len(P)):
            x = lo[0] + (i + .5) * dx - P[s, 0]
            if abs(x) > R[s]: continue
            for j in range(max(0, int((P[s, 1] - R[s] - lo[1]) / dx)), min(ny, int((P[s, 1] + R[s] - lo[1]) / dx) + 1)):
                y = lo[1] + (j + .5) * dx - P[s, 1]
                for k in range(max(0, int((P[s, 2] - R[s] - lo[2]) / dx)), min(nz, int((P[s, 2] + R[s] - lo[2]) / dx) + 1)):
                    z = lo[2] + (k + .5) * dx - P[s, 2]; d = (x * x + y * y + z * z) / (R[s] * R[s])
                    if d < 1: H[i, j, k] = max(H[i, j, k], min(1., A[s] * (1 - d * d) * 1.6))

@jit
def burn(H, dt, rate):
    """what is thin burns out faster than what is thick"""
    for i in nb.prange(H.shape[0]):
        for j in range(H.shape[1]):
            for k in range(H.shape[2]):
                h = H[i, j, k]
                if h > 0: H[i, j, k] = max(0., h - dt * rate * (.35 + .65 * (1 - h)))

@nb.njit(fastmath=True, inline='always')
def glow(h):
    """light of burning soot: dull red where it dies, orange, then yellow-white where it is thick and hot"""
    if h < .015: return 0., 0., 0.
    a = min(1., h / .6); T = 1020. + 620. * a; e = a * a * (3 - 2 * a) * (1.25 - .55 * a); k = 14388. / T; n = 14388. / 1480.          # the burning skin of a tongue shines more than its inside
    return e * math.exp(-(k - n) / .62), e * .27 * math.exp(-(k - n) / .545), e * .035 * math.exp(-(k - n) / .46)

@jit
def march_fire(H, o, d, zmax, lo, cell, gain, soot, st, jit_, col, tr):
    """front to back through the flames; they shine, and hide very little. zmax: distance along each ray to what stands behind"""
    h, w = zmax.shape; ext = np.array([H.shape[0], H.shape[1], H.shape[2]]) * cell
    for y in nb.prange(h):
        for x in range(w):
            dx, dy, dz = d[y, x, 0], d[y, x, 1], d[y, x, 2]; ln = math.sqrt(dx * dx + dy * dy + dz * dz); t0 = .05; t1 = zmax[y, x]
            for a in range(3):
                q = d[y, x, a]; l0 = lo[a] - o[a]; l1 = l0 + ext[a]
                if abs(q) < 1e-6:
                    if l0 > 0 or l1 < 0: t1 = -1.
                else: u, v = l0 / q, l1 / q; t0 = max(t0, min(u, v)); t1 = min(t1, max(u, v))
            T = 1.; c0 = c1 = c2 = 0.; t = t0 + jit_[y, x] * st
            while t < t1 and T > .01:
                e = tri(H, (o[0] + dx * t - lo[0]) / cell - .5, (o[1] + dy * t - lo[1]) / cell - .5, (o[2] + dz * t - lo[2]) / cell - .5)
                if e > .015: r, g, b = glow(e); s = st * ln * T * gain; c0 += r * s; c1 += g * s; c2 += b * s; T *= math.exp(-e * soot * st * ln)
                t += st
            col[y, x, 0] = c0; col[y, x, 1] = c1; col[y, x, 2] = c2; tr[y, x] = T

class Fire:
    def __init__(s, lo, size, dx=.02, up=2, seed=3, lift=26., rate=1.5, whirl=9., small=.10):
        s.lo = np.array(lo, float); s.dx = dx; s.up = up; s.N = tuple(int(round(q / dx)) for q in size); s.U, s.V, s.W = [np.zeros(s.N, np.float32) for _ in range(3)]; s.T = [np.zeros(s.N, np.float32) for _ in range(3)]
        s.H = np.zeros(tuple(q * up for q in s.N), np.float32); s.H2 = np.zeros_like(s.H); s.Nz = np.stack([eddies(5, 64, 9.), eddies(6, 64, 3.)]); s.rng = np.random.default_rng(seed); s.lift = lift; s.rate = rate; s.whirl = whirl; s.small = small; s.t = 0.; s.solid = None
    def step(s, dt, P, R, A):
        feed(s.H, P, R, A, s.lo, s.dx / s.up, s.t); u = s.up; h = s.H.reshape(s.N[0], u, s.N[1], u, s.N[2], u).mean((1, 3, 5)); hot = np.minimum(1, h / .45)
        s.W += dt * s.lift / s.dx * hot; curl(s.U, s.V, s.W, s.whirl, dt)
        if s.solid is not None: [a.__imul__(1 - s.solid) for a in (s.U, s.V, s.W)]
        project(s.U, s.V, s.W, 1.1 * hot * (h > .02)); a = 1 - .25 * dt; s.U *= a; s.V *= a; s.W *= a
        adv_dens(s.H, s.U, s.V, s.W, dt, u, s.H2, 0., s.Nz, s.t * 60, s.small); s.H, s.H2 = s.H2, s.H; burn(s.H, dt, s.rate)
        adv_vel(s.U, s.V, s.W, dt, *s.T); (s.U, s.V, s.W), s.T = s.T, [s.U, s.V, s.W]; [comb(a_, s.T[0]) for a_ in (s.U, s.V, s.W)]; s.t += dt
