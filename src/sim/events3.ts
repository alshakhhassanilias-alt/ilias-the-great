/**
 * Contextual events with teeth: a named rival that schemes against you, neighbours in turmoil, hostage
 * crises, separatists in your own provinces, military hawks, standoffs at sea. Each one is tied to real
 * countries and regions and changes the world, not just a number.
 */
import { sway } from './domestic';
import { Land, He, borderTown, capitalOf, folk, him, land, oneOf, town } from './cards';
import { nextRand } from './rng';
import { clamp, fmtMoney } from './util';
import { fiscalNow } from './economy';
import { balanceText } from './treasury';
import { logEvent } from './log';
import { type EventDef, type D, canPay, money, name, pay, rep, stab } from './eventkit';
import { addRelation, alliesOf, getRelation, isAtWar, partnersOf } from './relations';
import { applyTreaty, imposeSanction, neighborsOf } from './diplomacy';
import { canDeclareWar, declareWar } from './war';
import { runOp } from './ops';
import { levelOf, recount, setLevel } from './buildings';
import { canStart, startProject } from './projects';
import type { Country, GameState } from './types';
import { voteShare as votePollFn } from './legacy';
const votePoll = (s: GameState) => votePollFn(s);
import type { Geo } from './geo';
import { startStandoff, threatWorth } from './standoff';
import { upperFirst } from './log';

const rival = (s: GameState): Country | null => (s.rival >= 0 && s.countries[s.rival]?.alive ? s.countries[s.rival] : null);
const pickOf = <T>(s: GameState, a: T[]): T => a[Math.floor(nextRand(s) * a.length)];
const provName = (geo: Geo, p: number) => geo.provinces[p]?.name || 'the region';

/** Give a hostile neighbour a reason to press harder if the player stays passive. */
function escalate(s: GameState, from: number, c: Country): string {
  addRelation(s, c.id, from, -10);
  const geo = geoRefGet();
  if (geo && nextRand(s) < 0.3 && !isAtWar(s, from) && threatWorth(s, geo, from, c.id, 0.5) >= 36 && startStandoff(s, geo, from, c.id, { ask: nextRand(s) < 0.5 ? 'land' : 'tribute', quick: true, heat: 0.5 })) return `${upperFirst(land(s, from))} takes your silence as weakness. Its demand is being written.`;
  return `${name(s, from)} took your silence as weakness.`;
}

const BUDGET_LABEL: Record<string, string> = { taxIncome: 'income tax', taxCorporate: 'corporate tax', taxVat: 'VAT', social: 'public services', infra: 'infrastructure', industry: 'industrial policy', education: 'education & research', military: 'defence', intel: 'intelligence', milArmy: 'army share', milAir: 'air force share', milNavy: 'navy share' };
const describeBudget = (c: Country, d: D) => Object.entries(d).map(([k, v]) => {
  const cur = (c.budget as unknown as Record<string, number>)[k] ?? 0;
  return `${v > cur ? 'raise' : 'cut'} ${BUDGET_LABEL[k] ?? k} from ${(cur * 100).toFixed(1)}% to ${(v * 100).toFixed(1)}%`;
}).join('; ');

const camp = (s: GameState, v: number) => { s.stats.campaign = (s.stats.campaign ?? 0) + v; };
const polls = (s: GameState) => (s.legacy?.status === 'opposition' ? s.legacy.opposition?.support ?? 40 : votePoll(s));

