/**
 * What kind of country this is (sim/charter.ts): the three questions as a tug of war between their two answers, what each
 * answer gives and takes, its laws, and the clashes between laws that nobody has settled.
 */
import { useState, type ReactNode } from 'react';
import { store } from '../state/store';
import { LEAD, QUESTIONS, WAYS, countOf, leadOf, nickname, openClash, openClashes, otherOf, share, wayOfLaw, lawWorks, waysOf, wouldClash, type Axis, type Way, type WayId } from '../sim/charter';
import type { Clash } from '../sim/clashes';
import { factionMeta, hasLaw, lawById } from '../sim/domestic';
import { Section } from './widgets';
import { Around } from './TheirLaws';
import type { Country, FactionId } from '../sim/types';

const title = (id: string) => lawById(id)!.title;
const quote = (w: Way) => `“${w.answer.toLowerCase()}”`;

/** The clashes in force, each with the way to its case. */
export function ClashList({ c }: { c: Country }) {
  const s = store.state!, open = openClashes(c);
  if (!open.length) return null;
  const go = (x: Clash) => { const u = openClash(s, x); if (u) store.openInbox(u); };
  return (
    <div className="clashes">
      <h4>{open.length === 1 ? 'Two of your laws clash' : `${open.length} clashes between your laws`}</h4>
      <p className="faint">Each clash costs a point of stability, and both laws do less of their good.</p>
      {open.map((x) => (
        <div key={x.a + x.b} className="clash">
          <div><b>{title(x.a)} × {title(x.b)}</b><span>{x.line}</span></div>
          <button className="btn" onClick={() => go(x)}>Settle it</button>
        </div>
      ))}
    </div>
  );
}

/** What a law answers, what it would get in the way of, and who would vote against it for that reason. */
export function LawFit({ c, id }: { c: Country; id: string }) {
  const w = wayOfLaw(id), n = countOf(c, w.id), cl = wouldClash(c, id);
  return (
    <div className="law-fit">
      <span className="faint">{QUESTIONS[w.axis]} This law says {quote(w)}{n ? `, like ${['', 'one', 'two', 'three', 'four', 'five'][n]} of yours` : ''}.</span>
      {cl.map((x) => { const o = otherOf(x, id), f = (Object.entries(lawById(o)!.lean) as [FactionId, number][]).filter(([, v]) => v >= 8).map(([k]) => factionMeta(k).short.toLowerCase());
        return <span key={o} className="bad">✗ Clashes with the {title(o)}. {x.line}{f.length ? ` The ${f.join(' and the ')} will vote against it for that.` : ''}</span>; })}
    </div>
  );
}
/** "does half" beside a law in force that is held up by another. */
export function LawWorks({ c, id }: { c: Country; id: string }) {
  const w = lawWorks(c, id);
  return w < 1 ? <span className="bad law-half">does {share(w)} of its good</span> : null;
}

/** The three questions (desktop). `row` draws a law that is not in force, `held` one that is. */
export function Charter({ c, row, held }: { c: Country; row: (id: string) => ReactNode; held: (id: string) => ReactNode }) {
  const [sel, setSel] = useState<WayId | null>(null);
  const is = waysOf(c), nick = nickname(c);
  const side = (w: Way, left: boolean) => {
    const n = countOf(c, w.id), on = is.includes(w);
    return (
      <button className={`ch-side ${left ? 'left' : ''} ${on ? 'on' : ''} ${sel === w.id ? 'sel' : ''}`} aria-expanded={sel === w.id} onClick={() => setSel(sel === w.id ? null : w.id)}>
        <b>{w.answer}</b>
        <span className="ch-pips" aria-label={`${n} laws`}>{w.laws.map((l, i) => <i key={l} className={i < n ? 'on' : ''} />)}</span>
      </button>
    );
  };
  const state = (a: Way, b: Way) => {
    const on = [a, b].find((w) => is.includes(w));
    if (on) return <span className="good">You are {on.title}.</span>;
    const w = leadOf(c, b.id) > leadOf(c, a.id) ? b : a, need = LEAD - Math.max(0, leadOf(c, w.id));
    if (need === LEAD) return <span>{countOf(c, a.id) ? 'Your laws say both, and so they say nothing.' : 'No answer yet.'}</span>;
    if (need > w.laws.length - countOf(c, w.id)) return <span>Your laws lean to {quote(w)}, but too many say the opposite.</span>;
    return <span>{need === 1 ? 'One more law' : 'Two more laws'} for {quote(w)}, and you are {w.title}.</span>;
  };
  const W = sel && WAYS.find((w) => w.id === sel)!;
  return (
    <Section title="What kind of country?" hint={nick ? `the papers say “${nick}”` : `${is.length} of 3 answered`}>
      <div className="charter">
        {!c.politics!.laws.length && <p className="ch-how">Every law answers one of three questions. Lead by {LEAD} laws on one side, and your country becomes something: with a strength, and with a price.</p>}
        {(['bread', 'power', 'world'] as Axis[]).map((axis) => {
          const [a, b] = WAYS.filter((w) => w.axis === axis);
          return (
            <div key={axis} className="ch-row">
              <h4>{QUESTIONS[axis]}</h4>
              <div className="ch-tug">{side(a, true)}<u aria-hidden="true" />{side(b, false)}</div>
              <p>{state(a, b)}</p>
              {W?.axis === axis && (
                <div className="ch-open">
                  <p className="faint">With {LEAD} more laws on this side than on the other, you are <b>{W.title}</b>:</p>
                  <div className="law-eff">{W.gives.map((g) => <span key={g} className="good">✓ {g}</span>)}{W.takes.map((g) => <span key={g} className="bad">✗ {g}</span>)}</div>
                  <div className="laws">{[...W.laws].sort((x, y) => +hasLaw(c, y) - +hasLaw(c, x)).map((l) => (hasLaw(c, l) ? held(l) : row(l)))}</div>
                </div>
              )}
            </div>
          );
        })}
        <ClashList c={c} />
        <Around />
      </div>
    </Section>
  );
}
