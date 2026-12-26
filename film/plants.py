"""Real plants only: ivy leaves cut out of photo scans (ambientCG LeafSet029, LeafSet017), grass, weeds and a wall shrub from Poly Haven. All CC0."""
import glob, math
import numpy as np, bpy, cv2
from mathutils import Euler, Matrix, Vector
import assets as A
from lib import material, image, mesh, pbr, NT

def _tex(aid, *keys, no=()):
    """the texture file of a downloaded model whose name holds every key"""
    f = sorted(q for q in glob.glob(f'{A.CACHE}/models/{aid}/textures/*') if all(k in q.rsplit('/', 1)[1] for k in keys) and not any(k in q.rsplit('/', 1)[1] for k in no)); return f[0] if f else None

def scanmat(name, diff, alpha=None, rough=None, disp=None, dry=None, val=1., sat=1., trans=.35, tint=(1, 1, 1), autumn=((.50, .36, .08), (.46, .28, .09), (.36, .17, .06), (.20, .115, .06)), gain=5., season=0., bump=.0012):
    """a photographed leaf, by UV. SEASON 0 green .. 1 dead (the plant's own dried scan if it has one), SNOW 0 .. 1; 'tone' = a random number per leaf or tuft"""
    m, nt, b, out = material(name); uv = nt.add('ShaderNodeUVMap', uv_map='UVMap').outputs[0]
    def img(p, data=False): n = nt.add('ShaderNodeTexImage', {'Vector': uv}); n.image = image(p, data); return n.outputs[0]
    t = nt.add('ShaderNodeAttribute', attribute_name='tone').outputs['Fac']; s = nt.add('ShaderNodeValue'); s.name = 'SEASON'; s.outputs[0].default_value = season
    raw = img(diff); hue = nt.math('MULTIPLY_ADD', t, .035, .4825); c = nt.add('ShaderNodeHueSaturation', {'Hue': hue, 'Saturation': sat, 'Value': nt.math('MULTIPLY', nt.math('MULTIPLY_ADD', t, .6, .7), val), 'Color': raw}).outputs[0]; c = nt.mix(1., c, (*tint, 1), 'MULTIPLY')
    if dry: d = nt.add('ShaderNodeHueSaturation', {'Saturation': 1., 'Value': nt.math('MULTIPLY_ADD', t, .5, .75), 'Color': img(dry)}).outputs[0]
    else:                                                            # the veins and blotches of the same scan, in the colours leaves go
        bw = nt.math('MULTIPLY', nt.add('ShaderNodeRGBToBW', {0: raw}).outputs[0], gain); r = nt.ramp(t, [(0, autumn[0]), (.4, autumn[1]), (.7, autumn[2]), (1, autumn[3])]); d = nt.mix(1., r, nt.add('ShaderNodeCombineColor', {0: bw, 1: bw, 2: bw}).outputs[0], 'MULTIPLY')
    c = nt.mix(nt.math('MULTIPLY_ADD', t, .35, nt.math('SUBTRACT', nt.math('MULTIPLY', s.outputs[0], 1.35), .35), clamp=True), c, d)
    w = nt.add('ShaderNodeValue'); w.name = 'SNOW'; w.outputs[0].default_value = 0; g = nt.add('ShaderNodeNewGeometry').outputs['Normal']; up = nt.maprange(nt.math('ABSOLUTE', nt.add('ShaderNodeSeparateXYZ', {0: g}).outputs[2]), .25, .7)
    c = nt.mix(nt.math('MULTIPLY', w.outputs[0], up), c, (.85, .88, .92, 1)); nt.set(b, 'Base Color', c); nt.set(b, 'Specular IOR Level', .35)
    if rough: nt.set(b, 'Roughness', nt.maprange(img(rough, True), 0, 1, .3, 1.))
    else: nt.set(b, 'Roughness', .55)
    if disp: nt.set(b, 'Normal', nt.add('ShaderNodeBump', {'Height': img(disp, True), 'Strength': 1., 'Distance': bump}).outputs[0])
    o = b.outputs[0]
    if trans: o = nt.add('ShaderNodeMixShader', {0: trans, 1: o, 2: nt.add('ShaderNodeBsdfTranslucent', {'Color': c}).outputs[0]}).outputs[0]
    if alpha: bpy.context.scene.cycles.transparent_max_bounces = 96                  # a ray may cross dozens of cut-out blades before it lands
    if alpha: o = nt.add('ShaderNodeMixShader', {0: nt.math('GREATER_THAN', img(alpha, True), .5), 1: nt.add('ShaderNodeBsdfTransparent').outputs[0], 2: o}).outputs[0]
    nt.l.new(o, out.inputs[0]); return m