export const EVENTS3: EventDef[] = [
  {
    id: 'legacy_campaign', icon: '🗳', title: 'Eight weeks to the vote', weight: 0, cooldown: 0, ttl: 8, urgent: true,
    eligible: () => null,
    text: (s, c) => `The polls put you at ${polls(s).toFixed(0)}% in ${c.name}, and you need more than half. Your campaign bus is outside, with your face on it, slightly too large. What does it say underneath?`,
    options: [
      { label: '"Look at what we did"', hint: 'Nothing to pay · it stands or falls with your record', apply: () => 'You talk about roads, wages and schools. People who like them clap.' },
      { label: '"Lower taxes"', hint: 'Polls +4 · income tax −1 point, for good', apply: (s, c) => { camp(s, 4); c.budget.taxIncome = clamp(c.budget.taxIncome - 0.01, 0, 0.6); return 'You promise it on a market square. The finance minister hears it on the radio.'; } },
      { label: '"Something for every town"', hint: 'Costs 0.5% of GDP · polls +5', enabled: canPay(0.005), apply: (s, c) => { pay(s, c, 0.005); camp(s, 5); return 'A clinic here, a bridge there, a swimming pool in a place with a lake.'; } },
      { label: '"The nation first"', hint: 'Polls +3 · reputation −1 · war support +5% if you are at war', apply: (s, c) => { camp(s, 3); if (isAtWar(s, c.id)) c.mil.warSupport = Math.min(1, (c.mil.warSupport ?? 0.6) + 0.05); rep(c, -1); return 'Flags on every seat. Abroad, they turn the sound down.'; } },
      { label: '"You know what they are"', hint: 'Polls +2 to +7 · stability −2', apply: (s, c) => { camp(s, 2 + Math.round(nextRand(s) * 5)); stab(c, -2); return 'The posters show your opponent at the worst possible moment. It is a dirty few weeks.'; } },
    ],
    lapse: () => 'You let the campaign run itself.',
  },
  {
    id: 'legacy_loyalty', icon: '🏛', title: 'The inner circle counts heads', weight: 0, cooldown: 0, ttl: 8, urgent: true,
    eligible: () => null,
    text: (s) => `In eight weeks the people around the long table decide whether you still sit at the end of it. About ${polls(s).toFixed(0)}% of them are yours. Two have stopped looking at you when they speak.`,
    options: [
      { label: 'Look after the loyal generals', hint: 'Costs 0.4% of GDP · loyalty +5', enabled: canPay(0.004), apply: (s, c) => { pay(s, c, 0.004); camp(s, 5); return 'New stars, new villas, a new road to the villas.'; } },
      { label: 'Remove the two', hint: 'Loyalty +7 · stability −4 · reputation −3', apply: (s, c) => { camp(s, 7); stab(c, -4); rep(c, -3); return 'Their chairs are taken away overnight, so that the table looks the way it always did.'; } },
      { label: 'Promise careful reforms', hint: 'Loyalty +3 · stability +1', apply: (s, c) => { camp(s, 3); stab(c, 1); return 'You speak of renewal without saying what will be new. It calms the right people.'; } },
      { label: 'Trust your record', hint: 'Nothing to pay · loyalty stays where it is', apply: () => 'You carry on as if there were no vote. Some find that impressive.' },
    ],
    lapse: () => 'You left the factions to their scheming.',
  },
  {
    id: 'legacy_comeback', icon: '🔥', title: 'Eight weeks to come back', weight: 0, cooldown: 0, ttl: 8, urgent: true,
    eligible: () => null,
    text: (s) => `You stand at ${polls(s).toFixed(0)}% against the government of ${s.legacy?.opposition?.gov ?? 'your rival'}. The bus is older than last time, and so are you. People still come out to look.`,
    options: [
      { label: 'Every town, every market', hint: 'Support +3', apply: (s) => { camp(s, 3); return 'A hundred thousand hands. By the end you need both of yours in a bucket of ice.'; } },
      { label: 'A bold new programme', hint: 'Support +2 to +6', apply: (s) => { camp(s, 2 + Math.round(nextRand(s) * 4)); return 'Forty pages. The papers print the two that matter.'; } },
      { label: 'Bring the old rivals together', hint: 'Support +4 · stability −1 · you will owe them', apply: (s, c) => { camp(s, 4); stab(c, -1); return 'Five people who cannot stand each other, in one photograph, behind you.'; } },
    ],
    lapse: () => 'The campaign drifted.',
  },
  {
    id: 'treasury_plan', icon: '🏦', title: 'The treasury wants to change the budget', weight: 0, cooldown: 0, ttl: 12,
    eligible: () => null,
    text: (s, c, d) => (() => { const bal = fiscalNow(c, s).balance; return `Your finance minister has gone through the books with a pencil and wants to ${describeBudget(c, d)}. As it stands, the budget runs ${balanceText(bal)} (${(Math.abs(bal) / c.eco.gdp * 100).toFixed(1)}% of GDP). There is ${fmtMoney(c.eco.cash)} in the treasury, and the debt is ${(c.eco.debt / c.eco.gdp * 100).toFixed(0)}% of GDP.`; })(),
    options: [
      { label: 'Sign it', hint: 'The budget changes as described, for good', apply: (_s, c, d) => { for (const [k, v] of Object.entries(d)) (c.budget as unknown as Record<string, number>)[k] = v; return 'The new numbers go to the printers tonight.'; } },
      { label: 'Leave it as it is', hint: 'Nothing changes', apply: () => 'The minister puts the pencil away, and will be back with it.' },
    ],
  },
  // ------------------------------------------------------------------ the political calendar
  {
    id: 'election', icon: '🗳', title: 'The country votes', weight: 0, cooldown: 0, ttl: 20,
    eligible: () => null,
    text: (s, c) => `On Sunday ${c.name} decides whether you stay. The last poll has your approval at ${approval(s, c).toFixed(0)}%, and you need more than half. You have one week left, and one more move.`,
    options: [
      { label: 'Trust your record', hint: 'Nothing to pay · win: stability +3 (+6 in a landslide) · lose: stability −7, and 0.4% of GDP', apply: (s, c) => electionResult(s, c, 0) },
      { label: 'One week of factories and farms', hint: 'Costs 0.3% of GDP · approval +6 · win: stability +3 (+6 in a landslide) · lose: stability −7, and 0.4% of GDP', enabled: canPay(0.003), apply: (s, c) => { pay(s, c, 0.003); return electionResult(s, c, 6); } },
      { label: 'Send every household a cheque', hint: 'Costs 1% of GDP · approval +10 · inflation up a little · win: stability +3 (+6 in a landslide) · lose: stability −7, and 0.4% of GDP', enabled: canPay(0.01), apply: (s, c) => { pay(s, c, 0.01); c.eco.monetary += 0.002; return electionResult(s, c, 10); } },
    ],
    lapse: (s, c) => electionResult(s, c, 0),
  },
  {
    id: 'party_congress', icon: '🏛', title: 'The congress decides on you', weight: 0, cooldown: 0, ttl: 20,
    eligible: () => null,
    text: (s, c) => `Eight hundred delegates, one hall, one question. The loyalty of the people who matter in ${c.name} stands at ${approval(s, c).toFixed(0)}%. In the third row somebody is laughing with your deputy.`,
    options: [
      { label: 'Clear the third row', hint: 'Loyalty +12 · reputation −3 · win: stability 0 (+3 in a landslide) · lose: stability −10, and 0.4% of GDP', apply: (s, c) => { stab(c, -3); rep(c, -3); return electionResult(s, c, 12); } },
      { label: 'Give them reforms and posts', hint: 'Costs 0.6% of GDP · loyalty +8 · win: stability +5 (+8 in a landslide) · lose: stability −5, and 0.4% of GDP', enabled: canPay(0.006), apply: (s, c) => { pay(s, c, 0.006); stab(c, 2); return electionResult(s, c, 8); } },
      { label: 'Let them vote', hint: 'Nothing to pay · win: stability +3 (+6 in a landslide) · lose: stability −7, and 0.4% of GDP', apply: (s, c) => electionResult(s, c, 0) },
    ],
    lapse: (s, c) => electionResult(s, c, 0),
  },

  // ------------------------------------------------------------------ the rival
  {
    id: 'rival_spies', icon: '🕵', title: '{O} has a map of your power grid', weight: 1.3, cooldown: 140,
    eligible: (s) => { const r = rival(s); return r ? { o: r.id } : null; },
    text: (s, c, d) => `Your people followed a cable repair van for eleven days. In it: a crew from ${land(s, d.o)}, your rival, and a map of every substation and barracks around ${capitalOf(c)}. You have the crew. ${Land(s, d.o)} does not know it yet.`,
    options: [
      { label: 'Throw out their diplomats', hint: 'Relations −10 · stability +1', apply: (s, c, d) => { addRelation(s, c.id, d.o, -10); stab(c, 1); return `The embassy of ${land(s, d.o)} burns paper in the courtyard all afternoon.`; } },
      { label: 'Turn the crew', hint: 'Costs 0.1% of GDP · you see their true strength for a year', enabled: canPay(0.001), apply: (s, c, d) => { pay(s, c, 0.001); s.intelUntil[d.o] = s.tick + 52; return 'The van goes on driving around. It works for you now, and it reports what you want.'; } },
      { label: 'Send a van of your own', hint: 'Sabotage against {o} · it costs money · if you are caught, reputation −4', apply: (s, c, d) => runOp(s, c.id, d.o, 'sabotage').message },
    ],
    lapse: (s, c, d) => { c.eco.infra = Math.max(5, c.eco.infra - 1); return `Their plans were stolen. ${escalate(s, d.o, c)}`; },
  },
  {
    id: 'rival_buildup', icon: '🪖', title: 'Tanks of {o} at your border', weight: 1.4, cooldown: 150, ttl: 28,
    eligible: (s, c, geo) => { const r = rival(s); return r && neighborsOf(s, geo, c.id).includes(r.id) && getRelation(s, c.id, r.id) < 35 && !isAtWar(s, r.id) ? { o: r.id } : null; },
    text: (s, c, d) => `${Land(s, d.o)} calls it an exercise. It has brought four hundred tanks, a field hospital and enough bridges to cross two rivers to within sight of ${borderTown(s, c, d.o, 'rival_buildup')}. "Nobody brings a hospital to an exercise," says your chief of staff.`,
    options: [
      { label: 'Dig in along the border', hint: 'Costs 0.6% of GDP · one fortress level in up to four regions facing them', enabled: canPay(0.006), apply: (s, c, d, geo) => {
        pay(s, c, 0.006);
        const facing = c.provinces.filter((p) => geo.adj[p].some((q) => s.owner[q] === d.o)).slice(0, 4);
        for (const p of facing) setLevel(s, p, 'fort', levelOf(s, p, 'fort') + 1);
        recount(s, [c.id]);
        return `Concrete, wire and mines in ${facing.length} border region${facing.length === 1 ? '' : 's'}. Farmers there plough around it.`;
      } },
      { label: 'Call up the reserves', hint: 'Costs 0.3% of GDP · readiness +8% · stability −1', enabled: canPay(0.003), apply: (s, c) => { pay(s, c, 0.003); c.mil.readiness = clamp(c.mil.readiness + 0.08, 0, 1); stab(c, -1); return 'Two hundred thousand letters go out. Offices are short of people on Monday.'; } },
      { label: 'Pick up the red telephone', hint: 'Relations +8 · they pull back (1 in 2)', apply: (s, c, d) => { addRelation(s, c.id, d.o, 8); return nextRand(s) < 0.5 ? `The hospital is packed up first. A week later the last tank of ${land(s, d.o)} has left.` : `${Land(s, d.o)} is friendly on the telephone. The tanks stay where they are.`; } },
    ],
    lapse: (s, c, d) => escalate(s, d.o, c),
  },
  {
    id: 'rival_prestige', icon: '🏆', title: 'The world is applauding {o}', weight: 1, cooldown: 160,
    eligible: (s, c) => { const r = rival(s); return r && r.eco.gdp > c.eco.gdp * 0.4 && (r.mil.nuclear || r.eco.tech > c.eco.tech) ? { o: r.id } : null; },
    text: (s, c, d) => `${Land(s, d.o)} has done something the whole world is talking about, and its leader is on every front page, waving. In ${capitalOf(c)} a newspaper prints two photographs side by side: theirs, and one of your ring road.`,
    options: [
      { label: 'Build something bigger', hint: 'Starts your best great project · stability +2', apply: (s, c) => {
        for (const id of ['space', 'ai', 'carriers', 'cyber', 'education', 'rail']) if (!canStart(s, c.id, id)) { stab(c, 2); return startProject(s, c.id, id).message; }
        return 'You ask your ministers for something great that is ready to start. They look at their shoes.';
      } },
      { label: 'Hold a parade', hint: 'Costs 0.3% of GDP · stability +4 · liberals −2', enabled: canPay(0.003), apply: (s, c) => { sway(c, 'liberals', -2); pay(s, c, 0.003); stab(c, 4); return 'Jets in the national colours, and children who were given the day off school. It was a nice day.'; } },
      { label: 'Congratulate them', hint: 'Stability −2 · relations +3', apply: (s, c, d) => { stab(c, -2); addRelation(s, c.id, d.o, 3); return 'You are gracious about it. At home, that is not what they wanted to see.'; } },
    ],
    lapse: (_s, c) => { stab(c, -2); return 'The public noticed.'; },
  },
  {
    id: 'rival_courts_ally', icon: '🤝', title: '{O} is courting {a}', weight: 1, cooldown: 140,
    eligible: (s, c) => { const r = rival(s); const a = r ? alliesOf(s, c.id).find((x) => x !== r.id && getRelation(s, x, r.id) > -20) : undefined; return r && a !== undefined ? { o: r.id, a } : null; },
    text: (s, _c, d) => `Red carpet, twenty-one guns, a dinner that went on until two. ${Land(s, d.o)} has had the leader of ${land(s, d.a)}, your ally, as its guest all week, and there is talk of a very cheap loan. Your ambassador was not invited.`,
    options: [
      { label: 'Offer something better', hint: 'Costs 0.3% of GDP · relations with {a} +14', enabled: canPay(0.003), apply: (s, c, d) => { pay(s, c, 0.003); addRelation(s, c.id, d.a, 14); addRelation(s, d.o, d.a, -6); return `Your offer has fewer guns and better terms. ${Land(s, d.a)} remembers who its friends are.`; } },
      { label: 'Invite them to your capital', hint: 'Relations with {a} +8 · business −2', apply: (s, c, d) => { sway(c, 'business', -2); addRelation(s, c.id, d.a, 8); return 'No carpet, but you drive the guest yourself. It is a good evening.'; } },
      { label: 'Let them flirt', hint: 'Relations with {a} −6 · they move closer to {o}', apply: (s, c, d) => { addRelation(s, c.id, d.a, -6); addRelation(s, d.o, d.a, 8); return `The loan is signed. ${Land(s, d.a)} is a little slower to call you back now.`; } },
    ],
    lapse: (s, c, d) => { addRelation(s, c.id, d.a, -8); addRelation(s, d.o, d.a, 8); return `${name(s, d.a)} drifted toward ${name(s, d.o)}.`; },
  },
  {
    id: 'rival_sabotage', icon: '💥', title: 'Somebody blew up a power station', weight: 1, cooldown: 170,
    eligible: (s) => { const r = rival(s); return r && getRelation(s, s.player, r.id) < 15 ? { o: r.id } : null; },
    text: (s, c, d) => `The turbine hall at ${town(s, c, 'rival_sabotage')} went up at ten past three in the morning. Nobody was inside. The investigators found a detonator of a kind that is made in one factory, in ${land(s, d.o)}. Nobody has claimed it.`,
    options: [
      { label: 'Accuse {o} in public', hint: 'Relations −12 · stability +2 · reputation +1', apply: (s, c, d) => { addRelation(s, c.id, d.o, -12); stab(c, 2); rep(c, 1); return `You hold the detonator up in a plastic bag. ${Land(s, d.o)} says that anybody can buy one.`; } },
      { label: 'Find out quietly', hint: 'Costs 0.1% of GDP · you find proof (3 in 5), and the world turns on them', enabled: canPay(0.001), apply: (s, c, d) => {
        pay(s, c, 0.001);
        if (nextRand(s) < 0.6) { const R = s.countries[d.o]; R.reputation = clamp(R.reputation - 8, 0, 100); imposeSanction(s, c.id, d.o, 1); return `Your people find the man who bought it, and he talks. The world believes you now, and you put sanctions on ${land(s, d.o)}.`; }
        return 'The trail ends in a rented garage, swept clean.';
      } },
      { label: 'Repair it and say nothing', hint: 'Costs 0.2% of GDP · military −3', enabled: canPay(0.002), apply: (s, c) => { sway(c, 'military', -3); pay(s, c, 0.002); return 'The lights are back within the month. The detonator lies in a safe.'; } },
    ],
    lapse: (_s, c) => { c.eco.infra = Math.max(5, c.eco.infra - 2); stab(c, -1); return 'Blackouts dragged on for weeks.'; },
  },
  {
    id: 'rival_summit', icon: '🕊', title: '{O} wants to meet', weight: 0.9, cooldown: 180,
    eligible: (s, c) => { const r = rival(s); return r && getRelation(s, c.id, r.id) < 5 && !isAtWar(s, r.id) ? { o: r.id } : null; },
    text: (s, _c, d) => `No conditions, no agenda, a house by a lake. ${Land(s, d.o)}, your rival, proposes that the two of you sit down and "start again". Half your advisers say it is a chance. The other half say it is a trap. They looked at the same letter.`,
    options: [
      { label: 'Go, with an open hand', hint: 'Relations +15 · a trade agreement · reputation +2 · nationalists −5', apply: (s, c, d) => { sway(c, 'nationalists', -5); addRelation(s, c.id, d.o, 15); rep(c, 2); applyTreaty(s, c.id, d.o, 'trade', true); return 'You walk round the lake twice. At the end there is a trade agreement, and a photograph in which both of you are really laughing.'; } },
      { label: 'Go, with a bill', hint: 'They pay (1 in 2): relations +5, and 0.5% of GDP · If not: relations −12', apply: (s, c, d) => { if (nextRand(s) < 0.5) { c.eco.cash += 0.005 * c.eco.gdp; addRelation(s, c.id, d.o, 5); return `They read the bill twice and pay ${money(c, 0.01)}. Then they ask about lunch.`; } addRelation(s, c.id, d.o, -12); return 'They read the bill, put it down and leave. The lunch is eaten by the drivers.'; } },
      { label: 'Stay at home', hint: 'Relations −3 · nationalists +3', apply: (s, c, d) => { sway(c, 'nationalists', 3); addRelation(s, c.id, d.o, -3); return 'The house by the lake stays empty. You will never know.'; } },
    ],
  },

  // ------------------------------------------------------------------ neighbours in turmoil
  {
    id: 'neighbor_collapse', icon: '🔥', title: '{O} is coming apart', weight: 1.5, cooldown: 120,
    eligible: (s, c, geo) => { const n = neighborsOf(s, geo, c.id).filter((x) => s.countries[x].eco.stability < 30 && s.countries[x].alive && !isAtWar(s, x)).sort((a, b) => s.countries[a].eco.stability - s.countries[b].eco.stability)[0]; return n !== undefined ? { o: n } : null; },
    text: (s, _c, d) => `The police in ${land(s, d.o)} have stopped going to work. Three ministers are already in your country, on holiday, they say. Whoever helps now will have friends in the next government, whoever that is.`,
    options: [
      { label: 'Prop up the government', hint: 'Costs 0.4% of GDP · relations +20 · their country steadies', enabled: canPay(0.004), apply: (s, c, d) => { pay(s, c, 0.004); s.countries[d.o].eco.stability = clamp(s.countries[d.o].eco.stability + 8, 0, 100); addRelation(s, c.id, d.o, 20); return `Money for wages, fuel for the police cars. ${Land(s, d.o)} gets through the month, and knows why.`; } },
      { label: 'Back the people in the squares', hint: 'Secret · it costs money · if you are caught, reputation −4 and relations fall', apply: (s, c, d) => runOp(s, c.id, d.o, 'unrest').message },
      { label: 'March in "to restore order"', hint: 'War begins at once · reputation −11 or worse', enabled: (s, c) => c.mil.troops > 20000, apply: (s, c, d, geo) => { const r = declareWar(s, geo, c.id, d.o); rep(c, -8); return r.ok ? `Your soldiers cross into ${land(s, d.o)}. Some people wave. Most close their shutters.` : `The army stays where it is: ${r.reason}`; } },
      { label: 'Watch', hint: 'Nothing changes for you', apply: () => 'You put more guards on the border and buy more newspapers.' },
    ],
  },
  {
    id: 'neighbor_hunger', icon: '🍞', title: '{O} has no bread', weight: 1, cooldown: 140,
    eligible: (s, c, geo) => { const n = neighborsOf(s, geo, c.id).find((x) => s.countries[x].eco.foodUnmet > 0.08 && s.countries[x].alive); return n !== undefined && c.eco.foodCap > c.eco.foodDemand * 1.0 ? { o: n } : null; },
    text: (s, _c, d) => `The bakeries in ${land(s, d.o)} have been shut for nine days. Your silos are full. Their minister has come in person, by car, because there was no fuel for the plane, and would like to know what your grain costs.`,
    options: [
      { label: '"Nothing"', hint: 'Costs 0.3% of GDP · relations +25 · reputation +3', enabled: canPay(0.003), apply: (s, c, d) => { pay(s, c, 0.003); addRelation(s, c.id, d.o, 25); rep(c, 3); s.countries[d.o].eco.stability = clamp(s.countries[d.o].eco.stability + 4, 0, 100); return `Six hundred lorries. In ${land(s, d.o)} people stand at the road and clap for the drivers.`; } },
      { label: '"The market price"', hint: 'Gain 0.15% of GDP · relations +5', apply: (s, c, d) => { c.eco.cash += 0.0015 * c.eco.gdp; addRelation(s, c.id, d.o, 5); return `The minister signs for ${money(c, 0.003)} and does not say thank you. The lorries leave anyway.`; } },
      { label: '"It is not for sale"', hint: 'Relations −5 · reputation −2', apply: (s, c, d) => { rep(c, -2); addRelation(s, c.id, d.o, -5); return 'The minister nods, and asks if it would be possible to buy some petrol for the way home.'; } },
    ],
  },
  {
    id: 'hostage_crisis', icon: '⛓', title: 'Nine of your people held in {o}', weight: 1.1, cooldown: 200, ttl: 30,
    eligible: (s, c, geo) => { const n = neighborsOf(s, geo, c.id).concat([s.rival]).filter((x) => x >= 0 && s.countries[x]?.alive && getRelation(s, c.id, x) < 10 && !isAtWar(s, x)); return n.length ? { o: pickOf(s, n) } : null; },
    text: (s, c, d) => `Nine engineers from ${town(s, c, 'hostage_crisis')} were taken off a bus in ${land(s, d.o)}. Spies, says their television. Bridge builders, say their wives, who have been standing outside your office since Tuesday with photographs.`,
    options: [
      { label: 'Pay, and deny it', hint: 'Costs 1% of GDP · stability +3 · reputation −2', enabled: canPay(0.01), apply: (s, c) => { pay(s, c, 0.01); stab(c, 3); rep(c, -2); return 'A plane at night, nine people, no questions. The price will get around.'; } },
      { label: 'Send the commandos', hint: `All nine free, stability +8, reputation +2 · or stability −4 and relations sour · your army's skill decides`, apply: (s, c, d) => {
        const p = clamp(0.3 + c.mil.milTech / 220 + (c.mil.intel - s.countries[d.o].mil.intel) * 0.4, 0.15, 0.85);
        if (nextRand(s) < p) { stab(c, 8); rep(c, 2); return 'In at two, out at nineteen minutes past. All nine. The wives hear it before you do.'; }
        addRelation(s, c.id, d.o, -15); stab(c, -4); c.mil.readiness = clamp(c.mil.readiness - 0.03, 0, 1); return 'The helicopter was heard. Four of the nine come home alive, and three of the men sent to get them do not.';
      } },
      { label: 'Put sanctions on {o}', hint: 'Relations −10 · trade with them is cut · it takes time', apply: (s, c, d) => { imposeSanction(s, c.id, d.o, 1); addRelation(s, c.id, d.o, -10); return 'Their exports stand on the quay. The photographs outside your office stay up a while longer.'; } },
    ],
    lapse: (_s, c) => { stab(c, -4); rep(c, -2); return 'The hostage families blamed the government.'; },
  },
  {
    id: 'airspace_incident', icon: '✈', title: 'Jets from {o} in your sky', weight: 1.2, cooldown: 110,
    eligible: (s, c, geo) => { const n = neighborsOf(s, geo, c.id).filter((x) => getRelation(s, c.id, x) < 30 && !isAtWar(s, x) && s.countries[x].alive); return n.length ? { o: pickOf(s, n) } : null; },
    text: (s, c, d) => `Two fighters from ${land(s, d.o)} crossed the border at four hundred metres, low enough to break windows in ${borderTown(s, c, d.o, 'airspace_incident')}. They are still inside. Air defence has them on the screen and a finger over the key.`,
    options: [
      { label: 'Escort them out', hint: 'Relations −5 · stability +1', apply: (s, c, d) => { addRelation(s, c.id, d.o, -5); stab(c, 1); return `Your pilots fly so close that they can see the other man's moustache. He waves. Everyone goes home.`; } },
      { label: 'Shoot one down', hint: 'Stability +4 · relations −20 · they may strike back (3 in 10)', apply: (s, c, d) => { addRelation(s, c.id, d.o, -20); stab(c, 4); return nextRand(s) < 0.3 ? escalate(s, d.o, c) : 'One comes down in a field. The pilot walks out of the smoke with his hands up. Their capital says nothing, for once.'; } },
      { label: 'Write a letter', hint: 'Relations −2 · reputation +1 · military −3', apply: (s, c, d) => { sway(c, 'military', -3); addRelation(s, c.id, d.o, -2); rep(c, 1); return 'It is a strong letter. The windows are replaced at public expense.'; } },
    ],
  },
  {
    id: 'naval_standoff', icon: '⚓', title: 'Warships around a gas field', weight: 1.1, cooldown: 170,
    eligible: (s, c, geo) => { const n = neighborsOf(s, geo, c.id).filter((x) => getRelation(s, c.id, x) < 25 && !isAtWar(s, x) && s.countries[x].alive && s.countries[x].mil.equipNavy > 0); return c.mil.equipNavy > 0 && n.length ? { o: pickOf(s, n) } : null; },
    text: (s, _c, d) => `Your frigate and two ships of ${land(s, d.o)} have been circling the same patch of sea for three days, four hundred metres apart. Under it lies gas. The captains have started to use each other's first names on the radio. It could still go wrong.`,
    options: [
      { label: 'Hold your course', hint: 'Relations −10 · the stronger navy wins the field · win: energy +3%, stability +3 · lose: reputation −3', apply: (s, c, d) => { addRelation(s, c.id, d.o, -10); const win = c.mil.equipNavy * (1 + c.mil.milTech / 100) > s.countries[d.o].mil.equipNavy * (0.8 + s.countries[d.o].mil.milTech / 100) * (0.7 + nextRand(s) * 0.6); if (win) { c.eco.energyCap *= 1.03; stab(c, 3); return 'On the fourth night their lights turn away. The field is yours.'; } rep(c, -3); return 'On the fourth night a third ship arrives, and it is not one of yours. Your captain turns away.'; } },
      { label: 'Share the field', hint: 'Relations +10 · energy +1.5% · a trade agreement · nationalists −5', apply: (s, c, d) => { sway(c, 'nationalists', -5); addRelation(s, c.id, d.o, 10); c.eco.energyCap *= 1.015; applyTreaty(s, c.id, d.o, 'trade', true); return 'One platform, two flags, a kitchen where they argue about soup.'; } },
      { label: 'Let judges decide', hint: 'Reputation +3 · relations −2', apply: (s, c, d) => { rep(c, 3); addRelation(s, c.id, d.o, -2); return 'The case has a number now. The judges expect to visit the sea next spring.'; } },
    ],
  },

  // ------------------------------------------------------------------ home front
  {
    id: 'separatists', icon: '🏴', title: 'Another flag in the square', weight: 1.5, cooldown: 130,
    eligible: (s, c) => {
      const occ = c.provinces.filter((p) => s.core[p] !== c.id && s.integ[p] < 0.85 && p !== c.capital);
      const pool = occ.length ? occ : c.provinces.filter((p) => p !== c.capital && c.eco.stability < 55);
      return pool.length ? { p: pickOf(s, pool) } : null;
    },
    text: (s, _c, d) => `Forty thousand people filled the main square of ${provName(geoRef(s), d.p)} and took your flag down from the town hall. They did not burn it. They folded it and handed it to a policeman. They want to run their own affairs.`,
    options: [
      { label: 'Let them run their own affairs', hint: 'The region settles (+25% integration) · stability +2 · nationalists −6', apply: (s, c, d) => { sway(c, 'nationalists', -6); s.integ[d.p] = clamp(s.integ[d.p] + 0.25, 0, 1); stab(c, 2); c.eco.cash -= 0.001 * c.eco.gdp; return 'A parliament of their own, in a former cinema. Your flag is back up, next to theirs.'; } },
      { label: 'Clear the square', hint: 'The region settles (+15% integration) · stability −4 · reputation −4 · liberals −6', apply: (s, c, d) => { sway(c, 'liberals', -6); s.integ[d.p] = clamp(s.integ[d.p] + 0.15, 0, 1); stab(c, -4); rep(c, -4); return 'It takes one night. In the morning somebody has painted the other flag on every shutter.'; } },
      { label: 'Build there', hint: 'Costs 0.6% of GDP · the region settles (+35% integration) · stability +3', enabled: canPay(0.006), apply: (s, c, d) => { pay(s, c, 0.006); s.integ[d.p] = clamp(s.integ[d.p] + 0.35, 0, 1); stab(c, 3); return 'A hospital, a railway line, a football ground. It is hard to hate a good railway.'; } },
    ],
    lapse: (s, c, d) => { s.integ[d.p] = clamp(s.integ[d.p] - 0.1, 0, 1); stab(c, -2); return 'The movement grew bolder.'; },
  },
  {
    id: 'oil_province', icon: '🛢', title: 'Oil in the provinces', titled: (s, _c, d) => `Oil near ${provName(geoRef(s), d.p)}`, weight: 0.8, cooldown: 240,
    eligible: (s, c) => (c.provinces.length >= 2 ? { p: pickOf(s, c.provinces) } : null),
    text: (s, _c, d) => `A well near ${provName(geoRef(s), d.p)} blew its cap off this morning, and it is raining oil on a goat farm. The engineers are laughing and crying. Three foreign companies had men on a plane before you had been told.`,
    options: [
      { label: 'Do it ourselves', hint: 'Costs 0.8% of GDP · energy +5% · nationalists +4', enabled: canPay(0.008), apply: (s, c) => { sway(c, 'nationalists', 4); pay(s, c, 0.008); c.eco.energyCap *= 1.05; return 'The first state rig goes up where the goats were. The farmer is made honorary director.'; } },
      { label: 'Let the foreigners in', hint: 'Gain 0.6% of GDP · energy +2% · a great power warms to you (+8) · nationalists −4', apply: (s, c) => { sway(c, 'nationalists', -4); c.eco.cash += 0.006 * c.eco.gdp; c.eco.energyCap *= 1.02; const o = s.countries.filter((x) => x.alive && x.id !== c.id).sort((a, b) => b.eco.gdp - a.eco.gdp)[Math.floor(nextRand(s) * 5)]; addRelation(s, c.id, o.id, 8); return `A company from ${land(s, o.id)} wins, and pays before it drills.`; } },
    ],
  },
  {
    id: 'generals_hawks', icon: '🎖', title: 'The generals want {o}', weight: 1.2, cooldown: 160,
    eligible: (s, c) => { const r = rival(s); const targets = s.countries.filter((o) => o.alive && o.id !== c.id && getRelation(s, c.id, o.id) < -20 && !isAtWar(s, o.id)); const o = r && getRelation(s, c.id, r.id) < 0 ? r : targets[0]; return o && c.mil.troops > 20000 ? { o: o.id } : null; },
    text: (s, _c, d) => `Four generals, one map, and arrows on it. ${Land(s, d.o)} is weak now, they say; it will not be in two years. The arrows end at the other side of the country. "Six weeks," says the youngest of them. The oldest looks at the floor.`,
    options: [
      { label: 'Buy them new tanks instead', hint: 'Costs 0.5% of GDP · army equipment up · stability +2 · military +4', enabled: canPay(0.005), apply: (s, c) => { sway(c, 'military', 4); pay(s, c, 0.005); c.mil.equipArmy += 0.004 * c.eco.gdp; stab(c, 2); return 'The map is rolled up. The tanks are delivered with the plastic still on the seats.'; } },
      { label: 'Send them back to barracks', hint: 'Readiness −5% · stability −2 · military −6', apply: (_s, c) => { sway(c, 'military', -6); c.mil.readiness = clamp(c.mil.readiness - 0.05, 0, 1); stab(c, -2); return '"As you wish," says the youngest. It does not sound like it.'; } },
      { label: 'Follow the arrows: declare war', hint: 'War begins at once · reputation −3, or −10 if you attack without a cause', enabled: (s, c) => { const d = s.inbox.find((x) => x.id === 'generals_hawks'); return d ? canDeclareWar(s, c.id, d.data.o).ok : false; }, apply: (s, c, d, geo) => { const r = declareWar(s, geo, c.id, d.o); return r.ok ? `The army crosses into ${land(s, d.o)}. The youngest general sends a photograph of the border sign, from the other side.` : `Not yet: ${r.reason}`; } },
    ],
    lapse: (_s, c) => { c.mil.readiness = clamp(c.mil.readiness - 0.03, 0, 1); return 'The generals sulked.'; },
  },
  {
    id: 'mutiny', icon: '🚩', title: 'A battalion will not go back up', weight: 1.4, cooldown: 120, urgent: true, ttl: 12,
    eligible: (s, c) => (isAtWar(s, c.id) && c.mil.exhaustion > 0.45 ? {} : null),
    text: (s, c) => `They came down from the line for three days of rest, and this morning they did not get on the trucks. Six hundred men are sitting on the grass near ${town(s, c, 'mutiny')}. They are polite. They have simply had enough, and others are watching them.`,
    options: [
      { label: 'Pay every soldier a bonus', hint: 'Costs 0.4% of GDP · exhaustion −0.12 · readiness +6%', enabled: canPay(0.004), apply: (s, c) => { pay(s, c, 0.004); c.mil.exhaustion = clamp(c.mil.exhaustion - 0.12, 0, 1); c.mil.readiness = clamp(c.mil.readiness + 0.06, 0, 1); return 'It is not about the money, they say, and take it. In the evening the trucks are full.'; } },
      { label: 'Court-martial the leaders', hint: 'Stability −4 · reputation −3 · exhaustion −0.05 · military −5', apply: (_s, c) => { sway(c, 'military', -5); stab(c, -4); rep(c, -3); c.mil.exhaustion = clamp(c.mil.exhaustion - 0.05, 0, 1); return 'Five men are led off the grass. The others get up slowly.'; } },
      { label: 'Let them rest', hint: 'Readiness −6% · exhaustion −0.1', apply: (_s, c) => { c.mil.readiness = clamp(c.mil.readiness - 0.06, 0, 1); c.mil.exhaustion = clamp(c.mil.exhaustion - 0.1, 0, 1); return 'Two weeks behind the line for every worn-out unit. The line is thinner, and it sleeps.'; } },
    ],
    lapse: (_s, c) => { c.mil.readiness = clamp(c.mil.readiness - 0.08, 0, 1); c.mil.exhaustion = clamp(c.mil.exhaustion + 0.05, 0, 1); return 'Units deserted en masse.'; },
  },
  {
    id: 'mercenaries', icon: '🪖', title: 'Soldiers for rent', weight: 1, cooldown: 140,
    eligible: (s, c) => (isAtWar(s, c.id) ? {} : null),
    text: () => 'Their office has a fountain and no sign. They offer four thousand men, trained by armies that no longer want them, ready by the end of the month. "We do not ask why," says their director. "You do not ask how."',
    options: [
      { label: 'Hire them', hint: 'Costs 0.4% of GDP · troops +3% · readiness +5% · reputation −4 · military −3', enabled: canPay(0.004), apply: (s, c) => { sway(c, 'military', -3); pay(s, c, 0.004); c.mil.troops *= 1.03; c.mil.readiness = clamp(c.mil.readiness + 0.05, 0, 1); rep(c, -4); return 'They arrive in good boots, without badges. Your own soldiers do not sit with them.'; } },
      { label: 'Leave', hint: 'Nothing changes', apply: () => 'On the way out you count the cars in the yard. Somebody else is hiring.' },
    ],
  },
  {
    id: 'allied_exercise', icon: '🎯', title: 'War games with {a}', weight: 1, cooldown: 150,
    eligible: (s, c) => { const a = alliesOf(s, c.id).filter((x) => s.countries[x].alive && !isAtWar(s, x)); return a.length ? { a: pickOf(s, a) } : null; },
    text: (s, _c, d) => `${Land(s, d.a)} wants to practise what your treaty promises: thirty thousand soldiers, ten days, live ammunition, on your ground. You would learn a lot. So would everyone who watches through binoculars.`,
    options: [
      { label: 'Host it, all ten days', hint: 'Costs 0.2% of GDP · readiness +5% · military technology +1 · relations +10 · your rival is annoyed', enabled: canPay(0.002), apply: (s, c, d) => { pay(s, c, 0.002); c.mil.readiness = clamp(c.mil.readiness + 0.05, 0, 1); c.mil.milTech += 1; addRelation(s, c.id, d.a, 10); const r = rival(s); if (r) addRelation(s, c.id, r.id, -4); return 'The two armies find that their radios do not fit together. Better now than later.'; } },
      { label: 'Send one company', hint: 'Costs 0.05% of GDP · relations +4', enabled: canPay(0.0005), apply: (s, c, d) => { pay(s, c, 0.0005); addRelation(s, c.id, d.a, 4); return `A hundred and twenty of yours, in somebody else's field kitchen. They come home with new badges.`; } },
      { label: 'Not this year', hint: 'Relations −3', apply: (s, c, d) => { addRelation(s, c.id, d.a, -3); return `${Land(s, d.a)} says it understands, and holds the exercise with someone else.`; } },
    ],
  },
  {
    id: 'tech_licence', icon: '📡', title: '{O} will sell you its secrets', weight: 1, cooldown: 190,
    eligible: (s, c) => { const o = s.countries.filter((x) => x.alive && x.id !== c.id && x.eco.tech > c.eco.tech + 8 && getRelation(s, c.id, x.id) > 0 && !isAtWar(s, x.id)).sort((a, b) => getRelation(s, c.id, b.id) - getRelation(s, c.id, a.id))[0]; return o ? { o: o.id } : null; },
    text: (s, _c, d) => `A firm from ${land(s, d.o)} makes in one hour what your factories make in a day. It is willing to sell you the drawings, the machines and two years of its engineers. The price has been written on a separate sheet, and your finance minister has gone quiet.`,
    options: [
      { label: 'Buy the drawings', hint: 'Costs 0.8% of GDP · technology +3 · relations +10', enabled: canPay(0.008), apply: (s, c, d) => { pay(s, c, 0.008); c.eco.tech = clamp(c.eco.tech + 3, 0, 100); addRelation(s, c.id, d.o, 10); return 'The machines arrive in forty crates, with instructions in a language nobody speaks. By winter they run.'; } },
      { label: 'Copy them at night', hint: 'Secret · it costs money · if you are caught, reputation −4 and relations fall', apply: (s, c, d) => runOp(s, c.id, d.o, 'steal').message },
      { label: 'Thank them and pass', hint: 'Nothing changes', apply: () => 'Your factories go on taking a day.' },
    ],
  },
  {
    id: 'free_zone', icon: '🏭', title: 'Open the border to {o}', weight: 1, cooldown: 190,
    eligible: (s, c, geo) => { const n = neighborsOf(s, geo, c.id).filter((x) => s.countries[x].alive && getRelation(s, c.id, x) > 10 && !partnersOf(s, c.id, 'trade').includes(x)); return n.length ? { o: pickOf(s, n) } : null; },
    text: (s, c, d) => `At ${borderTown(s, c, d.o, 'free_zone')} lorries wait nine hours for a stamp. ${Land(s, d.o)} proposes to do away with the stamp. The traders have already baked a cake. The customs officers have not.`,
    options: [
      { label: 'Do away with it', hint: 'Costs 0.2% of GDP · a trade agreement · relations +8 · unions −4', enabled: canPay(0.002), apply: (s, c, d) => { sway(c, 'labour', -4); pay(s, c, 0.002); applyTreaty(s, c.id, d.o, 'trade', true); addRelation(s, c.id, d.o, 8); return 'The barrier goes to a museum. The town finds out how many people were living off nine-hour waits.'; } },
      { label: 'Ask for more', hint: 'Relations −2 · unions +2', apply: (s, c, d) => { sway(c, 'labour', 2); addRelation(s, c.id, d.o, -2); return 'You ask for more, and so do they. The lorries wait.'; } },
    ],
  },
  {
    id: 'world_cup', icon: '⚽', title: 'Champions of the world', weight: 0.7, cooldown: 300,
    eligible: (_s, c) => (c.eco.stability < 90 ? {} : null),
    text: (_s, c) => `In the ninety-third minute, off the post and in. ${c.name} has won the World Cup. Nobody in ${capitalOf(c)} will sleep tonight, and the team lands at noon.`,
    options: [
      { label: 'Give the country the day off', hint: 'Costs 0.1% of GDP · stability +6', enabled: canPay(0.001), apply: (s, c) => { pay(s, c, 0.001); stab(c, 6); return 'Three days, in the end. Nobody asked, nobody minded.'; } },
      { label: 'Sell the shirts', hint: 'Gain 0.25% of GDP · stability +2', apply: (_s, c) => { c.eco.cash += 0.0025 * c.eco.gdp; stab(c, 2); return `The shirt sells out in eleven countries. ${money(c, 0.005)} in a month, from cotton.`; } },
    ],
  },
  {
    id: 'cyber_blackout', icon: '🖥', title: 'The cash machines are dead', weight: 1, cooldown: 150,
    eligible: (s, c) => (c.eco.tech > 25 && s.tick > 40 ? {} : null),
    text: (s, c) => `Since seven this morning no card works anywhere in ${c.name}. In ${town(s, c, 'cyber_blackout')} a baker is writing down what people owe in a school exercise book. Nobody knows who did it. Nobody knows how long the book will last.`,
    options: [
      { label: 'Get everyone who can fix it into one room', hint: 'Costs 0.25% of GDP · back within days', enabled: canPay(0.0025), apply: (s, c) => { pay(s, c, 0.0025); return 'Four days, sixty people, a great many pizzas. On the fifth day the baker gets paid.'; } },
      { label: 'Say it was your rival', hint: 'Stability +1 · relations with your rival −10 · you have no proof', apply: (s, c) => { const r = rival(s); if (r) addRelation(s, c.id, r.id, -10); stab(c, 1); return r ? `You say it was ${land(s, r.id)}. You may even be right.` : 'You say it was "a foreign power" and leave it at that.'; } },
      { label: 'Wait', hint: 'Stability −3 · productivity −0.2%', apply: (_s, c) => { stab(c, -3); c.eco.tfp *= 0.998; return 'It takes three weeks. Some of what was in the exercise book is never paid back.'; } },
    ],
  },
];

