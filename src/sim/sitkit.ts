/**
 * What the situations are written with (sits1.ts, sits2.ts, sits3.ts, events14.ts).
 *
 * A situation has two tellings, `first` and `second`: two different stories on one theme, each with its own scene,
 * answers and consequences. The director (director.ts) opens one of them (which one comes first differs from game to
 * game) and the other when the theme returns, years later. The opening then ends with what you did last time: `later`,
 * written on the answer you gave.
 *
 * The effects of an answer are written once, as numbers (`Fx`). `hintOf` makes the hint from them and `doFx` does them,
 * so an answer cannot promise one thing and do another.
 *
 * (Function declarations, not consts: the tables call these while modules are still loading in a cycle.)
 */
import { clamp, fmtMoney } from './util';
import { type D, type EventDef, canPay as canPayShare, pay as payShare, rep, stab, DECISION_COST } from './eventkit';
import { sway } from './domestic';
import { addRelation, getRelation } from './relations';
import { inText, logEvent } from './log';
import { hash01, nextRand } from './rng';
import { personName } from './leaders';
import { placeName } from './places';
import { geoRefGet } from './geoRef';
import { oppGain } from './legacy';
import { KINDS, forget, leave, type MarkKind } from './marks';
import type { Country, FactionId, GameState } from './types';
import type { Geo } from './geo';

/** The effects of an answer. Shares are in percent (of GDP, or of what is there); the rest are points. */
export interface Fx {
  /** a price: percent of GDP, exactly what is charged */ cost?: number; /** money in (or lost) */ cash?: number; debt?: number;
  stab?: number; rep?: number; appr?: number; pc?: number;
  lab?: number; bus?: number; mil?: number; nat?: number; lib?: number; reg?: number;
  /** relations with {n}, with {a} and with {b}; with the whole region; with friends; with West and East */
  rel?: number; relA?: number; relB?: number; region?: number; friends?: number; west?: number; east?: number;
  /** investment, percent of GDP (it becomes growth) */ invest?: number;
  infra?: number; tech?: number; energy?: number; food?: number; jobs?: number; infl?: number; damage?: number; reserves?: number; tax?: number;
  intel?: number; ready?: number; troops?: number; /** the army's equipment, the air force's, and how far people stand behind a war */ equip?: number; air?: number; warsup?: number;
  /** out of power: your support, the next vote, the footing of the government */ sup?: number; vote?: number; gov?: number;
}
/** What the words of a card can use: the country and place it is about, and invented people (`p('water')` is the same person all through the story). */
export interface X { s: GameState; c: Country; d: D; me: string; n: string; ns: string; a: string; b: string; at: string; edge: string; cap: string; p: (salt: string) => string; last: (salt: string) => string; m: (pct: number) => string;
  /** when somebody comes back (comebacks.ts): "Three years ago", "you closed the border", and the enemy of the day */ ago: string; did: string; foe: string }
export type Words = string | ((x: X) => string);
interface Then { /** what this end of a gamble does beyond the numbers, for the hint */ say?: string; /** the next card: its number in this telling, in how many weeks, and what it must know */ next?: [number, number, D?]; news?: Words; fn?: (x: X) => void;
  /** somebody will remember this answer, and come back years later (marks.ts); the hint says so */ back?: MarkKind; /** ...and will not, after all */ forget?: MarkKind }
interface More extends Then {
  /** said in the hint after the effects */ note?: string;
  /** a gamble: the odds, what success is, and what each end does */
  bet?: { p: [number, number]; say: string; win: [Fx, Words, Then?]; lose: [Fx, Words, Then?] };
  /** how the next telling remembers it: "you closed the border" (read after "Four years ago") */ later?: string;
}
interface Raw { label: string; fx: Fx; says: Words; more: More }
interface By { salt: string; role: string; about?: boolean; general?: boolean }
interface CardMore { title?: string; /** the number shown, when branches share one */ n?: number; /** what happens if you never answer */ left: string; by?: By; calm?: boolean }
interface RawCard { text: Words; answers: Raw[]; more: CardMore }

