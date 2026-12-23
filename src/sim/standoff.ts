/**
 * Stand-offs: a quarrel between two countries that builds in steps the whole world can watch.
 *
 *   1 incident      something happens: shots at a border, a ship seized, spies arrested, an old claim raised
 *   2 demand        the offended side asks for one thing (`ask`); the other gives in if its own sum says so
 *   3 the last weeks  both call up men, friends take sides, somebody tries to talk to both
 *   then            the sum decides (reckon.ts): war, half of it, closed markets, or the one who threatened goes home
 *
 * Every ending leaves something behind: a grudge, a thaw, a humiliation. The player can be a party (the demand arrives
 * as a decision), a broker, or somebody's friend.
 */
import type { Geo } from './geo';
import { hash01, nextRand } from './rng';
import { clamp } from './util';
import { inText, logEvent, upperFirst } from './log';
import { isMajor, isBigNews } from './drama';
import { strength } from './military';
import { addGrudge, grudgeScore } from './leaders';
import { agendaOf, opinionOf } from './minds';
import { planWarPull } from './plans';
import { assessAttack } from './ai';
import { HALFWAY, lately, aimOf, aimSides, askFor, askText, canReach, marchSums, PRICE, sideWith, wantsAll, wayOut, yieldSums, type Ask, type Weighed } from './reckon';
import { NEED } from './plots';
import { doFx } from './sitkit';
import { geoRefGet } from './geoRef';
import { carried } from './alliedwar';
import { addArms } from './agency';
import { recruit } from './actions';
import { imposeSanction, neighborsOf } from './diplomacy';
import { declareWar, isCoastalCountry, makePeace, transferProvince } from './war';
import { addRelation, alliesOf, areAtWar, getRelation, hasAlliance, guarantorsOf, isAtWar, sanctionLevel, setSanction, warBetween } from './relations';
import { pushInbox } from './events';
import { placeName } from './places';
import { afterStandoff, claimNow, feudBetween, feudsOf } from './feuds';
import type { Country, CountryId, GameState } from './types';

export type StandoffKind = 'border' | 'claim' | 'ship' | 'arms' | 'sanctions' | 'spies' | 'words' | 'feud';
/** cold: no war and no deal; the one who threatened closes its markets */
export type StandoffEnd = 'war' | 'deal' | 'gave_way' | 'backed_down' | 'cold';
export interface Standoff {
  id: number; a: CountryId; b: CountryId; kind: StandoffKind;
  stage: 1 | 2 | 3; start: number;
  /** week of the next step */
  next: number;
  /** 0..1: how angry both sides are */
  heat: number;
  /** what it is about, as a phrase: "the shooting near Narva" */
  about: string;
  backA: CountryId[]; backB: CountryId[];
  /** the player must answer before it can go on */
  wait?: boolean;
  /** the player was asked to take a side */
  asked?: boolean;
  /** the one thing it is about */
  ask?: Ask;
  /** what was done about it, by whom, and what it counts in the sum */
  did?: Weighed[];
  /** who talks to both sides, and who has promised to fight for the threatened one as long as this lasts */
  broker?: CountryId; vow?: CountryId;
  /** a threat with days in it, not months */
  quick?: boolean;
  /** the week the card about your own danger comes back, if you did something and there is time left */
  again?: number;
}
export interface StandoffRec { tick: number; a: CountryId; b: CountryId; about: string; end: StandoffEnd }

const nm = (s: GameState, id: CountryId) => (s.countries[id] ? inText(s, id) : '?');
const Nm = (s: GameState, id: CountryId) => upperFirst(nm(s, id));
const own = (n: string) => (n.endsWith('s') ? `${n}'` : `${n}'s`);
const lead = (s: GameState, id: CountryId) => (s.countries[id].leader ? `${s.countries[id].leader!.name} of ${nm(s, id)}` : Nm(s, id));
/** a stable pick for the wording of one stand-off (no dice: words must not change the world) */
const say = (s: GameState, k: Standoff, salt: string, xs: string[]) => xs[Math.floor(hash01('so', salt, k.id, s.settings.seed) * xs.length)];
const wants = (s: GameState, k: Standoff) => askText(s, k);
export const standoffBetween = (s: GameState, x: CountryId, y: CountryId) => s.standoffs?.find((k) => (k.a === x && k.b === y) || (k.a === y && k.b === x));
export const standoffById = (s: GameState, id: number) => s.standoffs?.find((k) => k.id === id);
/** One demand at a time: after one, the player has more than a year without the next. */
export const leftAlone = (s: GameState) => s.tick - (s.stats.soMine ?? -999) < 65;
/** Weeks until a demand of `a` on `b` would be taken seriously again. */
export const tooSoon = (s: GameState, a: number, b: number) => Math.max(0, (s.stats[lastKey(a, b)] ?? -999) + 78 - s.tick);
const lastKey = (a: number, b: number) => `so:${Math.min(a, b)}-${Math.max(a, b)}`;

