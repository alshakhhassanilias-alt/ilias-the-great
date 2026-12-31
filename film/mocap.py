"""Real people walking. Takes one clean stride out of each recording (CMU Graphics Lab Motion Capture Database, mocap.cs.cmu.edu,
free for any use; BVH conversion by B. Hahne) and keeps it, as angles over one stride, in walks.json.   python mocap.py <folder with the .bvh files>"""
import sys, os, json, math, numpy as np
HERE = os.path.dirname(os.path.abspath(__file__)); N = 96
RAW = np.array([[1., 0, 0], [0, 0, -1.], [0, 1., 0]])          # the recordings are y up, facing +z; the film's people are z up, facing -y

def read(p):
    J = []; stack = []; L = open(p).read().split('\n'); i = 0
    while 'MOTION' not in L[i]:
        w = L[i].split()
        if w and w[0] in ('ROOT', 'JOINT'): J.append(dict(n=w[1], p=stack[-1] if stack else -1, c=[])); stack.append(len(J) - 1)
        elif w and w[0] == 'End': J.append(dict(n=J[-1]['n'] + '_end', p=stack[-1], c=[])); stack.append(len(J) - 1)
        elif w and w[0] == 'OFFSET': J[stack[-1]]['o'] = np.array(list(map(float, w[1:4])))
        elif w and w[0] == 'CHANNELS': J[stack[-1]]['c'] = w[2:]
        elif w and w[0] == '}': stack.pop()
        i += 1
    dt = float(L[i + 2].split()[-1]); D = np.array([list(map(float, q.split())) for q in L[i + 3:] if q.strip()]); T = len(D); k = 0; P = {}; G = {}
    def rot(a, x): c, s = np.cos(np.radians(a)), np.sin(np.radians(a)); o, l = np.zeros_like(c), np.ones_like(c); return np.stack({'X': [l, o, o, o, c, -s, o, s, c], 'Y': [c, o, s, o, l, o, -s, o, c], 'Z': [c, -s, o, s, c, o, o, o, l]}[x], -1).reshape(-1, 3, 3)
    for j in J:
        t = np.repeat(j['o'][None], T, 0); R = np.repeat(np.eye(3)[None], T, 0)
        for c in j['c']:
            if 'pos' in c: t[:, 'XYZ'.index(c[0])] = D[:, k]
            else: R = R @ rot(D[:, k], c[0])
            k += 1
        if j['p'] < 0: P[j['n']], G[j['n']] = t, R
        else: q = J[j['p']]['n']; P[j['n']] = P[q] + (G[q] @ t[..., None])[..., 0]; G[j['n']] = G[q] @ R
    return P, G, dt

