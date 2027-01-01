"""The people whose shadows cross the fountain in s19.  Real costumes (Objaverse, CC BY / CC0, see CREDITS) on one skeleton, moved by recorded
people (CMU Graphics Lab Motion Capture Database): every frame is worked out here in numpy, so a figure is only a mesh when it is rendered."""
import os, sys, json, struct, math, numpy as np
WORK = os.environ.get('SPOLIA_WORK', '/tmp/claude-0/s/085673141659/scratchpad'); GLB = WORK + '/dl/obja/glb/'; REC = WORK + '/dl/cmu2/sk/'; OUT = WORK + '/pageant/'
RAW = np.array([[1., 0, 0], [0, 0, -1.], [0, 1., 0]])          # recordings: y up, facing +z;  here: z up, facing -y
unit = lambda v: v / np.maximum(np.linalg.norm(v, axis=-1, keepdims=True), 1e-12)
mul = lambda R, v: (R @ v[..., None])[..., 0]
def q2m(q): x, y, z, w = np.moveaxis(unit(q), -1, 0); return np.stack([1 - 2 * (y * y + z * z), 2 * (x * y - z * w), 2 * (x * z + y * w), 2 * (x * y + z * w), 1 - 2 * (x * x + z * z), 2 * (y * z - x * w), 2 * (x * z - y * w), 2 * (y * z + x * w), 1 - 2 * (x * x + y * y)], -1).reshape(*q.shape[:-1], 3, 3)
def axis(a, t): a = unit(np.asarray(a, float)); K = np.array([[0, -a[2], a[1]], [a[2], 0, -a[0]], [-a[1], a[0], 0]]); return np.eye(3) + math.sin(t) * K + (1 - math.cos(t)) * K @ K
def swing(a, b):
    """the smallest turn that brings direction a onto b (arrays of them as well)"""
    a, b = np.broadcast_arrays(unit(np.asarray(a, float)), unit(np.asarray(b, float))); v = np.cross(a, b); c = (a * b).sum(-1)[..., None, None]; K = np.zeros(v.shape[:-1] + (3, 3)); K[..., 0, 1], K[..., 0, 2], K[..., 1, 0], K[..., 1, 2], K[..., 2, 0], K[..., 2, 1] = -v[..., 2], v[..., 1], v[..., 2], -v[..., 0], -v[..., 1], v[..., 0]
    return np.eye(3) + K + K @ K / (1 + c)
def svd(R): U, _, V = np.linalg.svd(R); return U @ V
def smooth1(x, s):
    """gaussian over time, ends held"""
    if s <= 0: return x
    n = int(3 * s + 1); k = np.exp(-.5 * (np.arange(-n, n + 1) / s) ** 2); k /= k.sum(); p = np.concatenate([np.repeat(x[:1], n, 0), x, np.repeat(x[-1:], n, 0)]); return np.apply_along_axis(lambda c: np.convolve(c, k, 'valid'), 0, p.reshape(len(p), -1)).reshape(x.shape)

