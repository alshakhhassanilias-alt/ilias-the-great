/**
 * War stories: what a war feels like from the leader's desk. The war goal you declare, sieges of real cities,
 * foreign volunteers, a massacre report, a general begging for reserves, a mediator, an arms dealer with
 * conditions, anti-war marches, a hero, a prisoner exchange, saboteurs and a strained war economy.
 */
import { clamp, fmtMoney } from './util';
import { hash01, nextRand } from './rng';
import { type EventDef, type D, canPay, pay, rep, stab } from './eventkit';
import { setWarGoal } from './wargoals';
import { GOALS_META, type WarGoal } from './goalmeta';
import { pcOf, spendPC, sway } from './domestic';
import { placeName } from './places';
import { nationalName } from './names';
import { addRelation, alliesOf, getRelation, warsOf } from './relations';
import { bumpSupport, warSupport } from './warsupport';
import { strength } from './military';
import { isMajor } from './drama';
import { logEvent } from './log';
import type { Country, GameState, InboxItem, War } from './types';

const nm = (s: GameState, id: number) => s.countries[id]?.name ?? 'the enemy';
const warOf = (s: GameState, d: D): War | undefined => s.wars.find((w) => w.id === d.w);
const hasPC = (n: number) => (_s: GameState, c: Country) => pcOf(c) >= n;
const ws = (c: Country, v: number, why = 'events') => bumpSupport(c, v, why);
const soldier = (c: Country, n: number) => nationalName(c, hash01('sol', c.id, n), hash01('sol', c.id, n, 2), hash01('sol', c.id, n, 3), 'general');
const genName = (c: Country) => c.generals?.find((g) => g.status === 'active')?.name ?? nationalName(c, 0.9, hash01('g', c.id), hash01('g2', c.id), 'general');

/** A war is long, and its stories come back: each time in other words (`v`: how many times this one has been told). */
const turn = (d: D, ...told: string[]) => told[(d.v ?? 0) % told.length];

