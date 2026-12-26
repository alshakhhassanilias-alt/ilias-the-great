// Everyday life: what people do when nothing dramatic is happening. Nobody is glued to one spot: talks end, benches empty,
// squares are crossed in every direction, doors open and close, and people notice the player.
import { clamp } from './gl.js';
import { qaxis, B, RARM } from './chars.js';
import { hyp } from './nav.js';
import { wrap } from './phys.js';
import { say } from './talk.js';
const R = Math.random, pick = a => a[R() * a.length | 0], T4 = [0, 0, 0, 0], T5 = [0, 0, 0, 0, 0];
const sexed = (a, m, f) => a.f ? f : m;
const idle = (C, a) => { const k = a.f ? 'f' : 'm'; return k + '_idle_neutral' in C ? k + '_idle_neutral' : k + '_idle_waiting'; };

// ---------- squares, parks and forecourts: free walking between points people choose themselves ----------
const open = (w, x, z) => w.surf(x, z) >= 2 && !w.inWater(x, z) && w.roofAt(x, z) < w.C.terr(x, z) + 1;
function way(L, x, z, X, Z) { // straight line without walls, roads or water
  const w = L.w, D = hyp(X - x, Z - z), n = Math.ceil(D / 2.5); for (let i = 1; i <= n; i++) { const u = i / n, px = x + (X - x) * u, pz = z + (Z - z) * u; if (!open(w, px, pz)) return false; if (i % 2 || i === n) { const y = w.C.terr(px, pz); w.push(px, pz, .4, y + .5, y + 1.6, T5); if (hyp(T5[0] - px, T5[1] - pz) > .02) return false; } } return true;
}
export function target(L, a, tries = 5) { const b0 = R() < .75 ? a.yaw : R() * 6.283; for (let t = 0; t < tries; t++) { const b = b0 + (R() - .5) * (1.2 + t * .9), d = 14 + R() * 46, X = a.x + Math.sin(b) * d, Z = a.z + Math.cos(b) * d; if (open(L.w, X, Z) && way(L, a.x, a.z, X, Z)) { a.tx = X; a.tz = Z; return true; } } return false; }
export function startRoam(L, a, legs = 2 + (R() * 5 | 0)) { if (!target(L, a)) return false; a.st = 'roam'; a.legs = legs; a.mate = a.mate2 = null; a.stk = 0; L.gait(a); return true; }
export function roam(L, a, dt) {
  const dx = a.tx - a.x, dz = a.tz - a.z, d = hyp(dx, dz);
  if (d < 1.2 || a.stk > 1) { a.stk = 0; if (--a.legs <= 0 || !target(L, a)) { L.toGraph(a); return; } if (R() < .22) { stand(L, a, 4 + R() * 9, 'roam'); return; } return; }
  step(L, a, dx / d, dz / d, a.sp, dt); meet(L, a, dt);
}
// shared steering: heads for a direction, slips around others, turns with weight
function step(L, a, nx, nz, sp, dt) {
  let ax = 0, az = 0; const cx = Math.floor(a.x / 2), cz = Math.floor(a.z / 2);
  for (let i = -1; i < 2; i++) for (let j = -1; j < 2; j++) { const l = L.cell.get((cx + i) * 8192 + cz + j); if (l) for (const o of l) { if (o === a || o.rag) continue; const qx = a.x - o.x, qz = a.z - o.z, d = Math.hypot(qx, qz); if (d > 1.3 || d < 1e-3) continue; const k = (1.3 - d) * 1.5; ax += qx / d * k - nz * k * .9; az += qz / d * k + nx * k * .9; } }
  const mx = nx * sp + ax, mz = nz * sp + az, m = hyp(mx, mz) || 1, v = Math.min(m, sp * 1.25), ox = a.x, oz = a.z;
  a.yaw += wrap(Math.atan2(mx, mz) - a.yaw) * Math.min(1, dt * 5); L.move(a, mx / m * v * dt, mz / m * v * dt); if (hyp(a.x - ox, a.z - oz) < v * dt * .25) a.stk = (a.stk || 0) + dt; else a.stk = Math.max(0, (a.stk || 0) - dt);
}

