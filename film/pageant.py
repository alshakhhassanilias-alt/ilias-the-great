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

# ---- cloth: real garments, pushed about by the legs inside them (Blender's cloth solver)
def rotlog(R): a = np.arccos(np.clip((np.trace(R, axis1=-2, axis2=-1) - 1) / 2, -1, 1)); v = np.stack([R[..., 2, 1] - R[..., 1, 2], R[..., 0, 2] - R[..., 2, 0], R[..., 1, 0] - R[..., 0, 1]], -1); return v * (a / np.maximum(2 * np.sin(a), 1e-6))[..., None]
def part(R, t): v = rotlog(R) * t; a = np.linalg.norm(v); return axis(v / a, a) if a > 1e-7 else np.eye(3)
def lead_in(fig, n):
    """n frames before the walk begins: out of the pose the clothes were made in, already moving at walking pace"""
    rig, D, pel = fig['rig'], fig['D'], fig['pel']; v = (pel[12] - pel[0]) / 12 * [1, 1, 0]; E = {b: np.stack([part(R[0], 3 * (i / n) ** 2 - 2 * (i / n) ** 3) for i in range(n)]) for b, R in D.items()}; r0 = rig.H0['pelvis']; q = np.stack([pel[0] + v * (i - n) + (0, 0, (r0 - pel[0])[2] * (1 - i / n)) for i in range(n)])
    return {b: np.concatenate([E[b], D[b]]) for b in D}, np.concatenate([q, pel])
def pc2(path, X):
    with open(path, 'wb') as f: f.write(b'POINTCACHE2\0' + struct.pack('<iiffi', 1, X.shape[1], 1., 1., X.shape[0])); f.write(X.astype('<f4').tobytes())
def drape(name, fig, cloth, pin, bodies, pre=24, mass=.35, bend=.6, stiff=18., quality=8, gap=.006, air=1., shrink=0.):
    """the garment 'cloth' (a Skin) in every frame.  pin: how firmly each point is held by the body (1 = sewn on)"""
    import bpy
    D, pel = lead_in(fig, pre); H, W = fig['rig'].solve(D, pel); n = len(pel); S = bpy.context.scene; os.makedirs(OUT, exist_ok=True); S.frame_start, S.frame_end = 1, n; new = []
    def ob(nm, V, F): me = bpy.data.meshes.new(nm); me.from_pydata(V.tolist(), [], F); o = bpy.data.objects.new(nm, me); S.collection.objects.link(o); new.append(o); return o
    def cache(o, X): p = f'{OUT}{name}_{o.name}.pc2'; pc2(p, X); m = o.modifiers.new('mc', 'MESH_CACHE'); m.cache_format = 'PC2'; m.filepath = p; m.frame_start = 1; m.interpolation = 'LINEAR'; return p
    tmp = []
    BV = [np.concatenate([b.at(H, W, i) for b in bodies]) for i in range(n)]; BF = []; k = 0
    for b in bodies: BF += [tuple(q + k for q in f) for f in b.F]; k += len(b.V)
    fl = ob('floor', np.array([[-3., -12, 0], [3, -12, 0], [3, 4, 0], [-3, 4, 0]]), [(0, 1, 2, 3)]); fl.modifiers.new('col', 'COLLISION'); fl.collision.thickness_outer = .004; fl.collision.cloth_friction = 2
    o = ob('body', BV[0], BF); tmp.append(cache(o, np.stack(BV))); c = o.modifiers.new('col', 'COLLISION'); o.collision.thickness_outer = gap; o.collision.cloth_friction = .4; o.collision.damping = .3
    g = ob('cloth', cloth.at(H, W, 0), cloth.F); tmp.append(cache(g, np.stack([cloth.at(H, W, i) for i in range(n)]))); vg = g.vertex_groups.new(name='pin'); [vg.add([i], float(w), 'REPLACE') for i, w in enumerate(pin) if w > 0]
    m = g.modifiers.new('cl', 'CLOTH'); s = m.settings; s.quality = quality; s.mass = mass; s.air_damping = air; s.tension_stiffness = s.compression_stiffness = stiff; s.shear_stiffness = stiff * .5; s.bending_stiffness = bend; s.tension_damping = s.compression_damping = 8; s.bending_damping = .6; s.vertex_group_mass = 'pin'; s.pin_stiffness = 1.; s.shrink_min = shrink; m.collision_settings.collision_quality = 3; m.collision_settings.distance_min = gap; m.point_cache.frame_start, m.point_cache.frame_end = 1, n
    out = []
    for i in range(n):
        S.frame_set(i + 1); e = g.evaluated_get(bpy.context.evaluated_depsgraph_get()); q = np.empty(len(cloth.V) * 3, np.float32); e.data.vertices.foreach_get('co', q); out.append(q.reshape(-1, 3))
    for o in new: bpy.data.objects.remove(o)
    for p in tmp: os.remove(p)
    return np.stack(out)[pre:]

