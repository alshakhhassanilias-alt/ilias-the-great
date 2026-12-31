"""The title, the square through the centuries, and the city from above."""
from lib import *
from shots_a import update_mesh, gridfaces, np_fbm, cyl
from shots_b import beam, wheel, attach, put, crowd_of
from shots_c import ivy, ivy_mesh
import plants as PL
from shots_d import _fountain, water_mat, Film, Pool, Jet, MOUTH, GZ, _box, setattr_, verts
from colosseum import *
from people import figure, pose, curl, stride, legik, stand, plant, weave
import shots_const as K, props as PR_

# ------------------------------------------------------------------ 05  the title is cut in stone
def s05():
    from PIL import Image, ImageDraw, ImageFont; from scipy import ndimage as ndi
    frames(int(5.5 * FPS)); N = bpy.context.scene.frame_end; W_, H_ = 2700, 1152; ft = ImageFont.truetype(f'{A.WORK}/dl/fonts/cinzel.ttf', 232); im = Image.new('L', (W_ * 2, H_ * 2), 0); d = ImageDraw.Draw(im); ft = ft.font_variant(size=835); x = 0; txt = 'SPOLIA'; tr = 133
    wd = [d.textlength(c, ft) for c in txt]; x = W_ - (sum(wd) + tr * 5) / 2
    for c, w in zip(txt, wd): d.text((x, H_ + 297), c, font=ft, fill=255, anchor='ls'); x += w + tr
    m = np.asarray(im.resize((W_, H_), Image.LANCZOS)).astype(float) / 255; dt = ndi.distance_transform_edt(m > .5) + (m - .5) * (m > .5) * 0; dt = ndi.gaussian_filter(dt, 1.3); px = 2.6 / W_
    dep = np.minimum(dt * px * 1.35, .034); X, Z = np.meshgrid((np.arange(W_) - W_ / 2) * px, (H_ / 2 - np.arange(H_)) * px, indexing='ij'); dep = dep.T
    rt = lambda a: (X * math.cos(a) + Z * math.sin(a), Z * math.cos(a) - X * math.sin(a)); grit = sum(w_ * np_fbm(*rt(a_), 130 + n_, 2, f_) for n_, (a_, f_, w_) in enumerate(((.35, 34., 1.), (1.25, 57., .7), (2.2, 93., .45), (2.9, 150., .3))))
    rng = np.random.default_rng(9); chis = np.zeros_like(X); kx = X[:, 0]; kz = Z[0]          # the mason's strokes: short, overlapping, each at its own slant
    for _ in range(2600):
        cx, cz = rng.uniform(-1.3, 1.3), rng.uniform(-.56, .56); an = .85 + .22 * math.sin(cx * 3.1 + 1.7 * cz) + rng.normal(0, .10); L_, w_ = rng.uniform(.018, .05), rng.uniform(.0030, .0052); R_ = L_ + .01
        i0, i1 = np.searchsorted(kx, (cx - R_, cx + R_)); j1, j0 = H_ - np.searchsorted(kz[::-1], (cz - R_, cz + R_)); x_, z_ = X[i0:i1, j0:j1] - cx, Z[i0:i1, j0:j1] - cz; p_, q_ = x_ * math.cos(an) + z_ * math.sin(an), z_ * math.cos(an) - x_ * math.sin(an)
        chis[i0:i1, j0:j1] = np.maximum(chis[i0:i1, j0:j1], np.exp(-(q_ / w_) ** 2) * np.clip(1 - (p_ / L_) ** 2, 0, 1) * rng.uniform(.5, 1.))
    r = .0018 * np_fbm(X, Z, 121, 5, 3.) + .00042 * grit + .0011 * chis * np.clip(1 - dep / .004, 0, 1)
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
    pool = Pool(water_mat('pool', (.80, .93, .88))); pool.o.scale = (1.085, 1.33, 1); jet = Jet(water_mat('jet', refr=True), MOUTH); film = Film([b], -.98, .98, -.40, .392, 420, 210, water_mat(), 1, ragged=True); film.settle(.94); V = verts(b); setattr_(b, 'wetm', np.where(V[:, 2] > -.38, .8, 0))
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
    gun0 = real_model('gun0', A.oga('musket-anquite-rifle', 'mosquete.blend'), Matrix(((.316, 0, 0, 0), (0, 0, .316, 0), (0, -.316, 0, 0), (0, 0, 0, 1))), mat=k); gun0.hide_render = True
    for i in range(7):
        ar, o, J = figure(f's{i}', 'male', k, 0, tunic=k, hem=.62, flare=.22); pose(ar, {'uarm.R': (-32, 0, 0), 'farm.R': (-100, 0, 0), 'uarm.L': (14, 0, 0)}); m = mesh('shako', *cyl(.105, .22, 14, .135), k); m.location = (0, -.02, 1.80); m.parent = ar; m = mesh('plume', *cyl(.022, .20, 8, .034), k); m.location = (0, -.12, 1.98); m.parent = ar
        gun = gun0.copy(); bpy.context.scene.collection.objects.link(gun); gun.location = (-.20, -.33, 1.43); gun.rotation_euler = (-.07, 0, 0); gun.parent = ar; m = mesh('bay', *cyl(.010, .46, 4, .002), k); m.location = (0, -.03, .95); m.parent = gun; m = mesh('pack', *_box((-.17, .13, 1.08), (.17, .32, 1.42)), k); m.parent = ar; add(2, ar, 2.4 + i * .84, -1.55, i % 1 * 0., 1.25)
    # IV. a wasp, and another
    def scooter(i):
        e = obj(f'sc{i}', None); L = []
        for y in (-.60, .62): m = mesh('w', *cyl(.215, .09, 40), k); m.rotation_euler = (0, math.pi / 2, 0); m.location = (0, y, .215); L.append(m)
        prof = [(-.40, .28), (-.46, .62), (-.50, 1.0), (-.44, 1.03), (-.36, .66), (-.28, .34), (.10, .30), (.20, .62), (.16, .74), (.30, .79), (.86, .74), (.93, .52), (.80, .30), (.55, .40), (.42, .28)]; n = len(prof); v = [(x, y, z) for x in (-.13, .13) for y, z in prof]; m = mesh('body', v, [tuple(range(n)), tuple(range(n, 2 * n))[::-1]] + [(j, (j + 1) % n, n + (j + 1) % n, n + j) for j in range(n)], k); L.append(m)
        L += [beam('hb', (-.30, -.42, 1.04), (.30, -.42, 1.04), .016, k), beam('fk', (0, -.60, .215), (0, -.45, 1.), .03, k), beam('mir', (.26, -.42, 1.04), (.32, -.44, 1.25), .008, k)]; m = mesh('hl', *cyl(.07, .10, 12), k); m.rotation_euler = (math.pi / 2, 0, 0); m.location = (0, -.53, 1.0); L.append(m); m = mesh('mr', *cyl(.055, .02, 12), k); m.location = (.32, -.44, 1.29); m.rotation_euler = (math.pi / 2, 0, 0); L.append(m)
        for j in range(1 + (i == 0)):
            ar, o, J = figure(f'rd{i}{j}', 'male' if j == 0 else 'female', k, 0); ar.location = (0, .28 + .34 * j, -.10); pose(ar, {'spine': (8, 0, 0), 'uarm': (-52 if j == 0 else -40, 0, 0), 'farm': (-26 if j == 0 else -75, 0, 0), 'thigh': (-84, 0, 0), 'shin': (84, 0, 0)}); L.append(ar)
            if j == 0: m = beam('cap', (0, .10, 1.585), (0, .19, 1.60), .045, k); L.append(m)          # nobody wore a helmet; a flat cap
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
    for x in (-3.0, 3.05): fr = travertine(f'win{x}', 1., .5, .7); [setattr(o, 'location', l) for o, l in ((stone_block('w1', (.16, .14, 1.9), fr, 60, .0009, .0035, 1, bevel=.008), (x - .55, .42, 1.15)), (stone_block('w2', (.16, .14, 1.9), fr, 60, .0009, .0035, 2, bevel=.008), (x + .55, .42, 1.15)), (stone_block('w3', (1.42, .20, .16), fr, 60, .0009, .0035, 3, bevel=.008), (x, .40, 2.18)), (stone_block('w4', (1.46, .24, .12), fr, 60, .0009, .0035, 4, bevel=.008), (x, .38, .16)))]; mesh('vo', *_box((x - .48, .465, .22), (x + .48, .60, 2.1)), dark)
    def shutters(e, col, op):
        m = pbr(f'sh{e}', A.ph_tex('green_rough_planks'), .9, .006, tint=col, sat=.15, val=1.5, var=.15, dirt=.35, rough=.65)
        for x in (-3.0, 3.05):
            for sg in (-1, 1):
                h = obj('hinge', None); h.location = (x + sg * .48, .44, 0); h.rotation_euler = (0, 0, sg * op)
                V, F = [], []; w0, w1 = (-.46, 0.) if sg > 0 else (0., .46)          # framed and louvred, the light falls through them
                def pc(a, b_, M=None): v, f = _box(a, b_); k_ = len(V); V.extend([tuple(M @ Vector(p)) for p in v] if M else v); F.extend([tuple(n + k_ for n in t) for t in f])
                for a, b_ in (((w0, -.034, .24), (w0 + .055, .0, 2.08)), ((w1 - .055, -.034, .24), (w1, .0, 2.08)), ((w0 + .055, -.034, .24), (w1 - .055, .0, .33)), ((w0 + .055, -.034, 2.0), (w1 - .055, .0, 2.08)), ((w0 + .055, -.034, 1.12), (w1 - .055, .0, 1.20))): pc(a, b_)
                for s_ in range(44):
                    z_ = .352 + s_ * .0378
                    if abs(z_ - 1.16) > .055: pc((w0 + .055, -.024, -.0035), (w1 - .055, .024, .0035), Matrix.Translation((0, -.017, z_)) @ Matrix.Rotation(.72 + .05 * math.sin(s_ * 7.3 + x + sg), 4, 'X'))
                q = mesh('leaf', V, F, m); q.parent = h; PR[e].append(q)
    shutters(0, (.55, .36, .20), .25); shutters(1, (.30, .22, .15), 0); shutters(2, (.35, .42, .40), .15); shutters(3, (.20, .42, .24), .5)
    for x in (-3.0, 3.05): PR[1] += [beam('plk', (x - .62, .30, .55 + .1 * (x > 0)), (x + .62, .30, 1.75), .05, wd, True), beam('plk', (x - .62, .28, 1.75), (x + .62, .28, .6), .05, wd, True)]     # nailed shut
    im = PL.ivymat(); iv = ivy_mesh(ivy(5, (-2.15, -.8), 1., 2600, lambda x, z: .45), im); PR[2] += iv; PR[3] += iv
    r = np.random.default_rng(4); paper = [flat(f'pp{i}', c, .85) for i, c in enumerate(((.70, .62, .46), (.62, .16, .10), (.16, .30, .42), (.75, .60, .22)))]
    img = PR_.posters(A.acg('Paper001')['diff'])                     # printed, pasted over one another, half torn off again
    for i, (pi, x, z, w_, ro, te) in enumerate(((5, 1.90, 1.44, .30, .02, 1.6), (3, 2.16, 1.10, .28, -.03, 1.5), (2, 1.86, .98, .31, -.015, .6), (6, 2.21, .70, .30, .03, .9), (0, 1.88, .55, .30, .012, .5), (4, 2.17, 1.50, .27, -.04, 1.1), (1, 2.05, 1.22, .32, .022, .5))): PR[3].append(PR_.poster_mesh(f'bill{i}', img[pi], x, z, w_, w_ * 740 / 520, .4665 - .0016 * i, ro, 60 + 5 * i, te))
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
        night = e == 1; sn.data.energy = sn['k'] * (.30 if night else 5.6) * dim; sn.data.color = [(1, .80, .56), (.5, .66, 1.), (1, .92, .80), (1, .68, .40)][e]; bg.inputs[1].default_value = (.06 if night else .28) * (.35 + .65 * dim); fl = 1 + .20 * mnoise.noise((t * 6, 0, 0)) + .1 * mnoise.noise((t * 14, 2, 0)); lan.data.energy = 900 * fl * dim if night else 0
        for i in range(4):
            for d in GR[i]:
                for q in d['all']: q.hide_render = i != e
        for d in GR[e]:
            x = d['x'] + d['v'] * u; o = d['o']; y = d['y']
            if night: lan.location = (x - .55 + .04 * math.sin(t * 3), -6.2, GZ + 1.02 + .03 * math.sin(t * 6)); z = GZ
            else: dy = .3 - y; z = GZ - .02 + math.tan(math.radians(el)) * dy; x -= base.x / base.y * dy
            s = math.sin(u * 5.6 * d['walk'] + d['ph']); c = math.cos(u * 5.6 * d['walk'] + d['ph']); o.location = (x, y, z + (.02 * abs(c) if d['walk'] else .006 * math.sin(u * 40))); o.rotation_euler = (0, 0, math.radians(d['face']))
            if d['walk'] and o.type == 'ARMATURE':                      # the feet of a shadow keep to the ground as well
                S_ = 1.34 if e == 2 else .92; X_ = abs(d['v']) * u + d['ph'] / 6.2832 * S_
                keep = {b: o.pose.bones[b].rotation_quaternion.copy() for b in ('spine', 'chest', 'head', 'uarm.L', 'farm.L', 'uarm.R', 'farm.R')}; o.location.z = z + stride(o, X_, S_, lift=.07 if e == 2 else .04, arms=24. if e == 2 else 0.)
                for b, q_ in keep.items():
                    if e != 2 or b not in ('spine', 'chest', 'uarm.L', 'farm.L'): o.pose.bones[b].rotation_quaternion = q_
        jet.step(t + 9, 0, .392, 1.05); pool.step(t + 20, .392, 1., (0, -.0)); film.step(t + 5, .9)
    camera([(0, -7.0, .72), (0, -7.0, .72)], [(0, .4, .62), (0, .4, .62)], [36, 36])
    return dict(update=upd, spp=16)

