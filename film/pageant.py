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

def ik2(H, W, D, rig, a, b, c, tgt, pole=None, w=None, soft=0.):
    """bend the limb a-b-c so that its end c reaches tgt (per frame); the joint b stays in its plane, or is drawn towards pole"""
    A = H[a]; l1 = np.linalg.norm(rig.H0[a] - rig.H0[b]); l2 = np.linalg.norm(rig.H0[b] - rig.H0[c]); tgt = np.broadcast_to(tgt, A.shape)
    if w is not None: tgt = H[c] + (tgt - H[c]) * w[:, None]
    d = tgt - A; L = np.clip(np.linalg.norm(d, axis=1), abs(l1 - l2) * 1.02, (l1 + l2) * .9995); m = (l1 + l2) * .9995; q = m * (1 - soft); L = np.where(L > q, q + (m - q) * (1 - np.exp(-(L - q) / (m - q))), L) if soft else L; u = unit(d); B = H[b] if pole is None else np.broadcast_to(pole, A.shape); p = B - A; p = unit(p - (p * u).sum(1, keepdims=True) * u)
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
    for s in 'lr': ik2(H, W, D, rig, f'thigh_{s}', f'calf_{s}', f'foot_{s}', tg[s], pole=H[f'calf_{s}'] + mul(W[f'thigh_{s}'], np.array([0, -.35, 0])), soft=.022)          # a knee only ever bends forwards, however straight the leg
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
def french():
    """the uniform turned French: the shako wider at the top and taller, its plume longer (1812 pattern)"""
    if 'fr' not in _C:
        rig, sk = infantry(); sk = dict(sk); h = sk['Shako']; V = h.V.copy(); u = np.clip((V[:, 2] - 1.775) / .17, 0, 1.4); pl = (V[:, 1] < -.088) & (V[:, 2] > 1.925); c = np.array([-.010, .018]); V[:, :2] = c + (V[:, :2] - c) * (1 + .20 * np.minimum(u, 1))[:, None]; V[:, 2] += .030 * np.minimum(u, 1); V[pl, 2] += (h.V[pl, 2] - 1.925) * 1.9; sk['Shako'] = Skin(V, h.F, h.b, h.ix, h.w, rig, 'Shako'); _C['fr'] = rig, sk
    return _C['fr']
def bayonet(g, butt, d):
    """the spike of 'Lebel rifle with Rosalie' (CC BY) on the muzzle"""
    if 'bay' not in _C:
        R, _, _ = glb('f187160e'); V, F, *_ = next(x for q, x in R.items() if 'L_Lib' in q); V, F = weld(V, F, .0003); m = V[:, 1] > -.20; mp = np.cumsum(m) - 1; F = [tuple(int(mp[i]) for i in f) for f in F if all(m[i] for i in f)]; V = V[m] - [0, -.20, V[m][V[m][:, 1] > .3][:, 2].mean()]; _C['bay'] = V * .70, F
    V, F = _C['bay']; t = (g - butt) @ d; e = g[t > t.max() - .02].mean(0); M = swing((0, 1, 0), d); return V @ M.T + e - d * .03, F
GUN = None
def musket_place(sk, butt, top):
    """the musket laid along butt -> top, its lock outwards"""
    V = sk.V; c = V.mean(0); U, S, Vt = np.linalg.svd(V - c, full_matrices=False); a = Vt[0]; t = (V - c) @ a; lo, hi = t.min(), t.max(); e = .12 * (hi - lo); wl, wh = np.ptp((V - c)[t < lo + e] @ Vt[1]), np.ptp((V - c)[t > hi - e] @ Vt[1])
    if wl < wh: a = -a; t = -t; lo, hi = -hi, -lo                            # the butt is the broad end
    b = Vt[1] if np.linalg.det(np.stack([a, Vt[1], np.cross(a, Vt[1])])) > 0 else -Vt[1]; d = unit(np.asarray(top, float) - butt); dn = np.array([0., -1, 0]); dn = unit(dn - (dn @ d) * d); A = np.stack([a, b, np.cross(a, b)], 1); B = np.stack([d, dn, np.cross(d, dn)], 1); return (V - c - a * lo) @ (B @ A.T).T + butt
