/**
 * AI countries. Each country has a personality (aggression, expansion, trade, ideology, caution) and
 * every few ticks evaluates its economy, threats, opportunities and relations *as data* — nothing is
 * scripted against the player. Decisions: fiscal & military posture, treaty proposals, sanctions,
 * war declaration (power ratio incl. logistics/terrain/allies/deterrence + desire), and peace.
 */
import { warLean } from './homelaws';
import { resting, startPlot } from './plots';
import { carried } from './alliedwar';
import { coalitionAgainst, inCoalitionAgainst } from './coalitions';
import { warSupport } from './warsupport';
import { grudgeScore } from './leaders';
import { mods } from './doctrines';
import type { Geo } from './geo';
import { hash01, nextRand } from './rng';
import { clamp, lowerFirst } from './util';
import {
  alliesOf, areAtWar, capitalLost, enemiesOf, getRelation, guarantorsOf, hasAlliance, hasNap, hasTrade, isAtWar, partnersOf, sanctionLevel, warBetween, warsOf,
} from './relations';
import { manpower, strength } from './military';
import {
  areNeighbors, evaluateProposal, imposeSanction, liftSanction, neighborsOf, propose, applyTreaty, type Proposal,
} from './diplomacy';
import { logEvent } from './log';
import { computeBlocs } from './politics';
import { aiExtras } from './peaceterms';
import { charDeter } from './character';
import { boundTo } from './redlines';
import { claimNow, feudBetween } from './feuds';
import { claimStrength, declareWar, evaluatePeace, makePeace, warScore, type PeaceTerms, isCoastalCountry } from './war';
import { buildProject, demobilize, recruit } from './actions';
import { build, levelOf } from './buildings';
import { taxBurden } from './economy';
import { agendaOf, commitOf, moodOf, opinionOf } from './minds';
import { planMilBias, planTradeBias, planWarPull } from './plans';
import { posture } from './agency';
import { leftAlone, startStandoff, threatWorth, standoffBetween } from './standoff';
import type { Country, GameState } from './types';

/** how long a foreign offer waits for the player's answer */
export const OFFER_WEEKS = 12;
const rand = (s: GameState) => nextRand(s);

export function mainThreat(s: GameState, geo: Geo, c: Country): { th: number; who: number } {
  const mine = strength(c) + 0.5 * alliesOf(s, c.id).reduce((t, a) => t + strength(s.countries[a]), 0) + 1;
  let best = -1, bv = 0;
  for (const o of neighborsOf(s, geo, c.id)) {
    const rel = getRelation(s, c.id, o);
    if (rel >= 10) continue;
    const v = Math.max(0.02, (10 - rel) / 100) * (strength(s.countries[o]) / mine);
    if (v > bv) { bv = v; best = o; }
  }
  return { th: bv, who: best };
}
function updateIntent(s: GameState, geo: Geo, c: Country) {
  const e = c.eco;
  const enemies = enemiesOf(s, c.id);
  if (enemies.length) { c.intent = `At war with ${enemies.slice(0, 2).map((x) => s.countries[x].name).join(' and ')}${enemies.length > 2 ? ` +${enemies.length - 2}` : ''}`; return; }
  if (e.debt / e.gdp > 1.6) { c.intent = 'Struggling under heavy debt'; return; }
  if (e.stability < 35) { c.intent = 'Fighting unrest at home'; return; }
  const t = mainThreat(s, geo, c);
  if (t.who >= 0 && t.th > 0.35) { c.intent = `Alarmed by ${s.countries[t.who].name}'s military`; return; }
  if (e.energyUnmet > 0.05) { c.intent = 'Seeking energy security'; return; }
  if (e.foodUnmet > 0.05) { c.intent = 'Facing food shortages'; return; }
  if (c.ai.aggression > 0.6) c.intent = 'Building up its armed forces';
  else if (c.ai.trade > 0.75) c.intent = 'Courting new trade partners';
  else if (e.growth > 0.04) c.intent = 'Riding an economic boom';
  else c.intent = 'Focused on steady development';
}

