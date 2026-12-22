/** "What changed": the few things out of a stretch of weeks that a head of government would be told about. */
import { isMajor } from './drama';
import { isCapture } from './log';
import { alliesOf } from './relations';
import type { GameState, LogEntry } from './types';

export interface Mark { tick: number; gdp: number; stability: number; cash: number; debt: number; allies: number; regions: number; troops: number; reputation: number }
export function markOf(s: GameState): Mark {
  const c = s.countries[s.player], e = c.eco;
  return { tick: s.tick, gdp: e.realGdp, stability: e.stability, cash: e.cash, debt: e.debt / e.gdp, allies: alliesOf(s, c.id).length, regions: c.provinces.length, troops: c.mil.troops, reputation: c.reputation };
}
function weight(s: GameState, e: LogEntry): number {
  const mine = e.countries.includes(s.player), big = e.countries.some((x) => isMajor(s, x)), t = e.text;
  let v = 0;
  if (/objected|applauded|declares .+'s year:|sets a long-term aim|completes "/.test(t)) return 0; // background noise in a report
  if (/declared war on/.test(t)) v = 9; else if (/WORLD CRISIS/.test(t)) v = 9;
  else if (/LEAVES|walks out|IS DISSOLVED|A NEW BLOC|cancelled its defensive alliance/.test(t)) v = 7;
  else if (/CAPITAL FALLS|wiped off the map|A NEW NATION|UNION/.test(t)) v = 7;
  else if (e.kind === 'peace') v = 6;
  else if (/call up reserves/.test(t)) v = 5.5;
  else if (/gives way|backs down|promises to defend|embargo/.test(t)) v = 4.5;
  else if (/demands an apology|Shots at the border|arms programme|join/.test(t)) v = 3;
  else if (isCapture(e) || e.tag === 'freed') v = mine ? 4 : /IS BACK/.test(t) ? 6 : 0;
  else if (e.big) v = 3; else if (e.important) v = 1.5;
  if (!v) return mine && e.important ? 3 : 0;
  return v * (mine ? 1.8 : big ? 1 : 0.55);
}
/** The top `n` stories, in the order they happened; one per pair of countries and kind of news. */
export function headlines(s: GameState, log: LogEntry[], n = 7): LogEntry[] {
  const seen = new Set<string>(), out: { e: LogEntry; w: number }[] = [];
  for (const x of log.map((e) => ({ e, w: weight(s, e) })).filter((y) => y.w > 1.2).sort((a, b) => b.w - a.w || b.e.seq - a.e.seq)) {
    const key = /arms programme/.test(x.e.text) ? 'arms' : [...x.e.countries.slice(0, 2)].sort().join('-');
    if (seen.has(key)) continue;
    seen.add(key); out.push(x);
    if (out.length >= n) break;
  }
  return out.map((x) => x.e).sort((a, b) => a.seq - b.seq);
}