MARCH = [('105_19', 531, 801, 1.267), ('111_13', 391, 613, 1.20)]
def soldier(k=0, mir=False, stride=1.20, tilt=25., seed=0, secs=3.2, speed=1.24):
    """one man of the file, in step: at t = 0 every left heel is .64 of a stride from landing"""
    rig, sk = french(); nm, a, b, st = MARCH[k]; tk = Take(nm, a, b, rate=st / stride); D, pel = retarget(rig, tk); pel[:, 1] *= speed / (-(pel[-1, 1] - pel[0, 1]) / (len(pel) - 1) * 24)          # the file keeps its distances
    if mir: D, pel = mirror(D, pel, rig)
    info = plant(rig, D, pel, tk); H, W = rig.solve(D, pel); r = np.random.default_rng(seed)
    f0 = int(round((info['l'][-1][0] + .64 * stride * 24) % (stride * 24)))                          # all at the same moment of the step
    sl = slice(f0, f0 + int(secs * 24)); D = {q: v[sl] for q, v in D.items()}; pel = pel[sl]; pel = pel - pel[0] * [1, 1, 0]; H, W = rig.solve(D, pel)
    # the musket on the left shoulder, butt in the left hand
    th = math.radians(tilt + r.normal(0, 1.6)); butt = np.array([.205, -.315, 1.02]) + r.normal(0, .008, 3); g = musket_place(sk['Musket'], butt, butt + [-math.sin(.06), math.sin(th), math.cos(th)]); gun = rigid(rig, g, sk['Musket'].F, 'spine_03', 'Musket'); blade = rigid(rig, *bayonet(g, butt, unit(np.array([-math.sin(.06), math.sin(th), math.cos(th)]))), 'spine_03', 'Bayonet')
    hand = H['spine_03'] + mul(W['spine_03'], butt + [.02, .075, .0] - rig.H0['spine_03']); el = H['spine_03'] + mul(W['spine_03'], np.array([.34, .22, 1.10]) - rig.H0['spine_03']); ik2(H, W, D, rig, 'upperarm_l', 'lowerarm_l', 'hand_l', hand, el); H, W = rig.solve(D, pel); D['hand_l'] = W['lowerarm_l']; H, W = rig.solve(D, pel); curl(rig, W, D, 'l', 42); curl(rig, W, D, 'r', 30); H, W = rig.solve(D, pel)
    return dict(rig=rig, H=H, W=W, D=D, pel=pel, skins=[s for q, s in sk.items() if q != 'Musket'] + [gun, blade], info=info, n=len(pel))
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
def drape(name, fig, cloth, pin, bodies, pre=30, mass=.35, bend=.6, stiff=18., quality=8, gap=.006, air=1., shrink=0., wind=None, lead=True):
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
    if wind: e_ = bpy.data.objects.new('wind', None); S.collection.objects.link(e_); new.append(e_); e_.rotation_euler = (-math.pi / 2, 0, 0); e_.select_set(True); bpy.context.view_layer.objects.active = e_; bpy.ops.object.forcefield_toggle(); e_.field.type = 'WIND'; e_.field.strength = wind; e_.field.noise = wind * .5; e_.field.flow = 1.; e_.field.seed = 3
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
            if k == 'lowerSkirt': z = v[:, 2]; u = np.clip((1.0 - z) / 1.0, 0, 1); v = v.copy(); v[:, 2] = 1.0 - (1.0 - z) * np.where(z < 1, (1.0 - .125) / (1.0 - z.min()), 1); back = np.maximum(v[:, 1] - .20, 0); v[:, 1] -= back * .62; v, F = subdiv(v, F)          # taken up to the ankle, and without its train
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
        q = np.load(OUT + 'cope_raw.npz'); V = q['V'] @ axis((0, 0, 1), math.pi / 2).T; V = V * 1.10; V[:, 2] += .035; top = 1.575; c = V[(V[:, 2] > 1.2) & (V[:, 2] < 1.45)].mean(0) * [1, 1, 0]; V = V - c + [0, -.030, 0]; t = BVHTree.FromPolygons(V.tolist(), [tuple(f) for f in q['F']]); nth, nz = 150, 72; th = np.linspace(-math.pi + .10, math.pi - .10, nth) - math.pi / 2 + math.pi; zz = np.linspace(.13, top, nz); g = np.full((nz, nth), np.nan)
        for i, z in enumerate(zz):
            for j, a in enumerate(th):
                d = np.array([math.cos(a), math.sin(a), 0]); h = t.ray_cast((d * 2 + [0, -.030, z]).tolist(), (-d).tolist())[0]
                if h is not None: g[i, j] = math.hypot(h[0], h[1] + .030)
        for i in range(nz):                                                       # where the scan has a hole, its neighbours say where the cloth is
            ok = ~np.isnan(g[i]); g[i] = np.interp(np.arange(nth), np.where(ok)[0], g[i][ok]) if ok.sum() > 20 else g[i - 1]
        import cv2
        g = cv2.medianBlur(g.astype(np.float32), 3); nk = np.clip((zz - 1.50) / (top - 1.50), 0, 1)[:, None]; g = g * (1 - nk) + np.minimum(g, .088) * nk; P = np.stack([np.cos(th)[None] * g, np.sin(th)[None] * g - .030, np.repeat(zz[:, None], nth, 1)], -1).reshape(-1, 3).astype(float); F = [(i * nth + j, i * nth + j + 1, (i + 1) * nth + j + 1, (i + 1) * nth + j) for i in range(nz - 1) for j in range(nth - 1)]; rig, sk = tpose(); z = P[:, 2]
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
    rig, H, W, D = (fig[k] for k in ('rig', 'H', 'W', 'D')); x = 1 if s == 'l' else -1; t = H[bone] + mul(W[bone], np.asarray(at, float) - rig.H0[bone]); e = np.array([.34 * x, .10, 1.12]) if elbow is None else np.asarray(elbow, float); e = H[bone] + mul(W[bone], e - rig.H0[bone]); ik2(H, W, D, rig, f'upperarm_{s}', f'lowerarm_{s}', f'hand_{s}', t, e); H, W = rig.solve(D, fig['pel']); D[f'hand_{s}'] = W[f'lowerarm_{s}'].copy(); H, W = rig.solve(D, fig['pel']); curl(rig, W, D, s, grip); fig['H'], fig['W'] = rig.solve(D, fig['pel'])
def still(D, k=.35):
    """the arms of somebody carrying something do not swing as in the recording"""
    return D
MITRE = '576134aa'; CROSIER = '3743a288'; CROSS = 'c394785c'; SEDIA = '3ed4c455'
def mitre(rig):
    V, F = museum(MITRE, .33, up=(0, 0, 1)); V = V.copy(); return V, F
def calm(X, pel, s=.8):
    """takes the single-frame twitches out of simulated cloth, in the space of the one who wears it"""
    from scipy.ndimage import gaussian_filter1d
    n = min(len(X), len(pel)); o = pel[:n, None].astype(np.float32); return gaussian_filter1d(X[:n] - o, s, axis=0, mode='nearest') + o
def saved(name, make):
    p = OUT + name + '.npz'
    if not os.path.exists(p): np.savez(p, X=make().astype(np.float32))
    return np.load(p)['X']

def crook(h=.80):
    """the head of the scanned crosier; the two lengths of staff lying beside it in the scan are left out"""
    q = np.load(OUT + 'cros_w.npz'); m = q['lab'] == 0; k = m[q['F'][:, 0]]; mp = np.cumsum(m) - 1; V = q['V'][m] * [1, -1, -1]; F = mp[q['F'][k]]; t = V[V[:, 2] < V[:, 2].min() + .15 * np.ptp(V[:, 2])]; V = V - [(t[:, 0].min() + t[:, 0].max()) / 2, (t[:, 1].min() + t[:, 1].max()) / 2, V[:, 2].min()]; return V * h / np.ptp(V[:, 2]), [tuple(f) for f in F.tolist()]
