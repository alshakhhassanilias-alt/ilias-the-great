/**
 * Will: orders in plain words, turned into moves the game can make.
 *
 * Whoever does the reading (the live AI in src/ai, or the small built-in reader below), the result is the same short
 * list of `Act`s, and everything passes through `applyAct`. It checks each move against the state of the world, so
 * nobody can talk the game into something impossible: a treaty still needs the other side to agree, a purchase still
 * costs money, a war still needs a cause, and a free-form order only ever has small, bounded effects.
 *
 * The simulation stays deterministic: the same acts on the same world always give the same result.
 */
import type { Geo } from './geo';
import { clamp, fmtMoney } from './util';
import { logEvent } from './log';
import { cableText } from './cables';
import { addArms } from './agency';
import { goToWar, startStandoff, standoffBetween } from './standoff';
import { marchSums } from './reckon';
import { NEED } from './plots';
import { assessAttack } from './ai';
import { strength } from './military';
import { evaluatePeace, makePeace, canDeclareWar, type PeaceKind } from './war';
import { applyTreaty, cancelTreaty, evaluateProposal, imposeSanction, liftSanction, propose, PROPOSAL_LABEL, type Proposal } from './diplomacy';
import { actAid, actCancel, actDeclareWar, actGuarantee, actPeace, actPropose, actSanction, actSummit, borrow, buildProject, BUDGET_LIMITS, buyEquipment, demobilize, fund, recruit, repayDebt, setBudget, type Project } from './actions';
import { actMobilise } from './warmode';
import { addRelation, areAtWar, getRelation, getTreaty, hasAlliance, hasGuarantee, isAtWar, sanctionLevel, warBetween } from './relations';
import { asYou, opinionOf } from './minds';
import type { Budget, CountryId, GameState } from './types';

export type Verb = 'propose' | 'cancel' | 'sanction' | 'embargo' | 'lift' | 'war' | 'peace' | 'aid' | 'protect' | 'threaten' | 'improve' | 'insult'
  | 'arm' | 'disarm' | 'recruit' | 'buy' | 'budget' | 'build' | 'borrow' | 'repay' | 'mobilise' | 'say';
export interface Act {
  do: Verb;
  /** the other country, by id */
  to?: CountryId;
  /** treaty kind, budget line, equipment, project or peace terms */
  kind?: string;
  /** an amount: % of GDP, thousands of soldiers, or a level */
  n?: number;
  /** words that go with it (a speech, the issue of a quarrel) */
  text?: string;
}
export interface Fx { stability?: number; approval?: number; reputation?: number; /** % of GDP, negative = cost */ cash?: number; relations?: { id: CountryId; d: number }[] }
export interface Later { tick: number; text: string; fx: Fx }
export interface PlannedMove { tick: number; by: CountryId; act: Act; why?: string }
export interface OrderRec { tick: number; text: string; reply: string; did: string[] }
export interface TalkLine { tick: number; me: boolean; text: string }
export interface Done { ok: boolean; message: string }

const TREATIES: Proposal[] = ['trade', 'nap', 'alliance', 'coop'];
const treatyOf = (k?: string): Proposal | null => (TREATIES.includes(k as Proposal) ? (k as Proposal) : null);
const finite = (v: unknown, d: number) => (typeof v === 'number' && Number.isFinite(v) ? v : d);
export const inOffice = (s: GameState) => !s.legacy || s.settings.mode !== 'legacy' || s.legacy.status === 'office';

