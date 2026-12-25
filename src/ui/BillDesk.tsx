/**
 * A bill on the desktop (the phone keeps Bill.tsx): how many votes it has and what you can still do, over the map; the
 * benches on the panel. Then the roll call, and when it passes, the law itself on paper for you to sign.
 */
import { useEffect, useRef, useState } from 'react';
import { store, useStore } from '../state/store';
import { factionMeta, lawById, leanOf, moodLabel } from '../sim/domestic';
import { MOVE_META, actBillMove, actCallVote, actWithdrawBill, chamberName, headcount, moveCheck, passOdds, previewMove, wantOf, type Bill, type BillMove } from '../sim/bill';
import { defenders, otherOf, wouldClash } from '../sim/charter';
import { upperFirst } from '../sim/log';
import { placeName } from '../sim/places';
import type { FactionId } from '../sim/types';
import { Chamber } from './Bill';
import { Scene } from './Career';
import { Portrait, faceFor } from './art/Portrait';
import { fmtMoney, fullDate } from './format';
import { headlineCase } from './letterhead';
import { takeAway } from './Paper';
import { sfx } from '../audio';
import { useFit } from './fit';

const pct = (v: number) => `${Math.round(v * 100)}%`, dot = (t: string) => (/[.!?”]$/.test(t) ? t : `${t}.`);
const OFF = '#16283a';
/** a law's name in a sentence: "The Farm Support Act", but "Universal healthcare" */
const named = (t: string) => (/( Act| Law)$/.test(t) ? `The ${t}` : headlineCase(t, []));
const the = (f: FactionId) => { const n = factionMeta(f).short; return `The ${n === 'Business' ? 'business people' : n.toLowerCase()}`; };

