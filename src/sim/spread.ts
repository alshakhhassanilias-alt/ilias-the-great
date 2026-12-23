/**
 * How a war spreads. Countries outside a war are drawn into it, each for a reason of its own that can be seen coming:
 *
 *   chance   an old claim or a feud, and an enemy that is busy elsewhere: it opens a second front
 *   next     the aggressor is swallowing its neighbour, and it will be the next one: it joins before it stands alone
 *   friend   great powers have come in on one side: the friends of the other side answer
 *   road     a strong army cannot reach its enemy: it demands passage through a small neutral country, which opens its
 *            roads (and becomes part of the war) or is marched through
 *
 * A country's `heat` rises and falls with the war (0..1). Above BRINK it moves its army to the border, and everybody can
 * read the reason and count the weeks (`go`); if the reason goes away in time, it stands its army down. Protectors who
 * come to save a friend are the other way in (redlines.ts). Two wars against one enemy become one war, and a war that has
 * outgrown its name gets a new one.
 *
 * The player can keep a country out, or bring one in (`actSway`), and is asked when the chance or the road is theirs.
 */
import type { Geo } from './geo';
import type { CountryId, GameState, War } from './types';
import { hash01, nextRand } from './rng';
import { clamp, fmtMoney } from './util';
import { inText, logEvent, logJoint, namesOf, upperFirst } from './log';
import { addRelation, alliesOf, areAtWar, getRelation, guarantorsOf, hasAlliance, hasNap, isAtWar, warSideOf, warsOf } from './relations';
import { inLeague, leagueOf } from './league';
import { strength } from './military';
import { claimStrength, makePeace } from './war';
import { areNeighbors, neighborsOf } from './diplomacy';
import { canReach } from './standoff';
import { addGrudge, grudgeScore } from './leaders';
import { addRec } from './minds';
import { addAggression } from './coalitions';
import { isMajor } from './drama';
import { onEnterWar } from './warsupport';
import { protectorsOf, threatOf, type ReactX } from './redlines';
import { spendPC } from './domestic';
import { fund, type ActionResult } from './actions';
import { pushInbox } from './events';

export type SpreadWhy = 'chance' | 'next' | 'friend' | 'road';
export interface Brink {
  /** the war, the outsider, the side it would join (0 attackers, 1 defenders), and whom it would fight */
  w: number; c: CountryId; side: 0 | 1; against: CountryId; why: SpreadWhy;
  heat: number;
  since: number;
  /** its army is on the border: the week it enters, unless the heat goes out of it first */
  go?: number;
  /** what the player did about it: lasting, and the week it was done */
  sway?: number; swayed?: number;
}
/** from here on it is worth telling the player about; from here on it moves its army */
export const WATCH = 0.34, BRINK = 0.58;
const STAY = 0.46; // on the brink, and calmer than this: it goes home
const MAX_JOIN = 4; // how many a single war can draw in this way
export const SWAY_PC = 8, SWAY_WAIT = 10, SWAY = 0.24;

const sideIds = (w: War, i: 0 | 1) => (i === 0 ? w.attackers : w.defenders);
const alive = (s: GameState, xs: CountryId[]) => xs.filter((x) => s.countries[x]?.alive);
const power = (s: GameState, xs: CountryId[]) => alive(s, xs).reduce((t, x) => t + strength(s.countries[x]), 0);
/** the share of its regions a country has lost since the war began */
const lostShare = (s: GameState, w: War, x: CountryId) => clamp(1 - s.countries[x].provinces.length / Math.max(1, w.startProvs[x] ?? s.countries[x].provinces.length), 0, 1);
const holdsMine = (s: GameState, c: CountryId, e: CountryId) => s.countries[e].provinces.some((p) => s.core[p] === c);
const is = (s: GameState, id: CountryId) => (id === s.player ? 'you' : inText(s, id));
const Is = (s: GameState, id: CountryId) => upperFirst(is(s, id));

export const brinksOf = (s: GameState, w: number) => (s.brink ?? []).filter((b) => b.w === w).sort((a, b) => (a.go ?? 1e9) - (b.go ?? 1e9) || b.heat - a.heat || a.c - b.c);
export const weeksLeft = (s: GameState, b: Brink) => (b.go === undefined ? 0 : Math.max(1, b.go - s.tick));

