/**
 * Rivalries: a quarrel between two countries that has a cause, a temperature and a history.
 *
 * The world starts with its old enmities, each warmer or colder in every game. New ones are born from what is on the
 * map (a gas field under a border, a dam upstream, fishing grounds, the only port of a landlocked country) and from what
 * happened in this game (land lost in a war, a broken alliance, refugees, a neighbour that has caught up). A rivalry
 * heats up and cools down over the years; every stand-off about it leaves a mark (`afterStandoff`), so the third crisis
 * is more dangerous than the first. In the end there is a war, or the two make up.
 *
 * One rivalry per pair: `a` is the one that wants something, `b` the one that holds it. The player can settle or press
 * their own, and calm or stir up those of others (`actFeud`).
 */
import type { Geo } from './geo';
import type { Country, CountryId, GameState, ProvId } from './types';
import { CLAIMS, RIVALRIES } from '../data/countryData';
import { RIVERS } from '../data/rivers';
import { OLD_FEUDS } from '../data/oldfeuds';
import { hash01, nextRand } from './rng';
import { clamp, fmtMoney } from './util';
import { inText, logEvent, upperFirst } from './log';
import { NAME_TO_ID, addRelation, areAtWar, getRelation, hasAlliance, hasNap, hasTrade, isAtWar, pairKey, sanctionLevel } from './relations';
import { placeName as rawPlace } from './places';
import { strength } from './military';
import { isMajor } from './drama';
import { neighborsOf } from './diplomacy';
import { claimStrength, isCoastalCountry } from './war';
import { grudgesOf } from './leaders';
import { spendPC } from './domestic';
import { fund, type ActionResult } from './actions';
import { pushInbox } from './events';
import { cableText } from './cables';
import { addArms } from './agency';

export type FeudCause = 'old' | 'gas' | 'dam' | 'fish' | 'people' | 'port' | 'power' | 'refugees' | 'land' | 'wrong';
export interface Feud {
  id: number; a: CountryId; b: CountryId; cause: FeudCause;
  /** what it is about, as a phrase after "over": "the water of the Tigris" */
  about: string;
  prov?: ProvId;
  /** the week it began (-1: before the game) */
  born: number;
  /** 0..1: cold, tense, bitter, ready to fight */
  heat: number;
  /** stand-offs and wars it has led to */
  crises: number; wars: number;
  /** what happened, oldest first (at most eight) */
  past: { tick: number; text: string }[];
  /** what the thing is worth a year to whoever holds it */
  worth?: number;
  /** they are fighting about it now */
  war?: number;
  /** last week the player did something about it */
  acted?: number;
}
export const heatWord = (h: number) => (h < 0.25 ? 'Cold' : h < 0.5 ? 'Tense' : h < 0.75 ? 'Bitter' : 'Ready to fight');

// ------------------------------------------------------------------ finding one
let index: { list: Feud[]; n: number; by: Map<string, Feud> } | null = null;
/** (the list is replaced, never changed in place, when a rivalry begins or ends) */
export function feudBetween(s: GameState, x: CountryId, y: CountryId): Feud | undefined {
  const list = s.feuds;
  if (!list?.length) return undefined;
  if (!index || index.list !== list || index.n !== list.length) index = { list, n: list.length, by: new Map(list.map((f) => [pairKey(f.a, f.b), f])) };
  return index.by.get(pairKey(x, y));
}
export const feudHeat = (s: GameState, x: CountryId, y: CountryId) => feudBetween(s, x, y)?.heat ?? 0;
export const feudsOf = (s: GameState, c: CountryId) => (s.feuds ?? []).filter((f) => f.a === c || f.b === c).sort((p, q) => q.heat - p.heat || p.id - q.id);
/**
 * How strongly `a` presses a claim on `b` now. An old claim counts for what it is worth to people today: loud while the
 * rivalry is hot, a line in a schoolbook once the two have made up. New rivalries over land bring claims of their own.
 */
export const claimNow = (s: GameState, a: CountryId, b: CountryId): number => {
  const old = claimStrength(a, b);
  if (!s.feuds) return old;
  return Math.max(old && old * (0.1 + 1.0 * feudHeat(s, a, b)), feudClaim(s, a, b));
};
/** A claim born of a rivalry: the land with the gas, the people, or the lost region. */
export const feudClaim = (s: GameState, a: CountryId, b: CountryId): number => { const f = feudBetween(s, a, b); return f && f.a === a && (f.cause === 'gas' || f.cause === 'people' || f.cause === 'land') ? 0.25 + 0.5 * f.heat : 0; };