def tpose():
    """the infantryman's rig and body with the arms held out, as the vestments were modelled"""
    if 'T' not in _C:
        rig, sk = infantry(); D = {}
        for s, x in (('l', 1.), ('r', -1.)):
            for a, b in (('upperarm', 'lowerarm'), ('lowerarm', 'hand')): D[f'{a}_{s}'] = swing(rig.H0[f'{b}_{s}'] - rig.H0[f'{a}_{s}'], (x, 0, 0))
            D[f'hand_{s}'] = D[f'lowerarm_{s}']
        r2, W = rig.posed(D); H2 = {b: r2.H0[b][None] for b in r2.order}; W2 = {b: W[b][None] for b in W}; _C['T'] = r2, {k: Skin(s.at(H2, W2, 0), s.F, s.b, s.ix, s.w, r2, k) for k, s in sk.items()}
    return _C['T']
def weld(V, F, d=.0006):
    """glTF splits points along seams: sew them together again"""
    q = np.round(V / d).astype(np.int64); _, a, inv = np.unique(q, axis=0, return_index=True, return_inverse=True); inv = inv.ravel(); return V[a], [t for t in (tuple(dict.fromkeys(int(inv[i]) for i in f)) for f in F) if len(t) > 2]
def subdiv(V, F, n=1):
    import bpy
    me = bpy.data.meshes.new('sd'); me.from_pydata(np.asarray(V).tolist(), [], F); o = bpy.data.objects.new('sd', me); bpy.context.scene.collection.objects.link(o); m = o.modifiers.new('s', 'SUBSURF'); m.levels = n; m.boundary_smooth = 'PRESERVE_CORNERS'; bpy.context.view_layer.update(); e = o.evaluated_get(bpy.context.evaluated_depsgraph_get()); q = np.empty(len(e.data.vertices) * 3, np.float32); e.data.vertices.foreach_get('co', q); G_ = [tuple(f.vertices) for f in e.data.polygons]; bpy.data.objects.remove(o); return q.reshape(-1, 3).astype(float), G_
def vestments():
    """the long robe of 'Cardinal Ecclesiarchy' (CC BY), without its fantasy"""
    if 'v' not in _C:
        R, _, _ = glb('867f4af0'); rig, sk = tpose(); body = [sk['Jacket'], sk['Trousers'], sk['Hands']]; BV = np.concatenate([b.V for b in body]); BX = Skin(BV, [], body[0].b, np.concatenate([b.ix for b in body]), np.concatenate([b.w for b in body]), rig); o = {}
        for k in ('UpperRobe', 'Uppershirt', 'shoulders', 'lowerSkirt', 'Head', 'upperDrapes'):
            v, F, *_ = next(x for q, x in R.items() if q.startswith(k)); v, F = weld(v + [0, .004, .02], F)
            if k == 'lowerSkirt': z = v[:, 2]; u = np.clip((1.0 - z) / 1.0, 0, 1); v = v.copy(); v[:, 2] = 1.0 - (1.0 - z) * np.where(z < 1, (1.0 - .085) / (1.0 - z.min()), 1); back = np.maximum(v[:, 1] - .20, 0); v[:, 1] -= back * .62; v, F = subdiv(v, F)          # taken up to the ankle, and without its train
            if k == 'Head': o[k] = Skin(v, F, ['head', 'neck_01'], np.tile([0, 1], (len(v), 1)), np.stack([np.clip((v[:, 2] - 1.60) / .05, 0, 1), 1 - np.clip((v[:, 2] - 1.60) / .05, 0, 1)], 1), rig, k)
            else: ix, w = borrow(v, BX, 10); o[k] = Skin(v, F, BX.b, ix, w, rig, k)
        _C['v'] = o
    return _C['v']
