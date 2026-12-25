/** Situations 1: the troubles of the region and of the street. How they are written: sitkit.ts. */
import { anyOf, card, neighbourBy, o, others, sit, type Situation } from './sitkit';
import { he, He, his } from './cards';
import { getRelation, isAtWar } from './relations';
import { nextRand } from './rng';
import type { Country, GameState } from './types';
import type { Geo } from './geo';

/** income per person: the Fund does not come to rich countries */
export const rich = (c: Country) => c.eco.realGdp / Math.max(1, c.eco.pop) > 30000;
/** where the earth shakes */
const SEISMIC = new Set(['Turkey', 'Iran', 'Japan', 'Italy', 'Greece', 'Chile', 'Peru', 'Mexico', 'Indonesia', 'Philippines', 'Nepal', 'Pakistan', 'Afghanistan', 'China', 'Taiwan', 'Ecuador', 'Colombia', 'Guatemala', 'Haiti', 'Morocco', 'Algeria', 'New Zealand', 'Syria', 'Jordan', 'Israel', 'Lebanon', 'Armenia', 'Georgia', 'Azerbaijan', 'India', 'Myanmar', 'Papua New Guinea', 'Albania', 'Romania', 'Croatia', 'Iceland', 'United States of America', 'Kyrgyzstan', 'Tajikistan']);
const arid = (c: Country) => ['ME', 'AF', 'SA'].includes(c.region) || c.eco.foodCap < c.eco.foodDemand * 0.8;
const always = () => ({});
const minister = (s: GameState, c: Country) => { const l = c.cabinet ?? []; return { m: l[Math.floor(nextRand(s) * Math.max(1, l.length))]?.id ?? -1 }; };
const theMinister = (c: Country, id: number) => (c.cabinet ?? []).find((m) => m.id === id);
/** has the country a sea of its own? (kept with the story, so its words stay true) */
const sea = (c: Country, geo: Geo) => (c.provinces.some((p) => (geo.provinces[p]?.coast ?? 0) > 0) ? 1 : 0);

