/** What two countries can agree on, in the words of the desktop: the name, and in one line what it gives you. */
import { upperFirst } from '../sim/log';
import { fmtMoney } from './format';
import type { Goal, Term } from '../sim/negotiate';

export const ASK: Record<Goal, string> = { trade: 'A trade agreement', nap: 'A non-aggression pact', coop: 'Military cooperation', alliance: 'A defensive alliance', aid: 'Money', relief: 'An end to their sanctions' };
/** one line each: the list at a summit and the draft of a treaty have to fit without scrolling */
export const GET: Record<Goal, string> = { trade: 'More trade, and warmer relations.', nap: 'Whoever breaks it loses their good name.', coop: 'Joint exercises and shared technology.', alliance: 'Each defends the other when attacked.', aid: 'They send you 0.5% of their GDP.', relief: 'They lift their sanctions on you.' };

export const CASH: Partial<Record<Term, number>> = { cash1: 0.001, cash3: 0.003, cash6: 0.006 };
export const and = (x: string[]) => (x.length < 2 ? x[0] ?? '' : `${x.slice(0, -1).join(', ')} and ${x[x.length - 1]}`);
/** What the draft costs you, added up. Every effect of `negotiate` on you must be in here. */
export function costOf(give: Term[], goal: Goal, gdp: number, them: string, rival: string): string {
  const has = (k: Term) => give.includes(k), cash = give.find((k) => CASH[k]), out: string[] = [];
  const now = (cash ? CASH[cash]! : 0) + (has('arms') ? 0.001 : 0) + (has('energy') ? 0.001 : 0), pc = (has('visit') ? 6 : 0) + (has('apology') ? 8 : 0);
  if (now) out.push(fmtMoney(now * gdp));
  if (has('loan')) out.push(`${fmtMoney(0.005 * gdp)} lent at 2% for five years`);
  if (pc) out.push(`${pc} political capital`);
  if (has('withdraw')) out.push('army readiness −5%');
  if (rival && (has('cut') || has('backing'))) out.push(`${has('cut') ? 'your treaties and ' : ''}${(has('cut') ? 20 : 0) + (has('backing') ? 12 : 0)} points of relations with ${rival}`);
  const also: string[] = [];
  if (has('guarantee') || goal === 'alliance') also.push(`you may be called to defend ${them}`);
  if (has('apology')) also.push('nationalists at home will be angry');
  if (has('arms') || has('tech')) also.push(`${has('tech') ? 'their technology' : ''}${has('tech') && has('arms') ? ' and ' : ''}${has('arms') ? 'their army' : ''} ${has('tech') && has('arms') ? 'get' : 'gets'} stronger`);
  const a = out.length ? `It costs you ${and(out)}.` : '', b = also.length ? `${upperFirst(and(also))}.` : '';
  return `${a} ${b}`.trim();
}
