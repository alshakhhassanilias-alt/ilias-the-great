/**
 * A pact against you. No single country dares to attack a strong one, so they do it together, and in the open.
 *
 *   three of them meet           each has a reason of its own (`willOf`), and you can take that reason away (`actWoo`)
 *   for two years they grow      others join, and they work on your friends until those are no longer sure (`doubts`)
 *   they meet again              the date is known. Their sum decides (`leagueSums`): at NEED or more they attack you, or
 *                                a friend of yours they can reach (`aim`). Below it they close their markets to you, and
 *                                meet again every year, a little surer each time (LAST meetings in all)
 *
 * With fewer than three members it is over. Attack one of them, and the others fight you.
 * plots.ts is for a country that one neighbour could beat; this is for the others. The words are in leaguecards.ts.
 */
import type { Geo } from './geo';
import type { Country, CountryId, GameState } from './types';
import type { ActionResult } from './actions';
import { fund } from './actions';
import { hash01, nextRand } from './rng';
import { clamp, fmtMoney } from './util';
import { inText, logEvent, namesOf, upperFirst } from './log';
import { hasTown, placeName } from './places';
import { strength } from './military';
import { isMajor } from './drama';
import { assessAttack } from './ai';
import { canReach } from './standoff';
import { claimNow, feudBetween } from './feuds';
import { grudgeScore } from './leaders';
import { aggOf } from './coalitions';
import { addRelation, alliesOf, areAtWar, getRelation, getTreaty, guarantorsOf, hasAlliance, isAtWar, sanctionLevel, warBetween } from './relations';
import { applyTreaty, imposeSanction, liftSanction } from './diplomacy';
import { canDeclareWar, declareWar } from './war';
import { enterWar } from './spread';
import { pushInbox } from './events';
import { addPC, sway } from './domestic';
import { addArms } from './agency';
import { NEED, goalOf, pace, partners, resting, suspects, type Reason, type Sums } from './plots';
import { LEAGUE_DEED } from './leaguecards';

export type LeagueWhy = 'hate' | 'fear' | 'feud' | 'claim' | 'grudge' | 'wars' | 'sanctions' | 'rival';
export type LeagueDeed = 'talked' | 'mocked' | 'gave' | 'refused' | 'guard' | 'rally';
export type LeagueEnd = 'war' | 'friend' | 'apart' | 'home';
export interface LeagueMember { c: CountryId; since: number; /** how far you have talked it round (it wears off) */ calm?: number }
export interface League {
  id: number; name: string; lead: CountryId; set: number;
  /** the week they meet, and how many times they have met */
  go: number; met: number;
  members: LeagueMember[];
  /** your friends they have been working on */
  doubts: { c: CountryId; is: 'asked' | 'out' | 'firm' }[];
  /** whom they would attack: you, or a friend of yours */
  aim: CountryId;
  deeds: LeagueDeed[];
  /** the week of their next move, and the week your diplomats are free again */
  move: number; busy?: number;
  shut?: number; asked?: boolean; eve?: boolean;
  /** those you have talked out of it: how far, and when they left */
  gone: { c: CountryId; calm: number; tick: number }[];
}
export interface Leagues { next: number; seq: number; cur?: League; hist: { name: string; lead: CountryId; end: LeagueEnd; tick: number }[] }

export const JOIN = 34, LEAVE = 22, FEW = 3, LAST = 4;
const MOST = 7;
/** A move by your diplomats takes them this long; what it costs. */
export const WOO_WAIT = 8, WOO_PC = 6, WOO_PAY = 0.002, HOLD_PAY = 0.002;

export const leagueOf = (s: GameState): League | undefined => s.leagues?.cur;
export const inLeague = (s: GameState, x: CountryId) => !!leagueOf(s)?.members.some((m) => m.c === x);
const N = (s: GameState, id: CountryId) => upperFirst(inText(s, id));
const S = (s: GameState, id: CountryId) => strength(s.countries[id]);
const times = (v: number) => (v >= 9.5 ? `${Math.round(v)}` : v.toFixed(1).replace('.0', ''));
const months = (w: number) => { const m = Math.max(1, Math.round(w / 4.35)); return m === 1 ? 'a month' : `${m} months`; };