export interface SitOption { label: string; hint: string; later?: string; /** who will remember it (whichever way it ends, or if it ends well) */ mark?: MarkKind; enabled?: (s: GameState, c: Country) => boolean; apply: (s: GameState, c: Country, d: D) => string }
export interface SitStage { title: string; n: number; of: number; opens: boolean; urgent: boolean; left: string; by?: By; text: (s: GameState, c: Country, d: D) => string; options: SitOption[] }
export interface Situation {
  id: string; icon: string; title: string;
  /** can it happen to this country now? returns the data it needs (a neighbour, a minister...) */
  pick: (s: GameState, c: Country, geo: Geo) => D | null;
  /** how likely, when it can happen */
  weight: number;
  /** a good way to open a game */
  opener?: boolean;
  /** both tellings, one after the other: `opens` says where each begins */
  stages: SitStage[]; opens: number[];
}

// ------------------------------------------------------------------ writing
export function o(label: string, fx: Fx, says: Words, more: More = {}): Raw { return { label, fx, says, more }; }
export function card(text: Words, answers: Raw[], more: CardMore): RawCard { return { text, answers, more }; }
export function sit(id: string, icon: string, title: string, q: { w: number; urgent?: boolean; opener?: boolean; pick: Situation['pick']; first: RawCard[]; second: RawCard[] }): Situation {
  const make = (list: RawCard[], base: number) => stagesOf(id, icon, title, list, base, { urgent: q.urgent });
  const first = make(q.first, 0), second = make(q.second, first.length);
  return { id, icon, title, pick: q.pick, weight: q.w, ...(q.opener ? { opener: true } : {}), stages: [...first, ...second], opens: [0, first.length] };
}
/** One story's cards. `theme`: the situation it goes back to, when somebody comes back. */
export function stagesOf(id: string, icon: string, title: string, list: RawCard[], base: number, q: { urgent?: boolean; theme?: string } = {}): SitStage[] {
    const of = Math.max(...list.map((k, i) => k.more.n ?? i + 1));
    return list.map((k, i): SitStage => ({
      title: k.more.title ?? (i ? `${list[0].more.title ?? title}, part ${k.more.n ?? i + 1}` : title), n: k.more.n ?? i + 1, of, opens: i === 0,
      urgent: i === 0 && !!q.urgent && !k.more.calm, left: k.more.left, by: k.more.by ?? list[0].more.by,
      text: (s, c, d) => opening(say(k.text, ctx(s, c, d, q.theme)) + (i === 0 ? memory(id, d) : '')),
      options: k.answers.map((a, j) => answer(id, icon, base, i, a, j, q.theme)),
    }));
}

function answer(id: string, icon: string, base: number, i: number, a: Raw, j: number, theme?: string): SitOption {
  const go = (x: X, t: Then) => {
    if (t.forget) forget(x.s, t.forget);
    if (t.back) leave(x.s, t.back, x.d, base * 10 + j + 1);
    t.fn?.(x);
    if (t.news) logEvent(x.s, `${icon} ${say(t.news, x)}`, 'info', [x.c.id], true, { big: true, prov: x.c.capital });
    if (t.next) { const { was: _w, ago: _a, ...keep } = x.d; x.s.scheduled.push({ tick: x.s.tick + t.next[1], id: `sit_${id}_${base + t.next[0]}`, data: { ...keep, ...t.next[2] } }); }
  };
  return {
    label: a.label, hint: hintOf(a.fx, a.more), ...(a.more.later ? { later: a.more.later } : {}), ...(a.more.back ?? a.more.bet?.win[2]?.back ? { mark: a.more.back ?? a.more.bet?.win[2]?.back } : {}),
    ...(a.fx.cost ? { enabled: canPayShare(a.fx.cost / 100 / DECISION_COST) } : {}),
    apply: (s, c, d) => {
      const x = ctx(s, c, d, theme);
      doFx(s, c, d, a.fx);
      go(x, a.more);
      if (i === 0 && !theme) remember(s, id, base * 10 + j + 1);
      const g = a.more.bet;
      if (!g) return opening(say(a.says, x));
      const [fx, words, then] = nextRand(s) < g.p[0] / g.p[1] ? g.win : g.lose;
      doFx(s, c, d, fx);
      if (then) go(x, then);
      return opening(say(words, x));
    },
  };
}

