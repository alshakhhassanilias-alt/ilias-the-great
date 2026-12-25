"""Core helpers for SPOLIA: scene reset, render setup, materials, geometry, cameras."""
import bpy, bmesh, math, random, sys, os
from mathutils import Vector, Matrix, Euler, noise as mnoise
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import assets as A

FPS = 24
W, H = 1920, 804          # 2.39:1

# ------------------------------------------------------------------ scene
def reset():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    sc = bpy.context.scene
    sc.render.engine = 'CYCLES'
    c = sc.cycles
    c.device = 'CPU'; c.use_denoising = True; c.denoiser = 'OPENIMAGEDENOISE'
    c.denoising_input_passes = 'RGB_ALBEDO_NORMAL'; c.denoising_prefilter = os.environ.get('PREF', 'ACCURATE')
    try: c.denoising_quality = 'BALANCED'
    except Exception: pass
    c.use_adaptive_sampling = True; c.adaptive_threshold = 0.06; c.adaptive_min_samples = 8
    c.samples = 32
    c.max_bounces = 4; c.diffuse_bounces = 2; c.glossy_bounces = 2; c.transmission_bounces = 3
    c.transparent_max_bounces = 8; c.volume_bounces = 0
    c.caustics_reflective = False; c.caustics_refractive = False
    c.sample_clamp_indirect = 4; c.sample_clamp_direct = 0; c.blur_glossy = 1.0
    c.use_light_tree = True
    sc.render.use_persistent_data = True
    sc.render.fps = FPS
    sc.render.resolution_x, sc.render.resolution_y = W, H
    sc.view_settings.view_transform = 'Standard'
    vl = sc.view_layers[0]
    vl.use_pass_z = True; vl.use_pass_mist = True
    im = sc.render.image_settings
    im.media_type = 'MULTI_LAYER_IMAGE' if hasattr(im, 'media_type') else None
    im.file_format = 'OPEN_EXR_MULTILAYER'; im.color_depth = '16'; im.exr_codec = 'DWAA'
    return sc

def obj(name, me, col=None):
    o = bpy.data.objects.new(name, me)
    (col or bpy.context.scene.collection).objects.link(o)
    return o

def mesh(name, verts, faces, mat=None, smooth=False, col=None, uvs=None):
    me = bpy.data.meshes.new(name)
    me.from_pydata(verts, [], faces); me.update()
    if smooth: me.shade_smooth()
    if mat: me.materials.append(mat)
    return obj(name, me, col)

def collection(name, hide=False):
    c = bpy.data.collections.new(name)
    if not hide: bpy.context.scene.collection.children.link(c)
    return c

# ------------------------------------------------------------------ nodes
class NT:
    """tiny node-tree builder"""
    def __init__(s, tree): s.t = tree; s.n = tree.nodes; s.l = tree.links
    def add(s, typ, inp=None, **kw):
        n = s.n.new(typ)
        for k, v in kw.items(): setattr(n, k, v)
        for k, v in (inp or {}).items(): s.set(n, k, v)
        return n
    def set(s, n, k, v):
        sock = n.inputs[k]
        if isinstance(v, bpy.types.NodeSocket): s.l.new(v, sock)
        elif isinstance(v, bpy.types.Node): s.l.new(v.outputs[0], sock)
        else: sock.default_value = v
    def math(s, op, a, b=0.0, c=None, clamp=False):
        n = s.add('ShaderNodeMath', operation=op, use_clamp=clamp)
        s.set(n, 0, a); s.set(n, 1, b)
        if c is not None: s.set(n, 2, c)
        return n.outputs[0]
    def mix(s, f, a, b, mode='MIX'):
        n = s.add('ShaderNodeMix', data_type='RGBA', blend_type=mode)
        s.set(n, 0, f); s.set(n, 6, a); s.set(n, 7, b)
        return n.outputs[2]
    def ramp(s, f, stops):
        n = s.add('ShaderNodeValToRGB'); s.set(n, 0, f)
        e = n.color_ramp.elements
        while len(e) < len(stops): e.new(0.5)
        for i, (p, col) in enumerate(stops):
            e[i].position = p
            e[i].color = (col, col, col, 1) if isinstance(col, (int, float)) else (*col, 1)[:4]
        return n.outputs[0]
    def maprange(s, v, a, b, c=0., d=1., smooth=False):
        n = s.add('ShaderNodeMapRange', interpolation_type='SMOOTHSTEP' if smooth else 'LINEAR')
        for i, x in enumerate((v, a, b, c, d)): s.set(n, i, x)
        return n.outputs[0]
    def noise(s, vec, scale, detail=4, rough=.55, dist=0.):
        n = s.add('ShaderNodeTexNoise', {'Scale': scale, 'Detail': detail, 'Roughness': rough, 'Distortion': dist})
        if vec is not None: s.set(n, 'Vector', vec)
        return n.outputs[0]

