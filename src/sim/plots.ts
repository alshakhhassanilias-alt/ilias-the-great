/**
 * Plans against you. One country at a time decides, in secret, to take something from the player.
 *
 *   it prepares for months      a sign or two can be seen from your side of the border (know 1)
 *   it tests you once           men without badges, a drone, a warship: how you answer goes into its sum
 *   you find out                who and why (know 2), then where and when (know 3)
 *   the week comes              it adds up its reasons: at NEED or more it attacks, below that it goes home
 *
 * The sum is `sums()`: a short list of plain reasons, each with a number, the same list the player reads on the card.
 * Nothing else decides. A country that could never win does something else (`kind: 'shadow'`): it cuts rails and pylons
 * until it is found out. An attacker who has what it came for stops and offers peace (`aim`).
 * The words are in plotcards.ts.
 */
import type { Geo } from './geo';
import type { Country, CountryId, GameState, ProvId, War } from './types';
import { hash01, nextRand } from './rng';
import { clamp } from './util';
import { inText, logEvent, upperFirst } from './log';
import { placeName } from './places';
import { strength } from './military';
import { isMajor } from './drama';
import { assessAttack } from './ai';
import { canReach } from './standoff';
import { claimNow, feudBetween } from './feuds';
import { grudgeScore } from './leaders';
import { alliesOf, areAtWar, getRelation, guarantorsOf, hasAlliance, hasGuarantee, hasNap, isAtWar, orgsOf, warBetween, warSideOf } from './relations';
import { canDeclareWar, declareWar, isCoastalProv } from './war';
import { enterWar } from './spread';
import { pushInbox } from './events';
import { addPC } from './domestic';
import { addArms } from './agency';
import { DEED } from './plotcards';

export type PlotWhy = 'claim' | 'feud' | 'grudge' | 'hate' | 'greed' | 'home';
export type Deed = 'guard' | 'shown' | 'warned' | 'shoot' | 'word' | 'silent';
export type PlotEnd = 'war' | 'off' | 'bought' | 'broken' | 'caught' | 'stopped';
export interface Plot {
  id: number; by: CountryId; kind: 'war' | 'shadow'; why: PlotWhy; want: number;
  /** the region it wants, or (shadow) the one it hits */
  prov: ProvId;
  /** who has agreed to come too */
  with: CountryId[];
  set: number; go: number;
  /** what you know: 0 nothing, 1 something odd, 2 who and why, 3 where and when */
  know: 0 | 1 | 2 | 3;
  deeds: Deed[];
  signed?: boolean; tested?: boolean; put?: boolean; hits?: number;
}
export interface Plots {
  next: number; seq: number; cur?: Plot;
  hist: { by: CountryId; kind: Plot['kind']; end: PlotEnd; tick: number }[];
  /** the last week you were at war: a beaten country is left alone for a while */
  war?: number;
  /** the week you last paid somebody to stay at home */
  paid?: number;
  /** a war that began as a plan: what the attacker came for */
  aim?: { w: number; by: CountryId; n: number; got?: number; asked?: number; on?: boolean };
}
/** They attack when their reasons add up to this. */
export const NEED = 50;
const START = 30;
const SECRET = 8;
const PAID_FOR = 260;

export const plotOf = (s: GameState): Plot | undefined => s.plots?.cur;
const N = (s: GameState, id: CountryId) => upperFirst(inText(s, id));
const times = (v: number) => (v >= 9.5 ? `${Math.round(v)}` : v.toFixed(1).replace('.0', ''));

export interface Reason { k: string; v: number; text: string }
export interface Sums { list: Reason[]; total: number }
const WANT: Record<PlotWhy, (s: GameState, by: CountryId) => string> = {
  claim: (s, by) => `${N(s, by)} says that some of your land is its own`,
  feud: (s, by) => { const f = feudBetween(s, by, s.player); return `It wants to end the quarrel over ${f?.about ?? 'old wounds'}`; },
  grudge: () => 'It has not forgiven you',
  hate: () => 'Its leaders hate you, and say so',
  greed: () => 'You have something worth taking',
  home: () => 'It has trouble at home, and a small war would help',
};
export const whyText = (s: GameState, p: Plot) => WANT[p.why](s, p.by);

