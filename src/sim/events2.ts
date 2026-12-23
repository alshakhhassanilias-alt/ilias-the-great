/**
 * Situational events: they only appear when the world state calls for them, name the real countries
 * involved, and their outcomes change relations, treaties, wars and territory — not just numbers.
 */
import { fmtMoney } from './util';
import { sway } from './domestic';
import { hash01 } from './rng';
import { Land, He, borderTown, capitalOf, folk, him, land, oneOf, town } from './cards';
import { addRec } from './minds';
import { addGrudge } from './leaders';
import { onEnterWar } from './warsupport';
import { crisisById, cushion } from './crises';
import { nextRand } from './rng';
import { clamp } from './util';
import { type EventDef, canPay, money, name, pay, rep, stab, type D } from './eventkit';
import {
  addRelation, alliesOf, areAtWar, enemiesOf, getRelation, isAtWar, partnersOf, sanctionLevel, warsOf,
} from './relations';
import { applyTreaty, imposeSanction, neighborsOf } from './diplomacy';
import { declareWar, makePeace, transferProvince, logEvent } from './war';
import { computeBlocs, finalizeResolution, tally } from './politics';
import { strength } from './military';
import type { GameState } from './types';

const top = (s: GameState, n: number) => [...s.countries].filter((c) => c.alive).sort((a, b) => b.eco.gdp - a.eco.gdp).slice(0, n);
const pick = <T>(s: GameState, a: T[]): T => a[Math.floor(nextRand(s) * a.length)];

