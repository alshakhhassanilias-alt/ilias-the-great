/**
 * Agency: AI countries that act instead of holding opinions.
 *
 *   Ties        every ally you hurt keeps count. Enough hurt and it warns you, then leaves; a bloc whose members have
 *               had enough votes the culprit out.
 *   Hitting back a country put under sanctions answers in kind, the more readily the more others were hit with it.
 *   Arming      armies follow the world: they grow with threats, ambitions and stand-offs, and shrink in quiet times.
 *   Shelter     a small country under threat finds a protector, or makes its peace with the threat.
 *   Stand-offs  quarrels in steps anybody can see coming (standoff.ts).
 *
 * All of it runs whether or not the player does anything. Numbers live in `s.stats` (`str:<c>><x>` strain, `arm:<c>`
 * posture), so old saves simply start from zero.
 */
import type { Geo } from './geo';
import { nextRand } from './rng';
import { clamp } from './util';
import { logEvent } from './log';
import { cableText } from './cables';
import { isMajor } from './drama';
import { strength } from './military';
import { addGrudge } from './leaders';
import { addRec, agendaOf, moodOf, opinionOf } from './minds';
import { leaveOrg } from './alignment';
import { mainThreat } from './ai';
import { applyTreaty, cancelTreaty, imposeSanction, liftSanction } from './diplomacy';
import { addRelation, alliesOf, areAtWar, getRelation, guaranteedBy, hasAlliance, hasNap, isAtWar, orgsOf, sanctionLevel, warsOf } from './relations';
import { stepStandoffs } from './standoff';
import { stepLater } from './will';
import type { Country, CountryId, GameState } from './types';

const nm = (s: GameState, id: CountryId) => s.countries[id]?.name ?? '?';
const leaderOf = (c: Country) => c.leader?.name ?? `${c.name}'s government`;
export const strainOf = (s: GameState, c: CountryId, x: CountryId) => s.stats[`str:${c}>${x}`] ?? 0;
/** strain at which an ally warns, and at which it walks out */
export const STRAIN_WARN = 2.5, STRAIN_BREAK = 6;

/** What `x` is doing to `c` right now that an ally should not do: a cost per review (about two months). */
export function harmDone(s: GameState, c: CountryId, x: CountryId): { v: number; why: string; /** the same, said to their face */ you: string } {
  let v = 0, why = '', you = '', top = 0;
  const add = (n: number, text: string, toYou: string) => { v += n; if (n > top) { top = n; why = text; you = toYou; } };
  const lvl = sanctionLevel(s, x, c);
  if (lvl) add(lvl === 2 ? 1.6 : 0.7, lvl === 2 ? `${nm(s, x)} holds it under embargo` : `${nm(s, x)} holds it under sanctions`, lvl === 2 ? 'you hold us under embargo' : 'you hold us under sanctions');
  let friendsHit = 0;
  for (const a of alliesOf(s, c)) if (a !== x && sanctionLevel(s, x, a) > 0) friendsHit++;
  if (friendsHit >= 3) add(Math.min(0.9, friendsHit * 0.08), `${nm(s, x)} is squeezing ${friendsHit} of its other allies`, `you are squeezing ${friendsHit} of our other allies`);
  for (const w of warsOf(s, x)) {
    if (w.attackers[0] !== x) continue;
    for (const d of w.defenders) if (d !== c && (hasAlliance(s, c, d) || getRelation(s, c, d) > 35)) { add(hasAlliance(s, c, d) ? 1.6 : 0.6, `${nm(s, x)} attacked its friend ${nm(s, d)}`, `you attacked our friend ${nm(s, d)}`); break; }
  }
  const op = opinionOf(s, c, x).v, rel = getRelation(s, c, x);
  if (rel < 5) add(clamp((5 - rel) / 60, 0, 0.8), 'there is no trust left between them', 'there is no trust left between us');
  if (op < -25) add(clamp((-op - 25) / 60, 0, 0.5), `it will not answer for what ${nm(s, x)} does`, 'we cannot answer for the things you do');
  return { v, why, you };
}