/** How close two countries are to a quarrel (0 calm … 1 and over: any spark will do). */
export function tension(s: GameState, geo: Geo, c: Country, t: CountryId): number {
  const T = s.countries[t], rel = getRelation(s, c.id, t);
  if (rel > 15 || hasAlliance(s, c.id, t) || areAtWar(s, c.id, t)) return 0;
  const claim = Math.max(claimNow(s, c.id, t), 0.6 * claimNow(s, t, c.id)), f = feudBetween(s, c.id, t);
  void geo;
  // a rivalry counts for its heat; bad relations without one are mostly talk
  return Math.max(0, -rel / 110) * (f ? 0.1 + 0.5 * f.heat : 0.6) + (f ? 0.75 * f.heat : 0) + 0.3 * claim + planWarPull(s, c, t) + Math.min(0.3, grudgeScore(s, c.id, t) / 150)
    + Math.max(0, -opinionOf(s, c.id, t).v) / 140 + 0.35 * c.ai.aggression * s.settings.aggression - 0.3 * c.ai.caution
    + (sanctionLevel(s, t, c.id) ? 0.15 : 0) + 0.25 * agendaOf(s, c).prestige + clamp((strength(c) / Math.max(1, strength(T)) - 1) * 0.05, -0.15, 0.1);
}

export function startStandoff(s: GameState, geo: Geo, a: CountryId, b: CountryId, o: { kind?: StandoffKind; about?: string; heat?: number; ask?: Ask['k']; quick?: boolean } = {}): Standoff | null {
  const A = s.countries[a], B = s.countries[b];
  if (!A?.alive || !B?.alive || a === b || areAtWar(s, a, b) || standoffBetween(s, a, b) || hasAlliance(s, a, b)) return null;
  const border = B.provinces.filter((p) => geo.adj[p].some((q) => s.owner[q] === a));
  const kinds: StandoffKind[] = [];
  if (border.length) kinds.push('border', 'border');
  if (claimNow(s, a, b) > 0.3) kinds.push('claim', 'claim');
  if (isCoastalCountry(s, geo, A) && isCoastalCountry(s, geo, B)) kinds.push('ship');
  if (sanctionLevel(s, b, a)) kinds.push('sanctions', 'sanctions');
  if (isMajor(s, a) || isMajor(s, b)) kinds.push('spies', 'arms');
  if (!kinds.length) kinds.push('words');
  // most crises between rivals are about what they are rivals over
  const f = feudBetween(s, a, b), own1 = !o.kind && !o.about && f && f.cause !== 'old' && nextRand(s) < 0.7;
  const kind = own1 ? 'feud' : o.kind ?? (o.about ? 'words' : kinds[Math.floor(nextRand(s) * kinds.length)]);
  const p = border.length ? border[Math.floor(nextRand(s) * border.length)] : B.capital;
  const where = placeName(p), n = 2 + Math.floor(nextRand(s) * 9);
  const An = nm(s, a), Bn = nm(s, b), AN = upperFirst(An), BN = upperFirst(Bn);
  const T: Record<StandoffKind, [string, string]> = {
    border: [`the shooting near ${where}`, `Shots at the border near ${where}: ${n} soldiers from ${An} are dead. ${AN} and ${Bn} blame each other.`],
    claim: [`the claim to ${where}`, `${upperFirst(lead(s, a))} tells a crowd that ${where} was never ${own(Bn)} to keep.`],
    ship: ['the seized ship', `${BN} boards and seizes a ship from ${An} with ${n * 3} sailors on it.`],
    arms: [`${own(Bn)} new missiles`, `${AN} publishes satellite pictures of new missiles in ${Bn} and calls them a direct threat.`],
    sanctions: ['the sanctions', `${AN} calls ${own(Bn)} sanctions an act of hostility and gives it weeks to end them.`],
    spies: ['the arrested agents', `${BN} arrests ${n} people from ${An} as spies and shows them on television.`],
    feud: [f?.about ?? 'old wounds', `${upperFirst(lead(s, a))} says the time for talking about ${f?.about ?? 'old wounds'} is over, and gives ${Bn} one last chance.`],
    words: ['the insult', `${upperFirst(lead(s, a))} recalls the ambassador to ${Bn} after a public insult.`],
  };
  const id = (s.stats.soSeq = (s.stats.soSeq ?? 0) + 1);
  const k: Standoff = { id, a, b, kind, stage: 1, start: s.tick, next: s.tick + 3 + Math.floor(nextRand(s) * 4), heat: clamp(o.heat ?? 0.3 + nextRand(s) * 0.25, 0, 1), about: o.about ?? T[kind][0], backA: [], backB: [] };
  // (a claim is about the place it names)
  k.ask = o.ask === 'tribute' || o.ask === 'words' ? { k: o.ask } : askFor(s, geo, o.ask === 'land' ? { ...k, kind: 'claim' } : k);
  if (k.ask.k === 'land' && !o.about && (kind === 'claim' || o.ask === 'land')) { k.kind = 'claim'; k.about = `the claim to ${placeName(k.ask.p!)}`; }
  if (o.quick) { k.quick = true; k.next = s.tick + 2; }
  (s.standoffs ??= []).push(k);
  s.stats[lastKey(a, b)] = s.tick;
  if (b === s.player) s.stats.soMine = s.tick;
  addRelation(s, a, b, -8);
  const near = a === s.player || b === s.player, words = kind === 'claim' && k.ask.k === 'land' ? `${upperFirst(lead(s, a))} tells a crowd that ${placeName(k.ask.p!)} was never ${own(Bn)} to keep.` : o.ask === 'tribute' ? `${AN} says that it has protected ${Bn} for years, and that nobody has ever thanked it.` : T[kind][1];
  logEvent(s, o.about ? `${upperFirst(lead(s, a))} picks a fight with ${nm(s, b)} over ${o.about}.` : words, 'danger', [a, b], near || isBigNews(s, a, b) || isMajor(s, a) || isMajor(s, b), { ...(near ? { big: true } : {}), prov: k.ask.p ?? p, story: `so:${k.id}` });
  return k;
}

