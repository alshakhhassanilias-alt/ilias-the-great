/**
 * What a threat is worth: the two sums behind every stand-off (standoff.ts), and the wars that come of it.
 *
 *   marchSums   would the one who threatens attack? At NEED (50) or more on the day, it does; from HALF (35) up it takes
 *               half of what it asked for; below that it goes home, and everybody has seen it
 *   yieldSums   would the one who is threatened give in? At NEED or more it does, when it is asked and again on the last day
 *
 * Both are short lists of plain reasons with a number each, the same lists the player reads (ui/Quarrel.tsx). There are no
 * dice in it: whoever can read the sum can change it. What is asked for (`Ask`) is one concrete thing with a price, and an
 * attacker comes for that and a strip of land around it (`w.aim`), not for the whole country, unless it has said so.
 */
import type { Geo } from './geo';
import type { CountryId, GameState, ProvId, War } from './types';
import type { Standoff } from './standoff';
import type { Fx } from './sitkit';
import { hash01 } from './rng';
import { clamp } from './util';
import { inText, upperFirst } from './log';
import { placeName } from './places';
import { strength } from './military';
import { assessAttack } from './ai';
import { agendaOf } from './minds';
import { planWarPull } from './plans';
import { coalitionAgainst } from './coalitions';
import { warLean } from './homelaws';
import { claimNow, demandOf, feudBetween } from './feuds';
import { alliesOf, areAtWar, getRelation, guarantorsOf, hasAlliance, hasNap, hasTrade, isAtWar, warSideOf } from './relations';
import { canDeclareWar, claimStrength, isCoastalCountry, isCoastalProv } from './war';
import { NEED, type Reason, type Sums } from './plots';

export type AskKind = 'land' | 'money' | 'tribute' | 'words' | 'arms' | 'sanctions' | 'people' | 'feud';
export interface Ask { k: AskKind; /** the region it wants */ p?: ProvId }
/** What was done about it: by whom, and how much it counts (minus: less likely to attack). */
export interface Weighed { d: 'dug' | 'world' | 'broker' | 'armed' | 'called'; by: CountryId; v: number }
export const HALF = 35;
/** ...and what the threatened side needs to agree to half. */
export const HALFWAY = 30;

const n = (s: GameState, id: CountryId) => (id === s.player ? 'you' : inText(s, id));
const N = (s: GameState, id: CountryId) => upperFirst(n(s, id));
const of = (s: GameState, id: CountryId) => { if (id === s.player) return 'your'; const x = inText(s, id); return x.endsWith('s') ? `${x}’` : `${x}’s`; };
const has = (s: GameState, id: CountryId) => (id === s.player ? 'have' : 'has');
const times = (v: number) => (v >= 9.5 ? `${Math.round(v)}` : v.toFixed(1).replace('.0', ''));

