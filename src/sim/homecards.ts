/**
 * Other people's laws, on your desk (homelaws.ts): a vote in another country that you would feel (`their_vote`), and what
 * it is like to live beside a country that has become something (`sit_t_<way>_0` with a common border, `_1` anywhere).
 */
import type { EventDef } from './eventkit';
import type { Country, GameState } from './types';
import { ABROAD, MEDDLE_CAUGHT, MEDDLE_COST, MEDDLE_PC, MEDDLE_PUSH, ORDER } from './homewords';
import { chanceOf, feltBy, lawTitle, meddle, speakOut, wordOf } from './homelaws';
import { canPay, pay } from './eventkit';
import { He, he, him, land } from './cards';
import { pcOf } from './domestic';
import { personName } from './leaders';
import { upperFirst } from './log';
import { applyTreaty } from './diplomacy';
import { hasTrade } from './relations';
import { card, o, situationEvents, sit, type Fx, type Situation, type X } from './sitkit';

type D = Record<string, number>;
/** (the tables write twice what is charged: eventkit.ts) */
const PRICE = MEDDLE_COST * 200;
/** (a number no law has, from a damaged save, reads as the first law) */
const lawOf = (d: D) => ORDER[d.l] ?? ORDER[0];
const them = (s: GameState, d: D) => s.countries[d.n];
const voteOf = (s: GameState, d: D) => { const v = them(s, d)?.law?.v; return v && v.id === lawOf(d) ? v : undefined; };
const words = (s: GameState, d: D) => { const [t] = ABROAD[lawOf(d)][d.u ? 'on' : 'off'], n = land(s, d.n); return t.replaceAll('{n}', n).replaceAll('{N}', upperFirst(n)).replaceAll('{l}', them(s, d)?.leader?.name ?? 'Their leader').replace(/(^|[.!?] )the (?=\p{Lu})/gu, '$1The '); };
const OVER = 'They have voted already. The rest is in the newspaper.';
const pct = (v: number) => Math.round(Math.max(3, Math.min(97, v * 100)));
/** Is it good for you, if they do this? (what you would feel, added up) */
function goodForYou(fx: Fx): number { return (Object.entries(fx) as [string, number][]).reduce((t, [k, v]) => t + (k === 'jobs' || k === 'infl' ? -20 * v : k === 'invest' ? 20 * v : k === 'tech' ? 10 * v : k === 'stab' || k === 'rep' ? 2 * v : v), 0); }
const sideOf = (s: GameState, d: D): 1 | -1 => { const v = voteOf(s, d); return v && goodForYou(feltBy(v)) < 0 ? -1 : 1; };
const quiet = (dir: 1 | -1): EventDef['options'][number] => ({
  label: dir > 0 ? 'Help it through, quietly' : 'Work against it, quietly', hint: `Costs ${PRICE}% of GDP · political capital −${MEDDLE_PC}`,
  tells: (s, _c, d) => { const v = voteOf(s, d), p = v ? chanceOf(v) : 0.5; return `Costs ${PRICE}% of GDP · political capital −${MEDDLE_PC} · Nobody notices (${(1 - MEDDLE_CAUGHT) * 4} in 4): a yes goes from ${pct(p)}% to ${pct(p + dir * MEDDLE_PUSH)}% · If not: ${pct(p - dir * MEDDLE_PUSH / 2)}%, relations −12, reputation −2`; },
  enabled: (s, c) => canPay(PRICE / 100)(s, c) && (!c.politics || pcOf(c) >= MEDDLE_PC), why: (_s, c) => (c.politics && pcOf(c) < MEDDLE_PC ? `Needs ${MEDDLE_PC} political capital` : 'Cannot afford this'),
  apply: (s, c, d) => { if (!voteOf(s, d)) return OVER; pay(s, c, PRICE / 100); return meddle(s, them(s, d), dir); },
});