# ------------------------------------------------------------------ 21  the city
ROOF_ = {}; TP = 3.3          # one repeat of the scanned roof, in metres
def _tileroof(name, L, D, rise, mat, over=.35, hip=False):
    """gable roof, ridge along x.  Its tiles are a real roof (clay_roof_tiles_02, a CC0 scan): shape from the scan's depth, colour from its picture"""
    import cv2
    if not ROOF_: d_ = cv2.imread(A.ph_tex('clay_roof_tiles_02')['disp'], -1); d_ = (d_ if d_.ndim == 2 else d_[..., 0]).astype(np.float32) / 255; ROOF_['d'] = cv2.GaussianBlur(np.tile(d_, (1, 1)), (0, 0), 5, borderType=cv2.BORDER_REFLECT)
    dm = ROOF_['d']; ro = np.random.default_rng(int(L * 131 + D * 17)); nx = int(min(L / .036, 640)); ny = int(min(D / 2 / .055, 170)); V = []; F = []; T = []; UA = []; VA = []
    for sg in (-1, 1):
        x = np.linspace(-L / 2 - over, L / 2 + over, nx); s = np.linspace(0, 1.06, ny); X, S_ = np.meshgrid(x, s, indexing='ij'); u_ = X * -sg / TP + ro.random(); v_ = S_ * math.hypot(D / 2 + over, rise) / TP + ro.random(); hh = dm[(np.mod(v_, 1) * dm.shape[0]).astype(int) % dm.shape[0], (np.mod(u_, 1) * dm.shape[1]).astype(int) % dm.shape[1]]
        Z = rise * (1 - S_) + (hh - .35) * .135 + .10 * np_fbm(X * .25, S_ * 1.5, int(L * 7), 3, 1.); Y = sg * S_ * (D / 2 + over); UA.append(u_.ravel()); VA.append(v_.ravel())
        if hip: Z = np.minimum(Z, Z - rise * (1 - S_) + rise * 1.02 * np.clip((L / 2 + over - np.abs(X)) / (D / 2 + over), 0, 2))
        k = len(V) and sum(len(q) for q in V); V.append(np.stack([X, Y, Z], -1).reshape(-1, 3)); F.append(gridfaces(nx, ny, sg > 0) + (k or 0)); T.append(np.full(nx * ny, .5))
    # the ridge: half-round tiles bedded one over the next, never quite in line
    r_ = np.random.default_rng(int(L * 31 + D * 7)); n_ = int((L + 2 * over) / .36); a_ = np.linspace(-.35, math.pi + .35, 9); k = sum(len(q) for q in V); ends = [-L / 2 - over + (D / 2 + over) * .98, L / 2 + over - (D / 2 + over) * .98] if hip else [-1e9, 1e9]
    for i in range(n_):
        x0 = -L / 2 - over + i * .36
        if not ends[0] <= x0 <= ends[1] - .2: continue
        t_ = float(np.clip(r_.normal(.62, .16), .2, 1)); dy, dz = r_.normal(0, .012), r_.normal(0, .010); base = rise + .10 * float(np_fbm(np.array([x0 * .25]), np.array([0.]), int(L * 7), 3, 1.)[0])
        P = [(x0 + u, dy + q * math.cos(a), base + .015 + dz + q * 1.05 * math.sin(a) + .02 * u) for u, q in ((0, .135), (.42, .115)) for a in a_]; V.append(np.array(P)); F.append(np.array([(k + j, k + j + 1, k + 9 + j + 1, k + 9 + j) for j in range(8)])); T.append(np.full(18, t_)); k += 18; u0, v0 = r_.random(2); UA.append(np.array([u0 + a * .017 for u, q in ((0, 0), (.42, 0)) for a in a_])); VA.append(np.array([v0 + u / TP for u in (0, .42) for a in a_]))
    o = mesh(name, [(0, 0, 0)], [], mat); set_mesh(o, np.concatenate(V), np.concatenate(F), {'tone': np.concatenate(T), 'ru': np.concatenate(UA), 'rv': np.concatenate(VA)}, True); return o

