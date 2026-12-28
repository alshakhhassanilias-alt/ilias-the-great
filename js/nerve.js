// Nerves: how people on foot and behind the wheel react to danger. Nobody dodges by magic. They need time to notice,
// some freeze, some run, some throw themselves aside, and some are too late.
import { clamp } from './gl.js';
import { hyp } from './nav.js';
import { wrap } from './phys.js';
import { say } from './talk.js';
const R = Math.random, sm = x => { x = clamp(x, 0, 1); return x * x * (3 - 2 * x); }, T5 = [0, 0, 0, 0, 0], q5 = [0, 0, 0, 0, 0];

// ---------- a car is coming ----------
export function sense(L, a, v, vx, vz, sp, dx, dz) {
  const t = (dx * vx + dz * vz) / (sp * sp); if (t <= 0 || t > 2.6) return; const cr = -dx * vz + dz * vx, miss = Math.abs(cr) / sp; if (miss > v.m.hz + .55 + t * .5) return;
  let h = a.thr; if (!h || h.v !== v || L.time - h.at > 5) { // seen, heard, or not noticed at all until it is close
    const D = hyp(dx, dz) || 1, sees = -(Math.sin(a.yaw) * dx + Math.cos(a.yaw) * dz) / D, busy = a.held === 'phone' || a.phone || a.st === 'chat' || a.st === 'sit'; h = a.thr = { v, at: L.time, d: .2 + a.seed * .4 + (sees < -.1 ? .35 : 0) + (busy ? .3 : 0) + (sp < 9 ? .15 : 0), still: R() < .15, tried: 0 }; if (v.siren || v.hornT > (L.g.audio?.c?.currentTime ?? 0) - 1.2) h.d *= .4; }
  if (L.time - h.at < h.d || h.tried > 1) return; const sd = Math.sign(cr) || (R() < .5 ? 1 : -1), jx = -vz / sp * sd, jz = vx / sp * sd;
  if (h.still) { if (!h.tried) { h.tried = 2; L.unseat(a); a.layer(null); a.st = 'idle'; a.idleT = 2.5; a.yaw = Math.atan2(-dx, -dz); a.play('x_block', .12); L.g.audio?.scream(a); } return; }
  if (a.cop && t > .7) return; if (t > .85) { if (a.st === 'flee' && h.tried) return; h.tried = Math.max(h.tried, 1); L.flee(a, a.x - jx * 4 - vx / sp * 1.5, a.z - jz * 4 - vz / sp * 1.5); if (a.st === 'flee') { a.ft = 3 + R() * 3; a.fsp = Math.min(a.fsp || 0, 1.5); } if (R() < .35) L.bubble(a, say('near', a)); return; }
  if (t > .22) { h.tried = 2; if (R() < .3) return; L.unseat(a); a.layer(null); a.held = null; a.phone = 0; a.st = 'idle'; a.idleT = 9; a.dv = { x: jx, z: jz, t: 0, d: .62 }; a.yaw = Math.atan2(jx, jz); a.act('x_roll', { fade: .09, from: .12, rate: 1.25, rs: 1, k: 'dive', end: () => { a.dv = null; if (a.cop) { a.st = 'cop'; return; } if (a.hp > 0 && !a.rag) { L.flee(a, a.x - jx * 3, a.z - jz * 3); a.ft = 4; } } }); if (R() < .5) L.bubble(a, say('near', a)); }
}
export function dive(L, a, dt) { const d = a.dv; d.t += dt; const u = d.t / d.d; if (u < 1) { const s = 4.3 * (1 - u * .65) * Math.min(1, d.t * 9); L.move(a, d.x * s * dt, d.z * s * dt); } }

