"""Real things, cut out of CC0 scans and re-seated so the shots can use them: a wheelwright's wheel, a felled log, weathered boards."""
from lib import *
import assets as A
from shots_const import np_fbm
_C = {}
def _parts(src, **k):
    o = real_model('src', src, **k); me = o.data; n = len(me.vertices); co = np.zeros(n * 3); me.vertices.foreach_get('co', co); return o, co.reshape(-1, 3)
def _cut(o, co, keep, name):
    """the faces whose corners are all kept, with their UVs, at the new coordinates"""
    me = o.data.copy(); me.name = name; me.vertices.foreach_set('co', np.asarray(co, np.float32).ravel()); bm = bmesh.new(); bm.from_mesh(me); bm.verts.ensure_lookup_table(); bmesh.ops.delete(bm, geom=[v for v in bm.verts if not keep[v.index]], context='VERTS'); bm.to_mesh(me); bm.free(); me.update(); return me
def _new(name, me): o = bpy.data.objects.new(name, me); bpy.context.scene.collection.objects.link(o); return o
def _done(o): bpy.data.objects.remove(o)

def wheel_mesh(debug=False):
    """the near wheel of an old gun carriage (Wirtualne Muzea Malopolski, CC0), axle along y, radius 1"""
    if 'wheel' in _C: return _C['wheel']
    o, co = _parts(A.objaverse('guncarriage')); z1 = co[:, 2]; body = z1 > -.86; top = co[body & (z1 > .86) & (co[:, 1] < 9.2)]
    m = top.mean(0); a = top[np.argmin(np.abs(top[:, 0] - top[:, 0].min()))]; best = None
    P = co[body]
    for th in np.radians(np.arange(0, 180, 1.)):               # the axle direction: seen along it both rims are thin discs
        w = P[:, 0] * math.cos(th) + P[:, 1] * math.sin(th); h, e = np.histogram(w, 160); s = np.sort(h)[-14:].sum()
        if best is None or s > best[0]: best = (s, th)
    th = best[1]; w = co[:, 0] * math.cos(th) + co[:, 1] * math.sin(th); u = -co[:, 0] * math.sin(th) + co[:, 1] * math.cos(th)
    hi = body & (z1 > .80); W0 = w[hi]; mid = (W0.min() + W0.max()) / 2; side = W0 < mid; wc = np.median(W0[side]); sel = body & (np.abs(w - wc) < .20); R = (z1[sel].max() - z1[sel].min()) / 2; zc = (z1[sel].max() + z1[sel].min()) / 2; rim = sel & (np.abs(z1 - zc) < .1 * R); us = u[sel & (np.abs(w - wc) < .07)]; uc = np.median(u[hi & (np.abs(w - wc) < .15)]) if 1 else 0
    for _ in range(6): q = np.hypot(u - uc, z1 - zc); rr = sel & (q > .84 * R) & (q < 1.06 * R); A_ = np.stack([u[rr], z1[rr], np.ones(rr.sum())], 1); s = np.linalg.lstsq(A_, u[rr] ** 2 + z1[rr] ** 2, rcond=None)[0]; uc, zc = s[0] / 2, s[1] / 2
    X = np.stack([u - uc, w - wc, z1 - zc], 1); E3 = np.eye(3); c0 = np.zeros(3); n = np.array([0, 1., 0]); R = 1.
    for it in range(14):                                       # the old wheel leans: find its true plane, centre and radius
        d = (X - c0) @ n; e1 = np.cross(n, [0, 0, 1.]); e1 /= np.linalg.norm(e1); e2 = np.cross(n, e1) * -1; a = (X - c0) @ e1; b = (X - c0) @ e2; q = np.hypot(a, b); tol = max(.09, .22 - .02 * it); rr = body & (q > .86 * R) & (q < 1.05 * R) & (np.abs(d) < tol); Y = X[rr]; bn = ((np.arctan2(b[rr], a[rr]) + math.pi) / 6.2832 * 36).astype(int) % 36
        mids = np.array([(Y[bn == k][np.argmin(d[rr][bn == k])] + Y[bn == k][np.argmax(d[rr][bn == k])]) / 2 for k in range(36) if (bn == k).sum() > 5]); g = mids.mean(0); n1 = np.linalg.svd(mids - g)[2][2]; n = n1 * np.sign(n1[1]); c0 = c0 + n * ((g - c0) @ n)
        A_ = np.stack([a[rr], b[rr], np.ones(rr.sum())], 1); t = np.linalg.lstsq(A_, a[rr] ** 2 + b[rr] ** 2, rcond=None)[0]; c0 = c0 + e1 * t[0] / 2 + e2 * t[1] / 2; R = 1.0 * np.percentile(np.hypot(a[rr] - t[0] / 2, b[rr] - t[1] / 2), 97)
    d = (X - c0) @ n; e1 = np.cross(n, [0, 0, 1.]); e1 /= np.linalg.norm(e1); e2 = np.cross(e1, n); a = (X - c0) @ e1; b = (X - c0) @ e2; q = np.hypot(a, b); keep = body & (q < 1.03 * R) & (q > .098 * R) & ((np.abs(d) < .125 * R) | ((q < .24 * R) & (np.abs(d) < .30 * R)))
    th = np.arctan2(b, a); rr = q / R; bn = ((th + math.pi) / 6.28319 * 240).astype(int) % 240; on = keep & (np.abs(d) < .125 * R) & (rr > .90); env = np.array([rr[on & (bn == i)].max() if (on & (bn == i)).any() else np.nan for i in range(240)]); env = np.where(np.isnan(env), np.nanmedian(env), env); env = np.convolve(np.r_[env[-2:], env, env[:2]], np.ones(5) / 5, 'valid')      # a tread worn round again: the scan's steps and gaps are drawn out to one circle
    ea = np.interp((th + math.pi) / 6.28319 * 240 - .5, np.arange(-1, 241), np.r_[env[-1], env, env[0]]); T_ = .992 + .0025 * np.sin(3 * th + 1) + .0015 * np.sin(11 * th); u_ = np.clip((rr - .84) / np.maximum(ea - .84, .02), 0, 1); r2 = np.where(rr > .84, .84 + u_ * (T_ - .84), rr); g_ = np.where(keep, r2 / np.maximum(rr, 1e-6), 1.); a = a * g_; b = b * g_
    me = _cut(o, np.stack([a / R, d / R, b / R], 1), keep, 'wheel'); _done(o); _C['wheel'] = me; return me

