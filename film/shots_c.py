"""Act III: silence, thieves, earthquake, hill, fire, road."""
import faces as FC
from lib import *
from shots_a import update_mesh, gridfaces, np_fbm, cyl, skin_mat, _leaf
from shots_b import ropeline, taut, plank, _wall_set, beam, wheel, crowd_of, put, WORK_POSES, attach
from colosseum import *
import props as PR
from people import figure, pose, curl, ik, fist, grasp, stride, legik, stand, plant, weave
import shots_const as K

# ------------------------------------------------------------------ growing things
def blades(roots, n, h, seed=0, w=.006, lean=.5, spread=.05, nrm=None):
    """tufts of grass as one mesh; returns (rest verts, faces, height param, root per vertex, phase)"""
    r = np.random.default_rng(seed); M = len(roots) * n; R = np.repeat(np.asarray(roots, float), n, 0) + np.c_[r.normal(0, spread, (M, 2)), np.zeros(M)]
    a = r.uniform(0, 6.283, M); L = h * r.uniform(.45, 1.15, M); ln = lean * r.uniform(.3, 1.2, M); seg = 4; V = []; U = []
    for k in range(seg + 1):
        u = k / seg; ww = w * (1 - u) ** .7
        c = R + np.stack([np.cos(a) * ln * L * u ** 1.8, np.sin(a) * ln * L * u ** 1.8, L * u * (1 - .25 * ln * u)], 1)
        s = np.stack([-np.sin(a), np.cos(a), np.zeros(M)], 1) * ww[..., None] if np.ndim(ww) else np.stack([-np.sin(a), np.cos(a), np.zeros(M)], 1) * ww
        V += [c - s, c + s]; U += [np.full(M, u)] * 2
    V = np.stack(V, 1).reshape(-1, 3); U = np.stack(U, 1).ravel(); k2 = 2 * (seg + 1)
    F = np.array([[2 * k, 2 * k + 1, 2 * k + 3, 2 * k + 2] for k in range(seg)]); F = (F[None] + (np.arange(M) * k2)[:, None, None]).reshape(-1, 4)
    return V, F, U, np.repeat(R, k2, 0), np.repeat(r.uniform(0, 1, M), k2)

def leafmat(name, stops, trans=.35):
    """colour from attribute 'tone', plus a SEASON value node 0 green .. 1 dead"""
    m, nt, b, out = material(name); t = nt.add('ShaderNodeAttribute', attribute_name='tone').outputs['Fac']; s = nt.add('ShaderNodeValue'); s.name = 'SEASON'; s.outputs[0].default_value = 0
    c = nt.mix(nt.math('MULTIPLY_ADD', t, .35, nt.math('SUBTRACT', nt.math('MULTIPLY', s.outputs[0], 1.35), .175), clamp=True), nt.ramp(t, stops), nt.ramp(t, [(0, (.42, .20, .05)), (.5, (.50, .33, .08)), (1, (.26, .12, .05))]))
    vn = nt.add('ShaderNodeAttribute', attribute_name='vein').outputs['Fac']; c = nt.mix(nt.math('MULTIPLY', nt.maprange(vn, .80, .97), .42), c, nt.mix(s.outputs[0], (.20, .27, .11, 1), (.30, .20, .09, 1)))
    w = nt.add('ShaderNodeValue'); w.name = 'SNOW'; w.outputs[0].default_value = 0; g = nt.add('ShaderNodeNewGeometry').outputs['Normal']; up = nt.maprange(nt.math('ABSOLUTE', nt.add('ShaderNodeSeparateXYZ', {0: g}).outputs[2]), .25, .7)
    c = nt.mix(nt.math('MULTIPLY', w.outputs[0], up), c, (.85, .88, .92, 1))
    nt.set(b, 'Base Color', c); nt.set(b, 'Roughness', .6); tl = nt.add('ShaderNodeBsdfTranslucent', {'Color': c}); mx = nt.add('ShaderNodeMixShader', {0: trans, 1: b.outputs[0], 2: tl.outputs[0]}); nt.l.new(mx.outputs[0], out.inputs[0]); return m

GREEN = [(0, (.05, .10, .02)), (.5, (.09, .16, .035)), (1, (.17, .20, .05))]
DRYG = [(0, (.16, .15, .05)), (.5, (.30, .25, .10)), (1, (.45, .36, .17))]

def _ivy_leaf():
    """one five-lobed ivy leaf in its own plane: stalk along -y from the origin, blade towards +y. (x, y, fold), faces, how close each point is to a vein"""
    tips = [(-.62, -.10), (-.92, .52), (0., 1.18), (.92, .52), (.62, -.10)]; gaps = [(-.60, .16), (-.36, .66), (.36, .66), (.60, .16)]
    P = [(0, 0, 0)]; vn = [1.]; F = []; rim = [(-.20, -.20)]
    for k, t in enumerate(tips):
        t = np.array(t); g0 = np.array(gaps[k - 1]) if k else np.array((-.20, -.20)); g1 = np.array(gaps[k]) if k < 4 else np.array((.20, -.20)); m = t * .55
        a = len(P); P += [(*g0, -.10), (*(t * .60 + (g0 - t * .42) * .52), -.09), (*(t * .88 + (g0 - t * .7) * .16), -.05), (*t, -.13), (*(t * .88 + (g1 - t * .7) * .16), -.05), (*(t * .60 + (g1 - t * .42) * .52), -.09), (*g1, -.10), (*m, .03), (*(t * .86), .0)]
        vn += [0, 0, .15, .9, .15, 0, 0, 1., .95]; F += [(0, a, a + 1, a + 7), (a + 7, a + 1, a + 2, a + 8), (a + 8, a + 2, a + 3, a + 3), (a + 8, a + 3, a + 4, a + 4), (a + 7, a + 8, a + 4, a + 5), (0, a + 7, a + 5, a + 6)]
    a = len(P); P += [(-.022, .01, .0), (.022, .01, .0), (.016, -.62, -.03), (-.016, -.62, -.03)]; vn += [.8] * 4; F += [(a, a + 1, a + 2, a + 3)]
    return np.array(P, float), [tuple(dict.fromkeys(f)) for f in F], np.array(vn)

def ivy(seed, start, up=1., n=1400, y=lambda x, z: -.45, br=22):
    """stems that creep over a wall and the leaves they carry; y(x, z) = where the wall really is. births run 0..1"""
    r = np.random.default_rng(seed); S = []; LP = []; LB = []; LA = []; K = int(n / br)
    for b in range(br):
        p = np.array(start, float) + np.array([r.normal(0, .12), 0]); a = math.pi / 2 * up + r.normal(0, .55); t0 = r.uniform(0, .45); q = [p.copy()]; bb = [t0]; side = 1
        for k in range(K):
            a += r.normal(0, .15) + .04 * (math.pi / 2 * up - a); p = p + .055 * np.array([math.cos(a), math.sin(a)]); q.append(p.copy()); bb.append(t0 + (1 - t0) * (k + 1) / K)
            for _ in range(1 + (r.random() < .35)): side = -side; LP.append(p - .055 * r.random() * np.array([math.cos(a), math.sin(a)])); LB.append(bb[-1]); LA.append(a + side * r.uniform(.5, 1.5))
        S.append((np.array(q), np.array(bb)))
    LP = np.array(LP); LB = np.array(LB); LA = np.array(LA); M = len(LP); s = r.uniform(.024, .058, M); up_ = np.where(np.sin(LA) < -.2, .4, 1.)
    L, F, vn = _ivy_leaf(); ca, sa = np.cos(LA - math.pi / 2), np.sin(LA - math.pi / 2); Y = L[:, 1] + .62                  # the origin is where the stalk leaves the stem
    x = L[None, :, 0] * ca[:, None] - Y[None] * sa[:, None]; z = L[None, :, 0] * sa[:, None] + Y[None] * ca[:, None]; tilt = r.uniform(.05, .42, M)[:, None]; roll = r.normal(0, .16, M)[:, None]
    d = np.maximum(.03 + .10 * np.clip(Y, 0, .62)[None] + tilt * np.clip(Y - .3, 0, 2)[None] + roll * L[None, :, 0] + L[None, :, 2] * .8, .02)
    V = np.stack([x, -d, z], 2); wall = np.array([y(a_, b_) for a_, b_ in LP]); base = np.stack([LP[:, 0], wall - .004, LP[:, 1]], 1)
    k = 5; sv = []; sb = []; sf = []; sc = []
    for q, bb in S:
        o0 = len(sv); w = np.array([y(*c) for c in q]); m = len(q)
        for c, wy, b, u in zip(q, w, bb, np.linspace(1, .25, m)):
            for i in range(k): h = i / k * 6.283; sc.append((c[0], wy - .003, c[1])); sv.append((c[0] + .0058 * u * math.cos(h), wy - .003 + .0050 * u * math.sin(h), c[1] + .0058 * u * math.sin(h + 1.2))); sb.append(b)
        sf += [(o0 + j * k + i, o0 + j * k + (i + 1) % k, o0 + (j + 1) * k + (i + 1) % k, o0 + (j + 1) * k + i) for j in range(m - 1) for i in range(k)]
    return dict(base=base, V=V, s=s, B=LB, F=F, vein=vn, t=r.random(M), sv=np.array(sv), sc=np.array(sc), sb=np.array(sb), sf=sf, r=r.random((M, 4)))

