/**
 * The rhythm of a war between equals: gather, strike, tire, and the other side strikes back.
 *
 * An army that clearly outweighs its enemy simply presses on (`drive` returns null and `stepWars` chooses as it always
 * has). Everyone else works the way the player's own war plan does, with the same numbers (warplan.ts):
 *   gather  the generals pick the place with the best mix of value and odds and prepare for four to six weeks. Nobody
 *           else attacks meanwhile. The enemy may see it (`noticeChance`): the blow is halved and reserves wait there.
 *   strike  the blow lands (`blowFor`) and moves faster if nobody saw it coming. A region taken keeps the push going.
 *   spent   when it stalls or has run for three months the army is worn out: its own line is weaker for some weeks,
 *           which is the moment the other side has been waiting for.
 * An army with no place it could win does not attack at all.
 */
import type { Geo } from './geo';
import type { Country, CountryId, GameState, ProvId, War } from './types';
import { hash01, nextRand } from './rng';
import { inText, logEvent, upperFirst } from './log';
import { men } from './warwords';
import { neighbours } from './supply';
import { warSideOf } from './relations';
import { sectorOdds } from './war';
import { blowFor, noticeChance, planTempo, rushOf } from './warplan';
import { clamp } from './util';

export interface Offensive {
  by: CountryId; prov: ProvId;
  /** the week the preparations began, and the week it starts */
  set: number; go: number;
  begun?: number; blow: number; seen?: boolean;
  /** regions taken so far */
  won: number; last?: number;
  /** the week it ran out of strength */
  end?: number;
}
interface Best { c: Cand; r: number; easy: boolean }
interface Cand { prov: ProvId; supply: number; amphibious: boolean; score: number; from: ProvId }

/** An offensive runs out of breath after this many weeks (each region taken adds three). */
const LIFE = 13;
/** Weeks an army needs before it can prepare the next one, and how long its own line stays weak. */
const REST = 3, WEAK = 7;
/** An army that needs no more than this many weeks to take a place does not prepare; one that needs more than LONG with
 *  all its preparations is better off defending. */
const EASY = 11, LONG = 17;
/** The longer nothing moves, the more a government presses its generals to try something. */
const patience = (s: GameState, w: War) => LONG + 0.6 * Math.max(0, s.tick - (w.moved ?? s.tick) - 8);
/** How long the generals want to prepare: the harder the job, the longer. */
const prepFor = (r: number) => (r >= 0.95 ? 4 : r >= 0.75 ? 6 : 8);

export const offOf = (w: War, c: CountryId) => w.offs?.find((o) => o.by === c);
const running = (o: Offensive | undefined): o is Offensive & { begun: number } => !!o && o.begun !== undefined && o.end === undefined;

/** How much harder this country hits this region thanks to its offensive: full for six weeks, then it fades over eight. */
export function offMult(s: GameState, w: War, c: CountryId, p: ProvId): number {
  const o = offOf(w, c);
  return running(o) && o.prov === p ? 1 + o.blow * clamp(1 - (s.tick - o.begun - 6) / 8, 0, 1) : 1;
}
/** A prepared attack moves faster in its first weeks, and so does one that has just broken through. */
export function offTempo(s: GameState, w: War, c: CountryId, p: ProvId): number {
  const o = offOf(w, c);
  if (!running(o) || o.prov !== p) return 1;
  return Math.max(o.won && s.tick - (o.last ?? 0) < 6 ? 1.7 : 1, rushOf(o.blow, o.seen, s.tick - o.begun));
}
/** Land taken a moment ago is not a fortress: the new line there needs four months to dig in. */
export function freshMult(s: GameState, w: War, p: ProvId): number {
  const t = w.fell?.[p];
  return t === undefined ? 1 : 1 - 0.28 * clamp(1 - (s.tick - t - 6) / 12, 0, 1);
}
/** Is this region under a prepared attack that its defenders did not see coming (the player's plan counts too)? */
export const surprised = (s: GameState, w: War, p: ProvId) => (w.offs ?? []).some((o) => o.prov === p && !o.seen && running(o) && s.tick - o.begun < 6) || (!s.warplan?.seen && planTempo(s, p) > 1);
/** An army that has just spent itself holds its own line badly. */
export function spentMult(s: GameState, w: War, c: CountryId): number {
  const o = offOf(w, c);
  return o?.end !== undefined && s.tick - o.end < WEAK ? 0.78 : 1;
}

/** Attacks on the player that the scouts have seen being prepared: who, where, and about how many weeks are left. */
export const threatsTo = (s: GameState): { by: CountryId; prov: ProvId; weeks: number }[] =>
  s.wars.flatMap((w) => (w.offs ?? []).filter((o) => o.seen && o.begun === undefined && s.owner[o.prov] === s.player && warSideOf(w, s.player) >= 0).map((o) => ({ by: o.by, prov: o.prov, weeks: Math.max(1, o.go - s.tick) })));
