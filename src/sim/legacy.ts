/**
 * Legacy mode: a political career. You govern term by term (four years). Each term you commit to an
 * agenda, face the voters (or the party elite), and your legacy score tracks how history will judge you:
 * prosperity, power, the people's mood, your standing abroad, promises kept and wars won or lost.
 *
 * Lose an election and you are not out: you lead the opposition (or plot from exile in an autocracy)
 * while a rival government runs the country, and you can win your way back. Two failed comebacks, being
 * conquered, retiring or reaching the end of the era close the book: a history page sums up your rule.
 */
import { CAMPAIGN_WEEKS, countVotes, startCampaign, stepCampaign, trailOf } from './campaign';
import { rememberCables } from './minds';
import type { Geo } from './geo';
import type { AgendaPick, Country, GameState, LegacyState, Look, TermRecord, WarRecord } from './types';
import { actSucceed, closeChapter, ensureDynasty, snapshot, surnameFor, surnameOf, type Candidate } from './dynasty';
import type { Persona } from './persona';
import { START_YEAR, TICKS_PER_YEAR } from './types';
import { agendaById, dealHand, promiseKept } from './agenda';
import { approval } from './approval';
import { avgLoyalty, ensureCabinet } from './cabinet';
import { personName } from './leaders';
import { strength } from './military';
import { alliesOf, isAtWar } from './relations';
import { clamp } from './util';
import { logEvent } from './log';
import { nextRand } from './rng';
import { pushInbox } from './events';
import { forcePeaceAll } from './war';
import { geoRefGet } from './geoRef';
import { charismaVote, lawCostMult, personaOf, stepPersona } from './persona';
import { newGovernment } from './coalition';

export const TERM = 208; // four years
export const titleFor = (gov: string) => (gov === 'D' ? 'President' : gov === 'F' ? 'Prime Minister' : gov === 'M' ? 'Sovereign' : gov === 'C' ? 'General Secretary' : 'Chairman');
export const isFree = (gov: string) => gov === 'D' || gov === 'F';
const yearOfTick = (t: number) => START_YEAR + t / TICKS_PER_YEAR;
export const legacyActive = (s: GameState) => !!s.legacy && s.settings.mode === 'legacy' && s.legacy.status !== 'ended';
export const inOffice = (s: GameState) => !s.legacy || s.settings.mode !== 'legacy' || s.legacy.status === 'office';

const gdppc = (c: Country) => c.eco.realGdp / Math.max(1, c.eco.pop);
const powerRank = (s: GameState, c: Country) => s.countries.filter((x) => x.alive).sort((a, b) => strength(b) - strength(a)).findIndex((x) => x.id === c.id) + 1;

export function initLegacy(s: GameState) {
  const c = s.countries[s.player];
  s.legacy = {
    leader: s.settings.leaderName || personName(c, 'me', 1),
    title: titleFor(c.gov),
    status: 'office', term: 1, termStart: 0, nextVote: TERM,
    agenda: [], hand: dealHand(s, c, 1), score: 0, parts: {}, terms: [],
    start: { gdppc: gdppc(c), rank: powerRank(s, c), provinces: c.provinces.length, pop: c.eco.pop, stability: c.eco.stability, tick: 0, power: strength(c), rep: c.reputation, allies: alliesOf(s, c.id).length },
    maxYear: START_YEAR + 40,
    traits: s.settings.leaderTraits ?? ['pragmatist', 'reformer'],
    ...(s.settings.leaderLook ? { look: s.settings.leaderLook } : {}), origin: 'founder',
    chronicle: [{ tick: 0, text: `${s.settings.leaderName || personName(c, 'me', 1)} takes office as ${titleFor(c.gov)} of ${c.name}.` }],
  };
  delete s.stats.nextVote; // the legacy calendar replaces the generic one
}

/** Commit to agenda cards (up to three of the hand). */
export function actChooseAgenda(s: GameState, ids: string[]) {
  const L = s.legacy, c = s.countries[s.player];
  if (!L || !L.hand.length) return { ok: false, message: 'No agenda to choose' };
  const pick = ids.filter((id) => L.hand.includes(id)).slice(0, 3);
  L.agenda = pick.map((id) => ({ id, start: s.tick, base: agendaById(id).base(s, c), done: false }));
  L.hand = [];
  if (pick.length) {
    L.chronicle.push({ tick: s.tick, text: `Term ${L.term}: ${L.leader} promised ${pick.map((id) => agendaById(id).title).join(', ')}.` });
    logEvent(s, `📜 ${L.title} ${L.leader} sets out the agenda: ${pick.map((id) => agendaById(id).title).join(' · ')}.`, 'info', [s.player], true);
  }
  return { ok: true, message: pick.length ? 'The agenda is set. Deliver it before the next election.' : 'You chose to govern without promises.' };
}

