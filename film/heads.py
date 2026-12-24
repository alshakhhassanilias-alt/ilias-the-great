"""The men's heads: a character artist's portrait of a bearded man (Kaitlyn Andrus, CC BY 4.0), its closed eyes opened, brought to the size and place of the film's bodies.
Worked out once and kept in $W/heads. Units after prepare(): metres, looking towards -y, the point between the pupils at (0, ., 0)."""
from lib import *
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

if __name__ == '__main__':
    import sys
    sc = reset(); p = parts(); C = open_eyes(p['head']); [(eyeball(C[s], name='eye' + s), flesh(C[s])) for s in 'LR']
    world_hdri('kloofendal_43d_clear_puresky', .6, 0); sun(38, 40, 3.); sc.render.resolution_x, sc.render.resolution_y, sc.render.resolution_percentage = 900, 560, 100; sc.cycles.samples = 24; sc.render.image_settings.media_type = 'IMAGE'; sc.render.image_settings.file_format = 'PNG'
    for j, (off, ln, tz) in enumerate((((0, -9, 0), 75, 8.2), ((6, -13, 0), 40, 7.8))):
        cam = bpy.data.objects.new('c', bpy.data.cameras.new('c')); sc.collection.objects.link(cam); cam.data.lens = ln; d = Vector(off); cam.location = Vector((.05, -3.2, tz)) + d; cam.rotation_euler = (-d).to_track_quat('-Z', 'Y').to_euler(); sc.camera = cam; sc.render.filepath = f'{sys.argv[1]}/open{j}.png'; bpy.ops.render.render(write_still=True)
