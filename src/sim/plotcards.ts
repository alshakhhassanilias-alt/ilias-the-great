/** The words of a plan against you (plots.ts): signs, tests, the plan on your desk, and the attacks nobody admits to. */
import type { EventDef, EventOption } from './eventkit';
import { canPay, pay, rep, stab } from './eventkit';
import type { Country, GameState } from './types';
import { Land, land } from './cards';
import { placeName } from './places';
import { clamp } from './util';
import { nextRand } from './rng';
import { actGuarantee } from './actions';
import { addRelation, getRelation } from './relations';
import { declareWar, isCoastalProv } from './war';
import { sway } from './domestic';
import { geoRefGet } from './geoRef';
import { NEED, endPlot, findOut, learn, patronOdds, plotOf, sums, type Deed, type Plot } from './plots';
import { logEvent } from './log';
import { addGrudge } from './leaders';

type D = Record<string, number>;
/** What your answers do to the sum. (Here and not in plots.ts: the cards need it while the modules are still loading.) */
export const DEED: Record<Deed, number> = { guard: -14, shown: -10, warned: -4, shoot: -10, word: -3, silent: 10 };

const OVER = 'It was over before you had decided.';
const mine = (s: GameState, d: D): Plot | undefined => { const p = plotOf(s); return p && p.id === d.q ? p : undefined; };
const of10 = (p: number) => `${Math.round(p * 20)} in 20`;
/** The effect on their sum, as it stands on the card. */
const sure = (k: Deed) => `{n} is ${DEED[k] < 0 ? 'less' : 'more'} sure: ${DEED[k] < 0 ? '−' : '+'}${Math.abs(DEED[k])}`;
const did = (p: Plot, k: Deed) => { if (!p.deeds.includes(k)) p.deeds = [...p.deeds, k]; };
const at = (d: D) => placeName(d.p);

/** Your army at the border: it costs money now, and it is standing there when they come. */
function guard(s: GameState, c: Country, p: Plot, share: number) { pay(s, c, share); did(p, 'guard'); c.mil.readiness = clamp(c.mil.readiness + 0.08, 0, 1); }
const GUARD = 0.004;
const canGuard = (s: GameState, c: Country) => canPay(GUARD)(s, c) && !plotOf(s)?.deeds.includes('guard');

// ------------------------------------------------------------------ something odd across the border
interface Sign { title: string; sea?: boolean; land?: boolean; text: (n: string, N: string, at: string) => string }
const SIGNS: Sign[] = [
  { title: 'Two hundred lorries a night', land: true, text: (n, _N, e) => `Your customs officers at ${e} have been counting lorries. Two hundred a night drive up to the border of ${n}, full, and go back empty. The drivers say that it is cement. It smells of diesel.` },
  { title: 'They are asking for blood', land: true, text: (n, _N, e) => `The hospitals in the border towns of ${n} have asked people to give blood. A lot of it, and there has been no accident. A nurse over there told her cousin in ${e}, and the cousin told your police.` },
  { title: 'A school with soldiers in it', land: true, text: (n, _N, e) => `In ${n}, all the schools near ${e} have closed for a month, because of the heating. Some children climbed the wall to have a look. There are camp beds in the gymnasium, and the men in them are not plumbers.` },
  { title: 'Bread for forty thousand', land: true, text: (n, _N, e) => `The bakers across the border from ${e} have been told to work at night. One of them did the sum on a napkin: it is bread for forty thousand men. The napkin has found its way to your desk, from ${n}, with a coffee stain on it.` },
  { title: 'The ambassador’s piano', text: (n) => `The ambassador of ${n} has sent the family home, and the cat, and the piano. The piano needs tuning, the embassy says. Yesterday there was a fire in its garden. The neighbours have caught some of the ash, and there is typing on it.` },
  { title: 'The weather in your towns', text: (n, _N, e) => `The evening news in ${n} has a new weather map. Since Monday it has also shown the weather in ${e}, in the same colour as their own towns. Your ambassador rang to ask about it, and was told that it is only the weather.` },
  { title: 'Boats without nets', sea: true, text: (n, _N, e) => `Thirty fishing boats from ${n} have been lying off ${e} for a week. They have no nets, and very good antennas. At night they put a stone on a rope into the water, again and again, and write something down.` },
];
const signOf = (s: GameState, d: D) => {
  const geo = geoRefGet(), border = !!geo && (geo.adj[d.p] ?? []).some((q) => s.owner[q] === d.n), sea = !!geo && isCoastalProv(geo, d.p);
  const l = SIGNS.filter((x) => (x.land ? border : x.sea ? sea && !border : true));
  return l[(d.v ?? 0) % l.length];
};

