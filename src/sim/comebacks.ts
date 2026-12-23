/**
 * Choices that come back. A mark (marks.ts) waits for its moment; here is who returns, when, and what they do.
 *
 * `when` lists the moments a story fits: a serious `war`, a war you are `losing`, a `shaky` government, or a `calm`
 * year (then it waits a year or two first). `fits` checks the rest and adds data. The words open with what you did:
 * `ago` ("Three years ago") and `did` ("you closed the border"), and `p('gen')` is the same person as in the first story.
 * One mark can have a story for war and another for peace; only the first moment that comes is told.
 */
import type { Geo } from './geo';
import type { EventDef } from './eventkit';
import type { Country, GameState, War } from './types';
import { He, he, him, his } from './cards';
import { FORGET, KINDS, helpedCountry, type Mark, type MarkKind } from './marks';
import { type X, card, ctx, didOf, o, situationEvents, stagesOf, type Situation } from './sitkit';
import { upperFirst } from './log';
import { hash01, nextRand } from './rng';
import { strength } from './military';
import { areAtWar, enemiesOf, getRelation, hasAlliance, hasNap, isAtWar, warSideOf, warsOf } from './relations';
import { enterWar } from './spread';
import { isCoastalCountry, makePeace } from './war';
import { applyTreaty } from './diplomacy';
import { overthrow } from './legacy';
import { geoRefGet } from './geoRef';
import { clamp } from './util';

type When = 'war' | 'losing' | 'shaky' | 'calm';
interface Moment { s: GameState; c: Country; geo: Geo; war?: War; foe?: number; now: Set<When> }
interface Comeback { id: string; kind: MarkKind; when: When[]; fits?: (q: Moment, m: Mark) => Record<string, number> | boolean; sit: Situation }
type Cards = Parameters<typeof stagesOf>[3];

const LIST: Comeback[] = [];
function back(kind: MarkKind, id: string, icon: string, title: string, when: When[], cards: Cards, more: { fits?: Comeback['fits']; urgent?: boolean; theme: string }) {
  const stages = stagesOf(`b_${id}`, icon, title, cards, 0, { urgent: more.urgent, theme: more.theme || 'none' });
  LIST.push({ id: `b_${id}`, kind, when, fits: more.fits, sit: { id: `b_${id}`, icon, title, pick: () => null, weight: 0, stages, opens: [0] } });
}
const alive = (s: GameState, n: number | undefined) => n !== undefined && !!s.countries[n]?.alive;
/** (no ports and no ships in a country without a coast) */
const sea = (q: Moment) => isCoastalCountry(q.s, q.geo, q.c);
const free = (c: Country) => c.gov === 'D' || c.gov === 'F';
const themN = (q: Moment, m: Mark) => alive(q.s, m.d.n) && !areAtWar(q.s, q.c.id, m.d.n);
const ourWar = ({ s, c, d }: X) => warsOf(s, c.id).find((w) => warSideOf(w, d.e) >= 0 && warSideOf(w, d.e) !== warSideOf(w, c.id));
/** They lose the thread: the enemy army is less ready, or smaller. */
const hurt = (x: X, id: number, ready: number, troops = 0) => { const M = x.s.countries[id]?.mil; if (!M) return; M.readiness = clamp(M.readiness - ready, 0, 1); M.troops = Math.max(1000, M.troops * (1 - troops)); };
/** You are put out of office by soldiers (in a sandbox: you keep the title, not the power). */
function outOfOffice(x: X, why: string) {
  if (x.s.legacy && overthrow(x.s, why)) return;
  x.c.eco.stability = clamp(x.c.eco.stability - 20, 0, 100);
  if (x.c.politics) x.c.politics.pc = 0;
}

