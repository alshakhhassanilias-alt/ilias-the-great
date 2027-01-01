"""The men's heads: a character artist's portrait of a bearded man (Kaitlyn Andrus, CC BY 4.0), its closed eyes opened, brought to the size and place of the film's bodies.
Worked out once and kept in $W/heads. Units after prepare(): metres, looking towards -y, the point between the pupils at (0, ., 0)."""
from lib import *
import os, sys
from mathutils.bvhtree import BVHTree
SCALE = .0362                                                   # their unit in metres, from the distance between the eyes
def _sm(q): q = np.clip(q, 0, 1); return q * q * (3 - 2 * q)

def parts():
    """the artist's five meshes, in their own units"""
    old = set(bpy.data.objects); bpy.ops.import_scene.gltf(filepath=A.objaverse('beardedman')); bpy.context.view_layer.update(); out = {}
    for o in [q for q in bpy.data.objects if q not in old]:
        if o.type == 'MESH': n = len(o.data.vertices); out['head' if n > 9000 else 'beard' if n > 1500 else f'wisps{n}_{len(out)}'] = o
    return out

def crease(bm, x0, x1):
    """the line where the closed lids meet: the mesh is folded there, so its points crowd together. returns z(x)"""
    P = np.array([v.co for v in bm.verts]); P = P[(P[:, 1] < -1.8)]; X = np.linspace(x0, x1, 25); Z = []
    for x in X:
        q = P[(np.abs(P[:, 0] - x) < .07) & (P[:, 2] > 8.0) & (P[:, 2] < 8.75)]; c = np.arange(8.05, 8.7, .01); d = np.exp(-((q[:, 2][:, None] - c[None]) / .022) ** 2).sum(0); Z.append((c[d.argmax()], d.max()))
    return X, np.array(Z)

