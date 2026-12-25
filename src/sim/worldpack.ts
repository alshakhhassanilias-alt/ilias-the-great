/**
 * The map in few words. `world.json` holds every outline as points on a grid, and every border a second time as a run of those
 * points. The build (vite.config.ts) writes the points as steps from one to the next, and a border as "from this point, so many
 * points"; `unpackWorld` gives back exactly the same map (tested in "round 78"). Nothing else reads the packed form.
 */
import type { RawProvince, RawWorld } from './geo';

type PackedProvince = Omit<RawProvince, 'edges'> & { /** four numbers for each border: neighbour, outline, first point, points (below 0: backwards) */ runs?: number[] };
export type PackedWorld = Omit<RawWorld, 'countries'> & { packed: 1; countries: { name: string; provinces: PackedProvince[] }[] };

const steps = (r: number[]) => r.map((v, i) => (i < 2 ? v : v - r[i - 2]));

export function packWorld(raw: RawWorld): PackedWorld {
  return {
    ...raw, packed: 1,
    countries: raw.countries.map((c) => ({
      ...c,
      provinces: c.provinces.map(({ edges, ...p }) => {
        const rings = p.poly.flat(), runs: number[] = [];
        for (const e of edges ?? []) {
          const n = e.pts.length / 2;
          const fits = (r: number[], k: number, d: number) => {
            const m = r.length / 2;
            for (let i = 0; i < n; i++) { const q = (((k + d * i) % m) + m) % m; if (r[2 * q] !== e.pts[2 * i] || r[2 * q + 1] !== e.pts[2 * i + 1]) return false; }
            return true;
          };
          let hit: number[] | null = null;
          for (let r = 0; r < rings.length && !hit; r++) for (let k = 0; k < rings[r].length / 2 && !hit; k++) for (const d of [1, -1]) if (!hit && fits(rings[r], k, d)) hit = [e.n, r, k, d * n];
          if (!hit) throw new Error(`world.json: a border of ${c.name} is not part of an outline`);
          runs.push(...hit);
        }
        return { ...p, poly: p.poly.map((pl) => pl.map(steps)), ...(edges ? { runs } : {}) };
      }),
    })),
  };
}

export function unpackWorld(w: RawWorld | PackedWorld): RawWorld {
  if (!('packed' in w)) return w;
  const { packed: _, countries, ...rest } = w;
  return {
    ...rest,
    countries: countries.map((c) => ({
      ...c,
      provinces: c.provinces.map(({ runs, ...p }) => {
        const poly = p.poly.map((pl) => pl.map((s) => { const r = s.slice(); for (let i = 2; i < r.length; i++) r[i] += r[i - 2]; return r; }));
        if (!runs) return { ...p, poly };
        const rings = poly.flat(), edges: { n: number; pts: number[] }[] = [];
        for (let i = 0; i < runs.length; i += 4) {
          const r = rings[runs[i + 1]], m = r.length / 2, d = runs[i + 3] < 0 ? -1 : 1, pts: number[] = [];
          for (let j = 0, q = runs[i + 2]; j < Math.abs(runs[i + 3]); j++, q = (q + d + m) % m) pts.push(r[2 * q], r[2 * q + 1]);
          edges.push({ n: runs[i], pts });
        }
        return { ...p, poly, edges };
      }),
    })),
  };
}
