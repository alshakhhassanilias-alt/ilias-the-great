"""Act III: silence, thieves, earthquake, hill, fire, road."""
import faces as FC
from lib import *
from shots_a import update_mesh, gridfaces, np_fbm, cyl, skin_mat
from shots_b import ropeline, taut, plank, _wall_set, beam, wheel, crowd_of, put, WORK_POSES, attach
from colosseum import *
import props as PR
from people import figure, pose, curl, ik, fist, grasp, stride, legik, stand, plant, weave
import shots_const as K, plants as PL

# ------------------------------------------------------------------ growing things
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
    LV, F, *_ = PL.ivy_leaves(); wh = r.integers(0, len(LV), M); L = np.stack([q[0] for q in LV])[wh]; ca, sa = np.cos(LA - math.pi / 2), np.sin(LA - math.pi / 2); Y = L[..., 1] + .62       # real leaves; the origin is where the stalk leaves the stem
    x = L[..., 0] * ca[:, None] - Y * sa[:, None]; z = L[..., 0] * sa[:, None] + Y * ca[:, None]; tilt = r.uniform(.05, .42, M)[:, None]; roll = r.normal(0, .16, M)[:, None]; cu = r.uniform(0, 6.28, M)[:, None]; an = np.arctan2(L[..., 1] - .4, L[..., 0]); rr = np.hypot(L[..., 0], L[..., 1] - .4)
    d = np.maximum(.03 + .10 * np.clip(Y, 0, .62) + tilt * np.clip(Y - .3, 0, 2) + roll * L[..., 0] + L[..., 2] * .8 + .07 * rr ** 2 * np.sin(an * 2 + cu) + .03 * rr ** 2 * np.sin(an * 5 + cu * 3), .02)
    V = np.stack([x, -d, z], 2); wall = np.array([y(a_, b_) for a_, b_ in LP]); base = np.stack([LP[:, 0], wall - .004, LP[:, 1]], 1)
    k = 5; sv = []; sb = []; sf = []; sc = []
    for q, bb in S:
        o0 = len(sv); w = np.array([y(*c) for c in q]); m = len(q)
        for c, wy, b, u in zip(q, w, bb, np.linspace(1, .25, m)):
            for i in range(k): h = i / k * 6.283; sc.append((c[0], wy - .003, c[1])); sv.append((c[0] + .0058 * u * math.cos(h), wy - .003 + .0050 * u * math.sin(h), c[1] + .0058 * u * math.sin(h + 1.2))); sb.append(b)
        sf += [(o0 + j * k + i, o0 + j * k + (i + 1) % k, o0 + (j + 1) * k + (i + 1) % k, o0 + (j + 1) * k + i) for j in range(m - 1) for i in range(k)]
    return dict(base=base, V=V, s=s, B=LB, F=F, wh=wh, t=r.random(M), sv=np.array(sv), sc=np.array(sc), sb=np.array(sb), sf=sf, r=r.random((M, 4)))

def ivy_mesh(q, mat, grown=1.):
    """the same plant, standing still: leaves and stems as two objects"""
    M, nv = q['V'].shape[:2]; k = np.clip((grown - q['B']) / .1, 0, 1); co = (q['base'][:, None] + q['V'] * (q['s'] * k)[:, None, None]).reshape(-1, 3); F = q['F']; uv = np.stack([u[F] for _, u in PL.ivy_leaves()[0]])[q['wh']].reshape(-1, 3, 2)
    ob = PL.build('ivy', co, (F[None] + (np.arange(M) * nv)[:, None, None]).reshape(-1, 3), uv, {'tone': np.repeat(q['t'], nv)}, [mat])
    return [ob, mesh('stem', [tuple(c) for c in q['sv']], q['sf'], pbr('stem', A.ph_tex('bark_platanus'), .10, .02, 'World', val=.62, sat=.8, tint=(1., .82, .64)), True)]