/** The name of a town for a sentence: "Berbera", not "Berbera Coast". */
const placeName = (p: ProvId) => rawPlace(p).replace(/ (Hinterland|Coast|Highlands|Uplands)$/, '');
/** regions the map only numbers ("South Chad VI") are no place to quarrel about */
const named = (p: ProvId) => !/ [IVXL]+$/.test(rawPlace(p));
const nm = (s: GameState, id: CountryId) => (s.countries[id] ? inText(s, id) : '?');
const Nm = (s: GameState, id: CountryId) => upperFirst(nm(s, id));
const own = (n: string) => (n.endsWith('s') ? `${n}'` : `${n}'s`);
const pick = <T,>(s: GameState, xs: T[], ...salt: (string | number)[]): T => xs[Math.floor(hash01('feud', s.settings.seed, ...salt) * xs.length)];
const mark = (s: GameState, f: Feud, text: string) => { f.past.push({ tick: s.tick, text }); if (f.past.length > 8) f.past.splice(1, 1); };

/** What the one that wants something asks for in a stand-off (`by` may also be the other side, which wants quiet). */
export function demandOf(s: GameState, f: Feud, by: CountryId): string {
  const B = nm(s, f.b), river = f.about.replace(/^the water of /, '');
  if (by !== f.a) return `that ${nm(s, f.a)} give up its case over ${f.about} for good`;
  switch (f.cause) {
    case 'gas': return `half of what ${f.about} earns`;
    case 'dam': return `that ${B} open the gates and let ${river} run`;
    case 'fish': return `that ${B} pull its patrol boats back`;
    case 'people': return `foreign observers in ${f.prov !== undefined ? placeName(f.prov) : B}`;
    case 'port': return `free passage to the sea through ${B}`;
    case 'power': return `that ${B} stop interfering with its neighbours`;
    case 'refugees': return `that ${B} take its people back`;
    case 'land': return `its land back from ${B}`;
    default: return `that ${B} answer for ${f.about}`;
  }
}
/** One sentence on why they are at odds. */
export function feudWhy(s: GameState, f: Feud): string {
  const A = nm(s, f.a), B = nm(s, f.b), AN = upperFirst(A), BN = upperFirst(B), place = f.prov !== undefined ? placeName(f.prov) : B;
  switch (f.cause) {
    case 'gas': return `${BN} pumps gas near ${place}. ${AN} says half of it lies under its own soil.${f.worth ? ` The field earns ${fmtMoney(f.worth)} a year.` : ''}`;
    case 'dam': return `${BN} is upstream on ${f.about.replace(/^the water of /, '')} and keeps more of the water every year. ${AN} is downstream.`;
    case 'fish': return `Both fish off ${place}. ${BN} sends patrol boats, ${A} sends trawlers.`;
    case 'people': return `Many people in ${place} no longer want to be ruled by ${B}. ${AN} helps them. ${BN} calls that meddling.`;
    case 'port': return `${AN} has no coast. Its goods leave through ${place}, and ${B} sets the price.`;
    case 'power': return `Both think they lead this part of the world.`;
    case 'refugees': return `Hundreds of thousands fled from ${B} to ${A}, and ${B} will not take them back.`;
    case 'land': return `${BN} holds land that was ${own(A)}, ${place} among it.`;
    case 'wrong': return `${AN} has not forgiven ${B} for ${f.about}.`;
    default: return oldFeud(f.a, f.b)?.[3] ?? (claimStrength(f.a, f.b) > 0.3 ? `${AN} says that ${B} belongs to it.` : `Bad blood from long before your time.`);
  }
}

// ------------------------------------------------------------------ the old ones
const oldFeud = (a: CountryId, b: CountryId) => OLD_FEUDS.find(([x, y]) => (NAME_TO_ID[x] === a && NAME_TO_ID[y] === b) || (NAME_TO_ID[x] === b && NAME_TO_ID[y] === a));
/** The enmities the world starts with. How warm each one is differs from game to game. */
export function initFeuds(s: GameState) {
  if (s.feuds) return;
  const out: Feud[] = [], seen = new Set<string>();
  const add = (A: string, B: string, w: number) => {
    const a = NAME_TO_ID[A], b = NAME_TO_ID[B];
    if (a === undefined || b === undefined || !s.countries[a]?.alive || !s.countries[b]?.alive || seen.has(pairKey(a, b))) return;
    seen.add(pairKey(a, b));
    out.push({ id: out.length + 1, a, b, cause: 'old', about: oldFeud(a, b)?.[2] ?? (claimStrength(a, b) > 0.3 ? `the claim to ${nm(s, b)}` : 'old wounds'), born: -1, heat: +clamp(w * (asleep(s, a, b) ? 0.05 + 0.2 * hash01('feud0', s.settings.seed, a, b) : 0.3 + 0.5 * hash01('feud0', s.settings.seed, a, b)), 0.03, 0.85).toFixed(4), crises: 0, wars: 0, past: [] });
  };
  for (const [a, b, v] of CLAIMS) add(a, b, 0.4 + 0.6 * v);
  for (const [a, b, v] of RIVALRIES) if (v <= -20) add(a, b, -v / 90);
  s.feuds = out;
  s.stats.feudSeq = out.length;
}

