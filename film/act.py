"""Real people working.  A take is a piece of one recording of one person (CMU Graphics Lab Motion Capture Database, mocap.cs.cmu.edu, free for any use; glb by codepawl),
kept as it was performed: every joint, sixty times a second, nothing keyed by hand.   python3 act.py keep <file.glb> <name> <from s> <to s> [mirror]   -> takes/<name>.npz
numbers() gives the performance as plain arrays (also for the physics, which needs no Blender); play() puts it on one of the film's people."""
import os, sys, json, struct, math, numpy as np
HERE = os.path.dirname(os.path.abspath(__file__)); HZ = 60; Z_UP = np.array([[1., 0, 0], [0, 0, -1.], [0, 1., 0]])

def q2m(q): x, y, z, w = np.moveaxis(q / np.linalg.norm(q, axis=-1, keepdims=True), -1, 0); return np.stack([1 - 2 * (y * y + z * z), 2 * (x * y - z * w), 2 * (x * z + y * w), 2 * (x * y + z * w), 1 - 2 * (x * x + z * z), 2 * (y * z - x * w), 2 * (x * z - y * w), 2 * (y * z + x * w), 1 - 2 * (x * x + y * y)], -1).reshape(*q.shape[:-1], 3, 3)
def read(p):
    """world place (T,3) and turn (T,3,3) of every joint; z up, the person's own left at +x when they face -y"""
    b = open(p, 'rb').read(); n = struct.unpack('<I', b[12:16])[0]; j = json.loads(b[20:20 + n]); B = b[28 + n:]; N = j['nodes']
    def acc(i): a = j['accessors'][i]; v = j['bufferViews'][a['bufferView']]; k = {'SCALAR': 1, 'VEC3': 3, 'VEC4': 4, 'MAT4': 16}[a['type']]; return np.frombuffer(B, np.float32, a['count'] * k, v.get('byteOffset', 0) + a.get('byteOffset', 0)).reshape(-1, k).astype(float)
    A = j['animations'][0]; T = int(round(acc(A['samplers'][0]['input'])[-1, 0] * HZ)) + 1; tt = np.arange(T) / HZ; loc = {}
    for c in A['channels']:
        s = A['samplers'][c['sampler']]; x = acc(s['input'])[:, 0]; y = acc(s['output'])
        if c['target']['path'] == 'rotation':
            for i in range(1, len(y)): y[i] *= 1 if y[i] @ y[i - 1] >= 0 else -1
        loc[c['target']['node'], c['target']['path']] = np.stack([np.interp(tt, x, y[:, i]) for i in range(y.shape[1])], 1)
    par = {c: i for i, q in enumerate(N) for c in q.get('children', [])}; P, G = {}, {}
    def go(i):
        q = N[i]; R = q2m(loc.get((i, 'rotation'), np.repeat(np.array([q.get('rotation', [0, 0, 0, 1])], float), T, 0))); X = loc.get((i, 'translation'), np.repeat(np.array([q.get('translation', [0, 0, 0])], float), T, 0)); n_ = q['name']
        if i in par: a = N[par[i]]['name']; P[n_] = P[a] + (G[a] @ X[..., None])[..., 0]; G[n_] = G[a] @ R
        else: P[n_], G[n_] = X, R
        for c in q.get('children', []): go(c)
    go(j['scenes'][0]['nodes'][0]); return {k: v @ Z_UP.T for k, v in P.items()}, {k: Z_UP @ v @ Z_UP.T for k, v in G.items()}

KEEP = ['root', 'lowerback', 'upperback', 'thorax', 'lowerneck', 'upperneck', 'head'] + [s + b for s in 'lr' for b in ('clavicle', 'humerus', 'radius', 'wrist', 'hand', 'femur', 'tibia', 'foot', 'toes')]
def smooth_(X, s):
    if s <= 0: return X
    n = int(4 * s) + 1; g = np.exp(-.5 * (np.arange(-n, n + 1) / s) ** 2); g /= g.sum(); Y = np.concatenate([np.repeat(X[:1], n, 0), X, np.repeat(X[-1:], n, 0)]); return np.apply_along_axis(lambda v: np.convolve(v, g, 'valid'), 0, Y.reshape(len(Y), -1)).reshape(X.shape)
