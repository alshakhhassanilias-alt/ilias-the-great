/**
 * The war plan the player draws on the map. One gesture, two meanings: a stroke that ends in enemy land is an attack (the
 * regions it crosses are taken in that order), a stroke along your own land is a line to hold.
 *   - `arrows[0]` is the main attack: it gets most of the soldiers, and the allies lean its way.
 *   - The attack starts now, on a date, or on the player's word. Until then nobody attacks and the army gathers: every
 *     week makes the first blow harder (`blowOf`), and every week the enemy may notice (`seen`) and move its reserves there.
 *   - The line gets a bigger share of the defenders and digs in; the rest of the frontier gets thinner. A short line is strong.
 * The army groups follow the plan (`stepWarPlan`), so there is one set of orders. `stepWars` (war.ts) asks `planStrikes`.
 */
import type { Geo } from './geo';
import type { CountryId, GameState, ProvId, War, WarPlan } from './types';
import { attackCandidates, sectorOdds } from './war';
import { inText, logEvent, upperFirst } from './log';
import { men } from './warwords';
import { nextRand } from './rng';
import { neighbours } from './supply';
import { warSideOf, warsOf } from './relations';
import { clamp } from './util';

export type Arrow = WarPlan['arrows'][number];
export const MAX_ARROWS = 4;
export const PLAN_FORCE = [
  { label: 'Careful', commit: 0.35, desc: 'A third of the army attacks. Your own land stays well guarded.' },
  { label: 'Balanced', commit: 0.6, desc: 'More than half the army attacks.' },
  { label: 'All in', commit: 0.9, desc: 'Nearly everyone attacks. Your own land is thinly held.' },
];
/** The main attack's share of the attacking soldiers when there are others. */
export const MAIN_SHARE = 0.6;
const MAX_PREP = 8;
/**
 * How much faster a prepared attack moves in its first weeks (the player's and everyone else's): +40% if the enemy was
 * waiting for it, up to +140% if nobody saw it coming and the army gathered for eight weeks.
 */
export const FRESH = 8;
export const rushOf = (blow: number, seen: boolean | undefined, age: number) => (!blow || age >= FRESH ? 1 : 1.4 + (seen ? 0 : clamp(blow / blowFor(MAX_PREP), 0, 1)));

const nameOf = (geo: Geo, p: ProvId) => geo.provinces[p].name || 'the next region';
/** The player's war with whoever holds this region, if any. */
export const warFor = (s: GameState, p: ProvId): War | undefined => {
  const o = s.owner[p];
  return s.wars.find((w) => { const a = warSideOf(w, s.player), b = warSideOf(w, o); return a >= 0 && b >= 0 && a !== b; });
};
const friendly = (s: GameState, p: ProvId) => s.owner[p] === s.player || s.wars.some((w) => { const a = warSideOf(w, s.player); return a >= 0 && a === warSideOf(w, s.owner[p]); });

// ------------------------------------------------------------------ reading a stroke
export interface Stroke { kind: 'attack' | 'hold' | 'none'; path: ProvId[]; why?: string }

/**
 * The way through enemy land to `to`, from a region where `from` holds (both ends included), or null. It is the shortest
 * on the map, and it starts as close as it can to where the stroke began (`near`).
 */
function road(s: GameState, geo: Geo, from: (p: ProvId) => boolean, to: ProvId, near: ProvId): ProvId[] | null {
  const nb = neighbours(geo), cost = new Map<ProvId, number>([[to, 0]]), next = new Map<ProvId, ProvId>(), done = new Set<ProvId>();
  let best = -1, bv = Infinity;
  for (;;) {
    let p = -1, v = Infinity;
    for (const [q, c] of cost) if (!done.has(q) && (c < v || (c === v && q < p))) { p = q; v = c; }
    if (p < 0 || v >= bv) break;
    done.add(p);
    if (from(p) && v + 1.5 * geo.dist(p, near) < bv) { best = p; bv = v + 1.5 * geo.dist(p, near); }
    for (const q of nb[p]) {
      if (done.has(q) || !warFor(s, q)) continue;
      const c = v + geo.dist(p, q) + 0.5;
      if (c < (cost.get(q) ?? Infinity)) { cost.set(q, c); next.set(q, p); }
    }
  }
  if (best < 0) return null;
  const out: ProvId[] = [];
  for (let q: ProvId | undefined = best; q !== undefined; q = next.get(q)) out.push(q);
  return out;
}