def material(name):
    m = bpy.data.materials.new(name)
    if not m.node_tree: m.use_nodes = True
    nt = NT(m.node_tree); nt.n.clear()
    out = nt.add('ShaderNodeOutputMaterial')
    b = nt.add('ShaderNodeBsdfPrincipled'); nt.l.new(b.outputs[0], out.inputs[0])
    return m, nt, b, out

_img = {}
def image(path, data=False):
    k = (path, data)
    if k not in _img or _img[k] not in list(bpy.data.images):
        im = bpy.data.images.load(path, check_existing=not data)
        if data: im.colorspace_settings.name = 'Non-Color'
        _img[k] = im
    return _img[k]

def flat(name, col, rough=.7, **kw):
    m, nt, b, out = material(name)
    nt.set(b, 'Base Color', (*col, 1)); nt.set(b, 'Roughness', rough)
    for k, v in kw.items(): nt.set(b, k.replace('_', ' '), v)
    return m

def emit(name, col, s=1.0):
    m = bpy.data.materials.new(name)
    if not m.node_tree: m.use_nodes = True
    nt = NT(m.node_tree); nt.n.clear()
    out = nt.add('ShaderNodeOutputMaterial'); e = nt.add('ShaderNodeEmission', {'Color': (*col, 1), 'Strength': s})
    nt.l.new(e.outputs[0], out.inputs[0]); return m

def coords(nt, kind='Object', scale=1., rot=(0, 0, 0), loc=(0, 0, 0), inst_jitter=False):
    if kind == 'World':
        v = nt.add('ShaderNodeNewGeometry').outputs['Position']
    elif kind[0] == '@':                                     # a stored place: the pattern stays on the stone while the stone flies
        v = nt.add('ShaderNodeAttribute', attribute_name=kind[1:]).outputs['Vector']
    else:
        v = nt.add('ShaderNodeTexCoord').outputs[kind]
    if inst_jitter:      # de-correlate instances / separate stones
        r = nt.add('ShaderNodeObjectInfo').outputs['Random']
        c = nt.add('ShaderNodeCombineXYZ', {0: nt.math('MULTIPLY', r, 37.1), 1: nt.math('MULTIPLY', r, 91.7), 2: nt.math('MULTIPLY', r, 53.3)})
        v = nt.add('ShaderNodeVectorMath', {0: v, 1: c.outputs[0]}, operation='ADD').outputs[0]
    m = nt.add('ShaderNodeMapping', {'Vector': v, 'Scale': (scale,) * 3 if isinstance(scale, (int, float)) else scale, 'Rotation': rot, 'Location': loc})
    return m.outputs[0]

def boximg(nt, path, vec, data=False, blend=.25):
    n = nt.add('ShaderNodeTexImage', {'Vector': vec}, projection='BOX', projection_blend=blend)
    n.image = image(path, data); return n.outputs[0]

def pbr(name, tex, scale=1., bump=.02, kind='Object', tint=None, sat=1., val=1., rough=None, var=.25, jitter=False,
        rot=(0, 0, 0), spec=.35, uv=False, dirt=0., disp=0.):
    """Box-mapped scanned material with large-scale tonal variation, so tiling never shows."""
    m, nt, b, out = material(name)
    v = coords(nt, kind, 1 / scale, rot, inst_jitter=jitter)
    c = boximg(nt, tex['diff'], v)
    hsv = nt.add('ShaderNodeHueSaturation', {'Saturation': sat, 'Value': val, 'Color': c}); c = hsv.outputs[0]
    if tint: c = nt.mix(1., c, (*tint, 1), 'MULTIPLY')
    if var:
        w = coords(nt, 'World')
        n1 = nt.noise(w, .35, 5, .6); f = nt.maprange(n1, .3, .7, 1 - var, 1 + var)
        c = nt.mix(1., c, nt.add('ShaderNodeCombineColor', {0: f, 1: f, 2: nt.math('MULTIPLY', f, .985)}).outputs[0], 'MULTIPLY')
    if dirt:
        w = coords(nt, 'World')
        d = nt.maprange(nt.noise(w, 1.7, 7, .7), .45, .75, 0, dirt)
        c = nt.mix(d, c, (.05, .042, .032, 1))
    nt.set(b, 'Base Color', c); nt.set(b, 'Specular IOR Level', spec)
    if rough is not None: nt.set(b, 'Roughness', rough)
    elif 'rough' in tex: nt.set(b, 'Roughness', boximg(nt, tex['rough'], v, True))
    if 'disp' in tex and bump:
        h = boximg(nt, tex['disp'], v, True)
        bp = nt.add('ShaderNodeBump', {'Height': h, 'Strength': 1., 'Distance': bump * scale})
        nt.set(b, 'Normal', bp.outputs[0])
    m['_b'] = b.name
    return m