# ---- recordings
def read(name):
    b = open(REC + name + '.glb', 'rb').read(); n = struct.unpack('<I', b[12:16])[0]; j = json.loads(b[20:20 + n]); B = b[28 + n:]; N = j['nodes']
    def acc(i): a = j['accessors'][i]; v = j['bufferViews'][a['bufferView']]; k = {'SCALAR': 1, 'VEC3': 3, 'VEC4': 4, 'MAT4': 16}[a['type']]; return np.frombuffer(B, np.float32, a['count'] * k, v.get('byteOffset', 0) + a.get('byteOffset', 0)).reshape(-1, k).astype(float)
    A = j['animations'][0]; T = int(round(acc(A['samplers'][0]['input'])[-1, 0] * 60)) + 1; tt = np.arange(T) / 60; loc = {}
    for c in A['channels']:
        s = A['samplers'][c['sampler']]; x = acc(s['input'])[:, 0]; y = acc(s['output']).copy()
        if c['target']['path'] == 'rotation':
            for i in range(1, len(y)):
                if y[i] @ y[i - 1] < 0: y[i] = -y[i]
        loc[c['target']['node'], c['target']['path']] = np.stack([np.interp(tt, x, y[:, i]) for i in range(y.shape[1])], 1)
    P, G, P0 = {}, {}, {}
    def go(i, a):
        q = N[i]; R = q2m(loc.get((i, 'rotation'), np.repeat(np.array([q.get('rotation', [0, 0, 0, 1])], float), T, 0))); x0 = np.array(q.get('translation', [0, 0, 0]), float); X = loc.get((i, 'translation'), np.repeat(x0[None], T, 0)); k = q['name']
        if a: P[k] = P[a] + mul(G[a], X); G[k] = G[a] @ R; P0[k] = P0[a] + x0
        else: P[k], G[k], P0[k] = X, R, x0
        for c in q.get('children', []): go(c, k)
    go(j['scenes'][0]['nodes'][0], None)
    return {k: v @ RAW.T for k, v in P.items()}, {k: RAW @ v @ RAW.T for k, v in G.items()}, {k: RAW @ v for k, v in P0.items()}

class Take:
    """frames a..b of a recording, turned to walk towards -y from the origin, resampled to the film's 24 frames a second; rate > 1 is brisker"""
    def __init__(s, name, a, b, rate=1., fps=24):
        P, G, s.P0 = read(name); d = P['root'][b] - P['root'][a]; c, q = -d[1], d[0]; n = math.hypot(c, q); Z = np.array([[c / n, q / n, 0], [-q / n, c / n, 0], [0, 0, 1]]).T if n > .2 else np.eye(3)
        Z = np.array([[c, -q, 0], [q, c, 0], [0, 0, n]]).T / n if n > .2 else np.eye(3)
        g = min(np.percentile(P[k][a:b, 2], 3) for k in ('ltoes', 'rtoes')) - min(s.P0['ltoes'][2], s.P0['rtoes'][2]) + min(s.P0['ltoes_end'][2], s.P0['rtoes_end'][2]) * 0
        o = P['root'][a] * [1, 1, 0]; u = a + np.arange(0, (b - a) / (60 * rate) * fps - .5) * 60 * rate / fps; f = np.floor(u).astype(int); w = u - f; f1 = np.minimum(f + 1, len(P['root']) - 1); s.n = len(u); s.name = name
        s.P = {k: ((v[f] * (1 - w[:, None]) + v[f1] * w[:, None]) - o) @ Z.T for k, v in P.items()}; s.G = {k: Z @ svd(v[f] * (1 - w[:, None, None]) + v[f1] * w[:, None, None]) for k, v in G.items()}

# ---- the skeleton: names as in the infantryman's rig, without its numbers
MAP = [('pelvis', 'root', None), ('spine_01', 'lowerback', None), ('spine_02', 'upperback', None), ('spine_03', 'thorax', None), ('neck_01', 'lowerneck', None), ('head', 'head', None)]
for s_, l_ in (('l', 'l'), ('r', 'r')): MAP += [(f'clavicle_{s_}', l_ + 'clavicle', None), (f'upperarm_{s_}', l_ + 'humerus', (f'lowerarm_{s_}', l_ + 'radius')), (f'lowerarm_{s_}', l_ + 'radius', (f'hand_{s_}', l_ + 'wrist')), (f'hand_{s_}', l_ + 'wrist', (f'hand_{s_}', l_ + 'wrist', f'lowerarm_{s_}', l_ + 'radius')), (f'thigh_{s_}', l_ + 'femur', (f'calf_{s_}', l_ + 'tibia')), (f'calf_{s_}', l_ + 'tibia', (f'foot_{s_}', l_ + 'foot')), (f'foot_{s_}', l_ + 'foot', None), (f'ball_{s_}', l_ + 'toes', None)]
SRC = {a: (b, c) for a, b, c in MAP}

