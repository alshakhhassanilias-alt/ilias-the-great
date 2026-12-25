/**
 * "What is this?": what every part of the desktop's screen is, in a sentence or two. `SECTIONS` goes by the beginning of a section's title,
 * `THINGS` by selector. `whatIs` walks up from what is under the mouse and takes the first thing it knows.
 * A new section in a tab needs a line here (tested in "round 79").
 */
import type { PageId } from './pages';
import { titleOfSection } from './find';
import { store, type Tab } from '../../state/store';

export interface What { title: string; text: string; page: PageId }
type Row = [title: string, text: string, page: PageId];

/** [the beginning of the title, what it is, the page that tells more] */
export const SECTIONS: Row[] = [
  // home
  ['What needs you', 'Everything that waits for an answer, most pressing first. One button deals with each of them.', 'next'],
  ['Nothing needs you', 'No decision is waiting. Let time run, or use the quiet for something that takes long.', 'next'],
  ['Your people', 'Five citizens of your country. What you decide happens to them.', 'people'],
  ['Your goal', 'Your place in the world, and the next step you are closest to.', 'aim'],
  ['In the news', 'The last things that happened and matter to you. Click one for all the news.', 'screen'],
  ['Who remembers you', 'People and countries that have not forgotten something you did. Some of them will come back.', 'papers'],
  ['More about', 'The rest about your country: rivals, ministers, numbers, and why it is calm or not.', 'screen'],
  ['Your rivals', 'Two leaders who measure themselves against you: the one just above you in the table, and your worst enemy.', 'aim'],
  ['Right now', 'What is going on in your country at this moment.', 'next'],
  ['Cabinet briefing', 'Your ministers, how loyal they are and what they advise. Loyal ministers bring you more political capital.', 'capital'],
  ['Snapshot', 'The most important numbers of this country at a glance.', 'growth'],
  ['Economy by sector', 'What this country lives from: farms, energy, industry or services.', 'growth'],
  ['Why is stability like this?', 'Every reason for calm or unrest, with its number. Begin with the biggest one that pulls it down.', 'stability'],
  ['Main trade partners', 'Who buys the most from this country. Treat them well.', 'treaties'],
  ['Economic history', 'How the economy has gone since the game began.', 'growth'],
  ['Stability history', 'How calm the country has been since the game began.', 'stability'],
  ['Leadership', 'Who leads this country, since when, and what kind of person that is. It decides how they deal with you.', 'relations'],
  ['What they are up to', 'What this government is busy with at the moment.', 'relations'],
  ['Warnings', 'Things in this country that are going wrong.', 'stability'],
  ['Wars', 'The wars this country is fighting.', 'war'],
  ['Selected region', 'The region you clicked: what stands there and what you can build in it.', 'build'],
  ['Your desk', 'Everything that waits for you, most pressing first.', 'next'],
  // politics
  ['What kind of country?', 'Every law answers one of three big questions. Three laws ahead on one side, and your country becomes something, with a strength and a price.', 'laws'],
  ['Your government', 'The groups that govern with you, what each of them wants and until when. Miss it twice and they leave.', 'partners'],
  ['The power base', 'The groups that hold up your rule, what each of them wants and until when.', 'partners'],
  ['Political capital', 'Your power to get things done at home, why it grows, and ways to get more of it.', 'capital'],
  ['Crisis', 'A crisis at home. It comes in stages, and what you choose now decides the next one.', 'papers'],
  ['The factions', 'The six groups in your country, how they feel about you and why.', 'partners'],
  ['Parliament', 'Who holds how many seats. A law needs more than half of the votes.', 'laws'],
  ['The council', 'Who has a say where there is no free parliament.', 'laws'],
  ['Laws', 'The laws you have and those you could pass: what each gives, takes and costs, and how the vote would go.', 'laws'],
  ['The system', 'How your country is ruled. You can change it in three steps, and each of them is a gamble.', 'laws'],
  // goals
  ['Objectives', 'Things worth reaching. Each pays a reward and 6 political capital. New ones appear when you finish.', 'aim'],
  ['Country check-up', 'What is healthy in your country and what is not.', 'next'],
  ['National doctrines', 'A lasting way of doing things, with something good and a catch in each.', 'growth'],
  ['National character', 'What makes this country different from others: its land, its people, its old problems.', 'growth'],
  ['Completed', 'The objectives you have reached.', 'aim'],
  ['Great ambition', 'A goal for decades, in three stages.', 'aim'],
  ['Choose a great ambition', 'A goal for decades, in three stages. Choose what your country should become.', 'aim'],
  ['A new great ambition', 'The last one is done. Choose what comes next.', 'aim'],
  // research
  ['Research', 'What your scientists work on and how far they are.', 'research'],
  ['Choose one', 'The next step of each branch. Click one to see what it brings, then let your scientists begin.', 'research'],
  ['Or switch to', 'The other branches. The work already done stays when you change.', 'research'],
  ['Go faster', 'What makes research quick or slow in your country.', 'research'],
  // economy
  ['Industries', 'Eight industries that compete with the whole world. Expanding one takes months and stays for good.', 'build'],
  ['Megaprojects', 'Great works that take years and change the country. They are paid week by week.', 'build'],
  ['Under construction', 'What is being built now, and when it is ready.', 'build'],
  ['The energy mix', 'Where your power comes from. Too little of it slows the whole economy.', 'build'],
  ['Top-ups', 'Quick fixes: paid and built at once.', 'build'],
  ['Why is the economy moving?', 'Every reason why your economy grows or shrinks, with its number.', 'growth'],
  ['Productive capacity', 'What your economy is made of: people at work, machines, skill and roads.', 'growth'],
  ['Government finances', 'What comes in, what goes out, how long the money lasts and where it went.', 'money'],
  ['Taxes', 'Three sliders. More tax brings more money now, but high rates hurt the economy.', 'money'],
  ['Government spending', 'What you spend each year on schools, roads, industry, research and secret services.', 'money'],
  ['Borrowing and repayment', 'Borrow money, or pay debt back when you have some to spare.', 'money'],
  ['Trade & resources', 'What you sell and buy, and whether you have enough energy and food.', 'growth'],
  ['World economy', 'How the whole world is doing, and how likely a bad year is.', 'growth'],
  ['Trends', 'Your most important numbers over time.', 'growth'],
  // military
  ['Forces', 'Your soldiers, tanks, aircraft and ships, and how strong all of it is together.', 'army'],
  ['Military budget', 'How much of the economy goes to the army every year. It pays the soldiers and keeps the equipment new.', 'army'],
  ['Raise & equip forces', 'Recruit soldiers and buy equipment. It works at once and is paid at once.', 'army'],
  ['Peace treaty obligations', 'What an old peace still forbids or demands.', 'peace'],
  ['Army groups', 'Several armies that you order about yourself. Without them your generals do it.', 'plan'],
  ['Weapons programmes', 'New kinds of weapons. They take time and money and change how you fight for good.', 'army'],
  ['If it came to war', 'How things would go if you fought this country.', 'war'],
  ['War diary', 'What has happened in this war, latest first.', 'war'],
  ['Active offensives', 'Where armies are attacking right now.', 'war'],
  ['Where you attack', 'Your attacks, how they are going and what makes them easy or hard.', 'plan'],
  ['Strikes and commitment', 'How much of the army attacks, and strikes from the air.', 'war'],
  ['Operations', 'How much of the army attacks, and strikes from the air.', 'war'],
  ['Home front', 'How many people at home still support this war, and what you can do about it.', 'war'],
  ['Supply lines', 'Whether food and shells reach your soldiers. The further from home, the less arrives.', 'war'],
  ['High command', 'Your generals. Each is good at something. They learn by fighting.', 'war'],
  ['War', 'The war between you and this country, and the way to the peace talks.', 'peace'],
  // diplomacy
  ['Your sphere of influence', 'The countries that listen to you more than to anybody else. They make you stronger.', 'influence'],
  ['Your place in the world', 'Which great camp you belong to, and where you are drifting.', 'relations'],
  ['How the world sees you', 'What the leaders of the world think of your record: whether you keep your word, help or attack.', 'relations'],
  ['Change course', 'Move your country toward another camp, step by step. Old friends will not like it.', 'relations'],
  ['Course', 'The change of course you have begun, step by step.', 'relations'],
  ['Alliances & treaties', 'Every treaty you have signed, and with whom.', 'treaties'],
  ['Organisations', 'The alliances, unions and clubs you belong to or could join.', 'treaties'],
  ['Sanctions', 'Who has closed their markets to you, and to whom you have closed yours.', 'relations'],
  ['Your rivalry', 'An old quarrel between you and this country: what it is about, how hot it is, what you can do.', 'danger'],
  ['Rivalries', 'The old quarrels of the world, and which of them are hot.', 'danger'],
  ['A stand-off', 'A quarrel that could become a war. You see the reasons for and against, and what you can do.', 'danger'],
  ['Stand-offs', 'Quarrels that could become a war. You see the reasons for and against, and what you can do.', 'danger'],
  ['Relations', 'How this country feels about you, from −100 to +100, and every reason for it.', 'relations'],
  ['Reconciliation', 'A way out of an old enmity, step by step.', 'relations'],
  ['Agreements', 'The treaties you could have with this country. Press Negotiate to sit down with them.', 'treaties'],
  ['Pending offers', 'What this country has offered you.', 'treaties'],
  ['Their outlook', 'What this government wants in the world and whom it trusts.', 'relations'],
  ['Influence', 'How much this country listens to you, compared with others, and ways to change that.', 'influence'],
  ['Statecraft', 'Bigger moves: gifts, guarantees, pressure, a change of their course.', 'relations'],
  ['Economic pressure', 'Sanctions and an embargo. They hurt this country, and you a little too.', 'relations'],
  ['Trade weapons', 'Tariffs and export bans against this country. They can hit back.', 'relations'],
  ['Covert operations', 'What your secret service could do there. If it is found out, everybody hears of it.', 'influence'],
  ['Standing', 'This country’s place in the world.', 'relations'],
  ['How it is run', 'The laws of this country, and what they mean for you.', 'laws'],
  ['The person', 'Who leads this country and what you know about them. You can meet them.', 'relations'],
];
/** [selector, title, what it is, the page that tells more] */
export const THINGS: [string, ...Row][] = [
  ['.race-kpi', 'Your place in the world', 'All countries in one table, by economy, army and influence. Click it to see the table.', 'aim'],
  ['.pc-kpi', 'Political capital', 'Your power to get things done at home. It grows a little every week, and laws and deals cost some.', 'capital'],
  ['.ws-kpi', 'War support', 'How many people at home still want this war. When it falls, soldiers fight worse and the streets get restless.', 'war'],
  ['.kpis', 'The numbers at the top', 'What you should always have in view.', 'screen'],
  ['.who', 'Your country and the date', 'Click the name to come back to your country from anywhere.', 'screen'],
  ['.topbtns button[aria-label^="World"]', 'World', 'The table of power, all wars, all news and the history of the world.', 'aim'],
  ['.topbtns button[aria-label^="Mute"], .topbtns button[aria-label^="Turn sound"]', 'Sound', 'Switches music and sounds off and on.', 'keys'],
  ['.topbtns button[aria-label="Menu"]', 'Menu', 'Save, load, settings and this guide.', 'keys'],
  ['.topbtns .guide-btn', 'Guide', 'The lessons, and an answer to every question about the game.', 'next'],
  ['.topbtns .what-btn', 'What is this?', 'What you are using now: point at something and it is explained.', 'screen'],
  ['.timebox', 'The clock', 'Start, stop and speed. One step is one week.', 'time'],
  ['.mm-pick, .legend', 'What the map shows', 'Change what the colours mean: alliances, who likes you, wealth, strength or calm.', 'screen'],
  ['.pl-btn', 'Your war plan', 'Draw on the map where your army attacks and which line it holds.', 'plan'],
  ['.map-zoom', 'Zoom', 'Closer, further away, and back to your country. The mouse wheel does the same.', 'screen'],
  ['.cmd', 'Give an order in your own words', 'Write what you want, for example “offer Spain a trade deal”. Your cabinet turns it into an action, or tells you why not.', 'screen'],
  ['.notes-col', 'Notices', 'Short news about you. Click one to read more, or let it go.', 'papers'],
  ['.war-strip', 'Your war', 'How your war is going, in one line, and the way to the war room.', 'war'],
  ['.papers', 'A paper for you', 'Somebody wants an answer. What each answer does is written under it.', 'papers'],
  ['.war-brief', 'Your war', 'How it stands, who is stepping in, and what you can do next.', 'war'],
  ['.build-tabs', 'What you can build', 'Industries take months, megaprojects take years, development gives small steps.', 'build'],
  ['.side .tabs', 'The tabs', 'Seven sides of your country. For another country you see fewer.', 'screen'],
  ['.learn-home', 'Your lessons', 'Seven short lessons. Each takes a few minutes, and you do everything yourself.', 'next'],
  ['.side-head', 'The country you are looking at', 'Click another one on the map to read about it.', 'screen'],
  ['.map-area', 'The map', 'Every country of the world. What is yours is in the light. Click one to read about it, drag to move, turn the wheel to zoom.', 'screen'],
];
/** sections whose title is different in every game: known by what is in them */
const INSIDE: [string, ...Row][] = [
  ['.story-card', 'The story of your country', 'A long story in several acts. What you choose in it decides how it ends.', 'aim'],
  ['.path-intro', 'Your national path', 'Steps that fit your country. Each one done opens the next.', 'aim'],
  ['.scen-panel', 'Your scenario', 'Three goals and a last day. The first goal decides whether you win.', 'modes'],
  ['.war-panel, .wp-acts', 'Your war', 'How it stands, who is stepping in, and what you can do next.', 'war'],
];
const KPI: Record<string, Row> = {
  Treasury: ['Treasury', 'The cash you hold today. Below it: what is left over or missing in a year. If it runs dry, you borrow.', 'money'],
  Stability: ['Stability', 'How calm your country is, from 0 to 100. Below 60 the economy begins to suffer.', 'stability'],
};
const TABS: Record<Tab, Row> = {
  overview: ['Home', 'What needs you, your people, your goal and the news.', 'next'], politics: ['Politics', 'Who governs with you, your political capital and the laws.', 'partners'],
  goals: ['Goals', 'Things worth reaching, and what each of them pays.', 'aim'], research: ['Research', 'What your scientists work on.', 'research'], economy: ['Economy', 'What you build, and the money of the state.', 'money'],
  military: ['Military', 'Your army in peace and in war.', 'army'], diplomacy: ['Diplomacy', 'Treaties, friends, rivals and influence.', 'relations'],
};
/** the page a tab's "How this works" opens */
export const pageOfTab = (t: Tab, mine: boolean): PageId => (mine ? TABS[t][2] : t === 'diplomacy' || t === 'overview' ? 'relations' : t === 'military' ? 'danger' : TABS[t][2]);
const row = (r: Row): What => ({ title: r[0], text: r[1], page: r[2] });
export function explainSection(title: string): What | null {
  const hit = SECTIONS.filter((r) => title.toLowerCase().startsWith(r[0].toLowerCase())).sort((a, b) => b[0].length - a[0].length)[0];
  return hit ? { title: title.length < 40 ? title : hit[0], text: hit[1], page: hit[2] } : null;
}
/** The nearest thing around `e` that has an explanation, and the box it takes on the screen. */
export function whatIs(e: Element | null): { el: Element; what: What } | null {
  for (let x = e; x && x !== document.body; x = x.parentElement) {
    if (x.matches('.kpi')) { const k = KPI[x.querySelector('label')?.textContent ?? '']; if (k) return { el: x, what: row(k) }; }
    if (x.matches('.tabs button')) { const t = (Object.keys(TABS) as Tab[]).find((k) => x!.textContent?.includes(TABS[k][0]) || (k === 'overview' && x!.textContent?.includes('Overview'))); if (t) return { el: x, what: row(TABS[t]) }; }
    for (const t of THINGS) if (x.matches(t[0])) return { el: x, what: row([t[1], t[2], t[3]]) };
    if (x.matches('.section')) { const w = explainSection(titleOfSection(x)); if (w) return { el: x, what: w }; for (const t of INSIDE) if (x.querySelector(t[0])) return { el: x, what: row([t[1], t[2], t[3]]) }; }
    if (x.matches('.side-body')) return { el: x, what: row(TABS[store.tab]) };
  }
  return null;
}
