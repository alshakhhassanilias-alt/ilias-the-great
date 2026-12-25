/**
 * What the general draws on the map on the first day of a war (desktop, map/planlayer.ts): where the enemy is most likely
 * to come, and where your own army could go. It reads the same list the generals of both sides choose from, and changes nothing.
 */
import type { CountryId, GameState, ProvId, War } from './types';
import type { Geo } from './geo';
import { attackCandidates } from './war';
import { warSideOf } from './relations';

export interface Blow { by: CountryId; prov: ProvId; from: ProvId; sea: boolean }
export interface Sketch { theirs: Blow[]; ours: Blow[]; /** your regions along the front */ hold: ProvId[] }

let memo: { key: string; geo: Geo; v: Sketch } | null = null;
export function sketchOf(s: GameState, geo: Geo, w: War): Sketch {
  const key = `${s.settings.seed}|${s.tick}|${w.id}|${w.attackers.join()}/${w.defenders.join()}|${s.countries[s.player].provinces.length}`;
  if (memo?.key === key && memo.geo === geo) return memo.v;
  const me = s.player, side = warSideOf(w, me), foes = (side === 0 ? w.defenders : w.attackers).filter((x) => s.countries[x].alive);
  const pick = (by: CountryId[], onto: (p: ProvId) => boolean, n: number): Blow[] => {
    const all = by.flatMap((c) => attackCandidates(s, geo, s.countries[c], w).filter((x) => onto(x.prov)).map((x) => {
      const land = geo.adj[x.prov].filter((q) => s.owner[q] === c), near = (list: ProvId[]) => list.reduce((a, b) => (geo.dist(b, x.prov) < geo.dist(a, x.prov) ? b : a), list[0]);
      return { by: c, prov: x.prov, sea: x.amphibious, score: x.score * Math.sqrt(s.countries[c].mil.troops + 1), from: x.amphibious ? near(s.countries[c].provinces.filter((q) => geo.provinces[q].coast > 0.15)) : land.length ? near(land) : -1 };
    })).filter((x) => x.from !== undefined && x.from >= 0).sort((a, b) => b.score - a.score || a.prov - b.prov);
    const out: Blow[] = [];
    // three arrows at one town say no more than one
    for (const x of all) if (out.length < n && !out.some((o) => o.prov === x.prov || geo.adj[o.prov].includes(x.prov))) out.push({ by: x.by, prov: x.prov, from: x.from, sea: x.sea });
    return out;
  };
  const hold = s.countries[me].provinces.filter((p) => geo.adj[p].some((q) => foes.includes(s.owner[q])));
  const v = { theirs: pick(foes, (p) => s.owner[p] === me, 3), ours: pick([me], () => true, 2), hold };
  memo = { key, geo, v };
  return v;
}