// ---------- short stops ----------
export function stand(L, a, t, back = 'walk') {
  const snow = L.g.r.w.snow > .3; a.st = 'idle'; a.idleT = t; a.back = back;
  const n = pick(sexed(a, ['m_phone_textmessage', 'm_idle_look_around', 'm_idle_breathe', 'm_take_picture', 'm_drink_drinking', snow ? 'm_idle_cough' : 'm_idle_stretch_arms', 'm_idle_touch_face', 'm_idle_nervous', 'm_thoughtful'], ['f_phone_textmessage', 'f_idle_look_around', 'f_idle_touch_hair', 'f_take_picture', 'f_idle_waiting', 'f_idle_touch_face', 'f_idle_nervous', 'f_thoughtful']).filter(n => n in L.lib.clips)); a.play(n, .4);
  if (a.held !== 'umbrella') a.held = /phone|picture/.test(n) ? 'phone' : /drink/.test(n) ? 'bottle' : null;
}

// ---------- people who know each other stop, wave and talk, then part ----------
export function meet(L, a, dt) {
  if (a.dist > 130 || a.mate || a.mate2 || a.jog || !(L.time > (a.talkT ?? (a.talkT = L.time + R() * 20))) || L.g.r.w.rain > .3) return; a.talkT = L.time + 1.2 + R();
  const cx = Math.floor(a.x / 2), cz = Math.floor(a.z / 2); for (let i = -1; i < 2; i++) for (let j = -1; j < 2; j++) for (const o of L.cell.get((cx + i) * 8192 + cz + j) || []) {
    if (o === a || o.mate || o.mate2 || o.jog || o.cop || o.ac || o.st !== 'walk' && o.st !== 'roam' || o.hold || L.time < (o.talkT || 0) - 3 || R() > .12 || L.chats > L.list.length * .1) continue;
    if (L.w.surf(a.x, a.z) < 2 || L.w.surf(o.x, o.z) < 2 || a.st === 'walk' && a.e.fl & 5 || o.st === 'walk' && o.e.fl & 5) continue; const G = { m: [a, o], t: 1.6, x: (a.x + o.x) / 2, z: (a.z + o.z) / 2, conv: null, end: L.time + 9 + R() * 22 };
    for (const p of G.m) { p.st = 'chat'; p.grp = G; p.layer(null); p.phone = 0; if (p.held !== 'umbrella') p.held = null; p.play(sexed(p, 'm_wave', 'f_talk_excited') in L.lib.clips ? sexed(p, 'm_wave', 'f_talk_excited') : idle(L.lib.clips, p), .3); } L.bubble(a, say('hello', a)); return; } }
export function chatLife(L, a, dt) { // settle at arm's length and face each other; leave when the talk is over
  const G = a.grp; G.end ??= L.time + 12 + R() * 34; if (L.time > G.end) { const l = [...G.m]; G.m = []; for (const p of l) { p.grp = null; p.talkT = L.time + 25 + R() * 40; if (!(R() < .4 && startRoam(L, p))) L.toGraph(p); } return true; }
  if (G.m.length > 1) { let x = 0, z = 0; for (const p of G.m) { x += p.x; z += p.z; } x /= G.m.length; z /= G.m.length; const dx = x - a.x, dz = z - a.z, d = hyp(dx, dz), want = .5 + G.m.length * .07; if (Math.abs(d - want) > .08 && d > .01) { const k = clamp(d - want, -.6, .6) * Math.min(1, dt * 2.2); L.move(a, dx / d * k, dz / d * k); } if (d > .05) a.yaw += wrap(Math.atan2(dx, dz) - a.yaw) * Math.min(1, dt * 4); } return false; }

