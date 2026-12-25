"""The dust of the collapse: air pushed about by the falling stone, on a grid.  python3 dust.py -> $WORK/quake/dust/NNNN.npz
Local axes: x along the wall, y out of it towards the camera, z up.  Closed at the ground and at the building, open everywhere else."""
import os, sys, time, math, numpy as np, scipy.fft as sf, numba as nb
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import collapse as CO
OUT = f'{CO.OUT}/dust'; LO = np.array([-72., -4., 0.]); DX = .75; N3 = (176, 120, 88); UP = 2; AIR = 36000.          # air cells of .75 m, dust cells of .375 m
os.makedirs(OUT, exist_ok=True); nb.set_num_threads(int(os.environ.get('DUST_THREADS', 4)))
jit = lambda f: nb.njit(parallel=True, fastmath=True, cache=True)(f)

@nb.njit(fastmath=True, inline='always')
def tri(a, x, y, z):
    nx, ny, nz = a.shape; x = min(max(x, 0.), nx - 1.001); y = min(max(y, 0.), ny - 1.001); z = min(max(z, 0.), nz - 1.001); i, j, k = int(x), int(y), int(z); u, v, w = x - i, y - j, z - k
    return ((a[i, j, k] * (1 - w) + a[i, j, k + 1] * w) * (1 - v) + (a[i, j + 1, k] * (1 - w) + a[i, j + 1, k + 1] * w) * v) * (1 - u) + ((a[i + 1, j, k] * (1 - w) + a[i + 1, j, k + 1] * w) * (1 - v) + (a[i + 1, j + 1, k] * (1 - w) + a[i + 1, j + 1, k + 1] * w) * v) * u

@jit
def adv_vel(U, V, W, dt, oU, oV, oW):
    nx, ny, nz = U.shape
    for i in nb.prange(nx):
        for j in range(ny):
            for k in range(nz):
                hx, hy, hz = i - .5 * dt * U[i, j, k], j - .5 * dt * V[i, j, k], k - .5 * dt * W[i, j, k]; u, v, w = tri(U, hx, hy, hz), tri(V, hx, hy, hz), tri(W, hx, hy, hz); x, y, z = i - dt * u, j - dt * v, k - dt * w
                oU[i, j, k] = tri(U, x, y, z); oV[i, j, k] = tri(V, x, y, z); oW[i, j, k] = tri(W, x, y, z)

@nb.njit(fastmath=True, inline='always')
def cr(t, q):
    if q == -1: return ((-.5 * t + 1.) * t - .5) * t
    if q == 0: return (1.5 * t - 2.5) * t * t + 1.
    if q == 1: return ((-1.5 * t + 2.) * t + .5) * t
    return (.5 * t - .5) * t * t