/** Their whole calculation. The numbers are what decides, and the words are what the player reads. */
export function sums(s: GameState, geo: Geo, p: Plot): Sums {
  const c = s.countries[s.player], A = s.countries[p.by], list: Reason[] = [];
  const add = (k: string, v: number, text: string) => { const r = Math.round(v); if (r) list.push({ k, v: r, text }); };
  add('want', START + p.want, whyText(s, p));
  // armies
  const as = assessAttack(s, geo, A, c);
  const reach = (id: CountryId) => { const x = assessAttack(s, geo, s.countries[id], c); return x.mine * x.supply; };
  const theirs = as.mine * as.supply + p.with.reduce((t, x) => t + 0.8 * reach(x), 0);
  const mine = Math.max(1, strength(c) * 1.2 * (0.6 + 0.4 * c.mil.readiness)), R = theirs / mine;
  const who = p.with.length ? 'Their armies together are' : 'Their army is';
  add('army', clamp(30 * Math.log2(Math.max(0.01, R)), -45, 45), R >= 1 ? `${who} ${times(R)} times as strong as yours` : `Your army is ${times(1 / R)} times as strong as ${p.with.length ? 'theirs together' : 'theirs'}`);
  // friends
  const pals = [...new Set([...alliesOf(s, c.id), ...guarantorsOf(s, c.id)])].filter((x) => x !== p.by && !p.with.includes(x) && !hasAlliance(s, x, p.by)).sort((a, b) => strength(s.countries[b]) - strength(s.countries[a]));
  if (pals.length && as.allies > 0) add('friends', -clamp(30 * Math.log2(1 + as.allies / mine), 1, 60), pals.length === 1 ? `${N(s, pals[0])} has promised to fight for you` : pals.length === 2 ? `${N(s, pals[0])} and ${inText(s, pals[1])} have promised to fight for you` : `${N(s, pals[0])} and ${pals.length - 1} others have promised to fight for you`);
  if (c.mil.nuclear) add('bomb', -50, 'You have nuclear weapons');
  // your state
  if (isAtWar(s, c.id)) add('busy', 15, 'Your army is busy with another war');
  else if (c.mil.exhaustion > 0.3) add('tired', 8, 'Your army is worn out');
  if (c.eco.stability < 40) add('split', 8, 'Your country is divided'); else if (c.eco.stability >= 75) add('one', -4, 'Your country stands together');
  // your record
  const old = [...(s.standoffHist ?? [])].reverse().find((h) => (h.a === c.id || h.b === c.id) && s.tick - h.tick < 208 && (h.end === 'gave_way' || h.end === 'backed_down'));
  if (old) {
    const gave = (old.end === 'gave_way' ? old.b : old.a) === c.id;
    add('record', gave ? 8 : -6, gave ? `You gave way over ${old.about}` : `You did not give way over ${old.about}`);
  }
  if (s.plots?.paid !== undefined && s.tick - s.plots.paid < PAID_FOR) add('paid', 10, 'You have paid to be left alone before');
  if (hasNap(s, c.id, p.by)) add('pact', -8, 'It has signed a pact with you');
  // their state
  if (A.eco.stability < 40 && p.why !== 'home') add('unrest', -8, 'It has trouble at home');
  if (A.mil.exhaustion > 0.2) add('worn', -8, 'Its own army is worn out');
  const temper = 14 * (A.ai.aggression - 0.45) - 8 * A.ai.caution;
  add('temper', temper, temper > 0 ? 'Its leader likes a gamble' : 'Its leader is careful');
  // what you did about it
  if (p.kind === 'war' && !p.deeds.includes('guard') && !p.deeds.includes('shown')) add('secret', SECRET, 'They think that the plan is a secret');
  const at = placeName(p.prov);
  const DID: Record<Deed, string> = {
    guard: `Your soldiers are dug in at ${at}`, shown: 'The whole world has seen the plan', warned: 'They know that you have noticed something',
    shoot: 'You hit back at once when they tested you', word: 'You protested when they tested you', silent: 'You did nothing when they tested you',
  };
  for (const d of p.deeds) add(d, DEED[d], DID[d]);
  return { list, total: clamp(list.reduce((t, x) => t + x.v, 0), 0, 100) };
}

