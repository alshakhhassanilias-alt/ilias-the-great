/**
 * Things that happen. Decision events put a choice in front of the player (the game pauses until
 * answered); world events hit AI countries and appear in the news, shifting the global situation.
 * Everything is driven by the seeded RNG, so a seed + the same choices give the same history.
 */
import { Land, He, borderTown, capitalOf, folk, him, land, oneOf, town } from './cards';
import { EVENTS4 } from './events4';
import { EVENTS5 } from './events5';
import { EVENTS6 } from './events6';
import { EVENTS8 } from './events8';
import { EVENTS11 } from './events11';
import { EVENTS12 } from './events12';
import { EVENTS13 } from './events13';
import { EVENTS14 } from './events14';
import { EVENTS19 } from './plotcards';
import { EVENTS20 } from './peoplecards';
import { EVENTS21 } from './leaguecards';
import { EVENTS22 } from './clashcards';
import { EVENTS23 } from './homecards';
import { EVENTS18, clearPassed, stepComebacks } from './comebacks';
import { EVENTS15 } from './events15';
import { EVENTS16 } from './events16';
import { EVENTS17 } from './events17';
import { OP_EVENTS } from './operations';
import { stepDirector } from './director';
import { EVENTS7, rememberChoice } from './events7';
import { storyEvents } from './story';
import type { Geo } from './geo';
import { nextRand } from './rng';
import { clamp } from './util';
import { logEvent } from './log';
import { addRelation, alliesOf, areAtWar, getRelation, isAtWar, partnersOf } from './relations';
import { applyTreaty, neighborsOf } from './diplomacy';
import { declareWar, forcePeaceAll } from './war';
import type { Country, GameState, InboxItem } from './types';

import { withSilence } from './silence';
import { freshTopic, noteTopic, titleOf } from './cards';
import { type D, type EventDef, type EventOption, name, pay, stab, rep, money, canPay } from './eventkit';
import { asPurchase } from './treasury';
import { changeGov } from './alignment';
import { FACTIONS, sway } from './domestic';
export type { EventDef, EventOption };