class Rig:
    """rest joints H0 {bone: place}, parents, in order"""
    def __init__(s, H0, par): s.H0 = {k: np.asarray(v, float) for k, v in H0.items()}; s.par = par; s.order = []; [s._add(b) for b in H0]; s.ix = {b: i for i, b in enumerate(s.order)}
    def _add(s, b):
        if b in s.order: return
        if s.par.get(b): s._add(s.par[b])
        s.order.append(b)
    def posed(s, D, root=(0, 0, 0)):
        """the same rig standing in another rest pose: D {bone: world turn}"""
        H, W = s.solve({b: np.asarray(R)[None] for b, R in D.items()}, np.asarray(s.H0['pelvis'] + root)[None]); return Rig({b: H[b][0] for b in s.order}, s.par), {b: W[b][0] for b in s.order}
    def solve(s, D, pelvis):
        n = len(pelvis); H, W = {}, {}
        for b in s.order:
            p = s.par.get(b)
            if p is None: W[b] = D.get(b, np.repeat(np.eye(3)[None], n, 0)); H[b] = pelvis + (s.H0[b] - s.H0['pelvis']) if b != 'pelvis' else pelvis
            else: H[b] = H[p] + mul(W[p], s.H0[b] - s.H0[p]); W[b] = D[b] if b in D else W[p]
        return H, W
    def leg(s): return sum(np.linalg.norm(s.H0[a] - s.H0[b]) for a, b in (('thigh_l', 'calf_l'), ('calf_l', 'foot_l')))

def retarget(rig, tk, stoop=0.):
    """world turn of each bone in every frame, and where the hips are"""
    D = {}; k = rig.leg() / sum(np.linalg.norm(tk.P0[a] - tk.P0[b]) for a, b in (('lfemur', 'ltibia'), ('ltibia', 'lfoot')))
    for b in rig.order:
        if b not in SRC: continue
        g, al = SRC[b]; R = tk.G[g]
        if al: u = rig.H0[al[0]] - rig.H0[al[2] if len(al) > 2 else b]; v = tk.P0[al[1]] - tk.P0[al[3] if len(al) > 2 else g]; R = R @ swing(u, v)
        D[b] = R
    if stoop:
        for b, f in (('spine_01', .25), ('spine_02', .6), ('spine_03', 1.), ('neck_01', .9), ('head', .55), ('clavicle_l', 1.), ('clavicle_r', 1.)): D[b] = axis((1, 0, 0), stoop * f) @ D[b]
    pel = tk.P['root'] * k; pel[:, 2] += rig.H0['foot_l'][2] - np.percentile(np.concatenate([tk.P['lfoot'][:, 2], tk.P['rfoot'][:, 2]]), 12) * k
    return D, pel

def ik2(H, W, D, rig, a, b, c, tgt, pole=None, w=None):
    """bend the limb a-b-c so that its end c reaches tgt (per frame); the joint b stays in its plane, or is drawn towards pole"""
    A = H[a]; l1 = np.linalg.norm(rig.H0[a] - rig.H0[b]); l2 = np.linalg.norm(rig.H0[b] - rig.H0[c]); tgt = np.broadcast_to(tgt, A.shape)
    if w is not None: tgt = H[c] + (tgt - H[c]) * w[:, None]
    d = tgt - A; L = np.clip(np.linalg.norm(d, axis=1), abs(l1 - l2) * 1.02, (l1 + l2) * .9995); u = unit(d); B = H[b] if pole is None else np.broadcast_to(pole, A.shape); p = B - A; p = unit(p - (p * u).sum(1, keepdims=True) * u)
    ca = np.clip((l1 * l1 + L * L - l2 * l2) / (2 * l1 * L), -1, 1); nb = A + l1 * (ca[:, None] * u + np.sqrt(1 - ca ** 2)[:, None] * p); nc = A + u * L[:, None]
    for q, o0, o1, n0, n1 in ((a, H[a], H[b], A, nb), (b, H[b], H[c], nb, nc)): D[q] = swing(o1 - o0, n1 - n0) @ W[q]