// ---------- somebody got hurt nearby ----------
export function witness(L, x, z, body, k = 1) {
  const g = L.g; if (L.time - (L.wt || -9) < .8) return; L.wt = L.time; let film = 0, call = 0, help = 0;
  for (const a of L.list) { if (a === body || a.cop || a.scr /* people of the story keep to it */ || a.rag || a.hp <= 0 || a.ac || a.jack || a.jump || /flee|fight|cower|enter|tocar|help/.test(a.st)) continue; const dx = x - a.x, dz = z - a.z, d = hyp(dx, dz); if (d > 38 * k) continue; const r = R(), near = d < 9;
    if (r < (near ? .5 : .3) * k) { a.fleeT = .1 + R() * .9; a.fx = x; a.fz = z; continue; }
    if (r > .93 && !a.f && a.brave > .7 && d < 22 && g.player && !g.player.gun) { a.st = 'fight'; a.target = g.player; a.ft = 24; a.pc = .4; L.unseat(a); L.bubble(a, say('fight', a)); continue; }
    L.unseat(a); a.layer(null); if (a.held !== 'umbrella') a.held = null; a.phone = 0; a.st = 'idle'; a.idleT = 7 + R() * 9; a.back = null; a.face = [x, z];
    if (body && help < 2 && d < 24 && a.brave > .3 && r > .55) { help++; a.st = 'help'; a.hb = body; a.idleT = 22; a.play(a.f ? 'f_run_neutral' : 'm_run_neutral', .25); }
    else if (call < 2 && r > .45 && a.hp > 0) { call++; a.play('x_call', .3); a.held = 'phone'; a.callT = 5 + R() * 4; L.bubble(a, say('call', a)); }
    else if (film < 4) { film++; a.play(a.f ? 'f_take_picture' : 'm_take_picture', .3); a.held = 'phone'; if (R() < .6) L.bubble(a, say(body && body.hp <= 0 && R() < .6 ? 'body' : 'film', a)); } else a.play(a.f ? 'f_idle_look_around' : 'm_idle_look_around', .3); }
}
export function help(L, a, dt) { // run to the person on the ground and kneel beside them
  const b = a.hb; a.idleT -= dt; if (!b || b.gone || b.dead || a.idleT < 0 || !b.rag && b.hp > 0) { a.hb = null; L.toGraph(a); return; } const dx = b.x - a.x, dz = b.z - a.z, d = hyp(dx, dz) || 1; a.yaw += wrap(Math.atan2(dx, dz) - a.yaw) * Math.min(1, dt * 8);
  if (d > 1.05) { const k = a.f ? 'f_run_neutral' : 'm_run_neutral'; a.play(k, .2, 3.6 / L.lib.clips[k].speed); L.move(a, dx / d * 3.6 * dt, dz / d * 3.6 * dt); } else { a.play('m_crouch_idle', .35); if (!a.told2) { a.told2 = 1; L.bubble(a, say('help', a)); } }
}
export function idling(L, a, dt) { // someone standing and watching keeps facing what happened; an emergency call brings a patrol
  if (a.face) { a.yaw += wrap(Math.atan2(a.face[0] - a.x, a.face[1] - a.z) - a.yaw) * Math.min(1, dt * 5); }
  if (a.callT > 0) { a.callT -= dt; if (a.callT <= 0) { const b = L.g.bad; if (b && L.g.time - b[0] < 40 && hyp(b[1] - a.x, b[2] - a.z) < 70) L.g.crime(14); a.callT = 0; } /* only what the player did is held against the player */ }
}