// ------------------------------------------------------------------ new ones
interface Seed { a: CountryId; b: CountryId; cause: FeudCause; about: string; prov?: ProvId; w: number; heat: number; text: string; worth?: number }
/** What people say in public about what one did to the other, as something to be angry about. */
const wrongAbout = (s: GameState, why: string, b: CountryId): string | null => /walked out|cancelled its alliance/.test(why) ? 'the broken alliance' : /non-aggression/.test(why) ? 'the broken pact' : /abandoned it/.test(why) ? 'the ally that never came'
  : /busy fighting|attacked it/.test(why) ? `the attack by ${nm(s, b)}` : /bombed/.test(why) ? 'the bombed cities' : /embargoed/.test(why) ? 'the embargo' : /humiliated it over (.+)/.test(why) ? `the humiliation over ${/humiliated it over (.+)/.exec(why)![1].replace(/^(the humiliation over )+/, '')}` : null;

/** Everything on the map that could turn into a quarrel this month. */
function seeds(s: GameState, geo: Geo): Seed[] {
  const out: Seed[] = [], P = s.player;
  const nearP = new Set(neighborsOf(s, geo, P));
  const ok = (a: CountryId, b: CountryId) => a !== b && s.countries[a]?.alive && s.countries[b]?.alive && !feudBetween(s, a, b) && !areAtWar(s, a, b) && s.tick - (s.stats[`fdE:${pairKey(a, b)}`] ?? -9999) > 520;
  // who could make a story of it: hot heads, somebody big or near the player, and a match that is not hopeless
  const weigh = (a: Country, b: Country) => {
    const r = strength(a) / Math.max(1, strength(b)), mine = a.id === P || b.id === P;
    if (!mine && Math.max(strength(a), strength(b)) < 6e3) return 0;
    return (0.4 + (isMajor(s, a.id) ? 0.5 : 0) + (isMajor(s, b.id) ? 0.5 : 0) + (nearP.has(a.id) || nearP.has(b.id) ? 0.5 : 0))
      * (r > 1.1 && r < 6 ? 2 : r > 0.4 ? 1.1 : 0.4) * (0.5 + a.ai.aggression + 0.5 * a.ai.expansion) * (hasAlliance(s, a.id, b.id) ? 0.3 : 1) * (getRelation(s, a.id, b.id) > 30 ? 0.5 : 1);
  };
  const add = (a: CountryId, b: CountryId, k: number, o: Omit<Seed, 'a' | 'b' | 'w'>) => { const w = k * weigh(s.countries[a], s.countries[b]); if (w > 0) out.push({ a, b, w, ...o }); };
  for (const [river, up, down] of RIVERS) {
    const b = NAME_TO_ID[up], a = NAME_TO_ID[down];
    if (a === undefined || b === undefined || !ok(a, b)) continue;
    add(a, b, 1.1, { cause: 'dam', about: `the water of the ${river}`, heat: 0.4, text: `${Nm(s, b)} closes the gates of a new dam on the ${river}. In ${nm(s, a)}, downstream, the river drops within days.` });
  }
  const powers = new Map<string, Country[]>();
  for (const c of s.countries) if (c.alive) { const l = powers.get(c.region) ?? []; l.push(c); powers.set(c.region, l); }
  for (const l of powers.values()) {
    const [x, y] = [...l].sort((p, q) => strength(q) - strength(p) || p.id - q.id);
    if (x && y && strength(y) > 0.7 * strength(x) && strength(y) > 4e4 && ok(y.id, x.id) && !hasAlliance(s, x.id, y.id)) add(y.id, x.id, 1.4, { cause: 'power', about: 'who leads the region', heat: 0.35, text: `${Nm(s, y.id)} has almost caught up with ${nm(s, x.id)}. Its leader says the region no longer needs a master.` });
  }
  for (const A of s.countries) {
    if (!A.alive) continue;
    const coast = isCoastalCountry(s, geo, A);
    for (const b of neighborsOf(s, geo, A.id)) {
      if (!ok(A.id, b)) continue;
      const B = s.countries[b], a = A.id;
      const border = B.provinces.filter((p) => s.core[p] === b && p !== B.capital && named(p) && geo.adj[p].some((q) => s.owner[q] === a));
      if (!border.length) continue;
      const p = border[Math.floor(hash01('fp', s.settings.seed, a, b, s.tick) * border.length)], place = placeName(p);
      if (hash01('gas', s.settings.seed, p) < 0.16) { const worth = Math.min(0.004 * B.eco.gdp, 0.01 * A.eco.gdp); add(a, b, 0.8, { cause: 'gas', about: `the gas field near ${place}`, prov: p, worth, heat: 0.4, text: `${Nm(s, b)} finds gas near ${place}, close to the border. ${Nm(s, a)} says half of it lies under its own soil.` }); }
      if (B.gov !== 'D' || B.eco.stability < 45) add(a, b, B.eco.stability < 45 ? 0.6 : 0.25, { cause: 'people', about: `the crackdown in ${place}`, prov: p, heat: 0.45, text: `${Nm(s, b)} sends soldiers against protesters in ${place}. Across the border, ${nm(s, a)} opens its doors to them and demands an end to it.` });
      if (!coast && isCoastalCountry(s, geo, B)) { const port = B.provinces.filter((q) => geo.provinces[q].coast > 0.3 && q !== B.capital).sort((q, r) => geo.dist(q, A.capital) - geo.dist(r, A.capital) || q - r)[0]; if (port !== undefined) add(a, b, 0.7, { cause: 'port', about: `the port fees at ${placeName(port)}`, prov: port, heat: 0.35, text: `${Nm(s, b)} doubles the fees at the port of ${placeName(port)}. For ${nm(s, a)}, which has no coast, it is the way to the sea.` }); }
      if (coast) { const shore = border.find((q) => geo.provinces[q].coast > 0.1); if (shore !== undefined) add(a, b, 0.35, { cause: 'fish', about: `the fishing grounds off ${placeName(shore)}`, prov: shore, heat: 0.35, text: `${own(Nm(s, b))} coast guard fires on trawlers from ${nm(s, a)} off ${placeName(shore)}. Two fishermen are dead.` }); }
      if (isAtWar(s, b) && B.eco.stability < 45 && B.eco.pop > 3e6) add(a, b, 0.6, { cause: 'refugees', about: 'the refugees at the border', heat: 0.35, text: `Hundreds of thousands flee the war in ${nm(s, b)} and cross into ${nm(s, a)}. ${Nm(s, a)} says it cannot carry them alone.` });
    }
  }
  return out;
}