// ------------------------------------------------------------------ why a country would be in it
export interface Will { v: number; why: LeagueWhy; text: string }
/** How much a country wants to be in a pact against you, 0..100, and the biggest of its reasons. */
export function willOf(s: GameState, x: CountryId, L = leagueOf(s)): Will {
  const P = s.countries[s.player], X = s.countries[x], rel = getRelation(s, x, P.id), f = feudBetween(s, x, P.id), t = getTreaty(s, x, P.id);
  const near = X.region === P.region || P.provinces.length > 0 && !!f, big = strength(P) / Math.max(1, strength(X));
  const l: [LeagueWhy, number, string][] = [
    ['hate', Math.min(40, Math.max(0, -rel) * 0.45), 'It cannot stand you'],
    ['fear', clamp(9 * Math.log2(Math.max(1, big)), 0, 26) * (near ? 1 : 0.4), 'It is afraid of your army'],
    ['feud', 26 * (f?.heat ?? 0), `You are quarrelling over ${f?.about ?? 'old wounds'}`],
    ['claim', 22 * claimNow(s, x, P.id), 'It says that some of your land is its own'],
    ['grudge', Math.min(18, grudgeScore(s, x, P.id) / 4), 'It has not forgiven you'],
    ['wars', Math.min(30, 0.4 * aggOf(s, P.id)), 'It has watched your wars, and thinks that it is next'],
    ['rival', isMajor(s, x) && rel < 10 && (near ? big < 12 : big < 2.5) ? 15 : 0, 'It wants no other great power beside it'],
    ['sanctions', 9 * sanctionLevel(s, P.id, x), 'You have put it under sanctions'],
  ];
  const top = l.reduce((a, b) => (b[1] > a[1] ? b : a));
  const m = L?.members.find((y) => y.c === x), calm = m?.calm ?? L?.gone.find((y) => y.c === x)?.calm ?? 0;
  const v = l.reduce((a, b) => a + b[1], 0) - 0.6 * Math.max(0, rel) - (t?.nap ? 12 : 0) - (t?.trade ? 5 : 0) - (t?.coop ? 10 : 0) - (X.gov === 'D' ? 5 : 0)
    + (L && L.lead !== x ? 0.12 * getRelation(s, x, L.lead) : 0) - calm;
  return { v: Math.round(clamp(v, 0, 100)), why: top[0], text: top[2] };
}
const able = (s: GameState, x: CountryId) => {
  const X = s.countries[x];
  return X.alive && !X.isPlayer && !partners(s, x, s.player) && !areAtWar(s, x, s.player) && X.eco.stability > 25 && (S(s, x) > 0.03 * S(s, s.player) || isMajor(s, x));
};
const stands = (s: GameState, x: CountryId, lead: CountryId) => x === lead || (getRelation(s, x, lead) > -20 && !areAtWar(s, x, lead) && !((feudBetween(s, x, lead)?.heat ?? 0) > 0.5));

