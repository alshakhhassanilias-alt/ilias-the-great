/// <reference types="vite/client" />
/**
 * The painted portraits of the desktop (the phone keeps the drawn faces of Portrait.tsx). 451 invented people, sorted by
 * where they could come from, sex and age: `faces/<group>-<m|f|n|w>-<age>-<number>.webp` (n and w: a man and a woman in uniform).
 * `faces/old/<number>.webp` is the same person twenty-five years later: it fades in over the first picture as the years pass.
 * Everybody who governs somewhere, and everybody around the player, has a face of their own. Who has which is written down in
 * `s.faces` (the simulation never reads it), so that nobody changes their face when a game is loaded or somebody else leaves.
 */
import type { FaceSpec } from './Portrait';

export interface Painting { id: string; group: string; f: boolean; uniform: boolean; age: number; url: string; old?: string }
const files = import.meta.glob('./faces/*.webp', { eager: true, query: '?url', import: 'default' }) as Record<string, string>;
const later = import.meta.glob('./faces/old/*.webp', { eager: true, query: '?url', import: 'default' }) as Record<string, string>;
export const PAINTINGS: Painting[] = Object.entries(files).map(([k, url]) => { const [group, kind, age, id] = k.replace(/^.*\/|\.webp$/g, '').split('-'); return { id, group, f: kind === 'f' || kind === 'w', uniform: kind === 'n' || kind === 'w', age: Number(age), url, ...(later[`./faces/old/${id}.webp`] ? { old: later[`./faces/old/${id}.webp`] } : {}) }; }).sort((a, b) => (a.id < b.id ? -1 : 1));
/** How much of the older picture shows at this age: 0 (as painted) to 1 (twenty-five years on), in steps nobody notices. */
export const greyOf = (p: Painting, age: number) => (p.old ? Math.round(Math.min(1, Math.max(0, (age - p.age) / 25)) * 25) / 25 : 0);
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
  const gulf = f.dress === 'royal' && !f.female ? GULF.indexOf(f.land ?? '') : -1, crowns = gulf < 0 ? [] : PAINTINGS.filter((x) => x.group === 'mr');
  if (crowns.length && !taken?.has(crowns[THRONE[gulf]].id)) return crowns[THRONE[gulf]];
  const mix = groupsOf(f), g = mix[Math.floor(h(`${f.look?.kin ? `${f.look.kin}|${f.seed.split('|').pop()}` : f.seed}/g`) * mix.length) % mix.length], age = f.since ?? f.age;
  // too old for the picture is a small matter while there is an older one of the same person; too young cannot be helped
  const off = (p: Painting) => (p.old && age > p.age ? Math.min(25, age - p.age) / 70 + Math.max(0, age - p.age - 25) / 8 : Math.max(0, Math.abs(p.age - age) - 6) / 8);
  const best = (from: Painting[]) => from.reduce<{ p?: Painting; v: number }>((b, p) => { const v = h(`${f.seed}/${p.id}`) + off(p); return v < b.v ? { p, v } : b; }, { v: Infinity }).p;
  const crown = best(crowns.filter((p) => !taken?.has(p.id)));
  if (crown) return crown;
  const near = (x: string) => [x, ...mix.filter((y) => y !== x), KIN[x]].filter(Boolean);
  const gs = near(g);
  const from = (uniform: boolean, free: boolean): Painting | undefined => {
    let best: Painting | undefined, low = Infinity;
    for (const p of PAINTINGS) {
      const k = gs.indexOf(p.group);
      if (k < 0 || p.f !== f.female || p.uniform !== uniform || (free && taken?.has(p.id))) continue;
      const v = k * 3 + h(`${f.seed}/${p.id}`) + off(p);
      if (v < low) { low = v; best = p; }
    }
    return best;
  };
  return (f.dress === 'uniform' ? from(true, true) : undefined) ?? from(false, true) ?? from(false, false) ?? PAINTINGS[0];
}