export const EVENTS: EventDef[] = [
  {
    id: 'strike', icon: '✊', title: 'The unions name a day', weight: 1.2, cooldown: 90,
    eligible: (_s, c) => (c.eco.stability < 80 ? {} : null),
    text: (s, c) => { const p = c.politics?.factions.find((f) => f.id === 'labour')?.leader ?? folk(s, c, 'strike'); return `${p}, who speaks for the unions, has given you until Friday. If wages do not follow prices, the trains, the ports and the schools of ${c.name} stop together. ${He(p)} has the votes: four members in five said yes.`; },
    options: [
      { label: 'Raise public pay', hint: 'Costs 0.6% of GDP · stability +6 · unions +6 · inflation +0.4pt', enabled: canPay(0.006), apply: (s, c) => { sway(c, 'labour', 6); pay(s, c, 0.006); stab(c, 6); c.eco.monetary += 0.004; return `You sign at two in the morning (${money(c, 0.006)}). The trains run. Every other union in the country starts doing sums.`; } },
      { label: 'Bargain through the night', hint: 'They sign (11 in 20): stability +2 · If not: stability −3', apply: (s, c) => { if (nextRand(s) < 0.45) { stab(c, -3); return 'They walked out at dawn and took the cameras with them. The strike begins on Friday.'; } stab(c, 2); return 'Half the rise now, half next year. Nobody cheers, and on Friday everybody goes to work.'; } },
      { label: 'Break the strike', hint: 'Stability −7 · reputation −3 · business +5 · unions −8', apply: (_s, c) => { sway(c, 'business', 5); sway(c, 'labour', -8); stab(c, -7); rep(c, -3); return 'Soldiers drive the trains. The leaders are taken from their homes before breakfast.'; } },
    ],
  },
  {
    id: 'oil_spike', icon: '🛢', title: 'Fuel has doubled', weight: 1, cooldown: 120,
    eligible: (_s, c) => (c.eco.energyCap < c.eco.energyDemand * 0.9 ? {} : null),
    text: (s, c) => `Petrol costs twice what it did in spring, and ${c.name} cannot cover its own needs. In ${town(s, c, 'oil_spike')} the taxi drivers parked across the main road this morning, locked their cars and went home.`,
    options: [
      { label: 'Pay part of every bill', hint: 'Costs 0.8% of GDP · stability +1 · unions +5', enabled: canPay(0.008), apply: (s, c) => { sway(c, 'labour', 5); pay(s, c, 0.008); stab(c, 1); return 'The state pays a third of every bill until summer. The taxis move.'; } },
      { label: 'Let prices rise', hint: 'Inflation +1.5pt · stability −3', apply: (_s, c) => { c.eco.monetary += 0.015; stab(c, -3); return 'People drive less, heat less and complain more. The treasury keeps its money.'; } },
      { label: 'Build power stations, fast', hint: 'Costs 0.5% of GDP · energy capacity +2.5% · regions −3', enabled: canPay(0.005), apply: (s, c) => { sway(c, 'regions', -3); pay(s, c, 0.005); c.eco.energyCap *= 1.025; return 'Turbines go up behind a school and next to a vineyard. Nobody was asked, and the lights stay on.'; } },
    ],
  },
  {
    id: 'border_incident', icon: '⚠', title: 'Four guards killed on the border with {n}', weight: 1.1, cooldown: 80,
    eligible: (s, c, geo) => {
      const n = neighborsOf(s, geo, c.id).filter((x) => getRelation(s, c.id, x) < 25 && !areAtWar(s, c.id, x));
      return n.length ? { n: n[Math.floor(nextRand(s) * n.length)] } : null;
    },
    text: (s, c, d) => `A patrol from ${land(s, d.n)} came over the line near ${borderTown(s, c, d.n, 'border_incident')} before dawn. Four of your border guards are dead, and two of theirs. Their ambassador says it was your men who crossed.`,
    options: [
      { label: 'Send a formal protest', hint: 'Relations −4 · nationalists −4', apply: (s, c, d) => { sway(c, 'nationalists', -4); addRelation(s, c.id, d.n, -4); return 'The note is firm, correct and two pages long. The families of the four were hoping for more.'; } },
      { label: 'Reinforce the border', hint: 'Costs 0.2% of GDP · readiness +5% · stability +1 · relations −10', enabled: canPay(0.002), apply: (s, c, d) => { pay(s, c, 0.002); c.mil.readiness = clamp(c.mil.readiness + 0.05, 0, 1); addRelation(s, c.id, d.n, -10); stab(c, 1); return 'Two brigades move up in the night. On the other side, engines start too.'; } },
      { label: 'Call their general', hint: 'Relations +8 · stability −1 · military −3', apply: (s, c, d) => { sway(c, 'military', -3); addRelation(s, c.id, d.n, 8); stab(c, -1); return 'Forty minutes on a bad line. The bodies are exchanged at noon, and both sides pull back two kilometres.'; } },
      { label: 'Declare war', hint: 'War begins at once · reputation −3, or −10 if you attack without a cause', apply: (s, c, d, geo) => { const r = declareWar(s, geo, c.id, d.n); return r.ok ? `The guns open up at dawn. You are at war with ${land(s, d.n)}.` : (r.reason ?? 'The army cannot start this war now.'); } },
    ],
  },
  {
    id: 'tech', icon: '🔬', title: 'It works in the laboratory', weight: 0.9, cooldown: 150,
    eligible: (_s, c) => (c.eco.tech > 20 ? {} : null),
    text: (s, c) => `${oneOf(s, 'tech', [`A team in ${town(s, c, 'tech')} has built a battery that charges in four minutes.`, `A team in ${town(s, c, 'tech')} has made a chip that needs a tenth of the power.`, `A team in ${town(s, c, 'tech')} has grown a wheat that lives on half the water.`])} It works in the laboratory. A foreign company has offered ${folk(s, c, 'tech')}, who leads the team, a house, a salary and forty assistants.`,
    options: [
      { label: 'Build the factory here', hint: 'Costs 1% of GDP · technology +4 · productivity +0.4%', enabled: canPay(0.01), apply: (s, c) => { pay(s, c, 0.01); c.eco.tech = clamp(c.eco.tech + 4, 0, 100); c.eco.tfp *= 1.004; c.mil.milTech += 1.5; return 'The first line opens in a hall that used to make tractors. The foreign company sends its congratulations.'; } },
      { label: 'Let our own firms license it', hint: 'Costs 0.3% of GDP · technology +1.5 · business +4', enabled: canPay(0.003), apply: (s, c) => { sway(c, 'business', 4); pay(s, c, 0.003); c.eco.tech = clamp(c.eco.tech + 1.5, 0, 100); return 'Six firms pay for the patent. Two of them will do something with it.'; } },
      { label: 'Let them go', hint: 'Nothing to pay · somebody else will sell it to you', apply: () => 'They fly out on a Sunday, with their families. In five years you will buy it from them.' },
    ],
  },
  {
    id: 'disaster', icon: '🌊', title: 'The river took half the town', weight: 0.8, cooldown: 140,
    eligible: () => ({}),
    text: (s, c) => `In one night the river took the lower half of ${town(s, c, 'disaster')}: eleven bridges, two hospitals, about four thousand homes. People are sleeping in school halls and asking who is coming.`,
    options: [
      { label: 'Rebuild all of it', hint: 'Costs 2% of GDP · infrastructure +1 · stability +2 · regions +6', enabled: canPay(0.02), apply: (s, c) => { sway(c, 'regions', 6); pay(s, c, 0.02); c.eco.infra = clamp(c.eco.infra + 1, 5, 100); stab(c, 2); return 'You promise it on the spot, in borrowed boots. The contracts are signed within a month, some of them very quickly.'; } },
      { label: 'Tents, water, medicine', hint: 'Costs 0.8% of GDP · infrastructure −3 · stability −2', enabled: canPay(0.008), apply: (s, c) => { pay(s, c, 0.008); c.eco.infra = clamp(c.eco.infra - 3, 5, 100); stab(c, -2); return 'Nobody goes hungry and nobody goes home. The bridges can wait, says the ministry.'; } },
      { label: 'Ask the world for help', hint: 'Gain 0.5% of GDP · reputation +2 · stability −4 · infrastructure −2 · nationalists −4', apply: (_s, c) => { sway(c, 'nationalists', -4); c.eco.cash += 0.005 * c.eco.gdp; stab(c, -4); rep(c, 2); c.eco.infra = clamp(c.eco.infra - 2, 5, 100); return 'Planes land with blankets and foreign flags on them. Some people are grateful. Some ask what their own state is for.'; } },
    ],
  },
  {
    id: 'scandal', icon: '📰', title: 'Nine families, every contract', weight: 0.9, cooldown: 120,
    eligible: (_s, c) => (c.eco.stability < 85 ? {} : null),
    text: (_s, c) => `A clerk from the public works ministry carried two boxes of paper into a newspaper office in ${capitalOf(c)}. For three years every road contract in the country went to the same nine families. The first story runs tomorrow.`,
    options: [
      { label: 'Open every file', hint: 'Costs 0.3% of GDP · stability +3 · tax collection +1pt · business −6', enabled: canPay(0.003), apply: (s, c) => { sway(c, 'business', -6); pay(s, c, 0.003); stab(c, 3); c.eco.collection = clamp(c.eco.collection + 0.01, 0.4, 0.98); return 'Prosecutors carry out computers for a week. Two of the nine families leave for the airport.'; } },
      { label: 'Bury it', hint: 'Business +4 · reputation −2 · it may come out later (3 in 4)', apply: (_s, c) => { rep(c, -2); sway(c, 'business', 4); return 'The paper is bought, the clerk is transferred, the boxes are lost. For now there is no story.'; } },
      { label: 'Give them one minister', hint: 'It holds (7 in 10): stability +1 · If not: the minister talks, stability −6', apply: (s, c) => { if (nextRand(s) < 0.3) { stab(c, -6); return 'The minister had kept copies of everything. By evening there are more boxes than before.'; } stab(c, 1); return 'One resignation, one tearful press conference. By the weekend the papers are writing about football.'; } },
    ],
  },
  {
    id: 'investment', icon: '🏭', title: '{From} wants to build here', weight: 1, cooldown: 100,
    eligible: (s, c) => { const p = partnersOf(s, c.id, 'trade'); return p.length ? { from: p[Math.floor(nextRand(s) * p.length)] } : null; },
    text: (s, c, d) => `${Land(s, d.from)} offers three factories near ${town(s, c, 'investment')} and nine thousand jobs. The small print asks for its own guards at the gate and a say in who gets hired.`,
    options: [
      { label: 'Take the whole offer', hint: 'Industrial capital +1.5% · relations +5 · stability −1 · nationalists −4', apply: (s, c, d) => { sway(c, 'nationalists', -4); c.eco.capital *= 1.015; addRelation(s, c.id, d.from, 5); stab(c, -1); return 'The steel frames are up by autumn. So is a fence with their flag on it.'; } },
      { label: 'Cross out the small print', hint: 'Industrial capital +0.8% · relations −2', apply: (s, c, d) => { c.eco.capital *= 1.008; addRelation(s, c.id, d.from, -2); return 'One factory instead of three, with your own guards at the gate.'; } },
      { label: 'Say no', hint: 'Stability +1 · nationalists +4 · business −4', apply: (_s, c) => { sway(c, 'nationalists', 4); sway(c, 'business', -4); stab(c, 1); return 'The delegation packs its models. A neighbour has already called them.'; } },
    ],
  },
  {
    id: 'refugees', icon: '🚸', title: 'Families at the crossing', weight: 1, cooldown: 100,
    eligible: (s, c, geo) => { const n = neighborsOf(s, geo, c.id).find((x) => isAtWar(s, x)); return n !== undefined ? { n } : null; },
    text: (s, c, d) => `The war in ${land(s, d.n)} has reached the road to ${borderTown(s, c, d.n, 'refugees')}. Six thousand people came through last night, most of them on foot, and the queue behind them is eleven kilometres long. The border police want to know: gate open or gate shut?`,
    options: [
      { label: 'Open the gate', hint: 'Costs 0.3% of GDP · population +0.2% · reputation +5 · stability −3', enabled: canPay(0.003), apply: (s, c) => { pay(s, c, 0.003); c.eco.pop *= 1.002; rep(c, 5); stab(c, -3); return 'Buses take them to sports halls and empty barracks. Some towns bring soup, some bring placards.'; } },
      { label: 'Shut the gate', hint: 'Stability +2 · reputation −5 · liberals −5', apply: (_s, c) => { sway(c, 'liberals', -5); stab(c, 2); rep(c, -5); return 'The gate closes at six. The cameras stay on the other side of it.'; } },
      { label: 'Pay for camps on their side', hint: 'Costs 0.15% of GDP · reputation +2 · nationalists +2', enabled: canPay(0.0015), apply: (s, c) => { sway(c, 'nationalists', 2); pay(s, c, 0.0015); rep(c, 2); return 'Rows of white tents, forty metres from your fence. You pay for the water.'; } },
    ],
  },
  {
    id: 'rates', icon: '🏦', title: 'Prices are up again', weight: 1.2, cooldown: 100,
    eligible: (_s, c) => (c.eco.inflation > 0.05 ? {} : null),
    text: (s, c) => { const p = folk(s, c, 'rates'); return `Prices are rising ${(c.eco.inflation * 100).toFixed(1)}% a year. ${p}, who runs the central bank, will raise interest rates on Thursday if you stand beside ${him(p)}. ${He(p)} will not do it alone.`; },
    options: [
      { label: 'Stand beside the governor', hint: 'Inflation −2pt · unemployment +0.6pt · stability −1 · business −4', apply: (_s, c) => { sway(c, 'business', -4); c.eco.monetary = 0; c.eco.inflation = Math.max(0.02, c.eco.inflation - 0.02); c.eco.unemployment += 0.006; stab(c, -1); return 'Loans get dear overnight. Building sites go quiet first, and then the prices do.'; } },
      { label: 'Keep money cheap', hint: 'Stability −1 · business +4 · prices go on rising', apply: (_s, c) => { sway(c, 'business', 4); stab(c, -1); return 'The governor reads out one sentence and takes no questions. Shops change their price tags again on Monday.'; } },
    ],
  },
  {
    id: 'coup_plot', icon: '🪖', title: 'Seven names on a list', weight: 1.4, cooldown: 120,
    eligible: (_s, c) => (c.eco.stability < 55 && c.gov !== 'D' ? {} : null),
    text: (_s, c) => `Your security chief puts a list on the desk: seven colonels, three meetings, one of them in a house outside ${capitalOf(c)}. They have talked about which bridges to close.`,
    options: [
      { label: 'Arrest all seven', hint: 'Stability +4 · readiness −10% · reputation −3 · military −8', apply: (_s, c) => { sway(c, 'military', -8); c.mil.readiness = clamp(c.mil.readiness - 0.1, 0.05, 1); stab(c, 4); rep(c, -3); return 'Seven doors at four in the morning. Their regiments wake up without commanders and with questions.'; } },
      { label: `Raise the army's pay`, hint: 'Costs 0.5% of GDP · stability +5 · military +6', enabled: canPay(0.005), apply: (s, c) => { sway(c, 'military', 6); pay(s, c, 0.005); stab(c, 5); return `New pay, new flats, a new officers' club. The meetings stop. The list stays in your drawer.`; } },
      { label: 'Give the country a freer press', hint: 'Stability +2 · reputation +3 · liberals +8 · military −5 · tax collection −1pt', apply: (_s, c) => { sway(c, 'liberals', 8); sway(c, 'military', -5); stab(c, 2); rep(c, 3); c.eco.collection = clamp(c.eco.collection - 0.01, 0.4, 0.98); return 'You take away their best argument. The colonels are transferred to seven different ends of the country.'; } },
    ],
  },
  {
    id: 'trade_offer', icon: '🤝', title: '{From} wants a trade deal', weight: 1.3, cooldown: 60,
    eligible: (s, c) => {
      const cand = s.countries.filter((x) => x.alive && x.id !== c.id && !areAtWar(s, x.id, c.id) && !s.treaties[c.id < x.id ? `${c.id}-${x.id}` : `${x.id}-${c.id}`]?.trade && getRelation(s, c.id, x.id) > -10 && x.eco.gdp > c.eco.gdp * 0.15);
      if (!cand.length) return null;
      cand.sort((a, b) => b.eco.gdp - a.eco.gdp);
      return { from: cand[Math.floor(nextRand(s) * Math.min(6, cand.length))].id };
    },
    text: (s, _c, d) => `A delegation from ${land(s, d.from)} is downstairs with a draft: lower tariffs both ways, from machine parts to medicine. Your exporters like it. Your farmers have read page nine.`,
    options: [
      { label: 'Sign it', hint: 'A trade agreement · relations up · political capital +2 · regions −3', apply: (s, c, d) => { sway(c, 'regions', -3); applyTreaty(s, c.id, d.from, 'trade'); return `Signed with ${land(s, d.from)}, two pens each. The first containers are booked before dinner.`; } },
      { label: 'Send them home politely', hint: 'Nothing changes · regions +2', apply: (_s, c) => { sway(c, 'regions', 2); return 'They take the draft with them. It will be offered to somebody else.'; } },
    ],
  },
  {
    id: 'arms_deal', icon: '💼', title: 'A buyer for your old tanks', weight: 0.7, cooldown: 150,
    eligible: (_s, c) => (c.mil.equipArmy > c.mil.troops * 80_000 ? {} : null),
    text: () => 'A middleman with good manners and no business card wants three hundred of your older tanks, and shells for them. He pays in advance. He will not say who for.',
    options: [
      { label: 'Sell, and ask nothing', hint: 'Gain 0.6% of GDP · readiness −4% · army equipment −3% · reputation −2', apply: (_s, c) => { rep(c, -2); c.eco.cash += 0.006 * c.eco.gdp; c.mil.readiness = clamp(c.mil.readiness - 0.04, 0.05, 1); c.mil.equipArmy *= 0.97; return `Three ships load at night. ${money(c, 0.012)} arrives from a bank nobody has heard of.`; } },
      { label: 'Refuse', hint: 'Reputation +1 · business −2', apply: (_s, c) => { sway(c, 'business', -2); rep(c, 1); return 'He thanks you for your time and asks for the way to the airport.'; } },
    ],
  },
  {
    id: 'harvest', icon: '🌾', title: 'The wheat did not come up', weight: 0.8, cooldown: 140,
    eligible: () => ({}),
    text: (s, c) => `It has not rained around ${town(s, c, 'harvest')} since spring. The co-operatives expect a third of a normal harvest, and the mills have six weeks of flour.`,
    options: [
      { label: 'Buy grain abroad', hint: 'Costs 0.6% of GDP · the shelves stay full', enabled: canPay(0.006), apply: (s, c) => { pay(s, c, 0.006); return 'Four ships are turned round at sea with a better offer. Bread costs what it did.'; } },
      { label: 'Ration flour', hint: 'Stability −4 · food output −2%', apply: (_s, c) => { stab(c, -4); c.eco.foodCap *= 0.98; return 'Two kilos a week for each household, with a stamp. Bakers open at five and are sold out by six.'; } },
      { label: 'Dig canals for next year', hint: 'Costs 0.4% of GDP · food capacity +1.5% · stability −3 · regions +5', enabled: canPay(0.004), apply: (s, c) => { stab(c, -3); sway(c, 'regions', 5); pay(s, c, 0.004); c.eco.foodCap *= 1.015; return 'This winter will be thin. The diggers are already in the fields for the next one.'; } },
    ],
  },
  {
    id: 'tax_demand', icon: '🗳', title: 'The tax on bread and shoes', weight: 1, cooldown: 100,
    eligible: (_s, c) => (c.budget.taxVat > 0.12 ? {} : null),
    text: (s, c) => { const p = folk(s, c, 'tax_demand'); return `${p} stands in a supermarket with a camera crew and puts back one item in five: "This is what the government takes." The clip has been seen eleven million times. The opposition wants the sales tax cut.`; },
    options: [
      { label: 'Cut VAT by two points', hint: 'Stability +4 · unions +4 · the budget loses that money every year', apply: (_s, c) => { sway(c, 'labour', 4); c.budget.taxVat = Math.max(0, c.budget.taxVat - 0.02); stab(c, 4); return 'Price tags are changed over a weekend. Some shops forget to.'; } },
      { label: 'Cut income tax by one point instead', hint: 'Stability +2 · business +4 · the budget loses that money every year', apply: (_s, c) => { sway(c, 'business', 4); c.budget.taxIncome = Math.max(0, c.budget.taxIncome - 0.01); stab(c, 2); return 'A little more on every payslip. The clip with the shopping basket goes on being shared.'; } },
      { label: 'Explain why you cannot', hint: 'Stability −2 · nothing is lost from the budget', apply: (_s, c) => { stab(c, -2); return 'You explain it well, for twenty minutes, on a channel that nobody was watching.'; } },
    ],
  },
  {
    id: 'ally_aid', icon: '🛡', title: '{A} is running out of shells', weight: 1.1, cooldown: 90,
    eligible: (s, c) => { const a = alliesOf(s, c.id).find((x) => isAtWar(s, x)); return a !== undefined ? { a } : null; },
    text: (s, _c, d) => `${Land(s, d.a)}, your ally, is firing more in a week than its factories make in a month. Their ambassador has brought a list. It is long, and it starts with "anything".`,
    options: [
      { label: 'Open the depots', hint: 'Costs 0.5% of GDP · relations +15 · reputation +2', enabled: canPay(0.005), apply: (s, c, d) => { pay(s, c, 0.005); addRelation(s, c.id, d.a, 15); s.countries[d.a].mil.equipArmy += 0.004 * c.eco.gdp; rep(c, 2); return 'The first train leaves with the wagons sealed. Everyone at the station knows what is in them.'; } },
      { label: 'Say you have none to spare', hint: 'Relations −8 · reputation −2', apply: (s, c, d) => { addRelation(s, c.id, d.a, -8); rep(c, -2); return 'The ambassador folds the list and thanks you. How full your depots are is no secret.'; } },
    ],
  },
  {
    id: 'deposit', icon: '⛏', title: 'Gas under the farmland', weight: 0.5, cooldown: 260,
    eligible: () => ({}),
    text: (s, c) => `The drill near ${town(s, c, 'deposit')} was looking for water. It found gas, enough for a generation. The farmer who owns the field has already been offered a lot of money by a man in a very clean car.`,
    options: [
      { label: 'Drill it ourselves', hint: 'Costs 1% of GDP · energy capacity +6% · nationalists +4', enabled: canPay(0.01), apply: (s, c) => { sway(c, 'nationalists', 4); pay(s, c, 0.01); c.eco.energyCap *= 1.06; return 'A state company, a state rig and a flag on top. The first flame burns in eleven months.'; } },
      { label: 'Sell the licence', hint: 'Gain 0.8% of GDP · energy capacity +3% · nationalists −4', apply: (_s, c) => { sway(c, 'nationalists', -4); c.eco.cash += 0.008 * c.eco.gdp; c.eco.energyCap *= 1.03; return `The bidding ends at ${money(c, 0.016)}. The clean car has a clean office here now.`; } },
    ],
  },
];