// ------------------------------------------------------------------ a war
back('friend', 'friend', '🤝', '{N} has not forgotten', ['war'], [
  card(({ d, n, ago, foe, s }) => `${ago} you ${d.did === 2 ? `sent your army to fight for ${n}, and buried people there` : `sent help to ${n}, when nobody else picked up the phone`}. ${s.countries[d.n]?.leader?.name ?? 'Their leader'} is on the line now. “We have been watching what ${foe} is doing to you. Tell me what you need. And do not be polite.”`, [
    o('“Your army.”', { warsup: 6 }, ({ n, foe }) => `By morning ${n} has declared war on ${foe}. In your capital people hang out a second flag.`, { note: '{N} enters the war on your side', fn: (x) => { const w = ourWar(x); if (w && alive(x.s, x.d.n)) enterWar(x.s, w, x.d.n, warSideOf(w, x.c.id) as 0 | 1, x.d.e, 'friend', x.d.did === 2 ? 'because you once did the same' : 'because you once helped'); } }),
    o('“Weapons, and no questions.”', { equip: 8, air: 5, rel: 3 }, ({ at }) => `Sixty trains in ten nights. On the crates it says “tractors”. ${at} has never seen so many tractors.`),
    o('“Stay out of it, friend.”', { rel: 10, rep: 3 }, 'A long silence on the line. “Then we are not even yet,” says the voice.'),
  ], { left: 'They waited two weeks for an answer, and then stopped waiting.' }),
], {
  theme: '', fits: ({ s, c, war, foe }, m) => {
    const n = m.d.n;
    if (!war || foe === undefined || !alive(s, n) || n === foe || warSideOf(war, n) >= 0 || areAtWar(s, c.id, n) || isAtWar(s, n) || hasAlliance(s, n, foe) || getRelation(s, c.id, n) < 15 || getRelation(s, n, foe) > 45) return false;
    return strength(s.countries[n]) > 0.06 * strength(s.countries[foe]);
  },
});
back('pilot', 'pilot', '✈', 'Fourteen planes on holiday', ['war'], [
  card(({ at, ago, did }) => `Fourteen fighter jets ask for permission to land at ${at}. They have no markings. The man in the first one came down in a potato field there once, and a farmer gave him soup. ${ago} ${did}. He says that they are all on holiday, and that they have brought their own bombs.`, [
    o('Let them land', { air: 15, rep: -2 }, 'They taxi in one behind the other. The farmer is at the fence, with a pot.'),
    o('Keep the planes, send the men home', { air: 8, rel: -3 }, 'Fourteen men in civilian clothes take the evening train. The first one looks back for a long time.'),
    o('Thank them, and refuse', { rep: 3, rel: 5 }, 'They circle once over the potato field and dip their wings.'),
  ], { left: 'They ran out of fuel, and of patience, and turned for home.' }),
], { theme: 'spillover' });
back('pilot', 'pilotpeace', '✈', 'The pilot is a minister now', ['calm'], [
  card(({ n, ago, did }) => `The new defence minister of ${n} has asked to see one thing in your country: a potato field. ${ago} ${did}. He has brought the farmer a bottle, and you a folder. In it is every radar station his air force has along your border.`, [
    o('Take the folder', { rel: 8, intel: 7 }, 'You close it after the first page, so as not to seem greedy. The farmer has finished half the bottle.'),
    o('Give it back, and propose a treaty', { rel: 12, rep: 2, nat: -2 }, 'He looks at the folder, and then at you. The treaty is one page long, and is signed on the bonnet of a tractor.', { note: 'neither of you attacks the other: a pact with {n}', fn: ({ s, c, d }) => { if (!hasNap(s, c.id, d.n)) applyTreaty(s, c.id, d.n, 'nap', true); } }),
  ], { left: 'He stood in the field for a while, and flew home with his folder.' }),
], { theme: 'spillover', fits: themN });
back('newcomers', 'battalion', '⛺', 'The battalion from the bridge', ['war'], [
  card(({ n, at, ago, did }) => `Four thousand people are standing in front of the recruiting office in ${at}. They have brought their own boots. They were born in ${n}. ${ago} ${did}. The woman at the head of the queue says that her son was born here, and that she would like to know where to sign.`, [
    o('Give them a battalion of their own', { troops: 3, warsup: 5, nat: -4 }, 'They choose their own badge: a bridge. In the first week they hold a crossroads that nobody else wanted.'),
    o('Put them in the hospitals and depots', { warsup: 3, ready: 3, lib: -2 }, 'The bread comes on time from now on, and so do the ambulances. Some of them had hoped for more.'),
    o('Send them back to work', { invest: 0.3, lib: -4, nat: 2 }, 'They fold up their papers. The boots go back in the box.'),
  ], { left: 'After three days in the queue they went home, and took the boots with them.' }),
], { theme: 'refugees' });
back('newcomers', 'pupil', '🎓', 'Top of the class', ['calm'], [
  card(({ n, at, ago, did }) => `The best school-leaving exam in the country was written in ${at}, by a girl who slept on the road outside it with her parents, on the night they came from ${n}. ${ago} ${did}. She wants to be a surgeon. By law she is still a guest here, and guests cannot study medicine.`, [
    o('Change the law for all of them', { lib: 6, tech: 0.6, jobs: -0.2, nat: -6 }, 'Twenty thousand people become citizens on one afternoon. She holds the paper as if it might be hot.'),
    o('Change it for her', { appr: 3, lib: -2 }, 'She gets a place, a grant and a photograph with you. In the photograph she is not smiling.'),
    o('The law is the law', { nat: 4, lib: -5, tech: -0.2 }, 'A university abroad rings her the same evening.'),
  ], { left: 'She got a letter from another country before she got one from you.' }),
], { theme: 'refugees' });
back('garrison', 'garrison', '⚓', 'Another bedsheet over the gate', ['losing'], [
  card(({ at, ago, did, foe }) => `The garrison of ${at} was ordered to fall back yesterday, and has not moved. There is a bedsheet over the gate again, with two words on it: WE STAY. ${ago} ${did}. The army of ${foe} is a day away. They are asking for shells, bread and somebody to look after their dogs.`, [
    o('Send them everything you can', { cost: 0.2, ready: 5, warsup: 8 }, 'The lorries go in at night, without lights, and come out with thirty dogs. The road into the city stays shut to the enemy.'),
    o('Order them out: you need them alive', { troops: 2, warsup: -4, mil: 3 }, 'They come out in step, and in a very bad temper. They have brought the bedsheet.'),
    o('Go in with the lorries', { pc: -6 }, '', { bet: { p: [3, 5], say: 'you come out again with a picture for the whole country', win: [{ warsup: 14, appr: 8 }, 'You eat what they eat. It is still bad. By morning every town in the country has a bedsheet with two words on it.'], lose: [{ warsup: 3, appr: -3 }, 'A shell lands on the road and you turn back, a few kilometres short. They hear about it on the radio.'] } }),
  ], { left: 'Nothing came. They stayed anyway, for eight days.', by: { salt: 'major', role: 'Commander of the garrison', general: true } }),
], { theme: 'mutiny', urgent: true });
back('nurse', 'nurse', '🩺', 'The nurse who blinked', ['war'], [
  card(({ last, p, ago, did, at }) => `${p('nurse')} has turned a school gymnasium in ${at} into a hospital. Nobody asked for it. ${ago} ${did}, and ${he(p('nurse'))} was the one who blinked the address. ${He(p('nurse'))} is operating on soldiers under a basketball hoop, with a head torch. “You came for me,” says ${last('nurse')}. “Send me blood and light bulbs.”`, [
    o('Give the nurse ten gymnasiums', { cost: 0.15, warsup: 6, appr: 3 }, 'Ten hoops, ten generators, four hundred volunteers. Of every ten who are carried in, nine walk out.', { note: 'war exhaustion −6%', fn: ({ c }) => { c.mil.exhaustion = Math.max(0, c.mil.exhaustion - 0.06); } }),
    o('Send what was asked for', { cost: 0.03, warsup: 3 }, 'Blood and light bulbs, and a crate of oranges that nobody had ordered.'),
    o('Close it: it is against the rules', { warsup: -5, mil: 2, appr: -3 }, 'An inspector puts tape across the door. The soldiers inside applaud him, slowly.'),
  ], { left: 'The generator gave out on the sixth night. They went on with candles.', by: { salt: 'nurse', role: 'Nurse' } }),
], { theme: 'hostages' });
back('nonsense', 'nonsense', '🕵', 'The bridge that is not there', ['war', 'shaky', 'calm'], [
  card(({ s, c, d, n, at, ago, did }) => (areAtWar(s, c.id, d.n)
    ? `At dawn two divisions of ${n} moved to take the great bridge at ${at}. There is no bridge at ${at}. ${ago} ${did}, and they have believed every page of it. Their maps show a minefield where there is a vineyard, and nothing at all where your guns are.`
    : `${n} has spent a third of its new defence budget on stopping your secret tank. There is no secret tank. ${ago} ${did}, and their whole plan for the border is built on it. Your intelligence chief would like to know how long you want to go on laughing.`), [
    o('Use it now, all at once', { mil: 5 }, 'You let them walk to exactly where you want them. By evening their staff has burned three years of files.', { note: 'the army of {n}: readiness −25%', fn: (x) => hurt(x, x.d.n, 0.25) }),
    o('Let them go on believing', { intel: 6 }, 'You add a second secret tank. The three officials have been given a pay rise, by the other side.', { note: 'the army of {n}: readiness −8%', fn: (x) => hurt(x, x.d.n, 0.08) }),
    o('Show it on television', { appr: 6, rel: -10 }, 'You unveil the secret tank, live. It is a cake. In their capital nobody has any.'),
  ], { left: 'In the end one of their colonels drove out to look for the bridge.' }),
], { theme: 'spies', fits: ({ s, c }, m) => alive(s, m.d.n) && (areAtWar(s, c.id, m.d.n) || getRelation(s, c.id, m.d.n) < 0) });
back('table', 'table', '🕊', 'They have a table too', ['war'], [
  card(({ a, b, foe, ago, did }) => `A letter has come, in two languages and with two signatures. ${ago} ${did}. ${a} and ${b} have not forgotten it. Now they offer you their table, together: you at one end, ${foe} at the other, and the two of them in the middle, who know what it costs to sit down.`, [
    o('Sit down', { nat: -5 }, '', { bet: { p: [2, 5], say: '{E} signs, and the war ends where the armies stand', win: [{ appr: 4, rep: 4 }, 'Three nights. On the last one somebody finds the two old generals asleep against each other in the corridor, and nobody wants to wake them. You sign quietly.', { fn: (x) => { const geo = geoRefGet(), w = ourWar(x); if (geo && w) makePeace(x.s, geo, x.c.id, x.d.e, { kind: 'status_quo' }); } }], lose: [{ warsup: -4, rep: 2 }, 'The chair at the other end stays empty for two days. On the third a waiter takes it away.'] } }),
    o('Ask them for weapons instead', { equip: 6, relA: -3, relB: -3 }, 'It is not what the letter was about. They send them all the same, and do not write again.'),
    o('Not yet', { warsup: 4, nat: 3 }, 'You thank them. They leave the letter with you, in case.'),
  ], { left: 'They kept the table laid for a month.' }),
], {
  theme: 'talks', fits: ({ s, c, war, foe }, m) => !!war && foe !== undefined && alive(s, m.d.a) && alive(s, m.d.b) && ![m.d.a, m.d.b].includes(foe) && warSideOf(war, m.d.a) < 0 && warSideOf(war, m.d.b) < 0
    && [war.attackers[0], war.defenders[0]].includes(c.id) && [war.attackers[0], war.defenders[0]].includes(foe) && s.tick - war.start > 12,
});
back('network', 'network', '📡', 'Eleven minutes of silence', ['war', 'calm'], [
  card(({ s, c, ago, did }) => `At noon on Monday every telephone in the country went dead. After eleven minutes they came back, as if nothing had happened. ${ago} ${did}. The company regrets “an error in the software”. Your engineer says that it was no error. ${isAtWar(s, c.id) ? 'Somebody is showing you where the switch is, and you are at war.' : 'Somebody was showing you where the switch is.'}`, [
    o('Tear it all out', { cost: 0.8, east: -6, west: 4, stab: 1 }, 'Four thousand masts come down in a year. For months people stand on hills to ring their mothers.'),
    o('A second network, for the army alone', { cost: 0.3, ready: 4, intel: 2 }, 'It is grey, it is ugly and it has six thousand telephones. No one can switch it off but you.'),
    o('Thank them for the quick repair', { east: 4, west: -3, intel: -6 }, 'The company sends flowers. They arrive before you have hung up.'),
  ], { left: 'It happened again on Thursday. This time it was twelve.' }),
], { theme: 'vendor' });