// ---------- getting in and out of cars without the player ----------
class Seat { // NPC version of climbing in or out: the same recordings, no controls
  constructor(L, a, v, S, out, done) { this.L = L; this.a = a; this.v = v; this.S = S; this.out = out; this.done = done; this.t = 0; a.jack = this; a.layer(null); a.pitch = a.roll = 0; v.doorS = S; v.doorT = 1; L.g.audio?.door(v, 1); this.k = a.c.pelvis / .9 * a.sc; const y = Math.PI / 2 - v.yaw; this.y0 = y; a.yaw = out ? y : y + (S > 0 ? Math.PI / 2 : -Math.PI / 2) * 0; if (out) { a.seat = null; a.play('m_sit_neutral', 0); a.first = 1; this.step(0); } this.f = [a.x, a.y, a.z]; }
  ends() { const v = this.v, s = v.m.seat, c = Math.cos(this.y0), q = Math.sin(this.y0), k = this.k, I = v.pt(s[0], s[1] - .02 - .53 * k, s[2]), O = v.pt(s[0] - .05, 0, this.S * (v.m.hz + .55)); O[1] = this.L.w.ground(O[0], O[2], v.y + 1.2); return [[I[0] + q * .24 * k, I[1], I[2] + c * .24 * k], O]; }
  step(dt) {
    const a = this.a, v = this.v; this.t += dt; const d = .74, dl = v.m.door ? .28 : 0, t = this.t - dl, [I, O] = this.ends(); if (v.gone || v.dead || a.rag || a.hp <= 0) { a.jack = null; return; }
    if (this.out) { if (t < 0) { [a.x, a.y, a.z] = I; return; } if (!this.st) { this.st = 1; a.act('x_situp', { fade: .15, rate: 1.0333 / d, k: 'sit' }); } a.step(dt); const e = sm(t / d), h = sm((t - .12) / (d * .7)); a.x = I[0] + (O[0] - I[0]) * e; a.z = I[2] + (O[2] - I[2]) * e; a.y = I[1] + (O[1] - I[1]) * h; a.yaw = wrap(this.y0 - this.S * 1.1 * e); }
    else { if (t < 0) { a.yaw += wrap(this.y0 - a.yaw) * Math.min(1, dt * 9); return; } if (!this.st) { this.st = 1; this.f = [a.x, a.y, a.z]; a.act('x_sitdown', { fade: .2, rate: 1.3 / d, k: 'sit' }); } a.step(dt); const e = sm(t / d), h = sm((t - .1) / (d - .1)), F = this.f; a.x = F[0] + (I[0] - F[0]) * e; a.z = F[2] + (I[2] - F[2]) * e; a.y = F[1] + (I[1] - F[1]) * h; a.yaw += wrap(this.y0 - a.yaw) * Math.min(1, dt * 9); }
    if (t >= d) { a.jack = null; a.ac = null; if (this.out) v.doorC = .28; else v.doorT = 0; this.done(); }
  }
}
export const spot = (L, v) => { for (const S of [-1, 1]) { const q = v.pt(v.m.seat[0], 0, S * (v.m.hz + .55)); L.w.push(q[0], q[2], .28, v.y + .4, v.y + 1.5, T5); if (hyp(T5[0] - q[0], T5[1] - q[2]) < .25 && !L.g.fleet.list.some(o => { if (o === v || o.nocol || Math.abs(o.x - q[0]) > 7 || Math.abs(o.z - q[2]) > 7) return false; const c = o.loc(q[0], q[1], q[2]); return Math.abs(c[0]) < o.m.hx + .2 && Math.abs(c[2]) < o.m.hz + .15; })) return S; } return 0; };
export function getOut(L, v, then) { // the person at the wheel climbs out
  const g = L.g, S = spot(L, v); if (!S || L.lib.rows.length < 4) return null; const a = v.driver || L.body(L.pool[R() * L.pool.length | 0]); if (!v.driver) a.play(a.f ? 'f_sit_neutral' : 'm_sit_neutral', 0); v.driver = null; a.fadeA = 1; a.hp ??= 100; a.e = null; a.offs = 0; a.st = 'idle'; a.idleT = 3; a.own = v; v.empty = 1; v.aband = 1; if (!L.list.includes(a)) L.list.push(a); new Seat(L, a, v, S, true, () => { a.y = L.w.ground(a.x, a.z, a.y + 1.2); then?.(a); }); return a;
}
export function getIn(L, a, v, done) { const S = v.goS || -1; new Seat(L, a, v, S, false, () => { const i = L.list.indexOf(a); if (i >= 0) L.list.splice(i, 1); a.seat = v; a.st = 'drive'; a.own = null; a.held = null; a.play(a.f ? 'f_sit_neutral' : 'm_sit_neutral', .1); if (v.driver && v.driver !== a) { v.driver.free(); const k = L.g.people.list.indexOf(v.driver); if (k >= 0) L.g.people.list.splice(k, 1); } v.driver = a; v.empty = 0; v.aband = 0; done?.(); }); }