export function threatLevel(s: GameState, geo: Geo, c: Country): number {
  const mine = strength(c) + 0.5 * alliesOf(s, c.id).reduce((t, a) => t + strength(s.countries[a]), 0) + 1;
  let th = 0;
  const near = neighborsOf(s, geo, c.id);
  for (const o of near) {
    const rel = getRelation(s, c.id, o);
    if (rel < 10) th += Math.max(0.02, (10 - rel) / 100) * (strength(s.countries[o]) / mine);
  }
  for (const e of enemiesOf(s, c.id)) th += 0.5 * strength(s.countries[e]) / mine;
  // hostile alliance blocs worry everyone they are hostile to, even far away
  for (const b of computeBlocs(s, true).blocs.slice(0, 4)) {
    if (b.members.includes(c.id)) continue;
    const sample = b.members.length > 8 ? [b.leader, ...b.members.filter((m) => m !== b.leader).slice(0, 7)] : b.members; // a sample is enough to judge a bloc
    const avg = sample.reduce((t, m) => t + getRelation(s, c.id, m), 0) / sample.length;
    if (avg < -25) th += Math.min(0.5, (b.strength / mine) * 0.15);
  }
  return clamp(th, 0, 1.5);
}

/** The AI's budget and force management. The player's autopilot reuses it: `eco` for the budget, `mil` for forces. */
export function manageEconomy(s: GameState, geo: Geo, c: Country, eco = true, mil = true) {
  if (!c.isPlayer) updateIntent(s, geo, c);
  const e = c.eco, b = c.budget;
  const atWar = isAtWar(s, c.id);
  const rev = e.revenue / e.gdp;
  const spend = e.spending / e.gdp;
  const deficit = spend - rev;
  const debtRatio = e.debt / e.gdp;
  const target = debtRatio < 0.6 ? 0.03 : debtRatio < 1 ? 0.015 : debtRatio < 1.5 ? 0 : -0.01;
  const th = threatLevel(s, geo, c);
  if (!c.isPlayer) s.stats[`th:${c.id}`] = +th.toFixed(3); // the public mood reads it (minds.ts)
  const ag = c.isPlayer ? null : agendaOf(s, c);
  const desiredMil = clamp((e.prev.mil0 ?? b.military) * (1 + 0.4 * Math.min(1, th)) * (0.92 + 0.16 * s.settings.aggression * c.ai.aggression) * (atWar ? 1.6 : 1) * (ag ? (1 + 0.3 * (ag.security + ag.expansion - 0.42)) * planMilBias(c) * (1 + 0.35 * (posture(s, c) - 1)) : 1) * (debtRatio > 1.4 && !atWar && !c.isPlayer ? 0.75 : 1), 0, 0.2);
  const step = 0.001;
  if (mil) {
    if (b.military < desiredMil - step) b.military = Math.min(desiredMil, b.military + step * (atWar ? 3 : 1));
    else if (b.military > desiredMil + step && !atWar) b.military = Math.max(desiredMil, b.military - step);
  }
  if (eco) manageBudget(s, geo, c, th, atWar, deficit, target, debtRatio);
  if (mil) manageForces(s, geo, c, th, atWar);
}

function manageBudget(s: GameState, geo: Geo, c: Country, th: number, atWar: boolean, deficit: number, target: number, debtRatio: number) {
  const e = c.eco, b = c.budget;

  if (deficit > target + 0.01) {
    if (!atWar && th < 0.3 && b.military > (e.prev.mil0 ?? 0) * 0.7) b.military -= 0.001;
    else if (e.stability > 45 && b.taxVat < 0.25) b.taxVat += 0.005;
    else if (e.stability > 50 && b.taxIncome < 0.45) b.taxIncome += 0.005;
    else if (b.social > e.baseSocial * 0.8) b.social -= 0.002;
  } else if (deficit < target - 0.015) {
    if (taxBurden(b) * e.collection > e.baseTaxRevenue && e.unemployment > e.uNat + 0.01) { b.taxVat = Math.max(0.05, b.taxVat - 0.004); b.taxCorporate = Math.max(0.1, b.taxCorporate - 0.004); }
    else if (b.social < e.baseSocial) b.social += 0.002;
    else if (b.infra < 0.045 && e.infra < 70) b.infra += 0.001;
    else if (b.education < 0.06) b.education += 0.001;
    else if (b.industry < 0.025) b.industry += 0.001;
  }
  // a fiscal emergency (debt above 140% of GDP and still in deficit): every lever moves a little, whatever the mood at
  // home, the way governments act when the bond markets (or the IMF) leave no choice
  const brake = debtRatio > 1.4 && deficit > target + 0.005;
  if (brake) {
    if (!atWar && b.military > 0.008) b.military = Math.max(0.008, b.military - 0.0006);
    if (b.taxVat < 0.27) b.taxVat += 0.0015;
    if (b.taxIncome < 0.42) b.taxIncome += 0.0015;
    if (b.infra > 0.012) b.infra -= 0.0004;
    if (b.industry > 0.006) b.industry -= 0.0004;
    if (b.social > e.baseSocial * 0.7) b.social -= 0.001;
  }
  if (e.energyUnmet > 0.04 && b.industry < 0.03) b.industry += 0.002;
  if (e.stability < 40 && b.social < e.baseSocial * 1.15 && !brake) b.social += 0.003;
  // spend surplus cash
  if (e.cash > 0.06 * e.gdp) {
    if (e.avgRate > 0.04 && debtRatio > 0.5) { const amt = Math.min(e.cash - 0.03 * e.gdp, e.debt); e.debt -= amt; e.cash -= amt; }
    else if (e.energyUnmet > 0.02) buildProject(s, c.id, 'energy', 0.01);
    else if (e.foodUnmet > 0.02) buildProject(s, c.id, 'farms', 0.01);
    else if (e.infra < 60) buildProject(s, c.id, 'infra', 0.005);
    else buildProject(s, c.id, 'industry', 0.01);
  }
  void geo;
}

