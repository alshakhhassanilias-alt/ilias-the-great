/**
 * Situations: stories that unfold over months, not one-off pop-ups. Each one fits a kind of country (a desert state
 * runs out of water, a monarchy's court plots, a country next to a war takes in its refugees, an indebted one fights its
 * creditors over the price of bread), and what you choose decides what comes next. Every theme has two tellings, two
 * different stories: when it returns, years later, the other one opens and remembers what you did (sitkit.ts). The
 * director (director.ts) opens one every few weeks, in a different order every game.
 */
import { situationEvents, type Situation } from './sitkit';
import { SITS1 } from './sits1';
import { SITS2 } from './sits2';
import { SITS3 } from './sits3';
import type { EventDef } from './eventkit';

export type { Situation } from './sitkit';
export const SITUATIONS: Situation[] = [...SITS1, ...SITS2, ...SITS3];
/** Every stage of every situation as an inbox decision (weight 0: only the director opens them). */
export const EVENTS13: EventDef[] = situationEvents(SITUATIONS, { stab: -1 });