// ------------------------------------------------------------------ who would, and why
/** Partners who share a government table do not plan wars on each other. */
export const partners = (s: GameState, a: CountryId, b: CountryId) => hasAlliance(s, a, b) || orgsOf(s, a).some((o) => o.kind !== 'economic' && o.members.includes(b));
/** `loose`: nobody has had a reason for a long time, so smaller ones will do. */
function motive(s: GameState, c: Country, loose: boolean): { why: PlotWhy; want: number } | null {
  const P = s.countries[s.player], rel = getRelation(s, c.id, P.id), f = feudBetween(s, c.id, P.id), claim = claimNow(s, c.id, P.id), g = grudgeScore(s, c.id, P.id), a = c.ai.aggression;
  if (rel > 25 || partners(s, c.id, P.id)) return null;
  const l: { why: PlotWhy; want: number }[] = [];
  if (claim > (loose ? 0.15 : 0.3)) l.push({ why: 'claim', want: 6 + 14 * claim });
  if (f && f.heat > (loose ? 0.2 : 0.4)) l.push({ why: 'feud', want: 4 + 16 * f.heat });
  if (g > 20) l.push({ why: 'grudge', want: Math.min(16, 4 + g / 8) });
  if (rel < (loose ? -12 : -30)) l.push({ why: 'hate', want: Math.min(14, -rel / 6) });
  // a democracy needs a quarrel; for the others weakness next door can be enough
  if (c.gov !== 'D' && rel < (loose ? 25 : 10)) {
    if (a > (loose ? 0.2 : 0.4) && P.eco.gdp > 0.15 * c.eco.gdp) l.push({ why: 'greed', want: 2 + 8 * a });
    if (c.eco.stability < 48 && a > 0.3) l.push({ why: 'home', want: 8 });
  }
  if (!l.length) return null;
  const m = l.reduce((x, y) => (y.want > x.want ? y : x));
  return { why: m.why, want: Math.round(Math.min(20, m.want * (0.8 + 0.4 * hash01('want', s.settings.seed, c.id))) * (c.gov === 'D' ? 0.7 : 1)) };
}
const fit = (s: GameState, c: Country) => c.alive && !c.isPlayer && !isAtWar(s, c.id) && c.eco.stability > 28 && c.mil.troops > 3000 && c.mil.exhaustion < 0.35 && !areAtWar(s, c.id, s.player);
/** The region it would come for: next to its border (or on the coast), one of the lesser ones, not the capital. */
export function goalOf(s: GameState, geo: Geo, by: CountryId): ProvId {
  const c = s.countries[s.player], near = c.provinces.filter((q) => geo.adj[q].some((r) => s.owner[r] === by));
  const pool = (near.length ? near : c.provinces.filter((q) => isCoastalProv(geo, q))).filter((q) => q !== c.capital);
  if (!pool.length) return near[0] ?? c.capital;
  // (land it calls its own comes first)
  const own = pool.filter((q) => s.core[q] === by);
  const from = own.length ? own : pool;
  return from[Math.floor(hash01('goal', s.settings.seed, by, s.tick) * from.length)];
}
function make(s: GameState, geo: Geo, by: CountryId, kind: Plot['kind'], m: { why: PlotWhy; want: number }, mates: CountryId[] = []): Plot {
  const n = kind === 'war' ? 20 + Math.floor(12 * hash01('plotlen', s.settings.seed, by, s.tick)) : 5;
  return { id: (s.plots?.seq ?? 0) + 1, by, kind, why: m.why, want: m.want, prov: goalOf(s, geo, by), with: mates, set: s.tick, go: s.tick + n, know: 0, deeds: [] };
}
/** Everybody who could be planning something this month, with how likely each is. */
export function suspects(s: GameState, geo: Geo): { plot: Plot; w: number }[] {
  const P = s.countries[s.player], out: { plot: Plot; w: number }[] = [], loose = s.tick - (s.plots?.next ?? s.tick) > 40;
  const all = s.countries.filter((c) => fit(s, c)).map((c) => ({ c, m: motive(s, c, loose) })).filter((x): x is { c: Country; m: { why: PlotWhy; want: number } } => !!x.m);
  const able = all.filter(({ c }) => canReach(s, geo, c.id, P.id) && !(c.mil.nuclear && P.mil.nuclear) && canDeclareWar(s, c.id, P.id).ok);
  for (const { c, m } of able) {
    if (s.tick - (s.stats[`pair:${c.id}>${P.id}`] ?? -9999) < 260) continue;
    let plot = make(s, geo, c.id, 'war', m), t = sums(s, geo, plot).total;
    // not strong enough alone, or simply careful: it looks for company
    const shy = t < NEED + 2;
    if (t >= 22 && (shy || hash01('mate', s.settings.seed, c.id, s.tick) < 0.2)) {
      const mates = able.filter((x) => x.c.id !== c.id && getRelation(s, c.id, x.c.id) > 0).sort((a, b) => strength(b.c) - strength(a.c)).map((x) => x.c.id);
      for (const n of [1, 2]) { if (mates.length < n) break; const q = { ...plot, with: mates.slice(0, n) }, v = sums(s, geo, q).total; if (!shy || v >= NEED + 2 || n === 2) { if (v >= NEED + 2) { plot = q; t = v; } break; } }
    }
    if (t >= NEED + 2) out.push({ plot, w: (t - 40) * (m.want + 4) * (c.gov === 'D' ? 0.4 : 1) });
  }
  // those who cannot win a war hurt you in the dark
  for (const { c, m } of all) {
    if (out.some((x) => x.plot.by === c.id) || m.why === 'greed' || m.why === 'home') continue;
    // a real quarrel, near enough to have one: a neighbour, or a great power that does such things
    const heat = feudBetween(s, c.id, P.id)?.heat ?? 0, close = c.region === P.region || canReach(s, geo, c.id, P.id), rel = getRelation(s, c.id, P.id);
    if (!(heat > 0.35 || m.why === 'claim' || m.why === 'grudge' || rel < -25)) continue;
    if (c.gov === 'D' ? !(close && heat > 0.6) : !(close || isMajor(s, c.id))) continue;
    if (strength(c) < 0.08 * strength(P) && !isMajor(s, c.id)) continue;
    // nobody does it twice in six years
    if (s.plots?.hist.some((h) => h.by === c.id && h.kind === 'shadow' && s.tick - h.tick < 312)) continue;
    out.push({ plot: make(s, geo, c.id, 'shadow', m), w: 6 * m.want });
  }
  return out;
}
/** `by` begins to plan (chosen by the calendar below, or because it wants a war anyway: ai.ts). */
export function startPlot(s: GameState, geo: Geo, by?: CountryId): Plot | null {
  const P = (s.plots ??= { next: s.tick, seq: 0, hist: [] });
  if (P.cur || P.aim || s.leagues?.cur) return null; // (one danger at a time)
  const pool = suspects(s, geo).filter((x) => by === undefined || (x.plot.by === by && x.plot.kind === 'war'));
  if (!pool.length) return null;
  // the last one to try waits its turn
  const last = P.hist.at(-1)?.by, w = (x: { plot: Plot; w: number }) => (x.plot.by === last && pool.length > 1 ? 0.3 : 1) * x.w;
  let r = nextRand(s) * pool.reduce((t, x) => t + w(x), 0), pick = pool[0];
  for (const x of pool) { r -= w(x); if (r <= 0) { pick = x; break; } }
  P.cur = pick.plot;
  P.seq = pick.plot.id;
  if (P.cur.kind === 'war') addArms(s, P.cur.by, 0.06);
  return P.cur;
}