// ------------------------------------------------------------------ a night when the government shakes
back('star', 'star', '🎖', 'The general is back', ['shaky'], [
  card(({ last, ago, did, p }) => `${ago} ${did}. This morning General ${last('gen')} walked into the headquarters of the army, in the old uniform. Nobody stopped ${him(p('gen'))}. The guards at the gate saluted, and then looked at each other. By lunch four garrisons have asked who is giving the orders. The general has asked for you: “When it suits you.”`, [
    o('Offer the general the army', { pc: -15, mil: 14, stab: 4, rep: -2 }, ({ last }) => `General ${last('gen')} accepts, standing up. The four garrisons go to supper. You have a very strong army now, and a very strong general.`),
    o('Go there, alone', {}, '', { bet: { p: [1, 2], say: 'the soldiers stand up for you', win: [{ stab: 7, appr: 6, mil: 4 }, ({ last }) => `You walk through the canteen, and somebody gets up, and then all of them. The general looks round the room, does the sum and takes off the cap. “I only wanted to see whether you would come,” says ${last('gen')}.`], lose: [{ stab: -5, mil: -6 }, 'Nobody is rude to you. Nobody gets up either.', { next: [1, 2] }] } }),
    o('Have the general arrested tonight', { mil: -8 }, '', { bet: { p: [3, 5], say: 'the guard obeys', win: [{ stab: 4, rep: -2 }, ({ p }) => `Two cars, no lights. The general has already packed, and has made coffee for the guards. ${He(p('gen'))} was expecting you sooner.`], lose: [{ stab: -5 }, 'The guard goes in to arrest the general, and does not come out again.', { next: [1, 2] }] } }),
  ], { left: 'The garrisons got tired of asking. For now they take no orders from anybody.', by: { salt: 'gen', role: 'General, retired', about: true, general: true } }),
  card(({ cap, last }) => `At ten to five there are tanks on the bridges of ${cap}, with their engines running and their lights off. The radio plays marches. General ${last('gen')} has sent you a car, and a sheet of paper with one sentence on it. There is a space for your name.`, [
    o('Speak on the radio, now', {}, '', { bet: { p: [1, 2], say: 'the country comes out into the streets', win: [{ stab: 8, appr: 10, mil: -12 }, 'You have four minutes before they find the transmitter. It is enough. By sunrise there are grandmothers on the tanks.', { news: ({ me, cap }) => `Crowds stop the tanks in ${cap}: the army’s revolt against the government of ${me} fails.` }], lose: [{}, 'You speak well. The transmitter had been switched off at midnight.', { say: 'you lose power', fn: (x) => outOfOffice(x, `General ${x.last('gen')}, whom ${x.s.legacy?.leader ?? 'the government'} had sent away years before, takes power in ${x.cap}.`), news: ({ last, me }) => `General ${last('gen')} takes power in ${me}.` }] } }),
    o('Make a deal at the kitchen table', { pc: -30, stab: 2, mil: 10, lib: -8, rep: -4 }, ({ last }) => `You keep the chair. General ${last('gen')} gets the army, the budget and the last word. The tanks go home before the school buses.`),
  ], { title: 'Ten to five', left: 'You did not sign, and did not speak. The tanks stood there for three days, and left without explaining themselves.' }),
], { theme: 'general', urgent: true });
back('starfriend', 'starfriend', '🎖', 'Three colonels in the kitchen', ['shaky'], [
  card(({ last, ago, did }) => `At two in the morning General ${last('gen')} rings you, and whispers. “There are three colonels in my kitchen. They want me to be you. I have told them that I am making coffee.” ${ago} ${did}. “I would rather not be you. How long do you need?”`, [
    o('“Twenty minutes.”', { stab: 5, mil: -5 }, 'They are arrested with the cups in their hands. The coffee, they all say, was excellent.'),
    o('“Let them talk first.”', {}, '', { bet: { p: [2, 3], say: 'they name everybody', win: [{ stab: 9, intel: 5, mil: -6 }, 'The general makes a second pot, and a third. By dawn there are twenty-six names on the back of a recipe.'], lose: [{ stab: -4, mil: -4 }, 'One of them notices that there is no milk, and that nobody has gone to get any.'] } }),
    o('“Put them on the phone.”', { pc: -8, mil: 8, stab: 2 }, 'You ask what they want. It is housing, mostly, and a pension that can be lived on. They say good night.'),
  ], { left: 'The general ran out of coffee. The colonels went home, and have not decided yet.', by: { salt: 'gen', role: 'General', general: true } }),
], { theme: 'general', urgent: true });
back('plotter', 'plotter', '👑', 'He did not knock', ['shaky', 'calm'], [
  card(({ last, p, ago, did }) => `${last('prince')} comes in without knocking, for the first time. ${ago} ${did}, and the wall is thin. Six of ${his(p('prince'))} own guards are standing in the corridor. ${He(p('prince'))} puts a pistol on your desk, with the handle towards you. “They asked me again last night,” ${he(p('prince'))} says. “I said that I would think about it.”`, [
    o('Take the pistol, and the names', { stab: 6, mil: -5, rep: -2 }, 'Seven names. Two of them had dinner with you on Sunday.'),
    o('Push the pistol back across the desk', { mil: 6, pc: -6 }, '', { bet: { p: [4, 5], say: 'it was the right answer', win: [{ stab: 7 }, ({ last }) => `${last('prince')} looks at it for a while, and puts it in a drawer. In the morning two regiments have new commanders.`], lose: [{ stab: -8 }, ({ p }) => `${He(p('prince'))} picks it up. Nothing happens. But something has been decided, and not by you.`] } }),
    o('Call your own guard', { stab: 1, mil: -4, reg: -4 }, 'There are fourteen people with guns in the corridor now, all very polite. He is gone by evening, and so are his friends.', { forget: 'plotter' }),
  ], { left: 'The pistol lay there until the cleaners came.', by: { salt: 'prince', role: 'The office next to yours', about: true } }),
], { theme: 'court', fits: ({ c }) => c.gov === 'M' || c.gov === 'A' });
back('poet', 'poet', '🩸', 'The poet asks for the microphone', ['shaky'], [
  card(({ cap, p, last, ago, did }) => `Two hundred thousand people are standing under your window in ${cap}, and they have stopped listening to their own leaders. Then somebody helps ${p('opp')} up on to the fountain. ${ago} ${did}. ${He(p('opp'))} is still very thin. The crowd goes quiet. ${last('opp')} asks for a microphone, and looks up at your window.`, [
    o('Switch it on', {}, '', { bet: { p: [3, 4], say: 'the poet sends them home', win: [{ stab: 8, appr: 3, lib: 4 }, '“I know what is behind that door,” says the poet. “Somebody opened it. Go home tonight, and come back with a list.” They go. They come back with a list.'], lose: [{ stab: -4, appr: -3 }, 'It is a new poem. It is about you. By midnight the whole square knows the last line.'] } }),
    o('Go down, and stand beside the fountain', { pc: -6, stab: 3, lib: 6, nat: -4 }, 'You do not get the microphone. You get a place in the front row, between a baker and a student, and you listen like everybody else.'),
    o('Turn off the power in the square', { stab: 1, lib: -9, rep: -2 }, 'The poet does it without. It turns out that two hundred thousand people can be very quiet.'),
  ], { left: 'There was no answer from the window. The poet spoke without the microphone, and it carried.', by: { salt: 'opp', role: 'Poet', about: true } }),
], { theme: 'shot' });
back('poetforce', 'prize', '🩸', 'An empty chair in the north', ['shaky', 'calm'], [
  card(({ p, ago, did }) => `In a cold city in the north they have given their great prize to ${p('opp')}, for poems written on toilet paper. ${ago} ${did}. ${He(p('opp'))} is still in your prison. So there will be an empty chair on the stage, with a plate on it, and forty countries will look at it for an hour.`, [
    o('Let the poet go and sit in it', { rep: 7, lib: 6, nat: -5, mil: -2 }, 'The speech is four sentences long. You are not in it. Everybody notices.'),
    o('Call it an insult to the nation', { nat: 5, rep: -7, lib: -5 }, 'Your ambassador stays away, and so do six others. The chair is on every front page. It is quite a nice chair.'),
    o('Free the poet a week later, quietly', { rep: 2, lib: 2, stab: -1 }, 'A side door, a sister, a borrowed coat. The plate arrives by post.'),
  ], { left: 'The camera stayed on the chair for the whole hour.', by: { salt: 'opp', role: 'Poet', about: true } }),
], { theme: 'shot' });
back('preacher', 'preacher', '📿', 'The preacher offers you a Friday', ['shaky'], [
  card(({ p, last, ago, did }) => `The streets have been burning for a week. ${p('cleric')} has sent for you, and has kept you a chair. ${ago} ${did}. “Six million people will do what I ask on Friday,” says ${last('cleric')}. “I can ask them to stay at home. I would like something too: my people on the school board.”`, [
    o('Agree', { stab: 8, reg: 3, lib: -8, tech: -0.2 }, 'On Friday the streets are so quiet that people hear the pigeons. On Monday there is a new school board.'),
    o('Ask for it as a favour', {}, '', { bet: { p: [1, 2], say: 'the preacher does it for the tea', win: [{ stab: 7 }, 'A long look, over the glass. “You did come yourself, that time,” says the preacher.'], lose: [{ stab: -2, reg: -3 }, 'The preacher pours you another glass of tea. On Friday the sermon is about people who want things for nothing.'] } }),
    o('The streets are your business, not a sermon’s', { lib: 5, stab: -2, reg: -2 }, 'The preacher folds the chair up again. It burns for another week, and then the rain comes.'),
  ], { left: 'The chair was kept for you until Friday.', by: { salt: 'cleric', role: 'Preacher' } }),
], { theme: 'preacher' });
back('chairs', 'chairs', '📿', 'Thirty thousand empty chairs', ['shaky', 'calm'], [
  card(({ p, cap, ago, did }) => `They came in the night and left them: thirty thousand chairs, in rows, on the square in front of parliament. Kitchen chairs, school chairs, a throne from a theatre. Nobody sits on them. ${ago} ${did}. ${p('cleric')} is still inside, and today is the anniversary. All of ${cap} is walking round them.`, [
    o('Let the preacher out', { stab: 4, reg: 7, lib: -3, pc: -5 }, 'An old coat, a paper bag, no speech. By evening every chair has somebody on it, and there is tea.'),
    o('Take the chairs away', { stab: -4, reg: -7, nat: 3 }, 'It takes sixty lorries. In the morning there are fifty thousand.'),
    o('Go out, and sit down on one', {}, '', { bet: { p: [2, 5], say: 'people sit down with you', win: [{ stab: 5, appr: 5 }, 'You sit there for an hour, alone, in the third row. Then a woman takes the chair beside yours, and says nothing, and the row fills up.'], lose: [{ appr: -5 }, 'You sit there for an hour. Nobody comes. The photograph is taken from above.'] } }),
  ], { left: 'They stood there for a month. The birds got used to them.', by: { salt: 'cleric', role: 'Preacher', about: true } }),
], { theme: 'preacher' });
back('rival', 'rival', '📺', 'Your rival rings a second time', ['shaky', 'calm'], [
  card(({ s, c, p, last, ago, did }) => `${p('opp')} rings, and does not say hello. “${c.eco.stability < 50 ? 'My people want to storm your ministry on Saturday. If I lead them, they will' : 'My party wants to bring your budget down on Saturday, and it has the votes. If I am there, it will'}.” ${ago} ${did}. “I have never told anybody. On Saturday I could be ill,” says ${last('opp')}. “It would not even be a lie.”${s.campaign ? ' The campaign is on. It could cost the race.' : ''}`, [
    o('“Get well soon.”', { stab: 5, pc: 6 }, 'On Saturday they stand about without a leader, and it rains. You send a fruit basket, without a card.'),
    o('“Come, and let us do it together.”', { appr: 5, stab: 3, nat: -4, pc: -4 }, 'Two people who are supposed to hate each other walk out on to the steps. For a day nobody knows what to write.'),
    o('“You owe me nothing. Come and fight.”', { rep: 4, stab: -3, lib: 5 }, 'It is a hard Saturday. Afterwards your rival says on television that there are still rules in this country.'),
  ], { left: 'The line stayed open for a while. Then there was a click.', by: { salt: 'opp', role: 'Leader of the opposition' } }),
], { theme: 'debate', fits: ({ c }) => free(c) });
back('file', 'file', '📺', 'Four minutes about a child', ['shaky', 'calm'], [
  card(({ p, ago, did }) => `${p('opp')} went on television last night, with no notes, and spoke for four minutes about a child who died, and about a clinic, and about the morning it was all in the newspaper. ${ago} ${did}. ${He(p('opp'))} did not say who did it. ${He(p('opp'))} said: “You know who you are.” The presenter could not go on.`, [
    o('Say that it was you', { appr: -6, rep: 5, lib: 4, pc: -5 }, 'It is the shortest speech of your life. People cross the street to avoid you, and a few cross it to shake your hand.'),
    o('Look for a guilty clerk', { pc: -6 }, '', { bet: { p: [1, 2], say: 'the clerk keeps quiet', win: [{ appr: -1 }, 'A man in the archive takes early retirement, with a very good pension.'], lose: [{ appr: -9, rep: -5 }, 'The clerk has kept your note. It is in your handwriting, and says “today, please”.'] } }),
    o('Say nothing', { appr: -4, lib: -4 }, 'For a week every interview begins with the same question. You learn to look at the wall behind the camera.'),
  ], { left: 'People noticed who was silent.', by: { salt: 'opp', role: 'Leader of the opposition', about: true } }),
], { theme: 'debate', fits: ({ c }) => free(c) });