def throne(): return museum(SEDIA, 1.72, up=(0, -1, 0), front=(0, 0, -1), n=26000)
def mitre_on(rig):
    V, F = museum(MITRE, .32, front=(0, 1, 0), n=9000); V = V.copy(); a = V[V[:, 2] > .05]; V -= [0, (a[:, 1].min() + a[:, 1].max()) / 2, 0]; d = np.maximum(V[:, 1] - .10, 0); V[:, 2] -= d * .97; V[:, 1] -= d * .9           # its two ribbons hang down the neck
    h = vestments()['Head'].V; t = h[h[:, 2] > h[:, 2].max() - .10]; c = (t.min(0) + t.max(0)) / 2; a = V[(V[:, 2] > 0) & (V[:, 2] < .06) & (abs(V[:, 1]) < .12)]; s = (np.ptp(t[:, 0]) + .022) / np.ptp(a[:, 0]) * 1.0; V = V * [s, max(s, 1.), 1.]; return rigid(rig, V @ axis((1, 0, 0), -.10).T + [0, c[1], h[:, 2].max() - .085], F, 'head', 'mitre')
WALK = {'a': ('07_05', 12, 250, .92), 'b': ('07_04', 6, 220, .88), 'c': ('08_11', 8, 182, .80)}
SPEED0 = .92                                                                      # the pace of a procession, metres a second
def tube(a, b, ra, rb, n=14, m=7, cap=True):
    a, b = np.asarray(a, float), np.asarray(b, float); M = swing((0, 0, 1), b - a); L = np.linalg.norm(b - a); q = np.linspace(0, 2 * math.pi, n, endpoint=False); R = [(-ra * .7, ra * .7)] + [(L * t, ra + (rb - ra) * t) for t in np.linspace(0, 1, m)] + [(L + rb * .7, rb * .7)]; V = np.concatenate([np.stack([r * np.cos(q), r * np.sin(q), np.full(n, z)], 1) for z, r in R]) @ M.T + a; k = len(R)
    return V, [(i * n + j, i * n + (j + 1) % n, (i + 1) * n + (j + 1) % n, (i + 1) * n + j) for i in range(k - 1) for j in range(n)] + [tuple(range(n))[::-1], tuple(range((k - 1) * n, k * n))]
def limbs(rig, arms=False):
    """what the cloth feels: smooth legs, shoes without edges for it to catch on, the body (never seen)"""
    H = rig.H0; o = []
    for s in 'lr':
        o += [rigid(rig, *tube(H[f'thigh_{s}'], H[f'calf_{s}'], .098, .068), f'thigh_{s}'), rigid(rig, *tube(H[f'calf_{s}'], H[f'foot_{s}'] + [0, .01, .0], .068, .058), f'calf_{s}')]
        o += [rigid(rig, *tube(H[f'foot_{s}'] + [0, .045, -.085], H[f'ball_{s}'] + [0, -.075, .022], .058, .050, m=5), f'foot_{s}')]
    return o + [rigid(rig, *tube(H['pelvis'] + [0, -.01, -.02], H['spine_02'] + [0, -.015, 0], .150, .140, n=20), 'pelvis'), rigid(rig, *tube(H['spine_02'] + [0, -.015, 0], H['spine_03'] + [0, -.01, .10], .140, .135, n=20), 'spine_02')]
def dressed(f, w, cw=True):
    rig, sk = tpose(); v = vestments(); c = cope(); legs = limbs(rig)
    X = saved(f'skirt_{w}', lambda: drape('s' + w, f, v['lowerSkirt'], np.clip((v['lowerSkirt'].V[:, 2] - 1.02) / .10, 0, 1), legs, bend=1.2))
    C = saved(f'cope_{w}', lambda: drape('c' + w, f, c, np.clip((c.V[:, 2] - 1.36) / .10, 0, 1), legs, mass=.5, bend=3., stiff=22., gap=.012))
    f['skins'] = [v['Head'], sk['Hands'], sk['Shoes'], sk['Trousers'], sk['Jacket'], v['Uppershirt']]; f['cloth'] = [(calm(X, f['pel']), v['lowerSkirt'].F), (calm(C, f['pel']), c.F)]; return f
def turn_head(f, deg):
    """looks aside, the neck sharing the turn"""
    D = f['D']; D['neck_01'] = D['neck_01'] @ axis((0, 0, 1), math.radians(deg * .4)); D['head'] = D['head'] @ axis((0, 0, 1), math.radians(deg)); f['H'], f['W'] = f['rig'].solve(D, f['pel'])
def clergy(w, what):
    """one of those who walk before the pope, in the cope: 'cross', 'crosier' or 'hands'"""
    f = dressed(walker(*WALK[w], speed=SPEED0), w); rig, sk = tpose(); sk_ = f['skins']
    if what == 'cross':
        hold(f, 'r', (-.03, -.36, 1.34), elbow=(-.34, -.02, 1.10)); hold(f, 'l', (.03, -.33, 1.10), elbow=(.34, .02, 1.02)); V, F = museum(CROSS, .56); a = np.array([0, -.40, .55]); b = np.array([0, -.44, 2.25]); M = swing((0, 0, 1), b - a) @ axis((0, 0, 1), math.radians(58)); q, g = rod(a, b, .016); sk_ += [rigid(rig, V @ M.T + b, F, 'spine_03', 'cross'), rigid(rig, q, g, 'spine_03', 'staff')]
    elif what == 'crosier':
        turn_head(f, 38); hold(f, 'r', (-.16, -.38, 1.28), elbow=(-.36, -.02, 1.08)); hold(f, 'l', (.02, -.27, 1.20), elbow=(.34, .05, 1.05), grip=15); V, F = crook(); a = np.array([-.16, -.42, .14]); b = np.array([-.16, -.44, 1.34]); q, g = rod(a, b, .014); sk_ += [rigid(rig, V + b, F, 'spine_03', 'crosier'), rigid(rig, q, g, 'spine_03', 'staff'), mitre_on(rig)]
    else: hold(f, 'r', (-.03, -.30, 1.30), elbow=(-.34, .02, 1.08), grip=5); hold(f, 'l', (.03, -.30, 1.30), elbow=(.34, .02, 1.08), grip=5); sk_ += [mitre_on(rig)]
    return f