// ---------- ordinary people leave in their own parked cars ----------
export function wantsCar(L, a, dt) { if (a.mate || a.mate2 || a.jog || a.dist > 110 || a.dist < 6 || R() > dt * .02 || (L.nextCar || 0) > L.time) return; let b = null, bd = 16; for (const v of L.g.fleet.list) { if (v.pk === undefined || v.body || v.res || v.hp < 1 || !v.m.door) continue; const d = hyp(v.x - a.x, v.z - a.z); if (d < bd) { bd = d; b = v; } } if (!b || !L.g.traffic.lane4(b)) return; const S = spot(L, b); if (!S) return; L.nextCar = L.time + 5; b.goS = S; b.res = a; a.car2 = b; a.st = 'tocar'; a.dT = 16; }
export function toCar(L, a, dt) { // walk to the driver's door, sit down, wait for a gap, pull out
  const v = a.car2 || a.own; a.dT -= dt; if (!v || v.dead || v.gone || v.owned || v.hp <= 0 || a.dT < 0 || v === L.g.player?.veh) { if (v) v.res = null; a.car2 = a.own = null; L.toGraph(a); return; } const S = v.goS || (v.goS = spot(L, v) || -1), q = v.pt(v.m.seat[0], 0, S * (v.m.hz + .55)), c = v.loc(a.x, a.y, a.z); let tx = q[0], tz = q[2]; if (c[2] * S < v.m.hz * .6 && Math.abs(c[0]) < v.m.hx + .7) { const e = v.pt((v.m.hx + .8) * (Math.sign(c[0]) || 1), 0, Math.abs(c[0]) > v.m.hx + .3 ? S * (v.m.hz + .7) : c[2]); tx = e[0]; tz = e[2]; }
  const dx = tx - a.x, dz = tz - a.z, d = hyp(dx, dz) || 1, hurry = a.own ? 1 : 0, sp = hurry ? 3.8 : a.sp || 1.3; if (hyp(q[0] - a.x, q[2] - a.z) < .3) { a.res = 1; getIn(L, a, v, () => { v.res = null; v.start = hurry ? .4 : 1.1 + R(); L.g.traffic.starting.push(v); }); a.car2 = null; return; }
  if (hurry) a.play(a.f ? 'f_run_neutral' : 'm_run_neutral', .2, sp / L.lib.clips[a.f ? 'f_run_neutral' : 'm_run_neutral'].speed); L.move(a, dx / d * Math.min(d, sp * dt), dz / d * Math.min(d, sp * dt)); a.yaw += wrap(Math.atan2(dx, dz) - a.yaw) * Math.min(1, dt * 7);
}