/** The legacy score: how history judges your rule so far. */
export function scoreParts(s: GameState): Record<string, number> {
  const L = s.legacy!, c = s.countries[s.player];
  const p = { ...L.parts };
  if (c.alive) {
    p.prosperity = 420 * Math.log(Math.max(0.2, gdppc(c) / L.start.gdppc));
    p.power = 140 * Math.log(Math.max(0.2, strength(c) / Math.max(1, L.start.power))) + 10 * (c.provinces.length - L.start.provinces);
    p.standing = 1.2 * (c.reputation - (L.start.rep ?? 50)) + 6 * (alliesOf(s, c.id).length - (L.start.allies ?? 0));
  }
  return p;
}
export const totalScore = (parts: Record<string, number>) => Object.values(parts).reduce((t, v) => t + v, 0);
export function grade(score: number) { return score >= 1600 ? 'S' : score >= 1050 ? 'A' : score >= 650 ? 'B' : score >= 300 ? 'C' : score >= 0 ? 'D' : 'F'; }
export const PART_LABEL: Record<string, string> = { prosperity: 'Prosperity', power: 'Power & territory', people: 'The people’s mood', standing: 'Standing abroad', agenda: 'Promises (kept − broken)', deeds: 'Deeds for the history books', wars: 'Wars you fought', aims: 'War aims', terms: 'Mandates', heir: 'Your successor', great: 'Great ambitions' };
/** What each part of the score measures, in one line (shown under the bar). */
export function partHint(s: GameState, k: string): string {
  const L = s.legacy!;
  const pr = L.promises ?? { kept: 0, broken: 0 };
  const wars = L.wars ?? [];
  switch (k) {
    case 'prosperity': return 'Living standards (GDP per person) since you took office.';
    case 'power': return 'Military strength and regions held, against your first day.';
    case 'people': return 'Builds up week by week while stability and approval are above 50; falls while below.';
    case 'standing': return 'Reputation and allies gained since you took office.';
    case 'agenda': return `Career: ${pr.kept} kept (+ their full points), ${pr.broken} broken (− a quarter of their points each).`;
    case 'wars': return wars.length ? `${wars.length} war${wars.length > 1 ? 's' : ''} you were a party to while in office: won +45, lost −45, draw 0. Wars between other countries never count.` : 'You have fought no wars in office. Wars between other countries never count, so peace keeps this at 0.';
    case 'aims': return 'War aims you declared: achieved +18/+30, failed −15/−30.';
    case 'terms': return 'Re-elected +25 · defeated −20 · comeback +40.';
    case 'deeds': return 'Career deeds achieved (see the list below).';
    case 'heir': return 'Your chosen successor won the election after you stepped down: +80; lost: −20.';
  }
  return '';
}

/** A war of the player's ended: count it once, here (and its war aim, if one was declared). */
export function legacyWarEnded(s: GameState, rec: WarRecord) {
  const L = s.legacy;
  if (!L || L.status !== 'office' || (rec.a !== s.player && rec.b !== s.player)) return;
  const me = rec.a === s.player ? 'a' : 'b';
  const result = rec.winner === 'draw' ? 'draw' : rec.winner === me ? 'won' : 'lost';
  const pts = result === 'won' ? 45 : result === 'lost' ? -45 : 0;
  (L.wars ??= []).push({ tick: s.tick, name: rec.name, foe: s.countries[me === 'a' ? rec.b : rec.a].name, result, pts });
  L.parts.wars = (L.parts.wars ?? 0) + pts;
}
/** The war aim of a war that just ended was judged (called by settleGoal). */
export function legacyWarAim(s: GameState, aim: string, ok: boolean, pts: number) {
  const L = s.legacy;
  if (!L || L.status !== 'office') return;
  const w = L.wars?.at(-1);
  if (w && w.tick === s.tick) { w.aim = aim; w.aimOk = ok; w.aimPts = pts; }
  L.parts.aims = (L.parts.aims ?? 0) + pts;
}
function judge(L: LegacyState, a: AgendaPick, kept: boolean, s?: GameState) {
  const card = agendaById(a.id);
  if (kept && s) promiseKept(s, a.id);
  a.pts = kept ? card.points : -Math.round(card.points * 0.25);
  if (kept) a.done = true; else a.failed = true;
  L.parts.agenda = (L.parts.agenda ?? 0) + a.pts;
  L.promises ??= { kept: 0, broken: 0 };
  if (kept) L.promises.kept++; else L.promises.broken++;
}

export function epithet(s: GameState): string {
  const L = s.legacy!, parts = scoreParts(s), score = totalScore(parts);
  if (score < -50) return 'the Ruinous';
  const c = s.countries[s.player];
  const wonWars = (s.warHistory ?? []).filter((r) => r.end >= L.start.tick && ((r.a === c.id && r.winner === 'a') || (r.b === c.id && r.winner === 'b'))).length;
  const gained = c.provinces.length - L.start.provinces;
  if (gained >= 6 || wonWars >= 3) return 'the Conqueror';
  const best = Object.entries(parts).filter(([k]) => k !== 'terms').sort((a, b) => b[1] - a[1])[0];
  if (!best || best[1] < 20) return score < 60 ? 'the Forgettable' : 'the Steady';
  return ({ prosperity: 'the Builder', power: 'the Strong', people: 'the Beloved', standing: 'the Statesman', agenda: 'the Visionary', wars: 'the Victorious' } as Record<string, string>)[best[0]] ?? 'the Steady';
}