function close(s: GameState, k: Standoff, end: StandoffEnd) {
  // a promise made for these weeks ends with them, unless it has to be kept now
  if (k.vow !== undefined && end !== 'war') s.guarantees = s.guarantees.filter((g) => g !== `${k.vow}>${k.b}`);
  s.standoffs = (s.standoffs ?? []).filter((x) => x !== k);
  (s.standoffHist ??= []).push({ tick: s.tick, a: k.a, b: k.b, about: k.about, end });
  if (s.standoffHist.length > 40) s.standoffHist.shift();
  afterStandoff(s, k.a, k.b, k.about, end);
  s.stats[`so_${end}`] = (s.stats[`so_${end}`] ?? 0) + 1;
  s.inbox = s.inbox.filter((x) => !x.id.startsWith('standoff_') || x.data.k !== k.id);
}
const newsy = (s: GameState, k: Standoff) => k.a === s.player || k.b === s.player || isMajor(s, k.a) || isMajor(s, k.b);

const GIVEN: Record<Ask['k'], (s: GameState, k: Standoff) => string> = {
  land: (s, k) => `${placeName(k.ask!.p!)} changes hands without a shot, and people there wake up in another country.`,
  money: () => 'It pays, and faces anger at home.', tribute: () => 'It pays, and is told that this was a contribution to its safety.', words: () => 'It apologises on television, in one long sentence.',
  arms: () => 'The missiles go back on their trucks, in daylight, so that everybody can count them.', sanctions: () => 'Its sanctions end.', people: () => 'It lets them go, on a grey morning, over a bridge.', feud: () => 'It lets the other have its way.',
};
/** What was asked for is given: all of it, or half. */
function deliver(s: GameState, k: Standoff, half: boolean) {
  const L = s.countries[k.b], W = s.countries[k.a], geo = geoRefGet(), ask = k.ask ?? { k: 'words' as const }, fx = PRICE[ask.k][half ? 'half' : 'full'];
  if (fx.cost) W.eco.cash += (fx.cost / 100) * L.eco.gdp;
  doFx(s, L, { n: k.a }, fx);
  if (ask.k === 'land' && ask.p !== undefined && geo && !half && s.owner[ask.p] === k.b && L.provinces.length > 1) transferProvince(s, geo, ask.p, k.a, true);
  if (ask.k === 'sanctions') setSanction(s, k.b, k.a, half ? (Math.max(0, sanctionLevel(s, k.b, k.a) - 1) as 0 | 1 | 2) : 0);
  const f = feudBetween(s, k.a, k.b);
  if (f && (ask.k === 'feud' || (ask.k === 'land' && !half))) f.heat = clamp(f.heat - (half ? 0.12 : 0.3), 0, 1);
}
/** One side swallows it: `b` gives what was asked, or `a` goes home with nothing. */
export function giveWay(s: GameState, k: Standoff, who: CountryId) {
  const L = s.countries[who], w = who === k.a ? k.b : k.a, W = s.countries[w], gave = who === k.b;
  if (!gave) { L.eco.stability = clamp(L.eco.stability - 4, 0, 100); L.reputation = clamp(L.reputation - 3, 0, 100); }
  if (L.mood) L.mood.shame = clamp(L.mood.shame + 0.25, 0, 1);
  W.eco.stability = clamp(W.eco.stability + 2, 0, 100);
  addGrudge(s, who, w, `humiliated it over ${k.about}`, 14);
  addRelation(s, k.a, k.b, -4);
  addArms(s, who, 0.12); // never again
  close(s, k, gave ? 'gave_way' : 'backed_down');
  if (gave) deliver(s, k, false);
  logEvent(s, gave ? `${Nm(s, who)} gives way to ${nm(s, w)} over ${k.about}. ${GIVEN[k.ask?.k ?? 'words'](s, k)}` : `${Nm(s, who)} backs down over ${k.about}. ${Nm(s, w)} calls it a victory.`, 'diplo', [who, w], newsy(s, k), { story: `so:${k.id}` });
}
/** Half of what was asked for, and both armies go home. */
export function settle(s: GameState, k: Standoff, broker: CountryId) {
  addRelation(s, k.a, k.b, 14);
  if (broker >= 0) { addRelation(s, broker, k.a, 8); addRelation(s, broker, k.b, 8); s.countries[broker].reputation = clamp(s.countries[broker].reputation + 3, 0, 100); }
  addArms(s, k.a, -0.05); addArms(s, k.b, -0.05);
  close(s, k, 'deal');
  deliver(s, k, true);
  logEvent(s, broker >= 0 ? `${Nm(s, broker)} brokers a deal between ${nm(s, k.a)} and ${nm(s, k.b)} over ${k.about}. ${Nm(s, k.a)} takes half of what it asked for, and both armies stand down.` : `${Nm(s, k.a)} and ${nm(s, k.b)} settle ${k.about} at the last minute, for half of what was asked. Both armies stand down.`, 'peace', [k.a, k.b, ...(broker >= 0 ? [broker] : [])], newsy(s, k) || broker === s.player, { story: `so:${k.id}` });
}
/** Not sure enough to attack, and nobody gives it anything: it shuts the door instead. */
export function goCold(s: GameState, k: Standoff) {
  close(s, k, 'cold');
  if (!sanctionLevel(s, k.a, k.b)) imposeSanction(s, k.a, k.b, 1);
  addRelation(s, k.a, k.b, -4);
  logEvent(s, `${Nm(s, k.a)} does not attack ${nm(s, k.b)} over ${k.about}. It does not forgive it either: it closes its markets, and the soldiers go home.`, 'diplo', [k.a, k.b], newsy(s, k), { story: `so:${k.id}` });
}
export function goToWar(s: GameState, geo: Geo, k: Standoff, why?: string) {
  close(s, k, 'war');
  s.stats[`cb:${k.a}>${k.b}`] ??= 1; // everybody saw it coming: a war with a stated cause
  const r = declareWar(s, geo, k.a, k.b, why ?? `the stand-off over ${k.about}`), w = warBetween(s, k.a, k.b), m = aimOf(s, k);
  if (!r.ok || !w || k.a === s.player) return r;
  // it comes for what it asked for, and says so
  const at = k.ask?.p;
  if (at !== undefined && s.owner[at] === k.b) (w.offs ??= []).push({ by: k.a, prov: at, set: s.tick - 10, go: s.tick, blow: 0, won: 0, seen: true });
  if (m && k.b !== s.player) w.aim = { by: k.a, of: k.b, n: m };
  else if (m && !s.plots?.aim) (s.plots ??= { next: s.tick, seq: 0, hist: [] }).aim = { w: w.id, by: k.a, n: m };
  return r;
}
/** Whoever has what it came for stops, and the other side signs, unless its friends are still fighting for it. */
function stepAims(s: GameState, geo: Geo) {
  // whoever attacks the player for any other reason (a border clash, a threat it had to keep) comes for a slice too, not for everything
  const mine = s.wars.find((w) => w.defenders[0] === s.player && w.attackers[0] !== s.player && s.tick - w.start <= 1 && !w.aim);
  if (mine && !s.plots?.aim && !wantsAll(mine.attackers[0], s.player)) (s.plots ??= { next: s.tick, seq: 0, hist: [] }).aim = { w: mine.id, by: mine.attackers[0], n: aimOf(s, { a: mine.attackers[0], b: s.player }) };
  for (const w of [...s.wars]) {
    const a = w.aim;
    if (!a) continue;
    if (!aimSides(s, w)) { delete w.aim; continue; }
    const B = s.countries[a.of], lost = (w.startProvs[a.of] ?? B.provinces.length) - B.provinces.length;
    if (lost < a.n) { delete a.got; continue; }
    if (a.got === undefined) {
      a.got = s.tick;
      logEvent(s, `${Nm(s, a.by)} has what it came for in ${nm(s, a.of)}. Its army digs in, and goes no further.`, 'war', [a.by, a.of], a.of === s.player || isMajor(s, a.by) || isMajor(s, a.of), { story: `war:${w.id}` });
    } else if (s.tick - a.got >= 3 && !carried(s, w, a.of)) makePeace(s, geo, a.by, a.of, { kind: 'status_quo' });
  }
}
export function refuse(s: GameState, k: Standoff) {
  k.stage = 2; k.wait = false;
  k.heat = clamp(k.heat + 0.15, 0, 1);
  k.next = s.tick + (k.quick ? 1 : 4 + Math.floor(nextRand(s) * 5));
  addRelation(s, k.a, k.b, -8);
  logEvent(s, `${Nm(s, k.a)} demands ${wants(s, k)}. ${Nm(s, k.b)} ${say(s, k, 'no', ['refuses', 'says no', 'calls it blackmail and refuses', 'does not even answer', 'refuses and recalls its ambassador'])}.`, 'danger', [k.b, k.a], newsy(s, k), { story: `so:${k.id}` });
}

