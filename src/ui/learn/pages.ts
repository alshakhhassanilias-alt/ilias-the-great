/**
 * The guide: one short page for every question a player has. What it is, how it is done, what goes wrong, and your own numbers right now.
 * Rules for a page: plain words, every claim true (the numbers come from the code where that is possible), no page longer than a screen or two.
 * `now` says how it stands in this game; `show` opens the place it is about; `also` are related pages. Tested in "round 79".
 */
import type { Country, GameState } from '../../sim/types';
import type { Geo } from '../../sim/geo';
import type { Place } from './find';
import type { LessonId } from './lessons';
import { store } from '../../state/store';
import { keyName, prefs } from '../../prefs';
import { fmtMoney, fmtNum } from '../../sim/util';
import { budgetReport, DEBT_CEILING } from '../../sim/treasury';
import { raceOf, tierLabel } from '../../sim/power';
import { inText, namesOf, upperFirst } from '../../sim/log';
import { stabilityParts, drivers } from '../explain';
import { approval } from '../../sim/approval';
import { factionMeta, PC_CAP, pcIncome } from '../../sim/domestic';
import { demandDef, demandProgress, hasMajority, INVITE_PC, isDemocracy, seatsOf } from '../../sim/coalition';
import { CLASHES } from '../../sim/clashes';
import { LEAD, openClashes, waysOf } from '../../sim/charter';
import { BRANCHES, techAt } from '../../sim/research';
import { MAX_PROGS, sectorById, SECTORS } from '../../sim/industry';
import { MAX_ACTIVE, runsOf } from '../../sim/projects';
import { alliesOf, getRelation, isAtWar, partnersOf, warsOf, warSideOf } from '../../sim/relations';
import { clientsOf } from '../../sim/influence';
import { strength } from '../../sim/military';
import { warSupport } from '../../sim/warsupport';
import { evaluatePeace, warScore } from '../../sim/war';
import { NEED } from '../../sim/plots';
import { HALF as HALFWAY_TO } from '../../sim/reckon';
import { feudBetween } from '../../sim/feuds';
import { focusById } from '../../sim/focus';
import { activeGoals, PLEDGE_APPR, PLEDGE_PC } from '../../sim/goals';
import { whoRemembers } from '../../sim/comebacks';
import { digMax, MAX_ARROWS } from '../../sim/warplan';
import { supplyNet } from '../../sim/supply';
import { CAMPAIGN_WEEKS } from '../../sim/campaign';
import { needsOf } from '../needs';

export type PageId = 'aim' | 'next' | 'screen' | 'time' | 'papers' | 'money' | 'growth' | 'build' | 'research' | 'capital' | 'stability' | 'partners' | 'laws' | 'people' | 'relations' | 'treaties' | 'influence' | 'danger' | 'army' | 'war' | 'plan' | 'peace' | 'year' | 'modes' | 'keys';
export interface Page {
  id: PageId; group: string; title: string;
  /** the answer in one or two sentences: whoever reads nothing else knows this */
  short: string;
  /** what to do, in order */
  how: string[];
  /** more about it: short paragraphs */
  more?: string[];
  /** what goes wrong */
  watch?: string[];
  now?: (s: GameState, c: Country, geo: Geo) => string[];
  show?: Place & { label: string };
  lesson?: LessonId;
  also: PageId[];
  /** words people search for that are not on the page */
  find?: string;
}
export const GROUPS = ['Start here', 'Your country', 'Power at home', 'The world', 'War', 'The game'] as const;

const pc = (v: number, d = 0) => `${(v * 100).toFixed(d)}%`;
const list = (x: string[]) => (x.length < 2 ? x[0] ?? '' : `${x.slice(0, -1).join(', ')} and ${x[x.length - 1]}`);
const n = (k: number, one: string, many = `${one}s`) => `${k === 0 ? 'no' : k} ${k === 1 ? one : many}`;
const nth = (k: number) => `${k}${k % 100 > 10 && k % 100 < 14 ? 'th' : ['th', 'st', 'nd', 'rd'][k % 10] ?? 'th'}`;
const dot = (t: string) => (/[.!?]$/.test(t) ? t : `${t}.`);
const plain = (t: string) => t.replace(/^[^\p{L}\d]+/u, '');

