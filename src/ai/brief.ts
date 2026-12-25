/** What the live AI is told about the world, and how its answers become moves (sim/will.ts checks every one of them). */
import { askText, marchSums } from '../sim/reckon';
import { geoRefGet } from '../sim/geoRef';
import { waysOf } from '../sim/charter';
import type { Story } from '../sim/newsroom';
import { think } from './bridge';
import { dateLabel } from '../sim/tick';
import { isCapture } from '../sim/log';
import { majors } from '../sim/drama';
import { strength } from '../sim/military';
import { agendaOf, commitLabel, moodOf, opinionOf, topDrives } from '../sim/minds';
import { traitsText, grudgesOf } from '../sim/leaders';
import { approval } from '../sim/approval';
import { strainOf } from '../sim/agency';
import { alliesOf, getRelation, getTreaty, orgsOf, sanctionLevel } from '../sim/relations';
import { warScore } from '../sim/war';
import { findCountry, type Act, type Fx, type Later, type PlannedMove, type Verb } from '../sim/will';
import type { CountryId, GameState } from '../sim/types';

const nm = (s: GameState, id: CountryId) => s.countries[id].name;
const pc = (v: number, d = 1) => `${(v * 100).toFixed(d)}%`;
const T = (v: number) => (v >= 1e12 ? `$${(v / 1e12).toFixed(2)}T` : `$${(v / 1e9).toFixed(0)}B`);
const plain = (t: string) => t.replace(/[\p{Extended_Pictographic}\u{FE0F}\u{1F1E6}-\u{1F1FF}]/gu, '').replace(/\s+/g, ' ').trim();