def travertine(name='trav', scale=1.2, holes=1., age=0., wet=None, warm=0., mark=None, kind='Object', jitter=False, bump=.012, disp=0., tint=None, blocks=None):
    """The lead actor. Scanned banding + procedural vugs (the long horizontal pits real travertine has)."""
    m, nt, b, out = material(name)
    v = coords(nt, kind, 1 / scale, inst_jitter=jitter)
    raw = coords(nt, kind, 1., inst_jitter=jitter)
    c = boximg(nt, A.acg('Travertine009')['diff'], v)
    c2 = boximg(nt, A.acg('Travertine001')['diff'], v)
    c = nt.mix(.35, c, c2)
    c = nt.add('ShaderNodeHueSaturation', {'Saturation': .85, 'Value': .92, 'Color': c}).outputs[0]
    h = boximg(nt, A.acg('Travertine009')['disp'], v, True)
    # vugs
    s = nt.add('ShaderNodeMapping', {'Vector': raw, 'Scale': (3.2, 3.2, 15.)}).outputs[0]
    warp = nt.noise(raw, 2.2, 3)
    s = nt.add('ShaderNodeVectorMath', {0: s, 1: nt.add('ShaderNodeCombineXYZ', {2: nt.math('MULTIPLY', warp, 4.)}).outputs[0]}, operation='ADD').outputs[0]
    n1 = nt.noise(s, 3.2, 5, .62)
    band = nt.noise(nt.add('ShaderNodeMapping', {'Vector': raw, 'Scale': (.3, .3, 5.)}).outputs[0], 1.6, 3)
    th = nt.maprange(band, .35, .65, .70, .60)
    pit = nt.maprange(n1, th, nt.math('ADD', th, .05), 0., 1., True)
    pit = nt.math('MULTIPLY', pit, holes, clamp=True)
    fine = nt.noise(s, 14., 4, .6); pit2 = nt.math('MULTIPLY', nt.maprange(fine, .66, .72, 0, 1, True), .6 * holes, clamp=True)
    pits = nt.math('MAXIMUM', pit, pit2)
    c = nt.mix(nt.math('MULTIPLY', pits, .72), c, (.17, .11, .06, 1))
    if blocks:   # per-stone tone shift from a colour attribute
        at = nt.add('ShaderNodeAttribute', attribute_name=blocks).outputs['Fac']
        f = nt.maprange(at, 0, 1, .72, 1.12)
        c = nt.mix(1., c, nt.add('ShaderNodeCombineColor', {0: f, 1: nt.math('MULTIPLY', f, .985), 2: nt.math('MULTIPLY', f, .95)}).outputs[0], 'MULTIPLY')
    if age:
        w = coords(nt, 'World' if kind[0] != '@' else kind)
        st = nt.noise(nt.add('ShaderNodeMapping', {'Vector': w, 'Scale': (1.4, 1.4, .22)}).outputs[0], 1.3, 7, .68)
        d = nt.maprange(st, .46, .70, 0, .85 * age, True)
        c = nt.mix(d, c, (.055, .048, .038, 1))
        li = nt.maprange(nt.noise(w, 5.5, 6, .65), .60, .70, 0, .5 * age, True)
        c = nt.mix(li, c, (.30, .25, .10, 1))
        g = nt.add('ShaderNodeNewGeometry').outputs['Normal']
        up = nt.maprange(nt.add('ShaderNodeSeparateXYZ', {0: g}).outputs[2], .3, .9)
        gn = nt.math('MULTIPLY', up, nt.maprange(nt.noise(w, 2.1, 5), .42, .62, 0, .8 * age))
        c = nt.mix(gn, c, (.045, .055, .02, 1))
    if tint: c = nt.mix(1., c, (*tint, 1), 'MULTIPLY')
    rough = nt.maprange(h, 0, 1, .62, .8)
    if wet is not None:            # wet = float or socket name of a value node, 0..1
        wv = nt.add('ShaderNodeValue'); wv.name = 'WET'; wv.outputs[0].default_value = wet
        c = nt.mix(nt.math('MULTIPLY', wv.outputs[0], .55), c, nt.mix(1., c, (.45, .36, .27, 1), 'MULTIPLY'))
        rough = nt.add('ShaderNodeMix', {0: wv.outputs[0], 2: rough, 3: .12}, data_type='FLOAT').outputs[0]
    nt.set(b, 'Base Color', c); nt.set(b, 'Roughness', rough); nt.set(b, 'Specular IOR Level', .4)
    hh = nt.math('SUBTRACT', nt.math('MULTIPLY', h, .25), pits)
    grit = nt.noise(raw, 90., 3, .7)
    hh = nt.math('ADD', hh, nt.math('MULTIPLY', grit, .12))
    bp = nt.add('ShaderNodeBump', {'Height': hh, 'Strength': .9, 'Distance': bump})
    nt.set(b, 'Normal', bp.outputs[0])
    return m