// ------------------------------------------------------------------ what is asked
/** It says that the whole country is its own (Taiwan, Guyana...): then it does not stop halfway. */
export const wantsAll = (a: CountryId, b: CountryId) => claimStrength(a, b) >= 0.8;
/** The region it would ask for: next to its border (or on the coast), land it calls its own first, never the capital. */
export function landFor(s: GameState, geo: Geo, a: CountryId, b: CountryId): ProvId | undefined {
  const B = s.countries[b], free = B.provinces.filter((q) => q !== B.capital), near = free.filter((q) => geo.adj[q].some((r) => s.owner[r] === a));
  const pool = near.length ? near : isCoastalCountry(s, geo, s.countries[a]) ? free.filter((q) => isCoastalProv(geo, q)) : [];
  const own = pool.filter((q) => s.core[q] === a), from = own.length ? own : pool;
  return from.length ? from[Math.floor(hash01('ask', s.settings.seed, a, b, s.tick) * from.length)] : undefined;
}
/** What a quarrel of this kind is about, as one thing that can be given. */
export function askFor(s: GameState, geo: Geo, k: Standoff): Ask {
  const f = k.kind === 'feud' ? feudBetween(s, k.a, k.b) : undefined;
  if ((k.kind === 'claim' && !wantsAll(k.a, k.b)) || (f?.cause === 'land' && f.a === k.a)) { const p = landFor(s, geo, k.a, k.b); if (p !== undefined) return { k: 'land', p }; }
  if (f) return { k: f.cause === 'gas' && f.a === k.a ? 'money' : 'feud' };
  if (k.kind === 'ship' && /seized/.test(k.about)) return { k: 'money' };
  if (k.kind === 'arms' && /missiles/.test(k.about)) return { k: 'arms' };
  if (k.kind === 'sanctions' && k.about === 'the sanctions') return { k: 'sanctions' };
  if (k.kind === 'spies' && /agents/.test(k.about)) return { k: 'people' };
  return { k: 'words' };
}
/** "It wants ...": the demand as it is said out loud. */
export function askText(s: GameState, k: Standoff): string {
  const B = n(s, k.b), A = n(s, k.a), f = k.kind === 'feud' ? feudBetween(s, k.a, k.b) : undefined, a = k.ask;
  if (a?.k === 'land' && a.p !== undefined) return `${placeName(a.p)} and the land around it`;
  if (a?.k === 'tribute') return `money from ${B} for leaving ${k.b === s.player ? 'you' : 'it'} alone`;
  if (f) return demandOf(s, f, k.a);
  if (k.kind === 'claim') return `that ${B} put in writing that it belongs to ${A}`;
  if (k.kind === 'border' && /^the shooting/.test(k.about)) return `that ${B} hand over the officers who gave the order to fire`;
  if (a?.k === 'money') return 'the ship and its crew back, and damages';
  if (a?.k === 'arms') return `that ${B} take the missiles away`;
  if (a?.k === 'sanctions') return `that ${B} lift ${k.b === s.player ? 'your' : 'its'} sanctions`;
  if (a?.k === 'people') return `that ${B} let its people go`;
  return `a public apology from ${B} over ${k.about}`;
}
/** What giving in does to whoever gives in, and what half of it does. What is not a number is in `priceNote`. */
export const PRICE: Record<AskKind, { full: Fx; half: Fx }> = {
  land: { full: { stab: -7, rep: -3, nat: -12 }, half: { stab: -2, nat: -4 } },
  money: { full: { cost: 0.4, stab: -3, rep: -2 }, half: { cost: 0.2, stab: -1 } },
  tribute: { full: { cost: 0.8, stab: -3, rep: -3, nat: -6 }, half: { cost: 0.4, stab: -1, nat: -3 } },
  words: { full: { stab: -4, rep: -2, nat: -6 }, half: { stab: -1 } },
  arms: { full: { stab: -3, rep: -2, ready: -12, mil: -8 }, half: { ready: -5, mil: -3 } },
  sanctions: { full: { stab: -2, rep: -2, lib: -4 }, half: { rep: -1 } },
  people: { full: { stab: -2, rep: -1, nat: -4 }, half: { stab: -1 } },
  feud: { full: { stab: -4, rep: -2, nat: -6 }, half: { stab: -2 } },
};
export function priceNote(s: GameState, k: Standoff, half: boolean): string {
  const a = k.ask;
  if (a?.k === 'land' && a.p !== undefined) return half ? `foreign observers in ${placeName(a.p)}` : `${placeName(a.p)} becomes ${k.a === s.player ? 'yours' : 'theirs'}`;
  if (a?.k === 'sanctions') return half ? 'the sanctions get lighter' : 'the sanctions end';
  if (a?.k === 'feud') return half ? 'the rivalry cools a little' : 'the rivalry cools';
  return '';
}

