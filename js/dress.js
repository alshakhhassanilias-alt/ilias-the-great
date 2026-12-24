// Lived-in pavements: café tables outside cafés, rows of e-scooters, bins behind the houses. Placed once per block as it
// comes near, only where a person could still walk past, and solid like everything else.
import { h01 } from './citydata.js';
import { propVAO, drawInst } from './world.js';
const T5 = [0, 0, 0, 0, 0], KIND = { cafe: { r: .95, h: .9, d: 26, max: 230 }, scooter: { r: .5, h: 1, d: 16, max: 170 }, skip: { r: .75, h: 1.35, d: 28, max: 240 } };
export class Dress {
  constructor(world, street) { this.w = world; this.st = street; this.done = new Set(); this.it = {}; this.v = {}; for (const k in KIND) if (world.M[k]) { this.it[k] = []; this.v[k] = world.M[k].map(propVAO); } this.buf = new Float32Array(8 * 400); this.t = 0; }
  free(x, z, r) { const w = this.w, y = w.C.terr(x, z); if (w.surf(x, z) < 2 || w.inWater(x, z) || w.roofAt(x, z) > y + 1) return false; for (const [a, b] of [[r, 0], [-r, 0], [0, r], [0, -r]]) if (w.surf(x + a, z + b) < 2 || Math.abs(w.C.terr(x + a, z + b) - y) > .16 * r + .05) return false; w.push(x, z, r + .1, y + .3, y + 1.6, T5); return Math.hypot(T5[0] - x, T5[1] - z) < .02; }
  put(k, x, z, yaw, s = 1) { const K = KIND[k], w = this.w; if (!this.it[k] || K.r && !this.free(x, z, K.r)) return false; const y = w.ground(x, z); this.it[k].push([x, y, z, yaw, 1, 1, 1, s]); if (K.r) { const a = K.r * .72, q = [[-a, -a], [a, -a], [a, a], [-a, a]], S = []; for (let i = 0; i < 4; i++) { const p = q[i], n = q[(i + 1) % 4]; S.push(x + p[0], z + p[1], x + n[0], z + n[1], y - .3, y + K.h); } w.addSegs(new Float32Array(S)); } return true; }
  block(i, j) {
    const C = this.w.C, D = this.w.doors.get(j * C.NX + i); if (!D) return; const key = j * C.NX + i; if (this.done.has(key)) return; this.done.add(key); const x0 = C.X0 + i * 200, z0 = C.Z0 + j * 200, inn = (x, z) => x >= x0 && x < x0 + 200 && z >= z0 && z < z0 + 200;
    for (const [x, z, cat, , nx, nz] of this.st.shops) { if (!inn(x, z) || !/cafe|bakery|bar|rest|fast/.test(cat)) continue; const h = h01(x * 10 | 0, z * 10 | 0, 3); if (h > .6) continue; const yaw = Math.atan2(nz, nx); let n = 0; for (const o of [-1, 1, -2, 2]) { if (n > 1 + h * 4) break; const X = x + nx * 1.5 - nz * o * 2.1, Z = z + nz * 1.5 + nx * o * 2.1; if (this.put('cafe', X, Z, yaw + o)) n++; } }
    const b = C.s.p_bike; for (let k = 0; k < b.length; k += 3) { const x = b[k] / 10, z = b[k + 1] / 10, a = b[k + 2] / 1e4; if (!inn(x, z) || h01(k, 5, 1) > .7) continue; const c = Math.cos(a), s = Math.sin(a); for (let n = 0; n < 5; n++) this.put('scooter', x - s * (2.6 + n * .72), z + c * (2.6 + n * .72), a + (h01(k, n, 2) - .5) * .3); }
    for (let k = 0; k < D.length; k += 5) { const h = h01(D[k] * 10 | 0, D[k + 2] * 10 | 0, 7), nx = D[k + 3], nz = D[k + 4]; if (h < .16) { const yaw = Math.atan2(nz, nx); for (const o of [3.2, 5]) this.put('skip', D[k] + nx * .7 - nz * o, D[k + 2] + nz * .7 + nx * o, yaw + Math.PI / 2); } else if (h > .86) for (let n = 0; n < 4; n++) this.put('scooter', D[k] + nx * .9 - nz * (2.6 + n * .75), D[k + 2] + nz * .9 + nx * (2.6 + n * .75), Math.atan2(nz, nx) + (h01(k, n, 4) - .5) * .35); }
  }
  update(dt, x, z) { if ((this.t -= dt) > 0) return; this.t = .5; const C = this.w.C, I = Math.floor((x - C.X0) / 200), J = Math.floor((z - C.Z0) / 200); for (let j = -1; j < 2; j++) for (let i = -1; i < 2; i++) { const n = this.done.size; this.block(I + i, J + j); if (this.done.size > n) return; } }
  draw(r, ps) {
    const sh = ps.kind === 's'; if (ps.kind === 'e' || sh && ps.casc > 1) return; const p = (sh ? r.p.propS : r.p.prop).use(), e = ps.eye, B = this.buf; if (sh) p.set('uSh', ps.m);
    for (const k in this.it) { const K = KIND[k], L = this.v[k], n = [0, 0], far = [], R = sh ? 45 : K.max * r.lodK; let c = 0; for (const q of this.it[k]) { const d = Math.hypot(q[0] - e[0], q[2] - e[2]); if (d > R) continue; if (d > K.d * r.lodK || sh) { far.push(q); continue; } if (c < 400) B.set(q, 8 * c++); } if (c) drawInst(r, L[0], B, c, 2); c = 0; for (const q of far) if (c < 400) B.set(q, 8 * c++); if (c) drawInst(r, L[1] || L[0], B, c, 2); }
  }
}