/** What the player meant by a stroke across these regions (`len`: how much of the stroke lies in each, in screen pixels). */
export function readStroke(s: GameState, geo: Geo, raw: { p: ProvId; len: number }[]): Stroke {
  const none = (why: string): Stroke => ({ kind: 'none', path: [], why });
  if (!raw.length) return none('Draw on land: into the enemy to attack, along your own land to hold.');
  // a corner clipped in passing was not meant: it goes, unless it is an end of the stroke
  const st = raw.filter((x, i) => i === 0 || i === raw.length - 1 || x.len >= 9);
  const end = st[st.length - 1].p;
  const foes = [...new Set(st.map((x) => x.p).filter((p) => warFor(s, p)))];
  if (warFor(s, end) || (foes.length && !friendly(s, end))) {
    const nb = neighbours(geo), touches = (p: ProvId) => nb[p].some((q) => friendly(s, q));
    // the way in, then region by region; a gap in the stroke is closed by the shortest road
    let path = road(s, geo, touches, foes[0], st[0].p) ?? (attackCandidates(s, geo, s.countries[s.player], warFor(s, foes[0])!).some((c) => c.prov === foes[0]) ? [foes[0]] : null);
    if (!path) return none(`Your army cannot reach ${nameOf(geo, foes[0])}: there is no border with it, and no way to land there yet.`);
    for (const p of foes.slice(1)) {
      if (path.includes(p)) continue;
      const here: ProvId = path[path.length - 1];
      const way: ProvId[] | null = nb[here].includes(p) ? [here, p] : road(s, geo, (q) => q === here, p, here);
      if (way) path = [...path, ...way.slice(1).filter((q) => !path!.includes(q))];
    }
    return { kind: 'attack', path };
  }
  const own = [...new Set(st.map((x) => x.p).filter((p) => s.owner[p] === s.player))];
  if (own.length) return { kind: 'hold', path: own };
  const o = s.owner[end];
  if (friendly(s, end)) return none(`${upperFirst(inText(s, o))} holds that land. In the war room you choose how many soldiers to send there.`);
  return none(`You are not at war with ${inText(s, o)}.`);
}

// ------------------------------------------------------------------ the plan in force
/** The regions of an attack that are still in enemy hands, in order. */
export const roadLeft = (s: GameState, a: Arrow): ProvId[] => a.path.filter((p) => warFor(s, p));
export const preparing = (s: GameState, p: WarPlan | undefined = s.warplan): boolean => !!p && p.arrows.length > 0 && p.begun === undefined;
/** Weeks of preparation → how much harder the first blow lands. */
export const blowFor = (weeks: number) => 0.045 * clamp(weeks, 0, MAX_PREP);
/** The chance that the enemy sees the army gathering, each week. */
export function noticeChance(s: GameState, foe: CountryId, by: CountryId = s.player): number {
  const P = s.countries[by], E = s.countries[foe];
  return clamp(0.06 * (1 - 0.5 * P.mil.intel) * (1 + 0.5 * E.mil.intel), 0.02, 0.09);
}
/** The attack multiplier the plan gives this week: full for six weeks after the start, then it fades over eight. */
export function planAttackMult(s: GameState, p: ProvId): number {
  const pl = s.warplan;
  if (!pl || pl.begun === undefined || !pl.blow || !pl.arrows.some((a) => a.path.includes(p))) return 1;
  return 1 + pl.blow * clamp(1 - (s.tick - pl.begun - 6) / 8, 0, 1);
}
/** A prepared attack moves faster for its first eight weeks. */
export function planTempo(s: GameState, p: ProvId): number {
  const pl = s.warplan;
  if (!pl || pl.begun === undefined || !pl.arrows.some((a) => a.path.includes(p))) return 1;
  return rushOf(pl.blow ?? 0, pl.seen, s.tick - pl.begun);
}
/** How big a share of the defenders a region of the player's gets (1: like any other region of the frontier). */
export const lineWeight = (s: GameState, o: CountryId, p: ProvId): number => (o === s.player && s.warplan?.hold[p] !== undefined ? 2.2 : 1);
/** The most a line can dig in: a short line is a strong line. */
export const digMax = (n: number) => 0.3 * Math.min(1, 6 / Math.max(1, n));
export function lineDefence(s: GameState, p: ProvId): number {
  const h = s.warplan?.hold, t0 = h?.[p];
  return t0 === undefined ? 1 : 1 + Math.min(digMax(Object.keys(h!).length), 0.03 * Math.max(0, s.tick - t0));
}
/** The region the player's main attack is on right now (allies lean towards it). */
export function mainTarget(s: GameState, w: War): ProvId {
  const pl = s.warplan;
  if (!pl || pl.begun === undefined) return -1;
  return pl.arrows[0]?.path.find((p) => warFor(s, p) === w) ?? -1;
}

