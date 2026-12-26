// Every weapon in one place: what it does, how it is held, and the hands that hold it. The player, the police, friends and
// enemies all use this, so a rifle sits in a shoulder the same way whoever carries it.
import { B, qmul, qaxis } from './chars.js';
// Damage falls from full at `near` metres to `min` of it at `far`. Spread is half the cone in radians: [aimed, from the hip].
// Places on the model in metres, x along the barrel and y up: g grip, f front hand, b butt, m muzzle, e ejection port, rk rake of the grip.
export const GUNS = {
  pistol: { n: 'ПМ-9', en: 'Pistol', dmg: 34, rate: .15, mag: 12, max: 180, spread: [.0045, .016], bloom: .007, auto: 0, kick: .017, side: .006, push: .035, near: 22, far: 90, min: .45, rng: 160, rel: 1.55, fov: .76, g: [-.06, .085], m: [.1, .128], e: [.0, .135], rk: .28 },
  kedr: { n: 'Кедр', en: 'Submachine gun', dmg: 23, rate: .068, mag: 30, max: 360, spread: [.0085, .024], bloom: .0032, auto: 1, kick: .0068, side: .0055, push: .022, near: 20, far: 80, min: .4, rng: 150, rel: 1.75, fov: .76, g: [.02, .08], f: [.125, .07], b: [-.265, .1], m: [.27, .146], e: [.06, .15], rk: .2 },
  pump: { n: 'ТОЗ-194', en: 'Shotgun', dmg: 15, pel: 9, rate: .82, mag: 7, max: 84, spread: [.03, .042], bloom: 0, auto: 0, kick: .055, side: .012, push: .075, near: 9, far: 42, min: .16, rng: 70, rel: .52, shell: 1, fov: .8, g: [-.235, .12], f: [.2, .135], b: [-.525, .08], m: [.53, .172], e: [-.05, .165], rk: .72 },
  ak: { n: 'АКМ', en: 'Rifle', dmg: 38, rate: .1, mag: 30, max: 360, spread: [.0052, .022], bloom: .0038, auto: 1, kick: .0098, side: .006, push: .036, near: 45, far: 170, min: .55, rng: 280, rel: 2.05, fov: .72, g: [-.165, .14], f: [.14, .2], b: [-.435, .19], m: [.44, .218], e: [-.03, .23], rk: .3 },
  svd: { n: 'СВД', en: 'Sniper rifle', dmg: 96, rate: .42, mag: 10, max: 60, spread: [.0006, .04], bloom: .006, auto: 0, kick: .034, side: .008, push: .06, near: 300, far: 600, min: .7, rng: 620, rel: 2.35, fov: .68, scope: .17, g: [-.33, .06], f: [.08, .125], b: [-.61, .07], m: [.61, .13], e: [-.12, .15], rk: .6 },
};
export const ORDER = ['pistol', 'kedr', 'pump', 'ak', 'svd'], fresh = () => ({ pistol: [12, 72], kedr: [30, 120], pump: [7, 28], ak: [30, 150], svd: [10, 30] });
// what the guns of others do: short bursts, wider than the player's, and tiring
export const FOE = {
  pistol: { dmg: 8, burst: [1, 3], cd: [.6, 1.2], gap: .28, sp: .03, rng: 38 }, kedr: { dmg: 5, burst: [4, 8], cd: [1, 1.8], gap: .08, sp: .042, rng: 36 }, pump: { dmg: 4.2, burst: [1, 1], cd: [1.3, 2.1], gap: .9, sp: .034, pel: 7, rng: 22 },
  ak: { dmg: 7, burst: [3, 6], cd: [.9, 1.7], gap: .11, sp: .036, rng: 60 }, svd: { dmg: 26, burst: [1, 1], cd: [2.4, 3.6], gap: 1, sp: .012, rng: 120 },
};
export const falloff = (G, d) => !G || d <= G.near ? 1 : d >= G.far ? G.min : 1 - (1 - G.min) * (d - G.near) / (G.far - G.near);
const cl = (v, a, b) => v < a ? a : v > b ? b : v, ss = u => (u = cl(u, 0, 1), u * u * (3 - 2 * u)), mix = (a, b, k) => [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k];
const nrm = v => { const l = Math.hypot(v[0], v[1], v[2]) || 1; return [v[0] / l, v[1] / l, v[2] / l]; }, crs = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
// a rotation from where its three axes point
function basis(X, Y, Z) { const t = X[0] + Y[1] + Z[2]; let q; if (t > 0) { const s = Math.sqrt(t + 1) * 2; q = [(Y[2] - Z[1]) / s, (Z[0] - X[2]) / s, (X[1] - Y[0]) / s, s / 4]; } else if (X[0] > Y[1] && X[0] > Z[2]) { const s = Math.sqrt(1 + X[0] - Y[1] - Z[2]) * 2; q = [s / 4, (Y[0] + X[1]) / s, (Z[0] + X[2]) / s, (Y[2] - Z[1]) / s]; } else if (Y[1] > Z[2]) { const s = Math.sqrt(1 + Y[1] - X[0] - Z[2]) * 2; q = [(Y[0] + X[1]) / s, s / 4, (Z[1] + Y[2]) / s, (Z[0] - X[2]) / s]; } else { const s = Math.sqrt(1 + Z[2] - X[0] - Y[1]) * 2; q = [(Z[0] + X[2]) / s, (Z[1] + Y[2]) / s, s / 4, (X[1] - Y[0]) / s]; } return q; }
// The wrist goes where the palm has to be; half of the twist is taken by the forearm, as in a real arm.
const PALM = [.078, .022];
function hand(a, up, lo, h, palm, X, Y, pole, w) {
  X = nrm(X); const d = dot(Y, X); Y = nrm([Y[0] - X[0] * d, Y[1] - X[1] * d, Y[2] - X[2] * d]); const Z = crs(X, Y), s = a.sc, T = [0, 1, 2].map(i => palm[i] - (X[i] * PALM[0] + Y[i] * PALM[1]) * s); a.ik(up, lo, h, T, pole, w);
  const g = a.G(h), Q = basis(X, Y, Z), D = qmul([0, 0, 0, 1], Q, [-g[0], -g[1], -g[2], g[3]]), E = a.P(lo), W = a.P(h), ax = nrm([W[0] - E[0], W[1] - E[1], W[2] - E[2]]); let tw = 2 * Math.atan2(D[0] * ax[0] + D[1] * ax[1] + D[2] * ax[2], D[3]); if (tw > Math.PI) tw -= 2 * Math.PI; if (tw < -Math.PI) tw += 2 * Math.PI;
  a.turn(lo, qaxis(ax[0], ax[1], ax[2], tw * .5 * w)); if (w > .99) { a.setG(h, Q); return; } const c = a.G(h), k = c[0] * Q[0] + c[1] * Q[1] + c[2] * Q[2] + c[3] * Q[3] < 0 ? -w : w, q = [0, 1, 2, 3].map(i => c[i] * (1 - w) + Q[i] * k), l = Math.hypot(...q); a.setG(h, q.map(v => v / l));
}
// Where the front hand travels while reloading: magazine, pouch, magazine, back. Returns [place on the gun or null for the pouch, how far along]
function route(G, u, long) { const mag = long ? [G.g[0] + .12, G.g[1] - .035] : [G.g[0], G.g[1] - .075]; if (u < .16) return [mag, ss(u / .16), 0]; if (u < .38) return [mag, 1, ss((u - .16) / .2)]; if (u < .62) return [mag, 1, 1 - ss((u - .4) / .2)]; if (u < .78) return [mag, 1, 0]; return [mag, 1 - ss((u - .78) / .2), 0]; }
// a: person, v: the weapon, S: { aim 0..1, rec 0..1 recoil, rel 0..1 or -1, pump 0..1, sw 0..1 being drawn }, D: where it points, still: not walking anywhere
export function wield(a, v, D, S) {
  const G = GUNS[v.k], long = !!G.b, s = a.sc, fx = Math.sin(a.yaw), fz = Math.cos(a.yaw), rt = [-fz, 0, fx], w = ss(S.aim || 0), rel = S.rel >= 0 ? S.rel : -1, busy = !!(a.ac || a.rag), up = [0, 1, 0]; v.hide = 0; v.fixed = 1;
  if (!long && w < .02 && rel < 0 || busy) { /* carried in one hand, arm hanging */
    const h = a.P(B.rhand), e = a.P(B.rfarm), d = nrm([h[0] - e[0], h[1] - e[1], h[2] - e[2]]), F = nrm(long ? [fx * .5 + d[0] * .5, -.55, fz * .5 + d[2] * .5] : d); let R = [-F[2], 0, F[0]]; const l = Math.hypot(R[0], R[2]); R = l < .12 ? rt : [R[0] / l, 0, R[2] / l]; if (dot(R, rt) < 0) R = R.map(q => -q); const U = crs(R, F), P = [0, 1, 2].map(i => h[i] + d[i] * .08 * s); set(v, G, F, U, R, P, S); a.gR = 1; return; }
  D = nrm(D); const lean = Math.asin(cl(D[1], -1, 1));
  if (w > .02) { a.turn(B.spine2, qaxis(rt[0], 0, rt[2], cl(lean, -1, .8) * w * .5)); if (long) { a.turn(B.spine1, qaxis(0, 1, 0, -.42 * w)); a.turn(B.head, qaxis(0, 1, 0, .42 * w)); a.turn(B.head, qaxis(fx, 0, fz, .2 * w)); a.turn(B.head, qaxis(rt[0], 0, rt[2], -.12 * w)); } else a.turn(B.spine1, qaxis(0, 1, 0, -.12 * w)); }
  const S2 = a.P(B.ruarm);
  // low: muzzle down and across the body, both hands on it. high: butt in the shoulder, or the pistol out in front of the eyes
  const low = nrm([fx * .62 - rt[0] * .5, -.52, fz * .62 - rt[2] * .5]); let F = w > .98 ? D : nrm(mix(low, D, w)); const rec = S.rec || 0; let tip = rec * (long ? .05 : .13) + (rel >= 0 ? Math.sin(Math.min(1, rel * 1.25) * Math.PI) ** .6 * (long ? .3 : .22) : 0); if (S.sw) tip -= S.sw * 1.1;
  let R = nrm([-F[2], 0, F[0]]), U = crs(R, F); if (tip) { const c = Math.cos(tip), q = Math.sin(tip); F = nrm([F[0] * c + U[0] * q, F[1] * c + U[1] * q, F[2] * c + U[2] * q]); U = crs(R, F); } const roll = (1 - w) * (long ? -.35 : 0) + (rel >= 0 ? Math.sin(cl(rel * 1.2, 0, 1) * Math.PI) ** .7 * (long ? -.5 : -.35) : 0); if (roll) { const c = Math.cos(roll), q = Math.sin(roll), u = U; U = [0, 1, 2].map(i => u[i] * c + R[i] * q); R = crs(F, U); }
  let P; const back = rec * G.push; if (long) { const but = [0, 1, 2].map(i => S2[i] - rt[i] * .055 * s + up[i] * (.075 * w - .13 * (1 - w)) * s + [fx, 0, fz][i] * (.045 * w + .06 * (1 - w)) * s), gx = G.g[0] - G.b[0], gy = G.g[1] - G.b[1]; P = [0, 1, 2].map(i => but[i] + F[i] * (gx - back) + U[i] * gy); } else { const N = [S2[0] - rt[0] * .155 * s, S2[1] + .045 * s, S2[2] - rt[2] * .155 * s], out = [0, 1, 2].map(i => N[i] + F[i] * (.47 - back) * s), chest = [0, 1, 2].map(i => N[i] + [fx, 0, fz][i] * .27 * s - up[i] * .17 * s); P = mix(chest, out, rel >= 0 ? w * .45 : w); }
  if (S.sw) { const hip = [0, 1, 2].map(i => a.gp[i] + rt[i] * .17 - [fx, 0, fz][i] * .06 + up[i] * .05); P = mix(P, hip, ss(S.sw)); }
  // right hand: fingers round the grip, forefinger side up
  const c = Math.cos(G.rk), q = Math.sin(G.rk), X = [0, 1, 2].map(i => F[i] * c - U[i] * q), hw = long ? 1 : Math.max(w, rel >= 0 ? 1 : 0); hand(a, B.ruarm, B.rfarm, B.rhand, P, X, R.map(k => -k), [S2[0] + rt[0] * .55 - fx * .12, S2[1] - .55, S2[2] + rt[2] * .55 - fz * .12], hw); a.gR = 1;
  // the weapon goes where the hand really got to, so it never floats
  const H = a.P(B.rhand), m = a.G(B.rhand), pal = [PALM[0] * s, PALM[1] * s, 0], tx = 2 * (m[1] * pal[2] - m[2] * pal[1]), ty = 2 * (m[2] * pal[0] - m[0] * pal[2]), tz = 2 * (m[0] * pal[1] - m[1] * pal[0]), K = [H[0] + pal[0] + m[3] * tx + m[1] * tz - m[2] * ty, H[1] + pal[1] + m[3] * ty + m[2] * tx - m[0] * tz, H[2] + pal[2] + m[3] * tz + m[0] * ty - m[1] * tx]; if (!long && hw < .98) { F = nrm(mix(nrm([H[0] - a.P(B.rfarm)[0], H[1] - a.P(B.rfarm)[1], H[2] - a.P(B.rfarm)[2]]), F, hw)); R = nrm([-F[2], 0, F[0]]); if (dot(R, rt) < 0) R = R.map(k => -k); U = crs(R, F); } set(v, G, F, U, R, K, S);
  // left hand: under the fore-end, or round the other hand on a pistol
  const L = a.P(B.luarm), on = (x, y, z) => [0, 1, 2].map(i => K[i] + F[i] * (x - G.g[0]) + U[i] * (y - G.g[1]) + R[i] * z); let T, Xl, Yl, lw = long ? 1 : hw; const fr = G.f || [G.g[0] + .035, G.g[1] - .012];
  T = long ? on(fr[0] - (S.pump || 0) * .1, fr[1] + .008, 0) : on(fr[0], fr[1], -.028); Xl = long ? [0, 1, 2].map(i => F[i] * .42 + R[i] * .66 + U[i] * .34) : [0, 1, 2].map(i => F[i] * .86 + R[i] * .42 - U[i] * .22); Yl = long ? [0, 1, 2].map(i => U[i] * .92 + R[i] * .15) : R;
  if (rel >= 0) { const pou = [0, 1, 2].map(i => a.gp[i] - rt[i] * .16 + [fx, 0, fz][i] * .13 + up[i] * .06), [mg, k, z] = route(G, rel, long); T = mix(mix(T, G.shell ? on(G.g[0] + .17, G.g[1] + .0, 0) : on(mg[0], mg[1], 0), k), pou, z); Xl = mix(Xl, [fx, -.35, fz], z); Yl = mix(Yl, rt, z); }
  hand(a, B.luarm, B.lfarm, B.lhand, T, Xl, Yl, [L[0] - rt[0] * .4 + fx * .15, L[1] - .7, L[2] - rt[2] * .4 + fz * .15], lw); a.gL = rel >= 0 ? .75 : 1;
}
function set(v, G, F, U, R, P, S) { v.F = F; v.U = U; v.R = R; const x = G.g[0], y = G.g[1]; v.x = P[0] - F[0] * x - U[0] * y; v.y = P[1] - F[1] * x - U[1] * y; v.z = P[2] - F[2] * x - U[2] * y; S.mz = at(v, G.m); S.ej = at(v, G.e); }
const at = (v, p) => [0, 1, 2].map(i => [v.x, v.y, v.z][i] + v.F[i] * p[0] + v.U[i] * p[1]);
// one arm out of a car window: side -1 is the driver's left, 1 the right; T is where the hand should be
export function oneHand(a, v, D, S, side, T) {
  const G = GUNS[v.k], F = nrm(D); let R = nrm([-F[2], 0, F[0]]), U = crs(R, F); const tip = (S.rec || 0) * .12, c = Math.cos(tip), q = Math.sin(tip), f = [0, 1, 2].map(i => F[i] * c + U[i] * q); U = crs(R, f); const L = side < 0, up = L ? B.luarm : B.ruarm, s = a.P(up), k = Math.cos(G.rk), z = Math.sin(G.rk), X = [0, 1, 2].map(i => f[i] * k - U[i] * z), l = Math.hypot(T[0] - s[0], T[1] - s[1], T[2] - s[2]), m = .56 * a.sc, P = l > m ? mix(s, T, m / l) : T;
  hand(a, up, up + 1, up + 2, P, X, L ? R : R.map(e => -e), [s[0] + R[0] * side * .3, s[1] - .6, s[2] + R[2] * side * .3], 1); const H = a.P(up + 2), W = [0, 1, 2].map(i => H[i] + X[i] * PALM[0] * a.sc + (L ? R[i] : -R[i]) * PALM[1] * a.sc); v.hide = 0; v.fixed = 1; set(v, G, f, U, R, W, S); if (L) a.gL = 1; else a.gR = 1;
}
