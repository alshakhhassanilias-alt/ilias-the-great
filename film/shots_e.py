"""The title, the square through the centuries, and the city from above."""
from lib import *
from shots_a import update_mesh, gridfaces, np_fbm, cyl
from shots_b import beam, wheel, attach, put, crowd_of
from shots_c import leafmat, GREEN, ivy, ivy_mesh
from shots_d import _fountain, water_mat, Film, Pool, Jet, MOUTH, GZ, _box, setattr_, verts
from colosseum import *
from people import figure, pose, curl
import shots_const as K

# ------------------------------------------------------------------ 05  the title is cut in stone
def s05():
    from PIL import Image, ImageDraw, ImageFont; from scipy import ndimage as ndi
    frames(int(5.5 * FPS)); N = bpy.context.scene.frame_end; W_, H_ = 1500, 640; ft = ImageFont.truetype(f'{A.WORK}/dl/fonts/cinzel.ttf', 232); im = Image.new('L', (W_ * 2, H_ * 2), 0); d = ImageDraw.Draw(im); ft = ft.font_variant(size=464); x = 0; txt = 'SPOLIA'; tr = 74
    wd = [d.textlength(c, ft) for c in txt]; x = W_ - (sum(wd) + tr * 5) / 2
    for c, w in zip(txt, wd): d.text((x, H_ + 165), c, font=ft, fill=255, anchor='ls'); x += w + tr
    m = np.asarray(im.resize((W_, H_), Image.LANCZOS)).astype(float) / 255; dt = ndi.distance_transform_edt(m > .5) + (m - .5) * (m > .5) * 0; dt = ndi.gaussian_filter(dt, .8); px = 2.6 / W_
    dep = np.minimum(dt * px * 1.35, .034); X, Z = np.meshgrid((np.arange(W_) - W_ / 2) * px, (H_ / 2 - np.arange(H_)) * px, indexing='ij'); dep = dep.T
    r = .0016 * np_fbm(X, Z, 121, 5, 3.) + .0012 * np_fbm(X * 1., Z * 1., 122, 3, 60.) + .0005 * np.sin((X * .55 + Z * .83) * 420 + 3 * np_fbm(X, Z, 123, 3, 4.)) * np.clip(np_fbm(X, Z, 124, 3, 2.) + .4, 0, 1)
    v1 = np_fbm(X * 1.0, Z * 4.2, 125, 5, 9.); v2 = np_fbm(X, Z * 3.5, 126, 4, 26.); pit = np.clip((v1 - .98) * 5, 0, 1) * .010 + np.clip((v2 - .96) * 5, 0, 1) * .006
    Y = dep + r + pit; sm = stone_mat('t', age=.12, bump=.0012); o = mesh('title', [(0, 0, 0)], [], sm); update_mesh(o, np.stack([X, Y, Z], -1).reshape(-1, 3), gridfaces(W_, H_, True)); setattr_(o, 'cav', (-dep * .10 - pit * .4).ravel()); setattr_(o, 'pit', np.clip(pit * 160, 0, 1).ravel())
    world_flat((.30, .36, .46), .035); l = sun(20, 0, 9., (1, .78, .50), .5)
    def upd(f):
        t = f / FPS; a = smooth(t / 5.2); el = lerp(2.2, 15, a); az = lerp(-86, -66, a); d = Vector((-math.sin(math.radians(az)) * math.cos(math.radians(el)), math.cos(math.radians(az)) * math.cos(math.radians(el)) + .12, -math.sin(math.radians(el)))); l.rotation_euler = d.to_track_quat('-Z', 'Y').to_euler(); l.data.energy = 11 * smooth(t / 1.6) * (1 - .97 * smooth((t - 4.4) / 1.0))
    camera([(0, -2.62, .02), (0, -2.40, .0)], [(0, 0, .0), (0, 0, 0)], [42, 42], ease=lambda t: t)
    return dict(update=upd, spp=18)

# ------------------------------------------------------------------ 19  one frame, four centuries
def _robe(name, mat, props, pz, hem=.06, flare=.36, scale=1.): ar, o, J = figure(name, 'male', mat, 0, tunic=mat, hem=hem, flare=flare, scale=scale); pose(ar, pz); return ar