/** At war, an AI replaces its losses every four weeks (its budget review comes only every eight, so armies used to melt). */
function warRecruit(s: GameState, c: Country) {
  const e = c.eco, base = e.prev.troops0 ?? c.mil.troops;
  const desired = Math.min(base * 1.8, Math.max(base, e.laborForce * 0.12));
  if (c.mil.troops < desired * 0.95 && manpower(c) > 0 && e.stability > 25) recruit(s, c.id, Math.min(desired - c.mil.troops, Math.max(50, c.mil.troops * 0.04)));
}

function manageForces(s: GameState, geo: Geo, c: Country, th: number, atWar: boolean) {
  const e = c.eco;
  // fortify threatened borders, expand industry
  if ((atWar || th > 0.45) && e.cash > 0.01 * e.gdp && rand(s) < 0.5) {
    const hostile = new Set(atWar ? enemiesOf(s, c.id) : [mainThreat(s, geo, c).who]);
    const front = c.provinces.filter((p) => geo.adj[p].some((q) => hostile.has(s.owner[q])));
    if (front.length) { const p = front[Math.floor(rand(s) * front.length)]; if (levelOf(s, p, 'fort') < 3) build(s, geo, c.id, p, 'fort'); }
  } else if (e.cash > 0.04 * e.gdp && rand(s) < 0.25) {
    if (e.unemployment > e.uNat + 0.01) build(s, geo, c.id, c.capital, 'factory');
    else if (c.mil.bld.barracks < 2 && c.budget.military > 0.02) build(s, geo, c.id, c.capital, 'barracks');
    else if (c.mil.bld.airbase < 2 && c.budget.military > 0.02) build(s, geo, c.id, c.capital, 'airbase');
  }
  // military manpower
  const base = e.prev.troops0 ?? c.mil.troops;
  const desiredTroops = Math.min(base * (1 + (c.isPlayer ? 0.5 : 0.2) * Math.min(1, th)) * (c.isPlayer ? 1 : posture(s, c)) * (atWar ? 1.8 : 1), Math.max(base, e.laborForce * (atWar ? 0.12 : 0.05)));
  if (c.mil.troops < desiredTroops * 0.9 && manpower(c) > 0 && e.stability > 25) recruit(s, c.id, Math.max(50, c.mil.troops * 0.03));
  // in peacetime an army follows its government's mind a little every two months (it used to stand still for decades)
  else if (!c.isPlayer && !atWar && c.mil.troops < desiredTroops * 0.985 && manpower(c) > 0 && e.stability > 25 && e.debt / e.gdp < 1.8) recruit(s, c.id, Math.min(desiredTroops - c.mil.troops, Math.max(20, c.mil.troops * 0.01)));
  else if (!c.isPlayer && !atWar && c.mil.troops > desiredTroops * 1.02) demobilize(s, c.id, Math.min(c.mil.troops - desiredTroops, c.mil.troops * 0.012));
  else if (!atWar && c.mil.troops > desiredTroops * 1.25) demobilize(s, c.id, c.mil.troops * 0.02);
  // manage offensive stance
  // (an army whose offensives have all stalled digs in for a while and rebuilds, then tries again elsewhere)
  let fr = 0, stuck = 0;
  if (atWar) for (const w of warsOf(s, c.id)) for (const f of w.fronts) if (f.by === c.id) { fr++; if ((f.stall ?? 0) >= 6) stuck++; }
  c.mil.commit = atWar ? 0.65 - 0.25 * (fr ? stuck / fr : 0) : 0.4;
}

