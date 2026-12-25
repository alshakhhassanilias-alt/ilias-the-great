/**
 * Your people (sim/people.ts), on the desktop's home screen: five ordinary faces, what has just happened to one of them,
 * and the road to their kitchen table. Click a face to read that life; "Go and see" opens the visit as a decision.
 */
import { useState } from 'react';
import { store } from '../state/store';
import { actVisit, ageOf, has, moodWord, promiseState, visitWait, type Person, type WishId } from '../sim/people';
import { inOffice as holdsOffice } from '../sim/legacy';
import { jobOf } from '../sim/lives';
import { placeName } from '../sim/places';
import { dateLabel } from '../sim/tick';
import { upperFirst } from '../sim/log';
import { Portrait, faceFor } from './art/Portrait';

export const faceOf = (p: Person) => { const s = store.state!, f = faceFor(s.countries[s.player], p.name, 'citizen', 0, Math.min(84, ageOf(s, p))); f.since = 2024 - p.born; return f; };
const tone = (p: Person) => (has(p, 'dead') ? 'gone' : p.mood >= 55 ? 'good' : p.mood >= 38 ? 'mid' : 'bad');
export const visit = (p: Person) => {
  let uid: number | undefined;
  const r = store.act((g) => { const x = actVisit(g, p.id); uid = x.uid; return x; });
  if (r.ok && uid !== undefined) { store.offerOpen = null; store.openInbox(uid); }
};
/** Why the button cannot be pressed, or null. */
function blocked(p: Person): string | null {
  const s = store.state!;
  if (has(p, 'dead')) return '';
  if (has(p, 'army')) return 'In the army';
  if (s.owner[p.home] !== s.player && !has(p, 'away')) return 'Out of your reach';
  if (p.promise) return 'Waiting for what you promised';
  const w = visitWait(s); if (w > 0) return `You can go out again in ${w} ${w === 1 ? 'week' : 'weeks'}`;
  const a = p.last.visit === undefined ? 0 : p.last.visit + 45 - s.tick;
  return a > 0 ? 'You were there this year' : null;
}

/** the tab where a promise can be kept */
const WHERE: Partial<Record<WishId, 'economy' | 'diplomacy' | 'politics'>> = { prices: 'economy', jobs: 'economy', power: 'economy', roads: 'economy', growth: 'economy', peace: 'diplomacy' };
function Promise_({ p, inOffice }: { p: Person; inOffice: boolean }) {
  const st = promiseState(store.state!, p); if (!st || !p.promise) return null;
  return (
    <div className="ppl-word">
      <span>Your promise: <b>{st.ask}</b></span>
      <i className="mr-bar"><i style={{ width: `${Math.round(st.share * 100)}%` }} /></i>
      <small>Now: {st.now} · {st.share === 1 ? 'hold it for a few weeks' : `${st.left} weeks left`}</small>
      {st.share < 1 && inOffice && <button className="linkbtn" onClick={() => store.setTab(WHERE[p.promise!.k] ?? 'politics')}>Do something about it</button>}
    </div>
  );
}

export function YourPeople() {
  const s = store.state!, P = s.people;
  const [who, setWho] = useState<number | null>(null);
  if (!P || P.who !== s.player || !P.list.length) return null;
  const news = [...P.list].sort((a, b) => (b.life.at(-1)?.t ?? -1) - (a.life.at(-1)?.t ?? -1))[0];
  const p = P.list.find((x) => x.id === who) ?? news, last = p.life.at(-1), older = who === p.id ? p.life.slice(0, -1).reverse().slice(0, 5) : [];
  const why = blocked(p), inOffice = holdsOffice(s);
  return (
    <section className="section ppl opp-wrap">
      <h3>Your people</h3>
      <div className="ppl-row" role="tablist" aria-label="Your people">
        {P.list.map((x) => (
          <button key={x.id} role="tab" aria-selected={x.id === p.id} className={`ppl-face t-${tone(x)}${x.id === p.id ? ' on' : ''}`} title={`${x.name}, ${jobOf(x)}: ${moodWord(x)}`} onClick={() => setWho(who === x.id ? null : x.id)}>
            <Portrait f={faceOf(x)} size={46} title={x.name} /><span>{x.name.split(' ')[0]}</span>
          </button>))}
      </div>
      <div className="ppl-who"><b>{p.name}</b><span>{jobOf(p)}{has(p, 'dead') ? '' : `, ${ageOf(s, p)}`} · {placeName(p.home)}</span><i className={`t-${tone(p)}`}>{moodWord(p)}</i></div>
      {last ? <><p className="ppl-line">{last.text}</p>
        <div className="ppl-foot">{last.why && <em className={last.up > 0 ? 'up' : last.up < 0 ? 'down' : ''}>{last.why}</em>}<small>{dateLabel(last.t)}</small></div></>
        : <p className="ppl-line faint">You have not heard from {p.name.split(' ')[0]} yet.</p>}
      <Promise_ p={p} inOffice={inOffice} />
      {inOffice && why !== '' && <div className="ppl-go">{why === null ? <button className="btn" onClick={() => visit(p)}>{has(p, 'away') ? `Ring ${p.name.split(' ')[0]}` : `Go and see ${p.name.split(' ')[0]}`}</button> : <small className="faint">{why}</small>}</div>}
      {older.length > 0 && <ol className="ppl-life">{older.map((l) => <li key={l.t + l.text.slice(0, 9)}><small>{dateLabel(l.t)}</small><span>{l.text}{l.why ? <em> {upperFirst(l.why)}.</em> : null}</span></li>)}</ol>}
    </section>
  );
}

/** One line of the year for the State of the Nation: the person whose life changed most. */
export function PeopleYear() {
  const s = store.state!, P = s.people;
  if (!P || P.who !== s.player) return null;
  const rows = P.list.map((p) => ({ p, l: p.life.filter((x) => s.tick - x.t <= 53) })).filter((x) => x.l.length).sort((a, b) => b.l.length - a.l.length).slice(0, 2);
  if (!rows.length) return null;
  return <div className="ppl-year desk-only">{rows.map(({ p, l }) => { const x = [...l].reverse().find((y) => y.why) ?? l.at(-1)!; return <div key={p.id}><Portrait f={faceOf(p)} size={44} title={p.name} /><p><b>{p.name}, {jobOf(p)}.</b> {x.text}</p></div>; })}</div>;
}
