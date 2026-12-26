"""quick look at the simulated fall: python3 collapse_view.py out.mp4 [fps step] ; flat shaded, a few seconds"""
import sys, subprocess, numpy as np, cv2, collapse as C
from multiprocessing import Pool
z = np.load(f'{C.OUT}/sim.npz'); X, Y = z['X'], z['Y']; w = C.build(); P0, T0, N0 = w['P0'], w['T0'], w['N0']; S = [(k, v) for k in range(len(w['O'])) for v in w['S'][k]]
import math
BX = np.array([[a, b, c] for a in (-1, 1) for b in (-1, 1) for c in (-1, 1)], float); FC = np.array([[0, 1, 3, 2], [4, 6, 7, 5], [0, 4, 5, 1], [2, 3, 7, 6], [0, 2, 6, 4], [1, 5, 7, 3]]); W_, H_ = 960, 402
SC = np.array([v.mean(0) for _, v in S]); SH_ = np.array([np.ptp(v, axis=0) / 2 for _, v in S]) * .8; SK = np.array([k for k, _ in S])
from colosseum import bay_frame
def cam(t):
    e = np.clip(t / 9, 0, 1); p = P0 + N0 * (66 + 2 * e) - T0 * 25 + np.array([0, 0, 1.8]); a = P0 + np.array([0, 0, 21 - 3 * e]); f = a - p; f /= np.linalg.norm(f); r = np.cross(f, [0, 0, 1.]); r /= np.linalg.norm(r); return p, np.stack([r, np.cross(r, f), f]), 21 / 36 * W_
def rm(q): x, y, z, w_ = q[:, 1], q[:, 2], q[:, 3], q[:, 0]; return np.stack([1 - 2 * (y * y + z * z), 2 * (x * y - w_ * z), 2 * (x * z + w_ * y), 2 * (x * y + w_ * z), 1 - 2 * (x * x + z * z), 2 * (y * z - w_ * x), 2 * (x * z - w_ * y), 2 * (y * z + w_ * x), 1 - 2 * (x * x + y * y)], 1).reshape(-1, 3, 3)
def frame(f):
    p, M, fl = cam(f / C.FPS); im = np.full((H_, W_, 3), (205, 190, 175), np.uint8); hy = int(H_ / 2 + fl * M[1, 2] * -1 / max(1e-3, 1) * 0); g = np.array([[-400, -200, 0], [400, -200, 0], [400, 300, 0], [-400, 300, 0.]])
    # ground horizon
    d = N0 * -1; c = M @ d; yh = H_ / 2 - fl * c[1] / c[2]; im[int(np.clip(yh, 0, H_)):] = (95, 110, 120); poly = []; dep = []; col = []; L = np.array([-.5, .75, .45]); L = T0 * -.55 + N0 * .6 + np.array([0, 0, .55]); L /= np.linalg.norm(L); r = np.random.default_rng(1)
    for i in range(60, 77): c0, t_, n_ = bay_frame(i, 5.); q = np.array([c0 - t_ * 3.4, c0 + t_ * 3.4, c0 + t_ * 3.4 + [0, 0, 27], c0 - t_ * 3.4 + [0, 0, 27]]); poly.append(q); dep.append(((q.mean(0) - p) @ M[2]) + 3); col.append((70, 78, 88))
    ok = np.isfinite(X[f, :, 0]); 
    for pos, q, RB, hh, lum in ((X[f][ok, :3], X[f][ok, 3:], w['R'][ok], w['H'][ok], .82 + .3 * r.random(len(ok))[ok]), *(((lambda o: (Y[f][o, :3], Y[f][o, 3:], w['R'][SK[o]], SH_[o], 1 + .2 * r.random(len(o))[o]))(np.isfinite(Y[f, :, 0])),))):
        if not len(pos): continue
        A = rm(q) @ RB; V = np.einsum('nij,nkj->nki', A, BX[None] * hh[:, None]) + pos[:, None]; N = np.stack([-A[:, :, 0], A[:, :, 0], -A[:, :, 1], A[:, :, 1], -A[:, :, 2], A[:, :, 2]], 1)
        for i in range(6): 
            c = V[:, FC[i]]; vis = ((c.mean(1) - p) * N[:, i]).sum(1) < 0; s = np.clip(N[vis, i] @ L, 0, 1) * .75 + .3; poly += list(c[vis]); dep += list((c[vis].mean(1) - p) @ M[2]); col += [tuple(int(min(255, v * a * b)) for v in (170, 195, 212)) for a, b in zip(s, lum[vis])]
    for i in np.argsort(-np.array(dep)):
        q = (poly[i] - p) @ M.T
        if q[:, 2].min() < .5: continue
        cv2.fillConvexPoly(im, np.stack([W_ / 2 + fl * q[:, 0] / q[:, 2], H_ / 2 - fl * q[:, 1] / q[:, 2]], 1).astype(np.int32), col[i], cv2.LINE_AA)
    cv2.putText(im, f'{f / C.FPS:.2f}', (8, 20), 0, .5, (0, 0, 0), 1); return im
if __name__ == '__main__':
    out = sys.argv[1]; st = int(sys.argv[2]) if len(sys.argv) > 2 else 1; cv2.setNumThreads(1); fr = list(range(30, len(X), st))
    with Pool(4) as po: ims = po.map(frame, fr, chunksize=4)
    ff = subprocess.Popen(['ffmpeg', '-v', 'error', '-y', '-f', 'rawvideo', '-pix_fmt', 'bgr24', '-s', f'{W_}x{H_}', '-r', str(24 / st), '-i', '-', '-c:v', 'libx264', '-crf', '20', '-pix_fmt', 'yuv420p', out], stdin=subprocess.PIPE); [ff.stdin.write(i.tobytes()) for i in ims]; ff.stdin.close(); ff.wait()
    k = np.linspace(0, len(ims) - 1, 24).astype(int); s = [cv2.resize(ims[i], (640, 268), interpolation=cv2.INTER_AREA) for i in k]; cv2.imwrite(out[:-4] + '.png', np.vstack([np.hstack(s[i:i + 4]) for i in range(0, 24, 4)]))