function manageDiplomacy(s: GameState, geo: Geo, c: Country) {
  const near = neighborsOf(s, geo, c.id);
  const pool = new Set<number>(near);
  // add a few random significant partners
  for (let i = 0; i < 4; i++) {
    const o = Math.floor(rand(s) * s.countries.length);
    if (o !== c.id && s.countries[o].alive) pool.add(o);
  }
  // a threatened country looks for protectors: strong friends beyond its borders
  const threat = mainThreat(s, geo, c);
  if (threat.th > 0.4) for (const o of s.countries) if (o.alive && o.id !== c.id && o.id !== threat.who && getRelation(s, c.id, o.id) > 15 && strength(o) > strength(c) && getRelation(s, o.id, threat.who) < 0) pool.add(o.id);
  const picks = [...pool].sort(() => rand(s) - 0.5).slice(0, threat.th > 0.4 ? 6 : 4);
  for (const o of picks) {
    const O = s.countries[o];
    if (!O.alive || areAtWar(s, c.id, o)) continue;
    const rel = getRelation(s, c.id, o);
    const send = (kind: Proposal, p: number) => {
      if (rand(s) > p) return;
      const ev = evaluateProposal(s, geo, c.id, o, kind);
      if (!ev.accept && o !== s.player) return;
      if (o === s.player) { if (s.offers.length < 8 && ev.score > ev.needed - 0.05) propose(s, geo, c.id, o, kind); }
      else applyTreaty(s, c.id, o, kind);
    };
    if (!hasTrade(s, c.id, o) && rel > 5 && sanctionLevel(s, c.id, o) === 0 && sanctionLevel(s, o, c.id) === 0) send('trade', 0.35 * c.ai.trade * planTradeBias(c));
    if (!hasAlliance(s, c.id, o) && rel > 35 && hasTrade(s, c.id, o)) send('alliance', 0.1 * (1 + 0.6 * commitOf(c)));
    else if (!hasAlliance(s, c.id, o) && threat.th > 0.4 && o !== threat.who && rel > 15 && getRelation(s, o, threat.who) < 0) send('alliance', 0.3); // a common enemy makes allies
    if (hasAlliance(s, c.id, o) && rel > 40) send('coop', 0.1);
    if (!hasNap(s, c.id, o) && !hasAlliance(s, c.id, o) && near.includes(o) && rel > -30 && rel < 30) send('nap', 0.1 + 0.2 * c.ai.caution);
    // sanctions: against those we dislike, especially aggressors against our friends
    const o_wars = warsOf(s, o);
    let aggressorOfFriend = false;
    for (const w of o_wars) {
      if (w.attackers.includes(o)) for (const v of w.defenders) if (getRelation(s, c.id, v) > 30) aggressorOfFriend = true;
    }
    if (sanctionLevel(s, c.id, o) === 0 && o !== s.player || (o === s.player && sanctionLevel(s, c.id, o) === 0)) {
      // a leader judges the record: an ideologue sanctions a crackdown, a security hawk a warmonger
      const op = opinionOf(s, c.id, o).v;
      const dislike = rel + op * 0.6 < -50 || (aggressorOfFriend && rel < 15) || (op < -28 && rel < 20 && agendaOf(s, c).ideology > 0.2);
      const cost = O.eco.gdp / Math.max(c.eco.gdp, 1) * c.eco.openness;
      if (dislike && c.ai.ideology > 0.35 && cost < 0.5 && rand(s) < 0.12 * (aggressorOfFriend ? 2 : 1)) imposeSanction(s, c.id, o, aggressorOfFriend && rel < -30 ? 2 : 1);
    } else if (sanctionLevel(s, c.id, o) > 0 && rel > 5 && rand(s) < 0.08) liftSanction(s, c.id, o); // (and coalitions.ts reviews sanctions imposed in play)
  }
}