EYES = dict(L=(.50, 1.27), R=(-1.20, -.41))                     # corner to corner, in the artist's units
def open_eyes(o, up=.190, low=.012):
    """cut the closed lids along their crease and slide them apart over the eyeball, as lids do. returns the two eyeballs' centres"""
    import heapq
    bm = bmesh.new(); bm.from_mesh(o.data); bm.transform(o.matrix_world); o.parent = None; o.matrix_world = Matrix(); uv = bm.loops.layers.uv.active; bmesh.ops.remove_doubles(bm, verts=bm.verts[:], dist=1e-4); old = BVHTree.FromBMesh(bm); C = {}
    def surf(x, z): h = old.ray_cast(Vector((x, -9, z)), Vector((0, 1, 0))); return h[0].y
    for s, (a, b) in EYES.items():
        X, Z = crease(bm, a, b); g = np.exp(-.5 * (np.arange(-3, 4) / 1.5) ** 2); g /= g.sum(); zs = np.convolve(np.pad(Z[:, 0], 3, 'edge'), g, 'valid'); zc = lambda x: float(np.interp(x, X, zs))
        # the way from corner to corner along the fold
        bm.verts.ensure_lookup_table(); V = [v for v in bm.verts if a - .1 < v.co.x < b + .1 and abs(v.co.z - zc(v.co.x)) < .12 and v.co.y < -1.8]; ok = set(V); s0, s1 = [min(V, key=lambda v: (v.co.x - q) ** 2 + (v.co.z - zc(q)) ** 2) for q in (a, b)]; D = {s0: 0.}; pr = {}; hq = [(0., s0.index, s0)]
        while hq:
            d, _, v = heapq.heappop(hq)
            if v is s1: break
            if d > D[v]: continue
            for e in v.link_edges:
                w = e.other_vert(v)
                if w in ok:
                    c = d + e.calc_length() * (1 + (abs(w.co.z - zc(w.co.x)) / .012) ** 2 + 30 * max(0, surf(w.co.x, w.co.z + .05) * .5 + surf(w.co.x, w.co.z - .05) * .5 - w.co.y + .02))
                    if c < D.get(w, 1e9): D[w] = c; pr[w] = (v, e); heapq.heappush(hq, (c, w.index, w))
        path = []; v = s1
        while v is not s0: v, e = pr[v][0], pr[v][1]; path.append(e)
        # who belongs to the upper lid and who to the lower: grow from both sides, never across the fold
        pv = {v for e in path for v in e.verts}; region = lambda v: a - .25 < v.co.x < b + .25 and v.co.y < -1.5 and -.5 < v.co.z - zc(v.co.x) < .8; side = {}; st = []
        cut = set(path); rim0 = [e for e in path]; bmesh.ops.split_edges(bm, edges=path); bm.faces.index_update()
        F = [f for f in bm.faces if all(region(v) for v in f.verts)]; seed = [(f, 1 if f.calc_center_median().z > zc(f.calc_center_median().x) + .10 else -1) for f in F if .10 < abs(f.calc_center_median().z - zc(f.calc_center_median().x)) < .2 and a + .05 < f.calc_center_median().x < b - .05]; inside = {f for f in F if not any(v in (s0, s1) for v in f.verts)}; lab = {}; hq = [(0., f.index, f, l) for f, l in seed if f in inside]; heapq.heapify(hq)
        while hq:
            d, _, f, l = heapq.heappop(hq)
            if f in lab: continue
            lab[f] = l
            for e in f.edges:
                for q in e.link_faces:
                    if q in inside and q not in lab: heapq.heappush(hq, (d + (q.calc_center_median() - f.calc_center_median()).length, q.index, q, l))
        mv = {}
        for f, l in lab.items():
            for v in f.verts: mv.setdefault(v, []).append(l)
        c = np.array([(a + b) / 2, 0, zc((a + b) / 2) + up * .40]); r = .333
        new = {}
        for v, l in mv.items():
            x, z = v.co.x, v.co.z; u = np.clip((x - a) / (b - a), 0, 1); al = math.sin(math.pi * u) ** .75 if 0 < u < 1 else 0.; L = 1 if np.mean(l) > 0 else -1; t = max(0., (z - zc(x)) * L); h, H = (up * al, .62) if L > 0 else (low * al, .34)
            if t >= H or al == 0: continue
            z2 = zc(x) + L * (h + t * (H - h) / H); y0 = surf(x, z); y2 = surf(x, z2); w = float(_sm((t - .03) / .05)); new[v] = Vector((x, y2 + min(max(v.co.y - y0, -.03), .03) * w - (.030 * al * (1 - float(_sm(t / .26))) if L < 0 else 0.), z2))
        was = {v: v.co.z for v in new}
        for v, q in new.items(): v.co = q
        sheet = [f for f in lab if a + .06 < f.calc_center_median().x < b - .06 and abs(f.calc_center_median().z - zc(f.calc_center_median().x) - up * .4) < up and (max(v.co.z - was.get(v, v.co.z) for v in f.verts) - min(v.co.z - was.get(v, v.co.z) for v in f.verts)) > .55 * (up + low) * math.sin(math.pi * np.clip((f.calc_center_median().x - a) / (b - a), 0, 1)) ** .75]
        bmesh.ops.delete(bm, geom=sheet, context='FACES'); mv = {v: l for v, l in mv.items() if v.is_valid}; print('sheet', len(sheet))
        # the lids are thick: carry their edge back to the eyeball
        E = [e for e in bm.edges if e.is_boundary and all(v in mv for v in e.verts)]; R_ = np.array([v.co for e in E for v in e.verts]); d2 = (R_[:, 0] - c[0]) ** 2 + (R_[:, 2] - c[2]) ** 2; k_ = d2 < .27 ** 2; c[1] = np.percentile(R_[k_, 1] + np.sqrt(r * r - d2[k_]), 80) + .022; C[s] = c; cc = Vector(c); print(s, 'fold', len(rim0), 'rim', len(E), 'upper', sum(1 for l in lab.values() if l > 0), 'lower', sum(1 for l in lab.values() if l < 0), 'eye', c.round(3))
        for k, dy in enumerate((.035, .10)):
            r_ = bmesh.ops.extrude_edge_only(bm, edges=E)['geom']; nv = [g_ for g_ in r_ if isinstance(g_, bmesh.types.BMVert)]; E = [g_ for g_ in r_ if isinstance(g_, bmesh.types.BMEdge) and g_.is_boundary and all(q in nv for q in g_.verts)]
            for v in nv:
                v.co.y += dy
                if k: q = v.co - cc; q.y = min(q.y, -.02); v.co = cc + q.normalized() * (r * .985)                        # and it lies against the eye
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces[:]); me = bpy.data.meshes.new('head'); bm.to_mesh(me); bm.free(); [me.materials.append(m) for m in o.data.materials]; me.shade_smooth(); o.data = me; return C