/** Friends and great powers say where they stand. */
function takeSides(s: GameState, k: Standoff) {
  for (const x of s.countries) {
    if (!x.alive || x.id === k.a || x.id === k.b || x.id === s.player) continue;
    if (!isMajor(s, x.id) && !hasAlliance(s, x.id, k.a) && !hasAlliance(s, x.id, k.b)) continue;
    const ra = getRelation(s, x.id, k.a) + (hasAlliance(s, x.id, k.a) ? 20 : 0), rb = getRelation(s, x.id, k.b) + (hasAlliance(s, x.id, k.b) ? 20 : 0);
    if (ra - rb > 40 && ra > 35) { k.backA.push(x.id); addRelation(s, x.id, k.b, -4); addRelation(s, x.id, k.a, 3); }
    else if (rb - ra > 40 && rb > 35) { k.backB.push(x.id); addRelation(s, x.id, k.a, -4); addRelation(s, x.id, k.b, 3); }
  }
  const by = (xs: number[]) => [...xs].sort((p, q) => strength(s.countries[q]) - strength(s.countries[p])).slice(0, 2).map((x) => nm(s, x)).join(' and ');
  if ((k.backA.length || k.backB.length) && newsy(s, k)) logEvent(s, `The world takes sides over ${k.about}: ${k.backA.length ? `${by(k.backA)} back${k.backA.length > 1 ? '' : 's'} ${nm(s, k.a)}` : `nobody backs ${nm(s, k.a)}`}, ${k.backB.length ? `${by(k.backB)} ${k.backB.length > 1 ? 'stand' : 'stands'} with ${nm(s, k.b)}` : `nobody stands with ${nm(s, k.b)}`}.`, 'diplo', [k.a, k.b, ...k.backA.slice(0, 2), ...k.backB.slice(0, 2)], true, { story: `so:${k.id}` });
}
function mobilise(s: GameState, id: CountryId) {
  const c = s.countries[id];
  addArms(s, id, 0.1);
  if (id !== s.player) recruit(s, id, c.mil.troops * 0.03);
  c.mil.readiness = clamp(c.mil.readiness + 0.08, 0, 1);
}
/** A country both sides can talk to. */
function brokerFor(s: GameState, k: Standoff): CountryId {
  let best = -1, bv = 0.5;
  for (const x of s.countries) {
    if (!x.alive || x.id === k.a || x.id === k.b || x.id === s.player || isAtWar(s, x.id)) continue;
    const m = Math.min(getRelation(s, x.id, k.a), getRelation(s, x.id, k.b));
    if (m < 0) continue;
    const v = m / 60 + x.reputation / 150 + (isMajor(s, x.id) ? 0.4 : 0) + (x.region === s.countries[k.a].region || x.region === s.countries[k.b].region ? 0.2 : 0);
    if (v > bv) { bv = v; best = x.id; }
  }
  return best;
}