/** "the United States and France are fighting": the great powers against `side` */
function bigOnes(s: GameState, w: War, side: 0 | 1): string {
  const m = alive(s, sideIds(w, side ? 0 : 1)).filter((x) => isMajor(s, x)).sort((a, b) => strength(s.countries[b]) - strength(s.countries[a]) || a - b).slice(0, 2);
  return m.length ? `${m.map((x) => (x === s.player ? 'you' : inText(s, x))).join(' and ')} ${m.length > 1 || m[0] === s.player ? 'are' : 'is'} fighting` : 'great powers are fighting';
}
/** The reason, in one plain sentence. */
export function whyText(s: GameState, b: Brink): string {
  const E = b.against === s.player ? 'you' : inText(s, b.against), busy = b.against === s.player ? 'you are busy' : `${E} is busy`;
  if (b.why === 'chance') return holdsMine(s, b.c, b.against) ? `It wants back the land ${b.against === s.player ? 'you hold' : `${E} holds`}, and ${busy}.` : claimStrength(b.c, b.against) > 0.3 ? `It has an old claim on land of ${b.against === s.player ? 'yours' : E}, and ${busy}.` : `It has a score to settle with ${E}, and ${busy}.`;
  if (b.why === 'next') return `It borders ${E} and fears it will be next.`;
  if (b.why === 'road') return `${upperFirst(E)} wants to march through it, and it refuses.`;
  const w = s.wars.find((x) => x.id === b.w), L = w && sideIds(w, b.side)[0];
  return L === undefined ? 'It stands by its friends.' : `It is ${L === s.player ? 'your friend' : `a friend of ${inText(s, L)}`}, and ${bigOnes(s, w!, b.side)} on the other side.`;
}

// ------------------------------------------------------------------ who is drawn in, and why
type Pull = { side: 0 | 1; against: CountryId; why: SpreadWhy; heat: number };

/** What draws country `c` into war `w`, if anything: the strongest reason. */
export function pullOf(s: GameState, geo: Geo, w: War, c: CountryId): Pull | null {
  const C = s.countries[c];
  if (!C?.alive || warSideOf(w, c) >= 0 || C.eco.stability < 35 || C.mil.exhaustion > 0.3 || C.mil.troops < 2000 || warsOf(s, c).length) return null;
  const near = new Set(neighborsOf(s, geo, c)), Cs = strength(C), ai = C.ai, warlike = 0.32 * ai.aggression * s.settings.aggression - 0.32 * ai.caution;
  // the same quarrel does not tempt everybody in every game
  const temper = 0.16 * (hash01('spread', s.settings.seed, w.id, c) - 0.5);
  let best: Pull | null = null;
  const take = (p: Pull) => { p.heat = clamp(p.heat, 0, 1); if (!best || p.heat > best.heat) best = p; };
  for (const side of [0, 1] as const) {
    const ours = alive(s, sideIds(w, side)), foes = alive(s, sideIds(w, side ? 0 : 1));
    if (!ours.length || !foes.length) continue;
    // nobody fights beside its enemy, against its friend, or against someone it has promised not to attack
    if (foes.some((e) => hasAlliance(s, c, e) || hasNap(s, c, e)) || getRelation(s, c, ours[0]) < -35) continue;
    const op = power(s, ours), fp = power(s, foes);
    // against a nuclear power only beside a nuclear friend
    const umbrella = ours.some((x) => s.countries[x].mil.nuclear);
    for (const e of foes) {
      const E = s.countries[e], rel = getRelation(s, c, e), reach = near.has(e);
      if (rel > 10) continue;
      const mine = holdsMine(s, c, e), claim = Math.max(claimStrength(c, e), mine ? 0.8 : 0), grudge = grudgeScore(s, c, e), lost = lostShare(s, w, e);
      // a chance: the enemy is tied down, and what it can still send here is no more than we have
      if ((claim > 0.3 || rel < -35 || grudge > 20) && (reach || (claim > 0.3 && canReach(s, geo, c, e)))) {
        const tied = clamp(op / Math.max(1, fp), 0, 1), left = strength(E) * (1.15 - 0.6 * tied - 0.25 * clamp(op / Math.max(1, fp) - 1, 0, 1)) + 0.2 * (fp - strength(E)) * (1 - 0.6 * tied);
        const ratio = Cs / Math.max(1, left);
        if (ratio >= 0.7 && !(E.mil.nuclear && !C.mil.nuclear && !mine && !umbrella)) take({ side, against: e, why: 'chance', heat: 0.2 + 0.26 * Math.min(1, claim) + 0.2 * clamp(-rel / 100, 0, 1) + 0.12 * clamp(grudge / 60, 0, 1) + warlike + 0.15 * ai.expansion + 0.2 * clamp(ratio - 0.7, 0, 1) + 0.5 * lost + 0.12 * tied + temper });
      }
      // the next in line: a neighbour of the aggressor, while there is still somebody to stand with
      const eaten = Math.max(0, ...ours.map((x) => lostShare(s, w, x)));
      if (s.settings.defensiveAlliances && side === 1 && reach && rel < 0 && eaten >= 0.1 && (w.gained[e] ?? 0) > 0 && op + Cs > 0.55 * fp) take({ side, against: e, why: 'next', heat: 0.2 + 0.5 * eaten + 0.25 * clamp(-rel / 100, 0, 1) + 0.25 * clamp((getRelation(s, c, ours[0]) - 15) / 60, 0, 1) + 0.25 * claimStrength(e, c) - 0.3 * ai.caution + 0.25 * clamp((op + Cs) / Math.max(1, fp) - 0.55, 0, 1) + temper });
    }
    // friends of the other side: only when outside great powers came in against a friend
    const L = ours[0], rl = getRelation(s, c, L);
    const came = foes.filter((f, i) => i > 0 && isMajor(s, f) && getRelation(s, c, f) < -20);
    if (s.settings.defensiveAlliances && came.length && (rl > 35 || hasAlliance(s, c, L))) {
      const worst = Math.max(...came.map((f) => -getRelation(s, c, f)));
      const M = came.reduce((a, b) => (strength(s.countries[b]) > strength(s.countries[a]) ? b : a));
      const can = near.has(L) || foes.some((e) => near.has(e)) || isMajor(s, c);
      if (can && Cs > 0.08 * fp) take({ side, against: M, why: 'friend', heat: 0.12 + 0.3 * clamp((rl - 30) / 70, 0, 1) + (hasAlliance(s, c, L) ? 0.18 : 0) + 0.25 * clamp(worst / 100, 0, 1) + 0.25 * threatOf(s, w, L).v + warlike - (s.countries[M].mil.nuclear && !C.mil.nuclear ? 0.08 : 0) + temper });
    }
  }
  return best;
}