import { EVENTS2 } from './events2';
import { finalizeResolution, proposeResolution } from './politics';
import { EVENTS3 } from './events3';
import { EVENTS9 } from './events9';
import { EVENTS10 } from './events10';
/**
 * Every decision in the game. Built on first use rather than when this module loads: the event tables import modules
 * that import this one back, so whichever module happens to load first must not find a half-built list.
 */
let all: EventDef[] | null = null;
let byId: Map<string, EventDef> | null = null;
export function allEvents(): EventDef[] {
  return (all ??= withSilence([...EVENTS, ...EVENTS2, ...EVENTS3, ...EVENTS4, ...EVENTS5, ...EVENTS6, ...EVENTS7, ...EVENTS8, ...EVENTS9, ...EVENTS10, ...EVENTS11, ...EVENTS12, ...EVENTS13, ...EVENTS14, ...EVENTS18, ...EVENTS19, ...EVENTS20, ...EVENTS21, ...EVENTS22, ...EVENTS23, ...EVENTS15, ...EVENTS16, ...EVENTS17, ...OP_EVENTS, ...storyEvents()]));
}
/** (the list as an array-like for older callers and the tests) */
export const ALL_EVENTS: EventDef[] = new Proxy([] as EventDef[], {
  get: (_t, k) => { const a = allEvents() as unknown as Record<string | symbol, unknown>; const v = a[k]; return typeof v === 'function' ? (v as (...x: unknown[]) => unknown).bind(a) : v; },
  has: (_t, k) => k in allEvents(),
  ownKeys: () => Reflect.ownKeys(allEvents()),
  getOwnPropertyDescriptor: (_t, k) => Reflect.getOwnPropertyDescriptor(allEvents(), k),
});
export function eventById(id: string) { return (byId ??= new Map(allEvents().map((e) => [e.id, e]))).get(id)!; }

