/**
 * The people. Five ordinary citizens, each with a name, a face, a town and a job, live in your country while you govern
 * it. They are not a statistic and give no bonus: they are what your decisions look like from below.
 *
 *   every few weeks    something happens to one of them (`BEATS` in lives.ts), and the country is usually the reason
 *   once a quarter     you can go and see one (`actVisit`): what they tell you is the thing that is really worst for them
 *   a promise          you can promise to put it right: a real number and a real date, checked every week
 *   now and then       one of them needs an answer from you (`PEOPLE_CARDS`, peoplecards.ts), and lives with it
 *
 * What happens to them is kept (`life`), so that after ten years you can read a whole life. Somebody who dies makes room for somebody new.
 */
import type { Geo } from './geo';
import type { Country, GameState, ProvId } from './types';
import { TICKS_PER_YEAR, START_YEAR } from './types';
import { hash01, nextRand } from './rng';
import { clamp } from './util';
import { nationalName, isFemaleName } from './names';
import { hasTown, placeName } from './places';
import { inText, logEvent, upperFirst } from './log';
import { alliesOf, enemiesOf, isAtWar, warsOf } from './relations';
import { leagueOf } from './league';
import { openClashes, waysOf } from './charter';
import { areNeighbors } from './diplomacy';
import { geoRefGet } from './geoRef';
import { BEATS, type Beat, type L } from './lives';
import { hasLaw } from './domestic';
import { inOffice } from './legacy';
import { pushInbox } from './events';
import { PERSON_CARDS } from './peoplecards';

export type Role = 'baker' | 'worker' | 'nurse' | 'farmer' | 'student' | 'driver' | 'teacher';
export interface Line { t: number; text: string; why?: string; up: number; id?: string }
export interface Pledge { k: WishId; goal: number; from: number; by: number; made: number; held: number }
export interface Person {
  id: number; role: Role; name: string; f: boolean; /** year of birth */ born: number; home: ProvId;
  kid: string; kidf: boolean; kidborn: number;
  mood: number; flags: string[]; life: Line[]; /** when each thing last happened */ last: Record<string, number>;
  promise?: Pledge;
}
export interface People {
  who: number; seq: number; next: number; /** the next time one of them needs you */ card: number; /** when you last went to see somebody */ visit?: number;
  list: Person[]; /** how things were half a year ago, and a year ago */ snap: Snap[]; /** how often, and when last, each thing has been told in this country */ told: Record<string, [number, number]>;
  /** what you were told on your visits */ heard?: Record<string, number>;
}
interface Snap { t: number; infl: number; un: number; gdp: number; hurt: number; vat: number; tax: number; care: number }
const LIFE_MAX = 24, VISIT_GAP = 12, NEW = ['driver', 'teacher', 'student', 'baker', 'worker', 'nurse', 'farmer'] as Role[];

const year = (s: GameState) => START_YEAR + s.tick / TICKS_PER_YEAR;
export const ageOf = (s: GameState, p: Person) => Math.floor(year(s) - p.born);
export const firstName = (p: Person) => p.name.split(' ')[0];
export const has = (p: Person, f: string) => p.flags.includes(f);
const flag = (p: Person, f: string) => { if (!has(p, f)) p.flags = [...p.flags, f]; };
const unflag = (p: Person, f: string) => { p.flags = p.flags.filter((x) => x !== f); };
export { flag, unflag };
export const personById = (s: GameState, id: number) => s.people?.list.find((p) => p.id === id);
/** How somebody is, in a word. */
export const moodWord = (p: Person) => (has(p, 'dead') ? 'has died' : p.mood >= 75 ? 'happy' : p.mood >= 55 ? 'content' : p.mood >= 38 ? 'worried' : p.mood >= 20 ? 'bitter' : 'broken');

