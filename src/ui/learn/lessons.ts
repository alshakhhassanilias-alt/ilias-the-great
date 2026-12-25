/**
 * The lessons: short, one subject each, and the player does everything on the real screen. A step rings one thing, says what it is
 * for, and moves on by itself when `done`. `can` leaves out what does not apply in this game (no parliament, already at war).
 * The seventh is a war that never happened (sim/drill.ts). Drawn by LessonView.tsx; tested in "round 79".
 */
import { store } from '../../state/store';
import type { Country, GameState } from '../../sim/types';
import type { Place } from './find';
import { someoneElse } from './find';
import type { PageId } from './pages';
import { keyName, prefs } from '../../prefs';
import { inText, upperFirst } from '../../sim/log';
import { raceOf, tierLabel } from '../../sim/power';
import { budgetReport } from '../../sim/treasury';
import { fmtMoney } from '../../sim/util';
import { approval } from '../../sim/approval';
import { drivers } from '../explain';
import { areAtWar, isAtWar, getRelation, warsOf } from '../../sim/relations';
import { isDemocracy } from '../../sim/coalition';
import { inOffice } from '../../sim/legacy';
import { drillFoe, DRILL } from '../../sim/drill';
import { evaluatePeace } from '../../sim/war';

export type LessonId = 'first' | 'money' | 'power' | 'build' | 'world' | 'army' | 'war';
export interface Step {
  title: string; say: (s: GameState, c: Country) => string;
  /** what to open before the step, and what the ring goes round */
  place?: Place;
  /** where the card goes when nothing is ringed (default: the middle of the map) */
  at?: 'middle' | 'side';
  /** what the player is asked to do, and how the step knows it is done */
  todo?: string; done?: (s: GameState, c: Country, b: Base) => boolean;
  can?: (s: GameState, c: Country) => boolean;
  /** the clock must run (the lesson does not hold it) */
  runs?: boolean;
}
export interface Lesson { id: LessonId; title: string; what: string; minutes: number; page: PageId; steps: Step[]; end: string[] }

/** What the player had when the step began. */
export interface Base { acts: number; laws: number; prog: number; seq: number; tick: number; regions: number }
export const baseOf = (s: GameState): Base => { const c = s.countries[s.player]; return { acts: store.deskActs, laws: c.politics?.laws.length ?? 0, prog: c.ind?.prog?.length ?? 0, seq: store.actSeq, tick: s.tick, regions: c.provinces.length }; };

const governs = (s: GameState) => inOffice(s);
const other = (s: GameState) => (store.selected !== null && store.selected !== s.player ? store.selected : someoneElse());
const council = (s: GameState) => !!s.warx && Object.values(s.warx).some((x) => x.council);
const seen = (sel: string) => typeof document !== 'undefined' && !!document.querySelector(sel);
const canSign = (s: GameState) => areAtWar(s, s.player, drillFoe()) && evaluatePeace(s, store.geo, s.player, drillFoe(), { kind: 'status_quo' }).accept;

