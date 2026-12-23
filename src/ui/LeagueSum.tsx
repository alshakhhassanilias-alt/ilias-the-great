/**
 * The pact against you, on your desk (sim/league.ts): their sum, who sits at the table and why, what would bring each of
 * them home, and which of your friends you can still count on.
 */
import { useState } from 'react';
import { store } from '../state/store';
import { NEED } from '../sim/plots';
import { LAST, LEAVE, actHold, actWoo, fighters, friendsOf, holdNo, holdPrice, leagueOf, leagueSums, openLeague, willOf, wooOf } from '../sim/league';
import { strength } from '../sim/military';
import { inText, upperFirst } from '../sim/log';
import type { ActionResult } from '../sim/actions';
import { Emblem } from './art/Emblem';
import { SumView } from './PlotSum';

const WORD = { sure: 'Would probably come', asked: 'Is thinking about it', out: 'Stays at home', firm: 'Will come' } as const;

export const openPact = () => { const u = store.state && openLeague(store.state); if (u) store.openInbox(u); };

export function LeagueSum() {
  const s = store.state, L = s && leagueOf(s);
  // (toasts are hidden while a card is open: what came of it stands above the table)
  const [said, setSaid] = useState<ActionResult | null>(null);
  if (!s || !L) return null;
  const press = (fn: () => ActionResult) => setSaid(store.act(fn, true));
  const sum = leagueSums(s, store.geo, L), F = fighters(s, store.geo, L), at = L.aim === s.player ? 'you' : inText(s, L.aim), wait = holdNo(s), me = s.countries[s.player];
  const pals = friendsOf(s, L), top = pals.length ? strength(s.countries[pals[0].c]) : 0;
  const shown = pals.filter((p, i) => p.is !== 'sure' || (i < 3 && strength(s.countries[p.c]) > 0.1 * top));
  return (
    <div className="pact-folder">
      <SumBox sum={sum} name={upperFirst(L.name)} at={at} shut={L.shut !== undefined} last={L.met >= LAST - 1} />
      <div className="pact">
        <h4>At their table</h4>
        {said && <p className={`pact-said ${said.ok ? 'good' : 'bad'}`}>{said.message}</p>}
        <p className="pact-note">{wait ?? `Your diplomats can work on one country at a time. Under ${LEAVE} it leaves.`}</p>
        {L.members.map((m) => {
          const w = willOf(s, m.c), o = wooOf(s, m.c), C = s.countries[m.c];
          return (
            <div key={m.c} className="pact-row">
              <Emblem c={C} size={26} crest={false} />
              <div className="pact-txt">
                <b>{C.name}</b> <span className="faint">{m.c === L.lead ? 'leads · ' : ''}{F.includes(m.c) ? 'would send its army' : 'would send money'}</span>
                <p>{w.text}</p>
                <span className="pact-will" role="img" aria-label={`${w.v} in 100 keen`}><i style={{ width: `${w.v}%` }} /><u style={{ left: `${LEAVE}%` }} /></span>
              </div>
              {o && <button className="btn" disabled={!!o.no} title={o.no} onClick={() => press(() => actWoo(s, m.c))}>{o.label}<small>{o.price}</small><small className={o.then < LEAVE ? 'good' : ''}>{w.v} → {o.then}{o.then < LEAVE ? ': it leaves' : ''}</small></button>}
            </div>
          );
        })}
        {shown.length > 0 && <h4>Your friends</h4>}
        {shown.map((p) => (
          <div key={p.c} className="pact-row">
            <Emblem c={s.countries[p.c]} size={26} crest={false} />
            <div className="pact-txt"><b>{s.countries[p.c].name}</b><p className={p.is === 'out' ? 'bad' : p.is === 'firm' ? 'good' : ''}>{WORD[p.is]}</p></div>
            {(p.is === 'out' || p.is === 'asked') && <button className="btn" disabled={!!wait} title={wait} onClick={() => press(() => actHold(s, p.c))}>Win it back<small>{holdPrice(s)}</small></button>}
          </div>
        ))}
        {!pals.length && <p className="pact-note">{me.name} has no allies. Nobody would come.</p>}
      </div>
    </div>
  );
}
function SumBox({ sum, name, at, shut, last }: { sum: ReturnType<typeof leagueSums>; name: string; at: string; shut: boolean; last: boolean }) {
  return <SumView sum={sum} who={name} yes={`It would attack ${at}`} no={shut ? 'It keeps its markets shut' : 'It would shut its markets'}
    note={`It attacks if this is ${NEED} or more on the day it meets. ${last ? 'If not, it goes home for good.' : shut ? 'If not, it tries again a year later.' : 'If not, it closes its markets to you, and tries again a year later.'}`} />;
}
/** On a country's own page: it is in the pact against you. */
export function PactLine({ id }: { id: number }) {
  const s = store.state, L = s && leagueOf(s), m = L?.members.find((x) => x.c === id);
  if (!s || !L || !m) return null;
  return <button className="card hot pact-line" onClick={openPact}><b>{id === L.lead ? 'Leads' : 'Is in'} {L.name} against you</b><span className="faint">{willOf(s, id).text}. Attack it, and the others fight you too.</span></button>;
}