interface Cand { prov: ProvId; supply: number; amphibious: boolean; from: ProvId }
/** Where an attack goes this week: its next region, or the one in its way. */
function step(s: GameState, geo: Geo, a: Arrow, w: War, cands: Cand[]): Cand | null {
  const left = a.path.filter((p) => warFor(s, p) === w);
  for (const p of left) { const c = cands.find((x) => x.prov === p); if (c) return c; }
  if (!left.length) return null;
  // the road is cut (a region on the way was retaken): clear the nearest one that leads there
  const near = cands.filter((x) => !x.amphibious).sort((x, y) => geo.dist(x.prov, left[0]) - geo.dist(y.prov, left[0]) || x.prov - y.prov)[0];
  return near && geo.dist(near.prov, left[0]) < 12 ? near : null;
}

export interface PlanStrike extends Cand { share: number; arrow: number }
/**
 * The player's attacks in this war under the plan. `null`: the plan says nothing about this war (the generals decide);
 * an empty list: nobody attacks (still gathering, only a line was drawn, or the goals are reached).
 */
export function planStrikes(s: GameState, geo: Geo, w: War, cands: Cand[], off: number): PlanStrike[] | null {
  const pl = s.warplan;
  if (!pl) return null;
  const mine = pl.arrows.filter((a) => a.path.some((p) => warFor(s, p) === w));
  if (!mine.length) return pl.arrows.length ? null : [];
  if (pl.begun === undefined) return [];
  return split(s, geo, w, cands, off, mine);
}
function split(s: GameState, geo: Geo, w: War, cands: Cand[], off: number, arrows: Arrow[]): PlanStrike[] {
  const go = arrows.map((a, i) => ({ a, i, c: step(s, geo, a, w, cands) })).filter((x) => x.c) as { a: Arrow; i: number; c: Cand }[];
  const out: PlanStrike[] = [];
  go.forEach((x, k) => {
    const share = off * (go.length === 1 ? 1 : k === 0 ? MAIN_SHARE : (1 - MAIN_SHARE) / (go.length - 1));
    const same = out.find((y) => y.prov === x.c.prov);
    if (same) same.share += share; else out.push({ ...x.c, share, arrow: x.a.id });
  });
  return out;
}

// ------------------------------------------------------------------ what the staff thinks of it
export interface ArrowReport { id: number; goal: ProvId; next: ProvId; left: number; men: number; foe: number; supply: number; ratio: number; weeks: number; war: number; blocked: boolean; /** red lines or fear of the bomb slow it */ held?: boolean }
/** Each attack of a plan (drawn or in force): who goes, against whom, and how it is likely to go. */
export function reportPlan(s: GameState, geo: Geo, pl: Pick<WarPlan, 'arrows' | 'force' | 'seen'> & { blow: number }): ArrowReport[] {
  const P = s.countries[s.player], out: ArrowReport[] = [];
  for (const w of warsOf(s, s.player)) {
    const mine = pl.arrows.filter((a) => a.path.some((p) => warFor(s, p) === w));
    if (!mine.length) continue;
    const off = P.mil.troops * PLAN_FORCE[pl.force].commit * P.mil.readiness / Math.max(1, warsOf(s, s.player).length);
    const st = split(s, geo, w, attackCandidates(s, geo, P, w), off, mine);
    const all = mine.map((a) => step(s, geo, a, w, attackCandidates(s, geo, P, w)));
    mine.forEach((a, i) => {
      const left = a.path.filter((p) => warFor(s, p) === w), c = all[i], base = { id: a.id, goal: a.path[a.path.length - 1], left: left.length, war: w.id };
      const x = c && st.find((y) => y.prov === c.prov);
      if (!c || !x) { out.push({ ...base, next: left[0], men: 0, foe: 0, supply: 0, ratio: 0, weeks: Infinity, blocked: true }); return; }
      const o = sectorOdds(s, geo, w, c.prov, x.share, c.supply, c.amphibious, 1 + pl.blow, st.length, 1 + 0.6 * (rushOf(pl.blow, pl.seen, 0) - 1));
      out.push({ ...base, next: c.prov, men: x.share, foe: o.def, supply: c.supply, ratio: o.ratio, weeks: o.weeks, blocked: false, held: o.held });
    });
  }
  return pl.arrows.map((a) => out.find((r) => r.id === a.id)).filter((r): r is ArrowReport => !!r);
}
/** The odds in one word (an attack stops gaining ground at about 0.67). */
export const oddsWord = (r: number): { word: string; tone: 'good' | 'mid' | 'bad' } =>
  r >= 1.6 ? { word: 'Strong odds', tone: 'good' } : r >= 1 ? { word: 'Good odds', tone: 'good' } : r >= 0.75 ? { word: 'A hard fight', tone: 'mid' } : r >= 0.5 ? { word: 'Poor odds', tone: 'bad' } : { word: 'Hopeless', tone: 'bad' };