// ---------- drivers ----------
// what: 'hit' by the player's car, 'shot' at, 'punch'ed bodywork, 'block'ed for ages
export function driverMood(g, v, what, s = 0) {
  const P = g.player, T = g.traffic; if (!P || v.dead || v.hp <= 0 || v.empty || v.owned || v.siren || v === P.veh || v.role === 'police' || v.role === 'tram' || v.role === 'bus' || v.k === 'heli' || v.pk !== undefined || v.mood && g.time - v.mood.t < 6) return; const r = R(), m = v.mood = { t: g.time };
  if (what === 'shot') { T.flee(v, P.x, P.z); return; }
  if (what === 'hit' && s < 2.2 && r < .5) { g.crowd.shout(v, 'driver'); g.audio?.horn(v); return; }
  if (r < .42) { m.k = 'out'; if (!v.body) T.loosen(v); v.hold2 = .7; v.wantOut = 1; T.angry.push(v); } else if (r < .62) { m.k = 'rage'; T.chase(v); g.crowd.shout(v, 'fight'); } else { m.k = 'flee'; T.flee(v, P.x, P.z); if (R() < .6) g.crowd.shout(v, 'crash'); }
}
// a car on free wheels driven by a person: follows streets away from danger, or goes for the player
export function drive(g, v, dt) {
  const A = v.ai, P = g.player, c = { th: 0, br: 0, st: 0, hb: false }; A.t += dt; const u = v.u || 0; let tx, tz, lim = A.k === 'flee' ? 24 : A.k === 'go' ? 8 : 27;
  if (A.k === 'rage') { const D = hyp(P.x - v.x, P.z - v.z); tx = P.x + (P.veh?.vx || 0) * .4; tz = P.z + (P.veh?.vz || 0) * .4; if (D > 26) { A.rt = (A.rt || 0) - dt; if (A.rt < 0 || !A.path) { A.rt = 2; const r = g.roads.chase(v.x, v.z, v.yaw, P.x, P.z, 500); A.path = r?.p; A.i = 0; } } else A.path = null; if (A.t > 28 || D > 190 || P.dead) { A.k = 'flee'; A.path = null; A.t = 0; A.fx = P.x; A.fz = P.z; } }
  if (A.k !== 'rage' && (!A.path || A.i >= A.path.length - 2)) { A.rt = (A.rt || 0) - dt; if (A.rt < 0 || !A.path) { A.rt = 1.5; const an = Math.atan2(v.z - A.fz, v.x - A.fx) + (R() - .5) * 1.4; const r = g.roads.chase(v.x, v.z, v.yaw, v.x + Math.cos(an) * 260, v.z + Math.sin(an) * 260, 700); A.path = r && r.p.length > 1 ? r.p : null; A.i = 0; } }
  if (A.path) { const p = A.path, la = 6 + Math.abs(u) * .5; let bi = A.i, bd = 1e9; for (let i = A.i; i < Math.min(p.length, A.i + 12); i++) { const d = hyp(p[i][0] - v.x, p[i][1] - v.z); if (d < bd) { bd = d; bi = i; } } A.i = bi; let k = bi; while (k < p.length - 1 && hyp(p[k][0] - v.x, p[k][1] - v.z) < la) k++; tx = p[k][0]; tz = p[k][1]; const m = Math.min(p.length - 1, k + 4), a1 = Math.atan2(tz - v.z, tx - v.x), a2 = Math.atan2(p[m][1] - tz, p[m][0] - tx); lim *= 1 - Math.min(.7, Math.abs(wrap(a2 - a1)) * .75); } else if (tx === undefined) { tx = v.x + Math.cos(v.yaw) * 20; tz = v.z + Math.sin(v.yaw) * 20; lim = 8; }
  const err = wrap(Math.atan2(tz - v.z, tx - v.x) - v.yaw), cy = Math.cos(v.yaw), sy = Math.sin(v.yaw); let av = 0; for (const o of g.fleet.list) { if (o === v || o.nocol || o === P.veh && A.k === 'rage') continue; const ex = o.x - v.x, ez = o.z - v.z; if (Math.abs(ex) > 26 || Math.abs(ez) > 26) continue; const lx = ex * cy + ez * sy, lz = -ex * sy + ez * cy; if (lx > 0 && lx < 8 + u && Math.abs(lz) < 2.5) av += (lz > 0 ? -1 : 1) * (1 - lx / (9 + u)) * .6; }
  if (A.rev > 0) { A.rev -= dt; c.th = -1; c.st = -Math.sign(err || 1); } else { c.st = clamp(err * 2 + av, -1, 1); const vt = Math.min(lim, Math.abs(err) > .8 ? 7 : 40); c.th = u < vt ? 1 : u > vt + 3 ? -1 : 0; if (Math.abs(u) < .7) { A.stk = (A.stk || 0) + dt; if (A.stk > .9) { A.stk = 0; A.rev = .9 + R(); } } else A.stk = 0; }
  return c;
}
// somebody who wants a word with a player sitting in a car: walks up, kicks the bodywork, gives up when it leaves
export function atCar(L, a, dt, P) {
  const v = P.veh, g = L.g, sp = hyp(v.vx || 0, v.vz || 0), c = v.loc(a.x, a.y, a.z), ex = Math.max(0, Math.abs(c[0]) - v.m.hx), ez = Math.max(0, Math.abs(c[2]) - v.m.hz), d = hyp(ex, ez), dx = v.x - a.x, dz = v.z - a.z, D = hyp(dx, dz) || 1; a.layer(null);
  if (D > 26 || sp > 9 && D > 8 || v.k === 'heli') return false; a.yaw += wrap(Math.atan2(dx, dz) - a.yaw) * Math.min(1, dt * 8);
  if (d > .75) { const k = a.f ? 'f_run_neutral' : 'm_run_neutral'; a.play(k, .2, 4 / L.lib.clips[k].speed); L.move(a, dx / D * 4 * dt, dz / D * 4 * dt); return true; }
  a.play('x_guard', .2); a.pc = (a.pc ?? .4) - dt; if (a.pc < 0) { a.pc = 1.1 + R() * .8; a.act(R() < .6 ? 'x_kick3' : 'x_kick', { fade: .08, rate: 1.15, k: 'blow', ev: [[.4, () => { if (P.veh !== v) return; g.audio?.crash(v, .25); g.shake = Math.max(g.shake, .1); v.dent = [clamp(c[0], -v.m.hx, v.m.hx), .6, clamp(c[2], -v.m.hz, v.m.hz), Math.min(.22, (v.dent[3] || 0) + .05)]; v.hp -= .012; }]] }); if (R() < .5) L.bubble(a, say('fight', a)); } return true;
}
// a falling body meets a car: over the bonnet, up the windscreen, off the roof, or shoved along in front
const roofAt = (m, x) => { const f = x / m.hx; if (m.hx > 2.75 || m.h > 2.2) return m.h; const hood = Math.min(m.h * .62, 1.02), t = f > .5 ? 0 : f > .12 ? (.5 - f) / .38 : f > -.55 ? 1 : f > -.8 ? 1 - (-.55 - f) / .25 * .6 : .4; return hood + (m.h - hood) * t; };
export function bodyCar(a, v) {
  const m = v.m, c = Math.cos(v.yaw), s = Math.sin(v.yaw), vx = v.body ? v.vx : c * (v.v || 0), vz = v.body ? v.vz : s * (v.v || 0), h = 1 / 60;
  for (const k of a.rag.pts) { const p = k.p, dx = p[0] - v.x, dz = p[2] - v.z, y = p[1] - v.y, x = dx * c + dz * s, z = -dx * s + dz * c, X = m.hx + k.r, Z = m.hz + k.r; if (Math.abs(x) > X || Math.abs(z) > Z || y < .3) continue; const top = roofAt(m, x) + k.r; if (y > top) continue;
    const up = top - y, fr = X - Math.abs(x), sd = Z - Math.abs(z); let nx = 0, ny = 0, nz = 0, d; if (up < fr * 1.5 && up < sd * 1.2) { ny = 1; d = up; } else if (fr < sd) { const g = Math.sign(x); nx = c * g; nz = s * g; d = fr; } else { const g = Math.sign(z); nx = -s * g; nz = c * g; d = sd; }
    d = Math.min(d, .16); let ux = (p[0] - k.o[0]) - vx * h, uy = p[1] - k.o[1], uz = (p[2] - k.o[2]) - vz * h; const n = ux * nx + uy * ny + uz * nz; if (n < 0) { ux -= nx * n * 1.12; uy -= ny * n * 1.12; uz -= nz * n * 1.12; } const f = ny ? .97 : .94; ux *= f; uz *= f;
    p[0] += nx * d; p[1] += ny * d; p[2] += nz * d; k.o[0] = p[0] - ux - vx * h; k.o[1] = p[1] - uy; k.o[2] = p[2] - uz - vz * h; a.rag.still = 0; }
}