// ------------------------------------------------------------------ remembering
/** what you did when a theme last came up: the opening card × 10 + the answer (1..), or 0 if you never answered */
export function remember(s: GameState, id: string, code: number) { if (s.dir) (s.dir.did ??= {})[id] = code; }
/** "you closed the border": what an answer is remembered as */
export function didOf(theme: string | undefined, code: number | undefined): string { return (theme && code ? sitBook()[theme]?.stages[Math.floor(code / 10)]?.options[code % 10 - 1]?.later : undefined) ?? 'you decided otherwise'; }
export function agoWords(weeks: number): string {
  const y = Math.round(weeks / 52);
  return weeks < 40 ? 'Some months ago' : y <= 1 ? 'A year ago' : `${['', '', 'Two', 'Three', 'Four', 'Five', 'Six', 'Seven', 'Eight', 'Nine', 'Ten'][y] ?? 'Many'} years ago`;
}
function memory(id: string, d: D): string {
  if (!d.ago) return '';
  const when = d.ago === 1 ? 'A year ago' : `${['', '', 'Two', 'Three', 'Four', 'Five', 'Six', 'Seven', 'Eight', 'Nine', 'Ten'][d.ago] ?? 'Many'} years ago`;
  if (d.was === 0) return ` ${when} you left a choice like this unanswered.`;
  const it = d.was ? sitBook()[id]?.stages[Math.floor(d.was / 10)]?.options[d.was % 10 - 1]?.later : undefined;
  return it ? ` ${when} ${it}.` : '';
}
/** every situation by its id (filled by `situationEvents`) */
function sitBook(): Record<string, Situation> { return ((sitBook as unknown as { all?: Record<string, Situation> }).all ??= {}); }

// ------------------------------------------------------------------ words
function say(w: Words, x: X): string { return typeof w === 'string' ? w : w(x); }
/** a sentence that begins with "the United States" begins with a capital */
function opening(text: string) { return text.replace(/(^|[.!?] )the (?=\p{Lu})/gu, '$1The '); }
export function ctx(s: GameState, c: Country, d: D, theme?: string): X {
  const land = (id: number | undefined) => (id !== undefined && s.countries[id] ? inText(s, id) : 'a neighbour');
  const p = (salt: string) => personName(c, salt, (d.k ?? 0) + s.settings.seed % 89);
  const n = land(d.n);
  return {
    s, c, d, me: c.name, n, ns: /s$/.test(n) ? `${n}'` : `${n}'s`, a: land(d.a), b: land(d.b), at: placeName(d.p ?? c.capital), cap: placeName(c.capital),
    get edge() { const geo = geoRefGet(), list = geo && d.n !== undefined ? c.provinces.filter((q) => (geo.adj[q] ?? []).some((r) => s.owner[r] === d.n)) : []; return placeName(d.p !== undefined && list && list.includes(d.p) ? d.p : list && list.length ? list[Math.floor(hash01('sit', d.n, d.k ?? 0, s.settings.seed) * list.length)] : d.p ?? c.capital); },
    p, last: (salt) => p(salt).split(' ').slice(-1)[0], m: (pct) => fmtMoney(pct / 100 * c.eco.gdp),
    ago: agoWords(d.t === undefined ? 0 : s.tick - d.t), did: didOf(theme, d.did), foe: land(d.e),
  };
}