// ------------------------------------------------------------------ the weekly step
export function stepLegacy(s: GameState, geo: Geo) {
  const L = s.legacy;
  if (!L || s.settings.mode !== 'legacy' || L.status === 'ended') return;
  const c = s.countries[s.player];
  if (!L.snap0 && c.alive) { L.snap0 = snapshot(s); ensureDynasty(s); }
  if (!c.alive) { if (L.status === 'office') closeTerm(s, 'ended', `${c.name} falls; the government is swept away.`); endLegacy(s, `${c.name} was wiped off the map. ${L.leader}'s story ends in defeat and exile.`); return; }
  if (isAtWar(s, c.id)) s.stats[`legacyWar:${c.id}`] = s.tick;
  if (L.status === 'office') {
    // the people's mood accumulates week by week
    L.parts.people = (L.parts.people ?? 0) + ((c.eco.stability - 50) / 52) * 0.25 + ((approval(s, c) - 50) / 52) * 0.15;
    // promises: completion checks
    for (const a of L.agenda) {
      if (a.done || a.failed) continue;
      const card = agendaById(a.id);
      if (card.atTermEnd) continue;
      if (card.progress(s, c, a).value >= 1) {
        judge(L, a, true, s);
        L.chronicle.push({ tick: s.tick, text: `Promise kept: ${card.title}.` });
        logEvent(s, `🏅 PROMISE KEPT: ${card.title}. Your legacy grows (+${card.points}).`, 'info', [s.player], true, { big: true, prov: c.capital });
      }
    }
    // the campaign: three decisions in the last twelve weeks (strategy, the debate, the final push); a regime's congress
    // is decided by the ruling circle instead
    if (isFree(c.gov)) {
      if (s.tick === L.nextVote - 12) pushInbox(s, 'legacy_camp1', {}, 4);
      if (s.tick === L.nextVote - 8) pushInbox(s, 'legacy_debate', {}, 4);
      if (s.tick === L.nextVote - 4) pushInbox(s, 'legacy_final', {}, 4);
    } else if (s.tick === L.nextVote - 8 && !s.inbox.some((x) => x.id.startsWith('legacy_'))) pushInbox(s, 'legacy_loyalty', {}, 8);
    // the last twelve weeks are a campaign, region by region
    // (a snap election called with less than twelve weeks to go gets a shorter campaign)
    if (s.tick >= L.nextVote - CAMPAIGN_WEEKS && s.tick < L.nextVote && !s.campaign) startCampaign(s, isFree(c.gov) ? 'election' : 'congress', L.nextVote);
    else if (s.campaign) stepCampaign(s);
    if (s.tick >= L.nextVote) holdVote(s);
    // a collapse of the state removes you from power
    if (c.eco.stability < 6 && nextRand(s) < 0.03) {
      closeTerm(s, 'removed', `${L.leader} is driven from office by mass unrest.`);
      goIntoOpposition(s, 30);
    }
  } else if (L.status === 'opposition' && L.opposition) {
    const o = L.opposition;
    // the government's failures are your opportunity
    const govApproval = approval(s, c);
    // support is the mirror of how the government is doing (the base) plus what your own campaigning adds (the boost,
    // which fades: rallies and exposés are remembered for months, not for ever, and never add more than ten points)
    o.base = (o.base ?? o.support) + ((94 - govApproval) - (o.base ?? o.support)) * 0.012 + (c.eco.stability < 35 ? 0.08 : 0);
    o.boost = (o.boost ?? 0) * 0.96;
    o.support = clamp(o.base + o.boost, 5, 85);
    // the government that replaced you does not fight your wars for ever: it makes peace once the public tires of the
    // war, and within about a year of taking over in any case (nobody else ends a war for a country you no longer run)
    if (s.tick % 4 === 0 && isAtWar(s, c.id) && ((c.mil.warSupport ?? 0.6) < 0.5 || (s.tick - o.since > 26 && nextRand(s) < 0.1) || s.tick - o.since > 56)) {
      forcePeaceAll(s, geoRefGet(), c.id);
      logEvent(s, `🕊 The government of ${o.gov} ends the war: ceasefires on every front.`, 'peace', [c.id], true);
    }
    if (s.tick === L.nextVote - 8 && !s.inbox.some((x) => x.id.startsWith('legacy_'))) pushInbox(s, 'legacy_comeback', {}, 8);
    if (s.tick >= L.nextVote - CAMPAIGN_WEEKS && s.tick < L.nextVote && !s.campaign) startCampaign(s, 'comeback', L.nextVote);
    else if (s.campaign) stepCampaign(s);
    if (s.tick >= L.nextVote || (c.eco.stability < 18 && s.tick - o.since > 52 && nextRand(s) < 0.02)) comebackVote(s);
  }
  if (yearOfTick(s.tick) >= L.maxYear) {
    if (L.status === 'office') closeTerm(s, 'ended', 'The era closes with you still in power.');
    endLegacy(s, `${L.maxYear}: the era ends. ${L.leader}'s place in history is decided.`);
  }
  stepPersona(s);
  if (s.stats.healthEnd) { s.stats.healthEnd = 0; const why = L.endReason ?? `${L.leader}'s health gives out.`; L.endReason = undefined; if (L.status === 'office') closeTerm(s, 'ended', why); endLegacy(s, why); return; }
  if (s.stats.challengeDue) { s.stats.challengeDue = 0; if (L.status === 'office') pushInbox(s, 'legacy_challenge', {}, 6); }
  if (s.stats.fallDue) { s.stats.fallDue = 0; if (L.status === 'office') overthrow(s, 'The pillars of the regime turned against the leader.'); }
  if (c.politics) c.politics.lawMult = lawCostMult(s);
  L.score = totalScore(scoreParts(s));
  void geo;
}