POLE = (.47, .70); N0 = 97                                                          # the carrying poles: how far apart, and at what height of the chair they pass through it
def bearer(w, mir, side, seed=0):
    """one of the men under the poles (the uniform without its arms); the pole lies on the shoulder nearer the chair"""
    f = walker(*WALK[w], speed=SPEED0); rig, sk = tpose()
    if mir: f['D'], f['pel'] = mirror(f['D'], f['pel'], rig); f['info'] = plant(rig, f['D'], f['pel'], Take(*WALK[w])); f['H'], f['W'] = rig.solve(f['D'], f['pel'])
    s = 'l' if side > 0 else 'r'; x = 1 if s == 'l' else -1; hold(f, s, (.20 * x, -.27, 1.52), elbow=(.40 * x, -.22, 1.22), grip=62); f['skins'] = [sk[k] for k in ('Head_1', 'Jacket', 'Hands', 'Trousers', 'Shoes', 'Buttons')]; return f
def pope(bob):
    """Pius VII's own chair; on it a man in the cope and the mitre, blessing.  bob: how the bearers' steps move it"""
    rig, sk = tpose(); n = len(bob); E = np.repeat(np.eye(3)[None], n, 0); D = {b: E.copy() for b in rig.order if b in SRC}; tt = np.arange(n) / 24
    for s, x in (('l', 1), ('r', -1)):
        D[f'thigh_{s}'] = E @ swing(rig.H0[f'calf_{s}'] - rig.H0[f'thigh_{s}'], (.20 * x, -1, -.10)); D[f'calf_{s}'] = E @ swing(rig.H0[f'foot_{s}'] - rig.H0[f'calf_{s}'], (.02 * x, -.06, -1))
        for b in ('upperarm', 'lowerarm', 'hand'): D[f'{b}_{s}'] = E @ swing((x, 0, 0), (.55 * x, -.3, -1))
    sway = np.stack([axis((1, 0, 0), .05 + .012 * math.sin(2 * math.pi * t / 1.45)) @ axis((0, 1, 0), .015 * math.sin(2 * math.pi * t / 2.9 + .6)) for t in tt])
    for b, k in (('spine_01', 1), ('spine_02', 1), ('spine_03', 1), ('neck_01', 1), ('head', 1), ('clavicle_l', 1), ('clavicle_r', 1)): D[b] = sway.copy()
    V, F = throne(); pel = np.array([0, .27, .955]) + bob; f = dict(rig=rig, D=D, pel=pel, n=n, info={}); f['H'], f['W'] = rig.solve(D, pel); f = dressed(f, 'pope'); turn_head(f, 52)
    # the blessing: the hand rises a little and goes from one side to the other
    lift = np.stack([-.25 + .06 * np.sin(2 * np.pi * tt / 2.6), -.44 + .03 * np.sin(2 * np.pi * tt / 2.6 + 1.), 1.50 + .07 * np.sin(2 * np.pi * tt / 1.5 + .5)], 1); ik2(f['H'], f['W'], D, rig, 'upperarm_r', 'lowerarm_r', 'hand_r', lift + (pel - rig.H0['pelvis']), pole=pel - rig.H0['pelvis'] + np.array([-.50, -.05, 1.05])); f['H'], f['W'] = rig.solve(D, pel); fa = f['H']['hand_r'] - f['H']['lowerarm_r']; D['hand_r'] = swing(fa, unit(np.stack([np.zeros(n), np.full(n, -.28), 1. + .0 * tt], 1))) @ f['W']['lowerarm_r']; f['H'], f['W'] = rig.solve(D, pel); curl(rig, f['W'], D, 'r', 8); hold(f, 'l', (.27, -.24, 1.13), elbow=(.42, .10, 1.10), grip=35)
    f['skins'] += [mitre_on(rig)]; ch = [(V, F)] + [rod((POLE[0] * x, -2.35, POLE[1]), (POLE[0] * x, 2.35, POLE[1]), .032) for x in (-1, 1)]; f['chair'] = ch; f['bob'] = bob; return f
_pts = points; _fcs = faces
def points(fig, i):
    i = min(i, fig['n'] - 1); return np.concatenate(([_pts(fig, i)] if fig['skins'] else []) + [x[i].astype(float) for x, _ in fig.get('cloth', [])] + [v + fig['bob'][i] for v, _ in fig.get('chair', [])] + ([rod(fig['cane'][0][i], fig['cane'][1][i], .013)[0]] if 'cane' in fig else []))
def faces(fig):
    F = _fcs(fig); n = sum(len(s.V) for s in fig['skins'])
    for x, f in fig.get('cloth', []): F += [tuple(int(q) + n for q in t) for t in f]; n += x.shape[1]
    for v, f in fig.get('chair', []): F += [tuple(int(q) + n for q in t) for t in f]; n += len(v)
    if 'cane' in fig: F += [tuple(int(q) + n for q in t) for t in rod((0, 0, 0), (0, 0, 1), 1)[1]]
    return F