def ortho(R): U, _, V = np.linalg.svd(R); return U @ V
def keep(path, name, a, b, mirror=False):
    P, G = read(path); M = np.diag([-1., 1, 1]); still = int(.3 * HZ); sw = {k: k for k in KEEP}
    if mirror: sw = {k: (('r' if k[0] == 'l' else 'l') + k[1:] if k[1:] in ('clavicle', 'humerus', 'radius', 'wrist', 'hand', 'femur', 'tibia', 'foot', 'toes') and k[0] in 'lr' else k) for k in KEEP}
    p = np.stack([P[sw[k]] @ M.T if mirror else P[k] for k in KEEP], 1); g = np.stack([M @ G[sw[k]] @ M if mirror else G[k] for k in KEEP], 1); h = p[still, KEEP.index('lfemur')] - p[still, KEEP.index('rfemur')]; y = -math.atan2(h[1], h[0]); R = np.array([[math.cos(y), -math.sin(y), 0], [math.sin(y), math.cos(y), 0], [0, 0, 1]])
    p = p @ R.T; g = R @ g @ R.T; g = g @ np.swapaxes(g[still], -1, -2)[None]                     # turns are counted from how the person stood, upright and facing -y, before the work began
    s = slice(int(a * HZ), int(b * HZ) + 1); p = p[s]; p[..., :2] -= p[0, [KEEP.index('lfemur'), KEEP.index('rfemur')], :2].mean(0); os.makedirs(f'{HERE}/takes', exist_ok=True)
    np.savez_compressed(f'{HERE}/takes/{name}.npz', P=p.astype(np.float32), G=g[s].astype(np.float32), src=os.path.basename(path), cut=np.array([a, b])); print(name, p.shape, 'legs %.3f' % (np.linalg.norm(p[0, KEEP.index('lfemur')] - p[0, KEEP.index('ltibia')]) + np.linalg.norm(p[0, KEEP.index('ltibia')] - p[0, KEEP.index('lfoot')])))

LEG = .792                                                            # thigh and shin of the film's people
class Take:
    """a take, scaled to the film's people, turned by yaw (degrees) and set down at xy (where the hips are at the start)"""
    def __init__(s, name, yaw=0., xy=(0, 0), sm=1.2):
        z = np.load(f'{HERE}/takes/{name}.npz'); P = smooth_(z['P'].astype(float), sm); G = ortho(smooth_(z['G'].astype(float), sm)); i = KEEP.index; leg = np.linalg.norm(P[0, i('lfemur')] - P[0, i('ltibia')]) + np.linalg.norm(P[0, i('ltibia')] - P[0, i('lfoot')]); y = math.radians(yaw); R = np.array([[math.cos(y), -math.sin(y), 0], [math.sin(y), math.cos(y), 0], [0, 0, 1]])
        s.P = (P * LEG / leg) @ R.T + np.array([xy[0], xy[1], 0]); s.G = R @ G @ R.T; s.R = R; s.n = len(P); s.sec = (s.n - 1) / HZ
    def at(s, t, *names):
        x = min(max(t * HZ, 0), s.n - 1.001); k = int(x); u = x - k; r = [s.P[k, KEEP.index(n)] * (1 - u) + s.P[k + 1, KEEP.index(n)] * u for n in names]; return r[0] if len(r) == 1 else r
    def turn(s, t, n): x = min(max(t * HZ, 0), s.n - 1.001); k = int(x); u = x - k; i = KEEP.index(n); return ortho(s.G[k, i] * (1 - u) + s.G[k + 1, i] * u) @ s.R