/** The staff's guess at how long an attack would take, with this much of a blow behind it. */
const weeksWith = (s: GameState, geo: Geo, w: War, c: Country, x: Cand, off: number, blow: number, seen: boolean) =>
  sectorOdds(s, geo, w, x.prov, off, x.supply, x.amphibious, 1 + blow, 1, 1 + 0.6 * (rushOf(blow, seen, 0) - 1), c.id).weeks;
/** The place worth attacking: what it is worth × how likely it is to fall. */
function pick(s: GameState, geo: Geo, w: War, c: Country, cands: Cand[], off: number, near?: ProvId, not = -1): Best | null {
  const last = offOf(w, c.id);
  let best: Best | null = null, bv = 0;
  for (const x of [...cands].filter((y) => y.supply >= 0.2 && y.prov !== not).sort((a, b) => b.score - a.score || a.prov - b.prov).slice(0, 12)) {
    const plain = sectorOdds(s, geo, w, x.prov, off, x.supply, x.amphibious, 1, 1, 1, c.id), r = plain.ratio, blow = blowFor(prepFor(r));
    const weeks = weeksWith(s, geo, w, c, x, off, blow, false);
    if (weeks > patience(s, w)) continue;
    // (generals see the same map differently: no two wars open the same way)
    let v = x.score * clamp(1.5 - weeks / 14, 0.2, 1.3) * (0.7 + 0.6 * hash01('eye', s.settings.seed, w.id, c.id, x.prov, Math.floor(s.tick / 26)));
    if (near !== undefined && neighbours(geo)[near].includes(x.prov)) v *= 2; // straight on, through the gap
    else if (last?.end !== undefined && !last.won && last.prov === x.prov) v *= 0.4; // it has just failed there
    if (v > bv) { bv = v; best = { c: x, r, easy: plain.weeks <= EASY }; }
  }
  return best;
}

const ownText = (s: GameState, c: CountryId) => { const n = inText(s, c); return n + (n.endsWith('s') ? "'" : "'s"); };
const place = (geo: Geo, p: ProvId) => geo.provinces[p].name || 'the border';
const say = (s: GameState, w: War, c: CountryId, foe: CountryId, text: string, kind: 'war' | 'danger', prov: ProvId, big = false) => {
  const mine = c === s.player || foe === s.player;
  logEvent(s, text, kind, [c, foe], mine, { story: `war:${w.id}`, prov, ...(big && mine ? { big: true } : {}) });
};

/**
 * What this army does this week. `null`: it is strong enough to press on everywhere, as always; otherwise the attacks it
 * makes (none while it gathers, rests or has nothing it could win).
 */
