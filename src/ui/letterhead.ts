/** Who a paper on your desk comes from (desktop): the office at its top, the person who signed it, and whom it is about. */
import type { GameState, InboxItem, MinRole } from '../sim/types';
import { eventById } from '../sim/events';
import { ROLE_META, ROLES, presenterOf, roleTitle } from '../sim/cabinet';
import { placeName } from '../sim/places';
import { inText, upperFirst } from '../sim/log';
import { termProvinces, type PeaceTerms } from '../sim/war';
import type { Geo } from '../sim/geo';

const MINISTRY: Record<MinRole, string> = { finance: 'Ministry of Finance', foreign: 'Ministry of Foreign Affairs', defence: 'Ministry of Defence', interior: 'Ministry of the Interior' };
/** "Taxi driver" → "taxi driver", but "Kraków People's Front" stays as it is */
const small = (t: string) => (/^[A-Z][a-z]+( [a-z]|$|,)/.test(t) ? t[0].toLowerCase() + t.slice(1) : t);

export interface Letterhead { office: string; city: string; /** who signed it: nobody, when it comes from your own staff */ by?: { name: string; role: string }; /** whom it is about */ about?: string }

export function letterhead(s: GameState, it: InboxItem): Letterhead {
  const c = s.countries[s.player], def = eventById(it.id), sp = def.speaker?.(s, c, it.data) ?? null, who = presenterOf(s, it.id, it.data), city = placeName(c.capital);
  // a letter from another government
  if (sp && sp.cid !== s.player && s.countries[sp.cid]) return { office: `Government of ${inText(s, sp.cid)}`, city: placeName(s.countries[sp.cid].capital), by: sp };
  // out of power there is no ministry: your own people bring it
  if (!who) return { office: s.legacy?.status === 'opposition' ? 'Your campaign office' : 'Your private office', city, about: sp ? `${sp.name}, ${small(sp.role)}` : undefined };
  // a paper about one of your ministers does not come from that minister
  if (it.id === 'min_scandal' || it.id === 'min_revolt') return { office: 'Your private office', city, about: `${who.name}, ${ROLE_META[who.role].title.toLowerCase()}` };
  const mine = sp && !sp.about ? ROLES.find((r) => roleTitle(r) === sp.role) : undefined;
  if (sp && mine) return { office: MINISTRY[mine], city, by: sp };
  if (sp && !sp.about && /central bank/i.test(sp.role)) return { office: 'Central Bank', city, by: sp };
  if (sp && !sp.about && sp.kind === 'general') return { office: 'General Staff', city, by: sp };
  return { office: MINISTRY[who.role], city, by: { name: who.name, role: roleTitle(who.role) }, about: sp ? `${sp.name}, ${small(sp.role.replace(' · ', ', '))}` : undefined };
}

const YOU_OWE: Record<string, string> = {
  reparations: 'You pay them 2% of your GDP a year for five years.',
  demilitarise: 'For ten years you spend no more than 1.2% of GDP on defence, raze your forts on their border and do not attack them.',
  leave_alliances: 'You leave your defence pacts and military alliances.',
  friendly_gov: 'Your government steps down for one that they like.',
  apology: 'You admit that you started the war.',
};
/** A peace in articles, with the names of the regions that change hands (the same ones makePeace moves). */
export function peaceArticles(s: GameState, geo: Geo, o: GameState['offers'][number]): string[] {
  const t = { kind: 'status_quo', ...o.terms } as PeaceTerms, land = termProvinces(s, geo, o.from, s.player, t), n = land?.provs.length ?? 0;
  const names = (land?.provs ?? []).slice(0, 3).map((p) => placeName(p)), list = n > 3 ? `${names.join(', ')} and ${n - 3} more region${n === 4 ? '' : 's'}` : names.length > 1 ? `${names.slice(0, -1).join(', ')} and ${names[names.length - 1]}` : names[0];
  const them = upperFirst(inText(s, o.from));
  const first = t.kind === 'restore' ? 'Every occupied town goes back to its owner.' : t.kind === 'surrender' ? `You surrender. All of your land goes to ${inText(s, o.from)}.` : !n ? 'The guns stop, and each keeps what it holds.' : land!.from === s.player ? `You give up ${list}.` : `${them} gives up ${list}.`;
  return [first, ...(t.kind === 'concede' ? [] : t.extras ?? []).map((x) => YOU_OWE[x])];
}

/** A headline in ordinary letters: "THE PEOPLE HAVE SPOKEN" becomes "The people have spoken"; names keep their capital. */
export const headlineCase = (t: string, names: string[]) => { const low = t.toLowerCase().replace(/(^|[.:!?] )\S/g, (x) => x.toUpperCase()); return names.reduce((x, n) => (n.length > 2 ? x.replace(new RegExp(`(^|[^\\p{L}])${n.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}(?![\\p{L}])`, 'giu'), (_, a) => `${a}${n}`) : x), low); };
