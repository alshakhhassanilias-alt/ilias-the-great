/**
 * How a decision card speaks. The tables (events*.ts, story.ts) hold the stories; this file holds what they share:
 * names of real places and invented people (the same ones every time the card is read), titles and answers that name
 * the countries they are about ("Back {a}"), and `chipsOf`, which cuts an answer's hint into its effects so the
 * screen can show each one by itself, coloured by whether it helps or hurts, with the odds of a gamble as a number.
 *
 * Writing a card: say who, where and what is at stake in two to four short sentences. Every answer costs something or
 * somebody, and its hint says all of it: stability, reputation, money and political capital are checked by a test that
 * presses every button (tests/sim.test.ts, "round 59"). The result tells what was seen, not what was decided.
 */
import type { EventDef } from './eventkit';
import type { Country, GameState } from './types';
import { geoRefGet } from './geoRef';
import { inText, upperFirst } from './log';
import { personName } from './leaders';
import { isFemaleName } from './names';
import { placeName } from './places';
import { hash01 } from './rng';

type D = Record<string, number>;

/** what makes the draws of a card differ from the last time it came up */
const when = (s: GameState, id: string) => s.eventCooldown[id] ?? 0;

/** "the United States" / "Egypt", and the same at the start of a sentence */
export function land(s: GameState, id: number): string { return s.countries[id] ? inText(s, id) : 'another country'; }
export function Land(s: GameState, id: number): string { return upperFirst(land(s, id)); }

/** One of a card's variants, the same one for as long as the card is open. */
export function oneOf<T>(s: GameState, id: string, list: T[]): T { return list[Math.floor(hash01('card', id, when(s, id), s.settings.seed) * list.length) % list.length]; }

/** An invented person of this country who belongs to this card. */
export function folk(s: GameState, c: Country, id: string): string { return personName(c, `card:${id}`, Math.floor(hash01('folk', id, when(s, id), s.settings.seed) * 9973)); }
export const he = (name: string) => (isFemaleName(name) ? 'she' : 'he');
export const him = (name: string) => (isFemaleName(name) ? 'her' : 'him');
export const his = (name: string) => (isFemaleName(name) ? 'her' : 'his');
export const He = (name: string) => (isFemaleName(name) ? 'She' : 'He');
export const His = (name: string) => (isFemaleName(name) ? 'Her' : 'His');

/** A town of this country, not the capital if there is another. */
export function town(s: GameState, c: Country, id: string): string {
  const list = c.provinces.filter((p) => p !== c.capital);
  return placeName(list.length ? list[Math.floor(hash01('town', id, when(s, id), s.settings.seed) * list.length)] : c.capital);
}
/** A town of this country on the border with `x` (any town if they do not touch). */
export function borderTown(s: GameState, c: Country, x: number, id: string): string {
  const geo = geoRefGet();
  const list = geo ? c.provinces.filter((p) => (geo.adj[p] ?? []).some((q) => s.owner[q] === x)) : [];
  return list.length ? placeName(list[Math.floor(hash01('btown', id, when(s, id), s.settings.seed) * list.length)]) : town(s, c, id);
}
export function capitalOf(c: Country): string { return placeName(c.capital); }

/** Put the countries of a card's data into its words: "Back {a}" → "Back Iran", "{N} answers" → "The Philippines answers". */
export function fill(s: GameState, d: D | undefined, text: string): string {
  if (!text.includes('{')) return text;
  return text.replace(/\{(\w+)\}/g, (_m, k: string) => {
    if (d?.[k] !== undefined) return land(s, d[k]);
    const low = k[0].toLowerCase() + k.slice(1);
    return d?.[low] !== undefined ? Land(s, d[low]) : 'them';
  });
}
/** What a card is called, for this game's countries and people. */
export function titleOf(s: GameState, def: EventDef, d: D | undefined): string {
  const c = s.countries[s.player];
  try { return def.titled && d ? def.titled(s, c, d) : fill(s, d, def.title); } catch { return def.title.replace(/\{\w+\}/g, 'them'); }
}
/** A card's answers with the names filled in. */
export function answersOf(s: GameState, def: EventDef, d: D | undefined): { label: string; hint: string }[] {
  const c = s.countries[s.player];
  return def.options.map((o) => ({ label: fill(s, d, d && o.says ? o.says(s, c, d) : o.label), hint: fill(s, d, d && o.tells ? o.tells(s, c, d) : o.hint) }));
}

