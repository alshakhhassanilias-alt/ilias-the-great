/** Two decisions a war next door can put on the player's desk (spread.ts): a chance, and a demand for passage. */
import type { EventDef } from './eventkit';
import { nextRand } from './rng';
import { inText, upperFirst } from './log';
import { addRelation, warSideOf } from './relations';
import { claimStrength } from './war';
import { enterWar, openRoads, refuseRoad } from './spread';
import { addGrudge } from './leaders';
import { fmtMoney } from './util';
import type { GameState } from './types';

const warOf = (s: GameState, id: number) => s.wars.find((w) => w.id === id);
const over = 'The war was over before your answer arrived.';
const squeeze = (s: GameState, e: number) => Math.min(0.006 * s.countries[e].eco.gdp, 0.01 * s.countries[s.player].eco.gdp);

export const EVENTS16: EventDef[] = [
  {
    id: 'brink_chance', icon: '⚑', title: 'The army of {e} is somewhere else', weight: 0, cooldown: 0, ttl: 8, eligible: () => null,
    text: (s, c, d) => {
      const w = warOf(s, d.w);
      if (!w) return over;
      const E = inText(s, d.e);
      if (d.next) return `${upperFirst(E)} is taking its neighbour apart, and it borders you. The generals say: today you would not be alone. In a year you might be.`;
      return `${upperFirst(E)} has its hands full in the ${w.name}. ${s.countries[d.e].provinces.some((p) => s.core[p] === c.id) ? 'It still holds land that is yours.' : claimStrength(c.id, d.e) > 0.3 ? 'The land you have claimed for generations is thinly guarded.' : 'It has never been this weak on your border.'} A chance like this may not come again.`;
    },
    options: [
      { label: 'Attack now', hint: 'You join the war against them, beside their enemies · they will not forgive it', enabled: (s) => s.countries[s.player].mil.troops > 1000, apply: (s, c, d) => {
        const w = warOf(s, d.w);
        if (!w || warSideOf(w, d.e) < 0) return over;
        enterWar(s, w, c.id, d.side as 0 | 1, d.e, d.next ? 'next' : 'chance');
        return `Your army crosses the border of ${inText(s, d.e)}.`;
      } },
      { label: 'Make them pay for your patience', hint: 'They pay you to stay out (11 in 20) · If not: they remember who asked · relations −10', apply: (s, c, d) => {
        if (!warOf(s, d.w)) return over;
        addRelation(s, c.id, d.e, -10);
        if (nextRand(s) < 0.55) { const v = squeeze(s, d.e); s.countries[d.e].eco.cash -= v; c.eco.cash += v; return `${upperFirst(inText(s, d.e))} pays ${fmtMoney(v)}. It cannot afford a second front.`; }
        addGrudge(s, d.e, c.id, 'tried to blackmail it in the middle of a war', 12);
        return `${upperFirst(inText(s, d.e))} refuses, and will remember who asked.`;
      } },
      { label: 'Stay out of it', hint: 'Relations with them +6', apply: (s, c, d) => { if (!warOf(s, d.w)) return over; addRelation(s, c.id, d.e, 6); return 'Your army stays in its barracks.'; } },
    ],
  },
  {
    id: 'road_demand', icon: '⚑', title: '{By} wants to march through', weight: 0, cooldown: 0, ttl: 5, urgent: true, eligible: () => null,
    speaker: (s, _c, d) => { const L = s.countries[d.by]?.leader; return L ? { name: L.name, role: `Leader of ${inText(s, d.by)}`, cid: d.by, kind: 'leader' } : null; },
    text: (s, _c, d) => !warOf(s, d.w) ? over : `"Your country lies between my army and ${inText(s, d.to)}. Open your roads and we pass through without touching a window. Close them, and I cannot promise what my generals will do."`,
    lapse: (s, c, d) => { const w = warOf(s, d.w); if (!w) return over; refuseRoad(s, w, c.id, d.by); return 'You gave no answer. They take it as a no.'; },
    options: [
      { label: 'Refuse', hint: 'Your land stays closed · they may come anyway, in four to six weeks', apply: (s, c, d) => { const w = warOf(s, d.w); if (!w || warSideOf(w, d.by) < 0) return over; refuseRoad(s, w, c.id, d.by); return 'No foreign army will cross your land.'; } },
      { label: 'Open the roads', hint: 'They pay you · you are part of the war on their side, and their enemies may strike you', apply: (s, c, d) => { const w = warOf(s, d.w); if (!w || warSideOf(w, d.by) < 0) return over; openRoads(s, w, c.id, d.by); return 'The first columns cross the border at night, with their lights off.'; } },
    ],
  },
];