/** Vote share at an election (or loyalty at a party congress), with every part the player can see. */
export function voteParts(s: GameState): { key: string; label: string; v: number }[] {
  const L = s.legacy, c = s.countries[s.player];
  // promises still open are judged on election day, so the poll counts them as they would be judged if the vote were today
  // (it used to leave them out, and a comfortable poll could turn into a defeat on the day)
  let kept = 0, failed = 0;
  if (L && L.status === 'office') for (const a of L.agenda) {
    if (a.done) { kept++; continue; }
    if (a.failed) { failed++; continue; }
    const card = agendaById(a.id), v = card.progress(s, c, a).value;
    if (v >= 0.999 || (card.atTermEnd && v >= 0.98)) kept++; else failed++;
  }
  const diff = s.settings.difficulty === 'easy' ? 3 : s.settings.difficulty === 'hard' ? -3 : 0;
  const cab = c.cabinet?.length ? clamp((avgLoyalty(c) - 50) * 0.06, -3, 2) : 0; // a divided cabinet leaks against you
  const parts = [
    { key: 'base', label: 'Even race', v: 50 },
    { key: 'approval', label: 'Your government’s approval', v: (approval(s, c) - 50) * 0.7 },
    { key: 'promises', label: 'Promises kept and broken (open ones as they stand today)', v: 3.5 * kept - 2.5 * failed },
    { key: 'fatigue', label: 'Voters ready for a change', v: -Math.max(0, (L?.term ?? 1) - 2) * 2 },
    { key: 'cabinet', label: 'Cabinet unity', v: cab },
    { key: 'charisma', label: 'Your personal appeal (charisma)', v: charismaVote(s) },
    { key: 'campaign', label: 'Your campaign', v: s.stats.campaign ?? 0 },
    { key: 'trail', label: 'The campaign trail (your regions against theirs, momentum)', v: s.campaign && s.campaign.kind !== 'comeback' ? trailOf(s.campaign) : 0 },
  ];
  if (diff) parts.push({ key: 'difficulty', label: 'Difficulty', v: diff });
  return parts.filter((p) => Math.abs(p.v) > 0.05 || p.key === 'base');
}
/** the national race without the campaign trail (the campaign counts the trail region by region) */
export function voteBase(s: GameState): number {
  return clamp(voteParts(s).filter((p) => p.key !== 'trail').reduce((t, p) => t + p.v, 0), 2, 95);
}
export function voteShare(s: GameState): number {
  return clamp(voteParts(s).reduce((t, p) => t + p.v, 0), 2, 95);
}

function holdVote(s: GameState) {
  const L = s.legacy!, c = s.countries[s.player];
  // promises judged at the end of the term
  for (const a of L.agenda) {
    if (a.done || a.failed) continue;
    const card = agendaById(a.id);
    judge(L, a, card.progress(s, c, a).value >= 0.999 || (!!card.atTermEnd && card.progress(s, c, a).value >= 0.98), s);
  }
  // the regions decide (campaign.ts); without a campaign, the national poll and a little luck
  const share = clamp(countVotes(s) ?? voteShare(s) + (nextRand(s) - 0.5) * 6, 1, 97);
  s.stats.campaign = 0;
  s.stats.lastVote = share;
  const free = isFree(c.gov);
  if (share >= 50) {
    L.parts.terms = (L.parts.terms ?? 0) + 25;
    closeTerm(s, 'reelected', free ? `Re-elected with ${share.toFixed(1)}% of the vote.` : `The party elite renews your mandate (${share.toFixed(0)}% loyalty).`);
    c.eco.stability = Math.min(100, c.eco.stability + (share > 60 ? 5 : 2));
    L.term++; L.termStart = s.tick; L.nextVote = s.tick + TERM;
    L.agenda = []; L.hand = dealHand(s, c, L.term);
    L.chronicle.push({ tick: s.tick, text: `${free ? 'Re-elected' : 'Confirmed in power'} for a ${ordinal(L.term)} term (${share.toFixed(0)}%).` });
    logEvent(s, `🗳 ${free ? 'ELECTION' : 'PARTY CONGRESS'}: ${L.leader} wins a ${ordinal(L.term)} term with ${share.toFixed(1)}%!`, 'info', [s.player], true, { big: true, prov: c.capital });
  } else {
    L.parts.terms = (L.parts.terms ?? 0) - 20;
    closeTerm(s, 'defeated', free ? `Defeated with ${share.toFixed(1)}% of the vote.` : `Ousted by a rival faction (${share.toFixed(0)}% loyalty).`);
    logEvent(s, `🗳 ${free ? 'ELECTION' : 'PALACE COUP'}: ${L.leader} ${free ? `loses with ${share.toFixed(1)}%` : 'is ousted by a rival faction'}. ${free ? 'You now lead the opposition.' : 'You flee into exile.'}`, 'danger', [s.player], true, { big: true, prov: c.capital });
    goIntoOpposition(s, share);
  }
}