function reviewTies(s: GameState, geo: Geo, c: Country) {
  const seen = new Set<CountryId>(alliesOf(s, c.id));
  for (const o of orgsOf(s, c.id)) for (const m of o.members) if (m !== c.id && sanctionLevel(s, m, c.id) > 0) seen.add(m);
  for (const x of seen) {
    const X = s.countries[x], k = `str:${c.id}>${x}`;
    if (!X?.alive) continue;
    const h = harmDone(s, c.id, x), was = s.stats[k] ?? 0;
    if (h.v <= 0 && !was) continue;
    // a country that needs the other's army swallows more
    const th = moodOf(c).threat;
    const need = clamp(th, 0, 1) * clamp(strength(X) / Math.max(1, strength(c)) / 4, 0, 1);
    const now = clamp(was + h.v * (1 - 0.45 * need) - (h.v < 0.15 ? 0.5 : 0.1), 0, 12);
    if (now <= 0) { delete s.stats[k]; delete s.stats[`strW:${c.id}>${x}`]; continue; }
    s.stats[k] = +now.toFixed(3);
    if (now >= STRAIN_WARN && !s.stats[`strW:${c.id}>${x}`] && h.v > 0.15) {
      s.stats[`strW:${c.id}>${x}`] = s.tick;
      if (x === s.player) cableText(s, c.id, `${hasAlliance(s, c.id, x) ? 'We are still your ally, and I am saying this as one' : 'I will be plain with you'}: ${h.you}. If this goes on, ${c.name} will go its own way.`, 'angry');
      else if (isMajor(s, c.id) || isMajor(s, x)) logEvent(s, `${leaderOf(c)} of ${c.name} warns ${X.name} in public: ${h.why}. The alliance is in doubt.`, 'diplo', [c.id, x], isMajor(s, c.id) && isMajor(s, x));
    }
    if (now < STRAIN_BREAK || areAtWar(s, c.id, x)) continue;
    // a shared organisation first: enough members with the same complaint vote the culprit out
    const orgs = orgsOf(s, c.id).filter((o) => o.members.includes(x));
    let out = false;
    for (const o of orgs) {
      const others = o.members.filter((m) => m !== x && s.countries[m]?.alive);
      const fed = others.filter((m) => strainOf(s, m, x) >= STRAIN_WARN + 1);
      if (others.length >= 2 && fed.length >= others.length * 0.55) { leaveOrg(s, o, x, `${fed.length} of ${others.length} members vote to expel it: ${h.why}`); out = true; }
    }
    const blocBound = orgsOf(s, c.id).some((o) => o.kind === 'defence' && o.members.includes(x));
    if (hasAlliance(s, c.id, x) && (!blocBound || out)) {
      const rep = c.reputation;
      cancelTreaty(s, c.id, x, 'alliance');
      c.reputation = rep; // leaving someone who mistreats you costs no good name
      addGrudge(s, x, c.id, 'walked out of the alliance', 10);
      s.stats.breaks = (s.stats.breaks ?? 0) + 1;
      if (x === s.player) cableText(s, c.id, `I warned you. ${c.name} is no longer bound to you. Do not count on us again.`, 'angry');
      else if (isMajor(s, c.id) || isMajor(s, x)) logEvent(s, `${c.name} walks out of its alliance with ${X.name}: ${h.why}.`, 'diplo', [c.id, x], true);
      s.stats[k] = STRAIN_WARN;
    } else if (blocBound && !out && now >= STRAIN_BREAK + 4) {
      // the bloc will not act, so it leaves the bloc
      const o = orgs.find((y) => y.kind === 'defence');
      if (o && strength(X) > strength(c) && nextRand(s) < 0.12) { leaveOrg(s, o, c.id, `it will not sit at the same table as ${X.name}: ${h.why}`); s.stats[k] = 0; }
    }
  }
  void geo;
}