export const INBOX_MAX = 4;
const URGENT_TTL = 14;
const NORMAL_TTL = 40;

/** Put a decision in the player's inbox. It never stops the clock; it lapses if ignored. */
const GIVES_WAY = new Set(['brink_chance', 'standoff_side', 'path_trader', 'their_vote']);
export function pushInbox(s: GameState, id: string, data: D, ttl?: number): InboxItem | null {
  const def = eventById(id);
  if (!def) return null;
  // out of power (Legacy opposition or exile) the government's decisions are not yours: only your own campaign's are
  if (s.legacy && s.settings.mode === 'legacy' && s.legacy.status !== 'office' && !id.startsWith('legacy_') && !id.startsWith('opp_') && !id.startsWith('sit_o_')) return null;
  // a full desk: what is only a chance or somebody else's quarrel goes past you, so that what is yours is not buried
  if (s.inbox.length >= 4 && GIVES_WAY.has(id)) return null;
  const urgent = !!def.urgent;
  const it: InboxItem = { uid: s.nextInbox++, id, tick: s.tick, expires: s.tick + (ttl ?? def.ttl ?? (urgent ? URGENT_TTL : NORMAL_TTL)), urgent, data };
  s.inbox.push(it);
  s.lastEventTick = s.tick;
  noteTopic(s, id);
  if (def.weight <= 0) s.eventCooldown[id] = s.tick; // (also what the card's stable draws hang on: other people, other towns next time)
  s.recentEvents.push(id);
  if (s.recentEvents.length > 12) s.recentEvents.shift();
  return it;
}

