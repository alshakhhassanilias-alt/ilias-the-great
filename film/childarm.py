"""A real child's arm: MakeHuman's body (CC0) at a child's age, only the left arm kept, with its own skin photograph, joints and weights.  Posed here in plain numbers, joint by joint, so a fingertip can be put exactly where it should be."""
import os, json, gzip, math, numpy as np
D_ = os.path.join(os.environ.get('SPOLIA_WORK', '/tmp/claude-0/s/085673141659/scratchpad'), 'dl/mpfb/x/data/'); SK_ = os.path.join(D_, '../../../mh2/skins/skins/')
FING = ('thumb', 'index', 'middle', 'ring', 'pinky')
def _target(p, co, w):
    for l in gzip.open(D_ + 'targets/' + p + '.target.gz', 'rt'):
        q = l.split()
        if len(q) == 4 and q[0][0] != '#': co[int(q[0])] += w * np.array([float(a) for a in q[1:]])
def base():
    co, uv, fv, ft, grp, g = [], [], [], [], {}, 'x'
    for l in open(D_ + '3dobjs/base.obj'):
        q = l.split()
        if not q: continue
        if q[0] == 'v': co.append([float(a) for a in q[1:4]])
        elif q[0] == 'vt': uv.append([float(a) for a in q[1:3]])
        elif q[0] == 'g': g = q[1]
        elif q[0] == 'f': a = [k.split('/') for k in q[1:]]; grp.setdefault(g, []).append(len(fv)); fv.append([int(k[0]) - 1 for k in a]); ft.append([int(k[1]) - 1 for k in a])
    return np.array(co), np.array(uv), fv, ft, grp, g
def load(age=.80):
    """age: 1 = MakeHuman's child, 0 = its toddler.  Gives the left arm in metres, x to the body's left, y back, z up"""
    co, uv, fv, ft, grp, g = base()
    for n, w in (('child', age), ('baby', 1 - age)): _target(f'macrodetails/caucasian-male-{n}', co, w); _target(f'macrodetails/universal-male-{n}-averagemuscle-averageweight', co, w)
    for n, w in (('fingers-length-decr', .45), ('fingers-diameter-incr', .35)): _target('hands/l-hand-' + n, co, w)          # a small child's fingers: shorter and rounder
    return cut(co, uv, fv, ft, grp)
def cut(co, uv, fv, ft, grp):
    """only the left arm of a whole body"""
    co = np.stack([co[:, 0], -co[:, 2], co[:, 1]], 1) * .1                                       # its own units are decimetres, y up
    J = {n[6:]: co[sorted({i for k in f for i in fv[k]})].mean(0) for n, f in grp.items() if n.startswith('joint-l-')}
    W = json.load(open(D_ + 'rigs/standard/weights.default.json'))['weights']; names = {'upperarm01': 'uarm', 'upperarm02': 'uarm', 'shoulder01': 'uarm', 'lowerarm01': 'farm', 'lowerarm02': 'twist', 'wrist': 'hand', **{f'metacarpal{i}': 'hand' for i in range(1, 5)}, **{f'finger{i + 1}-{k + 1}': f'{n}{k}' for i, n in enumerate(FING) for k in range(3)}}
    B = ['uarm', 'farm', 'twist', 'hand'] + [f'{n}{k}' for n in FING for k in range(3)]; w = np.zeros((len(co), len(B)))
    for k, n in names.items():
        for i, a in W[k + '.L']: w[i, B.index(n)] += a
    s = w.sum(1); keep = s > .55; F = [k for k in grp['body'] if all(keep[i] for i in fv[k])]; ids = sorted({i for k in F for i in fv[k]}); m = {a: b for b, a in enumerate(ids)}
    return dict(co=co[ids], w=w[ids] / s[ids, None], B=B, faces=[[m[i] for i in fv[k]] for k in F], uv=[[uv[i] for i in ft[k]] for k in F], J=J)

unit = lambda v: np.asarray(v, float) / np.linalg.norm(v)
def rot(a, th):
    a = unit(a); K = np.array([[0, -a[2], a[1]], [a[2], 0, -a[0]], [-a[1], a[0], 0]]); return np.eye(3) + math.sin(th) * K + (1 - math.cos(th)) * K @ K
def frame(d, p): d = unit(d); p = np.asarray(p, float); p = unit(p - d * (p @ d)); return np.stack([d, p, np.cross(d, p)], 1)