export const PAGES: Page[] = [
  // ------------------------------------------------------------------ start here
  { id: 'aim', group: 'Start here', title: 'What am I playing for?',
    short: 'To climb the table of world power. Whoever is first and stays first for five years has won. You can go on playing after that.',
    how: ['Look at your place in the table: it is the first number at the top.', 'Make your economy grow. It counts for almost half of your power.', 'Keep an army that others respect. It counts for about a third.', 'Win friends. Your name in the world, your allies and the countries in your sphere are the rest.'],
    more: ['Power is 45% economy, 35% army and 20% influence, always measured against the whole world. So you also rise when others fall.', 'On the way up there are steps: the top 50, 20, 10, 5, 3 and first place. Each one you reach for the first time gives reputation, stability and 15 political capital.', 'You do not have to win. Many people simply try to leave their country better than they found it.'],
    watch: ['A small country will not be first soon. Take the next step as your goal, not the last one.'],
    now: (s) => { const r = raceOf(s); return [`You are ${nth(r.rank)} in the world.${r.tier ? ` The next step is ${tierLabel(r.tier)}.` : ''}`, r.above ? `Next to pass: ${inText(s, r.above.id)}. You have ${Math.round(r.toNext * 100)}% of its power.` : `You have been first for ${r.yearsTop.toFixed(1)} of 5 years.`]; },
    show: { at: '.race-kpi, .aim', tab: 'overview', label: 'Show me my place' }, lesson: 'first', also: ['next', 'growth', 'modes'], find: 'win victory goal superpower rank score' },
  { id: 'next', group: 'Start here', title: 'What should I do now?',
    short: 'Look at “What needs you” on your Home screen. The most pressing thing stands on top, and one button deals with it.',
    how: ['Do what stands on top. The price is on the button.', 'If nothing needs you, let time run.', 'When it is quiet, start something that takes long: an industry, research, a law, a treaty.', 'Look at “Your goal” below it: it always has a next step.'],
    more: ['A good rhythm: one thing for money, one thing for your voters, one thing for your friends. Then let a few months pass.'],
    watch: ['Do not do everything at once. Most mistakes in this game are two big expenses in the same month.'],
    now: (s) => { const { now } = needsOf(s, [], { place: () => 'your border', decision: () => {}, offer: () => {}, threat: () => {} }); const c = s.countries[s.player], idle: string[] = [];
      if ((c.rs?.cur ?? -1) < 0) idle.push('your scientists have nothing chosen to work on'); if (!(c.ind?.prog?.length)) idle.push('no industry is being expanded'); if (!c.focus) idle.push('the year has no plan yet');
      return [now.length ? `Waiting for you: ${now.slice(0, 3).map((x) => plain(x.title).replace(/[.]$/, '')).join('; ')}.` : 'No decision is waiting for you.', idle.length ? `Quiet jobs for you: ${list(idle)}.` : 'Research, industry and the plan for the year are all under way.']; },
    show: { tab: 'overview', at: '.needs, .desk', label: 'Show me what needs me' }, lesson: 'first', also: ['papers', 'aim', 'year'], find: 'todo desk stuck bored help' },
  { id: 'screen', group: 'Start here', title: 'What is on the screen?',
    short: 'The map is the world. What is yours is in the light. The panel beside it tells you about one country: yours, or the one you clicked.',
    how: ['Click a country on the map to read about it. Click your own to come back.', 'Use the tabs of the panel: Home, Politics, Goals, Research, Economy, Military, Diplomacy.', 'Click a grey line with a small arrow to open it. The details are folded away there.', 'Drag the map to move it, turn the wheel to zoom.'],
    more: ['At the top: your place in the world, the money you hold, stability and political capital. In a war, also how many people still support it.', 'Under the map: the clock, and a line where you can give an order in your own words.', 'The button “Political map” changes what the colours mean: who is allied with whom, who likes you, who is rich, strong or calm.', 'Paper is only for what you answer or sign. When a paper lies on the panel, somebody waits for you.'],
    now: (s) => [`You are ${inText(s, s.player)}. On the map you have ${n(s.countries[s.player].provinces.length, 'region')}.`],
    show: { at: '.topbar .kpis', label: 'Show me the numbers at the top' }, lesson: 'first', also: ['time', 'papers', 'keys'], find: 'map interface tabs panel numbers zoom colours' },
  { id: 'time', group: 'Start here', title: 'How does time work?',
    short: 'One step is one week. You decide when time runs and how fast, and you can always stop it.',
    how: [`Press play, or ${keyName(prefs.keys.pause)}, to start and stop.`, 'Choose the speed with the arrows. Normal is two weeks a second.', `Press ${keyName(prefs.keys.step)} to go exactly one week further.`],
    more: ['Time stands still while you read a paper, a menu or this guide.', 'It also stops two weeks before an urgent decision runs out, and when a war of yours begins. You can change that in the settings.', 'On 1 January the year ends: you get a grade and plan the next one.'],
    show: { at: '.timebox', label: 'Show me the clock' }, lesson: 'first', also: ['year', 'keys'], find: 'pause speed week clock fast' },
  { id: 'papers', group: 'Start here', title: 'What are the papers?',
    short: 'Decisions. Somebody writes to you, and you choose an answer. What each answer does is written under it.',
    how: ['Open it on your Home screen.', 'Read who writes and what they want.', 'Look under the answers: what you gain, what it costs, and the odds if it is a gamble.', 'Click an answer. It counts at once.'],
    more: ['Some answers come back months later: the person you helped, or the one you sent away. “Who remembers you” on the Home screen lists them.', 'You may look at other tabs while a paper is open. It moves aside and waits.'],
    watch: ['A decision has a date. If you do not answer, something happens without you, and it is seldom the best thing.'],
    now: (s) => [s.inbox.length ? `${upperFirst(n(s.inbox.length, 'decision is', 'decisions are'))} waiting for you. The nearest runs out in ${Math.max(0, Math.min(...s.inbox.map((x) => x.expires)) - s.tick)} weeks.` : 'No decision is waiting for you.', ...(whoRemembers(s).length ? [`${upperFirst(n(whoRemembers(s).length, 'person or country remembers', 'people and countries remember'))} what you did.`] : [])],
    show: { tab: 'overview', at: '.needs, .desk', label: 'Show me where they arrive' }, lesson: 'first', also: ['next', 'people', 'capital'], find: 'decision card event answer inbox choice' },

  // ------------------------------------------------------------------ your country
  { id: 'money', group: 'Your country', title: 'How does money work?',
    short: 'Taxes come in, spending goes out. What is left over fills the treasury. If you spend more than you take in, the treasury empties, and then you borrow.',
    how: ['Open Economy, then Government finances. There you see income, spending and the difference for a year.', 'Too little? Raise a tax by a point or two, or cut the spending that matters least to you.', 'Too much? Pay back debt, or build something that lasts.', 'Leave the fiscal rule switched on: your minister then trims a deficit a little every quarter.'],
    more: ['The treasury is the cash you hold today. Every button with a price takes the money from there first. What is missing is borrowed.', 'Debt is not bad in itself. It costs interest every year, and the more you owe compared with your economy, the higher the interest.', 'Taxes hurt when they are high: income tax above about 30%, company tax above about 25%, sales tax above about 18%.'],
    watch: [`Above ${Math.round(DEBT_CEILING * 100)}% of the economy nobody lends to you any more.`, 'Printing money feels free. The price is inflation, and your voters pay it.'],
    now: (s, c) => { const b = budgetReport(s, c); return [`You take in ${fmtMoney(b.revenue)} a year and spend ${fmtMoney(b.spending)}: ${b.balance >= 0 ? `${fmtMoney(b.balance)} is left over` : `${fmtMoney(-b.balance)} is missing`}.`, `In the treasury: ${fmtMoney(b.cash)}.${b.balance < 0 && Number.isFinite(b.weeksOfCash) ? ` At this rate it lasts about ${b.weeksOfCash < 9 ? `${Math.max(1, Math.round(b.weeksOfCash))} weeks` : b.weeksOfCash < 104 ? `${Math.round(b.weeksOfCash / 4.35)} months` : `${Math.round(b.weeksOfCash / 52)} years`}.` : ''}`, `You owe ${pc(b.debtPct)} of a year’s economy and pay ${pc(b.rate, 1)} interest.`]; },
    show: { tab: 'economy', sec: 'Government finances', label: 'Show me my finances' }, lesson: 'money', also: ['growth', 'build', 'stability'], find: 'tax budget deficit debt treasury interest borrow inflation cash broke' },
  { id: 'growth', group: 'Your country', title: 'How do I make the economy grow?',
    short: 'With more skill, more machines and more people at work. Peace, trade and calm streets keep it from shrinking.',
    how: ['Expand an industry. It takes months, and it stays.', 'Choose research in Industry or Digital.', 'Sign trade agreements with big economies.', 'Keep stability above 60: below that, unrest costs output.', 'Spend on infrastructure and education if you can afford it.'],
    more: ['Economy, “Why is the economy moving?” shows every reason with its number, good and bad.', 'Poor countries can grow fast, because they catch up. Rich ones grow slowly. Compare yourself with your own past, not with China.'],
    watch: ['Too little energy or food slows everything. Look at “Trade & resources”.', 'A big army takes workers away.'],
    now: (_s, c) => { const d = drivers(c).filter((x) => Math.abs(x.v) > 0.0005), up = d.filter((x) => x.v > 0).sort((a, b) => b.v - a.v)[0], down = d.filter((x) => x.v < 0).sort((a, b) => a.v - b.v)[0]; return [`Your economy is ${c.eco.growth >= 0 ? 'growing' : 'shrinking'} by ${pc(Math.abs(c.eco.growth), 1)} a year. Prices rise by ${pc(c.eco.inflation, 1)}.`, [up ? `What helps most: ${up.label.toLowerCase()}.` : '', down ? `What hurts most: ${down.label.toLowerCase()}.` : ''].filter(Boolean).join(' ')].filter(Boolean); },
    show: { tab: 'economy', sec: 'Why is the economy moving?', label: 'Show me why it moves' }, lesson: 'build', also: ['build', 'research', 'money'], find: 'gdp growth trade productivity recession unemployment' },
  { id: 'build', group: 'Your country', title: 'What can I build?',
    short: 'Three kinds of things: industries take months, megaprojects take years, and development gives you small steps and quick fixes.',
    how: ['Open Economy. The three kinds stand at the top.', `Industries: pick one of the ${SECTORS.length} and press Expand. It takes about half a year and then brings output, jobs and exports for good.`, 'Development: small projects one after another, the energy mix, and top-ups that are built at once.', 'Megaprojects: one great work that changes the country. Paid week by week.'],
    more: [`You can expand ${MAX_PROGS} industries and build ${MAX_ACTIVE} megaprojects at the same time.`, 'The best industry is the one the world is short of and you are already good at. The card says both.'],
    watch: ['Look at the treasury first. What it cannot pay is borrowed, and the button tells you how much.'],
    now: (s, c) => { const p = c.ind?.prog ?? [], r = runsOf(s, c.id), best = c.ind ? [...SECTORS].sort((a, b) => c.ind!.lv[b.id] - c.ind!.lv[a.id])[0] : undefined; return [p.length ? `Being expanded: ${list(p.map((x) => sectorById(x.id).name.toLowerCase()))}.` : 'No industry is being expanded right now.', r.length ? `${upperFirst(n(r.length, 'megaproject is', 'megaprojects are'))} under way.` : 'No megaproject is under way.', best ? `Your strongest industry is ${best.name.toLowerCase()}.` : ''].filter(Boolean); },
    show: { tab: 'economy', view: 'Industries', at: '.ind-grid', label: 'Show me the industries' }, lesson: 'build', also: ['growth', 'money', 'research'], find: 'factory industry project expand megaproject infrastructure energy power plant' },
  { id: 'research', group: 'Your country', title: 'How does research work?',
    short: `Your scientists work on one thing at a time. You choose which of ${BRANCHES.length} branches it comes from. What they find stays with you for good.`,
    how: ['Open Research and choose a branch.', 'Read what the next step gives you before you click.', 'When they are done, choose again.'],
    more: ['Some steps have two roads. You take one, and the other is closed.', 'You may change your mind: the work already done on a branch is kept.', 'Faster research comes from education and research spending, a developed country and calm streets. “Go faster” lists it all.'],
    now: (_s, c) => { const r = c.rs; if (!r) return ['Research has not begun yet.']; return [r.cur >= 0 ? `Your scientists work on ${techAt(r.cur, r.lv[r.cur] + 1, undefined, r).name} (${BRANCHES[r.cur].short}).` : 'Your scientists have nothing chosen to work on.', `Steps taken so far: ${BRANCHES.map((b, i) => `${b.short} ${r.lv[i]}`).join(', ')}.`]; },
    show: { tab: 'research', sec: ['Choose one', 'Or switch to'], label: 'Show me the research' }, lesson: 'build', also: ['growth', 'build', 'army'], find: 'technology science tech tree branch' },

  // ------------------------------------------------------------------ power at home
  { id: 'capital', group: 'Power at home', title: 'What is political capital?',
    short: 'Your power to get things done at home. You collect it slowly and spend it on laws, deals and changes of course.',
    how: ['Watch the number at the top. It grows a little every week.', 'It grows faster when people approve of you, your ministers are loyal and the factions are content.', 'Meet a partner’s demand (+6 or +8), sign a treaty (+2, an alliance +4) or finish an objective (+6) to get more at once.', 'Spend it before it is full: laws, new partners, summits.'],
    more: [`It cannot go above ${PC_CAP}. What comes in after that only makes you a little more popular.`, 'In Politics, under “Political capital”, you can also buy some: a speech, favours, or, where there are no free elections, silencing people.'],
    watch: ['Keep about 15 for bad days. A crisis often offers a better answer to those who can pay.'],
    now: (s, c) => (c.politics ? [`You have ${Math.floor(c.politics.pc)} of ${PC_CAP}, and ${pcIncome(s, c, approval(s, c)).v >= 0 ? 'gain' : 'lose'} about ${Math.abs(pcIncome(s, c, approval(s, c)).v).toFixed(1)} a week.`, `${Math.round(approval(s, c))}% of the people approve of you.`] : []),
    show: { tab: 'politics', sec: 'Political capital', label: 'Show me my capital' }, lesson: 'power', also: ['laws', 'partners', 'stability'], find: 'pc points approval popularity speech' },
  { id: 'stability', group: 'Power at home', title: 'What is stability?',
    short: 'How calm your country is, from 0 to 100. Above 60 all is well. Below it the economy suffers, and far below it people strike, riot or plot.',
    how: ['Look at the reasons: Home, “More about” your country, “Why is stability like this?”.', 'Begin with the biggest number that pulls it down.', 'Usual cures: more social spending, lower prices, jobs, an angry faction calmed, a war ended.'],
    more: ['Stability moves slowly toward the sum of its reasons. After a good decision, give it a few months.', 'Approval is something else: how many people like you. You can be unpopular in a calm country.'],
    watch: ['Below about 40, land you conquered can rise up and break away.'],
    now: (_s, c) => { const p = stabilityParts(c).filter((x) => x.key !== 'base'), up = p.filter((x) => x.v > 0.5).sort((a, b) => b.v - a.v)[0], down = p.filter((x) => x.v < -0.5).sort((a, b) => a.v - b.v)[0]; return [`Your stability is ${Math.round(c.eco.stability)}.`, [up ? `What helps most: ${up.label.toLowerCase()} (+${up.v.toFixed(1)}).` : '', down ? `What hurts most: ${down.label.toLowerCase()} (−${Math.abs(down.v).toFixed(1)}).` : 'Nothing much pulls it down.'].filter(Boolean).join(' ')]; },
    show: { tab: 'overview', inside: 'More about', sec: 'Why is stability like this?', at: '.home-more', label: 'Show me the reasons' }, lesson: 'power', also: ['partners', 'money', 'people'], find: 'unrest riot coup strike approval revolution calm' },
  { id: 'partners', group: 'Power at home', title: 'Who governs with me?',
    short: 'The country is divided into six groups: unions, business, the military, nationalists, liberals and the regions. Some of them govern with you, and each of those wants one thing by a date.',
    how: ['Open Politics, “Your government”. Every partner’s demand and its date stand there.', 'Do the easy ones early. A demand met pays you 6 or 8 political capital.', 'If a demand is impossible, let that partner go before it walks out, and invite another.'],
    more: ['In a democracy you need partners with half of the seats. Without them, laws are hard to pass and your power shrinks every week.', `Inviting a group costs ${INVITE_PC} political capital, sending one away costs 5.`, 'Where there are no free elections, the same groups hold up the regime.', 'All six groups have a mood, also those outside the government. Happy ones help, furious ones strike, riot or take their money abroad.'],
    watch: ['Miss a partner’s demand twice and it leaves.'],
    now: (s, c) => { const G = c.politics?.gov; if (!G) return ['Nobody governs with you at the moment.']; const d = [...G.demands].sort((a, b) => a.due - b.due)[0]; return [`With you govern: ${list(G.partners.map((f) => factionMeta(f).name))}.${isDemocracy(c) ? ` Together they hold ${Math.round(seatsOf(c, G.partners))}% of the seats${hasMajority(c) ? '' : ', which is not a majority'}.` : ''}`, d && demandDef(d.id) ? `Next date: ${factionMeta(d.f).name} want this in ${Math.max(0, d.due - s.tick)} weeks: ${dot(demandDef(d.id)!.text(d, c))} ${demandProgress(s, c, d) >= 1 ? 'Right now it is met.' : `Done so far: ${Math.round(demandProgress(s, c, d) * 100)}%.`}` : 'Nobody has a demand open.']; },
    show: { tab: 'politics', sec: ['Your government', 'The power base'], label: 'Show me my partners' }, lesson: 'power', also: ['capital', 'laws', 'stability'], find: 'coalition faction demand unions business military nationalists liberals regions government majority' },
  { id: 'laws', group: 'Power at home', title: 'How do laws work?',
    short: 'A law changes your country as long as it is in force. It has something good and something bad in it, and it costs political capital.',
    how: ['Open Politics, then Laws. Each law shows what it gives, what it takes and how the vote would go.', 'Choose one that a partner demands, or one that heals your weakest spot.', 'In a democracy you bring it to parliament. Before the vote you can win over the undecided.', 'A law you regret can be repealed. That costs capital too.'],
    more: [`Every law also answers one of three big questions: who looks after people, who decides, and how you meet the world. When one answer is ahead by ${LEAD} laws, your country becomes something, with a strength and a price.`, `Some laws get in each other’s way. There are ${CLASHES.length} such pairs. Then the good side of both works only by half, until you decide which one gives way.`],
    watch: ['Every law pleases some groups and angers others. Look at who is in your government first.'],
    now: (_s, c) => { const L = c.politics?.laws.length ?? 0, w = waysOf(c), k = openClashes(c).length; return [`You have passed ${L === 0 ? 'no laws yet' : n(L, 'law')}.${w.length ? ` You are ${list(w.map((x) => x.title))}.` : ''}`, k ? `${upperFirst(n(k, 'pair'))} of your laws ${k === 1 ? 'gets' : 'get'} in each other’s way.` : L > 1 ? 'None of your laws get in each other’s way.' : ''].filter(Boolean); },
    show: { tab: 'politics', sec: 'Laws', label: 'Show me the laws' }, lesson: 'power', also: ['partners', 'capital', 'stability'], find: 'parliament vote bill decree clash constitution charter regime' },
  { id: 'people', group: 'Power at home', title: 'Who are “Your people”?',
    short: 'Five citizens of your country. What you decide happens to them: a job lost, a rent paid, a son called up.',
    how: ['Read what happened to them on your Home screen. Under it stands the cause.', 'Go and see one of them. They tell you what they wish for.', 'Promise it only if you can keep it. You see how far along you are.'],
    more: ['They are no extra points. They show you what the numbers mean.', 'Below them is “Who remembers you”: people and countries that have not forgotten something you did. They come back.'],
    now: (s) => { const p = s.people?.list ?? []; return p.length ? [`They are ${list(p.map((x) => `${x.name}`))}.`] : ['You will meet them in the first weeks of a game.']; },
    show: { tab: 'overview', at: '.ppl', label: 'Show me my people' }, also: ['papers', 'stability'], find: 'citizens promise visit remember mood' },

  // ------------------------------------------------------------------ the world
  { id: 'relations', group: 'The world', title: 'What do other countries think of me?',
    short: 'Every country has a number for you, from −100 to +100. It decides what they sign, what they forgive and whether they help you.',
    how: ['Click a country on the map and open Diplomacy.', 'Look under “Relations”. It lists every reason they have.', 'To improve it: a trade agreement, a gift, a visit, a common enemy.', 'What spoils it: sanctions, threats, a broken treaty, a war against a friend of theirs.'],
    more: ['Besides the number, leaders judge your record: whether you keep your word, attack others or help them. See “How the world sees you” in your own Diplomacy tab.', 'Countries have feelings about each other too. Being a friend of one can make another cooler.', 'Conquest makes everybody nervous. If you take too much, your neighbours form a coalition against you.'],
    now: (s, c) => { const o = s.countries.filter((x) => x.alive && x.id !== c.id && x.eco.gdp > 0.002 * s.countries.reduce((t, y) => t + (y.alive ? y.eco.gdp : 0), 0)).map((x) => ({ id: x.id, r: getRelation(s, x.id, c.id) })).sort((a, b) => b.r - a.r); if (!o.length) return []; const a = o[0], z = o[o.length - 1]; return [`Of the bigger countries ${inText(s, a.id)} likes you best (${a.r >= 0 ? '+' : '−'}${Math.abs(Math.round(a.r))}) and ${inText(s, z.id)} least (${z.r >= 0 ? '+' : '−'}${Math.abs(Math.round(z.r))}).`, `Your good name in the world: ${Math.round(c.reputation)} of 100.`]; },
    show: { abroad: true, tab: 'diplomacy', sec: 'Relations', label: 'Show me a neighbour' }, lesson: 'world', also: ['treaties', 'influence', 'danger'], find: 'diplomacy reputation friend enemy opinion sanctions aggression coalition' },
  { id: 'treaties', group: 'The world', title: 'How do I get a treaty?',
    short: 'You sit down and bargain. They have a wish list, you put things on the table, and a number shows how likely they are to sign.',
    how: ['Click the country, open Diplomacy, then Agreements, and press Negotiate.', 'Look at what they want. Put one of those things on your side.', 'Watch the odds change. Stop when they are good enough.', 'Make the offer. If they answer with their own, you may take it or walk away.'],
    more: ['Trade agreement: both economies gain. Good with big economies.', 'Non-aggression pact: both promise not to attack.', 'Military cooperation: your armies learn from each other.', 'Defensive alliance: whoever attacks one of you has two enemies. Only close friends sign it, and they will call you too.', 'You also gain political capital for every treaty.'],
    watch: ['A bad offer costs patience. After a few they stand up, and you must wait before trying again.', 'Breaking a treaty is remembered for years, by everybody.'],
    now: (s, c) => { const a = alliesOf(s, c.id); return [`You have ${n(partnersOf(s, c.id, 'trade').length, 'trade agreement')} and ${n(a.length, 'ally', 'allies')}${a.length && a.length < 6 ? `: ${namesOf(s, a)}` : ''}.`]; },
    show: { abroad: true, tab: 'diplomacy', btn: 'Negotiate', sec: 'Agreements', label: 'Show me where I negotiate' }, lesson: 'world', also: ['relations', 'danger', 'growth'], find: 'negotiate trade alliance pact deal agreement sign talks nato' },
  { id: 'influence', group: 'The world', title: 'What is influence and a sphere?',
    short: 'Influence is how much a country listens to you. Whoever is clearly ahead of all others there has that country in their sphere, and becomes stronger by it.',
    how: ['Choose a smaller country that is not firmly in anybody’s hands.', 'In its Diplomacy tab open “Influence”: loans, aid, weapons, culture, or money for a friendly party.', 'Come back every few months. Influence fades, and others try the same.'],
    more: ['A country in your sphere votes with you, says yes to your treaties, pays you a little and counts for your place in the world.', 'Trade, an alliance and a common border bring influence without any work.'],
    watch: ['Money for a party can be found out. Then it is a scandal.'],
    now: (s, c) => { const k = clientsOf(s, c.id); return [k.length ? `In your sphere: ${namesOf(s, k.slice(0, 8))}${k.length > 8 ? ' and others' : ''}.` : 'No country is in your sphere yet.']; },
    show: { tab: 'diplomacy', sec: 'Your sphere of influence', label: 'Show me my sphere' }, lesson: 'world', also: ['relations', 'aim'], find: 'client puppet sphere satellite patron covert' },
  { id: 'danger', group: 'The world', title: 'Who could attack me?',
    short: 'Countries that want something of yours and think they would get it. They add up reasons, and you can see the sum and change it.',
    how: ['When a paper warns you, open it. It shows every reason for and against.', `If the sum is ${NEED} or more on the day, they attack. Below that they stay at home.`, 'Pull it down: a stronger army at the border, an ally who stands by you, a talk, or giving them a part of what they want.'],
    more: ['A stand-off is a quarrel in three steps about one thing. With ' + HALFWAY_TO + ' or more they are content with half of it.', 'A plan against you grows in secret. Good intelligence finds it earlier: first a sign, then who, then where and when.', 'If you are too strong for any neighbour, several may join in a pact against you. You can win its members over one by one.', 'A rivalry is an old quarrel between two countries. It grows hot and cools down again. You find yours in Diplomacy.'],
    watch: ['Threatening others is watched as well. If you threaten and do nothing, nobody believes you the next time.'],
    now: (s, c) => { const k = (s.standoffs ?? []).find((x) => x.b === c.id || x.a === c.id), p = s.plots?.cur, f = s.countries.filter((x) => x.alive && x.id !== c.id).map((x) => feudBetween(s, c.id, x.id)).filter((x): x is NonNullable<typeof x> => !!x && x.heat > 0.3).sort((a, b) => b.heat - a.heat)[0]; const out: string[] = [];
      if (k) out.push(`There is a quarrel with ${inText(s, k.a === c.id ? k.b : k.a)} about ${k.about}, step ${k.stage} of 3.`); if (p && p.know >= 2) out.push(`${upperFirst(inText(s, p.by))} is planning something against you.`); else if (p && p.know === 1) out.push('There are signs that somebody is planning something against you.'); if (s.leagues?.cur) out.push('Several countries have joined in a pact against you.');
      if (f && !k) out.push(`Your hottest rivalry is with ${inText(s, f.a === c.id ? f.b : f.a)}, over ${f.about}.`); return out.length ? out : ['As far as you know, nobody is planning an attack on you.']; },
    show: { tab: 'diplomacy', sec: ['Your rivalry', 'Rivalries', 'How the world sees you'], label: 'Show me how they see me' }, lesson: 'army', also: ['army', 'relations', 'war'], find: 'threat standoff stand-off ultimatum plot league pact rival feud enemy spies intelligence crisis' },

  // ------------------------------------------------------------------ war
  { id: 'army', group: 'War', title: 'What army do I need?',
    short: 'One that makes an attack on you look like a bad idea. More than that costs money and workers you could use elsewhere.',
    how: ['Open Military. “Forces” shows your strength and your place in the world.', 'Compare yourself with the neighbour you trust least.', 'Set the military budget first. It pays the soldiers and keeps equipment new.', 'Recruit or buy only when there is a reason. It works at once and costs at once.', 'Start a weapons programme if you have a few years: drones, air defence, missiles, armour.'],
    more: ['Strength is soldiers, equipment, technology and readiness together. Soldiers without equipment count for little.', 'A defence industry makes weapons and their upkeep cheaper.'],
    watch: ['If the budget cannot pay the soldiers you have, readiness falls and equipment rusts.'],
    now: (s, c) => { const r = s.countries.filter((x) => x.alive).sort((a, b) => strength(b) - strength(a)).findIndex((x) => x.id === c.id) + 1, near = new Set<number>(); for (const p of c.provinces) for (const q of store.geo?.adj[p] ?? []) if (s.owner[q] !== c.id && s.owner[q] >= 0) near.add(s.owner[q]); const f = [...near].filter((x) => s.countries[x]?.alive && !alliesOf(s, c.id).includes(x)).sort((a, b) => strength(s.countries[b]) - strength(s.countries[a]))[0]; return [`You have ${fmtNum(c.mil.troops)} soldiers and the ${nth(r)} strongest army in the world. It costs ${pc(c.budget.military, 1)} of the economy.`, f !== undefined ? `The strongest neighbour that is not your ally is ${inText(s, f)}: ${(strength(s.countries[f]) / Math.max(1, strength(c))).toFixed(1)} times your strength.` : 'All your neighbours by land are your allies, or you have none.']; },
    show: { tab: 'military', sec: 'Forces', label: 'Show me my army' }, lesson: 'army', also: ['danger', 'war', 'research'], find: 'military soldiers recruit budget weapons tanks nuclear equipment strength drones' },
  { id: 'war', group: 'War', title: 'How does a war work?',
    short: 'Two sides fight over regions. You take one after another, or lose them, until one side has had enough and signs a peace.',
    how: ['A paper from your general staff opens. Choose what you want, how many you call up and how you fight, and sign.', 'Decide where to attack: draw it on the map, or leave it to the generals.', 'Let weeks pass. A red line shows where the armies meet, and land changes colour as it falls.', 'Look at supply, losses and war support from time to time.', 'When you have what you wanted, offer peace.'],
    more: ['A region falls when your attack is stronger than their defence for some weeks. Hills, forts and dug-in troops help the defender. At equal strength nothing much moves.', 'Supply: soldiers are fed from your capital, big cities, depots and ports. The further away they are, the weaker they fight. A region cut off from all of that is surrounded and fights at half strength.', 'War support is how many people at home still want this war. Victories and defence raise it, losses and long years wear it down.', 'Allies fight on your side, and theirs on the other. Before you declare war, the box tells you who would come.'],
    watch: ['Starting a war costs reputation, friends and trade, even if you win.', 'Never march on a country with nuclear weapons to destroy it.', 'Conquered land resists for years. Choose in the war room how you treat it.'],
    now: (s, c, geo) => { const w = warsOf(s, c.id)[0]; if (!w) return ['You are at peace.']; const side = warSideOf(w, c.id), foe = (side === 0 ? w.defenders : w.attackers)[0], v = warScore(s, w, c.id); return [`You are at war with ${inText(s, foe)}, week ${s.tick - w.start + 1}. ${v > 0.15 ? 'You are winning.' : v < -0.15 ? 'You are losing.' : 'Nobody is clearly winning.'}`, `${Math.round(warSupport(c) * 100)}% of your people support the war. Your supply runs at ${Math.round(supplyNet(s, geo, c.id).capacity * 100)}%.`]; },
    show: { tab: 'military', at: '.side .section', label: 'Show me the Military tab' }, lesson: 'war', also: ['plan', 'peace', 'army'], find: 'fight attack front supply encircle region battle support morale occupation allies nuclear' },
  { id: 'plan', group: 'War', title: 'How do I draw an attack?',
    short: 'Press Plan on the map while you are at war. Draw from your land into theirs, and your army takes those regions in that order.',
    how: ['Press Plan. It stands under the zoom buttons.', 'Draw a line into the enemy’s land. A click on one of their regions works too.', 'Read what the general says: how many against how many, the odds, and about how long.', 'Choose how hard, and when.', 'Press “Give the order” and let time run.'],
    more: [`Up to ${MAX_ARROWS} attacks. The first is the main one and gets most of the soldiers.`, `Draw along your own border to hold it. The soldiers there dig in, up to +${Math.round(digMax(1) * 100)}% defence for a short line.`, 'Waiting makes the first blow harder, up to 36% after eight weeks. But every week they may notice.', 'When the plan is done, the button says Next: the army waits for a new one.'],
    watch: ['Two arrows into bad odds are worse than one into good odds.', 'If you draw nothing, the generals choose. That is allowed, and often fine.'],
    now: (s, c) => { if (!isAtWar(s, c.id)) return ['You are at peace, so there is nothing to plan. The practice war shows you how it is done.']; const p = s.warplan; return [!p ? 'You have no plan. Your generals choose where to attack.' : p.done ? 'Your plan is complete. The army waits for the next one.' : `Your plan has ${n(p.arrows.length, 'attack')}.`]; },
    show: { at: '.pl-btn', label: 'Show me the button' }, lesson: 'war', also: ['war', 'peace'], find: 'plan arrow draw line attack odds operation generals army' },
  { id: 'peace', group: 'War', title: 'How do I end a war?',
    short: 'You offer terms. They sign when they are more tired of the war than your terms hurt.',
    how: ['Press “Offer peace”. In a war the button stands at the top of your Home screen.', 'Choose the borders: as the armies stand, as before the war, or more land.', 'Add demands only if you need them. Each one makes a yes harder.', 'Compare the two bars: their willingness must be longer than what you ask.', 'Not enough? Win another region, wait, or ask for less.'],
    more: ['They grow willing when they lose land or their capital, when soldiers and money run out, and when their people have had enough.', 'A peace between the two leaders of the war ends it for everybody.', 'They may also offer you peace. Then it lies on your Home screen.'],
    watch: ['A long war without movement costs both sides, and usually you more. Taking a little and stopping is a victory.'],
    now: (s, c, geo) => { const w = warsOf(s, c.id)[0]; if (!w) return ['You are at peace.']; const foe = (warSideOf(w, c.id) === 0 ? w.defenders : w.attackers)[0]; if (foe === undefined || !s.countries[foe]?.alive) return []; const e = evaluatePeace(s, geo, c.id, foe, { kind: 'status_quo' }); return [e.accept ? `${upperFirst(inText(s, foe))} would sign a ceasefire on today’s lines.` : `${upperFirst(inText(s, foe))} is not ready yet for a ceasefire on today’s lines: willingness ${Math.round(e.willingness * 100)}, needed ${Number.isFinite(e.required) ? Math.round(e.required * 100) : 'more than ever'}.`]; },
    lesson: 'war', also: ['war', 'plan', 'relations'], find: 'ceasefire surrender terms treaty stop fighting annex demands reparations' },

  // ------------------------------------------------------------------ the game
  { id: 'year', group: 'The game', title: 'What happens in January?',
    short: 'The clock stops. You get a grade for last year, and you decide what the new year is for.',
    how: ['Read the grade and the reasons.', 'Choose one focus. It makes one thing much stronger this year and costs you something else.', `Promise one objective. If you keep it: +${PLEDGE_PC} political capital and +${PLEDGE_APPR} approval. If not: −4 approval.`, 'Sign.'],
    more: ['You are graded against what is normal for your country, not against the richest.', 'You may change the focus once during the year, for 15 political capital.', 'If you skipped it, “Plan the year” waits on your Home screen.'],
    now: (s, c) => [c.focus ? `This year’s focus: ${(focusById(c.focus)?.name ?? '').toLowerCase()}.` : 'This year has no focus yet.', s.plan?.pledge ? `Your promise: ${dot(s.plan.pledge.title)}${s.plan.pledge.done ? ' You have kept it.' : ''}` : 'You have promised nothing this year.'],
    show: { tab: 'goals', sec: 'Objectives', label: 'Show me the objectives' }, lesson: 'first', also: ['next', 'aim', 'capital'], find: 'focus promise pledge grade report annual objective state of the nation' },
  { id: 'modes', group: 'The game', title: 'Sandbox, Legacy, scenarios: which one?',
    short: 'Sandbox: you are the country, and there is no end. Legacy: you are one leader who must win votes. Scenarios: one country, three goals, a last day.',
    how: ['New here? Take the lessons, then a Sandbox with a middle-sized country such as Poland, Spain or Brazil.', 'Want a story with a beginning and an end? Take a scenario. The first goal decides, the other two are extra.', 'Want to be a person, with rivals and elections? Take Legacy.'],
    more: [`In Legacy a term lasts four years. You make promises at the start and are judged by them. The campaign begins ${CAMPAIGN_WEEKS} weeks before the vote. If you lose, you lead the opposition and can come back.`, 'You may hand over parts of the work: in the settings, Economy, Military and Diplomacy can each run on Auto, Guided or Hands-on.'],
    now: (s) => { const g = activeGoals(s).filter((x) => s.goalsDone[x.id] === undefined).length; return [`You play ${s.settings.scenario ? 'a scenario' : s.settings.mode === 'legacy' ? 'Legacy' : 'Sandbox'}, difficulty ${s.settings.difficulty}.${g ? ` ${upperFirst(n(g, 'objective is', 'objectives are'))} open.` : ''}`]; },
    also: ['aim', 'year', 'keys'], find: 'legacy election term scenario difficulty easy hard opposition autopilot minister auto' },
  { id: 'keys', group: 'The game', title: 'Saving, keys and settings',
    short: `The game saves itself${prefs.autosaveMonths > 0 ? ` every ${prefs.autosaveMonths} months of game time` : ' only if you switch it on in the settings'}. ${keyName(prefs.keys.menu)} opens the menu, where you save under a name.`,
    how: [`${keyName(prefs.keys.pause)}: start and stop the clock. 1 to 5: the speed. ${keyName(prefs.keys.step)}: one week.`, `${keyName(prefs.keys.tabOverview)} Home, ${keyName(prefs.keys.tabPolitics)} Politics, ${keyName(prefs.keys.tabGoals)} Goals, ${keyName(prefs.keys.tabEconomy)} Economy, ${keyName(prefs.keys.tabMilitary)} Military, ${keyName(prefs.keys.tabDiplomacy)} Diplomacy.`, `${keyName(prefs.keys.home)}: back to your country. ${keyName(prefs.keys.world)}: the world’s tables and news. ${keyName(prefs.keys.warRoom)}: the war room.`, `${keyName(prefs.keys.quickSave)}: quick save. ${keyName(prefs.keys.quickLoad)}: quick load.`, `${keyName(prefs.keys.help)}: this guide.`],
    more: ['Saves stay in this browser, on this device. With Export in the save screen you get a file you can keep or take elsewhere.', 'In the settings you change the keys, the sound, how large everything is, and when the clock stops by itself.'],
    show: { at: 'button[aria-label="Menu"]', label: 'Show me the menu' }, also: ['time', 'screen', 'modes'], find: 'save load keyboard shortcut settings sound music export autosave' },
];
/** What a page says about this game. (A few countries are written with a full stop at the end: "Antigua & Barb.") */
export const tidy = (t: string) => t.replace(/\.\.(?!\.)/g, '.');
export const nowOf = (p: Page, s: GameState, c: Country, geo: Geo) => (p.now?.(s, c, geo) ?? []).map(tidy);
export const pageById = (id: string | undefined) => PAGES.find((p) => p.id === id);
/** Pages that fit the words typed, best first. */
export function searchPages(q: string): Page[] {
  const w = q.toLowerCase().split(/[^\p{L}\d]+/u).filter((x) => x.length > 1);
  if (!w.length) return [];
  const score = (p: Page) => { const t = p.title.toLowerCase(), k = `${p.short} ${p.find ?? ''}`.toLowerCase(), b = [...p.how, ...(p.more ?? []), ...(p.watch ?? [])].join(' ').toLowerCase(); let v = 0; for (const x of w) { const y = t.includes(x) ? 6 : k.includes(x) ? 3 : b.includes(x) ? 1 : 0; if (!y) return 0; v += y; } return v; };
  return PAGES.map((p) => ({ p, v: score(p) })).filter((x) => x.v > 0).sort((a, b) => b.v - a.v).map((x) => x.p);
}