// ------------------------------------------------------------------ effects
function n1(v: number) { return `${v > 0 ? '+' : '−'}${+Math.abs(v).toFixed(2)}`; }
function upperFirst(t: string) { return t.charAt(0).toUpperCase() + t.slice(1); }
function wordsOf(f: Fx): string[] {
  return (Object.entries(f) as [keyof Fx, number][]).filter(([, v]) => v).map(([k, v]) => {
    switch (k) {
      case 'cost': return `Costs ${v}% of GDP`;
      case 'cash': return `treasury ${n1(v)}% of GDP`;
      case 'debt': return `public debt ${n1(v)}% of GDP`;
      case 'stab': return `stability ${n1(v)}`;
      case 'rep': return `reputation ${n1(v)}`;
      case 'appr': return `approval ${n1(v)}`;
      case 'pc': return `political capital ${n1(v)}`;
      case 'lab': return `unions ${n1(v)}`;
      case 'bus': return `business ${n1(v)}`;
      case 'mil': return `military ${n1(v)}`;
      case 'nat': return `nationalists ${n1(v)}`;
      case 'lib': return `liberals ${n1(v)}`;
      case 'reg': return `regions ${n1(v)}`;
      case 'rel': return `relations with {n} ${n1(v)}`;
      case 'relA': return `relations with {a} ${n1(v)}`;
      case 'relB': return `relations with {b} ${n1(v)}`;
      case 'region': return `relations across the region ${n1(v)}`;
      case 'friends': return `relations with your friends ${n1(v)}`;
      case 'west': return `relations with the West ${n1(v)}`;
      case 'east': return `relations with the East ${n1(v)}`;
      case 'invest': return `investment ${n1(v)}% of GDP`;
      case 'infra': return `infrastructure ${n1(v)}`;
      case 'tech': return `technology ${n1(v)}`;
      case 'energy': return `energy output ${n1(v)}%`;
      case 'food': return `food output ${n1(v)}%`;
      case 'jobs': return `unemployment ${n1(v)}pt`;
      case 'infl': return `inflation ${n1(v)}pt`;
      case 'damage': return `damage ${n1(v)}%`;
      case 'reserves': return `reserves ${n1(v)}%`;
      case 'tax': return `tax collection ${n1(v)}pt`;
      case 'intel': return `intelligence ${n1(v)}%`;
      case 'ready': return `readiness ${n1(v)}%`;
      case 'troops': return `army ${n1(v)}%`;
      case 'equip': return `weapons ${n1(v)}%`;
      case 'air': return `air force ${n1(v)}%`;
      case 'warsup': return `war support ${n1(v)}%`;
      case 'sup': return `support ${n1(v)}`;
      case 'vote': return `the next vote ${n1(v)}`;
      case 'gov': return `government stability ${n1(v)}`;
    }
  });
}
export function hintOf(f: Fx, more: More = {}): string {
  const list = wordsOf(f), g = more.bet;
  if (more.note) list.push(more.note);
  const mind = (t?: Then) => [t?.say, t?.back ? `${KINDS[t.back].who} will remember this` : ''].filter(Boolean).join(', ');
  if (more.back) list.push(mind(more));
  if (g) {
    const win = [...wordsOf(g.win[0]), mind(g.win[2])].filter(Boolean).join(', '), lose = [...wordsOf(g.lose[0]), mind(g.lose[2])].filter(Boolean).join(', ');
    list.push(`${g.say} (${g.p[0]} in ${g.p[1]})${win ? `: ${win}` : ''}`);
    const worse = !!g.lose[2]?.next && !g.win[2]?.next; // the bad end is the start of something
    if (lose || worse) list.push(`If not: ${[lose, worse ? 'it gets worse' : ''].filter(Boolean).join(', ')}`);
  }
  return upperFirst(list.join(' · ') || 'nothing changes');
}
export function doFx(s: GameState, c: Country, d: D, f: Fx) {
  const E = c.eco, M = c.mil, faction = (id: FactionId, v: number | undefined) => { if (v) sway(c, id, v); };
  const each = (v: number | undefined, ok: (x: Country) => boolean) => { if (v) for (const x of s.countries) if (x.alive && x.id !== c.id && ok(x)) addRelation(s, c.id, x.id, v); };
  const rel = (id: number | undefined, v: number | undefined) => { if (v && id !== undefined && s.countries[id]) addRelation(s, c.id, id, v); };
  if (f.cost) payShare(s, c, f.cost / 100 / DECISION_COST);
  if (f.cash) E.cash += f.cash / 100 * E.gdp;
  if (f.debt) E.debt = Math.max(0, E.debt + f.debt / 100 * E.gdp);
  if (f.stab) stab(c, f.stab);
  if (f.rep) rep(c, f.rep);
  if (f.appr) s.stats.apprBoost = (s.stats.apprBoost ?? 0) + f.appr;
  if (f.pc && c.politics) c.politics.pc = clamp(c.politics.pc + f.pc, 0, 100);
  faction('labour', f.lab); faction('business', f.bus); faction('military', f.mil); faction('nationalists', f.nat); faction('liberals', f.lib); faction('regions', f.reg);
  rel(d.n, f.rel); rel(d.a, f.relA); rel(d.b, f.relB);
  each(f.region, (x) => x.region === c.region); each(f.friends, (x) => getRelation(s, c.id, x.id) > 30);
  each(f.west, (x) => (x.orient ?? 0) > 0.5); each(f.east, (x) => (x.orient ?? 0) < -0.5);
  if (f.invest) E.capital += f.invest / 100 * E.realGdp;
  if (f.infra) E.infra = clamp(E.infra + f.infra, 5, 100);
  if (f.tech) E.tech = clamp(E.tech + f.tech, 0, 100);
  if (f.energy) E.energyCap *= 1 + f.energy / 100;
  if (f.food) E.foodCap *= 1 + f.food / 100;
  if (f.jobs) E.unemployment = Math.max(0.02, E.unemployment + f.jobs / 100);
  if (f.infl) E.inflation = Math.max(0, E.inflation + f.infl / 100);
  if (f.damage) E.damage = clamp(E.damage + f.damage / 100, 0, 1);
  if (f.reserves) E.reserves *= 1 + f.reserves / 100;
  if (f.tax) E.collection = Math.min(0.95, E.collection + f.tax / 100);
  if (f.intel) M.intel = clamp(M.intel + f.intel / 100, 0, 1);
  if (f.ready) M.readiness = clamp(M.readiness + f.ready / 100, 0, 1);
  if (f.troops) M.troops = Math.max(1000, M.troops * (1 + f.troops / 100));
  if (f.equip) M.equipArmy *= 1 + f.equip / 100;
  if (f.air) M.equipAir *= 1 + f.air / 100;
  if (f.warsup) M.warSupport = clamp((M.warSupport ?? 0.6) + f.warsup / 100, 0.02, 1);
  if (f.sup) oppGain(s, f.sup);
  if (f.vote) s.stats.campaign = (s.stats.campaign ?? 0) + f.vote;
  if (f.gov) stab(c, f.gov);
}