// ------------------------------------------------------------------ who they are
const AGES: Record<Role, [number, number]> = { baker: [44, 14], worker: [39, 12], nurse: [33, 12], farmer: [46, 14], student: [18, 2], driver: [36, 18], teacher: [71, 6] };
function create(s: GameState, geo: Geo | null, role: Role, id: number, taken: Person[]): Person {
  const c = s.countries[s.player], r = (k: string) => hash01('person', s.settings.seed, s.player, role, id, k);
  // half of them are women, whatever the government thinks of that
  const women = taken.filter((p) => p.f).length, female = women * 2 < taken.length || (women * 2 === taken.length && r('sex') < 0.5);
  const nat = { name: c.name, region: c.region, gov: c.gov }, used = new Set(taken.flatMap((p) => [...p.name.split(' '), p.kid]));
  // (no two of them share a first name, a family name or a child's name: one reads these lines for ten years)
  const draw = (woman: boolean, k: string, own: string[]) => { let n = ''; for (let i = 0; i < 24; i++) { n = nationalName(nat, woman ? 0 : 0.999, r(k + i), r(`last${k}${i}`)); if (!n.split(' ').some((x) => used.has(x) || own.includes(x))) break; } return n; };
  const name = draw(female, 'me', []), kidf = r('kidsex') < 0.5, kid = draw(kidf, 'kid', name.split(' ')).split(' ')[0];
  const [a, b] = AGES[role], age = a + Math.floor(b * r('age')), kidage = role === 'nurse' ? 6 + Math.floor(5 * r('kidage')) : 12 + Math.floor(7 * r('kidage'));
  return { id, role, name, f: isFemaleName(name), born: year(s) - age - r('month'), home: homeFor(s, geo, role, r('home'), taken), kid, kidf, kidborn: year(s) - Math.min(kidage, age - 19) - r('kidmonth'), mood: 55 + Math.round(14 * r('mood')), flags: [], life: [], last: {} };
}
function homeFor(s: GameState, geo: Geo | null, role: Role, r: number, taken: Person[]): ProvId {
  const c = s.countries[s.player], used = new Set(taken.map((p) => p.home));
  // (their own country's land; not two of them in one town, as long as there are enough towns)
  const own = c.provinces.filter((q) => s.core[q] === c.id), land = own.length ? own : c.provinces, towns = land.filter(hasTown), all = towns.length ? towns : land, free = all.filter((q) => !used.has(q)), pool = free.length ? free : all;
  if (role === 'farmer' && geo) { const edge = pool.filter((q) => q !== c.capital && geo.adj[q].some((x) => s.owner[x] !== c.id && s.owner[x] >= 0)); if (edge.length) return edge[Math.floor(r * edge.length)]; }
  if (role === 'student' && pool.includes(c.capital)) return c.capital;
  const p = pool.filter((q) => q !== c.capital && !/hinterland|outskirts|rural|interior|coast$/i.test(placeName(q)));
  return (p.length ? p : pool)[Math.floor(r * (p.length || pool.length))] ?? c.capital;
}
/** Somebody for a card that is opened without them (never in a real game). */
export function anybody(s: GameState): Person { return s.people?.list[0] ?? create(s, geoRefGet(), 'baker', 0, []); }

// ------------------------------------------------------------------ what they see of the country
let nearKey = '', nearIs = '';
/** A neighbour that is fighting on its own soil, in a war that is not yours. */
function near(s: GameState, geo: Geo | null, c: Country): string {
  if (!geo) return '';
  const key = `${s.settings.seed}:${s.tick}:${c.id}`;
  if (key === nearKey) return nearIs;
  const next = new Set<number>(); for (const q of c.provinces) for (const x of geo.adj[q]) if (s.owner[x] >= 0 && s.owner[x] !== c.id) next.add(s.owner[x]);
  const w = s.wars.find((y) => !y.attackers.includes(c.id) && !y.defenders.includes(c.id) && y.defenders.some((d) => next.has(d)));
  nearKey = key; return (nearIs = w ? inText(s, w.defenders.find((d) => next.has(d))!) : '');
}
const snapNow = (s: GameState, c: Country): Snap => ({ t: s.tick, infl: c.eco.inflation, un: c.eco.unemployment, gdp: c.eco.realGdp / c.eco.pop, hurt: c.mil.casualties, vat: c.budget.taxVat, tax: c.budget.taxIncome, care: c.budget.social });
export function lookAt(s: GameState, geo: Geo | null, p: Person): L {
  const c = s.countries[s.player], E = c.eco, was = s.people?.snap.at(-1), old = s.people?.snap[0], now = snapNow(s, c);
  const n = firstName(p), kage = Math.floor(year(s) - p.kidborn), w = warsOf(s, c.id)[0], foe = enemiesOf(s, c.id)[0], o = s.owner[p.home], lost = o !== c.id && o >= 0;
  const yrs = old ? Math.max(0.25, (s.tick - old.t) / 52) : 1, month = Math.floor((s.tick % 52) / 4.34);
  return {
    p, n, he: p.f ? 'she' : 'he', He: p.f ? 'She' : 'He', him: p.f ? 'her' : 'him', his: p.f ? 'her' : 'his', His: p.f ? 'Her' : 'His', age: ageOf(s, p),
    at: placeName(p.home), cap: placeName(c.capital), kid: p.kid, son: p.kidf ? 'daughter' : 'son', khe: p.kidf ? 'she' : 'he', Khe: p.kidf ? 'She' : 'He', khim: p.kidf ? 'her' : 'him', khis: p.kidf ? 'her' : 'his', kage,
    infl: Math.round(100 * E.inflation), un: Math.round(100 * E.unemployment), inflWas: 100 * (was?.infl ?? E.inflation), unWas: 100 * (was?.un ?? E.unemployment),
    grow: old && s.tick - old.t >= 20 ? Math.round(100 * (Math.pow(now.gdp / old.gdp, 1 / yrs) - 1)) : 0,
    stab: E.stability, tech: E.tech, infra: E.infra, dark: 100 * E.energyUnmet, hungry: 100 * E.foodUnmet, trade: 100 * E.sanctionShare,
    war: isAtWar(s, c.id), warYears: w ? (s.tick - w.start) / 52 : 0, foe: foe === undefined ? '' : inText(s, foe), mob: c.mob ?? 0,
    hurt: was ? 100 * (c.mil.casualties - was.hurt) / Math.max(1000, c.mil.troops) : 0, plague: s.crisis?.id === 'pandemic',
    vat: old ? 100 * (c.budget.taxVat - old.vat) : 0, tax: old ? 100 * (c.budget.taxIncome - old.tax) : 0, care: old ? 100 * (c.budget.social - old.care) : 0, arms: +(100 * c.budget.military).toFixed(1),
    pact: upperFirst(leagueOf(s)?.name ?? ''), shut: leagueOf(s)?.shut !== undefined, way: (id) => waysOf(c).some((w) => w.id === id), clash: openClashes(c).length,
    next: (id) => { const x = s.countries.find((y) => y.alive && s.tick - (s.stats[`became:${y.id}:${id}`] ?? -999) < 60 && waysOf(y).some((v) => v.id === id) && !!geo && areNeighbors(s, geo, c.id, y.id)); return x ? inText(s, x.id) : ''; },
    near: near(s, geo, c), ally: (() => { const l = alliesOf(s, c.id); return l.length ? inText(s, l[Math.floor(hash01('ally', p.id, s.settings.seed) * l.length)]) : ''; })(),
    lost, under: lost ? inText(s, o) : '', front: !!geo && !!w && geo.adj[p.home].some((q) => s.owner[q] === foe),
    law: (id) => { const l = c.politics?.laws.find((y) => y.id === id); return l ? s.tick - l.since : -1; },
    season: month < 2 || month > 10 ? 'winter' : month < 5 ? 'spring' : month < 8 ? 'summer' : 'autumn', has: (f) => has(p, f),
  };
}