def plant(rig, D, pel, tk, lo=.055, vmax=.28, fps=24, heel=True):
    """a foot that is down stays where it came down.  Contact is read from the recording itself (slow, and low)."""
    H, W = rig.solve(D, pel); n = len(pel); info = {}; tg = {}; L = rig.leg() * .994; need = np.zeros(n)
    for s in 'lr':
        t = H[f'ball_{s}']; a = H[f'foot_{s}']; sp = np.linalg.norm(np.gradient(t, axis=0), axis=1) * fps; hz = t[:, 2] - np.percentile(t[:, 2], 8); on = (sp < vmax * 2.2) & (hz < lo); on[1:-1] |= on[:-2] & on[2:]; runs = []; i = 0
        while i < n:
            if on[i]:
                j = i
                while j + 1 < n and on[j + 1]: j += 1
                if j - i >= 3: runs.append((i, j))
                i = j + 1
            else: i += 1
        off = np.zeros((n, 3)); wt = np.zeros(n); z0 = rig.H0[f'ball_{s}'][2]
        for i, j in runs:
            m = np.median(t[i:j + 1], 0); m[2] = z0; off[i:j + 1] = m - t[i:j + 1]; wt[i:j + 1] = 1
        # between two steps the correction passes smoothly from one to the next
        idx = np.where(wt > 0)[0]; full = np.stack([np.interp(np.arange(n), idx, off[idx, c]) for c in range(3)], 1) if len(idx) else off; air = (wt == 0) & (t[:, 2] + full[:, 2] < z0); full[air, 2] = z0 - t[air, 2]; info[s] = runs; tg[s] = a + full
        # how far the hips must come down for this leg to reach
        h = H[f'thigh_{s}']; q = np.linalg.norm((tg[s] - h)[:, :2], axis=1); need = np.maximum(need, np.where(wt > 0, h[:, 2] - tg[s][:, 2] - np.sqrt(np.maximum(L * L - q * q, 0)), 0))
    c = np.percentile(need, 80); ex = np.maximum(need - c, 0); ex = np.array([ex[max(0, i - 3):i + 4].max() for i in range(n)]); pel[:, 2] -= c + smooth1(ex, 2.); H, W = rig.solve(D, pel); info['drop'] = round(float(c), 3)
    for s in 'lr': ik2(H, W, D, rig, f'thigh_{s}', f'calf_{s}', f'foot_{s}', tg[s])
    return info

# ---- meshes
class Skin:
    """points that follow bones"""
    def __init__(s, V, F, bones, ix, wt, rig, part=None): s.V, s.F, s.b, s.ix, s.w, s.rig, s.part = np.asarray(V, float), F, bones, ix, wt / np.maximum(wt.sum(1, keepdims=True), 1e-9), rig, part
    def at(s, H, W, i):
        R = np.stack([W[b][i] for b in s.b]); o = np.stack([H[b][i] - W[b][i] @ s.rig.H0[b] for b in s.b]); return sum(s.w[:, k:k + 1] * (np.einsum('nij,nj->ni', R[s.ix[:, k]], s.V) + o[s.ix[:, k]]) for k in range(s.ix.shape[1]))
def tree(V):
    from mathutils.kdtree import KDTree
    t = KDTree(len(V)); [t.insert(v, i) for i, v in enumerate(V)]; t.balance(); return t
def borrow(V, skin, k=6, V0=None):
    """weights for new points from the nearest points of a figure that stands in the same pose"""
    S = skin.V if V0 is None else V0; t = tree(S); B = np.zeros((len(V), len(skin.b)), np.float32)
    for i, v in enumerate(V):
        for co, j, d in t.find_n(v, k): np.add.at(B[i], skin.ix[j], skin.w[j] / (d + .004) ** 2)
    B /= B.sum(1, keepdims=True); ix = np.argsort(-B, 1)[:, :4]; return ix, np.take_along_axis(B, ix, 1)