/** What happened in this game and is not forgotten: land that changed hands, broken promises. These need no luck. */
function wounds(s: GameState): Seed[] {
  const out: Seed[] = [], lost = new Map<string, { a: CountryId; b: CountryId; n: number; p: ProvId }>();
  for (let p = 0; p < s.owner.length; p++) {
    const a = s.core[p], b = s.owner[p];
    if (a === b || !s.countries[a]?.alive || !s.countries[b]?.alive) continue;
    const k = `${a}>${b}`, e = lost.get(k);
    if (e) { e.n++; } else lost.set(k, { a, b, n: 1, p });
  }
  for (const { a, b, n, p } of lost.values()) {
    if (areAtWar(s, a, b) || isAtWar(s, a) && isAtWar(s, b) && !feudBetween(s, a, b)) continue;
    const f = feudBetween(s, a, b);
    if (f?.cause === 'land' && f.a === a) continue;
    out.push({ a, b, cause: 'land', about: `the loss of ${placeName(p)}`, prov: p, w: n, heat: clamp(0.35 + 0.05 * n, 0.4, 0.6), text: `${Nm(s, a)} swears to win back ${placeName(p)}${n > 1 ? ` and the rest of its lost land` : ''} from ${nm(s, b)}.` });
  }
  if (s.grudges) for (const k of Object.keys(s.grudges)) {
    const [a, b] = k.split('>').map(Number);
    if (!s.countries[a]?.alive || !s.countries[b]?.alive || areAtWar(s, a, b) || feudBetween(s, a, b)) continue;
    const g = grudgesOf(s, a, b).filter((x) => x.w >= 12 && s.tick - x.tick < 60).sort((x, y) => y.w - x.w)[0], about = g && wrongAbout(s, g.why, b);
    if (!g || !about || Math.max(strength(s.countries[a]), strength(s.countries[b])) < 6e3) continue;
    out.push({ a, b, cause: 'wrong', about, w: g.w, heat: clamp(0.2 + g.w / 100, 0.3, 0.5), text: `${Nm(s, a)} does not forgive ${nm(s, b)} for ${about}.` });
  }
  return out;
}

