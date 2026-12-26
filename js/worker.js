// Geometry worker: turns the packed OpenStreetMap city into GPU-ready vertex buffers.
import earcut from '../vendor/earcut.js';
import { gunzip } from './net.js';
import { CityData, ihash, h01, FH } from './citydata.js';
let C;
const TS = 400;                       // building tile size (m)
// ---------- 32-byte "building" vertex writer ----------
class BW {
  constructor(n = 4096) { this.cap = n; this.b = new ArrayBuffer(n * 32); this.v(); this.n = 0; this.ic = n * 2; this.i = new Uint32Array(this.ic); this.k = 0; this.f = []; this.see = false; this.ps = []; this.p0 = 0; this.b0 = null; this.ox = 0; this.oz = 0; this.bb = [1e9, 1e9, 1e9, -1e9, -1e9, -1e9]; }
  v() { this.i16 = new Int16Array(this.b); this.u16 = new Uint16Array(this.b); this.i8 = new Int8Array(this.b); this.u8 = new Uint8Array(this.b); }
  grow() { const b = new ArrayBuffer(this.cap * 64); new Uint8Array(b).set(this.u8); this.b = b; this.cap *= 2; this.v(); }
  // S = shared attribute state {style,nb,nf,flag,seed,len,H,base,c:[r,g,b,a],r:[r,g,b,a]}
  vert(x, y, z, nx, ny, nz, kind, u, w, S) {
    if (this.n >= this.cap) this.grow();
    const o = this.n * 32, h = o >> 1, bb = this.bb;
    this.i16[h] = Math.round((x - this.ox) * 50); this.i16[h + 1] = Math.round((y - 100) * 50); this.i16[h + 2] = Math.round((z - this.oz) * 50); this.u16[h + 3] = S.seed;
    this.i8[o + 8] = nx * 127; this.i8[o + 9] = ny * 127; this.i8[o + 10] = nz * 127; this.i8[o + 11] = kind;
    this.i16[h + 6] = Math.max(-32768, Math.min(32767, Math.round(u * 50))); this.i16[h + 7] = Math.max(-32768, Math.min(32767, Math.round(w * 50)));
    this.u8[o + 16] = S.style; this.u8[o + 17] = S.nb; this.u8[o + 18] = S.nf; this.u8[o + 19] = S.flag;
    this.u16[h + 10] = Math.min(65535, Math.round(S.len * 50)); this.u16[h + 11] = Math.min(65535, Math.round(S.H * 50));
    this.u8.set(S.c, o + 24); this.u8.set(S.r, o + 28);
    if (x < bb[0]) bb[0] = x; if (y < bb[1]) bb[1] = y; if (z < bb[2]) bb[2] = z; if (x > bb[3]) bb[3] = x; if (y > bb[4]) bb[4] = y; if (z > bb[5]) bb[5] = z;
    return this.n++;
  }
  tri(a, b, c) { if (this.see) { this.f.push(a, b, c); return; } if (this.k + 3 > this.ic) { const i = new Uint32Array(this.ic * 2); i.set(this.i); this.i = i; this.ic *= 2; } this.i[this.k++] = a; this.i[this.k++] = b; this.i[this.k++] = c; }
  // planar triangle with automatic upward/outward winding given desired normal n
  face(P, n, kind, S, uv) { // railings (kind 4) are see-through and drawn after everything solid
    this.see = kind === 4;
    const id = P.map((p, q) => this.vert(p[0], p[1], p[2], n[0], n[1], n[2], kind, uv ? uv[q][0] : p[0] - this.ox, uv ? uv[q][1] : p[2] - this.oz, S));
    const [a, b, c] = P, ux = b[0] - a[0], uy = b[1] - a[1], uz = b[2] - a[2], vx = c[0] - a[0], vy = c[1] - a[1], vz = c[2] - a[2];
    const d = (uy * vz - uz * vy) * n[0] + (uz * vx - ux * vz) * n[1] + (ux * vy - uy * vx) * n[2];
    for (let q = 2; q < id.length; q++) d >= 0 ? this.tri(id[0], id[q - 1], id[q]) : this.tri(id[0], id[q], id[q - 1]); this.see = false;
  }
  // pieces: runs of the index list with a box of their own, so that a view or a shadow only takes what it can see
  part(end) { if (this.k > this.p0) { this.ps.push(this.p0, this.k - this.p0, ...this.bb); } const b = this.bb, a = this.b0; if (a) for (let i = 0; i < 3; i++) { b[i] = Math.min(b[i], a[i]); b[i + 3] = Math.max(b[i + 3], a[i + 3]); } this.p0 = this.k; if (end) { this.b0 = null; return; } this.b0 = b; this.bb = [1e9, 1e9, 1e9, -1e9, -1e9, -1e9]; }
  idx() { const o = new Uint32Array(this.k + this.f.length); o.set(this.i.subarray(0, this.k)); o.set(this.f, this.k); return o; }
  done() { return { v: this.b.slice(0, this.n * 32), i: this.idx(), nf: this.f.length, bb: this.bb, ps: this.ps.length > 8 ? new Float32Array(this.ps) : null, o: [this.ox, this.oz] }; }
}
// ---------- building record reader ----------
function* solids(cx, cz) {
  const b = C.s.b, X0 = C.X0 + cx * C.CS, Z0 = C.Z0 + cz * C.CS; let p = C.s.bi[cx + cz * C.NX], k = b[p++];
  while (k--) {
    const s = { style: b[p], part: b[p + 1], base: 100 + b[p + 2] / 100, mn: b[p + 3] / 100, H: b[p + 4] / 100, rs: b[p + 5], rh: b[p + 6] / 100, lv: b[p + 7] / 10, seed: (b[p + 8] + 32768) & 65535 };
    if (s.H < 0) s.H += 655.36;
    const w = b[p + 9] + 32768, r = b[p + 11] + 32768; s.c = [w >> 8, w & 255, b[p + 10]]; s.r = [r >> 8, r & 255, b[p + 12]]; s.rd = b[p + 13]; s.ori = b[p + 14]; p += 15;
    let n = b[p++]; s.rings = []; s.fl = [];
    while (n--) { const m = b[p++], a = new Float64Array(m * 2); for (let i = 0; i < m; i++) { a[2 * i] = X0 + b[p + 2 * i] / 50; a[2 * i + 1] = Z0 + b[p + 2 * i + 1] / 50; } p += 2 * m; s.rings.push(a); s.fl.push(b.subarray(p, p + m)); p += m; }
    n = b[p++]; s.ins = [];
    while (n--) { const h = b[p] / 100; let q = b[p + 1]; p += 2; const P = []; while (q--) { let nr = b[p++]; const R = []; while (nr--) { const m = b[p++], a = new Float64Array(m * 2); for (let i = 0; i < m; i++) { a[2 * i] = X0 + b[p + 2 * i] / 50; a[2 * i + 1] = Z0 + b[p + 2 * i + 1] / 50; } p += 2 * m; R.push(a); } P.push(R); } s.ins.push([h, P]); }
    landmark(s); if (s.style === 11 && s.H > 4.6) s.style = 8; // rows of lock-ups are one floor high
    if (s.rs && s.H < 9 && s.style !== 9 && s.style !== 12 && !s.scan) s.rh = Math.min(s.rh, s.H * .36); // a small house is mostly wall, not roof
    s.eave = s.H - (s.rs ? s.rh : 0); if (!(s.eave >= s.mn + .05)) s.eave = s.mn + (s.rs === 0 ? .1 : 0);
    s.nf = Math.max(1, Math.min(250, Math.round(s.eave / FH[s.style]))); if (s.lv && s.style !== 9 && Math.abs(s.lv - s.nf) <= 2 && s.eave / s.lv > 2.5 && s.eave / s.lv < 5.6) s.nf = Math.max(1, Math.round(s.lv - (s.rs > 1 && s.rh > 2.5 ? .4 : 0)));
    yield s;
  }
}
// the buildings of one square in four groups by quarter; false marks the end of a group
function* quarters(cx, cz) { const mx = C.X0 + (cx + .5) * C.CS, mz = C.Z0 + (cz + .5) * C.CS, Q = [[], [], [], []]; for (const s of solids(cx, cz)) { if (onRoad(s)) continue; const r = s.rings[0]; let x = 0, z = 0; for (let i = 0; i < r.length; i += 2) { x += r[i]; z += r[i + 1]; } Q[(x * 2 / r.length > mx ? 1 : 0) + (z * 2 / r.length > mz ? 2 : 0)].push(s); } for (const q of Q) if (q.length) { yield* q; yield false; } }
// colour discipline and hand-made corrections for the famous places
const tame = (c, k, mx) => { if (!(c[0] >= c[1] - 6 && c[1] >= c[2] - 12)) mx *= .52; const l = c[0] * .3 + c[1] * .59 + c[2] * .11, m = Math.max(...c), n = Math.min(...c), sat = m ? (m - n) / m : 0, t = sat > mx ? mx / sat * k + (1 - k) * .0 + .0 : 1; return c.map(v => Math.max(8, Math.min(236, l + (v - l) * t))); };
// Moscow's real limewash palette: whatever colour the map gives is drawn towards the nearest of these, a little different on every house
const LIME = [[226, 214, 188], [222, 198, 150], [214, 184, 132], [228, 222, 208], [212, 176, 156], [206, 188, 172], [188, 198, 178], [186, 198, 206], [216, 206, 190], [198, 170, 140]];
const paint = s => { const c = tame(s.c, 1, .34), h = s.seed, l0 = c[0] * .3 + c[1] * .59 + c[2] * .11; if (s.style > 5) { const g = l0 * .96; return c.map((v, i) => Math.min(225, g + (v - g) * .4) * [1.02, 1, .97][i]); } if (l0 < 70) return c; let b = 0, bd = 1e9; LIME.forEach((q, i) => { const l = q[0] * .3 + q[1] * .59 + q[2] * .11, k = l / Math.max(l0, 60), d = Math.hypot(c[0] * k - q[0], c[1] * k - q[1], c[2] * k - q[2]) + (h * (i + 3) * 7 % 23); if (d < bd) { bd = d; b = i; } }); const q = LIME[b], m = .93 + (h % 13) * .011; return c.map((v, i) => Math.min(238, (v * .3 + q[i] * .7) * m)); };
const TOWERS = [[-75, -391], [150, -170], [-280, -142], [-72, 185], [-390, -170], [-468, 118], [-420, 205], [215, -20], [185, 95], [95, 160], [165, -245], [40, -470], [-190, -330], [-330, -35], [-395, 60], [-160, 195], [20, 190], [165, -115], [122, -195]];
const KWALL = [263, 142, 188, 145, 83, 155, -4, 167, -72, 185, -239, 257, -338, 325, -408, 224, -394, 179, -330, -35, -290, -145, -155, -460, -79, -398, 147, -167, 205, -18, 263, 142], onWall = (x, z) => { for (let i = 0; i + 3 < KWALL.length; i += 2) { const ax = KWALL[i], az = KWALL[i + 1], dx = KWALL[i + 2] - ax, dz = KWALL[i + 3] - az, t = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz))); if (Math.hypot(ax + dx * t - x, az + dz * t - z) < 20) return true; } return false; };
const SCANS = [[256, -166, 42], [146.8, -167.2, 7], [156.6, -178.1, 6], [159, -164.3, 5], [263, 142, 4.5], [-338, 325, 6]];
function landmark(s) {
  const r = s.rings[0]; let x = 0, z = 0; for (let i = 0; i < r.length; i += 2) { x += r[i]; z += r[i + 1]; } x /= r.length / 2; z /= r.length / 2; s.cx = x; s.cz = z;
  for (const q of SCANS) if (Math.hypot(x - q[0], z - q[1]) < q[2]) s.scan = 1;                       // drawn from a real model instead; the walls still stop people
  let rad = 0; for (let i = 0; i < r.length; i += 2) rad = Math.max(rad, Math.hypot(r[i] - x, r[i + 1] - z)); const gold = GOLD(s.r) && (s.rs === 5 || s.rs === 6 || rad < 13); if (!gold && GOLD(s.r)) s.r = [122, 84, 66]; if (Math.hypot(x - 256, z + 166) < 42) { s.style = 9; s.basil = 1; s.c = s.mn > 14 && (s.seed & 3) === 0 ? [206, 196, 178] : [146, 62, 46]; if (s.rs !== 5 && s.rs !== 6) s.r = [52, 104, 66]; return; }
  { const [R, G, B] = s.c; if (!(gold && s.rs && s.r[2] < 60) && R > G * 1.5 && R > B * 1.5 && s.c[0] > 150 && x > -560 && x < 280 && z > -520 && z < 345) { let n = 0; for (let i = 0; i < r.length; i += 2) if (onWall(r[i], r[i + 1])) n++; if (n > r.length * .3) { for (const f of s.fl) for (let i = 0; i < f.length; i++) if (f[i] !== 3) f[i] = 2; s.style = 12; s.c = [212, 108, 80]; if (s.rs) s.r = [46, 84, 62]; return; } } }
  if (Math.hypot(x - 58, z + 303) < 17 && s.H < 16) { s.style = 9; for (const f of s.fl) f.fill(2); s.c = s.mn > 8 ? [58, 30, 32] : s.mn > 2.6 && s.H - s.mn < .9 ? [70, 34, 34] : [112, 54, 50]; s.r = [96, 46, 44]; return; }
  if (s.rs === 8 && s.H < 5 && Math.hypot(x - 54, z + 300) < 90) { s.style = 9; s.stand = 1; s.c = [150, 138, 130]; s.r = [158, 148, 140]; return; }
  for (const t of TOWERS) if (Math.hypot(x - t[0], z - t[1]) < 18 && (!gold || !s.rs)) { let R = 0; for (let i = 0; i < r.length; i += 2) R = Math.max(R, Math.hypot(r[i] - x, r[i + 1] - z)); if (R > 2.2) { s.style = 12; s.c = [212, 108, 80]; if (s.H - s.mn < 9 || R < 6.5) for (const f of s.fl) f.fill(2); if (s.rs) s.r = [46, 84, 62]; } else { s.style = 9; s.c = [214, 206, 190]; s.r = [200, 194, 180]; } return; }
  s.c = paint(s); if (!gold) s.r = tame(s.r, 1, .34).map(v => v * .84); if (gold) return;
  const red = s.c[0] > s.c[2] * 1.45 && s.c[0] > s.c[1] * 1.25; if (red && x > -560 && x < 260 && z > -520 && z < 330 && s.style !== 4) { let d = 1e9; for (const t of TOWERS) d = Math.min(d, Math.hypot(x - t[0], z - t[1])); if (d < 45 || s.style === 9) { s.style = 12; s.c = [212, 108, 80]; if (s.rs) s.r = [46, 84, 62]; } }
}
const flat = R => { const v = [], h = []; for (const r of R) { if (v.length) h.push(v.length / 2); for (let i = 0; i < r.length; i++) v.push(r[i]); } return [v, h]; };
function cap(w, R, y, S, kind = 1) {
  const [v, h] = flat(R); if (v.length < 6) return; const t = earcut(v, h), o = w.n;
  for (let i = 0; i < v.length; i += 2) w.vert(v[i], y, v[i + 1], 0, 1, 0, kind, v[i] - w.ox, v[i + 1] - w.oz, S);
  for (let i = 0; i < t.length; i += 3) { const a = t[i], b = t[i + 1], c = t[i + 2], d = (v[2 * b] - v[2 * a]) * (v[2 * c + 1] - v[2 * a + 1]) - (v[2 * b + 1] - v[2 * a + 1]) * (v[2 * c] - v[2 * a]); d > 0 ? w.tri(o + a, o + c, o + b) : w.tri(o + a, o + b, o + c); }
}
// ring of polygons whose outer edge is at y0 and holes at y1 → sloped roof band
function band(w, outer, inner, y0, y1, S) {
  // triangulate outer minus inner polygons
  const R = [outer[0], ...outer.slice(1)], lv = []; for (const r of R) for (let i = 0; i < r.length; i += 2) lv.push(y0);
  for (const P of inner) { R.push(P[0]); for (let i = 0; i < P[0].length; i += 2) lv.push(y1); }
  const [v, h] = flat(R), t = earcut(v, h);
  for (let i = 0; i < t.length; i += 3) {
    let P = [t[i], t[i + 1], t[i + 2]].map(k => [v[2 * k], lv[k], v[2 * k + 1]]);
    const [a, b, c] = P, ux = b[0] - a[0], uy = b[1] - a[1], uz = b[2] - a[2], vx = c[0] - a[0], vy = c[1] - a[1], vz = c[2] - a[2];
    let nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx, l = Math.hypot(nx, ny, nz); if (l < 1e-7) continue; if (ny < 0) l = -l; nx /= l; ny /= l; nz /= l;
    const g = Math.hypot(nx, nz); let uv; if (g > .05) { const dx = nx / g, dz = nz / g; uv = P.map(p => [(p[0] - w.ox) * -dz + (p[2] - w.oz) * dx, (p[1] - y0) / Math.max(.2, g)]); }
    w.face(P, [nx, ny, nz], 1, S, uv);
  }
  for (const P of inner) for (let k = 1; k < P.length; k++) cap(w, [P[k]], y1, S);
}
const clip = (poly, a, b, c) => { // keep a*x+b*z<=c
  const o = []; for (let i = 0; i < poly.length; i++) { const p = poly[i], q = poly[(i + 1) % poly.length], dp = a * p[0] + b * p[1] - c, dq = a * q[0] + b * q[1] - c; if (dp <= 0) o.push(p); if (dp < 0 && dq > 0 || dp > 0 && dq < 0) { const t = dp / (dp - dq); o.push([p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t]); } } return o;
};
function obb(r) {
  let best = null; const n = r.length / 2;
  for (let i = 0; i < n; i++) { const j = (i + 1) % n; let dx = r[2 * j] - r[2 * i], dz = r[2 * j + 1] - r[2 * i + 1]; const l = Math.hypot(dx, dz); if (l < .5) continue; dx /= l; dz /= l; let a0 = 1e9, a1 = -1e9, b0 = 1e9, b1 = -1e9; for (let k = 0; k < n; k++) { const a = r[2 * k] * dx + r[2 * k + 1] * dz, b = -r[2 * k] * dz + r[2 * k + 1] * dx; a0 = Math.min(a0, a); a1 = Math.max(a1, a); b0 = Math.min(b0, b); b1 = Math.max(b1, b); } const A = (a1 - a0) * (b1 - b0); if (!best || A < best.A - .01) best = { A, dx, dz, a0, a1, b0, b1 }; }
  if (!best) return null; const o = best; if (o.a1 - o.a0 < o.b1 - o.b0) return { A: o.A, dx: -o.dz, dz: o.dx, a0: o.b0, a1: o.b1, b0: -o.a1, b1: -o.a0 }; return o;
}
const GOLD = c => c[0] > 150 && c[1] > 110 && c[2] < 90 && c[0] - c[2] > 100;
function roofMat(s) { // material id for roofs
  if (s.basil && (s.rs === 5 || s.rs === 6)) return 6 + (ihash(Math.round(s.cx * 3), Math.round(s.cz * 3), 1) % 8);
  if (s.rs === 5 || s.rs === 6 || s.rs === 9 && s.style === 9) return GOLD(s.r) ? 3 : 4; if (GOLD(s.r) && s.style === 9) return 3;
  if (s.style === 6 && s.rs) return 5; if (s.rs === 0) return 0; if (s.r[0] > s.r[2] * 1.7 && s.r[0] > 90 && s.r[1] < s.r[0] * .72) return 2; return 1;
}
function wallState(s, r, e, L, fl) { return { style: s.style, nb: Math.max(1, Math.min(255, Math.round(L / (s.style === 6 ? 3 : 3.2)))), nf: s.nf, flag: (fl & 3) | (Math.min(e + r * 7, 31) << 2) | (s.mn > .5 ? 128 : 0), seed: s.seed, len: L, H: s.eave, c: [...s.c, 0], r: [...s.r, 0] }; }
function roof(w, s, y0, walls) {
  const S = { style: roofMat(s), nb: 0, nf: 0, flag: 0, seed: s.seed, len: 0, H: s.eave, c: [...s.r, 0], r: [...s.r, 0] }, W = { ...S, style: 10, c: [...s.c, 0] }, yb = y0 + s.eave, R = s.rings, rh = s.rh;
  const rs = s.rs, r0 = R[0], pts = []; for (let i = 0; i < r0.length; i += 2) pts.push([r0[i], r0[i + 1]]);
  if (rs === 0 || rh < .15) return cap(w, R, yb, S);
  if (rs === 1) { let prev = [R], y = 0; for (const [h, P] of s.ins) { for (const o of prev) { const inn = P.filter(q => inside(o[0], q[0][0], q[0][1])); band(w, o, inn, yb + y, yb + h, S); } prev = P; y = h; } for (const o of prev) cap(w, o, yb + y, S); return; }
  if (rs === 4 || rs === 5 || rs === 6 || rs === 9) { // surfaces of revolution / pyramids around the centroid
    let cx = 0, cz = 0; for (const p of pts) { cx += p[0]; cz += p[1]; } cx /= pts.length; cz /= pts.length;
    const prof = rs === 5 ? [...Array(9)].map((_, i) => { const a = i / 8 * Math.PI / 2; return [Math.cos(a), Math.sin(a)]; }) : rs === 6 ? [[1, 0], [1.18, .08], [1.3, .17], [1.33, .26], [1.27, .36], [1.12, .46], [.9, .555], [.64, .645], [.4, .73], [.22, .81], [.11, .89], [.035, 1]] : [[1, 0], [0, 1]];
    const n = pts.length, sm = n > 6 && rs !== 4, seg = [];
    let per = 0; for (let i = 0; i < n; i++) per += Math.hypot(pts[(i + 1) % n][0] - pts[i][0], pts[(i + 1) % n][1] - pts[i][1]);
    const rad = per / 6.283;
    for (let k = 0; k + 1 < prof.length; k++) { const [r1, h1] = prof[k], [r2, h2] = prof[k + 1]; let acc = 0;
      const slope = i => { const a = prof[Math.max(0, i - 1)], b = prof[Math.min(prof.length - 1, i + 1)]; const dr = (b[0] - a[0]) * rad, dh = (b[1] - a[1]) * rh, l = Math.hypot(dr, dh) || 1; return [dh / l, -dr / l]; };
      for (let i = 0; i < n; i++) { const a = pts[i], b = pts[(i + 1) % n], el = Math.hypot(b[0] - a[0], b[1] - a[1]); const P = (p, r, h) => [cx + (p[0] - cx) * r, yb + rh * h, cz + (p[1] - cz) * r];
        const q = [P(a, r1, h1), P(b, r1, h1), P(b, r2, h2), P(a, r2, h2)]; if (r2 === 0) q.pop();
        let fx = (b[1] - a[1]) / el, fz = -(b[0] - a[0]) / el; if (fx * ((a[0] + b[0]) / 2 - cx) + fz * ((a[1] + b[1]) / 2 - cz) < 0) { fx = -fx; fz = -fz; }
        if (sm) { const o = w.n, N = (p, sl) => { let x = p[0] - cx, z = p[1] - cz, l = Math.hypot(x, z) || 1; return [x / l * sl[0], sl[1], z / l * sl[0]]; }, s1 = slope(k), s2 = slope(k + 1), nn = [N(a, s1), N(b, s1), N(b, s2), N(a, s2)];
          q.forEach((p, j) => w.vert(p[0], p[1], p[2], ...nn[j], 1, acc + (j === 1 || j === 2 ? el : 0), p[1] - yb, S)); const flip = (b[0] - a[0]) * (cz - a[1]) - (b[1] - a[1]) * (cx - a[0]) > 0; for (let j = 2; j < q.length; j++) flip ? w.tri(o, o + j, o + j - 1) : w.tri(o, o + j - 1, o + j);
        } else { const ap = Math.abs((cx - a[0]) * fx + (cz - a[1]) * fz) || .1, dh = (h2 - h1) * rh, dr = (r1 - r2) * ap, l = Math.hypot(dh, dr) || 1; w.face(q, [fx * dh / l, dr / l, fz * dh / l], 1, S, q.map((p, j) => [acc + (j === 1 || j === 2 ? el : 0), (p[1] - yb) * l / Math.max(.1, dh)])); }
        acc += el; } }
    return;
  }
  const o = obb(r0); if (!o) return cap(w, R, yb, S);
  let ax = o.dx, az = o.dz, D = (o.b1 - o.b0) / 2, E = (o.a1 - o.a0) / 2, cx = (o.a0 + o.a1) / 2 * o.dx - (o.b0 + o.b1) / 2 * o.dz, cz = (o.a0 + o.a1) / 2 * o.dz + (o.b0 + o.b1) / 2 * o.dx;
  if (s.ori === 1) { const t = ax; ax = -az; az = t; const q = D; D = E; E = q; }
  const bx = -az, bz = ax; let planes; // height = k - (nx*x+nz*z)
  const pl = (nx, nz, sl, D_) => ({ gx: nx * sl, gz: nz * sl, k: sl * (D_ + nx * cx + nz * cz) });
  if (rs === 2) planes = [pl(bx, bz, rh / D, D), pl(-bx, -bz, rh / D, D)];
  else if (rs === 3) { const e = Math.min(1, D / E * .9); planes = [pl(bx, bz, rh / D, D), pl(-bx, -bz, rh / D, D), pl(ax, az, rh / (E * e), E), pl(-ax, -az, rh / (E * e), E)]; }
  else if (rs === 8) { let a = s.rd >= 0 ? s.rd * Math.PI / 180 : null, dx = a === null ? bx : Math.sin(a), dz = a === null ? bz : -Math.cos(a), hi = -1e9, lo = 1e9; for (const p of pts) { const t = p[0] * dx + p[1] * dz; hi = Math.max(hi, t); lo = Math.min(lo, t); } const sl = rh / Math.max(.5, hi - lo); planes = [{ gx: dx * sl, gz: dz * sl, k: hi * sl }];
    if (s.stand) { // rows of granite seating
      const n = Math.max(3, Math.min(14, Math.round(rh / .36))), st = (hi - lo) / n, T = { ...S, style: 9, c: [...s.c, 0], r: [...s.r, 0] }; for (let i = 0; i < n; i++) { const a = hi - i * st, y = yb + (i + 1) * rh / n, h = rh / n; let q = clip(clip(pts, dx, dz, a), -dx, -dz, -(a - st)); if (q.length < 3) continue; cap(w, [new Float64Array(q.flat())], y, S); q = clip(pts, dx, dz, a); for (let k = 0; k < q.length; k++) { const A = q[k], B = q[(k + 1) % q.length], L = Math.hypot(B[0] - A[0], B[1] - A[1]); if (L < .05 || Math.abs(A[0] * dx + A[1] * dz - a) > .01 || Math.abs(B[0] * dx + B[1] * dz - a) > .01) continue; w.face([[A[0], y - h, A[1]], [B[0], y - h, B[1]], [B[0], y, B[1]], [A[0], y, A[1]]], [dx, 0, dz], 2, W, [[0, 0], [L, 0], [L, h], [0, h]]); } }
    } }
  else { planes = []; const n = 7; for (let i = 0; i < n; i++) { const t = -1 + (2 * i + 1) / n, d = t * D, h = rh * Math.sqrt(1 - t * t), g = rh * t / D / Math.sqrt(1 - t * t); planes.push({ gx: bx * g, gz: bz * g, k: h + g * (d + bx * cx + bz * cz) }); } }
  if (s.stand) { const p = planes[0], n = pts.length; for (let i = 0; i < n; i++) { const a = pts[i], b = pts[(i + 1) % n], L = Math.hypot(b[0] - a[0], b[1] - a[1]); if (L < .05) continue; const h = q => Math.max(0, p.k - p.gx * q[0] - p.gz * q[1]), m = Math.max(1, Math.min(40, Math.ceil(Math.abs(h(a) - h(b)) / .36))); for (let k = 0; k < m; k++) { const P = [a[0] + (b[0] - a[0]) * k / m, a[1] + (b[1] - a[1]) * k / m], Q = [a[0] + (b[0] - a[0]) * (k + 1) / m, a[1] + (b[1] - a[1]) * (k + 1) / m], t = Math.min(rh, Math.max(h(P), h(Q)) + (m > 1 ? 0 : .3)); if (t > .04) w.face([[P[0], yb, P[1]], [Q[0], yb, Q[1]], [Q[0], yb + t, Q[1]], [P[0], yb + t, P[1]]], [(b[1] - a[1]) / L, 0, -(b[0] - a[0]) / L], 2, W, [[0, 0], [L / m, 0], [L / m, t], [0, t]]); } } return; }
  const hAt = (x, z) => { let h = 1e9; for (const p of planes) h = Math.min(h, p.k - p.gx * x - p.gz * z); return Math.max(0, h); };
  planes.forEach((p, i) => { let q = pts; for (let j = 0; j < planes.length && q.length > 2; j++) if (j !== i) { const t = planes[j]; q = clip(q, t.gx - p.gx, t.gz - p.gz, t.k - p.k + 1e-7); } if (q.length < 3) return;
    const v = q.flat(), t = earcut(v), l = Math.hypot(p.gx, 1, p.gz), n = [p.gx / l, 1 / l, p.gz / l], g = Math.hypot(p.gx, p.gz) || 1, dx = p.gx / g, dz = p.gz / g;
    for (let k = 0; k < t.length; k += 3) { const P = [t[k], t[k + 1], t[k + 2]].map(m => [v[2 * m], yb + Math.max(0, p.k - p.gx * v[2 * m] - p.gz * v[2 * m + 1]), v[2 * m + 1]]); w.face(P, n, 1, S, P.map(a => [(a[0] - w.ox) * -dz + (a[2] - w.oz) * dx, (a[1] - yb) / Math.max(.15, g / l)])); } });
  // gable walls
  for (let i = 0, n = pts.length; i < n; i++) { const a = pts[i], b = pts[(i + 1) % n], L = Math.hypot(b[0] - a[0], b[1] - a[1]); if (L < .05) continue; const m = Math.max(1, Math.min(8, Math.ceil(L / 2.5))), nx = (b[1] - a[1]) / L, nz = -(b[0] - a[0]) / L; const ts = [0, 1]; for (let k = 1; k < m; k++) ts.push(k / m); if (rs === 2 || rs === 3) { const da = bx * (a[0] - cx) + bz * (a[1] - cz), db = bx * (b[0] - cx) + bz * (b[1] - cz); if (da * db < 0) ts.push(da / (da - db)); } ts.sort((p, q) => p - q);
    for (let k = 0; k + 1 < ts.length; k++) { const p = [a[0] + (b[0] - a[0]) * ts[k], a[1] + (b[1] - a[1]) * ts[k]], q = [a[0] + (b[0] - a[0]) * ts[k + 1], a[1] + (b[1] - a[1]) * ts[k + 1]], hp = hAt(...p), hq = hAt(...q); if (hp < .03 && hq < .03) continue; w.face([[p[0], yb, p[1]], [q[0], yb, q[1]], [q[0], yb + hq, q[1]], [p[0], yb + hp, p[1]]], [nx, 0, nz], 2, W, [[ts[k] * L, 0], [ts[k + 1] * L, 0], [ts[k + 1] * L, hq], [ts[k] * L, hp]]); } }
}
function inside(r, x, z) { let c = false; for (let i = 0, n = r.length / 2, j = n - 1; i < n; j = i++) { const xi = r[2 * i], zi = r[2 * i + 1], xj = r[2 * j], zj = r[2 * j + 1]; if (zi > z !== zj > z && x < (xj - xi) * (z - zi) / (zj - zi) + xi) c = !c; } return c; }

