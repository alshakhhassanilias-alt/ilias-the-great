/**
 * What kind of country is this? Laws that clash, and laws that add up.
 *
 * Every law is an answer to one of three questions: who looks after people (the market or the state), who decides (one
 * hand or many), how you meet the world (behind a wall or with the door open). When one answer leads the other by three
 * laws, the country has become something (`WAYS`): a real strength, with a real price.
 *
 * Some laws get in each other's way (`CLASHES`, in clashes.ts). While two of them clash, each does half of its good (a
 * third with two clashes, a quarter with three) and all of its harm, its friends are half as pleased, and the quarrel
 * costs a point of stability. A clash comes to your desk once, as a case (card `law_clash`), and can be settled there or
 * later on the Politics tab: one law gives way, or both are rewritten.
 *
 * (domestic.ts asks this file what a law is worth. Nothing here may call domestic.ts while the modules are loading.)
 */
import { CLASHES, REWRITE, WEAKER, type Clash } from './clashes';
import { logEvent } from './log';
import { addPC, lawById, sway, weakenLaw } from './domestic';
import { pushInbox } from './events';
import type { Country, FactionId, GameState, Politics } from './types';
import type { Eff } from './doctrines';

export type Axis = 'bread' | 'power' | 'world';
export type WayId = 'market' | 'care' | 'hand' | 'free' | 'wall' | 'door';
export interface Way {
  id: WayId; axis: Axis; vs: WayId; answer: string; title: string; laws: string[];
  eff: Eff; mood: Partial<Record<FactionId, number>>; /** what other laws cost while the country is this */ price?: number; /** political capital a week */ pc?: number;
  gives: string[]; takes: string[]; news: string; lost: string;
}
export const LEAD = 3;
export const QUESTIONS: Record<Axis, string> = { bread: 'Who looks after people?', power: 'Who decides?', world: 'How do you meet the world?' };
export const WAYS: Way[] = [
  { id: 'market', axis: 'bread', vs: 'care', answer: 'The market', title: 'a country of the market', laws: ['flat_tax', 'privatise', 'pension_age', 'central_bank'],
    eff: { tfp: 0.004, stab: -4 }, mood: { business: 8, labour: -8 }, gives: ['Productivity +0.4%/yr', 'Business +8'], takes: ['Stability −4', 'Unions −8'],
    news: 'Three of your laws now say the same thing: everybody looks after themselves. Shops are open at night, and so are the pawnbrokers.', lost: 'It is no longer clear that the market decides.' },
  { id: 'care', axis: 'bread', vs: 'market', answer: 'The state', title: 'a country that looks after people', laws: ['min_wage', 'healthcare', 'wealth_tax', 'nationalise', 'farm_aid'],
    eff: { stab: 6, tfp: -0.001 }, mood: { labour: 8, regions: 4, business: -8 }, gives: ['Stability +6', 'Unions +8', 'Regions +4'], takes: ['Productivity −0.1%/yr', 'Business −8'],
    news: 'Three of your laws now say the same thing: nobody is left alone. There is a form for it, and somebody who helps you with the form.', lost: 'It is no longer clear that the state looks after people.' },
  { id: 'hand', axis: 'power', vs: 'free', answer: 'One hand', title: 'a country with one strong hand', laws: ['police', 'press_law', 'presidential', 'clerics'],
    eff: { stab: 4, ops: 0.05, rep: -1.5 }, mood: { nationalists: 4, liberals: -10 }, price: 0.75, pc: 0.12, gives: ['Laws cost 25% less capital', 'Political capital +0.12 a week', 'Stability +4', 'Covert ops +5%', 'Nationalists +4'], takes: ['Reputation −1.5/yr', 'Liberals −10'],
    news: 'Three of your laws now say the same thing: one person decides. Things go quickly now. The jokes are told more quietly.', lost: 'One hand no longer decides everything.' },
  { id: 'free', axis: 'power', vs: 'hand', answer: 'Many hands', title: 'a country of many hands', laws: ['anti_graft', 'term_limits', 'autonomy', 'federal'],
    eff: { rep: 2, accept: 0.06 }, mood: { liberals: 8, regions: 4 }, price: 1.2, gives: ['Reputation +2/yr', 'Treaties easier (+6 pts)', 'Liberals +8', 'Regions +4'], takes: ['Laws cost 20% more capital'],
    news: 'Three of your laws now say the same thing: nobody decides alone. Every meeting takes an hour longer, and afterwards people keep to what was agreed.', lost: 'It is no longer clear that many hands decide.' },
  { id: 'wall', axis: 'world', vs: 'door', answer: 'Behind a wall', title: 'a fortress', laws: ['conscription', 'border_wall', 'war_powers', 'crown'],
    eff: { def: 1.12, deter: 0.85, manpower: 1.1, tfp: -0.001, accept: -0.04 }, mood: { nationalists: 8, military: 5, liberals: -5 }, gives: ['Defensive power +12%', 'Enemies think twice (−15%)', 'Manpower +10%', 'Nationalists +8', 'Military +5'], takes: ['Productivity −0.1%/yr', 'Treaties harder (−4 pts)', 'Liberals −5'],
    news: 'Three of your laws now say the same thing: stay out. Your neighbours have understood it. So have the tourists.', lost: 'The walls no longer say everything about you.' },
  { id: 'door', axis: 'world', vs: 'wall', answer: 'With the door open', title: 'an open house', laws: ['migration', 'free_trade', 'foreign_aid', 'tech_fund', 'green_deal'],
    eff: { tfp: 0.003, accept: 0.05, rep: 1, stab: -3 }, mood: { liberals: 5, business: 4, nationalists: -10 }, gives: ['Productivity +0.3%/yr', 'Treaties easier (+5 pts)', 'Reputation +1/yr', 'Liberals +5', 'Business +4'], takes: ['Stability −3', 'Nationalists −10'],
    news: 'Three of your laws now say the same thing: come in. In the capital one can order breakfast in eleven languages. Not everybody likes breakfast.', lost: 'The door is no longer as open as it was.' },
];
export const wayById = (id: WayId) => WAYS.find((w) => w.id === id)!;
export const wayOfLaw = (law: string) => WAYS.find((w) => w.laws.includes(law))!;