def stride_of(p):
    P, G, dt = read(p); P = {k: v @ RAW.T for k, v in P.items()}; G = {k: RAW @ v @ RAW.T for k, v in G.items()}
    hip = (P['LeftUpLeg'] + P['RightUpLeg']) / 2; T = len(hip); a = T // 6; d = hip[-a] - hip[a]; d[2] = 0; yaw = math.atan2(d[0], -d[1]); c, s = math.cos(-yaw), math.sin(-yaw); Z = np.array([[c, -s, 0], [s, c, 0], [0, 0, 1]])
    P = {k: v @ Z.T for k, v in P.items()}; G = {k: Z @ v @ Z.T for k, v in G.items()}                     # it now walks towards -y
    # rest pose of the recording also faces its own way: take the turn out of every joint
    hip = (P['LeftUpLeg'] + P['RightUpLeg']) / 2; ahead = {s: -(P[s + 'Foot'] - hip)[:, 1] for s in ('Left', 'Right')}; q = ahead['Left']; w = int(.25 / dt); pk = [i for i in range(w, T - w) if q[i] == q[i - w:i + w + 1].max() and q[i] > .6 * q.max()]
    pairs = [(i, j) for i, j in zip(pk, pk[1:]) if .8 < (j - i) * dt < 1.6]; err = lambda i, j: sum(np.abs((P[n][i] - hip[i]) - (P[n][j] - hip[j])).sum() for n in ('Head', 'LeftHand', 'RightHand', 'LeftFoot', 'RightFoot', 'LeftToeBase', 'RightToeBase')); i, j = min(pairs, key=lambda q: err(*q))
    u = i + np.arange(N) / N * (j - i); ph = np.arange(N) / N
    def loop(X):
        """one stride, its end drawn back onto its beginning"""
        f = np.floor(u).astype(int); w = (u - f).reshape(-1, *[1] * (X.ndim - 1)); return X[f] * (1 - w) + X[np.minimum(f + 1, T - 1)] * w - (X[j] - X[i])[None] * (ph.reshape(-1, *[1] * (X.ndim - 1)) - .5)
    unit = lambda v: v / np.linalg.norm(v, axis=-1, keepdims=True); leg = np.linalg.norm(P['LeftUpLeg'] - P['LeftLeg'], axis=1).mean() + np.linalg.norm(P['LeftLeg'] - P['LeftFoot'], axis=1).mean(); out = dict(src=os.path.basename(p), sec=(j - i) * dt, S=float(-(hip[j] - hip[i])[1] / leg), leg=float(leg))
    for n, b in (('LowerBack', 'spine'), ('Spine1', 'chest'), ('Head', 'head')):          # how each part of the back leans and turns
        g = loop(G[n]); U, _, V = np.linalg.svd(g); g = U @ V; out[b] = np.stack([np.degrees(np.arctan2(g[:, 2, 1], g[:, 2, 2])), np.degrees(np.arcsin(np.clip(-g[:, 2, 0], -1, 1))), np.degrees(np.unwrap(np.arctan2(g[:, 1, 0], g[:, 0, 0])))], 1)
    for s, k in (('Left', '.L'), ('Right', '.R')):
        out['uarm' + k] = unit(loop(unit(P[s + 'ForeArm'] - P[s + 'Arm']))); out['farm' + k] = unit(loop(unit(P[s + 'Hand'] - P[s + 'ForeArm'])))
        F, B = P[s + 'Foot'], P[s + 'ToeBase']; v = B - F; pit = np.degrees(np.arctan2(v[:, 2], np.hypot(v[:, 0], v[:, 1]))); sp = np.linalg.norm(np.gradient(B, axis=0), axis=1) + np.linalg.norm(np.gradient(F, axis=0), axis=1); flat = np.median(pit[i:j][sp[i:j] < np.percentile(sp[i:j], 25)]); out['pitch' + k] = loop(pit - flat)
        # height of the sole above the ground, from its lower end (heel or ball)
        foot = np.linalg.norm(v, axis=1).mean(); h = np.minimum(F[:, 2] - foot * .55 * 0, B[:, 2] + (F[:, 2] * 0)); g0 = np.percentile(B[i:j, 2], 8); f0 = np.percentile(F[i:j, 2], 12); lift = np.minimum(np.maximum(B[:, 2] - g0, 0), np.maximum(F[:, 2] - f0, 0)) / leg; out['lift' + k] = np.maximum(loop(lift), 0)
        y = loop(-(F - hip)[:, 1]) / leg; out['ahead' + k] = y; out['side' + k] = loop((F - hip)[:, 0]) / leg
        spd = np.linalg.norm(loop(np.gradient(B, axis=0)), axis=1); out['down' + k] = spd < .30 * np.percentile(spd, 95)
    return {k: (np.round(v.astype(float), 4).tolist() if isinstance(v, np.ndarray) else v) for k, v in out.items()}

if __name__ == '__main__':
    W = []
    for f in sorted(os.listdir(sys.argv[1])):
        if f.endswith('.bvh'):
            try: w = stride_of(os.path.join(sys.argv[1], f))
            except Exception as e: print(f, 'skipped', repr(e)); continue
            A_ = {k: np.array(v) for k, v in w.items() if isinstance(v, list)}; print(f, 'sec %.2f stride/leg %.2f' % (w['sec'], w['S']), {b: (A_[b].mean(0).round(1).tolist(), np.ptp(A_[b], 0).round(1).tolist()) for b in ('spine', 'chest', 'head')}, 'pitch', A_['pitch.L'].min().round(), A_['pitch.L'].max().round(), 'lift %.3f' % A_['lift.L'].max(), 'duty %.2f %.2f' % (A_['down.L'].mean(), A_['down.R'].mean()), 'uarmL', A_['uarm.L'].min(0).round(2), A_['uarm.L'].max(0).round(2)); W.append(w)
    json.dump(W, open(os.path.join(HERE, 'walks.json'), 'w'))