// ------------------------------------------------------------------ things that are wrong, and what you can promise
export type WishId = 'prices' | 'jobs' | 'power' | 'peace' | 'calm' | 'roads' | 'doctor' | 'growth' | 'wage' | 'graft' | 'farm' | 'green' | 'press' | 'police' | 'service';
interface Wish {
  id: WishId; /** how bad it is for them (0..) */ bad: (x: L, s: GameState, c: Country) => number;
  /** what they tell you, over the table */ says: ((x: L) => string)[];
  now: (s: GameState, c: Country) => number; goal: (s: GameState, c: Country) => number; /** is a value good enough? */ ok: (v: number, goal: number) => boolean;
  /** "Promise him ..." and the line on the home screen */ ask: (goal: number) => string; state: (v: number) => string; weeks: number;
}
const pct = (v: number) => `${+v.toFixed(1)}%`;
const lawWish = (id: WishId, law: string, bad: Wish['bad'], says: Wish['says'], ask: string, gone = false): Wish => ({
  id, weeks: 78, bad: (x, s, c) => (hasLaw(c, law) === gone ? bad(x, s, c) : 0), says, now: (_s, c) => (hasLaw(c, law) ? 1 : 0), goal: () => (gone ? 0 : 1), ok: (v, g) => v === g, ask: () => ask, state: (v) => (v === 1 ? 'the law is in force' : gone ? 'the law is gone' : 'there is no such law yet'),
});
const is = (x: L, ...r: Role[]) => r.includes(x.p.role);
export const WISHES: Wish[] = [
  { id: 'peace', weeks: 52, bad: (x) => (x.war ? 60 + (x.has('kidarmy') ? 40 : 0) : 0), says: [(x) => (x.has('kidarmy') ? `There is one question. “When is ${x.kid} coming home?”` : `There is one question, and it takes a long time to come. “When does it stop?”`), (x) => `${x.n} has cut the map of the front out of the newspaper, every day, and laid them on top of each other. “Show me,” ${x.he} says, “where it has moved.”`],
    now: (s, c) => (isAtWar(s, c.id) ? 1 : 0), goal: () => 0, ok: (v) => v === 0, ask: () => 'the war will be over', state: (v) => (v ? 'you are still at war' : 'you are at peace') },
  { id: 'prices', weeks: 65, bad: (x) => Math.max(0, 9 * (x.infl - 5)), says: [(x) => `“Everything costs ${x.infl}% more than last year,” ${x.he} says. “I do not. I cost the same.”`, (x) => `${x.n} has kept every receipt of the year, and lays them end to end across the floor. You have to step over the summer to get to the door.`],
    now: (_s, c) => 100 * c.eco.inflation, goal: (_s, c) => Math.max(3, Math.round(60 * c.eco.inflation)), ok: (v, g) => v <= g, ask: (g) => `prices will rise by less than ${g}% a year`, state: (v) => `prices +${pct(v)} a year` },
  { id: 'jobs', weeks: 78, bad: (x) => (x.un < 5 ? 0 : Math.max(0, 8 * (x.un - 6)) + (x.has('out') ? 35 : 0)), says: [(x) => (x.has('out') ? `“I do not need money,” ${x.he} says. “I need somewhere to be at seven in the morning.”` : `“Count the doors in this street,” ${x.he} says. “Behind every ${x.un >= 15 ? 'sixth' : x.un >= 9 ? 'tenth' : 'fifteenth'} one somebody is at home who should be at work.”`), (x) => `“My sister’s boy has a diploma,” ${x.he} says. “It is framed. He sits under it.”`],
    now: (_s, c) => 100 * c.eco.unemployment, goal: (_s, c) => +(100 * c.eco.unemployment - Math.max(0.6, 12 * c.eco.unemployment)).toFixed(1), ok: (v, g) => v <= g, ask: (g) => `fewer than ${g}% will be without work`, state: (v) => `${pct(v)} without work` },
  { id: 'power', weeks: 78, bad: (x) => 9 * Math.max(0, x.dark - 1.5), says: [(x) => `The light goes out twice while you are there. ${x.n} does not stop talking, and hands you a candle without looking.`],
    now: (_s, c) => 100 * c.eco.energyUnmet, goal: () => 1, ok: (v, g) => v <= g, ask: () => 'the lights will stay on', state: (v) => `${pct(v)} of the power is missing` },
  { id: 'calm', weeks: 65, bad: (x) => Math.max(0, 2.2 * (50 - x.stab)), says: [(x) => `“I do not go out after dark any more,” ${x.he} says. “I used to like the dark.”`, (x) => `There is a new lock on the door, and another one above it. ${x.n} needs a while to let you in, and longer to let you out.`],
    now: (_s, c) => c.eco.stability, goal: (_s, c) => Math.min(80, Math.round(c.eco.stability + 8)), ok: (v, g) => v >= g, ask: (g) => `the streets will be quiet again: stability ${g}`, state: (v) => `stability ${Math.round(v)}` },
  { id: 'roads', weeks: 78, bad: (x) => Math.max(0, 0.7 * (56 - x.infra)) + (x.infra < 62 && is(x, 'farmer', 'driver') ? 9 : 0), says: [(x) => `“You came by car,” ${x.he} says. “Then you have seen the road.” You have. You also felt it.`, (x) => `“The bridge has a sign on it,” ${x.he} says. “It says that one crosses it at one’s own risk. So what am I paying for?”`],
    now: (_s, c) => c.eco.infra, goal: (_s, c) => Math.min(100, Math.round(c.eco.infra + 3)), ok: (v, g) => v >= g, ask: (g) => `the roads and railways will be better: infrastructure ${g}`, state: (v) => `infrastructure ${v.toFixed(1)}` },
  lawWish('doctor', 'healthcare', (x) => 14 + (is(x, 'nurse') ? 14 : 0) + (x.has('ill') ? 25 : 0), [(x) => (x.has('ill') ? `“The tablets cost more than the rent,” ${x.he} says, and shows you both bills. ${x.He} takes half a tablet a day.` : `“The woman next door is ill,” ${x.he} says. “She knows it. She does not go, because she also knows what it costs.”`), (x) => `“I had a tooth out,” ${x.he} says. “Then I had the bill. If I had seen the bill first, I would still have the tooth.”`, (x) => `There is a tin on the shelf with a slot in it. “That is for the hospital,” ${x.n} says. “Nobody is ill. It is for when somebody is.”`], 'a doctor will be free for everybody, by law'),
  lawWish('wage', 'min_wage', (x) => (is(x, 'worker', 'driver') ? 15 : 5) + Math.max(0, x.infl - 4), [(x) => `“There is a man here who works on two jobs,” ${x.he} says. “He asked me the other day which one he was at.”`, (x) => `“An hour of my work is a coffee and a half,” ${x.he} says. “I have worked it out. The half annoys me most.”`, (x) => `“The girl at the till takes home the bread that nobody bought,” ${x.he} says. “She thinks that nobody has noticed.”`], 'the minimum wage will rise, by law'),
  lawWish('graft', 'anti_graft', (x) => (is(x, 'baker', 'teacher') ? 14 : 8), [(x) => `“The inspector comes on the first of the month,” ${x.he} says. “He does not inspect anything. He likes the drawer by the window.”`, (x) => `“My nephew got the building permit in a week,” ${x.he} says. “The neighbour has been waiting for two years. The neighbour is honest.”`, (x) => `“Do you know what a place in the good school costs?” ${x.he} asks. “It costs nothing. It says so on the door. The envelope is extra.”`], 'an agency will go after corruption, by law'),
  lawWish('farm', 'farm_aid', (x) => (is(x, 'farmer') ? 17 : 0), [(x) => `“My father left me the farm,” ${x.he} says. “The bank has been very kind about it. It lets me live here.”`, (x) => `“For the milk I get what the bottle costs,” ${x.he} says. “I have thought about selling the bottles.”`, (x) => `“There used to be nineteen farms in this valley,” ${x.he} says. “Now there are four, and a man who photographs barns.”`], 'farmers will get support, by law'),
  lawWish('green', 'green_deal', (x) => (is(x, 'student') ? 13 : is(x, 'teacher') ? 7 : 3), [(x) => `“When you retire, I will be ${x.age + 20},” ${x.he} says. “What will the summers be like then? Roughly. In degrees.”`, (x) => `“My grandfather skated on the river every winter,” ${x.he} says. “I have the skates. I have never needed them.”`, (x) => `${x.n} draws a finger along the window sill, and shows it to you. It is black. “That is since Sunday,” ${x.he} says.`], 'the coal plants will close, by law'),
  lawWish('press', 'press_law', (x) => (is(x, 'student', 'teacher') ? 26 : 8), [(x) => `“I read the newspaper every day,” ${x.he} says. “I read it as one reads a letter that somebody else has opened first.”`, (x) => `“There was a page missing on Tuesday,” ${x.he} says. “They had not even changed the numbers. One went from three to six.”`, (x) => `“I tell my friends the news by telephone now,” ${x.he} says. “We call it the weather. There has been a great deal of weather.”`], 'the media law will be repealed', true),
  lawWish('police', 'police', (x) => (is(x, 'student') ? 25 : 8), [(x) => `“They have been here,” ${x.he} says. “They were polite. They knew the name of my cat.”`, (x) => `“There is a man who has been reading the same newspaper opposite our door since March,” ${x.he} says. “I bring him the new one now.”`, (x) => `${x.n} turns up the radio before ${x.he} answers. “It is a habit,” ${x.he} says. “I do not even know any secrets.”`], 'the police powers will be repealed', true),
  lawWish('service', 'conscription', (x) => (is(x, 'student') ? 24 : x.kage >= 13 && x.kage <= 19 && !x.has('kiddead') && !is(x, 'teacher') ? 20 : 6), [(x) => (is(x, 'student') ? `“One year,” ${x.he} says. “I would give you ten. But I should like to be asked.”` : `“${x.kid} is ${x.kage},” ${x.he} says, and looks at you, and waits until you have worked it out.`), (x) => `“They learn to make beds,” ${x.he} says. “That is good. I only wonder why one needs a rifle for it.”`], 'nobody will be made to serve in the army, by law', true),
  { id: 'growth', weeks: 78, bad: () => 6, says: [(x) => (is(x, 'student') ? `“I have nothing to complain about,” ${x.he} says. “That is what worries me. My parents said the same, and look at them.”` : x.has('kiddead') || is(x, 'teacher') ? `“I need nothing,” ${x.he} says. “Do something for the ones who are twenty now.”`
      : x.p.mood >= 60 ? `“I have nothing to complain about,” ${x.he} says, and thinks about it for a while. “Only that ${x.kid} should have it a little better than I did.”` : `“It is not bad,” ${x.he} says. “It is only always the same. ${x.kid} asks me whether it will ever be more than this.”`), (x) => `“Do you know what I would like?” ${x.he} says. “To buy something without turning it over first, to see what is on the label.”`, (x) => `“My grandfather bought a house with what I pay for a kitchen,” ${x.he} says. “He was not even good at his job.”`],
    now: (s, c) => 100 * (c.eco.realGdp / c.eco.pop) / Math.max(1, s.stats[`peopleBase:${c.id}`] ?? c.eco.realGdp / c.eco.pop) - 100, goal: () => 3, ok: (v, g) => v >= g, ask: (g) => `people will be ${g}% better off`, state: (v) => `people are ${pct(Math.abs(v))} ${v < 0 ? 'worse' : 'better'} off than on that day` },
];
/** What they say about it, the first time and later: they remember that they have told you, and what you answered. */
export function sayWish(s: GameState, p: Person, x: L, w: Wish): string {
  const n = p.last[`said_${w.id}`] ?? 0, broke = p.last[`broke_${w.id}`];
  if (broke !== undefined) return [`“You promised me something once,” ${x.he} says. ${x.He} says it without any anger, as one mentions a date. “I still have the page of the calendar.”`, `“I am not going to say it again,” ${x.he} says. “You know what it is. You wrote it down yourself.”`][n % 2];
  // (three different things to say, spread over the five of them, and then only this)
  if (n >= 2 || (n >= 1 && w.id !== 'growth' && w.says.length < 2)) return [`“It is the same as last time,” ${x.he} says. “I could have sent you a card.” Then ${x.he} tells you once more.`, `“Shall I say it, or will you?” ${x.he} asks. You say it. ${x.He} nods.`][n % 2];
  return w.says[((s.people?.told[`w_${w.id}`]?.[0] ?? 1) - 1) % w.says.length](x);
}
export const wishById = (id: string) => WISHES.find((w) => w.id === id)!;
/** What is worst for this person now. */
export function wishOf(s: GameState, geo: Geo | null, p: Person): Wish {
  const x = lookAt(s, geo, p), c = s.countries[s.player];
  const open = new Set(s.people?.list.filter((q) => q.promise).map((q) => q.promise!.k)); // (nobody is promised what somebody else already is)
  // (what you have already been told this year or last weighs less: the next one has something else to say)
  const stale = (w: Wish) => { const t = s.people?.heard?.[w.id]; return t === undefined ? 0 : Math.max(0, 16 - (s.tick - t) / 8); };
  const l = WISHES.map((w) => ({ w, b: w.bad(x, s, c) - (w.id === 'growth' ? 0 : stale(w)) })).filter(({ w, b }) => b > 0 && (w.id === 'growth' || (!open.has(w.id) && !w.ok(w.now(s, c), w.goal(s, c)))));
  return l.reduce((a, b) => (b.b > a.b ? b : a), { w: wishById('growth'), b: -1 }).w;
}
export const KEPT = { appr: 3, stab: 2 }, BROKE = { appr: -3, stab: -2 };
export function promiseTo(s: GameState, p: Person, k: WishId) {
  const c = s.countries[s.player], w = wishById(k);
  if (k === 'growth') s.stats[`peopleBase:${c.id}`] = c.eco.realGdp / c.eco.pop;
  p.promise = { k, goal: w.goal(s, c), from: w.now(s, c), by: s.tick + w.weeks, made: s.tick, held: 0 };
}
/** Where a promise stands: 0..1, and in words. */
export function promiseState(s: GameState, p: Person): { ask: string; now: string; share: number; left: number } | null {
  const q = p.promise; if (!q) return null;
  const c = s.countries[s.player], w = wishById(q.k), v = w.now(s, c);
  return { ask: w.ask(q.goal), now: w.state(v), share: w.ok(v, q.goal) ? 1 : clamp((v - q.from) / (q.goal - q.from || 1), 0, 0.97), left: q.by - s.tick };
}
function stepPromise(s: GameState, geo: Geo, p: Person) {
  const q = p.promise; if (!q) return;
  const c = s.countries[s.player], w = wishById(q.k), x = lookAt(s, geo, p);
  const word = `You had told ${x.n}: “${upperFirst(w.ask(q.goal))}.”`;
  const nth = (s.people!.told.kept?.[0] ?? p.id) % 3, count = () => { s.people!.told.kept = [(s.people!.told.kept?.[0] ?? p.id) + 1, s.tick]; };
  q.held = w.ok(w.now(s, c), q.goal) ? q.held + 1 : 0;
  // (it has to last: a good week is not a promise kept)
  if (q.held >= 6) {
    delete p.promise; count();
    s.stats.apprBoost = (s.stats.apprBoost ?? 0) + KEPT.appr; c.eco.stability = clamp(c.eco.stability + KEPT.stab, 0, 100);
    tell(s, p, `${word} ${[`${x.He} rings the ministry, to say that it is true. Nobody there knows what to do with a call like that.`, `${x.He} has cut the page out of the calendar, and hung it in the kitchen.`, `It is true. ${x.He} tells everybody, and then waits for a moment, in case somebody says that ${x.he} is making it up.`][nth]}`, 'Your promise', 26, 'kept');
    logEvent(s, `You kept your word to ${p.name} in ${x.at}, and the whole town knows it (${w.state(w.now(s, c))}).`, 'info', [c.id], true, { prov: p.home, story: `person:${p.id}` });
  } else if (s.tick >= q.by) {
    delete p.promise; count(); p.last[`broke_${q.k}`] = s.tick;
    s.stats.apprBoost = (s.stats.apprBoost ?? 0) + BROKE.appr; c.eco.stability = clamp(c.eco.stability + BROKE.stab, 0, 100);
    tell(s, p, `${word} Today was the day. ${[`${x.He} tears the page off the calendar, and says nothing.`, `${x.He} has invited nobody, and sits in the kitchen with your photograph, which has been turned to the wall.`, `The neighbours do not mention it. They are being very kind to ${x.him}, and that is worse.`][nth]}`, 'Your promise', -26, 'broken');
    logEvent(s, `You did not keep your word to ${p.name} in ${x.at} (${w.state(w.now(s, c))}). The local paper prints the photograph of your visit again.`, 'info', [c.id], true, { prov: p.home, story: `person:${p.id}` });
  }
}