const joinedCount = (s: GameState, w: War) => s.stats[`spr:${w.id}`] ?? 0;

/** Everyone who might be drawn into a war: the neighbours of those who fight, and those with a claim or a friend in it. */
function outsiders(s: GameState, geo: Geo, w: War): CountryId[] {
  const inIt = alive(s, [...w.attackers, ...w.defenders]), set = new Set<CountryId>();
  for (const x of inIt.slice(0, 12)) for (const n of neighborsOf(s, geo, x)) set.add(n);
  for (const c of s.countries) if (c.alive && !set.has(c.id) && (isMajor(s, c.id) || inIt.some((e) => claimStrength(c.id, e) > 0.3))) set.add(c.id);
  return [...set].filter((x) => warSideOf(w, x) < 0).sort((a, b) => a - b);
}

// ------------------------------------------------------------------ coming in
/** Country `c` enters war `w`. */
export function enterWar(s: GameState, w: War, c: CountryId, side: 0 | 1, against: CountryId, why: SpreadWhy, /** a reason of its own, for the news */ because?: string) {
  if (warSideOf(w, c) >= 0 || !s.countries[c].alive || !s.countries[against].alive) return;
  const C = s.countries[c], mine = [c, against, w.attackers[0], w.defenders[0]].includes(s.player) || warSideOf(w, s.player) >= 0;
  sideIds(w, side).push(c);
  w.startProvs[c] = C.provinces.length;
  s.stats[`spr:${w.id}`] = joinedCount(s, w) + 1;
  s.stats[`sprT:${c}`] = s.tick;
  onEnterWar(s, C, why === 'road' ? 'defender' : why === 'chance' ? 'aggressor' : 'ally', true);
  addRelation(s, c, against, -30);
  addRelation(s, c, sideIds(w, side)[0], 8);
  if (why === 'chance') { s.stats[`opp:${w.id}:${c}`] = against; addGrudge(s, against, c, because ? 'attacked it together with another country' : 'attacked it when it was busy fighting', 25); addAggression(s, c, 8); addRec(s, c, 'aggr', 0.5); }
  const e = is(s, against), E = Is(s, against), N = Is(s, c), S = c === s.player;
  const text = why === 'chance' ? `SECOND FRONT: ${N} ${S ? 'attack' : 'attacks'} ${e} ${because ? `on the same morning. ${because}` : `while ${against === s.player ? 'your' : 'its'} armies are busy elsewhere, and ${S ? 'join' : 'joins'} the ${w.name}.`}`
    : why === 'next' ? `${N} ${S ? 'join' : 'joins'} the ${w.name} against ${e} before it is ${S ? 'your' : 'its'} turn.`
      : why === 'road' ? `${E} ${against === s.player ? 'march' : 'marches'} into ${inText(s, c)}, which had refused to open its roads. ${N} ${S ? 'are' : 'is'} at war.`
        : `${N} ${S ? 'enter' : 'enters'} the ${w.name} beside ${is(s, sideIds(w, side)[0])}, ${because ?? `because ${bigOnes(s, w, side)} on the other side`}.`;
  logEvent(s, text, 'war', [c, against], true, { ...(mine || isMajor(s, c) || isMajor(s, against) ? { big: true } : {}), prov: why === 'road' ? C.capital : s.countries[against].capital, story: `war:${w.id}` });
}