// ---------- benches ----------
export function benches(L, a, dt) { // passers-by sit down on a free bench
  if (a.mate || a.mate2 || a.jog || L.g.r.w.rain > .3 || L.g.r.w.snow > .3 || a.dist > 120 || R() > dt * .12) return; for (const b of L.bench) { if (Math.abs(b.x - a.x) > 9 || Math.abs(b.z - a.z) > 9 || b.u[0] && b.u[1]) continue; const i = b.u[0] ? 1 : 0, o = i ? .42 : -.42; a.bench = b; a.bi = i; b.u[i] = 1; a.bx = b.x - Math.sin(b.a) * o + Math.cos(b.a) * .02; a.bz = b.z + Math.cos(b.a) * o + Math.sin(b.a) * .02; a.st = 'tosit'; a.sitT = 9; return; } }
export function toSit(L, a, dt) {
  const b = a.bench, C = L.lib.clips, fx = Math.cos(b.a), fz = Math.sin(b.a), px = a.bx + fx * .55, pz = a.bz + fz * .55, dx = px - a.x, dz = pz - a.z, d = hyp(dx, dz); a.sitT -= dt; if (a.sitT < 0) { L.unseat(a); L.toGraph(a); return; }
  if (d > .3) { step(L, a, dx / d, dz / d, a.sp, dt); return; } a.x = a.bx; a.z = a.bz; a.st = 'sit'; a.y = L.w.ground(b.x, b.z) - .02; a.yaw = Math.PI / 2 - b.a; a.sitT = 25 + R() * 50; a.play(pick(sexed(a, ['m_sit_neutral', 'm_sit_relaxed'], ['f_sit_neutral', 'f_sit_look_around']).filter(n => C[n])), .7); if (a.held !== 'umbrella') a.held = null;
}
export function sitting(L, a, dt) { if ((a.fid = (a.fid ?? 4 + R() * 14) - dt) < 0) { const n = sexed(a, 'm_sit_', 'f_sit_') + (R() < .7 ? 'thoughtful' : 'shrug'), on = a.ln === n && a.lw; a.fid = on ? 8 + R() * 16 : L.lib.clips[n]?.dur || 9; a.layer(on || !L.lib.clips[n] || a.held ? null : n, .8); } a.sitT = (a.sitT ?? 15 + R() * 60) - dt; if (a.sitT > 0) return; const b = a.bench; if (b) { a.x += Math.cos(b.a) * .6; a.z += Math.sin(b.a) * .6; } L.unseat(a); L.toGraph(a); a.y = L.w.ground(a.x, a.z); }

// ---------- doors ----------
export function doorNear(L, x, z, r) { const C = L.w.C, i = Math.floor((x - C.X0) / 200), j = Math.floor((z - C.Z0) / 200), D = L.w.doors.get(j * C.NX + i); if (!D) return null; let b = null, bd = r; for (let k = 0; k < D.length; k += 5) { const d = hyp(D[k] - x, D[k + 2] - z); if (d < bd) { bd = d; b = [D[k], D[k + 1], D[k + 2], D[k + 3], D[k + 4]]; } } return b; }
export function doors(L, a, dt) { if (a.mate || a.mate2 || a.jog || a.dist > 160 || R() > dt * .035) return; const d = doorNear(L, a.x, a.z, 13); if (!d) return; a.door = d; a.dT = 14; a.st = 'enter'; }
export function enter(L, a, dt) { const D = a.door, out = 1.1, X = D[0] + D[3] * out, Z = D[2] + D[4] * out, dx = X - a.x, dz = Z - a.z, d = hyp(dx, dz); a.dT -= dt; if (a.dT < 0) { L.toGraph(a); return; } if (d > .45 && !a.inn) { step(L, a, dx / d, dz / d, a.sp, dt); return; } a.inn = 1; a.out = 1; a.fadeA = Math.min(a.fadeA, 1); a.x -= D[3] * dt * .9; a.z -= D[4] * dt * .9; a.yaw += wrap(Math.atan2(-D[3], -D[4]) - a.yaw) * Math.min(1, dt * 8); }
export function leaveHouse(L, px, pz) { // somebody comes out of a building instead of appearing in the street
  const w = L.w; for (let t = 0; t < 4; t++) { const b = R() * 6.283, r = 25 + R() * 95, d = doorNear(L, px + Math.cos(b) * r, pz + Math.sin(b) * r, 45); if (!d) continue; const x = d[0] + d[3] * .5, z = d[2] + d[4] * .5; if (hyp(x - px, z - pz) < 12 || L.w.surf(x + d[3], z + d[4]) < 2) continue; const a = L.body(pick(L.pool)); a.x = x; a.z = z; a.y = w.ground(x, z); a.yaw = Math.atan2(d[3], d[4]); a.dist = hyp(x - px, z - pz); L.list.push(a); L.toGraph(a); if (!a.e) { a.out = 1; a.fadeA = 0; } return true; } return false; }