// ------------------------------------------------------------------ orders
export interface PlanDraft { arrows: Arrow[]; hold: ProvId[]; force: 0 | 1 | 2; /** weeks until the attack; -1: on the player's word */ wait: number }

export function actSetWarPlan(s: GameState, geo: Geo, d: PlanDraft) {
  if (!warsOf(s, s.player).length) return { ok: false, message: 'You are not at war.' };
  const arrows = d.arrows.filter((a) => a.path.some((p) => warFor(s, p))).slice(0, MAX_ARROWS).map((a) => ({ id: a.id, path: [...a.path] }));
  const hold: Record<number, number> = {};
  for (const p of d.hold) if (s.owner[p] === s.player) hold[p] = s.warplan?.hold[p] ?? s.tick; // a line already dug stays dug
  if (!arrows.length && !Object.keys(hold).length) return actClearWarPlan(s);
  const old = s.warplan;
  // the same main attack keeps its preparation; a new one starts from nothing
  const same = !!old?.arrows[0] && !!arrows[0] && old.arrows[0].path.some((p) => arrows[0].path.includes(p) && warFor(s, p));
  const pl: WarPlan = { arrows, hold, force: d.force, set: same ? old!.set : s.tick, go: d.wait < 0 ? -1 : s.tick + d.wait };
  if (same && old!.begun !== undefined) { pl.begun = old!.begun; pl.blow = old!.blow ?? 0; }
  if (same && old!.seen) pl.seen = true;
  s.countries[s.player].mil.commit = PLAN_FORCE[d.force].commit;
  s.warplan = pl;
  if (arrows.length && pl.begun === undefined && d.wait === 0) begin(s, geo);
  placeArmies(s, geo);
  if (!arrows.length) return { ok: true, message: 'Your army digs in along the line. Nobody attacks.' };
  if (pl.begun !== undefined) return { ok: true, message: '' };
  return { ok: true, message: d.wait < 0 ? 'The army gathers and waits for your word.' : `The army gathers. The attack starts in ${d.wait} weeks.` };
}
export function actClearWarPlan(s: GameState) {
  if (!s.warplan) return { ok: true, message: '' };
  delete s.warplan;
  for (const a of s.armies ?? []) { a.target = -1; if (a.order === 'hold') a.order = 'advance'; }
  return { ok: true, message: 'Your generals choose the attacks again.' };
}
export function actAttackNow(s: GameState, geo: Geo) {
  if (!preparing(s)) return { ok: false, message: 'There is no attack waiting.' };
  begin(s, geo); placeArmies(s, geo);
  return { ok: true, message: '' };
}

function begin(s: GameState, geo: Geo) {
  const pl = s.warplan!, weeks = s.tick - pl.set;
  pl.begun = s.tick; pl.go = s.tick;
  pl.blow = Math.round(blowFor(weeks) * (pl.seen ? 0.5 : 1) * 1000) / 1000;
  const r = reportPlan(s, geo, { ...pl, blow: pl.blow });
  const m = r[0];
  if (!m) return;
  const foe = s.owner[m.next];
  const n = r.filter((x) => !x.blocked).length;
  const others = n > 1 ? ` ${['', '', 'A second attack goes', 'Two more attacks go', 'Three more attacks go'][n]} in with it.` : '';
  const how = weeks < 1 ? '' : pl.seen ? ' They were waiting for it.' : ' They did not see it coming.';
  logEvent(s, `Your attack begins: ${men(m.men)} soldiers move on ${nameOf(geo, m.next)}.${others}${how}`, 'war', [s.player, foe], true, { big: true, prov: m.next });
}