def walker(name, a, b, rate=1., speed=None, stoop=0.):
    rig, sk = tpose(); tk = Take(name, a, b, rate=rate); D, pel = retarget(rig, tk, stoop)
    if speed: pel[:, 1] *= speed / (-(pel[-1, 1] - pel[0, 1]) / (len(pel) - 1) * 24)
    info = plant(rig, D, pel, tk); H, W = rig.solve(D, pel); return dict(rig=rig, H=H, W=W, D=D, pel=pel, n=len(pel), info=info)

def cope():
    """the red cope of the 18th century (National Museum in Krakow / Malopolska's Virtual Museums, CC0): its outer surface measured from the scan on an even weave, open in front"""
    if 'cope' not in _C:
        from mathutils.bvhtree import BVHTree
        q = np.load(OUT + 'cope_raw.npz'); V = q['V'] @ axis((0, 0, 1), math.pi / 2).T; V = V * 1.10; V[:, 2] += .035; top = 1.575; c = V[(V[:, 2] > 1.2) & (V[:, 2] < 1.45)].mean(0) * [1, 1, 0]; V = V - c + [0, .035, 0]; t = BVHTree.FromPolygons(V.tolist(), [tuple(f) for f in q['F']]); nth, nz = 150, 72; th = np.linspace(-math.pi + .10, math.pi - .10, nth) - math.pi / 2 + math.pi; zz = np.linspace(.07, top, nz); g = np.full((nz, nth), np.nan)
        for i, z in enumerate(zz):
            for j, a in enumerate(th):
                d = np.array([math.cos(a), math.sin(a), 0]); h = t.ray_cast((d * 2 + [0, .035, z]).tolist(), (-d).tolist())[0]
                if h is not None: g[i, j] = math.hypot(h[0], h[1] - .035)
        for i in range(nz):                                                       # where the scan has a hole, its neighbours say where the cloth is
            ok = ~np.isnan(g[i]); g[i] = np.interp(np.arange(nth), np.where(ok)[0], g[i][ok]) if ok.sum() > 20 else g[i - 1]
        import cv2
        g = cv2.medianBlur(g.astype(np.float32), 3); P = np.stack([np.cos(th)[None] * g, np.sin(th)[None] * g + .035, np.repeat(zz[:, None], nth, 1)], -1).reshape(-1, 3).astype(float); F = [(i * nth + j, i * nth + j + 1, (i + 1) * nth + j + 1, (i + 1) * nth + j) for i in range(nz - 1) for j in range(nth - 1)]; rig, sk = tpose(); z = P[:, 2]
        bn = ['spine_03', 'spine_01', 'pelvis']; w = np.stack([np.clip((z - 1.10) / .2, 0, 1), np.clip(1 - abs(z - 1.10) / .2, 0, 1), np.clip((1.10 - z) / .2, 0, 1)], 1) + 1e-6; _C['cope'] = Skin(P, F, bn, np.tile([0, 1, 2], (len(P), 1)), w, rig, 'cope')
    return _C['cope']