def flesh(c, r=.333):
    """the pink corners of the eye, behind the ball"""
    m = bpy.data.materials.get('flesh')
    if not m: m, nt, b, _ = material('flesh'); nt.set(b, 'Base Color', (.42, .13, .10, 1)); nt.set(b, 'Roughness', .25); nt.set(b, 'Subsurface Weight', .2); nt.set(b, 'Subsurface Radius', (.3, .1, .05))
    bm = bmesh.new(); bmesh.ops.create_uvsphere(bm, u_segments=32, v_segments=20, radius=1.); me = bpy.data.meshes.new('flesh'); bm.to_mesh(me); bm.free(); me.shade_smooth(); me.materials.append(m); q = bpy.data.objects.new('flesh', me); bpy.context.scene.collection.objects.link(q); q.scale = (r * 1.16, r * .72, r * .55); q.location = Vector(c) + Vector((-.05 if c[0] > .04 else .05, .015, -.03)); return q

def eyeball(c, r=.333, name='eye'):
    old = set(bpy.data.objects); bpy.ops.import_scene.gltf(filepath=A.objaverse('eye')); bpy.context.view_layer.update(); N = [q for q in bpy.data.objects if q not in old]; e = next(q for q in N if q.type == 'MESH' and 'Eyes' in q.data.materials[0].name); e.data.transform(e.matrix_world); e.parent = None; e.matrix_world = Matrix()
    P = np.array([v.co for v in e.data.vertices]); m = (P.min(0) + P.max(0)) / 2; e.data.transform(Matrix.Translation(-Vector(m))); e.data.transform(Matrix.Scale(r / np.abs(P - m)[:, 0].max(), 4)); e.location = Vector(c); e.name = name; [bpy.data.objects.remove(q) for q in N if q is not e]
    b = e.data.materials[0].node_tree.nodes; b = next(q for q in b if q.type == 'BSDF_PRINCIPLED'); b.inputs['Roughness'].default_value = .12; b.inputs['Coat Weight'].default_value = 1.; b.inputs['Coat Roughness'].default_value = .02; b.inputs['Metallic'].default_value = 0.; [e.data.materials[0].node_tree.links.remove(l) for l in list(e.data.materials[0].node_tree.links) if l.to_socket.name in ('Metallic', 'Roughness', 'Emission Color')]; return e

EZ, EY = 1.574, -.1196                                          # where the bodies in people.py have their eyes
DIR = f'{A.WORK}/heads'
def base():
    """the artist's head, eyes open, level, in metres, in the place of the bodies' own head: worked out once"""
    f = f'{DIR}/base.blend'
    if not os.path.exists(f):
        os.makedirs(DIR, exist_ok=True); p = parts(); C = open_eyes(p['head']); E = [eyeball(C[s], name='eye' + s) for s in 'LR'] + [flesh(C[s]) for s in 'LR']; mid = (C['L'] + C['R']) / 2; roll = math.atan2(C['L'][2] - C['R'][2], C['L'][0] - C['R'][0])
        M = Matrix.Translation((0, EY, EZ)) @ Matrix.Rotation(roll, 4, 'Y') @ Matrix.Scale(SCALE, 4) @ Matrix.Translation(-Vector(mid)); out = {}
        for n, o in list(p.items()) + list(zip(('eyeL', 'eyeR', 'fleshL', 'fleshR'), E)):
            bpy.context.view_layer.update(); me = o.data.copy(); me.transform(M @ o.matrix_world); me.name = 'H_' + ('wisps' + str(len(out)) if n.startswith('wisps') else n); out[me.name] = me
        bpy.data.libraries.write(f, set(out.values()), fake_user=True); [bpy.data.objects.remove(o) for o in list(p.values()) + E if o.name in bpy.data.objects]; [bpy.data.meshes.remove(m) for m in out.values()]
    with bpy.data.libraries.load(f) as (a, b): b.meshes = [m for m in a.meshes if m.startswith('H_')]
    return {m.name.split('.')[0][2:]: m for m in b.meshes}