// ------------------------------------------------------------------ their sum
/** Those of them whose army can get there. The others send money. */
export function fighters(s: GameState, geo: Geo, L: League, to = L.aim): CountryId[] {
  const all = L.members.map((m) => m.c).filter((x) => !isAtWar(s, x) && !hasAlliance(s, x, to)), near = all.filter((x) => canReach(s, geo, x, to));
  // whoever has a border with you lets the armies of the others through
  const road = near.some((x) => borders(s, geo, x, to));
  return all.filter((x) => near.includes(x) || (road && (isMajor(s, x) || s.countries[x].region === s.countries[to].region)));
}
const borders = (s: GameState, geo: Geo, x: CountryId, to: CountryId) => s.countries[to].provinces.some((p) => geo.adj[p].some((q) => s.owner[q] === x));
/** Your friends, strongest first, and whether they would come. */
export function friendsOf(s: GameState, L: League): { c: CountryId; is: 'sure' | 'asked' | 'out' | 'firm' }[] {
  return [...new Set([...alliesOf(s, s.player), ...guarantorsOf(s, s.player)])].filter((x) => x !== L.aim && s.countries[x].alive && !hasAlliance(s, x, L.lead))
    .sort((a, b) => S(s, b) - S(s, a) || a - b).map((c) => ({ c, is: L.doubts.find((d) => d.c === c)?.is ?? 'sure' }));
}
export function leagueSums(s: GameState, geo: Geo, L: League, to = L.aim): Sums {
  const c = s.countries[s.player], T = s.countries[to], me = to === c.id, list: Reason[] = [], n = L.members.length;
  const add = (k: string, v: number, text: string) => { const r = Math.round(v); if (r) list.push({ k, v: r, text }); };
  const F = fighters(s, geo, L, to);
  add('want', Math.min(48, 28 + 3 * n), `${n} countries want to see you smaller`);
  if (!F.length) add('far', -40, `None of their armies can reach ${me ? 'you' : inText(s, to)}`);
  const reach = (x: CountryId) => { const a = assessAttack(s, geo, s.countries[x], T); return a.mine * a.supply; };
  const theirs = F.reduce((t, x) => t + (x === L.lead ? 1 : 0.8) * reach(x), 0), ready = (x: Country) => strength(x) * 1.2 * (0.6 + 0.4 * x.mil.readiness);
  const pals = friendsOf(s, L), sworn = new Set(alliesOf(s, c.id));
  const help = pals.reduce((t, p) => t + (p.is === 'out' ? 0 : p.is === 'firm' ? 0.65 : p.is === 'asked' ? 0.2 : 0.35) * (sworn.has(p.c) ? 1 : 0.5) * S(s, p.c), 0);
  const ours = Math.max(1, me ? ready(c) : ready(T) + 0.25 * ready(c)) + (me ? 1 : 0.7) * help, R = theirs / ours;
  const we = me ? (help > 0.1 * ours ? 'you and the friends they expect to come' : 'you') : `${inText(s, to)} and everybody they expect to come`;
  if (F.length) add('army', clamp(30 * Math.log2(Math.max(0.01, R)), -60, 40), R >= 1 ? `Together their armies are ${times(R)} times as strong as ${we}` : `${upperFirst(we)} are ${times(1 / R)} times as strong as they are`);
  if (n - F.length > 0) add('money', Math.min(8, 2 * (n - F.length)), n - F.length === 1 ? 'One of them would send money and weapons' : `${n - F.length} of them would send money and weapons`);
  const theirBomb = F.some((x) => s.countries[x].mil.nuclear);
  if (c.mil.nuclear) add('bomb', me ? (theirBomb ? -15 : -40) : -18, me ? (theirBomb ? 'You have nuclear weapons, but so do they' : 'You have nuclear weapons') : 'You have nuclear weapons, but it would not be your land that burns');
  if (!me) add('friend', 8, `They do not believe that you would go to war for ${inText(s, to)}`);
  if (isAtWar(s, c.id)) add('busy', 15, 'Your army is busy with another war'); else if (c.mil.exhaustion > 0.3) add('tired', 8, 'Your army is worn out');
  if (c.eco.stability < 40) add('split', 8, 'Your country is divided'); else if (c.eco.stability >= 75) add('one', -4, 'Your country stands together');
  add('time', Math.min(20, (s.tick - L.set) / 11), `They have been preparing for ${months(s.tick - L.set)}`);
  const A = s.countries[L.lead], temper = 14 * (A.ai.aggression - 0.45) - 8 * A.ai.caution;
  add('temper', temper, temper > 0 ? `The leader of ${inText(s, L.lead)} likes a gamble` : `The leader of ${inText(s, L.lead)} is careful`);
  if (A.gov === 'D') add('voters', -16, `The voters of ${inText(s, L.lead)} do not want a war`);
  if (A.mil.exhaustion > 0.2) add('worn', -8, `The army of ${inText(s, L.lead)} is worn out`);
  const DID: Record<LeagueDeed, string> = {
    talked: 'You have listened to them', mocked: 'You have laughed at them on television', gave: 'You have given them what they asked for', refused: 'You have thrown their letter away',
    guard: 'Your army is standing ready', rally: 'Your friends have shown themselves beside you',
  };
  for (const d of L.deeds) add(d, LEAGUE_DEED[d], DID[d]);
  return { list, total: clamp(list.reduce((t, x) => t + x.v, 0), 0, 100) };
}
/** Whom would they go for: you, or the friend of yours they could take most easily? */
function chooseAim(s: GameState, geo: Geo, L: League): CountryId {
  const near = new Set<CountryId>();
  for (const m of L.members) for (const p of s.countries[m.c].provinces) for (const q of geo.adj[p]) near.add(s.owner[q]);
  // a friend in a big alliance is safe for as long as the strongest of that alliance would come
  const big = friendsOf(s, L), open = big.slice(0, 2).some((f) => f.is === 'out');
  const pals = alliesOf(s, s.player).filter((x) => (open || alliesOf(s, x).length < 10) && near.has(x) && !inLeague(s, x) && !s.countries[x].mil.nuclear && !hasAlliance(s, x, L.lead) && getRelation(s, x, L.lead) < 15).slice(0, 8);
  let best = s.player, v = leagueSums(s, geo, L, s.player).total + 8; // they would rather have you
  for (const x of pals) { if (!fighters(s, geo, L, x).some((y) => canDeclareWar(s, y, x).ok)) continue; const t = leagueSums(s, geo, L, x).total; if (t > v) { v = t; best = x; } }
  return best;
}

