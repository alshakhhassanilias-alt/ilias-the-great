/**
 * Stand-offs: a quarrel between two countries that builds in steps the whole world can watch.
 *
 *   1 incident      something happens: shots at a border, a ship seized, spies arrested, an old claim raised
 *   2 demand        the offended side asks for something; the other gives way or refuses
 *   3 mobilisation  both call up men, friends take sides
 *   then            war, a deal somebody brokered, or one side blinks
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
import { addArms } from './agency';
import { recruit } from './actions';
import { neighborsOf } from './diplomacy';
import { canDeclareWar, declareWar, isCoastalCountry } from './war';
import { addRelation, alliesOf, areAtWar, getRelation, hasAlliance, isAtWar, orgsOf, sanctionLevel } from './relations';
import { pushInbox } from './events';
import { placeName } from './places';
import { afterStandoff, claimNow, demandOf, feudBetween, feudHeat, feudsOf } from './feuds';
import type { Country, CountryId, GameState } from './types';

export type StandoffKind = 'border' | 'claim' | 'ship' | 'arms' | 'sanctions' | 'spies' | 'words' | 'feud';
export type StandoffEnd = 'war' | 'deal' | 'gave_way' | 'backed_down';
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
}
export interface StandoffRec { tick: number; a: CountryId; b: CountryId; about: string; end: StandoffEnd }

const nm = (s: GameState, id: CountryId) => (s.countries[id] ? inText(s, id) : '?');
const Nm = (s: GameState, id: CountryId) => upperFirst(nm(s, id));
const own = (n: string) => (n.endsWith('s') ? `${n}'` : `${n}'s`);
const lead = (s: GameState, id: CountryId) => (s.countries[id].leader ? `${s.countries[id].leader!.name} of ${nm(s, id)}` : Nm(s, id));
/** a stable pick for the wording of one stand-off (no dice: words must not change the world) */
const say = (s: GameState, k: Standoff, salt: string, xs: string[]) => xs[Math.floor(hash01('so', salt, k.id, s.settings.seed) * xs.length)];
/** What the offended side asks for. */
function wants(s: GameState, k: Standoff): string {
  const B = nm(s, k.b), place = k.about.replace(/^the (claim to|shooting near) /, '');
  const f = k.kind === 'feud' ? feudBetween(s, k.a, k.b) : undefined;
  if (f) return demandOf(s, f, k.a);
  if (k.kind === 'border' && /^the shooting/.test(k.about)) return `that ${B} hand over the officers who gave the order to fire`;
  if (k.kind === 'claim' && /^the claim/.test(k.about)) return `a vote in ${place} on which country it belongs to`;
  if (k.kind === 'ship' && /seized/.test(k.about)) return 'the ship and its crew back, and damages';
  if (k.kind === 'arms' && /missiles/.test(k.about)) return `that ${B} take the missiles away`;
  if (k.kind === 'sanctions' && k.about === 'the sanctions') return `that ${B} lift its sanctions`;
  if (k.kind === 'spies' && /agents/.test(k.about)) return `that ${B} let its people go`;
  return `a public apology from ${B} over ${k.about}`;
}
export const standoffBetween = (s: GameState, x: CountryId, y: CountryId) => s.standoffs?.find((k) => (k.a === x && k.b === y) || (k.a === y && k.b === x));
export const standoffById = (s: GameState, id: number) => s.standoffs?.find((k) => k.id === id);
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

export function startStandoff(s: GameState, geo: Geo, a: CountryId, b: CountryId, o: { kind?: StandoffKind; about?: string; heat?: number } = {}): Standoff | null {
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
  const kind = own1 ? 'feud' : o.kind ?? kinds[Math.floor(nextRand(s) * kinds.length)];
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
  (s.standoffs ??= []).push(k);
  s.stats[lastKey(a, b)] = s.tick;
  addRelation(s, a, b, -8);
  const near = a === s.player || b === s.player;
  logEvent(s, o.about ? `${upperFirst(lead(s, a))} picks a fight with ${nm(s, b)} over ${o.about}.` : T[kind][1], 'danger', [a, b], near || isBigNews(s, a, b) || isMajor(s, a) || isMajor(s, b), { ...(near ? { big: true } : {}), prov: p, story: `so:${k.id}` });
  return k;
}