// ------------------------------------------------------------------ every week
/** How somebody in this life, in this country, would normally feel (0..100). */
function usual(c: Country, p: Person, war: boolean): number {
  const E = c.eco, own = (has(p, 'out') || has(p, 'closed') ? -18 : 0) + (has(p, 'kiddead') ? -32 : 0) + (has(p, 'kidarmy') && war ? -14 : 0) + (has(p, 'occupied') ? -28 : 0) + (has(p, 'ill') ? -8 : 0) + (has(p, 'grand') ? 5 : 0);
  return clamp(58 + 0.35 * (E.stability - 50) - 150 * Math.max(0, E.inflation - 0.04) - 120 * Math.max(0, E.unemployment - 0.06) - (war ? 10 : 0) + own, 3, 90);
}
export function tell(s: GameState, p: Person, text: string, why: string | undefined, up: number, id?: string) {
  p.mood = clamp(p.mood + up, 0, 100);
  p.life = [...p.life, { t: s.tick, text: upperFirst(text), up: Math.sign(up), ...(why ? { why } : {}), ...(id ? { id } : {}) }].slice(-LIFE_MAX);
}
const fits = (b: Beat, p: Person) => b.who === 'any' || (Array.isArray(b.who) ? b.who.includes(p.role) : b.who === p.role);
export function beatsFor(s: GameState, geo: Geo | null, p: Person): Beat[] {
  const x = lookAt(s, geo, p), T = s.people?.told ?? {};
  // what happens to everybody (a wedding, a dog) is told once in a country, with as many tellings as it has words for; what the country does may come back, but not to all five of them in one year
  const spent = (b: Beat) => { const t = T[b.id]; return !!t && (b.why ? s.tick - t[1] < ((b.w ?? 1) >= 9 ? 0 : t[0] < b.text.length ? 45 : (b.w ?? 1) >= 5 ? 80 : 260) : !b.ends && t[0] >= b.text.length && s.tick - t[1] < 620); };
  // (nobody who is broken joins a choir)
  const wrong = (b: Beat) => !b.why && !b.ends && (b.up ?? 0) > 0 && p.mood < 25;
  return BEATS.filter((b) => fits(b, p) && !spent(b) && !wrong(b) && (p.last[b.id] === undefined || (b.again !== undefined && s.tick - p.last[b.id] >= b.again)) && !(b.sets && has(p, b.sets) && !b.again) && !(b.ends && !has(p, b.ends)) && b.when(x));
}
export function live(s: GameState, geo: Geo | null, p: Person, b: Beat) {
  const x = lookAt(s, geo, p);
  // the second time it is told in other words; which comes first differs from game to game
  const T = (s.people ??= { who: s.player, seq: 0, next: 0, card: 0, list: [p], snap: [], told: {} }).told, n = Math.floor(hash01('beat', b.id, s.settings.seed) * b.text.length) + (T[b.id]?.[0] ?? 0);
  T[b.id] = [(T[b.id]?.[0] ?? 0) + 1, s.tick];
  const text = b.text[n % b.text.length](x), why = b.why?.(x);
  if (b.ends) unflag(p, b.ends);
  if (b.sets) flag(p, b.sets);
  p.last[b.id] = s.tick;
  tell(s, p, text, why === undefined ? undefined : upperFirst(why), b.up ?? 0, b.id);
  if (b.id === 'b_shut') { unflag(p, 'second'); unflag(p, 'helper'); }
  if (b.id === 's_exam') flag(p, text.includes('medicine') ? 'medicine' : 'bridges');
  if (b.id === 's_lab') flag(p, 'lab');
  if (b.id === 'w_out') unflag(p, 'foreman');
}
/** Who the five are: always somebody young, always an old teacher or a bus driver, and three of the other four, so that no two games have the same faces. */
function cast(s: GameState, c: Country): Role[] {
  const r = (k: string) => hash01('cast', s.settings.seed, c.id, k), four: Role[] = ['baker', 'worker', 'nurse', 'farmer'];
  const small = c.provinces.length < 4, drop = small ? 'farmer' : four[Math.floor(4 * r('out'))];
  return [...four.filter((x) => x !== drop), r('old') < 0.6 ? 'teacher' : 'driver', 'student'];
}
export function ensurePeople(s: GameState, geo: Geo): People {
  if (!s.people || s.people.who !== s.player) {
    const list: Person[] = [];
    const c = s.countries[s.player], roles = cast(s, c);
    for (const r of roles) list.push(create(s, geo, r, list.length + 1, list));
    s.people = { who: s.player, seq: list.length, next: s.tick + 2, card: s.tick + 14 + Math.floor(12 * hash01('pcard', s.settings.seed)), list, snap: [snapNow(s, c)], told: {} };
  }
  return s.people;
}
export function stepPeople(s: GameState, geo: Geo) {
  const c = s.countries[s.player];
  if (!c?.alive || s.settings.randomEvents === false) return;
  const P = ensurePeople(s, geo), war = isAtWar(s, c.id);
  if (s.tick - P.snap.at(-1)!.t >= 26) P.snap = [...P.snap, snapNow(s, c)].slice(-2);
  if (war) for (const p of P.list) flag(p, 'waswar');
  // nobody is happy for ever about a melon: every week they come a little nearer to how things really are for them
  for (const p of P.list) p.mood += (usual(c, p, war) - p.mood) * 0.018;
  const out = !inOffice(s);
  for (const p of P.list) {
    if (!out) stepPromise(s, geo, p);
    else if (p.promise) { delete p.promise; tell(s, p, `${firstName(p)} has crossed out the date on the calendar. One cannot hold somebody to a promise who has no office any more.`, 'You lost office', 0, 'released'); }
  }
  // a year after a death somebody else moves into the story
  for (const p of P.list) if (has(p, 'dead') && s.tick - (p.life.at(-1)?.t ?? 0) > 40) {
    const rest = P.list.filter((q) => q !== p), role = NEW.find((r) => !rest.some((q) => q.role === r) && r !== p.role) ?? p.role;
    P.list = [...rest, create(s, geo, role, ++P.seq, P.list)];
    break;
  }
  // now and then one of them needs you. It takes the place of another card, it does not come on top (director.ts)
  if (!out && s.tick >= P.card && s.inbox.length < 2) {
    const l = P.list.filter((p) => !has(p, 'dead')).flatMap((p) => { const x = lookAt(s, geo, p); return PERSON_CARDS.filter((k) => p.last[`k_${k.id}`] === undefined && s.tick - (s.stats[`pcard:${k.id}`] ?? -999) > 260 && k.fits(p, x, s, c)).map((k) => ({ p, k })); });
    if (l.length) {
      const { p, k } = l[Math.floor(nextRand(s) * l.length)];
      if (pushInbox(s, `people_${k.id}`, { f: p.id, p: p.home })) { p.last[`k_${k.id}`] = s.tick; s.stats[`pcard:${k.id}`] = s.tick; if (s.dir) s.dir.next = Math.max(s.dir.next, s.tick + 5); }
    }
    P.card = s.tick + (l.length ? 26 + Math.floor(16 * nextRand(s)) : 6);
  }
  // a town that changes hands does not wait for its turn
  const now = P.list.filter((p) => !has(p, 'dead') && (s.owner[p.home] !== c.id) !== has(p, 'occupied') && !has(p, 'away') && !has(p, 'army'));
  if (!now.length && s.tick < P.next) return;
  const pool: { p: Person; b: Beat; w: number }[] = [];
  for (const p of now.length ? now : P.list) {
    if (has(p, 'dead')) continue;
    const quiet = Math.min(3, (s.tick - (p.life.at(-1)?.t ?? s.tick - 30)) / 14);
    if (!now.length && quiet < 0.5) continue;
    // what the country does to them counts for more than what life does to everybody
    for (const b of beatsFor(s, geo, p)) pool.push({ p, b, w: (b.w ?? 1) * (b.why ? 1.8 : 1) * quiet });
  }
  P.next = s.tick + 4 + Math.floor(4 * nextRand(s));
  if (!pool.length) return;
  let r = nextRand(s) * pool.reduce((t, x) => t + x.w, 0), pick = pool[0];
  for (const x of pool) { r -= x.w; if (r <= 0) { pick = x; break; } }
  live(s, geo, pick.p, pick.b);
}
/** When you can go and see somebody again: weeks from now, 0 = today. */
const SAME = 45;
export const visitWait = (s: GameState) => (s.people?.visit === undefined ? 0 : Math.max(0, s.people.visit + VISIT_GAP - s.tick));
/** The latest thing that happened to any of them this week (the map shows a word over the town). */
export function justNow(s: GameState): { p: Person; line: Line } | null {
  for (const p of s.people?.list ?? []) { const l = p.life.at(-1); if (l && l.t === s.tick) return { p, line: l }; }
  return null;
}
/** Go and see one of them. What they tell you is on the card that opens (`people_visit`). */
export function actVisit(s: GameState, id: number): { ok: boolean; message: string; uid?: number } {
  const p = personById(s, id), left = visitWait(s);
  if (!p || !s.people || has(p, 'dead')) return { ok: false, message: 'There is nobody to visit' };
  if (!inOffice(s)) return { ok: false, message: 'You are not in office' };
  if (left > 0) return { ok: false, message: `Your calendar is full for ${left} more ${left === 1 ? 'week' : 'weeks'}` };
  const again = p.last.visit === undefined ? 0 : p.last.visit + SAME - s.tick;
  if (again > 0) return { ok: false, message: `You have been to see ${firstName(p)} this year. Somebody else is waiting` };
  if (has(p, 'army')) return { ok: false, message: `${firstName(p)} is in the army` };
  if (s.owner[p.home] !== s.player && !has(p, 'away')) return { ok: false, message: `${placeName(p.home)} is under a foreign flag` };
  if (p.promise) return { ok: false, message: `First keep what you have promised ${firstName(p)}` };
  const w = WISHES.indexOf(wishOf(s, geoRefGet(), p)), id_ = WISHES[w].id, T = s.people.told, n = (T.visits?.[0] ?? 0) + 1;
  T.visits = [n, s.tick]; T[`w_${id_}`] = [(T[`w_${id_}`]?.[0] ?? 0) + 1, s.tick];
  const been = (p.last.visits = (p.last.visits ?? 0) + 1);
  const it = pushInbox(s, 'people_visit', { f: p.id, p: p.home, w, v: been + p.id, k: n });
  if (!it) return { ok: false, message: 'Not now' };
  s.people.visit = s.tick; p.last.visit = s.tick; s.people.heard = { ...s.people.heard, [WISHES[w].id]: s.tick };
  return { ok: true, message: '', uid: it.uid };
}