// ------------------------------------------------------------------ what a situation looks for
export function neighbourBy(s: GameState, c: Country, geo: Geo, ok: (n: Country) => boolean): D | null {
  const ns = new Set<number>();
  for (const p of c.provinces) for (const q of geo.adj[p] ?? []) { const w = s.owner[q]; if (w >= 0 && w !== c.id) ns.add(w); }
  const d = anyOf(s, [...ns].map((i) => s.countries[i]).filter((n) => n?.alive && ok(n)));
  if (!d) return null;
  // it happens in a town on that border, and the place shown on the card is the same town
  const line = c.provinces.filter((p) => (geo.adj[p] ?? []).some((q) => s.owner[q] === d.n));
  return { ...d, p: line[Math.floor(nextRand(s) * line.length)] ?? c.capital };
}
export function anyOf(s: GameState, list: Country[]): D | null { return list.length ? { n: list[Math.floor(nextRand(s) * list.length)].id } : null; }
export function others(s: GameState, c: Country, ok: (x: Country) => boolean): Country[] { return s.countries.filter((x) => x.alive && x.id !== c.id && ok(x)); }

// ------------------------------------------------------------------ as decisions
/** Here a price is what is charged; the other tables write twice that (DECISION_COST), and the screen halves every hint. */
const tablePrice = (hint: string) => hint.replace(/Costs ([\d.]+)% of GDP/, (_m, v: string) => `Costs ${+(Number(v) / DECISION_COST).toFixed(3)}% of GDP`);
/** Every stage of every situation as an inbox decision (weight 0: only the director opens them). `silence` is what it costs never to answer. */
export function situationEvents(list: Situation[], silence: Fx): EventDef[] {
  return list.flatMap((q) => { sitBook()[q.id] = q; return q.stages.map((st, i): EventDef => ({
    id: `sit_${q.id}_${i}`, icon: q.icon, title: st.title, weight: 0, cooldown: 0, ttl: 10, urgent: st.urgent,
    eligible: () => null, text: st.text,
    ...(st.by ? { speaker: (s: GameState, c: Country, d: D) => ({ name: ctx(s, c, d).p(st.by!.salt), role: st.by!.role, cid: c.id, kind: st.by!.general ? 'general' as const : 'minister' as const, ...(st.by!.about ? { about: true } : {}) }) } : {}),
    ...(st.of > 1 ? { arc: { title: q.stages[i - st.n + 1]?.opens ? q.stages[i - st.n + 1].title : q.title, stage: st.n, of: st.of } } : {}),
    options: st.options.map((a) => ({ label: a.label, hint: tablePrice(a.hint), enabled: a.enabled, apply: a.apply })),
    lapse: (s, c, d) => { doFx(s, c, d, silence); if (st.opens) remember(s, q.id, 0); const w = wordsOf(silence); return w.length ? `${st.left} ${upperFirst(w.join(', '))}.` : st.left; },
  })); });
}