def _tint(m, k, sss=True):
    """the same picture of skin or hair, another colour"""
    nt = m.node_tree; b = next(q for q in nt.nodes if q.type == 'BSDF_PRINCIPLED'); s = b.inputs['Base Color']; f = s.links[0].from_socket if s.links else None; x = nt.nodes.new('ShaderNodeMix'); x.data_type = 'RGBA'; x.blend_type = 'MULTIPLY'; x.inputs['Factor'].default_value = 1.
    if f: nt.links.new(f, x.inputs[6])
    x.inputs[7].default_value = (*k, 1); nt.links.new(x.outputs[2], s); [nt.links.remove(l) for l in list(nt.links) if l.to_socket.name in ('Emission Color', 'Metallic') and l.to_node == b]; b.inputs['Emission Strength'].default_value = 0.; b.inputs['Metallic'].default_value = 0.
    if sss: b.inputs['Subsurface Weight'].default_value = .14; b.inputs['Subsurface Radius'].default_value = (.010, .0032, .0016); b.inputs['Subsurface Scale'].default_value = 1.
    return b, x.outputs[2]

def _mean(m):
    """the average colour of a picture where it is not see-through"""
    im = next(l.from_node.image for l in m.node_tree.links if l.from_node.type == 'TEX_IMAGE' and l.from_socket.name == 'Alpha'); X = np.empty(im.size[0] * im.size[1] * 4, np.float32); im.pixels.foreach_get(X); X = X.reshape(-1, 4); t = X[X[:, 3] > .5, :3]; return np.maximum(np.where(t < .04045, t / 12.92, ((t + .055) / 1.055) ** 2.4).mean(0), .004)

def _hair_mat(name, col):
    m = bpy.data.materials.get(name)
    if m: return m
    m = bpy.data.materials.new(name); m.use_nodes = True; nt = m.node_tree; nt.nodes.clear(); h = nt.nodes.new('ShaderNodeBsdfHairPrincipled'); h.parametrization = 'COLOR'; h.inputs['Color'].default_value = (*[min(.9, c * 1.1 + .002) for c in col], 1); h.inputs['Roughness'].default_value = .38; h.inputs['Radial Roughness'].default_value = .45
    for q in h.inputs:
        if q.name in ('Random Roughness', 'Random Color'): q.default_value = .2
    o = nt.nodes.new('ShaderNodeOutputMaterial'); nt.links.new(h.outputs[0], o.inputs[0]); return m

def _comb(style, tree, seed, n, r):
    """an artist's haircut (MakeHuman hair editor, Tomas Klecer, CC0) laid on this skull. returns strands (n, k, 3)"""
    if not os.path.exists(f'{DIR}/hair_raw.npz'):
        import subprocess, zipfile; f = A._get('https://files.makehumancommunity.org/functional/haireditor.zip', f'{DIR}/haireditor.zip'); zipfile.ZipFile(f).extract('hair/haireditor/hair.blend', DIR); subprocess.run([sys.executable, os.path.join(os.path.dirname(os.path.abspath(__file__)), 'hairs.py'), f'{DIR}/hair/haireditor/hair.blend', f'{DIR}/hair_raw.npz'], check=True)
    z = np.load(f'{DIR}/hair_raw.npz'); P, o = z[style + '_p'], z[style + '_o']; L = np.diff(o); k = 8; T = np.linspace(0, 1, k); idx = r.choice(len(L), min(n, len(L)), replace=False); S = np.empty((len(idx), k, 3))
    for i, c in enumerate(idx): q = P[o[c]:o[c + 1]]; u = np.linspace(0, 1, len(q)); S[i] = np.stack([np.interp(T, u, q[:, a]) for a in range(3)], 1)
    S = S + np.array([0, .006, EZ - 1.549])
    if n > len(S): m = r.integers(0, len(S), n - len(S)); m2 = r.integers(0, len(S), n - len(S)); S = np.concatenate([S, S[m] + r.normal(0, .0011, (len(m), 1, 3)) + r.normal(0, .0009, (len(m), 1, 3)) * T[None, :, None]])
    c = Vector((0, -.040, EZ + .035)); out = []
    for q in S:
        d = Vector(q[0]) - c; h = tree.ray_cast(c + d.normalized() * .3, -d.normalized())[0]
        if h is None: continue
        q = q + (np.array(h) - q[0]) * 1.
        for j in range(k):
            d = Vector(q[j]) - c; e = d.normalized(); h = tree.ray_cast(c + e * .3, -e)[0]
            if h is not None and d.length < (h - c).length + .0006 * min(j, 2): q[j] = np.array(h + e * .0006 * min(j, 2))
        if np.linalg.norm(np.diff(q, axis=0), axis=1).max() < .012 and q[:, 2].min() > 1.478: out.append(q)
    return np.array(out)

