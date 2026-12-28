// Close combat, hit reactions, getting up, and getting in and out of vehicles, all driven by motion-captured clips.
import { clamp } from './gl.js';
import { B, UPPER, qaxis } from './chars.js';
import { hyp } from './nav.js';
import { wrap, initBody } from './phys.js';
import { say } from './talk.js';
const R = Math.random, sm = x => { x = clamp(x, 0, 1); return x * x * (3 - 2 * x); }, T5 = [0, 0, 0, 0, 0];
// t: moment of contact in the clip, to: where the next move may start, r reach, d damage, j jolt, h: head hit, ko: knocks down
export const BLOW = {
  jab: { c: 'x_jab', t: .27, to: .46, r: 1.35, d: 9, j: .7, h: 1 }, cross: { c: 'x_cross', t: .22, to: .46, r: 1.4, d: 13, j: 1, h: 1 }, hook: { c: 'x_hook', t: .3, to: .52, r: 1.25, d: 15, j: 1.15, h: 1, side: -1 }, body: { c: 'x_body', t: .2, to: .5, r: 1.3, d: 12, j: .9, h: 0 },
  upper: { c: 'x_upper', t: .34, to: .6, r: 1.25, d: 22, j: 1.3, h: 1, ko: 1 }, kick: { c: 'x_kick', t: .43, to: .85, r: 1.6, d: 20, j: 1.2, h: 0, ko: 1 }, high: { c: 'x_kick2', t: .43, to: .85, r: 1.55, d: 24, j: 1.4, h: 1, ko: 1 }, low: { c: 'x_kick3', t: .38, to: .68, r: 1.45, d: 11, j: .7, h: 0 }
};
export const COMBO = ['jab', 'cross', 'hook', 'upper', 'jab', 'body', 'cross', 'kick'];
// throw a blow; aim() returns the target at the moment of contact, so a dodge really dodges
export function strike(g, a, me, k, tgt, o = {}) {
  const M = BLOW[k]; g.audio?.whoosh(a); if (M.ko || R() < .35) g.audio?.effort?.(a); const A = a.act(M.c, { fade: .08, rate: o.rate || 1.2, k: 'blow', ev: [[M.t, () => { let b = tgt; if (!b) return o.miss?.(M); const dx = b.x - a.x, dz = b.z - a.z, D = hyp(dx, dz) || .01; if (D > M.r + .15 || Math.abs(b.y - a.y) > 1.2 || (dx * Math.sin(a.yaw) + dz * Math.cos(a.yaw)) / D < .4) return; land(g, a, me, b, M, dx / D, dz / D); }], [M.to, () => { A.free = 1; }]] }); A.M = M; A.tgt = tgt; return A;
}
function land(g, a, me, b, M, dx, dz) {
  const P = g.player, isP = b === P, v = isP ? P.a : b; if (v.rag) return; const facing = -(dx * Math.sin(v.yaw) + dz * Math.cos(v.yaw)), blk = (isP ? P.blk : b.blk > 0) && facing > .2; const hx = v.gp[(M.h ? B.head : B.spine2) * 3], hy = v.gp[(M.h ? B.head : B.spine2) * 3 + 1], hz = v.gp[(M.h ? B.head : B.spine2) * 3 + 2];
  if (isP && P.inv > g.time) return; /* stepped out of the way */
  if (blk && isP && !(g.time - P.blkT > .3) && a !== P.a) { /* the guard came up just in time: the arm is knocked aside and he stands open */ a.open = g.time + 1.5; a.chain = 0; a.pc = 1.6; g.stop = .1; P.jolt(dx, 0, dz, 1.5); g.audio?.punch?.(v, .7); v.jolt(dx, dz, M.j * .25, 0); a.act('x_hitchest', { fade: .05, rate: .55, k: 'hit' }); g.sprites.sparks?.(hx - dx * .3, hy - .15, hz - dz * .3, -dx, .5, -dz, 5, 2); if (!P.parT) { P.parT = 1; g.ui?.toast('Blocked in time', 'He is open: hit him now'); } return; }
  if (blk) { g.audio?.thud(v, .18); v.jolt(dx, dz, M.j * .3, 0); if (!isP) { slide(g, b, dx * .12, dz * .12); return; } P.hurt(M.d * .15); return; }
  g.audio?.punch?.(v, M.ko ? 1.3 : .8); if (me === P || isP) { g.shake = Math.max(g.shake, M.ko ? .22 : .1); g.stop = M.ko ? .075 : .045; } g.sprites.puff(hx - dx * .1, hy, hz - dz * .1, .3, M.h ? .02 : .2, M.h ? .02 : .18, M.h ? 5 : 2, 1.2);
  const s = M.side || 0; v.jolt(dx + -dz * s, dz + dx * s, M.j, M.h); if (isP) P.struck(M, a, dx, dz); else if (me === P && b.open > g.time) { b.open = 0; g.stop = .11; g.shake = Math.max(g.shake, .28); P.jolt(-dx, .1, -dz, 3); g.crowd.struck(b, { ...M, d: M.d * 2.2, ko: 1 }, me, dx, dz); } else g.crowd.struck(b, M, me, dx, dz);
}
export function slide(g, a, dx, dz) { a.sx = (a.sx || 0) + dx; a.sz = (a.sz || 0) + dz; }
// eased push-back left over from blows
export function drift(a, dt, mv) { if (!a.sx && !a.sz) return; const k = 1 - Math.exp(-dt * 9), x = a.sx * k, z = a.sz * k; a.sx -= x; a.sz -= z; if (Math.abs(a.sx) + Math.abs(a.sz) < .004) a.sx = a.sz = 0; mv(x, z); }
// stand up from wherever the ragdoll came to rest, face up or face down, with the matching recording
export function rise(a, g, done) {
  const p = i => a.P(i), pel = p(0), nk = p(B.neck), L = p(B.luarm), Q = p(B.ruarm), up = [nk[0] - pel[0], nk[1] - pel[1], nk[2] - pel[2]], s = [L[0] - Q[0], L[1] - Q[1], L[2] - Q[2]], fy = s[2] * up[0] - s[0] * up[2]; const front = fy < 0, n = front ? 'x_upfront' : R() < .65 ? 'x_upback' : 'x_upback2', c = a.lib.clips[n];
  a.q0 = a.gr.slice(); a.p0 = a.gp.slice(); a.rag = null; a.riseT = a.riseD = .45; a.yaw = wrap(Math.atan2(up[0], up[2]) - c.lie); a.pitch = a.roll = 0; a.x = pel[0]; a.z = pel[2]; a.y = g.world.ground(a.x, a.z, pel[1] + .8, a.isP); a.act(n, { fade: 0, rate: n === 'x_upback' ? .95 : 1.15, k: 'rise', end: done }); return front;
}
// ---------- vehicles ----------
const holdHand = (a, u, T, w, out = 0) => { if (w <= .01) return; const S = a.P(u), fx = Math.sin(a.yaw), fz = Math.cos(a.yaw), s = u === B.ruarm ? -1 : 1; a.ik(u, u + 1, u + 2, T, [S[0] - fx * .1 + fz * s * (.35 + out), S[1] - .6, S[2] - fz * .1 - fx * s * (.35 + out)], w); };
export class GetIn { // walk up → open the door → (drag the driver out) → sit down → close the door
  constructor(P, v) { this.P = P; this.v = v; this.g = P.g; this.t = 0; this.ph = 'walk'; this.S = -1; const s = v.m.seat, D = v.m.door; this.dx = D ? D[0] + .12 : s[0] - .1; this.side(); }
  spot(o = .46) { return this.v.pt(this.dx, 0, this.S * (this.v.m.hz + o)); }
  side() { const g = this.g, v = this.v; const ok = S => { this.S = S; const p = this.spot(); g.world.push(p[0], p[2], .28, v.y + .4, v.y + 1.5, T5); if (hyp(T5[0] - p[0], T5[1] - p[2]) > .3) return false; for (const o of g.fleet.list) { if (o === v || o.nocol || Math.abs(o.x - p[0]) > 7 || Math.abs(o.z - p[2]) > 7) continue; const c = o.loc(p[0], p[1], p[2]); if (Math.abs(c[0]) < o.m.hx + .2 && Math.abs(c[2]) < o.m.hz + .15) return false; } return true; }; if (!ok(-1) && !ok(1)) this.S = -1; }
  cancel() { this.P.enter = null; this.v.doorT = 0; this.P.a.ac = null; this.P.a.reach = null; if (this.v.hold) { this.v.hold = 0; if (!this.v.gone && !this.v.dead) this.g.traffic.give(this.v); } }
  busyDriver() { const v = this.v; return !v.empty && (v.driver || !v.left && !v.pk && v.pk !== 0 && v.v !== undefined && v.role !== 'mine' && v.k !== 'heli'); }
  update(dt) {
    const { P, v, g } = this, a = P.a; this.t += dt; if (v.dead || v.hp <= 0) return this.cancel(); const yc = -v.yaw + (this.S > 0 ? Math.PI : 0); // facing the car
    if (this.ph === 'walk') {
      const p = this.spot(), dx = p[0] - P.x, dz = p[2] - P.z, D = hyp(dx, dz), vs = Math.abs(v.v || 0) + hyp(v.vx || 0, v.vz || 0) * (v.body ? 1 : 0); v.hail = .35; if (this.t > 6.5 || D > 12 || v.gone || vs > 3 && (v.body || this.t > 2.6)) return this.cancel(); const c = v.loc(P.x, P.y, P.z), wrong = c[2] * this.S < v.m.hz * .6 && Math.abs(c[0]) < v.m.hx + .8;
      if (D > .16 && !(this.t > 2.6 && D < .5) || vs > 1.2) { let tx = p[0], tz = p[2]; if (wrong) { const q = v.pt((v.m.hx + .75) * (Math.sign(c[0]) || 1), 0, Math.abs(c[0]) > v.m.hx + .3 ? this.S * (v.m.hz + .7) : c[2]); tx = q[0]; tz = q[2]; } const ex = tx - P.x, ez = tz - P.z, E = hyp(ex, ez) || 1, sp = Math.min(4.6, (D > 2 ? 4.4 : 1.3 + D * 1.5) + vs); P.yaw = wrap(P.yaw + clamp(wrap(Math.atan2(ex, ez) - P.yaw), -dt * 11, dt * 11)); P.nudge(ex / E * Math.min(E, sp * dt), ez / E * Math.min(E, sp * dt)); if (!wrong) P.solid2(v); P.v = sp; a.play(sp > 2.2 ? 'm_run_neutral' : 'm_walk_neutral_02', .18, sp > 2.2 ? sp / 2.88 : sp / 1.35); }
      else this.open(); this.sync(); return;
    }
    P.yaw = wrap(P.yaw + clamp(wrap((this.yT ?? yc) - P.yaw), -dt * 9, dt * 9)); this.pt = (this.pt || 0) + dt; const t = this.pt;
    if (this.ph === 'open') { this.glue(dt); a.step(dt); if (t > .3 && !this.opened) { this.opened = 1; v.doorS = this.S; v.doorT = 1; g.audio?.door(v, 1); if (!this.vic && !v.left && v.pk !== undefined) { g.crime(5, P.x, P.z); g.audio?.alarm(v); } if (this.vic) { g.crowd.shout(this.vic, 'jack'); g.crime(v.role === 'police' ? 45 : 16, P.x, P.z); } } if (t > (v.m.door ? .72 : .4)) this.vic ? this.pull() : this.sit(); }
    else if (this.ph === 'pull') { a.step(dt); const b = sm((t - .2) / .45), q = v.pt(this.dx - .5 * b, 0, this.S * (v.m.hz + .5 + .16 * b)), k = Math.min(1, dt * 9); P.x += (q[0] - P.x) * k; P.z += (q[2] - P.z) * k; this.drag(dt, t); if (t > 1.5) this.sit(); }
    else if (this.ph === 'sit') { a.step(dt); const e = sm(t / this.sd), s = v.m.seat, k = a.c.pelvis / .9 * a.sc, c = Math.cos(P.yaw), q = Math.sin(P.yaw), S = v.pt(s[0], s[1] - .02 - .53 * k, s[2]), T = [S[0] + q * .24 * k, S[1], S[2] + c * .24 * k], h = sm((t - .1) / (this.sd - .1)); P.x = this.f[0] + (T[0] - this.f[0]) * e; P.z = this.f[2] + (T[2] - this.f[2]) * e; P.y = this.f[1] + (T[1] - this.f[1]) * h; if (t > this.sd * .8 && v.doorT) { v.doorT = 0; } if (t >= this.sd) { P.enter = null; this.done = 1; P.board(v); return; } }
    this.sync();
  }
  // stay beside a car that is still rolling or gets nudged
  glue(dt) { const p = this.spot(this.v.door > .3 ? .5 : .44), P = this.P, k = Math.min(1, dt * 8); P.x += (p[0] - P.x) * k; P.z += (p[2] - P.z) * k; }
  sync() { const { P, g } = this, a = P.a; if (this.ph !== 'sit') P.y += (g.world.ground(P.x, P.z, P.y + .6, true) - P.y) * Math.min(1, g.sdt * 12); a.x = P.x; a.y = P.y; a.z = P.z; a.yaw = P.yaw; }
  open() {
    const { P, v, g } = this, a = P.a; this.ph = 'open'; this.pt = 0; P.v = 0; if (this.busyDriver()) { g.traffic.take(v); v.owned = 0; v.hold = 1; if (!v.driver) { const pool = g.crowd.pool; v.driver = g.crowd.body(v.role === 'police' ? g.chars.byId['police-male-02'] : pool[R() * pool.length | 0]); v.driver.play(v.driver.f ? 'f_sit_neutral' : 'm_sit_neutral', 0); v.driver.seat = v; } this.vic = v.driver; } else if (v.v !== undefined && !v.body) g.traffic.take(v);
    v.vx = v.vz = 0; v.w = 0; v.v = v.body ? undefined : 0; a.act('x_grab', { fade: .15, rate: 1.05, k: 'door' }); a.reach = () => this.hands();
  }
  hands() { // hands on the handle, then on the driver
    const { P, v, pt: t } = this, a = P.a, near = this.S < 0 ? B.luarm : B.ruarm, far = this.S < 0 ? B.ruarm : B.luarm; if (!v.m.door) return; if (this.ph === 'open') { const w = sm((t - .08) / .2) * (1 - sm((t - .58) / .14)); holdHand(a, near, v.handle(), w); }
    else if (this.ph === 'pull' && this.vic) { const q = this.vic, w = sm(t / .22) * (1 - sm((t - .95) / .2)); const A = q.P(this.S < 0 ? B.lfarm : B.rfarm), C = q.P(this.S < 0 ? B.luarm : B.ruarm), c = q.P(B.spine2); holdHand(a, near, A, w, .1); holdHand(a, far, [(C[0] + c[0]) / 2, (C[1] + c[1]) / 2, (C[2] + c[2]) / 2], w, .1); }
    else if (this.ph === 'sit' && v.m.door) { const w = sm((t - this.sd * .7) / .12) * (1 - sm((t - this.sd * .95) / .1)); if (w > 0) holdHand(a, near, v.handle(), w * .7); }
  }
  pull() {
    const { P, v, g } = this, a = P.a, q = this.vic; this.ph = 'pull'; this.pt = 0; a.act('x_pull', { fade: .16, from: .25, rate: 1.15, k: 'pull' }); g.audio?.grunt?.(P, 1);
    v.driver = null; q.seat = null; q.jack = this; q.pose(); q.p[0] = 0; q.p[2] = 0; const s = v.m.seat, k = q.c.pelvis / .9 * q.sc; this.q0 = [q.x, q.y - q.p[1] * k, q.z]; q.x = this.q0[0]; q.y = this.q0[1]; q.z = this.q0[2]; q.st = 'jacked'; q.pitch = q.roll = 0; this.qy = q.yaw; q.brave = R(); q.hp ??= 100; q.e = null; q.offs = 0; if (!g.crowd.list.includes(q)) g.crowd.list.push(q); if (v.crew > 0) v.crew = 0;
  }
  drag(dt, t) { // the driver is hauled out sideways, stumbles, and falls
    const { v, g } = this, q = this.vic; if (!q || q.rag || q.gone) return; const s = v.m.seat, S = this.S, hold = .28, e = sm((t - hold) / .5), out = v.pt(s[0] + .2, 0, S * (v.m.hz + .62)), gy = g.world.ground(out[0], out[2], v.y + 1.2); if (t < hold) { if (!q.jl) q.jolt(v.R[0] * S, v.R[2] * S, .5, 0); return; }
    if (!this.up) { this.up = 1; q.play('x_pulled', .3, 0, true); q.pull = 1; if (R() < .6) g.audio?.scream(q); } q.t = .35 + (t - hold) * 1.25; const w = v.yaw, face = Math.atan2(v.R[0] * S, v.R[2] * S); q.yaw = this.qy + wrap(face + (S < 0 ? .35 : -.35) - this.qy) * sm((t - hold) / .38); const u = sm((t - hold - .06) / .4); q.x = this.q0[0] + (out[0] - this.q0[0]) * e; q.z = this.q0[2] + (out[2] - this.q0[2]) * e; q.y = this.q0[1] + (gy - this.q0[1]) * u + Math.sin(u * Math.PI) * .1; q.pitch = Math.sin(e * Math.PI) * .32;
    if (t > 1.02) { q.pitch = 0; q.jack = null; q.hp -= 6; q.first = 0; const F = v.F; g.crowd.drop(q, v.R[0] * S * 2.3 - F[0] * .9, .5, v.R[2] * S * 2.3 - F[2] * .9); q.mad = 1; q.ang = q.brave > .5 && !q.cop; g.audio?.thud(q, .35); g.audio?.grunt?.(q, 1); }
  }
  sit() { const { P, v } = this; this.ph = 'sit'; this.pt = 0; this.sd = v.m.door ? .74 : .6; this.f = [P.x, P.y, P.z]; this.yT = Math.PI / 2 - v.yaw; P.a.act('x_sitdown', { fade: .2, rate: 1.3 / this.sd, k: 'sit' }); if (!v.m.door) this.f[1] = P.y; }
}
export class GetOut {
  constructor(P, v, S) { this.P = P; this.v = v; this.g = P.g; this.S = S; this.t = 0; v.doorS = S; v.doorT = 1; this.g.audio?.door(v, 1); const a = P.a, s = v.m.seat; this.k = a.c.pelvis / .9 * a.sc; a.reach = () => { const w = sm(this.t / .12) * (1 - sm((this.t - .35) / .15)); if (v.m.door) holdHand(a, S < 0 ? B.luarm : B.ruarm, v.handle(), w); }; this.y0 = P.yaw = Math.PI / 2 - v.yaw; this.dly = v.m.door ? .26 : 0; a.seat = null; this.from(); a.play('m_sit_neutral', 0); this.sync(); }
  from() { const s = this.v.m.seat, c = Math.cos(this.y0), q = Math.sin(this.y0), S = this.v.pt(s[0], s[1] - .02 - .53 * this.k, s[2]); this.f = [S[0] + q * .24 * this.k, S[1], S[2] + c * .24 * this.k]; }
  sync() { const P = this.P, a = P.a; a.x = P.x; a.y = P.y; a.z = P.z; a.yaw = P.yaw; a.pitch = a.roll = 0; }
  update(dt) {
    const { P, v, g } = this, a = P.a; this.t += dt; const t = this.t - this.dly, d = .72; if (t < 0) { P.x = this.f[0]; P.y = this.f[1]; P.z = this.f[2]; return this.sync(); } if (!this.st) { this.st = 1; a.act('x_situp', { fade: .15, rate: 1.0333 / d * 1.02, k: 'sit' }); this.to = v.pt(v.m.seat[0] - .05, 0, this.S * (v.m.hz + .55)); this.to[1] = v.k === 'heli' ? g.world.ground(this.to[0], this.to[2], v.y + 1.5, true) : g.world.ground(this.to[0], this.to[2], v.y + 1.2, true); }
    a.step(dt); const e = sm(t / d), h = sm((t - .12) / (d * .7)), k = this.k; P.yaw = wrap(this.y0 - this.S * 1.1 * sm(t / (d * .8))); P.x = this.f[0] + (this.to[0] - this.f[0]) * e; P.z = this.f[2] + (this.to[2] - this.f[2]) * e; P.y = this.f[1] + (this.to[1] - this.f[1]) * h; this.sync();
    if (t >= d) { P.out = null; a.reach = null; P.cam.idle = 0; a.play('m_idle_neutral', .2); v.doorC = .28; }
  }
}
// additive jolts and hands holding wounds; runs after forward kinematics
export function touchUp(a) {
  const J = a.jl; if (J) { const t = J.t, e = t < .055 ? t / .055 : Math.exp(-(t - .055) * 7.5) * Math.cos((t - .055) * 6); if (t > .7) a.jl = null; else { const k = J.k * e, l = hyp(J.x, J.z) || 1, x = J.x / l, z = J.z / l; a.turn(B.spine, qaxis(z, 0, -x, .16 * k)); a.turn(B.spine2, qaxis(z, 0, -x, .3 * k)); a.turn(B.spine1, qaxis(0, 1, 0, J.s * .28 * k)); a.turn(B.neck, qaxis(z, 0, -x, (J.h ? .36 : -.2) * k)); if (J.h) a.turn(B.head, qaxis(0, 1, 0, J.s * .5 * k)); } }
  if (a.limp && a.wound && !a.ac) { const c = a.P(B.spine1), fx = Math.sin(a.yaw), fz = Math.cos(a.yaw), S = a.P(B.luarm); a.ik(B.luarm, B.lfarm, B.lhand, [c[0] + fx * .17, c[1] + .02, c[2] + fz * .17], [S[0] + fz * .6 - fx * .1, S[1] - .5, S[2] - fx * .6 - fz * .1], .9); }
  a.reach?.();
}
