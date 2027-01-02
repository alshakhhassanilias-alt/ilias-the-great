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
    m, nb = _wall_set(.6); sm = stone_mat('m', age=.55, grit=.7); b_ = load_stone('marked', sm); HIT = K.HIT12; OUT = K.OUT12
    # the stone gives way blow by blow: the iron lies in a bed cut for it, round it the face breaks off piece after piece, and when it comes out the socket tears open
    from shots_a import verts_, _rocks; V0 = verts_(b_).copy(); q_ = np.stack([V0[:, 0] - .80, (V0[:, 2] - .24) * 1.15], 1); d_ = np.hypot(q_[:, 0], q_[:, 1]) + .016 * np_fbm(V0[:, 0], V0[:, 2], 171, 4, 14.); fr = V0[:, 1] < -.40; sm_ = lambda t: (lambda c: c * c * (3 - 2 * c))(np.clip(t, 0, 1)); th_ = np.degrees(np.arctan2(q_[:, 1], q_[:, 0])) + 26 * np_fbm(V0[:, 0], V0[:, 2], 173, 3, 11.)
    C0 = np.zeros(len(V0), np.float32); b_.data.attributes['cav'].data.foreach_get('value', C0); slot = .016 * sm_((.0205 + .0016 * np_fbm(V0[:, 0], V0[:, 2], 174, 3, 40.) - np.abs(V0[:, 2] - .24)) / .003) * sm_((V0[:, 0] - .790) / .004)
    spall = .013 * sm_((.105 - d_) / .012) * (.55 + .45 * sm_(d_ / .05)) + .005 * sm_((.150 - d_) / .006) * (np_fbm(V0[:, 0], V0[:, 2], 172, 3, 9.) > .05); near = lambda c, w: sm_((w - np.abs((th_ - c + 180) % 360 - 180)) / 5.)
    SEC = [np.zeros(len(V0)), near(-50, 38)]; SEC.append(np.maximum(SEC[1], near(-118, 40))); SEC.append(np.maximum(SEC[2], near(40, 48))); SEC.append(np.maximum(SEC[3], near(178, 46) * .9)); SEC.append(np.ones(len(V0))); stage = [-1]
    def torn(k):
        if stage[0] == k: return
        stage[0] = k; dep = np.maximum(slot, spall * SEC[k] * (.8 + .05 * k)); dep = np.maximum(dep, .105 * sm_((.056 - d_) / .016) + .013 * sm_((.105 - d_) / .012)) if k == 5 else dep; dep = np.where(fr, dep, 0); V = V0.copy(); V[:, 1] += dep.astype(V.dtype); b_.data.vertices.foreach_set('co', V.ravel()); b_.data.attributes['cav'].data.foreach_set('value', C0 - np.clip(dep, 0, .05).astype(np.float32) * .6); b_.data.update(); b_.data.shade_smooth()
    o_ = bpy.data.objects.get('n0_1_f')                       # the neighbour has the same bed cut for the other end of the iron
    if o_:
        bpy.context.view_layer.update(); o_.data = o_.data.copy(); M_ = np.array(o_.matrix_world); V = np.hstack([verts_(o_), np.ones((len(o_.data.vertices), 1))]) @ M_.T; j_ = np_fbm(V[:, 0], V[:, 2], 176, 4, 30.); h_ = np.hypot(V[:, 0] - 1.21, (V[:, 2] - .24) * 1.1) + .008 * j_
        d_2 = np.maximum(.016 * sm_((.0215 + .002 * j_ - np.abs(V[:, 2] - .24)) / .003) * sm_((1.225 - V[:, 0]) / .004), .010 * sm_((.056 - h_) / .008)); k_ = (d_2 > 0) & (V[:, 1] < -.42); fl_ = sm_((.10 - np.hypot(np.maximum(V[:, 0] - 1.21, 0), V[:, 2] - .24)) / .05) * (V[:, 1] < -.435) * (V[:, 1] > -.47); V[:, 1] += (-.4500 + .0012 * j_ - V[:, 1]) * fl_; V[k_, 1] = np.maximum(V[k_, 1], -.4500 + d_2[k_])
        o_.data.vertices.foreach_set('co', (V @ np.linalg.inv(M_).T)[:, :3].astype(np.float32).ravel()); o_.data.update()
    iron = pbr('iron', A.ph_tex('rust_coarse_01'), .16, .006, sat=.50, val=.62, tint=(1., .86, .74), var=0.); 
    def cramp(W=.205):                                       # forged iron, from one stone into the next, both ends turned down and set in lead
        pth = [(-W, .085), (-W, .03), (-W + .004, .012), (-W + .014, .003)] + [(x, 0.) for x in np.linspace(-W + .03, W - .03, 60)] + [(W - .014, .003), (W - .004, .012), (W, .03), (W, .085)]; P = np.array(pth); T_ = np.gradient(P, axis=0); T_ /= np.linalg.norm(T_, axis=1)[:, None]; n = 40; a = np.arange(n) * 2 * math.pi / n; V = []
        for i, (p, tn) in enumerate(zip(P, T_)):
            nm = np.array([-tn[1], tn[0]]); s_ = np.array([i * .13]); hw = .0165 + .0022 * float(np_fbm(s_, s_ * 0, 51, 3, 1.)[0]); hd = .0085 + .0016 * float(np_fbm(s_, s_ * 0 + 4, 52, 3, 1.)[0]); se = lambda v: np.sign(v) * np.abs(v) ** .42
            w_ = hw * se(np.sin(a)); d_n = hd * se(np.cos(a)); no = .0011 * np_fbm(a * 1.6 + 3, a * 0 + i * .35, 53, 4, 1.); w_ = w_ + no * np.sin(a); d_n = d_n + no * np.cos(a); V += [(p[0] + nm[0] * d, p[1] + nm[1] * d, w) for w, d in zip(w_, d_n)]
        m = len(P); k_ = int(np.argmin(np.abs(P[:, 0] - .150) + (np.arange(m) < 20))); V = np.array(V); rows = lambda a, b: [(j * n + i, j * n + (i + 1) % n, (j + 1) * n + (i + 1) % n, (j + 1) * n + i) for j in range(b - a - 1) for i in range(n)]
        brk = .004 * np_fbm(np.cos(a) * 2, np.sin(a) * 2, 54, 4, 1.); V[k_ * n:(k_ + 1) * n, 0] += brk          # where it snaps: a rough break, not a cut
        return mesh('cramp', V[:(k_ + 1) * n].tolist(), rows(0, k_ + 1) + [tuple(range(k_ * n + n - 1, k_ * n - 1, -1))], iron, True), mesh('stub', V[k_ * n:].tolist(), rows(0, m - k_) + [tuple(range(n))], iron, True)
    cr, stub = cramp(); Y0 = -.4490; cr.location = stub.location = (1.005, Y0, .24)
    ld = pbr('lead', A.ph_tex('rust_coarse_01'), .11, .004, sat=.10, val=.95, rough=.55); LD = []          # the lead it was poured in
    for x_, sd_ in ((.80, 1), (1.21, 2)):
        q_ = np.linspace(0, 2 * np.pi, 72, endpoint=False); rg = np.linspace(0, 1, 9); r0 = .037 * (1 + .30 * np_fbm(np.cos(q_) * .9 + 7 * sd_, np.sin(q_) * .9, 160, 5, 1.3)); V, F = [(x_, -.4535, .24)], []
        for u in rg[1:]: V += [(x_ + a * u * math.cos(b) * 1.15, -.4575 + .0095 * u ** 3 + .0042 * float(np_fbm(np.array([a * u * math.cos(b) * 60 + 9 * sd_]), np.array([a * u * math.sin(b) * 60]), 161, 4, 1.)[0]), .24 + a * u * math.sin(b)) for a, b in zip(r0, q_)]
        F = [(0, 1 + (i + 1) % 72, 1 + i) for i in range(72)] + [(1 + j * 72 + i, 1 + j * 72 + (i + 1) % 72, 1 + (j + 1) * 72 + (i + 1) % 72, 1 + (j + 1) * 72 + i) for j in range(7) for i in range(72)]; LD.append(mesh('leadset', V, F, ld, True))
    lt = lamp('POINT', (-.6, -1.7, .1), 120, (1, .50, .18), .045); lt2 = lamp('POINT', (2.55, -2.45, .35), 60, (1, .52, .20), .05)          # the torch on his side, the lantern on the other man's
    ps = []
    for i in range(2):          # one holds the bar, one swings the sledge
        ar, o, J = figure(f'thief{i}', 'male', flat(f'k{i}', (.2, .12, .08)), 1, tunic=weave(f'c{i}', ((.20, .15, .10), (.15, .12, .09))[i], folds=.85)); FC.face(ar, o, 'male', 31 + i, ((.015, .010, .007), (.05, .03, .016))[i % 2], (.7, .35)[i % 2], 'long', .5, FC.skin(f'ks{i}', ((.30, .17, .11), (.38, .23, .15))[i % 2], dust=.4)); ps.append(ar)
    bar = real_model('bar', 'crowbar_01', Matrix.Translation((0, 0, -.625)) @ Matrix.Scale(2.27, 4) @ Matrix.Translation((.0, .0, .296))); pk = real_model('sledge', 'sledgehammer_01', Matrix.Translation((0, 0, .33)) @ Matrix.Scale(.80, 4)); pk.rotation_mode = 'QUATERNION'
    # the scanned tools are of our time: the hook is cut off the bar and the rest drawn out straight, the paint on the handle gives way to ash wood
    me = bar.data; co = np.empty(len(me.vertices) * 3, np.float32); me.vertices.foreach_get('co', co); co = co.reshape(-1, 3); z0, z1 = co[:, 2].min(), co[:, 2].max(); bm = bmesh.new(); bm.from_mesh(me); cu = bmesh.ops.bisect_plane(bm, geom=bm.verts[:] + bm.edges[:] + bm.faces[:], plane_co=(0, 0, z0 + .74 * (z1 - z0)), plane_no=(0, 0, 1), clear_outer=True)['geom_cut']; bmesh.ops.holes_fill(bm, edges=[q for q in cu if isinstance(q, bmesh.types.BMEdge)], sides=0); bm.to_mesh(me); bm.free()
    co = np.empty(len(me.vertices) * 3, np.float32); me.vertices.foreach_get('co', co); co = co.reshape(-1, 3); u_ = (co[:, 2] - co[:, 2].min()) / np.ptp(co[:, 2]); bi = np.clip((u_ * 40).astype(int), 0, 39); cx = np.array([[co[bi == k, c].min() / 2 + co[bi == k, c].max() / 2 if (bi == k).any() else np.nan for k in range(40)] for c in (0, 1)]); xs = (np.arange(40) + .5) / 40
    for c in (0, 1): g_ = np.isfinite(cx[c]); co[:, c] -= np.interp(u_, xs[g_], cx[c][g_])
    co[:, 2] = -.625 + 1.255 * u_; me.vertices.foreach_set('co', co.ravel()); me.update(); print('bar', np.ptp(co, axis=0).round(3))
    bi_ = pbr('bar_iron', A.ph_tex('rust_coarse_01'), .24, .003, sat=.30, val=.36, tint=(1., .95, .90), rough=.46, var=.1); next(n_ for n_ in bi_.node_tree.nodes if n_.type == 'BSDF_PRINCIPLED').inputs['Metallic'].default_value = .55; me.materials.clear(); me.materials.append(bi_); me.polygons.foreach_set('material_index', np.zeros(len(me.polygons), np.int32))      # hand-forged, black from the fire, bright where it was held
    for q_ in pk.data.materials:
        nt = NT(q_.node_tree); bs = next(n_ for n_ in q_.node_tree.nodes if n_.type == 'BSDF_PRINCIPLED'); c_ = bs.inputs['Base Color'].links[0].from_socket; sp = nt.add('ShaderNodeSeparateColor', {0: c_}); yl = nt.maprange(nt.math('SUBTRACT', sp.outputs[0], sp.outputs[2]), .06, .16, 0., 1., True); hw_ = nt.maprange(nt.add('ShaderNodeSeparateXYZ', {0: coords(nt, 'Object')}).outputs[2], .20, .24, 1., 0., True)
        nt.set(bs, 'Base Color', nt.mix(nt.math('MAXIMUM', yl, hw_), c_, nt.mix(1., boximg(nt, A.ph_tex('rough_wood')['diff'], coords(nt, 'Object', 1 / .5)), (.62, .50, .38, 1), 'MULTIPLY'))); nt.set(bs, 'Metallic', 0.)
    FD = [{q: fist(a_, q, r_) for q in 'LR'} for a_, r_ in zip(ps, (.013, .015))]
    # both men are recordings of real people: one wrenching a nail out with a bar, one swinging an axe from over his shoulder (act.py).  The sledge comes down on the end of the bar; each blow prises the iron out a little
    import act as AC; U = lambda v: np.asarray(v, float) / np.linalg.norm(v); zz = np.array([0, 0, 1.]); D0 = U((.74, -.60, -.27)); T0 = np.array([.872, Y0 + .0145, .212]); GA, GB = .40, .76; TA = AC.Take('pull', 321); ma = (TA.P[60:240, AC.KEEP.index('lhand')] + TA.P[60:240, AC.KEEP.index('rhand')]).mean(0) / 2; oa = T0 + D0 * (GA + GB) / 2 - ma; TA.P += oa
    FW = U((-.95, -.30, 0)); TC = AC.Take('chop', math.degrees(math.atan2(FW[0], -FW[1]))); HL = .62; ON = 1.19; warp = lambda t: t if t < 5.05 else 5.05 + .30 * (1 - math.exp(-(t - 5.05) / .30)); hm = lambda T, t: (T.at(t, 'lhand') + T.at(t, 'rhand')) / 2; oc = T0 + D0 * ON + zz * .10 - np.mean([hm(TC, h) for h in HIT], 0) - U(FW - .22 * zz) * HL; TC.P += oc; fz = ps[0].data.bones['foot.L'].head_local.z; gA, gC = AC._sole(TA) - fz, AC._sole(TC) - fz; LZ = lambda t: TA.at(t, 'lhand')[2]; z0_, z1_ = LZ(3.), LZ(4.85)
    # the angle of his forearms in the plane of the swing; where they go round by his side it says nothing for a moment, and there the sledge keeps its own pace
    fa_ = sum(TC.P[:, AC.KEEP.index(c + 'hand')] - TC.P[:, AC.KEEP.index(c + 'radius')] for c in 'lr'); fa_ /= np.linalg.norm(fa_, axis=1)[:, None]; sd = np.cross(FW, zz); th_f = np.unwrap(np.arctan2(fa_[:, 2], fa_ @ FW)); sb_ = fa_ @ sd; kb = np.clip(AC.smooth_(np.clip((np.abs(sb_) - .3) / .3, 0, 1), 5) * 1.6, 0, 1); th_f = th_f * (1 - kb) + AC.smooth_(th_f, 9) * kb; th_f = AC.smooth_(th_f, 1.5); at_ = lambda A_, t: float(np.interp(t * AC.HZ, np.arange(len(A_)), A_))
    def swing(t, on):
        """where the sledge is: in his hands, cocked as far back as they are high, and on the bar (on) when it strikes"""
        tt = warp(t); h = hm(TC, tt); th = at_(th_f, tt); c = math.radians(42 + 44 * smooth((h[2] - oc[2] - .95) / .40)); th += c; q = smooth((t - 5.12) / .75); th = th * (1 - q) + math.radians(-66) * q; ax = U(FW * math.cos(th) + zz * math.sin(th) + sd * (.4 * at_(sb_, tt) - .42 * smooth((t - 5.05) / .45))); head = h + ax * HL; w = 0.
        for k_ in HIT: q = t - k_; w = max(w, smooth((q + .085) / .085) if q < 0 else 1 - smooth((q - .12) / .26))
        head = head * (1 - w) + on * w; d_ = head - h; return h, U(d_), head
    # what flies: pieces of scanned stone
    rg = np.random.default_rng(12); RK = [mesh('chip', V.tolist(), F.tolist(), sm) for V, F in _rocks()]; [setattr(q, 'location', (0, 0, -40)) for q in RK]; CH = []
    for k, h in enumerate(HIT + [OUT]):
        for _ in range((10, 15, 22, 46)[k]):
            o_ = bpy.data.objects.new('chip', RK[int(rg.integers(len(RK)))].data); bpy.context.scene.collection.objects.link(o_); r_ = (.0022 + .0075 * rg.random() ** 2.5) * (1.5 if k == 3 else 1); o_.scale = (r_, r_ * .7, r_ * .9); c_ = math.radians((-50, -118, 40, rg.uniform(0, 360))[k] + rg.normal(0, 18)); e_ = rg.uniform(.03, .09); CH.append((o_, h + rg.uniform(0, .02), np.array([.80 + e_ * math.cos(c_), -.462, .24 + e_ * math.sin(c_)]), np.array([rg.normal(.05, .45) + .5 * math.cos(c_), -rg.uniform(.3, 1.7), rg.normal(.25, .55) + .4 * math.sin(c_)]), rg.normal(0, 14, 3)))
    vs_ = lambda o_: np.array([v.co[:] for v in o_.data.vertices]); CV, LV = vs_(cr), vs_(LD[0]) + np.array([0, .007, 0]); CV0 = CV + np.array([1.005, Y0, .24]); HX = 1.150; LIFT = [0, .010, .022, .036]
    def bent(V, dl, dz): u = np.clip((HX - V[:, 0]) / (HX - .80), 0, 1.2); W = V.copy(); W[:, 1] -= .9 * dl * u ** 1.6; W[:, 2] += dz * u ** 1.6; W[:, 0] += dl * dl * .9 * u; return W
    def upd(f):
        t = (f - 1) / FPS; fl = 1 + .22 * mnoise.noise((t * 7, 1, 0)) + .12 * mnoise.noise((t * 17, 3, 0)); lt.data.energy = 165 * fl; lt2.data.energy = 66 * (1 + .18 * mnoise.noise((t * 6, 21, 0)) + .10 * mnoise.noise((t * 15, 23, 0))); lt.location = (-.75 + .10 * math.sin(t * .7) + .02 * mnoise.noise((t * 9, 0, 0)), -1.75, .34 + .05 * math.sin(t * .9) + .03 * mnoise.noise((t * 8, 5, 0)))
        kh = sum(t >= h for h in HIT); hit = t - HIT[kh - 1] if kh else 9
        ring = math.exp(-hit * 13) * math.cos(hit * 75); e_ = smooth(min(1, hit / .05)); wr = float(np.clip((LZ(t) - z1_) / (LZ(OUT) - z1_), 0, 1)) if HIT[-1] < t < OUT else float(t >= OUT); pry = wr ** 1.3; free = max(0., t - OUT)
        torn(5 if t >= OUT else kh); lf = (LIFT[kh - 1] + (LIFT[kh] - LIFT[kh - 1]) * e_ if kh else 0.) + .004 * ring * (kh > 0); dl, dz = lf + .125 * pry, .5 * lf - .050 * pry
        # the bar: its point is jammed behind the iron; a blow on its end knocks it down a little and lifts the point, then he wrenches it up and it comes away in his hands
        dn = (kh - 1 + e_) * .016 if kh else 0.; el = math.asin(D0[2]) - dn - .020 * ring * (kh > 0) + .35 * (LZ(min(t, 4.85)) - z0_) + (LZ(min(t, OUT)) - z1_) / GB * (t > 4.85); az = math.atan2(D0[1], D0[0]); d = np.array([math.cos(az) * math.cos(el), math.sin(az) * math.cos(el), math.sin(el)]); u_ = (HX - .865) / (HX - .80); tip = np.array([.872, Y0 + .0145 - .9 * dl * u_ ** 1.6, .212 + dz * u_ ** 1.6])
        if free: w_ = smooth(free / .30); L_, R_ = TA.at(t, 'lhand'), TA.at(t, 'rhand'); d1 = U(L_ - R_); m_ = tip + d * (GA + GB) / 2; m1 = hm(TA, t) + (m_ - hm(TA, t)) * math.exp(-free * 3); d = U(d * (1 - w_) + d1 * w_); tip = m_ * (1 - w_) + m1 * w_ - d * (GA + GB) / 2
        d, tip = Vector(d), Vector(tip); bar.location = tip + d * .625; bar.rotation_euler = d.to_track_quat('Z', 'Y').to_euler()
        # the iron: bent a little further each time, its root of lead with it; at last it snaps and falls
        a1 = np.array([1.005, Y0, .24]); 
        for o_, V_, off in ((cr, CV0, a1), (LD[0], LV, a1)):
            W = bent(V_, dl, dz)
            if free: ce = np.array([.97, Y0 - .08, .24]); R_ = np.array(Euler((free * 5.5, free * 7.5, free * -3.)).to_matrix()); W = (W - ce) @ R_.T + ce + np.array([-.16, -.62, .55]) * free + np.array([0, 0, -4.9]) * free * free
            o_.data.vertices.foreach_set('co', (W - (off if o_ is cr else 0)).astype(np.float32).ravel()); o_.data.update(); o_.hide_render = free > 1.1
        for o_, t0, p0, v0, w0 in CH: q = t - t0; o_.hide_render = not 0 <= q < .9; qq = max(0, q); o_.location = p0 + v0 * (1 - math.exp(-1.2 * qq)) / 1.2 + np.array([0, 0, -4.9]) * qq * qq; o_.rotation_euler = tuple(w0 * qq)
        # the men; the sledge lies in the hands of the second
        ho = Vector((.80, -.46, .24)); AC.play(ps[0], TA, t, gA, look=ho, lw=.35 + .35 * smooth((t - OUT - .15) / .5) * (1 - smooth((t - OUT - 1.5) / .8))); AC.hold(ps[0], 'R', TA, t, tip + d * GA, -d, FD[0]['R']); AC.hold(ps[0], 'L', TA, t, tip + d * GB, -d, FD[0]['L'])
        on = np.array(tip + d * ON) + zz * (.022 + .085); h, ax, head = swing(t, on); pk.location = Vector(head - ax * .47); hv = Vector(ax); sax = hv.cross(Vector(sd)).normalized();      # the head keeps its face to the swing
        yv = hv.cross(sax); pk.rotation_quaternion = Matrix((sax, yv, hv)).transposed().to_quaternion()
        tt = warp(t); AC.play(ps[1], TC, tt, gC, look=tip + d * ON, lw=.75); AC.hold(ps[1], 'R', TC, tt, Vector(h + ax * .045), hv, FD[1]['R']); AC.hold(ps[1], 'L', TC, tt, Vector(h - ax * .095), hv, FD[1]['L'])
    camera([(-.55, -3.05, .55), (-.10, -2.78, .52), (.24, -2.40, .42)], [(1.62, -.75, .40), (1.50, -.74, .40), (.66, -.60, .36)], [34, 35, 34], fstop=8., focus=(1.0, -.62, .25), shake=.006, ease=lambda t: t)
    ob_ = bpy.data.objects['thief0']; gi = {g.index for g in ob_.vertex_groups if g.name[:5] in ('thigh', 'shin.')}; vg = ob_.vertex_groups.new(name='under')      # bent, his knee came through the tunic: the legs inside the cloth are not drawn
    vg.add([v.index for v in ob_.data.vertices if .36 < v.co.z < .80 and sum(g.weight for g in v.groups if g.group in gi) > .5], 1., 'REPLACE'); mk = ob_.modifiers.new('under', 'MASK'); mk.vertex_group = 'under'; mk.invert_vertex_group = True
    return dict(update=upd, spp=14, region=lambda: [ps[0].matrix_world @ ps[0].pose.bones['shin' + s_].head + Vector(q) for s_ in ('.L', '.R') for q in [(a_, b_, c_) for a_ in (-.13, .13) for b_ in (-.13, .13) for c_ in (-.13, .13)]])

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
    x = np.linspace(-34, 34, 420); y = np.linspace(-6, 62, 420); X, Y = np.meshgrid(x, y, indexing='ij'); Z = H(X, Y); gm = pbr('turf', A.ph_tex('sparse_grass'), 3.2, .05, 'World', val=.75, sat=.35, tint=(.92, 1., .62)); o = mesh('hill', [(0, 0, 0)], [], gm); update_mesh(o, np.stack([X, Y, Z], -1).reshape(-1, 3), gridfaces(420, 420)); grid('far', 1600, 1600, 1, 1, None, __import__('land').groundmat('fields', (.30, .25, .13), (.085, .085, .04), 60., .42), loc=(0, 300, -.4))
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
    tuft(15000, 5, 34, 2, 30, 1.7, 12, ('far',), mg); tuft(9000, 20, 34, 24, 61, 2.2, 13, ('far',), mg)
    # the open country to the south-east: umbrella pines in clumps, and the Alban hills (arcs about the camera, by compass angle from straight ahead)
    from shots_e import _pines
    PS = _pines(); q = np.random.default_rng(14); polar = lambda a, R: (-1.3 + R * math.sin(math.radians(a)), -2. + R * math.cos(math.radians(a)))
    for a, R, n, w in ((41.5, 330, 5, 9), (46, 420, 9, 16), (50, 300, 3, 5), (52.5, 520, 12, 26), (56, 350, 6, 9), (61, 430, 10, 18), (66, 320, 5, 8), (48, 610, 14, 60), (60, 620, 14, 60)):
        for _ in range(n):
            px, py = polar(a + math.degrees(q.normal(0, w) / R), R + q.normal(0, 1.6 * w)); k = q.uniform(.72, 1.05); a0 = q.uniform(0, 6.28)
            for j in range(3):                                              # three crowns through one another: a stone pine lets no sky through
                e = PS[(int(R) + j) % 3]; E_ = obj('pn', None); E_.location = (px, py, -.5); E_.scale = (k * 1.05, k * 1.05, k * (.82, .86, .78)[j]); E_.rotation_euler = (0, 0, a0 + 2.1 * j)
                for c_ in e.children: o_ = bpy.data.objects.new('p', c_.data); bpy.context.scene.collection.objects.link(o_); o_.matrix_local = c_.matrix_local.copy(); o_.parent = E_
    for e in PS: e.location = (0, 0, -300)
    import land as LD
    LD.hills([(620, 13, 5, 60, 20, (.30, .25, .13), (.055, .065, .03)), (1500, 95, 6, 47, 12, (.24, .21, .12), (.05, .06, .035)), (3200, 330, 8, 57, 15, (.20, .18, .12), (.045, .055, .04))], (-1.3, -2.), 15, 85)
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
    import kiln as KL; frames(int(12 * FPS)); N = bpy.context.scene.frame_end
    world_flat((.05, .08, .16), .10); tr = travertine('rub', 1.2, .6, .5, jitter=True)
    # a lime kiln that still stands: Toorlectra, Ireland (CC0 scan, Galway County Heritage).  Its mouth had been closed with a slab; the slab comes out and the fire goes back in
    KM = Vector((0, 2.70, -.03)); kq = KL.KQ; kl = KL.shell(); me = kl.data
    sc = next(n_.image for m_ in me.materials if m_ and m_.node_tree for n_ in m_.node_tree.nodes if n_.type == 'TEX_IMAGE' and n_.image); km, nt, b_, _ = material('kiln'); tx = nt.add('ShaderNodeTexImage'); tx.image = sc; rk = A.ph_tex('rock_boulder_dry'); w = coords(nt, 'World', 1 / .9); w0 = coords(nt, 'World')
    c = nt.add('ShaderNodeHueSaturation', {'Saturation': .38, 'Value': 1.9, 'Color': tx.outputs[0]}).outputs[0]; c = nt.mix(1., c, (1.10, 1., .86, 1), 'MULTIPLY'); w2 = coords(nt, 'World', 1 / .38, loc=(.3, .1, .7)); g_ = nt.add('ShaderNodeHueSaturation', {'Saturation': .2, 'Value': 1., 'Color': boximg(nt, rk['diff'], w)}).outputs[0]; g2 = nt.add('ShaderNodeHueSaturation', {'Saturation': .15, 'Value': 1., 'Color': boximg(nt, rk['diff'], w2)}).outputs[0]; c = nt.mix(.95, c, nt.mix(1., g_, (3.2, 3.2, 3.2, 1), 'MULTIPLY'), 'MULTIPLY'); c = nt.mix(.7, c, nt.mix(1., g2, (3.1, 3.1, 3.1, 1), 'MULTIPLY'), 'MULTIPLY')       # grass scorched to straw and ash; finer grain than the scan holds
    dm = nt.add('ShaderNodeVectorMath', {0: w0, 1: tuple(KM + Vector((0, 0, .85)))}, operation='DISTANCE').outputs['Value']; soot = nt.math('MULTIPLY', nt.maprange(nt.math('ADD', dm, nt.math('MULTIPLY', nt.noise(w0, 2.6, 5, .65), .8)), .85, 1.75, .62, 0., True), 1.); c = nt.mix(soot, c, (.018, .014, .011, 1))
    nt.set(b_, 'Base Color', c); nt.set(b_, 'Roughness', .88); nt.set(b_, 'Specular IOR Level', .25); nt.set(b_, 'Normal', nt.add('ShaderNodeBump', {'Height': boximg(nt, rk['disp'], w2, True), 'Strength': 1., 'Distance': .014, 'Normal': nt.add('ShaderNodeBump', {'Height': boximg(nt, rk['disp'], w, True), 'Strength': 1., 'Distance': .04}).outputs[0]}).outputs[0]); me.materials.clear(); me.materials.append(km)
    # behind him the long flank of the same kiln, so that he stands before stone
    wl = real_model('flank', A.objaverse('kiln')); co = np.empty(len(wl.data.vertices) * 3, np.float32); wl.data.vertices.foreach_get('co', co); co = co.reshape(-1, 3); wl.data.vertices.foreach_set('co', np.stack([co[:, 1] * 1.65 - 1.75, 11.05 - co[:, 0] * 1.65, (co[:, 2] - 5.75) * 1.75], -1).astype(np.float32).ravel()); wl.data.update(); wl.data.shade_smooth(); wl.data.materials.clear(); wl.data.materials.append(km)
    # the chamber behind the mouth, its walls baked black, and the bed of embers
    th_, zz = np.linspace(-.25, math.pi + .25, 320), np.linspace(-.3, 1.38, 170); T_, ZZ = np.meshgrid(th_, zz, indexing='ij'); rr = 1.05 + .10 * np_fbm(T_ * 1.1, ZZ * 1.2, 15, 5, .6) + .07 * np_fbm(T_ * 5., ZZ * 6., 16, 4, .55) - .28 * np.clip(ZZ - 1.1, 0, 2); ch = mesh('chamber', [(0, 0, 0)], [], pbr('ch', A.ph_tex('rock_boulder_dry'), .55, .09, 'World', val=.030, sat=.35)); update_mesh(ch, np.stack([kq * np.minimum(1.02 * rr * np.cos(T_), .88), KM.y + kq * (.42 + 1.35 * rr * np.sin(T_)), kq * ZZ], -1).reshape(-1, 3), gridfaces(320, 170))
    nt = NT(ch.data.materials[0].node_tree); w = coords(nt, 'World'); hn = nt.maprange(nt.noise(w, 3.2, 6, .65), .38, .68, .10, 1.); nt.set(nt.n[ch.data.materials[0]['_b']], 'Emission Color', nt.ramp(hn, [(0., (.10, .004, 0)), (.5, (.55, .05, .004)), (1., (1., .20, .02))])); nt.set(nt.n[ch.data.materials[0]['_b']], 'Emission Strength', nt.math('MULTIPLY', hn, .025)); ch.visible_diffuse = False       # stone that has burned for three days glows
    # the fire: wood that burns (kiln.simulate moves it, kiln.fire sets it alight; the flames themselves are laid in by fx.s15). what the flames give off lights the stones, the marble and the man
    WX, kind, which, size = KL.load(); big, mid, sm = PW = KL.pieces(); clock = []
    def charred(src, hot, ash, zone=True, tip=False):
        """the scanned bark, burned: black, split into small squares that glow in the joints, grey ash where it lies open to the sky"""
        m = src.copy(); m.name = 'char'; nt = NT(m.node_tree); b_ = next(n_ for n_ in m.node_tree.nodes if n_.type == 'BSDF_PRINCIPLED'); q = b_.inputs['Base Color']; c = q.links[0].from_socket if q.links else None; w = coords(nt, 'Object'); ww = coords(nt, 'World'); rn = nt.add('ShaderNodeObjectInfo').outputs['Random']
        ck = nt.add('ShaderNodeValue'); clock.append(ck.outputs[0]); off = nt.add('ShaderNodeCombineXYZ', {0: nt.math('MULTIPLY', rn, 40.), 1: 0., 2: ck.outputs[0]}).outputs[0]; wr = nt.add('ShaderNodeVectorMath', {0: w, 1: off}, operation='ADD').outputs[0]; wd = nt.add('ShaderNodeVectorMath', {0: w, 1: nt.add('ShaderNodeVectorMath', {0: nt.add('ShaderNodeTexNoise', {'Vector': w, 'Scale': 14., 'Detail': 3.}).outputs['Color'], 1: (.035, .035, .035)}, operation='MULTIPLY').outputs[0]}, operation='ADD').outputs[0]
        vo = lambda sc_: nt.add('ShaderNodeTexVoronoi', {'Vector': wd, 'Scale': sc_}, feature='DISTANCE_TO_EDGE').outputs['Distance']; e1 = nt.maprange(vo(24.), .0, .16, 1., 0., True); e2 = nt.maprange(vo(62.), .0, .20, .55, 0., True); cr = nt.math('MAXIMUM', e1, e2); pt_ = nt.maprange(nt.noise(wr, 5.5, 4, .6), .40, .66, 0., 1., True)
        pb = nt.maprange(nt.noise(wr, 13., 3, .6), .44, .70, 0., 1., True); pt_ = nt.math('MULTIPLY', pt_, nt.math('ADD', .25, nt.math('MULTIPLY', pb, .75))); h_ = nt.math('MULTIPLY', nt.math('ADD', nt.math('MULTIPLY', cr, .55), nt.math('MULTIPLY', pb, .45)), nt.math('ADD', pt_, .03 * hot)); sx = nt.add('ShaderNodeSeparateXYZ', {0: w if tip else ww})
        z_ = nt.maprange(sx.outputs[2], .03, .34, 1., 0., True) if tip else nt.maprange(sx.outputs[1], 2.28, 2.72, .22, 1., True); h_ = nt.math('MULTIPLY', nt.math('MULTIPLY', h_, z_), hot); ch_ = nt.maprange(nt.math('ADD', sx.outputs[2], nt.math('MULTIPLY', nt.noise(w, 9., 4, .6), .25)), .30, .75, 1., 0., True) if tip else .93
        nz = nt.add('ShaderNodeSeparateXYZ', {0: nt.add('ShaderNodeNewGeometry').outputs['Normal']}).outputs[2]; as_ = nt.math('MULTIPLY', nt.math('MULTIPLY', nt.maprange(nz, .15, .9, 0., 1., True), nt.maprange(nt.noise(wr, 18., 5, .7), .42, .62, 0., 1., True)), ash); c = nt.mix(1., c, (.50, .42, .34, 1), 'MULTIPLY') if tip and c else c; dk = nt.mix(1., c, (.10, .085, .075, 1), 'MULTIPLY') if c else (.02, .017, .015, 1)
        base = nt.mix(ch_, c or (.2, .15, .1, 1), dk); nt.set(b_, 'Base Color', nt.mix(as_, base, (.36, .34, .32, 1))); nt.set(b_, 'Roughness', .9); nt.set(b_, 'Specular IOR Level', .3); nt.set(b_, 'Emission Color', nt.ramp(nt.math('MINIMUM', h_, 1.), [(0., (.55, .02, .0)), (.35, (1., .10, .008)), (.75, (1., .28, .03)), (1., (1., .50, .12))])); nt.set(b_, 'Emission Strength', nt.math('MULTIPLY', nt.math('POWER', nt.math('MAXIMUM', h_, 0.), 1.5), 9.)); return m
    for k_, L_ in enumerate(PW):
        for me in L_: m_ = [charred(q_, (.75, .8, 1.25)[k_], (.55, .4, .8)[k_]) for q_ in me.materials]; me.materials.clear(); [me.materials.append(q_) for q_ in m_]; me.update()
    WO = []
    for k_, w_, s_ in zip(kind, which, size): o_ = bpy.data.objects.new('wood', PW[k_][w_]); bpy.context.scene.collection.objects.link(o_); o_.rotation_mode = 'QUATERNION'; o_.scale = (s_,) * 3; o_.visible_diffuse = False; WO.append(o_)
    gx_, gy_ = np.meshgrid(np.linspace(-1.5, 1.5, 200), np.linspace(1.95, 4.3, 150), indexing='ij'); bed = mesh('bed', [(0, 0, 0)], [], pbr('bed', A.ph_tex('burned_ground_01'), .8, .03, 'World', val=.55)); update_mesh(bed, np.stack([gx_, gy_, KL.bed_z(gx_, gy_) - .012], -1).reshape(-1, 3), gridfaces(200, 150)); rb = np.random.default_rng(21); nb_ = 3600
    bx = np.r_[rb.uniform(-.98, .98, 3600), rb.normal(.30, .42, 900)]; by = np.r_[2.44 + 1.35 * rb.random(3600) ** .85, 2.62 - np.abs(rb.normal(0, .30, 900))]; nb_ = len(bx); ok = np.r_[np.ones(3600, bool), by[3600:] > 1.95]; ba = [bpy.data.objects.new('coal', q_) for q_ in sm]; [bpy.context.scene.collection.objects.link(q_) for q_ in ba]
    gz_ = KL.ground(kl, bx[ok], by[ok]); far_ = np.clip((by[ok] - 2.30) / .45, 0, 1)
    for x_, y_, i_, zg, fr_ in zip(bx[ok], by[ok], rb.integers(0, len(sm), nb_), gz_, far_): o_ = bpy.data.objects.new('coal', ba[i_].data); bpy.context.scene.collection.objects.link(o_); o_.scale = (rb.uniform(.30, .95) * (.55 + .45 * fr_),) * 3; o_.location = (x_, y_, zg + rb.uniform(-.010, .010)); o_.rotation_euler = tuple(rb.uniform(0, 6.28, 3)); o_.visible_diffuse = False
    for o_ in ba: o_.location = (0, 0, -40)
    card = mesh('card', [(-1.1, 3.05, 0), (1.1, 3.05, 0), (1.1, 3.05, 1.9), (-1.1, 3.05, 1.9)], [(0, 1, 2, 3)]); l_ = card.data.uv_layers.new(name='UVMap'); [setattr(l_.data[i], 'uv', uv_) for i, uv_ in enumerate(((0, 0), (1, 0), (1, 1), (0, 1)))]; cm = bpy.data.materials.new('card'); cm.node_tree or setattr(cm, 'use_nodes', True); nt = NT(cm.node_tree); nt.n.clear(); ct = nt.add('ShaderNodeTexImage', extension='CLIP'); ct.image = bpy.data.images.load(f'{KL.OUT}/card_0000.hdr', check_existing=False); ce = nt.add('ShaderNodeEmission', {'Color': ct.outputs[0], 'Strength': 9.}); nt.l.new(ce.outputs[0], nt.add('ShaderNodeOutputMaterial').inputs[0]); card.data.materials.append(cm); card.visible_camera = False; card.visible_shadow = False          # the flames seen by everything but the camera: their light and their mirror image in the marble
    LT = np.load(f'{KL.OUT}/light.npy'); assert len(LT) == len(WX), 'the fire does not last as long as the shot'; lm = LT[:, 0].mean(); L1 = lamp('POINT', (0, KM.y - .05, .62), 120, (1, .42, .11), .24)
    def burn(t):
        i = int(np.clip(round(t * FPS), 0, len(LT) - 1)); old = ct.image; ct.image = bpy.data.images.load(f'{KL.OUT}/card_{i:04d}.hdr', check_existing=False); bpy.data.images.remove(old); q = LT[max(0, i - 1):i + 2].mean(0); [setattr(c_, 'default_value', t * .05) for c_ in clock]
        for o_, x_ in zip(WO, WX[i]): o_.location = x_[:3] if x_[2] > -.2 else (0, 0, -40); o_.rotation_quaternion = x_[3:]
        return float(q[0] / lm) ** .7, float(q[1]), float(q[2])
    gr = pbr('g', A.ph_tex('burned_ground_01'), 3., .05, 'World', val=.9); xs = np.linspace(-12, 12, 220); X, Y = np.meshgrid(xs, xs + 4, indexing='ij'); g = mesh('g', [(0, 0, 0)], [], gr); update_mesh(g, np.stack([X, Y, np_fbm(X, Y, 61, 5, .6) * .10 - .05], -1).reshape(-1, 3), gridfaces(220, 220))
    # what is waiting to be burned
    white = [None]
    e_, obs = append_model('marble_bust_01', '2k'); bb = [o for o in obs if o.type == 'MESH']; [(setattr(q_, 'levels', 2), setattr(q_, 'render_levels', 2)) for o in bb for q_ in [o.modifiers.new('round', 'SUBSURF')]]; zmin = min((o.matrix_world @ Vector(c)).z for o in bb for c in o.bound_box); ht = max((o.matrix_world @ Vector(c)).z for o in bb for c in o.bound_box) - zmin; s_ = .74 / ht; e_.scale = (s_,) * 3
    pl = stone_block('pl', (.95, .75, .52), tr, 26, .03, .09, 3); pl.location = (-.98, .55, .20); pl.rotation_euler = (.04, .03, .3); e_.location = (-.98, .52, .45); e_.rotation_euler = (math.radians(3), math.radians(-6), math.radians(38)); L3 = lamp('POINT', (.05, -.45, .98), 46, (1, .46, .15), .16); L4 = lamp('AREA', (-2.6, -1.6, 2.4), 9, (.55, .68, 1.), 1.6, (-.96, .5, .8))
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
    import act as AC; TK = KL.man()[0]
    ar, o, J = figure('burner', 'male', flat('k', (.12, .07, .045)), 1, tunic=weave('c', (.10, .075, .05), folds=.8)); FC.face(ar, o, 'male', 41, (.012, .009, .007), .8, 'long', .5, FC.skin('kb', (.20, .115, .075), dust=.35)); fd = {s: fist(ar, s, .017) for s in 'LR'}; pk = real_model('pole', 'dead_quiver_trunk', res='1k'); co_ = np.empty(len(pk.data.vertices) * 3, np.float32); pk.data.vertices.foreach_get('co', co_); co_ = co_.reshape(-1, 3); z_ = (co_[:, 2] - co_[:, 2].min()) / np.ptp(co_[:, 2]); b_ = np.clip((z_ * 30).astype(int), 0, 29); mc = np.stack([[np.median(co_[b_ == k_, a_]) if (b_ == k_).any() else 0 for k_ in range(30)] for a_ in (0, 1)], 1); mc = np.stack([np.interp(z_, (np.arange(30) + .5) / 30, mc[:, a_]) for a_ in (0, 1)], 1); xy = co_[:, :2] - mc * .88; xy *= np.minimum(1, .16 / np.maximum(np.linalg.norm(xy, axis=1), 1e-6))[:, None] * KL.RAD / .125; pk.data.vertices.foreach_set('co', np.c_[xy * (.55 + .45 * np.clip(z_ / .05, 0, 1))[:, None], z_ * KL.LEN].astype(np.float32).ravel()); pk.data.update(); pk.data.shade_smooth(); pm_ = charred(pk.data.materials[0], 1., .25, tip=True); pk.data.materials.clear(); pk.data.materials.append(pm_); pk.rotation_mode = 'QUATERNION'; L5 = lamp('POINT', (.50, 1.90, .85), 85, (1, .42, .11), .20)       # firelight that spills out of the mouth onto him
    def upd(f):
        t = (f - 1) / FPS; n1, x1, z1 = burn(t); L1.data.energy = 210 * n1; L1.location = (.5 * x1, KM.y - .05, .35 + .4 * z1); L5.data.energy = 85 * n1; L5.location.z = .62 + .35 * z1
        # he works: one unbroken take of a real man raking, from his heels to his head; the pole goes where his hands take it
        a_, h_, d_, l_ = KL.pole_at(t * 24 + KL.PRE); tip, hd, d = Vector(a_), Vector(h_), Vector(d_); eye_ = Vector((.5 * tip.x - .05, 2.75, .30)); AC.play(ar, TK, t, -.03, look=eye_, lw=.5)
        pk.location = tip; pk.rotation_quaternion = d.to_track_quat('Z', 'Y'); AC.hold(ar, 'R', TK, t, hd, -d, fd['R']); AC.hold(ar, 'L', TK, t, hd + d * KL.GRIP, -d, fd['L'])
    camera([(-1.05, -1.95, .92), (-.92, -1.62, .91)], [(-.05, 1.2, .92), (.06, 1.05, .89)], [33, 35], fstop=9., focus=(-.55, 1.1, .8), shake=.004)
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
    for i in range(16): tx = -8 + i * 3.4 + r.uniform(-.5, .5); instancer('cy', trees[i % 3], [((tx - 2.2, -5.4, -.1), (0, 0, r.uniform(0, 6.28)), (.30, .30, 7.6 / trees[i % 3].dimensions.z))])[0].visible_camera = False
    # the country behind the road: fields, umbrella pines, the hills round the city
    import land as LD; from shots_e import _pines; grid('far', 3000, 1600, 1, 1, None, LD.groundmat('fields', (.30, .25, .13), (.085, .085, .04), 60., .42), loc=(0, 812, .62)); PS = _pines(); q_ = np.random.default_rng(16)
    for ang, R_ in ((-16, 300), (-13, 420), (-11.8, 395), (-9.6, 250), (-6.8, 345), (-5.4, 360), (-1, 520), (4, 480), (38.5, 420), (40.2, 270), (42.4, 300), (46.5, 250), (48, 380), (52, 300)):
        a_ = math.radians(ang); k_ = q_.uniform(.75, 1.05); a0 = q_.uniform(0, 6.28)
        for j_ in range(3):                                                 # three crowns through one another: a stone pine lets no sky through
            e = PS[(int(R_) + j_) % 3]; E_ = obj('pn', None); E_.location = (3. + R_ * math.sin(a_), -4. + R_ * math.cos(a_), .4); E_.scale = (k_ * 1.05, k_ * 1.05, k_ * (.82, .86, .78)[j_]); E_.rotation_euler = (0, 0, a0 + 2.1 * j_)
            for c_ in e.children: o_ = bpy.data.objects.new('p', c_.data); bpy.context.scene.collection.objects.link(o_); o_.matrix_local = c_.matrix_local.copy(); o_.parent = E_
    for e in PS: e.location = (0, 0, -300)
    LD.hills([(700, 22, 5, 30, 20, (.30, .25, .13), (.055, .065, .03)), (1600, 105, 6, 47, 18, (.24, .21, .12), (.05, .06, .035)), (3200, 300, 8, -9, 16, (.20, .18, .12), (.045, .055, .04))], (3., -4.), -35, 70)
    wd = pbr('wood', A.ph_tex('weathered_planks') if False else A.ph_tex('rough_wood'), .9, .02, tint=(.75, .66, .56)); par = obj('cart', None); hero = load_stone('old', stone_mat('m', age=.35)); hero.location = (.48, -.67, 1.42); hero.rotation_euler = (0, 0, .02); kids = [hero]
    for k in range(6): kids.append(PR.board('bed', (-1.5 + .03 * (k * 7 % 3), -1.215 + k * .186, .950), (1.72 - .04 * (k * 5 % 3), -1.215 + k * .186 + .176, .990 + .004 * (k % 2)), 7 + k * 3))
    for y_ in (-1.18, -.16): kids.append(PR.board('rail', (-1.7, y_ - .06, .82), (3.9, y_ + .06, .950), 8 if y_ < -1 else 14, .007))
    # the stone lies on two bearers, let into its underside
    bpy.context.view_layer.update(); mi = hero.matrix_world.inverted(); under = lambda x_: min((hero.matrix_world @ q[1]).z for q in (hero.ray_cast(mi @ Vector((x_ + a, -.67 + b, 0)), mi.to_3x3() @ Vector((0, 0, 1))) for a in np.linspace(-.05, .05, 5) for b in np.linspace(-.36, .36, 15)) if q[0])
    u0 = max(under(.0), under(.92)); hero.location.z += 1.068 - u0; hero.location.z = round(hero.location.z, 4); bpy.context.view_layer.update()
    for x_ in (.0, .92): mi = hero.matrix_world.inverted(); kids.append(PR.board('bearer', (x_ - .06, -1.17, .985), (x_ + .06, -.17, under(x_) + .008), 11, .003))
    pr_ = [(-.985, .0), (-.985, .030), (-.983, .050), (-.977, .063), (-.966, .071), (-.950, .0755)] + [(q_ / 20, .0775) for q_ in range(-18, 19)] + [(.985, .0755)]; an_ = np.linspace(0, 2 * np.pi, 72, endpoint=False); Ax = np.array([[(-.38 + (r_ + .0012 * mnoise.noise((math.cos(a_) * 3, y_ * 2, math.sin(a_) * 3))) * math.cos(a_), -.67 + y_, .72 + r_ * math.sin(a_)) for a_ in an_] for y_, r_ in pr_])      # turned on a lathe, its end rounded, filling the hole in the hub
    ax_ = mesh('axle', Ax.reshape(-1, 3).tolist(), [(k * 72 + i, k * 72 + (i + 1) % 72, (k + 1) * 72 + (i + 1) % 72, (k + 1) * 72 + i) for k in range(len(pr_) - 1) for i in range(72)], wd, True); kids.append(ax_); W = []      # a real trunk, as thick as the hole in the hub
    wm = PR.wheel_mat('wm', (1.0, .86, .72), 1.15)
    for y_ in (-1.42, .08): q = PR.cartwheel('wh', .72, wm, 1.1); q.data = q.data; q.location = (-.38, y_, .72); q.rotation_mode = 'XYZ'; W.append(q); kids.append(q)
    rp = flat('rope', (.38, .29, .16), .95)
    for x_ in (-.12, 1.10): kids += [ropeline('rp', [(x_, -.70, .803), (x_, -1.17, .803), (x_, -1.235, .806), (x_, -1.262, .86)] + sorted_ + [(x_, -.078, .86), (x_, -.105, .806), (x_, -.17, .803), (x_, -.69, .803)], .013, rp) for sorted_ in ([p for p in (lambda q: q if q[0][1] < q[-1][1] else q[::-1])(taut(hero, x_, .013, [(-1.262, .93), (-.078, .93)]))],)]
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