# ------------------------------------------------------------------ light
PHOTO_SUN = [0.]
def _sunless(aid, res):
    """The sky photographs hold a sun of their own.  With our sun beside it everything would throw two shadows, so for
    lighting the disc is taken out of the photograph.  -> path of the sky without sun, strength of the sun removed"""
    import cv2, numpy as np
    src = A.hdri(aid, res); out = src[:-4] + '_nosun.hdr'; im = cv2.imread(src, -1)[..., :3].astype(np.float64); h, w = im.shape[:2]; L = im @ [.0722, .7152, .2126]
    th = (np.arange(h) + .5) / h * math.pi; ph = math.pi - (np.arange(w) + .5) / w * 2 * math.pi; y, x = np.unravel_index(L.argmax(), L.shape)
    X, Y, Z = np.sin(th)[:, None] * np.cos(ph), np.sin(th)[:, None] * np.sin(ph), np.cos(th)[:, None] + 0 * ph; c = X * X[y, x] + Y * Y[y, x] + Z * Z[y, x]; cs = lambda d: math.cos(math.radians(d))
    top = float(np.median(L[(c < cs(7)) & (c > cs(9)) & (Z > 0)])); m = (c > cs(9)) & (L > top); k = np.where(m, top / np.maximum(L, 1e-9), 1.); dO = (math.pi / h) * (2 * math.pi / w) * np.sin(th)[:, None]
    if not os.path.exists(out): cv2.imwrite(out[:-4] + '.part.hdr', (im * k[..., None]).astype(np.float32)); os.replace(out[:-4] + '.part.hdr', out)
    return out, float((L * (1 - k) * dO).sum())

def world_hdri(aid, strength=1., rot=0., res='2k', bg=None, sat=1., tint=None):
    sc = bpy.context.scene
    w = bpy.data.worlds.new('W'); sc.world = w
    if not w.node_tree: w.use_nodes = True
    nt = NT(w.node_tree); nt.n.clear()
    tc = nt.add('ShaderNodeTexCoord')
    mp = nt.add('ShaderNodeMapping', {'Vector': tc.outputs['Generated'], 'Rotation': (0, 0, rot)})
    path, ps = _sunless(aid, res); PHOTO_SUN[0] = ps * strength
    def sky(f): n = nt.add('ShaderNodeTexEnvironment', {'Vector': mp.outputs[0]}); n.image = image(f); return n.outputs[0]
    e = nt.add('ShaderNodeMix'); e.data_type = 'RGBA'      # light comes from the sky without sun; the lens still sees the real one
    nt.l.new(nt.add('ShaderNodeLightPath').outputs['Is Camera Ray'], e.inputs[0]); nt.l.new(sky(path), e.inputs[6]); nt.l.new(sky(A.hdri(aid, res)), e.inputs[7])
    c = nt.add('ShaderNodeHueSaturation', {'Saturation': sat, 'Color': e.outputs[2]}).outputs[0]
    if tint: c = nt.mix(1., c, (*tint, 1), 'MULTIPLY')
    b = nt.add('ShaderNodeBackground', {'Color': c, 'Strength': strength}); b.name = 'BG'
    o = nt.add('ShaderNodeOutputWorld'); nt.l.new(b.outputs[0], o.inputs[0])
    return w