def glb(key, up=False):
    """a downloaded model as {object: (points, faces, groups, weights)} in world places, and its armature's joints"""
    import bpy
    before = set(bpy.data.objects); bpy.ops.import_scene.gltf(filepath=GLB + key + '.glb'); new = [o for o in bpy.data.objects if o not in before]; bpy.context.view_layer.update(); R = {}; J = None; par = {}
    for o in new:
        if o.type == 'ARMATURE': J = {b.name: np.array(o.matrix_world @ b.head_local) for b in o.data.bones}; par = {b.name: b.parent and b.parent.name for b in o.data.bones}
        if o.type != 'MESH' or o.name.startswith('Icosphere'): continue
        me = o.data; v = np.empty(len(me.vertices) * 3, np.float32); me.vertices.foreach_get('co', v); M = np.array(o.matrix_world); v = v.reshape(-1, 3) @ M[:3, :3].T + M[:3, 3]; F = [tuple(p.vertices) for p in me.polygons]; g = [x.name for x in o.vertex_groups]; ix = np.zeros((len(v), 4), int); w = np.zeros((len(v), 4))
        if g:
            for p in me.vertices:
                q = sorted(((e.weight, e.group) for e in p.groups), reverse=True)[:4]
                for c, (a, b) in enumerate(q): w[p.index, c], ix[p.index, c] = a, b
        R[o.name + '|' + (me.materials[0].name if me.materials and me.materials[0] else '')] = (v, F, g, ix, w)
    for o in new: bpy.data.objects.remove(o)
    if up:                                                                       # kept lying down (y up): stand it on the ground
        R = {k: (v @ RAW.T, *q) for k, (v, *q) in R.items()}; J = J and {k: RAW @ v for k, v in J.items()}; z = min(v[:, 2].min() for v, *q in R.values()); R = {k: (v - [0, 0, z], *q) for k, (v, *q) in R.items()}; J = J and {k: v - [0, 0, z] for k, v in J.items()}
    return R, J, par

# ---- who they are
FING = [f'{f}_0{i}' for f in ('index', 'middle', 'ring', 'pinky') for i in (1, 2, 3)]
def curl(rig, W, D, s, deg, thumb=.5):
    """close the hand: each finger joint bends about the line across the knuckles"""
    a = unit(rig.H0[f'index_01_{s}'] - rig.H0[f'pinky_01_{s}']); d = unit(rig.H0[f'middle_02_{s}'] - rig.H0[f'middle_01_{s}']); pn = np.cross(a, d); pn *= 1 if pn[2] < 0 or s == 'x' else -1; ax = np.cross(d, pn)                 # towards the palm, which faces down in the rig
    for f in ('index', 'middle', 'ring', 'pinky'):
        for i in (1, 2, 3): D[f'{f}_0{i}_{s}'] = W[f'hand_{s}'] @ axis(ax, math.radians(deg) * i * .8)
    for i in (1, 2, 3): D[f'thumb_0{i}_{s}'] = W[f'hand_{s}'] @ axis(ax, math.radians(deg) * thumb * i * .5)
def clean(n): import re; return re.sub(r'_0\d+$', '', n)
def mirror(D, pel, rig):
    """the same walk seen in a mirror: another man, who steps off with the other foot"""
    M = np.diag([-1., 1, 1]); q = {}; sw = lambda b: b[:-1] + {'l': 'r', 'r': 'l'}[b[-1]] if b[-2:] in ('_l', '_r') else b
    for b, R in D.items(): q[sw(b)] = M @ R @ M
    return q, pel * [-1, 1, 1]
_C = {}
def infantry():
    """Andy Woodhead's infantryman of 1815 (CC BY): points by part, on his own rig"""
    if 'inf' not in _C:
        R, J, par = glb('77105058', up=True); rig = Rig({clean(k): v for k, v in J.items()}, {clean(k): v and clean(v) for k, v in par.items()}); _C['inf'] = rig, {k.split('|')[1]: Skin(v, F, [clean(x) for x in g], ix, w, rig, k.split('|')[1]) for k, (v, F, g, ix, w) in R.items()}
    return _C['inf']