export const EVENTS6: EventDef[] = [
  {
    id: 'war_goal', icon: '🎯', title: 'What is this war for?', weight: 0, cooldown: 0, urgent: true, ttl: 6,
    eligible: () => null,
    lapse: (s, _c, d) => { const w = warOf(s, d); if (w) setWarGoal(s, w, w.defenders.includes(s.player) ? 3 : 1); return 'Your generals chose for you.'; },
    text: (s, c, d) => `The war with ${nm(s, d.e)} has begun. The nation, the army and the world want to know what it is for. What you promise now is what you will be judged on when it ends. War support: ${Math.round(warSupport(c) * 100)}%.`,
    options: ([1, 2, 3] as WarGoal[]).map((g) => ({
      label: `${GOALS_META[g].icon} ${GOALS_META[g].title}`, hint: `${GOALS_META[g].desc} Success: ${GOALS_META[g].success}.`,
      apply: (s: GameState, _c: Country, d: D) => { const w = warOf(s, d); if (!w) return 'The war is already over.'; setWarGoal(s, w, g); return `War aims declared: ${GOALS_META[g].title.toLowerCase()}.`; },
    })),
  },
  {
    id: 'war_siege', icon: '🏰', title: 'A city under siege', weight: 0, cooldown: 0, ttl: 8,
    eligible: () => null,
    text: (s, _c, d) => turn(d, `Your troops have surrounded ${placeName(d.p)}. Inside are ${Math.round(8 + (d.p % 30))},000 soldiers of ${nm(s, d.e)} and ${Math.round(150 + (d.p * 37) % 600)},000 civilians. The garrison commander refuses to surrender.`,
      `The ring round ${placeName(d.p)} is closed. At night you can hear the people inside singing, ${Math.round(150 + (d.p * 37) % 600)},000 of them. The commander of ${nm(s, d.e)} has sent your letter back unopened.`,
      `${placeName(d.p)} has had no water for four days, and no road out for nine. The soldiers of ${nm(s, d.e)} are in the cellars, and so is everybody else. Your generals want to know how you mean to end it.`),
    options: [
      { label: 'Storm the city', hint: 'The offensive there jumps forward · heavy casualties · war support +2', apply: (s, c, d) => { const f = frontAt(s, d.p); if (f) f.progress = Math.min(0.98, f.progress + 0.35); c.mil.troops *= 0.985; ws(c, 0.02, 'victories'); return `Street by street, ${placeName(d.p)} is being taken.`; } },
      { label: 'Starve them out', hint: 'Slow but cheap · reputation −2', apply: (s, c, d) => { const f = frontAt(s, d.p); if (f) f.progress = Math.min(0.98, f.progress + 0.15); rep(c, -2); return 'There is no more smoke from the bakeries.'; } },
      { label: 'Offer the garrison safe passage', hint: 'Reputation +2 · they leave in a few weeks', apply: (s, c, d) => { const f = frontAt(s, d.p); if (f) f.progress = Math.min(0.98, f.progress + 0.25); rep(c, 2); return 'The garrison marches out under a white flag.'; } },
    ],
  },
  {
    id: 'war_volunteers', icon: '🙋', title: 'Foreign volunteers', weight: 0, cooldown: 0, ttl: 10,
    eligible: () => null,
    text: (s, _c, d) => turn(d, `${Math.round(4 + (d.x % 12))},000 volunteers from ${nm(s, d.x)} have arrived at the border asking to fight for you against ${nm(s, d.e)}. Their government says it "cannot stop its citizens".`,
      `A train from ${nm(s, d.x)} stands at your border, and nobody on it has a ticket back. They want to fight ${nm(s, d.e)}. Half of them have done it before, and the other half have seen films.`,
      `Pilots, nurses and one retired colonel: ${nm(s, d.x)} has a new list of people who want to come. Their government is “very surprised” by it. ${nm(s, d.e)} has a copy of the list too.`),
    options: [
      { label: 'Welcome them into the army', hint: 'Troops +2% · relations with their government +6 · the enemy calls it foreign intervention', apply: (s, c, d) => { c.mil.troops *= 1.02; addRelation(s, c.id, d.x, 6); addRelation(s, d.e, d.x, -10); ws(c, 0.01); return 'They speak eleven languages and share one cook. The first company leaves on Monday.'; } },
      { label: 'Send them home', hint: 'Nationalists +3 · no foreign entanglements', apply: (_s, c) => { sway(c, 'nationalists', 3); return 'You thank them, and send them home with a medal each.'; } },
    ],
  },
  {
    id: 'war_atrocity', icon: '📸', title: 'A massacre is reported', weight: 0, cooldown: 0, urgent: true, ttl: 8,
    eligible: () => null,
    text: (s, _c, d) => turn(d, `Foreign journalists have published photographs from a village outside ${placeName(d.p)}: ${12 + (d.p % 40)} civilians shot, allegedly by your soldiers. ${nm(s, d.e)} calls it a war crime; the World Assembly wants an inquiry.`,
      `A soldier of yours has sent a film home, and his sister has given it to a newspaper. It was made near ${placeName(d.p)}, and it lasts forty seconds. ${nm(s, d.e)} shows it on every channel, without the sound.`,
      `The school at ${placeName(d.p)} was marked on every map. Your guns hit it on a Tuesday morning. ${nm(s, d.e)} says that it was a crime, your army says that it was an error, and the parents say nothing.`),
    options: [
      { label: 'Investigate and punish the guilty', hint: 'Reputation +3 · military −8 · war support −2', apply: (_s, c) => { rep(c, 3); sway(c, 'military', -8); sway(c, 'liberals', 6); ws(c, -0.02, 'events'); return 'The court-martial sits in a school gym. The names of the dead are read out first.'; } },
      { label: 'Deny everything', hint: 'Reputation −6 · liberals −10 · nationalists +4', apply: (_s, c) => { rep(c, -6); sway(c, 'liberals', -10); sway(c, 'nationalists', 4); return 'You call the photographs fake. The people in them had names.'; } },
      { label: 'Blame the enemy', hint: 'Reputation −2 · it holds (3 in 5) · If not: reputation −8, stability −2', apply: (s, c) => { rep(c, -2); if (nextRand(s) < 0.4) { rep(c, -6); stab(c, -2); return 'Your story lasts three days, until somebody finds the shoes.'; } return 'Enough doubt is spread that nobody is sure of anything. That was the idea.'; } },
    ],
  },
  {
    id: 'war_general', icon: '🎖', title: 'The general wants reserves', weight: 0, cooldown: 0, ttl: 8,
    eligible: () => null,
    text: (_s, c, d) => turn(d, `General ${genName(c)} reports that the enemy line near ${placeName(d.p)} is "one push from breaking". The general wants every reserve battalion sent forward now.`,
      `“Give me a week and everything you have,” writes General ${genName(c)} from the front at ${placeName(d.p)}. There is a drawing with it, and an arrow. Everything you have is what stands between the front and home.`,
      `The line at ${placeName(d.p)} has bent, and General ${genName(c)} swears that it will break. The last reserves are on the platform already, with their coats on. They only need your word.`),
    options: [
      { label: 'Send the reserves', hint: 'More troops on offensives · that front jumps forward · readiness −5%', apply: (s, c, d) => { c.mil.commit = Math.min(1, c.mil.commit + 0.12); c.mil.readiness = Math.max(0.2, c.mil.readiness - 0.05); const f = frontAt(s, d.p); if (f) f.progress = Math.min(0.98, f.progress + 0.2); sway(c, 'military', 4); return 'The reserves go up in the night, in buses with the lights off.'; } },
      { label: 'Keep them back', hint: 'Military −4 · the home front stays safe', apply: (_s, c) => { sway(c, 'military', -4); return '"Then I shall hold with what I have," says the general, and hangs up.'; } },
    ],
  },
  {
    id: 'war_mediator', icon: '🕊', title: 'A mediator steps in', weight: 0, cooldown: 0, ttl: 10,
    eligible: () => null,
    text: (s, _c, d) => turn(d, `${nm(s, d.x)} offers to host talks between you and ${nm(s, d.e)} in its capital. Both sides would send delegations; the world is watching.`,
      `${nm(s, d.x)} has booked a hotel with two entrances. You would come in by one of them, and ${nm(s, d.e)} by the other. The table is round, so that nobody sits at the head of it.`,
      `The foreign minister of ${nm(s, d.x)} has been in both capitals this week, with the same small suitcase. ${nm(s, d.e)} has not said no. Now it is your turn to say something.`),
    options: [
      { label: 'Accept the talks', hint: 'Reputation +2 · they will likely offer a ceasefire', apply: (s, c, d) => { rep(c, 2); addRelation(s, c.id, d.x, 6); if (!s.offers.some((o) => o.from === d.e && o.kind === 'peace')) s.offers.push({ id: s.nextOfferId++, from: d.e, kind: 'peace', terms: { kind: 'status_quo' }, tick: s.tick }); return 'Two delegations, two aeroplanes, one runway.'; } },
      { label: 'Refuse: we will finish this on the battlefield', hint: 'Nationalists +5 · relations with the mediator −6', apply: (s, c, d) => { sway(c, 'nationalists', 5); addRelation(s, c.id, d.x, -6); return 'You send the mediator home. The guns had not stopped anyway.'; } },
    ],
  },
  {
    id: 'war_arms', icon: '📦', title: 'An arms offer, with conditions', weight: 0, cooldown: 0, ttl: 10,
    eligible: () => null,
    text: (s, c, d) => turn(d, `${nm(s, d.x)} will send ${fmtMoney(0.006 * c.eco.gdp)} worth of tanks, artillery shells and air-defence missiles. In return it wants a long-term trade deal on its terms and your vote at the World Assembly.`,
      `There is a ship from ${nm(s, d.x)} off your coast, and it is low in the water. The guns on it are worth ${fmtMoney(0.006 * c.eco.gdp)}. The captain has a contract with him: trade on their terms, and your vote when they need it.`,
      `${nm(s, d.x)} has weapons to spare, ${fmtMoney(0.006 * c.eco.gdp)} worth of them, and a memory for favours. Its envoy lays two papers on your desk. One is the list, and the other is what they would like for it.`),
    options: [
      { label: 'Accept the weapons', hint: 'Army and air equipment ↑ · relations +10 · reputation −1', apply: (s, c, d) => { c.mil.equipArmy += 0.004 * c.eco.gdp; c.mil.equipAir += 0.002 * c.eco.gdp; addRelation(s, c.id, d.x, 10); rep(c, -1); return 'The first convoy crosses at night. Your gunners stop counting shells.'; } },
      { label: 'Pay for them ourselves instead', hint: 'Costs 0.5% of GDP · no strings', enabled: canPay(0.005), apply: (s, c) => { pay(s, c, 0.005); c.mil.equipArmy += 0.004 * c.eco.gdp; return 'You buy them yourself, at a price that makes the treasury whistle.'; } },
      { label: 'Refuse', hint: 'Nothing changes', apply: () => 'You say no, and go on with what you have.' },
    ],
  },
  {
    id: 'war_protest', icon: '✊', title: 'Anti-war marches', weight: 0, cooldown: 0, ttl: 8,
    eligible: () => null,
    text: (_s, c, d) => turn(d, `${Math.round(30 + (c.id % 7) * 15)},000 people marched through ${placeName(c.capital)} demanding an end to the war. Mothers of soldiers carried photographs of their sons. War support is ${Math.round(warSupport(c) * 100)}%.`,
      `The mothers have come back to ${placeName(c.capital)}, and this time they have brought the fathers. They stand outside your window with ${Math.round(30 + (c.id % 7) * 15)},000 candles and do not shout. ${Math.round(warSupport(c) * 100)} in 100 still want this war.`,
      `The dockers have stopped loading shells, and the students sit on the rails. “Not with my hands,” it says on the banner. ${Math.round(warSupport(c) * 100)} in 100 are still behind the war, and the police ask what they should do.`),
    options: [
      { label: 'Let them march', hint: 'War support −3 · liberals +6', apply: (_s, c) => { ws(c, -0.03, 'events'); sway(c, 'liberals', 6); return 'They march, they sing, they sweep up after themselves.'; } },
      { label: 'Ban the protests', hint: 'War support +2 · stability −2 · liberals −12', apply: (_s, c) => { ws(c, 0.02, 'events'); stab(c, -2); sway(c, 'liberals', -12); return 'Water cannon in November. The photograph goes round the world.'; } },
      { label: 'Address the nation', hint: 'Costs 8 political capital · war support +4', enabled: hasPC(8), apply: (_s, c) => { spendPC(c, 8); ws(c, 0.04, 'propaganda'); return 'Nine minutes, one flag, no music. People go back to work a little straighter.'; } },
    ],
  },
  {
    id: 'war_hero', icon: '🎗', title: 'A hero is born', weight: 0, cooldown: 0, ttl: 8,
    eligible: () => null,
    text: (_s, c, d) => turn(d, `Sergeant ${soldier(c, d.p)} held a bridge near ${placeName(d.p)} for two days with eleven soldiers against an entire battalion. The video is everywhere.`,
      `${soldier(c, d.p + 7)} drove an ambulance through the lines at ${placeName(d.p)} nineteen times in one night. On the last trip it had no doors left. Now every newspaper wants the picture.`,
      `At ${placeName(d.p)} a cook called ${soldier(c, d.p + 13)} took a tank with a fire extinguisher and a great deal of shouting. The crew has confirmed it. The whole country has been laughing for two days, for the first time in months.`),
    options: [
      { label: 'A medal and a national tour', hint: 'War support +5 · political capital +4', apply: (_s, c) => { ws(c, 0.05, 'propaganda'); if (c.politics) c.politics.pc = Math.min(100, c.politics.pc + 4); return 'By evening every child knows the name. By the weekend it is on a bus.'; } },
      { label: 'A quiet medal', hint: 'Military +4', apply: (_s, c) => { sway(c, 'military', 4); return 'A medal, in front of the company, in the mud. The company prefers it that way.'; } },
    ],
  },
  {
    id: 'war_pows', icon: '🤝', title: 'A prisoner exchange', weight: 0, cooldown: 0, ttl: 10,
    eligible: () => null,
    text: (s, _c, d) => turn(d, `${nm(s, d.e)} proposes to exchange ${Math.round(200 + (d.e * 53) % 1800)} prisoners of war, through ${nm(s, d.x)} as go-between.`,
      `A list has come from ${nm(s, d.e)}, by way of ${nm(s, d.x)}: ${Math.round(150 + (d.e * 71) % 900)} names, and all of them are yours. It wants the same number back. Some of the names are spelt wrong, and somebody’s mother has found hers all the same.`,
      `Forty of your wounded could be home by Sunday. ${nm(s, d.e)} would let them go for forty of its own, and ${nm(s, d.x)} would drive the buses. Your officers say that theirs will be back at the front by spring.`),
    options: [
      { label: 'Agree to the exchange', hint: 'War support +2 · relations with them +5', apply: (s, c, d) => { ws(c, 0.02, 'events'); addRelation(s, c.id, d.e, 5); return 'Buses cross the front line under the Red Cross flag.'; } },
      { label: 'Refuse', hint: 'Nationalists +4 · war support −1', apply: (_s, c) => { sway(c, 'nationalists', 4); ws(c, -0.01, 'events'); return 'You leave them there. Their families stand outside your office.'; } },
    ],
  },
  {
    id: 'war_sabotage', icon: '💥', title: 'Sabotage behind the lines', weight: 0, cooldown: 0, ttl: 8,
    eligible: () => null,
    text: (s, _c, d) => turn(d, `Saboteurs working for ${nm(s, d.e)} blew up a railway junction and a fuel depot near ${placeName(d.p)}. Supplies to the front are delayed.`,
      `The bridge at ${placeName(d.p)} fell into the river at four in the morning, with a train on it. It was carrying shells. ${nm(s, d.e)} has sent its regrets, and no one believes them.`,
      `Somebody has turned all the road signs round ${placeName(d.p)}. Then the lights went out, and then the fuel burned. The people who did it work for ${nm(s, d.e)}, and they are still in your country.`),
    options: [
      { label: 'Hunt them down', hint: 'Stability −1 · liberals −4 · it stops', apply: (_s, c) => { stab(c, -1); sway(c, 'liberals', -4); return 'Every van is stopped, every bag opened. It is slow, and it finds two things.'; } },
      { label: 'Guard every line', hint: 'Costs 0.1% of GDP · readiness +3%', enabled: canPay(0.001), apply: (s, c) => { pay(s, c, 0.001); c.mil.readiness = Math.min(1, c.mil.readiness + 0.03); return 'Two soldiers on every bridge, in the rain, all winter.'; } },
    ],
  },
  {
    id: 'war_economy', icon: '🏭', title: 'The war economy strains', weight: 0, cooldown: 0, ttl: 10,
    eligible: () => null,
    text: (_s, c, d) => turn(d, `Arms factories are running 60-hour weeks and still cannot keep up. Prices are rising (inflation ${(c.eco.inflation * 100).toFixed(1)}%) and the Treasury wants a decision on how to pay for the war.`,
      `There are no more tyres. There is no more copper wire either, and coffee is a rumour. Prices go up by ${(c.eco.inflation * 100).toFixed(1)}% a year, and the front wants twice as many shells as last month.`,
      `The Treasury has counted what a day of this war costs, and then counted again. The factories work at night, the shops are half empty, and prices rise by ${(c.eco.inflation * 100).toFixed(1)}% a year. Somebody has to pay, and you may choose who.`),
    options: [
      { label: 'Ration consumer goods', hint: 'Equipment ↑ · stability −2 · unions −6', apply: (_s, c) => { c.mil.equipArmy += 0.003 * c.eco.gdp; stab(c, -2); sway(c, 'labour', -6); return 'The ration books are blue. Children start collecting the stamps.'; } },
      { label: 'Borrow', hint: 'Debt +1% of GDP · cash +1%', apply: (_s, c) => { c.eco.debt += 0.01 * c.eco.gdp; c.eco.cash += 0.01 * c.eco.gdp; return 'People queue to lend you their savings. You will have to pay them back one day.'; } },
      { label: 'A war tax on profits', hint: 'Corporate tax +2 points · business −8', apply: (_s, c) => { c.budget.taxCorporate = Math.min(0.6, c.budget.taxCorporate + 0.02); sway(c, 'business', -8); return 'The arms makers pay in full. They had really hoped nobody would ask.'; } },
    ],
  },
];