def world_flat(col, s=1.):
    w = bpy.data.worlds.new('W'); bpy.context.scene.world = w
    if not w.node_tree: w.use_nodes = True
    nt = NT(w.node_tree); nt.n.clear()
    b = nt.add('ShaderNodeBackground', {'Color': (*col, 1), 'Strength': s}); b.name = 'BG'
    o = nt.add('ShaderNodeOutputWorld'); nt.l.new(b.outputs[0], o.inputs[0]); return w

def sun(elev, azim, power=4., col=(1, .85, .68), angle=.6):
    l = bpy.data.lights.new('Sun', 'SUN'); l.energy = power + PHOTO_SUN[0]; l.color = col; l.angle = math.radians(angle)
    o = obj('Sun', l); o['k'] = l.energy / power; PHOTO_SUN[0] = 0.; o.rotation_euler = (math.radians(90 - elev), 0, math.radians(azim)); return o

def lamp(kind, loc, power, col=(1, 1, 1), size=1., target=None, spot=None, blend=.5):
    l = bpy.data.lights.new(kind, kind); l.energy = power; l.color = col
    if kind == 'AREA': l.size = size
    else: l.shadow_soft_size = size
    if spot: l.spot_size = math.radians(spot); l.spot_blend = blend
    o = obj(kind, l); o.location = loc
    if target is not None: o.rotation_euler = (Vector(target) - Vector(loc)).to_track_quat('-Z', 'Y').to_euler()
    return o

# ------------------------------------------------------------------ camera
def smooth(t): t = max(0., min(1., t)); return t * t * (3 - 2 * t)
def smoother(t): t = max(0., min(1., t)); return t * t * t * (t * (6 * t - 15) + 10)
def lerp(a, b, t): return a + (b - a) * t
def vl(a, b, t): return Vector(a).lerp(Vector(b), t)

def camera(path, look, lens=35, focus=None, fstop=None, frames=None, shake=.0, seed=0, ease=smooth, roll=0., sensor=36.):
    """path/look: list of points (Catmull-Rom) ; animated over the shot with easing and a breath of hand-held life."""
    sc = bpy.context.scene
    cd = bpy.data.cameras.new('Cam'); cd.sensor_width = sensor; cd.clip_end = 5000; cd.clip_start = .005
    o = obj('Cam', cd); sc.camera = o; o.rotation_mode = 'QUATERNION'
    f0, f1 = frames or (sc.frame_start, sc.frame_end)
    def spline(p, t):
        p = [Vector(x) if not isinstance(x, (int, float)) else x for x in (p if isinstance(p, list) else [p])]
        if len(p) == 1: return p[0]
        if len(p) == 2: return p[0] + (p[1] - p[0]) * t
        q = [p[0] * 2 - p[1]] + p + [p[-1] * 2 - p[-2]]
        x = t * (len(p) - 1); i = min(int(x), len(p) - 2); u = x - i
        a, b, c, d = q[i:i + 4]
        return .5 * ((2 * b) + (c - a) * u + (2 * a - 5 * b + 4 * c - d) * u * u + (3 * b - a - 3 * c + d) * u ** 3)
    prev = None
    for f in range(f0 - 1, f1 + 2):
        t = (f - f0) / max(1, f1 - f0)
        e = ease(max(0., min(1., t))) if ease else t
        loc = spline(path, e); tgt = spline(look, e)
        L = spline(lens, e)
        d = (tgt - loc)
        if shake:
            tt = f / FPS
            n = lambda k, sp: mnoise.noise((tt * sp + seed * 7.3, k * 11.7, seed * 1.9))
            r = d.length
            tgt = tgt + Vector((n(1, .55) + .35 * n(2, 1.7), n(3, .55) + .35 * n(4, 1.7), n(5, .5) + .35 * n(6, 1.9))) * r * shake
            loc = loc + Vector((n(7, .4), n(8, .4), n(9, .4))) * r * shake * .5
        q = (tgt - loc).to_track_quat('-Z', 'Y')
        rr = spline(roll, e) if isinstance(roll, list) else roll
        if rr: q = q @ Euler((0, 0, rr)).to_quaternion()
        if prev and prev.dot(q) < 0: q.negate()
        prev = q
        o.location = loc; o.rotation_quaternion = q; cd.lens = L
        o.keyframe_insert('location', frame=f); o.keyframe_insert('rotation_quaternion', frame=f); cd.keyframe_insert('lens', frame=f)
        if fstop:
            cd.dof.use_dof = True; cd.dof.aperture_fstop = spline(fstop, e); cd.dof.aperture_blades = 0
            fp = spline(focus, e) if focus is not None else tgt
            cd.dof.focus_distance = fp if isinstance(fp, (int, float)) else max(.01, (fp - loc).dot((tgt - loc).normalized()))
            cd.dof.keyframe_insert('focus_distance', frame=f); cd.dof.keyframe_insert('aperture_fstop', frame=f)
    return o