# ------------------------------------------------------------------ meshes with arrays we can move
def build(name, V, T, uv, attrs, mats, mi=None, smooth=True):
    """triangles T, uv per corner (n, 3, 2)"""
    me = bpy.data.meshes.new(name); n = len(T); me.vertices.add(len(V)); me.vertices.foreach_set('co', V.astype(np.float32).ravel()); me.loops.add(n * 3); me.loops.foreach_set('vertex_index', T.astype(np.int32).ravel()); me.polygons.add(n); me.polygons.foreach_set('loop_start', np.arange(0, n * 3, 3, dtype=np.int32))
    me.uv_layers.new(name='UVMap').data.foreach_set('uv', uv.astype(np.float32).ravel())
    for k, v in attrs.items(): me.attributes.new(k, 'FLOAT', 'POINT').data.foreach_set('value', np.asarray(v, np.float32))
    for m in mats: me.materials.append(m)
    if mi is not None: me.polygons.foreach_set('material_index', np.asarray(mi, np.int32))
    me.update(calc_edges=True)
    if smooth: me.shade_smooth()
    o = bpy.data.objects.new(name, me); bpy.context.scene.collection.objects.link(o); return o

_SRC = {}
def source(aid, names, res='2k'):
    """-> [(verts, triangles, corner uvs, material index per triangle, material names)] of the named parts of a Poly Haven plant"""
    want = [n for n in dict.fromkeys(names) if (aid, n) not in _SRC]
    if want:
        with bpy.data.libraries.load(A.ph_model(aid, res), link=False) as (a, b): b.objects = [f'{aid}_{n}' for n in want]
        for n, o in zip(want, b.objects):
            bpy.context.scene.collection.objects.link(o); bpy.context.view_layer.update(); ev = o.evaluated_get(bpy.context.evaluated_depsgraph_get()); me = ev.to_mesh(); me.calc_loop_triangles(); q = len(me.loop_triangles)
            V = np.empty(len(me.vertices) * 3, np.float32); me.vertices.foreach_get('co', V); T = np.empty(q * 3, np.int32); me.loop_triangles.foreach_get('vertices', T); L = np.empty(q * 3, np.int32); me.loop_triangles.foreach_get('loops', L); I = np.empty(q, np.int32); me.loop_triangles.foreach_get('material_index', I)
            U = np.empty(len(me.loops) * 2, np.float32); me.uv_layers.active.data.foreach_get('uv', U); _SRC[aid, n] = (V.reshape(-1, 3) * np.array(o.scale), T.reshape(-1, 3), U.reshape(-1, 2)[L].reshape(-1, 3, 2), I, [x.name if x else '' for x in o.data.materials]); ev.to_mesh_clear(); bpy.data.objects.remove(o)
    return [_SRC[aid, n] for n in names]

def tufts(name, src, roots, scale, mat, seed=0, lean=(0, 0, 0), tilt=.12, near=None):
    """copies of real plants standing on `roots`, as one mesh that can grow and sway -> object, rest verts, height 0..1, root per vertex, random per vertex, plant index"""
    r = np.random.default_rng(seed); VV, TT, UU, RR, HH, PP, KK = [], [], [], [], [], [], []; n = 0; sc = np.broadcast_to(scale, len(roots))
    for i, p in enumerate(np.asarray(roots, float)):
        V, T, U, *_ = src[r.integers(len(src))]; s = sc[i] * r.uniform(.75, 1.2); M = np.array(Euler((r.normal(0, tilt) + lean[0], r.normal(0, tilt) + lean[1], 0)).to_matrix() @ Euler((0, 0, r.uniform(0, 6.283))).to_matrix())
        W = V @ M.T * s; h = np.linalg.norm(V, axis=1); VV.append(W + p); TT.append(T + n); UU.append(U); RR.append(np.repeat(p[None], len(V), 0)); HH.append(h / h.max()); PP.append(np.full(len(V), r.random())); KK.append(np.full(len(V), i)); n += len(V)
    V, T, U, R, H, P, K = [np.concatenate(q) for q in (VV, TT, UU, RR, HH, PP, KK)]; return build(name, V, T, U, {'tone': P}, [mat]), V, H, R, P, K