function frontAt(s: GameState, p: number) {
  for (const w of s.wars) { const f = w.fronts.find((x) => x.prov === p && x.by === s.player); if (f) return f; }
  return undefined;
}

/** Weekly while the player is at war: sometimes a war story lands on the desk. */
export function stepWarEvents(s: GameState) {
  const c = s.countries[s.player];
  if (!c?.alive || s.legacy?.status === 'opposition') return;
  const wars = warsOf(s, c.id);
  if (!wars.length || s.inbox.length >= 4 || s.tick - (s.stats.warEvt ?? -999) < 7 || nextRand(s) > 0.12) return;
  const w = wars[0];
  const e = (w.attackers.includes(c.id) ? w.defenders : w.attackers).find((x) => s.countries[x]?.alive) ?? -1;
  if (e < 0) return;
  const myFronts = w.fronts.filter((f) => f.by === c.id);
  const theirFronts = w.fronts.filter((f) => f.by !== c.id && s.owner[f.prov] === c.id);
  const others = s.countries.filter((x) => x.alive && x.id !== c.id && x.id !== e && !w.attackers.includes(x.id) && !w.defenders.includes(x.id));
  const friend = others.filter((x) => getRelation(s, c.id, x.id) > 30).sort((a, b) => strength(b) - strength(a))[0];
  const neutral = others.filter((x) => isMajor(s, x.id) && Math.abs(getRelation(s, c.id, x.id)) < 40 && Math.abs(getRelation(s, e, x.id)) < 40)[0] ?? others.filter((x) => isMajor(s, x.id))[0];
  const opts: { id: string; data: Record<string, number> }[] = [];
  const p = myFronts[0]?.prov ?? -1;
  if (myFronts.some((f) => f.progress > 0.4)) opts.push({ id: 'war_siege', data: { w: w.id, e, p: myFronts.sort((a, b) => b.progress - a.progress)[0].prov } });
  if (friend) opts.push({ id: 'war_volunteers', data: { w: w.id, e, x: friend.id } });
  if (p >= 0) opts.push({ id: 'war_atrocity', data: { w: w.id, e, p } }, { id: 'war_general', data: { w: w.id, e, p } }, { id: 'war_hero', data: { w: w.id, e, p } });
  if (theirFronts.length) opts.push({ id: 'war_sabotage', data: { w: w.id, e, p: theirFronts[0].prov } });
  if (neutral && s.tick - w.start > 20) opts.push({ id: 'war_mediator', data: { w: w.id, e, x: neutral.id } });
  if (friend && isMajor(s, friend.id)) opts.push({ id: 'war_arms', data: { w: w.id, e, x: friend.id } });
  if (warSupport(c) < 0.55) opts.push({ id: 'war_protest', data: { w: w.id, e } });
  if (neutral) opts.push({ id: 'war_pows', data: { w: w.id, e, x: neutral.id } });
  if (c.eco.inflation > 0.05 || c.mil.warEconomy) opts.push({ id: 'war_economy', data: { w: w.id, e } });
  const fresh = opts.filter((o) => s.tick - (s.stats[`we:${o.id}`] ?? -999) > 40);
  if (!fresh.length) return;
  // the story told least often comes first
  const few = Math.min(...fresh.map((o) => s.stats[`wn:${o.id}`] ?? 0)), next = fresh.filter((o) => (s.stats[`wn:${o.id}`] ?? 0) === few);
  const pick = next[Math.floor(nextRand(s) * next.length)];
  if (few) pick.data.v = few;
  s.stats[`wn:${pick.id}`] = few + 1;
  s.stats.warEvt = s.tick;
  s.stats[`we:${pick.id}`] = s.tick;
  const it: InboxItem = { uid: s.nextInbox++, id: pick.id, tick: s.tick, expires: s.tick + 8, urgent: pick.id === 'war_atrocity', data: pick.data };
  s.inbox.push(it);
  s.lastEventTick = s.tick;
  void alliesOf; void clamp; void logEvent;
}
