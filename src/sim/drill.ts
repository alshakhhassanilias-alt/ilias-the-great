/**
 * The practice war: a staff exercise that never happened, for the lesson on war (ui/learn). Argentina against a Paraguay that is
 * tired of the war before it begins: alone against each other, nobody joins, a region falls after about nine weeks and the enemy
 * is ready to talk soon after. No decisions arrive, so that there is one thing to look at. Tested in "round 79".
 */
import type { Geo } from './geo';
import { DEFAULT_SETTINGS, type GameState, type Settings } from './types';
import { NAME_TO_ID, warBetween } from './relations';
import { declareWar } from './war';

export const DRILL = { you: 'Argentina', them: 'Paraguay' };
export const drillPlayer = () => NAME_TO_ID[DRILL.you];
export const drillFoe = () => NAME_TO_ID[DRILL.them];
export const drillSettings = (): Settings => ({
  ...DEFAULT_SETTINGS, drill: true, seed: 11, startYear: 2024, difficulty: 'easy', aggression: 0.3, defensiveAlliances: false, randomEvents: false,
  storylines: false, victory: 'none', liveWars: false, yearPlan: false, scenario: undefined,
});
/** The war is on, and the enemy has had enough of it already. */
export function startDrill(s: GameState, geo: Geo) {
  const a = drillPlayer(), d = drillFoe(), D = s.countries[d];
  declareWar(s, geo, a, d);
  // a war this small has no war council of its own, and the general's order is the first thing to learn
  const w = warBetween(s, a, d), x = w && s.warx?.[w.id];
  if (x) { x.tier = 2; x.tier0 = 2; x.label = 'Limited war'; x.council = true; }
  D.mil.exhaustion = 0.35; D.mil.warSupport = 0.4;
  s.inbox = [];
}
/** Weekly, at the very end: whatever has nothing to do with the war is put away. An offer of peace stays. */
export function quietDrill(s: GameState) {
  s.inbox = [];
  s.offers = s.offers.filter((o) => o.kind === 'peace');
}