export interface Assessment { mine: number; defense: number; ratio: number; supply: number; allies: number; nuclear: boolean; distance: number; /** a strong outside power has promised to defend the target */ guarded: boolean }
/** How feasible would an attack by c on T be? (used by the AI and shown to the player before declaring war) */
export function assessAttack(s: GameState, geo: Geo, c: Country, T: Country): Assessment {
  const mine = strength(c) * (0.6 + 0.4 * c.mil.readiness);
  const dist = geo.dist(c.capital, T.capital);
  const supply = clamp(1.1 - Math.pow(dist / (55 * (0.6 + 0.8 * (0.5 * c.eco.infra / 100 + 0.5 * c.eco.tech / 100))), 1.3) * 0.55, 0.35, 1);
  let defense = strength(T) * 1.3 * (0.6 + 0.4 * T.mil.readiness);
  let allies = 0;
  if (s.settings.defensiveAlliances) allies = 0.6 * alliesOf(s, T.id).filter((a) => a !== c.id).reduce((x, a) => x + strength(s.countries[a]), 0);
  // security guarantees (the US for Taiwan, NATO's peacekeepers for Kosovo, any the player gives): a guarantor may
  // or may not come, so it counts for less than an ally, but a strong one makes an attacker think twice
  let guarded = false;
  for (const g of guarantorsOf(s, T.id)) {
    if (g === c.id || hasAlliance(s, g, c.id)) continue;
    const G = strength(s.countries[g]);
    if (s.settings.defensiveAlliances) allies += 0.3 * G;
    if (G > 0.5 * mine) guarded = true;
  }
  defense += allies;
  const nuclear = T.mil.nuclear && !c.mil.nuclear;
  if (nuclear) defense *= 4;
  return { mine, defense, ratio: (mine * supply) / Math.max(1, defense), supply, allies, nuclear, distance: dist, guarded };
}