// ---------- eyes on the player ----------
// Heads turn towards whoever walks close; staring, shoving or pointing a fist gets an answer.
export function notice(L, a, dt, P) {
  const near = P && !P.veh && !P.dead && a.dist < 6.5 && a.st !== 'flee' && a.st !== 'cower' && a.st !== 'fight' && !a.ac; let y = 0, on = 0;
  if (near) { y = wrap(Math.atan2(P.x - a.x, P.z - a.z) - a.yaw); on = Math.abs(y) < 1.7 && (a.seed * 7 + L.time * .11) % 1 < .62 ? 1 : 0; }
  else if (a.st === 'chat' && a.grp?.sp && a.grp.sp !== a) { y = wrap(Math.atan2(a.grp.sp.x - a.x, a.grp.sp.z - a.z) - a.yaw); on = Math.abs(y) < 1.5 ? 1 : 0; }
  else { y = Math.sin(L.time * .31 + a.seed * 40) * .6; on = Math.sin(L.time * .17 + a.seed * 90) > .3 ? 1 : 0; }
  a.lookY = (a.lookY || 0) + (clamp(y, -1.15, 1.15) * on - (a.lookY || 0)) * Math.min(1, dt * 3.5);
  // a gun in the hand, or a face that this street remembers
  if (near && !a.saw && on) { if (P.gun && R() < dt * 1.6) { a.saw = 1; L.bubble(a, say('armed', a)); if (R() < .7) L.flee(a, P.x, P.z); return; } if (L.scar && L.scar[3] > 1 && R() < dt * .22) { a.saw = 1; L.bubble(a, say('recog', a)); L.flee(a, P.x, P.z); return; } }
  if (near && a.dist < 1.7 && P.v < .4 && a.st !== 'sit' && a.st !== 'chat') { a.star = (a.star || 0) + dt; if (a.star > 3.2 && !a.told) { a.told = 1; L.bubble(a, say(a.knows ? 'known' : L.shock && L.time - L.shock[2] < 60 ? 'film' : 'hello', a)); if (a.knows > .4) { L.flee(a, P.x, P.z); return; } if (a.st === 'idle') { a.play(a.f ? 'f_talk_neutral' : R() < .5 ? 'm_shrug' : 'm_talk_neutral', .3); a.idleT = Math.min(a.idleT, 3); } } } else { a.star = 0; if (a.dist > 12) a.told = 0; }
}
export function headTurn(a) { const y = a.lookY; if (!y || Math.abs(y) < .02 || a.ac || a.rag) return; a.turn(B.neck, qaxis(0, 1, 0, y * .4)); a.turn(B.head, qaxis(0, 1, 0, y * .55)); }

// a slice of the crowd runs for sport
export function jogger(L, a) { const C = L.lib.clips, n = a.f ? 'f_run_neutral' : 'm_run_slow' in C ? 'm_run_slow' : 'm_run_neutral'; if (!C[n]) return; a.jog = 1; a.held = null; a.layer(null); a.wk = n; L.setWalk(a); }
export { idle, RARM };