/** A small country opens its roads to `by`: it is part of the war from now on, but its own army stays at home. */
export function openRoads(s: GameState, w: War, c: CountryId, by: CountryId) {
  const side = warSideOf(w, by);
  if (side < 0 || warSideOf(w, c) >= 0) return;
  const S = c === s.player;
  sideIds(w, side as 0 | 1).push(c);
  w.startProvs[c] = s.countries[c].provinces.length;
  s.stats[`spr:${w.id}`] = joinedCount(s, w) + 1;
  s.stats[`host:${w.id}:${c}`] = 1;
  onEnterWar(s, s.countries[c], 'ally');
  addRelation(s, c, by, 12);
  for (const e of alive(s, sideIds(w, side ? 0 : 1)).slice(0, 6)) addRelation(s, c, e, -25);
  const pay = 0.0015 * s.countries[by].eco.gdp;
  s.countries[by].eco.cash -= pay; s.countries[c].eco.cash += pay;
  logEvent(s, `${Is(s, c)} ${S ? 'open your' : 'opens its'} roads and airfields to ${is(s, by)}. ${S ? 'Your' : 'Its'} own soldiers stay at home, but the war has come to ${inText(s, c)}.`, 'war', [c, by], true, { ...(S || by === s.player || warSideOf(w, s.player) >= 0 ? { big: true } : {}), prov: s.countries[c].capital, story: `war:${w.id}` });
}

/** The neutral country between two enemies who cannot get at each other: it borders both, and it is weak. */
export function roadFor(s: GameState, geo: Geo, w: War): { by: CountryId; via: CountryId; to: CountryId } | null {
  for (const side of [0, 1] as const) {
    const friends = alive(s, sideIds(w, side)), foes = alive(s, sideIds(w, side ? 0 : 1));
    const byPower = (x: CountryId, y: CountryId) => strength(s.countries[y]) - strength(s.countries[x]) || x - y;
    // the strongest army of the side that has no enemy on its border
    for (const by of [...friends].sort(byPower).slice(0, 3)) {
      const B = s.countries[by], bs = strength(B), nb = neighborsOf(s, geo, by);
      if (by === s.player || nb.some((x) => foes.includes(x)) || B.ai.aggression * s.settings.aggression < 0.3 || B.mil.exhaustion > 0.5) continue;
      const via = nb.filter((x) => warSideOf(w, x) < 0 && !hasAlliance(s, x, by) && !hasNap(s, x, by) && !s.countries[x].mil.nuclear && !isMajor(s, x) && strength(s.countries[x]) < 0.35 * bs
        // nobody marches through a member of a strong pact
        && power(s, alliesOf(s, x)) < 0.8 * bs && neighborsOf(s, geo, x).some((y) => foes.includes(y))).sort((x, y) => -byPower(x, y))[0];
      if (via === undefined) continue;
      const to = neighborsOf(s, geo, via).filter((y) => foes.includes(y)).sort(byPower)[0];
      if (bs > 0.6 * strength(s.countries[to])) return { by, via, to };
    }
  }
  return null;
}

function demandRoad(s: GameState, geo: Geo, w: War) {
  if (s.tick - w.start < 6 || s.stats[`rdm:${w.id}`] !== undefined || nextRand(s) > 0.3) return;
  const r: { by: CountryId; via: CountryId; to: CountryId } | null = roadFor(s, geo, w);
  if (!r) return;
  s.stats[`rdm:${w.id}`] = s.tick;
  const { by, via, to } = r, V = s.countries[via];
  logEvent(s, `${upperFirst(inText(s, by))} cannot reach ${is(s, to)} and demands that ${is(s, via)} let its army through.`, 'danger', [by, via, to], true, { ...(via === s.player || to === s.player ? { big: true } : {}), prov: V.capital, story: `war:${w.id}` });
  if (via === s.player) { if (!pushInbox(s, 'road_demand', { w: w.id, by, to }, 5)) refuseRoad(s, w, via, by); return; }
  const yes = clamp(0.3 + getRelation(s, via, by) / 130 - getRelation(s, via, to) / 130 + 0.25 * V.ai.caution - 0.25 * V.ai.aggression, 0.05, 0.9);
  if (nextRand(s) < yes) openRoads(s, w, via, by); else refuseRoad(s, w, via, by);
}
/** The answer is no. The army that asked may come anyway, a few weeks later. */
export function refuseRoad(s: GameState, w: War, via: CountryId, by: CountryId) {
  const side = warSideOf(w, by);
  if (side < 0) return;
  addRelation(s, via, by, -15);
  const comes = nextRand(s) < clamp(0.35 + 0.5 * s.countries[by].ai.aggression * s.settings.aggression - 0.2 * s.countries[by].ai.caution, 0.1, 0.8);
  if (comes) (s.brink ??= []).push({ w: w.id, c: via, side: side ? 0 : 1, against: by, why: 'road', heat: 0.8, since: s.tick, go: s.tick + 4 + Math.floor(nextRand(s) * 3) });
  logEvent(s, `${Is(s, via)} ${via === s.player ? 'refuse' : 'refuses'}: no foreign army will cross ${via === s.player ? 'your' : 'its'} land. ${comes ? `${upperFirst(inText(s, by))} moves its soldiers to the border.` : `${upperFirst(inText(s, by))} gives up the idea.`}`, 'danger', [via, by], true, { prov: s.countries[via].capital, story: `war:${w.id}` });
}