function considerWar(s: GameState, geo: Geo, c: Country) {
  if (s.tick < 16) return; // a short calm at the start before AI aggression begins
  const cap = 1 + Math.floor(c.ai.aggression * 2);
  if (warsOf(s, c.id).length >= cap) return;
  if (s.tick - c.lastWarDecl < 104) return;
  if (c.eco.stability < 35 || c.mil.exhaustion > 0.25 || c.mil.troops < 500) return;
  const near = neighborsOf(s, geo, c.id);
  const targets = new Set<number>(near);
  if (isCoastalCountry(s, geo, c) && strength(c) > 3e5) for (const o of s.countries) if (o.alive && claimNow(s, c.id, o.id) > 0.3) targets.add(o.id);
  let best: { t: number; desire: number; why: string } | null = null;
  for (const t of targets) {
    const T = s.countries[t];
    if (!T.alive || areAtWar(s, c.id, t) || hasAlliance(s, c.id, t) || (t === s.player && resting(s))) continue;
    if (s.tick - (s.stats[`pair:${c.id}>${t}`] ?? -9999) < 312) continue; // no serial conquest of the same victim: a breathing space of six years
    const rel = getRelation(s, c.id, t);
    // no war without a cause: a claim, a feud, a grudge, a plan aimed at them, or a case made at home. Weakness and a
    // hawkish temper decide whether, not whom: friends and neighbours with nothing between them are left alone
    const claim0 = claimNow(s, c.id, t), feud = feudBetween(s, c.id, t), heat = feud?.heat ?? 0, grudge = grudgeScore(s, c.id, t), op0 = opinionOf(s, c.id, t).v;
    const hasCause = claim0 > 0.3 || heat > 0.55 || (rel < -50 && (!feud || heat > 0.35)) || grudge > 25 || op0 < -30 || planWarPull(s, c, t) > 0.1 || !!s.stats[`cb:${c.id}>${t}`];
    if (!hasCause || rel > 20) continue;
    const as = assessAttack(s, geo, c, T);
    const ratio = as.ratio;
    const need = 1.5 - 0.5 * Math.min(1, c.ai.aggression);
    if (ratio < need) continue;
    const claim = claim0;
    const revenge = Math.min(0.25, grudgeScore(s, c.id, t) / 220) * (0.6 + c.ai.aggression);
    const goalPull = 0; // folded into the plan's pull below
    const cause = s.stats[`cb:${c.id}>${t}`] ? 0.2 : 0; // a national project made the case for this war
    // the leader's agenda and long-term plan, the public's mood, and the judgement of the target's record
    const ag = agendaOf(s, c), md = moodOf(c);
    const mind = (ag.expansion - 0.15) * 0.5 + (ag.prestige - 0.15) * 0.1 - (ag.wealth - 0.2) * 0.25 - md.weary * 0.3 + planWarPull(s, c, t) + Math.max(0, -opinionOf(s, c.id, t).v) / 150;
    // coalitions: an aggressor already facing one thinks twice; members pile on the common enemy
    const coal = (coalitionAgainst(s, c.id) ? -0.25 : 0) + (inCoalitionAgainst(s, t, c.id) ? -0.15 : 0) + (inCoalitionAgainst(s, c.id, t) ? 0.12 : 0);
    let desire = mind + revenge + goalPull + cause + coal + c.ai.aggression * 0.6 * s.settings.aggression * (s.crisis?.id === 'coldwar' ? 1.3 : 1) + c.ai.expansion * 0.3 + claim * 0.4 + heat * (feud && feud.born >= 0 ? 0.7 : 0.35) + Math.max(0, -rel / 100) * (feud ? 0.1 + 0.4 * heat : 0.3)
      + Math.min(0.2, (T.eco.gdp / Math.max(c.eco.gdp, 1)) * 0.1) + Math.min(0.2, (ratio - need) * 0.05)
      - c.ai.caution * 0.35 - (hasNap(s, c.id, t) ? 0.3 : 0) - (hasTrade(s, c.id, t) ? 0.12 : 0) - (c.eco.debt / c.eco.gdp > 2 ? 0.15 : 0);
    if (as.guarded) desire -= 0.3;
    desire += warLean(c); // one hand decides quickly; many hands have to be asked (homelaws.ts)
    // each leader's temper differs from game to game, so the same crises do not erupt on schedule every time
    desire *= 0.7 + 0.6 * hash01('temper', s.settings.seed, c.id, t);
    if (desire > 0) desire *= charDeter(T);
    if (t === s.player) desire *= mods(T).deter * (s.settings.difficulty === 'hard' ? 1.25 : s.settings.difficulty === 'easy' ? 0.7 : 1);
    if (desire > 0.45 && !isAtWar(s, c.id) && (!c.intent.startsWith('Eyeing') || desire > 0.5)) c.intent = `Eyeing ${T.name} (${ratio.toFixed(1)} times its strength)`;
    if (desire > 0.62 && (!best || desire > best.desire)) {
      const why: string[] = [];
      if (planWarPull(s, c, t) > 0.1 && c.goal) why.push(`its aim: ${lowerFirst(c.goal.text)}`);
      if (opinionOf(s, c.id, t).v < -15) why.push(`${c.leader?.name ?? 'its leader'} has judged ${T.name}'s record and does not like it`);
      if (claim > 0.3) why.push(claimStrength(c.id, t) > 0.3 ? 'old territorial claims' : 'the land it says is its own');
      if (rel < -40) why.push('deep hostility');
      if (ratio > 2.5) why.push(`it sees ${T.name} as weak (${ratio >= 10 ? Math.round(ratio) : ratio.toFixed(1)} times stronger)`);
      if (c.ai.expansion > 0.6) why.push('an expansionist government');
      if (c.ai.aggression > 0.8) why.push('a hawkish leadership');
      if (s.crisis?.id === 'coldwar') why.push('the cold war climate');
      best = { t, desire, why: why.slice(0, 3).join(', ') || 'opportunism' };
    }
  }
  if (best && rand(s) < 0.07 * Math.min(1.6, best.desire / 0.62)) {
    // against the player it plans in secret (plots.ts), or gives an ultimatum; one war at a time
    if (best.t === s.player && s.settings.randomEvents !== false && (s.plots?.cur || s.plots?.aim || (rand(s) < 0.6 && startPlot(s, geo, c.id)))) return;
    if (best.t === s.player) {
      // ... or says it to your face: land or money, and an answer within weeks (standoff.ts). It counts its reasons in the open
      if (rand(s) < 0.65 && !leftAlone(s) && !standoffBetween(s, c.id, best.t) && threatWorth(s, geo, c.id, best.t, clamp(best.desire * 0.8, 0.4, 0.95)) >= 36 && startStandoff(s, geo, c.id, best.t, { ask: rand(s) < 0.6 ? 'land' : 'tribute', quick: true, heat: clamp(best.desire * 0.8, 0.4, 0.95) })) { c.lastWarDecl = Math.max(c.lastWarDecl, s.tick - 104); return; }
    }
    // nobody attacks the player outside a plan, an ultimatum or a stand-off
    if (best.t === s.player && s.settings.randomEvents !== false) return;
    // every war is seen coming: the quarrel builds in the open first (standoff.ts). One in five is over in weeks, not months
    if (best.t !== s.player) {
      const heat = clamp(best.desire * 0.8, 0.4, 0.95);
      if (!standoffBetween(s, c.id, best.t) && threatWorth(s, geo, c.id, best.t, heat) >= 40) startStandoff(s, geo, c.id, best.t, { heat, quick: rand(s) < 0.2 });
      return;
    }
    declareWar(s, geo, c.id, best.t, best.why);
  }
}