// ------------------------------------------------------------------ a test
interface Test { title: string; sea?: boolean; text: (n: string, at: string) => string; done: [string, string, string]; labels: [string, string, string] }
const TESTS: Test[] = [
  { title: 'Three hours in the customs house', labels: ['Next time they are to shoot', 'Show the pictures and protest', 'Say nothing about it'],
    text: (n, e) => `At four this morning, forty men without badges took the customs house at ${e}. They made coffee, stayed for three hours, and left. They took nothing. Somebody in ${n} is now reading a report on how long it took you to come.`,
    done: ['The order is one line long, and you have it hung up in every customs house. It is read across the border too.', 'Forty men, no badges, very clean boots. Their embassy has never seen them before, and says so before it is asked.', 'The coffee cups are washed up. In the report across the border, somebody underlines a sentence.'] },
  { title: 'A drone with its lights on', labels: ['Shoot the next one down', 'Send them the film, and a letter', 'Let it fly'],
    text: (n, e) => `A drone the size of a door flew over your barracks at ${e} for forty minutes, slowly, with its lights on. Everybody came out to look. Nobody knew who was allowed to shoot. It went home to ${n}, and it had seen everything.`,
    done: ['The next one comes on Thursday. It lands in a cabbage field, in eleven pieces, and a farmer sells you the propeller.', 'They thank you for the film. They regret that a student has lost his toy.', 'It comes back every evening now. The soldiers have given it a name.'] },
  { title: 'Two guards who got lost', labels: ['Fetch them, tonight', 'Demand them back', 'Wait until they come home'],
    text: (n, e) => `Two of your border guards at ${e} have disappeared. According to ${n} they got lost, and are its guests. They have walked that path every day for nine years. In the photograph they are holding a newspaper, and one of them has a black eye.`,
    done: ['Six of yours cross in the dark, and eight come back. Nobody fires a shot. The door of the cellar is delivered to their embassy.', 'After six days they walk back over the bridge, in new coats. Nobody has apologised, but somebody has noticed that you asked.', 'They come home after a month. They were asked the same question every day: how many are you?'] },
  { title: 'A warship in the harbour mouth', sea: true, labels: ['Put a ship across its bows', 'Call in their ambassador', 'Let it pass'],
    text: (n, e) => `This morning a warship from ${n} lay in the harbour mouth of ${e}, close enough to read the name of the bakery. It did not answer the radio. After two hours it turned round, very slowly, and hooted.`,
    done: ['Your oldest frigate goes and stands in its way, with its paint coming off. For ten minutes two captains look at each other. The other one turns.', 'The ambassador is very sorry about the hooting.', 'The harbour master notes the time in his book. On the ship, somebody is doing the same.'] },
];
const testOf = (s: GameState, d: D) => {
  const geo = geoRefGet(), border = !!geo && (geo.adj[d.p] ?? []).some((q) => s.owner[q] === d.n), l = TESTS.filter((x) => (border ? !x.sea : x.sea || x === TESTS[1]));
  return l[(d.v ?? 0) % l.length];
};

