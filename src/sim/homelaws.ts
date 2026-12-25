/**
 * Laws in other countries. Every country has some of the same laws as you, from the same three questions (charter.ts).
 * It starts with those that fit what it was in 2021 (homewords.ts), and now and then it votes on another, or scraps one,
 * always for a reason (`wishes`): fear of a neighbour, a war, prices, debts, what its leader stands for, or what it has
 * seen you do. When one answer leads by three, it has become something, as you can: a fortress, an open house, a country
 * with one strong hand. That changes how it does (`homeEff`), whom it likes (`waysRelation` in relations.ts), whether it
 * signs (`openness`) and whether it starts a war (`warLean`).
 *
 * All of this counts from the start of the game: what a country was in 2021 is already in its numbers, so only what has
 * changed since then has an effect.
 *
 * For the countries around you (`circleOf`) a vote is announced weeks before. You can help it or work against it
 * (`actMeddle`), say what you think in public, or ask a friend to vote on a law (`actAsk`). The card is in homecards.ts.
 */
import type { Geo } from './geo';
import type { Country, CountryId, GameState, HomeLaws } from './types';
import type { Eff } from './doctrines';
import { CLASHES } from './clashes';
import { LAWS, lawById, pcOf, spendPC, type Law } from './domestic';
import { WAYS, leadOf, lawIds, wayById, wayOfLaw, waysMask, waysOf, wouldClash, type Way } from './charter';
import { ABROAD, LAWS_2021, MEDDLE_CAUGHT, MEDDLE_COST, MEDDLE_PC, MEDDLE_PUSH, NAMED, ORDER } from './homewords';
import { COUNTRY_BASE } from '../data/countryData';
import { hash01, nextRand } from './rng';
import { clamp } from './util';
import { inText, logEvent, upperFirst } from './log';
import { addRelation, alliesOf, areAtWar, getRelation, hasAlliance, hasTrade, isAtWar, partnersOf, sanctionLevel, setSanction } from './relations';
import { applyTreaty, cancelTreaty, evaluateProposal, neighborsOf, propose } from './diplomacy';
import { setBudget, type ActionResult } from './actions';
import { addGrudge } from './leaders';
import { addRec, moodOf } from './minds';
import { mainThreatOf } from './plans';
import { isMajor } from './drama';
import { patronCached } from './influence';
import { pushInbox } from './events';
import { doFx, hintOf } from './sitkit';

const free = (c: Country) => c.gov === 'D' || c.gov === 'F';
export { MEDDLE_CAUGHT, MEDDLE_COST, MEDDLE_PC, MEDDLE_PUSH, ORDER };

// ------------------------------------------------------------------ what a country starts with
function firstLaws(s: GameState, c: Country): string[] {
  const known = LAWS_2021[COUNTRY_BASE[c.id]?.name ?? ''];
  let l: string[];
  if (known) l = known.split(' ');
  else {
    const rich = c.eco.gdp / Math.max(1, c.eco.pop), pick = (...xs: string[]) => xs[Math.floor(hash01('law0', s.settings.seed, c.id, xs.length, xs[0].length) * xs.length)];
    l = c.gov === 'D' ? [rich > 18000 ? 'healthcare' : 'farm_aid', 'free_trade', pick('term_limits', 'anti_graft', 'central_bank'), ...(rich > 18000 ? [pick('min_wage', 'tech_fund', 'flat_tax')] : [])]
      : c.gov === 'F' ? [pick('presidential', 'term_limits', 'police'), pick('farm_aid', 'nationalise'), pick('free_trade', 'war_powers', 'farm_aid')]
        : c.gov === 'M' ? ['police', pick('nationalise', 'flat_tax'), pick('press_law', 'free_trade')] : ['police', 'press_law', 'presidential', ...(hash01('law1', s.settings.seed, c.id) < 0.5 ? [pick('nationalise', 'conscription')] : [])];
  }
  return ORDER.filter((id) => l.includes(id) && !lawById(id)!.req?.(c));
}
export function ensureHomeLaws(s: GameState) {
  for (const c of s.countries) {
    if (c.isPlayer || !c.alive || c.law) continue;
    const l = firstLaws(s, c);
    c.law = { l, z: [...l], n: 0, g: c.gov, h: [] };
    mark(c);
  }
}
/** What it is now and what it was at the start, side by side, for relations.ts. */
function mark(c: Country) { const now = waysMask(lawIds(c)), was = c.isPlayer ? 0 : waysMask(c.law?.z ?? []), v = now | (was << 6); if ((c.ways ?? 0) !== v) c.ways = v; }

