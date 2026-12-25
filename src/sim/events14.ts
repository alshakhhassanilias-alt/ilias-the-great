/**
 * Out of power: situations for the years in opposition (in a democracy) or in exile (anywhere else). Losing office used
 * to switch the game off: no situations, no story, almost no decisions for years. Now the director (director.ts) opens
 * these instead: leaks, defectors, donors with strings, a party that splits, a warrant for your arrest, a by-election
 * that could change everything. What you choose moves your support (and the government's footing), and some are
 * gambles with the odds in the hint. Two tellings each, like the situations in office (sitkit.ts).
 */
import { nextRand } from './rng';
import { approval } from './approval';
import { isFree } from './legacy';
import { card, o, others, sit, situationEvents, anyOf, type Situation } from './sitkit';
import { he, He, him, his } from './cards';
import type { Country, GameState } from './types';

const free = (c: Country) => isFree(c.gov);
const gov = (s: GameState) => s.legacy?.opposition?.gov ?? 'the government';
const Gov = (s: GameState) => { const g = gov(s); return g.charAt(0).toUpperCase() + g.slice(1); };
const always = () => ({});
const inFreedom = (_s: GameState, c: Country) => (free(c) ? {} : null);

export const OPP_SITUATIONS: Situation[] = [
  sit('o_leak', '📂', 'The envelope', { w: 3, opener: true, pick: always,
    first: [
      card(({ s, c, p }) => `${p('leak')} works on the third floor of the finance ministry and has never done anything like this. The envelope is still warm from the copier. It shows ${free(c) ? 'money from a state contract going to a firm that belongs to the governing party’s treasurer' : 'the families of the ruling council moving billions abroad'}. It could finish ${gov(s)}. It could also be bait.`, [
        o('Publish it tonight', {}, '', { bet: { p: [2, 3], say: 'it is real', win: [{ sup: 6, gov: -2 }, 'For a week the front pages are yours. Ministers go in and out by the garage.', { news: ({ me }) => `${me}: the opposition publishes papers that shake the government.` }], lose: [{ sup: -6 }, 'The third floor has no such person. The letterhead is from last year. You were set up, and everyone saw it.'] }, later: 'you published an envelope the same night' }),
        o('Have it checked first', {}, 'Two accountants and a retired judge go through it, page by page, with a lamp.', { note: 'six weeks, then a bigger story', next: [1, 6], later: 'you had an envelope checked before you used it' }),
        o('Hand it to the prosecutors', { sup: 3, vote: 2 }, 'You give it to the law, in front of cameras. Some say that you lack the killer instinct. Most say that is fine.', { later: 'you handed an envelope to the prosecutors' }),
      ], { left: 'The envelope went to somebody quicker.', by: { salt: 'leak', role: 'Official at the finance ministry' } }),
      card(({ s, c }) => `It is real: every transfer, every signature. ${free(c) ? 'Three ministers are named in it' : 'Two members of the council are named in it, and a general'}. ${Gov(s)} does not know yet that you have it. The judge says he would like to go home now.`, [
        o('Everything at once', { sup: 8, gov: -4 }, 'You hold the press conference yourself. By evening two of them have resigned, and the third has a cold.', { news: ({ me }) => `${me}: verified papers expose the government. There are calls for resignations.` }),
        o('One page every Monday', { sup: 5, vote: 4 }, 'By the fourth Monday they are sending people to stand outside your printer.'),
      ], { title: 'The envelope, checked', left: 'You waited for the right moment. A newspaper did not.' }),
    ],
    second: [
      card(({ s, p }) => `A waiter has sent you a recording. ${p('leak')} was pouring the wine when ${gov(s)} explained to fifteen rich guests what was really going to happen to pensions after the vote. There is laughter in it, and cutlery. ${He(p('leak'))} has two children, and will lose the job.`, [
        o('Play it everywhere', { sup: 6, gov: -2, vote: -1 }, 'The laughter is worse than the words. It is somebody’s ringtone by Friday. So is the waiter’s name.', { later: 'you played a recording of a dinner to the whole country' }),
        o('Write down what was said, protect the waiter', { sup: 3, vote: 2 }, 'They deny it. You ask whether they remember the fish. They stop denying it.', { later: 'you protected a waiter who had recorded a dinner' }),
        o('Ring one of the fifteen guests', { vote: 4, sup: -1 }, 'He would hate to be in the newspaper. He would love to give to a good cause.', { later: 'you used a recording of a dinner to raise money' }),
      ], { title: 'What was said over the fish', left: 'The waiter sold it to a magazine. It printed the menu.', by: { salt: 'leak', role: 'Waiter' } }),
    ] }),
  sit('o_defector', '🚪', 'Crossing over', { w: 3, pick: always,
    first: [
      card(({ s, c, p }) => `Midnight, level three of a car park. ${p('def')}, ${free(c) ? 'a minister' : 'deputy at the interior ministry'}, has come without a driver, and keeps looking at the lift. ${He(p('def'))} has had enough of ${gov(s)}, and would like to join you. ${He(p('def'))} would also like a seat at the table when you win.`, [
        o('Welcome the newcomer on the front steps', { sup: 5, gov: -2 }, 'A handshake, and flashes. The government looks like something that is coming apart at the seam.', { news: ({ me }) => `${me}: a senior figure of the government goes over to the opposition.`, later: 'you welcomed a defector on the front steps' }),
        o('“Stay there, and tell me things”', { vote: 4 }, '', { bet: { p: [3, 4], say: 'nobody finds out', win: [{}, 'Every cabinet paper is on your desk before it is on theirs. You begin to finish their sentences.'], lose: [{ sup: -3 }, 'The telephone was tapped. The story is about you now.'] }, later: 'you kept a source inside the government' }),
        o('Say no', { sup: 1 }, 'You walk back down the ramp. Word gets round that you cannot be bought, or even bargained with.', { later: 'you turned a defector away' }),
      ], { left: 'The lift doors closed. Next week there was a new minister, and no explanation.', by: { salt: 'def', role: 'Would like to join you', about: true } }),
    ],
    second: [
      card(({ s, p }) => `This time it is one of yours. ${p('def')}, who has carried your bag for fourteen years and knows where everything is, was seen having lunch with ${gov(s)}. They have offered a ministry. You were at ${his(p('def'))} wedding. The announcement is to be on Friday.`, [
        o('Announce it yourself, on Thursday', { sup: 2, vote: 1 }, 'You wish your old friend well, with a smile that people talk about for days.', { later: 'your closest helper went over to the government' }),
        o('Ask what it would take to stay', { vote: -1 }, '', { bet: { p: [1, 2], say: 'they stay', win: [{ sup: 4 }, 'Nothing, it turns out. Nobody had asked in years how things were.'], lose: [{ sup: -4 }, 'A ministry. You do not have one.'] }, later: 'you asked your closest helper to stay' }),
        o('Tell the press about the expenses', { sup: -3, gov: -2 }, 'It is true, and it is ugly, and you had signed some of them.', { later: 'you ruined a friend who was leaving you' }),
      ], { title: 'Lunch with the other side', left: 'On Friday you learned it from the radio.', by: { salt: 'def', role: 'Your closest helper', about: true } }),
    ] }),
  sit('o_donor', '💰', 'A generous friend', { w: 3, opener: true, pick: always,
    first: [
      card(({ c, d, p }) => `${p('donor')} made a fortune in ${['ports', 'telephones', 'concrete', 'copper', 'banking'][(d.k ?? 0) % 5]}, and thinks that you have been treated badly. ${He(p('donor'))} offers to pay for the whole ${free(c) ? 'campaign' : 'movement'}: offices, buses, posters, lawyers. In return, nothing. “We will talk another time,” ${he(p('donor'))} says.`, [
        o('Take it', { vote: 5 }, 'Overnight you look like a government that happens to be somewhere else for the moment.', { note: 'a favour may be called in', next: [1, 40], later: 'you took a rich friend’s money' }),
        o('Take a part, and publish every coin', { vote: 2, sup: 2 }, 'A smaller cheque, and a list on the internet. A pensioner who gave four is above the billionaire, because it is alphabetical.', { later: 'you took a little of a rich friend’s money and said so' }),
        o('No, thank you', { sup: 1 }, 'Borrowed halls, home-made soup, a bus with a hole in the floor. It is slow, and it is yours.', { later: 'you turned a rich friend down' }),
      ], { left: 'The money went to the government. It was nothing personal.', by: { salt: 'donor', role: 'A generous friend', about: true } }),
      card(({ last, p }) => `${last('donor')} is on the line, and it is another time. The government is about to give out a licence. ${He(p('donor'))} would like you to say that ${his(p('donor'))} offer is the best, and to say nothing at all about ${his(p('donor'))} taxes.`, [
        o('Say it, and say nothing', { vote: 2 }, '', { bet: { p: [1, 2], say: 'nobody connects it', win: [{}, 'Two kind sentences in an interview about something else. Nobody joins the dots.'], lose: [{ sup: -6 }, 'A journalist has the list of calls. Your speech on clean government is played again, next to it.'] } }),
        o('Send back what is left, out loud', { sup: 4, vote: -3 }, 'You hand over the cheque in front of cameras. From tomorrow the money works for your rival.'),
      ], { title: 'It is another time', left: 'You did not ring back. Somebody rang the press for you.' }),
    ],
    second: [
      card(({ p }) => `The party’s bank account holds enough for ten days. ${p('treas')}, your treasurer, has sold the piano. There is one thing left that is worth something: the old headquarters, where the founders are on the wall and the stairs are worn hollow. A hotel would like it.`, [
        o('Sell the house', { vote: 5, sup: -2 }, 'You campaign from a former shoe shop. There is still a mirror at the height of the feet.', { later: 'you sold the party’s old house' }),
        o('Ask a hundred thousand people for a little', {}, '', { bet: { p: [3, 5], say: 'they give', win: [{ vote: 4, sup: 4 }, 'Envelopes with coins, envelopes with stamps, one with a wedding ring. The piano comes back.'], lose: [{ vote: -3, sup: -1 }, 'Two thousand give. It is touching, and it lasts a week.'] }, later: 'you asked a hundred thousand people for a little money' }),
        o('Send the staff home, and go on alone', { vote: -2, sup: 2 }, 'You answer the telephone yourself. People ring just to see whether it is true.', { later: 'you answered the party’s telephone yourself' }),
      ], { title: 'The treasurer has sold the piano', left: 'On the twelfth day the lights went out in the middle of a speech.', by: { salt: 'treas', role: 'Your treasurer' } }),
    ] }),
  sit('o_interview', '🎤', 'Forty minutes, live', { w: 2, pick: inFreedom,
    first: [
      card(({ p, last }) => `Nobody has ever enjoyed an interview with ${p('tv')}. ${He(p('tv'))} reads everything, and waits. You have been offered forty minutes on Sunday night, live, across a very small table. The government is already saying that you have no plan. ${last('tv')} will ask.`, [
        o('Attack', {}, '', { bet: { p: [1, 2], say: 'it lands', win: [{ sup: 7 }, 'One answer, about the price of bread. A million people have sent it to somebody by midnight.'], lose: [{ sup: -4 }, 'You lost your temper at the fourth question. That is the piece they show.'] }, later: 'you went on the attack in a live interview' }),
        o('Bring the plan, and read from it', {}, '', { bet: { p: [3, 4], say: 'it convinces', win: [{ sup: 3 }, 'Dull, solid, believable. The interviewer looks almost disappointed.'], lose: [{}, 'Too many numbers. By the eleventh, somebody’s dog could be heard.'] }, later: 'you read out your whole plan in a live interview' }),
        o('Send your deputy', { sup: -1 }, 'Your deputy is quite good. That is noticed too.', { later: 'you sent your deputy to a live interview' }),
      ], { left: 'The chair stayed empty. It was asked every question.', by: { salt: 'tv', role: 'Interviewer', about: true } }),
    ],
    second: [
      card(({ p }) => `The most listened-to programme in the country is not about politics. ${p('tv')} cooks with people, for two hours, and lets them talk. Nobody has ever been asked a hard question there. Three guests have cried, and one minister was finished by an omelette.`, [
        o('Go, and cook what your mother cooked', {}, '', { bet: { p: [3, 5], say: 'it works', win: [{ sup: 6 }, 'You burn the onions and tell them about the winter without heating. People ring their mothers.'], lose: [{ sup: -3 }, 'You did not know where the salt goes. It turned out that you had not cooked since university.'] }, later: 'you cooked on the radio' }),
        o('Go, and talk about the budget', { sup: 1, vote: 1 }, 'The soup boils over during the second table of figures.', { later: 'you talked about the budget over a pot of soup' }),
        o('Say that you have no time for soup', { sup: -2 }, 'It is true, and it is the worst thing you have said all year.', { later: 'you had no time for soup' }),
      ], { title: 'The omelette', left: 'They cooked without you. Somebody else told the story about the winter.', by: { salt: 'tv', role: 'Host, and cook', about: true } }),
    ] }),
  sit('o_split', '💔', 'The movement splits', { w: 2, pick: always,
    first: [
      card(({ c, p }) => `${p('split')} and a third of your ${free(c) ? 'members of parliament' : 'people'} have been meeting without you. They want ${free(c) ? 'to vote for the government’s budget, in return for two reforms' : 'to talk to the regime about a slow opening'}. They will say so on Friday, unless you give them something before then.`, [
        o('Throw them out', { sup: -3, vote: 3 }, 'A terrible week. After it there is one voice left, and it can be heard.', { later: 'you threw a third of your own people out' }),
        o('Make their leader your deputy', { sup: 2, vote: -1 }, 'They are inside the tent now, and arguing in it. The neighbours can hear.', { later: 'you made a rebel your deputy' }),
        o('Let all the members vote', {}, '', { bet: { p: [2, 3], say: 'you win', win: [{ sup: 5 }, 'Seventy-one percent. The rebels carry your chair to the stage, not very gently.'], lose: [{ sup: -6 }, 'You win, by four votes. Everybody can count.'] }, later: 'you let the members vote on whether to follow you' }),
      ], { left: 'On Friday they said so. By Monday they had a logo.', by: { salt: 'split', role: 'Leader of the rebels', about: true } }),
    ],
    second: [
      card(({ p }) => `The other opposition party has twelve percent and an even bigger pride. ${p('ally')}, who leads it, offers you an alliance: one list, one programme. The only question is whose name goes first. ${He(p('ally'))} has brought a coin.`, [
        o('Toss the coin', {}, '', { bet: { p: [1, 2], say: 'your name goes first', win: [{ sup: 5, vote: 3 }, 'Heads. The two of you laugh in the photograph, one of you properly.'], lose: [{ sup: 2, vote: 3, }, 'Tails. You are second on your own poster, and twelve percent stronger.'] }, later: 'you tossed a coin for an alliance' }),
        o('Your name first, or nothing', { sup: 1, vote: -2 }, 'Nothing, then. The coin goes back into the pocket. You will split the same voters in forty towns.', { later: 'you turned down an alliance over whose name came first' }),
        o('Give way, for a price', { vote: 5, sup: -2 }, 'Second place, and the first pick of every ministry. Your supporters look at the poster for a long time.', { later: 'you gave up first place for an alliance' }),
      ], { title: 'The coin', left: 'The offer went to the government. The coin fell the right way up for them.', by: { salt: 'ally', role: 'Leader of the other party', about: true } }),
    ] }),
  sit('o_strike', '✊', 'On the picket line', { w: 2, pick: (s, c) => (c.eco.unemployment > c.eco.uNat || c.eco.inflation > 0.04 || nextRand(s) < 0.4 ? {} : null),
    first: [
      card(({ s, c, p }) => `On Monday the unions stop the country, because ${c.eco.inflation > 0.05 ? 'wages have stopped keeping up with prices' : 'jobs are going'} and ${gov(s)} says that it is the weather. ${p('union')} wants you at the front of the march. The employers want you to have an appointment elsewhere.`, [
        o('March at the front', { sup: 5, gov: -3 }, 'Four hours in the rain, arm in arm with a welder. It is on every wall by Tuesday.', { later: 'you marched at the front of a strike' }),
        o('Bring the two sides together', { sup: 2, vote: 2 }, 'A cheap hotel, one table, twenty hours. You get a deal that the government could not get.', { later: 'you settled a strike from the opposition' }),
        o('Have an appointment elsewhere', { vote: 1, sup: -1 }, 'The dentist, you say. The strike lasts three days, and people ask about your teeth.', { later: 'you were at the dentist during a strike' }),
      ], { left: 'They marched without you. There was a gap in the front row, and they left it there.', by: { salt: 'union', role: 'Leader of the unions' } }),
    ],
    second: [
      card(({ s, at, p }) => `The steelworks at ${at} closes at noon, and with it the town. Four thousand people are standing at the gate. ${Gov(s)} has sent a letter. ${p('worker')}, thirty-one years at the furnace, asks you one thing in front of everybody: would you open it again? You know the figures. It cannot be done.`, [
        o('Say yes', { sup: 5, vote: -3 }, 'They carry you. You look at the furnace over their heads, and it is already cold.', { later: 'you promised to open a steelworks again' }),
        o('Say no, and stay until evening', {}, '', { bet: { p: [1, 2], say: 'they respect it', win: [{ sup: 4, vote: 2 }, 'It is quiet, and then somebody brings you a chair. You are the first who has not lied to them.'], lose: [{ sup: -4 }, 'Somebody throws a helmet. It misses, and it is on the news.'] }, later: 'you told four thousand steelworkers the truth' }),
        o('Blame the government', { sup: 2, gov: -1 }, 'It is not wrong, and it is not an answer. The old worker nods, as if at the weather.', { later: 'you did not quite answer a steelworker’s question' }),
      ], { title: 'Noon at the steelworks', left: 'You read the letter in the newspaper, like the government.', by: { salt: 'worker', role: 'Thirty-one years at the furnace' } }),
    ] }),
  sit('o_warrant', '⚖', 'A warrant in your name', { w: 3, opener: true, pick: (s, c) => (!free(c) || nextRand(s) < 0.3 ? {} : null),
    first: [
      card(({ c }) => `${free(c) ? 'A prosecutor who plays tennis with the government has charged you with misusing party money' : 'The regime wants you arrested for treason against the state'}. Your lawyers call the case thin. Your friends say that the verdict has been typed already. The hearing is at ten.`, [
        o('Go, and face it', {}, '', { bet: { p: [1, 2], say: 'they do not dare', win: [{ sup: 10 }, 'Thousands are waiting for you, and the police have been told to look at their shoes.', { news: ({ s }) => `${s.legacy?.leader ?? 'The opposition leader'} comes to face the charges, and the government blinks.` }], lose: [{ sup: 4, vote: -3 }, 'Handcuffs, a side door, a cell with a view of a wall. Your face is on every placard outside.'] }, later: 'you went to face a warrant in your name' }),
        o('Fight it in the courts abroad', { sup: 2 }, 'A hearing date, a pile of paper, a lawyer with three watches.', { note: 'two months', next: [1, 8], later: 'you fought a warrant in the courts abroad' }),
        o('Lie low', { sup: -2 }, 'You cancel everything. After two weeks some of your people ask one another whether you are still in this.', { later: 'you lay low because of a warrant' }),
      ], { left: 'At ten your name was read out three times to an empty bench.' }),
      card(({ c }) => `The judges took nine minutes. ${free(c) ? 'The case is thrown out: “politically motivated”, on page one' : 'An international court calls the warrant “persecution”. The regime calls the court foreign'}. You are holding a piece of paper that says that you were right.`, [
        o('Take it on tour', { sup: 5 }, 'You read out the same paragraph in thirty towns. By the tenth they join in.'),
        o('Sue them for damages', { vote: 3, sup: 1 }, 'The cheque pays for the posters. The posters show the cheque.'),
      ], { title: 'Nine minutes', left: 'You framed it. It is a good frame.' }),
    ],
    second: [
      card(({ c, p }) => `${free(c) ? 'Two polite people in grey have been parked in front of your house for a month' : 'The passport office regrets that your passport has expired, everywhere, today'}. ${p('guard')}, your bodyguard, has found a microphone in the lamp. It is a good lamp. You have said a great deal in front of it since spring.`, [
        o('Leave it in, and lie to it', {}, '', { bet: { p: [3, 5], say: 'they believe it', win: [{ vote: 4, gov: -1 }, 'You plan a huge rally in the wrong town. Two thousand policemen spend a very quiet Saturday there.'], lose: [{ vote: -3 }, 'You are not a good actor. They send you a recording of the best bits.'] }, later: 'you lied to a microphone in your lamp' }),
        o('Hold the lamp up at a press conference', { sup: 4, gov: -1 }, 'You put it on the table, switch it on, and ask whether they can hear at the back.', { later: 'you showed the country the lamp that had listened to you' }),
        o('Move out tonight', { sup: -1, vote: 1 }, 'Seven beds in two months. In one of them you find that you can still write a good speech.', { later: 'you moved house seven times to get away from microphones' }),
      ], { title: 'The lamp', left: 'It went on listening. They knew your next speech before you did.', by: { salt: 'guard', role: 'Your bodyguard' } }),
    ] }),
  sit('o_backer', '🌐', 'A friend abroad', { w: 2, pick: (s, c) => anyOf(s, others(s, c, (x) => x.eco.gdp > c.eco.gdp * 2).sort((a, b) => b.eco.gdp - a.eco.gdp).slice(0, 5)),
    first: [
      card(({ s, n }) => `The cultural attaché of ${n} does not seem to know much about culture. Over dessert he says that his government would welcome a change in your country, and could help: money, airtime, a word in the right ear about ${gov(s)}. He pays for dinner, in cash.`, [
        o('Accept', { vote: 6 }, '', { bet: { p: [3, 5], say: 'it stays secret', win: [{}, 'Doors open that you did not know were doors.'], lose: [{ sup: -7 }, 'The attaché kept the receipt for dinner. “A puppet,” says the government, and for once people listen.'] }, later: 'you took help from a foreign power' }),
        o('One meeting, with the curtains open', { sup: 2 }, 'A photograph with a foreign minister. You look like a statesman, and not like a client.', { later: 'you met a foreign power with the curtains open' }),
        o('Say that this is your own fight', { sup: 3, vote: -1 }, 'You say it in public the next day. The attaché discovers an interest in opera, elsewhere.', { later: 'you told a foreign power to stay out of it' }),
      ], { left: 'The attaché had dessert with your rival.' }),
    ],
    second: [
      card(({ s, n }) => `The university of ${n} offers you a house with a garden, a title and four students a week. It is a real offer, and a kind one. ${Gov(s)} has already wished you every happiness there. Your bag has not been unpacked for two years.`, [
        o('Go for one term', { sup: -4, vote: 5 }, 'You sleep, read and write the first programme that you are proud of. At home they have begun to forget your voice.', { later: 'you went away for a term, to think' }),
        o('Give one lecture, and fly back', { sup: 3 }, 'It is called “Why I am not staying”. They have to open a second hall.', { later: 'you gave one lecture abroad and came home' }),
        o('Send back the key', { sup: 1, vote: 1 }, 'You keep the photograph of the garden in a drawer.', { later: 'you turned down a house with a garden' }),
      ], { title: 'A house with a garden', left: 'The house went to a poet. He says that the garden is lovely.' }),
    ] }),
  sit('o_byelection', '🗳', 'The by-election', { w: 2, pick: inFreedom,
    first: [
      card(({ at, p }) => `The member for ${at} has resigned over a matter with a boat. It has been the government’s seat for forty years. ${p('cand')}, your candidate, is a vet, and knows every dog in the place. Win it, and people will say that the tide has turned. Lose badly, and they will say that you have.`, [
        o('Throw everything at it', {}, '', { bet: { p: [2, 5], say: 'you win', win: [{ sup: 9, gov: -2 }, 'By seven hundred votes. The speech goes on until two in the morning, and several dogs are present.', { news: ({ me }) => `The opposition takes a seat in ${me} that the government had held for forty years.` }], lose: [{ sup: -4 }, 'You come a respectable second. Nobody has ever printed that.'] }, later: 'you threw everything at a by-election' }),
        o('Help an independent, quietly', { sup: 2 }, 'You are not on the ballot. Your friend wins, and forgets to thank you, as agreed.', { later: 'you helped an independent win a by-election' }),
        o('Save the money', { vote: 2 }, 'The vet comes fourth. The war chest is fuller, and so is the vet’s waiting room.', { later: 'you saved your money in a by-election' }),
      ], { left: 'You had no candidate. The matter with the boat was forgotten.', by: { salt: 'cand', role: 'Your candidate, a vet' } }),
    ],
    second: [
      card(({ at, p }) => `There are local elections on Sunday, and ${at} could be yours for the first time. ${p('cand')} is ahead there. Last night a video came out: ${he(p('cand'))} is twenty, drunk, and singing about your party’s founder. It is not a respectful song. It has a good tune.`, [
        o('Stand by your candidate, and hum it', {}, '', { bet: { p: [3, 5], say: 'people laugh', win: [{ sup: 6, vote: 1 }, 'By Saturday whole squares are singing it. You win the town by a verse.'], lose: [{ sup: -4 }, 'The founder’s daughter is ninety and gives an interview. She does not hum.'] }, later: 'you hummed a rude song about your party’s founder' }),
        o('Drop the candidate', { sup: -2, vote: 1 }, 'You have a cleaner list, and no tune. The town stays with the government.', { later: 'you dropped a candidate because of a song' }),
        o('Say that everyone was twenty once', { sup: 2 }, 'You are asked what you did at twenty. You say that nobody filmed it.', { later: 'you said that everyone was twenty once' }),
      ], { title: 'The song about the founder', left: 'The song won. The candidate did not.', by: { salt: 'cand', role: 'Your candidate', about: true } }),
    ] }),
  sit('o_failing', '📉', 'The government stumbles', { w: 3, pick: (s, c) => (approval(s, c) < 48 || c.eco.growth < 0.01 || c.eco.stability < 55 ? {} : null),
    first: [
      card(({ s, c }) => `${Gov(s)} is in trouble. ${c.eco.growth < 0 ? 'The economy is shrinking' : c.eco.stability < 50 ? 'There are fires in the streets at night' : 'Its own voters cross the road when they see it'}, and only ${approval(s, c).toFixed(0)} people in a hundred still approve. The microphones have moved from its door to yours.`, [
        o('Go for the throat', { sup: 5, gov: -2 }, 'A new attack every day at noon. People set their watches by it.', { later: 'you attacked a government that was already stumbling' }),
        o('Offer to govern together', { sup: 3, vote: 2 }, 'They refuse, of course. But you offered, with a straight face, and the country saw both.', { later: 'you offered to govern together with your rivals' }),
        o('Say nothing, and let them dig', { vote: 3 }, 'They dig. It is remarkable how deep one can get without help.', { later: 'you let a stumbling government dig' }),
      ], { left: 'The microphones went back to the other door.' }),
    ],
    second: [
      card(({ s, p }) => `${Gov(s)} fainted at the opening of a bridge. It was in the newspapers as “the heat”. ${p('nurse')}, a nurse who votes for you, says that it was not the heat. Nobody else knows. It is your word against a very pale face.`, [
        o('Wish a quick recovery, and mean it', { sup: 4 }, 'You cancel your speech and send a book. The country has not seen that in years, and does not quite know where to look.', { later: 'you sent a sick rival a book' }),
        o('Ask in parliament who is governing', { sup: 1, gov: -3 }, 'It is a fair question. There is a hiss when you sit down, and some of it comes from behind you.', { later: 'you asked in public how ill your rival was' }),
        o('Say nothing about the nurse', { vote: 2 }, 'The bridge is opened again a week later, by someone else. You were there, and you clapped.', { later: 'you kept quiet about a rival’s illness' }),
      ], { title: 'It was not the heat', left: 'Someone else asked the question, and got the applause.', by: { salt: 'nurse', role: 'Nurse' } }),
    ] }),
  sit('o_shot', '🩸', 'Shots at your car', { w: 1, urgent: true, pick: always,
    first: [
      card(({ c, p }) => `Two shots, outside ${free(c) ? 'the hall where you were to speak' : 'the house where you live abroad'}. One is in the headrest. The other is in the arm of ${p('driver')}, your driver, who got you out anyway, and is asking about the car. Your aides want you in a cellar. Your supporters want you on a stage.`, [
        o('Speak tonight, with the driver beside you', { sup: 8 }, 'You speak for ten minutes. There is a bandage in the picture, and no sound at all until the end.', { news: ({ s }) => `${s.legacy?.leader ?? 'The opposition leader'} survives an attack, and speaks to a full square the same night.`, later: 'somebody shot at you and you spoke the same night' }),
        o('Demand an inquiry, from a safe place', { sup: 3, vote: 2 }, 'A plain wall, a plain sentence. You look like someone who is angry and can wait.', { later: 'somebody shot at you and you asked for an inquiry' }),
        o('Disappear for a while', { sup: -3 }, 'Three weeks of silence. Rumour is very good at filling silence.', { later: 'somebody shot at you and you went into hiding' }),
      ], { left: 'You were in the cellar. Somebody else spoke.', by: { salt: 'driver', role: 'Your driver' } }),
    ],
    second: [
      card(({ p }) => `The letters have been coming for a month. They know what you had for breakfast. The police say that it is probably nobody. ${p('guard')}, your bodyguard, has read all of them, twice, and thinks that it is somebody who has been in your kitchen. Tomorrow you speak in front of forty thousand people.`, [
        o('Speak, without a vest', {}, '', { bet: { p: [4, 5], say: 'nothing happens', win: [{ sup: 5, vote: 1 }, 'Forty thousand people, one wind, no shot. Your bodyguard does not blink for an hour and a half.'], lose: [{ sup: 6, vote: -4 }, 'It was the caterer. The knife goes through your notes, and then through your sleeve. You finish the speech from memory, much later.'] }, later: 'you were getting letters about your breakfast and spoke anyway' }),
        o('Speak behind glass', { sup: 1, vote: 1 }, 'The glass has a reflection. People see themselves, and behind that, you.', { later: 'you spoke from behind glass' }),
        o('Read one of the letters out', { sup: 3 }, '“Dear reader of my breakfast,” you begin. On Monday a caterer hands himself in.', { later: 'you read out a letter from someone who wanted you dead' }),
      ], { title: 'What you had for breakfast', left: 'You did not go. The next letter was very friendly.', by: { salt: 'guard', role: 'Your bodyguard' }, calm: true }),
    ] }),
  sit('o_youth', '📱', 'The students', { w: 2, pick: always,
    first: [
      card(({ cap, p }) => `The students have taken the main square of ${cap}. ${p('student')} is twenty-three, has slept there for six nights, and is better on camera than you will ever be. They would like you to march with them on Saturday. Under their banner, they say. Not at the front.`, [
        o('March, somewhere in the middle', {}, '', { bet: { p: [3, 4], say: 'it stays peaceful', win: [{ sup: 6 }, 'A hundred thousand people, and you are one of them. They chant your name, once, quite late.'], lose: [{ sup: -4, gov: -2 }, 'Gas, shields, running. There is a picture of you running, and it is a good picture.'] }, later: 'you marched in the middle of the students' }),
        o('Give their leader a place on your list', { vote: 4 }, ({ last }) => `${last('student')} asks for number three, and gets it. The square cheers, and part of it goes home.`, { later: 'you put a student leader on your list' }),
        o('Keep your distance', { sup: -1, vote: 1 }, 'After a month the square is empty. They remember who did not come.', { later: 'you kept your distance from the students' }),
      ], { left: 'They marched on Saturday. Somebody had made a cardboard figure of you.', by: { salt: 'student', role: 'Leader of the students', about: true } }),
    ],
    second: [
      card(({ p }) => `The youth wing of your own party has written a programme. It is forty pages long, and you are on page two, under “What must change”. ${p('student')}, who wrote it, is twenty-six, and asks to present it at your congress. After your speech, or instead of it.`, [
        o('Give them the stage, before you', { sup: 4, vote: 1 }, 'It is the best speech of the day. You begin yours with: “Well.”', { later: 'you let the young speak before you at the congress' }),
        o('Steal the best ten pages', { vote: 4, sup: -1 }, 'The country likes your new ideas very much. The youth wing sits with folded arms and counts them.', { later: 'you took ten pages from the young' }),
        o('Lose the forty pages', { sup: -3, vote: 1 }, 'Someone has a copy. Everyone under thirty has a copy.', { later: 'you lost the programme that the young had written' }),
      ], { title: 'You are on page two', left: 'They presented it in the car park, to more people than were in the hall.', by: { salt: 'student', role: 'Head of your youth wing', about: true } }),
    ] }),
  sit('o_book', '📖', 'The memoir', { w: 1, pick: (s) => (s.tick - (s.legacy?.opposition?.since ?? s.tick) > 40 ? {} : null),
    first: [
      card(({ s }) => `A publisher offers a small fortune for the story of your years in power. She has marked, in pencil, the chapter that she is paying for: what you know about ${gov(s)}. You have kept a diary. It is quite a diary.`, [
        o('Tell everything', { sup: 5, gov: -2 }, 'Number one for three weeks. Two ministers sue, and that sells another hundred thousand.', { news: ({ me }) => `The memoir of the former leader is the bestseller of the year in ${me}.`, later: 'you told everything in a book' }),
        o('Write like a statesman', { vote: 3 }, 'It is fair, calm and long. Critics call it “dignified”. Your publisher calls it “dignified” too.', { later: 'you wrote a dignified book' }),
        o('Not yet', { sup: 1 }, 'You put the contract in a drawer. The best chapter has not happened yet.', { later: 'you put a book contract in a drawer' }),
      ], { left: 'The publisher found a former cook of yours. The cook remembers a lot.' }),
    ],
    second: [
      card(({ p }) => `A film about you is to be in the cinemas in spring. ${p('actor')} plays you, and has got the walk right, and the way you hold a cup. In the script you are lonely, and you do one thing that you never did. The director asks whether you would like to come to the first night.`, [
        o('Go, and sit in the front row', {}, '', { bet: { p: [3, 5], say: 'it goes well', win: [{ sup: 6 }, 'At the end they clap for the actor, and then they turn round and see who is there.'], lose: [{ sup: -3 }, 'You laughed in the wrong place. Everybody could see your face in the light of your own face.'] }, later: 'you went to see a film about yourself' }),
        o('Ask them to take the lie out', { sup: 1, vote: 1 }, 'They take it out. Now everybody wants to know what it was.', { later: 'you had a lie cut out of a film about you' }),
        o('Stop the film', { sup: -4 }, 'It is watched on telephones, in a bad copy, by twice as many people.', { later: 'you tried to stop a film about you' }),
      ], { title: 'Somebody else plays you', left: 'The seat with your name on it was empty. There is a photograph of it.', by: { salt: 'actor', role: 'Plays you', about: true } }),
    ] }),
  sit('o_poll', '📊', 'The poll', { w: 2, pick: (s) => ((s.legacy?.opposition?.support ?? 0) > 44 ? {} : null),
    first: [
      card(({ s, c }) => `The number is ${Math.round(s.legacy?.opposition?.support ?? 45)}. Your people have checked it three times. More of the country wants you than ${gov(s)}. Half of your advisers want to ${free(c) ? 'bring the government down in parliament' : 'call everyone into the streets'}, now. The other half say that you only get to try that once.`, [
        o('Now', {}, '', { bet: { p: [1, 2], say: 'it works', win: [{ sup: 6 }, 'It works. In eight weeks the country decides.', { fn: ({ s }) => { const L = s.legacy; if (L) L.nextVote = Math.min(L.nextVote, s.tick + 8); }, news: ({ c }) => (free(c) ? 'The government loses a vote of confidence: elections in eight weeks.' : 'The streets fill, and the regime agrees to a vote in eight weeks.') }], lose: [{ sup: -5 }, 'Three votes short. From across the chamber somebody waves at you.'] }, note: 'then a vote in eight weeks', later: 'you tried to bring the government down early' }),
        o('Wait, and hire organisers', { vote: 4 }, 'You do not gloat. You rent an office in every town that has a station.', { later: 'you waited when the numbers were with you' }),
      ], { left: 'The next poll said thirty-nine.' }),
    ],
    second: [
      card(({ s, p }) => `You are ahead, and so everyone has begun to be nice to you. ${p('mand')}, the most senior official in the country, would like to brief you, “in case”. ${He(p('mand'))} has brought two folders. One has the state of the treasury in it. The other has what ${gov(s)} would rather you did not know.`, [
        o('Read the first folder', { vote: 4 }, 'You now know what cannot be paid for. Your speeches get shorter, and better.', { later: 'you were shown the state of the treasury before you had won' }),
        o('Read the second folder', { sup: 3, gov: -3, vote: -2 }, 'You use it on Thursday. On Friday no official in the country will meet you alone.', { later: 'you used a folder that an official should not have shown you' }),
        o('Send both back until you have won', { sup: 2, vote: 1 }, '“Most people look,” says the official at the door.', { later: 'you sent back two folders unread' }),
      ], { title: 'Two folders', left: 'Both folders were left on the chair. They were gone in the morning.', by: { salt: 'mand', role: 'Head of the civil service' } }),
    ] }),
];

/** Every stage of every situation out of power, as decisions (letting one lapse costs you a little support). */
export const EVENTS14 = situationEvents(OPP_SITUATIONS, { sup: -1 });