// ------------------------------------------------------------------ how it begins and ends
const news = (s: GameState, L: League, text: string, kind: 'danger' | 'war' | 'peace' | 'diplo', who: CountryId[] = [L.lead], big = true) =>
  logEvent(s, text, kind, [s.player, ...who], true, { ...(big ? { big: true } : {}), prov: s.countries[who[0]].capital, story: `league:${L.id}` });

/** Everybody who would come, and who would call them together. */
export function founders(s: GameState): { lead: CountryId; list: CountryId[] } | null {
  const all = s.countries.filter((x) => able(s, x.id)).map((x) => ({ c: x.id, w: willOf(s, x.id).v })).filter((x) => x.w >= JOIN - 4);
  // the strong ones make the others believe in it
  const pull = (x: { c: CountryId; w: number }) => x.w * Math.pow(S(s, x.c), 0.4) * (isAtWar(s, x.c) ? 0.6 : 1);
  const best = [...all].sort((a, b) => pull(b) - pull(a) || a.c - b.c);
  for (const { c: lead } of best.slice(0, 4)) {
    const list = all.filter((x) => x.c !== lead && stands(s, x.c, lead)).sort((a, b) => pull(b) - pull(a) || a.c - b.c).map((x) => x.c);
    if (list.length >= FEW - 1) return { lead, list: [lead, ...list] };
  }
  return null;
}
export function startLeague(s: GameState, geo: Geo): League | null {
  const Q = (s.leagues ??= { next: s.tick, seq: 0, hist: [] });
  if (Q.cur) return null;
  const f = founders(s);
  if (!f) return null;
  const cap = s.countries[f.lead].capital, id = Q.seq + 1;
  const L: League = {
    id, name: `the ${hasTown(cap) ? placeName(cap).split(',')[0] : s.countries[f.lead].name} Pact`, lead: f.lead, set: s.tick, go: s.tick + Math.round((84 + 24 * hash01('league', s.settings.seed, s.tick)) * Math.sqrt(pace(s))), met: 0,
    members: f.list.slice(0, FEW).map((c) => ({ c, since: s.tick })), doubts: [], aim: s.player, deeds: [], move: s.tick + 12, gone: [],
  };
  Q.cur = L; Q.seq = id;
  L.aim = chooseAim(s, geo, L);
  for (const a of L.members) for (const b of L.members) if (a.c < b.c) addRelation(s, a.c, b.c, 10);
  addArms(s, L.lead, 0.06);
  news(s, L, `${upperFirst(namesOf(s, L.members.map((m) => m.c)))} sign a pact against you. It is called ${L.name}.`, 'danger', L.members.map((m) => m.c));
  pushInbox(s, 'league_born', { n: L.lead, q: L.id, m: L.members[1].c, o: L.members[2].c }, 10);
  return L;
}
export function endLeague(s: GameState, end: LeagueEnd) {
  const Q = s.leagues, L = Q?.cur;
  if (!Q || !L) return;
  delete Q.cur;
  Q.hist = [...Q.hist, { name: L.name, lead: L.lead, end, tick: s.tick }].slice(-8);
  Q.next = s.tick + Math.round((end === 'war' || end === 'friend' ? 300 : 210) * pace(s) * (0.8 + 0.5 * hash01('leaguenext', s.settings.seed, L.id)));
  s.inbox = s.inbox.filter((x) => !x.id.startsWith('league_'));
}
/** They open their markets to you again, those who had closed them for the pact. */
function reopen(s: GameState, L: League) {
  if (L.shut !== undefined) for (const m of [...L.members, ...L.gone]) if ((s.stats[`sanc:${m.c}>${s.player}`] ?? -1) >= L.shut) liftSanction(s, m.c, s.player);
}
function fallApart(s: GameState, L: League, end: 'apart' | 'home') {
  const c = s.countries[s.player], left = L.members.map((m) => m.c);
  news(s, L, end === 'apart'
    ? `${upperFirst(L.name)} is no more. ${left.length ? `Only ${namesOf(s, left)} ${left.length > 1 ? 'were' : 'was'} left at the table.` : 'Nobody came to the last meeting.'} You have taken it apart, one country after another.`
    : `The members of ${L.name} have met, counted, and gone home. They did not even take a photograph.`, 'peace');
  reopen(s, L);
  c.eco.stability = clamp(c.eco.stability + 4, 0, 100); c.reputation = clamp(c.reputation + 3, 0, 100);
  if (c.politics) addPC(s, end === 'apart' ? 12 : 6);
  endLeague(s, end);
}
/** One of them leaves. */
function quit(s: GameState, L: League, x: CountryId, text: string) {
  const m = L.members.find((y) => y.c === x);
  if (!m) return;
  L.members = L.members.filter((y) => y.c !== x);
  L.gone = [...L.gone.filter((y) => y.c !== x), { c: x, calm: m.calm ?? 0, tick: s.tick }];
  news(s, L, text, 'peace', [x], false);
  if (L.members.length < FEW) { fallApart(s, L, 'apart'); return; }
  if (x === L.lead) {
    L.lead = [...L.members].sort((a, b) => S(s, b.c) - S(s, a.c) || a.c - b.c)[0].c;
    news(s, L, `${N(s, L.lead)} takes the chair of ${L.name}.`, 'diplo', [L.lead], false);
  }
}