def wheel_mat(name, tint=(.8, .7, .6), val=1.):
    """the paint of the scan is taken off: bare wood whose grain runs along the spokes and round the rim, iron on the tread"""
    m, nt, b, out = material(name); g = nt.add('ShaderNodeTexCoord').outputs['Object']; s = nt.add('ShaderNodeSeparateXYZ', {0: g}); r = nt.math('SQRT', nt.math('ADD', nt.math('MULTIPLY', s.outputs[0], s.outputs[0]), nt.math('MULTIPLY', s.outputs[2], s.outputs[2]))); a = nt.math('ARCTAN2', s.outputs[2], s.outputs[0])
    rim = nt.maprange(r, .815, .825, 0, 1); hub = nt.maprange(r, .20, .21, 1, 0); tex = A.ph_tex('rough_wood')
    al = nt.math('ADD', nt.math('MULTIPLY', a, nt.maprange(rim, 0, 1, .16, .9)), 0.); seg = nt.math('MULTIPLY', nt.math('FLOOR', nt.math('MULTIPLY', a, 6 / 6.28318)), .37); v1 = nt.add('ShaderNodeCombineXYZ', {1: nt.math('ADD', al, seg), 0: nt.math('ADD', r, s.outputs[1]), 2: 0.}).outputs[0]; sp = nt.math('MULTIPLY', nt.math('FLOOR', nt.math('MULTIPLY', a, 12 / 6.28318)), .29); v2 = nt.add('ShaderNodeCombineXYZ', {1: nt.math('ADD', r, sp), 0: nt.math('ADD', nt.math('MULTIPLY', a, .5), s.outputs[1]), 2: 0.}).outputs[0]
    v = nt.mix(nt.math('MAXIMUM', rim, 0.), v2, v1); v = nt.add('ShaderNodeVectorMath', {0: v, 1: (1., 1., 1.)}).outputs[0]
    def im(k, nc=False): t = nt.add('ShaderNodeTexImage', {0: v}); t.image = bpy.data.images.load(tex[k], check_existing=True); t.image.colorspace_settings.name = 'Non-Color' if nc else 'sRGB'; return t.outputs[0]
    n = nt.noise(g, 3., 6, .65); c = nt.mix(1., im('diff'), (*[q * val for q in tint], 1), 'MULTIPLY'); f = nt.maprange(n, .3, .7, .55, 1.25); c = nt.mix(1., c, nt.add('ShaderNodeCombineColor', {0: f, 1: f, 2: f}).outputs[0], 'MULTIPLY'); mud = nt.math('MULTIPLY', nt.maprange(r, .72, 1., 0, .75), nt.maprange(nt.noise(g, 7., 6, .7), .35, .6, 0, 1)); c = nt.mix(mud, c, (.20, .15, .10, 1)); ir = nt.maprange(r, .985, .992, 0, 1); c = nt.mix(ir, c, (.13, .10, .08, 1))
    nt.set(b, 'Base Color', c); nt.set(b, 'Roughness', nt.maprange(ir, 0, 1, .85, .5)); nt.set(b, 'Specular IOR Level', .3); nt.set(b, 'Normal', nt.add('ShaderNodeBump', {'Height': im('disp', True), 'Strength': .9, 'Distance': .008}).outputs[0]); return m

def cartwheel(name, R, mat, wide=1.):
    me = wheel_mesh().copy(); me.materials.clear(); me.materials.append(mat); me.polygons.foreach_set('material_index', [0] * len(me.polygons)); me.shade_smooth(); o = _new(name, me); o.scale = (R, R * wide, R); return o

def log(name, r, L, turn=0.):
    """a piece of a fallen tree (Poly Haven), straightened and evened out so that it can roll; it lies along z"""
    if 'log' not in _C:
        o, co = _parts('dead_tree_trunk_02'); ax = int(np.argmax(np.ptp(co, axis=0))); x = co[:, ax]; o_ = [i for i in range(3) if i != ax]; best = None
        for x0 in np.linspace(x.min(), x.max() - 1.2, 30):                                     # the straightest, evenest stretch
            rs = []; cs = []
            for k in range(12):
                q = co[(x >= x0 + k * .1) & (x < x0 + k * .1 + .1)][:, o_]
                if len(q) < 30: rs = [9, 0]; break
                c = (q.max(0) + q.min(0)) / 2; cs.append(c); rs.append(np.percentile(np.linalg.norm(q - c, axis=1), 60))
            v = np.std(rs) / np.mean(rs)
            if best is None or v < best[0]: best = (v, x0)
        x0 = best[1]; keep = (x >= x0) & (x <= x0 + 1.2); X = np.linspace(x0, x0 + 1.2, 13); C = []; Rr = []
        for k in X: q = co[np.abs(x - k) < .06][:, o_]; c = (q.max(0) + q.min(0)) / 2; C.append(c); Rr.append(np.percentile(np.linalg.norm(q - c, axis=1), 80))
        C = np.array(C); p = np.stack([co[:, o_[0]] - np.interp(x, X, C[:, 0]), co[:, o_[1]] - np.interp(x, X, C[:, 1])], 1) / np.interp(x, X, Rr)[:, None]; d = np.linalg.norm(p, axis=1); f = np.where(d > 1.10, (1.10 + (d - 1.10) * .1) / np.maximum(d, 1e-6), 1.); f = np.where((d < .9) & (d > .5), (.9 - (.9 - d) * .45) / np.maximum(d, 1e-6), f); p *= f[:, None]
        me = _cut(o, np.stack([p[:, 0], p[:, 1], (x - x0) / 1.2 - .5], 1), keep, 'log'); _done(o)
        bm = bmesh.new(); bm.from_mesh(me); e = [q for q in bm.edges if q.is_boundary]; bmesh.ops.holes_fill(bm, edges=e, sides=0); bmesh.ops.triangulate(bm, faces=[f for f in bm.faces if len(f.verts) > 8]); bm.to_mesh(me); bm.free(); _C['log'] = me
    me = _C['log'].copy(); a = math.radians(turn); c_, s_ = math.cos(a), math.sin(a); co = np.zeros(len(me.vertices) * 3); me.vertices.foreach_get('co', co); co = co.reshape(-1, 3); me.vertices.foreach_set('co', np.stack([(co[:, 0] * c_ - co[:, 1] * s_) * r, (co[:, 0] * s_ + co[:, 1] * c_) * r, co[:, 2] * L], 1).astype(np.float32).ravel()); me.update(); return _new(name, me)

