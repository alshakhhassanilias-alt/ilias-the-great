/**
 * What needs you, on the desktop's home screen: decisions, offers, attacks being prepared, the coalition's deadlines and
 * emergencies in ONE list, most pressing first. Only the first three are shown. Everything else (objectives, idle
 * programmes, opportunities, demands with time to spare) can wait, and says so.
 */
import type { GameState } from '../sim/types';
import type { DeskItem } from './tabs/Desk';
import { titleOf } from '../sim/cards';
import { letterhead } from './letterhead';
import { eventById } from '../sim/events';
import { OFFER_WEEKS } from '../sim/ai';
import { threatsTo } from '../sim/offensives';
import { inText, upperFirst } from '../sim/log';
import { promiseState } from '../sim/people';

/** how many are on the screen at once */
export const NEEDS_SHOWN = 3;
const OFFERS: Record<string, string> = { trade: 'proposes a trade agreement', nap: 'proposes a non-aggression pact', alliance: 'proposes a defensive alliance', coop: 'wants military cooperation', peace: 'offers peace' };
const weeks = (n: number) => (n <= 1 ? 'This is the last week to answer' : `${n} weeks to answer`);

/** A pact with a country fifty times smaller is nice to have; it does not need a head of government today. Peace always does. */
export const pressing = (s: GameState, o: GameState['offers'][number]) => o.kind === 'peace' || s.countries[o.from].eco.gdp >= 0.02 * s.countries[s.player].eco.gdp;
/** decisions and offers that wait for an answer (the button over the map, away from the home screen) */
export const waiting = (s: GameState) => s.inbox.length + s.offers.filter((o) => pressing(s, o)).length;

/** `open`: how the screen opens a decision, an offer, or the map at an attack. */
export interface Openers { place: (prov: number) => string; decision: (uid: number) => void; offer: (id: number) => void; threat: (prov: number) => void }

export function needsOf(s: GameState, desk: DeskItem[], open: Openers): { now: DeskItem[]; later: DeskItem[] } {
  const now: { it: DeskItem; rank: number }[] = [], later: DeskItem[] = [], small: DeskItem[] = [];
  for (const x of s.inbox) {
    const left = Math.max(0, x.expires - s.tick);
    now.push({ rank: (x.urgent ? 0 : left <= 4 ? 1 : 4) + Math.min(0.9, left / 100), it: { key: `in:${x.uid}`, tone: x.urgent || left <= 4 ? 'urgent' : 'decision', icon: x.id.startsWith('story') ? 'book' : 'speech', from: letterhead(s, x).office, title: titleOf(s, eventById(x.id), x.data), sub: weeks(left), act: { label: 'Decide', open: () => open.decision(x.uid) } } });
  }
  for (const t of threatsTo(s)) now.push({ rank: 0.9 + t.weeks / 100, it: { key: `threat:${t.by}:${t.prov}`, tone: 'urgent', icon: 'sword', title: `${upperFirst(inText(s, t.by))} will attack ${open.place(t.prov)}`, sub: `${t.weeks === 1 ? 'Next week' : `In about ${t.weeks} weeks`}. Draw a line there and it will hold better.`, act: { label: 'Draw a line', open: () => open.threat(t.prov) } } });
  // your word to one of your people (people.ts), when the day comes near
  for (const p of s.people?.list ?? []) {
    const st = promiseState(s, p);
    if (st && st.share < 1 && st.left <= 12) now.push({ rank: 2.5, it: { key: `word:${p.id}`, tone: 'promise', icon: 'heart', title: `Your word to ${p.name}`, sub: `${upperFirst(st.ask)}. Now: ${st.now}. ${st.left <= 1 ? 'The last week' : `${st.left} weeks left`}.` } });
  }
  for (const o of s.offers) {
    const peace = o.kind === 'peace';
    const it: DeskItem = { key: `offer:${o.id}`, tone: 'offer', icon: peace ? 'olive' : 'handshake', from: `Government of ${inText(s, o.from)}`, title: `${upperFirst(inText(s, o.from))} ${OFFERS[o.kind] ?? 'has an offer for you'}`, sub: weeks(OFFER_WEEKS - (s.tick - o.tick)), act: { label: 'Read it', open: () => open.offer(o.id) } };
    if (!pressing(s, o)) small.push(it); else now.push({ rank: peace ? 1.5 : 3, it });
  }
  for (const it of desk) {
    if (it.key.startsWith('war:')) continue; // the war has its own card at the top
    const rank = it.key === 'plan' || it.key.startsWith('council:') ? 0 : it.key.startsWith('brink:') && it.tone === 'urgent' ? 1.2 : it.key === 'plot' || (it.key === 'pact' && it.tone === 'urgent') ? 1.1 : it.key === 'pact' ? 3.4 : it.key === 'scheme' ? 3.5 : it.key === 'focus' ? 5 : it.tone === 'urgent' ? 2 : it.tone === 'deadline' && it.badge ? 3.2 : -1;
    if (rank < 0) later.push(it); else now.push({ it, rank });
  }
  now.sort((a, b) => a.rank - b.rank);
  const all = now.map((x) => x.it);
  return { now: all.slice(0, NEEDS_SHOWN), later: [...all.slice(NEEDS_SHOWN), ...small, ...later] };
}