# ------------------------------------------------------------------ geometry
def fbm(p, s=1., o=4):
    p = Vector(p) * s; a = 1.; r = 0.
    for _ in range(o): r += a * mnoise.noise(p); p = p * 2.03; a *= .5
    return r

def stone_block(name, size, mat=None, cuts=24, rough=.02, chip=.05, seed=0, col=None, bevel=None, open_mark=None, smooth_shade=True):
    """A hand-cut block: bevelled, chipped along the arrises, faintly out of true."""
    sx, sy, sz = size; m = max(size)
    bm = bmesh.new(); bmesh.ops.create_cube(bm, size=1)
    bmesh.ops.scale(bm, vec=size, verts=bm.verts)
    step = m / cuts
    for ax in range(3):
        n = max(1, int(round(size[ax] / step)))
        for i in range(1, n):
            co = Vector((0, 0, 0)); co[ax] = -size[ax] / 2 + size[ax] * i / n
            no = Vector((0, 0, 0)); no[ax] = 1
            bmesh.ops.bisect_plane(bm, geom=bm.verts[:] + bm.edges[:] + bm.faces[:], plane_co=co, plane_no=no)
    off = Vector((seed * 13.1, seed * 7.7, seed * 3.3)); half = Vector(size) / 2
    bv = bevel if bevel is not None else m * .012
    for v in bm.verts:
        p = v.co.copy()
        d = sorted(half[i] - abs(p[i]) for i in range(3))
        n = Vector([math.copysign(1, p[i]) if half[i] - abs(p[i]) < 1e-5 else 0 for i in range(3)])
        if n.length > 0: n.normalize()
        edge = d[1]                                    # distance to nearest arris
        q = p + off
        c = max(0, mnoise.noise(q * (5 / m)) + .55 * mnoise.noise(q * (13 / m)) + .1)
        k = max(0, 1 - edge / (m * .09)) ** 2
        v.co = p - n * (bv * max(0, 1 - edge / (bv * 1.6 + 1e-6)) + chip * m * c * k) + n * rough * m * fbm(q, 3 / m, 4) * .5
    me = bpy.data.meshes.new(name); bm.to_mesh(me); bm.free()
    if smooth_shade: me.shade_smooth()
    if mat: me.materials.append(mat)
    return obj(name, me, col)

def grid(name, sx, sy, nx, ny, hf=None, mat=None, smooth=True, loc=(0, 0, 0), col=None):
    vs = []; fs = []
    for j in range(ny + 1):
        for i in range(nx + 1):
            x = (i / nx - .5) * sx; y = (j / ny - .5) * sy
            vs.append((x, y, hf(x, y) if hf else 0.))
    for j in range(ny):
        for i in range(nx):
            a = j * (nx + 1) + i; fs.append((a, a + 1, a + nx + 2, a + nx + 1))
    o = mesh(name, vs, fs, mat, smooth, col); o.location = loc; return o

def instancer(name, src, xforms, col=None):
    """Lightweight copies sharing one mesh. xforms: (loc, rot_euler, scale)"""
    out = []
    for i, (l, r, s) in enumerate(xforms):
        o = bpy.data.objects.new(f'{name}{i}', src.data); o.location = l; o.rotation_euler = r
        o.scale = (s, s, s) if isinstance(s, (int, float)) else s
        (col or bpy.context.scene.collection).objects.link(o); out.append(o)
    return out

