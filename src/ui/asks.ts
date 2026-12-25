/** What two countries can agree on, in the words of the desktop: the name, and in one line what it gives you. */
import type { Goal } from '../sim/negotiate';

export const ASK: Record<Goal, string> = { trade: 'A trade agreement', nap: 'A non-aggression pact', coop: 'Military cooperation', alliance: 'A defensive alliance', aid: 'Money', relief: 'An end to their sanctions' };
/** one line each: the list at a summit and the draft of a treaty have to fit without scrolling */
export const GET: Record<Goal, string> = { trade: 'More trade, and warmer relations.', nap: 'Whoever breaks it loses their good name.', coop: 'Joint exercises and shared technology.', alliance: 'Each defends the other when attacked.', aid: 'They send you 0.5% of their GDP.', relief: 'They lift their sanctions on you.' };
