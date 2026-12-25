/**
 * Who remembers you. Some answers leave a mark: a person or a country that will not forget what you did (`back` on an
 * answer in the situations, sitkit.ts; `leave` from anywhere else). The mark keeps the same person, the same town and
 * the same neighbour, and waits for its moment: a war, a losing front, a shaky government, or simply a quiet year.
 * Then they come back (comebacks.ts), and what they do is real.
 *
 * This file only holds the marks, so that everything may import it.
 */
import type { GameState } from './types';

export type MarkKind = keyof typeof KINDS;
export interface Mark { kind: MarkKind; /** the week you did it */ t: number; /** the answer: opening card × 10 + answer (as in sitkit `remember`) */ did: number; /** the same person, town and countries as then */ d: Record<string, number> }
export interface Past { marks: Mark[]; /** nobody comes back before this week */ next: number; /** how many have come back */ told: number }
type Mood = 'grateful' | 'bitter' | 'waiting';

/** Who they are, whose name to use (`salt` in the situation's cards), which situation they come from, and how they feel about you. */
export const KINDS = {
  star: { who: 'the general', salt: 'gen', theme: 'general', mood: 'bitter' },
  starfriend: { who: 'the general', salt: 'gen', theme: 'general', mood: 'grateful' },
  plotter: { who: 'the host', salt: 'prince', theme: 'court', mood: 'waiting' },
  poet: { who: 'the poet', salt: 'opp', theme: 'shot', mood: 'grateful' },
  poetforce: { who: 'the poet', salt: 'opp', theme: 'shot', mood: 'bitter' },
  preacher: { who: 'the preacher', salt: 'cleric', theme: 'preacher', mood: 'grateful' },
  chairs: { who: 'the preacher', salt: 'cleric', theme: 'preacher', mood: 'bitter' },
  rival: { who: 'your rival', salt: 'opp', theme: 'debate', mood: 'grateful' },
  file: { who: 'your rival', salt: 'opp', theme: 'debate', mood: 'bitter' },
  villages: { who: 'forty villages', salt: '', theme: 'flood', mood: 'bitter' },
  comic: { who: 'the comedian', salt: 'comic', theme: 'reporter', mood: 'waiting' },
  comicoff: { who: 'the comedian', salt: 'comic', theme: 'reporter', mood: 'bitter' },
  reporter: { who: 'the reporter', salt: 'reporter', theme: 'reporter', mood: 'grateful' },
  pension: { who: 'two million pensioners', salt: '', theme: 'bankrun', mood: 'bitter' },
  bank: { who: 'the bank', salt: '', theme: 'bankrun', mood: 'grateful' },
  startup: { who: 'the founder', salt: 'founder', theme: 'unicorn', mood: 'grateful' },
  startupgone: { who: 'the founder', salt: 'founder', theme: 'unicorn', mood: 'waiting' },
  records: { who: 'somebody with a copy', salt: '', theme: 'unicorn', mood: 'waiting' },
  land: { who: 'the farmers', salt: '', theme: 'patron', mood: 'bitter' },
  strings: { who: 'the envoy', salt: '', theme: 'patron', mood: 'waiting' },
  kidnap: { who: 'the kidnappers', salt: '', theme: 'hostages', mood: 'waiting' },
  nurse: { who: 'the nurse', salt: 'nurse', theme: 'hostages', mood: 'grateful' },
  gang: { who: 'the gang', salt: '', theme: 'ransom', mood: 'waiting' },
  hill: { who: 'their generals', salt: '', theme: 'ultimatum', mood: 'waiting' },
  eleven: { who: 'a child under a bed', salt: 'daughter', theme: 'ultimatum', mood: 'bitter' },
  train: { who: 'somebody at the barrier', salt: '', theme: 'refugees', mood: 'bitter' },
  newcomers: { who: 'the newcomers', salt: '', theme: 'refugees', mood: 'grateful' },
  miners: { who: 'thirty-three miners', salt: '', theme: 'miners', mood: 'grateful' },
  garrison: { who: 'the garrison', salt: '', theme: 'mutiny', mood: 'grateful' },
  defector: { who: 'the man with the suitcase', salt: '', theme: 'defector', mood: 'grateful' },
  players: { who: 'five footballers', salt: '', theme: 'defector', mood: 'grateful' },
  wig: { who: 'somebody in the clinic', salt: '', theme: 'heir', mood: 'waiting' },
  teacher: { who: 'the pupils', salt: 'teach', theme: 'launch', mood: 'grateful' },
  concrete: { who: 'the archaeologist', salt: 'arch', theme: 'find', mood: 'bitter' },
  miller: { who: 'the clerk', salt: 'miller', theme: 'bread', mood: 'grateful' },
  rescuers: { who: 'the rescue teams', salt: '', theme: 'quake', mood: 'grateful' },
  nonsense: { who: 'their generals', salt: '', theme: 'spies', mood: 'waiting' },
  major: { who: 'the major', salt: 'major', theme: 'spies', mood: 'waiting' },
  names: { who: 'the author', salt: 'hist', theme: 'minority', mood: 'bitter' },
  tycoon: { who: 'the tycoon', salt: 'tycoon', theme: 'tycoon', mood: 'bitter' },
  dam: { who: 'the keeper of the dam', salt: 'dam', theme: 'flood', mood: 'waiting' },
  pilot: { who: 'the pilot', salt: '', theme: 'spillover', mood: 'grateful' },
  network: { who: 'the company', salt: '', theme: 'vendor', mood: 'waiting' },
  table: { who: 'both of them', salt: '', theme: 'talks', mood: 'grateful' },
  /** a country you helped: with money (did 1) or by fighting its war (did 2) */
  friend: { who: 'the country you helped', salt: '', theme: '', mood: 'grateful' },
} satisfies Record<string, { who: string; salt: string; theme: string; mood: Mood }>;

/** After eight years people have other things to remember. */
export const FORGET = 416;

/** Somebody will remember this. One mark of a kind at a time (one per country you helped); a newer one replaces it. */
export function leave(s: GameState, kind: MarkKind, d: Record<string, number>, did: number) {
  const P = (s.past ??= { marks: [], next: 0, told: 0 }), keep: Record<string, number> = {};
  for (const k of ['k', 'p', 'n', 'a', 'b']) if (d[k] !== undefined) keep[k] = d[k];
  P.marks = P.marks.filter((m) => m.kind !== kind || (kind === 'friend' && m.d.n !== d.n));
  P.marks.push({ kind, t: s.tick, did, d: keep });
}
/** They are gone, or have been answered. */
export function forget(s: GameState, kind: MarkKind) { if (s.past) s.past.marks = s.past.marks.filter((m) => m.kind !== kind); }
/** You helped a country: with money (1) or with soldiers (2). Soldiers count for more, so money does not replace them. */
export function helpedCountry(s: GameState, n: number, did: 1 | 2) {
  const old = s.past?.marks.find((m) => m.kind === 'friend' && m.d.n === n);
  if (old && old.did >= did) { old.t = did === old.did && did === 2 ? s.tick : old.t; return; }
  leave(s, 'friend', { n }, did);
}