export function BillDesk({ onClose }: { onClose: () => void }) {
  useStore();
  const s = store.state!, c = s.countries[s.player], P = c.politics, b = P?.bill, [sel, setSel] = useState<FactionId | 'bill' | null>(null);
  useEffect(() => { if (!b) onClose(); }, [!b]); // eslint-disable-line react-hooks/exhaustive-deps
  if (!P || !b) return null;
  if (b.status !== 'open') return <RollCall b={b} onClose={() => { b.seen = true; onClose(); }} />;
  const law = lawById(b.law)!, h = headcount(s, b), odds = passOdds(s, b), weeks = Math.max(0, b.vote - s.tick), yes = Math.round(h.yes), short = h.need - yes, circle = b.chamber === 'circle';
  const go = (m: BillMove, f?: FactionId) => { const r = store.act((g) => actBillMove(g, m, f)); if (r.ok) sfx(m === 'twist' ? 'drums' : 'stamp'); };
  const move = (m: BillMove, f?: FactionId) => {
    const ch = moveCheck(s, b, m, f), d = ch.ok && m !== 'delay' ? (() => { const v = previewMove(s, b, m, f); return Math.round(v.after - v.before); })() : 0;
    const price = [ch.pc ? `${ch.pc} political capital` : '', ch.cash ? fmtMoney(ch.cash) : '', m === 'deal' ? 'a law they want, within a year' : ''].filter(Boolean).join(' and ');
    return (
      <button key={m} className="desk-row bill-act" disabled={!ch.ok} onClick={() => go(m, f)}>
        <span><b>{MOVE_META[m].name}</b><small>{dot(MOVE_META[m].desc)} {ch.ok ? `${price ? `Costs ${price}.` : 'Costs nothing.'}${ch.risk !== undefined ? ` The chance that it leaks is ${pct(ch.risk)}.` : ''}` : dot(ch.why ?? '')}</small></span>
        {ch.ok && m !== 'delay' && <em className={d > 0 ? 'up' : d < 0 ? 'down' : ''}>{d > 0 ? '+' : d < 0 ? '−' : ''}{Math.abs(d)}</em>}
      </button>);
  };
  const own = sel === 'bill', S = sel && sel !== 'bill' && (b.seats[sel] ?? 0) > 0 ? sel : null, want = S ? wantOf(c, S, b.law) : null, last = b.beats[b.beats.length - 1];
  const left = b.moves ? `${b.moves === 1 ? 'One move' : `${b.moves === 2 ? 'Two' : b.moves} moves`} left this week.` : 'No moves left this week.';
  return (
    <Scene tone="even" drawer cls="bill" label={`The vote on ${law.title}`} side={
      <>
        <h2>{own ? 'The bill itself' : S ? the(S) : 'Who will vote for it?'}</h2>
        <div className="scene-scroll">
          {!S && !own && h.by.map((x) => {
            const F = P.factions.find((y) => y.id === x.f)!, guard = defenders(c, b.law, x.f), lean = leanOf(law, x.f, b) + guard;
            return (
              <button key={x.f} className="desk-row bench" onClick={() => { setSel(x.f); sfx('select'); }}>
                <Portrait f={faceFor(c, F.leader, x.f === 'military' ? 'general' : 'minister')} size={48} title={F.leader} />
                <span><b><i style={{ background: factionMeta(x.f).color }} />{factionMeta(x.f).short}</b><small>{guard < 0 && lean < 0 ? 'They defend another law' : lean > 0 ? 'They like it' : lean < 0 ? 'They hate it' : 'They do not care'}{P.gov?.partners.includes(x.f) ? ', and they govern with you' : ''}{P.ious?.some((i) => i.f === x.f) ? ', and you owe them a favour' : ''}.</small></span>
                <em className={x.p >= 0.5 ? 'up' : 'down'}>{Math.round(x.yes)}<i>of {x.seats}</i></em>
              </button>);
          })}
          {!S && !own && (
            <button className="desk-row bench the-bill" onClick={() => { setSel('bill'); sfx('select'); }}>
              <span><b>The bill itself</b><small>Water it down, let it expire, speak to the country, or delay the vote.</small></span>
            </button>)}
          {own && (['water', 'sunset', 'public', 'delay'] as BillMove[]).map((m) => move(m))}
          {S && (() => { const F = P.factions.find((y) => y.id === S)!, x = h.by.find((y) => y.f === S)!; return (
            <>
              <div className="bench-who"><Portrait f={faceFor(c, F.leader, S === 'military' ? 'general' : 'minister')} size={92} title={F.leader} /><p><b>{F.leader}</b> speaks for them. {Math.round(x.yes)} of their {x.seats} votes are yours. Their mood is {moodLabel(F.mood).toLowerCase()}. {want ? `A deal has to be repaid with a law they want, for example ${want.title}.` : 'There is no law left that they want, so there is nothing to make a deal with.'}</p></div>
              {(['whip', 'sweeten', 'deal', 'twist'] as BillMove[]).map((m) => move(m, S))}
            </>); })()}
        </div>
        {S || own ? <p className="scene-note">{left} <button className="linkbtn" onClick={() => setSel(null)}>Back to all the benches</button></p> : <p className="scene-note">{left} {b.moves ? `Choose where to use ${b.moves === 1 ? 'it' : 'them'}.` : ''}</p>}
        <div className="bill-says"><Portrait f={faceFor(c, b.foe, 'leader')} size={64} title={b.foe} /><p><b>{b.foe}</b> leads {circle ? 'the hardliners' : 'the opposition'} against it.{b.beats.length > 1 ? ` ${last.text}` : ''}</p></div>
      </>
    }>
      <h1>{named(law.title)} {short > 0 ? `is ${short} ${short === 1 ? 'vote' : 'votes'} short.` : 'has the votes.'}</h1>
      <p><b>{yes}</b> of {h.total} would vote for it today, and it needs <b>{h.need}</b>. The chance that it passes is <b className={odds >= 0.5 ? 'up' : 'down'}>{pct(odds)}</b>. {circle ? 'The inner circle' : 'Parliament'} votes {weeks ? `in ${weeks} ${weeks === 1 ? 'week' : 'weeks'}, on ${fullDate(b.vote)}` : 'this week'}.</p>
      <Chamber b={b} yesBy={Object.fromEntries(h.by.map((x) => [x.f, x.yes]))} off={OFF} />
      {wouldClash(c, b.law).map((x) => <p key={x.a + x.b} className="down">It will clash with {lawById(otherOf(x, b.law))!.title}. {x.line}</p>)}
      <div className="moment-do">
        <button className="btn primary bill-call" onClick={() => { store.act((g) => actCallVote(g)); sfx('drums'); }}>Call the vote now</button>
        <button className="linkbtn" onClick={onClose}>Back to the map</button>
        <button className="linkbtn" onClick={() => { store.act((g) => actWithdrawBill(g)); onClose(); }}>Withdraw it, and get {Math.floor(b.cost / 2)} political capital back</button>
      </div>
    </Scene>
  );
}