def boards():
    """the separate boards of a weathered table (Poly Haven): unit boxes, longest side along x, thinnest along z"""
    if 'boards' in _C: return _C['boards']
    o, co = _parts('wooden_picnic_table'); bm = bmesh.new(); bm.from_mesh(o.data); bm.verts.ensure_lookup_table(); lab = -np.ones(len(co), int); k = 0; B = []
    for s in bm.verts:
        if lab[s.index] >= 0: continue
        st = [s]; lab[s.index] = k
        while st:
            for e in st.pop().link_edges:
                for n in e.verts:
                    if lab[n.index] < 0: lab[n.index] = k; st.append(n)
        k += 1
    bm.free()
    for i in range(k):
        q = co[lab == i]; s = np.ptp(q, axis=0); od = np.argsort(-s)
        if s[od[0]] > 1.2 and s[od[2]] > .005 and (np.sort(s)[0] < .12) and od[0] in (0, 1): B.append((i, od, q.min(0), s))
    out = []
    for i, od, lo, s in B:
        p = (co - lo) / np.maximum(s, 1e-6) - .5; p = p[:, od]; f = 1 if np.linalg.det(np.eye(3)[:, od]) > 0 else -1; p[:, 1] *= f; out.append((_cut(o, p, lab == i, f'board{i}'), s[od]))
    for m in o.data.materials:                                  # greyed by weather
        nt = m.node_tree; b = next(n for n in nt.nodes if n.type == 'BSDF_PRINCIPLED'); l = b.inputs['Base Color'].links
        if l: h = nt.nodes.new('ShaderNodeHueSaturation'); h.inputs['Saturation'].default_value = .62; h.inputs['Value'].default_value = 1.05; f = l[0].from_socket; nt.links.new(f, h.inputs['Color']); nt.links.new(h.outputs[0], b.inputs['Base Color'])
    _done(o); _C['boards'] = out; return out

def board(name, lo, hi, k=0, worn=.004):
    """a real board, brought to size between two corners; long ones keep their grain"""
    B = boards(); me = B[k % len(B)][0].copy(); lo, hi = Vector(lo), Vector(hi); s = hi - lo; od = sorted(range(3), key=lambda i: -s[i]); co = np.zeros(len(me.vertices) * 3); me.vertices.foreach_get('co', co); co = co.reshape(-1, 3); out = np.zeros_like(co)
    for a, i in enumerate(od): out[:, i] = co[:, a] * s[i] * (-1 if (k >> a) & 1 and a < 2 else 1)
    if (np.linalg.det(np.eye(3)[:, od]) < 0) ^ bool(k & 1) ^ bool((k >> 1) & 1): me.flip_normals()
    me.vertices.foreach_set('co', out.astype(np.float32).ravel()); me.update(); o = _new(name, me); o.location = (lo + hi) / 2; m = o.modifiers.new('s', 'SUBSURF'); m.subdivision_type = 'SIMPLE'; m.levels = m.render_levels = 3; t = bpy.data.textures.get('worn') or bpy.data.textures.new('worn', 'CLOUDS'); t.noise_scale = .16; d = o.modifiers.new('d', 'DISPLACE'); d.texture = t; d.texture_coords = 'GLOBAL'; d.strength = worn; d.mid_level = .5; return o

ROCKS = ('rock_07', 'namaqualand_boulder_03', 'namaqualand_boulder_04', 'namaqualand_boulder_05', 'namaqualand_boulder_06')
def pale(mats, sat=.62, val=1.28, tint=(1.05, 1., .86)):
    """a brown boulder becomes travertine: same relief, same stains, paler stone"""
    for m in mats:
        nt = m.node_tree; b = next(n for n in nt.nodes if n.type == 'BSDF_PRINCIPLED'); l = b.inputs['Base Color'].links
        if l: f = l[0].from_socket; g = nt.nodes.new('ShaderNodeGamma'); g.inputs[1].default_value = .62; h = nt.nodes.new('ShaderNodeHueSaturation'); h.inputs['Saturation'].default_value = sat; h.inputs['Value'].default_value = val; x = nt.nodes.new('ShaderNodeMix'); x.data_type = 'RGBA'; x.blend_type = 'MULTIPLY'; x.inputs[0].default_value = 1.; x.inputs[7].default_value = (*tint, 1); nt.links.new(f, g.inputs[0]); nt.links.new(g.outputs[0], h.inputs['Color']); nt.links.new(h.outputs[0], x.inputs[6]); nt.links.new(x.outputs[2], b.inputs['Base Color'])