// ------------------------------------------------------------------ every week
export function stepWarPlan(s: GameState, geo: Geo) {
  const pl = s.warplan;
  if (!pl) return;
  if (!s.countries[s.player].alive || !warsOf(s, s.player).length) { delete s.warplan; return; }
  // land you no longer hold is no longer part of your line
  for (const k of Object.keys(pl.hold)) if (s.owner[Number(k)] !== s.player) delete pl.hold[Number(k)];
  if (pl.begun === undefined && pl.arrows.length) {
    const p = roadLeft(s, pl.arrows[0])[0];
    if (p !== undefined && !pl.seen && nextRand(s) < noticeChance(s, s.owner[p])) {
      pl.seen = true;
      logEvent(s, `They have seen your army gathering near ${nameOf(geo, p)}, and their reserves are moving there. You can attack now, or make your main attack somewhere else.`, 'danger', [s.player, s.owner[p]], true, { prov: p });
    }
    if (p !== undefined && pl.seen) { const w = warFor(s, p)!; (w.gar ??= {})[`${s.owner[p]}:${p}`] = 0.85; }
    if (pl.go >= 0 && s.tick >= pl.go) begin(s, geo);
  }
  // goals reached; and peace with one enemy ends the attacks on it
  if (pl.arrows.length) {
    const had = pl.arrows.length;
    const main = pl.arrows[0];
    pl.arrows = pl.arrows.filter((a) => roadLeft(s, a).length > 0);
    if (!pl.arrows.length && pl.begun !== undefined) {
      pl.done = true;
      logEvent(s, 'Your plan is complete. The army holds what it has and waits for your next one.', 'war', [s.player], true, { prov: main.path[main.path.length - 1] });
    } else if (pl.arrows.length < had && pl.arrows[0] !== main) logEvent(s, `Your main attack has done its work. The weight of the army shifts to the road to ${nameOf(geo, pl.arrows[0].path[pl.arrows[0].path.length - 1])}.`, 'war', [s.player], true);
  }
  // an attack that only costs lives: say so once per region
  if (pl.begun !== undefined) for (const a of pl.arrows) {
    const p = roadLeft(s, a)[0], f = p === undefined ? undefined : warFor(s, p)?.fronts.find((x) => x.prov === p && x.by === s.player);
    if (f && (f.stall ?? 0) >= 6 && (f.r ?? 1) < 0.67 && a.stuck !== p) {
      a.stuck = p;
      logEvent(s, `Your attack on ${nameOf(geo, p!)} is getting nowhere: ${men(f.la ?? 0)} of your soldiers killed or wounded there. Send more, or attack somewhere else.`, 'danger', [s.player, s.owner[p!]], true, { prov: p! });
    }
  }
  placeArmies(s, geo);
}

/** The army groups stand where the plan needs them: most behind the main attack, one on the line if there is one. */
function placeArmies(s: GameState, geo: Geo) {
  const pl = s.warplan, arm = s.armies;
  if (!pl || !arm?.length) return;
  const nb = neighbours(geo), list = [...arm].sort((a, b) => b.weight - a.weight || a.id - b.id);
  const line = Object.keys(pl.hold).map(Number), arrows = pl.arrows.filter((a) => roadLeft(s, a).length);
  const cap = s.countries[s.player].capital;
  const stand = (a: (typeof arm)[number], at: ProvId) => { a.order = 'hold'; a.target = -1; a.at = at; };
  const guards = !arrows.length ? list.splice(0) : line.length && list.length > 1 ? [list.pop()!] : [];
  guards.forEach((a, i) => stand(a, line.length ? line[Math.floor(((i + 0.5) / guards.length) * line.length)] : s.owner[a.at] === s.player ? a.at : cap));
  list.forEach((a, i) => {
    const k = i < arrows.length ? i : 0, next = roadLeft(s, arrows[k])[0]; // one for each attack, the rest behind the main one
    const own = nb[next].filter((q) => s.owner[q] === s.player), by = own.length ? own : nb[next].filter((q) => friendly(s, q));
    const at = [...by].sort((x, y) => geo.dist(x, next) - geo.dist(y, next) || x - y)[0] ?? cap;
    if (pl.begun === undefined) stand(a, at); else { a.order = 'advance'; a.target = next; a.at = at; }
  });
}
