/**
 * Allies fight as one side.
 *  - They send troops to hold each other's ground (`w.help`: who has how many soldiers standing in whose country). The
 *    troops take weeks to arrive, longer from far away, and they come out of what the sender keeps back for defence.
 *  - Several armies attacking one town share one advance (war.ts), and pick targets so that they do not all pile onto
 *    the same one (`Spread`).
 *  - A town freed by an ally goes back to its owner. A country that is overrun while its friends fight on keeps a
 *    government in exile, and comes back when its land is freed (`rightfulOwner`, war.ts `capture`).
 */
import { contentWith } from './plots';
import { hasItsAim } from './reckon';
import type { Geo } from './geo';
import { clamp } from './util';
import { navalPower, strength } from './military';
import { supplyNet, landSupply } from './supply';
import { hasAlliance, warSideOf, warsOf } from './relations';
import type { Country, CountryId, GameState, ProvId, War } from './types';

export const sideOf = (w: War, c: CountryId): CountryId[] => (warSideOf(w, c) === 0 ? w.attackers : w.defenders);
export const foesOf = (w: War, c: CountryId): CountryId[] => (warSideOf(w, c) === 0 ? w.defenders : w.attackers);
const power = (s: GameState, ids: CountryId[]) => ids.reduce((t, k) => t + (s.countries[k]?.alive ? strength(s.countries[k]) : 0), 0);

/** Its friends in this war are strong enough to carry it, however badly its own army is doing. */
export function carried(s: GameState, w: War, x: CountryId): boolean {
  return power(s, sideOf(w, x).filter((k) => k !== x)) > 0.6 * power(s, foesOf(w, x));
}

// ------------------------------------------------------------------ troops for each other's defence
/** How much of its army the player lends to allies under attack: 0 none, 1 some, 2 as many as possible. */
export const HELP_LEVELS = [
  { label: 'Stay home', desc: 'Your soldiers only guard your own land.', k: 0 },
  { label: 'Send some', desc: 'A quarter of your reserves goes to allies under attack.', k: 0.25 },
  { label: 'Send all we can', desc: 'Over half of your reserves goes. Your own losses rise.', k: 0.55 },
] as const;
export const helpLevel = (s: GameState, w: War) => s.stats[`helpLvl:${w.id}`] ?? 1;
export function setHelpLevel(s: GameState, war: number, lvl: number) { s.stats[`helpLvl:${war}`] = clamp(Math.round(lvl), 0, 2); }

const FAR = 80; // map units (Berlin to Warsaw is 19): beyond this, and over the sea, troops take months
/** Can `f` get an army to `o`, and how fast (share of what is still missing that arrives each week)? */
function route(s: GameState, geo: Geo, w: War, f: Country, o: Country): { k: number; speed: number } {
  const d = geo.dist(f.capital, o.capital);
  const byLand = landSupply(s, geo, supplyNet(s, geo, f.id), o.capital).cost < Infinity;
  if (byLand) return { k: 1, speed: d < 30 ? 0.35 : d < FAR ? 0.22 : 0.12 };
  // over the sea: only as far as the enemy's navy lets them through
  const foe = Math.max(1, ...foesOf(w, f.id).map((e) => (s.countries[e]?.alive ? navalPower(s.countries[e].mil) : 0)));
  const ours = sideOf(w, f.id).reduce((t, x) => t + (s.countries[x]?.alive ? navalPower(s.countries[x].mil) : 0), 0);
  return { k: 0.7 * clamp(ours / foe, 0.05, 1), speed: d < FAR ? 0.15 : 0.08 };
}

/** Move the troops allies lend each other, for one war, one week. `attacked`: the attackers' soldiers per defending country. */
export function stepHelp(s: GameState, geo: Geo, w: War, attacked: Map<CountryId, number>) {
  const help = (w.help ??= {});
  const want = new Map<string, number>();
  if (w.attackers.length > 1 || w.defenders.length > 1) for (const side of [w.attackers, w.defenders]) {
    const need = side.filter((o) => (attacked.get(o) ?? 0) > 0 && s.countries[o].alive);
    if (!need.length) continue;
    for (const f of side) {
      const F = s.countries[f];
      if (!F.alive || F.mil.troops < 500) continue;
      const to = need.filter((o) => o !== f);
      if (!to.length) continue;
      const own = (attacked.get(f) ?? 0) > 0;
      const k = f === s.player ? HELP_LEVELS[helpLevel(s, w)].k : 0.4 * (1 - 0.4 * F.ai.caution);
      const pool = (F.mil.troops * (1 - 0.6 * F.mil.commit) * F.mil.readiness / Math.max(1, warsOf(s, f).length)) * k * (own ? 0.3 : 1);
      const sum = to.reduce((t, o) => t + attacked.get(o)!, 0);
      for (const o of to) want.set(`${f}:${o}`, pool * (attacked.get(o)! / sum) * route(s, geo, w, F, s.countries[o]).k);
    }
    // enough is enough: nobody sends half a continent to stop a few battalions
    for (const o of need) {
      const ks = side.filter((f) => want.has(`${f}:${o}`)).map((f) => `${f}:${o}`);
      const tot = ks.reduce((t, k) => t + want.get(k)!, 0), cap = 0.9 * attacked.get(o)!;
      if (tot > cap) for (const k of ks) want.set(k, want.get(k)! * (cap / tot));
    }
  }
  for (const k of new Set([...Object.keys(help), ...want.keys()])) {
    const [f, o] = k.split(':').map(Number), F = s.countries[f], O = s.countries[o];
    if (!F?.alive || !O?.alive || warSideOf(w, f) < 0 || warSideOf(w, f) !== warSideOf(w, o)) { delete help[k]; continue; }
    const now = help[k] ?? 0, goal = want.get(k) ?? 0;
    const v = Math.round(goal > now ? now + (goal - now) * route(s, geo, w, F, O).speed : now + (goal - now) * 0.25);
    if (v < 50) delete help[k]; else help[k] = v;
  }
}

