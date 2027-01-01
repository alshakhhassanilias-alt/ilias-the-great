"""A grown workman's arms, made like the child's (childarm.py): MakeHuman's body (CC0), only the arm kept, with its own skin photograph, joints and weights.
A hand closes round a tool finger by finger, joint by joint, each one turning until its flesh meets the bar."""
import math, numpy as np
import childarm as CA
from childarm import unit, rot, frame, FING

def load(old=.45, heavy=0.):
    """sinewy arms: all muscle, little fat, between young and old"""
    co, uv, fv, ft, grp, g = CA.base()
    for n, w in (('young', 1 - old), ('old', old)):
        CA._target(f'macrodetails/caucasian-male-{n}', co, w)
        for m, v in (('maxmuscle-minweight', .55), ('maxmuscle-averageweight', .45)): CA._target(f'macrodetails/universal-male-{n}-{m}', co, w * v)
    for n, w in (('fingers-diameter-incr', .30), ('scale-incr', .15)): CA._target('hands/l-hand-' + n, co, w)          # a hand that has worked stone for twenty years
    return CA.cut(co, uv, fv, ft, grp)

class Arm(CA.Arm):
    def __init__(s, side='L', upper=.285, fore=.262, size=1., **k):
        super().__init__(size=size, upper=upper, fore=fore, data=load(**k)); s.side = side; s.F = None
        if side == 'R':                                      # the other arm: everything seen in a mirror
            M = np.array([-1., 1, 1]); s.v = s.v * M; s.S, s.E, s.W = s.S * M, s.E * M, s.W * M; s.J = {k: q * M for k, q in s.J.items()}; s.d, s.p, s.t, s.u = s.d * M, s.p * M, s.t * M, s.u * M; s.hinge = -s.hinge * M; s.ax = {k: -q * M for k, q in s.ax.items()}; s.faces = [f[::-1] for f in s.faces]; s.uv = [f[::-1] for f in s.uv]
        s.sg = 1. if side == 'L' else -1.; s.dig = {n: [np.nonzero(s.dom == f'{n}{k}')[0] for k in range(3)] for n in FING}; s.palm = np.nonzero(s.dom == 'hand')[0]
    def fk(s, n, a, th=0.):
        """one finger bent by a = (joint by joint, spread): its matrices in the resting hand"""
        M = np.eye(4); out = []
        for k in range(3):
            j = s.J[f'{n}{k}']; ax = s.ax[f'{n}{k}']; base = s.rest[n][k] - (s.rest[n][k - 1] if k else 0) if n != 'thumb' else 0; R = rot(ax, math.radians(a[k] - base))
            if k == 0:
                R = rot(s.p, s.sg * math.radians(a[3])) @ R
                if n == 'thumb' and len(a) > 4: R = rot(s.d, s.sg * math.radians(a[4])) @ R          # the saddle joint brings the thumb round in front of the palm
            A = np.eye(4); A[:3, :3] = R; A[:3, 3] = j - R @ j; M = M @ A; out.append(M)
        return out
    def fingers(s, P): return {f'{n}{k}': M for n in FING for k, M in enumerate(s.fk(n, P[n]))}
    def grip(s, r, slant=14., up=.0, soft=.0012, curl=(82, 105, 75), over=1):
        """close round a bar of radius r.  slant: how far it runs from the heel of the hand towards the fingertips on its way to the thumb side.
        Returns the bend of every finger; the bar's place and direction in the resting hand are kept in s.bar"""
        sl = math.radians(slant); b = unit(s.t * math.cos(sl) + s.d * math.sin(sl)); c = (s.J['middle0'] + s.J['ring0']) / 2 - s.d * (.012 - up); n_ = unit(s.p - b * (s.p @ b))
        def gap(v, c): x = v - c; x = x - (x @ b)[:, None] * b; return np.linalg.norm(x, axis=1) - r
        pv = s.v[s.palm]; lo, hi = -.01, .06
        for _ in range(30): m = (lo + hi) / 2; lo, hi = (m, hi) if gap(pv, c + n_ * m).min() < -soft else (lo, m)
        c = c + n_ * hi; s.bar = (c, b); P = {}; hom = np.c_[s.v, np.ones(len(s.v))]
        for n in FING[1:]:
            a = [0., 0., 0., {'index': 2., 'middle': 0., 'ring': -1., 'pinky': -3.}[n]]
            for k in range(3):                               # the joint turns until the piece of finger beyond it lies on the bar; what hangs further out is carried along, half bent
                best = curl[k]
                for g in np.arange(4., curl[k] + .1, 1.):
                    q = list(a); q[k] = g
                    for m in range(k + 1, 3): q[m] = 8.
                    M = s.fk(n, q); i = s.dig[n][k]; v = (hom[i] @ M[k].T)[:, :3]
                    if gap(v, c).min() < -soft: best = g - 1; break
                a[k] = best
            P[n] = tuple(a)
        # the thumb comes round from the other side and lies, pad down, over the first finger (over=1) or along the bar just beyond it (over=0)
        from scipy.optimize import minimize
        o = s.pads['thumb']; tv = np.concatenate(s.dig['thumb'][1:]); tk = np.concatenate([np.full(len(s.dig['thumb'][k]), k) for k in (1, 2)]); pc = lambda n, k: (hom[s.dig[n][k]] @ s.fk(n, P[n])[k].T)[:, :3]
        caps = []
        for n in ('index', 'middle'):
            for k in range(3): M = s.fk(n, P[n])[k]; a0, a1 = ((M @ np.r_[s.J[f'{n}{q}'], 1])[:3] for q in (k, k + 1)); w = s.v[s.dig[n][k]] - s.J[f'{n}{k}']; f = unit(s.J[f'{n}{k + 1}'] - s.J[f'{n}{k}']); caps.append((a0, a1 - a0, float(np.median(np.linalg.norm(w - (w @ f)[:, None] * f, axis=1)))))
        def into(v, k=slice(None)): return np.max([R - np.linalg.norm(v - A0 - np.clip((v - A0) @ D / (D @ D), 0, 1)[:, None] * D, axis=1) for A0, D, R in caps[k]], axis=0)
        def rest_on(x):                                      # where the pad comes down: the last two joints of the first two fingers, or the bar; and which way is out from there
            o_ = []
            for A0, D, R in (caps[1:3] + caps[4:6] if over else []): h = x - A0 - np.clip((x - A0) @ D / (D @ D), .1, .95) * D; l = np.linalg.norm(h); o_.append((l - R, h / l))
            if not over: h = x - c; h = h - (h @ b) * b; l = np.linalg.norm(h); o_.append((l - r, h / l))
            return min(o_, key=lambda q: q[0])
        pn = unit(.55 * s.p - .85 * s.t); pn = unit(pn - unit(s.J['thumb3'] - s.J['thumb2']) * (pn @ unit(s.J['thumb3'] - s.J['thumb2']))); LIM = ((-30, 50), (3, 65), (5, 75), (-35, 45), (-30, 60))
        def far(M, pad): l, e = rest_on(pad.mean(0)); return 1.2e4 * (l - .0008) ** 2 + .35 * (1 + (M[2][:3, :3] @ pn) @ e) + .12 * (1 + unit(M[2][:3, :3] @ unit(s.J['thumb3'] - s.J['thumb2'])) @ b * (1 if over else -1))
        def cost(a):
            M = s.fk('thumb', a); v = np.einsum('ij,ikj->ik', hom[tv], np.stack([M[k] for k in tk]))[:, :3]; g = gap(v, c); pad = (hom[o] @ M[2].T)[:, :3]; near = np.clip(into(v) - soft, 0, None); lim = sum(max(0, lo - q) ** 2 + max(0, q - hi) ** 2 for q, (lo, hi) in zip(a, LIM))
            return 2e4 * (np.clip(-g - soft, 0, None) ** 2).sum() + 1.5e4 * (near ** 2).sum() + far(M, pad) + lim * .02 + 1.5e-5 * (np.array(a) ** 2).sum()
        rs = np.random.default_rng(2); X0 = sorted(([rs.uniform(lo, hi) for lo, hi in LIM] for _ in range(260)), key=cost)[:7]
        best = min((minimize(cost, x0, method='Nelder-Mead', options=dict(maxiter=700, xatol=.2, fatol=1e-6)) for x0 in X0), key=lambda q: q.fun); P['thumb'] = tuple(best.x); s.P = P; M = s.fk('thumb', best.x); s.fit = dict(into=float(into((hom[tv][:, None] @ np.stack([M[k] for k in tk]).transpose(0, 2, 1))[:, 0, :3]).max()), thumb=best.fun, off=rest_on((hom[o] @ M[2].T)[:, :3].mean(0))[0], face=float((M[2][:3, :3] @ pn) @ rest_on((hom[o] @ M[2].T)[:, :3].mean(0))[1]))
        q = {n: [round(float(gap((hom[s.dig[n][k]] @ s.fk(n, P[n])[k].T)[:, :3], c).min()) * 1000, 1) for k in range(3)] for n in FING}; s.fit['gap_mm'] = q; return P
    def hold(s, at, ip, D, shoulder, pole, slip=0.):
        """the closed hand on a bar: at = a point of the bar, ip = its direction on the thumb side, D = roughly where the knuckles point.  Returns the skin of the whole arm"""
        c, b = s.bar; ip = unit(ip); x = np.cross(b, s.d); loc = np.stack([b, unit(np.cross(x, b)), unit(x)], 1); y = np.asarray(D, float); y = unit(y - ip * (y @ ip)); wld = np.stack([ip, y, np.cross(ip, y)], 1); Rh = wld @ loc.T
        wr = np.asarray(at, float) - Rh @ (c - s.W); return s.pose(s.P, Rh @ s.d, Rh @ s.p, wrist=wr, shoulder=shoulder, pole=pole)