def s11():
    """nobody came"""
    frames(int(13 * FPS)); N = bpy.context.scene.frame_end
    w = world_hdri('kloofendal_43d_clear_puresky', .4, 1.2); bg = w.node_tree.nodes['BG']; sn = sun(40, 0, 6., (1, .85, .66), .6)
    m, nb = _wall_set(.55); hero = load_stone('marked', stone_mat('m', age=.55))
    gm = PL.grassmat('grass', val=1.5); wm = PL.modelmat('weed', 'weed_plant_02', gain=6.); im = PL.ivymat(); fm = PL.modelmat('shrub', 'searsia_lucida', gain=6., trans=.3)
    r = np.random.default_rng(4); J = .012; roots = []; st = []
    for i in range(64):                                         # weeds take the joints first
        row = r.integers(0, 3); x = r.uniform(-2.6, 2.6); roots.append((x, -.462, -.40 + row * .812 + .005)); st.append(r.uniform(0, .6))
    wd = np.arange(64) % 4 == 1; j_ = np.random.default_rng(8); roots = np.repeat(np.array(roots), 3, 0); roots[:, 0] += j_.normal(0, .045, len(roots)); st = np.repeat(st, 3) + j_.uniform(0, .1, len(roots)); wd = np.repeat(wd, 3) & (np.arange(len(roots)) % 3 == 0) ; GR = []              # grass in most of them, broad-leaved weeds in every fourth
    for q_ in (PL.tufts('grass', PL.grass(('tall', 'mid')), roots[~wd], .92, gm, 3, lean=(.30, 0, 0)), PL.tufts('weed', PL.source('weed_plant_02', ['a_LOD0', 'b_LOD0', 'c_LOD0', 'd_LOD0']), roots[wd], 1.25, wm, 5, lean=(.80, 0, 0))):
        g_, V, U, R, ph, ix = q_; V = V.copy(); V[:, 1] = -.45 - np.abs(V[:, 1] + .45); GR.append((g_, V, U, R, ph, (st[~wd] if len(GR) == 0 else st[wd])[ix]))
    go = GR[0][0]
    bpy.context.view_layer.update(); dg = bpy.context.evaluated_depsgraph_get(); go.hide_viewport = False
    def wall(x, z):                                      # touch the real stones, joints and all
        h, loc, *_ = bpy.context.scene.ray_cast(dg, Vector((x, -.9, z)), Vector((0, 1, 0))); return min(max(loc.y, -.56), -.425) if h else -.45
    I = [ivy(5, (-1.9, -1.6), 1., 2300, wall), ivy(9, (2.2, 1.9), -1., 1400, wall)]
    io = []
    so = []
    for q in I: a_, b_ = ivy_mesh(q, im); io.append(a_); so.append(b_)
    # a shrub out of the joint beside us: a real one, its leaves taken apart so they can open and drop
    from scipy.sparse import coo_matrix; from scipy.sparse.csgraph import connected_components
    SV, ST, SU, SI, SN = PL.source('searsia_lucida', ['f_LOD0'], '1k')[0]; root = np.array([1.02, -.45, .39]); leaf = np.isin(SI, [i for i, n in enumerate(SN) if 'lea' in n]); _, lab = connected_components(coo_matrix((np.ones(len(ST) * 2), (np.r_[ST[:, 0], ST[:, 1]], np.r_[ST[:, 1], ST[:, 2]])), shape=(len(SV),) * 2), directed=False)
    RM = np.array(((Matrix.Rotation(.18, 3, 'Y') @ Matrix.Rotation(.62, 3, 'X') @ Matrix.Rotation(1.1, 3, 'Z')))); SV = SV @ RM.T * 1.45; isl = np.zeros(len(SV), bool); isl[ST[leaf].ravel()] = True
    nc = lab.max() + 1; far = np.linalg.norm(SV, axis=1); near_ = np.full(nc, 1e9); np.minimum.at(near_, lab, far); hold = np.zeros((nc, 3)); o_ = np.argsort(-far); hold[lab[o_]] = SV[o_]; hold = hold[lab]; reach = far.max(); born = near_[lab] / reach; lr = np.random.default_rng(12).random((nc, 4))[lab]      # each leaf hangs from its point nearest the root
    fo = PL.build('shrub', SV + root, ST, SU, {'tone': lr[:, 0]}, [fm])
    seas = [q.node_tree.nodes['SEASON'].outputs[0] for q in (gm, wm, im, fm)]; snw = [q.node_tree.nodes['SNOW'].outputs[0] for q in (gm, wm, im, fm)]
    def upd(f):
        t = f / FPS; T = t
        g = smooth((T - 2.3) / 5.2); aut = smooth((T - 7.2) / 1.5) ; sp = smooth((T - 11.0) / 1.5); snow = smooth((T - 8.8) / 1.0) * (1 - sp * .0)
        for go, V, U, R, ph, st in GR:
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
        fg = smooth((T - 3.2) / 4.8); la = np.clip((fg * 1.25 - born * .9 - .05) / .22, 0, 1); la = la * la * (3 - 2 * la)
        ft = 7.6 + 2.2 * (lr[:, 1] * .6 + lr[:, 2] * .4); fa = np.where(isl & (lr[:, 0] < .86), np.clip(T - ft, 0, 4), 0); P_ = np.where(isl[:, None], hold + (SV - hold) * la[:, None], SV) * (.001 + .999 * fg)
        sw = np.array([.020 * math.sin(t * 2.1), .012 * math.sin(t * 2.7), 0]); P_ = P_ + sw * np.linalg.norm(P_, axis=1, keepdims=True) ** 1.5 + np.where(isl, .006 * np.sin(t * 7 + lr[:, 3] * 40), 0)[:, None]
        P_ += np.stack([.34 * fa + .10 * np.sin(fa * 5 + lr[:, 3] * 6) * np.minimum(fa * 2, 1), -.15 * (1 - np.exp(-3 * fa)), -(.55 * fa + .45 * fa * fa)], 1); P_ = P_ + root; P_[:, 1] = np.minimum(P_[:, 1], -.458); fo.data.vertices.foreach_set('co', P_.astype(np.float32).ravel()); fo.data.update()
        for s_ in seas: s_.default_value = aut
        for s_ in snw: s_.default_value = snow
        # the sun goes round and round, faster than it should; then one long night
        cyc = (T / 2.05) % 1; day = math.sin(math.pi * min(1, cyc / .72)) if cyc < .72 else 0
        night = smooth((T - 10.3) / 1.0); az = lerp(-72, 72, min(1, cyc / .72)); el = 14 + 44 * day
        if T < 1.9: day, az, el = .55 + .1 * T, lerp(-70, -48, T / 1.9), 24 + 7 * T
        L = Vector((math.sin(math.radians(az)) * math.cos(math.radians(el)), math.cos(math.radians(az)) * math.cos(math.radians(el)), -math.sin(math.radians(el)))); sn.rotation_euler = L.to_track_quat('-Z', 'Y').to_euler()
        k_ = min(1, day * 2.2); over = 1 - .75 * snow; sn.data.energy = sn['k'] * 6. * k_ * over * (1 - night) + night * .55; sn.data.color = (1, lerp(.62, .87, day), lerp(.36, .72, day)) if night < .5 else (.55, .68, 1.)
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
    ld = pbr('lead', A.ph_tex('rust_coarse_01'), .11, .004, sat=.10, val=.95, rough=.55); LD = []          # the lead it was poured in
    for x_, sd_ in ((.80, 1), (1.21, 2)):
        q_ = np.linspace(0, 2 * np.pi, 72, endpoint=False); rg = np.linspace(0, 1, 9); r0 = .037 * (1 + .30 * np_fbm(np.cos(q_) * .9 + 7 * sd_, np.sin(q_) * .9, 160, 5, 1.3)); V, F = [(x_, -.4535, .24)], []
        for u in rg[1:]: V += [(x_ + a * u * math.cos(b) * 1.15, -.4575 + .0095 * u ** 3 + .0042 * float(np_fbm(np.array([a * u * math.cos(b) * 60 + 9 * sd_]), np.array([a * u * math.sin(b) * 60]), 161, 4, 1.)[0]), .24 + a * u * math.sin(b)) for a, b in zip(r0, q_)]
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
def _vec(me, name, v):
    a = me.attributes.get(name) or me.attributes.new(name, 'FLOAT_VECTOR', 'POINT'); a.data.foreach_set('vector', np.asarray(v, np.float32).ravel())

def quat_rot(q, v):
    w, x, y, z = [q[:, i:i + 1] for i in range(4)]; u = np.concatenate([x, y, z], 1); c = np.cross(u, v); return v + 2 * (w * c + np.cross(u, c))

def broken(v, h, o, seed):
    """a sharp piece of stone (convex, in its block's axes) with rough broken faces and sawn old ones -> triangles, points, 1 where freshly broken"""
    from scipy.spatial import ConvexHull
    H = ConvexHull(v); T = v[H.simplices]; n = np.cross(T[:, 1] - T[:, 0], T[:, 2] - T[:, 0]); f = (n * H.equations[:, :3]).sum(1) < 0; T[f] = T[f][:, ::-1]; old = (np.abs(H.equations[:, :3]).max(1) > .999) & (np.abs(np.abs(H.equations[:, 3]) - (np.abs(H.equations[:, :3]) @ h) * .985) < .02 * h.max() + .01); fr = np.where(old, 0., 1.)
    e = np.linalg.norm(T - np.roll(T, 1, 1), axis=2).max(); 
    for _ in range(int(np.clip(math.ceil(math.log2(max(e, .01) / .62)), 0, 2))): m = (T + np.roll(T, -1, 1)) / 2; T = np.concatenate([np.stack([T[:, 0], m[:, 0], m[:, 2]], 1), np.stack([m[:, 0], T[:, 1], m[:, 1]], 1), np.stack([m[:, 2], m[:, 1], T[:, 2]], 1), m]); fr = np.tile(fr, 4)
    P = T.reshape(-1, 3); w = P + o; c = v.mean(0); d = P - c; l = np.linalg.norm(d, axis=1, keepdims=True); k = np_fbm(w[:, 0] * 1. + 3 * w[:, 2], w[:, 1] - 2 * w[:, 2], 7, 4, 1.7) + .6 * np_fbm(w[:, 0] - 5 * w[:, 1], w[:, 2] * 1.3, 8, 3, 4.); s = min(.22, .16 * float(np.ptp(v, axis=0).min()) + .02); return P - d / np.maximum(l, .05) * (s * np.clip(k + .35, -.2, 1.3))[:, None], np.repeat(fr, 3)