def _tilemat():
    m, nt, b, out = material('coppi'); w = coords(nt, 'World'); tx = A.ph_tex('clay_roof_tiles_02'); g_ = lambda k: nt.add('ShaderNodeAttribute', attribute_name=k).outputs['Fac']; uv = nt.add('ShaderNodeCombineXYZ', {0: g_('ru'), 1: nt.math('SUBTRACT', 1., g_('rv'))}).outputs[0]
    def im(k, data=False): n = nt.add('ShaderNodeTexImage', {'Vector': uv}); n.image = image(tx[k], data); return n.outputs[0]
    c = nt.add('ShaderNodeHueSaturation', {'Saturation': .82, 'Value': 1.08, 'Color': im('diff')}).outputs[0]; c = nt.mix(1., c, (1.0, 1.16, .92, 1), 'MULTIPLY'); c = nt.mix(nt.maprange(nt.noise(w, .55, 7, .66), .47, .72, 0, .45), c, (.150, .110, .072, 1)); c = nt.mix(nt.maprange(nt.noise(w, 5., 5, .7), .62, .72, 0, .4), c, (.33, .30, .14, 1)); oi = nt.add('ShaderNodeObjectInfo').outputs['Random']
    c = nt.mix(1., c, nt.ramp(oi, [(0, (.74, .72, .70)), (.35, (1.0, .97, .92)), (.7, (1.16, 1.08, .98)), (1, (1.28, 1.30, 1.28))]), 'MULTIPLY'); c = nt.mix(.8, c, im('ao', True), 'MULTIPLY'); nt.set(b, 'Base Color', c); nt.set(b, 'Roughness', im('rough', True)); nt.set(b, 'Specular IOR Level', .3); nt.set(b, 'Normal', nt.add('ShaderNodeBump', {'Height': im('disp', True), 'Strength': .8, 'Distance': .045}).outputs[0]); return m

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

def _pines():
    """Rome's umbrella pines from one real scanned tree (Poly Haven): the bole drawn up, the crown pressed flat and darkened to pine."""
    o = real_model('pine0', 'jacaranda_tree', only=lambda q: q.name.startswith('jacaranda_tree_LOD1'), res='1k'); me = o.data; n = len(me.vertices); co = np.empty(n * 3, np.float32); me.vertices.foreach_get('co', co); co = co.reshape(-1, 3); z = co[:, 2]
    for m in me.materials:
        if 'trunk' in m.name: continue
        nt = m.node_tree
        for im in [q for q in nt.nodes if q.type == 'TEX_IMAGE' and q.image and 'diff' in q.image.name.lower()]:
            to = [l.to_socket for l in im.outputs['Color'].links]; h = nt.nodes.new('ShaderNodeHueSaturation'); h.inputs['Hue'].default_value = .525; h.inputs['Saturation'].default_value = .75; h.inputs['Value'].default_value = .42 if 'leaves' in m.name else .6; nt.links.new(im.outputs['Color'], h.inputs['Color']); [nt.links.new(h.outputs[0], t) for t in to]; print('pine tint', m.name, im.image.name, len(to))
    out = []
    for i, (bole, flat_, wide) in enumerate(((1.75, .42, .62), (1.95, .36, .56), (1.6, .46, .58))):
        q = o if i == 0 else o.copy(); me_ = me.copy(); q.data = me_
        if i: bpy.context.scene.collection.objects.link(q)
        z0 = 6.; r = np.clip(z / z0, 0, 1); c = co.copy(); zc = np.maximum(z - z0, 0); c[:, :2] *= (.55 + (wide - .55) * r)[:, None]; c[:, 2] = np.minimum(z, z0) * bole + zc * flat_
        a = i * 2.1; c[:, :2] = c[:, :2] @ np.array([[math.cos(a), -math.sin(a)], [math.sin(a), math.cos(a)]], np.float32); me_.vertices.foreach_set('co', c.ravel()); me_.update(); e = obj('pine', None); q.parent = e; out.append(e)
    return out

def _oldwall():
    m, nt, b, out = material('oldwall'); w = coords(nt, 'World'); P, Q = A.ph_tex('peeling_painted_wall'), A.ph_tex('red_plaster_weathered'); wp = nt.add('ShaderNodeVectorMath', {0: nt.add('ShaderNodeTexNoise', {'Vector': w, 'Scale': .21, 'Detail': 1.}).outputs['Color'], 1: (1.5, 1.5, 1.5)}, operation='MULTIPLY').outputs[0]; vp = nt.add('ShaderNodeVectorMath', {0: coords(nt, 'World', 1 / 2.3), 1: wp}).outputs[0]; vq = coords(nt, 'World', 1 / 2.6)
    k = nt.maprange(nt.math('ADD', nt.noise(w, .42, 5, .62), nt.math('MULTIPLY', nt.noise(w, 6., 5, .7), .10)), .55, .62, 0, 1)                       # where it peels
    def tone(tex, v, sat, val, tint): return nt.mix(1., nt.add('ShaderNodeHueSaturation', {'Saturation': sat, 'Value': val, 'Color': boximg(nt, tex['diff'], v)}).outputs[0], (*tint, 1), 'MULTIPLY')
    c = nt.mix(k, tone(Q, vq, .80, 1.35, (1.02, .98, .66)), tone(P, vp, .74, 1.24, (1.10, .88, .62)))
    f = nt.maprange(nt.noise(w, .30, 5, .6), .3, .7, .76, 1.22); c = nt.mix(1., c, nt.add('ShaderNodeCombineColor', {0: f, 1: f, 2: nt.math('MULTIPLY', f, .97)}).outputs[0], 'MULTIPLY')
    s = nt.add('ShaderNodeVectorMath', {0: w, 1: (3.2, 3.2, .16)}, operation='MULTIPLY').outputs[0]; r = nt.maprange(nt.noise(s, 1., 6, .65), .52, .78, 0, .55); c = nt.mix(r, c, (.10, .075, .052, 1))                                         # rain has run down it for a long time
    nt.set(b, 'Base Color', c); nt.set(b, 'Roughness', .9); nt.set(b, 'Specular IOR Level', .25)
    h = nt.mix(k, boximg(nt, Q['disp'], vq, True), boximg(nt, P['disp'], vp, True)); nt.set(b, 'Normal', nt.add('ShaderNodeBump', {'Height': h, 'Strength': 1., 'Distance': .05}).outputs[0]); m['_b'] = b.name; return m

