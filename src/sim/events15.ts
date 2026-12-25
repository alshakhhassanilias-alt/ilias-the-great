/**
 * Decisions born of stand-offs (standoff.ts): a demand made of you, the weeks before they decide, a quarrel between others, and
 * your own threat at the brink. Nothing in them is a gamble: the card shows the sum (ui/Quarrel.tsx) and every answer says
 * what it does to it (reckon.ts).
 */
import { inText, upperFirst } from './log';
import { canPay, pay, rep, type D, type EventDef } from './eventkit';
import { clamp } from './util';
import { giveWay, goCold, goToWar, refuse, settle, standoffById, type Standoff } from './standoff';
import { HALF, HALFWAY, PRICE, aimText, asIf, askText, marchAfter, marchSums, priceNote, sideWith, wayOut, yieldSums, type Weighed } from './reckon';
import { NEED } from './plots';
import { addArms } from './agency';
import { isMajor } from './drama';
import { addRelation, getRelation, guarantorsOf, hasAlliance, isAtWar } from './relations';
import { geoRefGet } from './geoRef';
import { strength } from './military';
import { placeName } from './places';
import { hintOf, type Fx } from './sitkit';
import type { GameState } from './types';

const nm = (s: GameState, id: number) => (id === s.player ? 'you' : s.countries[id] ? inText(s, id) : 'them');
const Nm = (s: GameState, id: number) => upperFirst(nm(s, id));
const over = 'The moment passed.';
const speaker = (s: GameState, _c: unknown, d: D) => { const id = d.from ?? d.b, C = s.countries[id]; return C?.leader ? { name: C.leader.name, role: `Leader of ${C.name}`, cid: id, kind: 'leader' as const } : null; };
const weeks = (n: number) => (n <= 1 ? 'a week' : `${n} weeks`);

/** What a number means on the day. */
const means = (s: GameState, k: Standoff, t: number) => {
  const w = wayOut(s, k, t);
  return w === 'war' ? 'it would attack' : w === 'half' ? 'it would not dare a war' : 'it would go home';
};
/** "Russia is 57 → 41 in 100 sure: it would not dare a war" */
const moves = (s: GameState, k: Standoff, x: Parameters<typeof marchAfter>[3]) => {
  const g = geoRefGet(); if (!g) return 'it counts in their sum';
  const now = marchSums(s, g, k).total, t = marchAfter(s, g, k, x);
  return `${nm(s, k.a)} is ${now} → ${t} in 100 sure (${means(s, k, t)})`;
};
/** The effects of giving all or half of it, as a hint. (Costs in these tables are written at twice the price: eventkit.ts.) */
const priceHint = (s: GameState, k: Standoff, half: boolean) => {
  const f: Fx = PRICE[k.ask?.k ?? 'words'][half ? 'half' : 'full'];
  return hintOf({ ...f, ...(f.cost ? { cost: f.cost * 2 } : {}) }, { note: [priceNote(s, k, half), half ? 'relations +14' : '', 'it ends here'].filter(Boolean).join(' · ') });
};
const affords = (s: GameState, k: Standoff | undefined, half: boolean) => { const f = k && PRICE[k.ask?.k ?? 'words'][half ? 'half' : 'full']; return !f?.cost || canPay(f.cost / 50)(s, s.countries[s.player]); };
const did = (k: Standoff, x: Weighed) => { (k.did ??= []).push(x); };
const done = (k: Standoff | undefined, what: Weighed['d'], by: number) => !!k?.did?.some((x) => x.d === what && x.by === by);
const DUG = -9, WORLD = -6, CALLED = 12;
/** Who is strong enough and likes you well enough to say in public that it would come? */
export function patronFor(s: GameState, k: Standoff): number | undefined {
  const A = strength(s.countries[k.a]);
  return s.countries.filter((x) => x.alive && x.id !== k.a && x.id !== k.b && (isMajor(s, x.id) || strength(x) > 0.6 * A) && strength(x) > 0.35 * A && !hasAlliance(s, x.id, k.b) && !guarantorsOf(s, k.b).includes(x.id) && !hasAlliance(s, x.id, k.a) && !isAtWar(s, x.id) && getRelation(s, x.id, k.b) >= 35 && getRelation(s, x.id, k.b) > getRelation(s, x.id, k.a) + 15)
    .sort((p, q) => strength(q) - strength(p) || p.id - q.id)[0]?.id;
}
/** You did something about it: the card comes back while there is time. */
const again = (s: GameState, k: Standoff) => { if (k.next - s.tick >= 4) k.again = s.tick + 2; };
const at = (s: GameState, d: D) => standoffById(s, d.k);
/** What the threatened player can still offer: half, as long as they are not sure of a war, and all of it after that. */
const halfDoes = (s: GameState, k: Standoff) => { const g = geoRefGet(); return !!g && wayOut(s, k, marchSums(s, g, k).total) !== 'war'; };
function offerIt(s: GameState, k: Standoff): string {
  if (halfDoes(s, k)) { settle(s, k, -1); return 'Two long nights in a hotel by the airport. In the morning there is a text that both of you can read out at home.'; }
  giveWay(s, k, k.b);
  return k.ask?.k === 'land' && k.ask.p !== undefined ? `The flag over ${placeName(k.ask.p)} comes down on a Thursday. Some people take it home with them.` : 'It is done by the evening. They thank you, and write down how quickly it went.';
}
const offerLabel = (s: GameState, d: D) => { const k = at(s, d); return k && !halfDoes(s, k) ? 'Give them what they want' : 'Offer them half'; };
const offerHint = (s: GameState, d: D) => { const k = at(s, d); return k ? `${halfDoes(s, k) ? 'They take it · ' : ''}${priceHint(s, k, halfDoes(s, k))}` : 'It ends here'; };

