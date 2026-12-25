/**
 * The director: something worth deciding, every few weeks, never the same game twice. It opens each game with a hook
 * that fits the country (in the first weeks, not after half a year), then starts a new situation (events13.ts) every
 * five to eleven weeks: sooner after a quiet spell, later while the desk is full. Situations are drawn by weight from
 * those that fit the country now, never one already told in this game until every other has been, so the order differs
 * with every seed. When every fitting situation has been told, they come back (about three years later, sooner if
 * nothing else fits), never in the same order, and as a different story: every theme has two tellings (sitkit.ts), which
 * take turns; the second time you are reminded of what you did the first time.
 */
import type { GameState } from './types';
import type { Geo } from './geo';
import { hash01, nextRand } from './rng';
import { freshTopic } from './cards';
import { SITUATIONS } from './events13';
import { OPP_SITUATIONS } from './events14';

export interface Director { next: number; opened: boolean; told: string[]; last?: string; /** when each situation was last opened (a situation comes back only years later) */ when?: Record<string, number>; /** how many times each has been told, and the last answer you gave to it (sitkit.ts `remember`) */ times?: Record<string, number>; did?: Record<string, number> }

/** how long before a situation can be told again: about three years, less if nothing else fits */
const AGAIN = [156, 104, 52];
/** ... and before you read a story for the second time: six years, and only when no fresh one fits */
const OLD = 312;

function start(s: GameState, geo: Geo, opener: boolean, out: boolean): boolean {
  const c = s.countries[s.player];
  const D = s.dir!;
  const when = (D.when ??= {});
  for (const id of D.told) if (when[id] === undefined) when[id] = 0; // (saves from before: told once, at some point)
  const busy = new Set(s.inbox.map((x) => x.id.split('_')[1]).concat(s.scheduled.filter((x) => x.id.startsWith('sit_')).map((x) => x.id.split('_')[1])));
  const list = out ? OPP_SITUATIONS : SITUATIONS;
  // the place it happens: one of the country's own regions (not always the capital)
  const place = c.provinces.length > 1 ? c.provinces.filter((p) => p !== c.capital)[Math.floor(nextRand(s) * (c.provinces.length - 1))] ?? c.capital : c.capital;
  // the data each fitting situation needs, drawn now (a neighbour, a minister, a rich friend); never-told ones first,
  // then ones told long enough ago, so the director never runs dry however long the game
  let fit: { id: string; w: number; d: Record<string, number> }[] = [];
  const times = (D.times ??= {}), told = (id: string) => times[id] ?? (when[id] === undefined ? 0 : 1);
  // a story you have not read yet always comes before one you have: a theme told twice waits until nothing fresh fits,
  // and then the one you read longest ago comes first
  for (const [gap, old] of [...AGAIN.map((g) => [g, false] as const), [OLD, true] as const]) {
    fit = [];
    for (const x of list) {
      if ((opener && !x.opener) || busy.has(x.id) || !freshTopic(s, `sit_${x.id}`)) continue;
      const last = when[x.id];
      if (last !== undefined && s.tick - last < gap) continue;
      if (!old && told(x.id) >= x.opens.length) continue;
      const d = x.pick(s, c, geo);
      if (d) fit.push({ id: x.id, w: old ? (s.tick - last!) ** 4 : x.weight * (last === undefined ? 3 : 1), d: { p: place, k: Math.floor(nextRand(s) * 97), ...d } });
    }
    if (fit.length || opener) break;
  }
  if (!fit.length) return false;
  let r = nextRand(s) * fit.reduce((t, x) => t + x.w, 0);
  let pick = fit[0];
  for (const x of fit) { r -= x.w; if (r <= 0) { pick = x; break; } }
  if (!D.told.includes(pick.id)) D.told.push(pick.id);
  // which of its two stories: they take turns, and which one is first differs from game to game
  const last = when[pick.id], n = told(pick.id);
  const opens = list.find((x) => x.id === pick.id)!.opens;
  const stage = opens[(n + (hash01('telling', pick.id, s.settings.seed) < 0.5 ? 0 : 1)) % opens.length];
  const was = D.did?.[pick.id];
  if (last !== undefined && was !== undefined) { pick.d.was = was; pick.d.ago = Math.max(1, Math.round((s.tick - last) / 52)); }
  times[pick.id] = n + 1;
  when[pick.id] = s.tick;
  D.last = pick.id;
  s.scheduled.push({ tick: s.tick, id: `sit_${pick.id}_${stage}`, data: pick.d });
  return true;
}

/**
 * Weekly, before the ordinary events: the opening hook, then the next situation when its time comes. Out of power
 * (opposition or exile) the situations are your own fight to come back, a little less often.
 */
export function stepDirector(s: GameState, geo: Geo) {
  const c = s.countries[s.player];
  if (!c?.alive || s.victory || s.settings.randomEvents === false) return;
  const legacy = !!s.legacy && s.settings.mode === 'legacy';
  if (legacy && s.legacy!.status === 'ended') return;
  const out = legacy && s.legacy!.status === 'opposition';
  s.dir ??= { next: 2 + Math.floor(nextRand(s) * 4), opened: false, told: [], when: {} };
  const D = s.dir;
  if (s.tick < D.next) return;
  // a full desk waits; a quiet one does not
  if (s.inbox.length >= 3) { D.next = s.tick + 2; return; }
  const ok = start(s, geo, !D.opened && !out, out);
  if (!D.opened && !out) D.opened = ok || s.tick > 12;
  const quiet = s.tick - (s.lastEventTick ?? 0) > 8;
  D.next = s.tick + (out ? 6 : quiet ? 4 : 5) + Math.floor(nextRand(s) * 7);
}