/** You are at war, or have just come out of one: nobody starts another for two years. */
export const resting = (s: GameState) => s.plots?.war !== undefined && s.tick - s.plots.war < 110 * pace(s);

// ------------------------------------------------------------------ how it ends
export const pace = (s: GameState) => (s.settings.difficulty === 'easy' ? 1.5 : s.settings.difficulty === 'hard' ? 0.7 : 1) / clamp(s.settings.aggression, 0.4, 2);
export function endPlot(s: GameState, end: PlotEnd) {
  const P = s.plots, p = P?.cur;
  if (!P || !p) return;
  delete P.cur;
  P.hist = [...P.hist, { by: p.by, kind: p.kind, end, tick: s.tick }].slice(-12);
  P.next = s.tick + Math.round((end === 'war' ? 150 : end === 'bought' ? 140 : p.kind === 'shadow' ? 120 : 84) * pace(s) * (0.8 + 0.6 * hash01('plotnext', s.settings.seed, p.id)));
  s.inbox = s.inbox.filter((x) => !x.id.startsWith('plot_'));
  if (end === 'bought') P.paid = s.tick;
}
const note = (s: GameState, p: Plot, text: string, kind: 'danger' | 'war' | 'peace' | 'diplo', big = true) => logEvent(s, text, kind, [p.by, s.player], true, { ...(big ? { big: true } : {}), prov: p.prov, story: `plot:${p.id}` });
/** Why they went home, in one sentence each. */
const HOME: Record<string, string> = {
  army: 'Your army was simply too strong.', friends: 'They counted your friends.', bomb: 'Nobody could tell them what you would do with your bomb.', guard: 'Your trenches were already full.',
  shown: 'It is hard to surprise somebody on the front page.', shoot: 'They remembered how quickly you shot back.', unrest: 'They had trouble enough at home.', worn: 'Their own army was too tired.',
  temper: 'In the end nobody dared to give the order.', pact: 'Somebody took the pact out of a drawer, and read it.', one: 'They had hoped to find a divided country.', record: 'They remembered that you do not give way.',
};
function callOff(s: GameState, geo: Geo, p: Plot) {
  const why = sums(s, geo, p).list.filter((x) => HOME[x.k]).sort((a, b) => a.v - b.v)[0], n = N(s, p.by), c = s.countries[s.player];
  const because = why && why.v < 0 ? HOME[why.k] : 'It never felt sure enough.';
  if (p.know >= 2) {
    note(s, p, `${n} sends its soldiers home from the border near ${placeName(p.prov)}. There will be no attack. ${because}`, 'peace');
    c.eco.stability = clamp(c.eco.stability + 3, 0, 100); c.reputation = clamp(c.reputation + 2, 0, 100);
    if (c.politics && p.deeds.length) addPC(s, 6);
  } else note(s, p, `You learn of it only now: ${inText(s, p.by)} had a plan to attack you this year, with a date on it. It was dropped. ${because}`, 'diplo', false);
  endPlot(s, 'off');
}
/** The morning it happens. */
export function strike(s: GameState, geo: Geo, p: Plot): War | null {
  const c = s.countries[s.player], ready = p.deeds.includes('guard'), known = p.know >= 2;
  const R = sums(s, geo, p).list.find((x) => x.k === 'army')?.v ?? 0;
  if (s.owner[p.prov] !== c.id) p.prov = goalOf(s, geo, p.by);
  const at = placeName(p.prov), n = N(s, p.by);
  const r = declareWar(s, geo, p.by, c.id, whyText(s, p).replace(/^It /, 'it ').replace(/^Its /, 'its ').replace(/^You /, 'you '));
  const w = warBetween(s, p.by, c.id);
  if (!r.ok || !w) { endPlot(s, 'off'); return null; }
  for (const x of p.with) if (s.countries[x]?.alive && !isAtWar(s, x) && !partners(s, x, c.id)) enterWar(s, w, x, 0, c.id, 'chance', `It was agreed between them for weeks.`);
  if (ready) (w.gar ??= {})[`${c.id}:${p.prov}`] = 0.85; // the reserves are already standing there
  // an army that is not overwhelming needs its months of preparation: the blow lands where it was planned
  if (R < 38) (w.offs ??= []).push({ by: p.by, prov: p.prov, set: s.tick - 10, go: s.tick, blow: 0, won: 0, ...(ready || known ? { seen: true } : {}) });
  if (!known && !ready) c.mil.readiness = clamp(c.mil.readiness - 0.15, 0, 1);
  note(s, p, ready ? `They come at ten past four, at ${at}, exactly where you were waiting. ${n}’s first wave runs into trenches full of soldiers.`
    : known ? `At ten past four in the morning ${inText(s, p.by)} attacks at ${at}. You knew. It did not make the night any quieter.`
      : `At ten past four in the morning ${inText(s, p.by)} attacks at ${at}. The guards were asleep, and so were you. Nobody saw it coming.`, 'war');
  s.plots!.aim = { w: w.id, by: p.by, n: clamp(Math.round(c.provinces.length * 0.12) + (R > 30 ? 1 : 0), 1, 5) };
  endPlot(s, 'war');
  return w;
}
/** Does the attacker stand still, because it has what it came for? (war.ts, through `holdsBack`) */
export function contentWith(s: GameState, w: War, p: ProvId): boolean {
  const a = s.plots?.aim;
  return !!a && a.w === w.id && !a.on && a.got !== undefined && s.owner[p] === s.player && w.defenders.includes(s.player);
}
/** It holds what it wanted: it stops and offers you peace. Refuse, and it goes on. */
function stepAim(s: GameState) {
  const P = s.plots!, a = P.aim!, w = s.wars.find((x) => x.id === a.w), c = s.countries[s.player];
  if (!w || warSideOf(w, a.by) < 0 || warSideOf(w, c.id) < 0 || !s.countries[a.by]?.alive) { delete P.aim; P.next = Math.max(P.next, s.tick + Math.round(110 * pace(s))); return; }
  if (a.on) return;
  const lost = (w.startProvs[c.id] ?? c.provinces.length) - c.provinces.length;
  if (lost < a.n) { delete a.got; return; }
  a.got ??= s.tick;
  const offer = s.offers.some((o) => o.from === a.by && o.kind === 'peace'), n = N(s, a.by);
  if (a.asked === undefined) {
    if (s.tick - a.got < 2) return;
    a.asked = s.tick;
    if (!offer) s.offers.push({ id: s.nextOfferId++, from: a.by, kind: 'peace', terms: { kind: 'status_quo' }, tick: s.tick });
    s.stats[`peaceAsk:${a.by}`] = s.tick;
    logEvent(s, `${n} has what it came for. Its army stops, and it offers you peace: it keeps the land it has taken, and goes no further.`, 'peace', [a.by, c.id], true, { big: true, story: `war:${w.id}` });
  } else if (!offer && s.tick - a.asked >= 5) {
    a.on = true;
    logEvent(s, `You did not take the peace. ${n} orders its army to move again.`, 'danger', [a.by, c.id], true, { story: `war:${w.id}` });
  }
}