/** Removed from office by force (a coup, a revolt): the term ends and you go into opposition or exile. */
export function overthrow(s: GameState, why: string) {
  const L = s.legacy;
  if (!L || L.status !== 'office') return false;
  closeTerm(s, 'removed', why);
  goIntoOpposition(s, 25);
  return true;
}

export function goIntoOpposition(s: GameState, share: number) {
  const L = s.legacy!, c = s.countries[s.player];
  L.status = 'opposition';
  L.opposition = { support: clamp(share, 15, 49), since: s.tick, attempts: L.opposition?.attempts ?? 0, gov: personName(c, 'gov', s.tick) };
  L.agenda = []; L.hand = [];
  s.stats.challengeDue = 0; s.inbox = s.inbox.filter((x) => x.id !== 'legacy_challenge'); // no party coup against a leader already out
  L.nextVote = s.tick + TERM;
  L.chronicle.push({ tick: s.tick, text: `${L.leader} loses power; ${L.opposition.gov} forms a government.` });
  // the new government seeks peace in wars the public no longer backs
  if (isAtWar(s, c.id) && (c.mil.warSupport ?? 0.6) < 0.5) {
    const geo = geoRefGet();
    forcePeaceAll(s, geo, c.id);
    logEvent(s, `🕊 The new government of ${L.opposition.gov} signs ceasefires on every front.`, 'peace', [c.id], true);
  }
  // the government's in-tray goes with the government
  s.inbox = s.inbox.filter((x) => x.id.startsWith('legacy_') || x.id.startsWith('opp_'));
  s.offers = s.offers.filter((o) => o.kind === 'peace');
  freshStart(s);
}

/** A new government at home: abroad, the country gets a partial fresh start (your own record stays with you). */
function freshStart(s: GameState) {
  const r = s.rec?.[s.player];
  if (!r) return;
  for (const k of Object.keys(r) as (keyof typeof r)[]) if (k !== 'nuke') r[k] *= 0.5;
  logEvent(s, `🌍 Abroad, the new government gets a fresh start: much of what ${s.legacy!.leader} did is laid at ${s.legacy!.leader}'s door, not the country's.`, 'diplo', [s.player], true);
}
/** Back in power: the world remembers what you did, and says so. */
function remembered(s: GameState) {
  const L = s.legacy!, mine = L.rec;
  if (!mine) return;
  const r = ((s.rec ??= {})[s.player] ??= { aggr: 0, conquest: 0, betray: 0, loyal: 0, sanction: 0, repress: 0, reform: 0, aid: 0, defaulted: 0, nuke: 0 });
  for (const k of Object.keys(mine) as (keyof typeof mine)[]) r[k] = Math.max(r[k], mine[k]);
  const worst = (Object.entries(mine) as [string, number][]).filter(([k]) => ['aggr', 'conquest', 'betray', 'repress', 'defaulted'].includes(k)).sort((a, b) => b[1] - a[1])[0];
  const best = (Object.entries(mine) as [string, number][]).filter(([k]) => ['loyal', 'reform', 'aid'].includes(k)).sort((a, b) => b[1] - a[1])[0];
  const LABEL: Record<string, string> = { aggr: 'the wars', conquest: 'the land taken', betray: 'the broken promises', repress: 'the crackdowns', defaulted: 'the default', loyal: 'standing by allies', reform: 'the reforms', aid: 'the aid' };
  const what = [worst && worst[1] > 0.3 ? LABEL[worst[0]] : '', best && best[1] > 0.3 ? LABEL[best[0]] : ''].filter(Boolean);
  if (what.length) logEvent(s, `🌍 The world remembers ${L.leader}: ${what.join(' and ')} are back on every foreign minister's desk.`, 'diplo', [s.player], true);
  rememberCables(s);
}

function comebackVote(s: GameState) {
  const L = s.legacy!, c = s.countries[s.player], o = L.opposition!;
  const free = isFree(c.gov);
  const raw = o.support + (nextRand(s) - 0.5) * 12 + (s.stats.campaign ?? 0);
  const share = clamp(countVotes(s) ?? (free ? 50 + 20 * Math.tanh((raw - 50) / 20) : raw), 1, 97);
  s.stats.campaign = 0;
  if (share >= 50) {
    L.status = 'office'; L.term++; L.termStart = s.tick; L.nextVote = s.tick + TERM;
    c.cabinet = undefined; ensureCabinet(s, L.term); // a new government, new faces
    newGovernment(s, c); // and a new coalition with its own demands
    s.stats[`termGdp:${L.term}`] = gdppc(c);
    L.agenda = []; L.hand = dealHand(s, c, L.term + 100);
    L.parts.terms = (L.parts.terms ?? 0) + 40;
    L.terms.push({ term: L.term - 1, start: o.since, end: s.tick, score: 0, headline: free ? 'THE COMEBACK' : 'RETURN FROM EXILE', lines: [`${L.leader} returns to power with ${share.toFixed(1)}%.`, `${o.gov}'s government falls after ${((s.tick - o.since) / 52).toFixed(1)} years.`], result: 'returned' });
    L.chronicle.push({ tick: s.tick, text: free ? `The comeback: ${L.leader} wins back power (${share.toFixed(0)}%).` : `${L.leader} returns from exile and seizes power.` });
    logEvent(s, `🔥 ${free ? 'THE COMEBACK' : 'RETURN FROM EXILE'}: ${L.leader} is back in power${free ? ` with ${share.toFixed(1)}% of the vote` : ''}!`, 'info', [s.player], true, { big: true, prov: c.capital });
    L.opposition = undefined;
    // you just won: the party closes ranks behind you, and whoever plotted against you lies low for a while
    if (L.persona) { L.persona.rival.power = Math.min(L.persona.rival.power, 15); L.persona.rival.since = s.tick; }
    s.stats.challengeDue = 0;
    remembered(s);
  } else {
    o.attempts++;
    if (o.attempts >= 2) {
      endLegacy(s, free ? `After a second defeat at the polls (${share.toFixed(1)}%), ${L.leader} retires from politics.` : `The second attempt to return fails; ${L.leader} dies in exile.`);
      return;
    }
    o.since = s.tick; L.nextVote = s.tick + TERM;
    o.support = clamp(share - 4, 12, 45); o.base = o.support; o.boost = 0;
    L.chronicle.push({ tick: s.tick, text: `Comeback attempt fails (${share.toFixed(0)}%).` });
    logEvent(s, `🗳 ${free ? 'ELECTION' : 'FAILED COUP'}: ${L.leader}'s comeback falls short (${share.toFixed(1)}%). One last chance remains.`, 'danger', [s.player], true, { big: true, prov: c.capital });
  }
}