import { geoRefGet } from './geoRef';
function geoRef(_s: GameState): Geo { return geoRefGet(); }
void logEvent;

/** Public approval (or elite loyalty): a transparent function of how the country is doing. */
export { approval } from './approval';
import { approval } from './approval';
function electionResult(s: GameState, c: Country, bonus: number): string {
  const pct = clamp(approval(s, c) + bonus + (nextRand(s) - 0.5) * 14, 0, 100);
  const free = c.gov === 'D' || c.gov === 'F';
  if (pct >= 50) {
    stab(c, pct > 65 ? 6 : 3); rep(c, free ? 1 : 0);
    const msg = pct > 65 ? `A landslide: ${pct.toFixed(0)}%! Your mandate is stronger than ever.` : `You held on with ${pct.toFixed(0)}%.`;
    logEvent(s, `${free ? 'Election' : 'Leadership congress'}: ${msg}`, 'diplo', [c.id], true);
    return msg;
  }
  stab(c, -7);
  c.budget.taxIncome = clamp(c.budget.taxIncome - 0.015, 0, 0.6);
  c.eco.cash -= 0.004 * c.eco.gdp;
  const msg = free ? `Defeat (${pct.toFixed(0)}%). The new government cuts income tax and raids the treasury.` : `The faction coup succeeded (${pct.toFixed(0)}% loyalty). A new clique takes over and spends freely.`;
  logEvent(s, `${free ? 'Election' : 'Leadership congress'}: ${msg}`, 'danger', [c.id], true, { big: true, prov: c.capital });
  return msg;
}
/** Schedules the player's next election / congress (every four years). */
export function stepCalendar(s: GameState) {
  const c = s.countries[s.player];
  if (!c.alive || (s.legacy && s.settings.mode === 'legacy')) return; // Legacy runs its own elections
  if (s.stats.nextVote === undefined) s.stats.nextVote = 96 + Math.floor(nextRand(s) * 30);
  if (s.tick >= s.stats.nextVote) {
    s.scheduled.push({ tick: s.tick, id: c.gov === 'D' || c.gov === 'F' ? 'election' : 'party_congress', data: {} });
    s.stats.nextVote += 208;
  }
}