class Arm:
    def __init__(s, size=1.07, upper=.259, fore=.234, age=.80, data=None):
        a = data or load(age); s.B = a['B']; s.w = a['w']; s.faces = a['faces']; s.uv = a['uv']; J = {k: v * size for k, v in a['J'].items()}; v = a['co'] * size; S, E, W = J['l-shoulder'], J['l-elbow'], J['l-hand']
        L1, L2 = np.linalg.norm(E - S), np.linalg.norm(W - E); u1, u2 = unit(E - S), unit(W - E); st = lambda q: q + np.clip((q - S) @ u1, 0, L1)[..., None] * (upper / L1 - 1) * u1 + np.clip((q - E) @ u2, 0, L2)[..., None] * (fore / L2 - 1) * u2
        s.v = st(v); J = {k: st(q[None])[0] for k, q in J.items() if 'finger' in k or k in ('l-shoulder', 'l-elbow', 'l-hand')}; s.S, s.E, s.W = J['l-shoulder'], J['l-elbow'], J['l-hand']; s.L1, s.L2 = np.linalg.norm(s.E - s.S), np.linalg.norm(s.W - s.E)
        s.J = {f'{n}{k}': J[f'l-finger-{i + 1}-{k + 1}'] for i, n in enumerate(FING) for k in range(4)}
        s.d = unit(s.J['middle0'] - s.W); t = s.J['index0'] - s.J['pinky0']; s.p = unit(np.cross(s.d, t)); s.t = np.cross(s.p, s.d); s.u = unit(s.W - s.E)                       # where the fingers point, what the palm faces, the thumb side
        s.hinge = unit(np.cross(s.E - s.S, s.W - s.E)); s.ax = {}
        for n in FING:
            for k in range(3):
                f = unit(s.J[f'{n}{k + 1}'] - s.J[f'{n}{k}']); q = s.p if n != 'thumb' else unit(.55 * s.p - .85 * s.t); s.ax[f'{n}{k}'] = unit(np.cross(f, q))
        s.rest = {n: [math.degrees(math.asin(np.clip(unit(s.J[f'{n}{k + 1}'] - s.J[f'{n}{k}']) @ s.p, -1, 1))) for k in range(3)] for n in FING}
        dom = np.array(s.B)[s.w.argmax(1)]; s.dom = dom; s.hand = np.array([d == 'hand' or d[:-1] in FING for d in dom]); s.pads = {}
        for n in FING:                                       # the soft side of each last joint
            i = np.nonzero(dom == n + '2')[0]; f = unit(s.J[n + '3'] - s.J[n + '2']); q = s.p if n != 'thumb' else unit(.55 * s.p - .85 * s.t); q = unit(q - f * (q @ f)); c = (s.v[i] - s.J[n + '2']) @ q; l = (s.v[i] - s.J[n + '2']) @ f; k = (c > .35 * c.max()) & (l > .35 * l.max()); s.pads[n] = i[k]
    def fingers(s, P):
        """P: finger -> (flexion of the three joints in degrees from flat, spread at the knuckle in degrees towards the thumb).  Rest-space matrices, the hand held still"""
        out = {}
        for n in FING:
            f = P[n]; M = np.eye(4)
            for k in range(3):
                j = s.J[f'{n}{k}']; base = s.rest[n][k] - (s.rest[n][k - 1] if k else 0) if n != 'thumb' else 0; R = rot(s.ax[f'{n}{k}'], math.radians(f[k] - base)); R = rot(s.p, math.radians(f[3])) @ R if k == 0 else R; A = np.eye(4); A[:3, :3] = R; A[:3, 3] = j - R @ j; M = M @ A; out[f'{n}{k}'] = M
        return out
    def posed_hand(s, P):
        F = s.fingers(P); h = np.c_[s.v, np.ones(len(s.v))]; o = np.zeros_like(s.v); tot = np.zeros(len(s.v))
        for i, b in enumerate(s.B):
            w = s.w[:, i]
            if b in F: o += w[:, None] * (h @ F[b].T)[:, :3]; tot += w
        return o, 1 - tot                                    # finger part, and how much is left for the palm and arm
    def pose(s, P, D, N, wrist=None, at=None, shoulder=None, pole=(0, -.2, -1), elbow=None):
        """D where the fingers point, N what the palm faces, in the world; wrist, or at=(finger, point): put that finger's pad there.  Returns the skin"""
        Rh = frame(D, N) @ frame(s.d, s.p).T; f, r = s.posed_hand(P); i = np.nonzero(s.dom == 'index2')[0]
        if wrist is None: q = f[i] + r[i, None] * s.v[i]; q = (q - s.W) @ Rh.T; k = np.exp((q[:, 1] - q[:, 1].max()) / .0012); o = (q * k[:, None]).sum(0) / k.sum(); wrist = np.asarray(at[1], float) - o
        wrist = np.asarray(wrist, float); S = np.asarray(shoulder, float); c = wrist - S; dist = min(np.linalg.norm(c), .999 * (s.L1 + s.L2)); u = unit(c); a = (s.L1 ** 2 - s.L2 ** 2 + dist ** 2) / (2 * dist); hh = math.sqrt(max(0, s.L1 ** 2 - a * a)); pl = np.asarray(pole, float); pl = unit(pl - u * (pl @ u)); E = S + u * a + pl * hh; E = wrist - unit(wrist - E) * s.L2
        hg = unit(np.cross(E - S, wrist - E)); R1 = frame(E - S, hg) @ frame(s.E - s.S, s.hinge).T; R2 = frame(wrist - E, hg) @ frame(s.u, s.hinge).T
        rel = R2.T @ Rh; q = np.array([rel[2, 1] - rel[1, 2], rel[0, 2] - rel[2, 0], rel[1, 0] - rel[0, 1]]) @ s.u; tw = 2 * math.atan2(q / 2 / math.sqrt(max(1e-9, 1 + np.trace(rel))), math.sqrt(max(1e-9, 1 + np.trace(rel))) / 2); s.twist = math.degrees(tw)
        L = {b: i for i, b in enumerate(s.B)}; al = np.clip((s.v - s.E) @ s.u / s.L2, 0, 1); al = al * al * (3 - 2 * al); x = s.v - s.E; ax = s.u; th = tw * al * .95; ct, sn = np.cos(th)[:, None], np.sin(th)[:, None]; xt = x * ct + np.cross(np.broadcast_to(ax, x.shape), x) * sn + ax * (x @ ax)[:, None] * (1 - ct)
        o = s.w[:, L['uarm'], None] * ((s.v - s.S) @ R1.T + E - (s.E - s.S) @ R1.T) + (s.w[:, L['farm']] + s.w[:, L['twist']])[:, None] * (xt @ R2.T + E) + s.w[:, L['hand'], None] * ((s.v - s.W) @ Rh.T + wrist)
        g = 1 - r; s.wrist, s.elbow, s.Rh = wrist, E, Rh; return o + (f - g[:, None] * s.W) @ Rh.T + g[:, None] * wrist