/** Your own campaigning in opposition: a boost on top of the government's unpopularity that fades, at most ±10 points. */
export function oppGain(s: GameState, v: number) {
  const o = s.legacy?.opposition;
  if (!o) return;
  o.base ??= o.support;
  o.boost = clamp((o.boost ?? 0) + v, -10, 10);
  o.support = clamp(o.base + o.boost, 5, 85);
}

/** Opposition / exile actions. */
export const OPP_ACTIONS: { id: string; label: string; exile: string; desc: string; cd: number; gain: number }[] = [
  { id: 'rally', label: 'Hold mass rallies', exile: 'Smuggle in pamphlets', desc: 'Support +3', cd: 6, gain: 3 },
  { id: 'expose', label: 'Expose the government', exile: 'Leak regime secrets', desc: 'Support + more the worse the economy · stability −2', cd: 12, gain: 0 },
  { id: 'coalition', label: 'Build a coalition', exile: 'Win over the generals', desc: 'Support +6', cd: 26, gain: 6 },
  { id: 'abroad', label: 'Win friends abroad', exile: 'Secure foreign backing', desc: 'Support +2 · your next vote +3', cd: 20, gain: 2 },
  { id: 'shadow', label: 'Publish a shadow budget', exile: 'Publish a programme for the day after', desc: 'Support +2, more the worse the economy is doing', cd: 26, gain: 0 },
  { id: 'protest', label: 'Lead street protests', exile: 'Stir up unrest', desc: 'Support +5 · stability −3 · 20% risk: a backlash (support −3)', cd: 16, gain: 0 },
];
export function actOpposition(s: GameState, id: string) {
  const L = s.legacy, c = s.countries[s.player];
  if (!L || L.status !== 'opposition' || !L.opposition) return { ok: false, message: 'You are in power' };
  const a = OPP_ACTIONS.find((x) => x.id === id)!;
  const key = `opp:${id}`;
  if ((s.stats[key] ?? -999) + a.cd > s.tick) return { ok: false, message: `Again in ${(s.stats[key] ?? 0) + a.cd - s.tick} weeks` };
  s.stats[key] = s.tick;
  let gain = a.gain;
  if (id === 'expose') { gain = clamp(2 + (50 - approval(s, c)) * 0.15, 1, 8); c.eco.stability = Math.max(0, c.eco.stability - 2); }
  if (id === 'abroad') s.stats.campaign = (s.stats.campaign ?? 0) + 3;
  if (id === 'shadow') gain = clamp(2 + (c.eco.baseGrowth - c.eco.growth) * 150 + (c.eco.inflation > 0.05 ? 2 : 0), 1, 7);
  if (id === 'protest') { c.eco.stability = Math.max(0, c.eco.stability - 3); gain = nextRand(s) < 0.2 ? -3 : 5; }
  const before = L.opposition.support;
  oppGain(s, gain);
  const d = L.opposition.support - before;
  return { ok: true, message: d > 0.05 ? `Support for you rises to ${L.opposition.support.toFixed(0)}%.` : d < -0.05 ? `It backfired: support falls to ${L.opposition.support.toFixed(0)}%.` : `Support holds at ${L.opposition.support.toFixed(0)}%: your campaign is already at full stretch (at most +10 on top of the government's own record).` };
}

/** Bring the next vote forward (no-confidence motion / uprising) when the government is weak. */
export function actForceVote(s: GameState) {
  const L = s.legacy, c = s.countries[s.player];
  if (!L?.opposition) return { ok: false, message: 'Only in opposition' };
  if (L.opposition.support < 52 || approval(s, c) > 45) return { ok: false, message: 'Needs 52% support and a government below 45% approval' };
  L.nextVote = Math.min(L.nextVote, s.tick + 6);
  logEvent(s, `⚡ ${isFree(c.gov) ? 'No-confidence vote passes: snap elections in six weeks!' : 'The streets rise: the regime totters.'}`, 'danger', [s.player], true, { big: true, prov: c.capital });
  return { ok: true, message: 'The decisive vote comes in six weeks.' };
}