def s13():
    import collapse as Q
    Z_ = np.load(f'{Q.OUT}/sim.npz'); X, Y = Z_['X'], Z_['Y']; G_ = np.load(f'{Q.OUT}/gravel.npz'); G, gr = G_['G'], G_['r']; w = Q.build(); O, R0, loose, sheet = w['O'], w['R'], w['loose'], w['sheet']; P0, T0, N0 = [Vector(q) for q in bay_frame(Q.MID)]
    sc = bpy.context.scene; sc.frame_start = 1; frames(int(9 * FPS)); N = sc.frame_end; sc.render.use_motion_blur = True; sc.render.motion_blur_shutter = .5; sc.cycles.transparent_max_bounces = 96; r = np.random.default_rng(17)
    world_hdri('kloofendal_overcast_puresky', .75, 1.); sn = sun(26, 0, 2.6, (1, .82, .62), 2.); sn.rotation_euler = (T0 * .75 - N0 * .55 + Vector((0, 0, -.48))).to_track_quat('-Z', 'Y').to_euler()
    tr = travertine('tr', 1.8, .7, .8, blocks='tone', bump=.02, kind='@rest'); still = travertine('trs', 1.8, .7, .8, blocks='tone', bump=.02, kind='World')
    # the wall that can move, stone by stone
    V, F, I, T = w['Vn'], w['Fn'], w['I'], w['T']; L = V - O[I]; o = mesh('fall', [(0, 0, 0)], [], tr); set_mesh(o, V, F, {'tone': T}); _vec(o.data, 'rest', V)
    rng = np.random.default_rng(9); rest = [i % 80 for i in list(range(46, Q.BAYS[0])) + list(range(Q.BAYS[-1] + 1, 88))]
    def kp(i, t, c, cw): return ~((t == 3) & (np_fbm(cw[:, 0] * .13, cw[:, 1] * .13 + cw[:, 2] * .05, 9, 3, 1.) > .25) & (abs(i - Q.MID) > 9)) & (rng.random(len(c)) > .008)
    V2, F2, I2, C2, T2 = ring(rest, keep=kp); o2 = mesh('stand', [(0, 0, 0)], [], still); set_mesh(o2, V2, F2, {'tone': T2}); inner_mass(22, mat=pbr('im', A.ph_tex('medieval_wall_01'), 6, .08, 'World', val=.35, sat=.8), back=13.2)
    # behind it the corridor and the second row of arches, its face where the falling stones met it (collapse.contacts: 5 m in). that row still stands today
    FB_ = set(Q.BAYS) | {Q.BAYS[0] - 1, Q.BAYS[-1] + 1}; q3 = np.random.default_rng(31); D3 = 5. + 1.35
    V3, F3, I3, C3, T3 = inner_ring([i % 80 for i in range(46, 88)], (0, 1), d=D3, keep=lambda i, t, cw, pt: np.where(pt == 1, i not in FB_, q3.random(len(pt)) > .012)); o3 = mesh('second', [(0, 0, 0)], [], still); set_mesh(o3, V3, F3, {'tone': T3})
    VV, VF, VI_, VC, VT = inner_ring(sorted(FB_), (0, 1), d=D3, keep=lambda i, t, cw, pt: pt == 1); o7 = mesh('vault', [(0, 0, 0)], [], tr); set_mesh(o7, VV, VF, {'tone': VT}); _vec(o7.data, 'rest', VV); VL = VV - VC[VI_]          # the vault over the part that goes, stone by stone
    # the broken pieces
    vs, own, fre, res = [], [], [], []; bt = np.zeros(len(O)); bt[I] = T; q_ = 0
    for k in range(len(O)):
        for v in w['S'][k]: p, fr = broken(v * w['Hn'][k] / w['H'][k], w['Hn'][k], w['On'][k], q_); p = p + (w['On'][k] - O[k]) @ R0[k]; vs.append((p - v.mean(0)) @ R0[k].T); res.append(O[k] + p @ R0[k].T); own.append(np.full(len(p), q_)); fre.append(np.clip(bt[k] * .6 + .45 * fr + .1, 0, 1.25)); q_ += 1
    SV, SI, SR, ST = np.concatenate(vs), np.concatenate(own), np.concatenate(res), np.concatenate(fre); o4 = mesh('shards', [(0, 0, 0)], [], tr); set_mesh(o4, SV, np.arange(len(SV)).reshape(-1, 3)[:, [0, 1, 2, 2]], {'tone': ST}); _vec(o4.data, 'rest', SR); print('shards', q_, 'points', len(SV))
    # gravel: scanned stones, small
    src = []
    for a_ in ('namaqualand_rocks_01', 'namaqualand_stones_01'):
        m_ = real_model('src' + a_, a_, res='1k'); me_ = m_.data; import bmesh as bmx; bm = bmx.new(); bm.from_mesh(me_); bmx.ops.remove_doubles(bm, verts=bm.verts, dist=1e-5); bm.verts.ensure_lookup_table(); seen = set()
        for v0 in bm.verts:
            if v0.index in seen: continue
            st = [v0]; seen.add(v0.index); grp = []
            while st:
                x_ = st.pop(); grp.append(x_.co[:])
                for e_ in x_.link_edges:
                    y_ = e_.other_vert(x_)
                    if y_.index not in seen: seen.add(y_.index); st.append(y_)
            if len(grp) > 200:
                from scipy.spatial import ConvexHull; g_ = np.array(grp); c_ = (g_.min(0) + g_.max(0)) / 2; u = r.normal(0, 1, (42, 3)); u /= np.linalg.norm(u, axis=1, keepdims=True); d_ = (g_ - c_) / np.ptp(g_, axis=0).max() * 2; pts = d_[np.unique((d_ @ u.T).argmax(0))]; H_ = ConvexHull(pts); T_ = pts[H_.simplices]; n_ = np.cross(T_[:, 1] - T_[:, 0], T_[:, 2] - T_[:, 0]); f_ = (n_ * H_.equations[:, :3]).sum(1) < 0; T_[f_] = T_[f_][:, ::-1]; src.append(T_.reshape(-1, 3))
        bm.free(); bpy.data.objects.remove(m_)
    print('gravel shapes', len(src), [len(s_) // 3 for s_ in src][:8]); pick = r.integers(0, len(src), len(gr)); GV = np.concatenate([src[k] * g for k, g in zip(pick, gr)]); GI = np.repeat(np.arange(len(gr)), [len(src[k]) for k in pick]); ax = r.normal(0, 1, (len(gr), 3)); ax /= np.linalg.norm(ax, axis=1, keepdims=True)
    o5 = mesh('gravel', [(0, 0, 0)], [], tr); set_mesh(o5, GV, np.arange(len(GV)).reshape(-1, 3)[:, [0, 1, 2, 2]], {'tone': np.clip(r.uniform(.3, 1.15, len(gr)), 0, 1.2)[GI]}); _vec(o5.data, 'rest', GV + r.uniform(-20, 20, (len(gr), 3))[GI])
    # the ground: earth, weeds and loose stones that jump when it is struck
    H = lambda x, y: .10 * np_fbm(x, y, 131, 4, .11) + .035 * np_fbm(x, y, 132, 4, .9); B3 = np.array([T0[:], N0[:], (0, 0, 1)]); at = lambda s_, y_: np.asarray(P0) + s_[:, None] * B3[0] + y_[:, None] * B3[1]
    gx, gy = np.meshgrid(np.linspace(-75, 75, 500), np.linspace(-3, 72, 420), indexing='ij'); gp = at(gx.ravel(), gy.ravel()); gp[:, 2] = np.minimum(H(gx.ravel(), gy.ravel()), .02 + .09 * np.clip(gy.ravel() / 8, 0, 1)) ; gm = pbr('gr', A.ph_tex('rocky_terrain_02'), 5, .12, 'World', sat=.45, val=1.15, tint=(1.28, 1., .72)); og = mesh('g', [(0, 0, 0)], [], gm); update_mesh(og, gp, gridfaces(500, 420)); grid('far', 1400, 1400, 2, 2, None, gm, loc=(0, 0, -.35))
    nl = 3400; ly = 3 + 62 * r.random(nl) ** .8; ls = r.uniform(-1, 1, nl) * (16 + .75 * (68 - ly)) - 8; lr = np.clip(.022 * r.pareto(2.1, nl) + .018, .018, .16); lp_ = at(ls, ly); lp_[:, 2] = np.minimum(H(ls, ly), .1); pk = r.integers(0, len(src), nl); LV = np.concatenate([(src[k] @ np.array(Euler(r.uniform(0, 6, 3)).to_matrix()).T) * g for k, g in zip(pk, lr)]); LI = np.repeat(np.arange(nl), [len(src[k]) for k in pk]); o6 = mesh('litter', [(0, 0, 0)], [], tr); set_mesh(o6, LV, np.arange(len(LV)).reshape(-1, 3)[:, [0, 1, 2, 2]], {'tone': r.uniform(-1.1, -.1, nl)[LI]}); _vec(o6.data, 'rest', LV + r.uniform(-20, 20, (nl, 3))[LI])
    sh = Q.shake(); jump = np.zeros((230, nl)); vz = np.zeros(nl); z_ = np.zeros(nl); near = np.exp(-ly / 34.)
    for f in range(230):
        hit = max(0, (sh[min(f, len(sh) - 1)] - 900) / 5000) if f < len(sh) else 0; hit += .10 if 36 < f < 52 and f % 3 == 0 else 0; go = (z_ <= 0) & (r.random(nl) < min(.8, hit * 1.6)); vz[go] = 2.0 * min(1.2, .35 + hit) * near[go] * r.uniform(.3, 1.2, go.sum()) * (.05 / lr[go]) ** .25
        for _ in range(4): vz -= 9.81 / 96; z_ = z_ + vz / 96; b_ = z_ < 0; z_[b_] = 0; vz[b_] = 0
        jump[f] = z_
    mg = PL.grassmat('dry', season=.66, val=1.15, sat=.85)
    for n_, y0_, y1_, kinds, sc_, sd_ in ((9000, 16, 66, ('far',), 2.6, 6), (1500, 47, 64.2, ('tall', 'midlo'), 1.7, 7), (2600, 44, 64.5, ('smalllo',), 1.6, 8)):
        py = r.uniform(y0_, y1_, n_); ps = r.uniform(-1, 1, n_) * (9 + .85 * (68 - py)) - 24 + .55 * (68 - py) * (.72 if y0_ < 40 else .3); ok = np_fbm(ps, py, 141, 3, .16) + .22 > r.uniform(-.30, .42, n_); rp = at(ps[ok], py[ok]); rp[:, 2] = np.minimum(H(ps[ok], py[ok]), .11) - .02; PL.tufts(f'weeds{sd_}', PL.grass(kinds), rp, sc_, mg, sd_, tilt=.18)
    tree = real_model('tree', 'island_tree_02', only=lambda q: 'LOD' not in q.name or 'LOD1' in q.name, res='1k'); th = tree.dimensions.z; print('tree', [round(x, 2) for x in tree.dimensions], len(tree.data.polygons)); tree.location = (0, 0, -80)
    for s_, y_, h_, a_ in ((-31, 7, 6.5, .4), (-38, 13, 5.2, 2.1), (33, 9, 5.6, 4.), (24, 25, 3.8, 1.2), (-24, 22, 3.4, 5.)): instancer('tr', tree, [(tuple(at(np.array([s_ * 1.]), np.array([y_ * 1.]))[0]), (0, 0, a_), h_ / th)])
    # the wall opens along its cracks before it goes
    cen = {s_: O[loose & (sheet == s_)].mean(0) for s_ in np.unique(sheet[loose])}; shd = np.array([cen.get(s_, O[k]) for k, s_ in enumerate(sheet)]); dv = O - shd; dv = dv @ B3.T; lean = r.normal(0, 1, (len(O), 3)); open_ = (np.stack([.020 * np.tanh(-(shd - np.asarray(P0)) @ B3[0] / 10) * -1, .10 + .0035 * O[:, 2], -.035 + 0 * dv[:, 2]], 1) + lean * np.array([.018, .035, .012])) @ B3 * loose[:, None]; moved = np.linalg.norm(np.nan_to_num(X[:, :, :3], nan=1e3) - X[0, :, :3], axis=2) > .02; start = np.where(moved.any(0), moved.argmax(0), 999)
    from scipy.spatial import cKDTree; go_ = np.nonzero(loose & (start < 999))[0]; _, nb_ = cKDTree(O[go_] * [1, 1, .6]).query(VC * [1, 1, .6], k=6); t7 = np.sort(start[go_][nb_], 1)[:, 2] / FPS + .08 + r.uniform(0, .35, len(VC))          # a vault stone goes when the wall that carried it has gone
    ax7 = r.normal(0, 1, (len(VC), 3)); ax7 /= np.linalg.norm(ax7, axis=1, keepdims=True); w7 = r.uniform(.4, 2.6, len(VC)); v7 = r.normal(0, .35, (len(VC), 3)) * [1, 1, 0]; f7 = r.uniform(.25, 1.5, len(VC)); tf7 = np.sqrt(2 * np.maximum(VC[:, 2] - f7, .1) / 9.81)
    def vaultp(t): u = np.clip(t - t7, 0, tf7); return VC + v7 * u[:, None] - np.array([0, 0, .5 * 9.81]) * (u ** 2)[:, None], np.concatenate([np.cos(w7 * u / 2)[:, None], ax7 * np.sin(w7 * u / 2)[:, None]], 1)
    sm = lambda v: np.clip(v, 0, 1) ** 2 * (3 - 2 * np.clip(v, 0, 1)); D0 = np.linalg.norm((O - np.asarray(P0) - np.array([0, 0, 4.])) * np.array([1, 1, .55]), axis=1)
    def between(A, t):
        """where everything is at any moment, with nothing vanishing before its time"""
        s_ = np.clip(t * FPS, 0, len(A) - 1.001); i = int(s_ + 1e-6); u = max(0., s_ - i); a, b = A[i], A[i + 1]; a = np.where(np.isfinite(a), a, b); b = np.where(np.isfinite(b), b, a); return a, b, u
    def pose_(A, t): a, b, u = between(A, t); b4 = np.where((a[:, 3:] * b[:, 3:]).sum(1, keepdims=True) < 0, -b[:, 3:], b[:, 3:]); q = a[:, 3:] * (1 - u) + b4 * u; return a[:, :3] * (1 - u) + b[:, :3] * u, q / np.linalg.norm(q, axis=1, keepdims=True)
    def blocks(t):
        p, q = pose_(X, t); g = sm((t - Q.T_HIT - .10 - D0 / 45.) / .9)[:, None] * (1 - sm((t * FPS - start) / 26.))[:, None]; tm = np.clip((t - Q.T_HIT) / .2, 0, 1) * np.exp(-max(0, t - 5) * 1.2); wob = tm * .012 * np.stack([np.sin(t * 41 + O[:, 2] * .3), np.sin(t * 53 + O[:, 2] * .22 + 1), 0 * O[:, 2]], 1) @ B3 * (O[:, 2:3] / 30); return p + open_ * g + wob * (t * FPS < start + 4)[:, None], q
    shardp = lambda t: pose_(Y, t); there = lambda A, t: np.isfinite(A[min(len(A) - 1, int(round(t * FPS))), :, 0])
    SI_, dt = SI, .25 / FPS                                               # the film is open for half a frame: where was each point a moment before and after
    def put(ob, P, Pa, Pb, gone):
        P[gone] = (0, 0, -90); v = (Pb - Pa) / (2 * dt); v[gone] = 0; v = np.nan_to_num(v); l = np.linalg.norm(v, axis=1, keepdims=True); v *= np.minimum(1, 40 / np.maximum(l, 1e-6)); ob.data.vertices.foreach_set('co', P.astype(np.float32).ravel()); _vec(ob.data, 'velocity', v); ob.data.update()
    def upd(f):
        t = (f - 1) / FPS; tr3 = []
        for t_ in (t, max(0, t - dt), t + dt): p, q = blocks(t_); tr3.append(quat_rot(q[I], L) + p[I])
        put(o, *tr3, ~there(X, t)[I]); tr3 = []
        for t_ in (t, max(0, t - dt), t + dt): p, q = shardp(t_); tr3.append(quat_rot(np.nan_to_num(q)[SI_], SV) + p[SI_])
        put(o4, *tr3, ~there(Y, t)[SI_]); tr3 = []
        for t_ in (t, max(0, t - dt), t + dt): p, q = vaultp(t_); tr3.append(quat_rot(q[VI_], VL) + p[VI_])
        put(o7, *tr3, np.zeros(len(VV), bool)); tr3 = []
        for t_ in (t, max(0, t - dt), t + dt): a_, b_, u = between(G, t_); g = a_ * (1 - u) + b_ * u; q = np.concatenate([np.cos(g[:, 3:] / 2), ax * np.sin(g[:, 3:] / 2)], 1); tr3.append(quat_rot(np.nan_to_num(q)[GI], GV) + g[GI, :3])
        put(o5, *tr3, ~there(G, t)[GI]); tr3 = []
        for t_ in (t, max(0, t - dt), t + dt): s_ = np.clip(t_ * FPS, 0, 228.9); i = int(s_); u = s_ - i; z = jump[i] * (1 - u) + jump[i + 1] * u; tr3.append(LV + lp_[LI] + np.stack([0 * z, 0 * z, z], 1)[LI])
        put(o6, *tr3, np.zeros(len(LV), bool))
    camera([P0 + N0 * 66 - T0 * 25 + Vector((0, 0, 1.75)), P0 + N0 * 68 - T0 * 25.6 + Vector((0, 0, 1.9))], [P0 + Vector((0, 0, 21)) - T0 * 1., P0 + Vector((0, 0, 17.5)) + T0 * 1.], [21, 21], shake=.006)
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
    def tuft(n, x0, x1, y0, y1, h, sd_, kinds, m):
        q = np.random.default_rng(sd_); px, py = q.uniform(x0, x1, n), q.uniform(y0, y1, n); d = np_fbm(px, py, 77, 3, .7) + .35 > q.uniform(-.3, .5, n); px, py = px[d], py[d]
        a = math.cos(-.30); b = math.sin(-.30); lx = (px - .55) * a + (py - 1.9) * b; ly = -(px - .55) * b + (py - 1.9) * a; ok = ~((np.abs(lx) < .98) & (np.abs(ly) < .44)); px, py = px[ok], py[ok]
        g, V, U, R, ph, _ = PL.tufts('gr', PL.grass(kinds), np.stack([px, py, H(px, py) - .012], 1), h, m, sd_, tilt=.16); return g, V, U, R, ph
    mg = PL.grassmat('dry', season=.62, val=1.15)                             # late summer: more straw than green
    G = [tuft(5200, -3.4, 4.2, -.6, 4.5, 1.05, 1, ('tall', 'midlo'), mg), tuft(3200, -3.4, 4.2, -.6, 4.5, 1.35, 6, ('smalllo',), mg), tuft(60, -1.8, 2.8, -.4, .9, 1.25, 4, ('tall',), mg)]; tuft(9000, -14, 14, 4, 18, 1.6, 2, ('far',), mg)      # the far ones are too small to be seen moving
    rng = np.random.default_rng(9); P0, T0, N0 = [Vector(q) for q in bay_frame(20)]
    def kp(i, t, c, cw): e = 8.5 + 3.2 * math.sin(i * 1.3); hi = np.interp(i, [10, 15, 17, 19, 22, 26, 34], [0, 0, 11, 23, 36, 50, 50]) + 3 * np_fbm(cw[:, 0] * .3, cw[:, 2] * .2, 4, 3, 1.); return cw[:, 2] < hi
    V2, F2, I2, C2, T2 = ring(range(10, 36), keep=kp); th = math.pi; o2 = mesh('ruin', [(0, 0, 0)], [], travertine('tr', 1.8, .7, .8, blocks='tone', bump=.02, kind='World'))
    # bring bay 20 to stand behind the hill, facing us
    ang = math.atan2(-1, 0) - math.atan2(N0.y, N0.x); c, s_ = math.cos(ang), math.sin(ang); Rz = np.array([[c, -s_, 0], [s_, c, 0], [0, 0, 1]]); W = (V2 - np.array(P0)) @ Rz.T + np.array([12, 74, -1.]); set_mesh(o2, W, F2, {'tone': T2})
    # where the outer ring has fallen the second row of arches stands open, as it does today; the corridor keeps its vault only where the outer ring still carries it
    q3 = np.random.default_rng(31); V3, F3, I3, C3, T3 = inner_ring(range(2, 36), (0, 1), d=6.35, keep=lambda i, t, cw, pt: np.where(pt == 1, (i > 20) | ((t == 0) & (i > 18)), (q3.random(len(pt)) > .02) & (cw[:, 2] < 20.5 + 2.2 * np_fbm(cw[:, 0] * .25, cw[:, 1] * .25, 14, 3, 1.) + 3 * (i > 19)))); o3 = mesh('second', [(0, 0, 0)], [], o2.data.materials[0]); set_mesh(o3, (V3 - np.array(P0)) @ Rz.T + np.array([12, 74, -1.]), F3, {'tone': T3})
    ms = inner_mass(18, mat=pbr('im', A.ph_tex('medieval_wall_01'), 6, .08, 'World', val=.45, sat=.7), back=13.2); ms.matrix_world = Matrix.Translation((12, 74, -1)) @ Matrix.Rotation(ang, 4, 'Z') @ Matrix.Translation(-P0)
    def upd(f):
        t = f / FPS
        for g, V, U, R, ph in G: k = .10 * np.sin(t * 1.9 + V[:, 0] * .8 + V[:, 1] * .5) + .05 * np.sin(t * 4.3 + ph * 9); W = V.copy(); W[:, 0] += k * U ** 1.6 * (V[:, 2] - R[:, 2]).clip(0) * 1.6; g.data.vertices.foreach_set('co', W.astype(np.float32).ravel()); g.data.update()
    camera([(-1.35, -2.1, hz + .42), (-.75, -1.75, hz + .62)], [(.75, 2.2, hz + .48), (.95, 2.4, hz + .62)], [27, 27], fstop=5.6, focus=(.5, 1.5, hz + .3), shake=.004)
    return dict(update=upd, spp=14)

# ------------------------------------------------------------------ 15  the kiln
def s15():
    frames(int(12 * FPS)); N = bpy.context.scene.frame_end
    world_flat((.05, .08, .16), .10); tr = travertine('rub', 1.2, .6, .5, jitter=True)
    # a lime kiln that still stands: Toorlectra, Ireland (CC0 scan, Galway County Heritage).  Its mouth had been closed with a slab; the slab comes out and the fire goes back in
    KM = Vector((0, 2.70, -.03)); ks = 1.48; kq = ks / 1.30; kl = real_model('kiln', A.objaverse('kiln')); me = kl.data; co = np.empty(len(me.vertices) * 3, np.float32); me.vertices.foreach_get('co', co); co = co.reshape(-1, 3); X_, Y_, Z_ = co.T
    slab = (X_ > 1.82) & (X_ < 2.70) & (Z_ > 5.50) & (Z_ < np.where(X_ > 2.28, 6.27, 6.40)) & (Y_ > 2.92) & (Y_ < 3.7); q_ = np.clip((X_ - 2.98) / .36, 0, 1); Y_ += 1.0 * q_ * q_ * (3 - 2 * q_) * (Y_ < 9)      # the right flank stands back, to leave him room
    co -= np.array([2.24, 3.12, 5.47], np.float32); co *= ks; co += np.array(KM, np.float32); me.vertices.foreach_set('co', co.ravel()); bm = bmesh.new(); bm.from_mesh(me); bm.verts.ensure_lookup_table(); bmesh.ops.delete(bm, geom=[bm.verts[i] for i in np.nonzero(slab)[0]], context='VERTS'); bm.to_mesh(me); bm.free(); me.update(); me.shade_smooth()
    sc = next(n_.image for m_ in me.materials if m_ and m_.node_tree for n_ in m_.node_tree.nodes if n_.type == 'TEX_IMAGE' and n_.image); km, nt, b_, _ = material('kiln'); tx = nt.add('ShaderNodeTexImage'); tx.image = sc; rk = A.ph_tex('rock_boulder_dry'); w = coords(nt, 'World', 1 / .9); w0 = coords(nt, 'World')
    c = nt.add('ShaderNodeHueSaturation', {'Saturation': .38, 'Value': 1.9, 'Color': tx.outputs[0]}).outputs[0]; c = nt.mix(1., c, (1.10, 1., .86, 1), 'MULTIPLY'); g_ = nt.add('ShaderNodeHueSaturation', {'Saturation': .2, 'Value': 1., 'Color': boximg(nt, rk['diff'], w)}).outputs[0]; c = nt.mix(.75, c, nt.mix(1., g_, (3.2, 3.2, 3.2, 1), 'MULTIPLY'), 'MULTIPLY')       # grass scorched to straw and ash; finer grain than the scan holds
    dm = nt.add('ShaderNodeVectorMath', {0: w0, 1: tuple(KM + Vector((0, 0, .85)))}, operation='DISTANCE').outputs['Value']; soot = nt.math('MULTIPLY', nt.maprange(nt.math('ADD', dm, nt.math('MULTIPLY', nt.noise(w0, 2.6, 5, .65), .8)), .85, 1.75, .62, 0., True), 1.); c = nt.mix(soot, c, (.018, .014, .011, 1))
    nt.set(b_, 'Base Color', c); nt.set(b_, 'Roughness', .88); nt.set(b_, 'Specular IOR Level', .25); nt.set(b_, 'Normal', nt.add('ShaderNodeBump', {'Height': boximg(nt, rk['disp'], w, True), 'Strength': 1., 'Distance': .012}).outputs[0]); me.materials.clear(); me.materials.append(km)
    # behind him the long flank of the same kiln, so that he stands before stone
    wl = real_model('flank', A.objaverse('kiln')); co = np.empty(len(wl.data.vertices) * 3, np.float32); wl.data.vertices.foreach_get('co', co); co = co.reshape(-1, 3); wl.data.vertices.foreach_set('co', np.stack([co[:, 1] * 1.65 - 1.75, 11.05 - co[:, 0] * 1.65, (co[:, 2] - 5.75) * 1.75], -1).astype(np.float32).ravel()); wl.data.update(); wl.data.shade_smooth(); wl.data.materials.clear(); wl.data.materials.append(km)
    # the chamber behind the mouth, its walls baked black, and the bed of embers
    th_, zz = np.linspace(-.25, math.pi + .25, 60), np.linspace(-.3, 1.38, 34); T_, ZZ = np.meshgrid(th_, zz, indexing='ij'); rr = 1.05 + .10 * np_fbm(T_ * 1.1, ZZ * 1.2, 15, 5, .6) - .28 * np.clip(ZZ - 1.1, 0, 2); ch = mesh('chamber', [(0, 0, 0)], [], pbr('ch', A.ph_tex('rock_boulder_dry'), .9, .05, 'World', val=.10, sat=.5)); update_mesh(ch, np.stack([kq * np.minimum(1.02 * rr * np.cos(T_), .88), KM.y + kq * (.42 + 1.35 * rr * np.sin(T_)), kq * ZZ], -1).reshape(-1, 3), gridfaces(60, 34))
    nt = NT(ch.data.materials[0].node_tree); w = coords(nt, 'World'); hn = nt.maprange(nt.noise(w, 3.2, 6, .65), .38, .68, .10, 1.); nt.set(nt.n[ch.data.materials[0]['_b']], 'Emission Color', nt.ramp(hn, [(0., (.10, .004, 0)), (.5, (.55, .05, .004)), (1., (1., .20, .02))])); nt.set(nt.n[ch.data.materials[0]['_b']], 'Emission Strength', nt.math('MULTIPLY', hn, 1.1)); ch.visible_diffuse = False       # stone that has burned for three days glows
    FP, FB, FX = A.fire('pile'); EP, EB, _x = A.fire('embers'); FN = []; f0 = float(np.mean(FB))
    def flame(name, path, pts, uv, gain, add=True, up=1.):
        q = mesh(name, pts, [(0, 1, 2, 3)]); l_ = q.data.uv_layers.new(name='UVMap'); [setattr(l_.data[i], 'uv', uv[i]) for i in range(4)]; m = bpy.data.materials.new(name); m.node_tree or setattr(m, 'use_nodes', True); nt = NT(m.node_tree); nt.n.clear(); t_ = nt.add('ShaderNodeTexImage', extension='CLIP'); t_.image = bpy.data.images.load(path, check_existing=False); cu = nt.add('ShaderNodeSeparateXYZ', {0: nt.add('ShaderNodeTexCoord').outputs['UV']})
        lum = nt.add('ShaderNodeRGBToBW', {0: t_.outputs[0]}).outputs[0]; s_ = nt.math('MULTIPLY', nt.math('ADD', .55, nt.math('MULTIPLY', nt.math('POWER', lum, 2.2), 7.)), gain)                          # film clips the hottest parts; they get their strength back
        e = nt.add('ShaderNodeEmission', {'Color': nt.mix(1., t_.outputs[0], (1., .56, .40, 1), 'MULTIPLY'), 'Strength': s_}); o_ = nt.add('ShaderNodeOutputMaterial'); nt.l.new((nt.add('ShaderNodeAddShader', {0: e, 1: nt.add('ShaderNodeBsdfTransparent')}) if add else e).outputs[0], o_.inputs[0]); q.data.materials.append(m); q.visible_diffuse = False; q.visible_shadow = False; return t_
    def sheet_(y, x0, x1, z0, z1): y = KM.y + kq * (y - KM.y); x0, x1, z0, z1 = (kq * q_ for q_ in (x0, x1, z0, z1)); return [(x0, y, z0), (x1, y, z0), (x1, y, z1), (x0, y, z1)]
    U = [(0, 0), (1, 0), (1, 1), (0, 1)]; Ur = [(1, 0), (0, 0), (0, 1), (1, 1)]
    FN += [(flame('fire0', FP[0], sheet_(KM.y + .98, -1.20, 1.00, -.12, 1.42), [(0, 0), (1, 0), (1, .62), (0, .62)], .34), 12, 1.75), (flame('fire1', FP[0], sheet_(KM.y + .66, -1.15, 1.00, -.10, 1.36), [(1, 0), (0, 0), (0, .78), (1, .78)], .28), 330, 1.9), (flame('fire2', FP[0], sheet_(KM.y + .34, -.95, .92, -.08, 1.02), U, .25), 560, 2.1)]
    ex, ey = np.meshgrid(np.linspace(-1.1, 1.1, 120), np.linspace(-.28, 1.2, 80), indexing='ij'); ez = .03 + .17 * np.exp(-((ey - .55) / .5) ** 2) + .07 * np_fbm(ex * 3, ey * 3, 77, 5, .65) - .10 * np.clip(-ey * 4, 0, 1); bed = mesh('bed', [(0, 0, 0)], [], None); update_mesh(bed, np.stack([kq * ex, KM.y + ey, ez], -1).reshape(-1, 3), gridfaces(120, 80))
    bmt, nt, b_, _ = material('bed'); w = coords(nt, 'World', 1 / .7); nt.set(b_, 'Base Color', nt.mix(1., boximg(nt, A.ph_tex('burned_ground_01')['diff'], w), (.5, .5, .5, 1), 'MULTIPLY')); nt.set(b_, 'Normal', nt.add('ShaderNodeBump', {'Height': boximg(nt, A.ph_tex('burned_ground_01')['disp'], w, True), 'Strength': 1., 'Distance': .03}).outputs[0]); ti = nt.add('ShaderNodeTexImage', {'Vector': coords(nt, 'World', (1 / 1.6, 1 / .9, 1.))}, extension='MIRROR'); ti.image = bpy.data.images.load(EP[0], check_existing=False); nt.set(b_, 'Emission Color', ti.outputs[0]); nt.set(b_, 'Emission Strength', 5.); bed.data.materials.append(bmt); bed.visible_diffuse = False
    L1 = lamp('POINT', (0, KM.y + .25, .70), 195, (1, .42, .11), .30); L2 = lamp('POINT', (0, KM.y - .28, .56), 230, (1, .40, .10), .22)
    def burn(t):
        """one instant of the filmed fires; what they give off is what lights the stones, the marble and the man"""
        b0 = 0.; x0 = 0.
        for t_, st, sp in FN:
            i = int(st + t * 25 * sp) % len(FP); old = t_.image; t_.image = bpy.data.images.load(FP[i], check_existing=False); bpy.data.images.remove(old); sg = -1 if st == 330 else 1; j = [(i + d) % len(FP) for d in (-2, -1, 0, 1, 2)]; b0 += float(np.mean([FB[k] for k in j])) / f0 / 3; x0 += sg * float(np.mean([FX[k] for k in j])) / 3
        i = int(t * 30) % len(EP); old = ti.image; ti.image = bpy.data.images.load(EP[i], check_existing=False); bpy.data.images.remove(old); return b0 ** 1.4, x0
    gr = pbr('g', A.ph_tex('burned_ground_01'), 3., .05, 'World', val=.9); xs = np.linspace(-12, 12, 220); X, Y = np.meshgrid(xs, xs + 4, indexing='ij'); g = mesh('g', [(0, 0, 0)], [], gr); update_mesh(g, np.stack([X, Y, np_fbm(X, Y, 61, 5, .6) * .10 - .05], -1).reshape(-1, 3), gridfaces(220, 220))
    # what is waiting to be burned
    white = [None]
    e_, obs = append_model('marble_bust_01', '2k'); bb = [o for o in obs if o.type == 'MESH']; [(setattr(q_, 'levels', 2), setattr(q_, 'render_levels', 2)) for o in bb for q_ in [o.modifiers.new('round', 'SUBSURF')]]; zmin = min((o.matrix_world @ Vector(c)).z for o in bb for c in o.bound_box); ht = max((o.matrix_world @ Vector(c)).z for o in bb for c in o.bound_box) - zmin; s_ = .74 / ht; e_.scale = (s_,) * 3
    pl = stone_block('pl', (.95, .75, .52), tr, 26, .03, .09, 3); pl.location = (-.72, .55, .20); pl.rotation_euler = (.04, .03, .3); e_.location = (-.72, .52, .45); e_.rotation_euler = (math.radians(3), math.radians(-6), math.radians(38)); L3 = lamp('POINT', (.05, -.45, .98), 30, (1, .46, .15), .16); L4 = lamp('AREA', (-2.6, -1.6, 2.4), 9, (.55, .68, 1.), 1.6, (-.7, .5, .8))
    mb = pbr('mb', A.ph_tex('marble_01'), 1.1, .01, val=1.15, sat=.3); r = np.random.default_rng(5)
    BD = [(.6, .38, .30), (.5, .42, .26), (.7, .34, .30), (.45, .35, .34), (.62, .44, .24)]; BK = [PR.hewn(f'brk{i}', i, BD[i], square=.40)[0] for i in range(5)]; BK2 = []          # scanned rocks, broken not cut; two in three are marble
    for m_ in BK: k_ = m_.copy(); k_.materials.clear(); k_.materials.append(mb); k_.polygons.foreach_set('material_index', [0] * len(k_.polygons)); BK2.append(k_)
    for i in range(34):
        dm = (r.uniform(.25, .8), r.uniform(.2, .5), r.uniform(.15, .4)); q = put(BK[i % 5], (0, 0, 0), 0); q.data = BK2[i % 5] if i % 3 else BK[i % 5]; q.scale = tuple(d_ / e_s for d_, e_s in zip(dm, BD[i % 5])); a = r.uniform(-1.9, 2.8); q.location = (a + (1.4 if a > -.1 else -1.35), r.uniform(.3, 2.4), r.uniform(.0, .32)); q.rotation_euler = tuple(r.normal(0, .5, 2)) + (r.uniform(0, 6),)
    from mathutils import Matrix as Mx                                              # what they burned: a Corinthian capital (museum scan) and broken marble
    cap = real_model('capital', A.objaverse('capital')); z_ = [v.co.z for v in cap.data.vertices]; h_ = min(z_) + .235 * (max(z_) - min(z_)); bm = bmesh.new(); bm.from_mesh(cap.data); cut_ = bmesh.ops.bisect_plane(bm, geom=bm.verts[:] + bm.edges[:] + bm.faces[:], plane_co=(0, 0, h_), plane_no=(.06, .04, 1), clear_inner=True)['geom_cut']      # without the plinth the museum gave it
    fl_ = bmesh.ops.holes_fill(bm, edges=[e for e in cut_ if isinstance(e, bmesh.types.BMEdge)], sides=0)['faces']; [setattr(q_, 'material_index', len(cap.data.materials)) for q_ in fl_]; bm.to_mesh(cap.data); bm.free(); cap.data.materials.append(mb)
    co_ = np.zeros(len(cap.data.vertices) * 3); cap.data.vertices.foreach_get('co', co_); co_ = co_.reshape(-1, 3); co_ -= (co_.max(0) + co_.min(0)) / 2; k_ = .78 / np.ptp(co_[:, 0])
    cap.data.vertices.foreach_set('co', (co_ * k_).astype(np.float32).ravel()); cap.data.update(); cap.data.shade_smooth(); cap.location = (1.00, .98, .25); cap.rotation_euler = (math.radians(68), math.radians(14), math.radians(20))
    HM = [PR.hewn(f'm{i}', i, s_, .5) for i, s_ in enumerate(((.8, .5, .42), (.7, .42, .36), (.55, .5, .4)))]; PR.weather([m for q_ in HM for m in q_[0].materials], (1., 1.02, 1.08))
    for q_, l_, e_ in ((0, (1.72, 1.02, .16), (.1, .2, .5)), (1, (2.15, .82, .12), (.3, -.1, 1.4)), (2, (1.42, .72, .10), (.5, .3, 2.2)), (1, (1.62, 1.10, .50), (.1, .35, -.3)), (2, (2.45, 1.15, .2), (.2, .5, .9))): o_ = bpy.data.objects.new('mb', HM[q_][0]); bpy.context.scene.collection.objects.link(o_); o_.location = l_; o_.rotation_euler = e_
    hd, ho = append_model('horse_head', '1k'); hm = [o for o in ho if o.type == 'MESH']; hz = [(o.matrix_world @ Vector(c)) for o in hm for c in o.bound_box]; k = .62 / (max(v.z for v in hz) - min(v.z for v in hz)); hd.scale = (k,) * 3; hd.location = (2.35, 1.9, .05); hd.rotation_euler = (.5, .9, .8)
    TN = -26; PV = Vector((1.62, 1.86, 0)); NW = Vector((1.44, 1.62, 0)); from mathutils import Matrix as Mx; TR = Mx.Rotation(math.radians(TN), 3, 'Z'); at = lambda q_: TR @ (Vector(q_) - PV) + NW          # where he stands and how far he is turned to the mouth
    ar, o, J = figure('burner', 'male', flat('k', (.12, .07, .045)), 1, tunic=weave('c', (.10, .075, .05))); FC.face(ar, o, 'male', 41, (.012, .009, .007), .8, 'long', .5, FC.skin('kb', (.20, .115, .075), dust=.35)); ar.location = (NW.x, NW.y, -.02); ar.rotation_euler = (0, 0, math.radians(-98 + TN)); fd = {s: fist(ar, s, .017) for s in 'LR'}; tg = {s: obj('tg' + s, None) for s in 'LR'}; [ik(ar, s, tg[s]) for s in 'LR']; pk = mesh('pole', *cyl(.017, 1.96, 12), pbr('pole', A.ph_tex('rough_wood'), .5, .003, val=.5)); pk.rotation_mode = 'QUATERNION'; L5 = lamp('POINT', (.50, 1.90, .85), 85, (1, .42, .11), .20)       # firelight that spills out of the mouth onto him
    def upd(f):
        t = f / FPS; n1, x1 = burn(t); L1.data.energy = 195 * n1; L1.location.x = .5 * x1; L2.data.energy = 230 * n1; L2.location.x = .35 * x1
        L5.data.energy = 85 * n1; L5.location.z = .85 + .05 * mnoise.noise((t * 7, 2, 1))
        # he rakes the embers at the mouth: a long pull, a push back in
        g_ = .5 - .5 * math.cos(t * 1.7); a_ = .5 - .5 * math.cos(t * 1.7 - .5)
        ar.location = at((1.62 + .03 * a_, 1.86, -.055)); pose(ar, {'spine': (20 - 10 * a_, 0, 5 * a_), 'chest': (10 - 5 * a_, 0, 6 - 8 * a_), 'head': (4 + 3 * a_, 0, -4), 'thigh.L': (-26 + 6 * a_, 0, 0), 'shin.L': (22 - 4 * a_, 0, 0), 'thigh.R': (14 + 6 * a_, 0, 0), 'shin.R': (6, 0, 0)})
        for s_, a__ in (('L', .24), ('R', -.20)): sd = .11 if s_ == 'L' else -.11; stand(ar, s_, tuple(at((1.635 - .99 * a__ - .139 * sd, 1.86 + .139 * a__ - .99 * sd, 0)))[:2], math.radians(-98 + TN + (8 if s_ == 'L' else -14)), -.02, 0 if s_ == 'L' else -14)      # his weight goes to and fro over feet that stay put
        tip = Vector((.14 + .36 * g_, 2.52 - .10 * g_, .16 + .10 * (1 - g_))); hd = at((1.13 + .22 * a_, 1.66, .98 + .03 * a_)); d = (hd - tip).normalized(); pk.location = tip + d * .98; pk.rotation_quaternion = d.to_track_quat('Z', 'Y')
        bpy.context.view_layer.update(); sh = ar.location + Vector((0, 0, 1.38)); L0 = (hd - tip).length
        grasp(ar, 'L', tg['L'], tip + d * (L0 - .20), -d, sh - hd, fd['L']); grasp(ar, 'R', tg['R'], tip + d * (L0 + .22), -d, sh - hd, fd['R'])
    camera([(-1.05, -1.95, .92), (-.80, -1.35, .90)], [(-.12, 1.2, .92), (-.22, 1.0, .88)], [33, 38], fstop=3.2, focus=(-.72, .45, .85), shake=.004)
    return dict(update=upd, spp=14)

# ------------------------------------------------------------------ 16  a useful size
def s16():
    frames(int(7 * FPS)); N = bpy.context.scene.frame_end
    world_hdri('qwantani_late_afternoon_puresky', .5, 2.); sn = sun(17, 0, 3.6, (1, .74, .48), .45); sn.rotation_euler = Vector((.55, .80, -.30)).to_track_quat('-Z', 'Y').to_euler()
    rd = pbr('road', A.ph_tex('brown_mud_dry'), 2.4, .06, 'World', tint=(1.1, 1., .85), val=1.15); x = np.linspace(-6, 46, 900); y = np.linspace(-6, 14, 300); X, Y = np.meshgrid(x, y, indexing='ij'); rut = -.07 * (np.exp(-((Y - .08) / .13) ** 2) + np.exp(-((Y + 1.42) / .13) ** 2)) * (1 + .4 * np_fbm(X, Y * 0, 71, 3, .8)); Z = np_fbm(X, Y, 72, 5, .7) * .05 + rut + np.clip(Y - 2.2, 0, 3) * .28
    g = mesh('road', [(0, 0, 0)], [], rd); update_mesh(g, np.stack([X, Y, Z], -1).reshape(-1, 3), gridfaces(900, 300))
    mg = PL.grassmat('dry', season=.75, val=1.15); r = np.random.default_rng(3); px, py = r.uniform(-5, 45, 7000), 1.6 + np.abs(r.normal(0, 1.6, 7000)); pz = np.clip(py - 2.2, 0, 3) * .28; PL.tufts('gr', PL.grass(('far',)), np.stack([px, py, pz - .01], 1), 1.25, mg, 3, tilt=.16)
    px, py = r.uniform(-5, 45, 500), r.uniform(-1.1, -.4, 500); PL.tufts('gr2', PL.grass(('small',)), np.stack([px, py, 0 * px - .01], 1), .75, mg, 5)
    trees = [real_model(f'fir{k_}', 'fir_sapling_medium', only=lambda q, k_=k_: q.name.endswith(f'medium_{k_}_LOD1'), res='1k') for k_ in 'abc']; bpy.context.scene.cycles.transparent_max_bounces = 96     # real evergreens beside the road, drawn in slim like cypresses: only their shade passes
    for t_ in trees: t_.location = (0, 0, -60)
    for i in range(16): tx = -8 + i * 3.4 + r.uniform(-.5, .5); instancer('cy', trees[i % 3], [((tx - 2.2, -5.4, -.1), (0, 0, r.uniform(0, 6.28)), (.30, .30, 7.6 / trees[i % 3].dimensions.z))])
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