def skin(name, side, dust=.5, tone=(1., .80, .64)):
    """his skin: the photograph, browned by the sun, with the creases, pores and veins the photograph is too small to hold, and stone dust where it gathers"""
    import os; from lib import material, coords, image
    m, nt, b, out = material(name); M = nt.math; u = nt.add('ShaderNodeUVMap', uv_map='skin').outputs[0]; w = nt.add('ShaderNodeAttribute', attribute_name='rest').outputs['Vector']; f = os.path.join(CA.SK_, 'mindfront_aksel_skin'); A_ = lambda n: nt.add('ShaderNodeAttribute', attribute_name=n).outputs['Fac']
    tex = lambda q, d: nt.add('ShaderNodeTexImage', {'Vector': u}, image=image(os.path.join(f, q), d)).outputs[0]
    c = nt.add('ShaderNodeHueSaturation', {'Color': tex('Aksel_Skin_diffuse.png', False), 'Saturation': 1.12, 'Value': .50}).outputs[0]; c = nt.mix(1., c, (*tone, 1), 'MULTIPLY'); c = nt.mix(nt.maprange(nt.noise(w, 34, 5, .62), .42, .70, 0, .45), c, (.20, .088, .046, 1)); c = nt.mix(nt.maprange(nt.noise(w, 210, 3, .6), .55, .72, 0, .28), c, (.15, .066, .036, 1))
    vein = M('ABSOLUTE', M('SUBTRACT', nt.noise(nt.add('ShaderNodeMapping', {'Vector': w, 'Scale': (.28, 1, 1)}).outputs[0], 27, 2, .5), .5)); vein = M('MULTIPLY', nt.maprange(vein, .0, .035, 1, 0, True), A_('back'))
    crease = M('ABSOLUTE', M('SUBTRACT', nt.noise(w, 95, 5, .68), .5)); crease = M('MULTIPLY', nt.maprange(crease, 0, .03, 1, 0, True), M('ADD', .12, M('MULTIPLY', A_('joint'), 1.2))); ring = M('MULTIPLY', A_('fold'), 1.)
    vo = nt.add('ShaderNodeTexVoronoi', {'Vector': w, 'Scale': 900.}).outputs[0]; v2 = nt.add('ShaderNodeTexVoronoi', {'Vector': w, 'Scale': 620.}, feature='DISTANCE_TO_EDGE').outputs[0]; net = nt.maprange(v2, 0, .09, 1, 0, True)
    up = nt.maprange(nt.add('ShaderNodeSeparateXYZ', {0: nt.add('ShaderNodeNewGeometry').outputs['Normal']}).outputs[2], -.2, .9, .35, 1., True)
    d = M('MULTIPLY', M('ADD', M('MULTIPLY', nt.maprange(nt.noise(w, 60, 6, .7), .40, .68, 0, 1, True), .55), M('ADD', M('MULTIPLY', crease, .5), M('ADD', M('MULTIPLY', net, .10), M('MULTIPLY', ring, .6)))), M('MULTIPLY', M('MULTIPLY', up, A_('dusty')), dust)); d = M('MINIMUM', d, .82)
    nt.set(b, 'Base Color', nt.mix(d, c, (.66, .55, .41, 1))); nt.set(b, 'Roughness', M('ADD', nt.maprange(nt.noise(w, 300, 3, .6), .3, .7, .36, .50), M('MULTIPLY', d, .45)))
    nt.set(b, 'Subsurface Weight', M('MULTIPLY', .16, M('SUBTRACT', 1, d))); nt.set(b, 'Subsurface Radius', (.0095, .0034, .0017)); nt.set(b, 'Subsurface Scale', 1.)
    nm = nt.add('ShaderNodeNormalMap', {'Color': tex('Aksel_Skin_NRM.png', True), 'Strength': 1.}, uv_map='skin').outputs[0]
    h = M('ADD', M('MULTIPLY', vein, 1.0), M('SUBTRACT', M('MULTIPLY', vo, .10), M('ADD', M('MULTIPLY', crease, .17), M('ADD', M('MULTIPLY', net, .045), M('MULTIPLY', ring, .9)))))
    nt.set(b, 'Normal', nt.add('ShaderNodeBump', {'Height': h, 'Strength': .8, 'Distance': .0011, 'Normal': nm}).outputs[0]); return m