export const VOTE: EventDef = {
  id: 'their_vote', icon: '🗳', title: 'A vote in {n}', weight: 0, cooldown: 0, ttl: 8, eligible: () => null,
  titled: (s, _c, d) => { const t = lawTitle(lawOf(d), !!d.u); return d.u ? `${upperFirst(land(s, d.n))} votes on ${t}` : `${upperFirst(land(s, d.n))} may scrap ${t}`; },
  text: (s, _c, d) => { const v = voteOf(s, d), w = words(s, d), l = them(s, d)?.leader?.name; return `${w} ${v ? `${l && v.why.startsWith(l) && w.includes(l) ? 'It was a promise.' : `Why now? ${v.why}`} The vote is in ${Math.max(1, v.go - s.tick) === 1 ? 'a week' : `${v.go - s.tick} weeks`}.` : OVER}`; },
  options: [
    quiet(1), quiet(-1),
    { label: 'Say in public what you think', hint: 'It may help, and it may not',
      says: (s, _c, d) => (sideOf(s, d) > 0 ? 'Say in public that you would like it' : 'Say in public that you would regret it'),
      tells: (s, _c, d) => { const v = voteOf(s, d), k = wordOf(s, them(s, d)), p = v ? chanceOf(v) : 0.5, q = p + sideOf(s, d) * k; return k > 0 ? `They like you there: a yes goes from ${pct(p)}% to ${pct(q)}% · relations +2` : k < 0 ? `They cannot stand you there: a yes goes from ${pct(p)}% to ${pct(q)}% · relations −4` : 'Nobody there listens to you: the vote does not move · relations −4'; },
      apply: (s, _c, d) => (voteOf(s, d) ? speakOut(s, them(s, d), sideOf(s, d)) : OVER) },
    { label: 'It is their business', hint: 'Nothing changes', apply: (s, _c, d) => ['You wish them a good debate. It lasts nine hours, and somebody falls asleep.', 'You read about it in the newspaper, like everybody else.', 'Your ambassador watches from the gallery, and draws little ships in the margin.', 'You say that it is up to them. They had thought so too.'][((d.l ?? 0) + (d.n ?? 0)) % 4] },
  ],
  advice: (s, c, d, can) => {
    const v = voteOf(s, d); if (!v) return null;
    const g = goodForYou(feltBy(v)), k = wordOf(s, them(s, d)), p = chanceOf(v), i = g > 0 ? 0 : 1;
    if (Math.abs(g) >= 3 && can[i] && pcOf(c) >= 25 && p > 0.2 && p < 0.8) return { idx: i, why: g > 0 ? 'You would gain by it, and it is close' : 'It would hurt you, and it is close' };
    if (k > 0 && g) return { idx: 2, why: 'They listen to you, and it costs nothing' };
    return { idx: 3, why: 'It is not worth a quarrel' };
  },
  lapse: () => 'You said nothing. They voted without you.',
};

// ------------------------------------------------------------------ living beside it
/** somebody from there (the same name all through the card) */
const from = (x: X, salt: string) => personName(x.s.countries[x.d.n] as Country, salt, x.s.settings.seed % 89 + (x.d.k ?? 0));
const boss = ({ s, d }: X) => s.countries[d.n]?.leader?.name ?? 'Their leader';
const N = (x: X) => upperFirst(x.n);
const deal = (x: X) => { if (!hasTrade(x.s, x.c.id, x.d.n)) applyTreaty(x.s, x.c.id, x.d.n, 'trade'); };
const no = { w: 0, pick: () => null };

