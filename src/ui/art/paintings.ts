/**
 * The painted portraits of the desktop (the phone keeps the drawn faces of Portrait.tsx). 451 invented people, sorted by
 * where they could come from, sex and age: `faces/<group>-<m|f|n|w>-<age>-<number>.webp` (n and w: a man and a woman in uniform).
 * `faces/old/<number>.webp` is the same person when they are old: it fades in over the first picture as the years pass.
 * The page loads them twenty-five to a sheet (`public/faces`, made by scripts/make-face-sheets.py together with `faces/index.json`).
 * Everybody who governs somewhere, and everybody around the player, has a face of their own. Who has which is written down in
 * `s.faces` (the simulation never reads it), so that nobody changes their face when a game is loaded or somebody else leaves.
 */
import type { FaceSpec } from './Portrait';
import index from './faces/index.json';

/** `at`: the place on the sheets, counted from 0 in rows of five */
export interface Painting { id: string; group: string; f: boolean; uniform: boolean; age: number; at: number }
export const PAINTINGS: Painting[] = index.faces.map((k, at) => { const [group, kind, age, id] = k.split('-'); return { id, group, f: kind === 'f' || kind === 'w', uniform: kind === 'n' || kind === 'w', age: Number(age), at }; }).sort((a, b) => (a.id < b.id ? -1 : 1));
/** Who looks like whom: they are kept apart, above all among the people around the player. */
const LIKE = index.like as Record<string, string[]>;
/** The years until the older picture shows alone: nobody is quite grey before seventy. */
export const span = (p: Painting) => Math.max(25, 70 - p.age);
/** How much of the older picture shows at this age: 0 (as painted) to 1, in steps nobody notices. */
export const greyOf = (p: Painting, age: number) => Math.round(Math.min(1, Math.max(0, (age - p.age) / span(p))) * 25) / 25;
/** The class of the sheet a face is on (`now` or `old`), and its place there. */
export const sheetOf = (p: Painting, which: 'now' | 'old') => `face ${which}${Math.floor(p.at / 25)}`;
export const placeOf = (p: Painting) => `${(p.at % 5) * 25}% ${Math.floor((p.at % 25) / 5) * 25}%`;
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

/** The painting that fits a name best, without the faces in `taken`, and rather not one of those in `like`.
 *  `first`: as round 75 chose, when there were only the first 199 (for the games saved then). */