// ------------------------------------------------------------------ what its laws do to it
const effCache = new WeakMap<HomeLaws, { n: number; eff: Required<Eff> }>();
type Num = Record<string, number>;
const TIMES = ['cost', 'manpower', 'off', 'def', 'deter'];
function sumOf(list: string[]): Num {
  const out: Num = { tfp: 0, stab: 0, cost: 1, manpower: 1, off: 1, def: 1, accept: 0, deter: 1, ops: 0, rep: 0, infra: 0, milTech: 0 };
  const open = CLASHES.filter((x) => list.includes(x.a) && list.includes(x.b)), m = waysMask(list);
  const add = (e: Eff, k: number) => { for (const [key, v] of Object.entries(e) as [string, number][]) if (TIMES.includes(key)) out[key] *= 1 + (v - 1) * k; else out[key] += v * k; };
  for (const id of list) add(lawById(id)?.eff ?? {}, 1 / (1 + open.filter((x) => x.a === id || x.b === id).length));
  WAYS.forEach((w, i) => { if (m & (1 << i)) add(w.eff, 1); });
  out.stab -= Math.min(6, open.length);
  return out;
}
/** What has changed in a country's laws since the start of the game, as effects (doctrines.ts, `mods`). */
export function homeEff(c: Country): Required<Eff> {
  const L = c.law!, hit = effCache.get(L);
  if (hit?.n === L.n) return hit.eff;
  const now = sumOf(L.l), was = sumOf(L.z), eff: Num = {};
  for (const k of Object.keys(now)) eff[k] = TIMES.includes(k) ? now[k] / was[k] : now[k] - was[k];
  effCache.set(L, { n: L.n, eff: eff as Required<Eff> });
  return eff as Required<Eff>;
}
export const homeKey = (c: Country) => (c.law && !c.isPlayer && c.law.n ? c.law.n : '');

/** +1: it has this law now and did not at the start, −1: the other way round. */
const newLaw = (c: Country, id: string) => (c.law && !c.isPlayer ? Number(c.law.l.includes(id)) - Number(c.law.z.includes(id)) : 0);
/** The same for what it has become. */
export const newWay = (c: Country, id: Way['id']) => { const i = WAYS.findIndex((w) => w.id === id), m = c.ways ?? 0; return ((m >> i) & 1) - ((m >> (i + 6)) & 1); };
/** How much easier (or harder) it signs with anyone, since the start. */
export const openness = (c: Country, kind: string) => (!c.law || c.isPlayer ? 0 : 0.08 * newWay(c, 'door') - 0.12 * newWay(c, 'wall') + (kind === 'trade' ? 0.12 * newLaw(c, 'free_trade') + 0.05 * newWay(c, 'market') : 0));
/** How much more (or less) it is inclined to start a war. */
export const warLean = (c: Country) => (!c.law || c.isPlayer ? 0 : 0.05 * newWay(c, 'hand') - 0.09 * newWay(c, 'free') - 0.04 * newWay(c, 'door') - 0.04 * newWay(c, 'care') + 0.04 * newLaw(c, 'war_powers'));