/** The roll call: the benches answer one after another, and a law that passes lies on the panel for your signature. */
function RollCall({ b, onClose }: { b: Bill; onClose: () => void }) {
  const page = useFit<HTMLDivElement>();
  const s = store.state!, c = s.countries[s.player], r = b.result, law = lawById(b.law)!, [t, setT] = useState(0), line = useRef<HTMLButtonElement>(null);
  const passed = b.status === 'passed', done = t >= 1;
  useEffect(() => {
    if (!r || document.documentElement.classList.contains('calm')) { setT(1); return; }
    let raf = 0; const t0 = performance.now();
    const step = () => { const v = Math.min(1, (performance.now() - t0) / 3800); setT((x) => (x >= 1 ? 1 : v)); if (v < 1) raf = requestAnimationFrame(step); };
    raf = requestAnimationFrame(step);
    return () => cancelAnimationFrame(raf);
  }, [r]);
  useEffect(() => { if (done && r) sfx(passed ? 'law' : 'defeat'); }, [done]); // eslint-disable-line react-hooks/exhaustive-deps
  if (!r) return null;
  const rows = r.by.map((x, i) => { const k = Math.max(0, Math.min(1, t * r.by.length * 1.15 - i)); return { ...x, k, ys: Math.round(x.yes * k), ns: Math.round(x.no * k) }; });
  const ys = rows.reduce((a, x) => a + x.ys, 0), ns = rows.reduce((a, x) => a + x.ns, 0), need = Math.floor((r.yes + r.no) / 2) + 1;
  return (
    <Scene tone={done ? (passed ? 'won' : 'lost') : 'even'} drawer cls={`bill roll ${done ? 'done' : ''}`} label="The vote" onClick={done ? undefined : () => setT(1)} side={
      done && passed ? (
        <article className="paper law-paper">
          <div className="paper-in" ref={page}>
            <header className="paper-head"><span><b>{upperFirst(chamberName(b))} of {c.name}</b>{placeName(c.capital)}</span><span className="r">{fullDate(s.tick)}<em>For your signature</em></span></header>
            <h2>{named(law.title)}</h2>
            <p>{law.desc}</p>
            <ul className="articles">{law.pros.map((x, i) => <li key={`p${i}`} className="good">{dot(upperFirst(x))}</li>)}{law.cons.map((x, i) => <li key={`c${i}`} className="bad">{dot(upperFirst(x))}</li>)}</ul>
            {(b.em < 1 || b.sunset) && <p className="paper-note">{b.em < 1 ? `It was watered down on the way, and does ${Math.round((1 - b.em) * 100)}% less.` : ''}{b.sunset ? ' It expires after four years.' : ''}</p>}
          </div>
          <div className="order-foot"><button ref={line} className="sign vn-sign" onClick={() => { takeAway(line.current); onClose(); }}><span className="sign-what"><b>Sign it into law</b><span className="ink">It is in force from today.</span></span><span className="sign-line"><i>Sign here</i><em aria-hidden="true">Approved</em></span></button></div>
        </article>
      ) : (
        <>
          <h2>How the benches voted</h2>
          <ul className="vote-regions">{rows.map((x) => <li key={x.f} className={x.k >= 1 ? (x.yes >= x.no ? 'up' : 'down') : ''}><span><b>{factionMeta(x.f).short}</b><small>{x.yes + x.no} votes</small></span><em>{x.k > 0 ? <>{x.ys}<i>to {x.ns}</i></> : <i>Not yet called</i>}</em></li>)}</ul>
        </>)
    }>
      <h1 className="roll-verdict">{done ? (passed ? 'It passes.' : 'It is defeated.') : `${b.chamber === 'circle' ? 'The inner circle' : 'Parliament'} votes.`}</h1>
      <div className="vote-race">
        <div><b>{ys}</b><span>For</span></div><div className="them"><b>{ns}</b><span>Against</span></div>
        <div className="vote-bar"><i style={{ width: pct(ys / (r.yes + r.no)) }} /><u style={{ left: `calc(${pct(need / (r.yes + r.no))} - 1px)` }} /></div>
      </div>
      <Chamber b={b} yesBy={Object.fromEntries(rows.map((x) => [x.f, x.ys]))} off={OFF} />
      <p>{!done ? `It needs ${need} votes.` : passed ? `${named(law.title)} becomes law.${b.odds0 < 0.5 ? ' When you introduced it, nobody thought that you could do it.' : ''}` : `${b.foe} claims the victory. You get a third of the political capital back, and the law cannot return for half a year.`}</p>
      {!(done && passed) && <div className="moment-do">{done ? <button className="btn primary vn-sign" onClick={onClose}>Back to work</button> : <button className="linkbtn vn-skip" onClick={() => setT(1)}>Skip the count</button>}</div>}
    </Scene>
  );
}