def build(side, r, slant=16., dust=.5, over=1, **k):
    """the Blender object, its hand already closed round a bar of radius r"""
    import bpy; a = Arm(side, **k); a.grip(r, slant, over=over); me = bpy.data.meshes.new('arm' + side); me.from_pydata(a.v.tolist(), [], a.faces); l = me.uv_layers.new(name='skin'); l.data.foreach_set('uv', np.concatenate([np.array(q) for q in a.uv]).astype(np.float32).ravel()); me.shade_smooth()
    o = bpy.data.objects.new('arm' + side, me); bpy.context.scene.collection.objects.link(o); at = me.attributes.new('rest', 'FLOAT_VECTOR', 'POINT'); at.data.foreach_set('vector', ((a.v - a.W) @ np.stack([a.u, np.cross(a.p, a.u), a.p], 1)).astype(np.float32).ravel())          # along the arm, across it, through it
    def put(n, v): me.attributes.new(n, 'FLOAT', 'POINT').data.foreach_set('value', np.asarray(v, np.float32))
    z = -((a.v - a.W) @ a.p); hand = a.hand; put('back', np.where(hand, np.clip(z / .012, 0, 1), .55) * ~np.isin(a.dom, [n + q for n in FING for q in '12'])); js = np.array([a.J[f'{n}{k}'] for n in FING for k in range(3)]); dj = np.linalg.norm(a.v[:, None] - js[None], axis=2).min(1); put('joint', np.exp(-(dj / .011) ** 2)); ax = (a.v - a.W) @ a.u
    fo = np.zeros(len(a.v))                                  # the lines across the knuckles of each finger
    put('fold', fo); put('dusty', np.clip(1.15 + ax / .16, .25, 1.)); me.materials.append(skin('skin' + side, side, dust))
    sb = o.modifiers.new('s', 'SUBSURF'); sb.levels = 1; sb.render_levels = 3; a.o = o; return a