function managePeace(s: GameState, geo: Geo, c: Country) {
  for (const e of enemiesOf(s, c.id)) {
    const w = warBetween(s, c.id, e);
    if (!w) continue;
    const E = s.countries[e];
    const score = warScore(s, w, c.id);
    const years = (s.tick - w.start) / 52;
    // a country that came in to save a friend does not leave it alone while it is still in danger (redlines.ts)
    if ((boundTo(s, w, c.id) && c.mil.exhaustion < 0.85) || (e !== s.player && boundTo(s, w, e) && E.mil.exhaustion < 0.85)) continue;
    // decide proposed terms
    let terms: PeaceTerms | null = null;
    const myWill = evaluatePeace(s, geo, e, c.id, { kind: 'status_quo' }).willingness; // how much *I* want peace
    const support = warSupport(c);
    if (c.mil.exhaustion > 0.95 || c.provinces.length === 1 && capitalLost(s, c)) terms = { kind: 'concede', share: 0.3 };
    else if (score < -0.35 && years > 1 && support < 0.45) terms = { kind: 'concede', share: 0.15 }; // losing and the public knows it
    else if (score > 0.35 && years > 0.3) terms = { kind: 'demand', share: clamp(score * 0.5, 0.05, 0.6), extras: aiExtras(s, c.id, e, score, w.defenders.includes(c.id)) };
    else if (myWill > 0.45 || support < 0.25) terms = { kind: 'status_quo' };
    else if (w.fought === undefined ? s.tick - w.start >= 20 : s.tick - w.fought >= 26) terms = { kind: 'status_quo' }; // the armies cannot get at each other
    else if (Math.abs(score) < 0.2 && s.tick - (w.moved ?? w.start) >= 40 && rand(s) < 0.3) terms = { kind: 'status_quo' }; // nothing has moved for most of a year
    else if (Math.abs(score) < 0.12 && years > 2.5 && rand(s) < 0.3) terms = { kind: 'status_quo' }; // a long stalemate
    // a nation fighting for its survival does not give up land while it can still fight (ongoing.ts)
    if (terms && (terms.kind === 'concede' || terms.kind === 'surrender') && (w.resolve?.[c.id] ?? 0) > 0 && c.mil.exhaustion < 0.85 && !capitalLost(s, c)) terms = null;
    // the allies have stopped at the border of a nuclear power (war.ts): after some weeks the two sides talk
    if (s.tick - (s.stats[`stop:${w.id}`] ?? s.tick) >= 10 && [w.attackers[0], w.defenders[0]].every((x) => x === c.id || x === e)) terms = { kind: 'restore' };
    // with strong friends still fighting for it, a beaten country asks for its land back, not for mercy (alliedwar.ts)
    if (terms && terms.kind !== 'demand' && c.provinces.length < (w.startProvs[c.id] ?? 0) && carried(s, w, c.id)) {
      // ... and it asks whoever holds it; a side deal with anyone else would only take it out of the war empty-handed
      if (!s.countries[e].provinces.some((p) => s.core[p] === c.id)) continue;
      terms = { kind: 'restore' };
    }
    // an ally that came to help takes no land for itself, and does not go home after a few weeks
    if (terms && c.id !== w.attackers[0] && c.id !== w.defenders[0] && s.stats[`opp:${w.id}:${c.id}`] === undefined && c.mil.exhaustion < 0.7) {
      if (terms.kind === 'demand' || s.tick - (s.stats[`sprT:${c.id}`] ?? -999) < 30) continue;
    }
    // whoever came for a piece of land asks it of the country it attacked, and has to win it first
    if (terms?.kind === 'demand' && s.stats[`opp:${w.id}:${c.id}`] !== undefined && (s.stats[`opp:${w.id}:${c.id}`] !== e || s.tick - (s.stats[`sprT:${c.id}`] ?? -999) < 16)) continue;
    // a war for one thing ends with that thing: while it is still fighting for it, or once it has it, it asks for nothing on top (standoff.ts, plots.ts)
    const aim = w.aim?.of === e ? w.aim : e === s.player && s.plots?.aim?.w === w.id && !s.plots.aim.on ? s.plots.aim : undefined;
    if (terms?.kind === 'demand' && aim?.by === c.id) continue;
    if (!terms) continue;
    if (e === s.player) {
      if (!s.offers.some((o) => o.from === c.id && o.kind === 'peace') && (s.tick - (s.stats[`peaceAsk:${c.id}`] ?? -99)) >= 12 && (s.stats[`peaceAsk:${c.id}`] = s.tick) >= 0) s.offers.push({ id: s.nextOfferId++, from: c.id, kind: 'peace', terms, tick: s.tick });
      continue;
    }
    // proposing party is c; recipient e evaluates (swap perspective for evaluatePeace)
    const ev = evaluatePeace(s, geo, c.id, e, terms);
    if (terms.kind === 'status_quo' && (w.fought === undefined || s.tick - (w.moved ?? w.start) >= 40) && (ev.willingness > 0.1 || w.fought === undefined)) makePeace(s, geo, c.id, e, terms);
    else if (terms.kind === 'concede') {
      if (ev.accept || E.mil.exhaustion > 0.3 || rand(s) < 0.2) makePeace(s, geo, c.id, e, terms);
    } else if (ev.accept) makePeace(s, geo, c.id, e, terms);
    else if (terms.kind === 'status_quo' && years > 3 && Math.abs(score) < 0.15 && warSupport(E) < 0.4 && rand(s) < 0.25) makePeace(s, geo, c.id, e, terms); // both sides are worn out
    else if (terms.kind === 'demand' && terms.extras?.length && evaluatePeace(s, geo, c.id, e, { ...terms, extras: [] }).accept) makePeace(s, geo, c.id, e, { ...terms, extras: terms.extras.filter((x) => x === 'apology') });
    else if (terms.kind === 'demand' && rand(s) < 0.2) {
      const alt = evaluatePeace(s, geo, c.id, e, { kind: 'status_quo' });
      if (alt.accept) makePeace(s, geo, c.id, e, { kind: 'status_quo' });
    }
  }
}