// ------------------------------------------------------------------ years later
back('villages', 'villages', '🌊', 'Forty coaches', ['calm', 'shaky'], [
  card(({ cap, ago, did }) => `Forty coaches have parked in front of your office in ${cap}, one for each village. The people sit inside, look straight ahead and say nothing. On the back seat of the first one is a church bell. ${ago} ${did}. You had promised to come. You have not been.`, [
    o('Build them forty villages', { cost: 0.7, reg: 12, appr: 3, infra: 1 }, 'New roofs, on high ground, with the old street names. The bell rings on a Sunday, a little out of tune.'),
    o('Get on the first coach', { pc: -6, reg: 6, appr: 2 }, 'Three hours, nobody speaks. At the edge of the water a man points: that was the school. You stay until it is dark.'),
    o('Send somebody out with coffee', { reg: -8, appr: -3 }, 'Nobody takes any. In the evening they start all forty engines at once.'),
  ], { left: 'They sat there for two days. The bell is still in front of your office.' }),
], { theme: 'flood' });
back('comic', 'comic', '🎙', 'The comedian is not joking', ['calm'], [
  card(({ p, last, ago, did }) => `It began as a sketch: ${p('comic')} would run your country, and fix it by Thursday. Last week half a million people signed. Now it is a party. ${ago} ${did}. The polls say nineteen in a hundred. ${last('comic')} still does your walk, but people have stopped laughing at it.`, [
    o('Challenge the comedian to a debate', {}, '', { bet: { p: [2, 5], say: 'jokes are not enough', win: [{ appr: 7, pc: 4 }, 'You ask what a loaf of bread costs to make, and then you wait. It is the longest silence of a very funny career.'], lose: [{ appr: -6 }, 'You have the figures. The comedian has the audience. At the end you catch yourself laughing.'] } }),
    o('Offer the ministry of culture', { lib: 5, nat: -4, rep: 1, pc: -5 }, 'The answer comes on Thursday, live. It is yes. The ministry has never had so many visitors, or so little paper.'),
    o('Do nothing, and hope that it passes', { appr: -3, lib: 2 }, 'It does not pass. It gets a treasurer.'),
  ], { left: 'By autumn the party had an office, a youth wing and its first scandal.', by: { salt: 'comic', role: 'Comedian, party leader', about: true } }),
], { theme: 'reporter', fits: ({ c }) => free(c) });
back('comicoff', 'comicoff', '📡', 'The ship with the antenna', ['calm', 'shaky'], [
  card(({ p, ago, did }) => `Every Thursday at nine the whole country turns its radios towards the same point. ${ago} ${did}. Now ${p('comic')} broadcasts from a rusty ship, just outside your law. More people listen than ever watched. Last night was a sketch about you looking for the ship. It was rather good.`, [
    o('Give the licence back', { lib: 7, rep: 4, appr: 2, nat: -4 }, 'The first show is about you giving the licence back. You are played by the glass of water.'),
    o('Jam the ship', { cost: 0.03, lib: -5, rep: -3, stab: 2 }, 'On Thursday at nine there is a whistling noise. People whistle it in the trams.'),
    o('Ring in, live', {}, '', { bet: { p: [1, 2], say: 'you are funnier than anybody expected', win: [{ appr: 7, lib: 3 }, '“Where are you ringing from?” “From behind you.” There is a second of real fear, and then the whole country laughs.'], lose: [{ appr: -4 }, 'They put you on hold. Live, for six minutes, with music.'] } }),
  ], { left: 'The next sketch was about nobody answering.', by: { salt: 'comic', role: 'Comedian', about: true } }),
], { theme: 'reporter', fits: sea });
back('reporter', 'reporter', '🎙', 'This time the reporter rings you', ['calm', 'shaky'], [
  card(({ p, last, ago, did }) => `${p('reporter')} rings you first. Somebody has sent ${him(p('reporter'))} papers about your secret account abroad: twelve pages, stamps, your signature. ${ago} ${did}. So ${he(p('reporter'))} took the trouble to check, and the bank does not exist. “It is a good forgery,” says ${last('reporter')}. “Three other papers print it tomorrow. What would you like me to do?”`, [
    o('“Print what you found. All of it.”', { appr: 6, rep: 2, lib: 2 }, 'Four newspapers come out in the morning. Three of them apologise by noon.'),
    o('“Wait two days. I want to know who.”', { appr: -2 }, '', { bet: { p: [3, 5], say: 'you find the forger', win: [{ intel: 5, appr: 8, stab: 2 }, 'He has your signature on thirty sheets of practice paper, and a contract with somebody in your own party.'], lose: [{ appr: -4 }, 'The forger is gone. For two days people believed it, and some of them still do.'] } }),
    o('“Come and work for me.”', { pc: 4, lib: -4, rep: -2 }, ({ p }) => `A pause. “You had almost made me like you,” ${he(p('reporter'))} says. The truth is printed on Sunday, on page seven.`),
  ], { left: 'The reporter printed the truth anyway, two days after the lie.', by: { salt: 'reporter', role: 'Reporter' } }),
], { theme: 'reporter' });
back('pension', 'pension', '🏦', 'The slowest march in history', ['calm', 'shaky'], [
  card(({ cap, ago, did }) => `They have been walking for three weeks, and are now at the edge of ${cap}: two hundred thousand pensioners, with sticks, flasks and folding chairs. ${ago} ${did}. They do about six kilometres a day. In every town the young carry their bags. They will reach your office on Thursday, or, if it rains, on Friday.`, [
    o('Give them back what you took', { cost: 0.8, lab: 9, appr: 5, stab: 2 }, 'You tell them on the road, through a megaphone. They have to have it repeated. Then they turn round, which takes the rest of the day.'),
    o('Pay for the winter, and no more', { cost: 0.25, lab: 3, appr: -1 }, 'A cheque for heating, one per household. They accept it, and keep the folding chairs.'),
    o('Close the bridge', { lab: -9, appr: -6, stab: -2 }, 'They sit down on their chairs in front of the police. One of the policemen finds his grandmother.'),
  ], { left: 'They came on Friday. Nobody opened the door, so they rang the bell, one after the other.' }),
], { theme: 'bankrun' });
back('bank', 'bank', '🏦', 'The bank pays you back', ['calm'], [
  card(({ ago, did, m }) => `Nobody in the ministry can remember this happening before. ${ago} ${did}. Today a man in a good coat brought it back: ${m(1.4)}, with interest, and a pineapple. Your finance minister has counted it twice. Everybody who was against it at the time has an idea what to do with it.`, [
    o('Pay off debt', { debt: -1.4, bus: 3 }, 'A number on a screen gets a little smaller. Your finance minister looks at it the way other people look at the sea.'),
    o('Put it into schools and trains', { infra: 3, tech: 0.5, appr: 2 }, 'It is called the Pineapple Fund, first by the newspapers and then by everybody.'),
    o('Give everybody a share of it', { appr: 6, lab: 3, infl: 0.3, bus: -2 }, 'It comes to one very good dinner for each family. The restaurants are full for a week.'),
  ], { left: 'Nobody signed for it. The man took the money home again, and the pineapple.' }),
], { theme: 'bankrun' });
back('startup', 'startup', '🦄', 'What your share is worth now', ['calm'], [
  card(({ last, p, ago, did, m }) => `${ago} ${did}. ${p('founder')} has just sold shares in it on four stock exchanges in one morning, and yours are worth ${m(1.6)}. The founder has come on a bicycle to tell you, and would like you not to sell. “You were the only one who did not ask what it was for,” says ${last('founder')}.`, [
    o('Sell: a state is not a shop', { cash: 1.6, tech: -0.4, bus: 2 }, 'It takes eight seconds. The founder cycles home rather slowly.'),
    o('Keep it, and leave it alone', { tech: 1, invest: 0.4 }, 'In the spring they open a second building, and name the bicycle shed after you.'),
    o('Give one share to every newborn child', { appr: 6, lib: 3, bus: -2, cash: -0.1 }, 'The first certificate goes to a girl who is half an hour old. She tries to eat it.'),
  ], { left: 'By the time you had an opinion, the price was half.', by: { salt: 'founder', role: 'Founder' } }),
], { theme: 'unicorn' });
back('startupgone', 'startupgone', '🦄', 'The founder is homesick', ['calm'], [
  card(({ last, p, ago, did, at }) => `${p('founder')} is one of the richest people in the world now, and is standing in front of the old garage in ${at}. ${ago} ${did}. “They have everything over there,” says ${last('founder')}. “But nobody ever rings the bell without an appointment.” There is a plan for a factory here. It needs land, power and a word from you.`, [
    o('Give the founder all three', { invest: 0.8, tech: 0.7, jobs: -0.2, energy: -1, lib: -3, reg: -2 }, 'The garage becomes the porter’s lodge. The bell still works.'),
    o('Yes, and with the taxes everybody pays', {}, '', { bet: { p: [3, 5], say: 'the founder shrugs, and signs', win: [{ invest: 0.6, tech: 0.5, lab: 4, tax: 0.3 }, '“I would have been disappointed otherwise,” says the founder.'], lose: [{ bus: -5 }, 'The founder takes a photograph of the plaque, and flies back.'] } }),
    o('You left. Others stayed', { nat: 4, bus: -4, lab: 2 }, 'It is a good sentence, and people quote it. The factory opens the year after, in the country next door.'),
  ], { left: 'The founder waited in the garage until it got dark.', by: { salt: 'founder', role: 'Founder' } }),
], { theme: 'unicorn' });
back('records', 'records', '🧬', 'Forty dollars each', ['calm', 'shaky'], [
  card(({ ago, did }) => `You can buy anybody in the country, for forty dollars. ${ago} ${did}. Somebody has made a copy. It is all there: every birth, every pill, every bad night. A newspaper has bought your own file, and is asking politely whether the business with the knee is better.`, [
    o('Tell people, and pay for what they lost', { cost: 0.4, rep: 3, appr: -2, lib: 4 }, 'Millions of letters. Some people learn from them that they had been ill.'),
    o('Take the machine away from the company', { invest: -0.6, lib: 6, bus: -7, tech: -0.3 }, 'It goes on finding cancers, in a public hospital, a little more slowly.'),
    o('Buy up the copy, quietly', { cost: 0.1 }, '', { bet: { p: [2, 5], say: 'there was only one', win: [{ pc: 3 }, 'A man in a car park hands over a drive the size of a biscuit. You have it put in a furnace, and watch.'], lose: [{ appr: -8, rep: -3, lib: -5 }, 'There were six. The other five cost sixty dollars now, because of the publicity.'] } }),
  ], { left: 'By Sunday the price had fallen to ten.' }),
], { theme: 'unicorn' });
back('land', 'land', '🌾', 'The ships are loading', ['calm', 'shaky'], [
  card(({ n, at, ago, did }) => `It has not rained, and bread costs twice what it did in spring. In the harbour the ships of ${n} are loading wheat as usual, day and night, from the land outside ${at}. ${ago} ${did}. The people who used to farm it are standing at the harbour fence. They know every sack.`, [
    o('Stop the ships', { food: 3, rel: -18, appr: 7, rep: -4, bus: -4 }, ({ n }) => `The sacks come back down the ramp, and the crowd passes them from hand to hand. ${n} calls it theft, in four languages.`),
    o('Buy the cargo at today’s price', { cost: 0.35, stab: 3, rel: 3 }, 'You pay a foreign company for wheat from your own soil. The clerk who signs for it asks whether this is a joke.'),
    o('A contract is a contract', { rel: 6, stab: -4, reg: -8 }, 'The ships sail. A sack has split on the quay, and an old man is picking it up grain by grain.'),
  ], { left: 'The ships sailed with the evening tide.' }),
], { theme: 'patron', fits: (q, m) => themN(q, m) && sea(q) });
back('strings', 'strings', '💰', 'Two cups of coffee', ['calm'], [
  card(({ n, ago, did }) => `The envoy from ${n} is back, and drinks two cups of your coffee before he comes to it. ${ago} ${did}. “No strings,” he says, “I remember saying it. Twice.” He has brought a map, and his finger is resting on one of your ports. It would only be for repairs.`, [
    o('Lend them the port', { rel: 14, cash: 0.6, nat: -8, region: -4 }, 'The first ship that comes to be repaired is grey, and has nothing wrong with it.'),
    o('Pay the money back, today', { cash: -0.9, nat: 6, rep: 3, rel: -4 }, 'He counts it, because he has to. “You were cheaper than we thought,” he says, “or dearer.”'),
    o('Ask what repairs', { pc: -5 }, '', { bet: { p: [1, 2], say: 'he folds up the map', win: [{ rel: 2, rep: 2 }, 'You ask a dozen questions about propellers. After the tenth he looks at his watch.'], lose: [{ rel: -8, nat: 2 }, 'He answers all of them. Then he mentions how much of your trade goes through his country.'] } }),
  ], { left: 'He finished the second cup, and left the map on the table.' }),
], { theme: 'patron', fits: (q, m) => themN(q, m) && sea(q) });
back('kidnap', 'kidnap', '🎒', 'They know your number', ['calm', 'shaky'], [
  card(({ n, ago, did }) => `Seventeen engineers from your country have been taken off a bus in ${n}. The video is better this time: two cameras, and light. ${ago} ${did}. The man in the mask has not forgotten either. He asks for four times as much, and greets the official who carried the bag last time, by name.`, [
    o('Pay again', { cost: 0.3, rep: -5, appr: 1 }, 'The plane lands before dawn. There are thirty-one companies of kidnappers in the world, and they all read the news.'),
    o('Follow the money to them', { pc: -4 }, '', { bet: { p: [1, 2], say: 'the trail leads to the house', win: [{ appr: 8, mil: 6, intel: 4 }, 'There is a tracker in the third bundle. Thirty commandos follow it home. Seventeen engineers walk out, blinking.'], lose: [{ appr: -7, rep: -2 }, 'They find the tracker, and send it back to you in a box, with something else.'] } }),
    o('Say aloud what you did last time, and refuse', { rep: 4, appr: -5, stab: -1 }, 'It is a terrible evening. Then other families ring in: they had wondered. Twelve come home in the end.'),
  ], { left: 'The second video was shorter.' }),
], { theme: 'hostages', urgent: true, fits: (q, m) => alive(q.s, m.d.n) });
back('gang', 'gang', '💾', 'A discount for regular customers', ['calm', 'shaky'], [
  card(({ ago, did }) => `This time it is the power stations. The screens are red, the message is polite, and there is a line at the bottom: “As a valued customer you receive ten per cent off.” ${ago} ${did}. They had kept a key. You have until midnight, and it is minus twelve outside.`, [
    o('Take the discount', { cash: -0.15, rep: -3, appr: -2 }, 'The lights stay on. A second message asks whether you would like to become a member.'),
    o('Pull every plug, and start again', { cost: 0.3, stab: -3, tech: 0.5, energy: -1 }, 'Four cold nights. People cook for each other in stairwells. On the fifth it comes back, on machines that nobody else has a key to.'),
    o('Answer that you have something of theirs', { intel: -2 }, '', { bet: { p: [2, 5], say: 'they believe you', win: [{ appr: 6, intel: 6 }, 'You send them a photograph of a cat. It is the right cat. The screens turn blue in four minutes.'], lose: [{ stab: -4, damage: 0.3 }, 'It is the wrong cat.'] } }),
  ], { left: 'At midnight it got dark, district by district.' }),
], { theme: 'ransom', urgent: true });
back('hill', 'hill', '⏳', 'The next hill', ['calm', 'shaky'], [
  card(({ n, edge, ago, did }) => `The courier from ${n} sits down this time, without being asked. ${ago} ${did}. “That went so well,” he says. Now there is another hill above ${edge}, and a list of villages, and forty-eight hours. Your chief of staff puts the old note beside the new one. It is the same note. They have only changed the names.`, [
    o('Not one metre more', { nat: 8, ready: 8, rel: -14, mil: 5 }, '', { bet: { p: [3, 5], say: 'they were only trying', win: [{ stab: 3, appr: 5 }, 'The courier looks at you, and then for his hat. Nobody comes over the hill.'], lose: [{ invest: -0.5, stab: -3 }, 'Their guns fire for one night, over the villages, not at them. The factories along the border close, and stay closed.'] } }),
    o('Give them the hill, not the villages', { rel: 6, nat: -10, mil: -7, rep: -4, stab: -2 }, 'The posts come down again. In the villages people begin to learn the other language, just in case.', { back: 'hill' }),
    o('Publish both notes', { rep: 5, rel: -10, friends: 3 }, 'Sixty newspapers print them side by side. It is hard to threaten people when everybody can see that you copy.'),
  ], { left: 'After forty-eight hours they took the hill. It had been empty since the last time.', by: { salt: 'courier', role: 'Courier', about: true } }),
], { theme: 'ultimatum', urgent: true, fits: ({ s, c }, m) => alive(s, m.d.n) && !areAtWar(s, c.id, m.d.n) && getRelation(s, c.id, m.d.n) < 35 });
back('eleven', 'eleven', '⏳', 'The twelfth name', ['calm', 'shaky'], [
  card(({ p, n, ago, did }) => `${p('daughter')} was under the bed when they came. ${ago} ${did}. ${He(p('daughter'))} is nineteen now, and has walked to the court of the World Assembly with a list: eleven names and one signature, which is yours. None of the eleven has been seen in ${n} since. The judges would like to hear from you.`, [
    o('Go there, and answer', { rep: 6, appr: -4, lib: 5, nat: -3 }, 'You read out the eleven names yourself. It is the only part of the hearing that anybody remembers.'),
    o('Demand to know where they are', { rel: -15, rep: 3, lib: 2 }, '', { bet: { p: [2, 5], say: 'some of them are alive', win: [{ appr: 6 }, 'Four men and a woman, at a border, in clothes that do not fit. Nobody explains the other six.'], lose: [{ appr: -2 }, 'The answer is a list of eleven illnesses.'] } }),
    o('Say that the court has no power here', { rep: -8, nat: 4, lib: -6 }, 'It has not. But there are forty countries now in which you cannot change planes.'),
  ], { left: 'The court read the names to an empty chair.', by: { salt: 'daughter', role: 'Child of one of the eleven', about: true } }),
], { theme: 'ultimatum', fits: (q, m) => alive(q.s, m.d.n) });
back('train', 'train', '⛺', 'The minister from the bridge', ['calm'], [
  card(({ n, edge, ago, did }) => `${n} has a new foreign minister, and wants to meet you on the border outside ${edge}, standing up. ${ago} ${did}. The minister was there that night, with a small brother and a suitcase. “I know this place,” the minister says. “It is colder without a coat. Shall we begin?”`, [
    o('Begin with an apology', { rel: 16, rep: 4, nat: -7 }, 'The minister says nothing for a while. Then somebody is sent to the car, for the brother.'),
    o('Begin with trade', { rel: -3 }, '', { bet: { p: [1, 2], say: 'the minister lets it pass', win: [{ invest: 0.4, rel: 8 }, 'It is a good treaty. At the end the minister asks you to sign it on the barrier.'], lose: [{ rel: -10, invest: -0.2 }, 'The minister listens to all of it, politely, and closes the border at noon.'] } }),
    o('Do not go', { rel: -14, nat: 4 }, 'The minister waits for exactly as long as it took that night. It is reported to the minute.'),
  ], { left: 'The minister stood there for an hour, and then had the barrier photographed.' }),
], { theme: 'refugees', fits: themN });
back('miners', 'miners', '⛏', 'Thirty-three helmets', ['calm', 'shaky'], [
  card(({ at, ago, did }) => `Thirty-three men in helmets are sitting in your waiting room, with biscuits. ${ago} ${did}. On their day off they have been down in the next mine, the big one at ${at}, and have brought you a piece of the roof. It is the same crack. The company says that it is an old one.`, [
    o('Close the mine tonight', { energy: -3, bus: -5, lab: 7 }, 'Two hundred men come up grumbling, at ten. At four in the morning the ground shakes, and the coffee in eighty kitchens with it.', { note: 'nobody can be buried in it' }),
    o('Make the company prop up the roof', { bus: -3, lab: 2 }, '', { bet: { p: [3, 4], say: 'it holds until they have finished', win: [{ stab: 1, appr: 3 }, 'Six thousand new beams. The thirty-three go down first, and knock on every one.'], lose: [{ appr: -7, stab: -3, lab: -6 }, 'It comes down on the sixth day. The thirty-three are at the shaft before the ambulances.'] } }),
    o('Believe the company', { bus: 3 }, '', { bet: { p: [2, 5], say: 'it is an old crack', win: [{}, 'It was an old crack. The thirty-three send you a card at New Year. It does not say anything.'], lose: [{ appr: -10, stab: -4, lab: -10 }, 'It was not an old crack.'] } }),
  ], { left: 'They finished the biscuits and went back, to warn people themselves.' }),
], { theme: 'miners', urgent: true });
back('defector', 'defector', '🧳', 'Card number 411', ['calm', 'shaky'], [
  card(({ n, ago, did }) => `The man with the suitcase lives by a lake now, under another name, and grows roses. ${ago} ${did}. Last night he rang. Two of his old cards had stuck together, and the second is number 411: somebody who eats at your table every Thursday has been paid by ${n} for thirteen years.`, [
    o('An arrest, during Thursday’s dinner', { stab: -2, intel: 5, appr: 2, rel: -6 }, 'Between the soup and the fish. The others look at their plates, and then, one after another, at each other.'),
    o('Leave the chair where it is', { intel: 9, pc: -5 }, 'On Thursdays you now say interesting things about the navy. You have hardly any navy.'),
    o('Tell nobody, and stop the dinners', { stab: 1, pc: -8 }, 'You say that it is your stomach. Somebody sends you a recipe for soup, and you wonder.'),
  ], { left: 'On Thursday somebody asked you, very kindly, whether anything was wrong.' }),
], { theme: 'defector', fits: (q, m) => alive(q.s, m.d.n) });
back('players', 'players', '⚽', 'The third goal', ['calm'], [
  card(({ n, ago, did }) => `It was two all, with four minutes to go, against ${n}. Then a tall defender with an accent ran the length of the field, scored, and did not celebrate. ${ago} ${did}. He is captain of your team now. Half the stadium sang, and the other half threw its shoes. Their government calls the goal “stolen”.`, [
    o('Give all five a medal', { appr: 5, lib: 3, rel: -9 }, 'They come in socks. It takes you a moment, and then the whole hall is laughing, and two of them are not.'),
    o('Offer a second match, there', { rel: 7, rep: 2 }, '', { bet: { p: [1, 2], say: 'the crowd lets them play', win: [{ appr: 4, rel: 5 }, 'He gets off the bus last. An old woman pushes through the police with a photograph. It is his mother.'], lose: [{ appr: -3, rel: -6 }, 'The bus is turned round at the airport. The windows need replacing.'] } }),
    o('It was only a goal', { pc: 2 }, 'You say it with a straight face, in the middle of a street full of people hugging policemen.'),
  ], { left: 'They sang about it for a month without you.' }),
], { theme: 'defector', fits: themN });
back('wig', 'wig', '🧬', 'The wig', ['calm', 'shaky'], [
  card(({ ago, did }) => `There is a photograph. It shows a corridor in a clinic, at night, and somebody in a dressing gown who looks very like you, without any hair. ${ago} ${did}. The man who took it was a cleaner there, and his roof leaks. He does not call it blackmail. He has written “loan”.`, [
    o('Show the photograph yourself', { appr: 3, rep: 2, pc: -6 }, 'You hold it up on the evening news and say what you were afraid of. The clinic’s switchboard is jammed for a week with people who want a test.'),
    o('Mend his roof', { cash: -0.01 }, '', { bet: { p: [3, 5], say: 'it really was only the roof', win: [{ pc: 2 }, 'The photograph comes by post, with a picture of the roof.'], lose: [{ appr: -7, rep: -3 }, 'After the roof there is a car, and after the car there is a newspaper that pays better than you.'] } }),
    o('Say that it is a forgery', { rep: -2, appr: -2 }, 'Half the country believes you. The other half asks after your health, and looks at your hair.'),
  ], { left: 'It was in the paper on Sunday, next to the crossword.' }),
], { theme: 'heir' });
back('teacher', 'teacher', '🚀', 'The class of the feather', ['calm'], [
  card(({ p, ago, did }) => `The universities have rung in a panic. Three times as many people as last year want to study physics, and they all write the same thing on the form: a feather, a hammer. ${ago} ${did}. ${p('teach')} has read all the forms, and has one question: “Where shall we put them?”`, [
    o('Build for every one of them', { cost: 0.4, tech: 2, lib: 3 }, 'Lectures in cinemas, in a swimming pool, in a hangar. The hangar is the most popular.'),
    o('Take the best tenth', { tech: 0.7, lib: -2, bus: 2 }, 'An exam in fifty halls on one morning. The ones who fail take the feather off the wall.'),
    o('Send them to the factories to learn', { cost: 0.1, jobs: -0.3, tech: 0.5, bus: 4, lib: -2 }, 'In a year there is a machine works in which everybody can explain why the moon does not fall down.'),
  ], { left: 'Most of them ended up studying law.', by: { salt: 'teach', role: 'Teacher, once in space' } }),
], { theme: 'launch' });
back('concrete', 'concrete', '💎', 'The road has a gate in it', ['calm'], [
  card(({ at, p, ago, did }) => `The motorway near ${at} has sunk. It has sunk in one place only, very neatly, in the shape of a gate. ${ago} ${did}. ${p('arch')} has been waiting beside the hole since the morning, with a folding table and two hundred volunteers. ${He(p('arch'))} has not brought a digger. ${He(p('arch'))} has brought teaspoons.`, [
    o('Move the road, and let them dig', { cost: 0.5, rep: 7, reg: 4, bus: -3 }, 'Under the asphalt, under the concrete, there is a street with a bakery in it. The concrete has kept the rain out.'),
    o('More concrete', { cost: 0.1, bus: 2, rep: -5, lib: -4 }, 'Thirty lorries. In spring it sinks again, and this time you can see the hinges.'),
    o('Dig at night, drive by day', { cost: 0.2, rep: 3, lab: -2 }, 'The lorry drivers slow down there, and some of them have begun to bring sandwiches.'),
  ], { left: 'Somebody has put a sign beside the hole: “Please wipe your feet.”', by: { salt: 'arch', role: 'Archaeologist' } }),
], { theme: 'find' });
back('miller', 'miller', '🍞', 'The clerk has counted again', ['calm', 'shaky'], [
  card(({ p, last, ago, did, at }) => `${ago} ${did}. Since then ${p('miller')} has counted every sack in the country, by hand. Today ${he(p('miller'))} is back from ${at}, embarrassed by good news: wheat for two hundred and ten days. “It does not fit in the building,” says ${last('miller')}. The neighbours have had a bad harvest.`, [
    o('Sell half of it', { cash: 0.6, region: -2, bus: 3 }, 'They pay what you ask, because they must. Nobody waves at the lorries.'),
    o('Give the neighbours sixty days of it', { region: 8, rep: 6, nat: -3 }, 'The sacks have your crest on them. In a town across the border somebody makes curtains out of one.'),
    o('Keep it all, and lower the price of bread', { appr: 5, infl: -0.5, lab: 3, bus: -3 }, ({ p }) => `A loaf costs what it cost ten years ago. The clerk goes back to count what is left, and is seen to smile. ${He(p('miller'))} denies it.`),
  ], { left: 'The mice made the decision for you.', by: { salt: 'miller', role: 'Keeper of the granary' } }),
], { theme: 'bread' });
back('rescuers', 'rescuers', '🌋', 'Now it is their turn', ['calm'], [
  card(({ n, ago, did }) => `Fifty seconds, just before dawn. This time it was ${n}. ${ago} ${did}. Their people dug in your streets for a week, and one of them did not go home. Your own rescuers are already standing at the airport with their dogs. Nobody has given them an order.`, [
    o('Send everything there is', { cost: 0.4, rel: 22, rep: 5, appr: 2 }, 'Your dogs find a boy on the fourth night. On the front pages there are two flags on one stretcher.', { note: '{N} will remember this', fn: ({ s, d }) => helpedCountry(s, d.n, 1) }),
    o('Send tents and money', { cost: 0.1, rel: 8 }, 'Six planes, white tents in straight rows. They send a correct letter of thanks.'),
    o('Send your sympathy', { rel: -8, rep: -4, appr: -3 }, 'The dogs are taken home again. One of the rescuers hands in a jacket, with your crest on it.'),
  ], { left: 'After three days people stop being found alive.' }),
], {
  theme: 'quake', urgent: true, fits: ({ s, c }) => {
    const l = s.countries.filter((x) => x.alive && x.id !== c.id && getRelation(s, c.id, x.id) > 0 && !isAtWar(s, x.id)).sort((a, b) => getRelation(s, c.id, b.id) - getRelation(s, c.id, a.id)).slice(0, 8);
    return l.length ? { n: l[Math.floor(nextRand(s) * l.length)].id } : false;
  },
});
back('major', 'major', '🕵', 'The other half of the marriage', ['calm', 'shaky'], [
  card(({ n, p, ago, did }) => `${ago} ${did}. Last night the spy came to see you, alone, and put a passport on your desk. “I knew by the second week that the papers were false. I sent them all the same. We have a daughter.” ${n} has begun to ask questions. Major ${p('major')} knows nothing about this visit.`, [
    o('Give all three of them new names', { cost: 0.02, intel: 6, rel: -8 }, 'A house with a swing, far from any border. Every few months a very useful letter comes from there.'),
    o('Ask the spy to go on for one more year', { intel: 10, lib: -3 }, '', { bet: { p: [3, 5], say: 'nobody finds out', win: [{ mil: 3 }, 'It is the best year your service has ever had. On the last day the three of you have cake.'], lose: [{ rel: -12, appr: -4, rep: -3 }, 'A car is waiting outside the school, with foreign plates. The major gets there four minutes late.'] } }),
    o('Tell the major', { mil: 5, intel: -3 }, ({ p }) => `You are not there when ${he(p('major'))} hears it. In the morning the two of them hand in one letter, resigning from two services.`),
  ], { left: 'The passport was gone in the morning, and so was the visitor.' }),
], { theme: 'spies', fits: (q, m) => alive(q.s, m.d.n) });
back('names', 'names', '🗣', 'The names are on your wall', ['calm', 'shaky'], [
  card(({ p, cap, ago, did }) => `Somebody has painted your office in the night. All of it, up to the second floor, in small neat letters: two thousand names, with their ages. ${ago} ${did}. The people of ${cap} are standing in front of it, reading. ${p('hist')} is among them, with paint on both sleeves, and is making no effort to leave.`, [
    o('Leave it there', { reg: 9, rep: 5, nat: -7, mil: -4 }, 'Old people come from the region by bus, and look for a line, and put a hand on it. You go in by the side door now.'),
    o('Have it painted over by noon', { nat: 4, reg: -9, rep: -4 }, 'White, two coats. When it rains the names come through.'),
    o('Move the names to a wall of their own', { cost: 0.1, reg: 5, nat: -3 }, 'Black stone, in a park, with a bench. The author checks the spelling, and finds one mistake.'),
  ], { left: 'By evening somebody had brought candles, and somebody else a ladder, to do the third floor.', by: { salt: 'hist', role: 'Author of page ninety-four', about: true } }),
], { theme: 'minority' });
back('tycoon', 'tycoon', '💼', 'It is raining on channel four', ['calm', 'shaky'], [
  card(({ p, last, ago, did }) => `On the biggest channel in the country it has been raining for a month, and it is your fault. So are the prices, the holes in the road and a cow with two heads. ${ago} ${did}. ${p('tycoon')} has not forgotten the soup. Now ${last('tycoon')} has bought the second-biggest channel as well.`, [
    o('Break up the channels by law', { pc: -14, lib: 5, bus: -6, appr: 2 }, 'Seven owners instead of one. It stops raining on five of them.'),
    o('Send the inspectors again', {}, '', { bet: { p: [1, 2], say: 'the books are as bad as last time', win: [{ cash: 0.5, appr: 3, bus: -3 }, 'Behind the wine there is a second set of books, and behind those a third. The cook has gone, but has left a pot on the stove.'], lose: [{ appr: -5, rep: -3 }, 'The books are perfect. The inspectors are filmed looking for a mistake, live, for six hours.'] } }),
    o('Go to dinner, after all', { bus: 5, appr: 4, rep: -4, lib: -5 }, ({ last }) => `Fifteen courses. ${last('tycoon')} asks how you liked the soup. In the morning the sun is out, on both channels.`),
  ], { left: 'The cow got a programme of its own.', by: { salt: 'tycoon', role: 'Owner of the channel', about: true } }),
], { theme: 'tycoon' });
back('dam', 'dam', '🌊', 'Noon and six', ['calm'], [
  card(({ p, at, ago, did }) => `${p('dam')} has measured the dam above ${at} twice a day, ever since. ${ago} ${did}. It was always the same number, and it always came on a postcard. Today there was no postcard. ${He(p('dam'))} has come in person, by bus, and will not sit down. The number is different, by the width of a hair.`, [
    o('Let the lake out, this time', { energy: -4, food: -1.5, stab: 1 }, 'The church on the bottom comes up again. In the valley they ring its bell, very carefully.'),
    o('Fill it again', { cost: 0.4 }, '', { bet: { p: [2, 3], say: 'it holds a second time', win: [{ appr: 2, infra: 1 }, 'Twenty nights, the same divers, older. The postcards begin again.', { back: 'dam' }], lose: [{ stab: -7, appr: -9, damage: 1.4, reg: -10 }, 'At six in the evening there is no number, because there is no dam.', { news: ({ at, me }) => `The dam above ${at} bursts. ${me} had been warned twice.` }] } }),
    o('A hair is only a hair', {}, '', { bet: { p: [1, 2], say: 'it is only a hair', win: [{ pc: 2 }, 'It was the cold. The keeper apologises for the trouble, and pays for the bus.'], lose: [{ stab: -9, appr: -12, damage: 1.4, reg: -12 }, 'The keeper was on the bus home when it went.', { news: ({ at, me }) => `The dam above ${at} bursts. ${me} had been warned that morning.` }] } }),
  ], { left: 'The keeper took the bus back, and began to knock on doors.', by: { salt: 'dam', role: 'Keeper of the dam' } }),
], { theme: 'flood', urgent: true });