export const TURNS: Situation[] = [
  sit('t_wall', '🧱', '{N} is a fortress now', { ...no,
    first: [card((x) => `The bridge at ${x.edge} has a gate now, and the gate shuts at six. A baker who lives on your side and bakes on theirs slept in the car last night. ${N(x)} says that it has nothing against the baker.`, [
      o('Build a gate of your own', { cost: 0.03, nat: 4, lib: -3, rel: -8 }, 'There are two gates on the bridge now, and a guard at each. The baker has bought a camp bed.'),
      o('Pay for a pass for everybody who works there', { cost: 0.06, reg: 4, rel: 4 }, 'Nine thousand green cards. The guard reads every one of them to the end, and then says good morning.'),
      o('Invite their bakers to move to your side', { bus: 3, nat: -3, rel: -8, jobs: -0.1 }, (x) => `Eleven hundred families come in the first month, most of them with a trade. ${N(x)} has counted them as well.`),
    ], { left: 'The gate stays where it is. The baker has found work on your side.' })],
    second: [card((x) => `${N(x)} has sent you seven letters. They end the student exchange, a joint weather station and a choir. “We are looking after ourselves now,” says ${boss(x)}. The choir would like to know whether it may still sing.`, [
      o('Answer in the same tone', { nat: 4, rel: -8, lib: -2 }, 'You end the chess tournament and the fishing week. It goes on like this until there is nothing left to end.'),
      o('Keep the small things alive', { cost: 0.02, rel: 6, lib: 3 }, 'The choir sings in a third country, under both flags. Half of the audience works for a ministry.'),
      o('Take in the students they call home', { tech: 0.2, lib: 3, nat: -2, rel: -5 }, 'Forty of them stay. Three of the forty repair the weather station.'),
    ], { left: 'The letters are filed. The choir sings at home, a little louder than before.' })] }),
  sit('t_door', '🚪', '{N} is an open house now', { ...no,
    first: [card((x) => `${N(x)} has lifted the barrier at ${x.edge}, and sent its guards home. By noon six hundred of its people were in your town, to have a look at it, and there was no cake left. The mayor asks whether you will lift yours.`, [
      o('Lift yours as well', { bus: 4, reg: 3, nat: -5, rel: 8 }, 'On Sunday the two towns play football on the road. Nobody can say where the pitch ends.', { note: 'you sign a trade agreement, if there is none', fn: deal }),
      o('Lift it for lorries, not for people', { bus: 3, rel: 2, lib: -2 }, 'The lorries drive through without stopping. The drivers wave at the people who have to stop.'),
      o('Leave it down', { nat: 4, rel: -5 }, 'Your barrier stays down. People from the other side have their pictures taken in front of it.'),
    ], { left: 'Nobody told the mayor anything. Your barrier is up on some days, and down on others.' })],
    second: [card((x) => `${N(x)} pays for five thousand of your students to come and study there. The letters went out on Monday, with a picture of a library in the evening light. Your universities say that four thousand will come back.`, [
      o('Wish them luck', { rel: 8, lib: 4, tech: -0.2 }, 'At the station the parents wave for a long time. The first photographs of the library arrive that night.'),
      o('Make it an exchange', { cost: 0.05, rel: 8, tech: 0.3 }, 'Five thousand of theirs come to you. They have expected a better library, and are too polite to say so.'),
      o('Offer them more, if they stay', { cost: 0.1, tech: 0.3, nat: 3, rel: -4 }, 'Three thousand unpack their suitcases. The others had already bought a map.'),
    ], { left: 'They went. Some of them write home on Sundays.' })] }),
  sit('t_hand', '✊', 'One hand rules {n} now', { ...no,
    first: [card((x) => { const w = from(x, 'writer'); return `${w} came over the border at ${x.edge} last night, with a typewriter and one shoe. In ${x.n} one person decides everything now, and ${he(w)} had written about that person, with jokes. They want ${him(w)} back by Friday.`; }, [
      o('Give the writer a flat', { rep: 3, lib: 5, rel: -12 }, (x) => { const w = from(x, 'writer'); return `${He(w)} writes in your capital now, on the fourth floor. A man stands on the other side of the street, and reads the same newspaper every day.`; }),
      o('Send the writer on to a third country', { lib: -1, rel: -3 }, (x) => { const w = from(x, 'writer'); return `${w} gets a ticket, a coat and a second shoe. The first chapter there is about you, and is fairly kind.`; }),
      o('Hand the writer over', { rel: 12, rep: -4, lib: -7 }, (x) => { const w = from(x, 'writer'); return `They fetch ${him(w)} in a car without number plates. The typewriter stays at the border post. Nobody there can bring themselves to use it.`; }),
    ], { left: 'By Friday the writer had moved on, without telling anybody where.' })],
    second: [card((x) => `There are nine ministers in ${x.n}, and since Tuesday only one office there answers the telephone. ${boss(x)} would like to meet you, alone and without notes. “We can settle in an hour what took our people two years.”`, [
      o('Go, and settle it', { rel: 10, bus: 4, lib: -4, rep: -2 }, 'It takes fifty minutes. On the way home you find out that you remember it differently.'),
      o('Go, with notes and a witness', { rel: 4, rep: 1 }, 'It takes four hours. Your witness has a cold, and every sneeze is in the minutes.'),
      o('Write to the eight who no longer answer', { rel: -8, lib: 4, intel: 1 }, 'Three of them write back, from private addresses. One letter comes in a box of tea.'),
    ], { left: 'The invitation is not repeated. Somebody else went, and settled something.' })] }),
  sit('t_free', '🏛', 'Nobody rules {n} alone now', { ...no,
    first: [card((x) => `In ${x.n} they have opened a prison, and two hundred people have walked out of it into the sun. Six of them are yours. They are sitting in a café across the border from ${x.edge}, and nobody had ever told you about them.`, [
      o('Fetch them yourself', { appr: 2, lib: 3, rel: 6 }, 'You drive across with one car and a thermos flask. The oldest of the six asks who won the cup that year.'),
      o('Ask who put them there', { nat: 4, rel: -5 }, (x) => `${N(x)} answers with a list of names. Two of the men on it are in its new parliament.`),
      o('Help them to look for the others', { cost: 0.03, rep: 2, rel: 8 }, 'Your people and theirs go through the papers together, in a cellar. They find eleven more names, and four of them are alive.'),
    ], { left: 'The six came home by bus. They had been given the fare.' })],
    second: [card((x) => `The new parliament of ${x.n} has two hundred members, and a hundred and sixty of them have never been in one. They have written to eleven countries, and asked who would like to show them how it is done.`, [
      o('Send your old members', { cost: 0.03, rel: 8, rep: 2, lib: 3 }, 'Twelve retired politicians, happy that somebody listens. They teach them to vote, and to have a coffee together before it.'),
      o('Send people from your companies', { bus: 5, rel: -2 }, 'They explain a law that would be good for your companies. It is well explained, and it passes.'),
      o('Send them a clock', { rel: 3 }, 'It hangs over the speaker now. Nobody keeps to it, and everybody likes it.'),
    ], { left: 'Ten other countries answered. One of them sent a hammer for the speaker.' })] }),
  sit('t_market', '🏷', 'Everything is for sale in {n}', { ...no,
    first: [card((x) => `${N(x)} is selling its railways, and the last forty kilometres before ${x.edge} are the first lot. The price is low, because nobody else wants a railway that ends at your border.`, [
      o('Buy them', { cost: 0.15, infra: 1, rel: 4 }, 'The rails are yours, and so are nine small stations. In one of them the clock has been right all these years.'),
      o('Let a company of yours buy them', { bus: 5, lab: -3 }, 'The trains go twice as often now, and cost twice as much. The nine stations have been sold as holiday homes.'),
      o('Leave them', { nat: 2, rel: -3 }, 'A man buys them who collects railways. He runs one train, on Sundays, and wears the hat himself.'),
    ], { left: 'Lot one was sold to somebody else, together with lot two.' })],
    second: [card((x) => `Somebody has come from ${x.n} with a catalogue. There is an airline in it, an opera house, and on page nine the company that makes the brakes for your trains.`, [
      o('Buy page nine', { cost: 0.1, infra: 0.5, bus: 2, nat: 2 }, 'You own a brake factory now. Its workers would like to know whether they have to learn your anthem.'),
      o('Buy their goods, not their factories', { infl: -0.1, lab: -3, rel: 4 }, 'Shoes, lamps and radios get cheaper. A lamp factory of yours closes on a Friday, by candlelight.'),
      o('Learn to make your own brakes', { cost: 0.05, jobs: -0.1, lab: 3, rel: -4 }, 'The first ones squeal. The third ones do not, and by then nobody wants to live without them.'),
    ], { left: 'Page nine went to a competitor. So far the trains still stop.' })] }),
  sit('t_care', '🩺', 'Nobody is left alone in {n}', { ...no,
    first: [card((x) => `The hospital across the border from ${x.edge} is free now, and your people have noticed. Last month three hundred of them went over with a bad back. ${N(x)} has sent you the bill, and very politely.`, [
      o('Pay it', { cost: 0.04, rel: 6, lab: 2 }, 'You pay. Next month it is four hundred backs, and one of them belongs to a mayor.'),
      o('Pay half, and run it together', { cost: 0.08, reg: 5, stab: 0.5, rel: 8 }, 'There are two flags at the door, and two kinds of soup. The doctors have agreed on one of the soups.'),
      o('Turn them back at the border', { lab: -4, appr: -2, rel: -2 }, 'Your guards now ask people whether anything hurts. Nobody has ever been so healthy.'),
    ], { left: 'The bill came a second time, with a card from the nurses.' })],
    second: [card((x) => `In ${x.n} nobody may lose their work any more without a letter, a talk and six months of pay. Your unions have had the law translated. It has been on every canteen table since Monday, beside the salt.`, [
      o('Take over some of it', { lab: 6, bus: -4, stab: 0.5 }, 'You take the letter and the talk, and two months. The unions keep the translation on the tables.'),
      o('Say that this is not {n}', { bus: 4, lab: -6 }, 'The companies applaud. In the canteens somebody has underlined the third page.'),
      o('Invite their minister to explain it', { cost: 0.02, lab: 3, lib: 2, rel: 5 }, 'Three hours, with slides. At the end even the employers ask questions, and one asks for the slides.'),
    ], { left: 'The papers were cleared away after some weeks. The salt is still there.' })] }),
];
export const EVENTS23: EventDef[] = [VOTE, ...situationEvents(TURNS, {})];