// ------------------------------------------------------------------ one war out of two, and its name
const REGION_WAR: Record<string, string> = { SA: 'South Asian War', EU: 'European War', AF: 'African War', LA: 'South American War', RU: 'Eastern War', OC: 'Pacific War', ME: 'Middle Eastern War', SEA: 'Southeast Asian War', NA: 'American War', EA: 'East Asian War' };
/** A war that has outgrown its name: many countries on both sides, after some months. */
function rename(s: GameState, w: War) {
  if (s.tick - w.start < 10 || s.stats[`big:${w.id}`] === 2) return;
  const a = alive(s, w.attackers), d = alive(s, w.defenders), all = [...a, ...d];
  if (Math.min(a.length, d.length) < 2 || all.length < 6) return;
  const majors = [a, d].map((x) => x.filter((k) => isMajor(s, k)).length), regions = new Set(all.map((x) => s.countries[x].region));
  const world = Math.min(...majors) >= 2 && regions.size >= 3;
  if (!world && (s.stats[`big:${w.id}`] || Math.min(a.length, d.length) < 3)) return;
  // the ground it is fought on gives it its name
  const by = new Map<string, number>();
  for (const f of w.fronts) { const r = s.countries[s.core[f.prov] >= 0 ? s.core[f.prov] : s.owner[f.prov]].region; by.set(r, (by.get(r) ?? 0) + 1); }
  const top = [...by].sort((x, y) => y[1] - x[1] || (x[0] < y[0] ? -1 : 1))[0]?.[0] ?? s.countries[w.defenders[0]].region;
  const used = new Set([...s.wars, ...(s.warHistory ?? [])].map((x) => x.name));
  let name = world ? 'World War' : REGION_WAR[top] ?? 'Great War';
  if (used.has(name)) for (const n of ['Second', 'Third', 'Fourth', 'Fifth', 'Sixth']) if (!used.has(`${n} ${name}`)) { name = `${n} ${name}`; break; }
  if (used.has(name)) return;
  s.stats[`big:${w.id}`] = world ? 2 : 1;
  const old = w.name;
  w.name = name;
  if (s.warx?.[w.id]) s.warx[w.id].name = name;
  logEvent(s, `The ${old} has outgrown its name: ${all.length} countries are fighting in it. The world now calls it the ${name}.`, 'war', [w.attackers[0], w.defenders[0]], true, { big: world || warSideOf(w, s.player) >= 0, prov: s.countries[w.defenders[0]].capital, story: `war:${w.id}` });
}