// ------------------------------------------------------------------ the attacker's sum
const RECORD = 208;
/** Who gave in, or went home with nothing, in the last four years. */
export const lately = (s: GameState, id: CountryId, how: 'gave' | 'back') => [...(s.standoffHist ?? [])].reverse().find((h) => s.tick - h.tick < RECORD && (how === 'gave' ? h.end === 'gave_way' && h.b === id : h.end === 'backed_down' && h.a === id));
/** Who has promised to fight for `b` against `a`, the strongest first. */
export const shield = (s: GameState, a: CountryId, b: CountryId) => [...new Set([...alliesOf(s, b), ...guarantorsOf(s, b)])].filter((x) => x !== a && !hasAlliance(s, x, a)).sort((p, q) => strength(s.countries[q]) - strength(s.countries[p]) || p - q);
/** Could its army get there at all? */
export function canReach(s: GameState, geo: Geo, a: CountryId, b: CountryId): boolean {
  const A = s.countries[a], B = s.countries[b];
  if (B.provinces.some((p) => geo.adj[p].some((q) => s.owner[q] === a))) return true;
  return isCoastalCountry(s, geo, A) && isCoastalCountry(s, geo, B) && strength(A) > 3e5 && assessAttack(s, geo, A, B).supply >= 0.55;
}
const DID: Record<Weighed['d'], (s: GameState, k: Standoff, by: CountryId) => string> = {
  dug: (s, k) => `${upperFirst(of(s, k.b))} soldiers are dug in and waiting`,
  world: (s, k) => `${N(s, k.b)} ${has(s, k.b)} told the whole world about it`,
  broker: (s, _k, by) => `${N(s, by)} ${has(s, by)} got them to talk`,
  armed: (s, k, by) => `${N(s, by)} ${has(s, by)} sent weapons to ${n(s, k.b)}`,
  called: (s, k) => `${N(s, k.a)} ${has(s, k.a)} called up reserves`,
};
/** Would it attack? */
export function marchSums(s: GameState, geo: Geo, k: Standoff): Sums {
  const A = s.countries[k.a], B = s.countries[k.b], list: Reason[] = [], you = k.a === s.player, It = you ? 'You' : 'It', Its = you ? 'Your' : 'Its';
  const add = (key: string, v: number, text: string) => { const r = Math.round(v); if (r) list.push({ k: key, v: r, text }); };
  const f = feudBetween(s, k.a, k.b), claim = claimNow(s, k.a, k.b), all = wantsAll(k.a, k.b);
  add('want', 21 + 16 * k.heat + 10 * claim + 8 * (f?.heat ?? 0) + clamp(30 * planWarPull(s, A, k.b), 0, 10), all ? `${It} ${you ? 'say' : 'says'} that all of ${n(s, k.b)} is ${you ? 'yours' : 'its own'}` : f && f.heat > 0.4 ? `${It} ${you ? 'want' : 'wants'} it badly, and ${you ? 'have' : 'has'} for years` : `${It} ${you ? 'want' : 'wants'} it, and said so out loud`);
  // the armies
  const as = assessAttack(s, geo, A, B), mine = Math.max(1, strength(B) * 1.2 * (0.6 + 0.4 * B.mil.readiness)), R = (as.mine * as.supply) / mine;
  add('army', clamp(26 * Math.log2(Math.max(0.01, R)), -45, 40), R >= 1 ? `${Its} army is ${times(R)} times as strong as ${k.b === s.player ? 'yours' : `the one of ${n(s, k.b)}`}` : `${upperFirst(of(s, k.b))} army is ${times(1 / R)} times as strong as ${you ? 'yours' : 'its own'}`);
  if (!canReach(s, geo, k.a, k.b)) add('far', -50, `${Its} army cannot get there`);
  // friends
  const all0 = shield(s, k.a, k.b), pals = all0.filter((x) => x !== k.vow), power = (x: CountryId[]) => x.reduce((t, y) => t + strength(s.countries[y]), 0), word = (x: CountryId[]) => (x.length === 1 ? `${N(s, x[0])} ${has(s, x[0])}` : x.length === 2 ? `${N(s, x[0])} and ${n(s, x[1])} have` : `${N(s, x[0])} and ${x.length - 1} others have`);
  const share = pals.length ? power(pals) / Math.max(1, power(all0)) : 0;
  if (pals.length && as.allies > 0) add('friends', -clamp(30 * Math.log2(1 + (as.allies * share) / mine), 1, 60), `${word(pals)} promised to fight for ${n(s, k.b)}`);
  if (k.vow !== undefined) add('vow', -clamp(8 + 12 * (strength(s.countries[k.vow]) / Math.max(1, strength(A))), 10, 22), `${N(s, k.vow)} ${has(s, k.vow)} promised to come if it attacks`);
  const against = k.backB.filter((x) => x !== k.vow && !pals.includes(x) && s.countries[x]?.alive), behind = k.backA.filter((x) => s.countries[x]?.alive);
  if (against.length) add('against', -Math.min(9, 2 + 2 * against.length), `${word(against)} taken the side of ${n(s, k.b)}`);
  if (behind.length) add('behind', Math.min(7, 2 + 2 * behind.length), `${word(behind)} taken ${you ? 'your' : 'its'} side`);
  if (B.mil.nuclear) add('bomb', A.mil.nuclear ? -60 : -50, A.mil.nuclear ? 'Both have nuclear weapons' : `${N(s, k.b)} ${has(s, k.b)} nuclear weapons`);
  // a country with one region left can only be wiped out, and that is something else than a quarrel
  if (B.provinces.length < 2 && !all) add('last', -40, `There is nothing left to take but ${k.b === s.player ? 'your' : 'the'} last town`);
  // the state of both
  if (isAtWar(s, k.a)) add('busy', -25, `${It} ${you ? 'have' : 'has'} a war already`);
  else if (s.tick - A.lastWarDecl < 104) add('rest', -15, `${Its} last war was not long ago`);
  if (A.mil.exhaustion > 0.2) add('worn', -10, `${Its} army is worn out`);
  if (A.eco.stability < 40) add('unrest', -8, `${It} ${you ? 'have' : 'has'} trouble at home`);
  if (isAtWar(s, k.b)) add('open', 10, `${upperFirst(of(s, k.b))} army is busy with another war`); else if (B.mil.exhaustion > 0.3) add('tired', 6, `${upperFirst(of(s, k.b))} army is worn out`);
  if (hasTrade(s, k.a, k.b)) add('trade', -5, 'They trade with each other'); else if (hasNap(s, k.a, k.b)) add('pact', -8, 'They have signed a pact');
  if (coalitionAgainst(s, k.a)) add('coalition', -12, `Half of the region has already united against ${you ? 'you' : 'it'}`);
  // what both did the last time
  if (lately(s, k.b, 'gave')) add('soft', 6, `${N(s, k.b)} gave in the last time somebody threatened ${k.b === s.player ? 'you' : 'it'}`);
  if (lately(s, k.a, 'back')) add('shame', 7, `${It} backed down last time, and everybody saw it`);
  // who decides
  if (!you) {
    const temper = 14 * (A.ai.aggression * (0.5 + 0.5 * s.settings.aggression) - 0.45) - 8 * A.ai.caution + 100 * warLean(A) + 14 * (hash01('temper', s.settings.seed, k.a, k.id) - 0.5);
    add('temper', temper, temper > 0 ? 'Its leader likes a gamble' : 'Its leader is careful');
    if (k.b === s.player && s.settings.difficulty !== 'normal') add('level', s.settings.difficulty === 'easy' ? -8 : 5, s.settings.difficulty === 'easy' ? 'You play on easy' : 'You play on hard');
  }
  for (const x of k.did ?? []) add(x.d, x.v, DID[x.d](s, k, x.by));
  return { list, total: clamp(list.reduce((t, x) => t + x.v, 0), 0, 100) };
}
/** What comes of it if the day were today: `no` = treaties or the world's rules make a war impossible. */
export function wayOut(s: GameState, k: Standoff, total: number): 'war' | 'half' | 'home' {
  return total >= NEED && canDeclareWar(s, k.a, k.b).ok ? 'war' : total >= HALF ? 'half' : 'home';
}