/** Somebody big promises to fight for the threatened side, for as long as this lasts; somebody sends it weapons; somebody talks to both. */
function helpers(s: GameState, k: Standoff) {
  const A = s.countries[k.a], near = newsy(s, k), roll = (salt: string, x: number) => hash01(salt, s.settings.seed, k.id, x);
  const big = k.backB.filter((x) => x !== s.player && isMajor(s, x) && !isAtWar(s, x) && getRelation(s, x, k.b) >= 42).sort((p, q) => strength(s.countries[q]) - strength(s.countries[p]));
  const vow = roll('vow', 0) > 0.3 ? undefined : big.find((x) => !hasAlliance(s, x, k.b) && !guarantorsOf(s, k.b).includes(x) && !hasAlliance(s, x, k.a) && strength(s.countries[x]) > 0.5 * strength(A));
  if (vow !== undefined) { k.vow = vow; s.guarantees.push(`${vow}>${k.b}`); logEvent(s, `${Nm(s, vow)} promises to fight for ${nm(s, k.b)} if ${nm(s, k.a)} attacks.`, 'diplo', [vow, k.b, k.a], near, { story: `so:${k.id}` }); }
  const arm = roll('arm', 0) > 0.4 ? undefined : big.find((x) => x !== vow);
  if (arm !== undefined) { (k.did ??= []).push({ d: 'armed', by: arm, v: -5 }); s.countries[k.b].mil.equipArmy *= 1.02; }
  const br = brokerFor(s, k);
  if (br >= 0 && roll('talk', 0) < 0.45) { k.broker = br; (k.did ??= []).push({ d: 'broker', by: br, v: -Math.round(0.7 * sideWith(s, k, br).talk) }); }
}
/** The day has come. No dice: the two sums decide (reckon.ts). */
function decide(s: GameState, geo: Geo, k: Standoff) {
  const way = wayOut(s, k, marchSums(s, geo, k).total), you = k.b === s.player, y = you ? 0 : yieldSums(s, geo, k).total;
  if (way === 'war') { if (y >= NEED) giveWay(s, k, k.b); else goToWar(s, geo, k); }
  else if (way === 'half') { if (y >= HALFWAY) settle(s, k, k.broker ?? -1); else goCold(s, k); }
  else giveWay(s, k, k.a);
}
/** Your own danger, on your desk, as long as there is time to do something about it. */
export function openDays(s: GameState, k: Standoff): number | null {
  const old = s.inbox.find((x) => x.id === 'standoff_days' && x.data.k === k.id);
  if (old) return old.uid;
  if (k.b !== s.player || k.stage !== 3 || k.next <= s.tick) return null;
  return pushInbox(s, 'standoff_days', { k: k.id, from: k.a, n: k.a }, Math.max(1, k.next - s.tick))?.uid ?? null;
}
/** A quarrel between others, on your desk, when you want to have a say in it. */
export function openSide(s: GameState, k: Standoff): number | null {
  const old = s.inbox.find((x) => x.id === 'standoff_side' && x.data.k === k.id);
  if (old) return old.uid;
  if (k.a === s.player || k.b === s.player || k.asked || k.stage < 2) return null;
  k.asked = true;
  return pushInbox(s, 'standoff_side', { k: k.id, a: k.a, b: k.b }, Math.max(1, k.next - s.tick) + (k.stage === 2 ? 4 : 0))?.uid ?? null;
}