// ------------------------------------------------------------------ the day they meet
function attack(s: GameState, geo: Geo, L: League): boolean {
  const c = s.countries[s.player], T = L.aim, me = T === c.id, F = fighters(s, geo, L, T);
  const first = F.includes(L.lead) ? L.lead : F.sort((a, b) => S(s, b) - S(s, a) || a - b)[0];
  if (first === undefined) return false;
  const r = declareWar(s, geo, first, T, me ? `the members of ${L.name} have voted for it` : `it is a friend of ${s.countries[c.id].name}`), w = warBetween(s, first, T);
  if (!r.ok || !w) return false;
  for (const x of F) if (x !== first && !isAtWar(s, x)) enterWar(s, w, x, 0, T, 'chance', `The members of ${L.name} had agreed on the hour.`);
  for (const m of L.members) if (!F.includes(m.c) && !isAtWar(s, m.c)) {
    const X = s.countries[m.c], A = s.countries[first];
    A.mil.equipArmy += Math.min(0.002 * X.eco.gdp, 0.03 * A.eco.gdp);
    if (sanctionLevel(s, m.c, c.id) === 0) imposeSanction(s, m.c, c.id, 1);
  }
  if (me) {
    const p = goalOf(s, geo, first), known = L.deeds.includes('guard');
    if (known) (w.gar ??= {})[`${c.id}:${p}`] = 0.85;
    (w.offs ??= []).push({ by: first, prov: p, set: s.tick - 10, go: s.tick, blow: 0, won: 0, seen: true });
    (s.plots ??= { next: s.tick, seq: 0, hist: [] }).aim = { w: w.id, by: first, n: clamp(Math.round(c.provinces.length * 0.14) + 1, 2, 6) };
    news(s, L, `${upperFirst(L.name)} has voted for war. Before it is light, ${namesOf(s, F)} ${F.length > 1 ? 'attack' : 'attacks'} you.`, 'war', F);
  } else news(s, L, `${upperFirst(L.name)} has voted for war, and not against you: ${namesOf(s, F)} ${F.length > 1 ? 'attack' : 'attacks'} your friend ${inText(s, T)}. They want to see whether you come.`, 'war', F);
  endLeague(s, me ? 'war' : 'friend');
  return true;
}
function meet(s: GameState, geo: Geo, L: League) {
  L.met++; delete L.eve;
  const t = leagueSums(s, geo, L).total;
  if (t >= NEED && attack(s, geo, L)) return;
  if (L.met >= LAST || (L.members.length <= FEW && t < 15)) { fallApart(s, L, 'home'); return; }
  L.go = s.tick + 52; L.move = s.tick + 8; delete L.asked;
  L.deeds = L.deeds.filter((d) => d === 'gave' || d === 'refused'); // (last year's parade impresses nobody)
  s.inbox = s.inbox.filter((x) => !x.id.startsWith('league_'));
  if (L.shut !== undefined) {
    for (const m of L.members) if (sanctionLevel(s, m.c, s.player) < 2) imposeSanction(s, m.c, s.player, 2);
    news(s, L, `${upperFirst(L.name)} has met again. It still does not dare to attack you, and nobody has gone home. In a year they will count once more.`, 'danger');
    return;
  }
  L.shut = s.tick;
  for (const m of L.members) if (sanctionLevel(s, m.c, s.player) === 0) imposeSanction(s, m.c, s.player, m.c === L.lead ? 2 : 1);
  news(s, L, `${upperFirst(L.name)} does not dare to attack you. It closes its markets to you instead, and will meet again in a year.`, 'danger');
  pushInbox(s, 'league_shut', { n: L.lead, q: L.id }, 10);
}