/** Who matters now: the great powers, whoever is in a quarrel or a war with a big one, and the player's own circle. */
export function cast(s: GameState, extra: CountryId[] = []): CountryId[] {
  const ids = new Set<CountryId>(extra);
  for (const x of [...majors(s)].map((i) => s.countries[i]).sort((a, b) => strength(b) - strength(a)).slice(0, 12)) ids.add(x.id);
  for (const k of s.standoffs ?? []) { ids.add(k.a); ids.add(k.b); }
  for (const w of s.wars.slice(0, 5)) { ids.add(w.attackers[0]); ids.add(w.defenders[0]); }
  if (s.rival >= 0) ids.add(s.rival);
  const near = s.countries.filter((c) => c.alive && s.stats[`nb:${s.player}:${c.id}`] === 1).sort((a, b) => strength(b) - strength(a)).slice(0, 4);
  for (const c of near) ids.add(c.id);
  ids.delete(s.player);
  return [...ids].filter((i) => s.countries[i]?.alive).slice(0, 22);
}
function line(s: GameState, id: CountryId): string {
  const c = s.countries[id], me = s.player, a = agendaOf(s, c), m = moodOf(c), op = opinionOf(s, id, me);
  const t = getTreaty(s, id, me), bonds = [t?.alliance && 'ALLIES', t?.trade && 'trade deal', t?.nap && 'non-aggression pact', t?.coop && 'military cooperation', sanctionLevel(s, me, id) && `player ${sanctionLevel(s, me, id) === 2 ? 'embargoes' : 'sanctions'} it`, sanctionLevel(s, id, me) && `it ${sanctionLevel(s, id, me) === 2 ? 'embargoes' : 'sanctions'} the player`].filter(Boolean).join(', ');
  const strain = strainOf(s, id, me), gr = grudgesOf(s, id, me).slice(-2).map((g) => g.why).join('; ');
  return `- ${c.name} | ${c.leader ? `${c.leader.name} (${traitsText(c.leader)}; ${commitLabel(c.leader.commit ?? 0)})` : 'no named leader'} | gov ${c.gov}${waysOf(c).length ? `, ${waysOf(c).map((w) => w.title).join(' and ')}` : ''} | GDP ${T(c.eco.gdp)} | army ${Math.round(c.mil.troops / 1000)}k${c.mil.nuclear ? ', nuclear' : ''} | wants: ${c.goal?.text ?? c.intent}; cares about ${topDrives(a).slice(0, 2).join(' and ')} | home: stability ${Math.round(c.eco.stability)}, war-weary ${pc(m.weary, 0)}, feels threatened ${pc(m.threat, 0)}`
    + ` | with player: relations ${Math.round(getRelation(s, id, me))}${bonds ? ` (${bonds})` : ''}${Math.abs(op.v) > 6 && op.reasons[0] ? `, judges the player: ${op.reasons.slice(0, 2).map((r) => r.label).join('; ')}` : ''}${gr ? `, remembers that the player ${gr}` : ''}${strain > 1 ? `, patience with the player ${strain > 4 ? 'almost gone' : 'wearing thin'}` : ''}`;
}
export function worldBrief(s: GameState, extra: CountryId[] = []): string {
  const c = s.countries[s.player], e = c.eco, ids = cast(s, extra);
  const pairs: string[] = [];
  for (let i = 0; i < Math.min(ids.length, 12); i++) for (let j = i + 1; j < Math.min(ids.length, 12); j++) { const r = getRelation(s, ids[i], ids[j]); if (r < -25 || r > 70) pairs.push(`${nm(s, ids[i])}/${nm(s, ids[j])} ${Math.round(r)}`); }
  // a story with its last two steps says more than the same lines scattered over the list
  const news = (s.news ?? []).slice(-22).map((x: Story) => `${dateLabel(x.tick)}: ${plain(x.head).slice(0, 190)}${x.past.length ? ` (before that: ${x.past.slice(-2).map((p) => plain(p.text).slice(0, 110)).join(' / ')})` : ''}`);
  return [
    `DATE: ${dateLabel(s.tick)}. This is an alternate history that left the real one in ${dateLabel(0)}; every person in it is fictional.`,
    `THE PLAYER leads ${c.name}${s.legacy?.leader ? ` as ${s.legacy.leader}` : ''} (gov ${c.gov}). GDP ${T(e.gdp)}, growth ${pc(e.growth)}, inflation ${pc(e.inflation)}, unemployment ${pc(e.unemployment)}, debt ${pc(e.debt / e.gdp, 0)} of GDP, cash ${T(Math.max(0, e.cash))}, stability ${Math.round(e.stability)}/100, approval ${Math.round(approval(s, c))}/100, reputation ${Math.round(c.reputation)}/100, army ${Math.round(c.mil.troops / 1000)}k, defence budget ${pc(c.budget.military)} of GDP, income tax ${pc(c.budget.taxIncome)}, VAT ${pc(c.budget.taxVat)}, corporate tax ${pc(c.budget.taxCorporate)}.`,
    `Player's allies: ${alliesOf(s, c.id).slice(0, 32).map((x) => nm(s, x)).join(', ') || 'none'}. Member of: ${orgsOf(s, c.id).map((o) => o.name).join(', ') || 'nothing'}.`,
    `WARS: ${s.wars.map((w) => `${w.attackers.map((x) => nm(s, x)).join('+')} attacks ${w.defenders.map((x) => nm(s, x)).join('+')} (since ${dateLabel(w.start)}, attacker's score ${warScore(s, w, w.attackers[0]).toFixed(2)})`).join('; ') || 'none'}.`,
    `STAND-OFFS: ${(s.standoffs ?? []).map((k) => `${nm(s, k.a)} against ${nm(s, k.b)} over ${k.about} (${['', 'incident', 'demand refused', 'both mobilising'][k.stage]}; it wants ${askText(s, k)}; ${marchSums(s, geoRefGet(), k).total} in 100 sure to attack, war from 50, in ${Math.max(1, k.next - s.tick)} weeks)`).join('; ') || 'none'}.`,
    `RIVALRIES (heat 0-100): ${(s.feuds ?? []).filter((f) => f.heat > 0.45 && (ids.includes(f.a) || ids.includes(f.b))).sort((a, b) => b.heat - a.heat).slice(0, 14).map((f) => `${nm(s, f.a)} against ${nm(s, f.b)} over ${f.about} (${Math.round(f.heat * 100)})`).join('; ') || 'none'}.`,
    `COUNTRIES THAT MATTER NOW:\n${ids.map((i) => line(s, i)).join('\n')}`,
    pairs.length ? `STRONG FEELINGS BETWEEN THEM (−100..100): ${pairs.slice(0, 40).join('; ')}.` : '',
    `RECENT NEWS:\n${news.join('\n') || 'nothing yet'}`,
    s.orders?.length ? `THE PLAYER'S LAST ORDERS:\n${s.orders.slice(-6).map((o) => `${dateLabel(o.tick)}: "${o.text.slice(0, 160)}" → ${o.did.join(' | ').slice(0, 220) || 'nothing came of it'}`).join('\n')}` : '',
  ].filter(Boolean).join('\n\n');
}

const ROLE = 'You run the world of a grand-strategy game. Be concrete, unsentimental and plausible: states follow interest, fear, pride and memory. Use only leader names given below; never name real living politicians. No emoji. Short plain sentences.';
const ACTS = `ACTS (field "do"): propose (kind: trade|nap|alliance|coop), cancel (same kinds), sanction, embargo, lift, war, peace (kind: status_quo|restore|demand|concede|surrender), aid (n = % of GDP, 0.05-1), protect (guarantee their security), threaten (open a stand-off; text = what it is about as a noun phrase, e.g. "the fishing rights in the strait"), improve, insult. All of these need "to": a country name exactly as listed.`;
const HOME = `Also for the player alone, without "to": recruit (n = thousands of men), disarm (n = thousands), buy (kind: army|air|navy, n = % of GDP), budget (kind: taxIncome|taxCorporate|taxVat|social|infra|industry|education|military|intel, n = the new level in %), build (kind: industry|infra|energy|farms|research, n = % of GDP), borrow (n = % of GDP), repay (n), mobilise (n = 0-3, only in a war).`;
const FX = '"fx": {"stability": -4..4, "approval": -5..5, "reputation": -5..5, "cash": -2..0.3 (% of GDP, negative = it costs), "relations": [{"country": name, "d": -10..10}]}';

// ------------------------------------------------------------------ reading answers
const VERBS: Verb[] = ['propose', 'cancel', 'sanction', 'embargo', 'lift', 'war', 'peace', 'aid', 'protect', 'threaten', 'improve', 'insult', 'arm', 'disarm', 'recruit', 'buy', 'budget', 'build', 'borrow', 'repay', 'mobilise', 'say'];
const str = (v: unknown, n = 600) => (typeof v === 'string' ? plain(v).slice(0, n) : '');
const num = (v: unknown) => (typeof v === 'number' && Number.isFinite(v) ? v : typeof v === 'string' && v.trim() && Number.isFinite(Number(v)) ? Number(v) : undefined);
const list = (v: unknown): Record<string, unknown>[] => (Array.isArray(v) ? v.filter((x): x is Record<string, unknown> => !!x && typeof x === 'object') : []);
export function toAct(s: GameState, r: Record<string, unknown>): Act | null {
  const verb = VERBS.find((v) => v === r.do);
  if (!verb) return null;
  const a: Act = { do: verb };
  if (r.to !== undefined && r.to !== null && r.to !== '') { const id = findCountry(s, r.to); if (id < 0) return null; a.to = id; }
  const kind = str(r.kind, 24), n = num(r.n), text = str(r.text, 260);
  if (kind) a.kind = kind;
  if (n !== undefined) a.n = n;
  if (text) a.text = text;
  return a;
}
function toFx(s: GameState, v: unknown): Fx {
  const r = (v && typeof v === 'object' ? v : {}) as Record<string, unknown>, fx: Fx = {};
  for (const k of ['stability', 'approval', 'reputation', 'cash'] as const) { const n = num(r[k]); if (n) fx[k] = n; }
  const rel = list(r.relations).map((x) => ({ id: findCountry(s, x.country), d: num(x.d) ?? 0 })).filter((x) => x.id >= 0 && x.d);
  if (rel.length) fx.relations = rel;
  return fx;
}
function toMoves(s: GameState, v: unknown, weeks: number, max: number): PlannedMove[] {
  const out: PlannedMove[] = [];
  for (const r of list(v)) {
    const by = findCountry(s, r.by), act = toAct(s, r);
    if (by < 0 || by === s.player || !act || act.to === by) continue;
    const w = Math.max(1, Math.min(weeks, Math.round(num(r.week) ?? 1 + (out.length * weeks) / max)));
    out.push({ tick: s.tick + w, by, act, ...(str(r.why, 200) ? { why: str(r.why, 200) } : {}) });
    if (out.length >= max) break;
  }
  return out;
}

// ------------------------------------------------------------------ the three questions
export interface OrderAnswer { reply: string; acts: Act[]; fx: Fx; headline: string; later: Later[]; moves: PlannedMove[] }
/** Read the player's order: what the government does, what it causes at once, what follows, who abroad reacts. */
export async function askOrder(s: GameState, text: string, signal?: AbortSignal): Promise<OrderAnswer | null> {
  const r = await think(`${ROLE}\n\n${worldBrief(s, [])}\n\n${ACTS}\n${HOME}\n\nThe player gives this order, in their own words:\n"""${text.slice(0, 1500)}"""\n\nTurn it into what the government actually does. Use ACTS for whatever they cover, in order. Anything else goes into fx, small and honest: most ideas have a price and a loser, and a silly or impossible order simply fails, with a reply that says why. Never do things the player did not ask for. Other governments react through "moves" only if they would really care (0-4 of them, week 1-12 from now). "later" holds 0-2 consequences that surface after some weeks.\nReply with only JSON:\n{"reply": "2-3 sentences from the responsible minister to the leader: what will happen, what it costs, the risk", "acts": [{"do": "...", "to": "...", "kind": "...", "n": 0, "text": "..."}], ${FX}, "headline": "one newspaper headline sentence, or empty if nobody would notice", "later": [{"weeks": 4-60, "text": "what happens, one sentence", ${FX}}], "moves": [{"by": country, "week": 1, "do": "...", "to": "...", "kind": "...", "text": "...", "why": "short reason"}]}`, signal);
  if (!r) return null;
  return {
    reply: str(r.reply, 700), headline: str(r.headline, 220), fx: toFx(s, r.fx),
    acts: list(r.acts).map((x) => toAct(s, x)).filter((x): x is Act => !!x).slice(0, 8),
    later: list(r.later).slice(0, 2).map((x) => ({ tick: s.tick + Math.max(4, Math.min(80, Math.round(num(x.weeks) ?? 20))), text: str(x.text, 240), fx: toFx(s, x.fx) })).filter((x) => x.text),
    moves: toMoves(s, r.moves, 12, 4),
  };
}
export interface TalkAnswer { say: string; relation: number; acts: Act[] }
/** A foreign leader answers in their own voice, and may act on what was said. */
export async function askTalk(s: GameState, id: CountryId, text: string, signal?: AbortSignal): Promise<TalkAnswer | null> {
  const C = s.countries[id], said = (s.talks?.[id] ?? []).slice(-14).map((l) => `${dateLabel(l.tick)} ${l.me ? 'PLAYER' : 'YOU'}: ${l.text}`).join('\n');
  const r = await think(`${ROLE}\n\n${worldBrief(s, [id])}\n\nYou are ${C.leader?.name ?? 'the head of government'} of ${C.name}, on the telephone with the player, the leader of ${nm(s, s.player)}. Stay in character: your traits, your country's aims, what you remember, and what your public would forgive. You are nobody's friend for free: bargain, refuse, bluff, lose your temper or warm up as such a person would. Remember what was said before and hold the player to it. You know only what a government would know.\n\n${said ? `EARLIER BETWEEN YOU:\n${said}\n\n` : ''}The player says now:\n"""${text.slice(0, 1200)}"""\n\n${ACTS}\nIf, and only if, you now decide to do something, list it in acts as your own government's move ("to" is usually ${nm(s, s.player)}; a treaty you agree to is {"do": "propose", ...}). Do not promise an act in words without listing it, and do not list one you would not do.\nReply with only JSON: {"say": "what you answer, 1-5 sentences", "relation": -5..5 (how this call changed your view of them), "acts": []}`, signal);
  if (!r) return null;
  const say = str(r.say, 900);
  return say ? { say, relation: Math.max(-5, Math.min(5, num(r.relation) ?? 0)), acts: list(r.acts).map((x) => toAct(s, x)).filter((x): x is Act => !!x).slice(0, 3) } : null;
}
export interface SeasonAnswer { outlook: string; moves: PlannedMove[] }
/** The great powers plan their next months, all in one go. */
export async function askSeason(s: GameState, weeks: number, signal?: AbortSignal): Promise<SeasonAnswer | null> {
  const max = Math.max(5, Math.min(16, Math.round(weeks / 3) + 3));
  const r = await think(`${ROLE}\n\n${worldBrief(s)}\n\n${ACTS} Also: arm, disarm (no "to"), say (text = one quoted sentence in public; "to" optional).\n\nPlay every government except the player's for the next ${weeks} weeks. Decide what each of the countries that matter would really do now, given its aims, fears, grudges and what the others are doing. Moves should answer each other and the news, build on quarrels already running, and add up to a story, not a list. At least two should concern the player if they have done anything worth a reaction. A war needs a stand-off first; most crises end short of war. Give ${Math.max(4, max - 4)} to ${max} moves.\nReply with only JSON: {"outlook": "3-4 sentences: where the world is heading this season and why", "moves": [{"by": country, "week": 1-${weeks}, "do": "...", "to": "...", "kind": "...", "text": "...", "why": "short reason, as a newspaper would put it"}]}`, signal);
  return r ? { outlook: str(r.outlook, 900), moves: toMoves(s, r.moves, weeks, max) } : null;
}