export { canReach, wantsAll };
export function stepStandoffs(s: GameState, geo: Geo) {
  stepAims(s, geo);
  for (const k of [...(s.standoffs ?? [])]) {
    if (!s.countries[k.a]?.alive || !s.countries[k.b]?.alive || areAtWar(s, k.a, k.b) || hasAlliance(s, k.a, k.b)) { if (k.vow !== undefined) s.guarantees = s.guarantees.filter((g) => g !== `${k.vow}>${k.b}`); s.standoffs = s.standoffs!.filter((x) => x !== k); s.inbox = s.inbox.filter((x) => !x.id.startsWith('standoff_') || x.data.k !== k.id); continue; }
    k.ask ??= askFor(s, geo, k); // (a save from before the demands had a price)
    if (k.wait) { if (s.tick - k.next > 14) refuse(s, k); continue; }
    if (k.again !== undefined && s.tick >= k.again) { delete k.again; if (k.next - s.tick >= 2) openDays(s, k); }
    if (s.tick < k.next) continue;
    const A = s.countries[k.a], B = s.countries[k.b];
    if (k.stage === 1) {
      if (k.b === s.player) {
        logEvent(s, `${Nm(s, k.a)} demands ${wants(s, k)}. The answer is yours.`, 'danger', [k.a, k.b], true, { story: `so:${k.id}` });
        if (pushInbox(s, 'standoff_demand', { k: k.id, from: k.a, n: k.a }, k.quick ? 4 : 8)) { k.wait = true; k.next = s.tick; } else refuse(s, k); continue; }
      if (yieldSums(s, geo, k).total >= NEED) giveWay(s, k, k.b); else refuse(s, k);
    } else if (k.stage === 2) {
      k.stage = 3; k.next = s.tick + (k.quick ? 4 : 6 + Math.floor(nextRand(s) * 4));
      takeSides(s, k);
      helpers(s, k);
      mobilise(s, k.a); mobilise(s, k.b);
      logEvent(s, `${Nm(s, k.a)} and ${nm(s, k.b)} call up reserves and move troops. ${upperFirst(lead(s, k.a))}: "${say(s, k, 'quote', ['We do not want a war. We are ready for one.', 'They have had every chance to end this.', 'Our soldiers are where they need to be.', 'I will not explain to our children why we did nothing.', 'The next word is theirs. The last one will be ours.', 'Nobody here has forgotten what they did.'])}"`, 'war', [k.a, k.b], newsy(s, k), { ...(k.a === s.player || k.b === s.player ? { big: true } : {}), prov: B.capital, story: `so:${k.id}` });
      if (k.b === s.player) openDays(s, k);
      const P = s.player, mine = hasAlliance(s, P, k.a) || hasAlliance(s, P, k.b) || isMajor(s, P) || s.stats[`nb:${P}:${k.a}`] === 1 || s.stats[`nb:${P}:${k.b}`] === 1;
      if (P !== k.a && P !== k.b && mine && !k.asked && s.settings.randomEvents !== false && s.countries[P].alive && s.tick - (s.stats.soAsk ?? -999) > 40 && marchSums(s, geo, k).total >= 25 && openSide(s, k) !== null) s.stats.soAsk = s.tick; // (nobody asks you about a bluff)
    } else if (k.a === s.player) {
      if (yieldSums(s, geo, k).total >= NEED) giveWay(s, k, k.b); // it has thought about it once more
      else if (k.asked || !pushInbox(s, 'standoff_brink', { k: k.id, b: k.b }, 8)) giveWay(s, k, k.a);
      else { k.asked = true; k.next = s.tick + 9; }
    } else decide(s, geo, k);
  }
  if (s.tick % 4 !== 1 || s.tick < 10) return;
  // a hot rivalry with the player comes to a head sooner or later, whatever the rest of the world is doing
  const P = s.countries[s.player], you = P.alive && s.settings.randomEvents !== false && !isAtWar(s, P.id) && s.tick - (s.stats.soMine ?? -999) > 78
    ? feudsOf(s, P.id).find((f) => { const x = f.a === P.id ? f.b : f.a, X = s.countries[x]; return f.heat > 0.4 && !isAtWar(s, x) && X.eco.stability > 25 && s.tick - (s.stats[lastKey(x, P.id)] ?? -999) > 104; }) : undefined;
  if (you && nextRand(s) < (0.02 + 0.12 * you.heat) * s.settings.aggression * (s.settings.difficulty === 'easy' ? 0.5 : s.settings.difficulty === 'hard' ? 1.3 : 1)) {
    const X = s.countries[you.a === P.id ? you.b : you.a];
    // nobody picks a fight it is sure to lose, unless a hothead rules it
    if (assessAttack(s, geo, X, P).ratio < 0.6 - 0.3 * X.ai.aggression) return;
    if (startStandoff(s, geo, you.a === P.id ? you.b : you.a, P.id, { heat: clamp(you.heat, 0.3, 0.8) })) s.stats.soMine = s.tick;
    return;
  }
  // a new quarrel: mostly between countries that have been drifting towards one
  const live = (s.standoffs ?? []).length;
  if (live >= 3 || nextRand(s) > (live ? 0.2 : 0.4)) return;
  const pool: { a: number; b: number; w: number; v: number }[] = [];
  for (const c of s.countries) {
    if (!c.alive || c.isPlayer || isAtWar(s, c.id) || c.eco.stability < 25) continue;
    const ts = new Set<number>(neighborsOf(s, geo, c.id));
    if (c.goal && c.goal.target >= 0) ts.add(c.goal.target);
    if (isMajor(s, c.id)) { for (const x of s.countries) if (x.alive && x.id !== c.id && isMajor(s, x.id) && getRelation(s, c.id, x.id) < -20) ts.add(x.id); if (getRelation(s, c.id, s.player) < -30) ts.add(s.player); }
    for (const t of ts) {
      if (t === c.id || !s.countries[t]?.alive || s.tick - (s.stats[lastKey(c.id, t)] ?? -999) < 130 || standoffBetween(s, c.id, t)) continue;
      const v = tension(s, geo, c, t);
      if (t === s.player && (s.settings.randomEvents === false || leftAlone(s))) continue; // a player who switched events off is left in peace
      if (v > 0.5) pool.push({ a: c.id, b: t, v, w: (v - 0.4) ** 2 * (canReach(s, geo, c.id, t) ? 2 : 0.5) * (isMajor(s, c.id) ? 2.5 : 1) * (isMajor(s, t) ? 1.5 : 1) * (t === s.player ? 2 : 1) * freshness(s, c.id, t) });
    }
  }
  if (!pool.length) return;
  // nobody threatens anybody for nothing: whoever would only make a fool of itself keeps quiet, except a hothead now and then
  const bluff = nextRand(s) < 0.05;
  for (let n = 0; n < 12 && pool.length; n++) {
    let r = nextRand(s) * pool.reduce((t, x) => t + x.w, 0), i = 0;
    for (; i < pool.length - 1; i++) { r -= pool[i].w; if (r <= 0) break; }
    const pick = pool.splice(i, 1)[0], heat = clamp(pick.v * 0.6, 0.25, 0.8);
    if ((!bluff || lately(s, pick.a, 'back')) && threatWorth(s, geo, pick.a, pick.b, heat) < 36) continue;
    startStandoff(s, geo, pick.a, pick.b, { heat });
    return;
  }
}
/** What a threat of `a` to `b` would be worth, before it is made. */
export const threatWorth = (s: GameState, geo: Geo, a: CountryId, b: CountryId, heat: number) =>
  marchSums(s, geo, { id: (s.stats.soSeq ?? 0) + 1, a, b, kind: 'words', stage: 1, start: s.tick, next: s.tick, heat, about: '', backA: [], backB: [] }).total;
/** Quarrels born in this game come before the old ones, and a pair that has been at it again and again gets old. */
function freshness(s: GameState, a: CountryId, b: CountryId): number {
  const f = feudBetween(s, a, b);
  return !f ? 0.8 : (f.born >= 0 ? 3 : 1) / (1 + 0.5 * Math.max(0, f.crises - 1));
}
/** Every alliance partner of either side, for the interface. */
export const partiesOf = (s: GameState, k: Standoff) => ({ a: alliesOf(s, k.a), b: alliesOf(s, k.b) });
