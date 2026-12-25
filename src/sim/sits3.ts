/** Situations 3: nights when everything is at stake, and fortune. How they are written: sitkit.ts. */
import { card, neighbourBy, anyOf, o, others, sit, type Situation } from './sitkit';
import { he, He, him, his } from './cards';
import { getRelation, isAtWar } from './relations';
import type { Country, GameState } from './types';

const always = () => ({});
const legacy = (s: GameState) => !!s.legacy && s.settings.mode === 'legacy';
/** countries that have been to space long ago: nobody there cries about a first satellite */
const SPACE = new Set(['United States of America', 'Russia', 'China', 'Japan', 'India', 'France', 'Israel', 'Iran', 'United Kingdom', 'South Korea', 'North Korea', 'Italy', 'Germany', 'Ukraine', 'Canada']);
const oldHand = (c: Country) => SPACE.has(c.name);

export const SITS3: Situation[] = [
  // ------------------------------------------------------------------ nights when everything is at stake
  sit('hijack', '✈', 'The hijacking', { w: 2, urgent: true, pick: always,
    first: [
      card(({ at, p }) => `A passenger jet is parked at the end of the runway in ${at} with its blinds down. There are 164 people on it, and four men with guns who want a prisoner and a full tank. ${p('police')} commands the unit in the grass beside it, and can be inside in ninety seconds. Nobody says what happens in the ninety seconds.`, [
        o('Storm it at dawn', {}, '', { bet: { p: [2, 3], say: 'everyone lives', win: [{ stab: 4, rep: 4, appr: 6, mil: 5 }, 'Ninety seconds, four shots. A hundred and sixty-four people walk down the steps, and one goes back for a hat.', { news: ({ me }) => `Commandos storm a hijacked jet in ${me}: every hostage walks out alive.` }], lose: [{ stab: -5, rep: -3, appr: -7 }, 'There was a grenade in the aisle. Thirty-one people do not come out.', { next: [1, 3], news: ({ me }) => `A rescue goes wrong in ${me}: 31 hostages die on a hijacked jet.` }] }, later: 'you sent soldiers into a hijacked plane' }),
        o('Talk, for as long as it takes', { stab: 1, nat: -5, lib: 3 }, 'Fifty-one hours. The children come out for sandwiches, the women for a doctor, the rest for the tank of fuel. The four men fly away.', { later: 'you talked for two days to save a plane' }),
        o('Give them what they want', { stab: -2, rep: -3, mil: -6 }, 'The prisoner walks across the tarmac with a plastic bag. Everyone lives, and everyone who was watching has learned something.', { later: 'you gave hijackers what they wanted' }),
      ], { left: 'On the second night the engines started. It came down in another country, badly.', by: { salt: 'police', role: 'Head of the counter-terror unit' } }),
      card(({ last }) => `Thirty-one coffins, in a hangar, in rows. The families want to know who gave the order. You did. ${last('police')} has put a resignation on your desk, handwritten, and is waiting in the corridor.`, [
        o('Say that it was you', { appr: -4, stab: 3, rep: 2, mil: 4 }, 'You stand in the hangar alone and say it. Nobody claps. One of the mothers nods.'),
        o('Accept the resignation', { stab: 1, mil: -7 }, 'The commander leaves by the back door. In the barracks they turn your photograph round.'),
      ], { title: 'Thirty-one coffins', left: 'The letter is still on the desk. The families have stopped asking you.' }),
    ],
    second: [
      card(({ p, cap }) => `The evening news began four minutes late tonight in ${cap}. The newsreader is still there, and so is a man with a rifle, just at the edge of the picture. Seven people have taken the state television. ${p('teacher')}, who leads them, was a teacher until spring, and has eleven pages to read out.`, [
        o('Cut the signal', { stab: 1, lib: -3 }, 'Black screens in four million homes. They give up at midnight, because nobody is looking. By then page one is being sold in the street.', { later: 'you cut the signal when they took the television station' }),
        o('Let the eleven pages be read', { lib: 4, nat: -5, appr: 1 }, 'It takes thirteen minutes. Page six is about a school with no roof, and it is rather good. Then they put the rifles on the news desk.', { later: 'you let the people who took the station read their pages' }),
        o('Go in through the canteen', { mil: 2 }, '', { bet: { p: [2, 3], say: 'nobody is hurt', win: [{ stab: 4, appr: 4 }, 'Two minutes, live. The newsreader straightens a tie and says: “And now the weather.”'], lose: [{ stab: -4, appr: -5, rep: -3 }, 'The newsreader is hit. Four million people saw which side it came from.'] }, later: 'you stormed your own television station' }),
      ], { title: 'The news is four minutes late', left: 'They read all eleven pages, twice, and went home with the crowd.', by: { salt: 'teacher', role: 'Leader of the seven', about: true } }),
    ] }),
  sit('ultimatum', '⏳', '{N} gives you seventy-two hours', { w: 3, urgent: true, pick: (s, c, geo) => neighbourBy(s, c, geo, (x) => getRelation(s, c.id, x.id) < -15 && x.mil.troops > c.mil.troops * 0.8 && !isAtWar(s, x.id)),
    first: [
      card(({ n, edge }) => `The note came at midnight, by a courier who would not sit down. ${n} wants your posts out of the hills above ${edge} within seventy-two hours, “or it will bear no responsibility”. The satellite shows their tanks leaving the barracks with the engines warm.`, [
        o('Reject it, and call up the reserves', { ready: 10, rel: -15, nat: 8, mil: 5 }, '', { bet: { p: [2, 3], say: 'they do not dare', win: [{}, 'Bakers, plumbers and two members of parliament report to their units. The whole country sleeps next to the radio.', { next: [2, 3] }], lose: [{}, 'Bakers, plumbers and two members of parliament report to their units. In the hills, somebody hears engines.', { next: [1, 3] }] }, later: 'you called up the reserves against an ultimatum' }),
        o('Call in the great powers', { rep: 2, rel: -5 }, 'Phones ring in six capitals. By morning a man with three passports and a good suit is on his way.', { note: 'the quarrel is frozen, not solved', next: [2, 4, { med: 1 }], later: 'you called in the great powers against an ultimatum' }),
        o('Pull the posts back', { stab: -3, nat: -10, mil: -8, rep: -3, rel: 8 }, 'The flags come down in the hills. Nobody fires a shot, and nobody in the trucks says a word.', { later: 'you gave way to an ultimatum', back: 'hill' }),
      ], { left: 'The seventy-two hours passed. Your posts came down in the night, on somebody’s order.' }),
      card(({ n, edge }) => `They dared. At dawn a column from ${n} came up the road above ${edge}, and forty of your soldiers held it for six hours with what they had. Ten are dead. The column has stopped two kilometres inside your country, and is putting up tents.`, [
        o('Attack tonight', { rel: -10 }, '', { bet: { p: [11, 20], say: 'you throw them back', win: [{ stab: 4, appr: 8, mil: 8 }, 'By morning the hills are yours, and full of somebody else’s tents. Nobody in the country has slept.', { news: ({ me, n }) => `${me} throws the troops of ${n} back across the border in a night attack.` }], lose: [{ stab: -4, appr: -5, troops: -1.5 }, 'The attack breaks on their guns. The line is where it was, and the list of names is longer.'] } }),
        o('Hold the line, and go to the World Assembly', { rep: 4, stab: -1, rel: -6 }, 'Ninety countries condemn them. The tents stay. But now you have a cause, on paper, with ninety signatures.', { note: 'you gain a reason for war', fn: ({ s, c, d }) => { if (d.n !== undefined) s.stats[`cb:${c.id}>${d.n}`] = 1; } }),
      ], { title: 'Tents in the hills', n: 2, left: 'The tents became huts, and the huts became a village.' }),
      card(({ d, n }) => (d.med ? `Three days of coffee in three buildings. ${n} has not moved, and has not taken back its note. The man in the good suit suggests a commission to look at the border. It would have a dozen members and no end date.` : `The hour came and went, and nothing moved. By noon their tanks were washing off the dust. The foreign ministry of ${n} says that the note was “misunderstood”, and asks for it back.`), [
        o('Give them the note back, and say nothing', { stab: 2, rel: 6 }, 'The courier signs for it. This time he sits down.'),
        o('Frame it, and show it on television', { appr: 6, nat: 6, rel: -8 }, 'You read it out slowly. In their capital someone is taking down every word.'),
      ], { title: 'The hour has passed', n: 2, left: 'Nobody told the soldiers in the hills that it was over. They stayed another month.' }),
    ],
    second: [
      card(({ n, edge }) => `Two thousand of your lorries are standing at ${edge}. Since Monday ${n} has been “inspecting” them, one a day. The milk has turned, and so have the drivers. There is a price, passed on by a friend of a friend: eleven people who fled from them and live in your capital.`, [
        o('Hand over the eleven', { rel: 10, rep: -6, lib: -7 }, 'Eleven doorbells before breakfast. By noon the lorries are rolling, and there is a smell of sour milk all the way to the sea.', { later: 'you handed over eleven people to get your lorries moving', back: 'eleven' }),
        o('Inspect theirs too', { rel: -10, nat: 5, invest: -0.3 }, 'One a day, with gloves. Their flowers wilt beside your milk.', { note: 'then see who blinks', next: [1, 5], later: 'you answered a blockade with a blockade' }),
        o('Send everything the long way round', { cost: 0.3, stab: 1 }, 'Three more borders and six hundred more kilometres. The milk arrives, as cheese.', { later: 'you sent your lorries the long way round' }),
      ], { title: 'Two thousand lorries', left: 'The drivers turned round on their own. Your neighbour drew its conclusions.' }),
      card(({ edge }) => `Day thirty-six at ${edge}. The drivers of both sides have a football league by now, and a shared barber. Last night the other side’s customs chief sent word: if you lift your barrier at six on Friday, they will lift theirs at six on Friday. Neither would be first.`, [
        o('Friday at six', { rel: 8, stab: 2, bus: 3 }, 'Two barriers go up like one. The football league ends with a draw.'),
        o('They go first', { nat: 4 }, '', { bet: { p: [1, 2], say: 'they give in', win: [{ appr: 5, rel: -2 }, 'At four minutes past six theirs goes up. You wait another four, for the cameras.'], lose: [{ invest: -0.4, bus: -5, rel: -4 }, 'At six nothing happens. It goes on happening until spring.'] } }),
      ], { title: 'Friday at six', left: 'Nobody answered the customs chief. The league is in its second season.' }),
    ] }),
  sit('border', '🪖', 'Shots in the fog, on the border with {n}', { w: 3, urgent: true, pick: (s, c, geo) => neighbourBy(s, c, geo, (x) => getRelation(s, c.id, x.id) < 10 && !isAtWar(s, x.id)),
    first: [
      card(({ n, edge }) => `Two patrols walked into each other in the fog near ${edge}, yours and one from ${n}. Somebody was frightened first. Three of your soldiers are dead, and two of theirs. They are still lying out there, because nobody can agree whose side of the line they fell on.`, [
        o('Shell their post', { rel: -14, nat: 7, mil: 5 }, '', { bet: { p: [3, 4], say: 'it ends there', win: [{}, 'Twelve rounds. The post goes silent, and so does their embassy.'], lose: [{ stab: -3, ready: 5 }, 'They answer with rockets. For a week the border burns, and both capitals pretend to be in control.', { news: ({ me, n }) => `Artillery duels on the border between ${me} and ${n}: villages are being evacuated.` }] }, later: 'you shelled their post after a night of fog' }),
        o('Let the two generals talk', { rel: 6, rep: 2, nat: -4 }, 'They were at the same academy, one year apart. At noon the stretchers cross in both directions, and everyone takes off his helmet.', { later: 'two generals talked it out after a night of fog' }),
        o('Demand an inquiry, in public', { rep: 3, rel: -4 }, 'You ask for the truth with cameras present. They cannot refuse, and do not quite agree.', { later: 'you asked for the truth about a night of fog' }),
      ], { left: 'Each side fetched its own dead in the night. Each side counted its own version.' }),
    ],
    second: [
      card(({ n, edge, p }) => `${p('shepherd')} has two hundred sheep and one opinion: grass has no nationality. On Sunday the flock wandered over the line near ${edge}. Soldiers from ${n} have kept the shepherd, and are eating the sheep, one a day. The village has sent you a list with the names of the sheep.`, [
        o('Fetch the shepherd back tonight', { mil: 3 }, '', { bet: { p: [11, 20], say: 'nobody notices', win: [{ appr: 5, nat: 5, rel: -4 }, ({ last }) => `Six men, no shots, one shepherd. ${last('shepherd')} is furious that they left the dog, so they go back for the dog.`], lose: [{ appr: -3, rel: -12, stab: -2 }, 'A sheep gave them away. Two of your men are now in the same cell as the shepherd.'] }, later: 'you sent soldiers to fetch a shepherd' }),
        o('Ring the officer in charge', { rel: 4, nat: -2 }, 'He is embarrassed: he comes from a farm. The shepherd is back by evening, with a hundred and ninety-one sheep and a receipt.', { later: 'you got a shepherd back with one phone call' }),
        o('Take one of theirs', { rel: -10, nat: 5, rep: -2, stab: -1 }, 'A customs clerk, on his way to lunch. They are exchanged on Thursday, and neither of them understands what it was about.', { later: 'you took a clerk hostage for a shepherd' }),
      ], { title: 'Two hundred sheep', left: 'The village went over and fetched the shepherd. They brought back two extra sheep.', by: { salt: 'shepherd', role: 'Shepherd', about: true }, calm: true }),
    ] }),
  sit('bankrun', '🏦', 'Friday night at the bank', { w: 2, urgent: true, pick: (_s, c) => (c.eco.debt / c.eco.gdp > 0.5 || c.eco.inflation > 0.06 || c.eco.growth < 0 ? {} : null),
    first: [
      card(({ p }) => `It is Friday, ten at night. The second-largest bank in the country will not open on Monday. One family in five keeps its savings there. ${p('bank')}, the governor of the central bank, has brought three sheets of paper and no good news, and has not taken off ${his(p('bank'))} coat.`, [
        o('Save it with public money', { cost: 1.2, stab: 1, lab: -6, bus: 5 }, 'On Monday the doors open at nine, as if nothing had happened. The bankers go skiing.', { next: [1, 12, { how: 0 }], later: 'you saved a bank with public money', back: 'bank' }),
        o('Let it fail, but pay the small savers', { cost: 0.4, stab: -2, invest: -0.6, bus: -7, lab: 3 }, 'The queue goes twice round the block. An old man counts his money, counts it again, and shakes the policeman’s hand.', { next: [1, 12, { how: 1 }], later: 'you let a bank fail and paid the small savers' }),
        o('Take it over by Sunday night', { cost: 0.7, lab: 6, bus: -8, rep: -2 }, 'On Monday the state owns a bank, thirty paintings and a racehorse.', { next: [1, 12, { how: 2 }], later: 'you took over a bank in one weekend' }),
      ], { left: 'On Monday the doors stayed shut. By noon the windows were gone.', by: { salt: 'bank', role: 'Governor of the central bank' } }),
      card(({ d }) => `The prosecutors have read the bank’s books. The directors had lent the money to themselves. A yacht is listed under “computers”. ${d.how === 0 ? 'People have worked out that they paid for it.' : d.how === 2 ? 'It is your yacht now, strictly speaking.' : 'Those who lost everything have learned its name by heart.'}`, [
        o('Put the board on trial', { appr: 5, bus: -4, tax: 1 }, 'Handcuffs on the evening news. It does not bring the money back. It helps anyway.'),
        o('Settle, quietly', { cash: 0.3, bus: 3, appr: -2 }, 'They pay, they sign, they retire. The new rulebook has four hundred pages and no yacht in it.'),
      ], { title: 'A yacht called “computers”', left: 'The deadline to charge them passed on a Tuesday. The yacht has sailed.' }),
    ],
    second: [
      card(({ p, m }) => `The state pension fund owns a forty-storey tower in a famous city. ${p('auditor')}, a young auditor, went there on holiday and took a photograph: it is a car park. ${m(1)} is missing. Two million old people are to be paid on the first of the month. Today is the nineteenth.`, [
        o('Fill the hole', { cost: 1, stab: 2, lab: 5 }, 'On the first of the month two million phones go ping. Nobody finds out how close it was, except the finance minister, who has gone grey.', { later: 'you filled the hole in the pension fund' }),
        o('Cut every pension by a tenth', { lab: -9, stab: -4, appr: -5 }, 'They come to the square with walking sticks and folding chairs. The riot police will not go near them.', { later: 'you cut the pensions by a tenth', back: 'pension' }),
        o('Tell the truth, and pay it off over ten years', { cost: 0.3, rep: 3, appr: -3 }, ({ last }) => `You hold up the photograph of the car park. ${last('auditor')} is given the fund to run, and never takes another holiday.`, { later: 'you told the country that its tower was a car park' }),
      ], { title: 'The tower is a car park', left: 'On the first of the month two million phones stayed silent.', by: { salt: 'auditor', role: 'Auditor at the pension fund' } }),
    ] }),
  sit('shot', '🩸', 'A shot in the square', { w: 2, urgent: true, pick: (_s, c) => (c.eco.stability < 70 ? {} : null),
    first: [
      card(({ p, at }) => `${p('opp')} told jokes about you for a living, and then began to win votes. An hour ago ${he(p('opp'))} was shot on the steps of the theatre in ${at}, and died on the way to hospital. The crowd is still there. Half the country already thinks it was you.`, [
        o('Ask foreign experts to find out', { rep: 4, lib: 5 }, 'Three strangers with tweezers kneel on the steps. The crowd makes room for them, and is quiet.', { note: 'you do not control what they find', next: [1, 8, { open: 1 }], later: 'you let foreigners investigate the death of a rival' }),
        o('Blame a foreign power', { nat: 6, rep: -4, stab: -1 }, 'Your spokesman names no country, and looks at a map while he does it.', { next: [1, 8, { open: 0 }], later: 'you blamed foreigners for the death of a rival' }),
        o('Clear the square tonight', { stab: -3, lib: -10, mil: 4, rep: -5, appr: -5 }, 'Water cannon at midnight. In the morning the steps are clean, and there are candles in every window of the city.', { later: 'you cleared the square on the night a rival was shot' }),
      ], { left: 'You said nothing that night. Everyone heard it.', by: { salt: 'opp', role: 'Your loudest critic', about: true } }),
      card(({ d }) => (d.open ? 'The three strangers have a name. It is a sergeant of your own security service, who says that he did it alone, for you. His superiors swear that they had never heard of him. He has been promoted twice this year.' : 'The official inquiry has found nothing at all. A newspaper has found the number on the gun: it came from a police armoury, and was signed for.'), [
        o('Put the whole service on trial', { appr: 5, stab: 2, mil: -8, rep: 3 }, 'A colonel in the dock, in a suit that does not fit. The country stops work to watch.'),
        o('One man, one trial, case closed', {}, '', { bet: { p: [2, 3], say: 'it holds', win: [{ stab: 1 }, 'Eight days, one long sentence. The questions get quieter.'], lose: [{ stab: -4, appr: -6, lib: -8 }, 'He talks in his cell, to a journalist disguised as a priest. The square fills up again.'] } }),
      ], { title: 'The sergeant', left: 'The number of the gun is written on walls now, just the number.' }),
    ],
    second: [
      card(({ p, at }) => `${p('opp')} is in the prison at ${at} for a poem, and has eaten nothing for forty-one days. The prison doctor has weighed ${him(p('opp'))}, and did not say the number aloud. Outside the gate people stand all night with empty plates. It could be tomorrow.`, [
        o('Open the door', { rep: 5, lib: 6, nat: -4, appr: 1 }, ({ last }) => `A wheelchair, a blanket, sunlight. ${last('opp')} asks for soup, and then for a pen.`, { later: 'you freed a starving poet', back: 'poet' }),
        o('A hospital bed, with a guard at the door', { rep: 1, lib: 2, stab: 1 }, 'Neither free nor dead. The plates go home for now.', { later: 'you moved a starving poet to a hospital' }),
        o('Feed the prisoner by force', { rep: -6, lib: -8, stab: -2 }, 'The doctor refuses. The second doctor refuses. The third does it, and changes his name.', { later: 'you had a starving poet fed by force', back: 'poetforce' }),
      ], { title: 'Empty plates', left: 'It was the next day, at noon. The poem is on every wall.', by: { salt: 'opp', role: 'Poet, in prison', about: true } }),
    ] }),
  sit('drones', '🛸', 'Lights over the capital', { w: 2, urgent: true, pick: always,
    first: [
      card(({ cap, p }) => `For the third night there are lights over ${cap}. They hang above the ministries, above the power station and above your bedroom, and they make no sound. ${p('air')}, who commands the air defence, can shoot them down. What goes up over a city comes down over a city.`, [
        o('Shoot them down', {}, '', { bet: { p: [3, 5], say: 'they fall in the park', win: [{ stab: 2, appr: 3, intel: 4 }, 'Two of them fall in the duck pond. Your engineers dry them with a hairdryer, and read them like a diary.'], lose: [{ stab: -3, appr: -5 }, 'One missile finds a block of flats. Seven people are dead, and none of them was an enemy.'] }, later: 'you shot at the lights over the capital' }),
        o('Jam them', { intel: 1, stab: 1 }, 'They wobble, drift and sink in the river. The divers find a propeller and a shopping trolley.', { later: 'you jammed the lights over the capital' }),
        o('Leave them, and find out who is watching', { intel: 6, stab: -1 }, 'A van with a baker’s sign, three kilometres away. You leave it there. Now two people are watching.', { later: 'you let the lights over the capital fly, and followed them home' }),
      ], { left: 'On the fourth night they were gone. Nobody can tell you what they saw.', by: { salt: 'air', role: 'Chief of air defence', general: true } }),
    ],
    second: [
      card(({ at, p }) => `A white balloon as high as a church is drifting over ${at}, twenty kilometres up. Farmers wave at it. ${p('air')} says that it has solar panels, a camera and somewhere to be. Four countries have denied that it is theirs, and three of them had not been asked.`, [
        o('Bring it down over the fields', { mil: 2 }, '', { bet: { p: [4, 5], say: 'it lands in one piece', win: [{ appr: 4, intel: 4 }, 'It comes down in a beet field like a tired whale. The camera is excellent. It has photographed your airfields, and a wedding.'], lose: [{ appr: -2 }, 'It burns on the way down. You have shot at a balloon with a very expensive missile, and everyone has filmed it.'] }, later: 'you shot down a balloon' }),
        o('Follow it, and listen', { intel: 5, appr: -3 }, 'It talks to a ship, every ninety minutes, in numbers. The newspapers print your picture with a balloon for a head.', { later: 'you followed a balloon across the country' }),
        o('Ask in the World Assembly whose it is', { rep: 3 }, 'A long silence. Then a delegate says it is for the weather, and everybody looks at his shoes.', { later: 'you asked the world whose balloon it was' }),
      ], { title: 'The balloon', left: 'It crossed the whole country in four days, and left with a good view of it.', by: { salt: 'air', role: 'Chief of air defence', general: true }, calm: true }),
    ] }),
  sit('flood', '🌊', 'The river is rising', { w: 2, urgent: true, pick: always,
    first: [
      card(({ at }) => `The river above ${at} rises by a hand every hour, and there are nine hands left. At midnight it will come over the wall. An engineer has drawn a cross on the map, upstream. Blow the bank there and the city stays dry. Forty villages would not.`, [
        o('Blow the bank', { food: -3, reg: -9, stab: 1 }, 'A dull thump in the dark. In the city nobody wakes up. In forty villages people stand on roofs and work out why.', { next: [1, 6, { blew: 1 }], later: 'you drowned forty villages to save a city', back: 'villages' }),
        o('Hold the wall', {}, '', { bet: { p: [1, 2], say: 'it holds', win: [{ stab: 3, appr: 5 }, 'Soldiers, students, a whole orchestra, all with sandbags. It stops one hand below the top.', { next: [1, 6, { blew: 0, dry: 1 }] }], lose: [{ damage: 1.2, stab: -4, appr: -5 }, 'At four in the morning the east wall goes. By sunrise there are boats in the opera.', { next: [1, 6, { blew: 0, dry: 0 }], news: ({ me, at }) => `The river breaks into ${at}: whole districts of ${me} are under water.` }] }, later: 'you stood on the wall with sandbags' }),
        o('Take everybody out', { cost: 0.4, damage: 0.6, rep: 2 }, 'Two hundred thousand people, a thousand hundred buses, one night. The water gets the pianos and nobody else.', { next: [1, 6, { blew: 0, dry: 0 }], later: 'you emptied a city before the river came' }),
      ], { left: 'At midnight it came over the wall. The engineer still had the pencil in his hand.' }),
      card(({ d, at }) => (d.blew ? 'The water has gone from the forty villages, and left a metre of mud. The people are in school halls. Their mayor has asked you one question on every channel: who drew the cross?' : d.dry ? `${at} is dry, and very proud. There are sandbags in all the shop windows, with ribbons on them. The engineers say that the wall is cracked, and will not do that twice.` : `The water has gone down in ${at}. What it left is black and smells of cellars. On every wall there is a line, at the height of a grown man.`), [
        o('Build a wall for the next hundred years', { cost: 0.8, infra: 3, damage: -0.8, reg: 6 }, 'Concrete, pumps and a line painted at the height of the water, so that nobody forgets.'),
        o('Pay people, fast', { cost: 0.3, appr: 3, reg: 4 }, 'One page, one signature, the money in ten days. An old farmer comes to the capital to see whether it was a mistake.'),
        o('Patch it up', { reg: -4 }, 'The sandbags go back to the depot. They are labelled “next time”.', { note: 'it will happen again' }),
      ], { title: 'After the water', left: 'They cleaned it up themselves. They did it well, and they talked while they did it.' }),
    ],
    second: [
      card(({ at, p }) => `There is a crack in the dam above ${at}. You can put your hand in it. ${p('dam')}, who looks after the dam, measured it at noon and at six, and does not like the difference. Thirty thousand people live in the valley. The lake is full, and it waters half the country.`, [
        o('Let the lake out, slowly', { energy: -3, food: -1.5, stab: 1 }, 'For three weeks a white wall of water roars down the valley. Then there is a church on the bottom of the lake, and people walk to it.', { later: 'you let a whole lake out to save a valley' }),
        o('Fill the crack from inside', { cost: 0.4 }, '', { bet: { p: [4, 5], say: 'it holds', win: [{ appr: 3, infra: 1 }, 'Fourteen divers, twenty nights, two hundred tonnes of concrete. At noon and at six the number is the same.', { back: 'dam' }], lose: [{ stab: -6, appr: -7, damage: 1.2, reg: -8 }, 'It goes on the ninth night, all at once. In the valley they had just been told that they could go home.', { news: ({ at, me }) => `A dam bursts above ${at}: ${me} counts its dead.` }] }, later: 'you bet a valley on a crack being filled' }),
        o('Move the valley first, then repair', { cost: 0.5, reg: -4, infra: 1, rep: 1 }, 'Thirty thousand people in caravans on a hill, looking down at their own kitchens for five months. They hate you, and they are all alive.', { later: 'you moved thirty thousand people out from under a dam' }),
      ], { title: 'The crack in the dam', left: 'The keeper opened the gates without permission. You have not been able to say so in public.', by: { salt: 'dam', role: 'Keeper of the dam' } }),
    ] }),
  sit('mutiny', '⚓', 'The garrison says no', { w: 2, urgent: true, pick: (_s, c) => (c.eco.cash < 0 || c.eco.stability < 55 || c.mil.exhaustion > 0.2 ? {} : null),
    first: [
      card(({ at, p }) => `There is a bedsheet over the gate of the barracks at ${at}, with two words on it: PAY US. The soldiers have not been paid for three months, and the colonel has a new swimming pool. They have the armoury, and they have the colonel. ${p('chief')}, the chief of staff, wants to send the paratroopers.`, [
        o('Pay them, and look into the pool', { cost: 0.2, mil: 3, stab: -1 }, 'A truck with cash at the gate, and a man with a tape measure at the pool. In the other barracks they are doing sums.', { later: 'you paid a barracks that had mutinied', back: 'garrison' }),
        o('Send the paratroopers', {}, '', { bet: { p: [3, 5], say: 'they give up', win: [{ stab: 2, mil: -3 }, 'They see the red berets and open the gate. The bedsheet is folded, neatly, and handed over.'], lose: [{ stab: -5, mil: -10, appr: -4 }, 'Somebody fires first. After forty minutes the barracks is yours, and the army is not the same army.', { news: ({ me }) => `Soldiers fire on soldiers in ${me}: a mutiny over unpaid wages ends in blood.` }] }, later: 'you sent paratroopers against your own soldiers' }),
        o('Go there yourself', {}, '', { bet: { p: [1, 2], say: 'they listen', win: [{ appr: 9, stab: 3, mil: 8 }, 'You walk through the gate alone, and eat what they eat. It is bad. You say so, and that is when they start cheering.', { back: 'garrison' }], lose: [{ appr: -4, stab: -2 }, 'They hear you out, thank you for coming and close the gate. It is a long drive back.'] }, later: 'you walked alone into a mutiny' }),
      ], { left: 'The next morning there were bedsheets over three more gates.', by: { salt: 'chief', role: 'Chief of staff', general: true } }),
    ],
    second: [
      card(({ at }) => `Roll call at ${at} was short this morning: six hundred beds are empty. There was no fight and no slogan. They left their rifles in a row, cleaned, and set off home on foot. People are giving them lifts. Several have already been given lunch.`, [
        o('Back by Sunday, and nothing happened', { mil: -3 }, '', { bet: { p: [3, 4], say: 'they come back', win: [{ stab: 2, appr: 3 }, 'On Sunday evening five hundred and eighty-one of them are at the gate, with cake from their mothers.'], lose: [{ stab: -3, ready: -4 }, 'On Sunday evening the gate is quiet. On Monday another garrison is short.'] }, later: 'six hundred soldiers walked home and you gave them until Sunday' }),
        o('Court-martial them', { mil: 3, lib: -5, rep: -2, reg: -3 }, 'They are fetched from kitchens and from under beds. Their mothers come along.', { later: 'six hundred soldiers walked home and you had them fetched' }),
        o('Ask why, and put it right', { cost: 0.3, mil: 5, ready: 2 }, 'No heating, no leave since spring, and a sergeant who sold the boots. The answer took one day to find out.', { later: 'six hundred soldiers walked home and you asked them why', back: 'garrison' }),
      ], { title: 'Six hundred empty beds', left: 'Nobody came back, and nobody was punished. The others are thinking about it.' }),
    ] }),
  sit('ransom', '💾', 'The hospitals go dark', { w: 2, urgent: true, pick: always,
    first: [
      card(({ p }) => `At three in the morning every hospital screen in the country turned red. The message is polite. It names a price, and has a clock on it: five days. Nurses are writing on their arms who gets which drug. ${p('cyber')}, who runs the cyber agency, has an idea who it is.`, [
        o('Refuse, and rebuild it all', { cost: 0.3, stab: -2, tech: 0.3 }, 'Six weeks of paper, pencils and running. An old nurse who remembers how it was done before is suddenly the most important person in the building.', { later: 'you refused to pay for the hospitals’ computers' }),
        o('Pay, and tell nobody', { cash: -0.04 }, '', { bet: { p: [1, 2], say: 'nobody hears of it', win: [{}, 'On Tuesday the screens turn blue. The gang sends a questionnaire: were you satisfied?'], lose: [{ appr: -4, rep: -2 }, 'The screens turn blue. So does your spokesman, when a journalist reads him the receipt.'] }, later: 'you paid a gang to switch the hospitals back on', back: 'gang' }),
        o('Pay them a visit', {}, '', { bet: { p: [1, 2], say: 'you get in', win: [{ intel: 5, appr: 5, rep: 2 }, 'By Thursday your people have the keys, the money of five other victims and a photograph of the boss’s cat.'], lose: [{ stab: -3, cash: -0.2 }, 'They notice. The next morning it is the tax office, and then the railways.'] }, later: 'you hacked the gang that had hacked the hospitals' }),
      ], { left: 'The clock ran out. The records of four million patients are for sale.', by: { salt: 'cyber', role: 'Chief of the cyber agency' } }),
    ],
    second: [
      card(({ p }) => `Yesterday you telephoned the treasury, late, a little hoarse, and asked for a very large sum to be sent abroad at once. ${p('clerk')} did as you said. It was your voice, your cough, your way of not saying goodbye. It was not you. A machine did it, from ten seconds of a speech.`, [
        o('Tell everybody, and change the rules', { cost: 0.1, rep: 2, tech: 0.4, appr: 1 }, 'From now on, no money moves without a word that is written on paper, in a safe. The word is “rhubarb”. By evening everyone knows it.', { later: 'a machine stole your voice, and you told everybody' }),
        o('Go after the money', {}, '', { bet: { p: [2, 5], say: 'you catch it', win: [{ intel: 4, appr: 4 }, 'It went through six countries and a pet shop. You catch it in the pet shop.'], lose: [{ cash: -0.05 }, 'It went through six countries and a pet shop. After the pet shop, nothing.'] }, later: 'a machine stole your voice, and you went after the money' }),
        o('Sack the clerk', { cash: -0.05, lab: -4, appr: -2 }, ({ last }) => `${last('clerk')} plays the recording to a newspaper. Nobody can tell the difference. Your own mother rings up to ask.`, { later: 'a machine stole your voice, and you sacked the clerk who believed it' }),
      ], { title: 'It was your voice', left: 'The next day you telephoned the central bank. It was not you.', by: { salt: 'clerk', role: 'Clerk at the treasury' }, calm: true }),
    ] }),
  sit('prison', '🔒', 'The prison is theirs', { w: 1, urgent: true, pick: (_s, c) => (c.eco.stability < 65 ? {} : null),
    first: [
      card(({ at }) => `Since breakfast the prison outside ${at} has been run by its prisoners. They have the roof, the kitchen and nineteen guards. Their leader gives interviews on a smuggled phone, and has a list: transfers, televisions, and the governor, in that order.`, [
        o('Storm it', {}, '', { bet: { p: [3, 5], say: 'the guards walk out', win: [{ stab: 3, nat: 4 }, 'Smoke, ladders, twenty minutes. Nineteen guards walk out. The leader is carried.'], lose: [{ stab: -3, rep: -5, appr: -3 }, 'Fifty-eight dead, six of them guards. The pictures come from the smuggled phone.'] }, later: 'you stormed a prison' }),
        o('Talk', { stab: -1, nat: -4 }, 'Forty televisions are carried in, nineteen guards are let out. The leader waves, and asks for the sports channel.', { note: 'the gangs learn what works', later: 'you bought peace in a prison with televisions' }),
        o('Turn off the water, and wait', { rep: -2 }, '', { bet: { p: [3, 4], say: 'they give up', win: [{ stab: 1 }, 'On the sixth day they open the gate themselves, and ask for a glass of water.'], lose: [{ stab: -2, appr: -2 }, 'On the fourth day a guard falls from the roof. He did not fall.'] }, later: 'you turned off the water in a prison' }),
      ], { left: 'By Sunday they had the prison next door as well.' }),
    ],
    second: [
      card(({ p, at }) => `${p('boss')} ran half the drugs in the country from a cell in ${at}. At midnight ${he(p('boss'))} walked out through the front gate, in a guard’s uniform, saluting. Eleven people saluted back. The cell has a carpet, a coffee machine and a view.`, [
        o('Hunt the whole country', { cost: 0.2 }, '', { bet: { p: [3, 5], say: 'you get them', win: [{ stab: 3, appr: 5 }, ({ last }) => `Found after six days in a convent, singing. ${last('boss')} has quite a good voice.`], lose: [{ stab: -2, appr: -3 }, 'Ten days of roadblocks, and then a postcard with a palm tree on it.'] }, later: 'you hunted the whole country for one prisoner' }),
        o('Arrest the eleven who saluted', { rep: 3, appr: 1, mil: -3 }, 'The one at the coffee machine gives you forty names. The carpet was a birthday present from the governor.', { later: 'you arrested the guards instead of the one who got away' }),
        o('Say it was a planned transfer', { appr: -4, rep: -2 }, 'Your spokesman says it with a straight face. The boss sends the spokesman flowers.', { later: 'you called an escape a planned transfer' }),
      ], { title: 'Saluting at the gate', left: 'The coffee machine is still warm. That is all anyone can tell you.', by: { salt: 'boss', role: 'Drug lord, at large', about: true }, calm: true }),
    ] }),
  // ------------------------------------------------------------------ fortune, and what you make of it
  sit('find', '💎', 'What lies under the hills', { w: 2, opener: true, pick: always,
    first: [
      card(({ at }) => `They were drilling for water near ${at}, and the core came up grey and heavy. It is rare earth, the stuff inside every phone, magnet and missile, and there is a great deal of it. Two foreign delegations have already booked the only hotel. There is one bathroom.`, [
        o('Mine it yourselves', { cost: 0.8, nat: 6, lab: 4 }, 'The flag goes up beside the hole. The engineers are yours, and so is the risk.', { next: [1, 30, { how: 0 }], later: 'you dug up the rare earths yourselves' }),
        o('Auction the licence', { cash: 1.5, bus: 7, nat: -5 }, 'Two envelopes. The higher number has so many zeros that the clerk counts them with a pencil.', { next: [1, 30, { how: 1 }], later: 'you sold the rare earths to the highest bidder' }),
        o('Leave it where it is', { reg: 5, lib: 3 }, 'It has waited two billion years. The delegations leave, and the hotel gets a second bathroom anyway.', { later: 'you left the rare earths in the ground' }),
      ], { left: 'The two delegations came to an agreement with each other.' }),
      card(({ d, at }) => `${d.how ? 'The foreign company ships ore day and night.' : 'The national mine has begun to pay.'} The river below ${at} is orange. The villagers have parked their tractors across the only road, and hung a dead fish on each. Four thousand people have good wages because of that road.`, [
        o('Make the mine clean its water', { reg: 8, bus: -4, invest: 0.4 }, 'Ponds, filters, an inspector with a boat. In spring a boy catches a trout, and it is in the newspaper.'),
        o('Clear the road', { invest: 0.9, reg: -8, stab: -1 }, 'The police lift the tractors away one by one. They leave the fish.'),
      ], { title: 'The orange river', left: 'The tractors stayed. The mine laid off a thousand people, and they know who did not decide.' }),
    ],
    second: [
      card(({ at, p }) => `The new motorway has hit a wall near ${at}. It is four thousand years old and has a gate in it, and behind the gate there are streets. ${p('arch')}, the archaeologist, wept, and then lay down in front of the digger. The motorway is two years late as it is.`, [
        o('Stop the road, and dig', { cost: 0.3, rep: 5, reg: 4, bus: -3 }, 'Under the third street there is a bakery, with bread in it. The whole world comes to look at the bread.', { news: ({ me, at }) => `A city four thousand years old is found near ${at}, in ${me}.`, later: 'you stopped a motorway for a buried city' }),
        o('Six months to dig, then the road', { cost: 0.1, rep: 1, invest: 0.2 }, ({ last }) => `${last('arch')} works with four hundred students, day and night, with teaspoons and headlamps. Then the asphalt comes.`, { later: 'you gave the archaeologists six months' }),
        o('Pour the concrete tonight', { invest: 0.5, bus: 3, rep: -6, lib: -5 }, 'In the morning there is a road. Somebody has filmed it: the gate, the mixer, the gate.', { later: 'you poured concrete over a buried city', back: 'concrete' }),
      ], { title: 'The city under the motorway', left: 'It lay open all winter. What the frost left, thieves took.', by: { salt: 'arch', role: 'Archaeologist' } }),
    ] }),
  sit('launch', '🚀', 'Ten, nine, eight', { w: 1, opener: true, pick: (_s, c) => (c.eco.gdp > 3e10 ? {} : null),
    first: [
      card(({ c, p }) => `${oldHand(c) ? 'The new moon probe is on the pad, the first in a generation' : 'Your country’s first satellite is on the pad, no bigger than a fridge'}, built by people who were students five years ago. ${p('space')}, the director, has something to tell you before the cameras are switched on: last week, one valve in forty tests stuck.`, [
        o('Launch it, live on every channel', {}, '', { bet: { p: [3, 5], say: 'it flies', win: [{ appr: 8, rep: 4, stab: 2, tech: 0.3 }, 'It climbs on a pillar of fire, and is gone into the blue. In the control room they are all crying, and pretending that they are not.', { news: ({ me, c }) => (oldHand(c) ? `The moon probe of ${me} is on its way.` : `The first satellite of ${me} reaches orbit.`) }], lose: [{ appr: -4, rep: -2 }, 'Twelve seconds. Then a silence that the whole country hears.'] }, later: 'you launched a rocket on live television' }),
        o('Change the valve', { cost: 0.1, rep: 2, tech: 0.2 }, 'Half a year later it flies, on a wet Tuesday morning. Fewer people are watching. It works.', { later: 'you waited half a year for one valve' }),
        o('Cancel it: schools before rockets', { cash: 0.2, lab: 4, bus: -3, tech: -0.3 }, 'The rocket goes to a museum, and the engineers go abroad. The schools get new windows.', { later: 'you put a rocket in a museum' }),
      ], { left: 'They launched it without you. You are not in any of the pictures.', by: { salt: 'space', role: 'Director of the space programme' } }),
    ],
    second: [
      card(({ p, at }) => `A foreign space agency has a free seat to its station, for one person, for eight days. You may choose. Colonel ${p('pilot')} has two hundred hours in fast jets. ${p('teach')} teaches physics in ${at}, and four million people have signed a petition for ${him(p('teach'))}. The pupils wrote it.`, [
        o('Send the teacher', { cost: 0.1, appr: 6, lib: 3, mil: -3 }, ({ last }) => `On the third day ${last('teach')} drops a feather and a hammer, and they stay where they are. Twenty thousand classrooms go “ooh” at the same moment.`, { later: 'you sent a teacher into space', back: 'teacher' }),
        o('Send the colonel', { cost: 0.1, appr: 3, mil: 6, tech: 0.2 }, 'Perfect in every way. When asked how it feels up there, the colonel says: “Nominal.”', { later: 'you sent a colonel into space' }),
        o('Give the seat to a poorer neighbour', { rep: 5, region: 3, appr: -2, nat: -3 }, 'A nurse from next door flies with their flag on one arm and yours on the other.', { later: 'you gave away a seat in space' }),
      ], { title: 'One seat', left: 'The seat went to a man who sells shoes, and paid for it.' }),
    ] }),
  sit('games', '🏟', 'The bid', { w: 1, opener: true, pick: (_s, c) => (c.eco.gdp > 2e10 ? {} : null),
    first: [
      card(({ me }) => `In eight weeks a committee of old gentlemen will choose the city for the next great Games. ${me} is on the short list, and nobody is more surprised than its own sports minister. Winning would mean a month on every screen on earth. It would also mean building ten stadiums.`, [
        o('Go all in', { cost: 0.5 }, '', { bet: { p: [2, 5], say: 'you win the Games', win: [{}, 'Architects, a film, a children’s choir. The book weighs four kilos, and the gentlemen are given a case to carry it in.', { next: [1, 8] }], lose: [{}, 'Architects, a film, a children’s choir. The book weighs four kilos, and the gentlemen are given a case to carry it in.', { next: [2, 8] }] }, later: 'you went all in for the Games' }),
        o('A small, honest bid', { cost: 0.1 }, '', { bet: { p: [1, 6], say: 'you win the Games', win: [{}, 'Two pages, no choir. One of the gentlemen reads it to the end, for the first time in his career.', { next: [1, 8] }], lose: [{}, 'Two pages, no choir. One of the gentlemen reads it to the end, for the first time in his career.', { next: [2, 8] }] }, later: 'you made a small, honest bid for the Games' }),
        o('Withdraw', { pc: 2 }, 'The letter is polite. The sports pages are not.', { later: 'you withdrew from the race for the Games' }),
      ], { left: 'Your delegation was not there. Neither was the choir.' }),
      card(({ me, cap }) => `The oldest of the gentlemen opens the envelope, looks for his glasses, finds them, and reads: ${me}. In ${cap} people are dancing in the fountains. The finance minister is sitting down.`, [
        o('Promise the greatest Games ever', { appr: 8, rep: 6, stab: 2, cash: -0.8, jobs: -0.2 }, 'Ten stadiums. The first digger has a ribbon on it, and the second one is already late.', { news: ({ me }) => `${me} will host the Games.` }),
        o('Promise the cheapest Games ever', { appr: 4, rep: 4, cash: -0.3, bus: -3 }, 'Two stadiums, five school halls and a lake. The gentlemen are appalled. Everyone else is charmed.', { news: ({ me }) => `${me} will host the Games, and promises to do it on a budget.` }),
      ], { title: 'And the host is', n: 2, left: 'You were not at the party. The diggers came all the same.' }),
      card(({ me }) => `The oldest of the gentlemen opens the envelope, looks for his glasses, finds them, and reads. It is not ${me}. Your delegation claps politely, for a little too long, and flies home at the back of the plane.`, [
        o('Meet them at the airport', { appr: -1, stab: 1 }, 'You shake every hand, including the choir’s. It is raining. People remember that you came.'),
        o('Say that it was bought', { nat: 4, rep: -3, appr: 1 }, 'It probably was. The gentlemen are deeply hurt, and cross you off a list.'),
      ], { title: 'And the host is', n: 2, left: 'Nobody met the delegation. They shared two taxis.' }),
    ],
    second: [
      card(({ at }) => `The stadium in ${at} was to be ready five years ago. It has a roof, no seats, and a family of foxes. The builder is bankrupt. From the motorway it is the first thing that every visitor sees, and most of them ask whether it is a ruin.`, [
        o('Finish it', { cost: 0.4, appr: 3, infra: 1, jobs: -0.2 }, 'Forty thousand seats, and a first match that ends nil-nil. The foxes watch from the roof.', { later: 'you finished the stadium' }),
        o('Turn it into homes and a market', { cost: 0.2, reg: 5, lib: 3 }, 'Four hundred flats look out on a football pitch. On Saturdays there are cabbages in the penalty area.', { later: 'you turned a stadium into homes' }),
        o('Blow it up, on television', { appr: 2, bus: -3 }, 'It goes down in eight seconds, and people applaud. The foxes had been moved the day before, by popular demand.', { later: 'you blew up a stadium on television' }),
      ], { title: 'The stadium with the foxes', left: 'Part of the roof came down in the wind. The foxes are well.' }),
    ] }),
  sit('debate', '📺', 'The debate', { w: 2, pick: (s, c) => (legacy(s) && (c.gov === 'D' || c.gov === 'F') ? {} : null),
    first: [
      card(({ p }) => `Ninety minutes, live, standing up, no notes. ${p('opp')}, who leads the opposition, has asked for it on breakfast television, with a smile. Seven people in ten want to see it. Your advisers have watched old tapes all night. You are better on the facts. ${last2(p('opp'))} is better on the camera.`, [
        o('Accept, and go for the throat', {}, '', { bet: { p: [1, 2], say: 'you win', win: [{ appr: 8 }, 'One sentence, forty minutes in, and the studio goes quiet. By midnight it is on every phone.'], lose: [{ appr: -6 }, 'You were right on every point. All that anyone remembers is that you looked at your watch.'] }, later: 'you went for the throat in a debate' }),
        o('Accept, and be calm and dull', {}, '', { bet: { p: [3, 4], say: 'it works', win: [{ appr: 3 }, 'Nobody remembers a word of it, and the polls go up. That was the plan.'], lose: [{ appr: -2 }, 'Calm turned into tired somewhere around the pensions.'] }, later: 'you were calm and dull in a debate' }),
        o('Decline', { appr: -2 }, 'They put an empty chair in your place. It does not do badly.', { later: 'you sent an empty chair to a debate' }),
      ], { left: 'The empty chair got its own programme.', by: { salt: 'opp', role: 'Leader of the opposition', about: true } }),
    ],
    second: [
      card(({ p }) => `Someone has pushed an envelope under your campaign’s door. It holds the medical file of ${p('opp')}, who leads the opposition: two stays in a clinic, seven years ago, after the death of a child. It would be worth four points, says your campaign manager, and then says nothing for a while.`, [
        o('Send it back, sealed, with a note', { rep: 3, pc: 3 }, ({ p }) => `Two days later ${p('opp')} rings. It is a short call. In parliament that week, nobody quite understands why the two of you are so polite.`, { later: 'you sent back a rival’s medical file', back: 'rival' }),
        o('Let a newspaper find it', {}, '', { bet: { p: [2, 5], say: 'nobody knows it was you', win: [{ appr: 4 }, 'Four points. The campaign manager resigns the next day, for family reasons.'], lose: [{ appr: -8, rep: -5, lib: -5 }, 'The envelope had a stamp on it, and the stamp was yours. It is the last thing anyone wants to talk about, and the only thing.'] }, later: 'you leaked a rival’s medical file', back: 'file' }),
        o('Burn it', { stab: 1 }, 'It burns badly, in an ashtray. The smoke alarm goes off, and you have to explain that instead.', { later: 'you burned a rival’s medical file' }),
      ], { title: 'The envelope under the door', left: 'The envelope lay there until someone else picked it up.', by: { salt: 'opp', role: 'Leader of the opposition', about: true } }),
    ] }),
  sit('defector', '🧳', 'The man at the consulate gate', { w: 2, pick: (s, c, geo) => neighbourBy(s, c, geo, (x) => x.gov !== 'D' && getRelation(s, c.id, x.id) < 30),
    first: [
      card(({ n }) => `He came to your consulate on foot, with a cold and a suitcase full of index cards. He says he is deputy head of the secret service of ${n}, and can name every agent it has in your country. ${n} says that he is a thief, and wants him back by Friday.`, [
        o('Take him in', { intel: 8, rel: -15 }, 'He talks for eight days, with honey for his throat. In three of your ministries there are empty desks.', { later: 'you took in a spy chief with a suitcase', back: 'defector' }),
        o('Hand him back', { rel: 10, rep: -4, lib: -5 }, 'A car to the border at dawn. He leaves the honey on the seat.', { later: 'you handed back a spy chief with a cold' }),
        o('Pass him on to a great power', { cash: 0.3, rel: -8 }, 'A private jet and a grateful ally. You kept a copy of nothing, and will think about that later.', { note: 'you learn nothing', later: 'you sold a spy chief to a great power' }),
      ], { left: 'On Friday he was gone, and so was the suitcase. There was a cough drop on the step.' }),
    ],
    second: [
      card(({ n, at, p }) => `The match ended three to one. An hour later five players from ${n} climbed out of the hotel window in ${at}, in socks. ${p('captain')}, who drives a taxi, is hiding them in a garage, and has rung the police to ask what one does now. Their embassy wants them back before the bus leaves.`, [
        o('Let them stay', { rep: 5, rel: -8, lib: 4, nat: -2 }, 'They sleep for fourteen hours. In spring your second division has a remarkable new defence.', { later: 'you let five footballers stay', back: 'players' }),
        o('Put them on the bus', { rel: 8, rep: -5, lib: -6 }, 'They walk to it in socks. The other players look out of the opposite window.', { later: 'you put five footballers back on the bus' }),
        o('Look away while they cross another border', { rep: 1, rel: -3 }, 'The taxi is seen that night on the road north, very low on its springs.', { later: 'you looked away while five footballers got out' }),
      ], { title: 'Five players in socks', left: 'The bus left without them, and nobody has told you where they are.', by: { salt: 'captain', role: 'Taxi driver' } }),
    ] }),
  sit('talks', '🕊', 'A table for two enemies', { w: 2, opener: true, pick: (s, c) => { const w = s.wars.find((x) => !x.attackers.includes(c.id) && !x.defenders.includes(c.id)); return w ? { a: w.attackers[0], b: w.defenders[0] } : null; },
    first: [
      card(({ a, b }) => `${a} and ${b} are killing each other, and each has let you know, through a cousin of a cousin, that it might talk if the other did not hear of it. They need a neutral country, a long table and somebody to blame. They have thought of you.`, [
        o('Host them, in public', {}, '', { bet: { p: [1, 3], say: 'they agree to a truce', win: [{ rep: 11, appr: 5, relA: 8, relB: 8 }, 'On the sixth day two tired men shake hands on your lawn. It is only a truce. It has your name on it.', { back: 'table', news: ({ a, b, me }) => `In ${me}, ${a} and ${b} agree to a humanitarian truce.` }], lose: [{ rep: 5 }, 'They come, they shout, they go. The photographs were good, and the cook has never been so angry.'] }, later: 'you gave two enemies a table, in front of the world' }),
        o('A hunting lodge, no cameras', { relA: 6, relB: 6 }, 'Your people pour the coffee, and count the sugar. Neither side takes the other’s spoon.', { later: 'you let two enemies meet in a hunting lodge' }),
        o('Stay out of it', { pc: 2 }, 'Someone else will get the photograph, or the blame.', { later: 'you did not want two enemies at your table' }),
      ], { left: 'They met somewhere else. The table was shorter.' }),
    ],
    second: [
      card(({ a, b, at }) => `Three hundred prisoners from ${a} and three hundred from ${b}: both armies would exchange them, if only the planes did not have to land in the other’s country. Somebody has found your airfield at ${at} on the map. It would take one night. If anyone shoots, it will be on your runway.`, [
        o('Lend them the runway', { cost: 0.05, rep: 5 }, '', { bet: { p: [4, 5], say: 'the night stays quiet', win: [{ appr: 4, relA: 5, relB: 5 }, 'Two rows of men pass each other in the dark. Halfway across somebody asks for a light, and gets one.', { back: 'table', news: ({ a, b, me }) => `${a} and ${b} exchange six hundred prisoners in ${me}.` }], lose: [{ stab: -2, relA: -4, relB: -4 }, 'One man will not get on his plane. Then there are twenty of them, and guns, and it is a very long night.'] }, later: 'you lent two enemies a runway' }),
        o('Lend it, and send both a bill', { cash: 0.1, rep: -2, relA: -2, relB: -2 }, 'Landing fees, soup, six hundred blankets. Both pay, and both mention it for years.', { later: 'you charged two enemies for a runway' }),
        o('Not on your soil', { stab: 1, rep: -2 }, 'They find another country. Two of the six hundred do not live to see it.', { later: 'you did not let two enemies use your runway' }),
      ], { title: 'Six hundred men, one runway', left: 'The planes circled for an hour, and turned back.' }),
    ] }),
  sit('trolls', '🧌', 'Ten thousand false friends', { w: 2, pick: (s, c) => anyOf(s, others(s, c, (x) => getRelation(s, c.id, x.id) < -10 && x.eco.gdp > c.eco.gdp)),
    first: [
      card(({ n }) => `Your security service has drawn a map of ten thousand people who do not exist. They have holiday photos, strong opinions, and office hours in ${n}. This month they say that the banks are failing, the vaccine is poison and you are dying. Four of your own members of parliament have shared it.`, [
        o('Publish the map', { rep: 3, stab: 2, rel: -10 }, 'Names, shifts, payslips. A grandmother in a fishing village learns that her best friend was a man called Unit Six.', { later: 'you showed people that their friends were not real' }),
        o('Invent some people of your own', { intel: 3, rel: -6 }, '', { bet: { p: [2, 3], say: 'nobody notices', win: [{ appr: 2 }, 'Your ten thousand meet theirs. They have been arguing with each other for weeks, and seem happy.'], lose: [{ rep: -5 }, 'One of yours has seven fingers in her holiday photo. The headline writes itself.'] }, later: 'you invented ten thousand people of your own' }),
        o('Teach people to spot them', { cost: 0.1, stab: 1, lib: 3 }, 'Every pupil learns to ask who says so. The first person they ask is their teacher.', { later: 'you taught people to spot false friends' }),
      ], { left: 'By the end of the month you were dying in six languages.' }),
    ],
    second: [
      card(({ n }) => `The most popular series in your country is made in ${n}. It has romance, horses and very good costumes. The villains are your grandparents. In last night’s episode the founder of your country sold his own sister, for a hat. Six million of your people watched it, and are waiting for Thursday.`, [
        o('Ban it', { nat: 5, lib: -5, rep: -1, rel: -3 }, 'On Thursday six million people discover how to get round a ban.', { later: 'you banned a series with horses' }),
        o('Pay for a better one', { cost: 0.1, nat: 3, appr: 2 }, 'It has thirty horses more. The founder is played by a man with a jaw. In the third episode he gets the hat back.', { later: 'you paid for a series with more horses' }),
        o('Wear the hat', { appr: 4, rel: 2, nat: -2 }, 'You open parliament in it. The actor who plays the villain sends you a fan letter.', { later: 'you opened parliament in a hat' }),
      ], { title: 'The founder’s hat', left: 'In Thursday’s episode he sold the horse as well.' }),
    ] }),
  sit('pipeline', '🧯', 'Fire on the pipeline', { w: 2, urgent: true, pick: (_s, c) => (c.eco.energyCap > c.eco.energyDemand * 0.4 ? {} : null),
    first: [
      card(({ at }) => `You can read a newspaper by it, forty kilometres away. The main pipeline is burning near ${at}. The charge was the size of a loaf, and was placed on the one weld that mattered. A tenth of the country’s energy is going up in the air, and nobody has said that it was them.`, [
        o('Mend it at any price', { cost: 0.4, stab: 1 }, 'They work in silver suits, by the light of the thing itself. On the nineteenth day somebody turns a wheel, and it is dark again.', { later: 'you mended a burning pipeline at any price' }),
        o('Point at a neighbour, close the border', { nat: 7, rep: -3, energy: -3, region: -2 }, 'You have no proof, and you say so, slowly, while looking at a map. The fire goes out by itself in the end.', { later: 'you blamed a neighbour for a burning pipeline' }),
        o('Put the army along the line', { ready: -3, energy: -1.5, mil: 3 }, 'A soldier every five hundred metres, each with a chair. It is the longest, dullest guard duty in the world, and it works.', { later: 'you put soldiers along the pipeline' }),
      ], { left: 'It burned for five weeks. People held weddings by it.' }),
    ],
    second: [
      card(({ at }) => `There is a tap on the pipeline near ${at}. Somebody drilled it at night, and it leaks. Four hundred people from the village are standing in the puddle, with buckets, bathtubs and a pram. It is more money than they see in a year. One cigarette would be enough.`, [
        o('Send the police', { reg: -6, energy: 0.5, stab: -1 }, 'They go, slowly, with their buckets, looking back. The policemen’s boots smell of petrol for a month.', { later: 'you sent the police to a village with buckets' }),
        o('Close the tap, and give the village a share', { cost: 0.1, reg: 7, bus: -2 }, 'A clinic, a road and a seat at the table. From then on it is the best-guarded piece of pipe in the country.', { later: 'you gave a village its share of the pipeline' }),
        o('Wait until the puddle dries', {}, '', { bet: { p: [1, 2], say: 'nobody strikes a match', win: [{ reg: 2 }, 'By morning it is mud. There are four hundred full bathtubs in the village, and nobody smokes for a week.'], lose: [{ stab: -4, appr: -5, reg: -5 }, 'It was not even a cigarette. It was a telephone. You go to a hundred and six funerals.'] }, later: 'you waited while a village stood in petrol' }),
      ], { title: 'Four hundred buckets', left: 'Nobody told them to leave. You know how it ended: you could see it from the capital.' }),
    ] }),
  sit('poison', '☣', 'The river turned white', { w: 2, pick: always,
    first: [
      card(({ at, p }) => `The fish came up first, thirty kilometres of them, below ${at}. Then nine children with burns in their throats. The pipe leads back to the paint works of ${p('tycoon')}, who employs half the town, and has paid for the football pitch, the church roof and part of your last campaign.`, [
        o('Close the works and go to court', { appr: 5, reg: 6, bus: -8, invest: -0.2, jobs: 0.1 }, 'A seal on the gate. On one side of it stand the mothers, on the other the workers. Some of them are married to each other.', { later: 'you closed a factory that had poisoned a river' }),
        o('A record fine, and it stays open', { cash: 0.2, bus: -2, reg: -2 }, 'The cheque comes the same day. That is when you know that it was too small.', { later: 'you fined a factory that had poisoned a river' }),
        o('Call it an accident', { bus: 5 }, '', { bet: { p: [1, 2], say: 'the truth stays in the pipe', win: [{}, 'A valve, says the report. The river recovers. Eight of the nine children do.'], lose: [{ appr: -7, stab: -2, rep: -2 }, 'A foreman has kept every email for six years, in a biscuit tin.'] }, later: 'you called a poisoned river an accident' }),
      ], { left: 'The town went to the works by itself, with sledgehammers.', by: { salt: 'tycoon', role: 'Owner of the paint works', about: true } }),
    ],
    second: [
      card(({ at, p }) => `Three thousand families bought the new houses outside ${at}, with gardens. The tomatoes grow very large there. ${p('mother')}, who has two children, has knocked on every door and made a map of who is ill. It has the shape of the old chemical dump. The buyers were never told. Your ministry was: page sixty.`, [
        o('Buy all the houses, move everyone', { cost: 0.6, appr: 3, reg: 4, rep: 2 }, 'Three thousand removal vans. The last one leaves the garden gate open, and nobody ever closes it.', { later: 'you moved three thousand families off a poisoned dump' }),
        o('Clean the ground around them', { cost: 0.2 }, '', { bet: { p: [1, 2], say: 'it is enough', win: [{ reg: 3 }, 'Two metres of earth are taken away, and two metres are brought. The tomatoes are a normal size.'], lose: [{ appr: -5, reg: -6 }, 'It was three metres deep. The map gets twelve new crosses.'] }, later: 'you dug up the gardens on a poisoned dump' }),
        o('Find out who left out page sixty', { rep: 3, appr: 2, pc: -8 }, 'It was the mayor. He is your party’s mayor, and your friend, and he has a house there too. He never knew which page.', { later: 'you went after the people who hid page sixty' }),
      ], { title: 'Very large tomatoes', left: 'The map was printed in a newspaper, next to your page sixty.', by: { salt: 'mother', role: 'Who made the map' } }),
    ] }),
  sit('locusts', '🦗', 'The swarm', { w: 2, urgent: true, pick: (_s, c) => (['AF', 'ME', 'SA'].includes(c.region) ? {} : null),
    first: [
      card(({ at }) => `At first the people of ${at} thought that it was rain. The swarm is forty kilometres long, and it eats in a day what the province eats in a year. The harvest is three weeks off. People are standing in the fields, beating on pots.`, [
        o('Spray it from the air, now', { cost: 0.3, food: -1, reg: 5 }, 'Every crop duster in the country, and some that have not flown since the seventies. The sky turns brown, then white, then blue.', { later: 'you sprayed the swarm from the air' }),
        o('Ask for help', { rep: 2, region: 1, food: -2.5 }, 'Planes from three countries. They arrive a week after the locusts did, and are very sorry.', { later: 'you asked for help against the swarm' }),
        o('Ban food exports, and sit it out', { food: -4.5, stab: -2, rep: -2 }, 'The fields are stripped to the stalk. A handle has been eaten off a rake. The granaries stay shut, to everyone.', { later: 'you sat the swarm out' }),
      ], { left: 'It took eight days. Then it was quiet, and there was nothing green.' }),
    ],
    second: [
      card(({ at, p }) => `Two hundred thousand farmers around ${at} sowed the new seed, on credit. Nothing has come up. ${p('farmer')} dug some out and brought it to you in a matchbox. It is dyed gravel. There are eighteen days left in which something can still be sown.`, [
        o('New seed for everybody, by lorry, tonight', { cost: 0.3, reg: 7, food: 1 }, 'The army drives, the students carry, the farmers sow by headlight. On the seventeenth day it rains.', { later: 'you got real seed to the farmers in time' }),
        o('Catch the people who sold it', { appr: 3, rep: 1, food: -2 }, 'The company consists of a letterbox, a dye machine and a cousin of the agriculture minister. The fields stay brown.', { later: 'you caught the people who had sold gravel as seed' }),
        o('Cancel their debts, and buy grain abroad', { cost: 0.4, reg: 4, food: -2, stab: 1 }, 'Nobody loses a farm. That year they grow nothing, and learn to play cards.', { later: 'you cancelled the debts of farmers who had sown gravel' }),
      ], { title: 'Gravel in a matchbox', left: 'On the nineteenth day the first farm was sold.', by: { salt: 'farmer', role: 'Farmer' } }),
    ] }),
  sit('heir', '🧬', 'The doctor’s envelope', { w: 1, pick: (s) => (legacy(s) ? {} : null),
    first: [
      card(({ p }) => `${p('doctor')}, your doctor for sixteen years, closes the door first, and then the window. The tests are back. It can be treated. It takes three months, and you would lose your hair. At this moment four people know, and one of them is the laboratory.`, [
        o('Tell the country', { appr: 4, lib: 3, stab: -1 }, 'You say it plainly, from behind your desk. The letters come in sacks. Many of them contain hats.', { later: 'you told the country that you were ill' }),
        o('Keep it secret, and keep working', {}, '', { bet: { p: [2, 3], say: 'nobody notices', win: [{ pc: 3 }, 'Treatment at night, make-up in the morning, a very good wig. In spring the tests are clean.', { back: 'wig' }], lose: [{ appr: -6, stab: -2 }, 'You hold on to a lectern for a moment too long, live. Then the lies about it come out as well.'] }, later: 'you were ill, and kept it secret' }),
        o('Take the three months', { pc: -15, appr: 2, stab: 1 }, 'Your deputy takes the chair, and does not adjust it. You read a dozen novels, and come back in a hat.', { later: 'you took three months off to get well' }),
      ], { left: 'The laboratory told someone. You read about it over breakfast.', by: { salt: 'doctor', role: 'Your doctor' } }),
    ],
    second: [
      card(({ p, at }) => `At two in the morning the police in ${at} arrested nineteen people for painting a wall. One of them would not give a name at first. It is ${p('nephew')}, nineteen years old, your sister’s child. The paint was still wet. It says something about you, and it rhymes.`, [
        o('The same night in a cell as everyone', { appr: 4, rep: 2 }, 'You ring your sister yourself. It is a long call. In the morning nineteen people are fined, in alphabetical order.', { later: 'you let your sister’s child spend the night in a cell' }),
        o('One quiet call to the station', {}, '', { bet: { p: [1, 2], say: 'it stays quiet', win: [{ pc: 1 }, 'A back door, a taxi, breakfast. The other eighteen wonder.'], lose: [{ appr: -5, rep: -2, lib: -3 }, 'The other eighteen have told a newspaper that there had been nineteen of them.'] }, later: 'you got your sister’s child out of a cell by the back door' }),
        o('Go and look at the wall', { lib: 5, appr: 2, nat: -4 }, 'You stand in front of it for a while. “It scans,” you say. Nobody paints over it now.', { later: 'you went to look at a rude poem on a wall' }),
      ], { title: 'It rhymes', left: 'The police did not know what to do, and let everybody go at noon. It has been photographed a great deal.' }),
    ] }),
  sit('gold', '🪙', 'The gold in the vault', { w: 1, pick: (_s, c) => (c.eco.debt / c.eco.gdp > 0.4 ? {} : null),
    first: [
      card(({ p }) => `Two generations ago a nervous central banker bought gold, and was laughed at. It is worth twice what it was last year. ${p('bank')}, who holds the key today, calls it the last line of defence. Your finance minister calls it a cellar full of paperweights, and has a list of things that need a roof.`, [
        o('Sell half, and pay off debt', { debt: -2, reserves: -20, bus: 3 }, 'Twenty lorries, at night, very low on their springs. In the morning the interest bill is shorter.', { later: 'you sold half the gold to pay off debt' }),
        o('Sell some, and build with it', { invest: 0.8, reserves: -15, appr: 3 }, 'A bar of gold is a clinic, it turns out, or twelve kilometres of railway. The governor writes a sad memo.', { later: 'you turned some of the gold into clinics' }),
        o('Keep every bar', { infl: -0.3, stab: 1 }, 'The door closes with a sound like money. Abroad they notice that you did not need it.', { later: 'you kept every bar of the gold' }),
      ], { left: 'The price fell again. The roofs still leak.', by: { salt: 'bank', role: 'Governor of the central bank' } }),
    ],
    second: [
      card(({ p }) => `A third of your gold is not in your country. It has been in a vault abroad since the last war, for safety. ${p('bank')} wrote to ask whether one might come and count it. The answer took four months. It says: not this year. It is signed by an assistant.`, [
        o('Demand every bar back', { cost: 0.1, nat: 6, west: -2 }, '', { bet: { p: [3, 5], say: 'it is all there', win: [{ appr: 4, stab: 1 }, 'Seven flights, each with one very bored accountant. Every bar has the right number.'], lose: [{ reserves: -8, rep: -1 }, 'Some of the bars have the wrong numbers, and some are being “looked into”. They are sorry about the assistant.'] }, later: 'you brought your gold home from abroad' }),
        o('Sell it where it lies', { debt: -1.2, reserves: -12, nat: -4 }, 'It never moves. Somebody walks across the vault and changes a label.', { later: 'you sold the gold you had abroad without seeing it' }),
        o('Accept the letter', { west: 2, nat: -3 }, 'You thank the assistant. The governor frames the letter, and hangs it where visitors can see it.', { later: 'you did not insist on counting your gold abroad' }),
      ], { title: 'Not this year', left: 'The next letter was not answered at all.', by: { salt: 'bank', role: 'Governor of the central bank' } }),
    ] }),
];
/** a surname */
function last2(name: string) { return name.split(' ').slice(-1)[0]; }