/** Decision about the World Assembly: every half year a resolution is put to the vote. */
export function stepAssembly(s: GameState, geo: Geo) {
  if (s.tick % 26 !== 13 || s.tick < 20) return;
  const r = proposeResolution(s);
  if (!r) return;
  s.resolutions.push(r);
  if (s.resolutions.length > 12) s.resolutions.shift();
  const P = s.countries[s.player];
  if (!P.alive || r.target === s.player || s.inbox.length >= INBOX_MAX || r.victim === s.player || s.tick % 104 !== 13) { finalizeResolution(s, geo, r); return; }
  pushInbox(s, 'assembly', { rid: r.id }, 20);
}

/** Items the player ignored for too long lapse; their default consequence (if any) applies. */
function expireInbox(s: GameState, geo: Geo) {
  const c = s.countries[s.player];
  for (const it of s.inbox.filter((x) => x.expires <= s.tick)) {
    s.inbox = s.inbox.filter((x) => x !== it);
    const def = eventById(it.id);
    const msg = def.lapse ? def.lapse(s, c, it.data, geo) : 'The chance passed.';
    rememberChoice(s, it.id, -1, it.data);
    logEvent(s, `${titleOf(s, def, it.data)}: you gave no answer. ${msg}`, 'info', [s.player], it.urgent);
  }
}