def append_model(aid, res='1k', col=None):
    """Append a Poly Haven model, joined under one empty; returns (empty, objects)."""
    p = A.ph_model(aid, res)
    with bpy.data.libraries.load(p, link=False) as (src, dst): dst.objects = list(src.objects)
    e = bpy.data.objects.new(aid, None); (col or bpy.context.scene.collection).objects.link(e)
    objs = []
    for o in dst.objects:
        if o is None or o.type not in {'MESH', 'EMPTY'}: continue
        (col or bpy.context.scene.collection).objects.link(o); objs.append(o)
        if o.parent is None: o.parent = e
    return e, objs

def real_model(name, src, M=None, col=None, only=None, mat=None, res='2k'):
    """A real CC0 mesh (Poly Haven id, or a .blend/.obj on disk) as ONE object with its transforms baked in; M re-seats it in the prop's own axes."""
    from mathutils import Matrix as Mx
    p = src if os.path.exists(src) else A.ph_model(src, res)
    if p.endswith('.obj'):
        bpy.ops.object.select_all(action='DESELECT'); bpy.ops.wm.obj_import(filepath=p); obs = list(bpy.context.selected_objects)
    elif p.endswith('.glb'):
        was = set(bpy.data.objects); bpy.ops.import_scene.gltf(filepath=p); obs = [o for o in bpy.data.objects if o not in was]
    else:
        with bpy.data.libraries.load(p, link=False) as (a, b): b.objects = list(a.objects)
        obs = [o for o in b.objects if o]; [bpy.context.scene.collection.objects.link(o) for o in obs]
    bpy.context.view_layer.update(); keep = [o for o in obs if o.type == 'MESH' and not o.hide_render and (only is None or only(o))]; bm = bmesh.new(); mats = []; dg = bpy.context.evaluated_depsgraph_get()
    for o in keep:
        ev = o.evaluated_get(dg); me = bpy.data.meshes.new_from_object(ev, preserve_all_data_layers=True, depsgraph=dg); me.transform((M or Mx()) @ o.matrix_world); idx = []
        for m in (list(me.materials) or [None]):
            if m not in mats: mats.append(m)
            idx.append(mats.index(m))
        n0 = len(bm.faces); bm.from_mesh(me); bm.faces.ensure_lookup_table()
        for f in bm.faces[n0:]: f.material_index = idx[min(f.material_index, len(idx) - 1)]
        bpy.data.meshes.remove(me)
    me = bpy.data.meshes.new(name); bm.to_mesh(me); bm.free(); [me.materials.append(mat or m) for m in ([mats[0]] if mat else mats)]
    for o in obs: bpy.data.objects.remove(o)
    if mat: me.polygons.foreach_set('material_index', [0] * len(me.polygons))
    q = bpy.data.objects.new(name, me); (col or bpy.context.scene.collection).objects.link(q); return q

def instance_collection(name, col, loc, rot=(0, 0, 0), scale=1., to=None):
    e = bpy.data.objects.new(name, None); e.instance_type = 'COLLECTION'; e.instance_collection = col
    e.location = loc; e.rotation_euler = rot; e.scale = (scale,) * 3 if isinstance(scale, (int, float)) else scale
    (to or bpy.context.scene.collection).objects.link(e); return e

# ------------------------------------------------------------------ rendering
def frames(n): 
    sc = bpy.context.scene; sc.frame_start = 1; sc.frame_end = n

def render_still(path, frame, pct=100, spp=None):
    sc = bpy.context.scene; sc.frame_set(frame); sc.render.resolution_percentage = pct
    if spp: sc.cycles.samples = spp
    sc.render.filepath = path; bpy.ops.render.render(write_still=True)

# ------------------------------------------------------------------ hero stone
import numpy as np
def load_stone(which, mat=None, col=None, name=None):
    z = np.load(f'{A.WORK}/stone/{which}.npz'); v, f = z['v'], z['f']
    me = bpy.data.meshes.new(name or which)
    me.vertices.add(len(v)); me.vertices.foreach_set('co', v.ravel())
    me.loops.add(len(f) * 3); me.loops.foreach_set('vertex_index', f.ravel())
    me.polygons.add(len(f)); me.polygons.foreach_set('loop_start', np.arange(0, len(f) * 3, 3, dtype=np.int32))
    for k in ('cav', 'pit'):
        a = me.attributes.new(k, 'FLOAT', 'POINT'); a.data.foreach_set('value', z[k])
    me.update(); me.shade_smooth()
    if mat: me.materials.append(mat)
    return obj(name or which, me, col)