def s21():
    frames(int(15.5 * FPS)); N = bpy.context.scene.frame_end
    w = world_hdri('qwantani_sunrise_puresky', .85, math.radians(-90 + 62), sat=1.05); sn = sun(7.5, 0, 6.2, (1, .60, .32), .7); sd = Vector((-.62, -.78, -.135)); sn.rotation_euler = sd.to_track_quat('-Z', 'Y').to_euler()
    b, wl0, st, lion, g = _fountain((1.0, .62, .36), .7, stone_age=.45, wide=5.2); jet = Jet(water_mat('jet', refr=True), MOUTH); pool = Pool(water_mat('pool', (.80, .93, .88))); pool.o.scale = (1.085, 1.33, 1); V = verts(b); setattr_(b, 'wetm', np.where(V[:, 2] > -.38, .8, 0))
    bpy.data.objects.remove(bpy.data.objects['wall']); bpy.data.objects['ground'].location.z = -.01
    tm = _tilemat(); cols = [(1.02, .66, .40), (1.06, .74, .50), (.98, .55, .36), (1.08, .84, .62), (.92, .50, .34), (1.05, .80, .66)]; wm = [pbr(f'w{i}', A.ph_tex(('plastered_wall_04', 'red_plaster_weathered', 'white_stucco')[i % 3]), 4.5, .02, 'World', tint=(c[0], c[1] * (1.22 if i % 3 == 1 else 1), c[2] * (1.18 if i % 3 == 1 else 1)), var=.3, dirt=.35, val=1.12 if i % 3 == 1 else .95, sat=.52 if i % 3 == 1 else 1.) for i, c in enumerate(cols)]
    wm[0] = _oldwall()                                    # the wall the camera climbs: two scanned plasters, one sound, one letting go
    gl = flat('glass', (.02, .022, .028), .12); fr = pbr('frame', A.acg('Travertine009'), 1.6, .006, 'World', tint=(1.0, .92, .80), sat=.7, val=.95, var=.2, dirt=.45); gp_ = A.ph_tex('green_rough_planks'); shm = [pbr(n_, gp_, .9, .006, 'World', sat=s_, val=v_, tint=t_, var=.2, dirt=.25, rough=.62) for n_, s_, v_, t_ in (('sg', 1.05, .95, (.85, 1., .80)), ('sb', .15, .95, (1.25, .70, .42)), ('sgr', .3, 1., (.85, 1., 1.05)))]; rng = np.random.default_rng(12); dk = flat('dk', (.03, .03, .03), .6)
    lit = emit('lit', (1., .55, .20), 3.2)
    BX = {}                                              # batches: material -> verts, faces
    def bx(mat, a, b_, M=None):
        v, f = _box(a, b_); d = BX.setdefault(mat.name, [mat, [], []]); k = len(d[1]); d[1] += [tuple(M @ Vector(q)) for q in v] if M else v; d[2] += [tuple(i + k for i in q) for q in f]
    r5 = np.random.default_rng(77); sash = pbr('sash', A.ph_tex('rough_wood'), .5, .004, tint=(.85, .72, .55), val=.8); cur_ = flat('curtain', (.50, .47, .40), .95); terra = flat('terra', (.40, .17, .09), .85); FLW = [[], [], []]
    def window(M, cx, cz, s, li, op, rich):
        """a window one can look at: stone surround, casement, curtains behind the glass, louvred shutters on their hinges"""
        w, h = .46, .80
        bx(lit if li else gl, (cx - w, -.012, cz - h), (cx + w, .1, cz + h), M)
        if not li and r5.random() < .65: k = r5.uniform(.18, .42); [bx(cur_, (cx + sg * w - (k if sg > 0 else 0), -.016, cz - h), (cx + sg * w + (0 if sg > 0 else k), -.004, cz + h), M) for sg in (-1, 1)]
        for sg in (-1, 1): bx(fr, (cx + sg * (w + .055) - .055, -.085, cz - h), (cx + sg * (w + .055) + .055, .1, cz + h), M); bx(sash, (cx + sg * (w - .025) - .025, -.045, cz - h), (cx + sg * (w - .025) + .025, 0, cz + h), M)
        bx(fr, (cx - w - .15, -.12, cz + h), (cx + w + .15, .1, cz + h + .13), M); bx(fr, (cx - w - .20, -.16, cz + h + .13), (cx + w + .20, .1, cz + h + .18), M); bx(fr, (cx - w - .17, -.17, cz - h - .10), (cx + w + .17, .1, cz - h), M)
        bx(sash, (cx - .035, -.05, cz - h), (cx + .035, 0, cz + h), M); [bx(sash, (cx - w, -.045, z_ - .022), (cx + w, 0, z_ + .022), M) for z_ in (cz - h + .02, cz - .26, cz + .27, cz + h - .02)]
        for sg in (-1, 1):                                       # shutters, hung a little differently every time
            an = r5.uniform(.10, .42) if op else math.pi - r5.uniform(.0, .10); Ms = M @ Matrix.Translation((cx + sg * (w + .02 if not op else w + .10), -.10, cz)) @ Matrix.Rotation(-sg * an if op else -sg * an, 4, 'Z') @ Matrix.Diagonal((sg, 1, 1, 1)); wd = .47
            for a_, b_ in (((0, -.018, -h), (.06, .018, h)), ((wd - .06, -.018, -h), (wd, .018, h)), ((.06, -.018, -h), (wd - .06, .018, -h + .09)), ((.06, -.018, h - .08), (wd - .06, .018, h)), ((.06, -.018, -.05), (wd - .06, .018, .04))): bx(s, a_, b_, Ms)
            for k in range(26):
                z_ = -h + .11 + k * (2 * h - .22) / 25.5
                if abs(z_) < .06: continue
                bx(s, (.06, -.022, -.004), (wd - .06, .022, .004), Ms @ Matrix.Translation((0, 0, z_)) @ Matrix.Rotation(.75, 4, 'X'))
        if rich and op and r5.random() < .55:                   # a box of geraniums on the sill
            bx(terra, (cx - .42, -.34, cz - h), (cx + .42, -.17, cz - h + .16), M); c0 = M @ Vector((cx, -.26, cz - h + .16)); n_ = 420; p = np.stack([r5.uniform(-.44, .44, n_), r5.normal(-.02, .075, n_), np.abs(r5.normal(.05, .08, n_)) - .06 * r5.random(n_)], 1); p[:, 2] = np.minimum(p[:, 2], .17 + .03 * r5.random(n_)); p[:, 1] -= np.clip(-p[:, 2], 0, 1); red = p[:, 2] > np.quantile(p[:, 2], .72)
            for q, rd in zip(p, red): FLW[0].append(np.array(c0) + q); FLW[1].append(1. if rd else 0.); FLW[2].append(r5.uniform(.018, .036) * (.8 if rd else 1.1))
    PLN = [real_model('pl0', 'potted_plant_01', res='1k'), real_model('pl1', 'potted_plant_02', res='1k'), real_model('tab', 'outdoor_table_chair_set_01', res='1k')]; r8 = np.random.default_rng(31)
    for o in PLN: o.location.z = -200
    def terrace(M, wx, wy, h, mi, y):
        """a roof somebody lives on: a tiled room, plants along the parapet, a table outside"""
        x0, x1, y0, y1 = -wx * .22, wx * .22, -wy * .12, wy * .5 - .25; m = wm[(mi + 1) % 6]; bx(m, (x0, y0, h), (x1, y1, h + 2.7), M); bx(fr, (x0 - .18, y0 - .18, h + 2.56), (x1 + .18, y1 + .1, h + 2.70), M); L, D = x1 - x0, y1 - y0; ym = (y0 + y1) / 2; ri = .9
        o = bpy.data.objects.new('roof', SR[int(r8.integers(0, 5))].data); bpy.context.scene.collection.objects.link(o); o.matrix_world = M @ Matrix.Translation(((x0 + x1) / 2, ym, h + 2.7)) @ Matrix.Diagonal((L / 12, D / 9, ri / 1.6, 1)); d = BX.setdefault(m.name, [m, [], []])
        for x_ in (x0, x1): k = len(d[1]); d[1] += [tuple(M @ Vector(p)) for p in ((x_, y0, h + 2.65), (x_, y1, h + 2.65), (x_, ym, h + 2.7 + ri))]; d[2].append((k, k + 1, k + 2))
        if y > 150: return
        s = shm[mi % 3]; Mf = M @ Matrix.Translation((0, y0, 0)); [window(Mf, cx, h + 1.45, s, r8.random() < .2, True, False) for cx in ((-L * .25, L * .25) if L > 3.4 else (0,))]
        for face, (px, ln) in (((1, (x1, D))), (3, (x0, D))): window(M @ Matrix.Translation((px, ym, 0)) @ Matrix.Rotation(face * math.pi / 2, 4, 'Z'), 0, h + 1.45, s, False, True, False)
        def put(o, px, py, sc_, rz): q = bpy.data.objects.new('pp', o.data); bpy.context.scene.collection.objects.link(q); q.matrix_world = M @ Matrix.Translation((px, py, h)) @ Matrix.Rotation(rz, 4, 'Z') @ Matrix.Scale(sc_, 4)
        for u in np.arange(-wx / 2 + .7, wx / 2 - .5, .95):
            if r8.random() < .72: put(PLN[int(r8.random() < .5)], u + r8.uniform(-.2, .2), -wy / 2 + .62, r8.uniform(.95, 1.7), r8.uniform(0, 6))
        for sg in (-1, 1):
            for v in np.arange(-wy / 2 + 1.5, wy / 2 - .6, 1.15):
                if r8.random() < .5: put(PLN[int(r8.random() < .5)], sg * (wx / 2 - .65), v, r8.uniform(.95, 1.7), r8.uniform(0, 6))
        put(PLN[2], r8.uniform(-1, 1), (-wy / 2 + y0) / 2, 1., r8.uniform(0, 6))
    def chimney(M, u, v, z, m):
        k = int(r9.integers(0, 4)); a, b, t = r9.uniform(.20, .38), r9.uniform(.20, .30), z + r9.uniform(.75, 1.5); bx(m, (u - a, v - b, z - .5), (u + a, v + b, t), M); bx(m, (u - a - .05, v - b - .05, t - .16), (u + a + .05, v + b + .05, t - .06), M)
        if k == 0: bx(fr, (u - a - .08, v - b - .08, t), (u + a + .08, v + b + .08, t + .08), M)
        elif k == 1:                                         # a little house on top, open at the sides
            for p, q in ((-1, -1), (1, -1), (-1, 1), (1, 1)): bx(m, (u + p * a - .06 * (p > 0), v + q * b - .06 * (q > 0), t), (u + p * a + .06 * (p < 0), v + q * b + .06 * (q < 0), t + .24), M)
            for sg in (-1, 1): d = BX.setdefault(tm2.name, [tm2, [], []]); n = len(d[1]); d[1] += [tuple(M @ Vector(p)) for p in ((u - a - .1, v + sg * (b + .1), t + .23), (u + a + .1, v + sg * (b + .1), t + .23), (u + a + .1, v, t + .42), (u - a - .1, v, t + .42))]; d[2].append((n, n + 1, n + 2, n + 3))
        else:                                                # clay pots
            for i in range(k - 1 + (a > .3)):
                pu = u + (i - (k - 2 + (a > .3)) / 2) * a * .9; vv, ff = cyl(.10, .42, 12, .078); d = BX.setdefault(terra.name, [terra, [], []]); n = len(d[1]); d[1] += [tuple(M @ Vector((p[0] + pu, p[1] + v, p[2] + t + .19))) for p in vv]; d[2] += [tuple(n + q for q in f) for f in ff]
    tm2 = flat('coppo', (.36, .17, .09), .9)
    def house(x, y, wx, wy, h, rz, near, mi, skip=False):
        if not near and y > 26 and y < 260 and r9.random() < .42:      # and built on to, more than once
            sg = 1 if r9.random() < .5 else -1; w2, d2, h2 = r9.uniform(3.5, 6), r9.uniform(4.5, 7.5), h - r9.uniform(1.8, 5.); M = Matrix.Translation((x, y, GZ)) @ Matrix.Rotation(rz, 4, 'Z') @ Matrix.Translation((sg * (wx / 2 + w2 / 2 - 1.), -r9.uniform(.2, wy * .35), 0)); m = wm[int(r9.integers(0, 6))]; bx(m, (-w2 / 2, -d2 / 2, 0), (w2 / 2, d2 / 2, h2), M); o = bpy.data.objects.new('roof', SR[int(r9.choice((0, 2, 4)))].data); bpy.context.scene.collection.objects.link(o); ri = w2 * .19; o.matrix_world = M @ Matrix.Translation((0, 0, h2)) @ Matrix.Rotation(math.pi / 2, 4, 'Z') @ Matrix.Diagonal((d2 / 12.3, w2 / 9, ri / 1.6, 1)); d = BX.setdefault(m.name, [m, [], []])
            for q in (-1, 1): n = len(d[1]); d[1] += [tuple(M @ Vector(p)) for p in ((-w2 / 2, q * d2 / 2, h2 - .05), (w2 / 2, q * d2 / 2, h2 - .05), (0, q * d2 / 2, h2 + ri - .02))]; d[2].append((n, n + 1, n + 2))
            for cx in (-w2 * .22, w2 * .22): bx(gl, (cx - .4, -d2 / 2 - .02, h2 - 2.5), (cx + .4, -d2 / 2 + .1, h2 - 1.1), M); bx(fr, (cx - .52, -d2 / 2 - .09, h2 - 2.62), (cx + .52, -d2 / 2 + .1, h2 - 2.5), M); [bx(shm[mi % 3], (cx + e * .62 - .2, -d2 / 2 - .08, h2 - 2.5), (cx + e * .62 + .2, -d2 / 2 - .02, h2 - 1.1), M) for e in (-1, 1)]
        M = Matrix.Translation((x, y, GZ)) @ Matrix.Rotation(rz, 4, 'Z'); m = wm[mi % 6]; bx(m, (-wx / 2, -wy / 2, 0), (wx / 2, wy / 2, h), M); al = wx >= wy; L, D = (wx, wy) if al else (wy, wx); rise = D / 2 * rng.uniform(.30, .40); flat_ = rng.random() < .16 and not near
        bx(fr, (-wx / 2 - .28, -wy / 2 - .28, h - .30), (wx / 2 + .28, wy / 2 + .28, h - .02), M)
        if flat_:
            bx(m, (-wx / 2, -wy / 2, h), (wx / 2, -wy / 2 + .25, h + .95), M); bx(m, (-wx / 2, wy / 2 - .25, h), (wx / 2, wy / 2, h + .95), M); bx(m, (-wx / 2, -wy / 2, h), (-wx / 2 + .25, wy / 2, h + .95), M); bx(m, (wx / 2 - .25, -wy / 2, h), (wx / 2, wy / 2, h + .95), M); terrace(M, wx, wy, h, mi, y)
        else:
            hip = False
            if near: o = _tileroof('roof', L, D, rise, tm)
            else: ir = int(rng.integers(0, 5)); hip = ir in (1, 3); o = SR[ir]; o = bpy.data.objects.new('roof', o.data); bpy.context.scene.collection.objects.link(o); o.scale = (L / (12 + .13 * ir), D / 9, rise / 1.6)
            o.matrix_world = M @ Matrix.Translation((0, 0, h)) @ Matrix.Rotation(0 if al else math.pi / 2, 4, 'Z') @ (Matrix.Diagonal((*o.scale, 1)))
            tri = [(-L / 2, -D / 2, h - .05), (-L / 2, D / 2, h - .05), (-L / 2, 0, h + rise - .02)]; R2 = Matrix.Rotation(0 if al else math.pi / 2, 4, 'Z'); d = BX.setdefault(m.name, [m, [], []])
            for sg in (() if hip else (1, -1)): k = len(d[1]); d[1] += [tuple(M @ R2 @ Vector((p[0] * sg, p[1], p[2]))) for p in tri]; d[2].append((k, k + 1, k + 2))
            for _ in range(rng.integers(1, 4)): u, v = rng.uniform(-L * .4, L * .4), rng.uniform(-D * .25, D * .25); z = h + rise * (1 - abs(v) / (D / 2)); M2 = M @ R2; chimney(M2, u, v, z, wm[(mi + (2, 1, 4)[int(r9.integers(0, 3))]) % 6])
            if near and rng.random() < .8: u = rng.uniform(-L * .3, L * .3); M2 = M @ R2; bx(dk, (u - .015, -.015, h + rise), (u + .015, .015, h + rise + 2.4), M2); [bx(dk, (u - .35 + .05 * q, -.01, h + rise + 1.9 + q * .09), (u + .35 - .05 * q, .01, h + rise + 1.915 + q * .09), M2) for q in range(5)]
        fl = max(2, int(h / 3.15)); s = shm[mi % 3]
        for face in range(4):
            Wd = wx if face % 2 == 0 else wy; dp = (wy if face % 2 == 0 else wx) / 2; Mf = M @ Matrix.Rotation(face * math.pi / 2, 4, 'Z') @ Matrix.Translation((0, -dp, 0)); n = max(1, int(Wd / 2.7))
            for i in range(n):
                for j in range(fl): 
                    cx = (i + .5) / n * Wd - Wd / 2; cz = 1.6 + j * 3.2; 
                    if cz + 1.3 > h or (skip and face == 0 and j < 2 and abs(cx) < 3.0): continue
                    li = rng.random() < .05; op = rng.random() < .7; dr = near or rng.random() < .8
                    if near and face in ((0,) if y > 0 else (2,)) or skip: window(Mf, cx, cz, s, li, op, skip and face == 0)
                    else:
                        bx(lit if li else gl, (cx - .45, -.02, cz - .75), (cx + .45, .1, cz + .75), Mf)
                        if dr: bx(fr, (cx - .58, -.07, cz + .75), (cx + .58, .1, cz + .90), Mf); bx(fr, (cx - .58, -.10, cz - .88), (cx + .58, .1, cz - .75), Mf); [bx(s, (cx + sg * (.70 if op else .24) - .23, -.09, cz - .75), (cx + sg * (.70 if op else .24) + .23, -.03, cz + .75), Mf) for sg in (-1, 1)]
    SR = [_tileroof(f'sr{i}', 12 + .13 * i, 9, 1.6, tm, hip=i in (1, 3)) for i in range(5)]; r9 = np.random.default_rng(404)
    for o in SR: o.location.z = -200
    house(0, .47 + 5.2, 11.5, 10.4, 13.4, 0, True, 0, True)                         # the house behind the fountain
    near = [(-11.5, 5.0, 9.5, 11, 15.5, .04, 1), (11.8, 5.5, 10, 12, 14, -.03, 3), (-13.5, -9, 9, 13, 14.5, .08, 2), (14, -8.5, 9.5, 13, 16, -.06, 5), (-6, 19.5, 13, 9, 14.5, .10, 3), (8, 20, 12, 10, 16.5, -.05, 1), (-19.5, 18, 11, 12, 15, .16, 4), (21, 19, 11, 12, 14, .05, 0), (0, 33, 13, 10, 16, .02, 2), (-24, 4, 11, 14, 15, .1, 5), (25, 4, 12, 13, 16, -.08, 4)]
    for x, y, a_, c_, h, rz, mi in near: house(x, y, a_, c_, h, rz, True, mi)
    for z_, d_, t_ in ((6.05, .09, .16), (6.21, .13, .06), (12.45, .07, .12)): bx(fr, (-5.75, .47 - d_, GZ + z_), (5.75, .6, GZ + z_ + t_))                              # string courses
    for i in range(27):
        for sg in (-1, 1): bx(fr, (sg * 5.76 - (.0 if sg < 0 else .34 + .16 * (i % 2)), .47 - .035, GZ + .02 + i * .46), (sg * 5.76 + (.34 + .16 * (i % 2) if sg < 0 else .0), .5, GZ + .44 + i * .46)) # quoins
    dp_ = mesh('downpipe', *cyl(.055, 13.0, 14), flat('zinc', (.20, .16, .12), .5, Metallic=.5)); dp_.location = (5.26, .38, GZ + 6.5); [bx(dk, (5.18, .32, GZ + z_), (5.34, .48, GZ + z_ + .035)) for z_ in (1.5, 4.1, 6.9, 9.4, 11.8)]
    for z_, x0_, x1_ in ((6.42, -5.7, 5.7), (9.02, -5.7, 1.1)): [beam('cable', (lerp(x0_, x1_, u), .455 - .012, GZ + z_ + .02 * math.sin(u * 40)), (lerp(x0_, x1_, u + 1 / 24), .455 - .012, GZ + z_ + .02 * math.sin((u + 1 / 24) * 40)), .010, dk) for u in np.arange(24) / 24]
    bkm = pbr('bare', A.ph_tex('medieval_red_brick'), 1.6, .02, 'World', val=.8, dirt=.4)                                    # where the plaster has let go
    for cx_, cz_, rx_, rz_, sd_ in ((-3.9, 7.35, .62, .34, 1), (2.55, 5.55, .50, .26, 2), (3.3, 12.0, .75, .22, 3), (-1.3, 11.95, .42, .2, 4)):
        q_ = np.linspace(0, 2 * np.pi, 72, endpoint=False); rr = 1 + .42 * np_fbm(np.cos(q_) * 1.3 + 9 * sd_, np.sin(q_) * 1.3, 140 + sd_, 4, 1.); vv = [(cx_ + rx_ * a * math.cos(b), .47 - .004, GZ + cz_ + rz_ * a * math.sin(b)) for a, b in zip(rr, q_)]; mesh('bare', vv + [(cx_, .466, GZ + cz_)], [(i, (i + 1) % 72, 72) for i in range(72)], bkm)
    if FLW[0]:
        P_, C_, S_ = [np.array(q) for q in FLW]; n_ = len(P_); r6 = np.random.default_rng(5); u_ = r6.normal(size=(n_, 3)); u_ /= np.linalg.norm(u_, axis=1)[:, None]; v_ = np.cross(u_, r6.normal(size=(n_, 3))); v_ /= np.linalg.norm(v_, axis=1)[:, None]; k_ = 6; an_ = np.arange(k_) * 2 * np.pi / k_
        VV = (P_[:, None] + S_[:, None, None] * (np.cos(an_)[None, :, None] * u_[:, None] + np.sin(an_)[None, :, None] * v_[:, None])).reshape(-1, 3)
        for nm, sel, c_ in (('gleaf', C_ < .5, (.055, .13, .035)), ('gflower', C_ > .5, (.62, .035, .03))): ix = np.where(sel)[0]; mesh(nm, VV.reshape(n_, k_, 3)[ix].reshape(-1, 3).tolist(), [tuple(range(i * k_, i * k_ + k_)) for i in range(len(ix))], flat(nm, c_, .6))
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
    rp = flat('line', (.5, .48, .42), .9); r3 = np.random.default_rng(6); clm = flat('clothes', (.5, .5, .5), .92); nt_ = NT(clm.node_tree); nt_.set(nt_.n['Principled BSDF'], 'Base Color', nt_.add('ShaderNodeAttribute', attribute_name='cc').outputs['Color']); cl = []                              # somebody's washing
    for z0, y0, x0, x1 in ((6.6, -.35, -3.6, 1.2), (9.9, -.40, -.4, 4.2)):
        pts = [(lerp(x0, x1, u), y0, GZ + z0 - .22 * math.sin(math.pi * u)) for u in np.linspace(0, 1, 13)]; [beam('ln', p, q, .008, rp) for p, q in zip(pts, pts[1:])]; [beam('hk', (x, y0, GZ + z0), (x, .5, GZ + z0 + .1), .014, rp) for x in (x0, x1)]; x = x0 + .3
        KIND = ('shirt', 'towel', 'trousers', 'shirt', 'sheet', 'shirt', 'towel', 'small') if z0 < 8 else ('sheet', 'shirt', 'small', 'trousers', 'shirt', 'towel'); ki = 0
        while ki < len(KIND) and x < x1 - .35:
            kd = KIND[ki]; ki += 1; wd_, hh_ = dict(shirt=(.74, .80), towel=(.48, .82), trousers=(.46, 1.02), sheet=(1.05, 1.15), small=(.30, .38))[kd]; wd_ *= r3.uniform(.92, 1.08)
            if x + wd_ > x1 - .1: break
            c, st_ = [((.80, .78, .72), None), ((.62, .60, .56), (.20, .26, .36)), ((.40, .14, .10), None), ((.17, .23, .32), None), ((.70, .60, .40), (.80, .76, .68)), ((.74, .74, .73), None), ((.33, .36, .27), None)][{'trousers': 3, 'sheet': 0}.get(kd, int(r3.integers(0, 7)))]
            nx_, nz_ = 130, 150; U_, W_ = np.meshgrid(np.linspace(-.5, .5, nx_), np.linspace(0, 1, nz_), indexing='ij'); au = np.abs(U_)
            if kd == 'shirt':                                  # pegged by the hem, sleeves hanging
                t_ = np.clip(((au - .24) * .15 + (W_ - .62) * .34) / (.15 ** 2 + .34 ** 2), 0, 1); ins_ = ((au < .285 - .03 * np.clip((W_ - .7) / .2, 0, 1)) & (W_ < .855 - .11 * np.clip((au - .09) / .20, 0, 1))) | (np.hypot(au - .24 - .15 * t_, W_ - .62 - .34 * t_) < .092); ins_ &= ~(np.hypot(au / .095, (W_ - .865) / .055) < 1)
            elif kd == 'trousers': ins_ = np.where(W_ < .30, au < .46 - .05 * (1 - W_ / .3), (au > .015 + .05 * (W_ - .30)) & (au < .46 - .07 * (W_ - .3)))
            else: ins_ = np.ones_like(U_, bool)
            p1, p2, p3 = r3.uniform(0, 6.28, 3); pg = 2 if kd != 'sheet' else 4; hang = .035 * np.abs(np.sin(np.pi * (U_ + .5) * (pg - 1))) * np.exp(-W_ * 1.) * (.55 if kd in ('small', 'trousers') else 1)          # it dips between the pegs
            fold = (.018 + .030 * W_) * (np.sin(U_ * 17 + p1 + 2.2 * W_) + .6 * np.sin(U_ * 31 + p2 - 3 * W_)) + .012 * np.sin(W_ * 9 + p3 + U_ * 8); sq = 1 - .07 * np.sin(np.pi * W_) - .03
            ln_ = lambda q: GZ + z0 - .22 * np.sin(np.pi * (q - x0) / (x1 - x0)); XX = x + wd_ / 2 + U_ * wd_ * sq; P_ = np.stack([XX, y0 + fold - .012, ln_(XX) + .015 - hang - W_ * hh_], -1).reshape(-1, 3)
            F_ = np.array(gridfaces(nx_, nz_)); ok_ = ins_.ravel()[F_].all(1); q = mesh('cloth', [(0, 0, 0)], [], clm); update_mesh(q, P_, F_[ok_]); col_ = np.tile(np.array([*c, 1.]), (len(P_), 1))
            if st_: col_[(np.sin((U_ if kd != 'towel' else W_).ravel() * (95 if kd != 'towel' else 60)) > .2)] = (*st_, 1)
            cl.append((q, P_, W_.ravel(), r3.uniform(0, 6), F_[ok_], col_.astype(np.float32)))
            for u in np.linspace(.03, .97, pg): xp = x + wd_ / 2 + (u - .5) * wd_ * .97; mesh('peg', *_box((xp - .008, y0 - .02, float(ln_(xp)) - .055), (xp + .008, y0 + .012, float(ln_(xp)) + .03)), sash)
            x += wd_ + r3.uniform(.05, .16)
    # domes, a campanile, pines, and the thing it once belonged to
    dst = pbr('dst', A.ph_tex('plastered_wall_04'), 6, .02, 'World', tint=(1.05, .92, .74), var=.25, dirt=.3); lead = pbr('lead', A.ph_tex('plastered_wall_04'), 5, .02, 'World', tint=(.42, .47, .50), var=.3, dirt=.4); tv = travertine('ch', 3., .3, .5, kind='World', bump=.02)
    _dome(62, 128, 20, 11.5, dst, lead, tv); _dome(-26, 96, 15, 6.2, dst, lead, tv); _dome(-190, 420, 34, 27, dst, lead, tv); _dome(-88, 205, 18, 8.5, dst, lead, tv); BX.clear()
    def church(x, y, a_, h):
        """a front in two orders: pilasters, cornices, a door, a round-headed window, a pediment"""
        y1 = y - a_ / 2; k = a_ / 27; zb = GZ - 2; P = dst
        for sx in np.linspace(-.5, .5, 9): [bx(fr, (x + sx * a_ - .5 * k, y1 - .35 * k, zb), (x + sx * a_ + .5 * k, y1 + .2, h - 1.6)), bx(fr, (x - a_ / 2 - .3 * k, y + sx * a_ - .5 * k, zb), (x - a_ / 2 + .2, y + sx * a_ + .5 * k, h - 1.6))]
        for sx in (-.375, -.125, .125, .375):
            for f_ in (0, 1): 
                c_ = [(-.9, 0), (.9, 0), (.9, 3.)] + [(.9 * math.cos(q), 3. + .9 * math.sin(q)) for q in np.linspace(0, math.pi, 9)][1:-1] + [(-.9, 3.)]; zz = h - 8.6 * k; d = BX.setdefault(gl.name, [gl, [], []]); m = len(d[1])
                d[1] += [((x + sx * a_ + p * k, y1 - .02, zz + q * k) if f_ == 0 else (x - a_ / 2 - .02, y + sx * a_ + p * k, zz + q * k)) for p, q in c_]; d[2].append(tuple(range(m, m + len(c_))))
        W2 = a_ * .27; z2 = h + 5.2 * k; bx(P, (x - W2, y1 - .1, h - 1.), (x + W2, y1 + 1.2 * k, z2)); [bx(fr, (x + sx * W2 - .45 * k, y1 - .45 * k, h - .8), (x + sx * W2 + .45 * k, y1, z2)) for sx in (-.94, -.42, .42, .94)]; bx(fr, (x - W2 - .5 * k, y1 - .7 * k, z2), (x + W2 + .5 * k, y1 + 1.4 * k, z2 + .55 * k))
        for m_, y_, g_ in ((P, y1 - .15, 1.), (fr, y1 - .5 * k, None)):
            tr = [(-W2 - .5 * k, z2 + .55 * k), (W2 + .5 * k, z2 + .55 * k), (0, z2 + 3.4 * k)]
            if g_: d = BX.setdefault(m_.name, [m_, [], []]); m = len(d[1]); d[1] += [(x + p, y_, q) for p, q in tr] + [(x + p, y1 + 1.2 * k, q) for p, q in tr]; d[2] += [(m, m + 1, m + 2), (m + 3, m + 5, m + 4), (m + 1, m + 4, m + 5, m + 2), (m, m + 2, m + 5, m + 3)]
            else:
                for sg in (-1, 1): L_ = math.hypot(W2 + .5 * k, 2.85 * k); an = math.atan2(2.85 * k, W2 + .5 * k); bx(m_, (0, 0, 0), (L_, 1.6 * k, .45 * k), Matrix.Translation((x + sg * (W2 + .5 * k), y1 - .6 * k, z2 + .5 * k)) @ Matrix.Rotation(-an if sg < 0 else math.pi + an, 4, 'Y'))
        q = np.linspace(0, 2 * math.pi, 28, endpoint=False); d = BX.setdefault(gl.name, [gl, [], []]); m = len(d[1]); d[1] += [(x + 1.25 * k * math.cos(p), y1 - .16, (h + z2) / 2 + 1.25 * k * math.sin(p)) for p in q]; d[2].append(tuple(range(m, m + 28)))
        for sg in (-1, 1):                                    # the scrolls that join the wide storey to the narrow one
            n = 14; pr = [(W2 + (a_ * .42 - W2) * u, h - 1. + 4.4 * k * (1 - u) ** 2.2) for u in np.linspace(0, 1, n)]; d = BX.setdefault(P.name, [P, [], []]); m = len(d[1]); pts = [(p, z) for p, z in pr] + [(p, h - 1.1) for p, _ in pr]; d[1] += [(x + sg * p, y1 - .05, z) for p, z in pts] + [(x + sg * p, y1 + .6 * k, z) for p, z in pts]; N_ = 2 * n
            for i in range(n - 1): d[2] += [(m + i, m + i + 1, m + n + i + 1, m + n + i), (m + i, m + N_ + i, m + N_ + i + 1, m + i + 1)]
    for x, y, a_, h in ((62, 128, 27, 22), (-26, 96, 15, 16.5), (-190, 420, 70, 38), (-88, 205, 20, 19)): bx(dst, (x - a_ / 2, y - a_ / 2, GZ - 6), (x + a_ / 2, y + a_ / 2, h - 1.)); bx(fr, (x - a_ / 2 - .5, y - a_ / 2 - .5, h - 1.6), (x + a_ / 2 + .5, y + a_ / 2 + .5, h - .8)); church(x, y, a_, h)
    for x, y, s_, h in ((-46, 118, 5.2, 34), (24, 74, 4.2, 26), (102, 190, 6, 38)):                      # brick bell towers
        bx(wm[4], (x - s_ / 2, y - s_ / 2, GZ - 4), (x + s_ / 2, y + s_ / 2, h)); 
        for j in range(int(h / 6), int(h / 4.2) + 1):
            z = j * 4.2
            if z > h: break
            bx(fr, (x - s_ / 2 - .25, y - s_ / 2 - .25, z), (x + s_ / 2 + .25, y + s_ / 2 + .25, z + .3))
            if z + 3.5 > h: continue
            for q in range(4):                                  # on every side a pair of round-headed openings with a little column between
                Mt = Matrix.Translation((x, y, z)) @ Matrix.Rotation(q * math.pi / 2, 4, 'Z') @ Matrix.Translation((0, -s_ / 2, 0)); rw = s_ * .125
                for sg in (-1, 1):
                    cx = sg * (rw + .13); arc = [(math.cos(t) * rw, math.sin(t) * rw) for t in np.linspace(0, math.pi, 13)]; pts = [(-rw, .9), (rw, .9)] + [(u, 2.3 + v) for u, v in arc]; d = BX.setdefault(gl.name, [gl, [], []]); m = len(d[1]); d[1] += [tuple(Mt @ Vector((cx + u, -.02, v))) for u, v in pts]; d[2].append(tuple(range(m, m + len(pts))))
                    d = BX.setdefault(fr.name, [fr, [], []]); m = len(d[1]); o_ = 1 + .16 / rw
                    for u, v in arc: d[1] += [tuple(Mt @ Vector((cx + u * k_, w_, 2.3 + v * k_))) for k_, w_ in ((1, .0), (1, -.10), (o_, -.10), (o_, .0))]
                    d[2] += [(m + i * 4 + e, m + i * 4 + e + 1, m + i * 4 + e + 5, m + i * 4 + e + 4) for i in range(12) for e in range(3)]
                bx(fr, (-2 * rw - .32, -.16, .76), (2 * rw + .32, .05, .9), Mt); bx(fr, (-.17, -.13, 2.14), (.17, .02, 2.32), Mt); q_ = mesh('colonnette', *cyl(.085, 1.26, 12), fr, True); q_.matrix_world = Mt @ Matrix.Translation((0, -.06, 1.52))
        p = mesh('cap', *cyl(s_ * .78, 3.2, 4, .05), tm); p.location = (x, y, h + 1.6); p.rotation_euler = (0, 0, math.pi / 4)
    for m, v, f in BX.values(): mesh('batch2', v, f, m)
    PS = _pines(); hold = []
    def clone(e, loc, s_, rz):
        E_ = bpy.data.objects.new('pn', None); bpy.context.scene.collection.objects.link(E_)
        for c in e.children: q = bpy.data.objects.new('p', c.data); q.matrix_local = c.matrix_local.copy(); bpy.context.scene.collection.objects.link(q); q.parent = E_
        E_.location = loc; E_.scale = (s_,) * 3; E_.rotation_euler = (0, 0, rz)
    for i in range(64): 
        a = rng.uniform(0, 1); x, y = [(rng.normal(150, 60), rng.normal(215, 25)), (rng.normal(-125, 45), rng.normal(330, 40)), (rng.normal(40, 120), rng.normal(480, 40)), (rng.normal(-60, 14), rng.normal(150, 12))][i % 4]; clone(PS[i % 3], (x, y, HL(x, y) + 3 - (i % 4 == 0) * 3), rng.uniform(1.0, 1.5), rng.uniform(0, 6))
    for e in PS: e.location = (0, 0, -300)
    trc = travertine('col', 2., .6, .8, blocks='tone', bump=.02, kind='World')                         # what is left of the ring, turned so that its broken end shows
    def kp(i, t, c, cw): hi = 50 if i < 38 or i > 76 else 31; return (cw[:, 2] < hi + 2.5 * np.sin(i * 2.1))
    V2, F2, I2, C2, T2 = ring(list(range(0, 80, 1)), keep=kp); o2 = mesh('colosseum', [(0, 0, 0)], [], trc); set_mesh(o2, V2, F2, {'tone': T2}); ms = inner_mass(30, mat=pbr('im', A.ph_tex('medieval_wall_01'), 6, .08, 'World', val=.5), back=13.2); V3, F3, I3, C3, T3 = inner_ring(range(80), d=6.35); o3 = mesh('second', [(0, 0, 0)], [], trc); set_mesh(o3, V3, F3, {'tone': T3})
    for q in (o2, o3, ms): q.location = (128, 330, -1.); q.rotation_euler = (0, 0, 2.5)
    for k, (y, h, sd_, c) in enumerate(((900, 42, 5, (.10, .115, .10)), (1700, 130, 6, (.12, .135, .15)), (3000, 330, 8, (.15, .17, .21)))):
        x = np.linspace(-1.3 * y, 1.3 * y, 600); z = h * (.30 + .5 * np_fbm(x / y * 2.4 + 5 * k, 0 * x, sd_, 6, 1.) + .5 * np.exp(-((x / y + .25) / .4) ** 2)) - 6; V3 = np.concatenate([np.stack([x, 0 * x + y, z], 1), np.stack([x, 0 * x + y - .25 * y, 0 * x - 12], 1)]); n = len(x); mesh('hill', V3.tolist(), [(i, i + 1, n + i + 1, n + i) for i in range(n - 1)], flat(f'hl{k}', c, .95), True)
    def upd(f):
        t = f / FPS
        if t < 9:
            for q, P_, u, ph, F_, cc in cl:
                g_ = .5 + .5 * math.sin(t * .9 + P_[0, 0] * .5); V_ = P_.copy(); V_[:, 1] -= u ** 1.4 * (.03 + .07 * g_ + .035 * np.sin(t * 2.1 + ph + P_[:, 0] * 3 - u * 1.5)) + .012 * np.sin(P_[:, 0] * 17 + ph - t * 3) * u; V_[:, 0] += .012 * np.sin(t * 1.6 + ph) * u; update_mesh(q, V_, F_)
                me_ = q.data; at_ = me_.attributes.get('cc') or me_.attributes.new('cc', 'FLOAT_COLOR', 'POINT'); at_.data.foreach_set('color', cc.ravel())
        jet.step(t + 9, 0, .392, 1.05) if t < 6 else setattr(jet.o, 'hide_render', True); pool.step(t + 20, .392, 1., (0, 0)) if t < 6 else None
    camera([(-.25, -2.3, .15), (-.5, -4.8, 1.9), (-1.0, -8.5, 9.5), (-1.2, -9.5, 20.5), (-.4, -8.0, 28.5), (.6, -5.0, 33.0)], [(0, -.2, .15), (0, .4, 1.4), (.2, 9, 10.2), (1.5, 40, 16.5), (4, 80, 21.), (8, 100, 25.0)], [34, 30, 28, 28, 30, 32], ease=lambda t: t * .55 + .45 * smooth(t), shake=.0015)
    return dict(update=upd, spp=14)
