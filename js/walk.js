// Can somebody on foot get from here to there? Missions put things in yards and round corners, and a yard with no way in looks
// just as open as any other from above. The search starts at the far end: a closed yard is small and is soon used up.
const T5 = [0, 0, 0, 0, 0], ST = .5, DIR = [[1, 0], [-1, 0], [0, 1], [0, -1]];
// room for a person: no wall within a shoulder's width, not under a building, not in the water
export function free(w, x, z, r = .32) { if (w.inWater(x, z)) return false; const t = w.C.terr(x, z), y = w.ground(x, z, 1e9); if (y - t > 1.2) return false; w.push(x, z, r, y + .3, y + 1.7, T5); return Math.hypot(T5[0] - x, T5[1] - z) < .02; }
export const inside = (w, x, z) => w.roofAt(x, z) > w.C.terr(x, z) + 1;
// true: there is a way. false: there is none. null: gave up looking (`cap` squares of half a metre)
export function reach(w, x, z, X, Z, cap = 60000, near = 1.2) {
  const seen = new Set(), H = [], key = (i, j) => (i + 4096) * 8192 + j + 4096, put = (i, j) => { const d = Math.hypot(x + i * ST - X, z + j * ST - Z), n = [d, i, j]; let k = H.length; H.push(n); while (k) { const p = (k - 1) >> 1; if (H[p][0] <= d) break; H[k] = H[p]; k = p; } H[k] = n; }; if (!free(w, x, z)) return false; seen.add(key(0, 0)); put(0, 0);
  for (let c = 0; H.length; c++) {
    if (c > cap) return null; const [d, i, j] = H[0], l = H.pop(); if (H.length) { let k = 0; for (; ;) { let q = 2 * k + 1; if (q >= H.length) break; if (q + 1 < H.length && H[q + 1][0] < H[q][0]) q++; if (H[q][0] >= l[0]) break; H[k] = H[q]; k = q; } H[k] = l; }
    if (d < near) return true; for (const [a, b] of DIR) { const p = i + a, q = j + b, n = key(p, q); if (seen.has(n) || Math.abs(p) > 4000 || Math.abs(q) > 4000) continue; seen.add(n); if (free(w, x + p * ST, z + q * ST) && free(w, x + (i + p) / 2 * ST, z + (j + q) / 2 * ST)) put(p, q); /* half-way too, or it slips through slits between houses */ }
  }
  return false;
}