/** Two wars against the same enemy: can `a` take in `b`? It must be the bigger one, or be led by that enemy. True: `b`'s sides are the other way round. */
export function canMerge(s: GameState, a: War, b: War): boolean | null {
  const size = (w: War) => power(s, w.attackers) + power(s, w.defenders), k = size(a) / Math.max(1, size(b));
  if (k < 0.7) return null; // a peace in the small one must not end the big one
  for (const flip of [false, true]) {
    const bA = flip ? b.defenders : b.attackers, bD = flip ? b.attackers : b.defenders;
    const leads = bD.includes(a.defenders[0]) || bA.includes(a.attackers[0]), led = a.defenders.includes(bD[0]) || a.attackers.includes(bA[0]);
    if (!leads && !(led && k > 2)) continue;
    if (bA.some((x) => a.defenders.includes(x)) || bD.some((x) => a.attackers.includes(x))) continue;
    const A = [...new Set([...a.attackers, ...bA])], D = [...new Set([...a.defenders, ...bD])];
    // and those who would now be friends can stand each other
    if (A.some((x) => D.some((y) => hasAlliance(s, x, y)))) continue;
    if (getRelation(s, a.attackers[0], bA[0]) < -25 || getRelation(s, a.defenders[0], bD[0]) < -25) continue;
    return flip;
  }
  return null;
}
export function mergeWars(s: GameState, a: War, b: War, flip: boolean) {
  const was = [a.name, b.name], from = [b.id, a.id];
  for (const x of flip ? b.defenders : b.attackers) if (!a.attackers.includes(x)) a.attackers.push(x);
  for (const x of flip ? b.attackers : b.defenders) if (!a.defenders.includes(x)) a.defenders.push(x);
  const add = (x: Record<number, number>, y: Record<number, number>) => { for (const k of Object.keys(y)) x[+k] = (x[+k] ?? 0) + y[+k]; };
  add(a.casualties, b.casualties); add(a.gained, b.gained); add(a.lost, b.lost);
  if (b.taken) add(a.taken ??= {}, b.taken);
  if (b.civ) add(a.civ ??= {}, b.civ);
  for (const k of Object.keys(b.startProvs)) a.startProvs[+k] = Math.max(a.startProvs[+k] ?? 0, b.startProvs[+k]);
  for (const f of b.fronts) if (!a.fronts.some((x) => x.prov === f.prov && x.by === f.by)) a.fronts.push(f);
  for (const k of ['gar', 'help', 'fell', 'resolve'] as const) if (b[k]) Object.assign((a[k] as Record<string, number> | undefined) ?? ((a as unknown as Record<string, unknown>)[k] = {}), { ...b[k], ...a[k] });
  for (const o of b.offs ?? []) if (!(a.offs ??= []).some((x) => x.by === o.by)) a.offs.push(o);
  if (b.displaced) a.displaced = (a.displaced ?? 0) + b.displaced;
  if (b.moved !== undefined) a.moved = Math.max(a.moved ?? 0, b.moved);
  if (b.fought !== undefined) a.fought = Math.max(a.fought ?? 0, b.fought);
  if (b.sponsor && !a.sponsor) a.sponsor = b.sponsor;
  if (b.aim && !a.aim && !flip) a.aim = b.aim;
  // what was noted about the other war (homeland held, red lines, warnings) goes with it
  for (const k of Object.keys(s.stats)) { const m = /^(hl0|rlb|rlbT|rlp|nuke|nukeq|aa|blf|helpLvl|road|stop|wgoal|gpw|opp|host|spr|rdm|chq):(\d+)(.*)$/.exec(k); if (m && Number(m[2]) === from[0]) { const n = `${m[1]}:${a.id}${m[3]}`; if (m[1] === 'spr') s.stats[n] = (s.stats[n] ?? 0) + s.stats[k]; else s.stats[n] ??= s.stats[k]; delete s.stats[k]; } }
  // a government in exile goes on fighting in the war that is left (war id × 2 + side); decisions on their way find it too
  for (const k of Object.keys(s.stats)) if (k.startsWith('exile:') && Math.floor(s.stats[k] / 2) === b.id) s.stats[k] = a.id * 2 + (flip ? 1 - (s.stats[k] % 2) : s.stats[k] % 2);
  for (const e of s.scheduled) for (const k of ['w', 'war']) if (e.data?.[k] === b.id) e.data[k] = a.id;
  if (s.react) for (const k of Object.keys(s.react)) if (s.react[k].war === b.id) { const r: ReactX = s.react[k], n: string = `${a.id}:${r.x}:${r.f}`; delete s.react[k]; if (!s.react[n]) s.react[n] = { ...r, war: a.id }; }
  s.brink = (s.brink ?? []).filter((x) => x.w !== b.id);
  if (s.warx?.[b.id]) { if (!s.warx[a.id]) s.warx[a.id] = { ...s.warx[b.id], name: a.name }; delete s.warx[b.id]; }
  s.inbox = s.inbox.filter((x) => !(['war_goal', 'war_redline', 'road_demand'].includes(x.id) && (x.data.w === b.id || x.data.war === b.id)));
  s.wars = s.wars.filter((x) => x !== b);
  const lead = a.defenders[0];
  logEvent(s, `TWO WARS BECOME ONE: the ${was[0]} and the ${was[1]} are now fought as a single war.`, 'war', [a.attackers[0], lead], true, { ...(warSideOf(a, s.player) >= 0 ? { big: true } : {}), prov: s.countries[lead].capital, story: `war:${a.id}` });
}