GROWN = True
def _whiskers(me, seed, beard, n, k=6):
    """a beard hair by hair: rooted in the skin, combed down and a little forward, thinner and shorter towards the cheek and the throat. returns strands (n, k, 3)"""
    import faces as F; r = np.random.default_rng(seed + 31); P = F._co(me); P = P.copy(); me.calc_loop_triangles(); t = np.zeros(len(me.loop_triangles) * 3, np.int32); me.loop_triangles.foreach_get('vertices', t); t = t.reshape(-1, 3); T = P[t]; fn = np.cross(T[:, 1] - T[:, 0], T[:, 2] - T[:, 0]); ar_ = np.linalg.norm(fn, axis=1) / 2 + 1e-12
    vn = np.zeros_like(P); [np.add.at(vn, t[:, i], fn) for i in range(3)]; vn /= np.linalg.norm(vn, axis=1, keepdims=True) + 1e-12
    b = np.maximum(F.masks(P, EZ, seed)['beard'], F.masks(P + np.array([0, 0, .014]) * F._s((P[:, 1] + .125) / .02)[:, None], EZ, seed)['beard'] * .55)             # a hand's edge further down the throat
    q = ar_ * np.clip(b[t].mean(1), 0, 1) ** 1.3; i = r.choice(len(t), n, p=q / q.sum()); w = r.dirichlet((1, 1, 1), n); p = (T[i] * w[..., None]).sum(1); N = (vn[t[i]] * w[..., None]).sum(1); N /= np.linalg.norm(N, axis=1, keepdims=True) + 1e-9; m = (b[t[i]] * w).sum(1)
    D = np.stack([p[:, 0] * 2.0, np.full(n, -.30), np.full(n, -1.)], 1) + r.normal(0, .22, (n, 3)); D -= N * (D * N).sum(1, keepdims=True) * .9; D /= np.linalg.norm(D, axis=1, keepdims=True) + 1e-9; cl = np.stack([F._noise(p, seed + 55 + j, 75) for j in range(3)], 1); D += cl * .9
    L = (.004 + .013 * beard) * r.uniform(.5, 1.2, n) * (.35 + .65 * np.clip(m, 0, 1)); u = np.linspace(0, 1, k); S = p[:, None] + D[:, None] * (L[:, None] * u)[..., None] + N[:, None] * (L[:, None] * (.50 * u - .22 * u * u) - .0003)[..., None]
    return S + (cl[:, None] * .5 + np.array([0, .15, -.45])) * (L[:, None] * u * u * .6)[..., None]