def museum(key, h, up=(0, 0, 1), front=(0, -1, 0), pick=None, n=14000):
    """a museum scan at its true size: h metres tall, standing on its own foot at the origin; thinned to n faces"""
    k = ('m', key, h)
    if k not in _C:
        import bpy
        R, _, _ = glb(key); V = []; F = []; m = 0
        for q, (v, f, *_) in R.items():
            if pick and not pick(q): continue
            V.append(v); F += [tuple(x + m for x in t) for t in f]; m += len(v)
        V = np.concatenate(V); u = unit(np.array(up, float)); f_ = np.array(front, float); M = np.stack([-np.cross(u, f_) * -1, -f_, u]); M = M if np.linalg.det(M) > 0 else np.stack([-M[0], M[1], M[2]]); V = V @ M.T; V = (V - [0, 0, V[:, 2].min()]) * h / np.ptp(V[:, 2]); c = (V.min(0) + V.max(0)) / 2; V -= [c[0], c[1], 0]; V, F = weld(V, F, .0004)
        if len(F) > n: me = bpy.data.meshes.new('d'); me.from_pydata(V.tolist(), [], F); o = bpy.data.objects.new('d', me); bpy.context.scene.collection.objects.link(o); d = o.modifiers.new('d', 'DECIMATE'); d.ratio = n / len(F); e = o.evaluated_get(bpy.context.evaluated_depsgraph_get()); x = np.empty(len(e.data.vertices) * 3, np.float32); e.data.vertices.foreach_get('co', x); V = x.reshape(-1, 3).astype(float); F = [tuple(p.vertices) for p in e.data.polygons]; bpy.data.objects.remove(o)
        _C[k] = V, F
    return _C[k]
def rod(a, b, r, n=14):
    a, b = np.asarray(a, float), np.asarray(b, float); M = swing((0, 0, 1), b - a); L = np.linalg.norm(b - a); q = np.linspace(0, 2 * math.pi, n, endpoint=False); V = np.concatenate([np.stack([r * np.cos(q), r * np.sin(q), np.full(n, z)], 1) for z in (0, L)]) @ M.T + a; return V, [(i, (i + 1) % n, n + (i + 1) % n, n + i) for i in range(n)] + [tuple(range(n))[::-1], tuple(range(n, 2 * n))]
def rigid(rig, V, F, bone, name='p'): return Skin(V, F, [bone], np.zeros((len(V), 1), int), np.ones((len(V), 1)), rig, name)
def hold(fig, s, at, bone='spine_03', elbow=None, grip=55):
    """hand s on a point of the body's own space (rest pose), following the chest"""
    rig, H, W, D = (fig[k] for k in ('rig', 'H', 'W', 'D')); x = 1 if s == 'l' else -1; t = H[bone] + mul(W[bone], np.asarray(at, float) - rig.H0[bone]); e = np.array([.34 * x, .10, 1.12]) if elbow is None else np.asarray(elbow, float); e = H[bone] + mul(W[bone], e - rig.H0[bone]); ik2(H, W, D, rig, f'upperarm_{s}', f'lowerarm_{s}', f'hand_{s}', t, e); H, W = rig.solve(D, fig['pel']); D[f'hand_{s}'] = W[f'lowerarm_{s}']; curl(rig, W, D, s, grip); fig['H'], fig['W'] = rig.solve(D, fig['pel'])
def still(D, k=.35):
    """the arms of somebody carrying something do not swing as in the recording"""
    return D
MITRE = '576134aa'; CROSIER = '3743a288'; CROSS = 'c394785c'; SEDIA = '3ed4c455'
def mitre(rig):
    V, F = museum(MITRE, .33, up=(0, 0, 1)); V = V.copy(); return V, F
def saved(name, make):
    p = OUT + name + '.npz'
    if not os.path.exists(p): np.savez(p, X=make().astype(np.float32))
    return np.load(p)['X']