// ------------------------------------------------------------------ the weeks and the months
export function stepSpread(s: GameState, geo: Geo) {
  if (!s.wars.length) { if (s.brink?.length) s.brink = []; return; }
  const live = new Set(s.wars.map((w) => w.id));
  s.brink = (s.brink ?? []).filter((b) => live.has(b.w) && s.countries[b.c]?.alive && s.countries[b.against]?.alive && warSideOf(s.wars.find((w) => w.id === b.w)!, b.c) < 0 && (warSideOf(s.wars.find((w) => w.id === b.w)!, b.against) >= 0));
  // the day has come
  for (const b of [...s.brink]) if (b.go !== undefined && s.tick >= b.go) {
    const w = s.wars.find((x) => x.id === b.w)!;
    s.brink = s.brink.filter((x) => x !== b);
    if (areAtWar(s, b.c, b.against) || hasAlliance(s, b.c, b.against)) continue;
    enterWar(s, w, b.c, b.side, b.against, b.why);
  }
  // a country that only opened its roads keeps its army at home
  for (const w of s.wars) for (const c of [...w.attackers, ...w.defenders]) if (c !== s.player && s.stats[`host:${w.id}:${c}`] && lostShare(s, w, c) < 0.1) s.countries[c].mil.commit = 0.05;
  if (s.tick % 4 !== 2) return;
  if (s.tick % 52 === 2) for (const k of Object.keys(s.stats)) { const m = /^(spr|opp|host|rdm|big|chq):(\d+)/.exec(k); if (m && !live.has(Number(m[2]))) delete s.stats[k]; }
  for (const w of [...s.wars]) {
    const joins = joinedCount(s, w), brink: Brink[] = s.brink.filter((b) => b.w === w.id);
    const seen = new Map<CountryId, Pull>();
    if (s.tick - w.start >= 4) for (const c of outsiders(s, geo, w)) { const p = pullOf(s, geo, w, c); if (p) seen.set(c, p); }
    for (const b of brink) {
      if (b.why === 'road') continue;
      const p = seen.get(b.c);
      const goal = p && p.side === b.side ? p.heat : 0;
      if (p && p.side === b.side) { b.why = p.why; b.against = p.against; }
      b.heat = clamp(b.heat + 0.5 * (clamp(goal + (b.sway ?? 0), 0, 1) - b.heat), 0, 1);
      if (b.go !== undefined && b.heat < STAY) standDown(s, w, b);
      else if (b.go === undefined && b.heat < WATCH - 0.08) s.brink = s.brink.filter((x) => x !== b);
    }
    for (const [c, p] of seen) {
      if (p.heat < WATCH || s.brink.some((b) => b.w === w.id && b.c === c)) continue;
      if (c === s.player) { askChance(s, w, p); continue; }
      s.brink.push({ w: w.id, c, side: p.side, against: p.against, why: p.why, heat: p.heat * 0.85, since: s.tick });
    }
    // one army at a time moves to the border, and a war does not draw in half the world this way
    if (joins >= MAX_JOIN || s.brink.some((b) => b.w === w.id && b.go !== undefined)) { leave(s, geo, w); continue; }
    const hot: Brink | undefined = brinksOf(s, w.id).filter((b) => b.go === undefined && b.heat >= BRINK && s.tick - (s.stats[`sprT:${b.c}`] ?? -999) > 104)[0];
    if (hot && nextRand(s) < 0.6) {
      hot.go = s.tick + 4 + Math.floor(nextRand(s) * 4);
      const C = s.countries[hot.c], mine = warSideOf(w, s.player) >= 0;
      C.mil.readiness = clamp(C.mil.readiness + 0.08, 0, 1);
      logEvent(s, `${Is(s, hot.c)} ${areNeighbors(s, geo, hot.c, hot.against) ? 'moves its army to the border' : 'gets its army and its fleet ready'} and could join the ${w.name} within weeks. ${whyText(s, hot)}`, 'danger', [hot.c, hot.against], true, { ...(mine ? { big: true } : {}), prov: C.capital, story: `war:${w.id}` });
    }
    demandRoad(s, geo, w);
    leave(s, geo, w);
    rename(s, w);
  }
  // two wars, one enemy
  for (const a of [...s.wars]) for (const b of [...s.wars]) {
    if (a === b || !s.wars.includes(a) || !s.wars.includes(b) || s.tick - b.start < 6) continue;
    // the war the player is in keeps its place; so does the older one, unless only the other is led by the common enemy
    const pa = warSideOf(a, s.player) >= 0, pb = warSideOf(b, s.player) >= 0;
    if (pb && !pa) continue;
    const younger = a.start > b.start || (a.start === b.start && a.id > b.id);
    if (younger && pa === pb && canMerge(s, b, a) !== null) continue;
    const flip = canMerge(s, a, b);
    if (flip !== null && nextRand(s) < 0.4) mergeWars(s, a, b, flip);
  }
}

function standDown(s: GameState, w: War, b: Brink) {
  s.brink = s.brink!.filter((x) => x !== b);
  s.stats[`sprT:${b.c}`] = s.tick - 70; // it does not start again next month
  logEvent(s, `${Is(s, b.c)} sends its soldiers home: it stays out of the ${w.name}.`, 'diplo', [b.c, b.against], warSideOf(w, s.player) >= 0, { story: `war:${w.id}` });
}

/** Whoever came for a piece of land and has it, goes home. */
function leave(s: GameState, geo: Geo, w: War) {
  for (const c of [...w.attackers, ...w.defenders]) {
    const e = s.stats[`opp:${w.id}:${c}`];
    if (e === undefined || c === s.player || e === s.player || !s.wars.includes(w) || !s.countries[c].alive || !areAtWar(s, c, e)) continue;
    const got = w.taken?.[c] ?? 0, want = Math.max(1, Math.min(4, Math.round(0.15 * (w.startProvs[e] ?? 6))));
    if (got < want || holdsMine(s, c, e) || c === w.attackers[0] || c === w.defenders[0] || nextRand(s) > 0.3) continue;
    logJoint(s, `got:${w.id}`, c, (ids) => `${upperFirst(namesOf(s, ids))} ${ids.length > 1 ? 'have' : 'has'} the land ${ids.length > 1 ? 'they' : 'it'} came for and ${ids.length > 1 ? 'stop' : 'stops'} fighting.`, 'peace', [e], isMajor(s, c), { story: `war:${w.id}` });
    makePeace(s, geo, c, e, { kind: 'status_quo' });
  }
}

/** The player's own chance: asked once per war. */
function askChance(s: GameState, w: War, p: Pull) {
  if (p.why === 'friend' || p.heat < 0.4 || s.settings.randomEvents === false || s.stats[`chq:${w.id}`] !== undefined) return;
  if (pushInbox(s, 'brink_chance', { w: w.id, e: p.against, side: p.side, next: p.why === 'next' ? 1 : 0 }, 8)) s.stats[`chq:${w.id}`] = s.tick;
}