// ------------------------------------------------------------------ why it wants a law
export interface Wish { id: string; on: boolean; v: number; why: string }
/** What each kind of leader wants (above zero: to pass it, below: to scrap it). */
const TRAIT: Record<string, Num> = {
  hawk: { conscription: 2, war_powers: 3, border_wall: 1, foreign_aid: -1 }, dove: { conscription: -3, war_powers: -3, border_wall: -1, foreign_aid: 1 },
  pragmatist: { free_trade: 1.5, tech_fund: 1.5, central_bank: 1, privatise: 0.5 }, nationalist: { border_wall: 3, migration: -3, foreign_aid: -2, conscription: 1.5, free_trade: -1.5, federal: -1, autonomy: -2, nationalise: 1 },
  mercantilist: { free_trade: 3, flat_tax: 1.5, privatise: 1.5, central_bank: 1, min_wage: -1 }, ideologue: { term_limits: 1.5, anti_graft: 1.5, press_law: -2, foreign_aid: 1.5, police: -1 },
  paranoid: { police: 3, press_law: 2, border_wall: 1.5, term_limits: -1, migration: -1 }, reformer: { anti_graft: 3, central_bank: 2, tech_fund: 2, police: -1.5, press_law: -2, nationalise: -1.5, clerics: -2 },
  strongman: { presidential: 3, police: 2, press_law: 2, term_limits: -3, anti_graft: -1.5, federal: -1.5, autonomy: -1 }, isolationist: { border_wall: 2, foreign_aid: -3, migration: -2, free_trade: -2, farm_aid: 1 },
  internationalist: { foreign_aid: 3, migration: 1.5, free_trade: 1.5, green_deal: 1.5, border_wall: -2 },
};
const PALACE: Num = { press_law: 2, nationalise: 2, police: 1, anti_graft: -1, term_limits: -2 };

/** Everything it would like to change, the most wanted first. */
export function wishes(s: GameState, geo: Geo, c: Country): Wish[] {
  const L = c.law;
  if (!L) return [];
  const m = moodOf(c), e = c.eco, f = free(c), rich = e.gdp / Math.max(1, e.pop), sum: Num = {}, top: Record<string, [number, string]> = {};
  const add = (why: string, k: number, want: Num) => { for (const [id, v] of Object.entries(want)) { const x = v * k; sum[id] = (sum[id] ?? 0) + x; if (Math.abs(x) > Math.abs(top[id]?.[0] ?? 0)) top[id] = [x, why]; } };
  const war = isAtWar(s, c.id), th = m.threat > 0.3 ? mainThreatOf(s, geo, c).who : -1;
  if (th >= 0) add(`It is afraid of ${th === s.player ? 'you' : inText(s, th)}.`, m.threat, { conscription: 3.5, border_wall: 3, war_powers: 1.5 });
  else if (m.threat < 0.1 && !war) add('Nobody threatens it any more.', 1, { conscription: -1, war_powers: -0.7 });
  if (war && m.weary < 0.5) add('It is at war, and means to win.', 1, { war_powers: 2, conscription: 2 });
  if (m.weary > 0.4) add('Its people are tired of war.', m.weary, { war_powers: -3, conscription: -2 });
  if (m.shame > 0.3) add('It has lost a war, and does not want to lose another.', m.shame, { conscription: 3, border_wall: 2, presidential: 1 });
  if (m.pain > 0.25) add('Prices and jobs are bad there, and people are angry.', m.pain, f ? { min_wage: 3.5, healthcare: 3, wealth_tax: 3, farm_aid: 2, pension_age: -3, flat_tax: 1.5, migration: -2 } : { police: 3, press_law: 3, farm_aid: 3, nationalise: 2.5 });
  if (e.debt / e.gdp > 1.1) add('Its debts have grown too large.', Math.min(1.5, e.debt / e.gdp - 0.3), { pension_age: 2, privatise: 2, wealth_tax: 1.5, healthcare: -0.8, farm_aid: -1, foreign_aid: -2 });
  if (e.stability < 42) add('Its streets are restless.', 1, f ? { autonomy: 1.7, anti_graft: 1.7, police: 1.2 } : { police: 2.2, press_law: 2.2 });
  if (e.growth > 0.025 && m.pain < 0.2) add('Business is good there, and it can afford to.', 0.7, { tech_fund: 1, green_deal: rich > 9000 ? 1.2 : 0.2, healthcare: rich > 9000 ? 1 : 0.3, free_trade: 0.6 });
  if (c.leader) for (const t of c.leader.traits) add(`${c.leader.name} has promised it.`, 1, t === 'ideologue' && !f ? PALACE : TRAIT[t] ?? {});
  // what others have done lately is easier to imagine: yours most of all
  const P = s.countries[s.player];
  if (P.alive && getRelation(s, c.id, s.player) > 20) for (const l of P.politics?.laws ?? []) if (s.tick - l.since < 104 && s.tick - l.since > 6) add('It has watched what the same law did in your country.', 1, { [l.id]: 2.2 });
  for (const n of neighborsOf(s, geo, c.id)) if (n !== s.player && s.countries[n].eco.gdp > 0.25 * e.gdp && getRelation(s, c.id, n) > 25) for (const h of s.countries[n].law?.h ?? []) if (s.tick - h.t < 104) add(`It has watched ${inText(s, n)} do the same.`, 1, { [h.id]: h.on ? 1.2 : -1.2 });
  const out: Wish[] = [];
  for (const law of LAWS) {
    if (law.id === 'crown') continue; // (kingdoms are not voted in; an old crown can only be sent home)
    const on = !L.l.includes(law.id);
    if (on && (law.req?.(c) || (law.excl && L.l.includes(law.excl)) || LAWS.some((x) => x.excl === law.id && L.l.includes(x.id)))) continue;
    if (on && c.gov === 'D' && (law.id === 'press_law' || law.id === 'clerics')) continue; // (a democracy that wants this changes its regime first)
    const lead = clamp(leadOf(c, wayOfLaw(law.id).id), -3, 3), w = sum[law.id] ?? 0;
    const v = (on ? w - 0.8 * wouldClash(c, law.id).length + 0.25 * lead : -w + 0.4 * CLASHES.filter((x) => (x.a === law.id && L.l.includes(x.b)) || (x.b === law.id && L.l.includes(x.a))).length - 0.2 * lead) + 1.2 * hash01('wish', s.settings.seed, c.id, law.id, s.tick);
    const t = top[law.id], mine = t && (t[0] > 0) === on ? t[1] : '';
    if (v > 1.2) out.push({ id: law.id, on, v, why: mine || (on ? (f ? 'Its parliament has talked about it for years.' : 'Somebody near the top wants it.') : 'It has never really worked there.') });
  }
  return out.sort((a, b) => b.v - a.v);
}
/** The chance that it passes, before anybody interferes. */
export const homeOdds = (s: GameState, c: Country, v: number) => clamp((free(c) ? 0.46 : 0.8) + 0.045 * v + (c.eco.stability - 55) / 400, 0.15, free(c) ? 0.85 : 0.96);