// ------------------------------------------------------------------ what nobody admits to
const HITS: { title: string; text: (at: string) => string }[] = [
  { title: 'Somebody has left a saw', text: (e) => `At ten past six half of ${e} went dark. Three pylons are lying in a field, sawn through very neatly. Whoever did it has left the saw behind. It is a good saw, and it is not sold in your country.` },
  { title: 'Forty metres of rail', text: (e) => `The night train to ${e} stopped in the middle of nowhere, because forty metres of rail were missing. They had been unscrewed and stacked beside the track, with the screws in a bag. The driver had seen a light, and braked. He is still shaking.` },
  { title: 'Two tourists with the same shoes', text: (e) => `The ammunition depot outside ${e} has been burning for two days, and nobody is allowed near it. A woman who sells ice cream remembers two tourists. They asked the way to the church, and they were wearing the same shoes.` },
  { title: 'A ship with its anchor down', text: (e) => `The cable that carries half your telephone calls has been cut, just off ${e}. A cargo ship had passed over it that night, slowly, with its anchor down, for thirty kilometres. The captain says that he had wondered why it was so slow.` },
];

// ------------------------------------------------------------------ the day you find out
/** The evidence, and what each answer looks like: published, paid back (it works, it does not), shown in private (it works, it does not). */
const PROOFS: { text: (n: string) => string; log: string; done: [string, string, string, string, string] }[] = [
  { text: (n) => `The tools, the money and the man who paid for the hotel all lead to one office in ${n}. Your police have his name, his telephone number and a photograph of him feeding ducks.`, log: 'Its embassy says that ducks prove nothing.',
    done: ['The photograph with the ducks goes round the world in an hour. Their minister denies everything, including the ducks.', 'One night their biggest railway station stands still for nine hours. In the morning there is a good saw on the minister’s desk. The attacks stop.', 'Two of yours are caught on the platform, with the same shoes on. Now everybody knows about yours, and nobody about theirs.', 'The ambassador reads it standing up, says nothing, and asks for a glass of water. It never happens again. At New Year a box of very good chocolates arrives.', 'The ambassador thanks you for the file. Within a week the office is empty, and the man with the ducks has retired.'] },
  { text: (n) => `He missed the last train, and fell asleep in the waiting room with a list in his pocket. It names nine of your bridges, and four of them are crossed out. After two days and a lot of tea he has told your police who sent him: ${n}.`, log: 'It says that it has never heard of a man with a list.',
    done: ['You show the list on television, and then the man. In the evening a reporter finds his mother, and she asks whether he is eating.', 'A bridge of theirs closes for a month, on a Sunday, with nobody on it. On the railing hangs a list with one line crossed out. The attacks stop.', 'Your man misses the last train too. Their television is not as kind to him as you were to theirs.', 'The ambassador folds the list, very small, and puts it in a pocket. On Monday you may send the man home. Nobody else comes.', 'The ambassador asks for a copy of the list. Now they know which bridges you are watching.'] },
  { text: (n) => `A woman in your own railway office has asked to see you, alone. For two years she has sold the timetables of your freight trains to somebody in ${n}. She thought that it was for a model railway. She has kept all the envelopes.`, log: 'It says that it likes trains, and nothing more.',
    done: ['Fourteen envelopes lie on a long table, and the cameras go slowly from one to the next. Their minister says that model railways are a peaceful hobby.', 'Their freight trains stand still for a night, all of them, on time. In the morning somebody over there gets an envelope. The attacks stop.', 'The signal box you had chosen is a museum now, and there was a school class in it. Nobody is hurt, and everybody has a photograph.', 'The ambassador looks through the envelopes and puts one back, straight. The next month nobody writes to her, and nobody comes.', 'The ambassador is very sorry to hear about the trains. The next envelopes go to somebody else, and you do not know who.'] },
];
const proofOf = (d: D) => PROOFS[(d.v ?? 0) % PROOFS.length];