/** Resign in office (rather than fight a leadership challenge): the term is closed and written up, then the career. */
export function resignNow(s: GameState, why: string) {
  const L = s.legacy;
  if (!L || L.status === 'ended') return;
  if (L.status === 'office') closeTerm(s, 'retired', why);
  endLegacy(s, why);
}

export function actRetire(s: GameState) {
  const L = s.legacy;
  if (!L || L.status === 'ended') return { ok: false, message: 'No career to end' };
  const heir = personaOf(s)?.heir;
  if (L.status === 'office') {
    closeTerm(s, 'retired', `${L.leader} steps down at a time of their choosing.`);
    // a chosen successor runs on your record: the closer you leave it to a good result, the better their chances
    if (heir && isFree(s.countries[s.player].gov)) {
      const share = clamp(voteShare(s) - 2 + (nextRand(s) - 0.5) * 8, 1, 97);
      const won = share >= 50;
      L.parts.heir = won ? 80 : -20;
      if (!won) s.stats.heirLost = 1;
      L.chronicle.push({ tick: s.tick, text: won ? `${heir} wins the election with ${share.toFixed(0)}%: the work goes on.` : `${heir} loses the election (${share.toFixed(0)}%).` });
      logEvent(s, `🗳 ${won ? `${heir}, ${L.leader}'s successor, wins with ${share.toFixed(1)}%!` : `${heir}, ${L.leader}'s successor, is defeated (${share.toFixed(1)}%).`}`, won ? 'info' : 'danger', [s.player], true, { big: true });
    }
  }
  endLegacy(s, `${L.leader} retires from public life${heir ? `, leaving the cause to ${heir}` : ''}.`);
  return { ok: true, message: 'The history books are written.' };
}

function closeTerm(s: GameState, result: TermRecord['result'], line: string) {
  const L = s.legacy!, c = s.countries[s.player];
  const prev = L.terms.filter((t) => t.result !== 'returned').at(-1);
  const startGdp = s.stats[`termGdp:${L.term}`] ?? L.start.gdppc;
  const growth = gdppc(c) / startGdp - 1;
  const kept = L.agenda.filter((a) => a.done).map((a) => `${agendaById(a.id).title} (+${a.pts ?? agendaById(a.id).points})`);
  const failed = L.agenda.filter((a) => a.failed).map((a) => `${agendaById(a.id).title} (${a.pts ?? 0})`);
  // a term cut short (removed, retired, the era ends) leaves some promises unjudged: no penalty, but say so
  const open = L.agenda.filter((a) => !a.done && !a.failed).map((a) => agendaById(a.id).title);
  const promisePts = L.agenda.reduce((t, a) => t + (a.pts ?? 0), 0);
  const wars = (s.warHistory ?? []).filter((r) => r.end >= L.termStart && (r.a === c.id || r.b === c.id));
  const score = totalScore(scoreParts(s));
  const share = s.stats.lastVote ?? 50, free = isFree(c.gov), surname = L.leader.split(' ').slice(-1)[0].toUpperCase();
  const headline = result === 'reelected'
    ? (!free ? `THE PARTY CLOSES RANKS BEHIND ${surname}` : share > 62 ? `A LANDSLIDE FOR ${surname}` : isAtWar(s, c.id) ? 'THE NATION STANDS BY ITS WAR LEADER' : growth > 0.08 ? 'FOUR MORE YEARS OF BOOM' : share < 53 ? `${surname} SCRAPES THROUGH` : 'THE VOTERS SAY: CARRY ON')
    : result === 'defeated' ? (!free ? `PALACE COUP: ${surname} FLEES` : share < 35 ? `A CRUSHING DEFEAT FOR ${surname}` : 'THE PEOPLE HAVE SPOKEN')
    : result === 'removed' ? 'GOVERNMENT FALLS AMID CHAOS' : result === 'retired' ? 'A FAREWELL TO POWER' : 'AN ERA ENDS';
  const lines = [
    line,
    `Living standards ${growth >= 0 ? 'rose' : 'fell'} ${Math.abs(growth * 100).toFixed(1)}% over the term.`,
    ...(!L.agenda.length ? ['You made no promises this term.'] : [
      kept.length ? `Promises kept: ${kept.join(', ')}.` : 'No promises were kept this term.',
      ...(failed.length ? [`Broken promises: ${failed.join(', ')}.`] : []),
      ...(open.length ? [`Unfinished when the term ended (not judged): ${open.join(', ')}.`] : []),
      `Promise points this term: ${promisePts >= 0 ? '+' : ''}${promisePts} · career total ${(L.parts.agenda ?? 0) >= 0 ? '+' : ''}${(L.parts.agenda ?? 0).toFixed(0)}.`,
    ]),
    ...(wars.length ? [`Wars ended: ${wars.map((w) => `${w.name} (${(w.a === c.id ? w.winner === 'a' : w.winner === 'b') ? 'won' : w.winner === 'draw' ? 'draw' : 'lost'})`).join(', ')}.`] : []),
    `Legacy score: ${score.toFixed(0)} (${grade(score)})${prev ? `, ${score - prev.score >= 0 ? '+' : ''}${(score - prev.score).toFixed(0)} this term` : ''}.`,
  ];
  L.terms.push({ term: L.term, start: L.termStart, end: s.tick, score, headline, lines, result });
  s.stats[`termGdp:${L.term + 1}`] = gdppc(c);
  s.stats.reviewTerm = L.terms.length; // the UI shows the newspaper for the newest term
}