/** Roll for new decisions. Rare by design: a few a year, never more than a handful waiting, never the same one twice in a row. */
export function rollPlayerEvent(s: GameState, geo: Geo) {
  const c = s.countries[s.player];
  if (!c.alive || s.victory) return;
  expireInbox(s, geo);
  clearPassed(s, geo);
  // follow-ups and queued decisions (ally attacked, ultimatums, ...) take priority
  // (the next part of a situation waits until there is room on the desk; it is not lost)
  const full = s.inbox.length >= 4;
  const due = s.scheduled.findIndex((x) => x.tick <= s.tick && !(full && x.id.startsWith('sit_') && s.tick - x.tick < 12));
  if (due >= 0) {
    const sc = s.scheduled.splice(due, 1)[0];
    let id = sc.id;
    if (id === 'pipeline') id = getRelation(s, s.player, sc.data.from) > 40 ? 'pipeline_bonus' : 'pipeline_cutoff';
    pushInbox(s, id, sc.data);
    return;
  }
  if (!s.victory && s.settings.randomEvents !== false && (!s.legacy || s.settings.mode !== 'legacy' || s.legacy.status === 'office') && stepComebacks(s, geo)) { if (s.dir) s.dir.next = Math.max(s.dir.next, s.tick + 4); return; }
  stepDirector(s, geo);
  if (s.settings.randomEvents === false) return;
  // ordinary events between the director's situations: one every two or three months, not one every half-year
  if (s.inbox.length >= 2 || s.tick < 8 || s.tick - s.lastEventTick < (s.settings.mode === 'legacy' ? 9 : 12) || s.tick % 2 !== 0) return;
  if (nextRand(s) > 0.3) return;
  const pool: { def: EventDef; d: D; w: number }[] = [];
  for (const def of allEvents()) {
    if (def.weight <= 0) continue;
    if ((s.eventCooldown[def.id] ?? -9999) + def.cooldown > s.tick) continue;
    if (s.recentEvents.includes(def.id) || !freshTopic(s, def.id)) continue;
    const d = def.eligible(s, c, geo);
    if (d) pool.push({ def, d, w: def.weight });
  }
  if (!pool.length) return;
  let r = nextRand(s) * pool.reduce((t, x) => t + x.w, 0);
  let pick = pool[0];
  for (const x of pool) { r -= x.w; if (r <= 0) { pick = x; break; } }
  s.eventCooldown[pick.def.id] = s.tick;
  pushInbox(s, pick.def.id, pick.d);
}