GRASS = {'tall': ['tall_a_LOD0', 'tall_b_LOD0', 'tall_c_LOD0'], 'mid': ['mid_a_LOD1', 'mid_b_LOD0', 'mid_c_LOD0'], 'small': ['small_a_LOD0', 'small_b_LOD0'], 'midlo': ['mid_a_LOD2', 'mid_b_LOD2', 'mid_c_LOD2', 'large_b_LOD2'], 'smalllo': ['small_a_LOD2', 'small_b_LOD2'], 'far': ['mid_a_LOD2', 'mid_b_LOD2', 'tall_a_LOD2', 'tall_b_LOD2']}
def grass(kinds=('tall', 'mid', 'small')): return source('grass_medium_01', [n for k in kinds for n in GRASS[k]])
def grassmat(name='grass', **k): a = 'grass_medium_01'; A.ph_model(a, '2k'); return scanmat(name, _tex(a, 'diff', no=('dry',)), _tex(a, 'alpha'), _tex(a, 'rough'), dry=_tex(a, 'dry'), **k)
def modelmat(name, aid, **k): A.ph_model(aid, '2k'); return scanmat(name, _tex(aid, 'diff'), _tex(aid, 'alpha'), _tex(aid, 'rough'), **k)

# ------------------------------------------------------------------ ivy
IVY = [('LeafSet029', (1, 0), (.62, .74)), ('LeafSet017', (0, 1), (.70, .95))]     # which way the tips point on the scan; brightness and saturation, to take the light table out
_IVY = None
def ivy_leaves(N=52):
    """trace every leaf on the scans -> list of (points (n, 3), uv (n, 2)), triangles, atlas files. Origin where the stalk meets the blade, tip towards +y, about 1.8 wide"""
    global _IVY
    if _IVY: return _IVY
    P, C, D, O = [], [], [], []
    for k, (aid, tip, g) in enumerate(IVY):
        d = A.acg(aid); op = cv2.imread(glob.glob(f'{A.CACHE}/tex/{aid}/*_Opacity.*')[0], 0); c = cv2.imread(d['diff']).astype(np.float32); h, w = op.shape; mask = (op > 128).astype(np.uint8)
        hsv = cv2.cvtColor(c / 255, cv2.COLOR_BGR2HSV); hsv[..., 1] *= g[1]; hsv[..., 2] *= g[0]; c = cv2.cvtColor(hsv, cv2.COLOR_HSV2BGR) * 255; bad = (mask == 0).astype(np.uint8)
        c = np.where(cv2.dilate(bad, np.ones((3, 3)))[..., None] > 0, _bleed(c, bad), c); C.append(np.clip(c, 0, 255).astype(np.uint8)); D.append(cv2.imread(d['disp'], 0)); t = np.array([tip[0], -tip[1]], float); s = np.array([-t[1], t[0]])
        for q in cv2.findContours(mask, cv2.RETR_EXTERNAL, cv2.CHAIN_APPROX_NONE)[0]:
            if cv2.contourArea(q) < .004 * h * w: continue
            q = q[:, 0].astype(float); cen = q.mean(0); a = 0
            while True:                                              # walk back from the middle to the notch where the stalk sits
                p = cen - t * (a + 1)
                if not (0 <= p[0] < w and 0 <= p[1] < h) or not mask[int(p[1]), int(p[0])]: break
                a += 1
            base = cen - t * a; l = np.r_[0, np.cumsum(np.linalg.norm(np.diff(np.r_[q, q[:1]], axis=0), axis=1))]; j0 = np.argmin(np.linalg.norm(q - base, axis=1)); u = (np.linspace(0, 1, N, endpoint=False) * l[-1] + l[j0]) % l[-1]
            rim = np.stack([np.interp(u, l, np.r_[q[:, i], q[:1, i]]) for i in (0, 1)], 1); hub = base + t * a * .45; pix = np.r_[hub[None], hub + (rim - hub) * .55, rim]; z = 1.75 / np.ptp((q - base) @ s)
            loc = np.stack([(pix - base) @ s * z, (pix - base) @ t * z], 1); rr = np.linalg.norm(loc - loc[0], axis=1); hgt = np.r_[.02, np.full(N, .0), np.full(N, -.09)] - .05 * rr ** 2 + .05 * np.abs(loc[:, 0])
            stalk = np.array([(-.022, .02, 0), (.022, .02, 0), (.017, -.62, -.03), (-.017, -.62, -.03)]); vein = base + t * a * .35; pu = np.stack([(pix[:, 0] + .5) / w, 1 - (pix[:, 1] + .5) / h], 1); vu = np.array([(vein[0] + .5) / w, 1 - (vein[1] + .5) / h])
            uv = np.r_[pu, np.repeat(vu[None], 4, 0)]; uv[:, 0] = (uv[:, 0] + k) / len(IVY); P.append((np.r_[np.c_[loc, hgt], stalk], uv))
    i = np.arange(N); j = (i + 1) % N; a = 1; b = 1 + N; n = 1 + 2 * N; T = np.r_[np.c_[0 * i, a + i, a + j], np.c_[a + i, b + i, b + j], np.c_[a + i, b + j, a + j], [[n, n + 1, n + 2], [n, n + 2, n + 3]]]
    fc, fd = f'{A.CACHE}/leaf/ivy_color.png', f'{A.CACHE}/leaf/ivy_disp.png'; __import__('os').makedirs(f'{A.CACHE}/leaf', exist_ok=True); cv2.imwrite(fc, np.hstack(C)); cv2.imwrite(fd, np.hstack(D)); _IVY = (P, T, fc, fd); return _IVY