/** Sanctions imposed in play get an answer. */
function hitBack(s: GameState, c: Country) {
  let hitters: CountryId[] | null = null;
  for (const x of s.countries) {
    if (!x.alive || x.id === c.id) continue;
    const lvl = sanctionLevel(s, x.id, c.id), mine = sanctionLevel(s, c.id, x.id), ck = `csanc:${c.id}>${x.id}`;
    if (!lvl) {
      if (mine && s.stats[ck] !== undefined && !areAtWar(s, c.id, x.id)) { delete s.stats[ck]; liftSanction(s, c.id, x.id); }
      continue;
    }
    const since = s.stats[`sanc:${x.id}>${c.id}`];
    if (mine >= lvl || since === undefined || s.tick - since > 156) continue;
    const size = c.eco.gdp / Math.max(1, x.eco.gdp);
    // who else did they hit? together even small countries dare
    const fellow = s.countries.filter((y) => y.alive && y.id !== c.id && sanctionLevel(s, x.id, y.id) > 0 && s.stats[`sanc:${x.id}>${y.id}`] !== undefined && getRelation(s, c.id, y.id) > 10).length;
    const a = agendaOf(s, c);
    const p = 0.05 + 0.3 * clamp(size, 0, 1.2) + 0.02 * Math.min(12, fellow) + 0.35 * a.prestige + 0.15 * c.ai.aggression - 0.2 * c.ai.caution - (isAtWar(s, c.id) ? 0.1 : 0);
    if (nextRand(s) > clamp(p, 0.02, 0.6)) continue;
    imposeSanction(s, c.id, x.id, lvl === 2 && size > 0.3 ? 2 : 1);
    s.stats[ck] = s.tick;
    (hitters ??= []).push(x.id);
  }
}

/** How hard this country is arming: 1 is its peacetime normal. Army size and budget follow it (ai.ts). */
export function posture(s: GameState, c: Country): number {
  const a = agendaOf(s, c), m = moodOf(c), k = c.goal?.kind;
  let v = 0.94 + 0.14 * clamp(m.threat, 0, 1) + 0.25 * (a.security - 0.2) + 0.3 * (a.expansion - 0.15) + 0.1 * (c.ai.aggression - 0.5) - 0.12 * m.pain;
  if (k === 'revanche' || k === 'claims' || k === 'dominance') v += 0.1;
  else if (k === 'security' || k === 'contain') v += 0.06;
  else if (k === 'recover') v -= 0.08;
  v += s.stats[`arm:${c.id}`] ?? 0;
  return clamp(v, 0.8, 1.55);
}
export function addArms(s: GameState, id: CountryId, v: number) { const k = `arm:${id}`; s.stats[k] = +clamp((s.stats[k] ?? 0) + v, -0.2, 0.25).toFixed(4); }

/** Rivals watch each other's armies: when one pulls ahead of where it stood, the others follow. Quarterly. */
function armsRaces(s: GameState) {
  for (const k of Object.keys(s.stats)) if (k.startsWith('arm:')) { s.stats[k] = +(s.stats[k] * 0.93).toFixed(4); if (Math.abs(s.stats[k]) < 0.01) delete s.stats[k]; }
  const big = s.countries.filter((c) => c.alive).sort((x, y) => strength(y) - strength(x)).slice(0, 25);
  for (const c of big) {
    if (c.isPlayer) continue;
    let push = 0, who = -1;
    for (const x of big) {
      if (x === c || getRelation(s, c.id, x.id) > -15 || hasAlliance(s, c.id, x.id)) continue;
      const base = x.eco.prev.troops0 ?? x.mil.troops;
      const grown = x.mil.troops / Math.max(1, base) - c.mil.troops / Math.max(1, c.eco.prev.troops0 ?? c.mil.troops);
      const v = clamp(grown, 0, 0.6) * clamp(strength(x) / Math.max(1, strength(c)), 0.2, 1.2) * (s.stats[`nb:${c.id}:${x.id}`] === 1 ? 1 : 0.6);
      if (v > push) { push = v; who = x.id; }
    }
    if (push > 0.05) addArms(s, c.id, push * 0.2);
    // (one such announcement a quarter is news; five are a list)
    // (told only when it makes sense to a reader: a neighbour, the same part of the world, or two great powers)
    const near = who >= 0 && (s.stats[`nb:${c.id}:${who}`] === 1 || s.countries[who].region === c.region || (big.indexOf(c) < 8 && big.indexOf(s.countries[who]) < 8));
    if (push > 0.12 && near && s.tick !== s.stats.raceNews && s.tick - (s.stats[`race:${c.id}`] ?? -999) > 156) {
      s.stats[`race:${c.id}`] = s.tick;
      s.stats.raceNews = s.tick;
      logEvent(s, `${c.name} orders its largest arms programme in years, naming ${nm(s, who)}'s build-up as the reason.`, 'war', [c.id, who], who === s.player);
    }
  }
}