# ---- the plague doctor
def radial(V, F, z0, z1, nz=56, nth=120, cen=(0., 0.), gap=.05, jump=.06, closed=False):
    """a garment's outer surface on an even weave, open along the front (-y)"""
    from mathutils.bvhtree import BVHTree
    import cv2
    t = BVHTree.FromPolygons(np.asarray(V).tolist(), [tuple(map(int, f)) for f in F]); th = np.linspace(gap, 2 * math.pi - gap, nth) - math.pi / 2; zz = np.linspace(z0, z1, nz); g = np.full((nz, nth), np.nan); c = np.array([*cen, 0.])
    for i, z in enumerate(zz):
        for j, a in enumerate(th):
            d = np.array([math.cos(a), math.sin(a), 0]); h = t.ray_cast((c + d * 2 + [0, 0, z]).tolist(), (-d).tolist())[0]
            if h is not None: r = math.hypot(h[0] - c[0], h[1] - c[1]); g[i, j] = r if math.cos(math.atan2(h[1] - c[1], h[0] - c[0]) - a) > 0 else np.nan
    good = (~np.isnan(g)).sum(1) > nth // 2; print('rows', good.sum(), 'of', nz); g[~good] = np.nan; last = np.where(good)[0].max(); g[last + 1:] = g[last]
    for i in range(nz - 1, -1, -1):
        if i < nz - 1: g[i, g[i] < g[i + 1] - jump] = np.nan                       # looks through the opening: not the cloth
        ok = ~np.isnan(g[i]); g[i] = np.interp(np.arange(nth), np.where(ok)[0], g[i][ok]) if ok.sum() > nth // 4 else g[i + 1]
    g = cv2.GaussianBlur(cv2.medianBlur(g.astype(np.float32), 5), (3, 3), 0); P = np.stack([c[0] + np.cos(th)[None] * g, c[1] + np.sin(th)[None] * g, np.repeat(zz[:, None], nth, 1)], -1).reshape(-1, 3).astype(float); return P, [(i * nth + j, i * nth + (j + 1) % nth, (i + 1) * nth + (j + 1) % nth, (i + 1) * nth + j) for i in range(nz - 1) for j in range(nth - 1 + closed)]
def pieces(key, ids):
    q = np.load(OUT + key + '_w.npz'); m = np.isin(q['lab'], ids); k = m[q['F'][:, 0]]; u = np.unique(q['F'][k]); mp = -np.ones(len(m), int); mp[u] = np.arange(len(u)); return q['V'][u], mp[q['F'][k]]
def doctor_clothes():
    """hat, mask, hood and shoulder cape of Avmifi's 'plague doctor clothing', long coat of Graham's 'Plague Surgeon' (both CC BY)"""
    if 'doc' not in _C:
        rig, sk = infantry(); o = {}
        V, F = pieces('44be4f67', [5]); V = V * 1.83; V[:, 2] = 1.16 - (1.16 - V[:, 2]) * 1.30; w = V[V[:, 2] > 1.10]; c = (w.min(0) + w.max(0)) / 2; V -= [c[0], c[1] - rig.H0['pelvis'][1], 0]; P, G_ = radial(V, F, V[:, 2].min() + .01, 1.155, cen=(0, rig.H0['pelvis'][1]), closed=True); # buttoned to the hem
        z = P[:, 2]
        o['coat'] = Skin(P, G_, ['pelvis', 'spine_01'], np.tile([0, 1], (len(P), 1)), np.stack([1 - np.clip((z - 1.05) / .1, 0, 1), np.clip((z - 1.05) / .1, 0, 1) + 1e-6], 1), rig, 'coat')
        q = np.load(OUT + 'cd2387cf_w.npz'); lab = q['lab']; V, F = pieces('cd2387cf', [i for i in range(lab.max() + 1) if i not in (1, 2, 40) and q['V'][lab == i][:, 2].min() > .30]); k = 1.32; head = rig.H0['head']; V = V * k; V += [0, head[1] + .005, 1.665 - .645 * k]
        z = V[:, 2]; top = np.clip((z - 1.46) / .05, 0, 1); col = (abs(V[:, 0]) < .16) & (z > 1.44); h = np.where(col, top, 0.); V[:, 0] *= np.where(z < 1.50, .88, 1.); o['hood'] = Skin(V, [tuple(f) for f in F.tolist()], ['head', 'neck_01', 'spine_03'], np.tile([0, 1, 2], (len(V), 1)), np.stack([h * np.clip((z - 1.52) / .04, 0, 1), h * (1 - np.clip((z - 1.52) / .04, 0, 1)), 1 - h], 1) + 1e-7, rig, 'hood'); _C['doc'] = o
    return _C['doc']
def doctor(take=('07_04', 6, 220, .86), speed=.80, stoop=.16):
    rig, sk = infantry(); tk = Take(*take[:3], rate=take[3]); D, pel = retarget(rig, tk, stoop); pel[:, 1] *= speed / (-(pel[-1, 1] - pel[0, 1]) / (len(pel) - 1) * 24); info = plant(rig, D, pel, tk); H, W = rig.solve(D, pel); f = dict(rig=rig, H=H, W=W, D=D, pel=pel, n=len(pel), info=info); n = f['n']; c = doctor_clothes()
    X = saved('coat_doc', lambda: drape('doc', f, c['coat'], np.clip((c['coat'].V[:, 2] - 1.04) / .09, 0, 1), limbs(rig), mass=.9, bend=3., stiff=26., air=2.5))
    # the cane goes down with the left foot, stands while he passes it, and swings forward again
    hit = [a for a, b in info['l'] if a > 1] or [0]; per = np.mean(np.diff(hit)) if len(hit) > 1 else 36.; hit = [hit[0] - per * k for k in (3, 2, 1)] + hit + [hit[-1] + per * k for k in (1, 2, 3)]; y = lambda t: np.interp(t, np.arange(-90, n + 90), np.concatenate([pel[0, 1] + np.arange(-90, 0) * (pel[-1, 1] - pel[0, 1]) / (n - 1), pel[:, 1], pel[-1, 1] + np.arange(1, 91) * (pel[-1, 1] - pel[0, 1]) / (n - 1)])); tip = np.zeros((n, 3))
    for i in range(n):
        k = max(j for j in range(len(hit)) if hit[j] <= i); u = (i - hit[k]) / (hit[k + 1] - hit[k]); a, b = y(hit[k]) - .48, y(hit[k + 1]) - .48; s = np.clip((u - .62) / .38, 0, 1); q = s * s * (3 - 2 * s); tip[i] = (-.33, a + (b - a) * q, .13 * math.sin(math.pi * s))
    sh = H['upperarm_r']; grip = np.stack([np.full(n, -.31), pel[:, 1] - .36 + .18 * np.clip(tip[:, 1] - pel[:, 1] + .40, -.5, .3), np.full(n, 1.02)], 1); grip = np.stack([smooth1(grip[:, j], 1.5) for j in range(3)], 1); L = 1.02; grip = tip + unit(grip - tip) * L
    ik2(H, W, D, rig, 'upperarm_r', 'lowerarm_r', 'hand_r', grip + [0, .05, .03], pole=pel + [-.50, .25, .12]); H, W = rig.solve(D, pel); D['hand_r'] = W['lowerarm_r'].copy(); H, W = rig.solve(D, pel); curl(rig, W, D, 'r', 70); f['H'], f['W'] = rig.solve(D, pel); hold(f, 'l', (.10, -.30, 1.12), elbow=(.36, .0, 1.08), grip=40)
    f['skins'] = [c['hood'], sk['Jacket'], sk['Hands'], sk['Trousers'], sk['Shoes']]; f['cloth'] = [(calm(X, pel), c['coat'].F)]; f['cane'] = (tip, grip + unit(grip - tip) * .06); return f