// ------------------------------------------------------------------ the other side's sum
const DEAR: Record<AskKind, [number, string]> = {
  land: [-30, 'No government gives land away and stays'], money: [-6, 'It would have to pay'], tribute: [-14, 'Whoever pays once pays every year'], words: [-6, 'It would have to say sorry on television'],
  arms: [-12, 'It would have fewer weapons afterwards'], sanctions: [-5, 'It meant what it said with its sanctions'], people: [-3, 'It would have to let them go'], feud: [-11, 'It would lose what the quarrel is about'],
};
/** Would it give in? (about a country the player does not run) */
export function yieldSums(s: GameState, geo: Geo, k: Standoff): Sums {
  const B = s.countries[k.b], list: Reason[] = [], ask = k.ask ?? askFor(s, geo, k), A = n(s, k.a);
  const add = (key: string, v: number, text: string) => { const r = Math.round(v); if (r) list.push({ k: key, v: r, text }); };
  const m = marchSums(s, geo, k).total;
  add('fear', 17 + 0.8 * (m - 20), m >= NEED ? `It believes that ${A} would attack` : m >= HALF ? `It is not sure whether ${A} would attack` : m >= 15 ? `It doubts that ${A} would attack, but it cannot be sure` : `It does not believe that ${A} would attack`);
  const whole = k.kind === 'claim' && wantsAll(k.a, k.b);
  add('price', whole ? -40 : DEAR[ask.k][0], whole ? 'It would no longer be a country' : DEAR[ask.k][1]);
  if (ask.k === 'land' && ask.p !== undefined && s.core[ask.p] !== k.b) add('loose', 12, `${placeName(ask.p)} was never quite its own`);
  if (!shield(s, k.a, k.b).length && !k.backB.length) add('alone', 6, 'Nobody stands beside it'); else if (k.backB.length > 1) add('loved', -6, 'Others have taken its side');
  const care = 14 * B.ai.caution - 34 * agendaOf(s, B).prestige + 8 * (hash01('nerve', s.settings.seed, k.b, k.id) - 0.5);
  add('nerve', care, care > 0 ? 'Its leader does not like risks' : 'Its leader is proud');
  if (B.eco.stability < 40) add('weak', -7, 'Its government might not survive it');
  if (isAtWar(s, k.b)) add('two', 12, 'It has a war already, and cannot fight two');
  else if (B.mil.exhaustion > 0.2) add('tired', 6, 'Its army is worn out');
  if (lately(s, k.b, 'gave')) add('again', -9, 'It gave in last time, and swore never again');
  return { list, total: clamp(list.reduce((t, x) => t + x.v, 0), 0, 100) };
}