/** The allied soldiers standing in `o`'s country, biggest contingent first. */
export function helpersOf(w: War, o: CountryId): { f: CountryId; n: number }[] {
  const out: { f: CountryId; n: number }[] = [];
  for (const k in w.help ?? {}) { const [f, x] = k.split(':').map(Number); if (x === o) out.push({ f, n: w.help![k] }); }
  return out.sort((a, b) => b.n - a.n || a.f - b.f);
}

// ------------------------------------------------------------------ who attacks where
/** Friendly soldiers already sent against each region this week, so that the next ally helps where help is needed. */
export class Spread {
  private load = new Map<ProvId, number>();
  constructor(private s: GameState, private w: War) {}
  add(p: ProvId, n: number) { this.load.set(p, (this.load.get(p) ?? 0) + n); }
  /** How much more (or less) attractive a target is, given who is already going there. */
  factor(p: ProvId): number {
    const l = this.load.get(p) ?? 0;
    if (l <= 0) return 1;
    const E = this.s.countries[this.s.owner[p]];
    const f = this.w.fronts.find((x) => x.prov === p && x.def);
    const def = Math.max(1000, f?.def ?? 0.2 * E.mil.troops * E.mil.readiness);
    return l > 1.6 * def ? 0.3 : 1.5;
  }
}

/**
 * Allies who came to defend a friend throw the attacker back and take a strip of its border, but they do not march on
 * the heartland of a nuclear power, and they do not swallow a country that merely helped the attacker (a fifth of it is
 * enough to make it sue for peace). The player may go on; the AI allies then stay behind.
 */
export function holdsBack(s: GameState, w: War, p: ProvId): boolean {
  if (contentWith(s, w, p) || hasItsAim(s, w, p)) return true;
  const e = s.owner[p], E = s.countries[e];
  if (!w.attackers.includes(e) || w.defenders.length < 2 || s.core[p] !== e || (!E.mil.nuclear && e === w.attackers[0])) return false;
  const start = w.startProvs[e] ?? E.provinces.length;
  return p === E.capital || start - E.provinces.length >= Math.max(2, Math.round((E.mil.nuclear ? 0.04 : 0.2) * start));
}

/** One entry per battle: allied armies attacking the same town are one offensive. The lead is the player, or else the biggest army. */
export function battles(s: GameState, w: War): { lead: War['fronts'][number]; atk: number; allies: CountryId[] }[] {
  const by = new Map<ProvId, War['fronts']>();
  for (const f of w.fronts) { const l = by.get(f.prov); if (l) l.push(f); else by.set(f.prov, [f]); }
  return [...by.values()].map((l) => {
    const lead = l.find((f) => f.by === s.player) ?? l.reduce((a, b) => ((b.atk ?? 0) > (a.atk ?? 0) ? b : a));
    return { lead, atk: l.reduce((t, f) => t + (f.atk ?? 0), 0), allies: l.filter((f) => f !== lead).sort((a, b) => (b.atk ?? 0) - (a.atk ?? 0)).map((f) => f.by) };
  });
}

// ------------------------------------------------------------------ whose land is it
/** The country a captured region belongs to, when that is a friend of the army that took it (alive, or in exile). */
export function rightfulOwner(s: GameState, w: War, winner: CountryId, p: ProvId): { to: CountryId; exile: boolean } | null {
  const k = s.core[p];
  if (k < 0 || k === winner || !s.countries[k]) return null;
  const side = warSideOf(w, winner);
  // (a friend that has already left the war gets its town back too, as long as it is still a friend)
  if (s.countries[k].alive) return side >= 0 && (warSideOf(w, k) === side || (warSideOf(w, k) < 0 && w.startProvs[k] !== undefined && hasAlliance(s, k, winner))) ? { to: k, exile: false } : null;
  return s.stats[`exile:${k}`] === w.id * 2 + side ? { to: k, exile: true } : null;
}