export function beginFeud(s: GameState, o: Omit<Seed, 'w'>, quiet = false): Feud {
  const was = feudBetween(s, o.a, o.b);
  s.stats.feudSeq = s.stats.feudSeq ?? 0;
  const f: Feud = was ?? { id: ++s.stats.feudSeq, a: o.a, b: o.b, cause: o.cause, about: o.about, born: s.tick, heat: o.heat, crises: 0, wars: 0, past: [] };
  if (was) { was.a = o.a; was.b = o.b; was.cause = o.cause; was.about = o.about; was.heat = Math.max(was.heat * 0.7, o.heat); delete was.prov; delete was.worth; }
  if (o.prov !== undefined) f.prov = o.prov;
  if (o.worth) f.worth = o.worth;
  mark(s, f, o.text);
  if (!was) s.feuds = [...(s.feuds ?? []), f];
  addRelation(s, o.a, o.b, o.cause === 'land' || o.cause === 'wrong' ? -8 : -18);
  const mine = o.a === s.player || o.b === s.player;
  if (!quiet) logEvent(s, `${o.text} A new rivalry begins.`, 'danger', [o.a, o.b], mine || isMajor(s, o.a) || isMajor(s, o.b), { ...(mine ? { big: true } : {}), prov: o.prov ?? s.countries[o.b].capital, story: `feud:${f.id}` });
  return f;
}
export function endFeud(s: GameState, f: Feud, text: string, important = false) {
  s.feuds = (s.feuds ?? []).filter((x) => x !== f);
  s.stats[`fdE:${pairKey(f.a, f.b)}`] = s.tick;
  if (!s.countries[f.a]?.alive || !s.countries[f.b]?.alive) return;
  addRelation(s, f.a, f.b, 16);
  const H = (s.relHist ??= {}), k = pairKey(f.a, f.b);
  H[k] = clamp((H[k] ?? 0) + (f.cause === 'old' ? 22 : 12), -40, 40);
  (s.feudHist ??= []).push({ tick: s.tick, a: f.a, b: f.b, about: f.about, born: f.born });
  if (s.feudHist.length > 30) s.feudHist.shift();
  const mine = f.a === s.player || f.b === s.player;
  logEvent(s, text, 'peace', [f.a, f.b], important || mine || isMajor(s, f.a) || isMajor(s, f.b), { ...(mine ? { big: true } : {}), story: `feud:${f.id}` });
}

/** Small things that go wrong between two countries that are looking for them. */
const SPARKS: Record<FeudCause, string[]> = {
  old: ['Old maps are back on television in both countries.', 'A football match between the two ends in a riot.', 'Both armies hold exercises at the border in the same week.'],
  gas: ['A drilling crew is arrested.', 'A pipeline burns for three days. Each side blames the other.', 'A third country offers to buy the gas, and both say it is theirs to sell.'],
  dam: ['Fields downstream turn to dust, and farmers march on the embassy.', 'A second dam is announced.', 'Water is rationed in the cities downstream.'],
  fish: ['A trawler is rammed at night.', 'Nets are cut, and a crew is held for ten days.', 'Two navies follow each other for a week.'],
  people: ['A journalist vanishes in the region.', 'Rifles from across the border are found in a truck of apples.', 'A funeral in the region turns into a march.'],
  port: ['Trucks queue for forty kilometres at the border.', 'A shipment of medicine rots on the quay.', 'The fees go up again.'],
  power: ['Both invite the neighbours to a summit on the same day.', 'One pays for a road next door, the other for a railway.', 'Each calls the other a bully at the World Assembly.'],
  refugees: ['A camp at the border burns.', 'Soldiers push people back over the river.', 'The bill for the camps is read out in parliament.'],
  land: ['The lost land is on every school map again.', 'Veterans light fires along the new border.', 'A smuggled flag flies over the lost town for one night.'],
  wrong: ['A leaked letter shows how it was done.', 'The anniversary brings crowds to the embassy.', 'A minister says out loud what everybody thinks.'],
};