const option = (label: string, hint: string, apply: EventOption['apply'], more: Partial<EventOption> = {}): EventOption => ({ label, hint, apply, ...more });
/** One of the three ways to answer a test. */
const answer = (i: 0 | 1 | 2, hint: string, k: Deed, run: (s: GameState, c: Country, d: D) => void): EventOption => ({
  label: TESTS[0].labels[i], says: (s, _c, d) => testOf(s, d).labels[i], hint, apply: (s, c, d) => { const p = mine(s, d); if (!p) return OVER; did(p, k); run(s, c, d); return testOf(s, d).done[i]; },
});

export const EVENTS19: EventDef[] = [
  {
    id: 'plot_sign', icon: '👁', title: 'Something across the border', titled: (s, _c, d) => signOf(s, d).title, weight: 0, cooldown: 0, ttl: 8, eligible: () => null,
    text: (s, _c, d) => signOf(s, d).text(land(s, d.n), Land(s, d.n), at(d)),
    options: [
      option('Send somebody to look', 'Costs 0.1% of GDP · your spies find out what it means', (s, c, d) => {
        const p = mine(s, d); if (!p) return OVER;
        pay(s, c, 0.001);
        const ok = nextRand(s) < lookOdds(s, p);
        if (!ok) return 'They come back with photographs of a wall. It is a new wall, and quite a long one.';
        learn(s, p, 2);
        return 'She sells sunflower seeds outside the barracks for four days, and comes back with everything. It is lying on your desk now.';
      }, { enabled: canPay(0.001), tells: (s, _c, d) => { const p = mine(s, d); return `Costs 0.1% of GDP · your spies find out what it means (${of10(p ? lookOdds(s, p) : 0.5)})`; } }),
      option('Move the army there at once', `Costs 0.4% of GDP · readiness +8% · ${sure('guard')}`, (s, c, d) => {
        const p = mine(s, d); if (!p) return OVER;
        guard(s, c, p, GUARD);
        return `By Sunday there are trenches around ${at(d)}, and a field kitchen. Across the border somebody has stopped whistling.`;
      }, { enabled: canGuard, why: (s) => (plotOf(s)?.deeds.includes('guard') ? 'They are there already' : 'Cannot afford this') }),
      option('Ask their ambassador about it', `${sure('warned')} · relations with {n} −2`, (s, _c, d) => {
        const p = mine(s, d); if (!p) return OVER;
        did(p, 'warned'); addRelation(s, s.player, d.n, -2);
        return 'The ambassador is astonished, and asks you to repeat the question slowly. That evening a light burns in the embassy until three.';
      }),
      option('It is probably nothing', 'Nothing changes', () => 'You put the note in the drawer with the others. The drawer is getting full.'),
    ],
    lapse: () => 'Nobody went to look.',
  },
  {
    id: 'plot_test', icon: '🎯', title: 'A test', titled: (s, _c, d) => testOf(s, d).title, weight: 0, cooldown: 0, ttl: 4, urgent: true, eligible: () => null,
    text: (s, _c, d) => testOf(s, d).text(land(s, d.n), at(d)),
    options: [
      answer(0, `${sure('shoot')} · relations with {n} −6 · military +4`, 'shoot', (s, c, d) => { addRelation(s, s.player, d.n, -6); sway(c, 'military', 4); }),
      answer(1, `${sure('word')} · reputation +2 · relations with {n} −3`, 'word', (s, c, d) => { rep(c, 2); addRelation(s, s.player, d.n, -3); }),
      answer(2, `${sure('silent')} · nationalists −3`, 'silent', (_s, c) => { sway(c, 'nationalists', -3); }),
    ],
    lapse: (s, _c, d) => { const p = mine(s, d); if (p) did(p, 'silent'); return `You gave no order. In ${land(s, d.n)} they have written that down.`; },
  },
  {
    id: 'plot_desk', icon: '⚔', title: '{n} is planning to attack you', weight: 0, cooldown: 0, urgent: true, eligible: () => null,
    titled: (s, _c, d) => { const p = mine(s, d), w = p ? Math.max(1, p.go - s.tick) : 0; return p && p.know === 3 ? `${Land(s, d.n)} plans to attack ${at({ ...d, p: p.prov })} in ${w === 1 ? 'a week' : `${w} weeks`}` : `${Land(s, d.n)} is planning to attack you`; },
    text: (s, _c, d) => {
      const p = mine(s, d); if (!p) return 'The plan has been dropped.';
      const mates = p.with.length ? ` ${p.with.map((x) => Land(s, x)).join(' and ')} ${p.with.length > 1 ? 'have' : 'has'} agreed to come too.` : '';
      return `${p.know === 3 ? `The whole plan is on your desk: the place, the day, and the weather they are hoping for. They will come at ${placeName(p.prov)}.` : `Your spies have brought you half a plan. ${Land(s, p.by)} means to attack you this year. They do not know yet where, or on which day.`}${mates} Nothing is decided. When the day comes, they will add up their reasons once more. Here is the sum.`;
    },
    options: [
      option('Dig in at the border', `Costs 0.4% of GDP · readiness +8% · ${sure('guard')} · no surprise if they come`, (s, c, d) => {
        const p = mine(s, d); if (!p) return OVER;
        guard(s, c, p, GUARD);
        return `The army moves at night, and lets itself be seen in the morning. Around ${at({ ...d, p: p.prov })} the farmers are paid for their fields.`;
      }, { enabled: canGuard, why: (s) => (plotOf(s)?.deeds.includes('guard') ? 'Your army is there already' : 'Cannot afford this') }),
      option('Show the plan to the whole world', `${sure('shown')}, and it is no secret any more · relations with {n} −10 · stability −2`, (s, c, d) => {
        const p = mine(s, d); if (!p) return OVER;
        did(p, 'shown'); addRelation(s, s.player, d.n, -10); stab(c, -2);
        for (const x of s.countries) if (x.alive && x.id !== c.id && x.id !== d.n) addRelation(s, x.id, d.n, -3);
        logEvent(s, `You publish ${land(s, d.n)}’s plan to attack you, page by page. ${Land(s, d.n)} calls it a forgery.`, 'diplo', [c.id, d.n], true, { big: true, story: `plot:${p.id}` });
        return 'You read it out yourself, page by page, with the map behind you. In the shops people buy candles. Their spokesman says that it is a novel.';
      }, { enabled: (s) => !plotOf(s)?.deeds.includes('shown'), why: () => 'Everybody has seen it' }),
      option('Ask a strong friend for a promise', 'They promise to defend you · the more they like you, the likelier', (s, c, d) => {
        const p = mine(s, d); if (!p || d.f === undefined) return OVER;
        const ok = nextRand(s) < patronOdds(s, d.f, p.by);
        s.stats[`plotask:${p.id}`] = s.tick;
        if (c.politics) c.politics.pc = clamp(c.politics.pc - 6, 0, 100);
        if (!ok) { addRelation(s, s.player, d.f, -2); return `${Land(s, d.f)} is deeply concerned. It says so three times, and then it has another call.`; }
        actGuarantee(s, d.f, c.id, true);
        logEvent(s, `${Land(s, d.f)} promises to defend you if you are attacked.`, 'diplo', [d.f, c.id, d.n], true, { big: true, story: `plot:${p.id}` });
        return `${Land(s, d.f)} says one sentence in public, and you can hear it land: “Whoever attacks them, attacks us.”`;
      }, {
        says: (s, _c, d) => (d.f === undefined ? 'Ask a strong friend for a promise' : `Ask ${land(s, d.f)} to promise you help`),
        tells: (s, _c, d) => (d.f === undefined ? 'They promise to defend you' : `Political capital −6 · they promise to defend you (${of10(patronOdds(s, d.f, d.n))}) · If not: relations with ${land(s, d.f)} −2`),
        enabled: (s) => { const p = plotOf(s), it = s.inbox.find((x) => x.id === 'plot_desk'); return !!p && it?.data.f !== undefined && s.stats[`plotask:${p.id}`] === undefined; },
        why: (s) => (plotOf(s) && s.stats[`plotask:${plotOf(s)!.id}`] !== undefined ? 'You have asked already' : 'No strong country likes you well enough'),
      }),
      option('Ask what it costs to be left alone', 'Costs 1.2% of GDP · they stay at home · stability −3 · nationalists −8 · relations with {n} +6 · for five years, everybody knows that you pay', (s, c, d) => {
        const p = mine(s, d); if (!p) return OVER;
        const A = s.countries[p.by], cash = 0.006 * c.eco.gdp;
        pay(s, c, 0.012); A.eco.cash += cash; stab(c, -3); sway(c, 'nationalists', -8); addRelation(s, s.player, d.n, 6);
        endPlot(s, 'bought');
        return 'It has a price, and a bank account, and even a name: “regional development”. The lorries go home. They will remember the way.';
      }, { enabled: canPay(0.012) }),
      option('Attack them first', 'It is war · readiness of the army of {n} −15% · reputation −4', (s, c, d) => {
        const p = mine(s, d), geo = geoRefGet(); if (!p || !geo) return OVER;
        s.stats[`cb:${c.id}>${p.by}`] = 1;
        const by = p.by, r = declareWar(s, geo, c.id, by, 'they had planned to attack first');
        if (!r.ok) return 'Your lawyers, your generals and your treaties all say the same thing: you cannot.';
        const M = s.countries[by].mil; M.readiness = clamp(M.readiness - 0.15, 0, 1); rep(c, -4);
        endPlot(s, 'war');
        return `Your guns open up an hour before theirs would have. Their lorries are still standing in rows, very neatly, full of diesel.`;
      }),
    ],
    // the minister has read the sum too
    advice: (s, _c, d, can) => {
      const p = mine(s, d), geo = geoRefGet(); if (!p || !geo) return null;
      const { list, total } = sums(s, geo, p), army = list.find((x) => x.k === 'army')?.v ?? 0;
      if (total < NEED) return null;
      if (can[0]) return { idx: 0, why: total + DEED.guard < NEED ? 'that alone would be enough to stop them' : 'it does the most, and if they still come we are ready' };
      if (can[1]) return { idx: 1, why: 'it costs no money, and they lose the surprise' };
      if (can[2]) return { idx: 2, why: 'we cannot do this alone' };
      if (army < -10 && can[4]) return { idx: 4, why: 'we are stronger, and they are not ready' };
      return can[3] ? { idx: 3, why: 'it is shameful, and cheaper than losing' } : null;
    },
    lapse: () => 'You read it, and put it back in its folder.',
  },
  {
    id: 'plot_hit', icon: '💥', title: 'Somebody is doing this', titled: (_s, _c, d) => HITS[(d.v ?? 0) % HITS.length].title, weight: 0, cooldown: 0, ttl: 8, eligible: () => null,
    text: (_s, _c, d) => `${HITS[(d.v ?? 0) % HITS.length].text(at(d))}${d.h === 2 ? ' It is the second time in a few months.' : d.h === 3 ? ' It is the third time, and people have begun to look at strangers.' : ''}`,
    options: [
      option('Find out who it was', 'Costs 0.2% of GDP · you learn who is behind it', (s, c, d) => {
        const p = mine(s, d); if (!p) return OVER;
        pay(s, c, 0.002);
        if (nextRand(s) < traceOdds(s, p)) { learn(s, p, 2); return 'It takes a receipt, a hotel bill and a very patient woman from the railway police. The file is on your desk.'; }
        return 'Every trail leads to the same car park, and ends there.';
      }, { enabled: canPay(0.002), tells: (s, _c, d) => { const p = mine(s, d); return `Costs 0.2% of GDP · you learn who is behind it (${of10(p ? traceOdds(s, p) : 0.5)})`; } }),
      option('Put guards on everything', 'Costs 0.3% of GDP · stability +2 · the next attack comes later', (s, c, d) => {
        const p = mine(s, d); if (!p) return OVER;
        pay(s, c, 0.003); stab(c, 2); p.go += 8;
        return 'There is a policeman beside every pylon now. They get cold, and people bring them soup.';
      }, { enabled: canPay(0.003) }),
      option('Repair it, and say that it was the wind', 'Liberals −2', (_s, c) => { sway(c, 'liberals', -2); return 'By evening the lights are on again. Nobody believes in the wind, but everybody is polite about it.'; }),
    ],
    lapse: () => 'The engineers repaired it without being asked.',
  },
  {
    id: 'plot_proof', icon: '🗂', title: 'It was {n}', weight: 0, cooldown: 0, ttl: 9, urgent: true, eligible: () => null,
    text: (s, _c, d) => `${proofOf(d).text(land(s, d.n))} They have done it to you ${(plotOf(s)?.hits ?? 1) > 1 ? 'more than once' : 'once'}, and they mean to do it again.`,
    options: [
      option('Show the proof to the whole world', 'The attacks stop · reputation +3 · relations with {n} −14 · reputation of {n} −8', (s, c, d) => {
        const p = mine(s, d); if (!p) return OVER;
        const A = s.countries[d.n]; A.reputation = clamp(A.reputation - 8, 0, 100); rep(c, 3); addRelation(s, s.player, d.n, -14);
        for (const x of s.countries) if (x.alive && x.id !== c.id && x.id !== d.n && getRelation(s, x.id, c.id) > 20) addRelation(s, x.id, d.n, -5);
        endPlot(s, 'caught');
        logEvent(s, `You show the world who cut your rails and pylons: ${land(s, d.n)}. ${proofOf(d).log}`, 'diplo', [c.id, d.n], true, { big: true });
        return proofOf(d).done[0];
      }),
      option('Do the same to them', '', (s, c, d) => {
        const p = mine(s, d); if (!p) return OVER;
        const A = s.countries[d.n];
        if (nextRand(s) < 0.6) { A.eco.damage = clamp(A.eco.damage + 0.015, 0, 1); A.eco.stability = clamp(A.eco.stability - 4, 0, 100); endPlot(s, 'stopped'); return proofOf(d).done[1]; }
        rep(c, -4); addRelation(s, s.player, d.n, -10); addGrudge(s, d.n, c.id, 'was caught trying to do damage in its country', 14); p.know = 1; p.go = s.tick + 6;
        return proofOf(d).done[2];
      }, { tells: () => 'They understand, and it stops (12 in 20): stability of {n} −4 · If not: reputation −4, relations with {n} −10, and it goes on' }),
      option('Let their ambassador see the file', '', (s, _c, d) => {
        const p = mine(s, d); if (!p) return OVER;
        if (nextRand(s) < 0.5) { endPlot(s, 'stopped'); addRelation(s, s.player, d.n, 6); return proofOf(d).done[3]; }
        p.know = 1; p.go = s.tick + 8;
        return proofOf(d).done[4];
      }, { tells: () => 'It stops, and nobody loses face (10 in 20): relations with {n} +6 · If not: they cover their tracks, and it goes on' }),
    ],
    lapse: (s, _c, d) => { const p = mine(s, d); if (p) { p.know = 1; p.go = s.tick + 6; } return 'The file lay on your desk until they had covered their tracks.'; },
  },
];
function lookOdds(s: GameState, p: Plot) { return clamp(0.4 + 2.2 * findOut(s, p), 0.45, 0.85); }
function traceOdds(s: GameState, p: Plot) { return clamp(0.3 + 2.2 * findOut(s, p) + 0.12 * ((p.hits ?? 1) - 1), 0.35, 0.85); }