/** A small country alarmed by a neighbour finds a protector, or comes to terms with the neighbour. */
function seekShelter(s: GameState, geo: Geo, c: Country) {
  if ((s.stats[`th:${c.id}`] ?? 0) < 0.45 || isAtWar(s, c.id) || s.tick - (s.stats[`shel:${c.id}`] ?? -999) < 260) return;
  if (orgsOf(s, c.id).some((o) => o.kind === 'defence') || nextRand(s) > 0.12) return;
  const t = mainThreat(s, geo, c);
  if (t.who < 0) return;
  const T = s.countries[t.who];
  if (alliesOf(s, c.id).some((a) => strength(s.countries[a]) > strength(T) * 0.6) || s.guarantees.some((g) => g.endsWith(`>${c.id}`))) return;
  s.stats[`shel:${c.id}`] = s.tick;
  let best = -1, bv = 0.25;
  for (const x of s.countries) {
    if (!x.alive || x.id === c.id || x.id === T.id || x.id === s.player || hasAlliance(s, x.id, T.id) || strength(x) < strength(T) * 0.5) continue;
    const mine = getRelation(s, x.id, c.id), theirs = getRelation(s, x.id, T.id);
    if (mine < 5 || theirs > 10 || guaranteedBy(s, x.id).length >= 4) continue;
    const a = agendaOf(s, x);
    const v = mine / 120 - theirs / 160 + a.prestige * 0.6 + a.security * 0.3 - x.ai.caution * 0.25 - clamp(geo.dist(x.capital, c.capital) / 160, 0, 0.5);
    if (v > bv) { bv = v; best = x.id; }
  }
  if (best >= 0) {
    s.guarantees.push(`${best}>${c.id}`);
    addRelation(s, best, c.id, 12); addRelation(s, best, T.id, -9); addRelation(s, c.id, T.id, -5);
    addRec(s, best, 'loyal', 0.2);
    logEvent(s, `${nm(s, best)} promises to defend ${c.name}. The message is meant for ${T.name}.`, 'diplo', [best, c.id, T.id], isMajor(s, best) || T.id === s.player);
    s.stats.shelters = (s.stats.shelters ?? 0) + 1;
  } else if (!hasNap(s, c.id, T.id) && T.id !== s.player && !areAtWar(s, c.id, T.id)) {
    applyTreaty(s, c.id, T.id, 'nap');
    c.orient = clamp((c.orient ?? 0) + ((T.orient ?? 0) - (c.orient ?? 0)) * 0.2, -1, 1);
    addRelation(s, c.id, T.id, 10);
    logEvent(s, `Alone between bigger powers, ${c.name} comes to terms with ${T.name} and drops its criticism.`, 'diplo', [c.id, T.id], T.id === s.player);
  }
}

/** Weekly. Each country reviews its ties and its enemies every eight weeks, an eighth of the world a week. */
export function stepAgency(s: GameState, geo: Geo) {
  stepLater(s, geo);
  for (const c of s.countries) {
    if (!c.alive || c.isPlayer || (s.tick + c.id) % 8 !== 2 || s.tick < 4) continue;
    reviewTies(s, geo, c);
    hitBack(s, c);
    seekShelter(s, geo, c);
  }
  if (s.tick % 13 === 5) armsRaces(s);
  stepStandoffs(s, geo);
}