def stone_mat(name='hero', age=0., wet=0., dust=0., fresh=True, bump=.0022, val=1., line=0., wetattr=False, grit=0.):
    """Cheap to shade: detail lives in the geometry, only colour lives here. grit: for a lens closer than the sculpture was meant for."""
    m, nt, b, out = material(name)
    v = coords(nt, 'Object', 1 / 1.35, loc=(.13, .4, .21))
    t9 = A.acg('Travertine009')
    c = boximg(nt, t9['diff'], v); c2 = boximg(nt, A.acg('Travertine001')['diff'], v)
    c = nt.mix(.30, c, c2)
    c = nt.add('ShaderNodeHueSaturation', {'Saturation': .92, 'Value': .86 * val, 'Color': c}).outputs[0]
    cav = nt.add('ShaderNodeAttribute', attribute_name='cav').outputs['Fac']; pit = nt.add('ShaderNodeAttribute', attribute_name='pit').outputs['Fac']
    c = nt.mix(nt.math('MULTIPLY', pit, .55), c, (.20, .13, .07, 1))
    c = nt.mix(nt.maprange(cav, -.0005, -.007, 0, .5 + .3 * age), c, (.16, .11, .065, 1))       # dirt keeps to hollows
    c = nt.mix(nt.maprange(cav, .0008, .005, 0, .35), c, (.80, .73, .60, 1))                     # arrises wear pale
    if age:
        w = coords(nt, 'Object')
        st = nt.noise(nt.add('ShaderNodeMapping', {'Vector': w, 'Scale': (2.2, 2.2, .5)}).outputs[0], 1.6, 6, .66)
        c = nt.mix(nt.maprange(st, .47, .72, 0, .8 * age, True), c, (.075, .066, .052, 1))
        c = nt.mix(nt.maprange(nt.noise(w, 9., 5, .65), .60, .68, 0, .55 * age, True), c, (.36, .31, .13, 1))
    rough = .74
    if dust: c = nt.mix(dust, c, (.72, .64, .52, 1))
    wv = nt.add('ShaderNodeValue'); wv.name = 'WET'; wv.outputs[0].default_value = wet
    wo = nt.math('MAXIMUM', wv.outputs[0], nt.add('ShaderNodeAttribute', attribute_name='wetm').outputs['Fac']) if wetattr else wv.outputs[0]
    c = nt.mix(nt.math('MULTIPLY', wo, .62), c, nt.mix(1., c, (.42, .34, .25, 1), 'MULTIPLY'))
    r = nt.add('ShaderNodeMix', {0: wo, 2: rough, 3: .14}, data_type='FLOAT').outputs[0]
    nt.set(b, 'Base Color', c); nt.set(b, 'Roughness', r); nt.set(b, 'Specular IOR Level', .42)
    if bump:
        h = nt.noise(coords(nt, 'Object'), 140., 2, .7)
        if grit:                                             # crushed crystal, bruises, the scan's own relief
            o_ = coords(nt, 'Object'); k = nt.maprange(nt.noise(o_, 7., 4, .6), .35, .65, .35, 1.); g1 = nt.noise(o_, 620., 3, .75); g2 = nt.maprange(nt.noise(o_, 210., 4, .7), .50, .72, 0, 1); sc = boximg(nt, t9['disp'], coords(nt, 'Object', 1 / .42, loc=(.3, .1, .7)), True)
            h = nt.math('ADD', nt.math('MULTIPLY', h, .7), nt.math('ADD', nt.math('MULTIPLY', nt.math('MULTIPLY', g1, k), .55 * grit), nt.math('ADD', nt.math('MULTIPLY', g2, -.55 * grit), nt.math('MULTIPLY', sc, .9 * grit))))
            c = nt.mix(nt.math('MULTIPLY', g2, .38 * grit), c, (.30, .22, .135, 1)); c = nt.mix(nt.maprange(g1, .56, .74, 0, .40 * grit), c, (.93, .88, .78, 1)); nt.set(b, 'Base Color', c)
        nt.set(b, 'Normal', nt.add('ShaderNodeBump', {'Height': h, 'Strength': .8, 'Distance': bump}).outputs[0])
    return m
