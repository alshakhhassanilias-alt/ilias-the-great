/** Situations 2: money, power and people. How they are written: sitkit.ts. */
import { anyOf, card, o, others, sit, type Situation } from './sitkit';
import { he, He, him } from './cards';
import { addRelation, getRelation, isAtWar } from './relations';
import { rich } from './sits1';

const always = () => ({});
/** where forty-eight degrees is possible, and where forty is a catastrophe */
const HOT = ['ME', 'AF', 'SA'];

export const SITS2: Situation[] = [
  sit('currency', '💱', 'A run on the currency', { w: 2, urgent: true, pick: (_s, c) => (!rich(c) && (c.eco.debt / c.eco.gdp > 0.7 || c.eco.inflation > 0.08) ? {} : null),
    first: [
      card(({ p }) => `Your money lost eight percent this week. There are queues at every exchange office, and shopkeepers have begun to write their prices in pencil. ${p('bank')}, the governor of the central bank, says it can be stopped, but it will hurt somebody. You may choose whom.`, [
        o('Spend the reserves to defend it', { cash: -1, stab: 2 }, 'The bank buys and buys. On Thursday afternoon the men with calculators give up and go home.', { later: 'you spent the reserves to save the currency' }),
        o('Raise interest rates sharply', { invest: -0.6, infl: -1.5, bus: -3 }, 'Five points overnight. The currency stands up again, and forty thousand mortgages fall over.', { later: 'you raised interest rates to save the currency' }),
        o('Let it fall', { infl: 2, appr: -3, invest: 0.2 }, 'It finds the floor by itself, a fifth lower. The hotels are full of foreigners who cannot believe the price of lunch.', { later: 'you let the currency fall' }),
      ], { left: 'It fell until it was tired. The shopkeepers have run out of pencils.', by: { salt: 'bank', role: 'Governor of the central bank' } }),
    ],
    second: [
      card(({ cap }) => `A customs officer in ${cap} asked a man to open his suitcase. Under the shirts there were two million, in notes. He was the ninth this week. The rich are carrying their money out of the country, and they are politely queuing to do it.`, [
        o('Close the border to money', { infl: -1, bus: -8, rep: -2, stab: 1 }, 'Two shirts, one toothbrush, five hundred in cash. That is what you may take now. The queue is much shorter and much ruder.', { later: 'you closed the border to money' }),
        o('Forgive those who bring it back', { cash: 0.6, bus: 3, lab: -4 }, 'A tenth to the state, and no questions. The suitcases come home, some of them still with the hotel tags on.', { later: 'you forgave the people who had taken their money out' }),
        o('Open the state’s own books', { rep: 4, appr: -2, infl: -0.5 }, 'Every debt, every reserve, on one page. It is worse than you had said, and better than people feared.', { later: 'you opened the state’s books to calm people down' }),
      ], { title: 'Suitcases at the airport', left: 'The tenth man had two suitcases. He was from your own party.' }),
    ] }),
  sit('plot', '🎯', 'The plot against you', { w: 1, urgent: true, pick: (_s, c) => (c.eco.stability < 60 ? {} : null),
    first: [
      card('The bomb was in a cake tin, on the balcony above the place where your car would have stopped. The parade is in six days. The man who built it is in a cell and answers every question with the football results.', [
        o('A night of arrests', { stab: 3, rep: -4, lib: -3 }, 'Two hundred people are in custody by morning. Six of them knew something, and nobody can say which six.', { later: 'someone tried to kill you at the parade and you filled the cells' }),
        o('Go to the parade, in an open car', { appr: 5, stab: 2 }, 'You drive at walking pace under the balcony, and look up. The noise is something you will remember.', { news: ({ me }) => `The leader of ${me} rides through the parade in an open car, six days after a bomb was found.`, later: 'someone tried to kill you at the parade and you went anyway' }),
        o('Find out who paid him', { intel: 3 }, ({ s, c }) => { const f = others(s, c, (x) => getRelation(s, c.id, x.id) < -30)[0]; return f ? `The money came through a flower shop, and the flower shop belongs to an embassy. You call your ambassador home from ${f.name}, and say nothing about flowers.` : 'The money came through a flower shop that closed the day before. The trail ends among the tulips.'; }, { note: 'it may lead abroad', fn: ({ s, c }) => { const f = others(s, c, (x) => getRelation(s, c.id, x.id) < -30)[0]; if (f) addRelation(s, c.id, f.id, -10); }, later: 'someone tried to kill you at the parade and you followed the money' }),
      ], { left: 'You stayed indoors that day. So did everyone else.' }),
    ],
    second: [
      card(({ p }) => `Your driver is in intensive care. He drank the tea that stood on your desk this morning, because you were late. The doctors have found something in it that is not sold in shops. ${p('cook')}, who has made your tea for fifteen years, did not come to work.`, [
        o('Tell nobody, change everybody', { intel: 3, mil: -2 }, 'Within a day every face around you is new. You make your own tea, and you do not make it well.', { later: 'you found poison in your tea and told nobody' }),
        o('Tell the country, with the cup in your hand', { appr: 5, stab: -1 }, ({ p }) => `Flowers pile up at the hospital. The driver wakes on the fifth day. ${p('cook')} is found at a border, crying, with a photograph of two children who were being held by somebody.`, { later: 'you found poison in your tea and showed the country the cup' }),
        o('Blame the guard, and replace it', { mil: -6, stab: 2, rep: -2 }, 'Three hundred men hand in their badges. One of them did it, or none of them.', { later: 'you found poison in your tea and sacked the whole guard' }),
      ], { title: 'The tea', left: 'By evening the whole building knew. Nobody in it drinks tea any more.' }),
    ] }),
  // ------------------------------------------------------------------ more of life
  sit('heatwave', '🌡', 'The heatwave', { w: 2, urgent: true, pick: (_s, c) => (['ME', 'AF', 'SA', 'EU', 'NA', 'SEA'].includes(c.region) ? {} : null),
    first: [
      card(({ c, at }) => `${HOT.includes(c.region) ? 'Fifty-one' : 'Forty-two'} degrees in ${at}, for the ninth day. The tar is soft and the hospitals are full of old people from top floors. Every fan in the country is running, and the grid operator says that at six this evening something will burn out.`, [
        o('Buy power abroad, whatever it costs', { cost: 0.4, stab: 2 }, 'At two minutes to six the needle stops climbing. Nobody outside one control room ever knows.', { later: 'you bought power at any price to get through the heat' }),
        o('Switch off the districts in turn', { stab: -2, appr: -2 }, 'Two dark hours each, yours included. People carry mattresses to the roofs, and complain, and talk to each other.', { later: 'you switched the districts off one by one in the heat' }),
        o('Fire up the old coal stations', { energy: 3, rep: -3, lib: -4 }, 'The chimneys smoke again. The light is yellow, the air tastes of pennies, and the fridges are cold.', { later: 'you lit the old coal stations in the heat' }),
      ], { left: 'At four minutes past six it burned out.' }),
    ],
    second: [
      card(({ at }) => `The hills above ${at} are burning. The front is twelve kilometres wide and moves faster than a man can walk. There are enough fire engines to save the town, or the villages, or the power lines. Ash is falling on the capital like snow.`, [
        o('The army, the planes, everything', { cost: 0.3, stab: 2, reg: 3, mil: 2 }, 'Soldiers with shovels beside farmers with garden hoses. They stop it at the last vineyard, on the fourth night.', { later: 'you sent the army to fight the fires' }),
        o('Ask the neighbours for their planes', { rep: 1, region: 3, damage: 0.4 }, 'Yellow planes from three countries, in a queue over the lake. One pilot has your flag painted next to his own.', { later: 'your neighbours’ planes put out your fires' }),
        o('Save the town, give up the villages', { reg: -7, damage: 0.8 }, 'The town is black and whole. Of the villages, there are chimneys.', { later: 'you let the villages burn to save the town' }),
      ], { title: 'The hills are burning', left: 'The wind turned on the sixth day. Nothing else had been done.' }),
    ] }),
  sit('miners', '⛏', 'Trapped underground', { w: 1, urgent: true, pick: (_s, c) => (c.eco.energyCap > c.eco.energyDemand * 0.6 ? {} : null),
    first: [
      card(({ at, p }) => `Seven hundred metres under ${at} somebody is knocking on a pipe. Thirty-three miners are alive behind a collapsed shaft, with food for four days. ${p('mine')}, the mine’s own engineer, wants to go in through the old gallery. A foreign team has a better drill, and a price.`, [
        o('Bring in the best drill in the world', { cost: 0.2 }, '', { bet: { p: [17, 20], say: 'they live', win: [{ appr: 5 }, 'Nineteen days. The first one up asks whether his bicycle has been stolen.', { back: 'miners', news: ({ at }) => `All thirty-three miners of ${at} are brought up alive, after nineteen days.` }], lose: [{ appr: -2 }, 'The drill breaks through on the twelfth day. The knocking had stopped on the tenth.'] }, later: 'you paid for the best drill in the world to reach the miners' }),
        o('Trust your own engineer', { nat: 3 }, '', { bet: { p: [3, 5], say: 'they live', win: [{ appr: 4 }, ({ last }) => `${last('mine')} crawls the last sixty metres with a rope and a flask. Thirty-three men crawl back.`, { back: 'miners' }], lose: [{ appr: -4 }, 'The old gallery comes down behind the rescuers. Eight people are lost, and the inquiry starts tomorrow.'] }, later: 'you trusted your own people to reach the miners' }),
      ], { left: 'The miners’ wives began to dig with shovels. They were right about the place.', by: { salt: 'mine', role: 'Engineer of the mine' } }),
    ],
    second: [
      card(({ at }) => `There should be nobody in the abandoned gold mine near ${at}. There are about a hundred and forty people in it, digging without a licence. The police have put a lid on the shaft, to starve them out. Yesterday the first body came up on a rope, with a letter in the pocket.`, [
        o('Send food and doctors down', { rep: 4, lib: 4, nat: -4 }, 'They come up blinking, thin as coats. Among them are three boys. Nobody is charged.', { later: 'you sent food down to the people in the closed gold mine' }),
        o('Bring them up, and arrest them', { rep: 1, nat: 2, lib: -1 }, 'One by one: a blanket, a bottle of water, handcuffs. The owner of the gold is not in the mine and never was.', { later: 'you brought the gold diggers up and arrested them' }),
        o('Keep the lid on', { nat: 4, rep: -8, lib: -7, stab: -1 }, 'After three weeks the smell decides it. The number is read out in the World Assembly.', { later: 'you kept the lid on a mine with people in it' }),
      ], { title: 'The lid on the mine', left: 'The people of the village lifted the lid themselves, at night.' }),
    ] }),
  sit('hostages', '🎒', 'Six of yours kidnapped in {n}', { w: 1, urgent: true, pick: (s, c) => anyOf(s, others(s, c, (x) => x.eco.stability < 35 || isAtWar(s, x.id))),
    first: [
      card(({ n, p, m }) => `The video lasts forty seconds. Six aid workers from your country kneel in front of a sheet, somewhere in ${n}. ${p('nurse')}, a nurse, reads out a sum and the names of five prisoners. ${He(p('nurse'))} blinks oddly. Your people think it is a number: a house number.`, [
        o('Pay, and say you did not', { cost: 0.1, appr: 2, rep: -2 }, 'A plane lands before dawn with six people and no journalists. Somewhere a camera is being bought with your money.', { later: 'you paid kidnappers and denied it', back: 'kidnap' }),
        o('Send the special forces to that number', {}, '', { bet: { p: [3, 5], say: 'all six come home', win: [{ appr: 6, mil: 6 }, ({ last }) => `It was a house number. Twelve minutes, six blankets, one very calm ${last('nurse')}.`, { back: 'nurse', news: ({ me, n }) => `Commandos from ${me} free six hostages in a night raid in ${n}.` }], lose: [{ appr: -5, mil: -4 }, 'It was the right house. They had been moved two hours before, and two of them do not survive the move.'] }, later: 'you sent commandos to free six hostages' }),
        o('Say in public that you never pay', { rep: 2, appr: -2 }, 'You are right, and you say it to six families. Four come home after a year, on foot.', { later: 'you refused to pay for six hostages' }),
      ], { left: 'The second video was shorter.' }),
    ],
    second: [
      card(({ n, p }) => `${p('writer')}, a reporter from your country, went to ${n} to write about schools. Since Friday ${he(p('writer'))} has been in a cell, accused of spying. The trial is on Thursday and will take an hour. They have hinted that they are missing someone too: a man in one of your prisons.`, [
        o('Swap them', { rel: 5, appr: 3, rep: -2 }, 'Two planes park nose to nose, two people pass on the tarmac. One of them really was a spy.', { later: 'you swapped a spy for a reporter' }),
        o('Make noise, everywhere, every day', { rep: 3, rel: -7 }, '', { bet: { p: [1, 2], say: 'they give in', win: [{ appr: 4 }, ({ last }) => `The name is on buses in forty cities. On Wednesday night ${last('writer')} is put on a plane, without shoelaces.`], lose: [{ appr: -3 }, 'Fourteen years. The judge reads it from a sheet that was typed in March.'] }, later: 'you made a great deal of noise for a jailed reporter' }),
        o('A quiet gift to a children’s hospital there', { cost: 0.1, rel: 3, appr: 1 }, ({ last }) => `The hospital gets a wing. ${last('writer')} gets a pardon for bad health, and has never felt better.`, { later: 'you bought a reporter free with a hospital wing' }),
      ], { title: 'The reporter’s trial is on Thursday', left: 'It took forty minutes, not an hour.' }),
    ] }),
  sit('preacher', '📿', 'The sermon', { w: 2, pick: (_s, c) => (['ME', 'AF', 'SA', 'SEA'].includes(c.region) || c.gov === 'T' ? {} : null),
    first: [
      card(({ p, at }) => `${p('cleric')} has a small house of prayer in ${at} and six million listeners. In the last sermon your reforms were called an insult to the faith, gently, with a joke. Since then a crowd has stood outside the door every evening. They bring their own chairs.`, [
        o('Go there, and take a chair', { stab: 2, lib: -3 }, 'Tea, dates, two hours. The next sermon is about patience, and people wonder whose.', { later: 'you went to the preacher and took a chair', back: 'preacher' }),
        o('Take no notice', { stab: -1, pc: 2 }, 'You say nothing. The chairs reach the corner of the street.', { note: 'the crowd grows', later: 'you took no notice of the preacher' }),
        o('Have the preacher taken away', { stab: -3, rep: -4, reg: -4, lib: 2 }, 'Two cars at dawn. By the evening the chairs are still there, and nobody is sitting on them.', { later: 'you had a preacher taken away at dawn', back: 'chairs' }),
      ], { left: 'The next sermon had your name in it.', by: { salt: 'cleric', role: 'Preacher', about: true } }),
    ],
    second: [
      card(({ p, at }) => `Sixty thousand children go to the free schools of ${p('cleric')}. They get two meals, a blanket and a great deal of scripture. Your inspector in ${at} asked a class of twelve-year-olds for seven times eight. Nobody knew. State schools there have no roof.`, [
        o('Put the schools under the ministry', { lib: 5, stab: -3, reg: -3 }, 'New books arrive with a policeman. In some villages the children stay at home, and so do the meals.', { later: 'you took over the preacher’s schools' }),
        o('Pay them, if they teach arithmetic too', { cost: 0.3, stab: 2, lib: -2, tech: 0.2 }, 'Mornings for heaven, afternoons for fractions. A girl in the third row says fifty-six before the question is over.', { later: 'you paid the preacher’s schools to teach arithmetic' }),
        o('Mend the roofs of your own schools', { cost: 0.4, reg: 5, infra: 0.5 }, 'Four hundred roofs before the rain. Some of the sixty thousand come back, and bring the blanket.', { later: 'you mended the school roofs' }),
      ], { title: 'Seven times eight', left: 'There are seventy thousand children in them now.', by: { salt: 'cleric', role: 'Founder of the free schools', about: true } }),
    ] }),
  sit('minority', '🗣', 'A language of their own', { w: 2, pick: (_s, c) => (c.provinces.length >= 6 ? {} : null),
    first: [
      card(({ at, p }) => `In the courts of ${at} an old woman was sentenced last month in a language she does not speak. Since then half a million people there have signed a petition: their own language, in school and in court. ${p('poet')}, who carried it in, wrote it out twice, once in each.`, [
        o('Grant it', { reg: 7, nat: -6 }, 'The old woman’s case is heard again. She talks for an hour, and the judge nods, because he comes from there.', { next: [1, 30, { yes: 1 }], later: 'you gave them their language in school and in court' }),
        o('In the schools, not in the courts', { reg: 3, nat: -2 }, 'Half of what they asked, with a brass band. Nobody is happy and nobody marches.', { later: 'you allowed their language in the schools only' }),
        o('One country, one language', { nat: 6, reg: -7, stab: -2 }, 'The petition comes back with a stamp. Next morning every street sign in the region has a second name on it, in paint.', { next: [1, 20, { yes: 0 }], later: 'you told them there was one country and one language' }),
      ], { left: 'They started their own schools, in kitchens.', by: { salt: 'poet', role: 'Poet, and carrier of the petition', about: true } }),
      card(({ d, at }) => (d.yes ? `${at} is calm, proud and full of new signs. Now it would like its own budget. The letter is very polite, and it is in both languages.` : `${at} has voted. A party that wants to leave the country took the town hall, the school board and the brass band. Its first act was to change the clock on the square by one minute.`), [
        o('Give the region a parliament', { cash: -0.3, stab: 3, reg: 5 }, 'Forty seats in a former cinema. The first debate is about parking.'),
        o('Not one step further', { stab: -2, nat: 4, reg: -4 }, 'You say it in one language. They answer in the other.'),
      ], { title: 'After the petition', left: 'They stopped writing letters.' }),
    ],
    second: [
      card(({ at, p }) => `A school book printed in ${at} has one page too many. It says that forty years ago your army burned three villages there, and gives the names of the dead. Veterans want it pulped. ${p('hist')}, who wrote it, was six at the time, and in the second village.`, [
        o('Go there and say it is true', { reg: 7, rep: 4, mil: -6, nat: -6 }, 'There is a wall, a wind and twenty old people in their best clothes. You read the names. It takes a long time.', { later: 'you went and read out the names of the dead villages' }),
        o('Let historians decide', { reg: 2, rep: 1, nat: -2 }, 'Seven professors and three years. The page stays in, with a footnote longer than itself.', { later: 'you left the burned villages to the historians' }),
        o('Pulp the book', { nat: 6, mil: 3, reg: -7, rep: -3 }, 'Thirty thousand copies become egg boxes. The page is on every phone in the region.', { later: 'you pulped the book about the burned villages', back: 'names' }),
      ], { title: 'Page ninety-four', left: 'The veterans burned the book themselves. The film of it had a bad effect.', by: { salt: 'hist', role: 'Author of the school book', about: true } }),
    ] }),
  sit('braindrain', '🩺', 'The doctors are leaving', { w: 2, pick: (_s, c) => (c.eco.realGdp / c.eco.pop < 30000 ? {} : null),
    first: [
      card(({ at, p }) => `The hospital in ${at} had eleven doctors in January. Now it has ${p('doctor')}. The others are in richer countries, one of them driving a taxi while the papers go through. Last night ${p('doctor')} delivered twins by the light of a phone.`, [
        o('Double what they earn', { cost: 0.5, stab: 2, bus: -1 }, 'Four of the eleven come back. One brings the taxi.', { later: 'you doubled the doctors’ pay' }),
        o('Hire doctors from poorer countries', { cost: 0.1, stab: 1, nat: -3 }, 'They arrive with one suitcase and very good hands. Somewhere else, a hospital now has one doctor.', { later: 'you hired doctors from poorer countries' }),
        o('Train here, serve here: five years', { stab: 2, lib: -5 }, 'The law passes on a Friday. On the Thursday two whole classes had left.', { later: 'you made young doctors serve five years' }),
      ], { left: 'The ward closed. The twins were the last to be born there.', by: { salt: 'doctor', role: 'The last doctor of the hospital' } }),
    ],
    second: [
      card(({ cap }) => `A recruiter from abroad has rented the ballroom of the best hotel in ${cap}. There are cakes, a pianist and nine hundred nurses, and at the end of the room there is a table with contracts on it. The salary is on a banner. It is eight times yours.`, [
        o('Make a deal: they pay for every nurse', { cash: 0.2, rep: 1, stab: -1 }, 'For each nurse who goes, they train two here. It is the first time anyone has read the small print to the recruiter.', { later: 'you made a rich country pay for your nurses' }),
        o('A bonus for everyone who stays', { cost: 0.3, stab: 2, lab: 4 }, 'You walk into the ballroom yourself. Six hundred stay. The pianist asks if it applies to him.', { later: 'you paid the nurses to stay' }),
        o('Close the ballroom', { stab: 1, lib: -4, rep: -2, lab: -3 }, 'The fire department finds a problem with the curtains. The recruiter opens a website.', { later: 'you closed the ballroom where they were hiring your nurses' }),
      ], { title: 'Nine hundred nurses in a ballroom', left: 'By Sunday evening seven hundred had signed. The cakes were finished.' }),
    ] }),
  sit('tycoon', '💼', 'The tycoon', { w: 2, pick: always,
    first: [
      card(({ p }) => `${p('tycoon')} owns the cement, the beer and, since Tuesday, the biggest television channel. ${He(p('tycoon'))} is said to be building a party. This morning a card came by motorcycle: dinner on Saturday, just the two of you, and the cook is very good.`, [
        o('Go to dinner', { appr: 2, bus: 5 }, 'Fifteen courses. By the cheese, you are friends. On Monday the weather on that channel is always fine.', { note: 'friends expect things', next: [1, 30, { ally: 1 }], later: 'you made a friend of the richest person in the country' }),
        o('Send the tax inspectors instead', { cash: 0.3, bus: -4 }, 'They arrive on Saturday, at dinner time. The cook gives them soup.', { note: 'a powerful enemy', next: [1, 30, { ally: 0 }], later: 'you sent the tax inspectors to the richest person in the country', back: 'tycoon' }),
      ], { left: 'The other chair was taken by the leader of the opposition.', by: { salt: 'tycoon', role: 'Owner of the biggest channel', about: true } }),
      card(({ d, last, p }) => (d.ally ? `${last('tycoon')} calls, and asks about your health. There is a motorway to be built, two hundred kilometres of it. A tender would be such a waste of time between friends.` : `${last('tycoon')}’s party was launched last night with fireworks. Its programme is short: cheaper beer, and you in prison. ${He(p('tycoon'))} is already at fourteen percent.`), [
        o('Come to an arrangement', { bus: 4, rep: -4, invest: 0.2 }, 'It takes one phone call. The motorway will have a great deal of cement in it.'),
        o('Have it out on live television', { appr: 2, lib: 4, bus: -4 }, 'On the tycoon’s own channel, because you insisted. The cameraman is smiling behind the camera.'),
      ], { title: 'The tycoon wants something', left: 'You did not call back. The weather on that channel turned bad.' }),
    ],
    second: [
      card(({ p, last }) => `${p('tycoon')} was arrested this morning at a foreign airport, in slippers, with four passports. The charge is money-laundering. The lawyer rings you before ringing the family. ${last('tycoon')} would like you to make a call. ${last('tycoon')} also has a very good memory.`, [
        o('Ring their prime minister', { bus: 6, rep: -5, lib: -3 }, 'A misunderstanding about a stamp, it turns out. A crate of beer comes to your house, without a card.', { later: 'you made a call to get a tycoon out of a foreign cell' }),
        o('Let the law take its course', { rep: 3, bus: -3 }, '', { bet: { p: [2, 3], say: 'nothing about you comes out', win: [{ appr: 2 }, 'Eight years. The memory turns out to be excellent, and entirely about other people.'], lose: [{ appr: -5 }, 'On the third day of the trial you are mentioned. It was only a watch, and you gave it back, in the end.'] }, later: 'you left a tycoon in a foreign cell' }),
        o('Offer help, for the money back', { cash: 0.4, rep: -1, bus: -2 }, 'You ask for the cement works, and get them. The slippers are auctioned for charity.', { later: 'you got the cement works out of a tycoon in trouble' }),
      ], { title: 'Four passports and slippers', left: 'The lawyer rang someone else. You will hear about it.', by: { salt: 'tycoon', role: 'Owner of the cement, the beer and a channel', about: true } }),
    ] }),
  sit('vendor', '📡', 'Whose network?', { w: 2, pick: (_s, c) => (Math.abs(c.orient ?? 0) < 0.8 ? {} : null),
    first: [
      card('The new mobile network will carry every call in the country for twenty years. The cheapest offer comes from the East, with a discount and a bouquet. The Western embassies have sent one sentence: if you take it, they will stop telling you what they hear.', [
        o('Take the Eastern offer', { invest: 0.4, east: 5, west: -5 }, 'Four thousand masts in a year. Your phone works in the lift now. The Western ambassador meets you in the garden.', { later: 'you let an Eastern company build your phone network', back: 'network' }),
        o('Take the Western offer', { cost: 0.3, west: 5, east: -5, intel: 1 }, 'Dearer, later, and with a manual. The bouquet is taken back.', { later: 'you let a Western company build your phone network' }),
        o('Build it yourselves', { tech: 0.5, invest: -0.2, nat: 3 }, 'It is three years late and only works well in the mountains. But nobody else has a key.', { later: 'you built your own phone network, slowly' }),
      ], { left: 'The post office chose. It took the bouquet.' }),
    ],
    second: [
      card(({ at }) => `A foreign billionaire will give a dish to every village, for nothing. Point it at the sky and there is the internet, even in the hills behind ${at}. It comes from his satellites. None of it passes through your cables, your regulators or your police. He would like to announce it on Friday.`, [
        o('Thank him', { invest: 0.4, tech: 0.4, lib: 4, mil: -3 }, 'A shepherd’s daughter watches a lecture on black holes. Your interior minister watches the shepherd’s daughter, and cannot.', { later: 'you let a billionaire bring the internet to the villages' }),
        o('Yes, but through your own operator', {}, '', { bet: { p: [2, 5], say: 'he agrees', win: [{ invest: 0.4, tech: 0.3, mil: 2, appr: 2 }, 'He sulks for a week online, and signs. The dishes come with your crest on them.'], lose: [{ appr: -3 }, 'He announces on Friday that you prefer your villages in the dark.'] }, later: 'you haggled with a billionaire over the villages’ internet' }),
        o('Ban the dishes', { mil: 3, nat: 2, lib: -5, rep: -2 }, 'They are smuggled in as salad bowls.', { later: 'you banned the satellite dishes' }),
      ], { title: 'A dish for every village', left: 'He announced it anyway. The dishes are already on the roofs.' }),
    ] }),
  sit('embassy', '🏛', 'Your embassy in {n} is under siege', { w: 1, urgent: true, pick: (s, c) => anyOf(s, others(s, c, (x) => getRelation(s, c.id, x.id) < -25 && x.eco.stability < 55)),
    first: [
      card(({ n, p }) => `${p('amb')} is calling you from the roof. The crowd is on the second floor of your embassy in ${n}, burning the files, and there are twenty-three people up there with ${him(p('amb'))}. Across the street sixty policemen are watching. One of them is eating an apple.`, [
        o('Take them off the roof', { rel: -20, appr: 2, mil: 2 }, 'Two helicopters, four trips. The ambassador goes last, with the flag inside a jacket. You no longer have an embassy there.', { later: 'your people were lifted off the embassy roof' }),
        o('Ring their leader, now', { rel: -5, rep: 2 }, 'You do not raise your voice. Within ten minutes the man with the apple blows a whistle.', { later: 'you rang their leader while your embassy burned' }),
      ], { left: 'They came down on their own, through the crowd, holding hands.', by: { salt: 'amb', role: 'Your ambassador, from the roof' } }),
    ],
    second: [
      card(({ n, p }) => `${p('amb')}, your ambassador to ${n}, writes very well. That is the problem. A secret letter home has been published, and it calls their leader “a frightened man in a chair that is too big for him”. They want an apology by Friday. In the capital there, people are already selling small chairs.`, [
        o('Recall the ambassador, and apologise', { rel: 7, nat: -4, appr: -1 }, 'The apology has four lines, and all of them are bad. The ambassador begins a novel.', { later: 'you apologised for a very well written letter' }),
        o('Stand by every word', { appr: 3, rel: -8, nat: 3 }, 'You say that the ambassador reports what is there. The chair is not mentioned again, by anyone, very loudly.', { later: 'you stood by your ambassador’s letter' }),
        o('Say nothing, and promote the author', { rel: -4, lib: 3, intel: 2 }, 'A bigger desk, at home. People in the service begin to write you the truth.', { later: 'you promoted an ambassador for a rude letter' }),
      ], { title: 'The chair is too big', left: 'On Friday they threw the ambassador out. The small chairs sell for double.', by: { salt: 'amb', role: 'Your ambassador', about: true }, calm: true }),
    ] }),
  sit('reporter', '🎙', 'The reporter', { w: 2, pick: always,
    first: [
      card(({ p }) => `${p('reporter')} takes the bus, does not drink, and has never been wrong in print. On Sunday ${he(p('reporter'))} will publish a story about six state contracts and the friends of your family who won them. Your press secretary has seen a draft, and has gone home early.`, [
        o('Ring up and answer every question', { rep: 3, appr: -1 }, 'Two hours, on the record. It is uncomfortable, and the story is one page shorter than it was.', { later: 'you answered every question a reporter had', back: 'reporter' }),
        o('Have a friend buy the newspaper', { rep: -4 }, '', { bet: { p: [3, 5], say: 'the story dies', win: [{}, 'The new owner likes gardening. On Sunday there are four pages about roses.'], lose: [{ appr: -4 }, 'It appears abroad instead, with a second story about who bought the newspaper.', { news: ({ me }) => `The story the government of ${me} tried to bury is published abroad.` }] }, later: 'you had a newspaper bought to stop a story' }),
        o('Sue', { appr: -2, lib: -5 }, 'The case will take six years. The story takes until Sunday.', { later: 'you sued a newspaper' }),
      ], { left: 'It ran on Sunday, with the words “did not wish to comment”.', by: { salt: 'reporter', role: 'Investigative reporter', about: true } }),
    ],
    second: [
      card(({ p }) => `Five million people watch ${p('comic')} do you on Thursday nights. It is the walk, mostly, and what happens with the glass of water. The station’s licence runs out this month, and the form is on your desk. Someone has already put a pen beside it.`, [
        o('Sign, and go on the show', { pc: -3 }, '', { bet: { p: [3, 5], say: 'people laugh with you', win: [{ appr: 6, lib: 3 }, 'You do the glass of water better. For ten seconds the comedian is lost for words, and it is the most watched ten seconds of the year.'], lose: [{ appr: -3 }, 'You had a joke prepared. It was prepared by a committee.'] }, later: 'you went on the comedian’s show' }),
        o('Sign it and say nothing', { lib: 3, rep: 1 }, 'The licence goes out with the ordinary post. On Thursday you walk to the car as you always walk.', { later: 'you let a comedian go on making fun of you', back: 'comic' }),
        o('Lose the form', { rep: -5, lib: -7, nat: 3 }, 'On Thursday there is a film about beavers. By Friday people walk like you in the street, thousands of them.', { later: 'you took a comedian off the air', back: 'comicoff' }),
      ], { title: 'The glass of water', left: 'The form lapsed. Everyone assumes you meant it.', by: { salt: 'comic', role: 'Comedian', about: true } }),
    ] }),
  sit('greenbonds', '🌳', 'Debt for nature', { w: 2, pick: (_s, c) => (!rich(c) && c.eco.debt / c.eco.gdp > 0.5 ? {} : null),
    first: [
      card(({ at }) => `Your creditors have an odd offer. They will tear up a slice of your debt, and in return a tenth of the country is left alone for ever: no roads, no mines, no plough. Most of it lies around ${at}. The people there were not asked. There is also a rare frog.`, [
        o('Sign', { debt: -4, rep: 5, reg: -5 }, 'Rangers get boots and a map. The frog gets on the banknote.', { news: ({ me }) => `${me} swaps debt for nature: a tenth of the country will be left alone.`, later: 'you gave up a tenth of the land to be rid of some debt' }),
        o('Refuse', { reg: 3, bus: 2 }, 'The land stays open, and so does the debt. Nobody asks the frog.', { later: 'you turned down a swap of debt for nature' }),
      ], { left: 'The offer went to a country with a rarer frog.' }),
    ],
    second: [
      card(({ m }) => `The government plane has been seized at a foreign airport. A fund bought your oldest bonds for a fifth of their value, waited fifteen years, and has won a court case for all of it: ${m(0.7)}. Until you pay, the plane stays. So, for the moment, does your trade minister, who was asleep in it.`, [
        o('Pay in full', { cost: 0.7, rep: 3, appr: -2 }, 'The minister lands at midnight, and is rather quiet. The fund sends a calendar.', { later: 'you paid a fund to get your plane back' }),
        o('Offer them half', { cost: 0.35, rep: 1 }, 'They pretend to think about it for a week. It was a fifth that they paid.', { later: 'you settled with the fund that had taken your plane' }),
        o('Fight it in every court there is', { nat: 4 }, '', { bet: { p: [2, 5], say: 'you win', win: [{ debt: -0.8, appr: 5, rep: 2 }, 'A judge in a small town finds a missing signature from 1987. Other countries send you flowers.'], lose: [{ cash: -0.9, rep: -3 }, 'You lose, with interest, and with their lawyers’ lunches.'] }, later: 'you fought a fund through every court there is' }),
      ], { title: 'They have taken the plane', left: 'The fund sold the plane. The minister took the train.' }),
    ] }),
  sit('general', '🎖', 'The popular general', { w: 1, pick: (s, c) => ((s.warHistory ?? []).some((r) => (r.a === c.id || r.b === c.id) && s.tick - r.end < 104) || c.eco.stability < 50 ? {} : null),
    first: [
      card(({ last, p }) => `When General ${last('gen')} walks into a restaurant, people stand up. When you do, they look for the waiter. A magazine has put ${him(p('gen'))} on the cover with the question “Why not?”, and in the officers’ mess they have framed it.`, [
        o('Give the general the top job in the army', { mil: 6, stab: 1 }, 'A fourth star, and an office down the corridor from yours. You can hear the footsteps.', { note: 'one step closer to your chair', later: 'you gave the popular general a fourth star', back: 'starfriend' }),
        o('Retire the general, with honours', { mil: -5, stab: 1 }, 'A parade, a medal, a farm. The general grows excellent tomatoes and receives a great many visitors.', { later: 'you retired the popular general to a farm', back: 'star' }),
        o('Make the general an ambassador, far away', { mil: -2, rep: 1 }, 'The residence has a view of penguins. The first letter home is one line long.', { later: 'you sent the popular general to live among penguins', back: 'star' }),
      ], { left: 'The next cover had no question mark.', by: { salt: 'gen', role: 'The most trusted general', about: true, general: true } }),
    ],
    second: [
      card(({ last }) => `General ${last('gen')}’s memoirs come out on Thursday, and a boy on a bicycle has brought you a copy. In chapter nine the army is saved by a brave general, while the head of government “asked where the river was”. You did ask that. It was a good question.`, [
        o('Praise it, and be photographed reading it', { mil: 4, appr: -1 }, 'You hold it the right way up. The general sends a signed copy, with chapter nine marked.', { later: 'you praised a general’s memoirs about you', back: 'starfriend' }),
        o('Publish the minutes of that night', { pc: -3 }, '', { bet: { p: [3, 5], say: 'they prove you right', win: [{ appr: 5, mil: -2 }, 'Page four of the minutes: the general did not know where the river was either.'], lose: [{ appr: -3, mil: -4 }, 'You had forgotten what you said on page seven.'] }, later: 'you answered a general’s memoirs with the minutes' }),
        o('Stop the book', { mil: -6, rep: -3, lib: -4 }, 'It becomes the most copied book in the country. People know chapter nine by heart.', { later: 'you banned a general’s memoirs', back: 'star' }),
      ], { title: 'Chapter nine', left: 'It sold out in a day. Children ask you where the river is.', by: { salt: 'gen', role: 'General, and author', about: true, general: true } }),
    ] }),
];