// ------------------------------------------------------------------ the player's hand on the scales
/** What it costs to keep a country out, or bring it in: political capital and money (a tenth of a percent of their economy, felt in ours). */
export const swayCost = (s: GameState, c: CountryId) => Math.min(0.004 * s.countries[s.player].eco.gdp, 0.0025 * s.countries[c].eco.gdp + 0.0004 * s.countries[s.player].eco.gdp);
export const swayWait = (s: GameState, b: Brink) => (b.swayed === undefined ? 0 : Math.max(0, b.swayed + SWAY_WAIT - s.tick));
/** Talk (and money): out if it would fight against the player, in if it would fight beside them. */
export function actSway(s: GameState, war: number, c: CountryId): ActionResult {
  const b = s.brink?.find((x) => x.w === war && x.c === c), w = s.wars.find((x) => x.id === war), P = s.countries[s.player];
  if (!b || !w || b.why === 'road' || warSideOf(w, s.player) < 0) return { ok: false, message: 'They have already made up their mind.' };
  if (swayWait(s, b)) return { ok: false, message: `You spoke to them a short time ago. Try again in ${swayWait(s, b)} weeks.` };
  if ((P.politics?.pc ?? 99) < SWAY_PC) return { ok: false, message: `This takes ${SWAY_PC} political capital.` };
  if (b.go !== undefined && b.side === warSideOf(w, s.player)) return { ok: false, message: `${upperFirst(inText(s, c))} is already on its way to you.` };
  const out = b.side !== warSideOf(w, s.player), cost = swayCost(s, c);
  const paid = fund(s, s.player, cost, out ? `Kept ${inText(s, c)} out of the war` : `Won over ${inText(s, c)}`);
  if (!paid.ok) return paid;
  if (P.politics) spendPC(P, SWAY_PC);
  s.countries[c].eco.cash += cost;
  addRelation(s, s.player, c, 8);
  b.swayed = s.tick;
  b.sway = clamp((b.sway ?? 0) + (out ? -SWAY : SWAY), -0.6, 0.6);
  b.heat = clamp(b.heat + (out ? -SWAY : SWAY), 0, 1);
  if (out && b.go !== undefined) {
    if (b.heat < STAY) { standDown(s, w, b); return { ok: true, message: `${upperFirst(inText(s, c))} takes ${fmtMoney(cost)} and pulls its army back.` }; }
    b.go += 3;
    return { ok: true, message: `${upperFirst(inText(s, c))} takes the money and waits three more weeks, but its army stays on the border.` };
  }
  // a friend that has made up its mind sets out at once
  if (!out && b.go === undefined && b.heat >= BRINK) { b.go = s.tick + 4; return { ok: true, message: `${upperFirst(inText(s, c))} will fight beside you: its army is ready in four weeks.` }; }
  return { ok: true, message: out ? `${upperFirst(inText(s, c))} takes the money and calms down.` : `${upperFirst(inText(s, c))} listens. ${b.go !== undefined ? 'Its army is on the way.' : 'It is not ready to fight yet.'}` };
}


// ------------------------------------------------------------------ before the first shot
export interface WhoComes { /** sworn to help the target, strongest first */ sworn: CountryId[]; /** great powers who care about it */ powers: CountryId[]; /** who would use the moment against the attacker */ against: CountryId[]; /** who might strike the target too */ beside: CountryId[] }
/** Who would probably come if `a` attacked `d` today: read from the same rules that decide it later. */
export function whoComes(s: GameState, geo: Geo, a: CountryId, d: CountryId): WhoComes {
  const w: War = { id: s.nextWarId, name: '', attackers: [a], defenders: [d], start: s.tick, fronts: [], casualties: {}, gained: {}, lost: {}, startProvs: { [a]: s.countries[a].provinces.length, [d]: s.countries[d].provinces.length } };
  const byPower = (x: CountryId, y: CountryId) => strength(s.countries[y]) - strength(s.countries[x]) || x - y;
  const sworn = s.settings.defensiveAlliances ? [...new Set([...alliesOf(s, d), ...guarantorsOf(s, d)])].filter((x) => x !== a && s.countries[x].alive && !hasAlliance(s, x, a)).sort(byPower) : [];
  const powers = protectorsOf(s, w, d).map((p) => p.f).filter((x) => x !== a && isMajor(s, x) && !sworn.includes(x));
  const near = outsiders(s, geo, w).filter((x) => x !== s.player && !sworn.includes(x)).map((x) => ({ x, p: pullOf(s, geo, w, x) })).filter((q) => q.p && q.p.heat >= WATCH).sort((q, r) => r.p!.heat - q.p!.heat || q.x - r.x);
  // the members of a pact against the player stand by each other (league.ts)
  if (a === s.player && inLeague(s, d)) for (const m of leagueOf(s)!.members) if (m.c !== d && !sworn.includes(m.c) && !isAtWar(s, m.c)) sworn.push(m.c);
  return { sworn, powers, against: near.filter((q) => q.p!.side === 1).map((q) => q.x), beside: near.filter((q) => q.p!.side === 0).map((q) => q.x) };
}
