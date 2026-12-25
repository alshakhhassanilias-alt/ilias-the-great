/**
 * The newsroom: what a head of government would really be told.
 *
 * The log (`log.ts`) records everything, some 250 lines a year. Once a week the newsroom reads the new lines and keeps
 * about fifty stories a year in `s.news`:
 *   - lines about the same thing are one story that moves on (a stand-off, a war, a government), not one line each;
 *   - a story from abroad must matter to the player's country to get in, and the bar rises with every story printed;
 *   - it is told in plain words, with a line saying why it matters to you when there is a real reason.
 */
import type { Geo } from './geo';
import { neighborsOf } from './diplomacy';
import { inText, isCapture, namesOf, upperFirst } from './log';
import { alliesOf, areAtWar, hasTrade, orgsOf, warSideOf } from './relations';
import { producersNow } from './trade';
import type { CountryId, GameState, LogEntry, LogKind } from './types';

export interface Story {
  /** the log line it last moved on with: changes with every update */
  seq: number;
  /** what the story is about: `war:3`, `so:7`, `gov:12` */
  key: string;
  start: number; tick: number; kind: LogKind;
  head: string;
  /** other things that happened in the same week */
  more?: string[];
  /** how it got here, oldest first */
  past: { tick: number; text: string }[];
  countries: CountryId[]; prov?: number;
  mine?: boolean;
  /** why it matters to the player's country */
  why?: string;
  /** its heaviest moment, fading a little with each step since */
  w: number;
  /** when it last said each kind of thing */
  said?: Record<string, number>;
}

const MAX_STORIES = 150, MAX_PAST = 6;
/** a story from abroad needs this much weight in a quiet year */
const BAR = 2.1, BAR_UP = 0.9, BAR_KEEP = 0.94, PER_WEEK = 2;