def _bleed(c, bad):
    """leaf colour carried a little past its edge, so no background shows on the rim"""
    g = (1 - bad).astype(np.float32); e = cv2.erode(g, np.ones((5, 5))); a = cv2.GaussianBlur(c * e[..., None], (0, 0), 7); return a / np.maximum(cv2.GaussianBlur(e, (0, 0), 7), 1e-3)[..., None]

def ivymat(name='ivy', **k): _, _, c, d = ivy_leaves(); return scanmat(name, c, disp=d, **{**dict(trans=.25, gain=7.), **k})

def fallen_leaf(name='leaf', L=.17, which=0, aid='LeafSet012', tip=(-1, 0), **k):
    """one dead oak leaf off the scan, stalk and all, as a fine mesh that can cup and go limp: along x, stalk at -L/2"""
    from scipy.spatial import Delaunay
    d = A.acg(aid); op = cv2.imread(glob.glob(f'{A.CACHE}/tex/{aid}/*_Opacity.*')[0], 0); h, w = op.shape; mask = (op > 128).astype(np.uint8); C = sorted((c for c in cv2.findContours(mask, cv2.RETR_EXTERNAL, cv2.CHAIN_APPROX_NONE)[0] if cv2.contourArea(c) > .004 * h * w), key=lambda c: (c[:, 0, 1].mean() // (h / 4), c[:, 0, 0].mean())); q = C[which][:, 0].astype(float)
    rim = q[::max(1, len(q) // 260)]; x, y = np.meshgrid(np.arange(q[:, 0].min(), q[:, 0].max(), 13.), np.arange(q[:, 1].min(), q[:, 1].max(), 13.)); G = np.stack([x.ravel(), y.ravel()], 1); G = G[cv2.erode(mask, np.ones((9, 9)))[G[:, 1].astype(int), G[:, 0].astype(int)] > 0]
    P = np.r_[rim, G]; T = Delaunay(P).simplices; c = P[T].mean(1).astype(int); T = T[mask[c[:, 1], c[:, 0]] > 0]; t = np.array([tip[0], -tip[1]], float); s = np.array([-t[1], t[0]]); a = P @ t; b = P @ s; z = L / np.ptp(a); u = (a - a.min()) / np.ptp(a); mid = np.polyval(np.polyfit(u, b, 2), u); v = (b - mid) * z
    j = np.abs(v) / max(1e-6, np.abs(v).max()); V = np.stack([u * L - L / 2, (b - b.mean()) * z, .018 * np.sin(u * 3) + .012 * np.maximum(0, .2 - u) * 4 + .010 * j ** 2 + .0030 * np.sin(u * 23 + np.sign(v)) * j + .0022 * np.sin(u * 41 + v * 300) * j ** 2], 1)
    U = np.stack([(P[:, 0] + .5) / w, 1 - (P[:, 1] + .5) / h], 1); e = V[T]; n = np.cross(e[:, 1] - e[:, 0], e[:, 2] - e[:, 0])[:, 2] < 0; T[n] = T[n][:, ::-1]
    return build(name, V, T, U[T], {'tone': np.full(len(V), .5)}, [scanmat(name + 'm', d['diff'], rough=d.get('rough'), disp=d['disp'], **{**dict(trans=.12, bump=.0016), **k})])

_BL = None
def _scan_blades(rows=22):
    """the long grass leaves of ambientCG Foliage001, edge to edge: per blade the middle line and half width (as parts of its length) and the uv of both edges"""
    global _BL
    if _BL: return _BL
    d = A.acg('Foliage001'); op = cv2.imread(glob.glob(f'{A.CACHE}/tex/Foliage001/*_Opacity.*')[0], 0); h, w = op.shape; mask = (op > 128).astype(np.uint8); O = []
    for i in range(1, cv2.connectedComponents(mask)[0]):
        m = cv2.connectedComponents(mask)[1] == i; y = np.flatnonzero(m.any(1))
        if len(y) < h * .5: continue
        ys = np.linspace(y[-1] - 2, y[0] + 2, rows).astype(int); e = np.array([(lambda q: (q[0], q[-1] + 1))(np.flatnonzero(m[k])) for k in ys], float); L = y[-1] - y[0]
        if np.abs(np.diff(e.mean(1))).max() > .06 * L or np.ptp(e, axis=1).max() > .08 * L: continue                                 # leave out the one that is curled up
        c = e.mean(1); O.append((( c - c[0]) / L, np.ptp(e, axis=1) / 2, np.stack([np.stack([e[:, k] / w, 1 - (ys + .5) / h], 1) for k in (0, 1)], 1)))
    _BL = (O, d); return _BL

def reeds(name, roots, n, h, seed=0, w=.006, lean=.5, spread=.05, mat=None):
    """stands of real blades -> object, rest verts, height 0..1, root per vertex, random per vertex"""
    O, _ = _scan_blades(); r = np.random.default_rng(seed); M = len(roots) * n; R = np.repeat(np.asarray(roots, float), n, 0) + np.c_[r.normal(0, spread, (M, 2)), np.zeros(M)]; a = r.uniform(0, 6.283, M); L = h * r.uniform(.45, 1.15, M); ln = lean * r.uniform(.3, 1.2, M); wh = r.integers(0, len(O), M); k = len(O[0][0]); u = np.linspace(0, 1, k)
    mid = np.stack([o[0] for o in O])[wh] * L[:, None] * .6; hw = np.stack([o[1] / np.percentile(o[1], 80) for o in O])[wh] * w; uv = np.stack([o[2] for o in O])[wh]; sd = np.stack([-np.sin(a), np.cos(a), 0 * a], 1)[:, None]
    c = R[:, None] + np.stack([np.cos(a)[:, None] * (ln * L)[:, None] * u ** 1.8, np.sin(a)[:, None] * (ln * L)[:, None] * u ** 1.8, L[:, None] * u * (1 - .25 * ln[:, None] * u)], 2) + sd * mid[..., None]; V = np.stack([c - sd * hw[..., None], c + sd * hw[..., None]], 2).reshape(-1, 3)
    j = np.arange(k - 1); T = np.r_[np.c_[2 * j, 2 * j + 1, 2 * j + 3], np.c_[2 * j, 2 * j + 3, 2 * j + 2]]; T = (T[None] + (np.arange(M) * 2 * k)[:, None, None]).reshape(-1, 3); ph = np.repeat(r.random(M), 2 * k)
    return build(name, V, T, uv.reshape(-1, 2)[T], {'tone': ph}, [mat]), V, np.tile(np.repeat(u, 2), M), np.repeat(R, 2 * k, 0), ph
def reedmat(name='reeds', **k): d = _scan_blades()[1]; return scanmat(name, d['diff'], rough=d.get('rough'), **{**dict(trans=.4, gain=7., season=.55, autumn=((.30, .22, .09), (.26, .17, .07), (.20, .12, .05), (.12, .08, .04))), **k})
