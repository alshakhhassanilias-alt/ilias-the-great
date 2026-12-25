/**
 * Which of the desktop's great moments is on the screen (the components are in Career.tsx, NegoPaper.tsx, BillDesk.tsx, SummitDesk.tsx and Scenario.tsx): the map asks,
 * to bring the country in question beside the words and to write no names behind them.
 */
import { store } from '../state/store';
import type { GameState } from '../sim/types';

export const careerOver = (s: GameState | null) => !!s?.legacy && s.legacy.status === 'ended' && s.settings.mode === 'legacy' && !store.bookSeen && !store.splash && (s.stats.reviewTerm ?? 0) <= store.termSeen;
export const heirOpen = (s: GameState | null) => !!s?.dynasty?.pending && store.bookSeen && s.settings.mode === 'legacy';
export const scenOver = (s: GameState | null) => !!s?.scen?.done && (store.scenResultOpen || store.scenSeen) && !store.preview && store.scenClosed !== s.scen.done.tick;
export const agendaOpen = (s: GameState | null) => !!s?.legacy && s.settings.mode === 'legacy' && s.legacy.status === 'office' && s.legacy.hand.length > 0 && !store.splash && !store.preview && !store.election && (s.stats.reviewTerm ?? 0) <= store.termSeen;

/** A paper steps aside when the player looks at another tab or country, and comes back when asked. */
export function asideKeeper() {
  const look = { id: '', at: '' }, here = () => `${store.selected}|${store.tab}`;
  return {
    /** true while the player looks elsewhere */
    aside(id: string) { if (look.id !== id) { look.id = id; look.at = here(); } return look.at !== here(); },
    gone() { look.id = ''; },
    back() { look.at = here(); store.notify(); },
  };
}
export const talks = asideKeeper(), oath = asideKeeper();
/** the talks on the table: 'no', put aside, or open */
export function talksNow(s: GameState | null): 'no' | 'aside' | 'open' { const n = store.nego; if (!s || !n || store.preview) { talks.gone(); return 'no'; } return talks.aside(`${n.them}`) ? 'aside' : 'open'; }
export function oathNow(s: GameState | null): 'no' | 'aside' | 'open' { if (!agendaOpen(s)) { oath.gone(); return 'no'; } return oath.aside(`${s!.legacy!.term}`) ? 'aside' : 'open'; }

export function sceneAt(s: GameState | null): { key: string; who: number } | null {
  if (!s || store.preview) return null;
  if (store.election) return { key: `vote${store.election.seq}`, who: s.player };
  if (careerOver(s) || heirOpen(s)) return { key: `end${s.dynasty?.gen ?? 0}`, who: s.player };
  if (scenOver(s)) return { key: `scen${s.scen!.done!.tick}`, who: s.player };
  if (store.drawer.open === 'bill' && s.countries[s.player].politics?.bill) return { key: `bill${s.countries[s.player].politics!.bill!.started}`, who: s.player };
  if (store.drawer.open === 'summit') { const who = store.summitWith ?? s.summit?.them ?? -1; if (s.countries[who]) return { key: `summit${who}`, who }; }
  if (oathNow(s) === 'open') return { key: `oath${s.legacy!.term}`, who: s.player };
  if (talksNow(s) === 'open') return { key: `talks${store.nego!.them}`, who: store.nego!.them };
  return null;
}
