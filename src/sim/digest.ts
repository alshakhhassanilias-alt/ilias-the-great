/** "What changed": where the country stood before and after a stretch of weeks (the stories come from newsroom.ts). */
import { alliesOf } from './relations';
import type { GameState } from './types';

export interface Mark { tick: number; gdp: number; stability: number; cash: number; debt: number; allies: number; regions: number; troops: number; reputation: number }
export function markOf(s: GameState): Mark {
  const c = s.countries[s.player], e = c.eco;
  return { tick: s.tick, gdp: e.realGdp, stability: e.stability, cash: e.cash, debt: e.debt / e.gdp, allies: alliesOf(s, c.id).length, regions: c.provinces.length, troops: c.mil.troops, reputation: c.reputation };
}