def s19():
    frames(int(12.5 * FPS)); N = bpy.context.scene.frame_end; E = K.ERA19
    w = world_hdri('kloofendal_43d_clear_puresky', .3, .4); bg = w.node_tree.nodes['BG']; sn = sun(20, 0, 5., (1, .8, .6), .45); lan = lamp('POINT', (0, -4.2, .2), 0, (1, .52, .2), .035)
    b, wl, st, lion, g = _fountain((1., 1., 1.), 1.0, stone_age=.5); nt = NT(wl.node_tree); bs = nt.n['Principled BSDF']; src = bs.inputs['Base Color'].links[0].from_socket; tn = nt.add('ShaderNodeRGB'); nt.set(bs, 'Base Color', nt.mix(1., src, tn.outputs[0], 'MULTIPLY'))
    pool = Pool(water_mat('pool', (.80, .93, .88))); pool.o.scale = (1.085, 1.33, 1); jet = Jet(water_mat('jet', refr=True), MOUTH); film = Film([b], -.98, .98, -.40, .392, 420, 210, water_mat(), 1); film.T[:] = np.where(np_fbm(film.X * 5, film.Z * .8, 7, 4, 1.) > .62, 99, -5); V = verts(b); setattr_(b, 'wetm', np.where(V[:, 2] > -.38, .8, 0))
    k = flat('shadow', (.2, .15, .1)); GR = {n: [] for n in range(4)}; hide = []
    def add(e, root, x0, v, ph=0., walk=1., y=-6., z=None, sc=1., face=90): GR[e].append(dict(o=root, x=x0, v=v, ph=ph, walk=walk, y=y, z=z, face=face if v > 0 else -face))
    def prop(ar, m, bone='chest'): m.parent = ar; return m
    # I. popes: cross, candles, a canopy, the triple crown
    robe = {'uarm': (-58, 0, 0), 'farm': (-62, 0, 0), 'spine': (4, 0, 0)}
    def staff(ar, L, top): s = mesh('staff', *cyl(.016, L, 8), k); s.location = (-.04, -.42, L / 2 + .02); s.parent = ar; [setattr(t, 'parent', ar) for t in top]; return s
    a = _robe('p0', k, 0, robe); c = [mesh('c1', *_box((-.02 - .04, -.62, 2.42), (.02 - .04, -.22, 2.46)), k), mesh('c2', *_box((-.02 - .04, -.44, 2.2), (.02 - .04, -.40, 2.72)), k)]; staff(a, 2.4, c); add(0, a, -.9, 1.25)
    for i in range(2): a = _robe(f'p{i + 1}', k, 0, robe); staff(a, 1.7, [mesh('fl', *cyl(.035, .10, 8, .004), k)]); a.children[-1].location = (-.04, -.42, 1.78); add(0, a, -1.9 - .85 * i, 1.25, 1. + i)
    a = _robe('pope', k, 0, {'uarm.R': (-62, 0, 0), 'farm.R': (-60, 0, 0), 'uarm.L': (-75, 0, 0), 'farm.L': (-70, 0, 0)}, flare=.46); pf = [(0, .115), (.06, .125), (.09, .118), (.14, .128), (.17, .118), (.22, .118), (.25, .10), (.31, .06), (.34, .018), (.38, .03), (.41, .004)]; n = 16; vv = [(r * math.cos(6.2832 * i / n), r * math.sin(6.2832 * i / n) - .02, 1.60 + z) for z, r in pf for i in range(n)]
    ti = mesh('tiara', vv, [(j * n + i, j * n + (i + 1) % n, (j + 1) * n + (i + 1) % n, (j + 1) * n + i) for j in range(len(pf) - 1) for i in range(n)], k); ti.parent = a; crv = [(-.04, -.42 + .0, 1.75)] + [(-.04, -.42 - .11 + .11 * math.cos(q), 1.86 + .11 * math.sin(q)) for q in np.linspace(0, 4.4, 14)]; tp = [beam('cr', p, q, .016, k) for p, q in zip(crv, crv[1:])]; staff(a, 1.75, tp); add(0, a, -4.0, 1.25, .4)
    can = obj('canopy', None); q = mesh('cn', *_box((-.75, -.95, 2.45), (.75, .95, 2.52)), k); q.parent = can; vl_ = []
    for i in range(24): u = -.95 + 1.9 * i / 24; q = mesh('fr', [(0, u, 2.46), (0, u + .079, 2.46), (0, u + .04, 2.20)], [(0, 1, 2)], k); q.parent = can
    add(0, can, -4.0, 1.25, 0, 0)
    for i, dx in enumerate((-.92, .92)): a = _robe(f'cb{i}', k, 0, robe, hem=.3, flare=.30); staff(a, 2.46, []); add(0, a, -4.0 + dx, 1.25, i * 1.3 + .3)
    # II. plague
    a = _robe('doc', k, 0, {'spine': (10, 0, 0), 'uarm.R': (-52, 0, 0), 'farm.R': (-40, 0, 0), 'uarm.L': (-40, 0, 0), 'farm.L': (-70, 0, 0), 'head': (4, 0, 0)}, hem=.10, flare=.34); bk = [(0, -.10, 1.66), (0, -.22, 1.60), (0, -.34, 1.52), (0, -.43, 1.42)]
    for (p, q), (r0, r1) in zip(zip(bk, bk[1:]), ((.055, .04), (.04, .026), (.026, .006))): v, f = cyl(r0, (Vector(q) - Vector(p)).length * 1.08, 12, r1); m = mesh('beak', v, f, k); m.location = (Vector(p) + Vector(q)) / 2; m.rotation_euler = (Vector(q) - Vector(p)).to_track_quat('Z', 'Y').to_euler(); m.parent = a
    bpy.context.view_layer.update(); hb = a.pose.bones['head']; hq = hb.matrix.to_quaternion() @ hb.bone.matrix_local.to_quaternion().inverted(); ht = hb.head + (hb.tail - hb.head) * .80; print('hat', tuple(round(q, 3) for q in ht), 'head', tuple(round(q, 3) for q in hb.head))
    for r_, r2, z, h in ((.29, .29, .0, .018), (.118, .105, .075, .17)): m = mesh('hat', *cyl(r_, h, 24, r2), k); m.location = ht + hq @ Vector((0, -.01, z)); m.rotation_mode = 'QUATERNION'; m.rotation_quaternion = hq; m.parent = a       # pulled down on the head, and it nods with it
    q = mesh('cane', *cyl(.013, 1.25, 8), k); q.location = (-.16, -.56, .66); q.rotation_euler = (.14, 0, 0); q.parent = a; add(1, a, -2.4, .95, 0, .8, y=-2.6)
    # III. a republic arrives, in step
    for i in range(7):
        ar, o, J = figure(f's{i}', 'male', k, 0, tunic=k, hem=.62, flare=.22); pose(ar, {'uarm.R': (-32, 0, 0), 'farm.R': (-100, 0, 0), 'uarm.L': (14, 0, 0)}); m = mesh('shako', *cyl(.105, .22, 14, .135), k); m.location = (0, -.02, 1.80); m.parent = ar; m = mesh('plume', *cyl(.022, .20, 8, .034), k); m.location = (0, -.12, 1.98); m.parent = ar
        m = mesh('gun', *cyl(.021, 1.35, 6, .012), k); m.location = (-.20, -.33, 1.36); m.rotation_euler = (-.07, 0, 0); m.parent = ar; m = mesh('bay', *cyl(.010, .46, 4, .002), k); m.location = (-.20, -.27, 2.26); m.rotation_euler = (-.07, 0, 0); m.parent = ar; m = mesh('pack', *_box((-.17, .13, 1.08), (.17, .32, 1.42)), k); m.parent = ar; add(2, ar, 2.4 + i * .84, -1.55, i % 1 * 0., 1.25)
    # IV. a wasp, and another
    def scooter(i):
        e = obj(f'sc{i}', None); L = []
        for y in (-.60, .62): m = wheel('w', .215, k, 5, .09); m.rotation_euler = (0, 0, math.pi / 2); m.location = (0, y, .215); L.append(m)
        prof = [(-.40, .28), (-.46, .62), (-.50, 1.0), (-.44, 1.03), (-.36, .66), (-.28, .34), (.10, .30), (.20, .62), (.16, .74), (.30, .79), (.86, .74), (.93, .52), (.80, .30), (.55, .40), (.42, .28)]; n = len(prof); v = [(x, y, z) for x in (-.13, .13) for y, z in prof]; m = mesh('body', v, [tuple(range(n)), tuple(range(n, 2 * n))[::-1]] + [(j, (j + 1) % n, n + (j + 1) % n, n + j) for j in range(n)], k); L.append(m)
        L += [beam('hb', (-.30, -.42, 1.04), (.30, -.42, 1.04), .016, k), beam('fk', (0, -.60, .215), (0, -.45, 1.), .03, k), beam('mir', (.26, -.42, 1.04), (.32, -.44, 1.25), .008, k)]; m = mesh('hl', *cyl(.07, .10, 12), k); m.rotation_euler = (math.pi / 2, 0, 0); m.location = (0, -.53, 1.0); L.append(m); m = mesh('mr', *cyl(.055, .02, 12), k); m.location = (.32, -.44, 1.29); m.rotation_euler = (math.pi / 2, 0, 0); L.append(m)
        for j in range(1 + (i == 0)):
            ar, o, J = figure(f'rd{i}{j}', 'male' if j == 0 else 'female', k, 0); ar.location = (0, .28 + .34 * j, -.10); pose(ar, {'spine': (8, 0, 0), 'uarm': (-52 if j == 0 else -40, 0, 0), 'farm': (-26 if j == 0 else -75, 0, 0), 'thigh': (-84, 0, 0), 'shin': (84, 0, 0)}); L.append(ar)
            if j == 0: bmh = bmesh.new(); bmesh.ops.create_uvsphere(bmh, u_segments=16, v_segments=10, radius=.135); me = bpy.data.meshes.new('hm'); bmh.to_mesh(me); bmh.free(); me.materials.append(k); m = obj('hm', me); m.location = (0, .26, 1.545); L.append(m)
            else:
                for q in range(7): m = beam('scarf', (0, .62 + q * .07, 1.36 + .02 * math.sin(q)), (0, .69 + q * .07, 1.36 + .02 * math.sin(q + 1)), .028 - .002 * q, k); L.append(m)
        for m in L: m.parent = e
        return e
    add(3, scooter(0), -4.2, 4.6, 0, 0); add(3, scooter(1), 9.8, -5.4, 0, 0); add(3, scooter(2), -14.4, 5.2, 0, 0)
    ALL = lambda o: [o] + [d for c in o.children for d in ALL(c)]
    for e in GR: 
        for d in GR[e]: d['all'] = ALL(d['o']); [setattr(q, 'visible_camera', False) for q in d['all']]; [setattr(q, 'visible_glossy', False) for q in d['all']]
    # what each century leaves in the frame
    PR = {n: [] for n in range(4)}; pot, po = append_model('potted_plant_01', '1k') if False else (None, [])
    wd = pbr('wood', A.ph_tex('rough_wood'), .8, .02, tint=(.6, .5, .4)); dark = flat('dk', (.03, .028, .025), .6); 
    for x in (-3.0, 3.05): fr = travertine(f'win{x}', 1., .5, .7); [setattr(o, 'location', l) for o, l in ((stone_block('w1', (.16, .14, 1.9), fr, 20, .004, .02, 1, bevel=.008), (x - .55, .42, 1.15)), (stone_block('w2', (.16, .14, 1.9), fr, 20, .004, .02, 2, bevel=.008), (x + .55, .42, 1.15)), (stone_block('w3', (1.42, .20, .16), fr, 20, .004, .02, 3, bevel=.008), (x, .40, 2.18)), (stone_block('w4', (1.46, .24, .12), fr, 20, .004, .02, 4, bevel=.008), (x, .38, .16)))]; mesh('vo', *_box((x - .48, .465, .22), (x + .48, .60, 2.1)), dark)
    def shutters(e, col, op):
        m = pbr(f'sh{e}', A.ph_tex('rough_wood'), .5, .01, tint=col)
        for x in (-3.0, 3.05):
            for sg in (-1, 1):
                h = obj('hinge', None); h.location = (x + sg * .48, .44, 0); h.rotation_euler = (0, 0, sg * op)
                q = mesh('leaf', *_box((-.46 if sg > 0 else 0, -.03, .24), (0 if sg > 0 else .46, .0, 2.08)), m); q.parent = h; PR[e].append(q)
                for s_ in range(22): q = mesh('slat', *_box((-.42 if sg > 0 else .04, -.045, .32 + s_ * .078), (-.04 if sg > 0 else .42, -.028, .372 + s_ * .078)), m); q.parent = h; PR[e].append(q)
    shutters(0, (.55, .36, .20), .25); shutters(1, (.30, .22, .15), 0); shutters(2, (.35, .42, .40), .15); shutters(3, (.20, .42, .24), .5)
    for x in (-3.0, 3.05): PR[1] += [beam('plk', (x - .62, .30, .55 + .1 * (x > 0)), (x + .62, .30, 1.75), .05, wd, True), beam('plk', (x - .62, .28, 1.75), (x + .62, .28, .6), .05, wd, True)]     # nailed shut
    im = leafmat('ivy', GREEN, .3); iv = ivy_mesh(ivy(5, (-2.15, -.8), 1., 2600, lambda x, z: .45), im); PR[2] += iv; PR[3] += iv
    r = np.random.default_rng(4); paper = [flat(f'pp{i}', c, .85) for i, c in enumerate(((.70, .62, .46), (.62, .16, .10), (.16, .30, .42), (.75, .60, .22)))]
    for i in range(7): x = 1.72 + (i % 3) * .30 + r.uniform(-.02, .02); z = .55 + (i // 3) * .42; q = mesh('poster', *_box((x, .455, z), (x + .26, .466, z + .37)), paper[i % 4]); PR[3].append(q); [PR[3].append(mesh('ln', *_box((x + .03, .452, z + .05 + .05 * j), (x + .23 - .04 * (j % 3), .4545, z + .07 + .05 * j)), dark)) for j in range(5)]
    cb = [((-6 + i * .5), .40, 3.10 - .12 * math.sin(math.pi * ((i * .5) % 4) / 4)) for i in range(25)]; PR[3] += [beam('cable', p, q, .009, dark) for p, q in zip(cb, cb[1:])]
    e, ob = append_model('street_lamp_02', '1k'); bpy.context.view_layer.update(); PR[3] += [q for q in ob if q.type == 'MESH']; e.location = (-2.05, .30, 1.2); e['mark'] = 1
    for i, (x, s_) in enumerate(((-1.95, .9), (1.85, .8), (-2.35, .65))): e, ob = append_model(('potted_plant_01', 'potted_plant_02', 'potted_plant_04')[i], '1k'); e.location = (x, .05, GZ); e.scale = (s_,) * 3; PR[3] += [q for q in ob if q.type == 'MESH']
    TN = [(1.05, .70, .38), (.50, .47, .42), (1.0, .62, .50), (1.08, .52, .26)]
    def upd(f):
        t = (f - 1) / FPS; e = max(i for i in range(4) if t >= E[i]); u = t - E[e]; Ls = (E + [13.])[e + 1] - E[e]; tr = smooth(1 - u / .45) if e else 0; out = smooth((u - (Ls - .45)) / .45) if e < 3 else 0; dim = (1 - .9 * tr) * (1 - .9 * out)
        for i in range(4):
            for q in PR[i]: q.hide_render = True
        for q in PR[e]: q.hide_render = False
        tn.outputs[0].default_value = (*TN[e], 1); az, el = [(-10, 13), (0, 20), (9, 14), (-7, 10)][e]; az += 60 * tr - 60 * out - 1.5 * u; el += 14 * tr + 14 * out; base = Vector((math.sin(math.radians(az)) * math.cos(math.radians(el)), math.cos(math.radians(az)) * math.cos(math.radians(el)), -math.sin(math.radians(el)))); sn.rotation_euler = base.to_track_quat('-Z', 'Y').to_euler()
        night = e == 1; sn.data.energy = (.30 if night else 5.6) * dim; sn.data.color = [(1, .80, .56), (.5, .66, 1.), (1, .92, .80), (1, .68, .40)][e]; bg.inputs[1].default_value = (.06 if night else .28) * (.35 + .65 * dim); fl = 1 + .20 * mnoise.noise((t * 6, 0, 0)) + .1 * mnoise.noise((t * 14, 2, 0)); lan.data.energy = 900 * fl * dim if night else 0
        for i in range(4):
            for d in GR[i]:
                for q in d['all']: q.hide_render = i != e
        for d in GR[e]:
            x = d['x'] + d['v'] * u; o = d['o']; y = d['y']
            if night: lan.location = (x - .55 + .04 * math.sin(t * 3), -6.2, GZ + 1.02 + .03 * math.sin(t * 6)); z = GZ
            else: dy = .3 - y; z = GZ - .02 + math.tan(math.radians(el)) * dy; x -= base.x / base.y * dy
            s = math.sin(u * 5.6 * d['walk'] + d['ph']); c = math.cos(u * 5.6 * d['walk'] + d['ph']); o.location = (x, y, z + (.02 * abs(c) if d['walk'] else .006 * math.sin(u * 40))); o.rotation_euler = (0, 0, math.radians(d['face']))
            if d['walk'] and o.type == 'ARMATURE': g_ = 24 if e == 2 else 15; pose(o, {'thigh.L': (-g_ * s - 3, 0, 0), 'thigh.R': (g_ * s - 3, 0, 0), 'shin.L': (g_ * max(0, c) + 4, 0, 0), 'shin.R': (g_ * max(0, -c) + 4, 0, 0)} | ({'uarm.L': (g_ * s, 0, 0)} if e == 2 else {}))
        jet.step(t + 9, 0, .392, 1.05); pool.step(t + 20, .392, 1., (0, -.0)); film.step(t + 5, .9)
    camera([(0, -7.0, .72), (0, -7.0, .72)], [(0, .4, .62), (0, .4, .62)], [36, 36])
    return dict(update=upd, spp=16)

# ------------------------------------------------------------------ 21  the city
def _tileroof(name, L, D, rise, mat, over=.35):
    """gable roof, ridge along x, with real coppi: the light needs something to catch"""
    out = []; nx = int(min(L / .055, 520)); ny = int(min(D / 2 / .10, 90)); V = []; F = []; T = []
    for sg in (-1, 1):
        x = np.linspace(-L / 2 - over, L / 2 + over, nx); s = np.linspace(0, 1.06, ny); X, S_ = np.meshgrid(x, s, indexing='ij'); row = S_ * D / 2 / .36; wav = np.abs(np.sin(X * math.pi / .22)) ** .8 * .075; step = (1 - np.mod(row, 1)) * -.028
        jit = np.random.default_rng(int(L * 100)).random((400, 200))[(np.floor(X / .22).astype(int) % 400), np.floor(row).astype(int) % 200]; Z = rise * (1 - S_) + wav + step + .022 * jit + .10 * np_fbm(X * .25, S_ * 1.5, int(L * 7), 3, 1.); Y = sg * S_ * (D / 2 + over); k = len(V) and sum(len(q) for q in V); V.append(np.stack([X, Y, Z], -1).reshape(-1, 3)); F.append(gridfaces(nx, ny, sg > 0) + (k or 0)); T.append(np.clip(jit * .8 + .1, 0, 1).ravel())
    o = mesh(name, [(0, 0, 0)], [], mat); set_mesh(o, np.concatenate(V), np.concatenate(F), {'tone': np.concatenate(T)}, True); return o

def _tilemat():
    m, nt, b, out = material('coppi'); w = coords(nt, 'World'); at = nt.add('ShaderNodeAttribute', attribute_name='tone').outputs['Fac']; c = nt.ramp(at, [(0, (.21, .095, .050)), (.35, (.36, .17, .085)), (.7, (.46, .25, .13)), (1, (.55, .38, .24))]); c = nt.mix(nt.maprange(nt.noise(w, .9, 7, .7), .46, .68, 0, .75), c, (.115, .095, .065, 1)); c = nt.mix(nt.maprange(nt.noise(w, 5., 5, .7), .60, .70, 0, .6), c, (.33, .30, .14, 1)); nt.set(b, 'Base Color', c); nt.set(b, 'Roughness', .85); nt.set(b, 'Normal', nt.add('ShaderNodeBump', {'Height': nt.noise(w, 30, 4, .7), 'Strength': .5, 'Distance': .02}).outputs[0]); return m

def _lathe(prof, n, mat, ribs=0, amp=0.):
    V = []; 
    for r, z in prof:
        for i in range(n): a = 2 * math.pi * i / n; q = r * (1 + (amp * max(0, math.cos(a * ribs)) ** 24 if ribs else 0)); V.append((q * math.cos(a), q * math.sin(a), z))
    return mesh('lathe', V, [(j * n + i, j * n + (i + 1) % n, (j + 1) * n + (i + 1) % n, (j + 1) * n + i) for j in range(len(prof) - 1) for i in range(n)], mat, True)

def _dome(x, y, z, R, mat, lead, st, big=False):
    e = obj('dome', None); L = [_lathe([(R * 1.02, 0), (R * 1.02, R * .75), (R * 1.10, R * .78), (R * 1.10, R * .84), (R, R * .86)], 64, mat)]
    for i in range(16): a = 2 * math.pi * i / 16; q = mesh('col', *cyl(R * .045, R * .62, 8), st, True); q.location = (R * 1.06 * math.cos(a), R * 1.06 * math.sin(a), R * .38); L.append(q); a += math.pi / 16; w = mesh('wn', *_box((-.02 * R, -.085 * R, .18 * R), (.02 * R, .085 * R, .60 * R)), flat('wnd', (.03, .03, .035), .3)); w.location = (R * 1.012 * math.cos(a), R * 1.012 * math.sin(a), 0); w.rotation_euler = (0, 0, a); L.append(w)
    pr = [(R * math.cos(t) ** .92, R * .86 + R * 1.16 * math.sin(t)) for t in np.linspace(0, 1.42, 22)]; L.append(_lathe(pr, 192, lead, 16, .022)); zt = pr[-1][1]; q = R * .17
    L += [_lathe([(q * 1.3, zt - .02 * R), (q * 1.3, zt + .05 * R), (q, zt + .05 * R), (q, zt + .30 * R), (q * 1.25, zt + .31 * R), (q * 1.2, zt + .35 * R), (q * .75, zt + .46 * R), (q * .12, zt + .58 * R), (q * .12, zt + .64 * R), (0, zt + .65 * R)], 24, mat), beam('x', (0, 0, zt + .62 * R), (0, 0, zt + .84 * R), .012 * R, st), beam('x', (-.05 * R, 0, zt + .77 * R), (.05 * R, 0, zt + .77 * R), .012 * R, st)]
    for o in L: o.parent = e
    e.location = (x, y, z); return e

def _pine(h, sd, mt, ml):
    """umbrella pine"""
    r = np.random.default_rng(sd); e = obj('pine', None); L = [mesh('tk', *cyl(.38, h * .8, 9, .22), mt, True)]; L[0].location = (0, 0, h * .4); C = []; 
    for i in range(9): a = i * 2.4; d = r.uniform(1.6, 3.6); p = (d * math.cos(a), d * math.sin(a), h * (.90 + r.uniform(-.02, .04))); L.append(beam('br', (0, 0, h * .72), p, .09, mt)); C.append(p)
    n = 5200; k = r.integers(0, 9, n); c = np.array(C)[k]; q = r.normal(0, 1, (n, 3)); q /= np.linalg.norm(q, axis=1, keepdims=True); q *= r.uniform(.6, 1.05, n)[:, None]; P = c + q * np.array([1.9, 1.9, .75]); P[:, 2] = np.maximum(P[:, 2], h * .86 + .25 * q[:, 2]); d = r.normal(0, 1, (n, 3)); d /= np.linalg.norm(d, axis=1, keepdims=True); s = np.cross(d, r.normal(0, 1, (n, 3))); s /= np.linalg.norm(s, axis=1, keepdims=True); a = .30; V = np.stack([P - d * a - s * a * .5, P + d * a - s * a * .5, P + d * a + s * a * .5, P - d * a + s * a * .5], 1).reshape(-1, 3); lv = mesh('lv', [(0, 0, 0)], [], ml); set_mesh(lv, V, np.arange(4 * n).reshape(-1, 4), {'tone': np.repeat(np.clip(.5 + .5 * q[:, 2] / 1.05 + r.normal(0, .15, n), 0, 1), 4)}); L.append(lv)
    for o in L: o.parent = e
    return e

def s21():
    frames(int(15.5 * FPS)); N = bpy.context.scene.frame_end
    w = world_hdri('qwantani_sunrise_puresky', .85, math.radians(-90 + 62), sat=1.05); sn = sun(7.5, 0, 6.2, (1, .60, .32), .7); sd = Vector((-.62, -.78, -.135)); sn.rotation_euler = sd.to_track_quat('-Z', 'Y').to_euler()
    b, wl0, st, lion, g = _fountain((1.0, .62, .36), .7, stone_age=.45, wide=5.2); jet = Jet(water_mat('jet', refr=True), MOUTH); pool = Pool(water_mat('pool', (.80, .93, .88))); pool.o.scale = (1.085, 1.33, 1); V = verts(b); setattr_(b, 'wetm', np.where(V[:, 2] > -.38, .8, 0))
    bpy.data.objects.remove(bpy.data.objects['wall']); bpy.data.objects['ground'].location.z = -.01
    tm = _tilemat(); cols = [(1.02, .66, .40), (1.06, .74, .50), (.98, .55, .36), (1.08, .84, .62), (.92, .50, .34), (1.05, .80, .66)]; wm = [pbr(f'w{i}', A.ph_tex(('plastered_wall_04', 'plastered_wall_02', 'painted_plaster_wall')[i % 3]), 4.5, .02, 'World', tint=c, var=.3, dirt=.35, val=.95) for i, c in enumerate(cols)]
    gl = flat('glass', (.02, .022, .028), .12); fr = flat('frame', (.55, .47, .36), .8); shm = [flat('sg', (.045, .10, .06), .6), flat('sb', (.16, .085, .045), .6), flat('sgr', (.10, .12, .12), .6)]; rng = np.random.default_rng(12); dk = flat('dk', (.03, .03, .03), .6)
    lit = emit('lit', (1., .55, .20), 3.2)
    BX = {}                                              # batches: material -> verts, faces
    def bx(mat, a, b_, M=None):
        v, f = _box(a, b_); d = BX.setdefault(mat.name, [mat, [], []]); k = len(d[1]); d[1] += [tuple(M @ Vector(q)) for q in v] if M else v; d[2] += [tuple(i + k for i in q) for q in f]
    def house(x, y, wx, wy, h, rz, near, mi, skip=False):
        M = Matrix.Translation((x, y, GZ)) @ Matrix.Rotation(rz, 4, 'Z'); m = wm[mi % 6]; bx(m, (-wx / 2, -wy / 2, 0), (wx / 2, wy / 2, h), M); al = wx >= wy; L, D = (wx, wy) if al else (wy, wx); rise = D / 2 * rng.uniform(.30, .40); flat_ = rng.random() < .16 and not near
        bx(fr, (-wx / 2 - .28, -wy / 2 - .28, h - .30), (wx / 2 + .28, wy / 2 + .28, h - .02), M)
        if flat_:
            bx(m, (-wx / 2, -wy / 2, h), (wx / 2, -wy / 2 + .25, h + .95), M); bx(m, (-wx / 2, wy / 2 - .25, h), (wx / 2, wy / 2, h + .95), M); bx(m, (-wx / 2, -wy / 2, h), (-wx / 2 + .25, wy / 2, h + .95), M); bx(m, (wx / 2 - .25, -wy / 2, h), (wx / 2, wy / 2, h + .95), M); bx(wm[(mi + 1) % 6], (-wx * .2, -wy * .2, h), (wx * .2, wy * .25, h + 2.6), M)
        else:
            if near: o = _tileroof('roof', L, D, rise, tm)
            else: o = SR[int(rng.integers(0, 5))]; o = bpy.data.objects.new('roof', o.data); bpy.context.scene.collection.objects.link(o); o.scale = (L / 12, D / 9, rise / 1.6)
            o.matrix_world = M @ Matrix.Translation((0, 0, h)) @ Matrix.Rotation(0 if al else math.pi / 2, 4, 'Z') @ (Matrix.Diagonal((*o.scale, 1)))
            tri = [(-L / 2, -D / 2, h - .05), (-L / 2, D / 2, h - .05), (-L / 2, 0, h + rise - .02)]; R2 = Matrix.Rotation(0 if al else math.pi / 2, 4, 'Z'); d = BX.setdefault(m.name, [m, [], []])
            for sg in (1, -1): k = len(d[1]); d[1] += [tuple(M @ R2 @ Vector((p[0] * sg, p[1], p[2]))) for p in tri]; d[2].append((k, k + 1, k + 2))
            for _ in range(rng.integers(1, 4)): u, v = rng.uniform(-L * .4, L * .4), rng.uniform(-D * .25, D * .25); z = h + rise * (1 - abs(v) / (D / 2)); M2 = M @ R2; bx(wm[(mi + 2) % 6], (u - .32, v - .26, z - .5), (u + .32, v + .26, z + 1.15), M2); bx(fr, (u - .40, v - .34, z + 1.15), (u + .40, v + .34, z + 1.25), M2)
            if near and rng.random() < .8: u = rng.uniform(-L * .3, L * .3); M2 = M @ R2; bx(dk, (u - .015, -.015, h + rise), (u + .015, .015, h + rise + 2.4), M2); [bx(dk, (u - .35 + .05 * q, -.01, h + rise + 1.9 + q * .09), (u + .35 - .05 * q, .01, h + rise + 1.915 + q * .09), M2) for q in range(5)]
        fl = max(2, int(h / 3.15)); s = shm[mi % 3]
        for face in range(4):
            Wd = wx if face % 2 == 0 else wy; dp = (wy if face % 2 == 0 else wx) / 2; Mf = M @ Matrix.Rotation(face * math.pi / 2, 4, 'Z') @ Matrix.Translation((0, -dp, 0)); n = max(1, int(Wd / 2.7))
            for i in range(n):
                for j in range(fl): 
                    cx = (i + .5) / n * Wd - Wd / 2; cz = 1.6 + j * 3.2; 
                    if cz + 1.3 > h or (skip and face == 0 and j < 2 and abs(cx) < 3.0): continue
                    bx(lit if rng.random() < .05 else gl, (cx - .45, -.02, cz - .75), (cx + .45, .1, cz + .75), Mf)
                    if near or rng.random() < .8: bx(fr, (cx - .58, -.07, cz + .75), (cx + .58, .1, cz + .90), Mf); bx(fr, (cx - .58, -.10, cz - .88), (cx + .58, .1, cz - .75), Mf); op = rng.random() < .7; [bx(s, (cx + sg * (.93 if op else .24) - .23, -.09, cz - .75), (cx + sg * (.93 if op else .24) + .23, -.03, cz + .75), Mf) for sg in (-1, 1)]
    SR = [_tileroof(f'sr{i}', 12, 9, 1.6, tm) for i in range(5)]
    for o in SR: o.location.z = -200
    house(0, .47 + 5.2, 11.5, 10.4, 13.4, 0, True, 0, True)                         # the house behind the fountain
    near = [(-11.5, 5.0, 9.5, 11, 15.5, .04, 1), (11.8, 5.5, 10, 12, 14, -.03, 3), (-13.5, -9, 9, 13, 14.5, .08, 2), (14, -8.5, 9.5, 13, 16, -.06, 5), (-6, 19.5, 13, 9, 14.5, .10, 3), (8, 20, 12, 10, 16.5, -.05, 1), (-19.5, 18, 11, 12, 15, .16, 4), (21, 19, 11, 12, 14, .05, 0), (0, 33, 13, 10, 16, .02, 2), (-24, 4, 11, 14, 15, .1, 5), (25, 4, 12, 13, 16, -.08, 4)]
    for x, y, a_, c_, h, rz, mi in near: house(x, y, a_, c_, h, rz, True, mi)
    used = [(n[0], n[1]) for n in near] + [(0, 6)]; HL = lambda x, y: 9 * math.exp(-((x + 120) / 90) ** 2 - ((y - 330) / 110) ** 2) + 7 * math.exp(-((x - 190) / 80) ** 2 - ((y - 380) / 120) ** 2) - 5 * smooth((y - 40) / 150)
    keepout = [(62, 128, 26), (-88, 205, 34), (128, 330, 118), (-26, 96, 15), (-190, 420, 62)]
    for gy in range(3, 46):
        for gx in range(-28, 29):
            x = gx * 12.2 + 4.5 * math.sin(gy * 1.7) + rng.uniform(-1, 1); y = gy * 12.4 + 3.5 * math.sin(gx * .9) + rng.uniform(-1, 1)
            if abs(x) > 26 + y * .72 or y < 26 or any(abs(x - p) < 11.5 and abs(y - q) < 11 for p, q in used) or any(math.hypot(x - p, y - q) < r_ for p, q, r_ in keepout): continue
            if rng.random() < .05: continue
            z0 = HL(x, y); h = rng.uniform(11, 18) + z0; house(x, y, rng.uniform(8.5, 11.6), rng.uniform(8.5, 11.8), h, rng.uniform(-.15, .15), False, int(rng.integers(0, 6)))
    for m, v, f in BX.values(): mesh('batch', v, f, m)
    cobg = pbr('street', A.ph_tex('cobblestone_floor_08'), 3, .03, 'World', val=.5); mesh('streets', [(-900, .45, GZ - .02), (900, .45, GZ - .02), (900, 1500, -8), (-900, 1500, -8)], [(0, 1, 2, 3)], cobg)
    rp = flat('line', (.5, .48, .42), .9); r3 = np.random.default_rng(6); cl = []                              # somebody's washing
    for z0, y0, x0, x1 in ((6.6, -.35, -3.6, 1.2), (9.9, -.40, -.4, 4.2)):
        pts = [(lerp(x0, x1, u), y0, GZ + z0 - .22 * math.sin(math.pi * u)) for u in np.linspace(0, 1, 13)]; [beam('ln', p, q, .008, rp) for p, q in zip(pts, pts[1:])]; [beam('hk', (x, y0, GZ + z0), (x, .5, GZ + z0 + .1), .014, rp) for x in (x0, x1)]; x = x0 + .3
        while x < x1 - .5:
            wd_, hh_ = r3.uniform(.42, .85), r3.uniform(.55, 1.15); c = [(.80, .78, .72), (.72, .70, .66), (.52, .16, .12), (.24, .36, .50), (.78, .62, .28), (.80, .76, .70)][int(r3.integers(0, 6))]; zt = GZ + z0 - .22 * math.sin(math.pi * (x + wd_ / 2 - x0) / (x1 - x0)); gx = np.linspace(0, wd_, 14); gz = np.linspace(0, hh_, 14); XX, ZZ = np.meshgrid(gx, gz, indexing='ij'); P_ = np.stack([x + XX, y0 + 0 * XX, zt - ZZ], -1).reshape(-1, 3); q = mesh('cloth', [(0, 0, 0)], [], flat('cloth', c, .9)); update_mesh(q, P_, gridfaces(14, 14)); cl.append((q, P_, ZZ.ravel() / hh_, r3.uniform(0, 6))); x += wd_ + r3.uniform(.04, .22)
    # domes, a campanile, pines, and the thing it once belonged to
    dst = pbr('dst', A.ph_tex('plastered_wall_04'), 6, .02, 'World', tint=(1.05, .92, .74), var=.25, dirt=.3); lead = pbr('lead', A.ph_tex('plastered_wall_04'), 5, .02, 'World', tint=(.42, .47, .50), var=.3, dirt=.4); tv = travertine('ch', 3., .3, .5, kind='World', bump=.02)
    _dome(62, 128, 20, 11.5, dst, lead, tv); _dome(-26, 96, 15, 6.2, dst, lead, tv); _dome(-190, 420, 34, 27, dst, lead, tv); _dome(-88, 205, 18, 8.5, dst, lead, tv); BX.clear()
    for x, y, a_, h in ((62, 128, 27, 22), (-26, 96, 15, 16.5), (-190, 420, 70, 38), (-88, 205, 20, 19)): bx(dst, (x - a_ / 2, y - a_ / 2, GZ - 6), (x + a_ / 2, y + a_ / 2, h - 1.)); bx(fr, (x - a_ / 2 - .5, y - a_ / 2 - .5, h - 1.6), (x + a_ / 2 + .5, y + a_ / 2 + .5, h - .8)); bx(dst, (x - a_ * .3, y - a_ / 2 - .8, h - 2), (x + a_ * .3, y - a_ / 2 + .5, h + 3.4))
    for x, y, s_, h in ((-46, 118, 5.2, 34), (24, 74, 4.2, 26), (102, 190, 6, 38)):                      # brick bell towers
        bx(wm[4], (x - s_ / 2, y - s_ / 2, GZ - 4), (x + s_ / 2, y + s_ / 2, h)); 
        for j in range(int(h / 6), int(h / 4.2) + 1):
            z = j * 4.2; bx(fr, (x - s_ / 2 - .25, y - s_ / 2 - .25, z), (x + s_ / 2 + .25, y + s_ / 2 + .25, z + .3)); [bx(gl, (x + u - .42, y - s_ / 2 - .04, z + 1.1), (x + u + .42, y - s_ / 2 + .3, z + 3.2)) for u in (-1.1, 1.1)]; [bx(gl, (x - s_ / 2 - .04, y + u - .42, z + 1.1), (x - s_ / 2 + .3, y + u + .42, z + 3.2)) for u in (-1.1, 1.1)]
        p = mesh('cap', *cyl(s_ * .78, 3.2, 4, .05), tm); p.location = (x, y, h + 1.6); p.rotation_euler = (0, 0, math.pi / 4)
    for m, v, f in BX.values(): mesh('batch2', v, f, m)
    mt = flat('trunk', (.16, .095, .06), .9); ml = leafmat('pine', [(0, (.018, .032, .014)), (.6, (.045, .075, .026)), (1, (.10, .13, .045))], .2); PS = [_pine(15 + i, i, mt, ml) for i in range(3)]; hold = []
    def clone(e, loc, s_, rz):
        E_ = bpy.data.objects.new('pn', None); bpy.context.scene.collection.objects.link(E_)
        for c in e.children: q = bpy.data.objects.new('p', c.data); q.matrix_local = c.matrix_local.copy(); bpy.context.scene.collection.objects.link(q); q.parent = E_
        E_.location = loc; E_.scale = (s_,) * 3; E_.rotation_euler = (0, 0, rz)
    for i in range(64): 
        a = rng.uniform(0, 1); x, y = [(rng.normal(150, 60), rng.normal(215, 25)), (rng.normal(-125, 45), rng.normal(330, 40)), (rng.normal(40, 120), rng.normal(480, 40)), (rng.normal(-60, 14), rng.normal(150, 12))][i % 4]; clone(PS[i % 3], (x, y, HL(x, y) + 3 - (i % 4 == 0) * 3), rng.uniform(1.0, 1.5), rng.uniform(0, 6))
    for e in PS: e.location = (0, 0, -300)
    trc = travertine('col', 2., .6, .8, blocks='tone', bump=.02, kind='World')                         # what is left of the ring, turned so that its broken end shows
    def kp(i, t, c, cw): hi = 50 if i < 38 or i > 76 else 31; return (cw[:, 2] < hi + 2.5 * np.sin(i * 2.1))
    V2, F2, I2, C2, T2 = ring(list(range(0, 80, 1)), keep=kp); o2 = mesh('colosseum', [(0, 0, 0)], [], trc); set_mesh(o2, V2, F2, {'tone': T2}); ms = inner_mass(30, mat=pbr('im', A.ph_tex('medieval_wall_01'), 6, .08, 'World', val=.8)); 
    for q in (o2, ms): q.location = (128, 330, -1.); q.rotation_euler = (0, 0, 2.5)
    for k, (y, h, sd_, c) in enumerate(((900, 42, 5, (.10, .115, .10)), (1700, 130, 6, (.12, .135, .15)), (3000, 330, 8, (.15, .17, .21)))):
        x = np.linspace(-1.3 * y, 1.3 * y, 600); z = h * (.30 + .5 * np_fbm(x / y * 2.4 + 5 * k, 0 * x, sd_, 6, 1.) + .5 * np.exp(-((x / y + .25) / .4) ** 2)) - 6; V3 = np.concatenate([np.stack([x, 0 * x + y, z], 1), np.stack([x, 0 * x + y - .25 * y, 0 * x - 12], 1)]); n = len(x); mesh('hill', V3.tolist(), [(i, i + 1, n + i + 1, n + i) for i in range(n - 1)], flat(f'hl{k}', c, .95), True)
    def upd(f):
        t = f / FPS
        if t < 9:
            for q, P_, u, ph in cl: V_ = P_.copy(); V_[:, 1] -= u * (.05 + .05 * np.sin(t * 1.9 + ph + P_[:, 0] * 3)) + .02 * np.sin(P_[:, 0] * 17 + ph) * u; update_mesh(q, V_)
        jet.step(t + 9, 0, .392, 1.05) if t < 6 else setattr(jet.o, 'hide_render', True); pool.step(t + 20, .392, 1., (0, 0)) if t < 6 else None
    camera([(-.25, -2.3, .15), (-.5, -4.8, 1.9), (-1.0, -8.5, 9.5), (-1.2, -9.5, 20.5), (-.4, -8.0, 28.5), (.6, -5.0, 33.0)], [(0, -.2, .15), (0, .4, 1.4), (.2, 9, 10.2), (1.5, 40, 16.5), (4, 80, 21.), (8, 100, 25.0)], [34, 30, 28, 28, 30, 32], ease=lambda t: t * .55 + .45 * smooth(t), shake=.0015)
    return dict(update=upd, spp=14)