/** A stand-off has ended: the rivalry remembers (standoff.ts). */
export function afterStandoff(s: GameState, a: CountryId, b: CountryId, about: string, end: 'war' | 'deal' | 'gave_way' | 'backed_down' | 'cold') {
  const f = feudBetween(s, a, b);
  if (!f) return;
  f.crises++;
  const A = Nm(s, a), B = Nm(s, b);
  if (end === 'war') { f.heat = 1; mark(s, f, `The stand-off over ${about} ended in war.`); return; }
  f.heat = clamp(f.heat + (end === 'deal' ? -0.18 : end === 'gave_way' ? 0.05 : 0.08), 0, 1);
  mark(s, f, end === 'deal' ? `A stand-off over ${about} ended in a deal.` : end === 'cold' ? `A stand-off over ${about} ended without a war and without a deal.` : `${end === 'gave_way' ? B : A} backed down in a stand-off over ${about}, and has not forgotten it.`);
}

// ------------------------------------------------------------------ the weeks and the years
/** In every game about half of the old enmities are asleep: everybody remembers them, nobody would die for them. */
const asleep = (s: GameState, a: CountryId, b: CountryId) => hash01('asleep', s.settings.seed, Math.min(a, b), Math.max(a, b)) < 0.58;
/** Where the heat of a rivalry is going if nothing happens (0..0.85). */
export function levelOf(s: GameState, f: Feud): number {
  const A = s.countries[f.a], B = s.countries[f.b];
  const hot = (0.65 * A.ai.aggression + 0.35 * B.ai.aggression) * s.settings.aggression + 0.25 * A.ai.expansion;
  const roll = hash01('feudT', s.settings.seed, f.a, f.b, f.cause), temper = f.born < 0 && !f.wars ? (asleep(s, f.a, f.b) ? 0.1 + 0.3 * roll : 0.6 + 0.6 * roll) : (f.cause === 'fish' || f.cause === 'port' ? 0.4 : 0.62) + 1.1 * roll;
  return clamp((0.22 + 0.55 * hot + (f.cause === 'land' ? 0.12 : 0)) * temper + (sanctionLevel(s, f.a, f.b) || sanctionLevel(s, f.b, f.a) ? 0.08 : 0)
    - (hasTrade(s, f.a, f.b) ? 0.08 : 0) - (hasNap(s, f.a, f.b) ? 0.12 : 0) - (hasAlliance(s, f.a, f.b) ? 0.35 : 0), 0, 0.85);
}
export function stepFeuds(s: GameState, geo: Geo) {
  if (!s.feuds) initFeuds(s);
  if (s.tick % 4 !== 3) return;
  const P = s.player;
  for (const f of [...s.feuds!]) {
    const A = s.countries[f.a], B = s.countries[f.b];
    if (!A?.alive || !B?.alive) { s.feuds = s.feuds!.filter((x) => x !== f); continue; }
    if (f.worth && f.prov !== undefined && s.countries[s.owner[f.prov]]?.alive) s.countries[s.owner[f.prov]].eco.cash += f.worth / 13;
    if (areAtWar(s, f.a, f.b)) { if (f.war === undefined) { f.war = s.tick; f.wars++; } f.heat = 1; continue; }
    if (f.war !== undefined) {
      delete f.war;
      f.heat = 0.42; // both are tired; whoever lost will be back
      mark(s, f, 'The guns fell silent.');
      // whoever wanted that piece of land has it now
      if (f.prov !== undefined && f.cause !== 'land' && s.owner[f.prov] === f.a) f.heat = 0.3;
    }
    if (f.cause === 'land' && !B.provinces.some((p) => s.core[p] === f.a)) { endFeud(s, f, `${Nm(s, f.a)} has its land back from ${nm(s, f.b)}. The old quarrel has lost its reason.`); continue; }
    // every rivalry has a level it drifts to: its own temper (different in every game), raised by hot heads and
    // sanctions, lowered by trade and treaties
    f.heat = clamp(f.heat + 0.028 * (levelOf(s, f) - f.heat) + 0.02 * (nextRand(s) - 0.5), 0, 0.97);
    if (nextRand(s) < 0.02 + 0.03 * f.heat) {
      f.heat = clamp(f.heat + 0.07, 0, 0.97);
      const fresh = SPARKS[f.cause].filter((x) => !f.past.some((y) => y.text === x)), t = fresh.length ? pick(s, fresh, f.id, s.tick) : '';
      if (t) mark(s, f, t);
      if (t && (f.a === P || f.b === P)) logEvent(s, `${t} The rivalry between ${nm(s, f.a)} and ${nm(s, f.b)} over ${f.about} gets worse.`, 'diplo', [f.a, f.b], true, { story: `feud:${f.id}` });
    }
    addRelation(s, f.a, f.b, -1.1 * f.heat);
    // a rival of the player that is weaker does not stay weaker without trying
    if ((f.a === P || f.b === P) && f.heat > 0.45) {
      const x = s.countries[f.a === P ? f.b : f.a];
      if (strength(x) < 1.3 * strength(s.countries[P])) { addArms(s, x.id, 0.05); const t = `${Nm(s, x.id)} buys weapons with ${nm(s, P)} in mind.`; if (f.heat > 0.55 && !f.past.some((y) => y.text === t)) mark(s, f, t); }
    }
    f.heat = +f.heat.toFixed(4);
    // they make up: rarely, and only when it has gone cold
    if (f.heat < 0.26 && f.cause !== 'land' && f.a !== P && f.b !== P && getRelation(s, f.a, f.b) > (f.cause === 'old' ? -40 : -60) && nextRand(s) < 0.035 * (1 - f.heat / 0.3) * (f.cause === 'old' ? 0.2 : 3))
      endFeud(s, f, f.cause === 'old' ? `After generations of hostility, ${nm(s, f.a)} and ${nm(s, f.b)} sign a treaty of friendship.` : `${Nm(s, f.a)} and ${nm(s, f.b)} settle their quarrel over ${f.about}. Both leaders call it a new start.`);
  }
  if (s.tick < 12) return;
  // what is not forgiven
  for (const o of wounds(s).sort((x, y) => y.w - x.w || x.a - y.a || x.b - y.b).slice(0, 2)) { const f = beginFeud(s, o); if (o.b === P && o.cause === 'land') cableText(s, o.a, `${s.countries[o.a].name} will not forget ${placeName(o.prov!)}. Not this year, not in ten.`, 'angry'); void f; }
  // and what the map brings: somewhere in the world, and every two years or so to the player's own door
  const young = s.feuds!.filter((f) => f.cause !== 'old').length, world = nextRand(s) < 0.2 && young < 22;
  const mine = s.settings.randomEvents !== false && s.countries[P].alive && s.tick - (s.stats.fdMine ?? -70) >= 100 && nextRand(s) < 0.14;
  if (!world && !mine) return;
  const all = seeds(s, geo);
  const draw = (pool: Seed[]) => {
    let r = nextRand(s) * pool.reduce((t, x) => t + x.w, 0), got: Seed | undefined = pool[0];
    for (const x of pool) { r -= x.w; if (r <= 0) { got = x; break; } }
    return got;
  };
  if (world) { const got = draw(all.filter((x) => x.a !== P && x.b !== P)); if (got) beginFeud(s, got); }
  if (mine) {
    // a rival worth the name can hurt you: a match, or bigger
    const match = (x: Seed) => { const r = strength(s.countries[x.a === P ? x.b : x.a]) / Math.max(1, strength(s.countries[P])); return r > 0.75 ? 4 : r > 0.4 ? 1.5 : 0.25; };
    const got = draw(all.filter((x) => (x.a === P || x.b === P) && !hasAlliance(s, x.a, x.b)).map((x) => ({ ...x, w: x.w * match(x) })));
    if (!got) return;
    s.stats.fdMine = s.tick;
    pushInbox(s, 'feud_born', { f: beginFeud(s, got).id, with: got.a === P ? got.b : got.a }, 10);
  }
}