def ivy_mesh(q, mat, grown=1.):
    """the same plant, standing still: leaves and stems as two objects"""
    M, nv = q['V'].shape[:2]; k = np.clip((grown - q['B']) / .1, 0, 1); co = (q['base'][:, None] + q['V'] * (q['s'] * k)[:, None, None]).reshape(-1, 3); ob = mesh('ivy', [tuple(c) for c in co], [tuple(np.array(f) + i * nv) for i in range(M) for f in q['F']], mat, True)
    for k_, a_ in (('tone', np.repeat(q['t'], nv)), ('vein', np.tile(q['vein'], M))): ob.data.attributes.new(k_, 'FLOAT', 'POINT').data.foreach_set('value', a_.astype(np.float32))
    return [ob, mesh('stem', [tuple(c) for c in q['sv']], q['sf'], flat('stem', (.075, .05, .03), .85), True)]

def s11():
    """nobody came"""
    frames(int(13 * FPS)); N = bpy.context.scene.frame_end
    w = world_hdri('kloofendal_43d_clear_puresky', .4, 1.2); bg = w.node_tree.nodes['BG']; sn = sun(40, 0, 6., (1, .85, .66), .6)
    m, nb = _wall_set(.55); hero = load_stone('marked', stone_mat('m', age=.55))
    gm = leafmat('grass', GREEN); im = leafmat('ivy', [(0, (.022, .042, .012)), (.5, (.05, .08, .022)), (1, (.12, .125, .04))], .22); fm = leafmat('fig', [(0, (.03, .065, .018)), (1, (.085, .13, .032))], .35)
    r = np.random.default_rng(4); J = .012; roots = []; st = []
    for i in range(64):                                         # weeds take the joints first
        row = r.integers(0, 3); x = r.uniform(-2.6, 2.6); roots.append((x, -.455, -.40 + row * .812 + .005)); st.append(r.uniform(0, .6))
    V, F, U, R, ph = blades(roots, 15, .20, 3, .0045, .95, .03); V[:, 1] = -.45 - np.abs(V[:, 1] + .45); st = np.repeat(st, len(V) // len(roots)); go = mesh('grass', [(0, 0, 0)], [], gm); set_mesh(go, V, F, {'tone': ph}, True)
    bpy.context.view_layer.update(); dg = bpy.context.evaluated_depsgraph_get(); go.hide_viewport = False
    def wall(x, z):                                      # touch the real stones, joints and all
        h, loc, *_ = bpy.context.scene.ray_cast(dg, Vector((x, -.9, z)), Vector((0, 1, 0))); return min(max(loc.y, -.56), -.425) if h else -.45
    I = [ivy(5, (-1.9, -1.6), 1., 2300, wall), ivy(9, (2.2, 1.9), -1., 1400, wall)]
    io = []
    so = []
    for q in I: a_, b_ = ivy_mesh(q, im); io.append(a_); so.append(b_)
    # a fig tree out of the joint beside us
    segs = []; lv = []
    def grow(p, d, L, th, t0, dep):
        n = 7; q = np.array(p, float); d = np.array(d, float)
        for k in range(n):
            nd = d + r.normal(0, .13, 3) + np.array([0, -.02, .07]); nd /= np.linalg.norm(nd); q2 = q + nd * L / n; t1 = t0 + .30 * (k + 1) / n; segs.append((q, q2, th * (1 - .5 * k / n), t0 + .30 * k / n)); 
            if dep < 3 and k > 1 and r.random() < .55: grow(q2, nd + r.normal(0, .65, 3), L * .62, th * .58, t1, dep + 1)
            if dep > 0 or k > 3:
                for _ in range(2): lv.append((q2 + r.normal(0, .025, 3), t1, r.uniform(.05, .11), r.uniform(0, 6.28), r.uniform(.2, 1.2)))
            q, d = q2, nd
    grow((1.03, -.44, .40), (.25, -.75, .45), 1.05, .028, 0., 0); grow((1.0, -.44, .39), (-.35, -.6, .55), .8, .022, .1, 0)
    bk = pbr('bark', A.ph_tex('bark_platanus'), .3, .01, val=1.1, sat=.6); k = 7; bv = []; bf = []
    for a_, b_, th, t0 in segs:
        d = Vector(b_ - a_); qd = d.to_track_quat('Z', 'Y'); o0 = len(bv)
        for c_, t in ((a_, th), (b_, th * .93)): bv += [tuple(Vector(c_) + qd @ Vector((t * math.cos(i / k * 6.283), t * math.sin(i / k * 6.283), 0))) for i in range(k)]
        bf += [(o0 + i, o0 + (i + 1) % k, o0 + k + (i + 1) % k, o0 + k + i) for i in range(k)]
    bv = np.array(bv); bc = np.repeat(np.array([c for s in segs for c in s[:2]]), k, 0); br = np.repeat([b for s in segs for b in (s[3], s[3] + .043)], k); bo = mesh('branch', [tuple(q) for q in bv], bf, bk, True); root = np.array([1.02, -.44, .39])
    LP = np.array([l[0] for l in lv]); LT = np.array([l[1] for l in lv]); LS = np.array([l[2] for l in lv]); LA = np.array([l[3] for l in lv]); LD = np.array([l[4] for l in lv])
    lob = np.array([[0, 0], [.35, .15], [.75, .35], [.45, .55], [.55, .95], [.2, .8], [0, 1.25], [-.2, .8], [-.55, .95], [-.45, .55], [-.75, .35], [-.35, .15]]); fanF = np.array([[0, i, i + 1, i + 2] for i in range(1, 10, 2)] ); FL = (fanF[None] + (np.arange(len(LP)) * 12)[:, None, None]).reshape(-1, 4)
    fo = mesh('figleaf', [(0, 0, 0)], [], fm)
    seas = [q.node_tree.nodes['SEASON'].outputs[0] for q in (gm, im, fm)]; snw = [q.node_tree.nodes['SNOW'].outputs[0] for q in (gm, im, fm)]
    def upd(f):
        t = f / FPS; T = t
        g = smooth((T - 2.3) / 5.2); aut = smooth((T - 7.2) / 1.5) ; sp = smooth((T - 11.0) / 1.5); snow = smooth((T - 8.8) / 1.0) * (1 - sp * .0)
        wind = .010 * np.sin(t * 5 + V[:, 0] * 3 + ph * 6) + .006 * np.sin(t * 11 + ph * 40)
        k_ = np.clip((g * 1.5 - st) / .5, 0, 1)[:, None] * (1 - .35 * aut); W = R + (V - R) * k_; W[:, 0] += wind * U ** 1.5 * k_[:, 0]; W[:, 1] = np.minimum(W[:, 1], -.452); go.data.vertices.foreach_set('co', W.astype(np.float32).ravel()); go.data.update()
        for ob, sb_, q in zip(io, so, I):
            R4 = q['r']; gg = np.clip((g * 1.12 - q['B'] - .02) / .09, 0, 1); gg = gg * gg * (3 - 2 * gg)
            v2 = q['V'] * (1 + (.22 * np.sin(t * 6 + q['base'][:, 0] * 4 + q['base'][:, 2] * 3 + q['t'] * 2.5))[:, None, None] * np.array([0, 1, 0]))
            # more than half of them let go in autumn, turning over as they drop
            ft = np.where(q['t'] < .6, 7.5 + 2.3 * (q['t'] / .6 * .55 + R4[:, 0] * .45), 1e9); fa = np.clip(T - ft, 0, 4); an = fa * (2.2 + 4 * R4[:, 1]) * np.sign(R4[:, 2] - .5); c_, s2 = np.cos(an)[:, None], np.sin(an)[:, None]
            x, y_, z = v2[..., 0], v2[..., 1], v2[..., 2]; tw = an * .8; cz, sz = np.cos(tw)[:, None], np.sin(tw)[:, None]; y_, z = y_ * c_ - z * s2, y_ * s2 + z * c_; x, z = x * cz - z * sz, x * sz + z * cz
            of = np.stack([.34 * fa + .10 * np.sin(fa * 5 + R4[:, 3] * 6) * np.minimum(fa * 2, 1), -(.10 + .22 * R4[:, 1]) * (1 - np.exp(-3 * fa)), -(.55 * fa + .45 * fa * fa) + .05 * np.sin(fa * 9 + R4[:, 0] * 6) * np.minimum(fa * 2, 1)], 1)
            ob.data.vertices.foreach_set('co', ((q['base'] + of)[:, None] + np.stack([x, y_, z], 2) * (q['s'] * gg)[:, None, None]).astype(np.float32).ravel()); ob.data.update()
            k2 = np.clip((g * 1.12 - q['sb']) / .14, 0, 1)[:, None]; sb_.data.vertices.foreach_set('co', (q['sc'] + (q['sv'] - q['sc']) * k2).astype(np.float32).ravel()); sb_.data.update()
        fg = smooth((T - 3.4) / 4.6) * 1.25; a_ = np.clip((fg - br) / .16, 0, 1)[:, None]; grow_s = min(1, .35 + .65 * fg); sw = np.array([.02 * math.sin(t * 2.1), .012 * math.sin(t * 2.7), 0]) 
        rad = bc + (bv - bc) * a_; P_ = root + (rad - root) * grow_s; P_ += sw * np.linalg.norm(P_ - root, axis=1, keepdims=True) ** 1.5; bo.data.vertices.foreach_set('co', P_.astype(np.float32).ravel()); bo.data.update()
        la = np.clip((fg - LT - .08) / .14, 0, 1) * np.where(((LA * 7.7) % 1) < aut * 1.02, 0, 1); C = root + (LP - root) * grow_s; C = C + sw * np.linalg.norm(C - root, axis=1, keepdims=True) ** 1.5; aa = LA + .12 * np.sin(t * 6 + LA * 9); X = np.stack([np.cos(aa), np.sin(aa) * .4, np.sin(aa)], 1); Yv = np.stack([-np.sin(aa) * .7, -LD, -.45 + np.cos(aa) * .5], 1); Yv /= np.linalg.norm(Yv, axis=1, keepdims=True)
        VL = (C[:, None] + (X[:, None] * lob[None, :, :1] + Yv[:, None] * lob[None, :, 1:]) * (LS * la)[:, None, None]).reshape(-1, 3)
        if len(fo.data.vertices) != len(VL): set_mesh(fo, VL, FL, {'tone': np.repeat((LA * 3.3) % 1, 12)})
        else: fo.data.vertices.foreach_set('co', VL.astype(np.float32).ravel()); fo.data.update()
        for s_ in seas: s_.default_value = aut
        for s_ in snw: s_.default_value = snow
        # the sun goes round and round, faster than it should; then one long night
        cyc = (T / 2.05) % 1; day = math.sin(math.pi * min(1, cyc / .72)) if cyc < .72 else 0
        night = smooth((T - 10.3) / 1.0); az = lerp(-72, 72, min(1, cyc / .72)); el = 14 + 44 * day
        if T < 1.9: day, az, el = .55 + .1 * T, lerp(-70, -48, T / 1.9), 24 + 7 * T
        L = Vector((math.sin(math.radians(az)) * math.cos(math.radians(el)), math.cos(math.radians(az)) * math.cos(math.radians(el)), -math.sin(math.radians(el)))); sn.rotation_euler = L.to_track_quat('-Z', 'Y').to_euler()
        k_ = min(1, day * 2.2); over = 1 - .75 * snow; sn.data.energy = 6. * k_ * over * (1 - night) + night * .55; sn.data.color = (1, lerp(.62, .87, day), lerp(.36, .72, day)) if night < .5 else (.55, .68, 1.)
        if night > .5: sn.rotation_euler = Vector((.55, .55, -.62)).to_track_quat('-Z', 'Y').to_euler()
        bg.inputs[1].default_value = (.05 + .40 * k_) * (1 - night) + .035 * night
    camera([(-.55, -3.55, .10), (-.42, -3.25, .14)], [(.10, 0, .16), (.10, 0, .20)], [30, 30], ease=lambda t: t, fstop=8)
    return dict(update=upd, spp=14)

# ------------------------------------------------------------------ 12  for the iron
def s12():
    frames(int(8 * FPS)); N = bpy.context.scene.frame_end; t = 0
    world_flat((.10, .16, .30), .06); sn = sun(35, 0, .22, (.5, .65, 1.), 1.); sn.rotation_euler = Vector((.5, .6, -.6)).to_track_quat('-Z', 'Y').to_euler()
    m, nb = _wall_set(.6); sm = stone_mat('m', age=.55, grit=.7); a_ = load_stone('marked', sm); b_ = load_stone('marked', sm, name='robbed')
    # the same stone, every pore of it, with only the socket torn open where the iron was
    from shots_a import verts_; V_ = verts_(b_); q_ = np.stack([V_[:, 0] - .80, (V_[:, 2] - .24) * 1.15], 1); d_ = np.hypot(q_[:, 0], q_[:, 1]) + .016 * np_fbm(V_[:, 0], V_[:, 2], 171, 4, 14.); fr = V_[:, 1] < -.40; sm_ = lambda t: (lambda c: c * c * (3 - 2 * c))(np.clip(t, 0, 1))
    dep = .105 * sm_((.056 - d_) / .016) + .013 * sm_((.105 - d_) / .012) * (d_ > .03) + .005 * sm_((.150 - d_) / .006) * (np_fbm(V_[:, 0], V_[:, 2], 172, 3, 9.) > .05); dep = np.where(fr, dep, 0); V_[:, 1] += dep.astype(V_.dtype)
    b_.data.vertices.foreach_set('co', V_.ravel()); c_ = np.zeros(len(V_), np.float32); b_.data.attributes['cav'].data.foreach_get('value', c_); b_.data.attributes['cav'].data.foreach_set('value', c_ - np.clip(dep, 0, .05).astype(np.float32) * .6); b_.data.update(); b_.data.shade_smooth()
    iron = pbr('iron', A.ph_tex('rust_coarse_01'), .16, .006, sat=.50, val=.62, tint=(1., .86, .74), var=0.); 
    def cramp(W=.205):                                       # forged iron, from one stone into the next, both ends turned down and set in lead
        pth = [(-W, .085), (-W, .03), (-W + .004, .012), (-W + .014, .003)] + [(x, 0.) for x in np.linspace(-W + .03, W - .03, 60)] + [(W - .014, .003), (W - .004, .012), (W, .03), (W, .085)]; P = np.array(pth); T_ = np.gradient(P, axis=0); T_ /= np.linalg.norm(T_, axis=1)[:, None]; n = 40; a = np.arange(n) * 2 * math.pi / n; V = []
        for i, (p, tn) in enumerate(zip(P, T_)):
            nm = np.array([-tn[1], tn[0]]); s_ = np.array([i * .13]); hw = .0165 + .0022 * float(np_fbm(s_, s_ * 0, 51, 3, 1.)[0]); hd = .0085 + .0016 * float(np_fbm(s_, s_ * 0 + 4, 52, 3, 1.)[0]); se = lambda v: np.sign(v) * np.abs(v) ** .42
            w_ = hw * se(np.sin(a)); d_n = hd * se(np.cos(a)); no = .0011 * np_fbm(a * 1.6 + 3, a * 0 + i * .35, 53, 4, 1.); w_ = w_ + no * np.sin(a); d_n = d_n + no * np.cos(a); V += [(p[0] + nm[0] * d, p[1] + nm[1] * d, w) for w, d in zip(w_, d_n)]
        m = len(P); return mesh('cramp', V, [(j * n + i, j * n + (i + 1) % n, (j + 1) * n + (i + 1) % n, (j + 1) * n + i) for j in range(m - 1) for i in range(n)], iron, True)
    cr = cramp(); cr.location = (1.005, -.457, .24)
    ld = pbr('lead', A.ph_tex('rust_coarse_01'), .3, .004, sat=.05, val=1.7, rough=.42); LD = []          # the lead it was poured in
    for x_, sd_ in ((.80, 1), (1.21, 2)):
        q_ = np.linspace(0, 2 * np.pi, 72, endpoint=False); rg = np.linspace(0, 1, 9); r0 = .043 * (1 + .13 * np_fbm(np.cos(q_) * .7 + 7 * sd_, np.sin(q_) * .7, 160, 4, 1.)); V, F = [(x_, -.4535, .24)], []
        for u in rg[1:]: V += [(x_ + a * u * math.cos(b) * 1.15, -.4535 + .0055 * u ** 4 + .0012 * float(np_fbm(np.array([u * 5 + b]), np.array([b * 2.]), 161, 3, 1.)[0]), .24 + a * u * math.sin(b)) for a, b in zip(r0, q_)]
        F = [(0, 1 + (i + 1) % 72, 1 + i) for i in range(72)] + [(1 + j * 72 + i, 1 + j * 72 + (i + 1) % 72, 1 + (j + 1) * 72 + (i + 1) % 72, 1 + (j + 1) * 72 + i) for j in range(7) for i in range(72)]; LD.append(mesh('leadset', V, F, ld, True))
    lt = lamp('POINT', (-.6, -1.7, .1), 120, (1, .50, .18), .045); 
    ps = []
    for i, (x, y, s_) in enumerate(((.52, -1.12, 1.), (-.72, -1.05, 1.))):
        ar, o, J = figure(f'thief{i}', 'male', flat(f'k{i}', (.2, .12, .08)), 1, tunic=weave(f'c{i}', (.15, .12, .09))); FC.face(ar, o, 'male', 31 + i, ((.015, .010, .007), (.05, .03, .016))[i % 2], (.7, .35)[i % 2], 'long', .5, FC.skin(f'ks{i}', ((.30, .17, .11), (.38, .23, .15))[i % 2], dust=.4)); ar.location = (x, y, -1.42); ar.rotation_euler = (0, 0, math.radians(180 + (12 if i else -10))); ps.append(ar)
        for q in [o] + list(ar.children): q.visible_camera = False
    wd = flat('wd', (.2, .12, .06)); bar = real_model('bar', 'crowbar_01', Matrix.Translation((0, 0, -.47)) @ Matrix.Scale(1.71, 4) @ Matrix.Translation((.0, .0, .296))); pk = real_model('sledge', 'sledgehammer_01', Matrix.Translation((0, 0, .33)) @ Matrix.Scale(.80, 4)); hd_ = obj('sledge_head', None); hd_.rotation_mode = pk.rotation_mode = 'QUATERNION'
    pk.visible_camera = False
    fd = fist(ps[0], 'R', .015); fist(ps[0], 'L', .015); fist(ps[1], 'L', .015); fist(ps[1], 'R', .015); tg = {k: obj('tg' + k, None) for k in 'LR'}; [ik(ps[0], k, tg[k]) for k in 'LR']
    HIT = K.HIT12; OUT = K.OUT12
    def upd(f):
        t = f / FPS; fl = 1 + .22 * mnoise.noise((t * 7, 1, 0)) + .12 * mnoise.noise((t * 17, 3, 0)); lt.data.energy = 120 * fl; lt.location = (-.55 + .22 * math.sin(t * .7) + .02 * mnoise.noise((t * 9, 0, 0)), -1.95, .02 + .10 * math.sin(t * .9) + .03 * mnoise.noise((t * 8, 5, 0)))
        a_.hide_render = LD[0].hide_render = t >= OUT; b_.hide_render = t < OUT
        nx = [h for h in HIT if h > t]; ph = 1 - min(1, (nx[0] - t) / .62) if nx else 0; up = math.sin(math.pi * ph ** 1.5) if nx else 0
        # the bar works the cramp loose
        hit = min([t - h for h in HIT if t >= h] + [9]); jolt = math.exp(-hit * 14) * math.cos(hit * 70); w = math.sin(t * 5.2) * min(1, max(0, (t - 1.0) / .8)) * (1 if t < OUT else 0) * (1 - up) * smooth(hit / .25); L = smooth((t - 1.2) / (OUT - 1.2)); tip = Vector((.86, -.45 - .02 * L, .20)); d = Vector((.62 + .10 * w + .03 * jolt, -.70 + .05 * w, -.34 + .16 * w + .05 * jolt)).normalized()
        if t > OUT: tip = tip + Vector((.5, -.5, -.35)) * smooth((t - OUT) / .7)
        bar.location = tip + d * .47; bar.rotation_euler = d.to_track_quat('Z', 'Y').to_euler()
        # a sledge in both hands: up over the left shoulder, round, and down on the butt of the bar
        d0 = Vector((.62, -.70, -.34)).normalized(); butt = Vector((.86, -.45, .20)) + d0 * .945; rest = Vector((.98, -1.34, -.02)); q0 = rest; q1 = Vector((.24, -1.00, .00)); h0 = (butt + d0 * .085 - q0).normalized(); h1 = Vector((-.80, .02, .52)).normalized()
        hands = q0.lerp(q1, up) + Vector((0, -.10, .10)) * math.sin(math.pi * up); hv = h0.slerp(h1, up); hl = (butt + d0 * .085 - q0).length; hp = hands + hv * hl; sax = (-d0 - hv * (-d0).dot(hv)).normalized()
        pk.location = hands + hv * (hl - .33); yv = hv.cross(sax); pk.rotation_quaternion = Matrix((sax, yv, hv)).transposed().to_quaternion(); hd_.location = hp; hd_.rotation_quaternion = sax.to_track_quat('Z', 'Y')
        ps[0].rotation_euler = (0, 0, math.radians(150 + 34 * up)); pose(ps[0], {'spine': (14 - 12 * up, 0, -8 + 14 * up), 'chest': (6 - 6 * up, 0, -6 + 10 * up), 'head': (4, 0, 8 - 16 * up), 'thigh.L': (-22, 0, 0), 'shin.L': (20, 0, 0)}); pose(ps[1], {'spine': (10 + 3 * math.sin(t), 0, -14), 'uarm.L': (-95, 0, 0), 'farm.L': (-35, 0, 0), 'uarm.R': (-20, 0, 0), 'farm.R': (-60, 0, 0), 'head': (-4, 0, -25 + 10 * math.sin(t * 1.3))})
        sh = ps[0].location + Vector((0, 0, 1.40)); grasp(ps[0], 'R', tg['R'], hands + hv * .10, hv, sh - hands, fd); grasp(ps[0], 'L', tg['L'], hands - hv * .03, hv, sh - hands, fd)
        if t < OUT: cr.location = (1.005, -.457 - .030 * L ** 2, .24); cr.rotation_euler = (.10 * L * (1 + w), .05 * w * L, .02 * w * L + .15 * L ** 2)
        else: q = t - OUT; cr.location = Vector((1.005, -.487, .24)) + Vector((-.10, -.55, .5)) * q + Vector((0, 0, -4.9)) * q * q; cr.rotation_euler = (.10 + q * 6, q * 9, .15 + q * 4)
    camera([(-.28, -1.95, .16), (.02, -1.62, .20)], [(.36, -.45, .10), (.50, -.45, .16)], [34, 36], fstop=3.5, focus=[(.4, -.45, .1), (.7, -.45, .2)], shake=.008)
    return dict(update=upd, spp=14)

# ------------------------------------------------------------------ 13  the ground let go
COL_BAYS = list(range(64, 73))
def sim_collapse():
    """Bullet, once; the transforms are kept on disk and the shot is rendered from them."""
    p = f'{A.WORK}/stone/collapse.npz'
    if os.path.exists(p): z = np.load(p); return {k: z[k] for k in z.files}
    sc = bpy.context.scene; sc.frame_start = 1; sc.frame_end = 260; V, F, I, C, T = ring(COL_BAYS); n = len(C)
    bpy.ops.rigidbody.world_add(); rw = sc.rigidbody_world; rw.collection = bpy.data.collections.new('rb'); sc.collection.children.link(rw.collection); rw.point_cache.frame_end = 260; rw.substeps_per_frame = 8; rw.solver_iterations = 12
    order = np.argsort(I, kind='stable'); starts = np.searchsorted(I[order], np.arange(n + 1)); objs = []; fI = I[F[:, 0]]; fo = np.argsort(fI, kind='stable'); fs = np.searchsorted(fI[fo], np.arange(n + 1)); re = np.empty(len(V), int); re[order] = np.arange(len(V)) - np.repeat(starts[:-1], np.diff(starts))
    for k in range(n):
        vi = order[starts[k]:starts[k + 1]]; me = bpy.data.meshes.new('b'); fk = re[F[fo[fs[k]:fs[k + 1]]]]; me.from_pydata((V[vi] - C[k]).tolist(), [], [list(dict.fromkeys(q)) for q in fk.tolist()]); o = bpy.data.objects.new(f'b{k}', me); o.location = C[k]; rw.collection.objects.link(o); objs.append(o)
    bpy.context.view_layer.update(); P0, T0, N0 = [Vector(q) for q in bay_frame(68)]
    g = grid('ground', 400, 400, 1, 1, None, None); rw.collection.objects.link(g); g.rigid_body.type = 'PASSIVE'; g.rigid_body.collision_shape = 'BOX'; g.rigid_body.friction = .8; g.location.z = 0
    rng = np.random.default_rng(3)
    for k, o in enumerate(objs):
        rb = o.rigid_body; rb.collision_shape = 'CONVEX_HULL'; rb.mass = max(.05, abs(o.dimensions.x * o.dimensions.y * o.dimensions.z)) * 2.4; rb.friction = .55; rb.restitution = .02; rb.use_margin = True; rb.collision_margin = .004; rb.linear_damping = .02; rb.angular_damping = .08
        # each stone is held until the failure reaches it; it starts at the foot of bay 68 and runs up and outward
        d = abs((Vector(C[k]) - P0).dot(T0)); z = C[k][2]; rel = 14 + d * 2.1 + z * .55 + rng.uniform(0, 5) + 5 * mnoise.noise(Vector(C[k]) * .09)
        edge = d > 24 + 4.5 * mnoise.noise(Vector((z * .12, d * .02, 3))) + (3 if z < 12 else 0)
        rb.kinematic = True; push = N0 * (.012 + .0009 * z) * rng.uniform(.7, 1.2) + T0 * rng.normal(0, .004)
        if not edge:
            f_ = int(rel); o.keyframe_insert('location', frame=max(1, f_ - 3)); o.location = o.location + push * 3; o.keyframe_insert('location', frame=f_); rb.keyframe_insert('kinematic', frame=f_); rb.kinematic = False; rb.keyframe_insert('kinematic', frame=f_ + 1)
    M = np.zeros((260, n, 3), np.float32); Q = np.zeros((260, n, 4), np.float32); import time; t0 = time.time()
    for f in range(1, 261):
        sc.frame_set(f)
        for k, o in enumerate(objs): m = o.matrix_world; M[f - 1, k] = m.translation; Q[f - 1, k] = m.to_quaternion()
        if f % 40 == 0: print('sim', f, round(time.time() - t0), flush=True)
    d = dict(M=M, Q=Q); np.savez(p, **d); return d

def quat_rot(q, v):
    w, x, y, z = [q[:, i:i + 1] for i in range(4)]; u = np.concatenate([x, y, z], 1); c = np.cross(u, v); return v + 2 * (w * c + np.cross(u, c))

def s13():
    S = sim_collapse(); keep_cam = None
    for o in list(bpy.data.objects): bpy.data.objects.remove(o)
    if bpy.context.scene.rigidbody_world: bpy.ops.rigidbody.world_remove()
    bpy.context.scene.frame_start = 1; frames(int(9 * FPS)); N = bpy.context.scene.frame_end
    world_hdri('kloofendal_overcast_puresky', .75, 1.); sn = sun(26, 0, 2.6, (1, .82, .62), 2.); P0, T0, N0 = [Vector(q) for q in bay_frame(68)]
    sn.rotation_euler = (T0 * .75 - N0 * .55 + Vector((0, 0, -.48))).to_track_quat('-Z', 'Y').to_euler()
    tr = travertine('tr', 1.8, .7, .8, blocks='tone', bump=.02, kind='World'); V, F, I, C, T = ring(COL_BAYS); o = mesh('fall', [(0, 0, 0)], [], tr); set_mesh(o, V, F, {'tone': T})
    rng = np.random.default_rng(9); rest = [i % 80 for i in list(range(46, 64)) + list(range(73, 88))]
    def kp(i, t, c, cw): return ~((t == 3) & (np_fbm(cw[:, 0] * .13, cw[:, 1] * .13 + cw[:, 2] * .05, 9, 3, 1.) > .25)) & (rng.random(len(c)) > .008)
    V2, F2, I2, C2, T2 = ring(rest, keep=kp); o2 = mesh('stand', [(0, 0, 0)], [], tr); set_mesh(o2, V2, F2, {'tone': T2}); inner_mass(27, mat=pbr('im', A.ph_tex('medieval_wall_01'), 6, .08, 'World', val=.6, sat=.8))
    V3, F3, I3, C3, T3 = ring(range(56, 82), (0, 1), keep=lambda i, t, c, cw: rng.random(len(c)) > .03); Nn = np.array([bay_frame(i)[2] for i in range(80)]); cc = V3[:, :2]; dn = np.stack([cc[:, 0] / A_ ** 2, cc[:, 1] / B_ ** 2], 1); dn /= np.linalg.norm(dn, axis=1, keepdims=True); V3[:, :2] -= dn * 6.5; o3 = mesh('second', [(0, 0, 0)], [], tr); set_mesh(o3, V3, F3, {'tone': T3})
    grid('g', 700, 700, 2, 2, None, pbr('gr', A.ph_tex('rocky_terrain_02'), 8, .1, 'World', sat=.45, val=1.25, tint=(1.2, 1., .74)))
    L = V - C[I]; n = len(C); FM = S['M']; FQ = S['Q']; r = np.random.default_rng(17)
    # a stone that tears loose stops being a neat block: it becomes one, two or more lumps with the broken face of real rock, each with its own delay and tumble
    away = np.linalg.norm(FM - FM[:1], axis=2) > .11; loose = away[-1]; lag = r.uniform(0, 7, n) * loose; tum = r.normal(0, 1, (n, 3)); tum /= np.linalg.norm(tum, axis=1, keepdims=True); amp = r.uniform(.5, 1.7, n) * r.choice((-1, 1), n); yawr = r.normal(0, .30, n)
    sp = np.linalg.norm(np.diff(FM, axis=0), axis=2) * FPS; sp = np.concatenate([sp[:1] * 0, sp]); K_ = np.exp(-.5 * (np.arange(-10, 11) / 4.) ** 2); K_ /= K_.sum(); air = np.stack([np.convolve(np.pad(np.clip(sp[:, q] / 7, 0, 1), 10, mode='edge'), K_, 'valid') for q in range(n)], 1)
    HW = [PR.hewn(f'k{q}', q, (1, 1, 1), .20 + .09 * (q % 3), .60) for q in range(5)]; PR.weather([m for a_, b_ in HW for m in a_.materials], (.97, 1.0, 1.03)); PC = []; od = np.argsort(I, kind='stable'); st_ = np.searchsorted(I[od], np.arange(n + 1))
    for p in np.nonzero(loose)[0]:
        q = V[od[st_[p]:st_[p + 1]]] - C[p]; nx = np.array([C[p][0] / A_ ** 2, C[p][1] / B_ ** 2]); nx /= np.linalg.norm(nx); R0 = np.array([[-nx[1], nx[0], 0], [nx[0], nx[1], 0], [0, 0, 1.]]).T; R0 = R0 * np.array([1 if np.linalg.det(R0) > 0 else -1, 1, 1]); l_ = q @ R0; lo, hi = l_.min(0), l_.max(0); s_ = hi - lo; ax = int(np.argmax(s_)); m_ = 1 if s_[ax] < 1.3 else int(r.choice((1, 2, 2, 3))) if s_[ax] < 3.4 else int(r.integers(2, 5))
        cut = np.concatenate([[0], np.sort(np.clip((np.arange(1, m_) + r.uniform(-.28, .28, m_ - 1)) / m_, .15, .85)), [1]])
        for a_, b_ in zip(cut[:-1], cut[1:]):
            lo2, hi2 = lo.copy(), hi.copy(); lo2[ax] = lo[ax] + a_ * s_[ax]; hi2[ax] = lo[ax] + b_ * s_[ax]; me_ = HW[int(r.integers(5))][0]; o_ = bpy.data.objects.new('lump', me_); bpy.context.scene.collection.objects.link(o_); o_.hide_render = True; sg = np.diag(r.choice((-1, 1), 3).astype(float)); sg[2, 2] *= np.linalg.det(sg); B4 = np.eye(4); B4[:3, :3] = R0 @ np.diag((hi2 - lo2) * r.uniform(.94, 1.06, 3)) @ sg; B4[:3, 3] = R0 @ ((lo2 + hi2) / 2); d_ = R0[:, ax] * ((a_ + b_) - 1) * r.uniform(.25, .9); PC.append((o_, p, B4, d_, r.normal(0, .35, 3) * (m_ > 1)))
    print('lumps', len(PC), 'from', loose.sum())
    qx = lambda ax_, an: np.concatenate([np.cos(an / 2)[:, None], ax_ * np.sin(an / 2)[:, None]], 1)
    def upd(f):
        s = np.clip(1 + max(0, (f / FPS - 1.5)) * FPS * .92 - lag, 1, 259.9) - 1; i = s.astype(int); u = (s - i)[:, None]; a = np.arange(n); M = FM[i, a] * (1 - u) + FM[np.minimum(i + 1, 259), a] * u; q0, q1 = FQ[i, a], FQ[np.minimum(i + 1, 259), a]; q1 = np.where((q0 * q1).sum(1, keepdims=True) < 0, -q1, q1); q = q0 * (1 - u) + q1 * u; q /= np.linalg.norm(q, axis=1, keepdims=True)
        gone = np.linalg.norm(M - FM[0], axis=1) > .11; W = quat_rot(q[I], L) + M[I]; W[gone[I]] = (0, 0, -60); o.data.vertices.foreach_set('co', W.astype(np.float32).ravel()); o.data.update()
        ai = air[i, a]; fell = np.clip(np.linalg.norm(M - FM[0], axis=1) / 5, 0, 1); from mathutils import Matrix as Mx, Quaternion, Euler
        for o_, p, B4, d_, w_ in PC:
            o_.hide_render = not gone[p]
            if gone[p]: R = Quaternion((0, 0, 1), float(yawr[p] * fell[p])) @ Quaternion(tum[p], float(amp[p] * ai[p])) @ Quaternion(q[p]); X = Mx.Translation(M[p]) @ R.to_matrix().to_4x4() @ Mx.Translation(d_ * fell[p]) @ Euler(w_ * fell[p]).to_matrix().to_4x4() @ Mx(B4); o_.matrix_world = X
    camera([P0 + N0 * 58 - T0 * 24 + Vector((0, 0, 1.9)), P0 + N0 * 61 - T0 * 25 + Vector((0, 0, 2.3))], [P0 + Vector((0, 0, 19)), P0 + Vector((0, 0, 15))], [24, 24], shake=.006)
    cam = bpy.context.scene.camera
    return dict(update=upd, spp=12)

# ------------------------------------------------------------------ 14  part of a hill
def s14():
    frames(int(9.5 * FPS)); N = bpy.context.scene.frame_end
    world_hdri('qwantani_sunset_puresky', .75, math.radians(35)); sn = sun(7, 0, 6.4, (1, .60, .32), .9); sd = Vector((.96, .03, -.19)); sn.rotation_euler = sd.to_track_quat('-Z', 'Y').to_euler()
    H = lambda x, y: 2.4 * np.exp(-((x + 1) / 11) ** 2 - ((y - 9) / 8) ** 2) + np_fbm(x, y, 51, 5, .16) * .7 + np_fbm(x, y, 52, 3, 1.1) * .05
    x = np.linspace(-34, 34, 420); y = np.linspace(-6, 62, 420); X, Y = np.meshgrid(x, y, indexing='ij'); Z = H(X, Y); gm = pbr('turf', A.ph_tex('sparse_grass'), 3.2, .05, 'World', val=.75, sat=.35, tint=(.92, 1., .62)); o = mesh('hill', [(0, 0, 0)], [], gm); update_mesh(o, np.stack([X, Y, Z], -1).reshape(-1, 3), gridfaces(420, 420)); grid('far', 900, 900, 1, 1, None, gm, loc=(0, 300, -.4))
    hero = load_stone('old', stone_mat('m', age=.6)); hz = float(H(np.array(.55), np.array(1.9))); hero.location = (.55, 1.9, hz + .30); hero.rotation_euler = (.10, -.13, -.30)
    tr = travertine('rub', 1.5, .8, .8, jitter=True); r = np.random.default_rng(6); HW = [PR.hewn(f's{i}', i, (r.uniform(1., 2.2), r.uniform(.7, 1.1), r.uniform(.6, .9)), .5 + .05 * (i % 4)) for i in range(8)]; PR.weather([m for q_ in HW for m in q_[0].materials], (.92, .92, .84)); src = [bpy.data.objects.new('s', q_[0]) for q_ in HW]
    for i in range(120):
        px, py = r.normal(-1, 8), r.normal(9.5, 5.5)
        if abs(px - .4) < 1.7 and py < 3.4 or py < 1.2: continue
        q = bpy.data.objects.new('r', src[i % 8].data); bpy.context.scene.collection.objects.link(q); s_ = r.uniform(.7, 1.2); q.scale = (s_,) * 3; q.location = (px, py, float(H(np.array(px), np.array(py))) + r.uniform(-.1, .35)); q.rotation_euler = (r.normal(0, .35), r.normal(0, .35), r.uniform(0, 6.28))
    for s_ in src: s_.location = (0, 0, -40)
    def tuft(n, x0, x1, y0, y1, h, sd_, w, m, per=9):
        q = np.random.default_rng(sd_); px, py = q.uniform(x0, x1, n), q.uniform(y0, y1, n); d = np_fbm(px, py, 77, 3, .7) + .35 > q.uniform(-.3, .5, n); px, py = px[d], py[d]
        a = math.cos(-.30); b = math.sin(-.30); lx = (px - .55) * a + (py - 1.9) * b; ly = -(px - .55) * b + (py - 1.9) * a; ok = ~((np.abs(lx) < .98) & (np.abs(ly) < .44)); px, py = px[ok], py[ok]
        V, F, U, R, ph = blades(np.stack([px, py, H(px, py) - .01], 1), per, h, sd_, w, .7, .05); g = mesh('gr', [(0, 0, 0)], [], m); set_mesh(g, V, F, {'tone': ph}, True); return g, V, U, R, ph
    mg = leafmat('dry', [(0, (.12, .14, .04)), (.5, (.24, .22, .08)), (1, (.42, .34, .16))], .45)
    G = [tuft(2300, -3.4, 4.2, -.6, 4.5, .24, 1, .0035, mg), tuft(5200, -14, 14, 4, 18, .34, 2, .008, mg, 7), tuft(70, -1.8, 2.8, -.4, .9, .40, 4, .0032, mg, 7)]
    rng = np.random.default_rng(9); P0, T0, N0 = [Vector(q) for q in bay_frame(20)]
    def kp(i, t, c, cw): e = 8.5 + 3.2 * math.sin(i * 1.3); hi = np.interp(i, [10, 15, 17, 19, 22, 26, 34], [0, 0, 11, 23, 36, 50, 50]) + 3 * np_fbm(cw[:, 0] * .3, cw[:, 2] * .2, 4, 3, 1.); return cw[:, 2] < hi
    V2, F2, I2, C2, T2 = ring(range(10, 36), keep=kp); th = math.pi; o2 = mesh('ruin', [(0, 0, 0)], [], travertine('tr', 1.8, .7, .8, blocks='tone', bump=.02, kind='World'))
    # bring bay 20 to stand behind the hill, facing us
    ang = math.atan2(-1, 0) - math.atan2(N0.y, N0.x); c, s_ = math.cos(ang), math.sin(ang); Rz = np.array([[c, -s_, 0], [s_, c, 0], [0, 0, 1]]); W = (V2 - np.array(P0)) @ Rz.T + np.array([12, 74, -1.]); set_mesh(o2, W, F2, {'tone': T2})
    ms = inner_mass(24, mat=pbr('im', A.ph_tex('medieval_wall_01'), 6, .08, 'World', val=.55)); ms.matrix_world = Matrix.Translation((12, 74, -1)) @ Matrix.Rotation(ang, 4, 'Z') @ Matrix.Translation(-P0)
    def upd(f):
        t = f / FPS
        for g, V, U, R, ph in G: k = .10 * np.sin(t * 1.9 + V[:, 0] * .8 + V[:, 1] * .5) + .05 * np.sin(t * 4.3 + ph * 9); W = V.copy(); W[:, 0] += k * U ** 1.6 * (V[:, 2] - R[:, 2]).clip(0) * 1.6; g.data.vertices.foreach_set('co', W.astype(np.float32).ravel()); g.data.update()
    camera([(-1.35, -2.1, hz + .42), (-.75, -1.75, hz + .62)], [(.75, 2.2, hz + .48), (.95, 2.4, hz + .62)], [27, 27], fstop=5.6, focus=(.5, 1.5, hz + .3), shake=.004)
    return dict(update=upd, spp=14)

# ------------------------------------------------------------------ 15  the kiln
def s15():
    frames(int(12 * FPS)); N = bpy.context.scene.frame_end
    world_flat((.05, .08, .16), .10); bk = A.ph_tex('medieval_red_brick'); wl = pbr('kw', bk, 2.2, .05, 'World', val=.55, dirt=.8); tr = travertine('rub', 1.2, .6, .5, jitter=True)
    cy = 4.6; n = 72; V = []; F = []                                            # a round kiln with a stoke-hole
    for k, (z, r) in enumerate(((0, 2.7), (.6, 2.62), (1.2, 2.5), (2.2, 2.35), (3.2, 2.25), (3.35, 2.45), (3.6, 2.45), (3.6, 1.9), (0, 1.9))):
        for i in range(n): a = 2 * math.pi * i / n; V.append((r * math.cos(a), cy + r * math.sin(a), z))
    for k in range(8):
        for i in range(n):
            a = 2 * math.pi * (i + .5) / n - 1.5 * math.pi; ax = abs(math.remainder(2 * math.pi * (i + .5) / n + math.pi / 2, 2 * math.pi))
            if k < 2 and ax < .24 or k == 7 and False: continue
            q = k * n + i; F.append((q, k * n + (i + 1) % n, (k + 1) * n + (i + 1) % n, (k + 1) * n + i))
    mesh('kiln', V, F, wl)
    ah = pbr('arch', bk, 1.2, .04, 'World', val=.6, dirt=.7)
    for k in range(9): a = math.pi * (k + .5) / 9; b = stone_block('vs', (.30, .55, .19), ah, 10, .02, .05, k); b.location = (.70 * math.cos(a), cy - 2.62, 1.05 + .48 * math.sin(a) + .05); b.rotation_euler = (0, -a, 0)
    for sg in (-1, 1):
        for k in range(4): q = stone_block('jamb', (.26, .60, .26), ah, 10, .02, .05, 40 + k + 5 * sg); q.location = (sg * .74, cy - 2.60, .13 + k * .27)
    fire = mesh('fire', [(-1.2, cy - 1.9, 0), (1.2, cy - 1.9, 0), (1.2, cy - 1.9, 1.9), (-1.2, cy - 1.9, 1.9)], [(0, 1, 2, 3)]); fm = bpy.data.materials.new('fire'); 
    if not fm.node_tree: fm.use_nodes = True
    nt = NT(fm.node_tree); nt.n.clear(); w = coords(nt, 'World'); tv = nt.add('ShaderNodeValue'); fl = nt.add('ShaderNodeTexNoise', {'Vector': nt.add('ShaderNodeVectorMath', {0: nt.add('ShaderNodeMapping', {'Vector': w, 'Scale': (3.2, 1, 1.5)}).outputs[0], 1: nt.add('ShaderNodeCombineXYZ', {2: nt.math('MULTIPLY', tv.outputs[0], -2.6)}).outputs[0]}, operation='ADD').outputs[0], 'Scale': 1.3, 'Detail': 5, 'Distortion': .9}).outputs[0]
    e = nt.add('ShaderNodeEmission', {'Color': nt.ramp(fl, [(.30, (.35, .02, 0)), (.45, (1, .16, .015)), (.58, (1, .42, .07)), (.72, (1, .80, .35))]), 'Strength': nt.math('MULTIPLY', nt.maprange(fl, .32, .72, .15, 7.5), nt.maprange(nt.add('ShaderNodeSeparateXYZ', {0: w}).outputs[2], .75, 1.6, 1, .12))}); nt.l.new(e.outputs[0], nt.add('ShaderNodeOutputMaterial').inputs[0]); fire.data.materials.append(fm)
    L1 = lamp('POINT', (0, cy - 2.45, .75), 420, (1, .42, .11), .28); L2 = lamp('POINT', (0, cy, 4.3), 300, (1, .36, .09), .8)
    gr = pbr('g', A.ph_tex('burned_ground_01'), 3., .05, 'World', val=.9); xs = np.linspace(-12, 12, 220); X, Y = np.meshgrid(xs, xs + 4, indexing='ij'); g = mesh('g', [(0, 0, 0)], [], gr); update_mesh(g, np.stack([X, Y, np_fbm(X, Y, 61, 5, .6) * .10 - .05], -1).reshape(-1, 3), gridfaces(220, 220))
    # what is waiting to be burned
    white = [None]
    e_, obs = append_model('marble_bust_01', '2k'); bb = [o for o in obs if o.type == 'MESH']; zmin = min((o.matrix_world @ Vector(c)).z for o in bb for c in o.bound_box); ht = max((o.matrix_world @ Vector(c)).z for o in bb for c in o.bound_box) - zmin; s_ = .74 / ht; e_.scale = (s_,) * 3
    pl = stone_block('pl', (.95, .75, .52), tr, 26, .03, .09, 3); pl.location = (-.72, .55, .20); pl.rotation_euler = (.04, .03, .3); e_.location = (-.72, .52, .45); e_.rotation_euler = (math.radians(3), math.radians(-6), math.radians(38)); L3 = lamp('POINT', (.05, -.45, .98), 30, (1, .46, .15), .16); L4 = lamp('AREA', (-2.6, -1.6, 2.4), 9, (.55, .68, 1.), 1.6, (-.7, .5, .8))
    mb = pbr('mb', A.ph_tex('marble_01'), 1.1, .01, val=1.15, sat=.3); r = np.random.default_rng(5)
    for i in range(34):
        q = stone_block(f'c{i}', (r.uniform(.25, .8), r.uniform(.2, .5), r.uniform(.15, .4)), mb if i % 3 else tr, 12, .05, .14, 60 + i); a = r.uniform(-1.9, 2.8); q.location = (a + (1.4 if a > -.1 else -1.35), r.uniform(.3, 2.4), r.uniform(.0, .32)); q.rotation_euler = tuple(r.normal(0, .5, 2)) + (r.uniform(0, 6),)
    from mathutils import Matrix as Mx                                              # what they burned: a Corinthian capital (museum scan) and broken marble
    cap = real_model('capital', A.objaverse('capital')); z_ = [v.co.z for v in cap.data.vertices]; h_ = min(z_) + .235 * (max(z_) - min(z_)); bm = bmesh.new(); bm.from_mesh(cap.data); cut_ = bmesh.ops.bisect_plane(bm, geom=bm.verts[:] + bm.edges[:] + bm.faces[:], plane_co=(0, 0, h_), plane_no=(.06, .04, 1), clear_inner=True)['geom_cut']      # without the plinth the museum gave it
    fl_ = bmesh.ops.holes_fill(bm, edges=[e for e in cut_ if isinstance(e, bmesh.types.BMEdge)], sides=0)['faces']; [setattr(q_, 'material_index', len(cap.data.materials)) for q_ in fl_]; bm.to_mesh(cap.data); bm.free(); cap.data.materials.append(mb)
    co_ = np.zeros(len(cap.data.vertices) * 3); cap.data.vertices.foreach_get('co', co_); co_ = co_.reshape(-1, 3); co_ -= (co_.max(0) + co_.min(0)) / 2; k_ = .78 / np.ptp(co_[:, 0])
    cap.data.vertices.foreach_set('co', (co_ * k_).astype(np.float32).ravel()); cap.data.update(); cap.data.shade_smooth(); cap.location = (1.00, .98, .25); cap.rotation_euler = (math.radians(68), math.radians(14), math.radians(20))
    HM = [PR.hewn(f'm{i}', i, s_, .5) for i, s_ in enumerate(((.8, .5, .42), (.7, .42, .36), (.55, .5, .4)))]; PR.weather([m for q_ in HM for m in q_[0].materials], (1., 1.02, 1.08))
    for q_, l_, e_ in ((0, (1.72, 1.02, .16), (.1, .2, .5)), (1, (2.15, .82, .12), (.3, -.1, 1.4)), (2, (1.42, .72, .10), (.5, .3, 2.2)), (1, (1.62, 1.10, .50), (.1, .35, -.3)), (2, (2.45, 1.15, .2), (.2, .5, .9))): o_ = bpy.data.objects.new('mb', HM[q_][0]); bpy.context.scene.collection.objects.link(o_); o_.location = l_; o_.rotation_euler = e_
    hd, ho = append_model('horse_head', '1k'); hm = [o for o in ho if o.type == 'MESH']; hz = [(o.matrix_world @ Vector(c)) for o in hm for c in o.bound_box]; k = .62 / (max(v.z for v in hz) - min(v.z for v in hz)); hd.scale = (k,) * 3; hd.location = (2.35, 1.9, .05); hd.rotation_euler = (.5, .9, .8)
    ar, o, J = figure('burner', 'male', flat('k', (.12, .07, .045)), 1, tunic=weave('c', (.10, .075, .05))); FC.face(ar, o, 'male', 41, (.012, .009, .007), .8, 'long', .5, FC.skin('kb', (.20, .115, .075), dust=.35)); ar.location = (1.62, 1.86, -.02); ar.rotation_euler = (0, 0, math.radians(-98)); fd = {s: fist(ar, s, .017) for s in 'LR'}; tg = {s: obj('tg' + s, None) for s in 'LR'}; [ik(ar, s, tg[s]) for s in 'LR']; pk = mesh('pole', *cyl(.017, 1.5, 12), pbr('pole', A.ph_tex('rough_wood'), .5, .003, val=.5)); pk.rotation_mode = 'QUATERNION'; L5 = lamp('POINT', (.42, 1.30, .85), 60, (1, .42, .11), .20)       # firelight that spills out of the mouth onto him
    def upd(f):
        t = f / FPS; tv.outputs[0].default_value = t; n1 = 1 + .22 * mnoise.noise((t * 5, 0, 1)) + .16 * mnoise.noise((t * 13, 4, 1)); L1.data.energy = 420 * n1; L1.location.x = .08 * mnoise.noise((t * 6, 8, 1)); L2.data.energy = 300 * (1 + .2 * mnoise.noise((t * 4, 3, 1)))
        L5.data.energy = 60 * n1; L5.location.z = .85 + .05 * mnoise.noise((t * 7, 2, 1))
        # he rakes the embers at the mouth: a long pull, a push back in
        g_ = .5 - .5 * math.cos(t * 1.7); a_ = .5 - .5 * math.cos(t * 1.7 - .5)
        ar.location.x = 1.62 + .03 * a_; ar.location.z = -.055; pose(ar, {'spine': (20 - 10 * a_, 0, 5 * a_), 'chest': (10 - 5 * a_, 0, 6 - 8 * a_), 'head': (4 + 3 * a_, 0, -4), 'thigh.L': (-26 + 6 * a_, 0, 0), 'shin.L': (22 - 4 * a_, 0, 0), 'thigh.R': (14 + 6 * a_, 0, 0), 'shin.R': (6, 0, 0)})
        for s_, a__ in (('L', .24), ('R', -.20)): sd = .11 if s_ == 'L' else -.11; stand(ar, s_, (1.635 - .99 * a__ - .139 * sd, 1.86 + .139 * a__ - .99 * sd), math.radians(-98 + (8 if s_ == 'L' else -14)), -.02, 0 if s_ == 'L' else -14)      # his weight goes to and fro over feet that stay put
        tip = Vector((.10 + .34 * g_, 1.52, .16 + .10 * (1 - g_))); hd = Vector((1.13 + .22 * a_, 1.66, .98 + .03 * a_)); d = (hd - tip).normalized(); pk.location = tip + d * .75; pk.rotation_quaternion = d.to_track_quat('Z', 'Y')
        bpy.context.view_layer.update(); sh = ar.location + Vector((0, 0, 1.38)); L0 = (hd - tip).length
        grasp(ar, 'L', tg['L'], tip + d * (L0 - .20), -d, sh - hd, fd['L']); grasp(ar, 'R', tg['R'], tip + d * (L0 + .22), -d, sh - hd, fd['R'])
    camera([(-1.05, -1.95, .92), (-.80, -1.35, .90)], [(-.12, 1.2, .92), (-.22, 1.0, .88)], [33, 38], fstop=3.2, focus=(-.72, .45, .85), shake=.004)
    return dict(update=upd, spp=14)

# ------------------------------------------------------------------ 16  a useful size
def s16():
    frames(int(7 * FPS)); N = bpy.context.scene.frame_end
    world_hdri('qwantani_late_afternoon_puresky', .5, 2.); sn = sun(17, 0, 6., (1, .74, .48), .45); sn.rotation_euler = Vector((.55, .80, -.30)).to_track_quat('-Z', 'Y').to_euler()
    rd = pbr('road', A.ph_tex('brown_mud_dry'), 2.4, .06, 'World', tint=(1.1, 1., .85), val=1.15); x = np.linspace(-6, 46, 900); y = np.linspace(-6, 14, 300); X, Y = np.meshgrid(x, y, indexing='ij'); rut = -.07 * (np.exp(-((Y - .08) / .13) ** 2) + np.exp(-((Y + 1.42) / .13) ** 2)) * (1 + .4 * np_fbm(X, Y * 0, 71, 3, .8)); Z = np_fbm(X, Y, 72, 5, .7) * .05 + rut + np.clip(Y - 2.2, 0, 3) * .28
    g = mesh('road', [(0, 0, 0)], [], rd); update_mesh(g, np.stack([X, Y, Z], -1).reshape(-1, 3), gridfaces(900, 300))
    mg = leafmat('dry', DRYG, .45); r = np.random.default_rng(3); px, py = r.uniform(-5, 45, 7000), 1.6 + np.abs(r.normal(0, 1.6, 7000)); pz = np.clip(py - 2.2, 0, 3) * .28; V, F, U, R, ph = blades(np.stack([px, py, pz], 1), 7, .30, 3, .005, .7, .05); go = mesh('gr', [(0, 0, 0)], [], mg); set_mesh(go, V, F, {'tone': ph}, True)
    px, py = r.uniform(-5, 45, 500), r.uniform(-1.1, -.4, 500); V, F, U, R, ph = blades(np.stack([px, py, 0 * px], 1), 6, .10, 5, .004, .9, .04); go = mesh('gr2', [(0, 0, 0)], [], mg); set_mesh(go, V, F, {'tone': ph}, True)
    tw = flat('trunk', (.10, .07, .05), .9)                                         # cypresses, only as passing shade
    for i in range(16): tx = -8 + i * 3.4 + r.uniform(-.5, .5); c_ = mesh('cy', *cyl(.55, 7, 14, .05), tw, True); c_.location = (tx - 2.2, -5.4, 4.2); q = mesh('ct', *cyl(.12, 1.5, 8), tw); q.location = (tx - 2.2, -5.4, .4)
    wd = pbr('wood', A.ph_tex('weathered_planks') if False else A.ph_tex('rough_wood'), .9, .02, tint=(.75, .66, .56)); par = obj('cart', None); hero = load_stone('old', stone_mat('m', age=.35)); hero.location = (.48, -.67, 1.42); hero.rotation_euler = (0, 0, .02); kids = [hero]
    for k in range(6): kids.append(PR.board('bed', (-1.5 + .03 * (k * 7 % 3), -1.215 + k * .186, .950), (1.72 - .04 * (k * 5 % 3), -1.215 + k * .186 + .176, .990 + .004 * (k % 2)), 7 + k * 3))
    for y_ in (-1.18, -.16): kids.append(PR.board('rail', (-1.7, y_ - .06, .82), (3.9, y_ + .06, .950), 8 if y_ < -1 else 14, .007))
    # the stone lies on two bearers, let into its underside
    bpy.context.view_layer.update(); mi = hero.matrix_world.inverted(); under = lambda x_: min((hero.matrix_world @ q[1]).z for q in (hero.ray_cast(mi @ Vector((x_ + a, -.67 + b, 0)), mi.to_3x3() @ Vector((0, 0, 1))) for a in np.linspace(-.05, .05, 5) for b in np.linspace(-.36, .36, 15)) if q[0])
    u0 = max(under(.0), under(.92)); hero.location.z += 1.068 - u0; hero.location.z = round(hero.location.z, 4); bpy.context.view_layer.update()
    for x_ in (.0, .92): mi = hero.matrix_world.inverted(); kids.append(PR.board('bearer', (x_ - .06, -1.17, .985), (x_ + .06, -.17, under(x_) + .008), 11, .003))
    kids.append(beam('axle', (-.38, -1.66, .72), (-.38, .32, .72), .055, wd)); W = []
    wm = PR.wheel_mat('wm', (1.0, .86, .72), 1.15)
    for y_ in (-1.42, .08): q = PR.cartwheel('wh', .72, wm, 1.1); q.data = q.data; q.location = (-.38, y_, .72); q.rotation_mode = 'XYZ'; W.append(q); kids.append(q)
    rp = flat('rope', (.38, .29, .16), .95)
    for x_ in (-.12, 1.10): kids += [ropeline('rp', [(x_, -1.20, .80), (x_, -1.262, .86)] + sorted_ + [(x_, -.078, .86), (x_, -.14, .80)], .013, rp) for sorted_ in ([p for p in (lambda q: q if q[0][1] < q[-1][1] else q[::-1])(taut(hero, x_, .013, [(-1.262, .93), (-.078, .93)]))],)]
    for k in kids: k.parent = par
    # the ox that pulls: seen as shadow and flank only
    ar, o, J = figure('carter', 'male', flat('k', (.2, .12, .08)), 1, tunic=weave('c', (.28, .2, .13))); [setattr(q, 'visible_camera', False) for q in ar.children]
    def upd(f):
        t = f / FPS; d = 1.15 * t; b = .012 * mnoise.noise((d * 3, 0, 0)) + .007 * mnoise.noise((d * 9, 2, 0)); par.location = (d, 0, b - .03); par.rotation_euler = (.012 * mnoise.noise((d * 2.2, 5, 0)), .010 * mnoise.noise((d * 2.7, 7, 0)), 0)
        for q in W: q.rotation_euler = (0, d / .72, 0)
        ar.location = (d - .55, -2.45, 0); ar.rotation_euler = (0, 0, math.radians(90)); ar.location.z = stride(ar, d, 1.22, lean=6.)
        c = bpy.context.scene.camera
    camera([(-.75, -3.95, .92), (1.15 * 7 - .25, -3.55, 1.08)], [(.12, -.9, 1.22), (1.15 * 7 + .22, -.9, 1.27)], [31, 33], ease=lambda t: t, fstop=4., focus=[(0, -1.12, 1.4), (1.15 * 7, -1.12, 1.4)], shake=.008)
    return dict(update=upd, spp=14)
