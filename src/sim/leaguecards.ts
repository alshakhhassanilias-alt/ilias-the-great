/** The words of a pact against you (league.ts): the day it is signed, your friends, its letter, the day it meets. */
import type { EventDef, EventOption } from './eventkit';
import { canPay, pay, rep, stab } from './eventkit';
import type { Country, GameState } from './types';
import { Land, land } from './cards';
import { hasTown, placeName } from './places';
import { clamp } from './util';
import { nextRand } from './rng';
import { sanctionLevel } from './relations';
import { imposeSanction, liftSanction } from './diplomacy';
import { sway } from './domestic';
import { namesOf } from './log';
import { leagueOf, leagueSums, swayed, type League, type LeagueDeed } from './league';
import { NEED } from './plots';
import { geoRefGet } from './geoRef';

type D = Record<string, number>;
/** What your answers do to their sum. (Here and not in league.ts: the cards need it while the modules are still loading.) */
export const LEAGUE_DEED: Record<LeagueDeed, number> = { talked: -6, mocked: 6, gave: -14, refused: 5, guard: -12, rally: -6 };

const OVER = 'The pact was gone before your answer had arrived.';
const mine = (s: GameState, d: D): League | undefined => { const L = leagueOf(s); return L && L.id === d.q ? L : undefined; };
const sure = (k: LeagueDeed) => `the pact is ${LEAGUE_DEED[k] < 0 ? 'less' : 'more'} sure: ${LEAGUE_DEED[k] < 0 ? '−' : '+'}${Math.abs(LEAGUE_DEED[k])}`;
const did = (L: League, k: LeagueDeed) => { if (!L.deeds.includes(k)) L.deeds = [...L.deeds, k]; };
const done = (s: GameState, k: LeagueDeed) => !!leagueOf(s)?.deeds.includes(k);
const appr = (s: GameState, v: number) => { s.stats.apprBoost = (s.stats.apprBoost ?? 0) + v; };
const pc = (c: Country, v: number) => { if (c.politics) c.politics.pc = clamp(c.politics.pc + v, 0, 100); };
const hasPc = (n: number) => (_s: GameState, c: Country) => (c.politics?.pc ?? 99) >= n;
const in20 = (p: number) => Math.round(clamp(p, 0.05, 0.95) * 20);
const COUNT = ['No', 'One', 'Two', 'Three', 'Four', 'Five', 'Six', 'Seven', 'Eight'];
const seat = (s: GameState, d: D) => { const C = s.countries[d.n]; return hasTown(C.capital) ? placeName(C.capital).split(',')[0] : C.name; };
const option = (label: string, hint: string, apply: EventOption['apply'], more: Partial<EventOption> = {}): EventOption => ({ label, hint, apply, ...more });

/** The army stands ready: it costs money now, and they can see it. */
const alert = (label: string, result: (s: GameState) => string): EventOption => option(label, `Costs 0.4% of GDP · readiness +8% · ${sure('guard')}`, (s, c, d) => {
  const L = mine(s, d); if (!L) return OVER;
  pay(s, c, 0.004); did(L, 'guard'); c.mil.readiness = clamp(c.mil.readiness + 0.08, 0, 1);
  return result(s);
}, { enabled: (s, c) => canPay(0.004)(s, c) && !done(s, 'guard'), why: (s) => (done(s, 'guard') ? 'Your army is standing ready already' : 'Cannot afford this') });

// ------------------------------------------------------------------ the day it is signed
const BORN: { title: string; text: (s: GameState, d: D) => string }[] = [
  { title: 'Three signatures', text: (s, d) => `${Land(s, d.n)}, ${land(s, d.m)} and ${land(s, d.o)} have signed a paper in ${seat(s, d)}. Whoever touches one of them, it says, touches all three. A reporter asked whom they were thinking of. All three looked at the ceiling. The paper names your country nine times.` },
  { title: 'A tree in the rain', text: (s, d) => `In ${seat(s, d)} the leaders of ${land(s, d.n)}, ${land(s, d.m)} and ${land(s, d.o)} have planted a tree together, in the rain. It is called Friendship. Then they went inside and signed a pact against you. None of them would dare to do anything alone. That is why there are three.` },
  { title: 'Three generals at one table', text: (s, d) => `Three generals had lunch in ${seat(s, d)} yesterday: from ${land(s, d.n)}, from ${land(s, d.m)} and from ${land(s, d.o)}. They stayed until dark. The waiter remembers the map, because the soup got onto it. This morning their governments have signed a pact. The map was a map of your country.` },
];
const bornOf = (d: D) => BORN[(d.q ?? 0) % BORN.length];

