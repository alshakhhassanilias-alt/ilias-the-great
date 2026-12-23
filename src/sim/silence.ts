/**
 * What happens when the player gives no answer to a card of the ordinary tables (events.ts, events2.ts, events3.ts).
 * Silence is an answer too, usually a little worse than the worst one you could have given. Offers simply go away.
 */
import type { EventDef } from './eventkit';
import type { Country, GameState } from './types';
import { Land, land } from './cards';
import { sway } from './domestic';
import { rep, stab } from './eventkit';
import { addRelation } from './relations';

type D = Record<string, number>;
const says = (v: { stab?: number; rep?: number; with?: string; rel?: number; fac?: [Parameters<typeof sway>[1], number] }, text: string) => (s: GameState, c: Country, d: D): string => {
  if (v.stab) stab(c, v.stab);
  if (v.rep) rep(c, v.rep);
  if (v.rel && v.with && d[v.with] !== undefined) addRelation(s, c.id, d[v.with], v.rel);
  if (v.fac) sway(c, v.fac[0], v.fac[1]);
  return text.replace(/\{(\w+)\}/g, (_m, k: string) => (d[k] !== undefined ? land(s, d[k]) : d[k[0].toLowerCase() + k.slice(1)] !== undefined ? Land(s, d[k[0].toLowerCase() + k.slice(1)]) : 'them'));
};