// ------------------------------------------------------------------ the vote
/** The countries whose laws you hear about: neighbours, friends, rivals, and the biggest. */
export function circleOf(s: GameState, geo: Geo): Set<CountryId> {
  const set = new Set<CountryId>([...neighborsOf(s, geo, s.player), ...alliesOf(s, s.player).filter((x) => isMajor(s, x))]);
  const big = [...s.countries].filter((c) => c.alive && c.id !== s.player).sort((a, b) => b.eco.gdp - a.eco.gdp || a.id - b.id);
  for (const c of big.slice(0, 4)) set.add(c.id);
  if (s.rival >= 0) set.add(s.rival);
  set.delete(s.player);
  return set;
}
export const chanceOf = (v: NonNullable<HomeLaws['v']>) => clamp(v.p + v.push, 0.03, 0.97);
/** "a border wall" (when it is voted on), "its border wall" (when it is in force) */
export const lawTitle = (id: string, on = true) => NAMED[id][on ? 0 : 1];

function setHome(s: GameState, c: Country, id: string, on: boolean, why: string) {
  const L = c.law!, law: Law = lawById(id)!;
  if (L.l.includes(id) === on) return;
  L.l = ORDER.filter((x) => (x === id ? on : L.l.includes(x)));
  L.n++;
  L.h.push({ t: s.tick, id, on, why });
  if (L.h.length > 6) L.h.shift();
  for (const [k, v] of Object.entries(law.budget ?? {})) setBudget(s, c.id, k as keyof Country['budget'], c.budget[k as keyof Country['budget']] + (on ? 1 : -1) * (v as number));
  if (on) law.once?.(s, c);
}
function announce(s: GameState, c: Country, w: Wish, weeks: number) {
  c.law!.v = { id: w.id, on: w.on, go: s.tick + weeks, p: Math.round(homeOdds(s, c, w.v) * 100) / 100, push: 0, why: w.why };
}
/** What you will feel, if this vote goes through. */
export const feltBy = (v: NonNullable<HomeLaws['v']>) => ABROAD[v.id][v.on ? 'on' : 'off'][1];