export function drive(s: GameState, geo: Geo, w: War, c: Country, cands: Cand[], off: number): { cand: Cand; share: number }[] | null {
  const by = c.id, fronts = w.fronts.filter((f) => f.by === by), find = (p: ProvId) => cands.find((x) => x.prov === p);
  // battles that are being won are finished, whatever else goes on
  const going = (share: number) => {
    const f = fronts.filter((x) => ((x.progress >= 0.15 && (x.r ?? 0) >= 0.75) || (x.progress >= 0.8 && (x.r ?? 0) >= 0.5)) && find(x.prov)).sort((a, b) => b.progress - a.progress || a.prov - b.prov)[0];
    return f ? [{ cand: find(f.prov)!, share: off * share }] : [];
  };
  let o = offOf(w, by);
  const put = (n: Offensive) => { w.offs = [...(w.offs ?? []).filter((x) => x.by !== by), n]; o = n; };
  const drop = () => { w.offs = (w.offs ?? []).filter((x) => x.by !== by); o = undefined; };

  // --- gathering
  if (o && o.begun === undefined) {
    const t = find(o.prov), foe = s.owner[o.prov];
    if (!t) drop();
    else {
      if (!o.seen && nextRand(s) < 1.5 * noticeChance(s, foe, by)) {
        o.seen = true;
        if (foe === s.player) say(s, w, by, foe, `Your scouts see ${ownText(s, by)} soldiers gathering opposite ${place(geo, o.prov)}. They could attack ${o.go - s.tick <= 1 ? 'next week' : `within ${o.go - s.tick} weeks`}. Your reserves are moving there; a line drawn on the map would make it stronger.`, 'danger', o.prov, true);
        else if (c.isPlayer) say(s, w, by, foe, `They have seen your army gathering near ${place(geo, o.prov)}, and their reserves are moving there.`, 'danger', o.prov);
      }
      // the plan is out: if it cannot work any more they gather somewhere else, and the reserves stand in the wrong place
      if (o.seen && s.tick < o.go && weeksWith(s, geo, w, c, t, off, 0.5 * blowFor(o.go - o.set), true) > patience(s, w)) {
        const other = pick(s, geo, w, c, cands, off, undefined, o.prov);
        if (foe === s.player) say(s, w, by, foe, `${upperFirst(ownText(s, by))} soldiers are leaving the border at ${place(geo, o.prov)}: your line there was too strong to surprise.`, 'war', o.prov);
        (w.gar ??= {})[`${foe}:${o.prov}`] = 0.85;
        if (!other) { drop(); return going(0.8); }
        put({ by, prov: other.c.prov, set: s.tick - 2, go: s.tick + 3, blow: 0, won: 0 });
        return going(0.5);
      }
      if (o.seen) (w.gar ??= {})[`${foe}:${o.prov}`] = 0.85;
      if (s.tick < o.go) return going(0.5);
      start(s, geo, w, c, o, off);
    }
  }
  // --- striking
  if (running(o)) {
    if (warSideOf(w, s.owner[o.prov]) === warSideOf(w, by)) {
      // through: on to the next one, before they can form a new line
      const next = pick(s, geo, w, c, cands, off, o.prov);
      o.won++; o.last = s.tick; o.begun = Math.min(s.tick, Math.max(o.begun + 3, s.tick - (o.won <= 2 ? 7 : 10))); // (a breakthrough is followed up, even after a long battle)
      if (next) o.prov = next.c.prov; else return tired(s, geo, w, c, o);
    }
    const t = find(o.prov), f = fronts.find((x) => x.prov === o!.prov), age = s.tick - o.begun, done = f?.progress ?? 0;
    if (!t || (done < 0.8 && age >= 4 && (f?.stall ?? 0) >= 4 && (f?.r ?? 1) < 0.67) || (age >= LIFE && !(done >= 0.8 || (done >= 0.4 && (f?.r ?? 0) >= 0.75) || (f?.r ?? 0) >= 1))) return tired(s, geo, w, c, o);
    return [{ cand: t, share: off }];
  }
  // --- resting, or looking for a chance
  const best = pick(s, geo, w, c, cands, off);
  if (best?.easy && !fronts.some((x) => x.progress >= 0.35 && (x.r ?? 0) >= 0.75)) return null;
  if (o?.end !== undefined && s.tick - o.end < REST) return going(0.6);
  if (!best) return going(0.8);
  // a battle half won is finished first
  const half = fronts.find((x) => x.progress >= 0.35 && (x.r ?? 0) >= 0.75 && find(x.prov));
  if (half) return going(1);
  // under a fresh blow an army holds first, unless it is already the stronger one
  if (best.r < 1 && (w.offs ?? []).some((x) => running(x) && warSideOf(w, x.by) !== warSideOf(w, by) && s.owner[x.prov] === by && s.tick - x.begun < 8 && !x.seen)) return going(0.6);
  // an enemy who has just worn himself out: the reserves behind the line strike back almost at once
  const now = spentMult(s, w, s.owner[best.c.prov]) < 1;
  // (an army that has just won keeps its staff, its guns and its spirit in place: the next blow is ready sooner)
  const wait = now ? 1 : prepFor(best.r) - (o?.won ? 3 : 1) + Math.floor(3 * hash01('off', w.id, by, s.tick, s.settings.seed));
  put({ by, prov: best.c.prov, set: s.tick - (now ? 4 : o?.won ? 2 : 0), go: s.tick + wait, blow: 0, won: 0 });
  // the one who starts a war has prepared for it (the player's generals less so: a plan of your own does better)
  if (s.tick - w.start <= 1 && by === w.attackers[0]) { o!.set -= c.isPlayer ? 2 : 5; o!.go = s.tick; start(s, geo, w, c, o!, off); return [{ cand: best.c, share: off }]; }
  if (c.isPlayer) say(s, w, by, s.owner[best.c.prov], `Your generals prepare an offensive on ${place(geo, best.c.prov)}. It starts ${wait === 1 ? 'next week' : `in ${wait} weeks`}.`, 'war', best.c.prov);
  return going(0.5);
}

function start(s: GameState, geo: Geo, w: War, c: Country, o: Offensive, off: number) {
  o.begun = s.tick;
  o.blow = Math.round(blowFor(s.tick - o.set) * (o.seen ? 0.5 : 1) * 1000) / 1000;
  const foe = s.owner[o.prov], at = place(geo, o.prov);
  if (c.isPlayer) say(s, w, c.id, foe, `Your offensive begins: ${men(off)} soldiers move on ${at}.${o.seen ? ' They were waiting for it.' : ' They did not see it coming.'}`, 'war', o.prov, true);
  else if (s.tick - w.start > 1) say(s, w, c.id, foe, `${upperFirst(ownText(s, c.id))} offensive begins: ${men(off)} soldiers move on ${at}.${foe === s.player && !o.seen ? ' Nobody saw it coming.' : ''}`, foe === s.player ? 'danger' : 'war', o.prov, true);
}
function tired(s: GameState, geo: Geo, w: War, c: Country, o: Offensive): { cand: Cand; share: number }[] {
  const foe = s.owner[o.prov], who = c.isPlayer ? 'Your offensive' : `${upperFirst(ownText(s, c.id))} offensive`;
  const n = o.won, what = !n ? `has failed at ${place(geo, o.prov)}` : `has run out of strength after taking ${n === 1 ? 'one region' : `${n} regions`}`;
  const chance = foe === s.player ? ' Their line is weak for the next few weeks: this is the moment to strike back.' : c.isPlayer ? ' Your line is weak until the army has rested.' : '';
  say(s, w, c.id, foe, `${who} ${what}.${chance}`, 'war', o.prov);
  o.end = s.tick;
  return [];
}