def build(name='childarm', **k):
    """the Blender object: the skin, its photograph, and a slot for how wet it is"""
    import bpy; from lib import material, coords, image; a = Arm(**k); me = bpy.data.meshes.new(name); me.from_pydata(a.v.tolist(), [], a.faces); l = me.uv_layers.new(name='skin'); l.data.foreach_set('uv', np.concatenate([np.array(q) for q in a.uv]).astype(np.float32).ravel()); me.shade_smooth()
    o = bpy.data.objects.new(name, me); bpy.context.scene.collection.objects.link(o); me.attributes.new('wet', 'FLOAT', 'POINT'); m, nt, b, out = material('childskin'); M = nt.math; me.materials.append(m); u = nt.add('ShaderNodeUVMap', uv_map='skin').outputs[0]
    tex = lambda f, d: nt.add('ShaderNodeTexImage', {'Vector': u}, image=image(os.path.join(SK_, 'mindfront_aksel_skin', f), d)).outputs[0]
    c = nt.add('ShaderNodeHueSaturation', {'Color': tex('Aksel_Skin_diffuse.png', False), 'Saturation': .90, 'Value': .80}).outputs[0]; c = nt.mix(1., c, (1., .915, .86, 1), 'MULTIPLY')
    w = coords(nt, 'UV'); fine = nt.add('ShaderNodeTexVoronoi', {'Vector': u, 'Scale': 1500.}).outputs[0]; n1 = nt.noise(u, 260., 4, .6); wet = nt.add('ShaderNodeAttribute', attribute_name='wet').outputs['Fac']
    nt.set(b, 'Base Color', nt.mix(M('MULTIPLY', wet, .22), c, (.30, .13, .08, 1))); nt.set(b, 'Roughness', M('SUBTRACT', nt.maprange(n1, .3, .7, .42, .56), M('MULTIPLY', wet, .20))); nt.set(b, 'Coat Weight', M('MULTIPLY', wet, .85)); nt.set(b, 'Coat Roughness', .06); nt.set(b, 'Coat IOR', 1.33)
    nt.set(b, 'Subsurface Weight', .22); nt.set(b, 'Subsurface Radius', (.0095, .0034, .0017)); nt.set(b, 'Subsurface Scale', 1.)
    nm = nt.add('ShaderNodeNormalMap', {'Color': tex('Aksel_Skin_NRM.png', True), 'Strength': .75}, uv_map='skin').outputs[0]; nt.set(b, 'Normal', nt.add('ShaderNodeBump', {'Height': M('ADD', M('MULTIPLY', fine, .5), n1), 'Strength': .16, 'Distance': .0006, 'Normal': nm}).outputs[0])
    sb = o.modifiers.new('s', 'SUBSURF'); sb.levels = 1; sb.render_levels = 3; a.o = o; return a