let SGM; function signsIn(tx, tz) { if (!SGM) { SGM = new Map(); const s = C.s.sign; for (let i = 0; i < s.length; i += 6) { const x = s[i] / 10, z = s[i + 1] / 10; for (let a = -1; a < 2; a += 2) for (let b = -1; b < 2; b += 2) { const k = Math.floor((x + a * 40 - C.X0) / TS) + 64 * Math.floor((z + b * 40 - C.Z0) / TS); let l = SGM.get(k); if (!l) SGM.set(k, l = []); if (!l.some(q => q.i === i / 6)) l.push({ i: i / 6, x, z }); } } } return SGM.get(tx + 64 * tz) || []; }
function buildTile(tx, tz) {
  const w = new BW(16384), segs = [], feet = [], sg = [], SG = signsIn(tx, tz); w.ox = C.X0 + (tx + .5) * TS; w.oz = C.Z0 + (tz + .5) * TS;
  for (let cz = tz * 2; cz < tz * 2 + 2; cz++) for (let cx = tx * 2; cx < tx * 2 + 2; cx++) { if (cx >= C.NX || cz >= C.NZ) continue;
    for (const s of quarters(cx, cz)) {
      if (!s) { w.part(); continue; } const y0 = s.base, top = y0 + s.eave, bot = s.mn > .5 ? y0 + s.mn : y0 - 4;
      s.rings.forEach((r, ri) => { const n = r.length / 2; for (let i = 0; i < n; i++) { const j = (i + 1) % n, ax = r[2 * i], az = r[2 * i + 1], bx = r[2 * j], bz = r[2 * j + 1], L = Math.hypot(bx - ax, bz - az), fl = s.scan ? 3 : s.fl[ri][i]; if (L < .04) continue;
        if (s.mn < 2.2) segs.push(ax, az, bx, bz, bot, y0 + s.H);
        if (s.mn < 1.5 && s.H > 3 && L > 3) for (const q of SG) if (!q.d && Math.abs((q.x - ax) * (bz - az) - (q.z - az) * (bx - ax)) / L < 1.6) { const t = ((q.x - ax) * (bx - ax) + (q.z - az) * (bz - az)) / L / L; if (t > -.02 && t < 1.02) { q.d = 1; sg.push(q.i, y0 + FH[s.style] * .83, FH[s.style]); } }
        if (fl === 3) continue; const S = wallState(s, ri, i, L, fl), nx = (bz - az) / L, nz = -(bx - ax) / L, o = w.n, v0 = bot - y0;
        w.vert(ax, bot, az, nx, 0, nz, 0, L, v0, S); w.vert(bx, bot, bz, nx, 0, nz, 0, 0, v0, S); w.vert(bx, top, bz, nx, 0, nz, 0, 0, s.eave, S); w.vert(ax, top, az, nx, 0, nz, 0, L, s.eave, S);
        w.tri(o, o + 2, o + 1); w.tri(o, o + 3, o + 2); } });
      if (!s.scan) { if (s.mn > .5) { const S = { style: 10, nb: 0, nf: 0, flag: 0, seed: s.seed, len: 0, H: 0, c: [...s.c.map(q => q * .8), 0], r: [0, 0, 0, 0] }, o = w.k; cap(w, s.rings, y0 + s.mn, S, 2); for (let k = o; k < w.k; k += 3) { const t = w.i[k]; w.i[k] = w.i[k + 1]; w.i[k + 1] = t; } }
      roof(w, s, y0);
      if (s.rs === 6 || s.rs === 5 && s.style === 9 || s.rs === 9 && s.style === 9 || s.rs === 4 && s.style === 9 && s.rh > 4) cross(w, s, y0); }
      if (s.mn < 2.2 && s.H > 1.5) { let a = 0; const r = s.rings[0]; const q = [s.rings.length, y0 + s.eave, y0 + s.H]; for (const R of s.rings) { q.push(R.length / 2); for (const v of R) q.push(v); } feet.push(q); }
    } }
  w.part(1); const m = w.done(), F = []; for (const q of feet) { F.push(q.length); for (const v of q) F.push(v); }
  return { ...m, segs: new Float32Array(segs), feet: new Float32Array(F), sg: new Float32Array(sg) };
}
function cross(w, s, y0) { // orthodox cross / spire finial
  const r = s.rings[0], n = r.length / 2; let cx = 0, cz = 0, rad = 0; for (let i = 0; i < n; i++) { cx += r[2 * i]; cz += r[2 * i + 1]; } cx /= n; cz /= n; for (let i = 0; i < n; i++) rad = Math.max(rad, Math.hypot(r[2 * i] - cx, r[2 * i + 1] - cz));
  if (s.rh < 1.2) return; const h = Math.min(4.5, Math.max(1.1, rad * .8 + s.rh * .12)), y = y0 + s.H - .1, t = h * .028, S = { style: 3, nb: 0, nf: 0, flag: 0, seed: 0, len: 0, H: 0, c: [255, 205, 80, 0], r: [255, 205, 80, 0] };
  box(w, cx, y + h / 2, cz, t, h / 2, t, S); box(w, cx, y + h * .66, cz, h * .24, t, t, S); box(w, cx, y + h * .85, cz, h * .12, t, t, S); box(w, cx, y + h * .36, cz, h * .15, t, t, S, 0, .35); box(w, cx, y, cz, t * 3.4, t * 3.4, t * 3.4, S);
}
// oriented box: half sizes; yaw = rotation about y (radians), roll about local z
function box(w, x, y, z, hx, hy, hz, S, yaw = 0, roll = 0, kind = 2, skip = 0) {
  const c = Math.cos(yaw), s = Math.sin(yaw), cr = Math.cos(roll), sr = Math.sin(roll), T = (a, b, d) => { const X = a * cr - b * sr, Y = a * sr + b * cr; return [X * c - d * s, Y, X * s + d * c]; };
  for (const [n, u, v] of [[[1, 0, 0], [0, 1, 0], [0, 0, 1]], [[-1, 0, 0], [0, 0, 1], [0, 1, 0]], [[0, 1, 0], [0, 0, 1], [1, 0, 0]], [[0, -1, 0], [1, 0, 0], [0, 0, 1]], [[0, 0, 1], [1, 0, 0], [0, 1, 0]], [[0, 0, -1], [0, 1, 0], [1, 0, 0]]]) {
    if (skip & 1 && n[1] < 0) continue; const N = T(...n), P = [], uv = [], hu = Math.abs(u[0]) * hx + Math.abs(u[1]) * hy + Math.abs(u[2]) * hz, hv = Math.abs(v[0]) * hx + Math.abs(v[1]) * hy + Math.abs(v[2]) * hz;
    for (const [a, b] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { const q = T((n[0] + a * u[0] + b * v[0]) * hx, (n[1] + a * u[1] + b * v[1]) * hy, (n[2] + a * u[2] + b * v[2]) * hz); P.push([x + q[0], y + q[1], z + q[2]]); uv.push([a * hu, b * hv]); }
    w.face(P, N, kind, S, uv);
  }
}
// ---------- streamed architectural detail ----------
// the middles of all driving lanes, so that no railing or fence from the map ends up standing across a road
let LANES = null;
function lanes() {
  if (LANES) return LANES; const t = C.s.te, G = LANES = new Map(); let p = 0;
  while (p < t.length) { const m = t[p + 13], ln = t[p + 2], o0 = t[p + 3] / 100, lw = t[p + 4] / 100, cls = t[p + 5]; p += 14; if (cls >= 1) for (let i = 0; i + 1 < m; i++) { const q = p + i * 4, ax = t[q] / 10, az = t[q + 1] / 10, bx = t[q + 4] / 10, bz = t[q + 5] / 10, L = Math.hypot(bx - ax, bz - az); if (L < .05) continue; const nx = -(bz - az) / L, nz = (bx - ax) / L, y = (t[q + 2] + t[q + 6]) / 200 + 100;
    for (let l = 0; l < ln; l++) { const o = o0 + (l + .5) * lw, s = [ax + nx * o, az + nz * o, bx + nx * o, bz + nz * o, y], S = new Set(); for (let k = 0, n = Math.ceil(L / 15); k <= n; k++) S.add(Math.floor((s[0] + (s[2] - s[0]) * k / n) / 30) * 4096 + Math.floor((s[1] + (s[3] - s[1]) * k / n) / 30)); for (const k of S) { let g = G.get(k); if (!g) G.set(k, g = []); g.push(s); } } } p += m * 4; }
  return G;
}
function onLane(x, z, y, r = 1.5) { // does a car drive over this point?
  const G = lanes(), i = Math.floor(x / 30), j = Math.floor(z / 30); for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) for (const s of G.get((i + a) * 4096 + j + b) || []) { if (Math.abs(s[4] - y) > 3) continue; const dx = s[2] - s[0], dz = s[3] - s[1], u = ((x - s[0]) * dx + (z - s[1]) * dz) / (dx * dx + dz * dz); if (u < -.02 || u > 1.02) continue; if (Math.abs((x - s[0]) * dz - (z - s[1]) * dx) < r * Math.hypot(dx, dz)) return true; } return false;
}
const onRoad = s => s.H < 5 && !(s.mn > 2.2) && s.rings[0].length < 40 && s.rings[0].some((_, i, r) => !(i & 1) && crosses([r[i], r[i + 1]], [r[(i + 2) % r.length], r[(i + 3) % r.length]], s.base)); // a kiosk in the middle of a road
const crosses = (a, b, y) => { const L = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.max(2, Math.ceil(L / .8)); for (let i = 0; i <= n; i++) if (onLane(a[0] + (b[0] - a[0]) * i / n, a[1] + (b[1] - a[1]) * i / n, y, 1.1)) return true; return false; };
// alpha-tested railing: one two-sided quad, the bars are drawn in the fragment shader (kind 4)
function rail(w, a, b, ya, yb, h, S, sp) {
  const L = Math.hypot(b[0] - a[0], b[1] - a[1]); if (L < .05) return; const nx = (b[1] - a[1]) / L, nz = -(b[0] - a[0]) / L, T = { ...S, nb: Math.round(sp * 100), H: h, len: L };
  for (const e of [1, -1]) w.face([[a[0], ya, a[1]], [b[0], yb, b[1]], [b[0], yb + h, b[1]], [a[0], ya + h, a[1]]], [nx * e, 0, nz * e], 4, T, [[0, 0], [L, 0], [L, h], [0, h]]);
}
const PROF = { // cornice profiles [projection, height] from bottom to top, metres; relative to eave
  0: [[0, -.75], [.12, -.7], [.16, -.45], [.42, -.38], [.6, -.2], [.66, 0]], 1: [[0, -.95], [.14, -.9], [.18, -.55], [.5, -.45], [.7, -.22], [.78, 0]], 2: [[0, -1.3], [.2, -1.25], [.25, -.8], [.75, -.62], [.95, -.3], [1.05, 0]],
  3: [[0, -.5], [.4, -.4], [.7, -.15], [.75, 0]], 5: [[0, -.2], [.18, -.18], [.2, 0]], 7: [[0, -.6], [.1, -.55], [.14, -.35], [.26, -.3], [.36, 0]], 9: [[0, -.5], [.1, -.45], [.3, -.25], [.36, 0]]
};
function sweep(w, r, flags, y, prof, S, skipCourt) {
  const n = r.length / 2, N = []; for (let i = 0; i < n; i++) { const j = (i + 1) % n, dx = r[2 * j] - r[2 * i], dz = r[2 * j + 1] - r[2 * i + 1], l = Math.hypot(dx, dz) || 1; N.push([dz / l, -dx / l, l]); }
  for (let i = 0; i < n; i++) { const f = flags[i]; if (f >= 2 || skipCourt && f === 1 || N[i][2] < .25) continue; const j = (i + 1) % n, p = (i + n - 1) % n, on = q => flags[q] < 2 && !(skipCourt && flags[q] === 1);
    const mit = (a, b) => { const x = a[0] + b[0], z = a[1] + b[1], d = 1 + a[0] * b[0] + a[1] * b[1]; return d < .25 ? [a[0], a[1]] : [x / d, z / d]; };
    const ma = on(p) ? mit(N[p], N[i]) : N[i], mb = on(j) ? mit(N[i], N[j]) : N[i], ax = r[2 * i], az = r[2 * i + 1], bx = r[2 * j], bz = r[2 * j + 1];
    for (let k = 0; k + 1 < prof.length; k++) { const [p0, h0] = prof[k], [p1, h1] = prof[k + 1], dp = p1 - p0, dh = h1 - h0, l = Math.hypot(dp, dh) || 1; w.face([[ax + ma[0] * p0, y + h0, az + ma[1] * p0], [bx + mb[0] * p0, y + h0, bz + mb[1] * p0], [bx + mb[0] * p1, y + h1, bz + mb[1] * p1], [ax + ma[0] * p1, y + h1, az + ma[1] * p1]], [N[i][0] * dh / l, -dp / l, N[i][1] * dh / l], 2, S, [[0, h0], [N[i][2], h0], [N[i][2], h1], [0, h1]]); }
    const e = prof[prof.length - 1]; if (e[0] > .05) w.face([[ax, y + e[1], az], [bx, y + e[1], bz], [bx + mb[0] * e[0], y + e[1], bz + mb[1] * e[0]], [ax + ma[0] * e[0], y + e[1], az + ma[1] * e[0]]], [0, 1, 0], 2, S);
  }
}
const mix = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
// real facade geometry: one record per bay and storey, chosen exactly as pick() in shaders_geo.js does
const LG = [0, 4, 8, 12, 15, 18, 19, 21, 24, 27, 15, 37, 38], LM = [1, 5, 9, 13, 16, 18, 19, 22, 25, 27, 16, 37, 38], LT = [3, 7, 11, 14, 16, 18, 19, 23, 25, 27, 16, 37, 38];
function pick(S, bay, f) {
  const sd = S.seed, st = Math.min(S.style, 12), nb = S.nb, nf = Math.max(S.nf, 1), fl = S.flag & 3, eid = S.flag >> 2 & 31, part = S.flag & 128, bw = S.len / nb; let L;
  if (fl === 2 && S.len > 6 && f > 0 && st !== 6 && st !== 9 && st < 11 && h01(sd, eid, 61) < .94 && (bay + ihash(sd, eid, 62) % 3) % 3 === 1) return LM[st]; // bare side walls have a few columns of windows
  if (S.len < 1.5 || fl === 2) return 34;
  if (f === 0 && !part) { L = LG[st]; if (st === 4 && nf > 9 && (sd & 7) < 2) L = 28; const db = nb < 3 ? -1 : ihash(sd, eid, 77) % nb;
    if (st !== 11 && st !== 12 && st !== 6) { if (fl === 0 && nf > 1 && st !== 9 && h01(sd, eid, 31) < (nf > 2 ? .62 : .3) && bw > 2.4) L = 28 + ihash(sd, eid, 32) % 3; if (bay === db && (fl === 0 || h01(sd, eid, 5) < .5)) L = st === 4 || st === 5 || st === 7 || fl === 1 ? 32 : 31; else if (nb > 8 && bay === nb >> 1 && h01(sd, eid, 33) < .4 && st !== 9) L = 33; } }
  else if (f === nf - 1 && nf > 2) L = LT[st];
  else { L = LM[st]; if (st === 0) { if (f === 1 && nf > 2) L = 2; } else if (st === 1) { if ((bay + (ihash(sd, eid, 6) & 1)) % 4 < 2 && !(sd & 1) || f === 1 && sd & 1) L = 6; } else if (st === 2) { if (bay % 5 === 2 && f % 2 === 1 && nf < 14) L = 10; } else if (st === 4) { if ((bay + ihash(sd, eid, 8) % 3) % 4 === 1 && nf > 4) L = 17; } else if (st === 6) L = sd & 1 ? 20 : 19; else if (st === 9) L = bay % 2 === 0 && S.len > 4 ? 26 : 27; }
  if (st === 12) L = (bay + f * 2) % 5 === 0 && S.len > 5 ? 22 : 38;
  if (st === 9 && (S.len < 3.4 || part && bw < 2)) L = S.len < 2.2 ? 34 : 26;
  return L;
}
function buildCells(cx, cz, ox, oz) {
  const W = [], O = []; const q2 = v => Math.round(v * 50) / 50, f1 = new Float32Array(1), u1 = new Uint32Array(f1.buffer), F = v => { f1[0] = v; return u1[0]; };
  for (const s of solids(cx, cz)) { if (s.scan) continue; const y0 = s.base, mn = s.mn > .5 ? s.mn : -4;
    s.rings.forEach((r, ri) => { const n = r.length / 2, E = []; for (let i = 0; i < n; i++) { const j = (i + 1) % n, L = Math.hypot(r[2 * j] - r[2 * i], r[2 * j + 1] - r[2 * i + 1]); if (L >= .04) E.push([i, j, L, (r[2 * j + 1] - r[2 * i + 1]) / L, -(r[2 * j] - r[2 * i]) / L, s.fl[ri][i]]); }
      E.forEach(([i, j, L, nx, nz, fl], e) => { if (fl > 2) return; const S = wallState(s, ri, i, L, fl); S.len = Math.min(65535, Math.round(L * 50)) / 50; S.H = Math.round(S.H * 50) / 50; if (S.len < 1.5) return; const nb = S.nb, nf = Math.max(1, S.nf), fh = S.H / nf, ax = q2(r[2 * i] - ox) + ox, az = q2(r[2 * i + 1] - oz) + oz, bx = q2(r[2 * j] - ox) + ox, bz = q2(r[2 * j + 1] - oz) + oz, tx = (ax - bx) / nb, tz = (az - bz) / nb, Y = q2(y0 - 100) + 100;
        // corners: ledges are extended or shortened so that both walls meet on the bisector
        const mit = (o, dx, dz) => { if (!o || o[5] >= 2 || o[2] < 1.5) return 128; const c = nx * o[3] + nz * o[4]; if (c < -.6) return 128; return 128 + Math.round(Math.max(-1.6, Math.min(1.6, (o[3] * dx + o[4] * dz) / (1 + c))) * 64); }, dx = tx * nb / L, dz = tz * nb / L, mb = mit(E[(e + 1) % E.length], -dx, -dz), ma = mit(E[(e + E.length - 1) % E.length], dx, dz);
        const first = O.length / 12; for (let f = 0; f < nf; f++) { const yb = f * fh; if (yb + fh <= mn + .05) continue; const mv = Math.max(0, Math.min(255, Math.round((mn - yb) / fh * 255))); for (let k = 0; k < nb; k++) { const l = pick(S, k, f); if (l >= 34 && l !== 37) continue; O.push(F(bx + tx * k), F(Y + yb), F(bz + tz * k), F(fh), F(tx), F(tz), (k & 255 | (f & 255) << 8 | l << 16 | ((k === 0 ? 1 : 0) | (k === nb - 1 ? 2 : 0)) << 24) >>> 0, ((k === 0 ? mb : 128) | (k === nb - 1 ? ma : 128) << 8 | mv << 16) >>> 0, (S.style | nb << 8 | S.nf << 16 | S.flag << 24) >>> 0, (Math.round(S.len * 50) | Math.min(65535, Math.round(S.H * 50)) << 16) >>> 0, ((S.c[0] | 0) | (S.c[1] | 0) << 8 | (S.c[2] | 0) << 16) >>> 0, S.seed & 65535); } }
        const c = O.length / 12 - first; if (c) W.push(first, c, nx, nz, (ax + bx) / 2, Y + S.H / 2, (az + bz) / 2, L / 2); }); }); }
  return { cw: new Float32Array(W), co: new Uint32Array(O) };
}
function buildDetail(cx, cz) {
  const w = new BW(4096), doors = [], acs = []; w.ox = C.X0 + (cx + .5) * C.CS; w.oz = C.Z0 + (cz + .5) * C.CS;
  for (const s of quarters(cx, cz)) {
    if (!s) { w.part(); continue; } const st = s.style, y0 = s.base, top = y0 + s.eave, white = [232, 228, 216], T = (m, c, a = 0) => ({ style: m, nb: 0, nf: 0, flag: 0, seed: s.seed, len: 0, H: s.eave, c: [...c.map(v => v | 0), a], r: [0, 0, 0, 0] });
    if (s.rs >= 4 && s.rs !== 8 || s.eave < 2.4) continue; const H = s.eave - s.mn; const trimC = st === 2 ? mix(s.c, white, .35) : st === 7 ? mix(s.c, [170, 150, 130], .4) : mix(s.c, white, .82), trim = T(10, trimC), fh = s.eave / s.nf;
    const old = st === 0 || st === 1 || st === 2 || st === 3 || st === 7 || st === 9 || st === 10;
    s.rings.forEach((r, ri) => { const fl = s.fl[ri], n = r.length / 2;
      const prof = PROF[st === 10 ? 5 : st]; if (prof && H > 2.6) sweep(w, r, fl, top + .02, prof, trim, false);
      if (old && s.nf > 1 && s.mn < .5 && st !== 10) sweep(w, r, fl, y0 + fh + .02, [[0, -.24], [.12, -.18], [.16, -.02], [.16, .05]], trim, true);
      if (st === 2 && s.nf > 5) sweep(w, r, fl, y0 + fh * (s.nf - 2) + .02, [[0, -.4], [.24, -.3], [.36, -.06], [.36, .06]], trim, true);
      if (s.mn < .5 && st !== 6 && st !== 11) sweep(w, r, fl, y0 + .55, [[.09, -4], [.09, 0]], T(13, st === 0 ? [150, 146, 140] : [110, 104, 100]), false);
      const flatRoof = s.rs === 0 && s.H > 5 && st !== 9; if (flatRoof) { const ph = st === 4 ? .7 : st === 6 || st === 8 ? 1.15 : .55, pc = T(st === 6 ? 11 : 10, st === 6 ? [70, 76, 82] : mix(s.c, [180, 178, 172], .4)); // parapet
        for (let i = 0; i < n; i++) { const j = (i + 1) % n, ax = r[2 * i], az = r[2 * i + 1], bx = r[2 * j], bz = r[2 * j + 1], L = Math.hypot(bx - ax, bz - az); if (L < .3) continue; const nx = (bz - az) / L, nz = -(bx - ax) / L, t = .3, a2 = [ax - nx * t, az - nz * t], b2 = [bx - nx * t, bz - nz * t]; if (fl[i] !== 3) w.face([[ax, top, az], [bx, top, bz], [bx, top + ph, bz], [ax, top + ph, az]], [nx, 0, nz], 2, pc, [[0, 0], [L, 0], [L, ph], [0, ph]]); w.face([[a2[0], top, a2[1]], [b2[0], top, b2[1]], [b2[0], top + ph, b2[1]], [a2[0], top + ph, a2[1]]], [-nx, 0, -nz], 2, pc); w.face([[ax, top + ph, az], [bx, top + ph, bz], [b2[0], top + ph, b2[1]], [a2[0], top + ph, a2[1]]], [0, 1, 0], 2, T(11, [120, 122, 124])); } }
      for (let i = 0; i < n; i++) { const j = (i + 1) % n, ax = r[2 * i], az = r[2 * i + 1], bx = r[2 * j], bz = r[2 * j + 1], L = Math.hypot(bx - ax, bz - az), f = fl[i]; if (L < 1.6 || f >= 2) continue; const nx = (bz - az) / L, nz = -(bx - ax) / L, dx = (bx - ax) / L, dz = (bz - az) / L, yaw = Math.atan2(dz, dx), S = wallState(s, ri, i, L, f), nb = S.nb, bw = L / nb, eid = S.flag >> 2 & 31;
        const at = (u, o) => [ax + dx * u + nx * o, az + dz * u + nz * o]; // u from a
        // drainpipes
        if (st !== 6 && st !== 8 && st !== 9 && s.mn < .5 && L > 5 && (h01(s.seed, eid, 71) < .8)) { const q = at(.35, .14), M = T(11, h01(s.seed, 4, 4) < .5 ? [150, 154, 158] : mix(s.c, [90, 86, 80], .5)), R = .062, ring = (cx, cy, cz, ax, r) => { const o = []; for (let k = 0; k < 7; k++) { const a = k / 7 * 6.2832, c = Math.cos(a) * r, t = Math.sin(a) * r; o.push([cx + dx * c + nx * t * ax[0], cy + t * ax[1], cz + dz * c + nz * t * ax[0], dx * Math.cos(a) + nx * Math.sin(a) * ax[0], Math.sin(a) * ax[1], dz * Math.cos(a) + nz * Math.sin(a) * ax[0]]); } return o; }, tube = L => { const b = w.n; for (const g of L) for (const v of g) w.vert(v[0], v[1], v[2], v[3], v[4], v[5], 2, 0, 0, M); for (let g = 0; g + 1 < L.length; g++) for (let k = 0; k < 7; k++) { const a = b + g * 7 + k, c = b + g * 7 + (k + 1) % 7; w.tri(a, c, a + 7); w.tri(c, c + 7, a + 7); } }; const top = y0 + s.eave; const e = at(.35, .24), f = at(.35, .42); tube([ring(f[0], y0 + .2, f[1], [.8, .6], R), ring(e[0], y0 + .34, e[1], [.8, .6], R), ring(q[0], y0 + .55, q[1], [1, 0], R), ...Array.from({ length: Math.max(0, Math.ceil((top - y0 - .9) / 1.5) - 1) }, (_, i) => ring(q[0], y0 + .55 + (i + 1) * 1.5, q[1], [1, 0], R)), ring(q[0], top - .35, q[1], [1, 0], R), ring(q[0], top - .3, q[1], [1, 0], R * 1.9), ring(q[0], top - .02, q[1], [1, 0], R * 2.2)]); for (let y = y0 + 1.4; y < top - 1 && y < y0 + 14; y += 2.6) tube([ring(q[0], y, q[1], [1, 0], R * 1.22), ring(q[0], y + .07, q[1], [1, 0], R * 1.22)]); }
        if (s.mn > .5 || L < 4) continue;
        // roof edge railing on pitched old roofs
        if (s.rs === 1 && s.nf > 2 && f === 0) { rail(w, at(.3, -.35), at(L - .3, -.35), top + .02, top + .02, .65, T(14, [40, 42, 44]), 1.5); }
        // door: same hash as facade shader; u measured from b in shader → bay index from b
        const door = f === 0 || h01(s.seed, eid, 5) < .5 ? doorBay(s.seed, eid, nb) : -1;
        if (door >= 0 && st !== 6 && st !== 11 && st !== 12) { const u = L - (door + .5) * bw, p = at(u, .75); box(w, p[0], y0 + .02, p[1], Math.min(1.5, bw * .5), .16, .75, T(13, [120, 116, 112]), yaw); const c = at(u, .6), hh = Math.min(fh - .35, 3.05); if (h01(s.seed, eid, 9) < .7) { box(w, c[0], y0 + hh, c[1], Math.min(1.35, bw * .46), .05, .6, T(11, h01(s.seed, 3, 1) < .5 ? [52, 40, 34] : [60, 66, 70]), yaw); for (const e of [-1, 1]) { const b = at(u + e * Math.min(1.25, bw * .42), .55); box(w, b[0], y0 + hh - .3, b[1], .02, .3, .02, T(14, [36, 36, 38]), yaw); } } doors.push(at(u, 1.8)[0], y0, at(u, 1.8)[1], nx, nz); }
        // balconies
        const balc = (k, fi, wd, dp, stone) => { if (!stone) { const u = L - (k + .5) * bw, y = y0 + fi * fh, c = at(u, dp / 2), M = T(14, [34, 34, 36]); box(w, c[0], y + .02, c[1], wd / 2, .09, dp / 2, trim, yaw); const p0 = at(u - wd / 2, .02), p1 = at(u - wd / 2, dp - .05), p2 = at(u + wd / 2, dp - .05), p3 = at(u + wd / 2, .02); rail(w, p0, p1, y + .1, y + .1, .95, M, .12); rail(w, p1, p2, y + .1, y + .1, .95, M, .12); rail(w, p2, p3, y + .1, y + .1, .95, M, .12); for (const e of [-1, 1]) { const br = at(u + e * wd * .32, .22); box(w, br[0], y - .25, br[1], .07, .2, .2, trim, yaw); } return; } const u = L - (k + .5) * bw, y = y0 + fi * fh, c = at(u, dp / 2); box(w, c[0], y + .02, c[1], wd / 2, .09, dp / 2, trim, yaw); const col = stone ? trim : T(14, [34, 34, 36]); const m = Math.max(4, Math.round(wd / (stone ? .24 : .16))); for (let q = 0; q <= m; q++) { const p = at(u - wd / 2 + wd * q / m, dp - .06); box(w, p[0], y + .55, p[1], stone ? .055 : .01, .45, stone ? .055 : .01, col, yaw, 0, 2, 1); } for (const e of [-1, 1]) { const p = at(u + e * wd / 2, dp / 2), m2 = stone ? 4 : 5; box(w, p[0], y + 1.02, p[1], .035, .04, dp / 2, col, yaw); for (let q = 0; q < m2; q++) { const t = at(u + e * wd / 2, dp * (q + .5) / m2); box(w, t[0], y + .55, t[1], stone ? .055 : .01, .45, stone ? .055 : .01, col, yaw, 0, 2, 1); } const br = at(u + e * wd * .32, .22); box(w, br[0], y - .25, br[1], .07, .2, .2, trim, yaw); } const p = at(u, dp - .06); box(w, p[0], y + 1.03, p[1], wd / 2, stone ? .06 : .03, stone ? .08 : .03, col, yaw); };
        if (f === 0 || st === 2) for (let fi = 1; fi < s.nf; fi++) { if (st === 1 && fi < 4 || st === 3 && fi < 5) { const step = 3 + (ihash(s.seed, eid, 3) % 3), o = ihash(s.seed, eid, 4) % step; if (h01(s.seed, 11, 2) < .55 && nb > 3) for (let k = o; k < nb; k += step) if (k !== door || fi > 1) balc(k, fi, 2.2, .85, false); } else if (st === 2 && s.nf > 3 && nb > 4 && (fi === 2 || fi === 5 || fi === 8) && h01(s.seed, 12, 2) < .7) { const step = 4 + (ihash(s.seed, eid, 6) % 2); for (let k = 2; k < nb - 1; k += step) balc(k, fi, 2.5, 1.0, true); } }
        // air conditioners
        if (st !== 6 && st !== 9 && st !== 8) { const pr = f === 1 ? .1 : .035; for (let fi = 1; fi < s.nf; fi++) for (let k = 0; k < nb; k++) if (h01(s.seed + k * 31, eid, fi + 40) < pr) { const u = L - (k + .5) * bw + bw * .43, p = at(u, .2); const y = y0 + fi * fh + .55; acs.push(p[0], y - .5, p[1], nx, nz); } }
      } });
    // roofscape
    const r = s.rings[0]; let A = 0; for (let i = 0, n = r.length / 2; i < n; i++) { const j = (i + 1) % n; A += r[2 * i] * r[2 * j + 1] - r[2 * j] * r[2 * i + 1]; } A = Math.abs(A / 2); if (A < 60 || st === 9 || st === 11 || s.H < 5) continue;
    const m = Math.min(26, Math.round(A / (s.rs === 0 ? 60 : 85))); let x0 = 1e9, x1 = -1e9, z0 = 1e9, z1 = -1e9; for (let i = 0; i < r.length; i += 2) { x0 = Math.min(x0, r[i]); x1 = Math.max(x1, r[i]); z0 = Math.min(z0, r[i + 1]); z1 = Math.max(z1, r[i + 1]); }
    const o = obb(r), yaw = o ? Math.atan2(o.dz, o.dx) : 0; const dE = (x, z) => { let d = 1e9; for (const q of s.rings) for (let i = 0, n = q.length / 2; i < n; i++) { const j = (i + 1) % n, ax = q[2 * i], az = q[2 * i + 1], vx = q[2 * j] - ax, vz = q[2 * j + 1] - az, t = Math.max(0, Math.min(1, ((x - ax) * vx + (z - az) * vz) / (vx * vx + vz * vz || 1))); d = Math.min(d, Math.hypot(x - ax - vx * t, z - az - vz * t)); } return d; };
    for (let k = 0; k < m; k++) { const x = x0 + (x1 - x0) * h01(s.seed, k, 21), z = z0 + (z1 - z0) * h01(s.seed, k, 22); if (!inside(r, x, z) || s.rings.slice(1).some(q => inside(q, x, z))) continue; const d = dE(x, z), t = h01(s.seed, k, 23);
      if (s.rs === 0) { if (d < 1.6) continue; const y = top; if (st === 6 || st === 8 || st === 4 && t < .4) { if (t < .5) { box(w, x, y + .7, z, 1.1 + t * 2, .7, .8 + t, T(11, [168, 172, 174], 2), yaw, 0, 2, 1); } else box(w, x, y + .5, z, .5, .5, .5, T(11, [190, 192, 190], 2), yaw, 0, 2, 1); } else if (t < .45) box(w, x, y + .55, z, .35, .55, .35, T(12, [126, 112, 100]), yaw, 0, 2, 1); else if (t < .75) { box(w, x, y + 1.3, z, .025, 1.3, .025, T(14, [110, 112, 114])); box(w, x, y + 2.4, z, .5, .015, .015, T(14, [120, 122, 124]), t * 9); box(w, x, y + 2.1, z, .36, .015, .015, T(14, [120, 122, 124]), t * 9); } else box(w, x, y + 1.1, z, 1.3, 1.1, 1, T(10, mix(s.c, [170, 168, 160], .5)), yaw, 0, 2, 1); }
      else { let ry; if (s.rs === 1) { ry = Math.min(d * .52, s.rh); if (d < 1.2) continue; } else ry = s.rh * .5; const y = top + ry; if (t < .62) { box(w, x, y + .55, z, .32 + t * .4, .95, .32, T(12, h01(s.seed, 1, 1) < .5 ? [128, 110, 98] : [188, 180, 166]), yaw, 0, 2, 1); box(w, x, y + 1.55, z, .38 + t * .4, .06, .38, T(13, [120, 118, 114]), yaw); } else if (t < .8) { box(w, x, y + 1.2, z, .022, 1.6, .022, T(14, [110, 112, 114])); box(w, x, y + 2.6, z, .5, .014, .014, T(14, [120, 122, 124]), t * 9); box(w, x, y + 2.3, z, .4, .014, .014, T(14, [120, 122, 124]), t * 9); } else if (s.rs === 1) { box(w, x, y + .3, z, .55, .75, .7, T(10, trimC), yaw, 0, 2, 1); box(w, x, y + 1.08, z, .7, .05, .85, T(11, s.r), yaw); } } }
  }
  w.part(1); return { ...w.done(), acs, ...buildCells(cx, cz, C.X0 + ((cx >> 1) + .5) * TS, C.Z0 + ((cz >> 1) + .5) * TS), doors: new Float32Array(doors) };
}
function doorBay(seed, eid, nb) { if (nb < 3) return -1; return ihash(seed, eid, 77) % nb; }
// ---------- ground ----------
function refine(v, t, maxL) { // edge-consistent subdivision so the surface follows the terrain
  const pts = v.slice(); let tr = Array.from(t); const mid = new Map(); const n0 = () => pts.length / 2;
  const memo = new Map(), T = (x, z) => C.terr(x, z), split = (a, b) => { const k = a < b ? a * 1e6 + b : b * 1e6 + a; let r = memo.get(k); if (r !== undefined) return r; const ax = pts[2 * a], az = pts[2 * a + 1], dx = pts[2 * b] - ax, dz = pts[2 * b + 1] - az, l = dx * dx + dz * dz; r = false; if (l > 25) { const ya = T(ax, az), yb = T(ax + dx, az + dz); for (const t of [.25, .5, .75]) if (Math.abs(T(ax + dx * t, az + dz * t) - ya - (yb - ya) * t) > maxL) { r = true; break; } } memo.set(k, r); return r; }, md = (a, b) => { const k = a < b ? a * 1e6 + b : b * 1e6 + a; let m = mid.get(k); if (m === undefined) { m = n0(); const p = a < b ? a : b, q = a < b ? b : a; pts.push((pts[2 * p] + pts[2 * q]) / 2, (pts[2 * p + 1] + pts[2 * q + 1]) / 2); mid.set(k, m); } return m; };
  for (let it = 0; it < 6; it++) { const o = []; let ch = false; for (let i = 0; i < tr.length; i += 3) { const a = tr[i], b = tr[i + 1], c = tr[i + 2], x = split(a, b), y = split(b, c), z = split(c, a); if (!x && !y && !z) { o.push(a, b, c); continue; } ch = true; const p = x && md(a, b), q = y && md(b, c), r = z && md(c, a);
      if (x && y && z) o.push(a, p, r, p, b, q, r, q, c, p, q, r); else if (x && y) o.push(p, b, q, a, p, q, a, q, c); else if (y && z) o.push(q, c, r, b, q, r, b, r, a); else if (z && x) o.push(r, a, p, c, r, p, c, p, b); else if (x) o.push(a, p, c, p, b, c); else if (y) o.push(b, q, a, q, c, a); else o.push(c, r, b, r, a, b); } tr = o; if (!ch) break; }
  return [pts, tr];
}
const RAISE = [0, .13, .13, .13, .13, .13];
function buildGround(cx, cz) {
  const X0 = C.X0 + cx * C.CS, Z0 = C.Z0 + cz * C.CS, g = C.s.g; let p = C.s.gi[cx + cz * C.NX], k = g[p++];
  // vertex: int16 x,z (2cm) , uint16 y (mm over 110 m), u8 layer, u8 kind | int8 n xyz, u8 edge
  let cap_ = 8192, buf = new ArrayBuffer(cap_ * 12), i16 = new Int16Array(buf), u16 = new Uint16Array(buf), u8 = new Uint8Array(buf), i8 = new Int8Array(buf), n = 0; const idx = [];
  const add = (x, y, z, l, kind, nx, ny, nz) => { if (n >= cap_) { cap_ *= 2; const b = new ArrayBuffer(cap_ * 12); new Uint8Array(b).set(u8); buf = b; i16 = new Int16Array(b); u16 = new Uint16Array(b); u8 = new Uint8Array(b); i8 = new Int8Array(b); } const o = n * 12; i16[o / 2] = Math.round((x - X0) * 50); i16[o / 2 + 1] = Math.round((z - Z0) * 50); u16[o / 2 + 2] = Math.max(0, Math.round((y - 110) * 1000)); u8[o + 6] = l; u8[o + 7] = kind; i8[o + 8] = nx * 127; i8[o + 9] = ny * 127; i8[o + 10] = nz * 127; return n++; };
  const nor = (x, z) => { const a = C.terr(x - 4, z), b = C.terr(x + 4, z), c = C.terr(x, z - 4), d = C.terr(x, z + 4); let nx = (a - b) / 8, nz = (c - d) / 8; const l = Math.hypot(nx, 1, nz); return [nx / l, 1 / l, nz / l]; };
  const G = 400, cls = new Uint8Array(G * G), sk = [];
  let RQ = null; if (Math.hypot(X0 + 100 - 80, Z0 + 100 + 330) < 420) { const r = C.s.rq; RQ = []; for (let i = 0; i < r.length; i++) RQ.push(r[i] / 8); if (RQ.length % 2) RQ.shift(); }
  while (k--) { let l = g[p]; let nr = g[p + 1]; p += 2; const v = [], h = []; while (nr--) { const m = g[p++]; if (v.length) h.push(v.length / 2); for (let i = 0; i < m; i++) v.push(X0 + g[p + 2 * i] / 50, Z0 + g[p + 2 * i + 1] / 50); p += 2 * m; }
    if (RQ && (l === 1 || l === 2 || l === 5)) { let c = 0; for (let i = 0; i < v.length; i += 2) c += inside(RQ, v[i], v[i + 1]); if (c > v.length * .08) l = 4; }
    raster(cls, G, v, h, X0, Z0, .5, l + 1);
    const [q, t] = refine(v, earcut(v, h), .03), o = n, up = RAISE[l];
    for (let i = 0; i < q.length; i += 2) { const x = q[i], z = q[i + 1], N = nor(x, z); add(x, C.terr(x, z) + up, z, l, 0, ...N); }
    for (let i = 0; i < t.length; i += 3) { const a = t[i], b = t[i + 1], c = t[i + 2], d = (q[2 * b] - q[2 * a]) * (q[2 * c + 1] - q[2 * a + 1]) - (q[2 * b + 1] - q[2 * a + 1]) * (q[2 * c] - q[2 * a]); d > 0 ? idx.push(o + a, o + c, o + b) : idx.push(o + a, o + b, o + c); }
    if (up) { const rs = [0, ...h, v.length / 2]; for (let r = 0; r + 1 < rs.length; r++) for (let i = rs[r]; i < rs[r + 1]; i++) { const j = i + 1 < rs[r + 1] ? i + 1 : rs[r], ax = v[2 * i], az = v[2 * i + 1], bx = v[2 * j], bz = v[2 * j + 1]; const ex = (a, b, lo, hi) => Math.abs(a - lo) < .03 && Math.abs(b - lo) < .03 || Math.abs(a - hi) < .03 && Math.abs(b - hi) < .03; if (ex(ax, bx, X0, X0 + C.CS) || ex(az, bz, Z0, Z0 + C.CS)) continue; const L = Math.hypot(bx - ax, bz - az) || 1, nx = (bz - az) / L, nz = -(bx - ax) / L, m = Math.max(1, Math.ceil(L / 11)); let pr = null; if (L < .02) continue; for (let q = 0; q <= m; q++) { const x = ax + (bx - ax) * q / m, z = az + (bz - az) * q / m, y = C.terr(x, z), a = add(x, y - .12, z, 1, 1, nx, 0, nz), b = add(x, y + up, z, 1, 1, nx, 0, nz); if (pr) sk.push(pr[0], b, pr[1], pr[0], a, b); pr = [a, b]; } } }
  }
  // granite curb stones
  { const c = C.s.c; let q = C.s.ci[cx + cz * C.NX], m = c[q++]; while (m--) { const nn = c[q++], P = []; for (let i = 0; i < nn; i++) P.push([X0 + c[q + 2 * i] / 50, Z0 + c[q + 2 * i + 1] / 50]); q += 2 * nn; for (let i = 0; i + 1 < nn; i++) { const [ax, az] = P[i], [bx, bz] = P[i + 1], L = Math.hypot(bx - ax, bz - az); if (L < .02) continue; const nx = (bz - az) / L * .16, nz = -(bx - ax) / L * .16, seg = Math.max(1, Math.ceil(L / 11)); let pr = null; for (let s = 0; s <= seg; s++) { const x = ax + (bx - ax) * s / seg, z = az + (bz - az) * s / seg, y = C.terr(x, z) + .155; const V = [add(x - nx, y - .17, z - nz, 6, 1, -nx * 6, 0, -nz * 6), add(x - nx, y, z - nz, 6, 1, -nx * 6, 0, -nz * 6), add(x - nx, y, z - nz, 6, 0, 0, 1, 0), add(x + nx, y, z + nz, 6, 0, 0, 1, 0), add(x + nx, y, z + nz, 6, 1, nx * 6, 0, nz * 6), add(x + nx, y - .17, z + nz, 6, 1, nx * 6, 0, nz * 6)]; if (pr) for (const [a, b] of [[0, 1], [2, 3], [4, 5]]) sk.push(pr[a], pr[b], V[a], pr[b], V[b], V[a]); pr = V; } } } }
  // markings
  const mk = new MW(X0, Z0); { const m = C.s.m; let q = C.s.mi[cx + cz * C.NX], c = m[q++]; while (c--) { const ty = m[q], wd = m[q + 1] / 100, nn = m[q + 2]; q += 3; const P = []; for (let i = 0; i < nn; i++) { const x = X0 + m[q + 2 * i] / 50, z = Z0 + m[q + 2 * i + 1] / 50; P.push([x, 0, z]); } q += 2 * nn; mk.line(P, wd, ty); } }
  for (const x of xwChunk(cx, cz)) mk.zebra(...x);
  // base terrain a little lower, so tiny gaps never show the void
  const o = n; for (let j = 0; j <= 10; j++) for (let i = 0; i <= 10; i++) { const x = X0 + i * 20, z = Z0 + j * 20; add(x, C.terr(x, z) - (onRiver(x, z) ? 9 : .35), z, 2, 0, 0, 1, 0); } for (let j = 0; j < 10; j++) for (let i = 0; i < 10; i++) { const a = o + j * 11 + i; idx.push(a, a + 11, a + 1, a + 1, a + 11, a + 12); }
  const nTop = idx.length; for (let i = 0; i < sk.length; i++) idx.push(sk[i]);
  return { v: buf.slice(0, n * 12), i: new Uint32Array(idx), nTop, cls, mv: new Float32Array(mk.v), mi: new Uint32Array(mk.i), o: [X0, Z0] };
}
let RV; function onRiver(x, z) { if (!RV) { RV = []; for (const k of ['river', 'pond']) { const r = C.s[k]; let p = 0; while (p < r.length) { let n = r[p++]; const R = []; while (n--) { const m = r[p++], a = []; for (let i = 0; i < 2 * m; i++) a.push(r[p + i] / 8); p += 2 * m; R.push(a); } RV.push(R); } } } for (const R of RV) { let c = false; for (const r of R) if (inside(r, x, z)) c = !c; if (c) return true; } for (const [dx, dz] of [[14, 0], [-14, 0], [0, 14], [0, -14]]) { for (const R of RV) { let c = false; for (const r of R) if (inside(r, x + dx, z + dz)) c = !c; if (c) return true; } } return false; }
function raster(out, G, v, h, X0, Z0, cs, val) {
  const rs = [0, ...h, v.length / 2]; let z0 = 1e9, z1 = -1e9; for (let i = 1; i < v.length; i += 2) { z0 = Math.min(z0, v[i]); z1 = Math.max(z1, v[i]); }
  for (let j = Math.max(0, Math.floor((z0 - Z0) / cs)); j <= Math.min(G - 1, Math.ceil((z1 - Z0) / cs)); j++) { const z = Z0 + (j + .5) * cs, X = []; for (let r = 0; r + 1 < rs.length; r++) for (let i = rs[r]; i < rs[r + 1]; i++) { const k = i + 1 < rs[r + 1] ? i + 1 : rs[r], zi = v[2 * i + 1], zk = v[2 * k + 1]; if (zi > z !== zk > z) X.push(v[2 * i] + (z - zi) / (zk - zi) * (v[2 * k] - v[2 * i])); } X.sort((a, b) => a - b); for (let i = 0; i + 1 < X.length; i += 2) { const a = Math.max(0, Math.ceil((X[i] - X0) / cs - .5)), b = Math.min(G - 1, Math.floor((X[i + 1] - X0) / cs - .5)); for (let q = a; q <= b; q++) out[j * G + q] = val; } }
}
let XC; function xwChunk(cx, cz) { if (!XC) { XC = new Map(); const x = C.s.xw; for (let i = 0; i < x.length; i += 6) { const mx = (x[i] + x[i + 2]) / 20, mz = (x[i + 1] + x[i + 3]) / 20, k = Math.floor((mx - C.X0) / C.CS) + Math.floor((mz - C.Z0) / C.CS) * C.NX; (XC.get(k) || XC.set(k, []).get(k)).push([x[i] / 10, x[i + 1] / 10, x[i + 2] / 10, x[i + 3] / 10, x[i + 4]]); } } return XC.get(cx + cz * C.NX) || []; }
class MW { // road markings: pos.xyz(float, local) , u, v, type
  constructor(ox, oz) { this.v = []; this.i = []; this.ox = ox; this.oz = oz; }
  strip(L, R, us, wd, ty, yf) { const o = this.v.length / 6; for (let i = 0; i < L.length; i++) { this.v.push(L[i][0] - this.ox, yf(L[i]) + .012, L[i][2] - this.oz, us[i], 0, ty, R[i][0] - this.ox, yf(R[i]) + .012, R[i][2] - this.oz, us[i], wd, ty); if (i) { const a = o + 2 * i - 2; this.i.push(a, a + 1, a + 3, a, a + 3, a + 2, a, a + 3, a + 1, a, a + 2, a + 3); } } }
  line(P, wd, ty, deck) { const Q = [], us = []; let u = 0; for (let i = 0; i < P.length; i++) { if (i) { const a = P[i - 1], b = P[i], L = Math.hypot(b[0] - a[0], b[2] - a[2]), m = Math.ceil(L / 8); for (let k = 1; k <= m; k++) { Q.push([a[0] + (b[0] - a[0]) * k / m, a[1] + (b[1] - a[1]) * k / m, a[2] + (b[2] - a[2]) * k / m]); us.push(u + L * k / m); } u += L; } else { Q.push(P[0]); us.push(0); } }
    const l = [], r = []; for (let i = 0; i < Q.length; i++) { const a = Q[Math.max(0, i - 1)], b = Q[Math.min(Q.length - 1, i + 1)], dx = b[0] - a[0], dz = b[2] - a[2], L = Math.hypot(dx, dz) || 1, nx = -dz / L * wd / 2, nz = dx / L * wd / 2; l.push([Q[i][0] - nx, Q[i][1], Q[i][2] - nz]); r.push([Q[i][0] + nx, Q[i][1], Q[i][2] + nz]); } this.strip(l, r, us, wd, ty, deck ? p => p[1] : p => C.terr(p[0], p[2])); }
  zebra(x1, z1, x2, z2) { const L = Math.hypot(x2 - x1, z2 - z1); if (L < 3) return; const m = Math.ceil(L / 6), P = [], us = []; for (let i = 0; i <= m; i++) { P.push([x1 + (x2 - x1) * i / m, 0, z1 + (z2 - z1) * i / m]); us.push(L * i / m); } const nx = -(z2 - z1) / L * 1.9, nz = (x2 - x1) / L * 1.9; this.strip(P.map(p => [p[0] - nx, 0, p[2] - nz]), P.map(p => [p[0] + nx, 0, p[2] + nz]), us, 3.8, 3, p => C.terr(p[0], p[2])); }
}
// ---------- bridges, far skyline, fences, walls ----------
function buildDecks() {
  const w = new BW(65536), mk = new MW(0, 0); w.ox = 0; w.oz = 0; const out = []; const st = (m, c, s = 0) => ({ style: m, nb: 0, nf: 0, flag: 0, seed: s, len: 0, H: 0, c: [...c, 0], r: [0, 0, 0, 0] });
  const D = C.s, seg = [];
  // split decks into 600 m tiles so that int16 positions are enough
  C.decks.forEach((d, di) => { const w = new BW(4096); w.ox = d.x0 + d.nx; w.oz = d.z0 + d.nz; const v = D.dv, o = d.v0 * 4, map = new Int32Array(d.nv);
    for (let i = 0; i < d.nv; i++) { const x = v[o + 4 * i], y = v[o + 4 * i + 1], z = v[o + 4 * i + 2], l = v[o + 4 * i + 3]; map[i] = w.vert(x, y, z, 0, 1, 0, 3, x - w.ox, z - w.oz, st(d.foot ? 5 : l ? 1 : 0, [160, 160, 160])); }
    for (let i = 0; i < d.nt; i += 3) { const a = map[D.dt[d.t0 + i]], b = map[D.dt[d.t0 + i + 1]], c = map[D.dt[d.t0 + i + 2]], p = w.i16, ax = p[a * 16], az = p[a * 16 + 2], bx = p[b * 16], bz = p[b * 16 + 2], cx = p[c * 16], cz = p[c * 16 + 2]; (bx - ax) * (cz - az) - (bz - az) * (cx - ax) > 0 ? w.tri(a, c, b) : w.tri(a, b, c); }
    // underside
    for (let i = 0; i < d.nt; i += 3) { const V = [0, 1, 2].map(k => { const q = o + 4 * D.dt[d.t0 + i + k]; return [v[q], v[q + 1] - 1.1, v[q + 2]]; }); w.face(V, [0, -1, 0], 2, st(15, [150, 148, 142])); }
    let p = d.rl0; const cb = st(d.foot ? 11 : 13, d.foot ? [80, 84, 88] : [150, 142, 136]), rail_ = st(14, [44, 48, 46]);
    while (p < d.rl1) { const n = D.drl[p++], P = []; for (let i = 0; i < n; i++, p += 5) P.push([D.drl[p], D.drl[p + 1], D.drl[p + 2], D.drl[p + 3], D.drl[p + 4]]);
      for (let i = 0; i + 1 < n; i++) { const a = P[i], b = P[i + 1], L = Math.hypot(b[0] - a[0], b[2] - a[2]); if (L < .05) continue; const nx = (b[2] - a[2]) / L, nz = -(b[0] - a[0]) / L; w.face([[a[0], a[3], a[2]], [b[0], b[3], b[2]], [b[0], b[1] + .05, b[2]], [a[0], a[1] + .05, a[2]]], [nx, 0, nz], 2, cb, [[i * 5, a[3]], [i * 5 + L, b[3]], [i * 5 + L, b[1]], [i * 5, a[1]]]); w.face([[a[0], a[3], a[2]], [b[0], b[3], b[2]], [b[0], b[1] + .05, b[2]], [a[0], a[1] + .05, a[2]]], [-nx, 0, -nz], 2, cb);
        if (a[4] && !crosses([a[0], a[2]], [b[0], b[2]], (a[1] + b[1]) / 2)) { seg.push(a[0], a[2], b[0], b[2], Math.min(a[1], b[1]) - 1.2, Math.max(a[1], b[1]) + 1.05); const yaw = Math.atan2(b[2] - a[2], b[0] - a[0]), mx = (a[0] + b[0]) / 2 - nx * .15, mz = (a[2] + b[2]) / 2 - nz * .15, my = (a[1] + b[1]) / 2, pitch = Math.atan2(b[1] - a[1], L); box(w, mx, my + 1.0, mz, L / 2, .05, .07, rail_, yaw, pitch); box(w, mx, my + .14, mz, L / 2, .04, .04, rail_, yaw, pitch); rail(w, [a[0] - nx * .15, a[2] - nz * .15], [b[0] - nx * .15, b[2] - nz * .15], a[1] + .1, b[1] + .1, .94, rail_, d.foot ? .3 : .24); box(w, a[0] - nx * .15, a[1] + .55, a[2] - nz * .15, .09, .58, .09, d.foot ? rail_ : cb, yaw, 0, 2, 1); } } }
    for (const [x, z, y0, y1, r] of d.pil) box(w, x, (y0 + y1) / 2, z, r, (y1 - y0) / 2, r, st(15, [160, 156, 148]));
    out.push(w.done()); });
  // lane lines of roads that run over a bridge: on the deck where there is one, on the ground before and after it
  const lay = (x, z) => { const d = deckY(x, z); return d > 0 ? d : C.terr(x, z); };
  let q = 0; const m = D.dm; while (q < m.length) { const ty = m[q], wd = m[q + 1], n = m[q + 2]; q += 3; let Q = [], px = 0, pz = 0; const put = (x, z) => { const y = lay(x, z), o = Q[Q.length - 1]; if (o && Math.abs(y - o[1]) > .9) { if (Q.length > 1) mk.line(Q, wd, ty, true); Q = []; } Q.push([x, y, z]); };
    for (let i = 0; i < n; i++, q += 2) { const x = m[q], z = m[q + 1]; if (i) { const k = Math.max(1, Math.ceil(Math.hypot(x - px, z - pz) / 2)); for (let j = 1; j <= k; j++) put(px + (x - px) * j / k, pz + (z - pz) * j / k); } else put(x, z); px = x; pz = z; } if (Q.length > 1) mk.line(Q, wd, ty, true); }
  return { decks: out, mv: new Float32Array(mk.v), mi: new Uint32Array(mk.i), segs: new Float32Array(seg) };
}
function deckY(x, z) { let best = 0; for (const d of C.decks) { const i = (x - d.x0) / 2, j = (z - d.z0) / 2; if (i < 0 || j < 0 || i >= d.nx - 1 || j >= d.nz - 1) continue; const a = i | 0, b = j | 0, u = i - a, v = j - b, r = C.s.dr, k = d.r0 + b * d.nx + a; let s = 0, w = 0; for (const [q, t] of [[r[k], (1 - u) * (1 - v)], [r[k + 1], u * (1 - v)], [r[k + d.nx], (1 - u) * v], [r[k + d.nx + 1], u * v]]) if (q !== -32768) { s += (q + 5000) / 50 * t; w += t; } if (w > .3) best = Math.max(best, s / w); } return best; }
function buildFar(part, parts) {
  const f = C.s.far, tiles = new Map(); let p = 0, k = 0; const T = 1200;
  while (p < f.length) { const h = f[p] / 20, mn = f[p + 1] / 20, n = f[p + 2]; p += 3; const r = new Float64Array(2 * n); let cx = 0, cz = 0; for (let i = 0; i < n; i++) { r[2 * i] = f[p + 2 * i] / 2; r[2 * i + 1] = f[p + 2 * i + 1] / 2; cx += r[2 * i]; cz += r[2 * i + 1]; } p += 2 * n; k++; cx /= n; cz /= n; const tx = Math.floor(cx / T), tz = Math.floor(cz / T); if (((tx * 7 + tz * 13) % parts + parts) % parts !== part) continue;
    let w = tiles.get(tx + ',' + tz); if (!w) { w = new BW(8192); w.ox = (tx + .5) * T; w.oz = (tz + .5) * T; w.scale = 1; tiles.set(tx + ',' + tz, w); }
    if (Math.max(...r) - Math.min(...r) > 1e9) continue; let big = false; for (let i = 0; i < n; i++) if (Math.abs(r[2 * i] - w.ox) > 640 || Math.abs(r[2 * i + 1] - w.oz) > 640) big = true; if (big && n > 60) continue;
    const y0 = Math.abs(cx) < 3500 && Math.abs(cz) < 3500 ? C.terr(cx, cz) : 135 - 0, q = h01(k, 1, 2), st = h > 120 ? 6 : h > 60 ? (q < .5 ? 8 : q < .8 ? 6 : 4) : h > 24 ? (q < .55 ? 4 : q < .75 ? 8 : q < .9 ? 2 : 6) : q < .5 ? 2 : q < .8 ? 7 : 10; const pal = st === 6 ? [[60, 74, 84], [50, 62, 78], [84, 96, 100]] : [[206, 196, 176], [188, 176, 156], [214, 208, 196], [176, 150, 124], [196, 200, 200], [170, 160, 150]], c = pal[ihash(k, 5, 5) % pal.length], s = { style: st, seed: ihash(k, 9, 9) & 65535, mn, eave: h, H: h, c, r: [96, 94, 92], nf: Math.max(1, Math.min(250, Math.round(h / FH[st]))) };
    let hh = Math.min(h, 550), nE = n; for (let i = 0; i < n; i++) { const j = (i + 1) % n, ax = r[2 * i], az = r[2 * i + 1], bx = r[2 * j], bz = r[2 * j + 1], L = Math.hypot(bx - ax, bz - az); if (L < .5) continue; const S = wallState(s, 0, i, L, 0), nx = (bz - az) / L, nz = -(bx - ax) / L, o = w.n, bot = mn > 1 ? mn : -14; w.vert(ax, y0 + bot, az, nx, 0, nz, 0, L, bot, S); w.vert(bx, y0 + bot, bz, nx, 0, nz, 0, 0, bot, S); w.vert(bx, y0 + hh, bz, nx, 0, nz, 0, 0, hh, S); w.vert(ax, y0 + hh, az, nx, 0, nz, 0, L, hh, S); w.tri(o, o + 2, o + 1); w.tri(o, o + 3, o + 2); }
    cap(w, [r], y0 + hh, { style: 0, nb: 0, nf: 0, flag: 0, seed: s.seed, len: 0, H: 0, c: [100, 98, 96, 0], r: [100, 98, 96, 0] }); }
  return [...tiles.values()].map(w => w.done());
}
function buildFences() { // grouped in 400 m tiles
  const f = C.s.fence, tiles = new Map(), seg = []; const st = (m, c, s = 0) => ({ style: m, nb: 0, nf: 0, flag: 0, seed: s, len: 0, H: 0, c: [...c, 0], r: [0, 0, 0, 0] }); let p = 0, id = 0;
  const get = (x, z) => { const a = Math.floor((x - C.X0) / TS), b = Math.floor((z - C.Z0) / TS), k = a + ',' + b; let w = tiles.get(k); if (!w) { w = new BW(4096); w.ox = C.X0 + (a + .5) * TS; w.oz = C.Z0 + (b + .5) * TS; tiles.set(k, w); } return w; };
  const wall = (w, a, b, y0a, y0b, h, th, S, topS) => { const L = Math.hypot(b[0] - a[0], b[1] - a[1]), nx = (b[1] - a[1]) / L * th / 2, nz = -(b[0] - a[0]) / L * th / 2; for (const e of [1, -1]) w.face([[a[0] + nx * e, y0a - 1.2, a[1] + nz * e], [b[0] + nx * e, y0b - 1.2, b[1] + nz * e], [b[0] + nx * e, y0b + h, b[1] + nz * e], [a[0] + nx * e, y0a + h, a[1] + nz * e]], [nx * e * 2 / th, 0, nz * e * 2 / th], 2, S, [[0, -1.2], [L, -1.2], [L, h], [0, h]]); w.face([[a[0] + nx, y0a + h, a[1] + nz], [b[0] + nx, y0b + h, b[1] + nz], [b[0] - nx, y0b + h, b[1] - nz], [a[0] - nx, y0a + h, a[1] - nz]], [0, 1, 0], 2, topS || S); for (const [q, y, d] of [[a, y0a, -1], [b, y0b, 1]]) w.face([[q[0] + nx, y - 1.2, q[1] + nz], [q[0] - nx, y - 1.2, q[1] - nz], [q[0] - nx, y + h, q[1] - nz], [q[0] + nx, y + h, q[1] + nz]], [(b[0] - a[0]) / L * d, 0, (b[1] - a[1]) / L * d], 2, S); };
  while (p < f.length) { const kind = f[p], h = f[p + 1] / 100, n = f[p + 2]; p += 3; const P = []; for (let i = 0; i < n; i++, p += 2) P.push([f[p] / 10, f[p + 1] / 10]); id++; const q = h01(id, 2, 3);
    for (let i = 0; i + 1 < n; i++) { const a0 = P[i], b0 = P[i + 1], L0 = Math.hypot(b0[0] - a0[0], b0[1] - a0[1]); if (L0 < .3) continue; const cut = kind !== 5 && crosses(a0, b0, C.terr((a0[0] + b0[0]) / 2, (a0[1] + b0[1]) / 2)), parts = Math.ceil(L0 / (cut ? 2 : kind === 5 ? 24 : 12));
      for (let k = 0; k < parts; k++) { const a = [a0[0] + (b0[0] - a0[0]) * k / parts, a0[1] + (b0[1] - a0[1]) * k / parts], b = [a0[0] + (b0[0] - a0[0]) * (k + 1) / parts, a0[1] + (b0[1] - a0[1]) * (k + 1) / parts], ya = C.terr(...a) + .1, yb = C.terr(...b) + .1, w = get((a[0] + b[0]) / 2, (a[1] + b[1]) / 2), L = L0 / parts, yaw = Math.atan2(b[1] - a[1], b[0] - a[0]), pit = Math.atan2(yb - ya, L), mx = (a[0] + b[0]) / 2, mz = (a[1] + b[1]) / 2, my = (ya + yb) / 2; if (cut && crosses(a, b, my)) continue;
        if (kind !== 6) seg.push(a[0], a[1], b[0], b[1], Math.min(ya, yb) - 1, Math.max(ya, yb) + h);
        if (kind === 5) { const kg = a[0] > 480, red = kg ? st(16, [186, 134, 112]) : st(16, [150, 52, 40]); wall(w, a, b, ya, yb, h, 3.6, red, st(13, [120, 116, 110])); const m = Math.max(1, Math.round(L / 2.1)), nx = (b[1] - a[1]) / L, nz = -(b[0] - a[0]) / L, along = 1.35; for (let j = 0; j < m; j++) { const t = (j + .5) / m, x = a[0] + (b[0] - a[0]) * t + nx * 1.4, z = a[1] + (b[1] - a[1]) * t + nz * 1.4, y = ya + (yb - ya) * t + h; box(w, x, y + .9, z, along / 2, .9, .35, red, yaw, 0, 2, 1); for (const e of [-1, 1]) box(w, x + (b[0] - a[0]) / L * e * along * .3, y + 2.0, z + (b[1] - a[1]) / L * e * along * .3, along * .2, .32, .35, red, yaw, 0, 2, 1); box(w, x, y + 1.74, z, along / 2 + .03, .05, .4, st(10, [222, 216, 204]), yaw); } if (kg) { const wh = st(10, [216, 206, 188]); for (const e of [-1, 1]) { const px = nx * 1.86 * e, pz = nz * 1.86 * e; box(w, mx + px, my + h - 1.5, mz + pz, L / 2, .14, .1, wh, yaw, pit); box(w, mx + px, my + h - .12, mz + pz, L / 2, .16, .16, wh, yaw, pit); box(w, mx + px, my + 1.3, mz + pz, L / 2, .2, .14, wh, yaw, pit); } for (let j = 0; j < m; j++) { const t = (j + .5) / m, x = a[0] + (b[0] - a[0]) * t - nx * 1.6, z = a[1] + (b[1] - a[1]) * t - nz * 1.6, y = ya + (yb - ya) * t + h; box(w, x, y + .9, z, along / 2, .9, .3, red, yaw, 0, 2, 1); for (const e of [-1, 1]) { box(w, x + (b[0] - a[0]) / L * e * along * .3, y + 2, z + (b[1] - a[1]) / L * e * along * .3, along * .2, .32, .3, red, yaw, 0, 2, 1); } for (const e of [-1, 1]) box(w, x - nx * .28 * (e < 0 ? 1 : -11.7), y - 2.6, z - nz * .28 * (e < 0 ? 1 : -11.7), .28, .5, .03, st(14, [26, 22, 20]), yaw); } }
          const m2 = [a[0] + (b[0] - a[0]) / 2 - nx * 1.6, a[1] + (b[1] - a[1]) / 2 - nz * 1.6]; box(w, m2[0], my + h + .5, m2[1], L / 2, .5, .2, red, yaw, pit, 2, 1); }
        else if (kind === 1 || kind === 2) { const S = kind === 2 ? st(13, [150, 142, 132]) : q < .4 ? st(12, [160, 92, 70]) : q < .75 ? st(10, [214, 200, 164]) : st(15, [168, 166, 160]); wall(w, a, b, ya, yb, h, kind === 2 ? .5 : .32, S, st(13, [140, 136, 130])); if (kind === 1) box(w, a[0], ya + h / 2 + .1, a[1], .28, h / 2 + .2, .28, S, yaw, 0, 2, 1); }
        else if (kind === 3) { const m = Math.ceil(L / 1.2); for (let j = 0; j < m; j++) { const t = (j + .5) / m; box(w, a[0] + (b[0] - a[0]) * t, ya + (yb - ya) * t + h / 2 - .05 + .06 * h01(id, j, i), a[1] + (b[1] - a[1]) * t, L / m / 2 + .03, h / 2 + .06, .36 + .05 * h01(id, j, i + 9), st(17, [54, 82, 34], id & 255), yaw, 0, 2, 1); } }
        else if (kind === 6) { box(w, a[0], ya + h / 2, a[1], .06, h / 2, .06, st(14, [40, 40, 42]), yaw, 0, 2, 1); box(w, mx, my + h * .72, mz, L / 2, .02, .02, st(14, [50, 50, 52]), yaw, pit); }
        else { const col = kind === 4 ? (q < .3 ? [70, 120, 70] : q < .5 ? [60, 64, 68] : q < .75 ? [40, 42, 44] : [196, 180, 60]) : q < .6 ? [30, 32, 34] : [48, 70, 54], S = st(14, col); rail(w, a, b, ya, yb, h, S, kind === 4 ? .34 : .17); box(w, a[0], ya + h / 2, a[1], .035, h / 2 + .06, .035, S, yaw, 0, 2, 1); } } } }
  // embankment: granite wall down to the water and parapet
  const b = C.s.bank; p = 0; while (p < b.length) { const n = b[p++], P = []; for (let i = 0; i < n; i++, p += 2) P.push([b[p] / 10, b[p + 1] / 10]); for (let i = 0; i + 1 < n; i++) { const a0 = P[i], b0 = P[i + 1], L0 = Math.hypot(b0[0] - a0[0], b0[1] - a0[1]); if (L0 < .2) continue; const parts = Math.ceil(L0 / 14); for (let k = 0; k < parts; k++) { const a = [a0[0] + (b0[0] - a0[0]) * k / parts, a0[1] + (b0[1] - a0[1]) * k / parts], c = [a0[0] + (b0[0] - a0[0]) * (k + 1) / parts, a0[1] + (b0[1] - a0[1]) * (k + 1) / parts], w = get((a[0] + c[0]) / 2, (a[1] + c[1]) / 2), ya = Math.max(C.terr(...a), 122), yb = Math.max(C.terr(...c), 122), L = L0 / parts, nx = (c[1] - a[1]) / L, nz = -(c[0] - a[0]) / L, G = st(18, [156, 142, 134]); for (const e of [1, -1]) w.face([[a[0] + nx * .3 * e, 117, a[1] + nz * .3 * e], [c[0] + nx * .3 * e, 117, c[1] + nz * .3 * e], [c[0] + nx * .3 * e, yb + 1.0, c[1] + nz * .3 * e], [a[0] + nx * .3 * e, ya + 1.0, a[1] + nz * .3 * e]], [nx * e, 0, nz * e], 2, G, [[0, 117 - ya], [L, 117 - yb], [L, 1], [0, 1]]); w.face([[a[0] + nx * .3, ya + 1, a[1] + nz * .3], [c[0] + nx * .3, yb + 1, c[1] + nz * .3], [c[0] - nx * .3, yb + 1, c[1] - nz * .3], [a[0] - nx * .3, ya + 1, a[1] - nz * .3]], [0, 1, 0], 2, st(13, [158, 146, 138])); seg.push(a[0], a[1], c[0], c[1], 115, Math.max(ya, yb) + 1); } } }
  return { tiles: [...tiles.values()].map(w => w.done()), segs: new Float32Array(seg) };
}
function buildWater() {
  const v = [], idx = []; for (const [k, y] of [['river', C.waterY], ['pond', 0]]) { const r = C.s[k]; let p = 0; while (p < r.length) { let n = r[p++]; const V = [], h = []; while (n--) { const m = r[p++]; if (V.length) h.push(V.length / 2); for (let i = 0; i < 2 * m; i++) V.push(r[p + i] / 8); p += 2 * m; } let yy = y; if (!y) { yy = 1e9; for (let i = 0; i < V.length; i += 2) yy = Math.min(yy, C.terr(V[i], V[i + 1])); yy -= .1; } const t = earcut(V, h), o = v.length / 3; for (let i = 0; i < V.length; i += 2) v.push(V[i], yy, V[i + 1]); for (let i = 0; i < t.length; i += 3) idx.push(o + t[i], o + t[i + 1], o + t[i + 2]); } }
  return { v: new Float32Array(v), i: new Uint32Array(idx) };
}
const collect = (o, s = new Set()) => { if (o instanceof ArrayBuffer) s.add(o); else if (ArrayBuffer.isView(o)) s.add(o.buffer); else if (Array.isArray(o)) o.length < 300 && o.forEach(v => typeof v === 'object' && v && collect(v, s)); else if (o && typeof o === 'object') for (const k in o) collect(o[k], s); return s; };
onmessage = async e => {
  const { id, op, a } = e.data; let r;
  try {
    if (op === 'load') { r = await gunzip(a[0]); C = new CityData(r.slice(0)); }
    else if (op === 'init') { C = new CityData(a[0]); r = 1; }
    else r = ({ tile: buildTile, detail: buildDetail, ground: buildGround, decks: buildDecks, far: buildFar, fences: buildFences, water: buildWater })[op](...a);
    postMessage({ id, r }, [...collect(r)]);
  } catch (x) { postMessage({ id, err: x?.net ? x.message : op + ': ' + (x && x.stack || x), net: !!x?.net }); }
};