def crook(): return museum(CROSIER, .52, up=(0, -1, 0), front=(0, 0, 1))
def throne(): return museum(SEDIA, 1.72, up=(0, -1, 0), front=(0, 0, -1), n=26000)
def mitre_on(rig):
    V, F = museum(MITRE, .32, front=(0, 1, 0), n=9000); V = V.copy(); a = V[V[:, 2] > .05]; V -= [0, (a[:, 1].min() + a[:, 1].max()) / 2, 0]; d = np.maximum(V[:, 1] - .10, 0); V[:, 2] -= d * .97; V[:, 1] -= d * .9           # its two ribbons hang down the neck
    h = vestments()['Head'].V; t = h[h[:, 2] > h[:, 2].max() - .10]; c = (t.min(0) + t.max(0)) / 2; a = V[(V[:, 2] > 0) & (V[:, 2] < .06) & (abs(V[:, 1]) < .12)]; s = (np.ptp(t[:, 0]) + .022) / np.ptp(a[:, 0]) * 1.0; V = V * [s, max(s, 1.), 1.]; return rigid(rig, V @ axis((1, 0, 0), -.10).T + [0, c[1], h[:, 2].max() - .085], F, 'head', 'mitre')
WALK = {'a': ('07_05', 12, 250, .92), 'b': ('07_04', 6, 220, .88), 'c': ('08_11', 8, 182, .80)}
SPEED0 = .92                                                                      # the pace of a procession, metres a second
def clergy(w, what):
    """one of those who walk before the pope, in the cope: 'cross', 'crosier' or 'hands'"""
    f = walker(*WALK[w], speed=SPEED0); rig, sk = tpose(); v = vestments(); c = cope(); legs = [sk['Trousers']]
    X = saved(f'skirt_{w}', lambda: drape('s' + w, f, v['lowerSkirt'], np.clip((v['lowerSkirt'].V[:, 2] - 1.02) / .10, 0, 1), legs))
    C = saved(f'cope_{w}', lambda: drape('c' + w, f, c, np.clip((c.V[:, 2] - 1.36) / .10, 0, 1), legs + [sk['Jacket']] * 0, mass=.5, bend=3., stiff=22.))
    sk_ = [v['Head'], sk['Hands'], sk['Shoes'], sk['Trousers'], v['Uppershirt']]
    if what == 'cross':
        hold(f, 'r', (-.03, -.36, 1.34), elbow=(-.34, -.02, 1.10)); hold(f, 'l', (.03, -.33, 1.10), elbow=(.34, .02, 1.02)); V, F = museum(CROSS, .56); a = np.array([0, -.40, .55]); b = np.array([0, -.44, 2.25]); M = swing((0, 0, 1), b - a); q, g = rod(a, b, .016); sk_ += [rigid(rig, V @ M.T + b, F, 'spine_03', 'cross'), rigid(rig, q, g, 'spine_03', 'staff')]
    elif what == 'crosier':
        hold(f, 'r', (-.16, -.38, 1.28), elbow=(-.36, -.02, 1.08)); hold(f, 'l', (.02, -.27, 1.20), elbow=(.34, .05, 1.05), grip=15); V, F = crook(); a = np.array([-.16, -.42, .14]); b = np.array([-.16, -.44, 1.62]); q, g = rod(a, b, .014); sk_ += [rigid(rig, V + b, F, 'spine_03', 'crosier'), rigid(rig, q, g, 'spine_03', 'staff'), mitre_on(rig)]
    else: hold(f, 'r', (-.03, -.30, 1.30), elbow=(-.34, .02, 1.08), grip=5); hold(f, 'l', (.03, -.30, 1.30), elbow=(.34, .02, 1.08), grip=5); sk_ += [mitre_on(rig)]
    f['skins'] = sk_; f['cloth'] = [(X, v['lowerSkirt'].F), (C, c.F)]; return f
_pts = points; _fcs = faces
def points(fig, i):
    i = min(i, fig['n'] - 1); return np.concatenate([_pts(fig, i)] + [x[i].astype(float) for x, _ in fig.get('cloth', [])])
def faces(fig):
    F = _fcs(fig); n = sum(len(s.V) for s in fig['skins'])
    for x, f in fig.get('cloth', []): F += [tuple(int(q) + n for q in t) for t in f]; n += x.shape[1]
    return F