// ------------------------------------------------------------------ your friends
interface Tempt { title: string; offer: string; text: (N: string, f: string, F: string) => string; done: [string, string, string, string, string] }
/** what an offer looks like, and how it ends: you offered more · you went (it works, it does not) · you let them choose (they stay, they go) */
const TEMPT: Tempt[] = [
  { title: 'A cheap pipe', offer: 'Sell them your own, for less', text: (N, f) => `${N} has offered ${f} gas at half the price, for ten years. There is one line at the bottom of the contract. If you should ever be attacked, ${f} stays at home. Their minister reads this line to you on the telephone, twice.`,
    done: ['You sell it to them for a little less than half. The minister rings again, and reads you a different line.', 'You go there in winter, on purpose, and take your coat off in their parliament. They laugh, and they do not sign.', 'They give you coffee, and it is a good conversation. In the evening they sign.', 'The contract comes back unsigned. Somebody has corrected the spelling.', 'The gas comes in the spring. In their newspapers nobody mentions the line.'] },
  { title: 'An underground railway', offer: 'Build it for them', text: (N, f) => `A bank in ${N.replace(/^The /, 'the ')} will build ${f} an underground railway: nineteen stations, and nothing to pay for thirty years. The money comes from the pact. “They only ask us to be sensible, if it comes to a war,” says their finance minister. He has the model in his office, and the little train works.`,
    done: ['Your engineers come with twenty stations. The finance minister gets a new model, with two trains.', 'You take the old tram with their president, in front of the cameras, and it breaks down. You both push. They do not sign.', 'You ask them to remember. They remember, and then they ask what a station costs.', 'They decide that they like their buses.', 'The digging starts in May. The first station is named after somebody from the pact.'] },
  { title: 'A candidate with a good tailor', offer: 'Pay for the other one', text: (N, f) => `Until March nobody in ${f} had heard of him. Now he has offices in nine towns and an aeroplane, and both were paid for in ${N.replace(/^The /, 'the ')}. He has a single idea: that your wars are not theirs. He says it very well. One voter in three likes him already.`,
    done: ['The other candidate gets an aeroplane too. She wins by a nose, and rings you first.', 'You stand in a market square and say what you have done for each other since the old days. An old man takes off his hat. The candidate loses.', 'You stand in the market square, and somebody shouts that you should go home. It is on every channel. He wins.', 'He loses, by a lot. It turns out that the suits were rented.', 'He wins. He sends you a very friendly letter, and it says no.'] },
  { title: 'Umbrellas', offer: 'Send them something better than an apology', text: (N, f, F) => `A newspaper in ${f} has printed a telegram from your own ambassador, and in it their president is “a wet umbrella”. The telegram is genuine. The newspaper got it from ${N.replace(/^The /, 'the ')}. ${F} is offended. Two thousand people are standing outside your embassy with umbrellas, and it is not raining.`,
    done: ['You give their fishermen what they have wanted for years, and you do it in the rain. The president holds the umbrella.', 'You arrive with an umbrella, and hand it over without a word. After four seconds the president laughs.', 'You arrive with an umbrella. Nobody laughs.', 'After a week it does rain, and they go home.', 'The president says that an umbrella does not go to war for other people.'] },
  { title: 'The question of the mothers', offer: 'Send help, not words', text: (N, f) => `In ${f}, four hundred mothers of soldiers have written you a letter with one question: “Would your sons die for our villages?” It hangs in every bus. ${N} paid for the printing, but the mothers are real. Their government is waiting to hear what you answer.`,
    done: ['You send a hospital, and doctors to work in it. On the buses the letter is taken down, by the mothers.', 'You sit with them for five hours, in a school, without cameras. Your answer was yes, and they believed it.', 'You sit with them for five hours. When you have gone they say that you talk well.', 'Their government answers for you: yes. The mothers want it in writing.', 'You do not answer, and that is an answer.'] },
];
const temptOf = (d: D) => TEMPT[(d.v ?? 0) % TEMPT.length];
const stay = (s: GameState, d: D, go: boolean) => { const L = mine(s, d); return clamp(1 - (L && d.f !== undefined ? swayed(s, d.f, L) : 0.5) + (go ? 0.25 : 0), 0.05, 0.95); };
function settle(s: GameState, d: D, is: 'out' | 'firm' | 'sure') {
  const L = mine(s, d); if (!L) return;
  const x = L.doubts.find((y) => y.c === d.f);
  if (is === 'sure') L.doubts = L.doubts.map((y) => (y.c === d.f ? { ...y, is: 'firm' as const } : y)); else if (x) x.is = is;
}
const choose = (s: GameState, d: D) => {
  if (!mine(s, d) || d.f === undefined) return OVER;
  const ok = nextRand(s) < in20(stay(s, d, false)) / 20;
  settle(s, d, ok ? 'firm' : 'out');
  return temptOf(d).done[ok ? 3 : 4];
};