const SILENCE: Record<string, EventDef['lapse']> = {
  // crises: they go on without you
  strike: says({ stab: -4, fac: ['labour', -4] }, 'Friday comes and the trains stop. The unions say you did not even call.'),
  oil_spike: says({ stab: -4 }, 'The taxis stay where they are. In the end the drivers get tired, and angrier.'),
  border_incident: says({ stab: -1, with: 'n', rel: -4, fac: ['nationalists', -6] }, 'Four funerals, and not a word from you.'),
  disaster: says({ stab: -6, rep: -1, fac: ['regions', -8] }, 'Neighbours dig each other out. They will tell their children who did not come.'),
  scandal: says({ stab: -5, rep: -1 }, 'The story runs without a comment from you. It says so in the headline.'),
  refugees: says({ stab: -2, rep: -3 }, 'Nobody gave an order. Half the gate was open and half was shut, and people were hurt in between.'),
  rates: says({ stab: -1 }, 'The governor waited until Wednesday night, and then did nothing. Prices go on rising.'),
  coup_plot: says({ stab: -5, fac: ['military', -3] }, 'The seven colonels had a fourth meeting. There were nine of them.'),
  harvest: says({ stab: -5, fac: ['regions', -4] }, 'The flour ran out in the sixth week, just as the paper on your desk had said.'),
  tax_demand: says({ stab: -2 }, 'You said nothing. The clip has nineteen million views now.'),
  ally_aid: says({ rep: -2, with: 'a', rel: -10 }, 'The ambassador of {a} stopped calling. That was worse than a no.'),
  pipeline_cutoff: says({ stab: -4 }, 'The pressure falls a little more every day. Schools close at noon.'),
  spy_scandal: says({ rep: -1 }, 'Somebody warned them. Three desks were empty by the time you looked.'),
  trade_war: says({ stab: -1, with: 'x', rel: -4, fac: ['business', -4] }, 'The month ended, and the tariff came. Nine hundred people are sent home.'),
  pandemic: says({ stab: -6, rep: -2 }, 'The week in which a decision would have helped is over.'),
  cyberattack: says({ stab: -3 }, 'The machines come back by themselves. So can whoever switched them off.'),
  cyber_blackout: says({ stab: -3 }, 'It takes three weeks. Some of what was in the exercise book is never paid back.'),
  housing: says({ stab: -3 }, 'The students hung a second banner: IS ANYBODY THERE?'),
  pension: says({ stab: -1 }, 'Somebody else published the report. It has your fingerprints on it.'),
  bank_run: says({ stab: -7, fac: ['business', -5] }, 'Thursday came. The doors stayed shut, and so did yours.'),
  crisis_response: says({ stab: -3 }, 'The crisis arrived, and found nobody at home.'),
  coup_in_ally: says({ rep: -2, with: 'a', rel: -8 }, 'The telephone in the kitchen rang out.'),
  arms_race: says({ with: 'n', rel: -2, fac: ['military', -4] }, 'The chief of staff asked twice, and did not ask a third time.'),
  nuclear_scare: says({ stab: -2 }, 'Schools opened. Half the classrooms were empty.'),
  brain_drain: says({ stab: -1 }, 'The second wall is nearly full.'),
  naval_standoff: says({ rep: -2, with: 'o', rel: -2 }, 'Your captain had no orders, and went home. The gas is theirs.'),
  airspace_incident: says({ stab: -2, fac: ['military', -4] }, 'They flew another circle, lower, and left when they felt like it.'),
  neighbor_hunger: says({ rep: -2, with: 'o', rel: -5 }, 'The minister waited two days in a hotel, and drove home.'),
  neighbor_collapse: says({}, 'Someone else decided what happens in {o}. You read it in the paper.'),
  sanction_pressure: says({ with: 'l', rel: -5 }, 'The envoy took your silence for a no, and wrote it down as one.'),
  humanitarian: says({ with: 'x', rel: -2 }, 'The letter goes into a folder with the others.'),
  summit_invite: says({ rep: -2 }, 'In the photograph you are half hidden behind a pillar.'),
  emergency_powers: says({ stab: -1 }, 'The draft stays on your desk. The minister has made copies.'),
  legacy_health: says({ stab: -1 }, 'You cancelled two speeches without a reason. By evening the city had found eleven.'),
  legacy_family: says({ stab: -1 }, 'You asked nobody, and nobody dared to tell you. The papers did.'),
  legacy_attempt: says({ stab: -2 }, 'The country waited for you to say something. You were still shaking.'),
  legacy_memoir: says({}, 'Nobody asks again. They have begun to guess.'),
  opp_scandal: says({}, 'The government got through the week. Nobody pushed.'),
  opp_split: says({}, 'They argued until the lights went off, and will meet again.'),
  opp_unity: says({}, 'They took your silence for a no.'),
  // offers: they go to somebody else
  tech: says({}, 'They stopped waiting for you. The laboratory is empty, and the light is still on.'),
  investment: says({ with: 'from', rel: -2 }, 'The delegation flew home. They are building next door.'),
  trade_offer: says({ with: 'from', rel: -2 }, 'The draft was signed by somebody else.'),
  arms_deal: says({}, 'He found another seller. He always does.'),
  deposit: says({}, 'The well is capped until somebody decides something. The man in the clean car keeps his window down.'),
  oil_province: says({}, 'They put the cap back on. The goats have the field to themselves again.'),
  peace_conference: says({}, 'Somebody else had rooms, or nobody did.'),
  energy_deal: says({}, 'The offer is off the table. So is the number.'),
  pipeline_bonus: says({}, 'The pipe stays the size it was.'),
  defector: says({ rep: -1 }, 'He waited nine days in an interview room, and asked for his suitcase back.'),
  proxy_support: says({}, 'The three men paid for the hotel themselves, and left.'),
  olympics: says({}, 'The committee has gone to look at another river.'),
  olympics_payoff: says({}, 'The village stands empty. Somebody has started to take the door handles.'),
  green_transition: says({}, 'The map is back in its tube.'),
  tech_giant: says({ stab: -1 }, 'It opened four more warehouses while you were thinking.'),
  skilled_migration: says({}, 'Most of them have found another country.'),
  boom_response: says({}, 'It boomed, it wobbled, it settled. You were not in it.'),
  treasury_plan: says({}, 'The minister put the pencil away.'),
  rival_summit: says({ with: 'o', rel: -4 }, 'The house by the lake was heated for nothing.'),
  mercenaries: says({}, 'Somebody else is hiring.'),
  allied_exercise: says({ with: 'a', rel: -4 }, '{A} held the exercise without you.'),
  tech_licence: says({}, 'They sold the drawings to somebody who answers letters.'),
  free_zone: says({}, 'The lorries wait. The cake was eaten by the customs officers.'),
  world_cup: says({ stab: 3 }, 'The country took the day off without asking.'),
};
export function withSilence(list: EventDef[]): EventDef[] {
  for (const d of list) if (!d.lapse && SILENCE[d.id]) d.lapse = SILENCE[d.id];
  return list;
}