export function endLegacy(s: GameState, reason: string) {
  const L = s.legacy!;
  if (L.status === 'ended') return;
  // wars were counted as each one ended (legacyWarEnded), so nothing is recounted here
  L.parts = scoreParts(s);
  L.score = totalScore(L.parts);
  // the house goes on: a successor takes over in office if the career ended there (and a named heir did not lose)
  s.stats.succOffice = L.status === 'office' && !s.stats.heirLost ? 1 : 0;
  s.stats.heirLost = 0;
  const ep = epithet(s), gr = grade(L.score);
  L.status = 'ended';
  L.endReason = reason;
  L.chronicle.push({ tick: s.tick, text: reason });
  logEvent(s, `📖 THE HISTORY BOOKS: ${reason}`, 'info', [s.player], true, { big: true });
  closeChapter(s, ep, gr);
}

/** A new career for the chosen successor (dynasty.ts): in office if the house still holds it, else leading the opposition. */
function initLegacyFor(s: GameState, name: string, office: boolean) {
  const c = s.countries[s.player], old = s.legacy!;
  const free = isFree(c.gov);
  const nextVote = office ? (old.nextVote > s.tick + 26 ? old.nextVote : s.tick + TERM) : s.tick + TERM;
  s.legacy = {
    leader: name, title: titleFor(c.gov), status: office ? 'office' : 'opposition', term: 1, termStart: s.tick, nextVote,
    agenda: [], hand: office ? dealHand(s, c, 1 + (s.dynasty?.gen ?? 1) * 13) : [], score: 0, parts: {}, terms: [],
    start: { gdppc: gdppc(c), rank: powerRank(s, c), provinces: c.provinces.length, pop: c.eco.pop, stability: c.eco.stability, tick: s.tick, power: strength(c), rep: c.reputation, allies: alliesOf(s, c.id).length },
    maxYear: Math.floor(yearOfTick(s.tick)) + 40, traits: old.traits, chronicle: [],
    ...(office ? {} : { opposition: { support: 34, since: s.tick, attempts: 0, gov: old.opposition?.gov ?? (free ? 'The governing party' : 'The ruling council'), base: 34, boost: 0 } }),
  };
  s.legacy.snap0 = snapshot(s);
  s.stats[`termGdp:1`] = gdppc(c);
  s.stats.reviewTerm = 0;
}
function personaFor(s: GameState, cand: Candidate): Persona {
  const c = s.countries[s.player];
  return { age: cand.age, health: 90, skills: { ...cand.skills }, xp: { cha: 0, adm: 0, dip: 0, cmd: 0 }, rival: { name: personName(c, 'rival', (s.tick + 7) % 97), power: 10, since: s.tick, tries: 0 }, deeds: {}, snap: {}, born: s.tick - cand.age * 52 };
}
/** Choose who carries the house on (dynasty.ts), and play on as them. */
export function actChooseSuccessor(s: GameState, idx: number, opts: { name?: string; look?: Look; perks?: string[] } = {}) {
  const r = actSucceed(s, idx, opts, { initLegacyFor, personaFor });
  if (r.ok && s.settings.mode !== 'legacy') s.settings.mode = 'legacy';
  return r;
}
/** Let the house end here. */
export function actEndDynasty(s: GameState) {
  if (s.dynasty) { delete s.dynasty.pending; s.dynasty.closed = true; }
  return { ok: true, message: 'The house’s story ends here.' };
}
/** Rename the leader you play, or redesign their face. */
export function actEditLeader(s: GameState, name: string, look?: Look) {
  const L = s.legacy;
  if (!L) return { ok: false, message: 'Only in Legacy' };
  const n = name.trim().slice(0, 32);
  if (n && n !== L.leader) {
    L.chronicle.push({ tick: s.tick, text: `${L.leader} is known from now on as ${n}.` });
    if (s.dynasty && s.dynasty.gen === 1 && !s.dynasty.rulers.length) s.dynasty.house = surnameFor(surnameOf(n, s.countries[s.player].region), false);
    L.leader = n;
  }
  if (look) L.look = look;
  return { ok: true, message: 'Your leader is updated.' };
}

/** After the end, keep playing the same world as a sandbox. */
export function continueAsSandbox(s: GameState) {
  s.settings.mode = 'sandbox';
  if (s.dynasty) { delete s.dynasty.pending; s.dynasty.closed = true; }
  return { ok: true, message: 'The world goes on. You keep playing in Sandbox mode.' };
}

const ordinal = (n: number) => `${n}${n % 10 === 1 && n % 100 !== 11 ? 'st' : n % 10 === 2 && n % 100 !== 12 ? 'nd' : n % 10 === 3 && n % 100 !== 13 ? 'rd' : 'th'}`;
export { ordinal };
export type { LegacyState };