GUN = None
def musket_place(sk, butt, top):
    """the musket laid along butt -> top, its lock outwards"""
    V = sk.V; c = V.mean(0); U, S, Vt = np.linalg.svd(V - c, full_matrices=False); a = Vt[0]; t = (V - c) @ a; lo, hi = t.min(), t.max(); e = .12 * (hi - lo); wl, wh = np.ptp((V - c)[t < lo + e] @ Vt[1]), np.ptp((V - c)[t > hi - e] @ Vt[1])
    if wl < wh: a = -a; t = -t; lo, hi = -hi, -lo                            # the butt is the broad end
    b = Vt[1] if np.linalg.det(np.stack([a, Vt[1], np.cross(a, Vt[1])])) > 0 else -Vt[1]; d = unit(np.asarray(top, float) - butt); dn = np.array([0., -1, 0]); dn = unit(dn - (dn @ d) * d); A = np.stack([a, b, np.cross(a, b)], 1); B = np.stack([d, dn, np.cross(d, dn)], 1); return (V - c - a * lo) @ (B @ A.T).T + butt
MARCH = [('105_19', 531, 801, 1.267), ('111_13', 391, 613, 1.20)]
def soldier(k=0, mir=False, stride=1.20, tilt=25., seed=0, secs=3.2, speed=1.24):
    """one man of the file, in step: at t = 0 every left heel is .64 of a stride from landing"""
    rig, sk = infantry(); nm, a, b, st = MARCH[k]; tk = Take(nm, a, b, rate=st / stride); D, pel = retarget(rig, tk); pel[:, 1] *= speed / (-(pel[-1, 1] - pel[0, 1]) / (len(pel) - 1) * 24)          # the file keeps its distances
    if mir: D, pel = mirror(D, pel, rig)
    info = plant(rig, D, pel, tk); H, W = rig.solve(D, pel); r = np.random.default_rng(seed)
    f0 = int(round((info['l'][-1][0] + .64 * stride * 24) % (stride * 24)))                          # all at the same moment of the step
    sl = slice(f0, f0 + int(secs * 24)); D = {q: v[sl] for q, v in D.items()}; pel = pel[sl]; pel = pel - pel[0] * [1, 1, 0]; H, W = rig.solve(D, pel)
    # the musket on the left shoulder, butt in the left hand
    th = math.radians(tilt + r.normal(0, 1.6)); butt = np.array([.205, -.315, 1.02]) + r.normal(0, .008, 3); g = musket_place(sk['Musket'], butt, butt + [-math.sin(.06), math.sin(th), math.cos(th)]); gun = Skin(g, sk['Musket'].F, ['spine_03'], np.zeros((len(g), 1), int), np.ones((len(g), 1)), rig, 'Musket')
    hand = H['spine_03'] + mul(W['spine_03'], butt + [.02, .075, .0] - rig.H0['spine_03']); el = H['spine_03'] + mul(W['spine_03'], np.array([.34, .22, 1.10]) - rig.H0['spine_03']); ik2(H, W, D, rig, 'upperarm_l', 'lowerarm_l', 'hand_l', hand, el); H, W = rig.solve(D, pel); D['hand_l'] = W['lowerarm_l']; H, W = rig.solve(D, pel); curl(rig, W, D, 'l', 42); curl(rig, W, D, 'r', 30); H, W = rig.solve(D, pel)
    return dict(rig=rig, H=H, W=W, D=D, pel=pel, skins=[s for q, s in sk.items() if q != 'Musket'] + [gun], info=info, n=len(pel))
def points(fig, i):
    V = [s.at(fig['H'], fig['W'], min(i, fig['n'] - 1)) for s in fig['skins']]; return np.concatenate(V)
def faces(fig):
    F = []; n = 0
    for s in fig['skins']: F += [tuple(q + n for q in f) for f in s.F]; n += len(s.V)
    return F