// ------------------------------------------------------------------ what you find out
/** The chance each week that your services understand more of it. */
export function findOut(s: GameState, p: Plot): number {
  const c = s.countries[s.player], A = s.countries[p.by];
  return clamp(0.05 + 0.16 * (c.mil.intel - 0.6 * A.mil.intel) + 0.02 * p.with.length + (s.intelUntil[p.by] > s.tick ? 0.08 : 0), 0.02, 0.2);
}
/** Your services learn more. At 2 the plan lies on your desk. */
export function learn(s: GameState, p: Plot, to: 1 | 2 | 3) {
  if (p.know >= to) return;
  p.know = to;
  if (to === 1) return;
  if (p.kind === 'shadow') { pushInbox(s, 'plot_proof', { ...dataOf(s, p), v: p.id }, 9); return; }
  if (!s.inbox.some((x) => x.id === 'plot_desk')) openPlot(s);
  if (to === 3) note(s, p, `Your spies have the date: ${inText(s, p.by)} means to attack at ${placeName(p.prov)} in about ${Math.max(1, p.go - s.tick)} weeks.`, 'danger');
}
/** A strong country that likes you, does not yet stand by you, and is no friend of theirs. */
export function patron(s: GameState, by: CountryId): CountryId | undefined {
  const me = s.player, S = strength(s.countries[by]);
  return s.countries.filter((x) => x.alive && x.id !== me && x.id !== by && !hasAlliance(s, x.id, me) && !hasGuarantee(s, x.id, me) && !hasAlliance(s, x.id, by) && getRelation(s, x.id, me) >= 20 && getRelation(s, x.id, by) < 45 && strength(x) > 0.5 * S)
    .sort((a, b) => getRelation(s, b.id, me) + 20 * Math.min(2, strength(b) / S) - getRelation(s, a.id, me) - 20 * Math.min(2, strength(a) / S) || a.id - b.id)[0]?.id;
}
export function patronOdds(s: GameState, x: CountryId, by: CountryId): number {
  const owes = (s.past?.marks ?? []).some((m) => m.kind === 'friend' && m.d.n === x) ? 0.25 : 0;
  return clamp(0.25 + (getRelation(s, x, s.player) - 20) / 110 - Math.max(0, getRelation(s, x, by)) / 140 + owes, 0.1, 0.9);
}
export function dataOf(s: GameState, p: Plot): Record<string, number> {
  const f = patron(s, p.by);
  return { n: p.by, p: p.prov, q: p.id, ...(f !== undefined ? { f } : {}) };
}
/** Where the blow would fall, once your spies know it (drawn on the map). */
export const plannedBlow = (s: GameState): { by: CountryId; prov: ProvId; weeks: number } | null => {
  const p = plotOf(s);
  return p && p.kind === 'war' && p.know === 3 ? { by: p.by, prov: p.prov, weeks: Math.max(1, p.go - s.tick) } : null;
};
/** Put the plan on the desk (again): the card with their sum and your answers. Returns its number. */
export function openPlot(s: GameState): number | null {
  const p = plotOf(s);
  if (!p || p.know < 2 || p.kind !== 'war') return null;
  const old = s.inbox.find((x) => x.id === 'plot_desk');
  if (old) return old.uid;
  return pushInbox(s, 'plot_desk', dataOf(s, p), Math.max(2, p.go - s.tick))?.uid ?? null;
}