function count(s: GameState, geo: Geo, c: Country, near: boolean) {
  const L = c.law!, v = L.v!, before = waysOf(c);
  delete L.v;
  const yes = nextRand(s) < chanceOf(v), Me = upperFirst(inText(s, c.id)), t = lawTitle(v.id, v.on), P = s.countries[s.player];
  if (yes) setHome(s, c, v.id, v.on, v.why);
  const mine = v.did ? (v.did > 0) === yes : false;
  if (v.told && yes) doFx(s, P, { n: c.id }, feltBy(v));
  const felt = v.told && yes ? ` For you: ${hintOf(feltBy(v)).toLowerCase().replaceAll(' · ', ', ')}.` : '';
  const how = free(c) ? `by ${3 + Math.floor(hash01('by', s.tick, c.id) * 40)} votes` : 'without a debate';
  if (near) logEvent(s, `🗳 ${Me} ${yes ? (v.on ? `passes ${t}` : `scraps ${t}`) : `votes against ${v.on ? t : `scrapping ${t}`}`}, ${how}. ${yes ? v.why : 'It stays as it is.'}${felt}${mine ? ' You had a hand in it.' : ''}`, 'diplo', v.told ? [c.id, s.player] : [c.id], !!v.told, { story: `law:${c.id}` });
  if (yes) become(s, geo, c, before, near);
}

/** It has become something, or is no longer what it was: what it does about it, and what that means for you. */
function become(s: GameState, geo: Geo, c: Country, before: Way[], near: boolean) {
  const now = waysOf(c), Me = upperFirst(inText(s, c.id));
  mark(c);
  for (const w of before) if (!now.includes(w) && near && !now.some((x) => x.axis === w.axis)) logEvent(s, `⚖ ${Me} is no longer ${w.title}.`, 'diplo', [c.id], false, { story: `law:${c.id}` });
  for (const w of now) {
    if (before.includes(w)) continue;
    const did = firstDeed(s, geo, c, w);
    if (near) s.stats[`became:${c.id}:${w.id}`] = s.tick;
    if (!near) continue;
    logEvent(s, `⚖ ${Me} has become ${w.title}. ${did || TURNED[w.id]}`, 'diplo', [c.id], true, { big: isMajor(s, c.id) || neighborsOf(s, geo, s.player).includes(c.id), prov: c.capital, story: `law:${c.id}` });
    turnCard(s, geo, c, w);
  }
}
export const TURNED: Record<Way['id'], string> = {
  market: 'Everything there has a price now, and most prices can be discussed.', care: 'Nobody there is to be left alone. It spends its money at home.', hand: 'One person decides there now, and does not have to ask before a war.',
  free: 'Nobody decides alone there any more. A war would need a good many hands.', wall: 'It signs less, and it is harder to attack.', door: 'It signs with almost anybody who asks.',
};
/** The first thing it does as what it has become. */
function firstDeed(s: GameState, geo: Geo, c: Country, w: Way): string {
  const Me = 'It', rel = (x: number) => getRelation(s, c.id, x), list = (xs: number[]) => xs.map((x) => (x === s.player ? 'you' : inText(s, x))).join(' and ');
  if (w.id === 'wall') {
    const out = partnersOf(s, c.id, 'trade').filter((x) => (x === s.player || s.countries[x].eco.gdp > 0.1 * c.eco.gdp) && rel(x) < 30 && !hasAlliance(s, c.id, x)).sort((a, b) => s.countries[b].eco.gdp - s.countries[a].eco.gdp).slice(0, 2);
    for (const x of out) cancelTreaty(s, c.id, x, 'trade');
    return out.length ? `${Me} ends its trade agreement${out.length > 1 ? 's' : ''} with ${list(out)}.` : '';
  }
  if (w.id === 'door') {
    const got: number[] = [];
    for (const x of neighborsOf(s, geo, c.id).filter((n) => !hasTrade(s, c.id, n) && !areAtWar(s, c.id, n)).sort((a, b) => rel(b) - rel(a)).slice(0, 4)) {
      if (x === s.player) { if (rel(x) > 0) propose(s, geo, c.id, x, 'trade'); } else if (got.length < 2 && evaluateProposal(s, geo, c.id, x, 'trade').accept) { applyTreaty(s, c.id, x, 'trade', true); got.push(x); }
    }
    return got.length ? `${Me} signs trade agreements with ${list(got)}.`.replace('agreements', got.length > 1 ? 'agreements' : 'an agreement').replace('trade an', 'a trade') : '';
  }
  if (w.id === 'market') {
    const x = s.countries.filter((y) => y.alive && y.id !== c.id && sanctionLevel(s, c.id, y.id) > 0 && !areAtWar(s, c.id, y.id) && rel(y.id) > -45).sort((a, b) => rel(b.id) - rel(a.id))[0];
    if (x) { setSanction(s, c.id, x.id, 0); return `${Me} lifts its sanctions on ${list([x.id])}: they were bad for business.`; }
    return '';
  }
  if (w.id === 'care') { c.budget.military *= 0.9; return `${Me} takes a tenth from the army, and gives it to the hospitals.`; }
  if (w.id === 'hand') addRec(s, c.id, 'repress', 0.5);
  if (w.id === 'free') addRec(s, c.id, 'reform', 0.5);
  return '';
}
/** What a neighbour, a friend or a great power has become comes to your desk, once each. */
function turnCard(s: GameState, geo: Geo, c: Country, w: Way) {
  const k = `turn:${c.id}:${w.id}`, border = c.provinces.length > 0 && neighborsOf(s, geo, s.player).includes(c.id);
  if (s.settings.randomEvents === false || s.stats[k] || s.inbox.length >= 3 || areAtWar(s, c.id, s.player) || s.tick < (s.stats.turnCard ?? 0)) return;
  // two stories to each: one that needs a common border, and one that does not. The one not told lately
  const told = (i: number) => s.tick - (s.stats[`turned:${w.id}:${i}`] ?? -9999) < 780, n = border && !told(0) ? 0 : 1;
  if (told(n)) return;
  if (!pushInbox(s, `sit_t_${w.id}_${n}`, { n: c.id, k: c.id })) return;
  s.stats[k] = 1; s.stats[`turned:${w.id}:${n}`] = s.tick; s.stats.turnCard = s.tick + 26; s.stats.lawCard = Math.max(s.stats.lawCard ?? 0, s.tick + 16);
  if (s.dir) s.dir.next = Math.max(s.dir.next, s.tick + 5);
}