// ------------------------------------------------------------------ what they do in between
/** How likely a friend is to say yes to them, if you do nothing. */
export const swayed = (s: GameState, x: CountryId, L: League) => clamp(0.6 - getRelation(s, x, s.player) / 170 + 0.1 * (L.members.length - 3) + Math.max(0, getRelation(s, x, L.lead)) / 200, 0.2, 0.9);
function nextMove(s: GameState, L: League) {
  L.move = s.tick + 11 + Math.floor(6 * nextRand(s));
  const full = s.inbox.length >= 4, r = nextRand(s);
  // the friends who count: the few whose going would change the sum
  const pals = friendsOf(s, L), top = pals.length ? S(s, pals[0].c) : 0, easy = pals.filter((p) => p.is === 'sure' && S(s, p.c) > 0.12 * top && getRelation(s, p.c, s.player) < 92).slice(0, 4);
  if (!full && easy.length && L.doubts.length < 4 && r < 0.5) {
    const p = easy[Math.floor(nextRand(s) * Math.min(2, easy.length))];
    L.doubts = [...L.doubts, { c: p.c, is: 'asked' }];
    pushInbox(s, 'league_friend', { n: L.lead, f: p.c, q: L.id, v: (L.id + L.doubts.length) % 5 }, 8);
    return;
  }
  if (L.members.length < MOST && r < 0.85) {
    const x = s.countries.filter((k) => able(s, k.id) && !inLeague(s, k.id) && stands(s, k.id, L.lead) && !L.gone.some((g) => g.c === k.id && s.tick - g.tick < 40))
      .map((k) => ({ c: k.id, w: willOf(s, k.id) })).filter((k) => k.w.v >= JOIN).sort((a, b) => b.w.v * Math.log(S(s, b.c)) - a.w.v * Math.log(S(s, a.c)) || a.c - b.c)[0];
    if (x) {
      const old = L.gone.find((g) => g.c === x.c);
      L.gone = L.gone.filter((g) => g.c !== x.c);
      L.members = [...L.members, { c: x.c, since: s.tick, ...(old ? { calm: old.calm } : {}) }];
      news(s, L, `${N(s, x.c)} ${old ? 'is back in' : 'joins'} ${L.name} against you. ${x.w.text.replace(/^You are quarrelling/, 'The two of you are quarrelling')}.`, 'danger', [x.c], isMajor(s, x.c));
      return;
    }
  }
  if (!full && !L.asked && s.tick - L.set > 20) { L.asked = true; pushInbox(s, 'league_ask', { n: L.lead, q: L.id, v: askKind(s, L), m: L.id + L.met }, 9); }
}
/** 0: lift your sanctions on them; 1: send part of your army home; 2: pay for what you have done to them. */
function askKind(s: GameState, L: League): number {
  if (L.members.some((m) => sanctionLevel(s, s.player, m.c) > 0)) return 0;
  return (L.id + L.met) % 2 ? 1 : 2; // (never the same wish twice in a row)
}
export function stepLeague(s: GameState, geo: Geo) {
  const c = s.countries[s.player];
  if (!c.alive || s.settings.randomEvents === false) return;
  const Q = (s.leagues ??= { next: s.tick + Math.round((44 + 60 * hash01('league1', s.settings.seed, s.player)) * pace(s)), seq: 0, hist: [] });
  const out = !!s.legacy && s.settings.mode === 'legacy' && s.legacy.status !== 'office';
  const L = Q.cur;
  if (!L) {
    if (out || s.tick < Q.next || s.tick % 4 !== 0 || isAtWar(s, c.id) || resting(s) || s.plots?.aim || s.plots?.cur?.kind === 'war' || s.inbox.length > 3) return;
    // (one neighbour who could do it alone will do it alone: plots.ts)
    if (nextRand(s) < 0.3 && !suspects(s, geo).some((x) => x.plot.kind === 'war')) startLeague(s, geo);
    return;
  }
  if (out) { endLeague(s, 'home'); return; }
  // what you talked them into wears off
  for (const m of [...L.members, ...L.gone]) if (m.calm) m.calm = Math.max(0, m.calm - 0.15);
  L.doubts = L.doubts.filter((d) => s.countries[d.c].alive && (hasAlliance(s, d.c, c.id) || guarantorsOf(s, c.id).includes(d.c)));
  if (s.tick % 4 === 0) {
    for (const m of [...L.members]) {
      if (leagueOf(s) !== L) return;
      if (!s.countries[m.c].alive || partners(s, m.c, c.id)) quit(s, L, m.c, `${N(s, m.c)} is no longer in ${L.name}.`);
      else if (areAtWar(s, m.c, c.id)) quit(s, L, m.c, `${N(s, m.c)} did not wait for ${L.name}: it is at war with you already.`);
      else if (willOf(s, m.c).v < LEAVE) quit(s, L, m.c, `${N(s, m.c)} leaves ${L.name}. Its chair is carried out of the room.`);
    }
    if (leagueOf(s) !== L) return;
    L.aim = chooseAim(s, geo, L);
  }
  // five weeks before the day everything lies on your desk
  if (!L.eve && L.go - s.tick <= 5) { L.eve = true; openLeague(s); }
  if (s.tick >= L.go) { meet(s, geo, L); return; }
  if (s.tick >= L.move && L.go - s.tick > 7) nextMove(s, L);
}
/** Put the pact on your desk (again): who is in it, their sum, and what you can do. */
export function openLeague(s: GameState): number | null {
  const L = leagueOf(s);
  if (!L) return null;
  const old = s.inbox.find((x) => x.id === 'league_desk');
  return old ? old.uid : pushInbox(s, 'league_desk', { n: L.lead, q: L.id }, Math.max(2, L.go - s.tick))?.uid ?? null;
}

