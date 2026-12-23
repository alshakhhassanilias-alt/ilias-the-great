// Shared by the main thread and the workers: parses the packed city file and answers terrain queries.
export class CityData {
  constructor(buf) {
    this.buf = buf;
    const u8 = new Uint8Array(buf);
    if (String.fromCharCode(...u8.subarray(0, 4)) !== 'MSK1') throw new Error('bad city file');
    const n = new DataView(buf).getUint32(4, true);
    const h = JSON.parse(new TextDecoder().decode(u8.subarray(8, 8 + n)));
    Object.assign(this, h);
    const T = { int16: Int16Array, uint16: Uint16Array, int32: Int32Array, float32: Float32Array };
    this.s = {};
    for (const k in h.secs) { const [t, o, l] = h.secs[k]; this.s[k] = new T[t](buf, 8 + n + o, l); }
    this.hm = this.s.h;
  }
  // terrain height (without curb offsets)
  terr(x, z) {
    const N = this.HN, fx = Math.min(N - 1.001, Math.max(0, (x + this.HX) / this.HS)), fz = Math.min(N - 1.001, Math.max(0, (z + this.HX) / this.HS));
    const i = fx | 0, j = fz | 0, u = fx - i, v = fz - j, k = j * N + i, h = this.hm;
    return 100 + ((h[k] * (1 - u) + h[k + 1] * u) * (1 - v) + (h[k + N] * (1 - u) + h[k + N + 1] * u) * v) * 0.01;
  }
}
// integer hash identical to the GLSL version (see shaders: ihash)
export function ihash(a, b, c) {
  let h = Math.imul(a | 0, 0x9E3779B1) ^ Math.imul(b | 0, 0x85EBCA77) ^ Math.imul(c | 0, 0xC2B2AE3D);
  h = Math.imul(h ^ (h >>> 15), 0x2C1B3C6D); h = Math.imul(h ^ (h >>> 12), 0x297A2D39); return (h ^ (h >>> 15)) >>> 0;
}
export const h01 = (a, b, c) => ihash(a, b, c) / 4294967296;
export const FH = [3.9, 3.7, 3.6, 3.7, 2.95, 3.3, 3.7, 3.6, 3.5, 4.2, 3.4, 3.0, 4.0];