def hairs(a, n=7500, seed=5, rgb=(.05, .028, .014)):
    """the hair of a forearm: fine, short, lying towards the wrist and the little finger; carried by the skin it grows from"""
    import bpy, lib; r = np.random.default_rng(seed); tri = [(f[0], f[i], f[i + 1]) for f in a.faces for i in range(1, len(f) - 1)]; tri = np.array(tri); q = a.v[tri]; cr = np.cross(q[:, 1] - q[:, 0], q[:, 2] - q[:, 0]); ar = np.linalg.norm(cr, axis=1); c = q.mean(1); al = (c - a.E) @ a.u / a.L2
    out = np.cross(a.u, a.p); back = -((c - a.E - ((c - a.E) @ a.u)[:, None] * a.u) @ unit(a.p)); dens = np.clip((al + .15) / .2, 0, 1) * np.clip((1.18 - al) / .25, 0, 1) * np.clip(.35 + back / .03, .05, 1.); dens *= ~np.isin(a.dom[tri[:, 0]], [x + y for x in FING for y in '012'])
    pr = ar * dens; k = r.choice(len(tri), n, p=pr / pr.sum()); u, v = r.random((2, n)); s_ = u + v > 1; u[s_], v[s_] = 1 - u[s_], 1 - v[s_]; bc = np.stack([1 - u - v, u, v], 1)
    m, nt, b, o_ = lib.material('armhair'); nt.set(b, 'Base Color', (*rgb, 1)); nt.set(b, 'Roughness', .45); K = 5; cu = bpy.data.hair_curves.new('hair' + a.side); cu.add_curves([K] * n); o = bpy.data.objects.new('hair' + a.side, cu); bpy.context.scene.collection.objects.link(o); cu.materials.append(m)
    L = r.uniform(.006, .015, n) * np.clip(1.25 - .5 * al[k], .5, 1.1); rad = np.repeat(r.uniform(.00004, .000062, n)[:, None], K, 1) * np.array([1, .95, .8, .55, .15]); cu.attributes.new('radius', 'FLOAT', 'POINT').data.foreach_set('value', rad.astype(np.float32).ravel()); wob = r.normal(0, .35, (n, 2)); t = np.linspace(0, 1, K)
    def step(v):
        p = v[tri[k]]; x = (p * bc[:, :, None]).sum(1); nn = np.cross(p[:, 1] - p[:, 0], p[:, 2] - p[:, 0]); nn /= np.linalg.norm(nn, axis=1)[:, None]; ax = unit(a.wrist - a.elbow); g = ax + .45 * np.cross(nn, ax); g = g - nn * (g * nn).sum(1)[:, None]; g /= np.linalg.norm(g, axis=1)[:, None]; sd = np.cross(nn, g); d = g + sd * wob[:, :1]; h = (L[:, None] * t)[..., None]
        P = x[:, None] + d[:, None] * h * (1 - .15 * t[None, :, None]) + nn[:, None] * (L[:, None] * (.62 * t - .42 * t * t) * (1 + .5 * wob[:, 1:]))[..., None] - nn[:, None] * .0004; cu.attributes['position'].data.foreach_set('vector', P.astype(np.float32).ravel()); cu.update_tag() if hasattr(cu, 'update_tag') else None
    a.hair = step; return o