def _whole(me, at=.34):
    """scans have no underside: cut the stone above its foot and close it with its own mirror image"""
    z = np.zeros(len(me.vertices) * 3); me.vertices.foreach_get('co', z); z = z.reshape(-1, 3)[:, 2]; h = float(np.percentile(z, .5) + at * np.ptp(np.percentile(z, [.5, 99.5]))); bm = bmesh.new(); bm.from_mesh(me)
    bmesh.ops.bisect_plane(bm, geom=bm.verts[:] + bm.edges[:] + bm.faces[:], plane_co=(0, 0, h), plane_no=(0, 0, 1), clear_inner=True); seen = set(); best = []
    for v in bm.verts:                                         # one stone only, not the crumbs round it
        if v in seen: continue
        st = [v]; seen.add(v); c = [v]
        while st:
            for e in st.pop().link_edges:
                for q in e.verts:
                    if q not in seen: seen.add(q); st.append(q); c.append(q)
        if len(c) > len(best): best = c
    bs = set(best); bmesh.ops.delete(bm, geom=[v for v in bm.verts if v not in bs], context='VERTS'); g = bmesh.ops.duplicate(bm, geom=bm.verts[:] + bm.edges[:] + bm.faces[:])['geom']; nf = [q for q in g if isinstance(q, bmesh.types.BMFace)]
    for q in g:
        if isinstance(q, bmesh.types.BMVert): q.co.z = h - (q.co.z - h) * .8
    bmesh.ops.reverse_faces(bm, faces=nf); bmesh.ops.remove_doubles(bm, verts=[v for v in bm.verts if abs(v.co.z - h) < 1e-5], dist=1e-5); bm.to_mesh(me); bm.free(); me.update()

def hewn(name, k, size, square=.66, low=.72):
    """a scanned boulder, and the same boulder knocked square with a pick: (block of the given size, loose rock about 1 across). Meshes only."""
    o = real_model('rk', ROCKS[k % len(ROCKS)], res='1k'); me = o.data; _whole(me); co = np.zeros(len(me.vertices) * 3); me.vertices.foreach_get('co', co); co = co.reshape(-1, 3); lo, hi = np.percentile(co, 1, axis=0), np.percentile(co, 99, axis=0); p = (co - (lo + hi) / 2) / ((hi - lo) / 2); od = np.argsort(np.argsort(-(hi - lo))); want = np.argsort(np.argsort(-np.array(size))); P = [int(np.where(od == q)[0][0]) for q in want]; p = p[:, P]
    if np.linalg.det(np.eye(3)[:, P]) < 0: p[:, 0] *= -1
    pale(me.materials); me.materials  # one paler stone for both
    d = np.linalg.norm(p, axis=1, keepdims=True); u = p / np.maximum(d, 1e-6); box = u / np.abs(u).max(1, keepdims=True); q = 22.; sup = u / (np.abs(u) ** q).sum(1, keepdims=True) ** (1 / q); from_ = np.clip(d / np.maximum((np.linalg.norm(sup, axis=1, keepdims=True)), 1e-6), low, 1.06); b = sup * (square + (1 - square) * from_); blk = me.copy(); blk.name = name; blk.vertices.foreach_set('co', (b * np.array(size) / 2).astype(np.float32).ravel()); blk.update(); blk.shade_smooth()
    raw = me.copy(); raw.name = name + 'raw'; raw.vertices.foreach_set('co', ((co - (lo + hi) / 2) / (hi - lo).max()).astype(np.float32).ravel()); raw.update(); _done(o); return blk, raw

def weather(mats, tint):
    """one more wash of colour over stones that have stood outside"""
    for m in set(mats):
        nt = m.node_tree; b = next(n for n in nt.nodes if n.type == 'BSDF_PRINCIPLED'); f = b.inputs['Base Color'].links[0].from_socket; x = nt.nodes.new('ShaderNodeMix'); x.data_type = 'RGBA'; x.blend_type = 'MULTIPLY'; x.inputs[0].default_value = 1.; x.inputs[7].default_value = (*tint, 1); nt.links.new(f, x.inputs[6]); nt.links.new(x.outputs[2], b.inputs['Base Color'])

def _rod(src, z0, z1, L, r, name, flip=False, splay=0., nib=0.):
    """the straight length of a scanned tool between two heights, trued along its own axis, brought to length L and half-width r, both ends closed; lies along z about its middle"""
    o, co = _parts(src); bm = bmesh.new(); bm.from_mesh(o.data)
    for h, n in ((z0, 1), (z1, -1)):
        cut = bmesh.ops.bisect_plane(bm, geom=bm.verts[:] + bm.edges[:] + bm.faces[:], plane_co=(0, 0, h), plane_no=(0, 0, n), clear_inner=True)['geom_cut']; e = [q for q in cut if isinstance(q, bmesh.types.BMEdge)]
        if e: bmesh.ops.holes_fill(bm, edges=e, sides=0)
    zs = np.linspace(z0, z1, 40)
    for h in zs[1:-1]: bmesh.ops.bisect_plane(bm, geom=bm.verts[:] + bm.edges[:] + bm.faces[:], plane_co=(0, 0, h), plane_no=(0, 0, 1))
    me = o.data.copy(); bm.to_mesh(me); bm.free(); co = np.zeros(len(me.vertices) * 3); me.vertices.foreach_get('co', co); co = co.reshape(-1, 3); c = []; w = []
    for h in zs: q = co[np.abs(co[:, 2] - h) < 1e-4][:, :2]; c.append((q.min(0) + q.max(0)) / 2 if len(q) else c[-1]); w.append(np.ptp(q, axis=0).max() / 2 if len(q) else w[-1])
    c = np.array(c); k = r / np.median(w); u = (co[:, 2] - z0) / (z1 - z0); u = 1 - u if flip else u; x = (co[:, 0] - np.interp(co[:, 2], zs, c[:, 0])) * k; y = (co[:, 1] - np.interp(co[:, 2], zs, c[:, 1])) * k; s = 1 + splay * np.clip((u - .965) / .035, 0, 1) ** 2; x = x * (1 - nib * np.clip(1 - u / .16, 0, 1) ** .8)
    me.vertices.foreach_set('co', np.stack([x * s, y * s, (u - .5) * L], 1).astype(np.float32).ravel()); me.update(); _done(o)
    if flip: me.flip_normals()
    q = _new(name, me); m = q.modifiers.new('b', 'BEVEL'); m.width = r * .10; m.segments = 2; m.limit_method = 'ANGLE'; return q