export function paint(f: FaceSpec, taken?: Set<string>, like?: Map<string, number>, first = false): Painting {
  const own = f.look?.paint ? byId.get(f.look.paint) : undefined;
  if (own) return own;
  const gulf = f.dress === 'royal' && !f.female ? GULF.indexOf(f.land ?? '') : -1, crowns = gulf < 0 ? [] : PAINTINGS.filter((x) => x.group === 'mr');
  if (crowns.length && !taken?.has(crowns[THRONE[gulf]].id)) return crowns[THRONE[gulf]];
  const mix = groupsOf(f), g = mix[Math.floor(h(`${f.look?.kin ? `${f.look.kin}|${f.seed.split('|').pop()}` : f.seed}/g`) * mix.length) % mix.length], age = f.since ?? f.age;
  // too old for the picture is a small matter, since there is an older one of the same person; too young cannot be helped
  const pool = first ? PAINTINGS.filter((p) => p.id < '199') : PAINTINGS;
  const off = (p: Painting) => first ? Math.max(0, Math.abs(p.age - age) - 6) / 8 : (like?.get(p.id) ?? 0) + (age > p.age ? Math.min(span(p), age - p.age) / 70 + Math.max(0, age - p.age - span(p)) / 8 : Math.max(0, p.age - age - 6) / 8);
  const best = (from: Painting[]) => from.reduce<{ p?: Painting; v: number }>((b, p) => { const v = h(`${f.seed}/${p.id}`) + off(p); return v < b.v ? { p, v } : b; }, { v: Infinity }).p;
  const crown = first ? undefined : best(crowns.filter((p) => !taken?.has(p.id)));
  if (crown) return crown;
  const near = (x: string) => [x, ...mix.filter((y) => y !== x), KIN[x]].filter(Boolean);
  const gs = near(g);
  const from = (uniform: boolean, free: boolean): Painting | undefined => {
    let best: Painting | undefined, low = Infinity;
    for (const p of pool) {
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
let home = ''; // the player's country, as in the seeds
let here = new Set<string>(); // the paintings that somebody has who governs now or stands near the player
const passers = new Map<string, Painting>(); // everybody else, for as long as the page is open
export function castFrom(fn: typeof cast) { cast = fn; seen = null; }

const landOf = (seed: string) => seed.slice(seed.lastIndexOf('|') + 1);
function choose(f: FaceSpec, book: FaceBook): Painting {
  const land = landOf(f.seed), known = new Set(here);
  for (const k in book) if (landOf(k) === land) known.add(book[k][0]);
  for (const [k, p] of passers) if (landOf(k) === land) known.add(p.id);
  // somebody who looks like one of the player's people would be taken for a relative; elsewhere it matters less
  const like = new Map<string, number>(), mine = new Set(Object.keys(book).filter((k) => landOf(k) === home).map((k) => book[k][0]));
  for (const id of here) for (const x of LIKE[id] ?? []) like.set(x, Math.max(like.get(x) ?? 0, mine.has(id) ? 4 : 0.4));
  const p = paint(f, known, like);
  return known.has(p.id) ? paint(f, here, like) : p; // the country has had more people than there are faces: somebody from long ago, then
}
/**
 * A game saved before there was a book: everybody keeps the face they had on the screen then. Two people could share one; now the
 * first of them keeps it, and the other gets the face that looks most like it.
 */
function remember(c: Cast) {
  const { book } = c, mine = new Set<string>(), had = new Set<string>(), left: { f: FaceSpec; from: number; was: Painting }[] = [];
  const seat = (f: FaceSpec, from: number, was: Painting) => { if (had.has(was.id)) left.push({ f, from, was }); else { had.add(was.id); book[f.seed] = [was.id, from]; } };
  c.people.forEach((f) => { if (book[f.seed]) return; const was = paint(f, mine, undefined, true); mine.add(was.id); seat(f, c.week, was); });
  const you = new Set(c.people[0] ? [book[c.people[0].seed][0]] : []);
  for (const { f, from } of c.leaders) seat(f, from, paint(f, you, undefined, true));
  for (const { f, from, was } of left) {
    const kin = (LIKE[was.id] ?? []).map((x) => byId.get(x)!).find((p) => p.f === was.f && p.uniform === was.uniform && !had.has(p.id));
    if (kin) seat(f, from, kin);
  }
}
/** Give everybody who counts a face of their own: once a week, because governments change. */
function sitDown(c: Cast) {
  home = landOf(c.people[0]?.seed ?? '|');
  if (c.week > 0 && !Object.keys(c.book).length) remember(c);
  const { book } = c, now = new Set<string>(), all = [...c.people.map((f) => ({ f, from: c.week })), ...c.leaders];
  const fits = (f: FaceSpec) => { const p = byId.get(book[f.seed]?.[0] ?? ''); return !!p && p.f === f.female; };
  here = new Set();
  // two can come to the same face (one of them was away while the other got it): the first keeps it, the other gets a new one
  const sat = new Set<string>();
  for (const { f } of all) {
    if (sat.has(f.seed) || f.look?.paint || !fits(f)) continue;
    sat.add(f.seed);
    if (here.has(book[f.seed][0])) delete book[f.seed]; else here.add(book[f.seed][0]);
  }
  for (const { f, from } of all) {
    if (now.has(f.seed)) continue;
    now.add(f.seed);
    const own = f.look?.paint && byId.has(f.look.paint) ? f.look.paint : undefined;
    if (own) { if (book[f.seed]?.[0] !== own) book[f.seed] = [own, c.week]; } else if (!fits(f)) { const met = passers.get(f.seed); book[f.seed] = [(met && !here.has(met.id) ? met : choose(f, book)).id, from]; } // (whoever you met before keeps the face, if nobody in power has it by now)
    here.add(book[f.seed][0]);
  }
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