function close(s: GameState, k: Standoff, end: StandoffEnd) {
  s.standoffs = (s.standoffs ?? []).filter((x) => x !== k);
  (s.standoffHist ??= []).push({ tick: s.tick, a: k.a, b: k.b, about: k.about, end });
  if (s.standoffHist.length > 40) s.standoffHist.shift();
  afterStandoff(s, k.a, k.b, k.about, end);
  s.stats[`so_${end}`] = (s.stats[`so_${end}`] ?? 0) + 1;
  s.inbox = s.inbox.filter((x) => !x.id.startsWith('standoff_') || x.data.k !== k.id);
}
const newsy = (s: GameState, k: Standoff) => k.a === s.player || k.b === s.player || isMajor(s, k.a) || isMajor(s, k.b);

/** The weaker side swallows it. */
export function giveWay(s: GameState, k: Standoff, who: CountryId) {
  const L = s.countries[who], w = who === k.a ? k.b : k.a, W = s.countries[w];
  L.eco.stability = clamp(L.eco.stability - 4, 0, 100);
  if (L.mood) L.mood.shame = clamp(L.mood.shame + 0.25, 0, 1);
  L.reputation = clamp(L.reputation - 2, 0, 100);
  W.eco.stability = clamp(W.eco.stability + 2, 0, 100);
  addGrudge(s, who, w, `humiliated it over ${k.about}`, 14);
  const pay = 0.003 * L.eco.gdp; L.eco.cash -= pay; W.eco.cash += pay;
  addRelation(s, k.a, k.b, -4);
  addArms(s, who, 0.12); // never again
  close(s, k, who === k.b ? 'gave_way' : 'backed_down');
  logEvent(s, who === k.b ? `${Nm(s, who)} gives way to ${nm(s, w)} over ${k.about}. It apologises, pays compensation, and faces anger at home.` : `${Nm(s, who)} backs down over ${k.about}. ${Nm(s, w)} calls it a victory.`, 'diplo', [who, w], newsy(s, k), { story: `so:${k.id}` });
}
export function settle(s: GameState, k: Standoff, broker: CountryId) {
  addRelation(s, k.a, k.b, 14);
  if (broker >= 0) { addRelation(s, broker, k.a, 8); addRelation(s, broker, k.b, 8); s.countries[broker].reputation = clamp(s.countries[broker].reputation + 3, 0, 100); }
  addArms(s, k.a, -0.05); addArms(s, k.b, -0.05);
  close(s, k, 'deal');
  logEvent(s, broker >= 0 ? `${Nm(s, broker)} brokers a deal between ${nm(s, k.a)} and ${nm(s, k.b)} over ${k.about}. Both armies stand down.` : `${Nm(s, k.a)} and ${nm(s, k.b)} settle ${k.about} at the last minute. Both armies stand down.`, 'peace', [k.a, k.b, ...(broker >= 0 ? [broker] : [])], newsy(s, k) || broker === s.player, { story: `so:${k.id}` });
}
export function goToWar(s: GameState, geo: Geo, k: Standoff) {
  close(s, k, 'war');
  s.stats[`cb:${k.a}>${k.b}`] ??= 1; // everybody saw it coming: a war with a stated cause
  return declareWar(s, geo, k.a, k.b, `the stand-off over ${k.about}`);
}
export function refuse(s: GameState, k: Standoff) {
  k.stage = 2; k.wait = false;
  k.heat = clamp(k.heat + 0.15, 0, 1);
  k.next = s.tick + 4 + Math.floor(nextRand(s) * 5);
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
/** Could `a` get an army there at all? A neighbour, or a sea power within reach of a coast. */
export function canReach(s: GameState, geo: Geo, a: CountryId, b: CountryId): boolean {
  const A = s.countries[a], B = s.countries[b];
  if (B.provinces.some((p) => geo.adj[p].some((q) => s.owner[q] === a))) return true;
  return isCoastalCountry(s, geo, A) && isCoastalCountry(s, geo, B) && strength(A) > 3e5 && assessAttack(s, geo, A, B).supply >= 0.55;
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

function decide(s: GameState, geo: Geo, k: Standoff) {
  const A = s.countries[k.a], B = s.countries[k.b];
  const as = assessAttack(s, geo, A, B);
  const bothNuclear = A.mil.nuclear && B.mil.nuclear;
  const need = 1.35 - 0.4 * Math.min(1, A.ai.aggression);
  const desire = planWarPull(s, A, k.b) * 1.5 + A.ai.aggression * 0.55 * s.settings.aggression + claimNow(s, k.a, k.b) * 0.35 + feudHeat(s, k.a, k.b) * ((feudBetween(s, k.a, k.b)?.born ?? -1) >= 0 ? 0.5 : 0.25) + A.ai.expansion * 0.2 + k.heat * 0.5 + Math.min(0.2, (as.ratio - need) * 0.06)
    - A.ai.caution * 0.35 - (as.guarded ? 0.3 : 0) - (isAtWar(s, k.a) ? 0.4 : 0) - (A.eco.stability < 40 ? 0.2 : 0) - (k.b === s.player && s.settings.difficulty === 'easy' ? 0.25 : 0);
  const canFight = canReach(s, geo, k.a, k.b) && !bothNuclear && as.ratio >= need && canDeclareWar(s, k.a, k.b).ok && A.mil.exhaustion < 0.3 && s.tick - A.lastWarDecl > 78;
  if (canFight && desire > 0.55 && nextRand(s) < clamp((desire - 0.3) * 1.2, 0.2, 0.85)) { goToWar(s, geo, k); return; }
  const br = brokerFor(s, k);
  if (br >= 0 && nextRand(s) < 0.4) { settle(s, k, br); return; }
  if (bothNuclear || nextRand(s) < 0.2) { settle(s, k, -1); return; }
  // somebody blinks: usually the weaker one
  giveWay(s, k, as.ratio > 1.4 && k.b !== s.player && nextRand(s) < 0.65 ? k.b : k.a);
}

export function stepStandoffs(s: GameState, geo: Geo) {
  for (const k of [...(s.standoffs ?? [])]) {
    if (!s.countries[k.a]?.alive || !s.countries[k.b]?.alive || areAtWar(s, k.a, k.b) || hasAlliance(s, k.a, k.b)) { s.standoffs = s.standoffs!.filter((x) => x !== k); continue; }
    if (k.wait) { if (s.tick - k.next > 14) refuse(s, k); continue; }
    if (s.tick < k.next) continue;
    const A = s.countries[k.a], B = s.countries[k.b];
    if (k.stage === 1) {
      if (k.b === s.player) {
        logEvent(s, `${Nm(s, k.a)} demands ${wants(s, k)}. The answer is yours.`, 'danger', [k.a, k.b], true, { story: `so:${k.id}` });
        if (pushInbox(s, 'standoff_demand', { k: k.id, from: k.a }, 8)) { k.wait = true; k.next = s.tick; } else refuse(s, k); continue; }
      const r = assessAttack(s, geo, A, B).ratio;
      const yes = clamp(0.08 + 0.18 * (r - 1.2) + 0.25 * B.ai.caution - 0.7 * agendaOf(s, B).prestige - (B.mil.nuclear ? 0.3 : 0) - (orgsOf(s, k.b).some((o) => o.kind === 'defence') ? 0.15 : 0), 0.03, 0.55);
      if (nextRand(s) < yes) giveWay(s, k, k.b); else refuse(s, k);
    } else if (k.stage === 2) {
      k.stage = 3; k.next = s.tick + 4 + Math.floor(nextRand(s) * 5);
      takeSides(s, k);
      mobilise(s, k.a); mobilise(s, k.b);
      logEvent(s, `${Nm(s, k.a)} and ${nm(s, k.b)} call up reserves and move troops. ${upperFirst(lead(s, k.a))}: "${say(s, k, 'quote', ['We do not want a war. We are ready for one.', 'They have had every chance to end this.', 'Our soldiers are where they need to be.', 'I will not explain to our children why we did nothing.', 'The next word is theirs. The last one will be ours.', 'Nobody here has forgotten what they did.'])}"`, 'war', [k.a, k.b], newsy(s, k), { ...(k.a === s.player || k.b === s.player ? { big: true } : {}), prov: B.capital, story: `so:${k.id}` });
      const P = s.player, mine = hasAlliance(s, P, k.a) || hasAlliance(s, P, k.b) || isMajor(s, P) || s.stats[`nb:${P}:${k.a}`] === 1 || s.stats[`nb:${P}:${k.b}`] === 1;
      if (P !== k.a && P !== k.b && mine && !k.asked && s.settings.randomEvents !== false && s.countries[P].alive && s.tick - (s.stats.soAsk ?? -999) > 40) { k.asked = true; if (pushInbox(s, 'standoff_side', { k: k.id, a: k.a, b: k.b }, Math.max(4, k.next - s.tick))) s.stats.soAsk = s.tick; }
    } else if (k.a === s.player) {
      if (pushInbox(s, 'standoff_brink', { k: k.id, b: k.b }, 8)) { k.next = s.tick + 8; k.heat = clamp(k.heat - 0.02, 0, 1); if (s.stats[`soBrink:${k.id}`]) giveWay(s, k, k.a); else s.stats[`soBrink:${k.id}`] = 1; }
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
  if (live >= 3 || nextRand(s) > (live ? 0.16 : 0.34)) return;
  const pool: { a: number; b: number; w: number; v: number }[] = [];
  for (const c of s.countries) {
    if (!c.alive || c.isPlayer || isAtWar(s, c.id) || c.eco.stability < 25) continue;
    const ts = new Set<number>(neighborsOf(s, geo, c.id));
    if (c.goal && c.goal.target >= 0) ts.add(c.goal.target);
    if (isMajor(s, c.id)) { for (const x of s.countries) if (x.alive && x.id !== c.id && isMajor(s, x.id) && getRelation(s, c.id, x.id) < -20) ts.add(x.id); if (getRelation(s, c.id, s.player) < -30) ts.add(s.player); }
    for (const t of ts) {
      if (t === c.id || !s.countries[t]?.alive || s.tick - (s.stats[lastKey(c.id, t)] ?? -999) < 130 || standoffBetween(s, c.id, t)) continue;
      const v = tension(s, geo, c, t);
      if (t === s.player && s.settings.randomEvents === false) continue; // a player who switched events off is left in peace
      if (v > 0.5) pool.push({ a: c.id, b: t, v, w: (v - 0.4) ** 2 * (canReach(s, geo, c.id, t) ? 2 : 0.5) * (isMajor(s, c.id) ? 2.5 : 1) * (isMajor(s, t) ? 1.5 : 1) * (t === s.player ? 2 : 1) * freshness(s, c.id, t) });
    }
  }
  if (!pool.length) return;
  let r = nextRand(s) * pool.reduce((t, x) => t + x.w, 0), pick = pool[0];
  for (const x of pool) { r -= x.w; if (r <= 0) { pick = x; break; } }
  startStandoff(s, geo, pick.a, pick.b, { heat: clamp(pick.v * 0.6, 0.25, 0.8) });
}
/** Quarrels born in this game come before the old ones, and a pair that has been at it again and again gets old. */
function freshness(s: GameState, a: CountryId, b: CountryId): number {
  const f = feudBetween(s, a, b);
  return !f ? 0.8 : (f.born >= 0 ? 3 : 1) / (1 + 0.5 * Math.max(0, f.crises - 1));
}
/** Every alliance partner of either side, for the interface. */
export const partiesOf = (s: GameState, k: Standoff) => ({ a: alliesOf(s, k.a), b: alliesOf(s, k.b) });