// ------------------------------------------------------------------ every week
const HIT_GAP = 9;
function stepShadow(s: GameState, geo: Geo, p: Plot) {
  if (p.know < 2 && (p.hits ?? 0) > 0 && nextRand(s) < 0.6 * findOut(s, p)) { learn(s, p, 2); return; }
  if (s.tick < p.go || s.inbox.some((x) => x.id.startsWith('plot_'))) return;
  if ((p.hits ?? 0) >= 3) {
    if (p.know < 2) note(s, p, 'The attacks on your rails and pylons stop, as suddenly as they began. You never find out who it was.', 'diplo', false);
    endPlot(s, 'stopped');
    return;
  }
  const c = s.countries[s.player];
  p.hits = (p.hits ?? 0) + 1;
  p.go = s.tick + HIT_GAP + Math.floor(5 * nextRand(s));
  p.prov = c.provinces[Math.floor(nextRand(s) * c.provinces.length)];
  c.eco.damage = clamp(c.eco.damage + 0.006, 0, 1); c.eco.stability = clamp(c.eco.stability - 2, 0, 100);
  const kinds = [0, 1, 2, ...(isCoastalProv(geo, p.prov) ? [3] : [])];
  const v = (Math.floor(hash01('hit', s.settings.seed, p.id) * 4) + p.hits) % kinds.length;
  pushInbox(s, 'plot_hit', { ...dataOf(s, p), v: kinds[v], h: p.hits }, 8);
}
export function stepPlots(s: GameState, geo: Geo) {
  const c = s.countries[s.player];
  // (a player who switched events off is left in peace)
  if (!c.alive || s.settings.randomEvents === false) return;
  const P = (s.plots ??= { next: s.tick + Math.round((36 + 60 * hash01('plot1', s.settings.seed, s.player)) * pace(s)), seq: 0, hist: [] });
  if (P.aim) stepAim(s);
  if (isAtWar(s, c.id)) P.war = s.tick;
  // out of office it is somebody else's problem
  if (s.legacy && s.settings.mode === 'legacy' && s.legacy.status !== 'office') { if (P.cur) endPlot(s, 'off'); return; }
  const p = P.cur;
  if (!p) {
    if (P.aim || resting(s) || s.tick < P.next || s.tick % 4 !== 2) return;
    if (nextRand(s) < 0.3) startPlot(s, geo);
    return;
  }
  const A = s.countries[p.by];
  if (!A.alive || areAtWar(s, p.by, c.id) || hasAlliance(s, p.by, c.id)) { endPlot(s, 'broken'); return; }
  if (isAtWar(s, p.by)) {
    if (p.know >= 2) note(s, p, `${N(s, p.by)} has a war of its own now. Whatever it had planned against you will have to wait.`, 'diplo', false);
    endPlot(s, 'broken'); return;
  }
  p.with = p.with.filter((x) => s.countries[x]?.alive && !isAtWar(s, x) && !partners(s, x, c.id));
  if (p.kind === 'shadow') { stepShadow(s, geo, p); return; }
  if (s.owner[p.prov] !== c.id) p.prov = goalOf(s, geo, p.by);
  const age = (s.tick - p.set) / Math.max(1, p.go - p.set);
  // most plans leave a trace somebody can see from your side; one in eight is a bolt from the blue
  const quiet = hash01('quiet', s.settings.seed, p.id) < 0.125;
  if (!p.signed && !quiet && age > 0.25 && s.inbox.length < 4) {
    p.signed = true;
    learn(s, p, 1);
    pushInbox(s, 'plot_sign', { ...dataOf(s, p), v: Math.floor(hash01('sign', s.settings.seed, p.id) * 60) }, 8);
  } else if (!p.tested && !quiet && age > 0.55 && s.tick < p.go - 3 && s.inbox.length < 4) {
    p.tested = true;
    learn(s, p, 1);
    pushInbox(s, 'plot_test', { ...dataOf(s, p), v: Math.floor(hash01('test', s.settings.seed, p.id) * 60) }, 4);
  } else if (p.know > 0 && p.know < 3 && nextRand(s) < findOut(s, p) * (p.tested ? 1.8 : 1)) learn(s, p, (p.know + 1) as 2 | 3);
  // the last weeks cannot be hidden from anybody who has seen the first signs
  if (p.know === 1 && p.go - s.tick === 3 && nextRand(s) < 0.6) learn(s, p, 2);
  if (s.tick < p.go) return;
  const t = sums(s, geo, p).total;
  if (t >= NEED) { strike(s, geo, p); return; }
  if (t >= NEED - 12 && !p.put) {
    p.put = true;
    p.go = s.tick + 7 + Math.floor(5 * nextRand(s));
    if (p.know >= 2) note(s, p, `The day has passed, and ${inText(s, p.by)} has not attacked. It has not gone home either. It is waiting for a better moment.`, 'danger', false);
    return;
  }
  callOff(s, geo, p);
}