/** The name the papers find when all three questions have been answered. */
const NAMES: Record<string, string> = {
  'market hand wall': 'the barracks with a bank', 'market hand door': 'the shop with a guard at the door', 'market free wall': 'the farm with a good fence', 'market free door': 'the harbour',
  'care hand wall': 'the strict father', 'care hand door': 'the ocean liner', 'care free wall': 'the village behind the hedge', 'care free door': 'the house with no lock',
};

type Has = Pick<Politics, 'laws' | 'settled'>;
const keyOf = (x: Clash) => `${x.a}/${x.b}`;
const inForce = (P: Has, id: string) => P.laws.some((l) => l.id === id);
export const clashOpen = (P: Has, x: Clash) => inForce(P, x.a) && inForce(P, x.b) && !P.settled?.includes(keyOf(x));
/** The clashes between laws in force that nobody has settled. */
export const openClashes = (c: Country): Clash[] => (c.politics ? CLASHES.filter((x) => clashOpen(c.politics!, x)) : []);
/** The laws of a country: the player's own (Politics), or those of a country that governs itself (homelaws.ts). */
export const lawIds = (c: Country): string[] => (c.politics && (c.isPlayer || !c.law) ? c.politics.laws.map((l) => l.id) : c.law?.l ?? []);
/** What a law not yet in force would clash with. */
export const wouldClash = (c: Country, law: string): Clash[] => { const has = lawIds(c); return CLASHES.filter((x) => (x.a === law && has.includes(x.b)) || (x.b === law && has.includes(x.a))); };
export const otherOf = (x: Clash, law: string) => (x.a === law ? x.b : x.a);
/** How much of its good a law in force does: all of it, half with one clash, a third with two. */
export function lawWorks(c: Country, law: string): number {
  const P = c.politics;
  if (!P || P.laws.length < 2) return 1;
  let n = 0;
  for (const x of CLASHES) if ((x.a === law || x.b === law) && clashOpen(P, x)) n++;
  return 1 / (1 + n);
}
/** 0 when the law is not in force; otherwise how much of its good it does, amendments included. */
export const lawK = (c: Country, law: string): number => { const e = c.politics?.laws.find((l) => l.id === law); return e ? lawWorks(c, law) * (e.em ?? 1) : 0; };
export const HALF = ['all', 'half', 'a third', 'a quarter', 'a fifth', 'a sixth'];
export const share = (w: number) => HALF[Math.min(5, Math.round(1 / w) - 1)];

export const countOf = (c: Country, id: WayId) => { const has = lawIds(c); return wayById(id).laws.filter((l) => has.includes(l)).length; };
export const leadOf = (c: Country, id: WayId) => countOf(c, id) - countOf(c, wayById(id).vs);
/** What the country has become: at most one answer to each question. */
export const waysOf = (c: Country): Way[] => (lawIds(c).length < LEAD ? [] : WAYS.filter((w) => leadOf(c, w.id) >= LEAD));
/** The same for any list of laws, as a set of bits (relations.ts compares them): market 1, care 2, hand 4, free 8, wall 16, door 32. */
export const waysMask = (laws: string[]): number => WAYS.reduce((m, w, i) => { const n = (x: Way) => x.laws.filter((l) => laws.includes(l)).length; return n(w) - n(wayById(w.vs)) >= LEAD ? m | (1 << i) : m; }, 0);
export const nickname = (c: Country): string | undefined => { const w = waysOf(c); return w.length === 3 ? NAMES[w.map((x) => x.id).join(' ')] : undefined; };
/** The answer the laws lean to, even before it is clear. */
export const leaning = (c: Country, axis: Axis): Way | undefined => WAYS.find((w) => w.axis === axis && leadOf(c, w.id) > 0);

