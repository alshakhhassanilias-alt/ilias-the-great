// Lawns around the viewer: patches of real, scanned grass blades (assets/grass.bin), planted wherever the map has grass.
import { gl, buffer, vao } from './gl.js';
import { gunzip } from './net.js';
import { h01 } from './citydata.js';
const CELL = 4, STEP = .72, N = Math.ceil(CELL / STEP), LAWN = 4;
export class Grass {
  async load(url) { this.raw = await gunzip(url); return this; }
  init(near, far) {
    this.near = near; this.far = far; const D = new DataView(this.raw), jl = D.getUint32(4, true), H = JSON.parse(new TextDecoder().decode(new Uint8Array(this.raw, 8, jl))), o = 8 + jl; this.cells = new Map(); this.n = 0; this.f = [0, 1, 2].map(() => new Float32Array(4 * 512)); this.c = [0, 0, 0];
    this.P = H.map(([v0, nv, i0, ni]) => { const b = buffer(new Uint8Array(this.raw, o + v0, nv * 20)), i = gl.createBuffer(); return { i, n: ni, vao: vao([[0, b, 3, gl.SHORT, 0, 20, 0], [1, b, 2, gl.SHORT, 0, 20, 6], [2, b, 1, gl.UNSIGNED_SHORT, 0, 20, 10], [3, b, 4, gl.BYTE, 1, 20, 12], [4, b, 4, gl.UNSIGNED_BYTE, 1, 20, 16], [5, i, 4, gl.FLOAT, 0, 16, 0, 1]], buffer(new Uint16Array(this.raw.slice(o + i0, o + i0 + ni * 2)), gl.STATIC_DRAW, gl.ELEMENT_ARRAY_BUFFER)) }; }); this.raw = null;
  }
  // the patches of one 4 m square; undefined while the ground there is still loading
  cell(w, i, j) {
    const k = i * 65536 + j, C = w.C; let c = this.cells.get(k); if (c) { c.t = this.tick; return c; } const x0 = i * CELL, z0 = j * CELL, gi = (x, z) => Math.floor((z - C.Z0) / 200) * C.NX + Math.floor((x - C.X0) / 200); for (const [x, z] of [[x0, z0], [x0 + CELL, z0 + CELL]]) if (x > C.X0 && z > C.Z0 && x < C.X0 + C.NX * 200 && z < C.Z0 + C.NZ * 200 && !w.cls.has(gi(x, z))) return;
    const L = []; for (let a = 0; a < N; a++) for (let b = 0; b < N; b++) { const s = i * 7919 + a, t = j * 7919 + b, x = x0 + (a + .5 + (h01(s, t, 1) - .5) * .5) * CELL / N, z = z0 + (b + .5 + (h01(s, t, 2) - .5) * .5) * CELL / N; if (w.surf(x, z) !== LAWN || w.surf(x + .42, z) !== LAWN || w.surf(x - .42, z) !== LAWN || w.surf(x, z + .42) !== LAWN || w.surf(x, z - .42) !== LAWN) continue; L.push(x, C.terr(x, z) + .11, z, Math.floor(h01(s, t, 3) * 255) + h01(s, t, 4) * .98); }
    this.cells.set(k, c = { a: new Float32Array(L), x: x0 + CELL / 2, z: z0 + CELL / 2, y: L.length ? L[1] : 0, t: this.tick }); if (this.cells.size > 900) for (const [q, v] of this.cells) if (v.t < this.tick - 120) this.cells.delete(q); return c;
  }
  put(l, a) { const n = this.c[l] + a.length; if (n > this.f[l].length) { const f = new Float32Array(n * 2); f.set(this.f[l]); this.f[l] = f; } this.f[l].set(a, this.c[l]); this.c[l] = n; }
  draw(r, w, eye, fr, walker) {
    this.tick = (this.tick || 0) + 1; this.tris = 0; if (!this.on) return; const R = this.far, e = eye; if (e[1] - w.C.terr(e[0], e[2]) > R + 12) return; this.c.fill(0); const R2 = (R + 3) ** 2;
    for (let i = Math.floor((e[0] - R) / CELL); i <= Math.floor((e[0] + R) / CELL); i++) for (let j = Math.floor((e[2] - R) / CELL); j <= Math.floor((e[2] + R) / CELL); j++) { const x = (i + .5) * CELL, z = (j + .5) * CELL, d2 = (x - e[0]) ** 2 + (z - e[2]) ** 2; if (d2 > R2) continue; const c = this.cell(w, i, j); if (!c || !c.a.length) continue; let ok = 1; for (let k = 0; k < 24; k += 4) if (fr[k] * x + fr[k + 1] * c.y + fr[k + 2] * z + fr[k + 3] < -3.4) { ok = 0; break; } if (!ok) continue; const d = Math.sqrt(d2); if (d < this.near + 3) this.put(i + j & 1, c.a); if (d > this.near - 6) this.put(2, c.a); }
    if (!this.c.some(n => n)) return; const p = r.p.grs.use().tex('gC', w.tex.gC).tex('noiseT', r.noise).set('uWalk', walker[0], walker[1], walker[2], walker[3]); gl.disable(gl.CULL_FACE);
    for (let l = 0; l < 3; l++) { const n = this.c[l], P = this.P[l]; if (!n) continue; l === 2 ? p.set('uR', this.near - 3, this.near, R - 6, R) : p.set('uR', -2, -1, this.near - 3, this.near); gl.bindBuffer(gl.ARRAY_BUFFER, P.i); gl.bufferData(gl.ARRAY_BUFFER, this.f[l], gl.STREAM_DRAW, 0, n); gl.bindVertexArray(P.vao); r.draw(P.n, 0, gl.UNSIGNED_SHORT, n / 4); this.tris += P.n / 3 * n / 4; } gl.enable(gl.CULL_FACE);
  }
}