// ------------------------------------------------------------------ the player's hand
export const FEUD_PC = 8, FEUD_WAIT = 26;
export type FeudAct = 'settle' | 'press' | 'mediate' | 'stoke';
export const feudCost = (s: GameState, f: Feud, k: FeudAct) => (k === 'settle' ? 0.001 + 0.004 * f.heat : k === 'stoke' ? 0.0008 : k === 'mediate' ? 0.0005 : 0) * s.countries[s.player].eco.gdp;
export const feudWait = (s: GameState, f: Feud) => (f.acted === undefined ? 0 : Math.max(0, f.acted + FEUD_WAIT - s.tick));
/** The chance that it works (a settlement, a mediation), or that nobody finds out (stirring it up). */
export function feudOdds(s: GameState, f: Feud, k: FeudAct): number {
  const P = s.countries[s.player], x = f.a === s.player ? f.b : f.a;
  if (k === 'press') return 1;
  if (k === 'settle') return clamp(0.85 - 0.45 * f.heat + getRelation(s, s.player, x) / 400 + P.reputation / 500 - (f.cause === 'land' ? 0.3 : 0), 0.1, 0.95);
  if (k === 'mediate') return clamp(0.35 + P.reputation / 300 + (getRelation(s, s.player, f.a) + getRelation(s, s.player, f.b)) / 350 - 0.25 * f.heat, 0.05, 0.9);
  return clamp(0.5 + 0.5 * (P.mil.intel - Math.max(s.countries[f.a].mil.intel, s.countries[f.b].mil.intel)), 0.2, 0.9);
}
/** Settle or press your own rivalry; calm or stir up somebody else's. */
export function actFeud(s: GameState, id: number, k: FeudAct, free = false): ActionResult {
  const f = s.feuds?.find((x) => x.id === id), P = s.countries[s.player];
  if (!f) return { ok: false, message: 'That quarrel is over.' };
  const mine = f.a === s.player || f.b === s.player, x = f.a === s.player ? f.b : f.a;
  if (mine !== (k === 'settle' || k === 'press')) return { ok: false, message: mine ? 'It is your own quarrel.' : 'It is not your quarrel.' };
  if (areAtWar(s, f.a, f.b)) return { ok: false, message: 'They are at war. It is too late for that.' };
  if (!free && feudWait(s, f)) return { ok: false, message: `You did something about it a short time ago. Try again in ${feudWait(s, f)} weeks.` };
  if (!free && (P.politics?.pc ?? 99) < FEUD_PC) return { ok: false, message: `This takes ${FEUD_PC} political capital.` };
  const paid = fund(s, s.player, feudCost(s, f, k), k === 'settle' ? `Talks with ${nm(s, x)}` : k === 'mediate' ? `Talks between ${nm(s, f.a)} and ${nm(s, f.b)}` : 'Secret operations');
  if (!paid.ok) return paid;
  if (P.politics && !free) spendPC(P, FEUD_PC);
  const won = nextRand(s) < feudOdds(s, f, k), X = Nm(s, x), pair = `${nm(s, f.a)} and ${nm(s, f.b)}`;
  f.acted = s.tick;
  if (k === 'press') {
    f.heat = clamp(f.heat + 0.18, 0, 0.97);
    s.stats[`cb:${s.player}>${x}`] = 1;
    P.eco.stability = clamp(P.eco.stability + 1.5, 0, 100);
    addRelation(s, s.player, x, -10);
    mark(s, f, `${Nm(s, s.player)} made ${f.about} a national cause.`);
    logEvent(s, `${Nm(s, s.player)} makes ${f.about} a national cause. ${X} calls it a threat.`, 'diplo', [s.player, x], true, { story: `feud:${f.id}` });
    return { ok: true, message: `The country is behind you. If it comes to war with ${nm(s, x)}, the world has heard your reasons.` };
  }
  if (k === 'stoke') {
    f.heat = clamp(f.heat + 0.17, 0, 0.97);
    mark(s, f, 'Forged letters and strange explosions. Nobody knows who is behind them.');
    if (won) return { ok: true, message: `It worked, and nobody knows it was you. The rivalry between ${pair} is now ${heatWord(f.heat).toLowerCase()}.` };
    for (const y of [f.a, f.b]) { addRelation(s, s.player, y, -16); }
    P.reputation = clamp(P.reputation - 4, 0, 100);
    logEvent(s, `Your agents are caught stirring up trouble between ${pair}. Both are furious with you.`, 'danger', [s.player, f.a, f.b], true, { story: `feud:${f.id}` });
    return { ok: true, message: `The quarrel is worse, but your agents were caught. Both countries know it was you.` };
  }
  if (!won) { addRelation(s, s.player, mine ? x : f.a, 2); return { ok: true, message: mine ? `${X} listened, took notes, and changed nothing.` : `The talks between ${pair} broke up on the second day.` }; }
  f.heat = clamp(f.heat - (mine ? 0.32 : 0.26), 0, 1);
  if (!mine) { P.reputation = clamp(P.reputation + 2, 0, 100); addRelation(s, s.player, f.a, 6); addRelation(s, s.player, f.b, 6); }
  if (f.heat < 0.15) {
    endFeud(s, f, mine ? `${Nm(s, s.player)} and ${nm(s, x)} settle their quarrel over ${f.about}.` : `With the help of ${nm(s, s.player)}, ${pair} settle their quarrel over ${f.about}.`, true);
    return { ok: true, message: mine ? `It is over. ${X} and you have signed.` : `It is over. ${upperFirst(pair)} have signed.` };
  }
  mark(s, f, mine ? 'Talks took some of the heat out of it.' : `${Nm(s, s.player)} calmed both sides.`);
  return { ok: true, message: `It is quieter now: ${heatWord(f.heat).toLowerCase()}. Another round of talks could end it.` };
}