// ------------------------------------------------------------------ their letter
const ASK: { text: (s: GameState, d: D) => string; yes: string; hint: string; done: string }[] = [
  { text: () => 'The letter from the pact is half a page long, and very polite. You are to lift your sanctions on its members. After that, it says, nobody would see a reason to be worried any more. The word “worried” is in it four times.',
    yes: 'Lift the sanctions', hint: `You lift your sanctions on all of them · nationalists −6 · ${sure('gave')}`, done: 'The first lorry crosses the border at midnight, hooting. In the capitals of the pact somebody asks what they are still meeting for.' },
  { text: () => 'The letter from the pact has come by ordinary post, with a stamp on it. You are to send a part of your army home, one soldier in twelve. They will count them, it says. Your generals have read it standing up.',
    yes: 'Send them home', hint: `Troops −8% · military −6 · ${sure('gave')}`, done: 'The soldiers go home by train, with their boots round their necks. At three stations the pact has people on the platform, counting.' },
  { text: () => 'The pact has sent you a bill. It is for the damage that you have done to its members by being so big, and there are nineteen pages of it. On page twelve somebody asks to be paid for “sleepless nights”. They would take the money, and calm down.',
    yes: 'Pay it', hint: `Costs 0.8% of GDP · approval −2 · ${sure('gave')}`, done: 'You pay, and ask for a receipt. It comes the next day. The sleepless nights are ticked off.' },
];
/** the same letter from the next pact, in other words (`m` counts the letters) */
const LATER = [
  () => 'You know this letter: they have only changed the date. You are to lift your sanctions on its members. Then, it says, everybody could go back to their own business.',
  () => 'The pact has sent a colonel with a folder. One soldier in twelve is to go home, and he would like to see them leave. He has brought his own folding chair.',
  () => 'The bill has come by courier this time, and it has pictures. It is for the damage that you do to your neighbours just by standing there. They would take the money, it says at the bottom, and sleep better.',
];
const letter = (s: GameState, d: D) => ((((d.m ?? 1) - 1) >> 1) % 2 ? LATER[(d.v ?? 1) % ASK.length]() : askOf(d).text(s, d));
const askOf = (d: D) => ASK[(d.v ?? 1) % ASK.length];