// ------------------------------------------------------------------ how much a line weighs
/** Lines about your own country that are not news to you: you did it, or a screen of its own shows it. */
const KNOWN = /^💼|let it lapse|you gave no answer|Game begins|War council:|launched:|TROPHY|goes before|withdraws the|doctrine:|is declared a year of|Change of course|sets out the agenda|declares .+'s year:|RESEARCH COMPLETE(?!.*first nation)|in review: grade|'s \w+ grows to|DEED FOR THE HISTORY|has taken its objective|is operational|THE VOTE IS NEXT WEEK|Demand met|Objective complete|joins? the government|Reshuffle|STAR WON|chapter|Chapter|CHAPTER|The war council meets|escalates: now|is promoted to|(sanctions|embargo|alliance|agreement|pact|cooperation|guarantee): .*(objected|approved|applauded)/;
/** What a kind of line weighs, first match counts; a line nobody listed weighs by its flags. */
const WEIGHTS: [RegExp, number][] = [
  [/^(At ten past four|They come at ten past four)/, 11],
  [/^⚖ .+ has become a/, 6.6], [/^🗳 .+(You had a hand in it|finds out that you)/, 5.5], [/^🗳 .+For you:/, 4.6], [/^🗳 /, 2], [/^⚖ .+ is no longer/, 2.6],
  [/ has voted for war/, 11], [/sign a pact against you|does not dare to attack you\. It closes/, 8], [/ is no more\. .+ taken it apart|have met, counted, and gone home/, 7.4], [/(joins|is back in) the .+ Pact against you/, 6.2], [/leaves the .+ Pact\. |takes the chair of|It still does not dare/, 5.4],
  [/has what it came for|There will be no attack|^Your spies have the date|^You publish .+ plan to attack you/, 7.5],
  [/declares .+'s year:|sets a long-term aim|📖|is done\b|completes "|first nation to master|settles for the union|now feels secure|applauded|objected/, 0],
  [/non-aggression pact|military cooperation|lifted its sanctions|lifts its (ban|tariffs)/, 0.6],
  [/WORLD (CRISIS|BOOM)|wiped off the map|GREAT-POWER WAR|has used|will use every weapon/, 12],
  [/SECOND FRONT|TWO WARS BECOME ONE|has outgrown its name/, 9],
  [/A new rivalry begins/, 6.4],
  [/treaty of friendship|settle their quarrel|lost its reason/, 5.6],
  [/one last chance|makes .+ a national cause|gets worse\.$|caught stirring/, 5],
  [/could join the .+ within weeks|enters the .+ beside|before it is (its|your) turn|marches into .+ refused to open/, 7.6],
  [/opens? (its|your) roads and airfields|demands that .+ let its army through|refuses?: no foreign army/, 6],
  [/sends its soldiers home: it stays out|the land (it|they) came for/, 4.6],
  [/declared war on|CAPITAL FALLS|INTERVENTION|IS DISSOLVED|secretly building a nuclear/, 10],
  [/A NEW NATION|INDEPENDENCE|UNION|UNITE|A MERGER|A NEW BLOC|SCHISM|LEAVES|walks out of its alliance|BECOMES AN ALLIANCE|THE ALLIES STOP|mysterious explosion/, 8],
  [/RED LINE|sign peace|has ended|CAPITAL IS RETAKEN|at the gates|is wound up/, 7.5],
  [/call up reserves|call up their|TURNS:|HARDLINERS|CHANGES COURSE|REGIME CHANGE|COUP|COALITION|call(s|ed) the bluff|agrees a ceasefire|new government \(/, 7],
  [/does not attack .+ over .+ It does not forgive|promises to fight for .+ attacks/, 5],
  [/bans .+ exports|brokers a deal|at the last minute|gives way|backs down|DEBT CRISIS|full embargo|crowds topple|make peace/, 6],
  [/demands |Shots at the border|satellite pictures|tells a crowd|seizes a ship|act of hostility|as spies|recalls the ambassador|picks a fight|defaulted/, 5],
  [/^🏛 [^a-z]+: /, 4.5],
  [/The world takes sides|to join|joins? the war|threatens to leave|drops its threat|A trade war is on|WORLD MARKETS|The coalition against/, 4.5],
  [/Your scouts see|have seen your army/, 6],
  [/offensive begins/, 5.2],
  [/offensive has (failed|run out)/, 5.1],
  [/soldiers are leaving the border|prepare an offensive/, 3.4],
  [/takes over|promises to defend|sends? weapons|slaps tariffs|UPRISING/, 3.6],
  [/arms programme/, 3],
  [/under sanctions/, 2.8],
  [/signed a defensive alliance/, 2.2],
  [/strikes |earthquake|floods|famine|drought|Nationwide strikes/i, 2.4],
  [/sphere of influence|dominant power/, 1.6],
];
function weigh(e: LogEntry): number {
  if (isCapture(e) || e.tag === 'freed') return e.big ? 6 : 1.5;
  const milestone = /has killed or wounded ([\d,]+|[\d.]+ million)/.exec(e.text);
  if (milestone) return /million/.test(milestone[1]) || Number(milestone[1].replace(/,/g, '')) >= 100_000 ? 6 : 1;
  for (const [re, w] of WEIGHTS) if (re.test(e.text)) return w;
  return e.big ? 5 : e.important ? 3 : 1.5;
}
/** How close a country is to the player: 1 is home, 0.12 a place most people could not find on a map. */
function closeness(s: GameState, geo: Geo): (id: CountryId) => number {
  const P = s.countries[s.player], near = new Set(neighborsOf(s, geo, s.player)), ally = new Set(alliesOf(s, s.player));
  const rank = new Map([...s.countries].filter((c) => c.alive).sort((a, b) => b.eco.gdp - a.eco.gdp || a.id - b.id).slice(0, 25).map((c, i) => [c.id, i]));
  const club = new Set(orgsOf(s, s.player).flatMap((o) => (o.members.length < 40 ? o.members : [])));
  const chips = new Map(producersNow(s, 'chips'));
  return (id) => {
    const c = s.countries[id], r = rank.get(id);
    if (!c) return 0;
    if (id === s.player) return 1;
    return Math.max(0.12, areAtWar(s, id, s.player) ? 1 : 0, near.has(id) || id === s.rival ? 0.85 : 0, r === undefined ? 0 : r < 5 ? 0.75 : r < 12 ? 0.55 : 0.42,
      ally.has(id) ? 0.55 : 0, club.has(id) ? 0.45 : 0, c.region === P.region ? 0.4 : 0, (chips.get(id) ?? 0) > 0.15 ? 0.7 : 0);
  };
}

// ------------------------------------------------------------------ which story a line belongs to
function threadOf(s: GameState, e: LogEntry): string {
  if (e.story) return e.story;
  const joint = /^(?:arm|line|iv|join|joinA|out|coal|leave):(\d+)/.exec(e.grp ?? '');
  if (joint) return `war:${joint[1]}`;
  const [a, b] = e.countries, t = e.text;
  if (/arms programme/.test(t)) return 'arms';
  // sanctions on a country at war are part of that war
  const sanc = /^sanc\d:(\d+)/.exec(e.grp ?? '');
  if (sanc) { const w = s.wars.find((x) => warSideOf(x, Number(sanc[1])) >= 0); return w ? `war:${w.id}` : `sanc:${sanc[1]}`; }
  // what the world and the people at home say about your war belongs to that war
  if (a === s.player && /(backs?|condemns?) you|nti-war|support for the war/.test(t)) { const w = s.wars.find((x) => warSideOf(x, a) >= 0); if (w) return `war:${w.id}`; }
  if (e.kind === 'war' || e.kind === 'territory' || e.kind === 'peace' || e.kind === 'danger') {
    const w = s.wars.find((x) => a !== undefined && b !== undefined && warSideOf(x, a) >= 0 && warSideOf(x, b) >= 0);
    if (w) return `war:${w.id}`;
    // a war that has just ended is still the same story
    const old = [...(s.news ?? [])].reverse().find((x) => x.key.startsWith('war:') && s.tick - x.tick < 60 && b !== undefined && x.countries.includes(a) && x.countries.includes(b));
    if (old && (e.kind !== 'danger')) return old.key;
  }
  if (a !== undefined && /takes over|coup|COUP|topple|TURNS|HARDLINERS|becomes an? |government fell|REGIME/.test(t)) return `gov:${a}`;
  if (a !== undefined && /defaulted|DEBT CRISIS/.test(t)) return `debt:${a}`;
  return `e:${e.seq}`;
}

/** The countries a line is really about: the two sides of a quarrel, the one that joins a club. */
const parties = (s: GameState, e: LogEntry, key: string): CountryId[] => {
  const w = key.startsWith('war:') ? s.wars.find((x) => `war:${x.id}` === key) : undefined;
  return w?.attackers.length && w.defenders.length ? [w.attackers[0], w.defenders[0]] : e.countries.slice(0, /^(so|war):/.test(key) ? 2 : key === 'arms' || /to join |joins |to leave |LEAVES/.test(e.text) ? 1 : 3);
};
/** Towns you win and towns you lose are different news. */
const townKind = (s: GameState, e: LogEntry) => (e.countries[0] === s.player || (e.tag === 'freed' && e.countries[1] === s.player) ? 'won' : 'town');
/** Has this story said the same kind of thing lately? The fourth arms delivery of a war is not news. */
function stale(s: GameState, old: Story, e: LogEntry): boolean {
  const kind = (t: string) => WEIGHTS.findIndex(([re]) => re.test(t)), k = e.tag ? townKind(s, e) : kind(e.text);
  if (k === -1 || (typeof k === 'number' && WEIGHTS[k][1] >= 8)) return false;
  const wait = typeof k !== 'number' ? 10 : WEIGHTS[k][1] < 5 ? 40 : 12;
  return Object.entries(old.said ?? {}).some(([x, at]) => x === `${k}` && s.tick - at < wait);
}

// ------------------------------------------------------------------ the words
const PICT = /[\p{Extended_Pictographic}\u{FE0F}\u{200D}\u{1F1E6}-\u{1F1FF}]/gu;
const esc = (t: string) => t.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
/** labels that only shout: the sentence after them says it all */
const LABEL = /^(CAPITAL FALLS|THE CAPITAL IS RETAKEN|WORLD CRISIS|WORLD BOOM|WORLD MARKETS|RED LINE|INTERVENTION|A NEW NATION|COALITION|GREAT-POWER WAR|SCHISM|A MERGER|A NEW BLOC|REGIME CHANGE|RESEARCH COMPLETE|THE ALLIES STOP|INDUSTRY|SUCCESSION|COUP|SCANDAL|COURTING YOUR ALLY|MONEY FOR YOUR OPPOSITION|SECOND FRONT|TWO WARS BECOME ONE|ENCIRCLED|BETRAYED|GOVERNMENT CRISIS|ELECTION|PARTY CONGRESS)$/;
/** "EGYPT OVERTAKES BELGIUM" → "Egypt overtakes Belgium" */
function calm(s: GameState, shout: string): string {
  let t = shout.toLowerCase();
  for (const c of s.countries) if (shout.includes(c.name.toUpperCase())) t = t.replace(new RegExp(`(?<!\\p{L})${esc(c.name.toLowerCase())}(?!\\p{L})`, 'gu'), c.name);
  return t;
}
/** A log line as a newspaper would print it: no pictures, no shouting, names as people say them. */
export function plainNews(s: GameState, text: string): string {
  let t = text.replace(PICT, '').replace(/\s+/g, ' ').trim();
  const caps = /^([^a-z:]{4,60}?): (.+)$/s.exec(t);
  if (caps) {
    const c = s.countries.find((x) => x.name.toUpperCase() === caps[1]);
    t = c ? `${c.name}: ${caps[2]}` : LABEL.test(caps[1]) ? upperFirst(caps[2]) : `${upperFirst(calm(s, caps[1]))}: ${caps[2]}`;
  }
  // whatever still shouts is said, not cried
  t = t.replace(/\b[A-Z]{4,}(?:[ -][A-Z]{2,})+\b/g, (m) => calm(s, m));
  for (const c of s.countries) {
    if (!t.includes(c.name)) continue;
    const say = inText(s, c.id);
    if (say !== c.name) t = t.replace(new RegExp(`(?<![\\p{L}.])(?:the )?${esc(c.name)}(?![\\p{L}])`, 'gu'), say);
  }
  t = t.replace(/(?<=s)'s\b/g, "'").replace(/\b(the) the\b/gi, '$1');
  return t.replace(/(^|[.!?:]"? )(\p{Ll})/gu, (m, a: string, b: string) => (a.startsWith(':') ? m : a + b.toUpperCase()));
}

const list = (n: number) => ['no', 'One', 'Two', 'Three', 'Four', 'Five', 'Six'][n] ?? `${n}`;
/** Why the player should care, from the state of the world and only if it is true. */
function whyFor(s: GameState, geo: Geo, ids: CountryId[], key: string): string | undefined {
  const me = s.player, near = new Set(neighborsOf(s, geo, me)), hot = /^(so|war):/.test(key);
  const foe = ids.find((x) => areAtWar(s, x, me));
  if (foe !== undefined) return `You are at war with ${inText(s, foe)}.`;
  const allies = ids.filter((x) => alliesOf(s, me).includes(x));
  if (allies.length && hot) return `${upperFirst(namesOf(s, allies))} ${allies.length > 1 ? 'are your allies. An attack on them is an attack on you.' : 'is your ally. An attack on it is an attack on you.'}`;
  const chips = new Map(producersNow(s, 'chips')), chip = ids.filter((x) => (chips.get(x) ?? 0) >= 0.15).sort((x, y) => chips.get(y)! - chips.get(x)!)[0];
  if (chip !== undefined && hot && chip !== me) return `${upperFirst(inText(s, chip))} makes ${Math.round(chips.get(chip)! * 100)}% of the world's chips, and your industry buys them.`;
  const oil = ids.map((x) => ({ x, v: s.countries[x].eco.energyCap - s.countries[x].eco.energyDemand })).sort((p, q) => q.v - p.v)[0];
  const sold = s.countries.reduce((t, c) => t + (c.alive ? Math.max(0, c.eco.energyCap - c.eco.energyDemand) : 0), 0), P = s.countries[me].eco;
  if (hot && oil && oil.x !== me && oil.v / Math.max(1, sold) > 0.12 && P.energyDemand > P.energyCap * 1.1) return `${upperFirst(inText(s, oil.x))} sells ${Math.round((oil.v / sold) * 100)}% of the oil and gas the world trades. You import yours.`;
  if (ids.includes(s.rival)) return `${upperFirst(inText(s, s.rival))} is your main rival.`;
  const by = ids.filter((x) => near.has(x));
  if (by.length) return `${upperFirst(namesOf(s, by))} ${by.length > 1 ? 'are' : 'is'} on your border.`;
  if (allies.length) return `${upperFirst(namesOf(s, allies))} ${allies.length > 1 ? 'are your allies' : 'is your ally'}.`;
  const deal = ids.find((x) => hasTrade(s, me, x));
  if (deal !== undefined) return `You have a trade agreement with ${inText(s, deal)}.`;
  return undefined;
}

// ------------------------------------------------------------------ the weekly edition
/** A long story keeps how it began and its last steps. */
const keep = (xs: Story['past']) => (xs.length > MAX_PAST ? [xs[0], ...xs.slice(1 - MAX_PAST)] : xs);
export function stepNews(s: GameState, geo: Geo) {
  const from = s.stats.newsSeq ?? s.log.find((e) => e.tick >= s.tick - 1)?.seq ?? s.logSeq;
  s.stats.newsSeq = s.logSeq;
  const bar = (s.stats.newsBar = Math.max(BAR, (s.stats.newsBar ?? BAR) * BAR_KEEP));
  const fresh = s.log.filter((e) => e.seq >= from);
  if (!fresh.length) return;
  const news = (s.news ??= []), close = closeness(s, geo);
  const desk = new Map<string, { e: LogEntry; w: number }[]>();
  for (const e of fresh) {
    const key = threadOf(s, e), mine = e.countries.includes(s.player);
    if (!key.startsWith('e:')) e.story = key;
    // in a war, sanctions between the smaller parties are small print
    const ids = e.countries, to = /^sanc\d:(\d+)/.exec(e.grp ?? ''), small = !!to && key.startsWith('war:') && Number(to[1]) !== s.player && !parties(s, e, key).includes(Number(to[1]));
    const base = small ? 0.8 : weigh(e);
    let w: number;
    if (small) w = 0;
    else if (mine) w = KNOWN.test(e.text) ? 0 : e.big || e.important ? Math.max(4, base) : base >= 6 ? base : 0;
    else {
      const c = parties(s, e, key).map(close).sort((x, y) => y - x);
      w = base * (ids.length ? Math.max(c[0] + 0.25 * (c[1] ?? 0), base >= 8 ? 0.4 : 0) : 1);
    }
    if (w > 0) (desk.get(key) ?? desk.set(key, []).get(key)!).push({ e, w });
  }
  let abroad = 0;
  const groups = [...desk].map(([key, xs]) => ({ key, xs: xs.sort((a, b) => b.w - a.w || a.e.seq - b.e.seq) })).sort((a, b) => b.xs[0].w - a.xs[0].w || a.xs[0].e.seq - b.xs[0].e.seq);
  for (const { key, xs: all } of groups) {
    let old = news.find((x) => x.key === key && s.tick - x.tick < 78);
    // a stand-off that ends in war is one story
    if (!old && key.startsWith('war:')) {
      const w = s.wars.find((x) => `war:${x.id}` === key), a = w?.attackers[0], d = w?.defenders[0];
      old = a === undefined || d === undefined ? undefined : news.find((x) => x.key.startsWith('so:') && s.tick - x.tick < 30 && x.countries.includes(a) && x.countries.includes(d));
      if (old) old.key = key;
    }
    // (what this story has just said is left out; the rest of the week's news about it is not)
    const xs = old && /^(war|sanc|arms)/.test(key) ? all.filter((x) => !stale(s, old!, x.e)) : all;
    if (!xs.length) continue;
    const top = xs[0], e = top.e, mine = xs.some((x) => x.e.countries.includes(s.player));
    if (old ? top.w < (mine ? 3 : 1.9) : mine ? top.w < 4 : top.w < bar || abroad >= PER_WEEK) continue;
    const kind = e.tag ? townKind(s, e) : `${WEIGHTS.findIndex(([re]) => re.test(e.text))}`;
    const say = (x: LogEntry) => plainNews(s, x.news ?? x.text);
    const partners = key === 'partners' && xs.length > 1;
    const head = partners ? `${list(xs.length)} groups in your camp name their price.` : say(e);
    const more = xs.slice(partners ? 0 : 1).filter((x) => x.w >= 1.9 || partners).slice(0, 4).map((x) => say(x.e)).filter((t) => t !== head);
    const ids = [...new Set(xs.flatMap((x) => x.e.countries.slice(0, 3)))].slice(0, 6), why = mine ? undefined : whyFor(s, geo, parties(s, e, key), key);
    const st: Story = {
      seq: e.seq, key, start: old?.start ?? s.tick, tick: s.tick, kind: e.kind, head, ...(more.length ? { more } : {}),
      past: old ? keep([...old.past, { tick: old.tick, text: old.head }])
        : key.startsWith('e:') ? [] : s.log.filter((x) => x.story === key && x.seq < from && s.tick - x.tick < 78).slice(-3).map((x) => ({ tick: x.tick, text: say(x) })),
      countries: old ? [...new Set([...old.countries, ...ids])].slice(0, 8) : ids, ...(e.prov !== undefined && (e.prov !== s.countries[s.player].capital || key.startsWith('war:')) ? { prov: e.prov } : {}),
      ...(mine ? { mine: true } : {}), ...(why ? { why } : {}), w: Math.max(top.w, (old?.w ?? 0) * 0.95), said: { ...old?.said, [kind]: s.tick },
    };
    if (old) news.splice(news.indexOf(old), 1);
    else if (!mine) { abroad++; s.stats.newsBar = (s.stats.newsBar ?? bar) + BAR_UP; }
    news.push(st);
  }
  if (news.length > MAX_STORIES) news.splice(0, news.length - MAX_STORIES);
}

/** The stories that moved since a week, the weightiest `n`, in the order they happened (the report after a jump ahead). */
export function topStories(s: GameState, since: number, n = 7): Story[] {
  return (s.news ?? []).filter((x) => x.tick > since).sort((a, b) => b.w * (b.mine ? 1.5 : 1) - a.w * (a.mine ? 1.5 : 1) || b.seq - a.seq).slice(0, n).sort((a, b) => a.seq - b.seq);
}