# ------------------------------------------------------------------ on one of the film's people
def _side(s): return 'l' if s == 'L' else 'r'
def play(ar, T, t, ground=0., look=None, lw=.6):
    """the whole body as the real one held it: hips, back, neck, head, shoulders, and legs whose feet stay where they stand.  The arms are set by hold().
    look: a place he keeps his eyes on; neck and head turn to it by lw of the way, 40 degrees at most"""
    import bpy; from mathutils import Matrix, Vector; import people as PP
    B = ar.data.bones; Rp = T.turn(t, 'root'); H0 = (B['thigh.L'].head_local + B['thigh.R'].head_local) / 2; hc = (T.at(t, 'lfemur') + T.at(t, 'rfemur')) / 2; M = Matrix(Rp.tolist()).to_4x4(); hc = Vector((hc[0], hc[1], hc[2] - _sole(T) + B['foot.L'].head_local.z + ground)); W = Matrix.Translation(hc) @ M @ Matrix.Translation(-H0); I = Matrix(Rp.T.tolist()); feet = {}
    for s in 'LR':                                                   # the ball of the foot is where it stands; the heel lifts as his did
        f = B['foot.' + s].head_local; b = B['foot.' + s].tail_local; X = _ball(T, s); i = min(max(t * HZ, 0), T.n - 1.001); k = int(i); p = X[0][k] * (1 - i + k) + X[0][k + 1] * (i - k); R = Matrix(ortho(X[1][k] * (1 - i + k) + X[1][k + 1] * (i - k)).tolist()); a = Vector((p[0], p[1], ground + b.z)) + R @ (f - b)
        if a.z < ground + f.z: v = R @ Vector((0, -1, 0)); R = Matrix.Rotation(math.atan2(v.x, -v.y), 3, 'Z'); a = Vector((p[0], p[1], ground + b.z)) + R @ (f - b)
        feet[s] = (a, R)
    dz = 0.
    for s in 'LR': h = W @ B['thigh.' + s].head_local; L = ((B['shin.' + s].head_local - B['thigh.' + s].head_local).length + (B['foot.' + s].head_local - B['shin.' + s].head_local).length) * .994; a = feet[s][0]; dz = max(dz, h.z - a.z - math.sqrt(max(.01, L * L - (h.x - a.x) ** 2 - (h.y - a.y) ** 2)))
    W = Matrix.Translation((0, 0, -dz)) @ W; ar.rotation_mode = 'QUATERNION'; ar.location = W.translation; ar.rotation_quaternion = W.to_quaternion(); q = lambda n: (I @ Matrix(T.turn(t, n).tolist())).to_quaternion()
    nk, hd = q('lowerneck').slerp(q('upperneck'), .5), q('head')
    if look is not None:
        from mathutils import Quaternion
        e = Vector((T.at(t, 'head') + np.array([0, 0, .09 + ar.data.bones['foot.L'].head_local.z - _sole(T) + ground])).tolist()); v = I @ (Vector(look) - e); g = (hd @ Vector((0, -1, -.12))).rotation_difference(v); ax, an = g.to_axis_angle(); an = (an + math.pi) % (2 * math.pi) - math.pi; an *= lw; an = math.copysign(.70 * math.tanh(abs(an) / .70), an); nk, hd = Quaternion(ax, an * .45) @ nk, Quaternion(ax, an) @ hd
    PP._turned(ar, {'spine': q('lowerback').slerp(q('upperback'), .6), 'chest': q('thorax'), 'neck': nk, 'head': hd, 'clav.L': q('lclavicle'), 'clav.R': q('rclavicle')}); ar.matrix_basis = W
    Wi = W.inverted()
    for s in 'LR': c = _side(s); k = T.at(t, c + 'tibia') - (T.at(t, c + 'femur') + T.at(t, c + 'foot')) / 2; PP.legik(ar, s, Wi @ feet[s][0], I @ feet[s][1], I @ Vector(k.tolist()))
    bpy.context.view_layer.update(); return dz
def _sole(T):
    if not hasattr(T, 'sole'): T.sole = float(np.percentile(np.r_[T.P[:, KEEP.index('lfoot'), 2], T.P[:, KEEP.index('rfoot'), 2]], 5))
    return T.sole