export const EVENTS2: EventDef[] = [
  // ---------------------------------------------------------------- alliance & war
  {
    id: 'ally_attacked', icon: '🛡', title: '{Aggressor} has attacked {ally}', weight: 0, cooldown: 0, urgent: true, ttl: 16,
    lapse: (s, c, d) => { rep(c, -8); addRelation(s, c.id, d.ally, -20); addRec(s, c.id, 'betray', 0.8); return `${name(s, d.ally)} felt abandoned. Reputation −8.`; },
    eligible: () => null,
    text: (s, _c, d) => `${Land(s, d.aggressor)} crossed the border of ${land(s, d.ally)} this morning. You signed a treaty with them that covers exactly this. Their ambassador has been waiting in your corridor since six, and every other ally you have is watching.`,
    options: [
      { label: 'Keep your word: join the war', hint: 'You enter the war on their side · relations with {ally} +15 · reputation +3', apply: (s, c, d) => {
        const w = s.wars.find((x) => x.id === d.war);
        if (!w) return 'The war was over before your orders went out.';
        if (!w.defenders.includes(c.id) && !w.attackers.includes(c.id)) { w.defenders.push(c.id); w.startProvs[c.id] = c.provinces.length; onEnterWar(s, c, 'ally'); }
        addRelation(s, c.id, d.ally, 15); addRelation(s, c.id, d.aggressor, -30); rep(c, 3); addRec(s, c.id, 'loyal', 1);
        logEvent(s, `${c.name} joins the war on ${name(s, d.ally)}'s side against ${name(s, d.aggressor)}.`, 'war', [c.id, d.ally, d.aggressor], true);
        return 'You read the treaty out on television, all of it. Then you say: "So we are at war."';
      } },
      { label: 'Send weapons, not soldiers', hint: 'Costs 0.5% of GDP · relations with {ally} +10 · with {aggressor} −10', enabled: canPay(0.005), apply: (s, c, d) => {
        pay(s, c, 0.005); addRelation(s, c.id, d.ally, 10); addRelation(s, c.id, d.aggressor, -10);
        s.countries[d.ally].mil.equipArmy += 0.004 * c.eco.gdp; return 'The first shells are flown in overnight. They needed soldiers. They say thank you.';
      } },
      { label: 'Call for talks', hint: 'Reputation +2 · relations with both +2', apply: (s, c, d) => { rep(c, 2); addRelation(s, c.id, d.ally, 2); addRelation(s, c.id, d.aggressor, 2); return 'Both sides thank you for the thought and go on shooting.'; } },
      { label: 'Stay out of it', hint: 'Reputation −10 · relations with {ally} −25 · they may end the alliance', apply: (s, c, d) => {
        rep(c, -10); addRelation(s, c.id, d.ally, -25); addGrudge(s, d.ally, c.id, 'abandoned it when it was attacked', 25); addRec(s, c.id, 'betray', 1);
        if (nextRand(s) < 0.3) { const t = s.treaties[c.id < d.ally ? `${c.id}-${d.ally}` : `${d.ally}-${c.id}`]; if (t) t.alliance = false; return `${Land(s, d.ally)} has torn up the alliance. "We thought it was a treaty," their foreign minister says. "It was a photograph."`; }
        return `The ambassador leaves your corridor without a word. ${Land(s, d.ally)} will remember this.`;
      } },
    ],
  },
  {
    id: 'ultimatum', icon: '📜', title: '{From} gives you a week', weight: 0, cooldown: 0, urgent: true, ttl: 10,
    lapse: (s, c, d, geo) => {
      if (nextRand(s) < 0.35) { rep(c, 2); return `${name(s, d.from)} backed down. It was a bluff.`; }
      const r = declareWar(s, geo, d.from, c.id);
      return r.ok ? `${name(s, d.from)} took your silence as a refusal and declared war!` : 'They did not follow through.';
    },
    eligible: () => null,
    text: (s, c, d) => d.kind === 1
      ? `${Land(s, d.from)} wants a piece of your land, a border region, handed over within the week. Its tanks are already standing at the crossings with their engines warm.`
      : `${Land(s, d.from)} wants to be paid for leaving you alone: ${fmtMoney(0.015 * c.eco.gdp)}, within the week. It calls this a security contribution. Its army has been put on alert.`,
    options: [
      { label: 'Give them what they want', hint: 'No war · stability −6 · reputation −4', apply: (s, c, d, geo) => {
        if (d.kind === 1) {
          const from = new Set(s.countries[d.from].provinces);
          const cand = c.provinces.filter((p) => p !== c.capital && geo.adj[p].some((q) => from.has(q))).sort((a, b) => geo.provinces[a].w - geo.provinces[b].w)[0];
          if (cand === undefined) return 'They could not even reach the land they asked for. The demand is quietly dropped.';
          const nm = geo.provinces[cand].name;
          transferProvince(s, geo, cand, d.from);
          stab(c, -6); rep(c, -4); addRelation(s, c.id, d.from, 10);
          return `${nm} belongs to ${land(s, d.from)} now. People there wake up in another country.`;
        }
        pay(s, c, 0.015); stab(c, -3); rep(c, -2); addRelation(s, c.id, d.from, 8); return 'The money is sent. They thank you, and write down how quickly it came.';
      } },
      { label: 'Say no', hint: 'They back down (7 in 20) · If not: it is war', apply: (s, c, d, geo) => {
        if (nextRand(s) < 0.35) { rep(c, 4); stab(c, 2); return `The week ends. Nothing happens. ${Land(s, d.from)} says it was only an exercise.`; }
        const r = declareWar(s, geo, d.from, c.id);
        return r.ok ? `The week ends at midnight. At ten past, they cross the border. You are at war with ${land(s, d.from)}.` : 'The week ends, and they find a reason not to.';
      } },
      { label: 'Call your allies first', hint: 'Costs 0.1% of GDP · every ally makes them likelier to back down · or it is war', enabled: canPay(0.001), apply: (s, c, d, geo) => {
        pay(s, c, 0.001);
        const allies = alliesOf(s, c.id).length;
        const p = clamp(0.3 + 0.1 * Math.min(6, allies) + (c.mil.nuclear ? 0.2 : 0), 0.3, 0.9);
        for (const a of alliesOf(s, c.id)) addRelation(s, a, d.from, -8);
        if (nextRand(s) < p) { rep(c, 3); addRelation(s, c.id, d.from, -10); return `Your allies' ambassadors sit next to you on television. The tanks at the crossings turn round.`; }
        const r = declareWar(s, geo, d.from, c.id);
        return r.ok ? `They counted your friends, and came anyway. You are at war with ${land(s, d.from)}.` : 'They counted your friends, and thought again.';
      } },
    ],
  },
  {
    id: 'peace_conference', icon: '🕊', title: '{A} and {b} might talk', weight: 1.6, cooldown: 90,
    eligible: (s, c) => {
      if (c.reputation < 40) return null;
      const w = s.wars.find((x) => x.attackers[0] !== c.id && x.defenders[0] !== c.id && !x.attackers.includes(c.id) && !x.defenders.includes(c.id) && s.tick - x.start > 36 && s.countries[x.attackers[0]]?.alive && s.countries[x.defenders[0]]?.alive);
      return w ? { w: w.id, a: w.attackers[0], b: w.defenders[0] } : null;
    },
    text: (s, _c, d) => `${Land(s, d.a)} and ${land(s, d.b)} have been killing each other for months. Now both have said, separately and off the record, that they would come if somebody neutral offered a room. You are neutral, and you have rooms.`,
    options: [
      { label: 'Offer the room', hint: 'Costs 0.25% of GDP · they sign if they are tired enough and trust you: reputation +6', enabled: canPay(0.0025), apply: (s, c, d, geo) => {
        pay(s, c, 0.0025);
        const A = s.countries[d.a], B = s.countries[d.b];
        const p = clamp(0.25 + c.reputation / 250 + (A.mil.exhaustion + B.mil.exhaustion) * 0.4, 0.1, 0.9);
        if (nextRand(s) < p && s.wars.some((w) => w.id === d.w)) {
          makePeace(s, geo, d.a, d.b, { kind: 'status_quo' }); rep(c, 6); addRelation(s, c.id, d.a, 12); addRelation(s, c.id, d.b, 12);
          return `Four days, three walkouts, one signature each. ${Land(s, A.id)} and ${land(s, B.id)} stop shooting, and the paper is named after your capital.`;
        }
        addRelation(s, c.id, d.a, -2); addRelation(s, c.id, d.b, -2);
        return 'They came, they shouted, and they left by different doors. The room was very nice.';
      } },
      { label: 'Take the side of {b}', hint: 'Relations with {b} +10 · with {a} −10', apply: (s, c, d) => { addRelation(s, c.id, d.b, 10); addRelation(s, c.id, d.a, -10); return `You say who started it, by name. In ${land(s, d.b)} they play it on the radio every hour.`; } },
      { label: 'Leave it to others', hint: 'Nothing changes', apply: () => 'Somebody else offers a room, or nobody does.' },
    ],
  },
  {
    id: 'sanction_pressure', icon: '🧾', title: '{L} wants you to punish {t}', weight: 1.4, cooldown: 100,
    eligible: (s, c) => {
      const { blocs } = computeBlocs(s);
      for (const b of blocs) {
        const L = b.leader;
        if (L === c.id || getRelation(s, c.id, L) < 15) continue;
        const t = s.countries.find((x) => x.alive && x.id !== c.id && sanctionLevel(s, L, x.id) > 0 && sanctionLevel(s, c.id, x.id) === 0);
        if (t) return { l: L, t: t.id };
      }
      return null;
    },
    text: (s, _c, d) => `${Land(s, d.l)} is going from capital to capital with a list of sanctions against ${land(s, d.t)}, and today it is your turn. Your firms sell there. "We will remember who helped," says the envoy, and leaves the other half unsaid.`,
    options: [
      { label: 'Join the sanctions', hint: 'Relations with {l} +10 · trade with {t} is cut · {t} turns against you', apply: (s, c, d) => { imposeSanction(s, c.id, d.t, 1); addRelation(s, c.id, d.l, 10); return `Your exporters read it in the paper. ${Land(s, d.t)} cancels their orders by fax.`; } },
      { label: 'Refuse', hint: 'Relations with {l} −8 · your trade goes on', apply: (s, c, d) => { addRelation(s, c.id, d.l, -8); return 'The envoy finishes the coffee and moves on to the next capital.'; } },
      { label: 'Sign something softer', hint: 'Relations with {l} −2 · reputation +2', apply: (s, c, d) => { rep(c, 2); addRelation(s, c.id, d.l, -2); return `A statement of concern, in four languages. Everybody can live with it, including ${land(s, d.t)}.`; } },
    ],
  },
  {
    id: 'arms_race', icon: '🚀', title: '{N} is out-arming you', weight: 1.3, cooldown: 100,
    eligible: (s, c, geo) => {
      const n = neighborsOf(s, geo, c.id).filter((x) => getRelation(s, c.id, x) < 20 && strength(s.countries[x]) > 1.4 * strength(c));
      return n.length ? { n: pick(s, n) } : null;
    },
    text: (s, _c, d) => `${Land(s, d.n)} held a parade last week, and your generals counted: for each of your tanks they now have more than one, and newer. "I am not saying they will come," says the chief of staff. "I am saying we could not stop them."`,
    options: [
      { label: 'Arm as fast as they do', hint: 'Defence budget +0.4% of GDP every year · readiness +5% · relations −5', apply: (s, c, d) => { c.budget.military = Math.min(0.25, c.budget.military + 0.004); c.mil.readiness = clamp(c.mil.readiness + 0.05, 0, 1); addRelation(s, c.id, d.n, -5); return 'The factories take on a night shift. So do theirs.'; } },
      { label: 'Look for an ally', hint: 'Your friendliest partner decides · an alliance: political capital +4', apply: (s, c, d, geo) => {
        const cand = s.countries.filter((x) => x.alive && x.id !== c.id && x.id !== d.n && getRelation(s, c.id, x.id) > 25 && strength(x) > strength(c)).sort((a, b) => getRelation(s, c.id, b.id) - getRelation(s, c.id, a.id))[0];
        if (!cand) return 'You asked around. Everyone was very sorry.';
        const t = s.treaties[c.id < cand.id ? `${c.id}-${cand.id}` : `${cand.id}-${c.id}`];
        if (t?.alliance) return `You already have an alliance with ${land(s, cand.id)}. They promise, again, to honour it.`;
        if (getRelation(s, cand.id, d.n) < 0 || nextRand(s) < 0.6) { applyTreaty(s, c.id, cand.id, 'alliance'); return `${Land(s, cand.id)} signs. From today an attack on one of you is an attack on both.`; }
        void geo; return `${Land(s, cand.id)} says no, kindly. It does not want to give ${land(s, d.n)} ideas.`;
      } },
      { label: 'Talk to them', hint: 'Relations +8 · stability −1 · military −4', apply: (s, c, d) => { sway(c, 'military', -4); addRelation(s, c.id, d.n, 8); stab(c, -1); return 'Two foreign ministers walk round a lake. The parades get a little smaller.'; } },
      { label: 'Do nothing', hint: 'Relations −2 · they may take it as an invitation', apply: (s, c, d) => { addRelation(s, c.id, d.n, -2); return 'The chief of staff asks for that in writing, and gets it.'; } },
    ],
  },
  {
    id: 'energy_deal', icon: '⛽', title: 'Cheap gas from {from}', weight: 1.2, cooldown: 220,
    eligible: (s, c) => {
      if (c.eco.energyCap > c.eco.energyDemand * 0.95) return null;
      const exp = partnersOf(s, c.id, 'trade').filter((x) => s.countries[x].eco.energyCap > s.countries[x].eco.energyDemand * 1.3 && getRelation(s, c.id, x) > 0);
      return exp.length ? { from: pick(s, exp) } : null;
    },
    text: (s, _c, d) => `${Land(s, d.from)} offers gas and oil for ten years at a price nobody else can match. It would end your shortages this winter. It would also put their hand on your tap.`,
    options: [
      { label: 'Sign for ten years', hint: 'Energy supply +4% · relations +10 · one day they may use it against you', apply: (s, c, d) => {
        c.eco.energyCap *= 1.04; addRelation(s, c.id, d.from, 10);
        s.scheduled.push({ tick: s.tick + 70 + Math.floor(nextRand(s) * 60), id: 'pipeline', data: { from: d.from } });
        return 'The valve is opened on television, with one big red wheel. It turns easily, in either direction.';
      } },
      { label: 'Buy from five others instead', hint: 'Costs 0.6% of GDP · energy capacity +2.5%', enabled: canPay(0.006), apply: (s, c) => { pay(s, c, 0.006); c.eco.energyCap *= 1.025; return 'Five contracts, five prices, all higher. No single phone call can switch you off.'; } },
      { label: 'Say no', hint: 'Nothing changes · the shortage stays', apply: () => 'They leave the offer on the table and their number next to it.' },
    ],
  },
  {
    id: 'pipeline_cutoff', icon: '🔧', title: '{From} has its hand on the tap', weight: 0, cooldown: 0,
    eligible: () => null,
    text: (s, _c, d) => `"Maintenance," says ${land(s, d.from)}. The pressure in the pipeline has been falling for three days, and their ambassador would like to talk about your recent policies. This is the contract you signed when times were better.`,
    options: [
      { label: 'Pay more', hint: 'Costs 0.8% of GDP · relations +4 · reputation −2', enabled: canPay(0.008), apply: (s, c, d) => { rep(c, -2); pay(s, c, 0.008); addRelation(s, c.id, d.from, 4); return 'The maintenance is finished within the hour.'; } },
      { label: 'Hit back with sanctions', hint: 'Energy supply −5% · stability −2 · nationalists +8', apply: (s, c, d) => { sway(c, 'nationalists', 8); c.eco.energyCap *= 0.95; imposeSanction(s, c.id, d.from, 1); stab(c, -2); return 'The pipe goes quiet. You sit in your coat on television and say that you would rather be cold.'; } },
      { label: 'Ask your allies for fuel', hint: 'Relations with allies +3 · with {from} −6 · energy supply +1%', apply: (s, c, d) => { for (const a of alliesOf(s, c.id)) addRelation(s, c.id, a, 3); c.eco.energyCap *= 1.01; addRelation(s, c.id, d.from, -6); return 'Tankers change course on the open sea. It is dearer, and it is not theirs.'; } },
      { label: 'Sit it out', hint: 'Energy supply −4% · stability −3', apply: (_s, c) => { c.eco.energyCap *= 0.96; stab(c, -3); return 'The schools close at noon to save heat. People have started to collect wood in the parks.'; } },
    ],
  },
  {
    id: 'pipeline_bonus', icon: '🔧', title: '{From} offers twice the gas', weight: 0, cooldown: 0,
    eligible: () => null,
    text: (s, _c, d) => `Things are good with ${land(s, d.from)}, and they want you to know it: twice the gas, the same price, starting this month. Your energy minister is delighted. Your security adviser asks what happens when things are not good.`,
    options: [
      { label: 'Take it', hint: 'Energy supply +3% · relations +5 · you depend on them more', apply: (s, c, d) => { c.eco.energyCap *= 1.03; addRelation(s, c.id, d.from, 5); return 'Factories that were working half days go back to full ones.'; } },
      { label: 'Leave it as it is', hint: 'Nothing changes', apply: () => 'You thank them warmly. The pipe stays the size it was.' },
    ],
  },
  {
    id: 'spy_scandal', icon: '🕵', title: 'Spies from {x} in your ministries', weight: 1.1, cooldown: 110,
    eligible: (s, c) => {
      const c2 = s.countries.filter((x) => x.alive && x.id !== c.id && getRelation(s, c.id, x.id) < 15 && x.eco.gdp > c.eco.gdp * 0.1);
      return c2.length ? { x: pick(s, c2).id } : null;
    },
    text: (s, _c, d) => `For two years somebody has been photocopying your defence plans at night. Now you know who: three people in two ministries, paid by ${land(s, d.x)}. They do not know yet that you know.`,
    options: [
      { label: 'Send their diplomats home', hint: 'Relations −12 · stability +1', apply: (s, c, d) => { addRelation(s, c.id, d.x, -12); stab(c, 1); return 'Eleven diplomats have forty-eight hours. Yours will be on the same plane, coming the other way.'; } },
      { label: 'Show the world the evidence', hint: 'Relations −20 · reputation +3 · their enemies warm to you', apply: (s, c, d) => { addRelation(s, c.id, d.x, -20); rep(c, 3); for (const z of s.countries) if (z.alive && z.id !== c.id && z.id !== d.x && getRelation(s, z.id, d.x) < -25) addRelation(s, z.id, c.id, 3); return `Photographs, bank slips, a hollow umbrella. For a week the world laughs at ${land(s, d.x)}.`; } },
      { label: 'Feed them false plans', hint: 'Intelligence +3 points · relations −3', apply: (s, c, d) => { c.mil.intel = clamp(c.mil.intel + 0.03, 0, 1); addRelation(s, c.id, d.x, -3); return 'The photocopier keeps running at night. What it copies is now written by you.'; } },
      { label: 'Keep it quiet', hint: 'Relations −3', apply: (s, c, d) => { addRelation(s, c.id, d.x, -3); return 'One phone call, one apology that was not called an apology. Three desks are empty on Monday.'; } },
    ],
  },
  {
    id: 'summit_invite', icon: '🏛', title: '{A} or {b}?', weight: 1, cooldown: 140,
    eligible: (s, c) => {
      const t = top(s, 10).filter((x) => x.id !== c.id);
      for (let i = 0; i < t.length; i++) for (let j = i + 1; j < t.length; j++) if (getRelation(s, t[i].id, t[j].id) < -10) return { a: t[i].id, b: t[j].id };
      return null;
    },
    text: (s, _c, d) => `At the summit in three weeks there will be two groups in the photograph: the friends of ${land(s, d.a)} and the friends of ${land(s, d.b)}. Both have called you this week. Both asked where you will be standing.`,
    options: [
      { label: 'Stand with {a}', hint: 'Relations with {a} +10 · with {b} −10', apply: (s, c, d) => { addRelation(s, c.id, d.a, 10); addRelation(s, c.id, d.b, -10); return `Second row, left of the flag. ${Land(s, d.b)} has a good view of it.`; } },
      { label: 'Stand with {b}', hint: 'Relations with {b} +10 · with {a} −10', apply: (s, c, d) => { addRelation(s, c.id, d.b, 10); addRelation(s, c.id, d.a, -10); return `Second row, right of the flag. ${Land(s, d.a)} has a good view of it.`; } },
      { label: 'Stand in the middle', hint: 'Reputation +4 · relations with both +3 · nationalists −4', apply: (s, c, d) => { sway(c, 'nationalists', -4); rep(c, 4); addRelation(s, c.id, d.a, 3); addRelation(s, c.id, d.b, 3); return 'You spend the summit carrying messages between two hotel floors. By the end, both sides save you a chair.'; } },
    ],
  },
  {
    id: 'coup_in_ally', icon: '🪖', title: 'Soldiers in the palace of {a}', weight: 1, cooldown: 140,
    eligible: (s, c) => { const a = alliesOf(s, c.id).find((x) => s.countries[x].eco.stability < 38); return a !== undefined ? { a } : null; },
    text: (s, _c, d) => `Soldiers have taken the television tower and half the ministries in ${land(s, d.a)}, your ally. The head of its government is calling from somebody's kitchen, and wants to know if you still recognise the voice.`,
    options: [
      { label: 'Back the government', hint: 'Costs 0.3% of GDP · relations +12 · their country steadies', enabled: canPay(0.003), apply: (s, c, d) => { pay(s, c, 0.003); s.countries[d.a].eco.stability = Math.min(100, s.countries[d.a].eco.stability + 8); addRelation(s, c.id, d.a, 12); return 'Your statement comes out first, your plane a few hours later. By morning the tower is broadcasting the weather again.'; } },
      { label: 'Deal with the officers', hint: 'Relations −15 · reputation −3', apply: (s, c, d) => { addRelation(s, c.id, d.a, -15); rep(c, -3); return 'You send congratulations to a man whose name you had to look up.'; } },
      { label: 'End the alliance', hint: 'The alliance ends · reputation −4', apply: (s, c, d) => { const t = s.treaties[c.id < d.a ? `${c.id}-${d.a}` : `${d.a}-${c.id}`]; if (t) t.alliance = false; rep(c, -4); return 'You let the treaty go. There is nobody at the other end to object.'; } },
    ],
  },
  {
    id: 'defector', icon: '🧳', title: 'A general from {x} with a suitcase', weight: 0.9, cooldown: 180,
    eligible: (s, c) => { const x = s.countries.filter((y) => y.alive && y.id !== c.id && getRelation(s, c.id, y.id) < 0 && y.mil.troops > 20000); return x.length ? { x: pick(s, x).id } : null; },
    text: (s, _c, d) => `A general from ${land(s, d.x)} walked across the border with a suitcase and a teenage daughter. In the suitcase are their war plans. He wants a house, a new name and a school for her. They want him back.`,
    options: [
      { label: 'Keep him, and read everything', hint: 'Intelligence +5 points · relations −15', apply: (s, c, d) => { c.mil.intel = clamp(c.mil.intel + 0.05, 0, 1); addRelation(s, c.id, d.x, -15); return 'It takes your officers nine days to read it. Two of them come out pale.'; } },
      { label: 'Share the plans with your allies', hint: 'Relations with allies +5 · with {x} −10 · reputation +1', apply: (s, c, d) => { for (const a of alliesOf(s, c.id)) addRelation(s, c.id, a, 5); addRelation(s, c.id, d.x, -10); rep(c, 1); return 'Copies go out by courier. Your allies call back with better questions than you had.'; } },
      { label: 'Send him back', hint: 'Relations +8 · reputation −2 · liberals −5', apply: (s, c, d) => { sway(c, 'liberals', -5); addRelation(s, c.id, d.x, 8); rep(c, -2); return 'He is driven to the bridge at dawn. His daughter stays. Nobody tells her why.'; } },
    ],
  },
  {
    id: 'trade_war', icon: '📦', title: '{X} threatens a tariff', weight: 1.2, cooldown: 120,
    eligible: (s, c) => { const p = partnersOf(s, c.id, 'trade').filter((x) => s.countries[x].eco.gdp > c.eco.gdp * 0.8); return p.length ? { x: pick(s, p) } : null; },
    text: (s, c, d) => `Open your markets by the end of the month, says ${land(s, d.x)}, or everything you sell there costs a quarter more. In ${town(s, c, 'trade_war')} a furniture factory with nine hundred workers sells to nobody else.`,
    options: [
      { label: 'Open your markets', hint: 'Relations +6 · stability −1 · industrial capital −0.3% · unions −4', apply: (s, c, d) => { sway(c, 'labour', -4); addRelation(s, c.id, d.x, 6); stab(c, -1); c.eco.capital *= 0.997; return 'Their goods arrive the same week, cheaper than yours. The furniture factory keeps its customer.'; } },
      { label: 'Hit back with your own tariff', hint: 'Relations −10 · domestic trade +1% · nationalists +5', apply: (s, c, d) => { sway(c, 'nationalists', 5); addRelation(s, c.id, d.x, -10); c.eco.tradeBase *= 1.01; return 'They tax your chairs. You tax their cars. The factory switches to coffins, which nobody taxes.'; } },
      { label: 'Send someone clever', hint: 'Costs 0.1% of GDP · the tariff is dropped (1 in 2): relations +4 · If not: relations −4', enabled: canPay(0.001), apply: (s, c, d) => { pay(s, c, 0.001); if (nextRand(s) < 0.5) { addRelation(s, c.id, d.x, 4); return 'Three dinners and a face-saving sentence. The tariff is "postponed", which means dead.'; } addRelation(s, c.id, d.x, -4); return 'They ate the dinners and signed nothing.'; } },
    ],
  },
  {
    id: 'nuclear_scare', icon: '☢', title: 'A rocket from {x}', weight: 0.8, cooldown: 200,
    eligible: (s, c) => { const x = s.countries.filter((y) => y.alive && y.id !== c.id && y.mil.nuclear && getRelation(s, c.id, y.id) < 10); return x.length ? { x: pick(s, x).id } : null; },
    text: (s, c, d) => `At 6:14 this morning ${land(s, d.x)} fired a long-range missile over open sea. It can carry a nuclear warhead, and from there it could reach ${capitalOf(c)} in eleven minutes. Schools are asking whether to open.`,
    options: [
      { label: 'Propose arms talks', hint: 'Reputation +3 · relations +3 · military −3', apply: (s, c, d) => { sway(c, 'military', -3); rep(c, 3); addRelation(s, c.id, d.x, 3); return 'You invite everybody who owns such a rocket. Some of them say they will think about it.'; } },
      { label: 'Build up air defence', hint: 'Costs 0.4% of GDP · readiness +5%', enabled: canPay(0.004), apply: (s, c) => { pay(s, c, 0.004); c.mil.readiness = clamp(c.mil.readiness + 0.05, 0, 1); c.mil.equipAir *= 1.01; return 'New launchers stand on the hill where people used to walk their dogs.'; } },
      { label: 'Ask your strongest ally for cover', hint: 'Relations with that ally +8 · no use if you have none', apply: (s, c) => { const a = alliesOf(s, c.id).sort((x, y) => s.countries[y].eco.gdp - s.countries[x].eco.gdp)[0]; if (a === undefined) { stab(c, -1); return 'There was nobody to ask. The country noticed. Stability −1.'; } addRelation(s, c.id, a, 8); return `${Land(s, a)} says it in one sentence: an attack on you is an attack on them.`; } },
    ],
  },
  {
    id: 'proxy_support', icon: '🎯', title: 'Rebels from {x} at your door', weight: 0.8, cooldown: 200,
    eligible: (s, c) => { const x = s.countries.filter((y) => y.alive && y.id !== c.id && getRelation(s, c.id, y.id) < -25 && y.eco.stability < 55); return x.length ? { x: pick(s, x).id } : null; },
    text: (s, c, d) => `Three men from the mountains of ${land(s, d.x)} are sitting in a hotel in ${capitalOf(c)}. They have four thousand fighters, a flag and no ammunition. They say their enemy is your enemy. They are not wrong.`,
    options: [
      { label: 'Give them what they need', hint: 'Costs 0.3% of GDP · their country is shaken · relations −20 · reputation −3', enabled: canPay(0.003), apply: (s, c, d) => { pay(s, c, 0.003); s.countries[d.x].eco.stability = Math.max(0, s.countries[d.x].eco.stability - 10); addRelation(s, c.id, d.x, -20); rep(c, -3); return 'Lorries without number plates, once a week. In the mountains it gets louder.'; } },
      { label: 'Send them home', hint: 'Reputation +1', apply: (_s, c) => { rep(c, 1); return 'You pay for the hotel, and nothing else.'; } },
    ],
  },
  {
    id: 'humanitarian', icon: '🏥', title: '{X} asks for help', weight: 1, cooldown: 100,
    eligible: (s, c) => { const x = s.countries.filter((y) => y.alive && y.id !== c.id && (isAtWar(s, y.id) || y.eco.foodUnmet > 0.08) && y.eco.gdp < c.eco.gdp); return x.length ? { x: pick(s, x).id } : null; },
    text: (s, _c, d) => `${Land(s, d.x)} has run out of nearly everything: flour, antibiotics, fuel for the hospital generators. Its government has written to every country in the world. The letter to you was written by hand.`,
    options: [
      { label: 'Fill the ships', hint: 'Costs 0.4% of GDP · relations +12 · reputation +4', enabled: canPay(0.004), apply: (s, c, d) => { pay(s, c, 0.004); s.countries[d.x].eco.cash += 0.004 * c.eco.gdp; s.countries[d.x].eco.stability += 3; addRelation(s, c.id, d.x, 12); rep(c, 4); return 'Two ships, eleven thousand tonnes. A child in a harbour waves a paper flag, and it is yours.'; } },
      { label: 'Send one plane', hint: 'Costs 0.1% of GDP · relations +4 · reputation +1', enabled: canPay(0.001), apply: (s, c, d) => { pay(s, c, 0.001); addRelation(s, c.id, d.x, 4); rep(c, 1); return 'One plane of medicine. It is used up in four days, and it was not nothing.'; } },
      { label: 'Do not answer', hint: 'Nothing changes', apply: () => 'The letter goes into a folder with the others.' },
    ],
  },
  // ---------------------------------------------------------------- domestic variety
  {
    id: 'pandemic', icon: '🦠', title: 'The wards are filling up', weight: 0.6, cooldown: 400,
    eligible: () => ({}),
    text: (s, c) => `A new lung fever came in through the airport eleven days ago. There are now ${900 + Math.floor(hash01('pan', s.settings.seed, s.eventCooldown.pandemic ?? 0) * 900)} cases, a third of them in ${town(s, c, 'pandemic')}. The doctors say you have about a week in which a decision still helps.`,
    options: [
      { label: 'Close everything', hint: 'Costs 0.8% of GDP · output falls for a while · stability −2 · business −6', enabled: canPay(0.008), apply: (s, c) => { sway(c, 'business', -6); pay(s, c, 0.008); c.eco.damage = Math.min(1, c.eco.damage + 0.03); stab(c, -2); return 'Five weeks of empty streets. The wards stop filling, and the shops start failing.'; } },
      { label: 'Test, trace, keep schools open', hint: 'Costs 0.3% of GDP · stability −1 · population −0.1%', enabled: canPay(0.003), apply: (s, c) => { pay(s, c, 0.003); c.eco.pop *= 0.999; stab(c, -1); return 'It mostly works. "Mostly" is a hard word to say to some families.'; } },
      { label: 'Keep the country open', hint: 'Population −0.4% · stability −4 · reputation −2 · business +5', apply: (_s, c) => { sway(c, 'business', 5); c.eco.pop *= 0.996; stab(c, -4); rep(c, -2); return 'Work goes on. So do the funerals, two and three a day in small towns.'; } },
    ],
  },
  {
    id: 'cyberattack', icon: '💻', title: '{X} switched off your banks', weight: 0.9, cooldown: 160,
    eligible: (s, c) => { const x = s.countries.filter((y) => y.alive && y.id !== c.id && getRelation(s, c.id, y.id) < 0 && y.mil.intel > 0.4); return x.length ? { x: pick(s, x).id } : null; },
    text: (s, c, d) => `At noon the card machines stopped. At one the lights went out in ${town(s, c, 'cyberattack')}. Your engineers have followed the attack to an office building in ${land(s, d.x)} with a government car park.`,
    options: [
      { label: 'Rebuild it so it cannot happen twice', hint: 'Costs 0.5% of GDP · infrastructure +1 · intelligence +2 points', enabled: canPay(0.005), apply: (s, c) => { pay(s, c, 0.005); c.eco.infra = clamp(c.eco.infra + 1, 5, 100); c.mil.intel = clamp(c.mil.intel + 0.02, 0, 1); return 'It takes a summer. The new system is ugly, slow and very hard to break.'; } },
      { label: 'Name them in front of everyone', hint: 'Relations −15 · reputation +2', apply: (s, c, d) => { addRelation(s, c.id, d.x, -15); rep(c, 2); return 'You show the building, the floor and the window. They say it is a dental practice.'; } },
      { label: 'Do the same to them', hint: 'Relations −10 · their infrastructure −3', apply: (s, c, d) => { s.countries[d.x].eco.infra = Math.max(5, s.countries[d.x].eco.infra - 3); addRelation(s, c.id, d.x, -10); return 'The next evening their capital sits in the dark for six hours. Nobody claims it. Nobody needs to.'; } },
    ],
  },
  {
    id: 'housing', icon: '🏠', title: 'Nobody can pay the rent', weight: 0.9, cooldown: 200,
    eligible: (_s, c) => (c.eco.gdp / c.eco.pop > 8000 ? {} : null),
    text: (_s, c) => `A one-room flat in ${capitalOf(c)} now costs two thirds of a teacher's pay. Last night four hundred students moved into an empty office tower and hung a banner from the ninth floor: WE LIVE HERE NOW.`,
    options: [
      { label: 'Build, everywhere, now', hint: 'Costs 1% of GDP · stability +4 · industrial capital +0.3%', enabled: canPay(0.01), apply: (s, c) => { pay(s, c, 0.01); stab(c, 4); c.eco.capital *= 1.003; return 'Cranes on every horizon. The first keys are handed out before the paint is dry.'; } },
      { label: 'Freeze the rents', hint: 'Stability +3 · productivity −0.1% · business −6 · unions +4', apply: (_s, c) => { sway(c, 'business', -6); sway(c, 'labour', 4); stab(c, 3); c.eco.tfp *= 0.999; return 'Rents stop. So does building. The queue for a flat now has a number system.'; } },
      { label: 'Clear the tower', hint: 'Stability −3 · liberals −4 · business +4', apply: (_s, c) => { sway(c, 'liberals', -4); sway(c, 'business', 4); stab(c, -3); return 'The police are gentle, and the cameras are there. The rents go up again in autumn.'; } },
    ],
  },
  {
    id: 'pension', icon: '👴', title: 'Too few workers, too many pensions', weight: 0.9, cooldown: 220,
    eligible: (_s, c) => (c.eco.gdp / c.eco.pop > 6000 ? {} : null),
    text: () => 'When the pension law was written, five people worked for every pensioner. Today it is not quite three. The fund runs dry in six years, says a report that your own party asked you not to publish.',
    options: [
      { label: 'Everyone works two years longer', hint: 'Stability −5 · workforce +0.4% · the budget saves every year · unions −8', apply: (_s, c) => { sway(c, 'labour', -8); stab(c, -5); c.eco.laborForce *= 1.004; c.budget.social = Math.max(0, c.budget.social - 0.004); return 'A roofer of sixty-one asks you on live television if you have ever carried tiles. You have not.'; } },
      { label: 'Take more from wages', hint: 'Income tax +1.5 points · stability −2 · business −3', apply: (_s, c) => { sway(c, 'business', -3); c.budget.taxIncome = Math.min(0.7, c.budget.taxIncome + 0.015); stab(c, -2); return 'The fund is safe for a generation. The generation that pays for it is not amused.'; } },
      { label: 'Borrow, and say nothing', hint: 'Debt +1.5% of GDP · stability +1', apply: (_s, c) => { c.eco.debt += 0.015 * c.eco.gdp; stab(c, 1); return 'The report goes into a drawer. The drawer is getting full.'; } },
    ],
  },
  {
    id: 'bank_run', icon: '🏦', title: 'Queues outside two banks', weight: 0.7, cooldown: 260,
    eligible: (_s, c) => (c.eco.debt / c.eco.gdp > 0.8 || c.eco.inflation > 0.1 ? {} : null),
    text: (s, c) => `It began with a rumour in ${town(s, c, 'bank_run')}. By noon there were queues outside every branch of the two biggest banks, with folding chairs. They have cash until Thursday.`,
    options: [
      { label: 'Save both banks', hint: 'Costs 2% of GDP · stability +3 · unions −5', enabled: canPay(0.02), apply: (s, c) => { sway(c, 'labour', -5); pay(s, c, 0.02); stab(c, 3); return 'You read out one sentence with a very large number in it. The chairs are folded up by evening.'; } },
      { label: 'Save the savers, not the banks', hint: 'Costs 0.7% of GDP · output falls for a while · business −5', enabled: canPay(0.007), apply: (s, c) => { sway(c, 'business', -5); pay(s, c, 0.007); c.eco.damage = Math.min(1, c.eco.damage + 0.02); return 'Every account is paid out. The names over the doors come down the same week.'; } },
      { label: 'Let them fall', hint: 'Stability −6 · unemployment +1.5 points · nothing to pay', apply: (_s, c) => { stab(c, -6); c.eco.unemployment += 0.015; return 'On Thursday the doors stay shut. A man sits on the steps all day with his savings book open.'; } },
    ],
  },
  {
    id: 'olympics', icon: '🏟', title: 'The Games could come here', weight: 0.5, cooldown: 600,
    eligible: (s, c) => (c.eco.gdp > 1e11 && c.reputation > 45 ? {} : null),
    text: (_s, c) => `The committee likes ${c.name}: the light, the food, the empty land by the river where a stadium could go. It wants an answer this month. The last host is still paying.`,
    options: [
      { label: 'Take the Games', hint: 'Costs 1.2% of GDP · stability +5 · reputation +4 · the money may come back in a year', enabled: canPay(0.012), apply: (s, c) => { pay(s, c, 0.012); stab(c, 5); rep(c, 4); s.scheduled.push({ tick: s.tick + 60, id: 'olympics_payoff', data: {} }); return 'They open the envelope, and you can hear the whole country shout. Then somebody shows you the plans for the parking.'; } },
      { label: 'Let somebody else have them', hint: 'Nothing to pay · nationalists −3', apply: (_s, c) => { sway(c, 'nationalists', -3); return 'They go to a city with worse food. You will watch them on television, like everybody else.'; } },
    ],
  },
  {
    id: 'olympics_payoff', icon: '🏟', title: 'The last night of the Games', weight: 0, cooldown: 0,
    eligible: () => null,
    text: (_s, c) => `Two weeks of full trains, full bars and ${c.name} on every screen on earth. The swimmers are asleep, the hotels have run out of towels, and the takings are being counted.`,
    options: [{ label: 'Turn the village into homes', hint: 'Gain 0.9% of GDP · stability +2', apply: (_s, c) => { c.eco.cash += 0.009 * c.eco.gdp; stab(c, 2); return 'Families move into flats where sprinters slept. One of them finds a medal behind the radiator, and gives it back.'; } }],
  },
  {
    id: 'green_transition', icon: '🌱', title: 'Sun, wind, or wait', weight: 0.9, cooldown: 220,
    eligible: (_s, c) => (c.eco.tech > 35 ? {} : null),
    text: (s, c) => `The engineers have a map: wind towers along the ridge above ${town(s, c, 'green_transition')}, solar fields where nothing grows. The coal towns have a map as well. Theirs shows eleven mines and who works in them.`,
    options: [
      { label: 'Build the whole map', hint: 'Costs 1.5% of GDP · energy capacity +5% · technology +2 · reputation +2 · regions −4', enabled: canPay(0.015), apply: (s, c) => { sway(c, 'regions', -4); pay(s, c, 0.015); c.eco.energyCap *= 1.05; c.eco.tech = clamp(c.eco.tech + 2, 0, 100); rep(c, 2); return 'The first tower takes nine hours to raise. In the coal towns people watch it from the hill, with their arms folded.'; } },
      { label: 'One piece at a time', hint: 'Costs 0.5% of GDP · energy capacity +1.5%', enabled: canPay(0.005), apply: (s, c) => { pay(s, c, 0.005); c.eco.energyCap *= 1.015; return 'Panels on schools and barns, a tower here and there. Nobody marches, for or against.'; } },
      { label: 'Not now', hint: 'Stability −1 · unions +3', apply: (_s, c) => { sway(c, 'labour', 3); stab(c, -1); return 'The map goes back into its tube. The miners buy the engineers a beer.'; } },
    ],
  },
  {
    id: 'brain_drain', icon: '🎓', title: 'One-way tickets', weight: 0.8, cooldown: 220,
    eligible: (_s, c) => (c.eco.gdp / c.eco.pop < 20000 && c.eco.tech > 20 ? {} : null),
    text: (s, c) => `Of last year's class at the technical university in ${capitalOf(c)}, more than half have left the country. ${folk(s, c, 'brain_drain')}, the rector, has pinned their postcards to the wall behind the desk. The wall is nearly full.`,
    options: [
      { label: 'Give them laboratories', hint: 'Costs 0.8% of GDP · technology +2', enabled: canPay(0.008), apply: (s, c) => { pay(s, c, 0.008); c.eco.tech = clamp(c.eco.tech + 2, 0, 100); return 'Two new institutes and four hundred posts. Eleven of the postcards come home in person.'; } },
      { label: 'Lower taxes for those who return', hint: 'Income tax −0.4 points · productivity +0.2% · unions −3', apply: (_s, c) => { sway(c, 'labour', -3); c.eco.tfp *= 1.002; c.budget.taxIncome = Math.max(0, c.budget.taxIncome - 0.004); return 'Some come back for the money and stay for their mothers.'; } },
      { label: 'Wish them luck', hint: 'Productivity −0.3%', apply: (_s, c) => { c.eco.tfp *= 0.997; return 'The rector starts on the second wall.'; } },
    ],
  },
  {
    id: 'tech_giant', icon: '🖥', title: 'One company owns the shops', weight: 0.8, cooldown: 220,
    eligible: (_s, c) => (c.eco.tech > 45 ? {} : null),
    text: (s, c) => { const p = folk(s, c, 'tech_giant'); return `${p}'s company delivers the food, runs the payments and knows where everyone was last night. Small shops say it copies them and then buries them. It paid less tax last year than the zoo.`; },
    options: [
      { label: 'Break it into four', hint: 'Productivity +0.3% · stability +2 · business −6', apply: (_s, c) => { sway(c, 'business', -6); c.eco.tfp *= 1.003; stab(c, 2); return 'Four companies, four logos, four sets of lawyers. The small shops put flowers in their windows.'; } },
      { label: 'Send a bill for the taxes', hint: 'Gain 0.4% of GDP · stability +1 · business −2', apply: (_s, c) => { sway(c, 'business', -2); c.eco.cash += 0.004 * c.eco.gdp; stab(c, 1); return 'It pays by return, which makes everyone wonder what the right number would have been.'; } },
      { label: 'Protect it: it is ours', hint: 'Technology +1.5 · reputation −2 · liberals −4', apply: (s, c) => { sway(c, 'liberals', -4); c.eco.tech = clamp(c.eco.tech + 1.5, 0, 100); rep(c, -2); return `You are photographed with ${folk(s, c, 'tech_giant')} in front of a wall of screens. It knows where you were last night too.`; } },
    ],
  },
  {
    id: 'skilled_migration', icon: '🧑‍🔬', title: 'Four thousand welders, nurses and engineers', weight: 0.8, cooldown: 200,
    eligible: (_s, c) => (c.eco.gdp / c.eco.pop > 7000 ? {} : null),
    text: (s, c) => `They have papers, trades and nowhere to go back to, and they would like to work here. The hospital in ${town(s, c, 'skilled_migration')} has thirty empty posts. The mayor there has already received a petition against them.`,
    options: [
      { label: 'Let them in, quickly', hint: 'Workforce +0.5% · technology +1 · reputation +2 · stability −2 · nationalists −5', apply: (_s, c) => { sway(c, 'nationalists', -5); c.eco.laborForce *= 1.005; c.eco.pop *= 1.003; c.eco.tech = clamp(c.eco.tech + 1, 0, 100); stab(c, -2); rep(c, 2); return 'The hospital has nurses again. The petition has nine thousand names.'; } },
      { label: 'Keep the quota', hint: 'Stability +1 · business −3', apply: (_s, c) => { sway(c, 'business', -3); stab(c, 1); return 'Three hundred get in. The others find another country, and take their trades with them.'; } },
    ],
  },
  {
    id: 'crisis_response', icon: '🚨', title: 'The crisis reaches you', weight: 0, cooldown: 0, ttl: 22,
    eligible: () => null,
    text: (s) => (() => { const k = s.crisis ? crisisById(s.crisis.id) : null; return k ? `${k.title}. ${k.blurb} It is hitting every country at once. How hard it hits yours is partly up to you.` : 'The worst of it is over.'; })(),
    options: [
      { label: 'Cushion the blow', hint: 'Costs 1.2% of GDP · it hits you only half as hard · stability +3', enabled: canPay(0.012), apply: (s, c) => { pay(s, c, 0.012); cushion(s); stab(c, 3); return 'Wages, rents and loans are covered until spring. People notice the crisis mostly on the news.'; } },
      { label: 'Shut out foreign goods', hint: 'Stability +2 · reputation −4 · trade partners −4 · nationalists +5', apply: (s, c) => { sway(c, 'nationalists', 5); stab(c, 2); rep(c, -4); for (const p of partnersOf(s, c.id, 'trade').slice(0, 8)) addRelation(s, c.id, p, -4); return 'The border posts stop the lorries. Your factories breathe. Your partners make a note.'; } },
      { label: 'Let it pass', hint: 'Nothing to pay · you take the full blow', apply: () => 'You tell the country that storms end. They do. It takes a while.' },
    ],
  },
  {
    id: 'boom_response', icon: '🚀', title: 'Everyone wants to build something', weight: 0, cooldown: 0, ttl: 22,
    eligible: () => null,
    text: (s, c) => `Money is pouring into anything with a chip in it. In ${capitalOf(c)} the cafés are full of people with laptops and a plan. It will not last. What it leaves behind depends on what you do now.`,
    options: [
      { label: 'Put public money in', hint: 'Costs 1% of GDP · technology +3 · productivity +1.5%', enabled: canPay(0.01), apply: (s, c) => { pay(s, c, 0.01); c.eco.tech = clamp(c.eco.tech + 3, 0, 100); c.eco.tfp *= 1.015; return 'Laboratories, cables, cheap loans. Most of the plans fail. The ones that do not change the skyline.'; } },
      { label: 'Tax the winners', hint: 'Gain 0.8% of GDP · stability −1 · business −4', apply: (_s, c) => { sway(c, 'business', -4); c.eco.cash += 0.008 * c.eco.gdp; stab(c, -1); return 'The tax office has the best year in its history. A few of the laptops move abroad.'; } },
      { label: 'Leave them to it', hint: 'Nothing to pay · business +3', apply: (s, c) => { sway(c, 'business', 3); return 'It booms, it wobbles, it settles. The cafés raise their prices.'; } },
    ],
  },
  {
    id: 'assembly', icon: '🌐', title: 'The World Assembly votes', weight: 0, cooldown: 0, ttl: 20,
    lapse: (s, c, d, geo) => assemblyVote(s, c, d, geo, 'abstain'),
    eligible: () => null,
    text: (s, _c, d) => (() => {
      const r = s.resolutions.find((x) => x.id === d.rid);
      if (!r) return 'The Assembly has already voted.';
      const t = tally(s, r);
      const what = ({ condemn: 'condemn', sanction: 'put sanctions on', ceasefire: 'order a ceasefire from', aid: 'send emergency aid to' } as const)[r.kind];
      return `Tonight the Assembly decides whether to ${what} ${land(s, r.target)}${r.victim >= 0 ? `, after what it did to ${land(s, r.victim)}` : ''}. Without you the count is ${t.yes} for, ${t.no} against and ${t.abstain} who would rather not say. Your ambassador has a hand on the button and a phone at the ear.`;
    })(),
    options: [
      { label: 'Vote for it', hint: 'It counts for the motion · relations with the target fall', apply: (s, c, d, geo) => assemblyVote(s, c, d, geo, 'yes') },
      { label: 'Vote against it', hint: 'It counts against the motion · the target is grateful', apply: (s, c, d, geo) => assemblyVote(s, c, d, geo, 'no') },
      { label: 'Abstain', hint: 'No side taken · nobody is offended', apply: (s, c, d, geo) => assemblyVote(s, c, d, geo, 'abstain') },
      { label: 'Vote for it, and bring others', hint: 'Costs 0.15% of GDP · your vote and several others', enabled: canPay(0.0015), apply: (s, c, d, geo) => { pay(s, c, 0.0015); return assemblyVote(s, c, d, geo, 'yes', 4); } },
    ],
  },
];

function assemblyVote(s: GameState, c: import('./types').Country, d: D, geo: import('./geo').Geo, vote: 'yes' | 'no' | 'abstain', bonus = 0): string {
  const r = s.resolutions.find((x) => x.id === d.rid);
  if (!r) return 'The vote was cancelled.';
  const T = s.countries[r.target];
  if (vote === 'yes') { addRelation(s, c.id, r.target, -8); for (const a of alliesOf(s, r.target)) addRelation(s, c.id, a, -3); if (r.victim >= 0) addRelation(s, c.id, r.victim, 6); }
  if (vote === 'no') { addRelation(s, c.id, r.target, 8); for (const a of alliesOf(s, r.target)) addRelation(s, c.id, a, 3); if (r.victim >= 0) addRelation(s, c.id, r.victim, -6); }
  const passed = finalizeResolution(s, geo, r, vote, bonus);
  if (vote !== 'abstain' && (vote === 'yes') === passed) s.stats.assemblyWins = (s.stats.assemblyWins ?? 0) + 1;
  void T; void enemiesOf; void warsOf; void areAtWar; void money;
  return `The resolution ${passed ? 'passed' : 'failed'} (${r.yes}–${r.no}).`;
}