def chisel(L=.27, r=.0095): return _rod('crowbar_01', -.292, -.02, L, r, 'chisel', splay=.38, nib=.55)
def handle(L=.36, r=.0150): return _rod('picke_dirty_01', .06, .56, L, r, 'handle')

def mallet(mat, R=.046, H=.12):
    """a turned beech head after years of hitting iron: bellied, its rims broomed over, dents where the chisel lands"""
    n, m = 96, 56; V = []; F = []
    for k in range(m + 1):
        z = (k / m - .5) * H
        for i in range(n): a = 6.2832 * i / n; e = min(1, (H / 2 - abs(z)) / .010); r = R * (1 + .045 * math.cos(math.pi * z / H) - .11 * (1 - e) ** 2.2 + .02 * (1 - abs(1 - 2 * e))); V.append((r * math.cos(a), r * math.sin(a), z))
    F += [(k * n + i, k * n + (i + 1) % n, (k + 1) * n + (i + 1) % n, (k + 1) * n + i) for k in range(m) for i in range(n)]
    for sg, base in ((-1, 0), (1, m * n)):
        prev = list(range(base, base + n))
        for q in range(1, 13):
            f = 1 - q / 13; ring = []
            for i in range(n): x, y, _ = V[base + i]; ring.append(len(V)); V.append((x * f, y * f, sg * (H / 2 - .006 * (1 - f ** 2) ** 1.5)))
            F += [((prev[i], prev[(i + 1) % n], ring[(i + 1) % n], ring[i]) if sg > 0 else (prev[i], ring[i], ring[(i + 1) % n], prev[(i + 1) % n])) for i in range(n)]; prev = ring
        F.append(tuple(prev if sg > 0 else prev[::-1]))
    P = np.array(V); from shots_a import np_fbm; d = .0022 * np_fbm(P[:, 0] * 38 + P[:, 2] * 9, P[:, 1] * 38 + P[:, 2] * 13, 5, 4, 1.); rr = np.linalg.norm(P[:, :2], axis=1, keepdims=True); P[:, :2] += P[:, :2] / np.maximum(rr, 1e-6) * d[:, None]; P[:, 2] += np.sign(P[:, 2]) * np.where(rr[:, 0] < R * .9, d, 0); return mesh('mallet', P.tolist(), F, mat, True)

