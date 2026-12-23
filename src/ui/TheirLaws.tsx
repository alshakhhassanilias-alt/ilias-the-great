/**
 * How another country is run (sim/homelaws.ts): the vote it is preparing, its answers to the three questions, its laws,
 * and what you can do about them. `TheirVote` is also on the card of a vote; `Around` closes your own page of laws.
 */
import { useState } from 'react';
import { store } from '../state/store';
import { LEAD, QUESTIONS, WAYS, countOf, lawIds, leadOf, wayOfLaw, wayById, waysOf, type Axis, type Way, type WayId } from '../sim/charter';
import { ASK_PC, TURNED, actAsk, askNo, askOdds, chanceOf, circleOf, feltBy, lawTitle, openVote } from '../sim/homelaws';
import { ABROAD } from '../sim/homewords';
import { hintOf, type Fx } from '../sim/sitkit';
import { chipsOf } from '../sim/cards';
import { lawById } from '../sim/domestic';
import { getRelation, waysRelation } from '../sim/relations';
import { inText, upperFirst } from '../sim/log';
import { START_YEAR, type Country } from '../sim/types';
import { Section } from './widgets';
import { signed } from './format';

const listOf = (xs: string[]) => (xs.length < 2 ? xs[0] ?? '' : `${xs.slice(0, -1).join(', ')} and ${xs[xs.length - 1]}`);
const Felt = ({ fx }: { fx: Fx }) => <>{chipsOf(hintOf(fx)).map((x, i) => <i key={i} className={`fx-${x.tone}`}>{x.text}</i>)}</>;

/** The vote it has announced: how it stands, what you would feel, and what the law would make of the country. */
export function TheirVote({ c, open }: { c: Country; open?: () => void }) {
  const s = store.state!, v = c.law?.v;
  if (!v) return null;
  const p = Math.round(chanceOf(v) * 100), w = wayOfLaw(v.id), lead = leadOf(c, w.id), after = lead + (v.on ? 1 : -1), also = ABROAD[v.id].also?.[v.on ? 0 : 1], left = Math.max(1, v.go - s.tick), n = upperFirst(inText(s, c.id));
  const turns = v.on && lead < LEAD && after >= LEAD ? `With it, ${inText(s, c.id)} would be ${w.title}. ${TURNED[w.id]}` : !v.on && lead >= LEAD && after < LEAD ? `Without it, ${inText(s, c.id)} would no longer be ${w.title}.` : '';
  return (
    <div className="tv">
      <div className="tv-head"><b>{open ? `${n} votes on ${v.on ? '' : 'scrapping '}${lawTitle(v.id, v.on)}` : `${p} in 100 that they vote yes`}</b><span>{left === 1 ? 'next week' : `in ${left} weeks`}</span></div>
      <div className="tv-bar" role="img" aria-label={`${p} in 100 that they vote yes`}><i style={{ width: `${p}%` }} /></div>
      {open && <p>{p} in 100 that they vote yes. {v.why}</p>}
      <div className="tv-felt"><span>If they do, for you:</span><Felt fx={feltBy(v)} /></div>
      {also && <p>{also}.</p>}
      {turns && <p className="tv-turn">{turns}</p>}
      {open && <button className="btn" onClick={open}>Do something about it</button>}
    </div>
  );
}