// ------------------------------------------------------------------ no story twice
/** Cards from different tables that tell the same story. While one is on the desk, or for a year and a half after it, the others wait. */
const TOPICS: string[][] = [
  ['strike', 'sit_strike', 'strike_return', 'wage_spiral'], ['refugees', 'sit_refugees', 'sit_b_train', 'sit_b_pupil', 'sit_b_battalion'], ['scandal', 'sit_scandal', 'min_scandal', 'arc_leaks'],
  ['cyberattack', 'cyber_blackout', 'sit_cyber', 'sit_ransom', 'arc_blackout', 'sit_b_gang'], ['bank_run', 'sit_bankrun', 'arc_bank', 'sit_b_bank', 'sit_b_pension'], ['pandemic', 'sit_outbreak', 'arc_epidemic'],
  ['olympics', 'sit_games'], ['brain_drain', 'sit_braindrain'], ['spy_scandal', 'rival_spies', 'sit_spies'], ['border_incident', 'rival_buildup', 'sit_border', 'sit_ultimatum', 'arc_standoff', 'sit_b_hill'],
  ['defector', 'sit_defector'], ['disaster', 'sit_quake', 'sit_flood', 'sit_b_dam', 'sit_b_villages', 'sit_b_rescuers'], ['coup_plot', 'arc_coup', 'sit_court', 'sit_plot', 'sit_b_star', 'sit_b_starfriend', 'sit_b_plotter'], ['world_cup', 'sit_cup'], ['hostage_crisis', 'sit_hostages', 'sit_hijack', 'sit_b_kidnap'],
  ['deposit', 'oil_province', 'sit_find', 'sit_gas'], ['investment', 'sit_investor', 'tech_licence'], ['mutiny', 'sit_mutiny', 'sit_b_garrison'], ['separatists', 'arc_separatists', 'sit_minority'], ['oil_spike', 'sit_heatwave'], ['harvest', 'sit_bread', 'sit_locusts'],
  ['peace_conference', 'sit_talks'], ['energy_deal', 'pipeline_bonus', 'sit_pipeline'],
];
const APART = 78;
const topicOf = (id: string) => TOPICS.findIndex((t) => t.some((x) => id === x || id.startsWith(`${x}_`)));
/** Remember that this story has been told (called for every card that reaches the desk). */
export function noteTopic(s: GameState, id: string) { const t = topicOf(id); if (t >= 0) s.stats[`topic:${t}`] = s.tick; }
/** May a card or situation of this name open now, or was its story told too recently? */
export function freshTopic(s: GameState, id: string): boolean {
  const t = topicOf(id);
  if (t < 0) return true;
  const last = s.stats[`topic:${t}`];
  return (last === undefined || s.tick - last >= APART) && !s.inbox.some((x) => topicOf(x.id) === t) && !s.scheduled.some((x) => topicOf(x.id) === t);
}

// ------------------------------------------------------------------ effects, one by one
export interface Chip { text: string; tone: 'cost' | 'good' | 'bad' | 'odds' | 'plain'; /** the chance that it goes well, 0..1 */ p?: number }

/** numbers that hurt when they rise */
const WORSE_UP = /inflation|unemployment|debt|exhaustion|damage|loss|tax\b|income tax|vat|spending|deficit|less sure|more sure/i;
const BAD = /\b(angry|furious|unhappy|uneasy|grumbles?|bitter|suffers?|alarmed|restless|nervous|disappointed|resent|lost|falls?|hit|war begins|at war|casualties|jobs lost|colder|weaker|dearer|leave|riots|chaos|worse|bleeds?|cut off|fear)\b/i;
const GOOD = /\b(pleased|grows?|safe|saved|contained|loyal|grateful|calmer?|better|cheaper|stronger|freed|come home|sharper|ends)\b/i;
const GAMBLE = /\((\d+) in (\d+)\)|\((\d+)%\)|(?:^|chance: )(\d+)%/;

/** An answer's hint as separate effects ("Costs $2B" · "stability +4" · "business −5"). */
export function chipsOf(hint: string): Chip[] {
  return hint.split(' · ').map((raw): Chip => {
    const text = upperFirst(raw.trim());
    if (/^If not|^Lose:|crowd grows/.test(text)) return { text, tone: 'bad' };
    if (/^Nothing is lost/.test(text)) return { text, tone: 'good' };
    if (/^Costs /.test(text)) return { text, tone: 'cost' };
    const g = GAMBLE.exec(text);
    if (g) return { text: upperFirst(text.replace(/ ?\(\d+ in \d+\)/, '')), tone: 'odds', p: g[1] ? Number(g[1]) / Number(g[2]) : Number(g[3] ?? g[4]) / 100 };
    const signs = [...text.matchAll(/([+−])\d/g)].map((m) => m[1]);
    if (signs.length && signs.every((x) => x === signs[0])) {
      const up = signs[0] === '+';
      return { text, tone: up !== WORSE_UP.test(text) ? 'good' : 'bad' };
    }
    if (signs.length) return { text, tone: 'plain' };
    return { text, tone: BAD.test(text) ? 'bad' : GOOD.test(text) ? 'good' : 'plain' };
  }).filter((x) => x.text);
}