/** Answer an inbox item (`uid`; defaults to the oldest). */
export function resolveEvent(s: GameState, geo: Geo, option: number, uid?: number): { ok: boolean; message: string } {
  const it = uid === undefined ? s.inbox[0] : s.inbox.find((x) => x.uid === uid);
  if (!it) return { ok: false, message: 'No decision pending' };
  const def = eventById(it.id);
  const c = s.countries[s.player];
  const opt = def.options[option];
  if (!opt) return { ok: false, message: 'Unknown option' };
  if (opt.enabled && !opt.enabled(s, c)) return { ok: false, message: 'Cannot afford that option' };
  // every cost, income and loan in this decision is one line in the treasury ledger
  const title = titleOf(s, def, it.data);
  const msg = asPurchase(s, c, title, () => opt.apply(s, c, it.data, geo));
  s.inbox = s.inbox.filter((x) => x !== it);
  rememberChoice(s, it.id, option, it.data);
  logEvent(s, `${title}: ${msg}`, 'info', [s.player]);
  return { ok: true, message: msg };
}

// ------------------------------------------------------------------ world events (AI countries)
const WORLD: { id: string; w: number; run: (s: GameState, c: Country, geo: Geo) => string | null }[] = [
  { id: 'quake', w: 1, run: (_s, c) => { c.eco.damage = Math.min(1, c.eco.damage + 0.04); c.eco.infra = Math.max(5, c.eco.infra - 3); stab(c, -3); return `A major earthquake devastates ${c.name}`; } },
  { id: 'flood', w: 1, run: (_s, c) => { c.eco.foodCap *= 0.97; c.eco.damage = Math.min(1, c.eco.damage + 0.02); stab(c, -2); return `Severe floods hit ${c.name}, destroying crops and roads`; } },
  { id: 'strike', w: 1.4, run: (_s, c) => { stab(c, -5); return `Nationwide strikes paralyse ${c.name}`; } },
  { id: 'scandal', w: 1, run: (_s, c) => { stab(c, -4); return `Corruption scandal rocks the government of ${c.name}`; } },
  { id: 'boom', w: 1, run: (_s, c) => { c.eco.tfp *= 1.01; stab(c, 3); return `Tech boom lifts ${c.name}'s economy`; } },
  { id: 'deposit', w: 0.7, run: (_s, c) => { c.eco.energyCap *= 1.05; return `${c.name} announces a huge new energy discovery`; } },
  { id: 'coup', w: 0.5, run: (s, c, geo) => { if (c.eco.stability > 45 || (c.gov === 'D' && c.eco.stability > 22)) return null; c.eco.stability = 40; forcePeaceAll(s, geo, c.id, 'the army has seized power'); changeGov(s, c, 'A', 'the army seizes power and suspends the constitution'); return null; } },
  // regimes fall too: a weak autocracy can be swept away by its own people, a failing democracy by a strongman
  { id: 'revolution', w: 0.45, run: (s, c) => {
    if (c.gov === 'D' || c.gov === 'F' || c.eco.stability > 32) return null;
    const free = nextRand(s) < 0.55;
    c.eco.stability = 45;
    changeGov(s, c, free ? 'D' : 'A', free ? 'crowds topple the regime and free elections follow' : 'the regime falls, and a new strongman takes its place');
    return null;
  } },
  { id: 'emergency_rule', w: 0.35, run: (s, c) => {
    if ((c.gov !== 'D' && c.gov !== 'F') || c.eco.stability > 28) return null;
    changeGov(s, c, 'A', 'the president declares a state of emergency and rules by decree');
    return null;
  } },
  { id: 'famine', w: 0.6, run: (_s, c) => { if (c.eco.gdp / c.eco.pop > 6000) return null; c.eco.foodCap *= 0.95; stab(c, -6); return `Drought and food shortages push ${c.name} towards famine`; } },
  { id: 'incident', w: 1.6, run: (s, c, geo) => {
    const n = neighborsOf(s, geo, c.id).filter((x) => getRelation(s, c.id, x) < 15 && !areAtWar(s, c.id, x));
    if (!n.length) return null;
    const o = n[Math.floor(nextRand(s) * n.length)];
    addRelation(s, c.id, o, -12);
    return `Border clashes between ${c.name} and ${s.countries[o].name} raise tensions`;
  } },
  { id: 'summit', w: 0.8, run: (s, c, geo) => {
    const n = neighborsOf(s, geo, c.id).filter((x) => getRelation(s, c.id, x) > -20 && !areAtWar(s, c.id, x));
    if (!n.length) return null;
    const o = n[Math.floor(nextRand(s) * n.length)];
    addRelation(s, c.id, o, 10);
    return `${c.name} and ${s.countries[o].name} hold a friendly summit`;
  } },
];

