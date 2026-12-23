/**
 * The sum behind a stand-off (sim/reckon.ts), on its cards and on the page of a country that is in one: would the one who
 * threatens attack, and would the other give in? Whoever reads it knows what will happen, and what could change it.
 */
import { store } from '../state/store';
import { NEED } from '../sim/plots';
import { HALF, HALFWAY, aimText, askText, marchSums, wayOut, yieldSums } from '../sim/reckon';
import { openDays, openSide, standoffById, type Standoff } from '../sim/standoff';
import { arcQuarrel } from '../sim/events5';
import { inText, upperFirst } from '../sim/log';
import type { Country } from '../sim/types';
import { SumView } from './PlotSum';
import { Section } from './widgets';

export function QuarrelSum({ k }: { k: Standoff }) {
  const s = store.state;
  if (!s || !s.countries[k.a]?.alive || !s.countries[k.b]?.alive) return null;
  const nm = (id: number) => (id === s.player ? 'you' : inText(s, id));
  // your own threat: what counts is whether they give in
  if (k.a === s.player) {
    const sum = yieldSums(s, store.geo, k);
    return <SumView sum={sum} who={upperFirst(nm(k.b))} sure="ready to give in" nice yes="It gives in" no={sum.total >= HALFWAY ? 'It would agree to half' : 'It would not give in'} mid={HALFWAY} none="Nothing speaks against it" note={`It gives in from ${NEED}. From ${HALFWAY} it would agree to half.`} />;
  }
  const sum = marchSums(s, store.geo, k), w = wayOut(s, k, sum.total);
  return <SumView sum={sum} who={upperFirst(nm(k.a))} yes={w === 'war' ? 'It would attack' : 'It may not attack: a treaty forbids it'} no={w === 'half' ? 'It would take half, or close its markets' : 'It would go home'} mid={HALF}
    note={`On the day: from ${NEED} it attacks. From ${HALF} it takes half, or closes its markets if nobody offers it. Below that it goes home.`} />;
}
export function StandoffSum({ d }: { d: Record<string, number> }) {
  const s = store.state, k = s && (d.k !== undefined ? standoffById(s, d.k) : arcQuarrel(s, d));
  return k ? <QuarrelSum k={k} /> : null;
}

/** On a country's page: the stand-offs it is in, with the sum, and the way to have a say in them. */
export function Quarrels({ c }: { c: Country }) {
  const s = store.state, list = s?.standoffs?.filter((k) => k.a === c.id || k.b === c.id) ?? [];
  if (!s || !list.length) return null;
  const nm = (id: number) => (id === s.player ? 'you' : inText(s, id));
  return (
    <Section title={list.length > 1 ? 'Stand-offs' : 'A stand-off'} hint="their reasons, counted">
      {list.map((k) => {
        const n = Math.max(1, k.next - s.tick), mine = k.b === s.player;
        const open = mine ? k.stage === 3 : k.a !== s.player && k.stage >= 2 && !k.asked;
        return (
          <div key={k.id} className="quarrel">
            <p>{upperFirst(nm(k.a))} {k.a === s.player ? 'want' : 'wants'} {askText(s, k)}. {aimText(s, k)} {k.stage === 3 && `The day is ${n === 1 ? 'next week' : `in ${n} weeks`}.`}{k.stage === 1 && `${upperFirst(nm(k.b))} ${mine ? 'have' : 'has'} not answered yet.`}</p>
            <QuarrelSum k={k} />
            {open && <button className="btn primary" onClick={() => { const u = mine ? openDays(s, k) : openSide(s, k); if (u) store.openInbox(u); store.notify(); }}>{mine ? 'Do something about it' : 'Have a say in it'}</button>}
          </div>
        );
      })}
    </Section>
  );
}