@jit
def adv_dens(D, U, V, W, dt, up, out, fall, Nz, ph, amp):
    """dust carried by the air (second order with a limiter, so that its billows keep their edges)"""
    nx, ny, nz = D.shape
    for i in nb.prange(nx):
        for j in range(ny):
            for k in range(nz):
                a, b, c = (i + .5) / up - .5, (j + .5) / up - .5, (k + .5) / up - .5; u, v, w = tri(U, a, b, c), tri(V, a, b, c), tri(W, a, b, c) - fall; h = .5 * dt
                u, v, w = tri(U, a - h * u, b - h * v, c - h * w), tri(V, a - h * u, b - h * v, c - h * w), tri(W, a - h * u, b - h * v, c - h * w) - fall
                g_ = amp * min(9., math.sqrt(u * u + v * v + w * w) + 1.2); p = int(ph); i1, j1, k1 = (i + p) & 63, (j + p // 2) & 63, k & 63; i2, j2, k2 = (i + p // 3) & 63, j & 63, (k + p // 4) & 63          # eddies too small for the air grid
                u += g_ * (.95 * Nz[0, i1, j1, k1, 0] + Nz[1, i2, j2, k2, 0]); v += g_ * (.95 * Nz[0, i1, j1, k1, 1] + Nz[1, i2, j2, k2, 1]); w += g_ * (.95 * Nz[0, i1, j1, k1, 2] + Nz[1, i2, j2, k2, 2]) * min(1., k / 4.); x, y, z = i - dt * up * u, j - dt * up * v, k - dt * up * w
                if x < 0 or x > nx - 1 or y > ny - 1 or z > nz - 1: out[i, j, k] = 0.; continue
                x = min(max(x, 0.), nx - 1.001); y = min(max(y, 0.), ny - 1.001); z = min(max(z, 0.), nz - 1.001); ii, jj, kk = int(x), int(y), int(z); a, b, c = x - ii, y - jj, z - kk; lo = 1e9; hi = -1e9; f = 0.
                for q in range(-1, 3):                                   # a smooth curve through four neighbours each way: billows keep their edges, and nothing is made that was not there
                    wq = cr(a, q); iq = min(max(ii + q, 0), nx - 1)
                    for r in range(-1, 3):
                        wr = wq * cr(b, r); jr = min(max(jj + r, 0), ny - 1)
                        for s in range(-1, 3):
                            e = D[iq, jr, min(max(kk + s, 0), nz - 1)]; f += wr * cr(c, s) * e
                            if 0 <= q < 2 and 0 <= r < 2 and 0 <= s < 2: lo = min(lo, e); hi = max(hi, e)
                out[i, j, k] = min(max(f, lo), hi)

def eddies(seed=5, n=64, size=6.):
    """a block of swirls that repeats and neither gathers nor thins (curl of smooth noise)"""
    r = np.random.default_rng(seed); k = np.fft.fftfreq(n) * n; K = np.stack(np.meshgrid(k, k, k, indexing='ij'), -1); m = np.sqrt((K ** 2).sum(-1)); f = np.exp(-((m - size) / (size / 2)) ** 2); P = [np.fft.fftn(r.standard_normal((n,) * 3)) * f for _ in range(3)]; c = np.stack([K[..., 1] * P[2] - K[..., 2] * P[1], K[..., 2] * P[0] - K[..., 0] * P[2], K[..., 0] * P[1] - K[..., 1] * P[0]], -1); v = np.fft.ifftn(1j * c, axes=(0, 1, 2)).real; return (v / v.std()).astype(np.float32)

def poisson(div):
    """pressure: open sides in x (sine), wall at the building and open towards us in y, ground and open sky in z (quarter waves)"""
    k = dict(workers=nb.get_num_threads(), overwrite_x=True); nx, ny, nz = div.shape; q = sf.dst(div, 2, axis=0, **k); q = sf.dct(q, 4, axis=1, **k); q = sf.dct(q, 4, axis=2, **k)
    a = 2 * np.cos(np.pi * (np.arange(nx) + 1) / nx) - 2; b = 2 * np.cos(np.pi * (np.arange(ny) + .5) / ny) - 2; c = 2 * np.cos(np.pi * (np.arange(nz) + .5) / nz) - 2; q /= (a[:, None, None] + b[None, :, None] + c[None, None, :]).astype(np.float32)
    q = sf.idct(q, 4, axis=2, **k); q = sf.idct(q, 4, axis=1, **k); return sf.idst(q, 2, axis=0, **k)

def project(U, V, W, src=0.):
    # cell-centred speeds -> faces -> pressure -> correct the centres; the ground and the building let nothing through
    fx = np.zeros((U.shape[0] + 1,) + U.shape[1:], np.float32); fx[1:-1] = (U[1:] + U[:-1]) / 2; fx[0] = U[0]; fx[-1] = U[-1]; fy = np.zeros((V.shape[0], V.shape[1] + 1, V.shape[2]), np.float32); fy[:, 1:-1] = (V[:, 1:] + V[:, :-1]) / 2; fy[:, -1] = V[:, -1]; fz = np.zeros(W.shape[:2] + (W.shape[2] + 1,), np.float32); fz[:, :, 1:-1] = (W[:, :, 1:] + W[:, :, :-1]) / 2; fz[:, :, -1] = W[:, :, -1]
    P = poisson(np.diff(fx, axis=0) + np.diff(fy, axis=1) + np.diff(fz, axis=2) - src).astype(np.float32)
    gx = np.zeros_like(fx); gx[1:-1] = P[1:] - P[:-1]; gx[0] = 2 * P[0]; gx[-1] = -2 * P[-1]; gy = np.zeros_like(fy); gy[:, 1:-1] = P[:, 1:] - P[:, :-1]; gy[:, -1] = -2 * P[:, -1]; gz = np.zeros_like(fz); gz[:, :, 1:-1] = P[:, :, 1:] - P[:, :, :-1]; gz[:, :, -1] = -2 * P[:, :, -1]
    U -= (gx[1:] + gx[:-1]) / 2; V -= (gy[:, 1:] + gy[:, :-1]) / 2; W -= (gz[:, :, 1:] + gz[:, :, :-1]) / 2; W[:, :, 0] = np.maximum(W[:, :, 0], W[:, :, 0] * .3)

@jit
def comb(A, o):
    """takes out the one pattern a grid like this cannot see for itself, neighbours pulling in turns, which combs the dust into stripes; anything larger passes"""
    nx, ny, nz = A.shape
    for i in nb.prange(nx):
        a, b, c, d = max(i - 2, 0), max(i - 1, 0), min(i + 1, nx - 1), min(i + 2, nx - 1)
        for j in range(ny):
            for k in range(nz): o[i, j, k] = .625 * A[i, j, k] + .25 * (A[b, j, k] + A[c, j, k]) - .0625 * (A[a, j, k] + A[d, j, k])
    for i in nb.prange(nx):
        for j in range(ny):
            a, b, c, d = max(j - 2, 0), max(j - 1, 0), min(j + 1, ny - 1), min(j + 2, ny - 1)
            for k in range(nz): A[i, j, k] = .625 * o[i, j, k] + .25 * (o[i, b, k] + o[i, c, k]) - .0625 * (o[i, a, k] + o[i, d, k])

@jit
def curl(U, V, W, eps, dt):
    """gives back the small whirls the grid smooths away"""
    nx, ny, nz = U.shape; X = np.zeros((nx, ny, nz, 3), np.float32); M = np.zeros((nx, ny, nz), np.float32)
    for i in nb.prange(1, nx - 1):
        for j in range(1, ny - 1):
            for k in range(1, nz - 1):
                a = (W[i, j + 1, k] - W[i, j - 1, k] - V[i, j, k + 1] + V[i, j, k - 1]) / 2; b = (U[i, j, k + 1] - U[i, j, k - 1] - W[i + 1, j, k] + W[i - 1, j, k]) / 2; c = (V[i + 1, j, k] - V[i - 1, j, k] - U[i, j + 1, k] + U[i, j - 1, k]) / 2
                X[i, j, k, 0] = a; X[i, j, k, 1] = b; X[i, j, k, 2] = c; M[i, j, k] = math.sqrt(a * a + b * b + c * c)
    for i in nb.prange(2, nx - 2):
        for j in range(2, ny - 2):
            for k in range(2, nz - 2):
                a, b, c = M[i + 1, j, k] - M[i - 1, j, k], M[i, j + 1, k] - M[i, j - 1, k], M[i, j, k + 1] - M[i, j, k - 1]; l = math.sqrt(a * a + b * b + c * c) + 1e-4; a /= l; b /= l; c /= l; q = X[i, j, k]
                U[i, j, k] += eps * dt * (b * q[2] - c * q[1]); V[i, j, k] += eps * dt * (c * q[0] - a * q[2]); W[i, j, k] += eps * dt * (a * q[1] - b * q[0])

@nb.njit(fastmath=True, cache=True)
def deposit(D, P, amt, R):
    """soft round additions"""
    nx, ny, nz = D.shape
    for q in range(len(P)):
        x, y, z = P[q]; r = R[q]
        for i in range(max(0, int(x - r)), min(nx, int(x + r) + 2)):
            for j in range(max(0, int(y - r)), min(ny, int(y + r) + 2)):
                for k in range(max(0, int(z - r)), min(nz, int(z + r) + 2)):
                    e = 1 - ((i - x) ** 2 + (j - y) ** 2 + (k - z) ** 2) / (r * r)
                    if e > 0: D[i, j, k] += amt[q] * e * e

@nb.njit(fastmath=True, cache=True)
def drag(U, V, W, P, S, vol, dt):
    """the stone takes the air in its way along with it"""
    nx, ny, nz = U.shape
    for q in range(len(P)):
        x, y, z = P[q]; r = 1.7; a = 1 - math.exp(-dt * 28. * min(1.5, vol[q]))
        for i in range(max(0, int(x - r)), min(nx, int(x + r) + 2)):
            for j in range(max(0, int(y - r)), min(ny, int(y + r) + 2)):
                for k in range(max(0, int(z - r)), min(nz, int(z + r) + 2)):
                    e = 1 - ((i - x) ** 2 + (j - y) ** 2 + (k - z) ** 2) / (r * r)
                    if e > 0: e *= a; U[i, j, k] += e * (S[q, 0] - U[i, j, k]); V[i, j, k] += e * (S[q, 1] - V[i, j, k]); W[i, j, k] += e * (S[q, 2] - W[i, j, k])

@jit
def light(D, d, step, sig, out):
    """how much sun gets to each (quarter-size) cell"""
    nx, ny, nz = out.shape; s = D.shape[0] / nx
    for i in nb.prange(nx):
        for j in range(ny):
            for k in range(nz):
                x, y, z = (i + .5) * s - .5, (j + .5) * s - .5, (k + .5) * s - .5; o = 0.
                for q in range(90):
                    x += d[0] * step; y += d[1] * step; z += d[2] * step
                    if x < 0 or y < 0 or z < 0 or x > D.shape[0] - 1 or y > D.shape[1] - 1 or z > D.shape[2] - 1: break
                    o += tri(D, x, y, z)
                out[i, j, k] = math.exp(-o * step * sig)

def load():
    z = np.load(f'{CO.OUT}/sim.npz'); w = CO.build(); B = np.stack([w['T0'], w['N0'], [0, 0, 1.]], 1); return z['X'], z['Y'], z['ev'], w, B

def run(sub=3, seed=3, every=1):
    X, Y, ev, w, B = load(); P0 = w['P0']; loc = lambda p: (p - P0) @ B; rng = np.random.default_rng(seed); n = np.array(N3); m = n * UP; U, V, W = [np.zeros(N3, np.float32) for _ in range(3)]; D = np.zeros(tuple(m), np.float32); T = [np.zeros_like(U) for _ in range(3)]; D2 = np.zeros_like(D); Nz = np.stack([eddies(5, 64, 10.), eddies(6, 64, 2.2)])
    from collapse import FPS; F = len(X); dt = 1 / FPS / sub; blk = np.array([k for k in range(len(w['O'])) for _ in w['S'][k]]); svol = np.array([np.prod(np.ptp(v, axis=0)) * .5 for k in range(len(w['O'])) for v in w['S'][k]]); t0 = time.time(); el = loc(ev[:, 1:4])
    # the air that stood inside the falling storeys has to get out from under them: it leaves along the ground, as hard as the stone lands
    sh = CO.shake(); sh = np.convolve(sh, np.hanning(11) / np.hanning(11).sum(), 'same'); sh /= sh.sum() / FPS; G = [LO[a] + (np.arange(n[a]) + .5) * DX for a in range(3)]; foot = np.exp(-(G[0] / 22.) ** 4)[:, None, None] * np.exp(-((G[1] - 4) / 6.) ** 2)[None, :, None] * np.exp(-(G[2] / 5.) ** 2)[None, None, :]; foot = (foot * AIR / (foot.sum() * DX ** 3)).astype(np.float32); low = (1.2 + 10. * np.exp(-(G[2] / 9.) ** 2)).astype(np.float32)
    for f in range(F):
        if f < int(CO.T_HIT * FPS) - 2: np.savez_compressed(f'{OUT}/{f:04d}.npz', D=np.zeros(tuple(m), np.uint8)); continue          # nothing has moved yet
        a, b = max(0, f - 1), min(F - 1, f + 1); vx = (X[b, :, :3] - X[a, :, :3]) * FPS / max(1, b - a); vy = (Y[b, :, :3] - Y[a, :, :3]) * FPS / max(1, b - a); px, py = loc(X[f, :, :3]), loc(Y[f, :, :3])
        ok = np.isfinite(vx).all(1) & (np.linalg.norm(vx, axis=1) > .8); oy = np.isfinite(vy).all(1) & (np.linalg.norm(vy, axis=1) > .8); P = np.r_[px[ok], py[oy]]; S = np.r_[vx[ok] @ B, vy[oy] @ B]; vo = np.r_[w['vol'][ok], svol[oy]]; now = (ev[:, 0] * FPS >= f) & (ev[:, 0] * FPS < f + 1); E = ev[now]; EL = el[now]; g = (P - LO) / DX - .5
        for q in range(sub):
            if len(P):
                gg = (g + (q / sub) * S / FPS / DX).astype(np.float32); drag(U, V, W, gg, (S / DX).astype(np.float32), vo.astype(np.float32), dt); sp = np.linalg.norm(S, axis=1); pd = (P + S * (q / sub) / FPS + rng.normal(0, 1.5, P.shape) - LO) / DX * UP - .5
                deposit(D, pd.astype(np.float32), (dt * .24 * np.minimum(vo, 3) ** .6 * np.clip(sp / 12, .1, 1.5) * rng.uniform(.0, 2, len(P))).astype(np.float32), rng.uniform(3., 6.5, len(P)).astype(np.float32))          # streaming off everything that falls
            if len(E):                                                   # a burst from every blow and every break
                r_ = rng.uniform(1.6, 3.2, len(E)) + np.minimum(3.2, .16 * E[:, 4] * np.maximum(E[:, 5], .05) ** .33); am = .062 * np.minimum(E[:, 4], 16) * np.minimum(E[:, 5], 4) ** .55 / sub; deposit(D, ((EL + rng.normal(0, .5, EL.shape) - LO) / DX * UP - .5).astype(np.float32), am.astype(np.float32), r_.astype(np.float32))
            sm = max(0, 1 - abs(f / FPS - CO.T_HIT - .5) / 1.) * (f / FPS > CO.T_HIT)
            if sm > 0: k = 60; O = loc(w['O'][rng.integers(0, len(w['O']), k)]) + np.array([0, 1.3, 0]); deposit(D, ((O - LO) / DX * UP - .5).astype(np.float32), (sm * .05 * rng.random(k)).astype(np.float32), rng.uniform(1.2, 2.6, k).astype(np.float32))          # shaken out of the joints all over
            Dl = D.reshape(N3[0], UP, N3[1], UP, N3[2], UP).mean((1, 3, 5)); W -= dt * low / DX * np.minimum(Dl, 4); curl(U, V, W, 11., dt); project(U, V, W, foot * sh[min(f, len(sh) - 1)]); s_ = 1 - .05 * dt; U *= s_; V *= s_; W *= s_
            adv_dens(D, U, V, W, dt, UP, D2, .12 / DX, Nz, (f + q / sub) * .35, .24); D, D2 = D2, D; adv_vel(U, V, W, dt, *T); U, V, W, T = *T, [U, V, W]; [comb(a_, T[0]) for a_ in (U, V, W)]; D *= 1 - .035 * dt
        if f % every == 0: np.savez_compressed(f'{OUT}/{f:04d}.npz', D=np.round(np.sqrt(np.clip(D, 0, 4) / 4) * 255).astype(np.uint8))
        if f % 12 == 0: print(f, f'dust {D.sum() * (DX / UP) ** 3:.0f} max {D.max():.2f} wind {np.sqrt((U ** 2 + V ** 2 + W ** 2).max()) * DX:.1f} m/s', 'front', round(float((np.nonzero(Dl.max(2).max(0) > .15)[0].max() + 1) * DX + LO[1]) if Dl.max() > .15 else 0), 'm', round(time.time() - t0), 's', flush=True)

@jit
def march(D, L, o, d, zmax, _, lo, cell, sig, st, jit_, sun, sky, gnd, col, tr):
    """front to back through the dust: colour and what is left of the light behind it. zmax is distance along each (unnormalised) ray"""
    h, w = zmax.shape; r = L.shape[0] / D.shape[0]; ext = np.array([D.shape[0], D.shape[1], D.shape[2]]) * cell
    for y in nb.prange(h):
        for x in range(w):
            dx, dy, dz = d[y, x, 0], d[y, x, 1], d[y, x, 2]; ln = math.sqrt(dx * dx + dy * dy + dz * dz); t0 = .3; t1 = min(zmax[y, x], 200.)
            for a in range(3):
                q = d[y, x, a]; l0 = lo[a] - o[a]; l1 = l0 + ext[a]
                if abs(q) < 1e-6:
                    if l0 > 0 or l1 < 0: t1 = -1.
                else: u, v = l0 / q, l1 / q; t0 = max(t0, min(u, v)); t1 = min(t1, max(u, v))
            T = 1.; c0 = c1 = c2 = 0.; t = t0 + jit_[y, x] * st
            while t < t1 and T > .004:
                p, q, s = (o[0] + dx * t - lo[0]) / cell - .5, (o[1] + dy * t - lo[1]) / cell - .5, (o[2] + dz * t - lo[2]) / cell - .5; e = tri(D, p, q, s); h_ = min(st, t1 - t)
                if e > .003:
                    a = 1 - math.exp(-e * sig * h_ * ln); l = tri(L, (p + .5) * r - .5, (q + .5) * r - .5, (s + .5) * r - .5); k = .35 + .65 * min(1., (s * cell) / 26.); b = math.exp(-e * .5)
                    c0 += T * a * (sun[0] * l + sky[0] * k * b + gnd[0]); c1 += T * a * (sun[1] * l + sky[1] * k * b + gnd[1]); c2 += T * a * (sun[2] * l + sky[2] * k * b + gnd[2]); T *= 1 - a
                t += st
            col[y, x, 0] = c0; col[y, x, 1] = c1; col[y, x, 2] = c2; tr[y, x] = T
if __name__ == '__main__': run()