export function stepWorldEvents(s: GameState, geo: Geo) {
  if (s.settings.randomEvents === false) return;
  if (s.tick % 2 !== 0 || nextRand(s) > 0.42) return;
  const alive = s.countries.filter((c) => c.alive && c.id !== s.player);
  // larger countries draw more headlines
  let r = nextRand(s) * alive.reduce((t, c) => t + Math.sqrt(c.eco.gdp), 0);
  let c = alive[0];
  for (const x of alive) { r -= Math.sqrt(x.eco.gdp); if (r <= 0) { c = x; break; } }
  const total = WORLD.reduce((t, e) => t + e.w, 0);
  let rr = nextRand(s) * total;
  let ev = WORLD[0];
  for (const e of WORLD) { rr -= e.w; if (rr <= 0) { ev = e; break; } }
  const text = ev.run(s, c, geo);
  if (text) logEvent(s, `${text}.`, 'info', [c.id], false);
}

/** What happens if the player lets a decision lapse: run its default outcome on a copy of the world. */
export function previewLapse(s: GameState, geo: Geo, uid: number): { text: string; fx: string[] } {
  const it = s.inbox.find((x) => x.uid === uid);
  if (!it) return { text: '', fx: [] };
  const def = eventById(it.id);
  if (!def.lapse) return { text: 'Nothing happens: the chance simply passes.', fx: [] };
  const t = structuredClone(s) as GameState;
  const a = s.countries[s.player], b = t.countries[t.player];
  let text = '';
  try { text = def.lapse(t, b, { ...it.data }, geo); } catch { return { text: 'The matter is decided without you.', fx: [] }; }
  const fx: string[] = [];
  const d = (label: string, v: number, unit = '', dp = 0) => { if (Math.abs(v) >= (dp ? 0.05 : 0.5)) fx.push(`${label} ${v > 0 ? '+' : '−'}${Math.abs(v).toFixed(dp)}${unit}`); };
  d('stability', b.eco.stability - a.eco.stability);
  const money = (b.eco.cash - b.eco.debt) - (a.eco.cash - a.eco.debt);
  if (Math.abs(money) > 0.0002 * a.eco.gdp) fx.push(`${money < 0 ? 'costs' : 'gains'} ${(Math.abs(money) / a.eco.gdp * 100).toFixed(2)}% of GDP`);
  d('reputation', b.reputation - a.reputation);
  if (a.politics && b.politics) {
    d('political capital', b.politics.pc - a.politics.pc);
    for (const f of b.politics.factions) { const f0 = a.politics.factions.find((x) => x.id === f.id); if (f0) d(FACTIONS.find((x) => x.id === f.id)?.short ?? f.id, f.mood - f0.mood); }
  }
  if (t.wars.length > s.wars.length && t.wars.some((w) => (w.attackers.includes(t.player) || w.defenders.includes(t.player)) && !s.wars.some((x) => x.id === w.id))) fx.unshift('WAR');
  return { text, fx: fx.slice(0, 5) };
}
