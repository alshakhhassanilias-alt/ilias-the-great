/** The case in which two laws meet (charter.ts, clashes.ts): which of them gives way? */
import type { EventDef, EventOption } from './eventkit';
import { town } from './cards';
import { factionMeta, lawById, pcOf, spendPC } from './domestic';
import { CLASHES, REWRITE, SPOKEN_LAW, WEAKER } from './clashes';
import { clashOpen, countOf, friendOf, leadOf, settle, wayOfLaw, type Settle } from './charter';
import type { Country, GameState } from './types';

type D = Record<string, number>;
const clashOf = (d: D) => CLASHES[(d.i ?? 0) % CLASHES.length];
const T = (s: GameState, c: Country, d: D, words: string) => words.replace(/\{t\}/g, () => town(s, c, `clash:${d.i ?? 0}`));
const GONE = 'One of the two laws was gone before you had decided. The clash went with it.';
/** what is seen when both are rewritten, and when nothing is done */
const BOTH = ['The two ministries sit down in one room, and somebody locks the door. In the morning there is one text, and there are forty coffee cups.', 'You read both laws aloud to the people who wrote them. By the evening each of them has crossed something out.', 'It turns out that an official in the cellar noticed it months ago, and has written it all down. Nobody had asked.'];
const LIVE = ['Both laws stay as they are. The officials learn which of them to read on which day.', 'You decide not to decide. That is a decision too, says an old official, and sighs.', 'Both of them stay. People find ways round, and every way is a little longer than the last.'];

const way = (which: 'a' | 'b'): EventOption => ({
  label: which === 'a' ? 'The first law gives way' : 'The second law gives way', hint: 'It does 40% less · its friends −6 · the clash is over',
  says: (_s, _c, d) => { const [n, v] = SPOKEN_LAW[clashOf(d)[which]]; return `${n} ${v} way`; },
  tells: (_s, _c, d) => { const id = clashOf(d)[which], f = friendOf(id); return `${lawById(id)!.title}: does ${Math.round((1 - WEAKER) * 100)}% less for good${f ? ` · ${factionMeta(f).short.toLowerCase()} −6` : ''} · the clash is over`; },
  apply: (s, c, d) => (settle(c, s, clashOf(d), which) ? T(s, c, d, clashOf(d).gives[which === 'a' ? 0 : 1]) : GONE),
});

export const EVENTS22: EventDef[] = [
  {
    id: 'law_clash', icon: '⚖', title: 'Two of your laws clash', titled: (_s, _c, d) => clashOf(d).title, weight: 0, cooldown: 0, ttl: 10, eligible: () => null,
    text: (s, c, d) => T(s, c, d, clashOf(d).text),
    options: [
      way('a'), way('b'),
      { label: 'Rewrite them both', hint: `Political capital −${REWRITE} · both do all of their good again · the clash is over`, enabled: (_s, c) => pcOf(c) >= REWRITE, why: () => `Needs ${REWRITE} political capital`,
        apply: (s, c, d) => { if (!c.politics || !clashOpen(c.politics, clashOf(d))) return GONE; if (!spendPC(c, REWRITE)) return 'There was no capital left for it.'; settle(c, s, clashOf(d), 'both' as Settle); return BOTH[(d.i ?? 0) % BOTH.length]; } },
      { label: 'Live with it', hint: 'Both laws go on doing half of their good · stability −1 as long as it lasts', apply: (_s, _c, d) => LIVE[(d.i ?? 0) % LIVE.length] },
    ],
    advice: (_s, c, d, can) => {
      const x = clashOf(d), A = wayOfLaw(x.a), B = wayOfLaw(x.b), la = leadOf(c, A.id), lb = leadOf(c, B.id);
      if (can[2] && pcOf(c) >= 45) return { idx: 2, why: 'You have the capital for it, and nobody loses anything' };
      if (la !== lb) { const w = la > lb ? A : B; return { idx: la > lb ? 1 : 0, why: `${countOf(c, w.id)} of your laws already say “${w.answer.toLowerCase()}”` }; }
      return can[2] ? { idx: 2, why: 'Neither of them is worth less than the other' } : null;
    },
    lapse: (_s, _c, d) => LIVE[(d.i ?? 0) % LIVE.length],
  },
];