RIBBONS = False                                                 # hair as thin ribbons instead of curves, for bodies that are baked to plain meshes (shots_b.cycle)
def wear(ar, o, seed=0, col=(.36, .21, .13), hair=(.02, .012, .007), beard=1., cut='short_cap', fine=1., gaze=(0, 0)):
    """take the body's own head off and put this one on. beard 0 = shaved .. 1 = full; cut None = bald. returns the new parts, the skinned head first"""
    import faces as F; r = np.random.default_rng(seed + 900); H = ar.pose.bones['head'].bone; B = base(); sc = bpy.context.scene.collection; parts = []; kill = H.matrix_local @ Matrix.Translation((0, H.length, 0))
    BP = F._co(o.data); bt = BVHTree.FromPolygons(BP.tolist(), [tuple(p.vertices) for p in o.data.polygons]); g = np.random.default_rng(seed + 77).uniform(-1, 1, 4)
    def reshape(P):
        D, w, *_ = F._morph(P, EZ, seed); Q = P + D * w[:, None] * 2.1; h = F._s((P[:, 2] - 1.455) / .05); Q[:, 0] *= 1 + .055 * g[0] * h; low = np.clip((EZ - .03 - Q[:, 2]) / .09, 0, 1) * h; Q[:, 2] -= .009 * g[1] * low; top = np.clip((Q[:, 2] - EZ - .05) / .08, 0, 1); Q[:, 2] += .007 * g[2] * top; return Q
    def add(name, me, skin=False):
        q = bpy.data.objects.new(f'{o.name}_{name}', me); sc.objects.link(q)
        if not skin: q.parent = ar; q.parent_type = 'BONE'; q.parent_bone = 'head'; q.matrix_parent_inverse = kill.inverted()
        parts.append(q); return q
    me = B['head']; P = F._co(me); uv = me.uv_layers.active; vi = np.empty(len(me.loops), np.int32); me.loops.foreach_get('vertex_index', vi); u_ = np.empty(len(me.loops) * 2, np.float32); uv.data.foreach_get('uv', u_); u_ = u_.reshape(-1, 2); UV = np.zeros((len(P), 2)); UV[vi] = u_
    im = next(l.from_node.image for m in me.materials for l in m.node_tree.links if l.to_socket.name == 'Base Color' and l.from_node.type == 'TEX_IMAGE'); X = np.empty(im.size[0] * im.size[1] * 4, np.float32); im.pixels.foreach_get(X); X = X.reshape(im.size[1], im.size[0], 4); t = X[(UV[:, 1] * (im.size[1] - 1)).astype(int) % im.size[1], (UV[:, 0] * (im.size[0] - 1)).astype(int) % im.size[0], :3]; t = np.where(t < .04045, t / 12.92, ((t + .055) / 1.055) ** 2.4)
    nk = (np.abs(P[:, 2] - 1.45) < .02) & (P[:, 1] > -.10); ref = t[nk].mean(0); mat = me.materials[0].copy(); me.materials[0] = mat; b, cs = _tint(mat, np.array(col) / ref)
    P = reshape(P); chin = F._s((P[:, 1] + .118) / .022); w = F._s((1.500 - P[:, 2]) / .045) * chin; Q = P.copy()
    for i in np.where((w > 0) & (P[:, 2] > 1.36))[0]: h, n_, _, _ = bt.find_nearest(Vector(P[i])); Q[i] = P[i] * (1 - w[i]) + np.array(h + n_ * .0010) * w[i]
    fade = F._s((Q[:, 2] - 1.418 - .012 * F._s((-.02 - Q[:, 1]) / .05)) / .022); me.vertices.foreach_set('co', Q.astype(np.float32).ravel()); a = me.attributes.new('fade', 'FLOAT', 'POINT'); a.data.foreach_set('value', fade.astype(np.float32)); me.update()
    K = F.masks(P, EZ, seed, .016)                              # his ears end lower than the other heads': above them hair grows
    nt = mat.node_tree; root = [min(1, c * 1.4 + .006) for c in hair]
    ev = 1 + sum(np.clip(K[k_], 0, 1)[:, None] * (np.array(g_) - 1) for k_, g_ in (('scalp', (1., .87, .74)), ('nose', (.96, 1.20, 1.14)), ('ear', (.95, 1.08, 1.03))))          # measured: his shaved scalp is painted 40 % bluer than his face, his nose and ears redder
    q = me.attributes.new('even', 'FLOAT_COLOR', 'POINT'); q.data.foreach_set('color', np.concatenate([ev, np.ones((len(ev), 1))], 1).astype(np.float32).ravel()); an = nt.nodes.new('ShaderNodeAttribute'); an.attribute_name = 'even'; mx = nt.nodes.new('ShaderNodeMix'); mx.data_type = 'RGBA'; mx.blend_type = 'MULTIPLY'; mx.inputs[0].default_value = 1.; nt.links.new(cs, mx.inputs[6]); nt.links.new(an.outputs['Color'], mx.inputs[7]); cs = mx.outputs[2]
    for nm_, wt_, cl_ in (('beard', .50 + .30 * min(1, beard), [.35 * a_ + .65 * r_ for a_, r_ in zip(np.array(col) * .55, root)]), ('scalp', .86 if cut else .22, root)):
        q = me.attributes.new('h_' + nm_, 'FLOAT', 'POINT'); q.data.foreach_set('value', (K[nm_] * wt_).astype(np.float32)); an = nt.nodes.new('ShaderNodeAttribute'); an.attribute_name = 'h_' + nm_; ns = nt.nodes.new('ShaderNodeTexNoise'); ns.inputs['Scale'].default_value = 900.; tc = nt.nodes.new('ShaderNodeTexCoord'); nt.links.new(tc.outputs['UV'], ns.inputs['Vector']); mu = nt.nodes.new('ShaderNodeMath'); mu.operation = 'MULTIPLY'; ad = nt.nodes.new('ShaderNodeMath'); ad.operation = 'ADD'; ad.inputs[1].default_value = .5; nt.links.new(ns.outputs[0], ad.inputs[0]); nt.links.new(an.outputs['Fac'], mu.inputs[0]); nt.links.new(ad.outputs[0], mu.inputs[1]); mx = nt.nodes.new('ShaderNodeMix'); mx.data_type = 'RGBA'; nt.links.new(mu.outputs[0], mx.inputs[0]); nt.links.new(cs, mx.inputs[6]); mx.inputs[7].default_value = (*cl_, 1); cs = mx.outputs[2]
    nt.links.new(cs, b.inputs['Base Color'])          # the shadow of the beard, and close-cropped hair under the longer
    at = nt.nodes.new('ShaderNodeAttribute'); at.attribute_name = 'fade'; [nt.links.remove(l) for l in list(nt.links) if l.to_socket.name == 'Alpha']; nt.links.new(at.outputs['Fac'], b.inputs['Alpha'])
    bm = bmesh.new(); bm.from_mesh(me); la = bm.verts.layers.float['fade']; bmesh.ops.delete(bm, geom=[v for v in bm.verts if v[la] <= 0 and all(e.other_vert(v)[la] <= 0 for e in v.link_edges)], context='VERTS'); bm.to_mesh(me); bm.free(); me.shade_smooth(); tree = BVHTree.FromPolygons([v.co[:] for v in me.vertices], [tuple(p.vertices) for p in me.polygons]); head = add('head', me, True)
    # it hangs on the same bones as the neck it grows out of
    from mathutils.kdtree import KDTree
    kd = KDTree(len(BP)); [kd.insert(Vector(p), i) for i, p in enumerate(BP)]; kd.balance(); names = {v.index: v.name for v in o.vertex_groups}; G = {n: head.vertex_groups.new(name=n) for n in names.values()}
    for v in me.vertices:
        s_ = float(F._s((v.co.z - 1.455) / .045)); s_ = max(s_, float(F._s((-.105 - v.co.y) / .02)) if v.co.z > 1.42 else 0.); W_ = {'head': s_}
        if s_ < 1:
            near = kd.find_n(v.co, 4); tot = sum(1 / (d + 1e-4) for _, _, d in near)
            for _, i, d in near:
                for e in o.data.vertices[i].groups:
                    if e.group in names: W_[names[e.group]] = W_.get(names[e.group], 0) + (1 - s_) * e.weight * (1 / (d + 1e-4)) / tot
        for n, x in W_.items():
            if x > .002: G.setdefault(n, None) or G.__setitem__(n, head.vertex_groups.new(name=n)); G[n].add([v.index], x, 'REPLACE')
    if fine < .2: d = head.modifiers.new('lod', 'DECIMATE'); d.ratio = .22
    head.parent = ar; m = head.modifiers.new('a', 'ARMATURE'); m.object = ar; m.use_deform_preserve_volume = False
    vg = o.vertex_groups.new(name='keep'); vg.add([int(i) for i in np.where(BP[:, 2] < 1.448)[0]], 1., 'REPLACE'); mk = o.modifiers.new('neck', 'MASK'); mk.vertex_group = 'keep'; mk.threshold = .5
    for s, sx in (('L', 1), ('R', -1)):
        for n in ('eye', 'flesh'):
            e = B[n + s]; c = Vector((sx * .5 * SCALE * 1.69, EY, EZ))
            if n == 'eye':
                e.transform(Matrix.Translation(c) @ Matrix.Rotation(math.radians(gaze[0]), 4, 'Z') @ Matrix.Rotation(math.radians(gaze[1]), 4, 'X') @ Matrix.Translation(-c))
                Pe = F._co(e) - np.array(c); fr = Matrix.Rotation(math.radians(gaze[0]), 4, 'Z') @ Vector((0, -1, 0)); an = np.degrees(np.arccos(np.clip(Pe @ np.array(fr) / np.linalg.norm(Pe, axis=1), -1, 1))); q = e.attributes.new('iris', 'FLOAT', 'POINT'); q.data.foreach_set('value', (1 - F._s((an - 29) / 5)).astype(np.float32))
                m_ = e.materials[0].copy(); e.materials[0] = m_; b_, cs_ = _tint(m_, (.62, .55, .50), False); nt_ = m_.node_tree; mx = cs_.node; at_ = nt_.nodes.new('ShaderNodeAttribute'); at_.attribute_name = 'iris'; c2 = nt_.nodes.new('ShaderNodeMix'); c2.data_type = 'RGBA'; c2.inputs[6].default_value = (.62, .55, .50, 1); c2.inputs[7].default_value = (*((.34, .19, .09), (.26, .14, .07), (.42, .30, .16))[seed % 3], 1); nt_.links.new(at_.outputs['Fac'], c2.inputs[0]); nt_.links.new(c2.outputs[2], mx.inputs[7])
            add(n + s, e)
    if beard > .1:
        for n in [k for k in B if k == 'beard' or k.startswith('wisps')]:
            if n != 'beard' and beard < .9: continue
            e = B[n]; P = reshape(F._co(e)); f = (.16 + .66 * min(1, beard)) * (1 if n == 'beard' else .75)
            if f < 1:
                for i, p in enumerate(P): h, n_, _, d = tree.find_nearest(Vector(p)); P[i] = np.array(h) + (p - np.array(h)) * f if h is not None else p
            e.vertices.foreach_set('co', P.astype(np.float32).ravel()); e.update(); m_ = e.materials[0].copy(); e.materials[0] = m_; _tint(m_, np.clip(np.array(hair) / _mean(m_), .08, 9), False); add(n, e)
    if beard > .1 and fine >= .2 and not RIBBONS and GROWN:      # real hairs out of the jaw and the throat under it, so the beard has roots and no edge
        c = bpy.data.hair_curves.new(o.name + 'whiskers'); S = _whiskers(me, seed, min(1, beard), int(26000 * fine ** .8)); n, k = S.shape[:2]; c.add_curves([k] * n); c.points.foreach_set('position', S.astype(np.float32).ravel()); c.points.foreach_set('radius', np.tile(.000058 / fine ** .5 * np.linspace(1, .3, k), n).astype(np.float32)); c.materials.append(_hair_mat('hair_%s' % '_'.join('%.3f' % q for q in hair), hair)); add('whiskers', c)
    if cut:
        S = _comb(cut, tree, seed, (min(9000, int(45000 * fine ** .8)) if RIBBONS else int(45000 * fine ** .8)) if fine >= .2 else 2600, r); n, k = S.shape[:2]; hm = _hair_mat('hair_%s' % '_'.join('%.3f' % c for c in hair), hair); rad = .000062 / max(fine, .05) ** .5 * (2.2 if fine < .2 else 1.7 if RIBBONS else 1)
        if fine >= .2 and not RIBBONS:
            c = bpy.data.hair_curves.new(o.name + 'hair'); c.add_curves([k] * n); c.points.foreach_set('position', S.astype(np.float32).ravel()); c.points.foreach_set('radius', np.tile(rad * np.linspace(1, .35, k), n).astype(np.float32)); c.materials.append(hm); add('hair', c)
        else:
            D = np.gradient(S, axis=1); N = S - np.array([0, -.04, EZ + .035]); W_ = np.cross(D, N); W_ /= np.linalg.norm(W_, axis=2, keepdims=True) + 1e-9; W_ = W_ * (rad * 1.5 * np.linspace(1, .4, k))[None, :, None]; V = np.stack([S - W_, S + W_], 2).reshape(-1, 3); f = np.array([(2 * i, 2 * i + 1, 2 * i + 3, 2 * i + 2) for i in range(k - 1)]); g_ = bpy.data.meshes.new('hair'); g_.from_pydata(V.tolist(), [], (f[None] + np.arange(n)[:, None, None] * 2 * k).reshape(-1, 4).tolist()); g_.shade_smooth(); g_.materials.append(hm); add('hair', g_)
    return parts

if __name__ == '__main__':
    import sys
    sc = reset(); p = parts(); C = open_eyes(p['head']); [(eyeball(C[s], name='eye' + s), flesh(C[s])) for s in 'LR']
    world_hdri('kloofendal_43d_clear_puresky', .6, 0); sun(38, 40, 3.); sc.render.resolution_x, sc.render.resolution_y, sc.render.resolution_percentage = 900, 560, 100; sc.cycles.samples = 24; sc.render.image_settings.media_type = 'IMAGE'; sc.render.image_settings.file_format = 'PNG'
    for j, (off, ln, tz) in enumerate((((0, -9, 0), 75, 8.2), ((6, -13, 0), 40, 7.8))):
        cam = bpy.data.objects.new('c', bpy.data.cameras.new('c')); sc.collection.objects.link(cam); cam.data.lens = ln; d = Vector(off); cam.location = Vector((.05, -3.2, tz)) + d; cam.rotation_euler = (-d).to_track_quat('-Z', 'Y').to_euler(); sc.camera = cam; sc.render.filepath = f'{sys.argv[1]}/open{j}.png'; bpy.ops.render.render(write_still=True)