function quakeAt(s: GameState, n: number) {
  const T = s.countries[n];
  if (!T) return;
  T.eco.damage = Math.min(1, T.eco.damage + 0.03); T.eco.infra = Math.max(5, T.eco.infra - 3); T.eco.stability = Math.max(0, T.eco.stability - 3);
}

export const COMEBACKS: readonly Comeback[] = LIST;
// (no answer: whoever came as a friend is hurt; whoever came with a grievance makes noise)
const FRIENDLY: MarkKind[] = ['friend', 'pilot', 'table'];
export const EVENTS18: EventDef[] = LIST.flatMap((x) => situationEvents([x.sit], x.kind === 'table' ? { relA: -3, relB: -3 } : FRIENDLY.includes(x.kind) ? { rel: -5 } : KINDS[x.kind].mood === 'grateful' ? { appr: -2 } : { stab: -2 }));

// ------------------------------------------------------------------ when they come
/** Nobody comes back sooner than this, whatever happens. */
const SOON = 40;
/** How long somebody waits for a quiet year: one to two and a half, different for each. */
const patience = (s: GameState, m: Mark) => 52 + Math.floor(78 * hash01('back', m.kind, m.t, s.settings.seed));
export function momentOf(s: GameState, geo: Geo): Moment {
  const c = s.countries[s.player], now = new Set<When>(), foes = enemiesOf(s, c.id).sort((a, b) => strength(s.countries[b]) - strength(s.countries[a])), foe = foes[0];
  const war = foe === undefined ? undefined : warsOf(s, c.id).find((w) => warSideOf(w, foe) >= 0 && warSideOf(w, foe) !== warSideOf(w, c.id));
  // (a war against somebody ten times smaller is no moment for old friends)
  if (war && s.tick - war.start >= 3 && strength(s.countries[foe]) > 0.35 * strength(c)) now.add('war');
  if (war && c.provinces.length < (war.startProvs[c.id] ?? 0)) { now.add('war'); now.add('losing'); }
  if (c.eco.stability < 42 || (c.politics?.factions.find((f) => f.id === 'military')?.mood ?? 60) < 34) now.add('shaky');
  if (!war && !now.has('shaky')) now.add('calm');
  return { s, c, geo, war, foe, now };
}
/** Everybody who remembers you, newest first (the list on the home screen). It does not say when they will come. */
export function whoRemembers(s: GameState): { key: string; name: string; what: string; tick: number; mood: 'grateful' | 'bitter' | 'waiting' }[] {
  const c = s.countries[s.player];
  return (s.past?.marks ?? []).filter((m) => s.tick - m.t < FORGET && (m.kind !== 'friend' || alive(s, m.d.n))).map((m) => {
    const K = KINDS[m.kind], x = ctx(s, c, m.d);
    return {
      key: `${m.kind}:${m.d.n ?? ''}:${m.t}`, mood: K.mood, tick: m.t,
      name: upperFirst(m.kind === 'friend' ? x.n : K.salt ? x.p(K.salt) : K.who),
      what: upperFirst(m.kind === 'friend' ? (m.did === 2 ? 'you fought beside them' : 'you sent them help') : didOf(K.theme, m.did)),
    };
  }).reverse();
}
/** Weekly: a card whose moment has passed (the war is over, the country is gone) leaves the desk, and is not used up. */
export function clearPassed(s: GameState, geo: Geo) {
  if (!s.past || !s.inbox.some((x) => x.id.startsWith('sit_b_'))) return;
  const c = s.countries[s.player];
  for (const it of s.inbox.filter((x) => x.id.startsWith('sit_b_') && x.id.endsWith('_0'))) {
    const b = LIST.find((x) => it.id === `sit_${x.id}_0`);
    if (!b) continue;
    const d = it.data, foe = d.e, m: Mark = { kind: b.kind, t: d.t, did: d.did, d };
    const war = foe === undefined ? undefined : warsOf(s, c.id).find((w) => warSideOf(w, foe) >= 0 && warSideOf(w, foe) !== warSideOf(w, c.id));
    const q: Moment = { s, c, geo, war, foe, now: new Set() }, atWar = b.when.every((x) => x === 'war' || x === 'losing');
    const holds = (!atWar || !!war) && (b.kind === 'rescuers' ? alive(s, d.n) : !b.fits || !!b.fits(q, m));
    if (holds) continue;
    s.inbox = s.inbox.filter((x) => x !== it);
    s.past.marks.push(m);
  }
}
/** Weekly, in office: is it somebody's moment? Returns true if a card is on its way. */
export function stepComebacks(s: GameState, geo: Geo): boolean {
  // whoever you fight for remembers it
  for (const w of warsOf(s, s.player)) {
    const side = warSideOf(w, s.player), lead = (side === 0 ? w.attackers : w.defenders)[0];
    if (lead !== s.player && s.tick - w.start === 20 && s.countries[lead]?.alive) helpedCountry(s, lead, 2);
  }
  const P = s.past;
  if (!P?.marks.length) return false;
  P.marks = P.marks.filter((m) => s.tick - m.t < FORGET);
  if (s.tick < P.next || s.inbox.length >= 3) return false;
  const q = momentOf(s, geo), fit: { b: Comeback; m: Mark; d: Record<string, number>; w: number }[] = [];
  for (const m of P.marks) for (const b of LIST) {
    if (b.kind !== m.kind || s.tick - m.t < SOON) continue;
    const at = b.when.filter((x) => q.now.has(x));
    // a war, or a night the story was made for, comes when it comes; the others take their time, however bad the year
    const hot = at.includes('war') || at.includes('losing') || (at.includes('shaky') && !b.when.includes('calm'));
    if (!at.length || (!hot && s.tick - m.t < patience(s, m))) continue;
    const more = b.fits ? b.fits(q, m) : true;
    if (more) fit.push({ b, m, d: { ...m.d, ...(typeof more === 'object' ? more : {}) }, w: hot ? 4 : 1 });
  }
  if (!fit.length) return false;
  let r = nextRand(s) * fit.reduce((t, x) => t + x.w, 0), pick = fit[0];
  for (const x of fit) { r -= x.w; if (r <= 0) { pick = x; break; } }
  P.marks = P.marks.filter((m) => m !== pick.m);
  P.told++;
  // a war or a shaking government brings them one after another; a quiet year does not
  P.next = s.tick + (pick.w > 1 ? 6 : 14) + Math.floor(nextRand(s) * 8);
  const d: Record<string, number> = { ...pick.d, k: pick.d.k ?? Math.floor(nextRand(s) * 97), t: pick.m.t, did: pick.m.did, ...(q.foe !== undefined ? { e: q.foe } : {}) };
  // the town may have been lost since
  if (d.p === undefined || s.owner[d.p] !== q.c.id) d.p = q.c.capital;
  if (pick.b.kind === 'rescuers') quakeAt(s, d.n); // (it happens whether you answer or not)
  s.scheduled.push({ tick: s.tick, id: `sit_${pick.b.id}_0`, data: d });
  return true;
}