// ------------------------------------------------------------------ what you can do about it
export const ASK_PC = 8, ASK_REL = 35;
/** (what is seen; another one next time) */
const pickOf = (s: GameState, list: string[]) => { const i = (s.stats.meddled = (s.stats.meddled ?? Math.floor(hash01('med', s.settings.seed) * 12)) + 1); return list[i % list.length]; };
const nowIs = (v: NonNullable<HomeLaws['v']>) => `Now it is ${Math.round(chanceOf(v) * 100)} in 100 that they vote yes.`;
const CAUGHT = ['It is on the front page there by Thursday, with the name of your man and the name of his hotel.', 'A waiter has kept the receipt. Lunch for nine members, paid for by your embassy. It is read out in the chamber, dish by dish.', 'One of the people you rang had the loudspeaker on. The room was full.'];
const UNSEEN = ['Nobody knows, or nobody says so. Several members have changed their minds, and four have changed their cars.', 'A foundation that nobody had heard of has paid for a hundred thousand leaflets. They are good leaflets.', 'An old schoolmate of your ambassador sits on the committee. They have been fishing together, and it did not rain.', 'Two newspapers there have found out on the same morning what they think. It is what you think.'];
const HEARD = ['Your words are read out there on the evening news, twice. People like to be asked what a neighbour thinks.', 'You say it in their language, with one mistake. The mistake is on every coffee cup there by Friday.', 'Their biggest newspaper prints your letter on page one. Somebody has underlined the friendly part.'];
const HATED = ['Your words are read out there on the evening news. Some people had not made up their minds until then. They have now, and not as you hoped.', 'The other side prints your sentence on its posters, with your picture. It is not the good picture.', 'A member reads your words aloud in the chamber, and sits down. Nothing more needed to be said against them.'];
const UNREAD = ['Your words are printed there on page six, next to the chess problem.', 'Their minister thanks you for your interest. It is a very short letter.', 'It is the day of a football match. Nobody has heard you.'];
/** What a word from you does there: a lot among friends, and the opposite among people who cannot stand you. */
export const wordOf = (s: GameState, c: Country) => { const r = getRelation(s, c.id, s.player); return r > 40 ? 0.1 : r > 5 ? 0.05 : r > -20 ? 0 : -0.07; };
/** Money and telephone calls that nobody is supposed to know about. `dir` 1 helps the vote, -1 works against it. */
export function meddle(s: GameState, c: Country, dir: 1 | -1): string {
  const v = c.law?.v, P = s.countries[s.player];
  if (!v) return 'They had voted before anybody could ring anybody.';
  v.did = dir;
  if (P.politics) spendPC(P, MEDDLE_PC);
  if (nextRand(s) < MEDDLE_CAUGHT) {
    v.push -= dir * MEDDLE_PUSH / 2;
    addRelation(s, s.player, c.id, -12);
    addGrudge(s, c.id, s.player, `meddled in its vote on ${lawTitle(v.id, v.on)}`, 8);
    P.reputation = clamp(P.reputation - 2, 0, 100);
    logEvent(s, `🗳 ${upperFirst(inText(s, c.id))} finds out that you have meddled in its vote on ${lawTitle(v.id, v.on)}.`, 'danger', [c.id, s.player], true, { story: `law:${c.id}` });
    return `${pickOf(s, CAUGHT)} ${nowIs(v)}`;
  }
  v.push += dir * MEDDLE_PUSH;
  return `${pickOf(s, UNSEEN)} ${nowIs(v)}`;
}
export function speakOut(s: GameState, c: Country, dir: 1 | -1): string {
  const v = c.law?.v;
  if (!v) return 'They had voted before you had found the right words.';
  const k = wordOf(s, c);
  v.did = dir; v.push += dir * k;
  addRelation(s, s.player, c.id, k > 0 ? 2 : -4);
  return `${pickOf(s, k > 0 ? HEARD : k < 0 ? HATED : UNREAD)}${k ? ` ${nowIs(v)}` : ''}`;
}
/** Why you cannot ask this country for a vote on a law, or undefined. */
export function askNo(s: GameState, c: Country, id: string): string | undefined {
  const L = c.law, law = lawById(id)!, on = !L?.l.includes(id);
  if (!L) return 'It has no laws of its own';
  if (L.v) return 'It is already preparing a vote';
  if (areAtWar(s, c.id, s.player)) return 'You are at war with it';
  if (getRelation(s, c.id, s.player) < ASK_REL && patronCached(s, c.id) !== s.player) return `It does not listen to you (relations ${ASK_REL} needed)`;
  const wait = (s.stats[`asked:${c.id}`] ?? -99) + 40 - s.tick;
  if (wait > 0) return `You asked it for something lately (${wait} weeks)`;
  if (on && (law.req?.(c) || id === 'crown')) return 'It cannot have this law';
  const ex = on && LAWS.find((x) => L.l.includes(x.id) && (x.excl === id || law.excl === x.id));
  if (ex) return `It has ${lawTitle(ex.id, false).replace(/^(its|the) /, 'a ').replace('a state', 'state')}`;
  if (s.countries[s.player].politics && pcOf(s.countries[s.player]) < ASK_PC) return `Needs ${ASK_PC} political capital`;
  return undefined;
}
export const askOdds = (s: GameState, geo: Geo, c: Country, id: string) => {
  const w = wishes(s, geo, c).find((x) => x.id === id), r = getRelation(s, c.id, s.player);
  return clamp((free(c) ? 0.3 : 0.4) + 0.05 * (w?.v ?? -1) + r / 400 + (patronCached(s, c.id) === s.player ? 0.2 : 0), 0.05, 0.85);
};
export function actAsk(s: GameState, geo: Geo, cid: CountryId, id: string): ActionResult {
  const c = s.countries[cid], no = askNo(s, c, id);
  if (no) return { ok: false, message: no };
  const p = askOdds(s, geo, c, id), on = !c.law!.l.includes(id);
  if (s.countries[s.player].politics) spendPC(s.countries[s.player], ASK_PC);
  s.stats[`asked:${cid}`] = s.tick;
  c.law!.v = { id, on, go: s.tick + 6, p: Math.round(p * 100) / 100, push: 0, why: 'You have asked for it.', told: true, did: 1 };
  return { ok: true, message: `${upperFirst(inText(s, cid))} will vote on ${on ? '' : 'scrapping '}${lawTitle(id, on)} in six weeks. ${Math.round(p * 100)} in 100 that it goes through.` };
}
/** The vote, on your desk (from the country's own page). */
export function openVote(s: GameState, c: Country): number | null {
  const v = c.law?.v, old = s.inbox.find((x) => x.id === 'their_vote' && x.data.n === c.id);
  if (old || !v) return old?.uid ?? null;
  const it = pushInbox(s, 'their_vote', { n: c.id, l: ORDER.indexOf(v.id), u: v.on ? 1 : 0 }, Math.max(1, v.go - s.tick - 1));
  if (it) v.told = true;
  return it?.uid ?? null;
}

