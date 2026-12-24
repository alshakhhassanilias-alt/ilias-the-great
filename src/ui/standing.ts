/**
 * How a war is going, in one sentence. The war score counts losses and lost land; it knows nothing of a town that is
 * three quarters taken, so on its own it says "winning" while a city is about to fall. These sentences look at the map first.
 */
import type { CountryId, GameState, War } from '../sim/types';
import { battles } from '../sim/alliedwar';
import { capitalLost } from '../sim/relations';
import { placeName } from '../sim/places';
import { warScore } from '../sim/war';

/** how much of a region must be taken before we say that it is about to fall */
const FALLS = 0.65;
export interface Standing { text: string; tone: 'good' | 'bad' | '' }

/** Regions of `ids` that the other side has nearly taken, the nearest to falling first. */
export function aboutToFall(s: GameState, w: War, ids: CountryId[]): string[] {
  return battles(s, w).filter((b) => ids.includes(s.owner[b.lead.prov]) && b.lead.progress >= FALLS).sort((a, b) => b.lead.progress - a.lead.progress).map((b) => placeName(b.lead.prov));
}
/** Land of one side that the other side holds now. */
const held = (s: GameState, by: CountryId[], of: CountryId[]) => by.reduce((t, c) => t + s.countries[c].provinces.filter((p) => of.includes(s.core[p])).length, 0);

/** For the player: "You are winning.", or what stands in the way of saying so. */
export function yourStanding(s: GameState, w: War): Standing {
  const P = s.player, us = w.attackers.includes(P) ? w.attackers : w.defenders, them = us === w.attackers ? w.defenders : w.attackers;
  const sc = warScore(s, w, P), land = held(s, us, them) - held(s, them, us), ours = aboutToFall(s, w, us)[0], theirs = aboutToFall(s, w, them)[0];
  if (capitalLost(s, s.countries[P])) return { text: 'Your capital is in their hands.', tone: 'bad' };
  if (ours) return land < 0 || sc < -0.15 ? { text: `You are losing, and ${ours} is about to fall.`, tone: 'bad' }
    : theirs ? { text: `${ours} is about to fall. So is ${theirs}, to you.`, tone: 'bad' }
    : land > 0 ? { text: `You have gained ground, but ${ours} is about to fall.`, tone: 'bad' }
    : sc > 0.08 ? { text: `They lose more soldiers than you, but ${ours} is about to fall.`, tone: 'bad' } : { text: `${ours} is about to fall.`, tone: 'bad' };
  if (land < 0) return sc > 0.15 ? { text: 'They hold land of yours, and pay dearly for it.', tone: '' } : theirs ? { text: `You have lost ground, but ${theirs} is about to fall to you.`, tone: '' } : { text: sc < -0.15 ? 'You are losing.' : 'You are losing ground.', tone: 'bad' };
  if (sc < -0.15) return land > 0 ? { text: 'You have gained ground, at a high price.', tone: '' } : { text: 'You are losing.', tone: 'bad' };
  if (theirs) return { text: land > 0 || sc > 0.15 ? `You are winning, and ${theirs} is about to fall.` : `${theirs} is about to fall to you.`, tone: 'good' };
  if (land > 0) return { text: sc > 0.15 ? 'You are winning.' : 'You are gaining ground.', tone: 'good' };
  return { text: sc > 0.15 ? 'They lose more soldiers than you, but nobody has gained ground.' : 'Neither side is winning.', tone: '' };
}

/** For any war, by name: the line at the top of the war room. */
export function warVerdict(s: GameState, w: War): string {
  const A = s.countries[w.attackers[0]], D = s.countries[w.defenders[0]], score = warScore(s, w, A.id), weeks = s.tick - w.start;
  const aTown = aboutToFall(s, w, w.attackers)[0], dTown = aboutToFall(s, w, w.defenders)[0];
  if (aTown && dTown) return `${dTown} and ${aTown} are both about to fall`;
  const lead = score > 0.25 ? 1 : score < -0.25 ? -1 : 0, town = dTown ?? aTown, taker = dTown ? 1 : -1;
  if (town) return lead === taker ? `${(lead > 0 ? A : D).name} is winning, and ${town} is about to fall` : lead ? `${(lead > 0 ? A : D).name} is ahead, but ${town} is about to fall` : `${town} is about to fall`;
  if (lead) return `${(lead > 0 ? A : D).name} is winning`;
  if (weeks < 4) return 'Too early to tell';
  if (Math.abs(score) < 0.08) return weeks < 12 ? 'Neither side has broken through' : 'A stalemate';
  return held(s, w.attackers, w.defenders) === held(s, w.defenders, w.attackers) ? `No land has changed hands; ${(score > 0 ? D : A).name} loses more soldiers` : `${(score > 0 ? A : D).name} has the edge`;
}

/** One or two words for a country's side in a war, for a label. */
export function standingWord(s: GameState, w: War, c: CountryId): { word: string; tone: 'green' | 'red' | '' } {
  const sc = warScore(s, w, c), own = w.attackers.includes(c) ? w.attackers : w.defenders;
  if (sc < -0.15) return { word: 'losing', tone: 'red' };
  if (aboutToFall(s, w, own).length) return { word: 'hard pressed', tone: 'red' };
  return sc > 0.15 ? { word: 'winning', tone: 'green' } : { word: 'stalemate', tone: '' };
}