def posters(paper):
    """Seven bills somebody pasted up, printed here (type set with free fonts on a scanned paper), as (image path, aspect)."""
    import os; from PIL import Image, ImageDraw, ImageFont, ImageFilter
    D = f'{A.CACHE}/gen'; os.makedirs(D, exist_ok=True); FB = '/usr/share/fonts/truetype/'; ft = lambda n, z: ImageFont.truetype(FB + n, z)
    SB, SR_, HB = 'liberation/LiberationSerif-Bold.ttf', 'liberation/LiberationSerif-Italic.ttf', 'freefont/FreeSansBold.ttf'
    W, H = 520, 740; r = np.random.default_rng(8); pp = np.asarray(Image.open(paper).convert('L').resize((W, H)), np.float32); pp = pp / pp.mean(); out = []
    JOB = [('TEATRO|POPOLARE', 'stagione 1961', 'venerd\u00ec ore 21', (.80, .72, .55), (.42, .07, .05), 0), ('FESTA|DE\u2019 NOANTRI', 'Trastevere', '16 \u2013 30 luglio', (.62, .13, .08), (.86, .78, .60), 1), ('CONCERTO', 'orchestra d\u2019archi', 'ingresso libero', (.13, .25, .34), (.86, .80, .66), 2),
           ('AFFITTASI', 'camera con vista', 'rivolgersi al portiere', (.84, .81, .72), (.06, .055, .05), 3), ('CIRCO', 'due spettacoli al giorno', 'piazzale Clodio', (.80, .60, .17), (.45, .07, .05), 1), ('LIBRI|USATI', 'compro e vendo', 'ogni domenica', (.74, .70, .60), (.10, .19, .28), 0), ('GRAN|BALLO', 'sul Tevere', 'sabato notte', (.16, .28, .22), (.88, .78, .52), 2)]
    for i, (big, mid, low, bg, ink, kind) in enumerate(JOB):
        fn = f'{D}/poster{i}.png'; out.append(fn)
        im = Image.new('RGB', (W, H), tuple(int(255 * c ** (1 / 2.2)) for c in bg)); d = ImageDraw.Draw(im); k = tuple(int(255 * c ** (1 / 2.2)) for c in ink); d.rectangle((22, 22, W - 22, H - 22), outline=k, width=6)
        y = 60
        for ln in big.split('|'):
            z = 200
            while ft(SB if kind % 2 == 0 else HB, z).getlength(ln) > W - 90: z -= 2
            f = ft(SB if kind % 2 == 0 else HB, z); d.text((W / 2, y), ln, font=f, fill=k, anchor='ma'); y += int(z * 1.02) + 8
        c = (W // 2, int((y + H - 150) / 2)); R = max(40, (H - 150 - y) // 2 - 16)
        if kind == 0: [d.line((c[0] - 150, c[1] + o, c[0] + 150, c[1] + o), fill=k, width=w_) for o, w_ in ((-R // 2, 3), (R // 2, 3))]; d.text(c, '\u2726', font=ft('dejavu/DejaVuSans-Bold.ttf', max(40, R)), fill=k, anchor='mm')
        elif kind == 1: [d.polygon([c, (c[0] + R * 1.5 * math.cos(a), c[1] + R * math.sin(a)), (c[0] + R * 1.5 * math.cos(a + .13), c[1] + R * math.sin(a + .13))], fill=k) for a in np.arange(24) * math.pi / 12]
        elif kind == 2: [d.ellipse((c[0] - q, c[1] - q, c[0] + q, c[1] + q), outline=k, width=max(4, R // 11)) for q in range(R // 5, R, max(8, R // 5))]
        else: [d.line((70, c[1] + o, W - 70 - (o * 37) % 90, c[1] + o), fill=k, width=5) for o in range(-R + 10, R, 26)]
        for tx, yy, z in ((mid, H - 142, 46), (low, H - 86, 36)):
            while ft(SR_, z).getlength(tx) > W - 80: z -= 1
            d.text((W / 2, yy), tx, font=ft(SR_, z), fill=k, anchor='ma')
        a = np.asarray(im.filter(ImageFilter.GaussianBlur(.8)), np.float32) / 255; U, V = np.meshgrid(np.linspace(0, 3, W), np.linspace(0, 4.2, H)); wear = np.clip(np_fbm(U * 1.2, V * 1.2, 90 + i, 6, 1.) * .5 + .5, 0, 1)[..., None]; fade = a.mean((0, 1)) * .4 + np.array([.62, .57, .47]) * .6
        a = a * (1 - .42 * wear) + fade * .42 * wear; a *= np.clip(pp, .6, 1.25)[..., None] ** .8; run = np.clip(np_fbm(U * 5, V * .35, 120 + i, 5, 1.) - .25, 0, 1)[..., None]; a *= 1 - .45 * run; Image.fromarray((np.clip(a, 0, 1) * 255).astype(np.uint8)).save(fn)
    return out

def poster_mesh(name, img, x, z, w, h, y, rot, seed, tear=.5):
    """one sheet, blistered by its paste, its corners gone"""
    m, nt, b, o_ = material(name); im = nt.add('ShaderNodeTexImage'); im.image = bpy.data.images.load(img, check_existing=True); uvn = nt.add('ShaderNodeUVMap'); nt.set(im, 'Vector', uvn.outputs[0]); nt.set(b, 'Base Color', im.outputs['Color']); nt.set(b, 'Roughness', .85); nt.set(b, 'Specular IOR Level', .2)
    nx, ny = 90, 128; U, V = np.meshgrid(np.linspace(0, 1, nx), np.linspace(0, 1, ny), indexing='ij'); q = np_fbm(U * 3, V * 4, seed, 5, 1.); cr = np.abs(np_fbm(U * 2.2 + 5, V * 1.2, seed + 1, 4, 1.)); lift = .0022 * np.clip(q, -.6, 1) + .0035 * np.clip(.10 - cr, 0, 1) / .10
    corner = np.minimum(np.minimum(U, 1 - U) * w, 9) + np.minimum(np.minimum(V, 1 - V) * h, 9); e = np.minimum(np.minimum(U, 1 - U) * w, np.minimum(V, 1 - V) * h); lift = lift + .010 * np.exp(-corner / .035) * (np.sin(seed * 3. + 9 * U) > -.3); X = (U - .5) * w; Z = (V - .5) * h; c, s = math.cos(rot), math.sin(rot)
    P = np.stack([x + X * c - Z * s, y - np.maximum(lift, -.0005), z + X * s + Z * c], -1).reshape(-1, 3); from shots_a import gridfaces; F = np.array(gridfaces(nx, ny)); gone = (e + corner * .35 < tear * .035 * np.clip(1 + 2.2 * np_fbm(U * 6, V * 8, seed + 2, 5, 1.), 0, 3)).ravel(); F = F[~gone[F].any(1)]
    ob = mesh(name, P.tolist(), [tuple(int(i) for i in f) for f in F], m, True); uv = ob.data.uv_layers.new(name='UVMap'); li = np.empty(len(ob.data.loops), np.int32); ob.data.loops.foreach_get('vertex_index', li); uv.data.foreach_set('uv', np.stack([U.ravel()[li], V.ravel()[li]], 1).astype(np.float32).ravel()); return ob

def _trim(me, keep):
    """throw away every face with a point where keep(co) is False"""
    bm = bmesh.new(); bm.from_mesh(me); co = np.array([v.co for v in bm.verts]); k = keep(co); bmesh.ops.delete(bm, geom=[v for v, a in zip(bm.verts, k) if not a], context='VERTS'); bm.to_mesh(me); bm.free(); me.update()

def _moved(o, f):
    me = o.data; co = np.zeros(len(me.vertices) * 3); me.vertices.foreach_get('co', co); me.vertices.foreach_set('co', np.asarray(f(co.reshape(-1, 3))).ravel()); me.update(); me.shade_smooth(); return o

def spout(r=.018, L=.245):
    """a cast bronze water spout: the turned, open muzzle of a real modelled gun barrel, its own wear kept and turned to old bronze.  Lip at y = 0, the open end towards -Y, r = radius of the bore"""
    o = real_model('cannella', 'cannon_01', only=lambda q: 'barrel' in q.name); k = r / .072; bm = bmesh.new(); bm.from_mesh(o.data); bmesh.ops.bisect_plane(bm, geom=bm.verts[:] + bm.edges[:] + bm.faces[:], plane_co=(0, -1.618 + L / k, 0), plane_no=(0, 1, 0), clear_outer=True); bm.to_mesh(o.data); bm.free()
    _moved(o, lambda c: np.stack([c[:, 0] * k, (c[:, 1] + 1.618) * k, (c[:, 2] - .65288) * k], 1))
    m = o.data.materials[0].copy(); o.data.materials[0] = m; nt = NT(m.node_tree); b = next(n for n in nt.n if n.type == 'BSDF_PRINCIPLED'); src = b.inputs['Base Color'].links[0].from_socket; lum = nt.add('ShaderNodeRGBToBW', {0: src}).outputs[0]
    col = nt.mix(nt.maprange(lum, .02, .22, 0, 1, True), (.085, .050, .022, 1), (.50, .315, .125, 1)); gr = nt.noise(coords(nt, 'Object'), 38., 5, .62)                       # bronze gone brown, rubbed bright where hands and water go, green in the hollows
    col = nt.mix(nt.maprange(gr, .54, .70, 0, .62, True), col, (.105, .165, .115, 1)); nt.set(b, 'Base Color', col); nt.set(b, 'Metallic', nt.maprange(gr, .54, .70, .95, .35, True)); return o

def pickaxe(iron, L=.88):
    """a real pick: the museum scan of an ancient one (as iron) on a real, worn hammer handle.  Handle along +Z from 0 to L, the point towards -Y"""
    k = .0072; hd = real_model('pick', A.objaverse('pickaxe'), mat=iron); bm = bmesh.new(); bm.from_mesh(hd.data); bmesh.ops.remove_doubles(bm, verts=bm.verts[:], dist=1e-4); bm.to_mesh(hd.data); bm.free(); m = hd.modifiers.new('d', 'DECIMATE'); m.ratio = 3000 / len(hd.data.polygons); bpy.context.view_layer.update()
    me = bpy.data.meshes.new_from_object(hd.evaluated_get(bpy.context.evaluated_depsgraph_get())); hd.modifiers.clear(); hd.data = me
    _moved(hd, lambda c: np.stack([-(c[:, 1] + 7.7) * k, -(c[:, 0] + 5.8) * k, -(c[:, 2] + 1.3) * k + L - .055], 1))
    ha = real_model('handle', 'wooden_hammer_01', res='1k'); _trim(ha.data, lambda c: c[:, 2] < .098)
    def f(c):
        u = (c[:, 2] + .124) / .222; r = c[:, :2] - (np.median(c[:, 0]), np.median(c[:, 1])); r = r / np.abs(r).max(0) * (.017, .0215); w = np.clip((u - .84) / .12, 0, 1); w = (w * w * (3 - 2 * w))[:, None]; a = np.maximum(np.linalg.norm(r, axis=1, keepdims=True), 1e-6)
        return np.concatenate([r * (1 - w) + r / a * np.minimum(a * 1.7, .0305) * w, u[:, None] * L], 1)
    return [hd, _moved(ha, f)]

def bronze(name='bronze', k=1.):
    """old arms bronze: brown in the hollows, rubbed on the heights, the wear taken from scanned metal"""
    t = A.ph_tex('rusty_metal_02'); m, nt, b, out = material(name); w = coords(nt, 'Object'); v = coords(nt, 'Object', 1 / .42); lum = nt.add('ShaderNodeRGBToBW', {0: boximg(nt, t['diff'], v)}).outputs[0]
    n = nt.noise(w, 7., 6, .62); f = nt.math('ADD', nt.math('MULTIPLY', nt.maprange(lum, .03, .22, 0, 1, True), .55), nt.math('MULTIPLY', nt.maprange(n, .32, .66, 0, 1, True), .45))
    c = nt.mix(f, (.060, .034, .016, 1), (.30 * k, .200 * k, .105 * k, 1)); g = nt.maprange(nt.noise(w, 23., 5, .6), .60, .74, 0, .40, True); nt.set(b, 'Base Color', nt.mix(g, c, (.085, .125, .085, 1)))
    nt.set(b, 'Metallic', nt.maprange(f, 0, .8, .55, .95, True)); nt.set(b, 'Roughness', nt.maprange(f, 0, 1, .78, .50, True))
    nt.set(b, 'Normal', nt.add('ShaderNodeBump', {'Height': nt.math('ADD', nt.noise(w, 34., 3, .5), nt.math('MULTIPLY', boximg(nt, t['disp'], v, True), .5)), 'Strength': .55, 'Distance': .004}).outputs[0]); return m

def _scutum_paint():
    """the paint of the scanned-looking shield turned Roman: every painted patch, white or red, becomes one worn madder red; the chips down to the wood stay where they are"""
    import cv2
    src = A.ph_model('kite_shield', '4k'); d = os.path.dirname(src) + '/textures/'; dst = d + 'scutum_diff_v2.png'
    if not os.path.exists(dst):
        a = cv2.resize(cv2.imread(d + 'kite_shield_body_diff_4k.png')[..., ::-1], (2048, 2048), interpolation=cv2.INTER_AREA).astype(np.float32) / 255; h, w, _ = a.shape; r, g, b = a[..., 0], a[..., 1], a[..., 2]
        red = np.clip((r - 1.9 * np.maximum(g, b)) / .08, 0, 1); grey = np.clip((.105 - (r - b)) / .035, 0, 1) * np.clip((a.mean(-1) - .36) / .12, 0, 1); isl = np.zeros((h, w), np.float32); isl[:, :int(.412 * w)] = 1
        p = np.maximum(red, grey) * isl; m_ = a.mean(-1); hard = (p > .5).astype(np.float32); bl = lambda q, k: cv2.GaussianBlur(q, (0, 0), k); tone = [np.clip(m_ / np.maximum(bl(m_ * q, 14) / np.maximum(bl(q, 14), 1e-3), .02), .25, 1.7) for q in (hard * (red > grey), hard * (red <= grey))]; l = np.where(red > grey, tone[0], tone[1]); l = bl(l, .7)      # each old colour keeps its scratches and grain, not its shade
        blot = cv2.resize(bl(np.random.default_rng(3).normal(0, 1, (64, 64)).astype(np.float32), 1.6), (w, h), interpolation=cv2.INTER_CUBIC); blot /= blot.std()
        paint = np.stack([.36 * l, .080 * l, .058 * l], -1) * (1 + .07 * blot)[..., None]; thin = (np.clip(blot - 1.2, 0, 1) * .35 + np.clip(.62 - l, 0, .5) * .6)[..., None]; paint = paint * (1 - thin) + np.array([.23, .17, .125]) * l[..., None] * thin
        o = a * (1 - p[..., None]) + paint * p[..., None]; cv2.imwrite(dst + '.tmp.png', (np.clip(o, 0, 1) * 255).astype(np.uint8)[..., ::-1]); os.replace(dst + '.tmp.png', dst)
    return dst

def scutum(H=.52, Wd=.305, bend=.95):
    """the long shield of a secutor, cut from a real modelled wooden shield (Poly Haven, CC0): its own boards, thickness, chipped paint, iron rim, clamps, nails and back brace, brought to the Roman outline.
    x across, z up, the painted face looks along -y; the grip runs along x at (0, .065, 0)"""
    from scipy.sparse import coo_matrix; from scipy.sparse.csgraph import connected_components
    with bpy.data.libraries.load(A.ph_model('kite_shield', '2k'), link=False) as (a, b): b.objects = list(a.objects)
    P = {}
    for o in b.objects:
        me = o.data; v = np.zeros(len(me.vertices) * 3); me.vertices.foreach_get('co', v); v = v.reshape(-1, 3) + np.array(o.location); e = np.zeros(len(me.edges) * 2, int); me.edges.foreach_get('vertices', e); e = e.reshape(-1, 2)
        _, l = connected_components(coo_matrix((np.ones(len(e)), (e[:, 0], e[:, 1])), (len(v), len(v))), directed=False); P[o.name.split('kite_shield_')[1][:4]] = (me, v, l)
    me, v, l = P['body']; big = v[l == 0]; Q = lambda c: np.stack([np.ones(len(c)), c[:, 0], c[:, 0] ** 2, c[:, 2], c[:, 2] ** 2, c[:, 0] ** 2 * c[:, 2]], 1); fit = np.linalg.lstsq(Q(big), big[:, 1], rcond=None)[0]
    from scipy.spatial import ConvexHull
    S_ = np.concatenate([np.stack([k_ * big[:, 0], big[:, 2]], 1) for k_ in (1, -1)]); R_ = S_[ConvexHull(S_).vertices]; R_ = R_[R_[:, 0] > -1e-4]; kc = R_[np.argmax(R_[:, 0] + .25 * R_[:, 1])]; lo = R_[R_[:, 1] <= kc[1] + 1e-5]; lo = lo[np.argsort(lo[:, 1])]; hi = R_[R_[:, 1] >= kc[1] - 1e-5]; hi = hi[np.argsort(hi[:, 0])]
    zs, hw, xs, ar = lo[:, 1], lo[:, 0], hi[:, 0], hi[:, 1]                                                      # its outline: the long sides up to the corner, and the arch over the top
    Z0 = -.40; TOP = lambda x: H - .028 * (np.abs(x) / .266) ** 2
    def warp(c):
        x, y, z = c.T; w = np.interp(z, zs, hw); d = w - np.abs(x); q = .07; nx = np.sign(x) * np.where(d < q, Wd - d, np.abs(x) / (w - q) * (Wd - q)); t = np.interp(np.abs(x), xs, ar); e = t - z; k = .06; tp = TOP(x)
        nz = np.where(e < k, tp - e, -tp + (z - Z0) / (t - k - Z0) * (2 * tp - k)); return np.stack([nx, y - Q(c) @ fit + bend * nx * nx, nz], 1)
    out = []
    def part(me, keep, co, cut=None, name='p'):
        m = me.copy(); m.vertices.foreach_set('co', np.asarray(co, np.float32).ravel()); bm = bmesh.new(); bm.from_mesh(m); bm.verts.ensure_lookup_table(); bmesh.ops.delete(bm, geom=[bm.verts[i] for i in np.nonzero(~keep)[0]], context='VERTS')
        if cut:
            g = bmesh.ops.bisect_plane(bm, geom=bm.verts[:] + bm.edges[:] + bm.faces[:], plane_co=cut[0], plane_no=cut[1], clear_inner=True); ed = [q for q in g['geom_cut'] if isinstance(q, bmesh.types.BMEdge)]
            if cut[2]: bmesh.ops.holes_fill(bm, edges=ed, sides=0)
        bm.to_mesh(m); bm.free(); o = _new(name, m); out.append(o); return o
    def turned(o): q = _new(o.name + 't', o.data.copy()); q.data.transform(Matrix.Diagonal((-1, 1, -1, 1))); out.append(q); return q
    from mathutils import Matrix
    board = part(me, (l == 0), v, ((0, 0, Z0 + .004), (0, 0, 1), True), 'board'); c = np.zeros(len(board.data.vertices) * 3); board.data.vertices.foreach_get('co', c); board.data.vertices.foreach_set('co', warp(c.reshape(-1, 3)).astype(np.float32).ravel())
    br = np.isin(l, (7, 8, 9)); c = v[br]; arc = np.polyfit(c[:, 0], c[:, 2], 4)                                  # the back brace, straightened: one above, one below, one bowed out in the middle for the fist
    for z0, grip in ((.325, 0), (-.325, 0), (0, 1)):
        n = v.copy(); r = v[:, 1] - Q(v) @ fit; n[:, 0] = v[:, 0] * 1.26; n[:, 1] = r + bend * n[:, 0] ** 2 - .004; n[:, 2] = (v[:, 2] - np.polyval(arc, v[:, 0])) * (.85 if grip else 1.) + z0
        if grip: s = np.clip((.115 - np.abs(n[:, 0])) / .045, 0, 1); n[:, 1] += (.065 - .024) * s * s * (3 - 2 * s)
        part(me, br, n, name='brace')
    me, v, l = P['meta']; turned(part(me, v[:, 2] > -.42, warp(v), ((0, 0, 0), (0, 0, 1), False), 'rim'))
    me, v, l = P['clam']; turned(part(me, v[:, 2] > 0, warp(v), name='clamps'))
    pt = bpy.data.images.load(_scutum_paint(), check_existing=True); seen = {}
    for o in out:
        for i, m in enumerate(o.data.materials):
            if 'body' in m.name:
                if m.name not in seen:
                    for n_ in m.node_tree.nodes:
                        if n_.type == 'TEX_IMAGE' and n_.image and '_diff' in n_.image.name: n_.image = pt
                    seen[m.name] = m
    bpy.ops.object.select_all(action='DESELECT'); [o.select_set(True) for o in out]; bpy.context.view_layer.objects.active = board; bpy.ops.object.join(); board.name = 'shield'; board.data.name = 'shield'; board.data.shade_smooth(); return board