// ------------------------------------------------------------------ who has which face in this game
/** person (`name|country`) → the number of the painting, and the week from which their years count */
export type FaceBook = Record<string, [string, number]>;
export interface Cast {
  /** another game, or another country to play */
  key: string; week: number; book: FaceBook;
  /** the people you see every day, the leader first, and then the leaders of all other countries, with the week they came to power */
  people: FaceSpec[]; leaders: { f: FaceSpec; from: number }[];
}
let cast: (() => Cast | null) | null = null, seen: { key: string; week: number; book: FaceBook } | null = null;
let here = new Set<string>(); // the paintings that somebody has who governs now or stands near the player
const passers = new Map<string, Painting>(); // everybody else, for as long as the page is open
export function castFrom(fn: typeof cast) { cast = fn; seen = null; }

const landOf = (seed: string) => seed.slice(seed.lastIndexOf('|') + 1);
function choose(f: FaceSpec, book: FaceBook): Painting {
  const land = landOf(f.seed), known = new Set(here);
  for (const k in book) if (landOf(k) === land) known.add(book[k][0]);
  for (const [k, p] of passers) if (landOf(k) === land) known.add(p.id);
  const p = paint(f, known);
  return known.has(p.id) ? paint(f, here) : p; // the country has had more people than there are faces: somebody from long ago, then
}
/** Give everybody who counts a face of their own: once a week, because governments change. */
function sitDown(c: Cast) {
  const { book } = c, now = new Set<string>(), all = [...c.people.map((f) => ({ f, from: c.week })), ...c.leaders];
  const fits = (f: FaceSpec) => { const p = byId.get(book[f.seed]?.[0] ?? ''); return !!p && p.f === f.female; };
  here = new Set();
  for (const { f } of all) if (!f.look?.paint && fits(f)) here.add(book[f.seed][0]);
  for (const { f, from } of all) {
    if (now.has(f.seed)) continue;
    now.add(f.seed);
    const own = f.look?.paint && byId.has(f.look.paint) ? f.look.paint : undefined;
    if (own) { if (book[f.seed]?.[0] !== own) book[f.seed] = [own, c.week]; } else if (!fits(f)) book[f.seed] = [(passers.get(f.seed) ?? choose(f, book)).id, from];
    here.add(book[f.seed][0]);
  }
  const home = landOf(c.people[0]?.seed ?? '|');
  for (const k of Object.keys(book)) if (!now.has(k) && landOf(k) !== home) { const p = byId.get(book[k][0]); if (p) passers.set(k, p); delete book[k]; }
}
function current(): Cast | null {
  const c = cast?.();
  if (!c) return null;
  if (!seen || seen.key !== c.key || seen.book !== c.book) passers.clear();
  if (!seen || seen.key !== c.key || seen.book !== c.book || seen.week !== c.week) { seen = { key: c.key, week: c.week, book: c.book }; sitDown(c); }
  return c;
}
export function paintingOf(f: FaceSpec): Painting {
  const own = f.look?.paint ? byId.get(f.look.paint) : undefined;
  if (own) return own;
  const c = current();
  if (!c) return paint(f);
  const was = byId.get(c.book[f.seed]?.[0] ?? '') ?? passers.get(f.seed);
  if (was && was.f === f.female) return was; // a leader being designed may have just become a woman
  const p = choose(f, c.book);
  passers.set(f.seed, p);
  return p;
}
/** How old somebody looks today: an age that follows from the name counts from the week they came. */
export function ageNow(f: FaceSpec): number {
  if (f.since !== undefined || f.look?.paint) return f.age;
  const c = current(), e = c?.book[f.seed];
  return e ? f.age + Math.max(0, c!.week - e[1]) / 52 : f.age;
}
/** Somebody else has this face today. */
export const taken = (id: string, seed: string) => { const c = current(); return !!c && here.has(id) && c.book[seed]?.[0] !== id; };