// ------------------------------------------------------------------ names
const ALIAS: Record<string, string> = {
  us: 'United States of America', usa: 'United States of America', america: 'United States of America', 'united states': 'United States of America', 'the states': 'United States of America',
  uk: 'United Kingdom', britain: 'United Kingdom', 'great britain': 'United Kingdom', england: 'United Kingdom', uae: 'United Arab Emirates', emirates: 'United Arab Emirates',
  korea: 'South Korea', 'dr congo': 'Dem. Rep. Congo', drc: 'Dem. Rep. Congo', turkiye: 'Turkey', 'türkiye': 'Turkey', holland: 'Netherlands', czechia: 'Czech Republic', saudi: 'Saudi Arabia', ksa: 'Saudi Arabia',
};
const norm = (x: string) => x.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/^the /, '').replace(/[^a-z0-9 .'-]/g, '').trim();
/** A living country by its name, a common short name or its three-letter code. */
export function findCountry(s: GameState, q: unknown): CountryId {
  if (typeof q === 'number') return s.countries[q]?.alive ? q : -1;
  if (typeof q !== 'string' || !q.trim()) return -1;
  const n = norm(q), full = norm(ALIAS[n] ?? q);
  const hit = s.countries.find((c) => c.alive && (norm(c.name) === full || c.iso3.toLowerCase() === n || norm(c.baseName ?? '') === full));
  if (hit) return hit.id;
  const part = full.length >= 4 ? s.countries.filter((c) => c.alive && norm(c.name).startsWith(full)) : [];
  return part.length === 1 ? part[0].id : -1;
}
/** Every living country named in a text, in the order it is mentioned. */
export function countriesIn(s: GameState, text: string): CountryId[] {
  const t = ` ${norm(text).replace(/[.']s?\b/g, ' ')} `, out: { id: number; at: number; len: number }[] = [];
  const look = (name: string, id: number) => { const m = new RegExp(`(^|[^a-z])${norm(name).replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}([^a-z]|$)`).exec(t); if (m) out.push({ id, at: m.index, len: name.length }); };
  for (const c of s.countries) if (c.alive) look(c.name, c.id);
  for (const [k, v] of Object.entries(ALIAS)) { if (k === 'us') continue; const c = s.countries.find((x) => x.alive && x.name === v); if (c) look(k, c.id); }
  if (/\bUS\b|\bU\.S\./.test(text)) { const c = s.countries.find((x) => x.alive && x.name === ALIAS.us); if (c) out.push({ id: c.id, at: Math.max(0, text.search(/\bUS\b|\bU\.S\./)), len: 2 }); }
  // "Guinea" inside "Papua New Guinea" is not Guinea
  out.sort((a, b) => b.len - a.len);
  const kept: typeof out = [];
  for (const x of out) if (!kept.some((y) => x.at >= y.at && x.at < y.at + y.len + 1 && y.id !== x.id)) kept.push(x);
  return [...new Set(kept.sort((a, b) => a.at - b.at).map((x) => x.id))];
}

// ------------------------------------------------------------------ making a move
const PROJECTS: Project[] = ['industry', 'infra', 'energy', 'farms', 'research'];
const LEVERS: Record<string, keyof Budget> = {
  taxincome: 'taxIncome', incometax: 'taxIncome', taxcorporate: 'taxCorporate', corporatetax: 'taxCorporate', taxvat: 'taxVat', vat: 'taxVat', social: 'social', health: 'social', infra: 'infra', infrastructure: 'infra',
  industry: 'industry', education: 'education', military: 'military', defence: 'military', defense: 'military', intel: 'intel',
};
export const leverOf = (k?: string): keyof Budget | null => LEVERS[(k ?? '').toLowerCase().replace(/[^a-z]/g, '')] ?? null;

/** The player's move: the same functions the buttons use, with the same prices and the same refusals. */
function playerAct(s: GameState, geo: Geo, a: Act): Done {
  const me = s.player, C = s.countries[me], to = a.to ?? -1, T = s.countries[to];
  const needs = ['propose', 'cancel', 'sanction', 'embargo', 'lift', 'war', 'peace', 'aid', 'protect', 'threaten', 'improve', 'insult'].includes(a.do);
  if (!inOffice(s)) return { ok: false, message: 'You are out of office: the government does not take your orders.' };
  if (needs && (!T?.alive || to === me)) return { ok: false, message: 'No such country.' };
  switch (a.do) {
    case 'propose': { const k = treatyOf(a.kind); if (!k) return { ok: false, message: 'That is not a treaty we can offer.' }; if (getTreaty(s, me, to)?.[k]) return { ok: false, message: `We already have a ${PROPOSAL_LABEL[k].toLowerCase()} with ${T.name}.` }; const r = actPropose(s, geo, me, to, k); return { ok: r.ok, message: r.ok ? `${T.name} signs a ${PROPOSAL_LABEL[k].toLowerCase()}.` : `${T.name} says no to a ${PROPOSAL_LABEL[k].toLowerCase()}: ${r.message}` }; }
    case 'cancel': { const k = treatyOf(a.kind); if (!k || !getTreaty(s, me, to)?.[k]) return { ok: false, message: `There is no such treaty with ${T.name}.` }; actCancel(s, me, to, k); return { ok: true, message: `We end our ${PROPOSAL_LABEL[k].toLowerCase()} with ${T.name}.` }; }
    case 'sanction': case 'embargo': { const l = a.do === 'embargo' ? 2 : 1; if (sanctionLevel(s, me, to) >= l) return { ok: false, message: `${T.name} is already under our sanctions.` }; actSanction(s, me, to, l); return { ok: true, message: `${l === 2 ? 'Full embargo' : 'Sanctions'} on ${T.name}.` }; }
    case 'lift': if (!sanctionLevel(s, me, to)) return { ok: false, message: `We have no sanctions on ${T.name}.` }; actSanction(s, me, to, 0); return { ok: true, message: `Sanctions on ${T.name} lifted.` };
    case 'war': { const r = actDeclareWar(s, geo, me, to); return { ok: r.ok, message: r.ok ? `We are at war with ${T.name}.` : r.message }; }
    case 'peace': { const kind = (['status_quo', 'restore', 'demand', 'concede', 'surrender'].includes(a.kind ?? '') ? a.kind : 'status_quo') as PeaceKind; const r = actPeace(s, geo, me, to, { kind, share: clamp(finite(a.n, 20) / 100, 0.05, 0.6) }); return { ok: r.ok, message: r.ok ? `Peace with ${T.name}.` : `${T.name} turns down our terms. ${(r.reasons ?? []).slice(0, 2).join('. ')}` }; }
    case 'aid': { const r = actAid(s, me, to, clamp(finite(a.n, 0.2), 0.05, 1) / 100); return r; }
    case 'protect': return actGuarantee(s, me, to, true);
    case 'threaten': { if (standoffBetween(s, me, to)) return { ok: false, message: `We are already in a stand-off with ${T.name}.` }; const k = startStandoff(s, geo, me, to, { about: a.text ? a.text.slice(0, 80).replace(/[.!?]+$/, '') : undefined, heat: 0.5 }); return k ? { ok: true, message: `A stand-off with ${T.name} begins over ${k.about}. Their answer comes in a few weeks.` } : { ok: false, message: `We cannot pick that fight with ${T.name} now${hasAlliance(s, me, to) ? ': it is our ally' : ''}.` }; }
    case 'improve': return actSummit(s, me, to);
    case 'insult': addRelation(s, me, to, -8); return { ok: true, message: `Relations with ${T.name} −8.` };
    case 'recruit': case 'arm': { const n = clamp(finite(a.n, 20), 1, 400) * 1000; return recruit(s, me, Math.min(n, C.mil.troops * 0.5 + 5000)); }
    case 'disarm': return demobilize(s, me, clamp(finite(a.n, 10), 1, 400) * 1000);
    case 'buy': return buyEquipment(s, me, a.kind === 'air' || a.kind === 'navy' ? a.kind : 'army', clamp(finite(a.n, 0.3), 0.05, 1.5) / 100);
    case 'budget': {
      const k = leverOf(a.kind); if (!k) return { ok: false, message: 'There is no such line in the budget.' };
      const now = C.budget[k], want = finite(a.n, now * 100) / 100, [lo, hi] = BUDGET_LIMITS[k];
      // one order moves a line a realistic distance, not from nothing to everything
      const step = k.startsWith('tax') ? 0.05 : 0.02, v = clamp(clamp(want, now - step, now + step), lo, hi);
      setBudget(s, me, k, v);
      const label: Record<string, string> = { taxIncome: 'Income tax', taxCorporate: 'Corporate tax', taxVat: 'VAT', social: 'Social spending', infra: 'Infrastructure spending', industry: 'Industry spending', education: 'Education spending', military: 'Defence spending', intel: 'Intelligence spending' };
      return { ok: true, message: `${label[k] ?? k}: ${(now * 100).toFixed(1)}% → ${(v * 100).toFixed(1)}%${Math.abs(v - want) > 0.0005 ? ' (as far as one order goes)' : ''}.` };
    }
    case 'build': return buildProject(s, me, PROJECTS.includes(a.kind as Project) ? (a.kind as Project) : 'infra', clamp(finite(a.n, 0.5), 0.1, 2) / 100);
    case 'borrow': return borrow(s, me, clamp(finite(a.n, 1), 0.2, 5) / 100);
    case 'repay': return repayDebt(s, me, clamp(finite(a.n, 1), 0.2, 5) / 100);
    case 'mobilise': return actMobilise(s, clamp(Math.round(finite(a.n, 1)), 0, 3) as 0 | 1 | 2 | 3);
    case 'say': return { ok: true, message: '' };
    default: return { ok: false, message: 'Nobody in the ministry knows how to do that.' };
  }
}

/** A foreign government's move. A leader may be bold, but not mad: the world has to bear it out. */
function foreignAct(s: GameState, geo: Geo, by: CountryId, a: Act, why?: string): Done {
  const C = s.countries[by], to = a.to ?? -1, T = s.countries[to];
  const no = (message: string): Done => ({ ok: false, message });
  const because = why ? ` ${why.replace(/[.\s]*$/, '')}.` : '';
  if (!C?.alive || by === s.player) return no('not theirs to order');
  if (a.do === 'arm' || a.do === 'disarm' || a.do === 'recruit') { addArms(s, by, a.do === 'disarm' ? -0.1 : 0.12); logEvent(s, `${C.name} ${a.do === 'disarm' ? 'cuts its forces' : 'announces a new arms programme'}.${because}`, 'war', [by]); return { ok: true, message: '' }; }
  if (a.do === 'say') { if (!a.text) return no('nothing to say'); logEvent(s, `${C.leader?.name ?? 'The government'} of ${C.name}: "${a.text.slice(0, 220)}"`, 'diplo', T?.alive ? [by, to] : [by], to === s.player); return { ok: true, message: '' }; }
  if (!T?.alive || to === by) return no('no such country');
  const rel = getRelation(s, by, to), foe = areAtWar(s, by, to), tell = (text: string, kind: 'diplo' | 'war' | 'danger' | 'peace' = 'diplo') => logEvent(s, `${text}${because}`, kind, [by, to], to === s.player);
  switch (a.do) {
    case 'improve': if (foe) return no('at war'); addRelation(s, by, to, 7); tell(`${C.name} reaches out to ${T.name}.`); return { ok: true, message: '' };
    case 'insult': addRelation(s, by, to, -7); tell(`${C.name} attacks ${T.name} in public.`); return { ok: true, message: '' };
    case 'propose': {
      const k = treatyOf(a.kind); if (!k || foe || getTreaty(s, by, to)?.[k]) return no('not open');
      if (to === s.player) { propose(s, geo, by, to, k); return { ok: true, message: '' }; }
      const ev = evaluateProposal(s, geo, by, to, k);
      if (ev.score < ev.needed - 0.15) { addRelation(s, by, to, 1); return no('they would refuse'); }
      applyTreaty(s, by, to, k); return { ok: true, message: '' };
    }
    case 'cancel': { const k = treatyOf(a.kind); if (!k || !getTreaty(s, by, to)?.[k]) return no('no such treaty'); if (rel > 55) return no('they are too close for that'); cancelTreaty(s, by, to, k); if (to === s.player && a.text) cableText(s, by, a.text.slice(0, 260), 'angry'); return { ok: true, message: '' }; }
    case 'sanction': case 'embargo': if (rel > 40 || hasAlliance(s, by, to) && rel > 10) return no('they are friends'); if (sanctionLevel(s, by, to) >= (a.do === 'embargo' ? 2 : 1)) return no('already in force'); imposeSanction(s, by, to, a.do === 'embargo' ? 2 : 1); return { ok: true, message: '' };
    case 'lift': if (!sanctionLevel(s, by, to)) return no('none in force'); liftSanction(s, by, to); return { ok: true, message: '' };
    case 'aid': { const v = clamp(finite(a.n, 0.1), 0.02, 0.4) / 100 * C.eco.gdp; if (C.eco.debt / C.eco.gdp > 1.8) return no('it cannot afford to'); C.eco.cash -= v; T.eco.cash += v; addRelation(s, by, to, 7); tell(`${C.name} sends ${fmtMoney(v)} to ${T.name}.`); return { ok: true, message: '' }; }
    case 'protect': if (hasGuarantee(s, by, to) || rel < 5 || strength(C) < strength(T)) return no('not credible'); s.guarantees.push(`${by}>${to}`); addRelation(s, by, to, 10); tell(`${C.name} promises to defend ${T.name}.`); return { ok: true, message: '' };
    case 'threaten': return startStandoff(s, geo, by, to, { about: a.text ? a.text.slice(0, 80).replace(/[.!?]+$/, '') : undefined, heat: 0.45 }) ? { ok: true, message: '' } : no('not possible');
    case 'war': {
      if (!canDeclareWar(s, by, to).ok || hasAlliance(s, by, to)) return no('not possible');
      const k = standoffBetween(s, by, to), r = assessAttack(s, geo, C, T).ratio;
      // no war out of a clear sky, none it would certainly lose, none between nuclear powers
      if (C.mil.nuclear && T.mil.nuclear) return startStandoff(s, geo, by, to, { heat: 0.7 }) ? { ok: true, message: '' } : no('both have the bomb');
      if (!k || k.stage < 2) return k ? no('the quarrel is still young') : startStandoff(s, geo, by, to, { about: a.text?.slice(0, 80), heat: 0.75 }) ? { ok: true, message: '' } : no('not possible');
      if (r < 0.9 || rel > -10) return no('it would be madness');
      // the player can read their sum, so it holds for the live AI too (reckon.ts)
      if (marchSums(s, geo, k).total < NEED) return no('it is not sure enough');
      if (!goToWar(s, geo, k, why ? why.replace(/[.\s]*$/, '').slice(0, 120) : undefined).ok) return no('not possible');
      return { ok: true, message: '' };
    }
    case 'peace': { const w = warBetween(s, by, to); if (!w) return no('not at war'); if (to === s.player) { if (!s.offers.some((o) => o.from === by && o.kind === 'peace')) s.offers.push({ id: s.nextOfferId++, from: by, kind: 'peace', terms: { kind: 'status_quo' }, tick: s.tick }); return { ok: true, message: '' }; } const ev = evaluatePeace(s, geo, by, to, { kind: 'status_quo' }); if (ev.willingness < ev.required - 0.2) return no('the other side fights on'); makePeace(s, geo, by, to, { kind: 'status_quo' }); return { ok: true, message: '' }; }
    default: return no('not something a government does');
  }
}
export function applyAct(s: GameState, geo: Geo, by: CountryId, a: Act, why?: string): Done {
  return by === s.player ? playerAct(s, geo, a) : foreignAct(s, geo, by, a, why);
}

// ------------------------------------------------------------------ free-form effects
/** Anything else you can think of ("host a world music festival") moves the numbers a little. The more of it in a short time, the less it does. */
export function applyFx(s: GameState, fx: Fx, what: string, free = false): string[] {
  const c = s.countries[s.player], k = 1 / (1 + (s.stats.fxTired ?? 0)) ** 2, out: string[] = [];
  if (!free) s.stats.fxTired = +((s.stats.fxTired ?? 0) + 0.5).toFixed(3);
  const cash = clamp(finite(fx.cash, 0), -2, 0.3);
  if (cash < 0) { const f = fund(s, c.id, (-cash / 100) * c.eco.gdp, what.slice(0, 60)); if (!f.ok) return ['The treasury cannot pay for it.']; out.push(`cost ${fmtMoney((-cash / 100) * c.eco.gdp)}`); }
  else if (cash > 0) { const v = (cash / 100) * k * c.eco.gdp; c.eco.cash += v; out.push(`brings in ${fmtMoney(v)}`); }
  const num = (v: unknown, m: number) => { const x = clamp(finite(v, 0), -m, m); return x > 0 ? x * k : x; };
  const sg = (v: number) => `${v > 0 ? '+' : '−'}${Math.abs(v).toFixed(Math.abs(v) < 1 ? 1 : 0)}`;
  const st = num(fx.stability, 4), ap = num(fx.approval, 5), rp = num(fx.reputation, 5);
  if (st) { c.eco.stability = clamp(c.eco.stability + st, 0, 100); out.push(`stability ${sg(st)}`); }
  if (ap) { s.stats.apprBoost = clamp((s.stats.apprBoost ?? 0) + ap, -15, 12); out.push(`approval ${sg(ap)}`); }
  if (rp) { c.reputation = clamp(c.reputation + rp, 0, 100); out.push(`reputation ${sg(rp)}`); }
  for (const r of (fx.relations ?? []).slice(0, 6)) { if (r.id === c.id || !s.countries[r.id]?.alive) continue; const d = num(r.d, 10); if (d) { addRelation(s, c.id, r.id, d); out.push(`${s.countries[r.id].name} ${sg(d)}`); } }
  return out;
}

/** Weekly: planned moves and consequences whose time has come. */
export function stepLater(s: GameState, geo: Geo) {
  if (s.stats.fxTired) { s.stats.fxTired = +(s.stats.fxTired * 0.94).toFixed(4); if (s.stats.fxTired < 0.02) delete s.stats.fxTired; }
  if (s.tick % 4 === 0) for (const k of Object.keys(s.talks ?? {})) { const q = `talk:${k}`; if (s.stats[q]) { s.stats[q] *= 0.4; if (s.stats[q] < 0.1) delete s.stats[q]; } }
  if (s.moves?.length) {
    const due = s.moves.filter((m) => m.tick <= s.tick);
    if (due.length) { s.moves = s.moves.filter((m) => m.tick > s.tick); for (const m of due) { const r = foreignAct(s, geo, m.by, m.act, m.why); s.stats[r.ok ? 'movesDone' : 'movesRefused'] = (s.stats[r.ok ? 'movesDone' : 'movesRefused'] ?? 0) + 1; } }
  }
  if (s.later?.length) {
    const due = s.later.filter((m) => m.tick <= s.tick);
    if (due.length) { s.later = s.later.filter((m) => m.tick > s.tick); for (const l of due) { const got = applyFx(s, l.fx, l.text, true); logEvent(s, `${l.text}${got.length ? ` (${got.join(', ')})` : ''}`, 'info', [s.player], true, { big: true }); } }
  }
}
export function noteOrder(s: GameState, text: string, reply: string, did: string[]) {
  (s.orders ??= []).push({ tick: s.tick, text: text.slice(0, 400), reply: reply.slice(0, 600), did: did.slice(0, 12) });
  if (s.orders.length > 24) s.orders.shift();
}
export function noteTalk(s: GameState, id: CountryId, me: boolean, text: string) {
  const t = ((s.talks ??= {})[id] ??= []);
  t.push({ tick: s.tick, me, text: text.slice(0, 800) });
  if (t.length > 16) t.splice(0, t.length - 16);
}

// ------------------------------------------------------------------ the built-in reader
/** Reads simple orders without any AI: a verb and the countries it is about. Empty when it does not understand. */
export function readOrder(s: GameState, text: string): Act[] {
  const acts: Act[] = [];
  // each clause on its own: "embargo Russia and ally with Finland"
  for (const part of text.split(/[;.\n]|,? then |,? and (?=(?:sign|ally|embargo|sanction|declare|attack|invade|offer|propose|make|raise|cut|lower|increase|recruit|build|send|lift|cancel|end|threaten|protect|guarantee|invest|borrow|repay|improve|buy|mobili[sz]e|leave|break)\b)/i)) {
    const t = norm(part), who = countriesIn(s, part).filter((x) => x !== s.player), num = /(\d+(?:\.\d+)?)\s*(k|thousand|m|million|%|percent)?/.exec(t);
    if (!t) continue;
    const each = (a: Omit<Act, 'to'>) => { for (const to of who.slice(0, 6)) acts.push({ ...a, to }); };
    const pctN = num && (num[2] === '%' || num[2] === 'percent') ? Number(num[1]) : undefined;
    const treaty = /free trade|\btrade\b/.test(t) ? 'trade' : /non.?aggression|\bnap\b/.test(t) ? 'nap' : /cooperat|exercises/.test(t) ? 'coop' : /\ball(y|iance|ies)\b/.test(t) ? 'alliance' : '';
    if (/\bpeace\b|ceasefire|cease fire|end the war/.test(t)) { const foes = who.length ? who : s.countries.filter((c) => c.alive && areAtWar(s, s.player, c.id)).map((c) => c.id); for (const to of foes) acts.push({ do: 'peace', to, kind: /surrender/.test(t) ? 'surrender' : /give|concede/.test(t) ? 'concede' : /border/.test(t) ? 'restore' : 'status_quo' }); }
    else if (/(cancel|end|break|leave|tear up|withdraw from|quit)\b/.test(t) && treaty) each({ do: 'cancel', kind: treaty });
    else if (/(lift|remove|end|drop|ease)\b.*(sanction|embargo|tariff)/.test(t)) each({ do: 'lift' });
    else if (/embargo|blockade trade/.test(t)) each({ do: 'embargo' });
    else if (/sanction/.test(t)) each({ do: 'sanction' });
    else if (/declare war|\binvade\b|\battack\b|go to war|\bconquer\b/.test(t)) each({ do: 'war' });
    else if (/threaten|ultimatum|demand|pressure/.test(t)) each({ do: 'threaten' });
    else if (/guarantee|protect|defend\b/.test(t) && who.length) each({ do: 'protect' });
    else if (/\baid\b|send money|donate|help\b/.test(t) && who.length) each({ do: 'aid', n: pctN ?? 0.2 });
    else if (treaty && who.length) each({ do: 'propose', kind: treaty });
    else if (/summit|improve relations|befriend|be friends|closer to|meet /.test(t) && who.length) each({ do: 'improve' });
    else if (/mobili[sz]e/.test(t)) acts.push({ do: 'mobilise', n: /total|full/.test(t) ? 3 : /general/.test(t) ? 2 : 1 });
    else if (/recruit|more (soldiers|troops|men)|bigger army|expand the army|enlist/.test(t)) acts.push({ do: 'recruit', n: num ? Number(num[1]) * (/m/.test(num[2] ?? '') ? 1000 : num[2] ? 1 : Number(num[1]) >= 1000 ? 0.001 : 1) : 20 });
    else if (/tank|artillery|plane|jet|fighter|drone|ship|frigate|submarine|navy|air force|weapons/.test(t) && /buy|order|purchase|get|more/.test(t)) acts.push({ do: 'buy', kind: /plane|jet|fighter|drone|air/.test(t) ? 'air' : /ship|frigate|submarine|navy/.test(t) ? 'navy' : 'army', n: pctN ?? 0.4 });
    else if (/\btax|\bvat\b|spending|budget|defen[cs]e|education|health|pension|military/.test(t) && /raise|increase|more|higher|cut|lower|reduce|less|double|set|spend/.test(t)) {
      const kind = /corporat|business|compan/.test(t) ? 'taxCorporate' : /\bvat\b|sales/.test(t) ? 'taxVat' : /tax/.test(t) ? 'taxIncome' : /defen|military|army/.test(t) ? 'military' : /educat|school|universit/.test(t) ? 'education' : /infra|road|rail/.test(t) ? 'infra' : /industr/.test(t) ? 'industry' : 'social';
      const now = s.countries[s.player].budget[kind as keyof Budget] * 100, down = /cut|lower|reduce|less/.test(t), step = kind.startsWith('tax') ? 3 : 0.7;
      acts.push({ do: 'budget', kind, n: pctN !== undefined && /\bto\b|\bat\b|set/.test(t) ? pctN : now + (down ? -1 : 1) * (pctN ?? step) });
    }
    else if (/repay|pay (off|down|back)/.test(t)) acts.push({ do: 'repay', n: pctN ?? 1 });
    else if (/borrow|take a loan|issue bonds/.test(t)) acts.push({ do: 'borrow', n: pctN ?? 1 });
    else if (/build|invest|construct|expand/.test(t)) acts.push({ do: 'build', kind: /factor|industr/.test(t) ? 'industry' : /energy|power|nuclear plant|electric/.test(t) ? 'energy' : /farm|food|agricult/.test(t) ? 'farms' : /research|science|lab|tech/.test(t) ? 'research' : 'infra', n: pctN ?? 0.5 });
  }
  return acts.slice(0, 10);
}
/** Is anything going on that would make a leader pick up the phone? (used to choose who the live AI plays) */
export const busy = (s: GameState, id: CountryId) => isAtWar(s, id) || (s.standoffs ?? []).some((k) => k.a === id || k.b === id);

// ------------------------------------------------------------------ what comes out of a conversation
export interface Said { say: string; relation: number; acts: Act[] }
/** A foreign leader's answer takes effect: their view of you, and anything they decided to do. A treaty they agree to arrives as an offer for you to sign. */
export function takeAnswer(s: GameState, geo: Geo, id: CountryId, r: Said): string[] {
  const me = s.player, C = s.countries[id], notes: string[] = [];
  // one long call cannot buy a friendship: each call within a month counts for less
  const k = `talk:${id}`, n = s.stats[k] ?? 0, d = clamp(r.relation, -5, 5) / (1 + n);
  s.stats[k] = n + 0.5;
  if (Math.abs(d) >= 0.2) { addRelation(s, id, me, d); if (Math.abs(d) >= 0.5) notes.push(`Relations ${d > 0 ? '+' : '−'}${Math.abs(d).toFixed(1)}`); }
  for (const a of r.acts.slice(0, 3)) {
    const kind = treatyOf(a.kind);
    if (a.do === 'propose' && a.to === me && kind) {
      if (getTreaty(s, me, id)?.[kind] || areAtWar(s, me, id)) continue;
      const ev = evaluateProposal(s, geo, me, id, kind);
      if (ev.score < ev.needed - 0.35) { notes.push(`${C.name}'s cabinet blocks the ${PROPOSAL_LABEL[kind].toLowerCase()} for now: ${ev.reasons[0] ?? 'too soon'}`); continue; }
      s.offers = s.offers.filter((o) => !(o.from === id && o.kind === kind));
      s.offers.push({ id: s.nextOfferId++, from: id, kind, tick: s.tick });
      notes.push(`${C.name} puts a ${PROPOSAL_LABEL[kind].toLowerCase()} on the table`);
      continue;
    }
    const done = foreignAct(s, geo, id, a);
    if (done.ok) notes.push(WHAT[a.do]?.(C.name, a.to !== undefined ? s.countries[a.to].name : '') ?? '');
  }
  return notes.filter(Boolean);
}
const WHAT: Partial<Record<Verb, (c: string, t: string) => string>> = {
  propose: (c, t) => `${c} signs with ${t}`, cancel: (c, t) => `${c} ends a treaty with ${t}`, sanction: (c, t) => `${c} imposes sanctions on ${t}`, embargo: (c, t) => `${c} imposes an embargo on ${t}`,
  lift: (c, t) => `${c} lifts its sanctions on ${t}`, war: (c, t) => `${c} moves against ${t}`, peace: (c, t) => `${c} offers ${t} peace`, aid: (c, t) => `${c} sends money to ${t}`, protect: (c, t) => `${c} promises to defend ${t}`,
  threaten: (c, t) => `${c} opens a stand-off with ${t}`, arm: (c) => `${c} starts arming`, disarm: (c) => `${c} cuts its forces`,
};

/** Without the live AI a leader still answers: a treaty is weighed as usual, anything else gets their honest opinion of you. */
export function plainAnswer(s: GameState, geo: Geo, id: CountryId, text: string): Said {
  const C = s.countries[id], t = norm(text), rel = getRelation(s, id, s.player);
  const act = readOrder(s, `${text} ${C.name}`).find((a) => a.to === id);
  if (act?.do === 'propose') {
    const k = treatyOf(act.kind)!, ev = evaluateProposal(s, geo, s.player, id, k);
    if (getTreaty(s, id, s.player)?.[k]) return { say: 'We have signed that already. Let us keep it.', relation: 0, acts: [] };
    return ev.accept ? { say: 'My government can agree to that. The papers are on their way to you.', relation: 1, acts: [{ do: 'propose', to: s.player, kind: k }] } : { say: `Not today. ${ev.reasons.slice(0, 2).join('. ')}.`, relation: 0, acts: [] };
  }
  if (act?.do === 'lift') return sanctionLevel(s, id, s.player) ? rel > -10 ? { say: 'We have both paid enough for this. The sanctions will go.', relation: 1, acts: [{ do: 'lift', to: s.player }] } : { say: 'They will go when you give us a reason to lift them.', relation: 0, acts: [] } : { say: 'There is nothing to lift on our side.', relation: 0, acts: [] };
  if (act?.do === 'peace' && areAtWar(s, id, s.player)) { const ev = evaluatePeace(s, geo, s.player, id, { kind: 'status_quo' }); return ev.accept ? { say: 'Enough. I will send you terms tonight.', relation: 1, acts: [{ do: 'peace', to: s.player }] } : { say: `We are not finished. ${ev.reasons[0] ?? ''}`.trim(), relation: 0, acts: [] }; }
  if (act?.do === 'war' || act?.do === 'threaten' || /threat|crush|destroy|regret|bomb/.test(t)) return { say: rel < -20 ? 'Say that again in front of the cameras, and see what happens.' : 'I will pretend I did not hear that. Once.', relation: -4, acts: [] };
  const op = opinionOf(s, id, s.player), why = op.reasons[0] ? asYou(op.reasons[0].label) : '';
  if (/thank|friend|respect|congrat|sorry|apolog/.test(t)) return { say: rel > 20 ? 'Kind of you. My door is open.' : 'Words are cheap. Show me.', relation: rel > -30 ? 1.5 : 0.5, acts: [] };
  return { say: Math.abs(op.v) > 6 && why ? `You want to know what we think here? That you ${why}. ${op.v > 0 ? 'We noticed, and we are glad of it.' : 'We noticed, and we do not forget.'}` : `${C.goal ? `My country has one aim: ${C.goal.text[0].toLowerCase()}${C.goal.text.slice(1)}. ` : ''}${rel > 30 ? 'Help us with that and you have a friend.' : 'Stay out of our way and we will stay out of yours.'}`, relation: 0, acts: [] };
}
