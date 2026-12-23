/** Decisions born of stand-offs (standoff.ts): a demand made of you, a quarrel you may broker, your own at the brink. */
import { inText, upperFirst } from './log';
import { canPay, pay, rep, type EventDef } from './eventkit';
import { nextRand } from './rng';
import { clamp } from './util';
import { giveWay, goToWar, refuse, settle, standoffById } from './standoff';
import { addArms } from './agency';
import { addRelation, getRelation } from './relations';
import { geoRefGet } from './geoRef';
import { strength } from './military';
import type { GameState } from './types';

const nm = (s: GameState, id: number) => (s.countries[id] ? inText(s, id) : 'them');
const over = 'The moment passed.';
const speaker = (s: GameState, _c: unknown, d: Record<string, number>) => { const id = d.from ?? d.b, C = s.countries[id]; return C?.leader ? { name: C.leader.name, role: `Leader of ${C.name}`, cid: id, kind: 'leader' as const } : null; };
const brokerOdds = (s: GameState, a: number, b: number) => clamp(0.3 + s.countries[s.player].reputation / 300 + (getRelation(s, s.player, a) + getRelation(s, s.player, b)) / 400, 0.1, 0.85);

export const EVENTS15: EventDef[] = [
  {
    id: 'standoff_demand', icon: '⚑', title: '{From} wants an apology', weight: 0, cooldown: 0, ttl: 8, urgent: true, eligible: () => null, speaker,
    text: (s, c, d) => { const k = standoffById(s, d.k); if (!k) return over; const r = strength(s.countries[k.a]) / Math.max(1, strength(c)); return `${upperFirst(nm(s, k.a))} wants an apology and compensation over ${k.about}. Its army is ${r >= 1 ? `${r.toFixed(1)} times yours` : `${Math.round(r * 100)}% of yours`}. If you refuse, both sides will start calling up men.`; },
    options: [
      { label: 'Refuse', hint: 'Relations −8 · the stand-off goes on, and may end in war', apply: (s, _c, d) => { const k = standoffById(s, d.k); if (!k) return over; refuse(s, k); return 'Your answer was one word. Now you wait.'; } },
      { label: 'Offer talks', hint: 'They may settle, or read it as weakness', apply: (s, _c, d) => { const k = standoffById(s, d.k); if (!k) return over; if (nextRand(s) < 0.5 - k.heat * 0.4 + s.countries[s.player].reputation / 300) { settle(s, k, -1); return 'Two long nights in a hotel, and a text both sides can sell at home.'; } refuse(s, k); k.heat = clamp(k.heat + 0.1, 0, 1); return 'They walked out after an hour. It goes on.'; } },
      { label: 'Give them what they want', hint: 'Costs 0.6% of GDP · stability −4 · reputation −2 · it ends here', apply: (s, _c, d) => { const k = standoffById(s, d.k); if (!k) return over; giveWay(s, k, k.b); return 'You paid and apologised. There will be no war, and no applause.'; } },
    ],
    lapse: (s, _c, d) => { const k = standoffById(s, d.k); if (!k) return over; refuse(s, k); return 'They took your silence for a no.'; },
  },
  {
    id: 'standoff_side', icon: '⚑', title: '{A} and {b} are close to war', weight: 0, cooldown: 0, ttl: 6, urgent: true, eligible: () => null,
    text: (s, _c, d) => { const k = standoffById(s, d.k); return k ? `${upperFirst(nm(s, k.a))} and ${nm(s, k.b)} are moving troops over ${k.about}. In a few weeks they will fight or settle. Both governments want to know where you stand. Your chance of brokering a deal: ${Math.round(brokerOdds(s, k.a, k.b) * 100)}%.` : over; },
    options: [
      { label: 'Offer to mediate', hint: 'Costs 0.2% of GDP · success: reputation +3, both grateful', enabled: canPay(0.002), apply: (s, c, d) => { const k = standoffById(s, d.k); if (!k) return over; pay(s, c, 0.002); if (nextRand(s) < brokerOdds(s, k.a, k.b)) { settle(s, k, s.player); return 'It worked. They signed in your capital.'; } k.heat = clamp(k.heat + 0.05, 0, 1); return 'They thanked you and changed nothing.'; } },
      { label: 'Back {a}', hint: 'Relations with {a} +12 · with {b} −12 · {a} is making the demands', apply: (s, _c, d) => { const k = standoffById(s, d.k); if (!k) return over; k.backA.push(s.player); addRelation(s, s.player, k.a, 12); addRelation(s, s.player, k.b, -12); addArms(s, k.b, 0.05); k.heat = clamp(k.heat + 0.08, 0, 1); return `${upperFirst(nm(s, k.a))} will not forget it. Neither will ${nm(s, k.b)}.`; } },
      { label: 'Back {b}', hint: 'Relations with {b} +12 · with {a} −12 · it may make {a} think again', apply: (s, _c, d) => { const k = standoffById(s, d.k); if (!k) return over; k.backB.push(s.player); addRelation(s, s.player, k.b, 12); addRelation(s, s.player, k.a, -12); k.heat = clamp(k.heat - 0.12, 0, 1); return `${upperFirst(nm(s, k.b))} is less alone tonight.`; } },
      { label: 'Stay out of it', hint: 'Nothing changes for you', apply: () => 'You call on both sides to show restraint. Everybody does.' },
    ],
    lapse: () => 'You said nothing, and both noticed.',
  },
  {
    id: 'standoff_brink', icon: '⚑', title: '{B} has not moved', weight: 0, cooldown: 0, ttl: 8, urgent: true, eligible: () => null, speaker,
    text: (s, _c, d) => { const k = standoffById(s, d.k); return k ? `${upperFirst(nm(s, k.b))} has not moved over ${k.about}. Your reserves are called up and the whole world is watching. You started this. How does it end?` : over; },
    options: [
      { label: 'Go to war', hint: 'You attack, with a cause the world has heard', apply: (s, _c, d) => { const k = standoffById(s, d.k), geo = geoRefGet(); if (!k || !geo) return over; const r = goToWar(s, geo, k); return r.ok ? 'The order went out at four in the morning.' : (r.reason ?? over); } },
      { label: 'Settle for a compromise', hint: 'They agree (3 in 4): relations +14, both armies go home · If not: reputation −1', apply: (s, c, d) => { const k = standoffById(s, d.k); if (!k) return over; if (nextRand(s) < 0.75) { settle(s, k, -1); return 'Neither side got what it asked for. Both called it a success.'; } rep(c, -1); k.next = s.tick + 6; return 'They want to see you sweat. No answer yet.'; } },
      { label: 'Back down', hint: 'Stability −4 · reputation −2', apply: (s, _c, d) => { const k = standoffById(s, d.k); if (!k) return over; giveWay(s, k, k.a); return 'The trains are taking the reservists home.'; } },
    ],
    lapse: (s, _c, d) => { const k = standoffById(s, d.k); if (!k) return over; giveWay(s, k, k.a); return 'You hesitated too long, and it looked like backing down.'; },
  },
];
