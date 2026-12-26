// What passes over the ground stays on it for a while: rubber from sliding tyres, wheel tracks and footprints in the snow.
// One ring of quads, laid over the lit road by multiplying, so it is right by day, by night and under a lamp.
import { gl, buffer, vao } from './gl.js';
import { hyp } from './nav.js';
const N = 3000, F = 7; /* x y z | across along | strength birth */
export class Tracks {
  constructor(g) { this.g = g; this.a = new Float32Array(N * 4 * F); this.n = 0; this.i = 0; this.lo = N; this.hi = 0; this.t = 0; }
  init() {
    const ix = new Uint16Array(N * 6); for (let i = 0; i < N; i++) ix.set([0, 1, 2, 2, 1, 3].map(q => q + i * 4), i * 6);
    this.b = buffer(this.a, gl.DYNAMIC_DRAW); this.v = vao([[0, this.b, 3, gl.FLOAT, 0, F * 4, 0], [1, this.b, 4, gl.FLOAT, 0, F * 4, 12]], buffer(ix, gl.STATIC_DRAW, gl.ELEMENT_ARRAY_BUFFER));
  }
  quad(p, s) { /* p: four corners, left and right of the start, left and right of the end; s: strength at the start and the end */
    const o = this.i * 4 * F, a = this.a, t = this.t; for (let k = 0; k < 4; k++) { const q = o + k * F; a[q] = p[k][0]; a[q + 1] = p[k][1]; a[q + 2] = p[k][2]; a[q + 3] = k & 1 ? 1 : -1; a[q + 4] = s[2] ? (k < 2 ? -1 : 1) : 0; a[q + 5] = s[k >> 1]; a[q + 6] = t; }
    this.lo = Math.min(this.lo, this.i); this.hi = Math.max(this.hi, this.i + 1); this.i = (this.i + 1) % N; this.n = Math.min(N, this.n + 1);
  }
  wheel(L, x, z, y, w, s) { /* one wheel: a ribbon that grows as it rolls. s > 0 rubber, s < 0 snow */
    const W = this.g.world, d = L.p ? hyp(x - L.p[0], z - L.p[2]) : 0; if (!s || L.p && (d > 4 || Math.sign(s) !== Math.sign(L.s))) { L.p = null; if (!s) return; }
    if (!L.p) { L.p = [x, y, z]; L.s = s; L.e = null; return; } if (d < (s > 0 ? .32 : .55)) return;
    const nx = -(z - L.p[2]) / d * w, nz = (x - L.p[0]) / d * w, yy = W.ground(x, z, y + .6) + .014, e = [[x - nx, yy, z - nz], [x + nx, yy, z + nz]], q = L.e || [[L.p[0] - nx, L.p[1], L.p[2] - nz], [L.p[0] + nx, L.p[1], L.p[2] + nz]];
    if (Math.abs(yy - L.p[1]) < .35) this.quad([q[0], q[1], e[0], e[1]], [L.e ? L.s : s * .15, s]); L.p = [x, yy, z]; L.e = e; L.s = s;
  }
  foot(x, z, y, yaw, side) { const c = Math.sin(yaw), s = Math.cos(yaw), ox = -s * .09 * side, oz = c * .09 * side, w = .055, l = .145, X = x + ox, Z = z + oz, Y = this.g.world.ground(X, Z, y + .5) + .014; if (Math.abs(Y - y) > .25) return; const C = (a, b) => [X + c * a - s * b, Y, Z + s * a + c * b]; this.quad([C(-l, w), C(-l, -w), C(l, w), C(l, -w)], [-1, -1, 1]); }
  update(dt) {
    const g = this.g, r = g.r.w, P = g.player, me = P.veh; this.t += dt; if (g.rooms.inside) return; const snow = r.snow > .35 ? Math.min(1, r.snow * 1.2) : 0, c = g.cam.pos;
    const car = v => { const m = v.m; if (v.k === 'heli' || m.nodrive || !m.wheels?.length || v.air > .1) { v.trk = null; return; } const T = v.trk ??= [{}, {}, {}, {}], own = v === me, sl = own ? v.slip || 0 : 0, u = Math.abs(v.u ?? v.v ?? 0), wet = r.wet > .45 || r.rain > .3; let s = 0; if (snow) s = u > .4 ? -snow : 0; else if (sl > .22 && u > 2.5 && !wet) s = Math.min(1, (sl - .1) * 1.3);
      for (let i = snow && !own ? 2 : 0; i < 4; i++) { const f = i < 2, q = !snow && f && !(v.brake && sl > .4) ? 0 : s; if (!q && !T[i].p) continue; const p = v.pt(f ? m.fx || m.hx * .6 : m.rx || -m.hx * .6, 0, (i & 1 ? 1 : -1) * (m.tr || m.hz * .8)); this.wheel(T[i], p[0], p[2], v.y, .1 + m.hz * .02, q); } };
    if (me) car(me); else if (P.lastV?.body && hyp(P.lastV.vx, P.lastV.vz) > .5) car(P.lastV);
    if (snow) { let n = 0; for (const v of g.traffic.cars) if (v !== me && n < 14 && hyp(v.x - c[0], v.z - c[2]) < 55) { n++; car(v); }
      const step = (a, v, x, y, z, yaw) => { if (v < .4) return; a.ftd = (a.ftd || 0) + v * dt; if (a.ftd > (v > 3 ? 1.25 : .68)) { a.ftd = 0; a.fts = -(a.fts || 1); this.foot(x, z, y, yaw, a.fts); } };
      if (!me && P.air < .1 && !P.wetw && !P.a.rag) step(P, P.v, P.x, P.y, P.z, P.yaw); for (const a of g.crowd.list) { if (a.rag || a.seat || a.gone || a.dist > 24) continue; const v = a.fpx === undefined || dt <= 0 ? 0 : hyp(a.x - a.fpx, a.z - a.fpz) / dt; a.fpx = a.x; a.fpz = a.z; if (v < 9) step(a, v, a.x, a.y, a.z, a.yaw); } }
  }
  draw(p) { if (!this.n) return; if (!this.b) this.init(); else if (this.hi > this.lo) { gl.bindBuffer(gl.ARRAY_BUFFER, this.b); gl.bufferSubData(gl.ARRAY_BUFFER, this.lo * 4 * F * 4, this.a.subarray(this.lo * 4 * F, this.hi * 4 * F)); } this.lo = N; this.hi = 0; p.set('uT', this.t); gl.bindVertexArray(this.v); gl.drawElements(gl.TRIANGLES, this.n * 6, gl.UNSIGNED_SHORT, 0); gl.bindVertexArray(null); }
}