// ------------------------------------------------------------------ every week
export function stepHomeLaws(s: GameState, geo: Geo) {
  ensureHomeLaws(s);
  mark(s.countries[s.player]);
  let near: Set<CountryId> | undefined;
  for (const c of s.countries) {
    const L = c.law;
    if (!L || !c.alive || c.isPlayer) continue;
    if (L.v && s.tick >= L.v.go) { near ??= circleOf(s, geo); count(s, geo, c, near.has(c.id) || !!L.v?.told); continue; }
    if (c.gov !== L.g) { near ??= circleOf(s, geo); upheaval(s, geo, c, near.has(c.id)); continue; }
    if (L.v || (s.tick + c.id * 5) % 26 !== 3) continue;
    near ??= circleOf(s, geo);
    // a new leader starts with a list; otherwise a parliament gets round to it every couple of years
    const fresh = c.leader && s.tick - c.leader.since < 40 && c.leader.since > 0 ? 2 : 1, mine = near.has(c.id);
    if (nextRand(s) > (mine ? 0.3 : 0.17) * fresh || s.tick < 8) continue;
    const list = wishes(s, geo, c);
    if (!list.length) continue;
    const w = list[Math.floor(nextRand(s) ** 2 * Math.min(3, list.length))];
    announce(s, c, w, mine ? 7 + Math.floor(nextRand(s) * 5) : 1);
    if (mine) voteCard(s, geo, c);
  }
}
/** A vote you would feel is put before you, now and then; the others are only in the news and on the country's page. */
function voteCard(s: GameState, geo: Geo, c: Country) {
  const v = c.law!.v!;
  if (s.settings.randomEvents === false || s.tick < (s.stats.lawCard ?? 0) || s.inbox.length >= 3 || areAtWar(s, c.id, s.player) || isAtWar(s, s.player)) return;
  if (chanceOf(v) < 0.25 || chanceOf(v) > 0.86) return; // (nothing to decide)
  if (s.stats[`voted:${v.id}:${v.on ? 1 : 0}`] !== undefined && s.tick - s.stats[`voted:${v.id}:${v.on ? 1 : 0}`] < 416) return; // (the same words not twice in eight years)
  if (!neighborsOf(s, geo, s.player).includes(c.id) && nextRand(s) < 0.5) return;
  if (openVote(s, c) === null) return;
  s.stats[`voted:${v.id}:${v.on ? 1 : 0}`] = s.tick;
  // once a year at first, later every second year: by then you know what such a card asks of you
  const n = (s.stats.lawCards = (s.stats.lawCards ?? 0) + 1);
  s.stats.lawCard = s.tick + (n < 4 ? 48 : 96);
  if (s.dir) s.dir.next = Math.max(s.dir.next, s.tick + 5);
}
/** A new kind of state does not keep the old one's laws. */
function upheaval(s: GameState, geo: Geo, c: Country, near: boolean) {
  const L = c.law!, before = waysOf(c), was = L.g, nowFree = free(c), wasFree = was === 'D' || was === 'F';
  L.g = c.gov;
  delete L.v;
  for (const id of [...L.l]) if (lawById(id)!.req?.(c)) setHome(s, c, id, false, 'The old order is gone.');
  if (nowFree === wasFree) { become(s, geo, c, before, near); return; }
  for (const id of nowFree ? ['press_law', 'police', 'presidential', 'war_powers'] : ['term_limits', 'anti_graft', 'federal', 'autonomy']) setHome(s, c, id, false, 'The old order is gone.');
  for (const id of nowFree ? ['term_limits', 'anti_graft'] : ['police', 'press_law', 'presidential']) setHome(s, c, id, true, 'The new order writes its own laws.');
  become(s, geo, c, before, near);
}
export { wayById };