# ---- two-wheelers and the people on them
def joined(key, skip=()):
    R, _, _ = glb(key); V = []; F = []; n = 0
    for q, (v, f, *_) in R.items():
        if any(x in q for x in skip) or not len(f): continue
        V.append(v); F += [tuple(int(a) + n for a in t) for t in f]; n += len(v)
    return np.concatenate(V), F
VESPA = {0: ('91b031e0', 1), 1: ('eada9dfb', 1), 2: ('7ca014ea', 0)}                # SM Vintage Scooter (SANYABEAST), Vespa SS180 (graphix), Vespa 150 (Alex_Z): all CC BY
def vespa(i, L=1.76):
    key, back = VESPA[i]; V, F = joined(key); lo, hi = V.min(0), V.max(0); V = (V - [(lo[0] + hi[0]) / 2, (lo[1] + hi[1]) / 2, lo[2]]) * L / (hi[1] - lo[1])
    if back: V[:, :2] *= -1
    return V, F
SEG = [('pelvis', 'spine_02'), ('spine_02', 'spine_03'), ('spine_03', 'neck_01'), ('neck_01', 'head'), ('head', None)] + [(f'{a}_{s}', f'{b}_{s}' if b else None) for s in 'lr' for a, b in (('thigh', 'calf'), ('calf', 'foot'), ('foot', 'ball'), ('upperarm', 'lowerarm'), ('lowerarm', 'hand'), ('hand', None))]
def segw(V, rig, sig=.045, only=None):
    """weights from how near each bone is, for figures that come without a skeleton"""
    S = [x for x in SEG if not only or any(x[0].startswith(o) for o in only)]; d = []
    for a, b in S:
        A = rig.H0[a]; B = rig.H0[b] if b else (A + [0, 0, .2] if a == 'head' else A + unit(A - rig.H0[a.replace('hand', 'lowerarm')]) * .18); t = np.clip((V - A) @ (B - A) / ((B - A) @ (B - A)), 0, 1); d.append(np.linalg.norm(V - A - t[:, None] * (B - A), axis=1))
    d = np.stack(d, 1); d = d - d.min(1, keepdims=True); w = np.exp(-(d / sig) ** 2); ix = np.argsort(-w, 1)[:, :4]; return [a for a, _ in S], ix, np.take_along_axis(w, ix, 1)
def sit(rig, n, hip, lean, feet, hands, kn=.16, el=(.42, 1.02)):
    """seated on a scooter; feet and hands find their places.  Everything in the scooter's own space"""
    E = np.repeat(np.eye(3)[None], n, 0); D = {b: E.copy() for b in rig.order if b in SRC}; pel = np.repeat(np.asarray(hip, float)[None], n, 0)
    for b, f in (('pelvis', .3), ('spine_01', .5), ('spine_02', .8), ('spine_03', 1.), ('neck_01', .5), ('head', .1)): D[b] = E @ axis((1, 0, 0), lean * f)
    for s in 'lr': D[f'clavicle_{s}'] = D['spine_03'].copy()
    H, W = rig.solve(D, pel)
    for s, x in (('l', 1), ('r', -1)):
        ft = np.array(feet, float) * [x, 1, 1]; ik2(H, W, D, rig, f'thigh_{s}', f'calf_{s}', f'foot_{s}', ft, pole=np.array([kn * x, ft[1] - .15, hip[2] + .35])); D[f'foot_{s}'] = E.copy(); D[f'ball_{s}'] = E.copy()
        hd = np.array(hands, float) * [x, 1, 1]; ik2(H, W, D, rig, f'upperarm_{s}', f'lowerarm_{s}', f'hand_{s}', hd, pole=np.array([el[0] * x, (hip[1] + hd[1]) / 2 + .1, el[1]]))
    H, W = rig.solve(D, pel)
    for s in 'lr': D[f'hand_{s}'] = W[f'lowerarm_{s}'] @ np.eye(3)
    H, W = rig.solve(D, pel); return dict(rig=rig, H=H, W=W, D=D, pel=pel, n=n, info={})