def _ball(T, s):
    if not hasattr(T, 'ball'): T.ball = {}
    if s not in T.ball:
        c = _side(s); X = T.P[:, KEEP.index(c + 'toes')]; v = np.linalg.norm(np.gradient(smooth_(X, 6), axis=0), axis=1)[:, None] * HZ; w = np.clip((v - .10) / .15, 0, 1); w = smooth_(w, 6); X = smooth_(X, 40) * (1 - w) + smooth_(X, 3) * w; T.ball[s] = (X, smooth_(T.G[:, KEEP.index(c + 'foot')] @ T.R, 5))          # a foot that stands, stands still
    return T.ball[s]
def _bend(T, c):
    """which way the elbow points.  A nearly straight arm does not show it; but an elbow is a hinge, it bends one way only as seen from the upper arm, and the turn of the upper arm was recorded"""
    if not hasattr(T, 'bend'): T.bend = {}
    if c not in T.bend: s, e, w = (T.P[:, KEEP.index(c + n)] for n in ('humerus', 'radius', 'wrist')); h = e - (s + w) / 2; G = T.G[:, KEEP.index(c + 'humerus')]; l = np.einsum('tji,tj->ti', G, h); m = (l * np.linalg.norm(l, axis=1)[:, None]).sum(0); T.bend[c] = smooth_(h + .25 * G @ (m / np.linalg.norm(m)), 5)
    return T.bend[c]
def hold(ar, s, T, t, at, ip, fd):
    """close a hand round a bar (at: point on it, ip: its direction on the thumb side; world).  Elbow and turn of the arm as recorded"""
    import bpy; from mathutils import Matrix, Vector; import people as PP
    c = _side(s); B = ar.data.bones; W = ar.matrix_basis; I = W.to_3x3().inverted(); S = ar.pose.bones['uarm.' + s].head.copy(); l1 = (B['farm.' + s].head_local - B['uarm.' + s].head_local).length; l2 = (B['hand.' + s].head_local - B['farm.' + s].head_local).length; rs, re, rw = (Vector(v.tolist()) for v in T.at(t, c + 'humerus', c + 'radius', c + 'wrist')); hint = I @ Vector(_bend(T, c)[min(int(round(t * HZ)), T.n - 1)].tolist()); ip = ip.normalized(); E = I @ (re - rs) + S
    for _ in range(4):
        el = W @ E; aw = el - at; D = -(aw - ip * aw.dot(ip)).normalized(); n = D.cross(ip) * (1 if s == 'L' else -1); w = W.inverted() @ (at - D * fd[0] - n * fd[1]); d = w - S; L = min(max(d.length, abs(l1 - l2) + .01), .995 * (l1 + l2)); u = d.normalized(); a = (l1 * l1 - l2 * l2 + L * L) / (2 * L); p = (hint - u * hint.dot(u)).normalized(); E = S + u * a + p * math.sqrt(max(0, l1 * l1 - a * a))
    wr = S + u * L; gap = (w - wr).length; Q = {}
    for b, j, j2, d in (('uarm.', 'humerus', 'radius', E - S), ('farm.', 'radius', 'wrist', wr - E)):
        R = Matrix((I @ Matrix(T.turn(t, c + j).tolist())).tolist() if hasattr(I, 'tolist') else I @ Matrix(T.turn(t, c + j).tolist())); g = I @ (Vector(T.at(t, c + j2).tolist()) - Vector(T.at(t, c + j).tolist())); st = R.inverted() @ g; r0 = (B[b + s].tail_local - B[b + s].head_local); q = R.to_quaternion() @ r0.rotation_difference(st); Q[b] = (q @ r0).rotation_difference(d) @ q
    par = ar.pose.bones['clav.' + s]; Pq = (par.matrix.to_3x3() @ par.bone.matrix_local.to_3x3().inverted()).to_quaternion()
    for b in ('uarm.', 'farm.'): r = B[b + s].matrix_local.to_quaternion(); ar.pose.bones[b + s].rotation_quaternion = r.inverted() @ Pq.inverted() @ Q[b] @ r; Pq = Q[b]
    bpy.context.view_layer.update(); PP.orient_hand(ar, s, D, n); return gap

if __name__ == '__main__' and sys.argv[1] == 'keep': keep(sys.argv[2], sys.argv[3], float(sys.argv[4]), float(sys.argv[5]), 'mirror' in sys.argv[6:])