// ------------------------------------------------------------------ what you could do about it
/** How much your word counts with the one who threatens. */
export const sideWith = (s: GameState, k: Standoff, me: CountryId): { talk: number; arms: number } => {
  const M = s.countries[me], A = s.countries[k.a], big = Math.min(1.4, strength(M) / Math.max(1, strength(A)));
  return { talk: clamp(Math.round(4 + M.reputation / 14 + (getRelation(s, me, k.a) + getRelation(s, me, k.b)) / 30), 1, 13), arms: clamp(Math.round(3 + 6 * big), 3, 9) };
};
/** Look at the world as if an army were readier or better armed; afterwards everything is as it was. */
export function asIf<T>(s: GameState, w: { ready?: CountryId; equip?: CountryId }, look: () => T): T {
  const R = w.ready === undefined ? null : s.countries[w.ready].mil, Q = w.equip === undefined ? null : s.countries[w.equip].mil, r = R?.readiness ?? 0, q = Q?.equipArmy ?? 0;
  if (R) R.readiness = clamp(r + 0.08, 0, 1);
  if (Q) Q.equipArmy = q * 1.03;
  try { return look(); } finally { if (R) R.readiness = r; if (Q) Q.equipArmy = q; }
}
/** The sum as it would be after something is done. */
export function marchAfter(s: GameState, geo: Geo, k: Standoff, x: { did?: Weighed; backA?: CountryId; backB?: CountryId; promise?: CountryId; ready?: CountryId; equip?: CountryId }): number {
  const q: Standoff = { ...k, ...(x.promise === undefined ? {} : { vow: x.promise }), backA: x.backA === undefined ? k.backA : [...k.backA, x.backA], backB: x.backB === undefined ? k.backB : [...k.backB, x.backB], ...(x.did ? { did: [...(k.did ?? []).filter((y) => y.d !== 'broker' || x.did!.d !== 'broker'), x.did] } : {}) };
  return asIf(s, x, () => marchSums(s, geo, q).total);
}

// ------------------------------------------------------------------ a war with a purpose
/** How many regions it comes for (0: all of them). */
export function aimOf(s: GameState, k: { a: CountryId; b: CountryId; ask?: Ask }): number {
  if (wantsAll(k.a, k.b)) return 0;
  const len = s.countries[k.b].provinces.length;
  return clamp(Math.round(0.1 * len) + (k.ask?.k === 'land' ? 1 : 0), 1, Math.max(1, Math.min(4, len - 1)));
}
export function aimText(s: GameState, k: { a: CountryId; b: CountryId; ask?: Ask }): string {
  const m = aimOf(s, k), len = s.countries[k.b].provinces.length, it = k.a === s.player ? 'you' : 'it';
  return m ? `If it comes to war, ${it} ${it === 'you' ? 'want' : 'wants'} ${m} of ${k.b === s.player ? 'your' : of(s, k.b)} ${len} regions, and then ${it === 'you' ? 'stop' : 'stops'}.` : `If it comes to war, ${it} ${it === 'you' ? 'want' : 'wants'} the whole country.`;
}
/** A country that attacks after a stand-off stops when it has what it came for (war.ts, through `holdsBack`). */
export const hasItsAim = (s: GameState, w: War, p: ProvId) => w.aim?.got !== undefined && s.owner[p] === w.aim.of;
export const aimSides = (s: GameState, w: War): boolean => !!w.aim && warSideOf(w, w.aim.by) === 0 && warSideOf(w, w.aim.of) === 1 && areAtWar(s, w.aim.by, w.aim.of);