def suit_rig():
    """'Men's Two Piece Suit' (Dineshthennarasan, CC BY) on the same bones as the others, with one of the 'Gangster hats' """
    if 'suit' not in _C:
        rig, sk = infantry(); V, F = joined('8cafbab7'); V = V.copy(); k = 1.585 / V[:, 2].max(); V *= k; t = V[(V[:, 2] > 1.05) & (abs(V[:, 0]) < .12)]; V[:, 1] += rig.H0['spine_02'][1] - (t[:, 1].min() + t[:, 1].max()) / 2; arm = V[(abs(V[:, 0]) > .20) & (V[:, 2] < 1.1)]; D = {}; print('suit', V.min(0).round(3), V.max(0).round(3), 'cuff', arm[:, 2].min().round(3))
        for s, x in (('l', 1.), ('r', -1.)):
            a = V[(V[:, 0] * x > .19) & (V[:, 2] < 1.0)].mean(0); sh = rig.H0[f'upperarm_{s}']; u = a - sh
            for b in ('upperarm', 'lowerarm', 'hand'): D[f'{b}_{s}'] = swing(rig.H0[f'hand_{s}'] - sh, u)
            a = V[(V[:, 0] * x > .02) & (V[:, 2] < .14)]; a = (a.min(0) + a.max(0)) / 2; a[2] = rig.H0[f'foot_{s}'][2]; u = a - rig.H0[f'thigh_{s}']
            for b in ('thigh', 'calf'): D[f'{b}_{s}'] = swing(rig.H0[f'foot_{s}'] - rig.H0[f'thigh_{s}'], u)
            D[f'foot_{s}'] = np.eye(3)
        r2, W = rig.posed(D); H2 = {b: r2.H0[b][None] for b in r2.order}; W2 = {b: W[b][None] for b in W}; P = {q: Skin(s.at(H2, W2, 0), s.F, s.b, s.ix, s.w, r2, q) for q, s in sk.items()}; body = [P['Jacket'], P['Trousers']]; ix, w = borrow(V, Skin(np.concatenate([b.V for b in body]), [], body[0].b, np.concatenate([b.ix for b in body]), np.concatenate([b.w for b in body]), r2), 12)
        # sleeves and coat hang close together: told apart by where they are sewn, below the armpit
        from scipy.sparse import coo_matrix; from scipy.sparse.csgraph import connected_components as cc
        V, F = weld(V, F, .0004); arm_z = 1.30; lowv = V[:, 2] < arm_z; T = np.array([(a, b) for f in F for a, b in zip(f, f[1:] + f[:1]) if lowv[a] and lowv[b]]); _, lab = cc(coo_matrix((np.ones(len(T)), (T[:, 0], T[:, 1])), shape=(len(V),) * 2), directed=False); ix, w = borrow(V, Skin(np.concatenate([b.V for b in body]), [], body[0].b, np.concatenate([b.ix for b in body]), np.concatenate([b.w for b in body]), r2), 12); bn = body[0].b; M = np.zeros((len(V), len(bn))); np.add.at(M, (np.repeat(np.arange(len(V)), ix.shape[1]), ix.ravel()), w.ravel()); sl = 0
        for c in np.unique(lab[lowv]):
            m = (lab == c) & lowv; x = V[m][:, 0]; side = 'l' if x.min() > .10 and V[m][:, 2].min() > .6 else 'r' if x.max() < -.10 and V[m][:, 2].min() > .6 else None; sl += (side is not None) * m.sum(); bs, jx, jw = segw(V[m], r2, .035, (f'upperarm_{side}', f'lowerarm_{side}') if side else ('pelvis', 'spine', 'thigh', 'calf')); Q = np.zeros((m.sum(), len(bn))); [np.add.at(Q, (np.arange(len(Q)), np.array([bn.index(b) for b in bs])[jx[:, k]]), jw[:, k]) for k in range(jx.shape[1])]; Q /= Q.sum(1, keepdims=True); t = np.clip((arm_z - V[m][:, 2]) / .08, 0, 1)[:, None]; M[m] = M[m] / M[m].sum(1, keepdims=True) * (1 - t) + Q * t
        print('sleeve points', sl, 'of', len(V)); ix = np.argsort(-M, 1)[:, :6]; w = np.take_along_axis(M, ix, 1); hv, hf = joined('ef901c30', skip=('Object_10', 'Object_12', 'Object_14', 'Object_16', 'Object_18', 'Object_8')); hv = (hv - [(hv[:, 0].min() + hv[:, 0].max()) / 2, (hv[:, 1].min() + hv[:, 1].max()) / 2, hv[:, 2].min()]) * .0905; h = P['Head_1'].V; hc = (h[h[:, 2] > h[:, 2].max() - .12]); hv = hv @ axis((1, 0, 0), .10).T + [0, (hc[:, 1].min() + hc[:, 1].max()) / 2, h[:, 2].max() - .098]
        _C['suit'] = r2, [Skin(V, F, body[0].b, ix, w, r2, 'suit'), P['Head_1'], P['Hands'], P['Shoes'], rigid(r2, hv, hf, 'head', 'hat')]
    return _C['suit']
def woman_rig():
    """'Woman Dress 2' (CC BY) has no skeleton: joints measured from her own body"""
    if 'woman' not in _C:
        R, _, _ = glb('750b068d'); k = .9e-3; B = np.concatenate([v for q, (v, *_) in R.items() if q.startswith('body')]) * k; base, _ = infantry(); H = {b: p.copy() for b, p in base.H0.items()}
        cut = lambda m: (B[m].min(0) + B[m].max(0)) / 2
        for s, x in (('l', 1), ('r', -1)):
            X = B[:, 0] * x; H[f'upperarm_{s}'] = np.array([.150 * x, cut((X > .145) & (X < .17) & (B[:, 2] > 1.25))[1], 1.375]); H[f'lowerarm_{s}'] = cut((X > .300) & (X < .315)); H[f'hand_{s}'] = cut((X > .425) & (X < .440)); H[f'clavicle_{s}'] = np.array([.02 * x, .03, 1.38])
            for b, z in (('calf', .475), ('foot', .125)): H[f'{b}_{s}'] = cut((X > .01) & (X < .2) & (abs(B[:, 2] - z) < .012))
            H[f'thigh_{s}'] = np.array([.085 * x, .02, .865]); H[f'ball_{s}'] = np.array([H[f'foot_{s}'][0], -.055, .02])
            for b in list(H):
                if b.endswith('_' + s) and b.split('_')[0] in ('index', 'middle', 'ring', 'pinky', 'thumb'): H[b] = H[f'hand_{s}'] + (base.H0[b] - base.H0[f'hand_{s}']) * .9
        for b, z in (('pelvis', .90), ('spine_01', 1.0), ('spine_02', 1.10), ('spine_03', 1.22), ('neck_01', 1.44), ('head', 1.52)): H[b] = np.array([0, .02, z])
        print('woman', {b: H[b].round(3).tolist() for b in ('upperarm_l', 'lowerarm_l', 'hand_l', 'calf_l', 'foot_l')}); rig = Rig(H, base.par); S = []; sk = None
        for q, (v, f, *_) in R.items():
            if 'tooth' in q or 'eye' in q: continue
            v, f = weld(v * k, f, .0002)
            if 'Denim' in q: z = v[:, 2]; sk = Skin(v, f, ['pelvis', 'spine_01'], np.tile([0, 1], (len(v), 1)), np.tile([1., 0.], (len(v), 1)), rig, 'skirt'); continue
            only = ('head', 'neck', 'spine_03') if 'hair' in q else None; b, ix, w = segw(v, rig, .03, only); S.append(Skin(v, f, b, ix, w, rig, q[:12]))
        _C['woman'] = rig, S, sk
    return _C['woman']