/** Friends of a law in force vote against one that would get in its way. */
export function defenders(c: Country, law: string, f: FactionId): number {
  let v = 0;
  for (const x of wouldClash(c, law)) v += Math.max(0, lawById(otherOf(x, law))?.lean[f] ?? 0);
  return -Math.min(8, 0.4 * v);
}
/** How well a law fits what is there: for the advice on which one to pass. */
export const fits = (c: Country, law: string) => { const w = wayOfLaw(law); return Math.max(-2, Math.min(2, leadOf(c, w.id))) * 0.05 - 0.2 * wouldClash(c, law).length; };

// ------------------------------------------------------------------ settling a clash
export { REWRITE, WEAKER };
export type Settle = 'a' | 'b' | 'both';
/** End a clash. The caller has already taken the political capital for rewriting both. */
export function settle(c: Country, s: GameState, x: Clash, how: Settle): boolean {
  const P = c.politics;
  if (!P || !clashOpen(P, x)) return false;
  (P.settled ??= []).push(keyOf(x));
  if (how !== 'both') {
    const law = how === 'a' ? x.a : x.b;
    weakenLaw(s, c, law, WEAKER);
    const f = friendOf(law);
    if (f) sway(c, f, -6);
  }
  return true;
}
/** The faction that likes a law best. */
export const friendOf = (law: string): FactionId | undefined => (Object.entries(lawById(law)!.lean) as [FactionId, number][]).filter(([, v]) => v > 0).sort((a, b) => b[1] - a[1])[0]?.[0];
/** The case, on your desk: opens the card of a clash (again), and gives its uid. */
export function openClash(s: GameState, x: Clash): number | null {
  const i = CLASHES.indexOf(x);
  const old = s.inbox.find((y) => y.id === 'law_clash' && y.data?.i === i);
  return old ? old.uid : pushInbox(s, 'law_clash', { i }, 10)?.uid ?? null;
}

// ------------------------------------------------------------------ every week
export function stepCharter(s: GameState) {
  const c = s.countries[s.player], P = c?.politics;
  if (!c?.alive || !P || (!P.laws.length && !P.ways && !P.settled?.length)) return;
  // a law that is gone takes its settled clashes with it: if it comes back, so do they
  if (P.settled?.length) P.settled = P.settled.filter((k) => k.split('/').every((l) => inForce(P, l)));
  const now = waysOf(c), was = P.ways ?? {};
  for (const w of now) if (was[w.axis] !== w.id) {
    was[w.axis] = w.id;
    addPC(s, 5);
    logEvent(s, `⚖ ${c.name.toUpperCase()} HAS BECOME ${w.title.toUpperCase()}. ${w.news}`, 'info', [c.id], true, { big: true, prov: c.capital, story: `way:${w.axis}` });
    const nick = now.length === 3 ? nickname(c) : undefined;
    if (nick) logEvent(s, `🗞 All three questions have an answer now. A foreign newspaper has found a name for ${c.name}: “${nick}”.`, 'info', [c.id], true, { story: `way:${w.axis}` });
  }
  for (const axis of Object.keys(was) as Axis[]) if (!now.some((w) => w.axis === axis)) {
    const w = wayById(was[axis]!);
    delete was[axis];
    logEvent(s, `⚖ ${c.name} is no longer ${w.title}. ${w.lost}`, 'info', [c.id], true, { story: `way:${axis}` });
  }
  if (Object.keys(was).length) P.ways = was; else delete P.ways;
  if (s.legacy && s.legacy.status !== 'office') return;
  // a clash turns up as a case, a few weeks after the second of the two laws
  if (s.tick < (P.clashAt ?? 0) || s.inbox.some((x) => x.id === 'law_clash') || s.inbox.length >= 4) return;
  const x = openClashes(c).find((y) => !P.told?.includes(keyOf(y)) && P.laws.every((l) => (l.id !== y.a && l.id !== y.b) || s.tick - l.since >= 4));
  if (!x || openClash(s, x) === null) return;
  (P.told ??= []).push(keyOf(x));
  P.clashAt = s.tick + 9;
}
