/** The day a rivalry of your own begins (feuds.ts): how do you answer? */
import { canPay, pay, type EventDef } from './eventkit';
import { nextRand } from './rng';
import { inText, upperFirst } from './log';
import { addRelation } from './relations';
import { actFeud, demandOf, endFeud, feudOdds, feudWhy, heatWord, type Feud } from './feuds';
import { clamp } from './util';
import type { GameState } from './types';

const byId = (s: GameState, id: number): Feud | undefined => s.feuds?.find((f) => f.id === id);
const over = 'The quarrel was over before it began.';
const speaker = (s: GameState, _c: unknown, d: Record<string, number>) => { const C = s.countries[d.with]; return C?.leader ? { name: C.leader.name, role: `Leader of ${C.name}`, cid: d.with, kind: 'leader' as const } : null; };

export const EVENTS17: EventDef[] = [
  {
    id: 'feud_born', icon: '⚑', title: 'A quarrel begins', weight: 0, cooldown: 0, ttl: 10, eligible: () => null, speaker,
    text: (s, _c, d) => {
      const f = byId(s, d.f);
      if (!f) return over;
      return `${feudWhy(s, f)} ${f.b === s.player ? `They want ${demandOf(s, f, f.a).replace(/^that /, 'us to see to it that ')}.` : 'Our people want to know what we will do about it.'} This can grow for years, or end here.`;
    },
    options: [
      { label: 'Settle it now', hint: 'Costs 0.3% of GDP · the quarrel probably ends here', enabled: canPay(0.003), apply: (s, c, d) => {
        const f = byId(s, d.f);
        if (!f) return over;
        pay(s, c, 0.003);
        if (nextRand(s) < clamp(feudOdds(s, f, 'settle') + 0.12, 0, 0.95)) { endFeud(s, f, `${upperFirst(inText(s, c.id))} and ${inText(s, d.with)} settle their quarrel over ${f.about} before it can grow.`, true); return 'Two weeks of talks, one signature. Nobody will remember it in a year, and that is the point.'; }
        f.heat = clamp(f.heat - 0.12, 0, 1);
        return 'They took the money and kept the quarrel. It is a little quieter.';
      } },
      { label: 'Stand firm', hint: 'Stability +1.5 · relations −10 · the rivalry heats up, and a war over it would have a cause', apply: (s, _c, d) => {
        const f = byId(s, d.f);
        if (!f) return over;
        return actFeud(s, f.id, 'press', true).message;
      } },
      { label: 'Wait and see', hint: 'Nothing changes for now', apply: (s, _c, d) => { const f = byId(s, d.f); if (!f) return over; addRelation(s, s.player, d.with, 1); return `We said little. The mood between us: ${heatWord(f.heat).toLowerCase()}.`; } },
    ],
    lapse: () => 'We said nothing. The quarrel did not go away.',
  },
];
