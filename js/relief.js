// Real facade geometry around the viewer: windows, sills, pilasters, cornices and balconies as meshes (assets/relief.bin).
// The flat walls behind them are cut away in the shader for exactly the cells listed here, and depth eases to zero at the edge.
import { gl, buffer, clamp } from './gl.js';
import { gunzip } from './net.js';
const MAXC = 512 * 24;
export class Relief {
  async load(url) { this.raw = await gunzip(url); return this; }
  init(R, near) {
    this.R = R; this.near = near; const D = new DataView(this.raw), jl = D.getUint32(4, true), vl = D.getUint32(8, true), il = D.getUint32(12, true); this.M = JSON.parse(new TextDecoder().decode(new Uint8Array(this.raw, 16, jl))); const vb = buffer(new Uint8Array(this.raw, 16 + jl, vl)), ib = this.ib = buffer(new Uint16Array(this.raw.slice(16 + jl + vl, 16 + jl + vl + il)), gl.STATIC_DRAW, gl.ELEMENT_ARRAY_BUFFER); this.raw = null; this.vb = vb;
    this.tx = gl.createTexture(); gl.activeTexture(gl.TEXTURE0 + 15); gl.bindTexture(gl.TEXTURE_2D, this.tx); gl.texStorage2D(gl.TEXTURE_2D, 1, gl.RGBA32UI, 1536, MAXC / 512); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.NEAREST); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.NEAREST); this.T = { t: this.tx, target: gl.TEXTURE_2D };
    // every module gets its own array object with its vertices bound from zero, so indices stay 16-bit
    this.V = this.M.map(m => m.map(([v0, nv, i0, ni]) => { const a = gl.createVertexArray(); gl.bindVertexArray(a); gl.bindBuffer(gl.ARRAY_BUFFER, vb); const o = v0 * 12; gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.UNSIGNED_SHORT, false, 12, o); gl.enableVertexAttribArray(1); gl.vertexAttribPointer(1, 1, gl.SHORT, false, 12, o + 4); gl.enableVertexAttribArray(2); gl.vertexAttribPointer(2, 4, gl.BYTE, false, 12, o + 8); gl.enableVertexAttribArray(3); gl.vertexAttribDivisor(3, 1); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, ib); gl.bindVertexArray(null); return { a, i0: i0 * 2, n: ni }; }));
    this.data = new Uint32Array(MAXC * 12); this.f = new Float32Array(this.data.buffer); this.n = 0; this.B = []; this.ref = [1e9, 0, 0]; this.rc = 0; this.ver = -1; this.idx = [0, 1, 2, 3].map(() => gl.createBuffer()); this.tmp = new Uint32Array(MAXC); this.on = 1;
  }
  // choose the cells: runs when the viewer has moved a little, or a tile has arrived
  update(world, e, R = this.R) {
    if (!this.M || !this.on) { this.n = 0; this.rc = 0; return; } const d = Math.hypot(e[0] - this.ref[0], e[1] - this.ref[1], e[2] - this.ref[2]); if (d < 1.6 && this.ver === world.detVer && this.r0 === R) return; this.ver = world.detVer; this.r0 = R; const ref = this.ref = [e[0], e[1], e[2]], C = world.C; let rc = R; const list = [];
    for (let j = Math.floor((e[2] - R - C.Z0) / 200); j <= Math.floor((e[2] + R - C.Z0) / 200); j++) for (let i = Math.floor((e[0] - R - C.X0) / 200); i <= Math.floor((e[0] + R - C.X0) / 200); i++) { if (i < 0 || j < 0 || i >= C.NX || j >= C.NZ) continue; const m = world.det.get(j * C.NX + i); if (m && !m.wait) { if (m.cw) list.push(m); continue; } const x0 = C.X0 + i * 200, z0 = C.Z0 + j * 200; rc = Math.min(rc, Math.hypot(e[0] - clamp(e[0], x0 - 30, x0 + 230), e[2] - clamp(e[2], z0 - 30, z0 + 230)) - 1); }
    // buildings reach over the border of the cell that owns them, hence the margin
    rc = Math.max(0, rc); const near = this.near, L0 = this.M.length, bk = Array.from({ length: L0 * 2 }, () => []); let n = 0;
    if (rc > 3) for (const m of list) { const W = m.cw, O = m.co, F = m.cf ??= new Float32Array(O.buffer, O.byteOffset, O.length); for (let w = 0; w < W.length; w += 8) { const dx = e[0] - W[w + 4], dz = e[2] - W[w + 6], pd = dx * W[w + 2] + dz * W[w + 3]; if (pd < -9 || pd > rc) continue; const al = Math.abs(-dx * W[w + 3] + dz * W[w + 2]) - W[w + 7]; if (al > rc) continue; const a = W[w] * 12, b = a + W[w + 1] * 12; for (let o = a; o < b; o += 12) { const X = F[o] + F[o + 4] * .5 - e[0], Y = F[o + 1] + F[o + 3] * .5 - e[1], Z = F[o + 2] + F[o + 5] * .5 - e[2], q = X * X + Y * Y + Z * Z; if (q > (rc + .06) ** 2) continue; const l = O[o + 6] >> 16 & 255; bk[l * 2 + (q < near * near ? 0 : 1)].push(m, o); } } }
    const D = this.data; this.B = []; for (let k = 0; k < bk.length; k++) { const b = bk[k]; if (!b.length) continue; const s = n; for (let i = 0; i < b.length && n < MAXC; i += 2) { const O = b[i].co, o = b[i + 1]; for (let q = 0; q < 12; q++) D[n * 12 + q] = O[o + q]; n++; } this.B.push([k >> 1, k & 1, s, n - s]); }
    this.n = n; this.rc = n < MAXC ? rc : 0; if (!this.rc) this.n = 0; if (n) { const h = Math.ceil(n / 512); gl.activeTexture(gl.TEXTURE0 + 15); gl.bindTexture(gl.TEXTURE_2D, this.tx); gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, 1536, h, gl.RGBA_INTEGER, gl.UNSIGNED_INT, D, 0); }
  }
  get rcv() { return [this.ref[0], this.ref[1], this.ref[2], this.rc]; }
  draw(r, P, ps, slot) {
    if (!this.n) return; const fr = ps.fr, F = this.f, T = this.tmp, sh = ps.kind === 's', eye = ps.eye; let n = 0; const J = []; const np = sh ? 4 : 6;
    for (const [l, d, s, c] of this.B) { const a = n; for (let i = s; i < s + c; i++) { const o = i * 12, tx = F[o + 4], tz = F[o + 5], x = F[o] + tx * .5, y = F[o + 1] + F[o + 3] * .5, z = F[o + 2] + tz * .5, rad = 2.9; if (!sh && (eye[0] - x) * -tz + (eye[2] - z) * tx < -2) continue; let ok = 1; for (let k = 0; k < np * 4; k += 4) { if (fr[k] * x + fr[k + 1] * y + fr[k + 2] * z + fr[k + 3] < -rad) { ok = 0; break; } } if (ok) T[n++] = i; } if (n > a) J.push([l, sh ? 1 : d, a, n - a]); }
    if (!n) return; P.tex('uCel', this.T).set('uRc', this.rcv); const b = this.idx[slot]; gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, T, gl.STREAM_DRAW, 0, n);
    for (const [l, d, a, c] of J) { const v = this.V[l][d]; gl.bindVertexArray(v.a); gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.vertexAttribIPointer(3, 1, gl.UNSIGNED_INT, 4, a * 4); r.draw(v.n, v.i0, gl.UNSIGNED_SHORT, c); }
  }
}