export const EVENTS21: EventDef[] = [
  {
    id: 'league_born', icon: '🎯', title: 'A pact against you', titled: (_s, _c, d) => bornOf(d).title, weight: 0, cooldown: 0, ttl: 10, urgent: true, eligible: () => null,
    text: (s, _c, d) => (d.m === undefined || d.o === undefined ? 'Three countries have signed a pact against you.' : bornOf(d).text(s, d)),
    options: [
      option('Invite all three to dinner', `Political capital −5 · ${sure('talked')}`, (s, c, d) => {
        const L = mine(s, d); if (!L) return OVER;
        pc(c, -5); did(L, 'talked');
        return 'They come, and they sit in a row. You ask each of them what they are afraid of, and you do not interrupt. Two of them look at the third before they answer.';
      }, { enabled: hasPc(5), why: () => 'Needs 5 political capital' }),
      option('Laugh about it on television', `Approval +3 · nationalists +5 · ${sure('mocked')}`, (s, c, d) => {
        const L = mine(s, d); if (!L) return OVER;
        appr(s, 3); sway(c, 'nationalists', 5); did(L, 'mocked');
        return 'You say that three mice have signed a paper about the cat. The studio laughs for a long time. The film is shown in three capitals, and there nobody laughs.';
      }),
      alert('Let them see your army', () => 'On Sunday the tanks drive through the capital, slowly, the long way round. Three ambassadors watch from three windows.'),
      option('Say nothing about it', 'Nothing changes', () => 'Your spokesman says that you have taken note. In the ministry somebody buys a folder, a thick one, and writes the name of the pact on it.'),
    ],
    lapse: () => 'You have not said a word about it. They have noticed.',
  },
  {
    id: 'league_friend', icon: '🤝', title: 'Somebody is talking to your friend', titled: (_s, _c, d) => temptOf(d).title, weight: 0, cooldown: 0, ttl: 8, eligible: () => null,
    text: (s, _c, d) => (d.f === undefined ? 'The pact is talking to one of your friends.' : temptOf(d).text(Land(s, d.n), land(s, d.f), Land(s, d.f))),
    options: [
      option(TEMPT[0].offer, 'Costs 0.4% of GDP · {f} will come if you are attacked', (s, c, d) => {
        if (!mine(s, d) || d.f === undefined) return OVER;
        pay(s, c, 0.004); settle(s, d, 'firm'); return temptOf(d).done[0];
      }, { enabled: canPay(0.004), says: (_s, _c, d) => temptOf(d).offer }),
      option('Go there yourself', 'Political capital −6 · {f} will come if you are attacked (12 in 20) · If not: {f} stays at home', (s, c, d) => {
        if (!mine(s, d) || d.f === undefined) return OVER;
        pc(c, -6);
        const ok = nextRand(s) < in20(stay(s, d, true)) / 20;
        settle(s, d, ok ? 'firm' : 'out'); return temptOf(d).done[ok ? 1 : 2];
      }, { enabled: hasPc(6), why: () => 'Needs 6 political capital', tells: (s, _c, d) => `Political capital −6 · {f} will come if you are attacked (${in20(stay(s, d, true))} in 20) · If not: {f} stays at home` }),
      option('A friend decides for itself', '{f} will come if you are attacked (8 in 20) · If not: {f} stays at home', (s, _c, d) => choose(s, d),
        { tells: (s, _c, d) => `{f} will come if you are attacked (${in20(stay(s, d, false))} in 20) · If not: {f} stays at home` }),
    ],
    advice: (s, _c, d, can) => {
      const p = in20(stay(s, d, false)) / 20;
      return p >= 0.75 ? { idx: 2, why: 'They like you well enough. Save the money' } : can[0] ? { idx: 0, why: 'A friend who stays at home counts for more than that' } : can[1] ? { idx: 1, why: 'They would rather hear it from you' } : null;
    },
    lapse: (s, _c, d) => { settle(s, d, 'out'); return `${d.f === undefined ? 'Your friend' : Land(s, d.f)} has waited for a word from you, and has signed.`; },
  },
  {
    id: 'league_ask', icon: '📜', title: 'A letter from the pact', weight: 0, cooldown: 0, ttl: 9, eligible: () => null,
    text: (s, _c, d) => letter(s, d),
    options: [
      option(ASK[1].yes, ASK[1].hint, (s, c, d) => {
        const L = mine(s, d), v = (d.v ?? 1) % ASK.length; if (!L) return OVER;
        did(L, 'gave');
        if (v === 0) { for (const m of L.members) if (sanctionLevel(s, c.id, m.c) > 0) liftSanction(s, c.id, m.c); sway(c, 'nationalists', -6); }
        else if (v === 1) { c.mil.troops *= 0.92; sway(c, 'military', -6); }
        else { pay(s, c, 0.008); appr(s, -2); }
        return askOf(d).done;
      }, { says: (_s, _c, d) => askOf(d).yes, tells: (_s, _c, d) => askOf(d).hint, enabled: canPay(0.008) }),
      option('Read it out, and tear it up', `Approval +3 · nationalists +5 · ${sure('refused')}`, (s, c, d) => {
        const L = mine(s, d); if (!L) return OVER;
        did(L, 'refused'); appr(s, 3); sway(c, 'nationalists', 5);
        return 'You read it aloud in parliament, to the end, with all the commas. Then you tear it into as many pieces as the pact has members, and put them back into the envelope.';
      }),
      option('Write back, and ask to meet', `Political capital −5 · ${sure('talked')}`, (s, c, d) => {
        const L = mine(s, d); if (!L) return OVER;
        pc(c, -5); did(L, 'talked');
        return 'You meet in a hotel by a lake, where nobody lives. It takes two days. Nothing is decided, but one of them asks you, on the stairs, whether you have children.';
      }, { enabled: (s, c) => hasPc(5)(s, c) && !done(s, 'talked'), why: (s) => (done(s, 'talked') ? 'You have met them already' : 'Needs 5 political capital') }),
      option('Do not answer', 'Nothing changes', () => 'The letter lies on your desk for a week, and then under something else.'),
    ],
    lapse: () => 'They have waited for your answer, and they have written down how long.',
  },
  {
    id: 'league_desk', icon: '⚔', title: 'The pact against you', weight: 0, cooldown: 0, urgent: true, eligible: () => null,
    titled: (s, _c, d) => { const L = mine(s, d), w = L ? Math.max(1, L.go - s.tick) : 0; return L ? `${L.name.replace(/^t/, 'T')} meets in ${w === 1 ? 'a week' : `${w} weeks`}` : 'The pact is over'; },
    text: (s, _c, d) => {
      const L = mine(s, d); if (!L) return 'The pact is no more. Its chairs are being sold.';
      const w = L.go - s.tick, at = L.aim === s.player ? 'you' : `your friend ${land(s, L.aim)}`;
      const what = `They have their eye on ${at}.`;
      if (w <= 6 && L.met) return `The same hotel in ${seat(s, d)}, and the same chairs. A year ago they went home from here with nothing, and it still annoys them. ${what} They count their reasons once more, and this is the sum.`;
      return w <= 6 ? `Their delegations have booked rooms in ${seat(s, d)}, and this time the generals are coming too. ${what} At the end of the meeting they will add up their reasons and vote. Here is the sum, as your spies have it.`
        : `${COUNT[L.members.length] ?? L.members.length} countries sit at its table, and each has a reason of its own. ${what} Take away a reason, and a chair is empty. When fewer than three are left, it is over.${L.met ? ' This is the last time that they meet.' : ''}`;
    },
    options: [
      alert('Put the army on alert', () => 'The leave of forty thousand soldiers is cancelled, and the stations are full. The pact’s spies stand on the platforms too, with newspapers.'),
      option('Call your friends together', `Political capital −8 · reputation +2 · ${sure('rally')}`, (s, c, d) => {
        const L = mine(s, d); if (!L) return OVER;
        pc(c, -8); rep(c, 2); did(L, 'rally');
        return 'It is only a photograph: all of you on one staircase, squinting into the sun. The pact has it enlarged, and counts the heads.';
      }, { enabled: (s, c) => hasPc(8)(s, c) && !done(s, 'rally') && friends(s) > 0, why: (s) => (done(s, 'rally') ? 'They have seen that photograph' : friends(s) ? 'Needs 8 political capital' : 'You have no allies to call') }),
      option('Leave it as it is', 'Nothing changes', () => 'The folder goes back into the cupboard. You can open it again at any time.'),
    ],
    advice: (s, _c, d, can) => {
      const L = mine(s, d), geo = geoRefGet(); if (!L || !geo) return null;
      const t = leagueSums(s, geo, L).total;
      if (t < NEED - 6) return { idx: 2, why: `They are at ${t}, and need ${NEED}. Work on the countries one by one, and keep the money` };
      if (can[0]) return { idx: 0, why: `They are at ${t}, and need ${NEED}. Soldiers they can see count for the most` };
      return can[1] ? { idx: 1, why: 'Let them count your friends' } : { idx: 2, why: 'Everything is done that can be done from here. Try the countries one by one' };
    },
    lapse: () => 'They have met.',
  },
  {
    id: 'league_shut', icon: '📦', title: 'Their doors are shut', weight: 0, cooldown: 0, ttl: 10, urgent: true, eligible: () => null,
    text: (s, _c, d) => { const L = mine(s, d); return `Since midnight nothing of yours crosses their borders. ${L ? `${namesOf(s, L.members.map((m) => m.c)).replace(/^t/, 'T')} have counted the soldiers, and have chosen the customs officers.` : ''} In your ports the cranes are standing still. A man who makes tractors has rung you four times since breakfast. In a year they will meet again.`; },
    options: [
      option('Pay your firms until they find new customers', 'Costs 0.6% of GDP · stability +3 · unions +4', (s, c) => { pay(s, c, 0.006); stab(c, 3); sway(c, 'labour', 4); return 'The tractor man gets his money on Friday. By the summer he is selling to people who have never seen a tractor in that colour.'; }, { enabled: canPay(0.006) }),
      option('Shut your doors too', 'You put {n} under sanctions · nationalists +6 · reputation −2', (s, c, d) => { if (d.n !== undefined && sanctionLevel(s, c.id, d.n) === 0) imposeSanction(s, c.id, d.n, 1); sway(c, 'nationalists', 6); rep(c, -2); return 'Now nobody sells anything to anybody, and everybody is very proud. The price of coffee has doubled by Wednesday.'; }),
      option('Tell the country that it will be a hard year', 'Approval −2 · stability +2', (s, c) => { appr(s, -2); stab(c, 2); return 'You say it in seven sentences, without a flag behind you. Nobody likes it, and nearly everybody believes it.'; }),
    ],
    lapse: () => 'Your firms have waited for a word from you, and then they have begun to dismiss people.',
  },
];
function friends(s: GameState): number { return Object.keys(s.treaties).filter((k) => s.treaties[k]?.alliance && k.split('-').includes(String(s.player))).length; }
