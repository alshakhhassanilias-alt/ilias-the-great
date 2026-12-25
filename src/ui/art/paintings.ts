/// <reference types="vite/client" />
/**
 * The painted portraits of the desktop (the phone keeps the drawn faces of Portrait.tsx). Two hundred invented people, sorted by
 * where they could come from, sex and age: `faces/<group>-<m|f|n|w>-<age>-<number>.webp` (n and w: a man and a woman in uniform).
 * Who gets which face follows from the name alone; in one country no two people share a face as long as there are enough.
 */
import type { FaceSpec } from './Portrait';

export interface Painting { id: string; group: string; f: boolean; uniform: boolean; age: number; url: string }
const files = import.meta.glob('./faces/*.webp', { eager: true, query: '?url', import: 'default' }) as Record<string, string>;
export const PAINTINGS: Painting[] = Object.entries(files).map(([k, url]) => { const [group, kind, age, id] = k.replace(/^.*\/|\.webp$/g, '').split('-'); return { id, group, f: kind === 'f' || kind === 'w', uniform: kind === 'n' || kind === 'w', age: Number(age), url }; }).sort((a, b) => (a.id < b.id ? -1 : 1));
const byId = new Map(PAINTINGS.map((p) => [p.id, p]));

/** Where faces are looked for, by region, and by country where the region is too wide. A group named twice is twice as likely. */
const REGION: Record<string, string[]> = { EU: ['eu'], RU: ['eu'], NA: ['eu', 'eu', 'af', 'li'], LA: ['li', 'li', 'lw', 'lb'], ME: ['me', 'me', 'mh'], AF: ['af'], SA: ['sa'], EA: ['ea'], SEA: ['se'], OC: ['eu'] };
const COUNTRY: Record<string, string[]> = {
  Canada: ['eu', 'eu', 'eu', 'ea', 'sa'], Argentina: ['eu', 'lw'], Uruguay: ['eu', 'lw'], Chile: ['lw', 'li'], Brazil: ['lw', 'lb', 'li'], Bolivia: ['li'], Peru: ['li'], Ecuador: ['li'], Guatemala: ['li'], Paraguay: ['li'], Mexico: ['li', 'li', 'lw'],
  Cuba: ['lw', 'lb', 'li'], 'Dominican Rep.': ['lb', 'li'], Guyana: ['sa', 'lb', 'af'], Suriname: ['sa', 'lb', 'af'], 'Trinidad and Tobago': ['sa', 'lb', 'af'],
  Armenia: ['eu', 'me'], Georgia: ['eu', 'me'], Azerbaijan: ['me'], Kazakhstan: ['ea'], Kyrgyzstan: ['ea'], Turkmenistan: ['me', 'ea'], Uzbekistan: ['me', 'ea'], Tajikistan: ['me', 'ea'], Afghanistan: ['sa', 'me', 'mh'],
  Israel: ['me', 'eu'], Turkey: ['me'], Lebanon: ['me'], Syria: ['me'], 'N. Cyprus': ['me'], Mauritius: ['sa', 'af'], 'South Africa': ['af', 'af', 'eu'], Singapore: ['ea', 'se', 'sa'],
};
for (const n of ['Bahamas', 'Barbados', 'Antigua and Barb.', 'Dominica', 'Grenada', 'Haiti', 'Jamaica', 'Saint Lucia', 'St. Vin. and Gren.', 'St. Kitts and Nevis']) COUNTRY[n] = ['lb', 'af'];
for (const n of ['Algeria', 'Morocco', 'Tunisia', 'Libya', 'W. Sahara', 'Mauritania']) COUNTRY[n] = ['me', 'me', 'mh'];
for (const n of ['Fiji', 'Papua New Guinea', 'Solomon Is.', 'Vanuatu']) COUNTRY[n] = ['af'];
for (const n of ['Kiribati', 'Marshall Is.', 'Micronesia', 'Nauru', 'Palau', 'Samoa', 'Tonga']) COUNTRY[n] = ['se'];
const GULF = ['Saudi Arabia', 'United Arab Emirates', 'Qatar', 'Kuwait', 'Bahrain'], THRONE = [4, 2, 1, 3, 0]; // five crowns, five faces
const KIN: Record<string, string> = { mh: 'me', mr: 'me', lw: 'eu', lb: 'af', li: 'se' }; // where to look when a group has nobody fitting

const h = (t: string) => { let x = 2166136261; for (let i = 0; i < t.length; i++) { x ^= t.charCodeAt(i); x = Math.imul(x, 16777619); } x = Math.imul(x ^ (x >>> 13), 1274126177); return ((x ^ (x >>> 16)) >>> 0) / 4294967295; };
export const groupsOf = (f: Pick<FaceSpec, 'region' | 'land'>) => COUNTRY[f.land ?? ''] ?? REGION[f.region] ?? ['eu'];

/** The painting that fits a name best, without the faces in `taken`. */
export function paint(f: FaceSpec, taken?: Set<string>): Painting {
  const own = f.look?.paint ? byId.get(f.look.paint) : undefined;
  if (own) return own;
  const gulf = f.dress === 'royal' && !f.female ? GULF.indexOf(f.land ?? '') : -1;
  if (gulf >= 0) { const p = PAINTINGS.filter((x) => x.group === 'mr')[THRONE[gulf]]; if (!taken?.has(p.id)) return p; }
  const mix = groupsOf(f), g = mix[Math.floor(h(`${f.look?.kin ? `${f.look.kin}|${f.seed.split('|').pop()}` : f.seed}/g`) * mix.length) % mix.length], age = f.since ?? f.age;
  const near = (x: string) => [x, ...mix.filter((y) => y !== x), KIN[x]].filter(Boolean);
  const from = (uniform: boolean, free: boolean): Painting | undefined => {
    let best: Painting | undefined, low = Infinity;
    const gs = near(g);
    for (const p of PAINTINGS) {
      const k = gs.indexOf(p.group);
      if (k < 0 || p.f !== f.female || p.uniform !== uniform || (free && taken?.has(p.id))) continue;
      const v = k * 3 + h(`${f.seed}/${p.id}`) + Math.max(0, Math.abs(p.age - age) - 6) / 8;
      if (v < low) { low = v; best = p; }
    }
    return best;
  };
  return (f.dress === 'uniform' ? from(true, true) : undefined) ?? from(false, true) ?? from(false, false) ?? PAINTINGS[0];
}

// ------------------------------------------------------------------ who has which face in this game
const seats = new Map<string, Painting>(), used = new Map<string, Set<string>>();
let game = '', cast: (() => { key: string; people: FaceSpec[] } | null) | null = null;
/** The people you see every day, the leader first: they choose their faces in this order, whatever screen is opened first. */
export function castFrom(fn: typeof cast) { cast = fn; }
function seat(f: FaceSpec): Painting {
  const land = f.seed.split('|').pop()!, key = f.seed, was = seats.get(key);
  if (was) return was;
  const set = used.get(land) ?? new Set<string>(), p = paint(f, new Set([...set, ...(used.get('you') ?? [])]));
  set.add(p.id); used.set(land, set); seats.set(key, p);
  return p;
}
export function paintingOf(f: FaceSpec): Painting {
  const own = f.look?.paint ? byId.get(f.look.paint) : undefined;
  if (own) return own;
  const c = cast?.();
  if (!c) return paint(f);
  if (c.key !== game) { game = c.key; seats.clear(); used.clear(); c.people.forEach((x, i) => { const p = seat(x); if (!i) used.set('you', new Set([p.id])); }); }
  return seat(f);
}