def scooter(i, n=72):
    """0: a man in a hat with a woman behind him, 1 and 2: men alone.  The scooter faces -y and stands on the ground at the origin"""
    V, F = vespa(i); rig, S = suit_rig(); o = [(V, F)]; anim = []; seat = (.80, .82, .80)[i]; gy = (-.36, -.40, -.36)[i]
    f = sit(rig, n, (0, (.10, .12, .14)[i], seat + .115), .10 if i != 1 else .22, (.13, -.20, .27 + rig.H0['foot_l'][2]), (.27, gy + .05, (1.0, .985, .97)[i]), el=(.46, .95)); f['skins'] = S; f['cloth'] = []
    for s in 'lr': curl(f['rig'], f['W'], f['D'], s, 60)
    f['H'], f['W'] = f['rig'].solve(f['D'], f['pel']); figs = [f]
    if i == 0:
        rg, SS, sk = woman_rig(); g = sit(rg, n, (0, .425, seat + .11), .13, (.19, .17, .30 + .10), (.165, .03, 1.10), kn=.24, el=(.40, 1.05)); g['skins'] = SS
        for s, x in (('l', 1), ('r', -1)): g['D'][f'foot_{s}'] = g['D'][f'foot_{s}'] @ axis((1, 0, 0), .10)
        g['H'], g['W'] = rg.solve(g['D'], g['pel']); X = saved('skirt_ride', lambda: drape('ride', g, sk, np.clip((sk.V[:, 2] - 1.045) / .05, 0, 1), [b for b in SS if b.part.startswith('body')], pre=36, mass=.22, bend=.5, stiff=15., wind=26., air=1.5)); g['cloth'] = [(calm(X, g['pel']), sk.F)]; figs.append(g)
    return o, figs

# ---- the whole procession of shadows, one object per figure
class Shadow:
    """places a figure on the line where its shadow is to fall: x0 at the start, moving with its own steps.  way: +1 to the right, -1 to the left"""
    def __init__(s, fig, x0, way=1, lag=0, scale=1., v=None, dz=0., cloth0=0):
        s.f, s.x0, s.way, s.lag, s.k, s.v, s.dz = fig, x0, way, lag, scale, v, dz; F = faces(fig); s.tri = np.array([(t[0], t[j], t[j + 1]) for t in F for j in range(1, len(t) - 1)], np.int32); s.y0 = float(fig['pel'][lag, 1])
    def at(s, u):
        """points at u seconds: x along the wall, y depth, z above the ground"""
        q = s.lag + u * 24; i = int(np.floor(q + 1e-6)); w = q - i; n = s.f['n']; i0, i1 = min(i, n - 1), min(i + 1, n - 1); P = points(s.f, i0)
        if w > 1e-3: P = P * (1 - w) + points(s.f, i1) * w
        d = s.y0 - P[:, 1]; x = s.x0 + s.way * s.k * d + (s.way * s.v * u if s.v else 0); return np.stack([x, s.way * P[:, 0] * s.k, P[:, 2] * s.k + s.dz], 1)
def procession():
    import bpy
    B = [bearer('b', False, 1), bearer('a', True, 1), bearer('c', False, 1), bearer('b', True, 1)]; n = 82; z = np.mean([b['H']['spine_03'][:n, 2] for b in B], 0); bob = np.zeros((87, 3)); bob[:n, 2] = smooth1(z - z.mean(), 1.); bob[n:] = bob[n - 1]; p = pope(bob); c = []
    for X, F in p['cloth']: m = np.arange(87); q = np.minimum(22 + m * 64 / 86, 86); a = np.floor(q).astype(int); b = np.minimum(a + 1, 86); w = (q - a)[:, None, None]; c.append(((X[a] - bob[a][:, None]) * (1 - w) + (X[b] - bob[b][:, None]) * w + bob[:, None], F))      # by then the cloth has come to rest in the chair
    p['cloth'] = c; x = -2.85; o = [Shadow(clergy('a', 'cross'), 1.95, dz=.02), Shadow(clergy('b', 'crosier'), .50, dz=.02), Shadow(p, x, v=SPEED0, dz=1.45 - POLE[1])]; o[-1].y0 = 0.
    return o + [Shadow(b, x + d, dz=.02) for b, d in zip(B, (1.85, 1.05, -1.0, -1.8))]
def doctor_era(): return [Shadow(doctor(), -2.1, dz=.02)]
def soldiers():
    o = []
    for i in range(9): f = soldier(i % 2, mir=(i // 2) % 2 == 1, seed=i); o.append(Shadow(f, -.1 + i * 1.02, -1, dz=.018)); n = min(f['n'], 70); o[-1].y0 = float((f['pel'][:n, 1] + 1.27 * np.arange(n) / 24).mean())          # evenly spaced
    return o
def scooters():
    o = []
    for i, (x, v) in enumerate(((-3.9, 4.6), (10.2, -5.4), (-14.6, 5.2))):
        base, figs = scooter(i, 84); w = 1 if v > 0 else -1; rig = figs[0]['rig']; g = dict(rig=rig, H=figs[0]['H'], W=figs[0]['W'], pel=figs[0]['pel'], n=84, skins=[], chair=base, bob=np.zeros((84, 3)))
        for f in [g] + figs: s = Shadow(f, x, w, v=abs(v)); s.y0 = 0.; s.shake = i; o.append(s)
    return o