/** On the country's own page (desktop). */
export function TheirLaws({ c }: { c: Country }) {
  const s = store.state!, L = c.law, [sel, setSel] = useState<WayId | null>(null);
  if (!L) return null;
  const is = waysOf(c), rel = waysRelation(s, s.player, c.id), n = upperFirst(inText(s, c.id)), has = lawIds(c), year = (t: number) => START_YEAR + Math.floor(t / 52);
  const side = (w: Way, left: boolean) => (
    <button className={`ch-side ${left ? 'left' : ''} ${is.includes(w) ? 'on' : ''} ${sel === w.id ? 'sel' : ''}`} aria-expanded={sel === w.id} onClick={() => setSel(sel === w.id ? null : w.id)}>
      <b>{w.answer}</b><span className="ch-pips" aria-label={`${countOf(c, w.id)} laws`}>{w.laws.map((l, i) => <i key={l} className={i < countOf(c, w.id) ? 'on' : ''} />)}</span>
    </button>
  );
  const law = (id: string) => {
    const on = has.includes(id), no = askNo(s, c, id), last = [...L.h].reverse().find((h) => h.id === id), fx = ABROAD[id][on ? 'off' : 'on'][1];
    return (
      <div key={id} className="tl-law">
        <div><b className={on ? '' : 'faint'}>{on ? '✓ ' : ''}{lawById(id)!.title}</b><small>{on ? (last ? `since ${year(last.t)}. ${last.why}` : `since before ${START_YEAR}`) : last ? `scrapped in ${year(last.t)}. ${last.why}` : lawById(id)!.desc}</small>
          <span className="tl-fx"><em>{on ? 'If it went:' : 'If it came:'}</em><Felt fx={fx} /></span></div>
        <button className="btn" disabled={!!no} title={no} onClick={() => store.act((g) => actAsk(g, store.geo, c.id, id))}>{on ? 'Ask them to scrap it' : 'Ask for it'}<small>{no ?? `${ASK_PC} PC · ${Math.round(askOdds(s, store.geo, c, id) * 100)}% yes`}</small></button>
      </div>
    );
  };
  const W = sel ? wayById(sel) : null;
  return (
    <Section title="How it is run" hint={is.length ? is.map((w) => w.title.replace(/^a country (of|that|with) /, '').replace(/^an? /, '')).join(' · ') : undefined}>
      <div className="charter their">
        {L.v && <TheirVote c={c} open={() => { const u = openVote(s, c); if (u) store.openInbox(u); }} />}
        <p className="ch-how">{is.length ? `${n} is ${listOf(is.map((w) => w.title))}.` : `${n} has not made up its mind: no answer leads by ${LEAD} laws.`}{rel ? ` ${rel > 0 ? 'Your laws point the same way' : 'Your laws and theirs point different ways'} (relations ${signed(rel, 0)}).` : ''}</p>
        {(['bread', 'power', 'world'] as Axis[]).map((axis) => {
          const [a, b] = WAYS.filter((w) => w.axis === axis);
          return (
            <div key={axis} className="ch-row">
              <h4>{QUESTIONS[axis]}</h4>
              <div className="ch-tug">{side(a, true)}<u aria-hidden="true" />{side(b, false)}</div>
              {W?.axis === axis && <div className="ch-open"><p>{is.includes(W) ? '' : `With ${LEAD} more laws here than on the other side, ${inText(s, c.id)} would be ${W.title}. `}{TURNED[W.id]}</p>{[...W.laws].filter((l) => l !== 'crown' || has.includes(l)).sort((x, y) => +has.includes(y) - +has.includes(x)).map(law)}</div>}
            </div>
          );
        })}
        {L.h.length > 0 && <div className="tl-hist"><h4>Lately</h4>{[...L.h].reverse().slice(0, 3).map((h, i) => <p key={i}><span className="faint">{year(h.t)}</span> {h.on ? 'Passed' : 'Scrapped'} {lawTitle(h.id, h.on)}. {h.why}</p>)}</div>}
      </div>
    </Section>
  );
}

/** At the end of your own page of laws: what the countries around you have become, and what that does between you. */
export function Around() {
  const s = store.state!, all = [...circleOf(s, store.geo)].map((id) => s.countries[id]).filter((c) => c.alive);
  const list = all.filter((c) => waysOf(c).length || c.law?.v).sort((a, b) => Number(!!b.law?.v) - Number(!!a.law?.v) || Math.abs(waysRelation(s, s.player, b.id)) - Math.abs(waysRelation(s, s.player, a.id)) || getRelation(s, s.player, a.id) - getRelation(s, s.player, b.id));
  if (!list.length) return null;
  return (
    <div className="around">
      <h4>The countries around you</h4>
      {list.slice(0, 6).map((c) => {
        const r = waysRelation(s, s.player, c.id), v = c.law?.v, is = waysOf(c);
        return <button key={c.id} onClick={() => store.select(c.id, null, true)}><b>{c.name}</b><span>{is.length ? upperFirst(listOf(is.map((w) => w.title))) : 'Has not made up its mind'}{v ? <em> · votes on {v.on ? '' : 'scrapping '}{lawTitle(v.id, v.on)}</em> : ''}</span>{r ? <i className={r > 0 ? 'good' : 'bad'} title="Relations, because of your laws and theirs">{signed(r, 0)}</i> : null}</button>;
      })}
    </div>
  );
}