export function stepAI(s: GameState, geo: Geo) {
  for (const _ of stepAIGen(s, geo)) { /* run to completion */ }
}
export function* stepAIGen(s: GameState, geo: Geo): Generator<void> {
  // expire stale offers
  s.offers = s.offers.filter((o) => s.tick - o.tick < OFFER_WEEKS && s.countries[o.from].alive);
  let n = 0;
  for (const c of s.countries) {
    if (!c.alive || c.isPlayer) continue;
    const phase = (s.tick + c.id) % 4;
    if (phase !== 0) continue;
    if (++n % 3 === 0) yield;
    if ((s.tick + c.id) % 8 === 0) manageEconomy(s, geo, c);
    // (the economy on one 8-week phase, diplomacy on the other: it used to be (tick+3·id)%8, which odd ids never hit)
    if ((s.tick + c.id) % 8 === 4) manageDiplomacy(s, geo, c);
    // an AI at peace stands down its mobilisation and wartime strategy (only the player's used to be reset)
    if (!isAtWar(s, c.id) && (c.mob || c.strat || c.mil.warEconomy)) { c.mob = 0; delete c.strat; c.mil.warEconomy = false; }
    if ((s.tick + c.id) % 12 === 0) considerWar(s, geo, c);
    if (isAtWar(s, c.id)) { warRecruit(s, c); managePeace(s, geo, c); }
  }
  // drift relations: partners warm, rivals chill, memories fade
  // part of what fades from recent memory settles into the long memory: years of friendship (or enmity) become
  // part of what the relationship is made of, and that fades only over decades
  const H = (s.relHist ??= {});
  for (const k of Object.keys(s.relDelta)) {
    const lost = s.relDelta[k] * 0.008;
    s.relDelta[k] -= lost;
    H[k] = clamp((H[k] ?? 0) + lost * 0.3, -40, 40);
    if (Math.abs(s.relDelta[k]) < 0.3) delete s.relDelta[k];
  }
  if (s.tick % 4 === 2) for (const k of Object.keys(H)) { H[k] *= 0.998; if (Math.abs(H[k]) < 0.2) delete H[k]; }
  void partnersOf;
}
