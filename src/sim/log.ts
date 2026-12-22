import type { CountryId, GameState, LogKind, LogTag } from './types';
import { shortName } from './util';

const LOG_MAX = 400;
export interface LogExtra { big?: boolean; prov?: number; tag?: LogTag; story?: string; news?: string }
export function logEvent(s: GameState, text: string, kind: LogKind, countries: CountryId[], important = false, extra?: LogExtra) {
  s.log.push({ seq: s.logSeq++, tick: s.tick, text, kind, countries, important: important || !!extra?.big, ...(extra?.big ? { big: true } : {}), ...(extra?.prov !== undefined ? { prov: extra.prov } : {}), ...(extra?.tag ? { tag: extra.tag } : {}), ...(extra?.story ? { story: extra.story } : {}), ...(extra?.news ? { news: extra.news } : {}) });
  // small lines about other countries go first, so that what matters stays on record for years
  while (s.log.length > LOG_MAX) { const i = s.log.findIndex((e, k) => k < LOG_MAX - 120 && !e.important && !e.countries.includes(s.player)); s.log.splice(i < 0 ? 0 : i, 1); }
}

/** A town taken from the enemy (old saves have only the words to go by). */
export const isCapture = (e: { text: string; tag?: LogTag }) => e.tag === 'capture' || /captured it from/.test(e.text);

const THE = /^(United States|United Kingdom|Netherlands|Philippines|Bahamas|Maldives|Gambia|Solomon Is\.|Marshall Is\.)$/;
/** A country's name inside a sentence: "the United States", "Poland". */
const SPOKEN: Record<string, string> = {
  'W. Sahara': 'Western Sahara', 'S. Sudan': 'South Sudan', 'N. Cyprus': 'Northern Cyprus', 'Eq. Guinea': 'Equatorial Guinea', 'N. Macedonia': 'North Macedonia', 'Bosnia & Herz.': 'Bosnia',
  'DR Congo': 'the DR Congo', 'C. African Rep.': 'the Central African Republic', 'Dominican Rep.': 'the Dominican Republic', UAE: 'the Emirates', 'Papua N. Guinea': 'Papua New Guinea',
};
export const inText = (s: GameState, c: CountryId) => { const n = shortName(s.countries[c].name); return SPOKEN[n] ?? (THE.test(n) ? `the ${n}` : n); };
/** "Germany", "Germany and Italy", "Germany, Italy and 4 others". */
export function namesOf(s: GameState, ids: CountryId[], max = 3): string {
  const n = ids.map((x) => inText(s, x));
  if (n.length <= 1) return n[0] ?? 'nobody';
  if (n.length <= max) return `${n.slice(0, -1).join(', ')} and ${n[n.length - 1]}`;
  return `${n.slice(0, max - 1).join(', ')} and ${n.length - max + 1} others`;
}
export const upperFirst = (t: string) => t.charAt(0).toUpperCase() + t.slice(1);

/**
 * News that several countries make together in the same week is one story, not one each: "Germany, Italy and 9 others
 * send weapons to Poland". `grp` names the story, `who` joins it, `make` writes the sentence for everyone in it so far.
 */
export function logJoint(s: GameState, grp: string, who: CountryId, make: (ids: CountryId[]) => string, kind: LogKind, about: CountryId[], important = false, extra?: LogExtra) {
  for (let i = s.log.length - 1; i >= 0 && s.log[i].tick === s.tick; i--) {
    const e = s.log[i];
    if (e.grp !== grp) continue;
    if (!e.who!.includes(who)) e.who!.push(who);
    e.text = make(e.who!);
    // (the player first, so that the screen reacts to it as the player's own news)
    e.countries = [...new Set([...(e.who!.includes(s.player) ? [s.player] : []), ...e.who!, ...about])];
    if (important || extra?.big) e.important = true;
    if (extra?.big) e.big = true;
    return;
  }
  logEvent(s, make([who]), kind, [who, ...about], important, extra);
  Object.assign(s.log[s.log.length - 1], { grp, who: [who] });
}
