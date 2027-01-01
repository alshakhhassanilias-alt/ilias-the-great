"""The recorded mason (carve.py) at other work: the same man, blow for blow, anywhere along a stone, right- or left-handed."""
import math, numpy as np, carve as CV, act as AC
K = AC.KEEP.index; LEGS = ('femur', 'tibia', 'foot', 'toes'); FLIP = np.diag([-1., 1, 1])
SWAP = [K(('r' if k[0] == 'l' else 'l') + k[1:]) if k[0] in 'lr' and k[1:] in ('clavicle', 'humerus', 'radius', 'wrist', 'hand', 'femur', 'tibia', 'foot', 'toes') else i for i, k in enumerate(AC.KEEP)]
class Job:
    """one stretch of work.  tip: where the iron stands halfway through it (world); ground: floor height; a, b: which seconds of the recording; right: he strikes with his right; his back is straightened as far as the height of the work asks, his feet on the floor"""
    def __init__(s, man, tip, ground, a, b, right=False, yaw=158., turn=0., sh=(-.38, -.30, None)):
        s.a, s.b, s.right, s.ground, s.man = a, b, right, ground, man; tt = np.arange(int(CV.SEC * AC.HZ) + 2) / AC.HZ; w = (tt >= a) & (tt <= min(b, CV.BLOWS[-1])); s.ham = CV.Mallet()
        c, n = math.cos(math.radians(turn)), math.sin(math.radians(turn)); s.Q = np.array([[c, -n, 0], [n, c, 0], [0, 0, 1]]) @ (FLIP if right else np.eye(3))
        tp = np.array([CV.chisel(t)[0] for t in tt]); gr = np.array([(lambda p, a_, e: p + a_ * CV.GRIP)(*CV.chisel(min(t, CV.BLOWS[-1] + .15))) for t in tt]); s.o = np.array(tip, float) - s.Q @ tp[w].mean(0); w0 = gr[w].mean(0); floor = ground - s.o[2]; best = None
        for lean in np.arange(-6., 66., 4.):                 # the back he needs for work at this height
            T = AC.Take('carve', yaw); R = CV._R(T.R @ np.array([1., 0, 0]), -math.radians(lean)) if lean else np.eye(3); hc = (T.P[:, K('lfemur')] + T.P[:, K('rfemur')]) / 2
            for i, q in enumerate(AC.KEEP):
                if q != 'root' and q[1:] not in LEGS: T.P[:, i] = hc + (T.P[:, i] - hc) @ R.T; T.G[:, i] = R @ T.G[:, i]
            T.__dict__.pop('bend', None); AC.play(man, T, (a + min(b, 9.8)) / 2, 0.); S = np.array(man.matrix_basis @ man.pose.bones['uarm.R'].head); h = floor + S[2] - w0[2]; e = abs(h - (.20 if sh[2] is None else sh[2])); dv = np.array([w0[0] + sh[0] - S[0], w0[1] + sh[1] - S[1], 0])
            if best is None or e < best[0]: best = (e, lean, T, dv, h)
        e, s.lean, T, dv, h = best; go = AC.smooth_(gr - w0, 15) * (.75, .5, .85) + (dv[0], dv[1], 0)
        for i, q in enumerate(AC.KEEP): k = 0. if q[1:] in ('foot', 'toes') else .5 if q[1:] == 'tibia' else 1.; T.P[:, i] += go * k + np.array([dv[0], dv[1], 0]) * (1 - k)
        P, G = T.P, T.G
        if right: P, G = P[:, SWAP], G[:, SWAP]
        T.P = P @ s.Q.T + (s.o[0], s.o[1], 0); S_ = FLIP if right else np.eye(3); T.G = s.Q @ G @ s.Q.T; T.R = s.Q @ T.R @ S_; s.T = T; s.miss = best[0]
        for v in ('bend', 'ball', 'sole'): T.__dict__.pop(v, None)
        print('JOB lean %.0f, shoulder %.2f m above the hand' % (s.lean, h))
    def __call__(s, t, fd, tools):
        """his body at second t of the recording, the two tools in his hands"""
        from mathutils import Matrix
        m, Q, o = s.man, s.Q, s.o; tip, a, ed = CV.chisel(t); c, fc, sh = s.ham(t); tip, c = Q @ tip + o, Q @ c + o; a, ed, fc, sh = Q @ a, Q @ ed, Q @ fc, Q @ sh; AC.play(m, s.T, t, s.ground, look=tuple(tip), lw=.6)
        mat = lambda x, y, z, p: Matrix(((x[0], y[0], z[0], p[0]), (x[1], y[1], z[1], p[1]), (x[2], y[2], z[2], p[2]), (0, 0, 0, 1))); hc = c - fc * .060; ch, hh, hm = tools
        ch.matrix_world = mat(np.cross(ed, a), ed, a, tip + a * CV.CL / 2); hm.matrix_world = mat(sh, np.cross(fc, sh), fc, hc); hh.matrix_world = mat(fc, np.cross(sh, fc), sh, hc - sh * .145); H, C = ('R', 'L') if s.right else ('L', 'R')
        return AC.hold(m, C, s.T, t, _v(tip + a * CV.GRIP), _v(a), fd[C]), AC.hold(m, H, s.T, t, _v(hc - sh * CV.HL), _v(sh), fd[H])
def _v(x):
    from mathutils import Vector; return Vector(tuple(float(q) for q in x))