// ------------------------------------------------------------------ what you can do about each of them
export interface Woo { label: string; price: string; calm: number; /** its will afterwards */ then: number; no?: string }
const free = (s: GameState, L: League) => (L.busy !== undefined && L.busy > s.tick ? `Your diplomats are busy for ${L.busy - s.tick} more week${L.busy - s.tick > 1 ? 's' : ''}` : (s.countries[s.player].politics?.pc ?? 99) < WOO_PC ? `Needs ${WOO_PC} political capital` : undefined);
/** The one thing that would help with this country: it depends on why it is there. */
export function wooOf(s: GameState, x: CountryId): Woo | null {
  const L = leagueOf(s); if (!L || !inLeague(s, x)) return null;
  const c = s.countries[s.player], w = willOf(s, x), t = getTreaty(s, x, c.id), no = free(s, L), pc = `${WOO_PC} capital`;
  const rel = getRelation(s, x, c.id), at = (r: number) => Math.min(40, Math.max(0, -r) * 0.45) - 0.6 * Math.max(0, r), warm = (n: number) => at(rel) - at(Math.min(100, rel + n));
  let o: Omit<Woo, 'then'>, extra = 0;
  if (sanctionLevel(s, c.id, x) > 0) { o = { label: 'Lift your sanctions', price: pc, calm: 6 }; extra = 9 * sanctionLevel(s, c.id, x) + warm(8); }
  else if (w.why === 'fear' && !t?.nap) { o = { label: 'Promise in writing to leave it alone', price: pc, calm: 6 }; extra = 12 + warm(6); }
  else if ((w.why === 'feud' || w.why === 'claim') && (feudBetween(s, x, c.id)?.heat ?? 0) > 0.15) { const f = feudBetween(s, x, c.id)!; o = { label: `Give way over ${f.about}`, price: `${pc} · nationalists −6`, calm: 8 }; extra = 26 * Math.min(0.4, f.heat) + warm(6); }
  else { o = { label: 'Pay for a better mood', price: `${fmtMoney(WOO_PAY * c.eco.gdp)} · ${pc}`, calm: 12 }; extra = warm(8); }
  if (x === L.lead) o.calm /= 2; // whoever sits in the chair does not get up so easily
  return { ...o, then: Math.max(0, Math.round(w.v - o.calm - extra)), ...(no ? { no } : {}) };
}
export function actWoo(s: GameState, x: CountryId): ActionResult {
  const L = leagueOf(s), o = wooOf(s, x), c = s.countries[s.player];
  if (!L || !o) return { ok: false, message: 'It is not in the pact' };
  if (o.no) return { ok: false, message: o.no };
  const f = feudBetween(s, x, c.id);
  if (o.label.startsWith('Pay')) { const p = fund(s, c.id, WOO_PAY * c.eco.gdp, `A gift to ${s.countries[x].name}`); if (!p.ok) return p; addRelation(s, x, c.id, 8); }
  else if (o.label.startsWith('Lift')) liftSanction(s, c.id, x);
  else if (o.label.startsWith('Promise')) applyTreaty(s, c.id, x, 'nap', true);
  else if (f) { f.heat = Math.max(0, f.heat - 0.4); addRelation(s, x, c.id, 6); sway(c, 'nationalists', -6); }
  if (c.politics) c.politics.pc = clamp(c.politics.pc - WOO_PC, 0, 100);
  L.busy = s.tick + WOO_WAIT;
  const m = L.members.find((y) => y.c === x)!;
  m.calm = (m.calm ?? 0) + o.calm;
  const v = willOf(s, x).v;
  if (v < LEAVE) { quit(s, L, x, `${N(s, x)} leaves ${L.name}. Its chair is carried out of the room.`); return { ok: true, message: `${N(s, x)} leaves the pact.` }; }
  return { ok: true, message: `${N(s, x)} is less keen now: ${v} in 100. Under ${LEAVE} it leaves.` };
}
export const holdPrice = (s: GameState) => `${fmtMoney(HOLD_PAY * s.countries[s.player].eco.gdp)} · ${WOO_PC} capital`;
export const holdNo = (s: GameState) => { const L = leagueOf(s); return L ? free(s, L) : 'There is no pact'; };
/** Win back a friend who is no longer sure. */
export function actHold(s: GameState, x: CountryId): ActionResult {
  const L = leagueOf(s), c = s.countries[s.player], d = L?.doubts.find((y) => y.c === x);
  if (!L || !d) return { ok: false, message: 'Nobody has asked them' };
  const no = free(s, L); if (no) return { ok: false, message: no };
  const p = fund(s, c.id, HOLD_PAY * c.eco.gdp, `Aid to ${s.countries[x].name}`); if (!p.ok) return p;
  if (c.politics) c.politics.pc = clamp(c.politics.pc - WOO_PC, 0, 100);
  L.busy = s.tick + WOO_WAIT;
  d.is = 'firm'; addRelation(s, x, c.id, 6);
  s.inbox = s.inbox.filter((i) => !(i.id === 'league_friend' && i.data.f === x));
  return { ok: true, message: `${N(s, x)} will stand by you.` };
}
/** What a member of the pact is up to, for its own page. */
export const pactIntent = (s: GameState, x: CountryId): string | undefined => { const L = leagueOf(s); return !L || !inLeague(s, x) ? undefined : x === L.lead ? `Gathering countries against you in ${L.name}` : `Arming beside the others in ${L.name}, against you`; };
/** Does a friend of yours keep its word when a member of the pact attacks? Added to its chance (war.ts). */
export function doubtOf(s: GameState, x: CountryId, attacker: CountryId): number {
  const L = leagueOf(s), d = L?.doubts.find((y) => y.c === x);
  return !L || !d || !inLeague(s, attacker) ? 0 : d.is === 'out' ? -0.75 : d.is === 'asked' ? -0.15 : 0.35;
}