export const SITS1: Situation[] = [
  // ------------------------------------------------------------------ the region's troubles
  sit('refugees', '⛺', 'The refugees', { w: 3, urgent: true, opener: true,
    pick: (s, c, geo) => neighbourBy(s, c, geo, (x) => isAtWar(s, x.id) || x.eco.stability < 38),
    first: [
      card(({ s, d, n, edge }) => `Forty thousand people have walked out of ${n} to get away from ${isAtWar(s, d.n) ? 'the war' : 'the chaos'}. Tonight they are sleeping on the road outside ${edge}, in the rain. Aid workers say ten times as many are behind them. Your interior minister wants an answer before morning.`, [
        o('Open the border', { cost: 0.6, rep: 6, stab: -3, nat: -6, lib: 4 }, ({ edge }) => `The barrier goes up at five. In ${edge} people stand at their doors with bread and blankets, and some stand there with their arms folded.`, { next: [1, 14, { open: 1 }], later: 'you opened the border, and the country still argues about it', back: 'newcomers' }),
        o('Camps at the border, run by aid agencies', { cost: 0.3, rep: 3 }, 'In a week there are six thousand white tents in straight rows. The first baby born there is named after the road.', { next: [1, 14, { open: 0 }], later: 'you put them in tents at the border, and some of the tents are still there' }),
        o('Close the border', { stab: 2, rep: -7, rel: -8, nat: 5 }, 'The barrier stays down. A photograph of a girl asleep against it is on front pages in forty countries.', { news: ({ me, n }) => `${me} closes its border to the refugees of ${n}. The pictures go round the world.`, later: 'you closed the border, and nobody abroad has forgotten the pictures', back: 'train' }),
      ], { left: 'By morning they had cut the fence themselves.' }),
      card(({ d, n }) => `${d.open ? 'The refugees live in your cities now. Schools teach in two shifts, rents are up by a third, and every building site has hands' : 'The tents have become a town, with streets, shops and a football league. Half the children there have never seen anything else'}. Nobody is going back to ${n} this year. Rich countries offer to pay, if you keep them here.`, [
        o('Let them work', { invest: 0.6, jobs: 0.2, lab: -5, nat: -4, bus: 5 }, 'A stamp in a grey booklet, and six hundred bakeries, garages and kitchens have staff on Monday.'),
        o('Take the donors’ money', { cash: 1, rep: 2, nat: -2 }, 'Four ministers fly in, promise billions and fly out. Most of the money does come.', { news: ({ me }) => `Donors pledge billions to help ${me} carry its refugees.` }),
        o('Start sending them home', { stab: 3, rep: -6, nat: 6 }, 'Forty buses leave at dawn. Not everyone on them chose the seat.', { forget: 'newcomers' }),
      ], { title: 'The refugees, a year on', left: 'A year became two. Nobody decided anything, and everybody noticed.' }),
    ],
    second: [
      card(({ n, edge }) => `A train from ${n} has stopped on the bridge outside ${edge}. Eleven hundred people are on it, and no two of them have the same story. Under the seats of the last carriage your guards found five rifles. The driver says he will not reverse.`, [
        o('Let them in, and search everyone inside', { rep: 4, nat: -4 }, '', { bet: { p: [3, 4], say: 'nothing worse is on the train', win: [{ stab: 1 }, 'The rifles belonged to four deserters who wanted to sell them. The rest wanted soup.'], lose: [{ stab: -4, appr: -3 }, 'Three men walked out of the hall during the search. A week later you learn their names, from a crater outside a police station.'] }, later: 'you let the train across the bridge', back: 'newcomers' }),
        o('Women and children only', { rep: -2, stab: 1, lib: -3 }, 'It takes all day. On the platform, men lift children through the windows and stay behind.', { next: [1, 9], later: 'you split the families on the bridge' }),
        o('Push the train back', { rep: -6, rel: -6, nat: 4, stab: 1 }, 'A shunting engine couples up at dusk. People sing on the way back, and then they do not.', { later: 'you sent the train back over the bridge', back: 'train' }),
      ], { title: 'The train on the bridge', left: 'After two days without water the passengers got out and walked, in every direction.' }),
      card(({ ns, edge }) => `Three hundred fathers and brothers from the train are camped on ${ns} side of the bridge. Every evening their families stand on yours, and they shout across the river. A television crew has moved into the hotel in ${edge}.`, [
        o('Bring them over, one by one', { cost: 0.1, rep: 4, nat: -3, lib: 3 }, 'One name at a time over the loudspeaker. The crew films every single embrace.'),
        o('Move the families away from the river', { stab: 1, rep: -3, lib: -4 }, 'Buses take them to towns inland, where nobody can hear anybody.'),
      ], { title: 'Voices across the river', left: 'On the coldest night of the year four men tried to swim.' }),
    ] }),
  sit('water', '💧', 'The wells run dry', { w: 3, opener: true, pick: (_s, c) => (arid(c) ? {} : null),
    first: [
      card(({ at, p }) => `The water under ${at} has dropped another three metres. The taps run two days a week, and a tank of water costs more than a tank of petrol. ${p('water')}, the water minister, puts three plans on your desk and says the fourth is prayer.`, [
        o('Build a great water plant', { cost: 1.2 }, 'The biggest pumps ever ordered in the region are on a ship. For now there is a fence, a sign and a hole.', { note: 'opens in half a year', next: [1, 30], later: 'you built the great water plant, and it was not enough' }),
        o('Ration it now', { stab: -4, appr: -3 }, 'Every district gets its hour. Women set alarms for three in the morning to fill the bathtub.', { note: 'the farmers get the least', next: [3, 20], later: 'you rationed the water, and people learned to wash in a bucket' }),
        o('Buy it from the neighbours', { cost: 0.2, region: 4 }, 'A treaty, a pipe and a handshake. Somebody else has a hand on the tap now.', { note: 'you depend on them', next: [2, 24], later: 'you bought water from the neighbours' }),
      ], { left: 'Whole streets loaded their furniture on trucks and left for the capital.', by: { salt: 'water', role: 'Water minister' } }),
      card('The plant works. Two hundred engineers want a ceremony, the opposition wants the receipts, and there is more water than the country can drink.', [
        o('Open it with a feast', { appr: 4, infra: 3, food: 4 }, 'You turn a wheel that is not connected to anything. Then the fountains start, for the first time in twenty years, and children walk straight into them.', { news: ({ me }) => `Fresh water flows: ${me} opens its great water plant.` }),
        o('Sell what is left over', { cash: 0.5, region: 2, food: 2 }, 'Pipes run to three neighbours. Their thirst is on your books now.'),
      ], { title: 'The water plant opens', n: 2, left: 'It opened on a Tuesday, without a speech. The opposition gave one instead.' }),
      card('It has not rained since winter. The neighbours upstream want twice the price for the same water, and they have already closed one valve to show that they can.', [
        o('Pay', { cost: 0.5, stab: 3 }, 'The valve opens within the hour. They were very sure of you.'),
        o('Refuse, and ration', { stab: -3, region: -4, nat: 3 }, 'You read out their letter on television. Then the fields go brown.'),
      ], { title: 'The valve is closing', n: 2, left: 'They closed the second valve. You paid in the end, and more.' }),
      card(({ at, cap }) => `The farmers of ${at} are marching on ${cap}. They have brought their dead cattle on trailers, and they mean to leave them in front of your office.`, [
        o('Drill, and send water trucks', { cost: 0.6, stab: 3, reg: 5 }, 'Sixty rigs work through the night. An old man kisses the bonnet of a truck, and the cameras catch it.'),
        o('Stop them at the ring road', { stab: -3, reg: -6 }, 'Concrete blocks, a line of police and a smell that hangs over the capital for a week.'),
      ], { title: 'The farmers march', n: 2, left: 'They arrived, unloaded and went home. The smell stayed.' }),
    ],
    second: [
      card(({ at, p }) => `Someone in ${at} is getting rich on thirst. Every night forty tankers empty the public wells, and every morning they sell the water back, by the bucket. Everybody knows whose they are: ${p('boss')} pays the mayor, the police chief and two of your party’s branches.`, [
        o('Arrest them all in one night', { reg: 3 }, '', { bet: { p: [3, 5], say: 'nobody warns them', win: [{ stab: 3, appr: 4 }, 'Forty drivers, one mayor and a boss in pyjamas. In the morning the wells have water in them.'], lose: [{ stab: -3, appr: -2 }, 'The yard is empty when the police arrive. Two hours later so are the wells: somebody has poured diesel into them.'] }, later: 'you went after the people who stole the water' }),
        o('Buy a fleet of public tankers', { cost: 0.4, stab: 2, reg: 4 }, 'Two hundred blue trucks and a timetable. The price of a bucket falls by four tenths in a week.', { later: 'you put public water trucks on the road' }),
        o('Give them a licence, and tax it', { cash: 0.3, reg: -6, rep: -2 }, 'The tankers get number plates and a logo. The bucket costs what it did.', { later: 'you made the water thieves legal' }),
      ], { title: 'The people who sell water', left: 'A bucket costs a day’s wage now. The tankers have a new coat of paint.', by: { salt: 'boss', role: 'Owner of the tankers', about: true } }),
    ] }),
  sit('patron', '💰', '{N} sends a cheque', { w: 3, opener: true,
    pick: (s, c) => { const r = others(s, c, (x) => x.region === c.region && x.eco.gdp > c.eco.gdp * 2 && getRelation(s, c.id, x.id) > -10).sort((a, b) => b.eco.gdp - a.eco.gdp)[0]; return r ? { n: r.id } : null; },
    first: [
      card(({ n, m }) => `An envoy from ${n} drinks two cups of your coffee before he mentions the ${m(2)}. It would sit in your central bank, for as long as the friendship lasts. The friendship means your vote in the World Assembly, and some distance from their rivals. None of it will be written down.`, [
        o('Take all of it', { cash: 2, rel: 15 }, 'The money is there on Thursday. So is a list of people they would rather you did not invite.', { note: 'you owe them', next: [1, 22], later: 'you took their money, all of it' }),
        o('Take a part, promise nothing', { cash: 0.8, rel: 5 }, 'He writes a smaller number without looking up. “No strings,” he says, twice.', { later: 'you took some of their money and promised nothing', back: 'strings' }),
        o('Send him home', { rep: 3, rel: -6, nat: 4 }, 'You thank him for the visit. He leaves the cheque book open on the table a little too long.', { later: 'you sent their envoy home with his cheque' }),
      ], { left: 'The envoy waited three days in his hotel. Then he took the money to someone who answers.' }),
      card(({ n, m }) => `The envoy is back, without small talk. ${n} wants two of your battalions on its border by the end of the month, and your vote against its rival next week. Of the ${m(2)} you took, more than half is already spent.`, [
        o('Do what they ask', { rel: 10, cash: 0.5, rep: -4, mil: -3 }, 'Your soldiers guard a line on somebody else’s map. A second cheque arrives, smaller.'),
        o('Refuse, and send the money back', { cash: -1.2, rel: -15, rep: 4, appr: 3 }, 'You read their letter aloud on the evening news. In the cafés people stand up.', { news: ({ me, n }) => `${me} refuses the demands of ${n}, and the money goes back.` }),
      ], { title: '{N} wants its favour', left: 'They voted for you in the Assembly, with your own nameplate. Nobody stopped them.' }),
    ],
    second: [
      card(({ n, at }) => `A company from ${n} wants to rent farmland outside ${at}: an area the size of a province, for fifty years. It would bring pumps, roads and machines. Every sack of grain would go on a ship to ${n}. The farmers who live there read about it in the newspaper.`, [
        o('Sign for all of it', { cash: 1.2, rel: 8, reg: -6, nat: -4 }, 'The contract has two hundred pages. The word “villages” is on the last one, under “obstacles”.', { later: 'you rented out the land for fifty years', back: 'land' }),
        o('Half the land, and half the harvest stays', { cash: 0.5, rel: 3, food: 1.5, reg: -2 }, 'They hate it, and sign. The first harvest is split at the scales, sack by sack, with both sides counting.', { later: 'you rented out half the land and kept half the harvest' }),
        o('No: the land is not for rent', { rel: -5, nat: 4, reg: 4 }, 'The farmers find out the same way: in the newspaper. This time they buy two copies.', { later: 'you refused to rent them the land' }),
      ], { title: '{N} wants your farmland', left: 'The governor signed it himself. His new house has a view of the pumps.' }),
    ] }),
  sit('smugglers', '🚚', 'Smugglers on the border', { w: 2, urgent: true,
    pick: (s, c, geo) => neighbourBy(s, c, geo, (x) => x.eco.stability < 50 || isAtWar(s, x.id)),
    first: [
      card(({ n, edge }) => `Trucks without lights come over from ${n} every night, with pills one way and guns the other. On Tuesday a customs officer near ${edge} asked one to stop. He was twenty-six. The army wants permission to shoot first.`, [
        o('Let the army shoot', { stab: 2, mil: 5 }, 'Drones over the valley, and orders that fit on one line. The first convoy burns for two days.', { note: 'it may come to a clash with them', next: [1, 10, { hard: 1 }], later: 'you let the army shoot at the convoys' }),
        o('Joint patrols with them', { rel: 6 }, 'Your officers and theirs share a jeep, a thermos and no jokes.', { note: 'slower and quieter', next: [1, 16, { hard: 0 }], later: 'you sent out patrols together with them' }),
        o('Build a wall', { cost: 0.5, stab: 3, rel: -3 }, 'Eight metres of concrete, with cameras. The smugglers send a drone to look at it.', { later: 'you built the wall' }),
      ], { left: 'The next officer did not ask anyone to stop.' }),
      card(({ d, n }) => (d.hard ? `Your soldiers ambushed a convoy last night, and the escort shot back like soldiers. They were soldiers: a unit of the army of ${n}, paid by the load. Six are dead on both sides, and their capital is shouting first.` : `The joint patrols followed one truck all the way home. Home was the garage of a general in ${n}. Their government turns white, and asks you, very politely, not to mention it.`), [
        o('Demand an apology, out loud', { appr: 3, rel: -12 }, 'You hold up the photographs on television. Their ambassador says they could be of anyone.'),
        o('Settle it in a quiet room', { rel: 8, rep: 2 }, 'Two chiefs of intelligence have dinner. By spring that road is empty, and nobody ever says why.'),
      ], { title: 'What the convoy was hiding', left: 'The story came out anyway, in their version.' }),
    ],
    second: [
      card(({ n, edge }) => `Under a carpet shop in ${edge} there is a door, and behind it a tunnel to ${n}: eight hundred metres long, with rails, lamps and a fan. Two tonnes a night, the engineers guess, for years. The people who use it do not know you have found it.`, [
        o('Blow it up on camera', { appr: 2, stab: 1, rel: -3 }, 'A thump, a hole in the street and a very surprised carpet dealer. By Friday the price of everything illegal has doubled.', { later: 'you blew up the tunnel for the cameras' }),
        o('Leave it open, and watch', { intel: 5 }, 'You rent the flat upstairs and plant microphones in the lamps. The trolleys squeak past all night.', { note: 'something worse may come through', next: [1, 8], later: 'you left the tunnel open and listened' }),
        o('Follow the money', { rep: 3, bus: -4, tax: 0.5 }, 'It leads to your own head of customs, his two brothers, and a hotel that has never had a guest.', { later: 'you followed the money from the tunnel to your own customs house' }),
      ], { title: 'The tunnel', left: 'Somebody sold the discovery before you could use it. The tunnel is full of water now.' }),
      card(({ n }) => `The microphones pick up something new. Tomorrow night eleven crates come through from ${n}, and four of them hold rockets that can bring down an airliner. If you take them, the tunnel is finished as a source. If you wait, you might learn who ordered them.`, [
        o('Take the crates', { stab: 3, appr: 3, mil: 3 }, 'Lights, shouting, eleven crates. The man who came to collect them is a dentist.'),
        o('Let them through, and follow', { stab: 0 }, '', { bet: { p: [1, 2], say: 'you do not lose them', win: [{ intel: 6, stab: 4, appr: 4 }, 'They lead you to a farm, a list and nineteen names. All nineteen are in cells by breakfast.'], lose: [{ stab: -5, appr: -5 }, 'The truck drives into a covered market and four trucks drive out. You have lost four rockets in your own country.'] } }),
      ], { title: 'Eleven crates', left: 'The crates came through on time. Nobody knows where they went.' }),
    ] }),
  sit('bread', '🍞', 'The price of bread', { w: 3, opener: true, pick: (_s, c) => (!rich(c) && (c.eco.debt / c.eco.gdp > 0.55 || c.eco.inflation > 0.06) ? {} : null),
    first: [
      card('The International Monetary Fund will help you roll over the debt, on one condition: no more cheap bread. A loaf would cost twice as much by spring. Your finance minister says there is no other money. Your police chief says he knows how this one ends.', [
        o('End the subsidy tonight', { cash: 1.5, debt: -1, appr: -3 }, 'The decree is signed at midnight, so that the bakers can change the signs before anyone is awake.', { note: 'riots are likely', next: [1, 5, { cut: 2 }], later: 'you doubled the price of bread overnight' }),
        o('End it over three years', { cash: 0.6, appr: -1 }, 'The Fund’s economist sighs through his nose, and agrees. The loaf gets a little smaller every month.', { note: 'smaller protests', next: [1, 8, { cut: 1 }], later: 'you let the price of bread creep up' }),
        o('Tell the Fund no', { appr: 4, debt: 1, lab: 5, nat: 4 }, 'You do it live, with a loaf in your hand. The lenders watch too, and add a percent.', { later: 'you sent the Fund away with a loaf in your hand' }),
      ], { left: 'The Fund’s team flew home. The next loan cost more, and so did the bread.' }),
      card(({ d, cap }) => (d.cut === 2 ? `Bread doubled overnight. By noon there are crowds in every city, and in ${cap} a bakery is burning with the bread still in it. The police have been awake for three days.` : `Prices creep up and the unions have called a day of anger. It is smaller than feared so far: whistles, saucepans and a very large paper loaf.`), [
        o('Send in the riot police', { stab: 3, rep: -5, lib: -7 }, 'By morning the squares are clean and wet. A nurse has counted the head wounds, and she has a phone.'),
        o('Cash for the poorest families', { cost: 0.6, stab: 4, appr: 2 }, 'A card, a code, a small sum on the first of the month. The saucepans go back to the kitchen.'),
        o('Go on television and explain', { pc: -8, appr: 4 }, 'Twenty minutes, no notes, one honest number. You hear a neighbour’s window shut, and then, somewhere, clapping.'),
      ], { title: 'Bread and the streets', left: 'It burned itself out in ten days. So did a town hall.' }),
    ],
    second: [
      card(({ p, at }) => `On paper the state granary holds wheat for ninety days. ${p('miller')}, a warehouse clerk in ${at}, has photographed what is really there: wheat for twelve, and sand under it. Someone has been selling the rest for years. The bakers do not know yet.`, [
        o('Buy wheat tonight, at any price', { cost: 0.5, stab: 2 }, 'Three ships turn round in mid-ocean. The brokers smell the hurry, and charge for it.', { later: 'you bought wheat at any price and told nobody why' }),
        o('Tell the country the truth', { rep: 3, appr: 3, stab: -3 }, ({ last }) => `The queues form while you are still speaking. But the clerk gets a medal, and it is hard to riot against a government that shows you the sand. “I only counted,” says ${last('miller')}.`, { later: 'you showed the country the sand in the granary', back: 'miller' }),
        o('Ration flour and say nothing', { stab: -2, appr: -2, food: 1 }, 'A card for every family, and a story about lorries. The clerk is moved to a warehouse with nothing in it.', { later: 'you hid the empty granary' }),
      ], { title: 'Sand in the granary', left: 'On the thirteenth day the bakers found out.', by: { salt: 'miller', role: 'Warehouse clerk' } }),
    ] }),
  sit('court', '👑', 'Whispers at court', { w: 3, opener: true, pick: (_s, c) => (c.gov === 'M' || c.gov === 'A' ? {} : null),
    first: [
      card(({ c, p }) => `${p('prince')}, ${c.gov === 'M' ? 'a cousin of the royal house' : 'who commands your own guard'}, has had seven dinners this month with old families and colonels. No wives, no music, phones left at the door. Your intelligence chief calls it a plot. Others at court call it dinner.`, [
        o('Arrest everyone before dawn', { stab: 2, rep: -4 }, 'Armoured cars in a street with rose gardens. One guest is still holding his napkin.', { note: 'then comes the trial', next: [1, 9, { arrest: 1 }], later: 'you arrested a whole dinner party before dawn' }),
        o('Give the host a post beside you', { mil: 4, reg: 4 }, 'A title, a car, and the office next to yours, with a thin wall.', { note: 'close enough to watch, or to strike', next: [1, 18, { arrest: 0 }], later: 'you gave the plotter the office next to yours', back: 'plotter' }),
        o('Wait, and listen', { intel: 1 }, 'There is a twelfth dinner. Now one of the waiters is yours.', { note: 'they may move first', next: [1, 12, { arrest: 2 }], later: 'you waited to see what the plotters would do' }),
      ], { left: 'The dinners went on. The number of colonels went up.', by: { salt: 'prince', role: 'At your court', about: true } }),
      card(({ d, last }) => (d.arrest === 1 ? `The trial opens on Monday. The evidence is a guest list, and foreign papers call it a purge. ${last('prince')}’s mother has asked to see you. She has brought photographs.` : d.arrest === 0 ? `${last('prince')} works hard, forgets nobody’s name and is cheered in the street. Yesterday a crowd got the order wrong, and cheered you second.` : `A battalion refused its orders last night and started its engines. It was stopped at the bridge, by one captain and a parked bus. ${last('prince')} is in custody.`), [
        o('Show mercy', { rep: 5, stab: -1 }, 'A plane at night, one suitcase, a villa abroad. The court breathes out.', { forget: 'plotter' }),
        o('Make an example', { stab: 3, rep: -6 }, 'The sentence takes four minutes to read. Nobody at court gives dinners any more.', { news: ({ me }) => `${me}: the plotters are sentenced. It took four minutes.`, forget: 'plotter' }),
        o('Share some power', { stab: 4, pc: -10, lib: 5 }, 'A council with nine chairs and real minutes. Some of those who whispered now have to speak up.'),
      ], { title: 'The end of the dinners', left: 'You put it off. At court, that is an answer too.' }),
    ],
    second: [
      card(({ c, p }) => `A letter from a hotel abroad, written by hand. ${p('exile')}, ${c.gov === 'M' ? `your half-${he(p('exile')) === 'he' ? 'brother' : 'sister'}, sent away by your father` : `${he(p('exile')) === 'he' ? 'son' : 'daughter'} of the man who ruled before you`}, is ill and wants to come home to die. ${He(p('exile'))} asks for nothing else. Within a day three regiments have drunk ${his(p('exile'))} health.`, [
        o('Let him come home', { rep: 4 }, '', { bet: { p: [2, 3], say: 'it is the truth', win: [{ stab: 3, appr: 3 }, ({ p }) => `${He(p('exile'))} kisses the runway, and lives for five more weeks, in a garden. You sit there twice. The regiments send flowers.`], lose: [{ stab: -5, mil: -4 }, ({ last }) => `No stick, no wheelchair: ${last('exile')} walks off the plane. By the end of the month there is a new photograph on the wall in half the barracks.`] }, later: 'you let the exile come home' }),
        o('Pay for the best clinic, there', { cost: 0.1, stab: 1 }, 'A private room, a view of a lake and two of your people in the corridor. The bills come every month, and so do the letters.', { later: 'you paid to keep the exile comfortable, and far away' }),
        o('Publish the letter as a trick', { nat: 4, rep: -3, lib: -4 }, 'The handwriting is on every front page. In spring there is a funeral, abroad, and it was not a trick.', { later: 'you called a dying exile a liar' }),
      ], { title: 'A letter from the exile', left: 'There was a second letter. It went to the regiments.' }),
    ] }),
  sit('spillover', '💥', 'The war next door', { w: 4, urgent: true, pick: (s, c, geo) => (isAtWar(s, c.id) ? null : neighbourBy(s, c, geo, (x) => isAtWar(s, x.id))),
    first: [
      card(({ n, edge }) => `Four shells from the war in ${n} came down on a village outside ${edge} last night. One hit the school; it was a holiday. Four people are dead. Fighters from the other side are using your forest to move men, and both armies say it was not them.`, [
        o('Fortify the border, warn both sides', { cost: 0.4, stab: 2 }, 'Tanks in the wheat and the same letter to two capitals. The next shells fall on their own side.', { later: 'you dug in along the border and stayed out of it' }),
        o('Strike the fighters in the forest', { appr: 3, rel: -10, mil: 5 }, 'Three camps, two minutes. Your pilots paint small trees on their planes.', { note: 'they will answer', next: [1, 10], later: 'you bombed the camps across the border' }),
        o('Offer them your capital for talks', { rep: 4 }, 'Both send a colonel and an interpreter. They agree on the lunch, and to come back.', { fn: ({ s }) => { s.stats.mediations = (s.stats.mediations ?? 0) + 1; }, later: 'you invited both sides to talk' }),
      ], { left: 'The next shell hit a farm. Then nobody slept near the border.' }),
      card(({ n, edge }) => `They have answered. A rocket hit the Saturday market in ${edge}, among the fruit stalls. ${n} says it knows nothing about it. Your generals have a map with a line on it, ten kilometres inside the other country.`, [
        o('Bury the dead, keep the army home', { appr: -2, rep: 3 }, 'You walk behind the coffins for two kilometres. Someone shouts at you, and you let him.'),
        o('Take the ten kilometres', { stab: 2, rel: -15, rep: -3, mil: 6 }, 'By evening your soldiers are digging in someone else’s orchard. “For now,” says the order.', { news: ({ me, n }) => `${me} sends troops ten kilometres into ${n} to keep the war away from its towns.` }),
      ], { title: 'The market', left: 'A second rocket came on the next market day. The stalls were empty by then.' }),
    ],
    second: [
      card(({ n, edge }) => `A fighter jet has come down in a potato field outside ${edge}. The pilot is alive, and eating soup with the farmer. He was fighting in ${n}. Two governments want him, both want the wreck, and your engineers are already standing round it with torches.`, [
        o('Hand him over to {n}', { rel: 9, rep: -3 }, 'A car at the border, a salute, a quick handover. You do not ask what happens next.', { later: 'you handed the pilot over at the border' }),
        o('Keep him until the war is over', { rep: 4, rel: -4 }, 'That is what the law says, and hardly anybody ever does it. He helps with the harvest.', { later: 'you kept the pilot safe until it was over', back: 'pilot' }),
        o('Take the jet to pieces first', { intel: 6, tech: 0.3, rel: -8 }, 'You give it back in fourteen crates, with an apology. Some screws are left over.', { later: 'you took their jet to pieces' }),
      ], { title: 'A jet in the potatoes', left: 'At night a helicopter came for the pilot. Nobody had asked you.' }),
    ] }),
  // ------------------------------------------------------------------ energy and money
  sit('gas', '🔥', 'The gas field', { w: 2, opener: true, pick: (s, c, geo) => (c.eco.energyCap < c.eco.energyDemand * 1.1 && nextRand(s) < 0.7 ? { sea: sea(c, geo) } : null),
    first: [
      card(({ d, at }) => `A drill ship cannot lie, says the geologist. ${d.sea ? 'Under the sea, a day’s sail from the coast,' : `Under the empty land beyond ${at}`} there is gas for forty years. Three companies want it: a Western one, an Eastern one that belongs to its state, and your own, which has two rigs and a lot of pride.`, [
        o('The Western company', { west: 3 }, 'They bring lawyers first, then rigs. Their share is on page ninety, in small print, and it is large.', { note: 'they keep a big share', next: [1, 30, { who: 1 }], fn: ({ c }) => { c.orient = Math.min(1, (c.orient ?? 0) + 0.05); }, later: 'you gave the gas to a Western company' }),
        o('The Eastern company', { east: 3, west: -1 }, 'Signed in one afternoon, in their capital. Nobody there asks about page ninety.', { note: 'they keep a big share', next: [1, 30, { who: 2 }], fn: ({ c }) => { c.orient = Math.max(-1, (c.orient ?? 0) - 0.05); }, later: 'you gave the gas to an Eastern company' }),
        o('Your own company', { nat: 5 }, 'The flag goes up on a second-hand rig. The first drill bit breaks on Wednesday.', { note: 'a year, but you keep every coin', next: [1, 52, { who: 0 }], later: 'you drilled for the gas yourselves' }),
      ], { left: 'The three companies went on bidding for a year, against a silence.' }),
      card(({ d }) => `A blue flame at the end of a pipe: the first gas is here. ${d.who ? 'The foreign partner has already sent its bill, and taken its share.' : 'All of it is yours, and so were the two years of jokes.'} Now everyone has an idea what the money is for.`, [
        o('Put it in a fund for later', { cash: 1.8, energy: 12 }, 'Nobody cheers for a fund. In twenty years somebody will.', { news: ({ me }) => `First gas: ${me} becomes an energy producer.` }),
        o('Cheaper bills for every home', { appr: 5, energy: 12 }, 'The bill falls by a third in the coldest month. People pin it to the fridge.'),
      ], { title: 'First gas', left: 'The money went into the budget, and nobody can say where it came out.' }),
    ],
    second: [
      card(({ p, at }) => `The country is short of power, and the old station at ${at} could give it. It has been shut for thirteen years. ${p('eng')}, who ran it, can start it in six weeks. There are cracks in the pressure vessel, and nobody agrees how deep they go.`, [
        o('Start it now', { energy: 6 }, '', { bet: { p: [4, 5], say: 'the vessel holds', win: [{ appr: 3 }, 'It shudders, coughs and runs. The street lamps are on all night for the first time in years.'], lose: [{ energy: -8, stab: -4, appr: -5, damage: 0.6 }, 'It runs for thirty days. The bang is heard forty kilometres away, and the cracks were deep.'] }, later: 'you started the old power station, cracks and all' }),
        o('Repair it properly first', { cost: 0.8, energy: 7 }, ({ last }) => `${last('eng')} welds the last seam in person, in a clean shirt. It is late, over budget and safe.`, { later: 'you paid to repair the old power station properly' }),
        o('Tear it down, save power instead', { energy: 1, lib: 4, bus: -4, reg: -2 }, 'The chimney folds in on itself, very slowly. Factories get a letter about switching off at six.', { later: 'you pulled the old power station down' }),
      ], { title: 'The old power station', left: 'The lamps went on flickering, and so did the argument.', by: { salt: 'eng', role: 'Former head of the station' } }),
    ] }),
  sit('scandal', '📰', 'The minister’s villa', { w: 3, opener: true, pick: minister,
    first: [
      card(({ c, d }) => { const m = theMinister(c, d.m); return `Six photographs, taken from a boat: a white villa by the water, two pools, a private jetty. It was paid for in cash, and it belongs to ${m?.name ?? 'one of your ministers'}. ${m ? He(m.name) : 'He'} would have had to save every salary for ninety years. The newspaper says it has more.`; }, [
        o('Sack the owner today', { appr: 2, stab: -1 }, 'The desk is cleared by noon. In cabinet, everyone suddenly rents.', { note: 'the minister will not forgive you', fn: ({ c, d }) => { const m = theMinister(c, d.m); if (m) m.loyalty = Math.max(0, m.loyalty - 40); }, later: 'you sacked a minister over a villa' }),
        o('Ask a judge to look into it', { rep: 3 }, 'You choose a retired judge who has no friends. It is a good choice, and you regret it at once.', { note: 'the judge may find more', next: [1, 12], later: 'you let a judge look into the minister’s villa' }),
        o('Call it a smear', { appr: -3 }, '', { bet: { p: [1, 2], say: 'it blows over', win: [{}, 'You call it a campaign of lies. Then a football club goes bankrupt, and people talk about that.'], lose: [{}, 'You call it a campaign of lies. The newspaper thanks you, and prints the date of the next batch.', { next: [1, 16, { cover: 1 }] }] }, later: 'you called the photographs of the villa a lie' }),
      ], { left: 'The villa got a nickname, and the nickname was yours.' }),
      card(({ d }) => (d.cover ? 'The second batch is worse. There are bank transfers, and there is your party treasurer on the private jetty, waving.' : 'The judge asked about one villa and found forty. Three ministries have been giving contracts to brothers-in-law for years. The report is four hundred pages long, and he will not take out one of them.'), [
        o('Clean house, whatever it costs', { rep: 6, stab: -3, pc: -10 }, 'Sixty arrests in a week. Some of them voted for you, and two taught you the trade.', { news: ({ me }) => `${me}: a purge of corrupt officials reaches the top of three ministries.` }),
        o('Let three names fall, and stop there', { appr: -3, rep: -2 }, 'Three men take the blame for forty villas. The judge sends you the rest of his report, unopened.'),
      ], { title: 'Forty villas', left: 'The report leaked, page by page, all summer.' }),
    ],
    second: [
      card(({ c, d }) => { const x = theMinister(c, d.m); return `Two thousand guests, a singer flown in from abroad, a cake with its own security. ${x?.name ?? 'One of your ministers'} married off a daughter on Saturday. The bill went to the ministry, as “road repairs”. In the best photograph you are dancing.`; }, [
        o('Make the minister pay it back', { appr: 2, pc: -4 }, 'The cheque is framed and photographed. The marriage lasts four months.', { fn: ({ c, d }) => { const x = theMinister(c, d.m); if (x) x.loyalty = Math.max(0, x.loyalty - 20); }, later: 'you made a minister pay for the wedding' }),
        o('Publish every minister’s expenses', { rep: 4, appr: 2, pc: -8, bus: -2 }, 'Thirty thousand receipts online, yours too. A schoolboy finds the helicopter within an hour.', { later: 'you put every receipt online' }),
        o('It was a lovely wedding', { appr: -4 }, 'You say it with a smile. It is on T-shirts by the weekend.', { later: 'you said it had been a lovely wedding' }),
      ], { title: 'The minister’s daughter gets married', left: 'The photograph of you dancing has been shared four million times.' }),
    ] }),
  sit('strike', '✊', 'The general strike', { w: 2, pick: (_s, c) => (c.eco.inflation > 0.035 || c.eco.unemployment > 0.07 ? {} : null),
    first: [
      card(({ p }) => `At midnight the ports, the railways and the power stations stop. ${p('union')}, who leads the unions, wants wages that keep up with prices, and has brought a supermarket receipt from five years ago to prove the point. The other side of the table has brought lawyers.`, [
        o('Meet them halfway', { cost: 0.5, infl: 0.4, lab: 7 }, 'Four in the morning, cold pizza, a number on a napkin. The first train leaves at six.', { later: 'you met the strikers halfway' }),
        o('Wait them out', { invest: -0.4, bus: 5, lab: -6 }, 'The cranes stand still over the harbour like birds. You tell the cabinet to buy candles.', { next: [1, 4], later: 'you tried to wait the strikers out' }),
        o('Ban the strike', { stab: -3, lab: -12, rep: -2 }, 'Soldiers drive the trains, slowly and with great care. The pickets salute them, which is worse.', { later: 'you put soldiers on the trains to break a strike' }),
      ], { left: 'They settled it without you, and wrote your name on the bill.', by: { salt: 'union', role: 'Leader of the unions', about: true } }),
      card(({ last }) => `Week four. There is no fish, no post and no petrol on Sundays. The pickets have burned their last pallets, and ${last('union')} has stopped sleeping. Both sides would like to stop. Neither will say it first.`, [
        o('Say it first', { cost: 0.3, stab: 2, lab: 3 }, 'Your offer is last month’s offer with a new date on it. Nobody mentions that.'),
        o('Hold on to the end', { bus: 4, lab: -8, stab: -1 }, 'They go back on a Monday with nothing, in the rain, in step.'),
      ], { title: 'Week four', left: 'It ended because everyone was tired. Nobody won, and nobody will say so.' }),
    ],
    second: [
      card(({ cap, p }) => `Four thousand lorries have parked across every road into ${cap}, nose to tail, horns on the hour. Fuel costs more than the driver earns. There is no union to call and no list of demands. There is only ${p('driver')}, with a thermos and a megaphone.`, [
        o('Cut the tax on fuel', { cost: 0.4, infl: -0.3, appr: 2, lib: -2 }, 'The horns go once more, all together, for a full minute. Then the roads are empty.', { later: 'you cut the fuel tax for the lorry drivers' }),
        o('Tow them away', { stab: -2, bus: 3, lab: -6 }, 'It takes four days and every crane in the country. The one that tows the megaphone gets a flat tyre.', { later: 'you had four thousand lorries towed away' }),
        o('Climb into the cab and talk', { pc: -5 }, '', { bet: { p: [3, 5], say: 'you find the words', win: [{ appr: 5, stab: 2 }, 'Two hours, one thermos. You come out with a deal on night tolls that nobody had thought of asking for.'], lose: [{ appr: -4 }, 'You did not know the price of diesel. It was the first question, and it was on speaker.'] }, later: 'you climbed into a lorry driver’s cab to talk' }),
      ], { title: 'Four thousand lorries', left: 'On the sixth day the shops ran out of milk. On the seventh you cut the tax anyway.', by: { salt: 'driver', role: 'Lorry driver', about: true } }),
    ] }),
  sit('quake', '🌋', 'The earthquake', { w: 2, urgent: true, pick: (s, c) => (SEISMIC.has(c.name) && nextRand(s) < 0.7 ? {} : null),
    first: [
      card(({ at }) => `Thirty-eight seconds, at ten past four in the morning. Whole streets of ${at} have folded flat. Under the rubble phones are ringing, and nobody can reach them. After three days people stop being found alive.`, [
        o('Send everything there is', { cost: 1, appr: 4, stab: 2 }, 'Every crane, every dog, every bed. On the third night they lift out a boy who asks what day it is.', { next: [1, 10], later: 'you sent everything there was, and people remember it' }),
        o('Ask the world for help', { cash: 0.4, rep: 3, friends: 4 }, 'Rescue teams from thirty countries dig side by side, by torchlight, in thirty languages.', { next: [1, 10], later: 'you asked the world for help, and it came', back: 'rescuers' }),
      ], { left: 'The town dug with its hands. It has not forgiven you.' }),
      card(({ at }) => `The dogs have gone home. In ${at} the old houses are standing and the new ones are not. A retired teacher has been collecting pieces of the concrete. It crumbles in the hand, and there are seashells in it.`, [
        o('Rebuild, and build it properly', { cost: 0.8, infra: 4 }, 'Steel, inspectors and no seashells. The first family gets its key on the anniversary.'),
        o('Put the builders on trial', { appr: 3, rep: 2, bus: -4 }, 'Fifty developers in one dock. The teacher puts the concrete on the judge’s table.', { news: ({ me }) => `${me}: the builders whose towers collapsed go on trial.` }),
      ], { title: 'Seashells in the concrete', left: 'The same builders got the contract to rebuild it.' }),
    ],
    second: [
      card(({ p, at }) => `${p('quake')} runs the seismic institute and does not like to be dramatic. The ground under ${at} is moving in a way ${he(p('quake'))} has seen once before, ten days ahead of the worst earthquake of the century. It could be this week. It could be nothing.`, [
        o('Empty the city', { cost: 0.4 }, '', { bet: { p: [2, 5], say: 'the earthquake comes', win: [{ appr: 9, rep: 5, stab: 4, damage: 0.8 }, 'It comes on the fourth night, and the towers fall on empty beds. Six hundred thousand people watch from the hills, in blankets.', { news: ({ me, at }) => `${at} falls in an earthquake, and nobody is in it: ${me} had emptied the city.` }], lose: [{ appr: -4, bus: -4 }, 'Two weeks in tents, and not a teacup falls over. They go home to burgled flats.'] }, later: 'you emptied a whole city because of a warning' }),
        o('Tell people, and let them choose', { stab: -2, rep: 2, infra: 0.5 }, 'Half of them sleep in their cars. The hardware shops sell every torch and helmet they have.', { later: 'you passed on the earthquake warning and let people choose' }),
        o('Keep the report in a drawer', {}, '', { bet: { p: [3, 5], say: 'nothing happens', win: [{}, 'Nothing happens. You sleep badly for a month, and so does the institute.'], lose: [{ appr: -8, stab: -5, rep: -4, damage: 1.2 }, 'It comes on Friday, and the report comes out on Saturday.'] }, later: 'you put an earthquake warning in a drawer' }),
      ], { title: 'The ground is moving', left: 'The institute published it without asking you.', by: { salt: 'quake', role: 'Head of the seismic institute' } }),
    ] }),
  sit('cyber', '💻', 'The blackout', { w: 2, pick: (s, c) => { const r = others(s, c, (x) => getRelation(s, c.id, x.id) < -30 && x.eco.tech > c.eco.tech).sort((a, b) => getRelation(s, c.id, a.id) - getRelation(s, c.id, b.id))[0]; return r ? { n: r.id } : null; },
    first: [
      card(({ n, cap }) => `The cash machines died first, then the traffic lights, then half of ${cap}. It is an attack, and your people have followed it back to an office block in ${n}, fourth floor, where the lights are on.`, [
        o('Turn their lights off too', { rel: -10, appr: 2 }, 'Their finance ministry goes dark for a day. Nobody admits to anything, on either side, with great pleasure.', { note: 'they may come back', next: [1, 8], later: 'you turned their lights off in return' }),
        o('Show the world the fourth floor', { rep: 3, rel: -6 }, 'You publish the address, the shift plan and the lunch orders. Their ambassador calls it a coincidence.', { later: 'you published the hackers’ address' }),
        o('Spend it on your own locks', { cost: 0.4, tech: 0.5, stab: 1 }, 'A new agency in an old bank, with forty people who do not look up when you come in.', { later: 'you spent the money on better locks' }),
      ], { left: 'The lights came back on their own, on somebody else’s schedule.' }),
      card(({ n }) => `${n} has answered. For six hours this morning the screens in your control towers were blank, with ninety planes in the air. They were talked down one by one, by people with binoculars. Nobody died, and it was close.`, [
        o('Agree on a hotline, and stop', { rel: 8, stab: 1 }, 'Two technicians talk every Thursday now. They are the only ones who understand each other.'),
        o('Hit them again', { rel: -10, mil: 4, intel: 3 }, 'Their railway runs backwards for an afternoon. It is a war now, except for the name.'),
      ], { title: 'Ninety planes in the air', left: 'It went on for another month, a little every week.' }),
    ],
    second: [
      card(({ n }) => `Two years of your private phone calls are on the internet, sorted by topic. They were stolen by people who work for ${n}. In one you call your own coalition “a bus full of cats”. In another you say what you really think of a friendly head of state.`, [
        o('Say it was you, and apologise', { rep: 3, appr: -2, pc: -4 }, 'You ring everyone you insulted, in alphabetical order. The cats send you a photograph of a bus.', { later: 'your phone calls were leaked and you owned up' }),
        o('Say they are fakes', {}, '', { bet: { p: [1, 2], say: 'people believe you', win: [{ rel: -4 }, 'An expert says you never use that word. You are careful not to use it again.'], lose: [{ appr: -6, rep: -4 }, 'Somebody finds the video of you using the word. There are cats on every wall in the capital.'] }, later: 'you said the leaked phone calls were fakes' }),
        o('Publish theirs', { rel: -12, appr: 3, intel: -2 }, 'Yours was a bus full of cats. Theirs has a list of bank accounts in it. It is a very good week for newspapers.', { later: 'you answered their leak with a leak' }),
      ], { title: 'A bus full of cats', left: 'People listened to all of it. Some of it has been set to music.' }),
    ] }),
  sit('unicorn', '🦄', 'The start-up', { w: 2, opener: true, pick: (s, c) => (c.eco.tech > 40 || nextRand(s) < 0.3 ? {} : null),
    first: [
      card(({ p, at, m }) => `${p('founder')} is twenty-nine and began in a garage in ${at}, with a program that tells shops what to order tomorrow. It is almost always right. A foreign giant offers ${m(0.8)} for it, and wants to move everybody by summer.`, [
        o('Put state money in and keep it', { cost: 0.3, tech: 1, invest: 0.4 }, ({ last }) => `${last('founder')} tears up the offer on stage. Then the lawyers have to glue it together again, to answer it.`, { next: [1, 26], later: 'you put money into a start-up to keep it', back: 'startup' }),
        o('Let it be sold, and tax the sale', { cash: 0.4, bus: 4, tech: -0.3 }, 'A hundred new millionaires, and a garage with a plaque on it.', { later: 'you let the best start-up go abroad', back: 'startupgone' }),
      ], { left: 'The offer ran out. A worse one came, and it was taken.', by: { salt: 'founder', role: 'Founder', about: true } }),
      card(({ last }) => `Ten thousand people work there now, and it has a flag of its own. ${last('founder')} would like to pay less tax. An architect’s drawing of a new head office abroad happens to be on the table, facing you.`, [
        o('Give it the tax break', { invest: 0.4, bus: 3, lab: -3 }, 'The drawing goes back in the tube. By evening three other companies have ordered drawings.'),
        o('Call the bluff', { appr: 2 }, '', { bet: { p: [3, 5], say: 'it stays', win: [{ lib: 2 }, 'It was a drawing. It stays, and pays.'], lose: [{ invest: -0.3, tech: -0.4 }, 'The removal vans come on a Sunday. The flag goes too.', { news: ({ me }) => `The best-known company of ${me} moves its head office abroad.` }] } }),
      ], { title: 'The start-up grows up', left: 'It left half of itself here and moved the half that pays.' }),
    ],
    second: [
      card(({ p }) => `${p('founder')} has built a machine that finds cancer two years before a doctor can. It learned on a hundred thousand patients. To get better it needs everybody: the health records of the whole country, for ever. The price is a share of the company.`, [
        o('Hand over the records', { invest: 0.7, tech: 0.6, bus: 4, lib: -7 }, 'Forty years of coughs, births and secrets, on one drive the size of a biscuit.', { later: 'you gave a company the health records of the whole country', back: 'records' }),
        o('Only for people who say yes', { invest: 0.3, tech: 0.4, lib: 2 }, 'A form with one box. More people tick it than anyone expected, mostly people who have lost someone.', { later: 'you let people decide about their own health records' }),
        o('No: they are not yours to sell', { lib: 5, bus: -4 }, ({ last }) => `${last('founder')} shakes your hand and says you will be proved right. The machine goes on learning, somewhere else, on other people.`, { later: 'you refused to sell the country’s health records' }),
      ], { title: 'The machine that finds cancer', left: 'A hospital sold its share of the records quietly. Now nobody knows who has them.', by: { salt: 'founder', role: 'Founder', about: true } }),
    ] }),
  sit('spies', '🕵', 'Three officials worked for {n}', { w: 2, pick: (s, c) => anyOf(s, others(s, c, (x) => x.eco.gdp > c.eco.gdp && getRelation(s, c.id, x.id) < 10)),
    first: [
      card(({ n }) => `One of them watered his plants at the office every Sunday. That is how they were caught: three officials in your defence ministry have been selling secrets to ${n} for six years. They do not know that you know.`, [
        o('Expel their diplomats', { rel: -10, appr: 2 }, 'Twelve people with diplomatic passports and a great deal of luggage. Twelve of yours come home the day after.', { later: 'you caught three spies and threw the diplomats out' }),
        o('Feed the three of them nonsense', { intel: 8, rel: -2 }, ({ n }) => `They copy it all, faithfully. By spring ${n} is worried about a tank that does not exist.`, { later: 'you caught three spies and fed them nonsense', back: 'nonsense' }),
        o('Trade them for yours', { rel: 4, mil: 2 }, 'A bridge, fog, six people walking. Nobody looks at anybody.', { later: 'you swapped three spies on a bridge' }),
      ], { left: 'They were warned. The plants are dead.' }),
    ],
    second: [
      card(({ p, n }) => `Major ${p('major')} asked to see you alone, and has put a pistol and a wedding ring on your desk. The person ${he(p('major'))} is to marry works for ${n}. The major worked it out from a train ticket, last night, after two years. ${He(p('major'))} would like to be arrested now.`, [
        o('Send the major home, to carry on as before', { intel: 9, stab: 0, lib: -2 }, ({ last }) => `Major ${last('major')} gets married in June, and copies out whatever you write. It is a beautiful wedding, and four of the guests are yours.`, { later: 'you made a major marry a spy', back: 'major' }),
        o('Arrest them both', { appr: 2, rel: -8, mil: -3 }, 'Two cars, two cells, one ring in an evidence bag.', { later: 'you arrested a major and the spy he loved' }),
        o('Let the spy catch a plane', { rel: 5, mil: 3, intel: -1 }, 'Gate seven, one way. The major keeps the uniform, and never talks about it.', { later: 'you let a spy catch a plane home' }),
      ], { title: 'The major and the ring', left: 'The major waited a day for an answer, and then rang a newspaper.', by: { salt: 'major', role: 'Major at the defence ministry', about: true } }),
    ] }),
  sit('movement', '📱', 'The young are angry', { w: 2, opener: true, pick: (_s, c) => (c.eco.unemployment > 0.06 || c.eco.stability < 55 ? {} : null),
    first: [
      card(({ p, cap }) => `It started with a video: ${p('young')}, twenty-two, reading out ${his(p('young'))} two hundred job rejections, one after another. Now a hundred thousand people sit in the squares of ${cap} every evening, holding up their own. They do not throw anything. They read.`, [
        o('Go and sit with them', { appr: 3, lib: 6 }, 'You listen for three hours on cold stone. You are asked to read one out, and you do.', { note: 'they will want more', next: [1, 16, { met: 1 }], later: 'you sat down with the young in the square' }),
        o('Promise every one of them a first job', { cost: 0.6, jobs: -0.8, appr: 2 }, 'Apprenticeships, grants, a phone number that is answered. The square is half empty by autumn.', { later: 'you promised every young person a first job' }),
        o('Switch off the networks', { stab: 2, rep: -5, lib: -8 }, 'The screens freeze at ten. At eleven the first ones start shouting from window to window.', { note: 'it may come back bigger', next: [1, 10, { met: 0 }], later: 'you switched off the internet to empty the squares' }),
      ], { left: 'They stopped reading and started to march.', by: { salt: 'young', role: 'Voice of the square', about: true } }),
      card(({ d, last }) => (d.met ? `The council you promised them has met six times and has a list. It wants the vote at sixteen, free universities, and half the seats in your party for people under thirty-five. In your party, only the canteen staff are under thirty-five.` : `Without a network they met in person, and it turns out they like each other. The movement is three times the size. It has cooks, medics and a leader: ${last('young')}, who has stopped reading and begun to speak.`), [
        o('Give them the vote at sixteen', { appr: 3, lib: 5, nat: -3 }, 'A girl in a school uniform drops the first paper in the box, and checks twice that it went in.', { news: ({ me }) => `${me} lowers the voting age to sixteen after months of protest by the young.` }),
        o('Wait for the exams', { appr: -2, lib: -3 }, 'In June the squares empty, as you said they would. In September they are fuller.'),
      ], { title: 'What the young want now', left: 'They formed a party instead. It is ahead of yours among everyone under forty.' }),
    ],
    second: [
      card(({ at }) => `There are eight hundred tents on the lawn of the housing ministry. Rents in ${at} have doubled in four years. Students sleep in cars, and one nurse has been living in the hospital where she works. She has given an interview from the linen room.`, [
        o('Cap the rents', { lib: 4, lab: 4, bus: -7, invest: -0.2 }, 'The tents cheer. The landlords stop repairing the lifts.', { later: 'you capped the rents' }),
        o('Build forty thousand flats', { cost: 0.5, stab: 2, jobs: -0.3, infra: 1 }, 'Small, plain and warm. The nurse gets the first key, and cries on live television.', { later: 'you built flats for the people in the tents' }),
        o('Clear the lawn', { stab: -1, nat: 3, lib: -7 }, 'By six in the morning there is grass again, in yellow squares, where the tents stood.', { later: 'you had the tents cleared off the lawn' }),
      ], { title: 'The nurse in the linen room', left: 'There are two thousand tents now. They have street names.' }),
    ] }),
  sit('investor', '🏗', 'The giant factory', { w: 2, opener: true, pick: (s, c) => { const l = others(s, c, (x) => x.eco.gdp > c.eco.gdp * 3 && getRelation(s, c.id, x.id) > 0).sort((a, b) => b.eco.gdp - a.eco.gdp).slice(0, 3); return anyOf(s, l); },
    first: [
      card(({ n, at }) => `A car maker from ${n} is looking at a flat piece of land outside ${at}. It could be twenty thousand jobs, the biggest factory it has ever built abroad. It wants the land for nothing, no taxes for ten years, and an answer before it flies on to your neighbour on Thursday.`, [
        o('Yes, on their terms', { invest: 0.8, jobs: -0.6, rel: 6, lab: -2 }, 'The diggers arrive before the ink is dry. Your tax office gets a very friendly letter, and nothing else for ten years.', { news: ({ me, n }) => `A car maker from ${n} will build its new factory in ${me}.`, later: 'you gave a car maker everything it asked for' }),
        o('Yes, if half the parts are made here', {}, '', { bet: { p: [3, 5], say: 'they agree', win: [{ invest: 0.7, jobs: -0.5, lab: 4, bus: 3 }, 'They swear in three languages, and sign. A hundred small workshops learn to make door handles.'], lose: [{ bus: -3 }, 'They fly on to your neighbour on Wednesday.'] }, later: 'you bargained hard over a car factory' }),
        o('No: nothing here is free', { nat: 4, bus: -4 }, 'The field stays a field. The neighbour gets a factory, and a traffic jam.', { later: 'you sent a car maker away' }),
      ], { left: 'On Thursday they flew on.' }),
    ],
    second: [
      card(({ n, at }) => `A company from ${n} wants to build a warehouse for computers outside ${at}, eleven football fields of them. They answer questions for the whole world, day and night. They also need as much power as a large city, a river to cool them, and only three hundred people.`, [
        o('Say yes', { invest: 0.9, energy: -3, rel: 5, reg: -3 }, 'It hums. In the village next door people hang carpets over their windows, and their router has never been faster.', { later: 'you let a foreign company fill eleven fields with computers' }),
        o('Yes, if they build their own power', {}, '', { bet: { p: [1, 2], say: 'they accept', win: [{ invest: 0.8, energy: 2, rel: 3 }, 'They build a solar field you can see from the air. On sunny days they sell you what is left over.'], lose: [{ rel: -2, bus: -3 }, 'They thank you for the coffee, and build it in a colder country.'] }, later: 'you told a computer company to bring its own power' }),
        o('No: the river stays cold', { reg: 5, lib: 3, bus: -5 }, 'The fishermen send you a pike. It is a large one, and it takes up the whole fridge.', { later: 'you kept the computers away from the river' }),
      ], { title: 'Eleven fields of computers', left: 'They signed with the governor. The river is two degrees warmer.' }),
    ] }),
  sit('cup', '⚽', 'The final', { w: 1, pick: always,
    first: [
      card(({ me, p }) => `Nobody at the bookmakers had it: ${me} is in the final. ${p('keeper')}, the goalkeeper, drove a bus until two years ago. On Sunday no shop will be open and no baby will be born on time. Your advisers have found you a seat, and a shirt.`, [
        o('Go, and wear the shirt', {}, '', { bet: { p: [9, 20], say: 'they win', win: [{ appr: 6, stab: 3 }, ({ last }) => `${last('keeper')} saves the last penalty with a foot. Strangers kiss in the street, and the buses run free for a week.`, { news: ({ me }) => `${me} are champions! The streets are full all night.` }], lose: [{ appr: 1 }, ({ last }) => `They lose on penalties. You find ${last('keeper')} in the tunnel, and the photograph of the two of you says more than a cup.`] }, later: 'you stood in the stadium for the final' }),
        o('Use the week: bid to host the next one', { cost: 0.8, rep: 5, infra: 2 }, 'The bid goes in while everyone is still in a good mood. That includes the finance minister, for once.', { later: 'you bid for the next cup on the strength of a final' }),
        o('Watch it at home', { pc: 3 }, 'You watch it on the sofa with the phone off. You get a great deal of work done while the country is asleep.', { later: 'you watched the final from your sofa' }),
      ], { left: 'Your seat was empty. The camera found it seven times.' }),
    ],
    second: [
      card(({ p }) => `${p('keeper')}, the captain of the national team and the most loved person in the country, did not shake your hand on Saturday. ${He(p('keeper'))} walked past it, on live television, and said into the first microphone that a cousin had been waiting nine months for an operation.`, [
        o('Invite the captain, and the cousin', { appr: 3, rep: 1, nat: -3 }, 'Lunch for three. The cousin has the operation in the same week as two hundred others, because you asked how many there were.', { later: 'a footballer refused your hand and you invited him to lunch' }),
        o('Say nothing', { appr: -2 }, 'The clip runs for a fortnight. In playgrounds, children walk past each other’s hands.', { later: 'a footballer refused your hand on live television' }),
        o('Have the captain dropped', { rep: -3, appr: -3, lib: -6, nat: 5 }, 'The team loses four to nothing. In the last minute the whole stadium turns its back.', { later: 'you had the captain of the national team dropped' }),
      ], { title: 'The hand', left: 'You said nothing for so long that it became the answer.', by: { salt: 'keeper', role: 'Captain of the national team', about: true } }),
    ] }),
  sit('outbreak', '🦠', 'The outbreak', { w: 1, urgent: true, pick: always,
    first: [
      card(({ p, at }) => `Twelve people have died in ${at} this week of a fever that is in no textbook. ${p('doc')}, who found it, has not slept since Tuesday and asks you to close the city. Your trade minister asks you to wait until after the holidays.`, [
        o('Seal the city', { invest: -0.4, stab: -2, rep: 3 }, 'Every road out has a barrier by nightfall. On the ninth day nobody new falls ill, and on the twentieth people sing from the balconies.', { later: 'you sealed a city to stop a fever' }),
        o('Test everyone, close nothing', { cost: 0.4 }, '', { bet: { p: [13, 20], say: 'it is caught in time', win: [{ rep: 2, appr: 3 }, 'Eleven thousand noses a day. They find the last case in a bakery, before the bread goes out.'], lose: [{}, 'They tested everyone except a bus driver.', { next: [1, 6] }] }, later: 'you tested a whole city for a fever' }),
        o('Wait until after the holidays', { bus: 2 }, '', { bet: { p: [7, 20], say: 'it burns out', win: [{}, 'It goes away as it came. The doctor never speaks to you again.'], lose: [{ appr: -3 }, 'The holidays were lovely. Everyone brought something home.', { next: [1, 6] }] }, later: 'you waited until after the holidays with a fever in the country' }),
      ], { left: 'The city closed itself. People nailed boards over the station doors.', by: { salt: 'doc', role: 'Head of the infection ward' } }),
      card(({ cap, last }) => `The fever is in ${cap}. The neighbours have closed their borders to your people, and there are beds in the sports halls. Dr ${last('doc')} is among the sick.`, [
        o('Everyone stays at home', { invest: -0.8, stab: -3, rep: 2 }, ({ last }) => `Six weeks of quiet. You can hear birds in the city centre. Dr ${last('doc')} lives, and does not say “I told you”.`),
        o('Buy the vaccine at any price', { cost: 0.8, appr: 2 }, 'The first plane is met by an honour guard. The pilot thinks it is for someone on board.'),
      ], { title: 'The fever reaches the capital', left: 'It took the winter. Nobody has agreed on the number.' }),
    ],
    second: [
      card(({ at, p }) => `In a barn outside ${at} nine thousand chickens died in one night. ${p('vet')}, the chief vet, says it can jump to people, and that nobody has caught it yet. Every bird within fifty kilometres would have to go: two million of them, three weeks before the feast.`, [
        o('Kill them all, and pay the farmers', { cost: 0.3, food: -1, reg: 3, rep: 2 }, 'Men in white suits work through the night. The farmers get a cheque, and then stand in very quiet yards.', { later: 'you had two million birds killed, and paid for them' }),
        o('Kill them all, and pay later', { food: -1, reg: -8, stab: -1 }, 'Some farmers hide their hens in the bedroom. One of them has given his a lawyer.', { later: 'you had two million birds killed and did not pay for them' }),
        o('Sell the rest before anyone hears', { cash: 0.2 }, '', { bet: { p: [1, 2], say: 'nobody hears', win: [{}, 'Two million birds cross the border in four days. You eat fish at the feast.'], lose: [{ rep: -7, region: -4, bus: -4 }, 'A customs vet abroad opens the wrong box. Nobody will buy an egg from you for years.'] }, later: 'you sold sick birds abroad' }),
      ], { title: 'Nine thousand chickens', left: 'The birds in the next valley died too. Then a farmer’s son began to cough.', by: { salt: 'vet', role: 'Chief vet' } }),
    ] }),
];