export const LESSONS: Lesson[] = [
  { id: 'first', title: 'The first five minutes', what: 'What you play for, what the screen says, and your first decision.', minutes: 5, page: 'aim',
    steps: [
      { title: 'You are in charge', say: (_s, c) => `You lead ${c.name}. The world goes on by itself, week by week, and answers what you do. The clock is stopped, so take your time.` },
      { title: 'This is what you play for', place: { tab: 'overview', at: '.section.aim' }, say: (s) => { const r = raceOf(s); return `Every country has a place in one table: economy, army and influence together. You are number ${r.rank}. ${r.tier ? `Your next step is ${tierLabel(r.tier)}. ` : ''}First place for five years wins the game.`; } },
      { title: 'Four numbers to watch', place: { at: '.topbar .kpis' }, say: () => 'Your place in the table. The treasury, the money you hold. Stability, how calm the country is. Political capital, your power to pass laws. If one of them turns red, look there first.' },
      { title: 'What needs you', place: { tab: 'overview', at: '.needs' }, say: () => 'This list is the heart of the game. Whatever is most pressing stands on top, and one button deals with it. When you do not know what to do, come back here.' },
      { title: 'Give the year a purpose', can: (s, c) => governs(s) && !c.focus && !isAtWar(s, s.player), place: { tab: 'overview', at: '.year-paper .paper, .needs' }, todo: 'Press “Plan the year”, choose a focus, and sign', done: (_s, c) => !!c.focus,
        say: () => 'Press “Plan the year”. Choose one focus: it makes one thing stronger this year, and something else a little weaker. Then promise one thing, or nothing, and sign at the bottom.' },
      { title: 'Do one thing from the list', can: (s) => governs(s), place: { tab: 'overview', at: '.needs' }, todo: 'Press the button beside one of them', done: (_s, _c, b) => store.deskActs > b.acts || store.actSeq > b.seq,
        say: () => 'Choose one and press its button. The price stands on it. Nothing happens behind your back.' },
      { title: 'Start the clock', place: { at: '.timebox' }, runs: true, todo: 'Press play', done: (s, _c, b) => s.tick > b.tick + 1, say: () => `One step is one week. Press play, or ${keyName(prefs.keys.pause)}. The arrows change the speed. You can stop at any moment.` },
      { title: 'Look at somebody else', place: { at: '.map-area' }, todo: 'Click another country on the map', done: (s) => store.selected !== null && store.selected !== s.player, say: () => 'The map is full of others who want something too. Click any country. The panel then shows who leads it, how it feels about you, and what you can do there.' },
      { title: 'And back home', place: { at: '.who' }, todo: 'Click the name of your country', done: (s) => store.selected === s.player, say: () => 'Click the name of your country at the top left. It always brings you home.' },
    ],
    end: ['You climb the table of world power.', 'Home tells you what needs you.', 'One step is one week, and you can always stop.'] },

  { id: 'money', title: 'Money', what: 'Where it comes from, where it goes, and how not to run out.', minutes: 4, page: 'money',
    steps: [
      { title: 'The cash you hold', place: { at: '.kpis .kpi:nth-of-type(3), .kpis' }, say: (s, c) => { const b = budgetReport(s, c); return `The treasury is what you can spend today: ${fmtMoney(b.cash)}. Below it stands what a year brings: ${b.balance >= 0 ? `${fmtMoney(b.balance)} left over` : `${fmtMoney(-b.balance)} missing`}.`; } },
      { title: 'In and out', place: { tab: 'economy', sec: 'Government finances' }, say: (s, c) => { const b = budgetReport(s, c); return `Taxes bring ${fmtMoney(b.revenue)} a year, and you spend ${fmtMoney(b.spending)}. ${b.balance < 0 ? 'The difference comes out of the treasury. When that is empty, you borrow it.' : 'What is left over goes into the treasury.'}`; } },
      { title: 'Taxes', place: { tab: 'economy', sec: 'Taxes' }, say: (_s, c) => `Move a slider and you see at once what it brings. Your income tax is ${Math.round(c.budget.taxIncome * 100)}%. Above about 30% people begin to work less, and the economy pays for it.` },
      { title: 'Try it', can: (s) => governs(s), place: { tab: 'economy', sec: 'Taxes' }, todo: 'Move one of the tax sliders', done: (_s, _c, b) => store.actSeq > b.seq, say: () => 'Move one tax by a point, up or down, and watch the balance above. You can move it back straight away. Nothing is lost while the clock stands still.' },
      { title: 'Spending', place: { tab: 'economy', sec: 'Government spending' }, say: () => 'The same from the other side. Education and research pay back slowly and for good. Social spending keeps people calm. Infrastructure helps the whole economy.' },
      { title: 'If you must borrow', place: { tab: 'economy', sec: 'Borrowing and repayment' }, say: (s, c) => { const b = budgetReport(s, c); return `You owe ${Math.round(b.debtPct * 100)}% of a year’s economy and pay ${(b.rate * 100).toFixed(1)}% interest. Borrowing for a factory can be wise. Borrowing for everyday bills is not. At 250% nobody lends to you any more.`; } },
      { title: 'Why it grows or shrinks', place: { tab: 'economy', sec: 'Why is the economy moving?' }, say: (_s, c) => { const d = [...drivers(c)].filter((x) => x.v > 0).sort((a, b) => b.v - a.v)[0]; return `The bigger the economy, the more every tax brings. Here is every reason why yours moves.${d ? ` The best one right now: ${d.label.toLowerCase()}.` : ''}`; } },
    ],
    end: ['The treasury is cash. A deficit drains it, then you borrow.', 'High taxes slow the economy.', 'A bigger economy is the best tax.'] },

  { id: 'power', title: 'Power at home', what: 'Political capital, the groups that carry you, and your first law.', minutes: 5, page: 'capital',
    steps: [
      { title: 'Political capital', place: { at: '.pc-kpi' }, say: (_s, c) => `You have ${Math.floor(c.politics?.pc ?? 0)} of 100. It is what a law, a deal at home or a change of course costs. It grows a little every week, faster when people like you.` },
      { title: 'Where it comes from', place: { tab: 'politics', sec: 'Political capital' }, say: (s, c) => `Every reason stands here. ${Math.round(approval(s, c))}% of the people approve of you right now. Below you can also earn some at once, for example with a speech.` },
      { title: 'Who governs with you', can: (_s, c) => !!c.politics?.gov, place: { tab: 'politics', sec: ['Your government', 'The power base'] }, say: (_s, c) => `These groups ${isDemocracy(c) ? 'give you your majority' : 'hold up your rule'}. Each wants one thing by a date. Do it, and you get capital and loyalty. Miss it twice, and they leave.` },
      { title: 'The mood of six groups', place: { tab: 'politics', sec: 'The factions' }, say: () => 'Everybody in the country belongs somewhere. Click a group to see what pleases it and what makes it angry. Furious groups strike, riot or take their money away.' },
      { title: 'Laws', place: { tab: 'politics', sec: 'Laws' }, say: () => 'A law works for as long as it is in force. Click one: you see what it gives, what it takes, what it costs, and how the vote would go.' },
      { title: 'Pass one, if you like', can: (s) => governs(s), place: { tab: 'politics', sec: 'Laws' }, todo: 'Open a law and bring it to a vote, or go on', done: (_s, c, b) => (c.politics?.laws.length ?? 0) !== b.laws || !!c.politics?.bill, say: () => 'Look for one that a partner demands, or one with a good chance. If none fits, or your capital is too low, go on. A bad law is worse than no law.' },
      { title: 'What your laws make of you', place: { tab: 'politics', sec: 'What kind of country?' }, say: () => 'Each law leans to one side of three big questions. When one side is three laws ahead, your country becomes something, with a strength and a price. Laws that contradict each other do only half their work.' },
      { title: 'Stability', place: { tab: 'overview', inside: 'More about', sec: 'Why is stability like this?' }, can: (s) => governs(s), say: (_s, c) => `Your stability is ${Math.round(c.eco.stability)}. Here is every reason for it. Below 60 the economy suffers. When it falls, begin with the biggest number that pulls it down.` },
    ],
    end: ['Capital pays for laws and deals.', 'Every partner wants one thing by a date.', 'Look at who it angers before you pass a law.'] },

  { id: 'build', title: 'Growing', what: 'Industries, research and the big projects.', minutes: 4, page: 'growth',
    steps: [
      { title: 'Eight industries', place: { tab: 'economy', view: 'Industries', at: '.ind-grid' }, say: () => 'They compete with the whole world. Each card says how good you are and whether the world needs more of it. The best choice is where both are true.' },
      { title: 'Expand one', can: (s, c) => governs(s) && (c.ind?.prog?.length ?? 0) < 2, place: { tab: 'economy', view: 'Industries', at: '.ind-grid' }, todo: 'Press Expand on one of them', done: (_s, c, b) => (c.ind?.prog?.length ?? 0) > b.prog, say: () => 'Press Expand. It costs money now and takes about half a year. After that it brings output, jobs and exports for good. You can have two under way.' },
      { title: 'Small steps', place: { tab: 'economy', view: 'Development', at: '.build-tabs' }, say: () => 'Development holds the smaller things: better roads, power plants, schools, one after another. Whatever is missing right now can be topped up here at once.' },
      { title: 'Great works', place: { tab: 'economy', view: 'Megaprojects', at: '.build-tabs' }, say: () => 'Megaprojects take years and are paid week by week. Begin one when your finances are healthy, not before.' },
      { title: 'Research', can: (s) => governs(s), place: { tab: 'research', sec: ['Choose one', 'Or switch to'] }, todo: 'Choose what your scientists work on', done: (_s, c) => (c.rs?.cur ?? -1) >= 0, say: () => 'Five branches, one at a time. Click a branch to read what its next step brings. Where it says “one of two roads”, press Choose and then pick the road. Not sure where to begin? Industry pays for everything else.' },
    ],
    end: ['One industry and one research at all times.', 'What you build stays.', 'Big projects come after healthy finances.'] },

  { id: 'world', title: 'Other countries', what: 'Friends, treaties and influence.', minutes: 5, page: 'relations',
    steps: [
      { title: 'How they feel about you', place: { abroad: true, tab: 'diplomacy', sec: 'Relations' }, say: (s) => { const o = other(s), r = getRelation(s, o, s.player); return `This is ${inText(s, o)}. Its number for you is ${r >= 0 ? '+' : '−'}${Math.abs(Math.round(r))}, between −100 and +100. Below it stands every reason. It decides what they sign and whether they help you.`; } },
      { title: 'What you can sign', place: { abroad: true, tab: 'diplomacy', sec: 'Agreements' }, say: () => 'A trade agreement helps both economies and is the easiest to get. An alliance is the hardest: whoever attacks one of you has to fight both.' },
      { title: 'Sit down with them', can: (s) => governs(s) && !isAtWar(s, s.player), place: { abroad: true, tab: 'diplomacy', btn: 'Negotiate' }, todo: 'Press Negotiate', done: () => !!store.nego, say: () => 'Press Negotiate beside a treaty. If this country has nothing to sign with you, click another one on the map, or go on.' },
      { title: 'The table', can: () => !!store.nego, place: { at: '.nego-paper .paper' }, todo: 'Make an offer, or leave the table', done: () => !store.nego, say: () => 'On top is what you ask for. Below it, what you could give, and what each thing is worth to them. Tick one and watch the chance rise. Then sign the offer, or leave. Leaving costs nothing.' },
      { title: 'Influence', can: (s) => !isAtWar(s, s.player), place: { abroad: true, tab: 'diplomacy', sec: 'Influence' }, say: (s) => `${upperFirst(inText(s, other(s)))} listens to several countries. Loans, aid, weapons and culture make it listen to you. Whoever is far ahead of the others has it in their sphere, and grows stronger.` },
      { title: 'Your name in the world', place: { tab: 'diplomacy', sec: 'How the world sees you' }, say: () => 'Leaders keep a record of what you do: promises kept, treaties broken, wars begun. A good name makes every deal cheaper. A bad one brings you a coalition of enemies.' },
    ],
    end: ['Every feeling has a reason you can read.', 'Offer what they need, and watch the chance.', 'A broken word is remembered for years.'] },

  { id: 'army', title: 'The army and danger', what: 'How much army you need, and how to see an attack coming.', minutes: 3, page: 'army',
    steps: [
      { title: 'Your forces', place: { tab: 'military', sec: 'Forces' }, say: () => 'Soldiers, equipment, technology and readiness make strength together. You do not need the biggest army. You need one that makes an attack on you look like a bad idea.' },
      { title: 'What it costs', place: { tab: 'military', sec: 'Military budget' }, say: (_s, c) => `You spend ${(c.budget.military * 100).toFixed(1)}% of the economy on it. That pays the soldiers and keeps the equipment new. Too little, and tanks rust. Too much, and schools go without.` },
      { title: 'More soldiers, more tanks', place: { tab: 'military', sec: 'Raise & equip forces' }, say: () => 'Here you recruit and buy at once. Do it when somebody threatens you. In quiet years the budget does the work.' },
      { title: 'New weapons', place: { tab: 'military', sec: 'Weapons programmes' }, say: () => 'Drones, air defence, missiles: these programmes take months or years and change how you fight for good. Start one before you need it.' },
      { title: 'Who could attack', place: { tab: 'diplomacy', sec: ['Your rivalry', 'Rivalries', 'How the world sees you'] }, say: () => 'Nobody attacks out of the blue. First comes a quarrel, then a paper on your desk with every reason for and against. You can change that sum: more soldiers, an ally, a talk, or a part of what they want.' },
    ],
    end: ['Compare yourself with the neighbour you trust least.', 'The budget first, shopping second.', 'Every danger shows you its sum. Bring it down.'] },

  { id: 'war', title: 'The practice war', what: 'A war that never happened: draw an attack, take a region, make peace. Your own game waits.', minutes: 8, page: 'war',
    steps: [
      { title: 'An exercise', can: (s) => council(s), at: 'middle', say: () => `This is a staff exercise. You lead ${DRILL.you}, and you have just attacked ${DRILL.them}. None of it counts.${prefs.drillBack ? ' Your own game is saved and waits for you.' : ''}` },
      { title: 'The general’s order', can: (s) => council(s), place: { at: '.war-order .paper' }, todo: 'Press “Sign it, and draw the attack yourself”', done: (s) => !council(s), say: () => 'Every war of yours begins with this paper: what you want, how many you call up, how you fight. The choices are good as they are. Press the small line at the very bottom, “Sign it, and draw the attack yourself”.' },
      { title: 'Draw the attack', can: (s) => isAtWar(s, s.player), place: { at: '.plan-bar, .pl-btn' }, todo: 'Draw into Paraguay', done: (s) => !!store.planDraft?.arrows.length || !!s.warplan?.arrows.length, say: (s) => `Now you hold a pencil. Press on your own land beside ${inText(s, drillFoe())}, draw into it to its capital, Asunción, and let go. If the pencil is gone, press Plan under the zoom buttons.` },
      { title: 'Read it, then give the order', can: (s) => isAtWar(s, s.player), place: { at: '.plan-bar, .pl-btn' }, todo: 'Choose “Now” and press “Give the order”', done: (s) => !!s.warplan?.arrows.length && !store.planDraft, say: () => 'Here stand the odds and how long it will take. All in is stronger and leaves your own land thin. Waiting makes the first blow harder, but they may notice. Choose Now, and give the order.' },
      { title: 'Let them march', can: (s) => isAtWar(s, s.player), place: { at: '.timebox' }, runs: true, todo: 'Press play and wait a few weeks', done: (s, _c, b) => s.tick >= b.tick + 3 || !isAtWar(s, s.player), say: () => 'Press play. The red line is the front. Nothing falls in a day: the attack must be stronger than the defence for weeks.' },
      { title: 'Why is it slow, or quick?', can: (s) => isAtWar(s, s.player), place: { tab: 'military', sec: ['Where you attack', 'Active offensives'] }, say: () => 'Here is every attack with its reasons: how many against how many, the ground, the supply. Hills and forts help the defender. Supply gets worse the further you go from home.' },
      { title: 'The people at home', can: (s) => isAtWar(s, s.player), place: { at: '.ws-kpi' }, say: () => 'This is how many still want the war. It starts lower for the one who attacks. Victories raise it, losses and long years wear it down. When it is low, make peace.' },
      { title: 'Take the region', can: (s) => isAtWar(s, s.player), place: { at: '.timebox' }, runs: true, todo: 'Let time run until a region falls', done: (s, c, b) => c.provinces.length > b.regions || canSign(s) || !isAtWar(s, s.player), say: () => 'Let it run until the first region changes hands. It takes about two months. You can make time go faster with the arrows.' },
      { title: 'Now stop', can: (s) => isAtWar(s, s.player), place: { tab: 'overview', at: '.war-brief' }, todo: 'Press “Offer peace”', done: (s) => (store.drawer.open === 'peace' && seen('.pc-kinds')) || !isAtWar(s, s.player), say: () => 'You have what you came for. Most wars are lost by those who did not stop here. Press “Offer peace”.' },
      { title: 'The peace table', can: (s) => isAtWar(s, s.player), place: { at: '.pc-meter' }, runs: true, todo: 'Propose a ceasefire on current lines', done: (s) => !isAtWar(s, s.player), say: (s) => (canSign(s) ? 'Two bars: how willing they are, and what you ask. The first is longer than the second, so they will sign. Keep “Ceasefire on current lines” and press “Propose these terms”.' : 'Two bars: how willing they are, and what you ask. They are not ready yet. Close this, let a few more weeks run, and offer it again.') },
    ],
    end: ['Draw one good attack, not three weak ones.', 'Watch supply and the people at home.', 'Stop when you have what you wanted.'] },
];
export const lessonById = (id: string | undefined) => LESSONS.find((l) => l.id === id);
export const nextLesson = (learnt: string[]) => LESSONS.find((l) => !learnt.includes(l.id));