/** The same step of another quarrel in other words. */
const turn = (k: Standoff, ...told: string[]) => told[k.id % told.length];
export const EVENTS15: EventDef[] = [
  {
    id: 'standoff_demand', icon: '⚑', title: '{From} makes a demand', weight: 0, cooldown: 0, ttl: 8, urgent: true, eligible: () => null, speaker,
    titled: (s, _c, d) => { const k = at(s, d); return !k ? 'A demand' : k.ask?.k === 'land' && k.ask.p !== undefined ? `${Nm(s, k.a)} wants ${placeName(k.ask.p)}` : k.ask?.k === 'tribute' ? `${Nm(s, k.a)} wants to be paid` : `${Nm(s, k.a)} makes a demand`; },
    text: (s, _c, d) => { const k = at(s, d); if (!k) return over; const aim = aimText(s, k), when = k.quick ? 'within five weeks' : 'in three or four months';
      return turn(k, `${Nm(s, k.a)} wants ${askText(s, k)}. ${aim} Say no, and it will decide ${when}. On the day it adds up its reasons once more. Here they are.`,
        `The ambassador would not sit down, and read it from a sheet: ${nm(s, k.a)} wants ${askText(s, k)}. ${aim} After a no it decides ${when}. This is its sum today.`,
        `The letter has no greeting at the top. ${Nm(s, k.a)} wants ${askText(s, k)}. ${aim} Refuse, and it makes up its mind ${when}. These are the reasons it will count.`,
        `You heard it on television before you heard it from them: ${nm(s, k.a)} wants ${askText(s, k)}. ${aim} If you say no, it decides ${when}, by this sum.`); },
    options: [
      { label: 'Say no', hint: 'Relations −8 · both armies get ready · you still have time to change their sum', apply: (s, _c, d) => { const k = at(s, d); if (!k) return over; refuse(s, k); return 'Your answer is one word long. In the ministry they are already ordering maps.'; } },
      { label: 'Offer them half', hint: 'It ends here', says: (s, _c, d) => offerLabel(s, d), tells: (s, _c, d) => offerHint(s, d), enabled: (s) => { const it = s.inbox.find((x) => x.id === 'standoff_demand'), k = it && at(s, it.data); return affords(s, k, !!k && halfDoes(s, k)); }, apply: (s, _c, d) => { const k = at(s, d); return k ? offerIt(s, k) : over; } },
    ],
    advice: (s, _c, d, can) => {
      const k = at(s, d), g = geoRefGet(); if (!k || !g) return null;
      const t = marchSums(s, g, k).total, cheap = !['land', 'tribute', 'arms'].includes(k.ask?.k ?? 'words');
      return t < HALF ? { idx: 0, why: 'they would not dare it, and they know it' } : t >= NEED + 20 && cheap && can[1] ? { idx: 1, why: 'it costs little, and they mean it' } : { idx: 0, why: t >= NEED ? 'there is still time to change their minds' : 'they are not sure themselves' };
    },
    lapse: (s, _c, d) => { const k = at(s, d); if (!k) return over; refuse(s, k); return 'They took your silence for a no.'; },
  },
  {
    id: 'standoff_days', icon: '⚑', title: '{From} is about to decide', weight: 0, cooldown: 0, ttl: 8, urgent: true, eligible: () => null, speaker,
    titled: (s, _c, d) => { const k = at(s, d); return k ? `${Nm(s, k.a)} decides in ${weeks(k.next - s.tick)}` : 'The day has passed'; },
    text: (s, _c, d) => {
      const k = at(s, d), g = geoRefGet(); if (!k || !g) return over;
      const t = marchSums(s, g, k).total;
      const now = turn(k, `Its soldiers are at the border over ${k.about}. It still wants ${askText(s, k)}.`,
        `Its trains run at night, without lights, and all of them come your way. It is about ${k.about}, and it still wants ${askText(s, k)}.`,
        `They have put up field hospitals, and that is not something one does for a parade. Over ${k.about} it still wants ${askText(s, k)}.`,
        `Its soldiers have been told to write home. The quarrel is over ${k.about}, and it still wants ${askText(s, k)}.`);
      return `${now} ${t >= NEED ? `As things stand, it attacks. ${aimText(s, k)}` : t >= HALF ? 'As things stand, it does not dare a war, and closes its markets instead.' : 'As things stand, it is a bluff, and it goes home.'}`;
    },
    options: [
      {
        label: 'Dig in at the border', hint: 'Costs 0.4% of GDP · readiness +8%', enabled: (s, c) => canPay(0.004)(s, c) && !s.standoffs?.some((k) => k.b === s.player && done(k, 'dug', s.player)),
        tells: (s, _c, d) => { const k = at(s, d); return `Costs 0.4% of GDP · readiness +8%${k && !done(k, 'dug', s.player) ? ` · ${moves(s, k, { did: { d: 'dug', by: s.player, v: DUG }, ready: s.player })}` : ' · it is done'}`; },
        apply: (s, c, d) => { const k = at(s, d); if (!k) return over; pay(s, c, 0.004); c.mil.readiness = clamp(c.mil.readiness + 0.08, 0, 1); did(k, { d: 'dug', by: s.player, v: DUG }); again(s, k); return 'By the weekend there are trenches, and a field kitchen, and a priest. Their drones film all of it. That is what it is for.'; },
      },
      {
        label: 'Tell the whole world', hint: 'Political capital −6', enabled: (s, c) => (c.politics?.pc ?? 99) >= 6 && !s.standoffs?.some((k) => k.b === s.player && done(k, 'world', s.player)),
        tells: (s, _c, d) => { const k = at(s, d); return `Political capital −6${k && !done(k, 'world', s.player) ? ` · ${moves(s, k, { did: { d: 'world', by: s.player, v: WORLD } })}` : ' · it is done'}`; },
        apply: (s, c, d) => { const k = at(s, d); if (!k) return over; if (c.politics) c.politics.pc = clamp(c.politics.pc - 6, 0, 100); did(k, { d: 'world', by: s.player, v: WORLD }); again(s, k); return 'You read their demand aloud in the World Assembly, slowly, and hold up the map. Their ambassador looks at his shoes.'; },
      },
      {
        label: 'Ask a strong friend for a promise', hint: 'Political capital −8 · somebody promises to come',
        says: (s, _c, d) => { const k = at(s, d), x = k?.vow === undefined && k ? patronFor(s, k) : undefined; return x === undefined ? 'Ask a strong friend for a promise' : `Ask ${nm(s, x)} to stand by you`; },
        tells: (s, _c, d) => { const k = at(s, d), x = k && k.vow === undefined ? patronFor(s, k) : undefined; return k && x !== undefined ? `Political capital −8 · it says yes · ${moves(s, k, { promise: x })}` : 'No strong country likes you well enough'; },
        enabled: (s, c) => { const k = s.standoffs?.find((x) => x.b === s.player && x.stage === 3); return !!k && (c.politics?.pc ?? 99) >= 8 && k.vow === undefined && patronFor(s, k) !== undefined; },
        apply: (s, c, d) => {
          const k = at(s, d), x = k && patronFor(s, k); if (!k || x === undefined) return over;
          if (c.politics) c.politics.pc = clamp(c.politics.pc - 8, 0, 100);
          k.vow = x; s.guarantees.push(`${x}>${c.id}`); again(s, k);
          return `${Nm(s, x)} says one sentence in public: “Whoever attacks them, attacks us.” It is only for these weeks. For these weeks it is enough.`;
        },
      },
      { label: 'Offer them half', hint: 'It ends here', says: (s, _c, d) => offerLabel(s, d), tells: (s, _c, d) => offerHint(s, d), enabled: (s) => { const it = s.inbox.find((x) => x.id === 'standoff_days'), k = it && at(s, it.data); return affords(s, k, !!k && halfDoes(s, k)); }, apply: (s, _c, d) => { const k = at(s, d); return k ? offerIt(s, k) : over; } },
      { label: 'Wait for the day', hint: 'Nothing changes · their sum decides', tells: (s, _c, d) => { const k = at(s, d), g = geoRefGet(); return k && g ? `Nothing changes · as things stand, ${means(s, k, marchSums(s, g, k).total)}` : 'Nothing changes'; }, apply: () => 'You go home at the usual time, so that people can see you going home at the usual time.' },
    ],
    advice: (s, _c, d, can) => {
      const k = at(s, d), g = geoRefGet(); if (!k || !g) return null;
      const t = marchSums(s, g, k).total;
      if (t < HALF) return { idx: 4, why: 'they are bluffing, and it is cheaper to let them' };
      if (t < NEED) return { idx: 4, why: 'they will not dare it' };
      if (can[0]) return { idx: 0, why: t + DUG < NEED ? 'that alone would stop them' : 'it does the most, and if they still come we are ready' };
      if (can[2]) return { idx: 2, why: 'we cannot do this alone' };
      return can[1] ? { idx: 1, why: 'every point counts now' } : { idx: 3, why: 'they are coming, and we have done all we can' };
    },
    lapse: () => 'You read it, and put it back in its folder.',
  },
  {
    id: 'standoff_side', icon: '⚑', title: '{A} and {b} are close to war', weight: 0, cooldown: 0, ttl: 6, urgent: true, eligible: () => null,
    text: (s, _c, d) => {
      const k = at(s, d), g = geoRefGet(); if (!k || !g) return over;
      const n = Math.max(1, k.next - s.tick);
      const day = k.stage === 3 ? `In ${weeks(n)}` : 'In a few months';
      return turn(k, `${Nm(s, k.a)} wants ${askText(s, k)}. ${Nm(s, k.b)} has said no, and both have called up men. ${day} ${nm(s, k.a)} adds up its reasons and decides. ${aimText(s, k)} You are strong enough to change that sum.`,
        `Both ambassadors have asked to see you today, and neither wants to meet the other in the corridor. ${Nm(s, k.a)} wants ${askText(s, k)}, and ${nm(s, k.b)} will not hear of it. ${day} it comes to a decision. ${aimText(s, k)} What you do counts in the sum.`,
        `The airlines have stopped flying over ${nm(s, k.b)}. ${Nm(s, k.a)} wants ${askText(s, k)}, and has been told no. ${aimText(s, k)} ${day} it decides, and one strong country could still tip the scales. That is you.`);
    },
    options: [
      {
        label: 'Bring them to one table', hint: 'Costs 0.2% of GDP', enabled: canPay(0.002),
        tells: (s, _c, d) => { const k = at(s, d); return `Costs 0.2% of GDP · ${k ? moves(s, k, { did: { d: 'broker', by: s.player, v: -sideWith(s, k, s.player).talk } }) : 'it counts'} · if they settle: reputation +3, relations with both +8`; },
        apply: (s, c, d) => { const k = at(s, d); if (!k) return over; pay(s, c, 0.002); k.broker = s.player; k.did = [...(k.did ?? []).filter((x) => x.d !== 'broker'), { d: 'broker', by: s.player, v: -sideWith(s, k, s.player).talk }]; return 'They come, both of them, and complain about the hotel. It is the first thing they have agreed on in a year.'; },
      },
      {
        label: 'Send weapons to {b}', hint: 'Costs 0.3% of GDP', enabled: canPay(0.003),
        tells: (s, _c, d) => { const k = at(s, d); return `Costs 0.3% of GDP · relations with {b} +12 · with {a} −12 · ${k ? moves(s, k, { did: { d: 'armed', by: s.player, v: -sideWith(s, k, s.player).arms }, equip: k.b }) : 'it counts'}`; },
        apply: (s, c, d) => { const k = at(s, d); if (!k) return over; pay(s, c, 0.003); did(k, { d: 'armed', by: s.player, v: -sideWith(s, k, s.player).arms }); s.countries[k.b].mil.equipArmy *= 1.03; addRelation(s, s.player, k.b, 12); addRelation(s, s.player, k.a, -12); addArms(s, k.a, 0.05); return `The planes land at night and are gone by breakfast. ${Nm(s, k.b)} says nothing about them. ${Nm(s, k.a)} has counted them.`; },
      },
      {
        label: 'Promise to fight for {b}', hint: 'If {a} attacks, you must decide whether to keep your word',
        tells: (s, _c, d) => { const k = at(s, d); return `Relations with {b} +15 · with {a} −15 · ${k ? moves(s, k, { promise: s.player }) : 'it counts'} · if it attacks all the same, you must keep your word or break it`; },
        enabled: (s) => { const it = s.inbox.find((x) => x.id === 'standoff_side'), k = it && at(s, it.data); return !k || (k.vow === undefined && !hasAlliance(s, s.player, k.b) && !guarantorsOf(s, k.b).includes(s.player) && !hasAlliance(s, s.player, k.a)); },
        apply: (s, _c, d) => { const k = at(s, d); if (!k) return over; k.vow = s.player; s.guarantees.push(`${s.player}>${k.b}`); addRelation(s, s.player, k.b, 15); addRelation(s, s.player, k.a, -15); return 'You say it once, without notes. Afterwards the room is very quiet, and then all the telephones ring.'; },
      },
      {
        label: 'Back {a}', hint: 'Relations with {a} +12 · with {b} −12',
        tells: (s, _c, d) => { const k = at(s, d); return `Relations with {a} +12 · with {b} −12 · ${k && !k.backA.includes(s.player) ? moves(s, k, { backA: s.player }) : 'it counts'}`; },
        apply: (s, _c, d) => { const k = at(s, d); if (!k) return over; if (!k.backA.includes(s.player)) k.backA.push(s.player); addRelation(s, s.player, k.a, 12); addRelation(s, s.player, k.b, -12); addArms(s, k.b, 0.05); return `${Nm(s, k.a)} will not forget it. Neither will ${nm(s, k.b)}.`; },
      },
      { label: 'Stay out of it', hint: 'Nothing changes for you', apply: () => 'You call on both sides to show restraint. Everybody does.' },
    ],
    lapse: () => 'You said nothing, and both noticed.',
  },
  {
    id: 'standoff_brink', icon: '⚑', title: '{B} has not moved', weight: 0, cooldown: 0, ttl: 8, urgent: true, eligible: () => null, speaker,
    text: (s, _c, d) => { const k = at(s, d); return k ? `You wanted ${askText(s, k)}. ${Nm(s, k.b)} has said no twice. Your soldiers are at the border and everybody is watching. What it thinks is below: it gives in at ${NEED}, and at ${HALFWAY} it would agree to half. You started this. How does it end?` : over; },
    options: [
      { label: 'Go to war', hint: 'You attack, with a cause the world has heard', apply: (s, _c, d) => { const k = at(s, d), geo = geoRefGet(); if (!k || !geo) return over; const r = goToWar(s, geo, k); return r.ok ? 'The order goes out at four in the morning.' : (r.reason ?? over); } },
      {
        label: 'Take half', hint: 'Relations +14 · both armies go home',
        tells: (s, _c, d) => { const k = at(s, d), g = geoRefGet(); if (!k || !g) return 'Both armies go home'; const y = yieldSums(s, g, k).total; return y >= HALFWAY ? `They agree · relations +14 · ${[PRICE[k.ask?.k ?? 'words'].half.cost ? `they pay ${PRICE[k.ask!.k].half.cost}% of their GDP` : '', priceNote(s, k, true)].filter(Boolean).join(' · ') || 'half an apology'} · both armies go home` : `They would not agree: ${y} in 100, and it takes ${HALFWAY}`; },
        enabled: (s) => { const it = s.inbox.find((x) => x.id === 'standoff_brink'), k = it && at(s, it.data), g = geoRefGet(); return !k || !g || yieldSums(s, g, k).total >= HALFWAY; },
        apply: (s, _c, d) => { const k = at(s, d); if (!k) return over; settle(s, k, -1); return 'Neither of you gets what it asked for. Both of you call it a success.'; },
      },
      {
        label: 'Call up more men and ask again', hint: 'Costs 0.4% of GDP · readiness +8% · they think about it for three more weeks', enabled: (s, c) => canPay(0.004)(s, c) && !s.standoffs?.some((k) => k.a === s.player && done(k, 'called', s.player)),
        tells: (s, _c, d) => { const k = at(s, d), g = geoRefGet(), x: Weighed = { d: 'called', by: s.player, v: CALLED }; return `Costs 0.4% of GDP · readiness +8% · ${k && g && !done(k, 'called', s.player) ? `they are ${yieldSums(s, g, k).total} → ${asIf(s, { ready: s.player }, () => yieldSums(s, g, { ...k, did: [...(k.did ?? []), x] }).total)} in 100 ready to give in` : 'they have seen it already'} · they answer in three weeks`; },
        apply: (s, c, d) => { const k = at(s, d); if (!k) return over; pay(s, c, 0.004); c.mil.readiness = clamp(c.mil.readiness + 0.08, 0, 1); did(k, { d: 'called', by: s.player, v: CALLED }); delete k.asked; k.next = s.tick + 3; return 'The trains run all night. In their capital somebody buys the last tins of beans.'; },
      },
      { label: 'Close your markets and go home', hint: 'Sanctions on {b} · relations −4 · reputation −2', apply: (s, c, d) => { const k = at(s, d); if (!k) return over; rep(c, -2); goCold(s, k); return 'No war, and no deal. At the customs post they hang up a new sign, slightly crooked.'; } },
      { label: 'Back down', hint: 'Stability −4 · reputation −3 · next time they will remember it', apply: (s, _c, d) => { const k = at(s, d); if (!k) return over; giveWay(s, k, k.a); return 'The trains are taking the reservists home. Nobody plays the band.'; } },
    ],
    // whether you could win it is the other half of the question
    advice: (s, _c, d, can) => {
      const k = at(s, d), g = geoRefGet(); if (!k || !g) return null;
      if (can[1]) return { idx: 1, why: 'half without a war is more than most people get' };
      const army = marchSums(s, g, k).list.find((x) => x.k === 'army')?.v ?? 0, total = marchSums(s, g, k).total;
      if (can[2] && total > 25) return { idx: 2, why: 'they do not believe us yet, and this they would believe' };
      if (total >= NEED + 10 && army > 20) return { idx: 0, why: 'they have had their chance, and we are much stronger' };
      return { idx: 3, why: army < 0 ? 'they are stronger than we are, and this costs less than backing down' : 'a war would cost more than it brings, and this costs less than backing down' };
    },
    lapse: (s, _c, d) => { const k = at(s, d); if (!k) return over; giveWay(s, k, k.a); return 'You hesitated too long, and it looked like backing down.'; },
  },
];
