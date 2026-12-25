/**
 * The negotiating table on the desktop (the phone keeps Negotiation.tsx): what the other side says and wants stands over the
 * map, and on the panel lies the draft of the treaty, with what you ask for, what you give, their chance of saying yes and why.
 */
import { useEffect, useRef } from 'react';
import { store, useStore } from '../state/store';
import { GOAL_LABEL, negotiate, openingLine, stanceOf, walkAway, type Goal, type NegoResult, type Term } from '../sim/negotiate';
import { previewReactions } from '../sim/politics';
import { areAtWar, getRelation, getTreaty, sanctionLevel } from '../sim/relations';
import { traitsText } from '../sim/leaders';
import { inText, upperFirst } from '../sim/log';
import { placeName } from '../sim/places';
import type { Proposal } from '../sim/diplomacy';
import { fmtMoney, fullDate } from './format';
import { ASK, CASH, GET, and, costOf } from './asks';
import { useFit } from './fit';
import { takeAway } from './Paper';
import { talks, talksNow } from './scene';
import { sfx } from '../audio';

const GOALS: Goal[] = ['trade', 'nap', 'coop', 'alliance', 'aid', 'relief'];
const GIVE: Record<Term, (gdp: number) => string> = {
  cash1: (g) => `An investment of ${fmtMoney(0.001 * g)}`, cash3: (g) => `An investment of ${fmtMoney(0.003 * g)}`, cash6: (g) => `An investment of ${fmtMoney(0.006 * g)}`,
  lift: () => 'An end to your sanctions on them', tech: () => 'Your technology', guarantee: () => 'A guarantee of their security', cut: () => 'A break with their rival',
  visit: () => 'A state visit, for 6 political capital', apology: () => 'An apology, for 8 political capital', withdraw: () => 'Your troops, back from the border',
  arms: (g) => `Cheap modern weapons, for ${fmtMoney(0.001 * g)}`, loan: (g) => `A cheap loan of ${fmtMoney(0.005 * g)}`, energy: () => 'Cheap energy, guaranteed', backing: () => 'Your support against their rival',
};
const MORE: Partial<Record<Term, string>> = { loan: 'At 2%, paid back over five years.', backing: 'Your relations with that rival fall by 12.', visit: 'With full honours.' };
const odds = (p: number) => (p >= 0.8 ? 'They will very likely say yes.' : p >= 0.6 ? 'They will probably say yes.' : p >= 0.4 ? 'It could go either way.' : p >= 0.2 ? 'They will probably say no.' : 'They will almost certainly say no.');
const dot = (t: string) => (/[.!?”]$/.test(t) ? t : `${t}.`), low = (t: string) => t.replace(/^[A-Z](?=[a-z ])/, (a) => a.toLowerCase());
/** the offer is exactly what they asked for */
const inFull = (asked: string[] | undefined, give: Term[]) => !!asked?.length && asked.length === give.length && asked.every((k) => give.includes(k as Term));
/** a reason in a few words: what it costs is on the paper */
const why = (t: string, pts: number) => { const x = t.replace(/^1 (.*)\(s\)/, 'A $1').replace('(s)', 's'); return pts > 0 || /aggression/.test(x) ? x.replace(/ \([^)]*\)$/, '') : x; };
const times = (n: number) => (n <= 0 ? 'They have no patience left' : n === 1 ? 'They will listen once more' : n === 2 ? 'They will listen two more times' : `They will listen ${n} more times`);
/** what you offer now, and what they said to the last offer: the words over the map and the paper both need it */
const reply: { them: number; goal: Goal | null; res: NegoResult | null; give: Term[] } = { them: -1, goal: null, res: null, give: [] };
const said = () => { const n = store.nego; return n && reply.them === n.them && reply.goal === n.goal ? reply.res : null; };
const leave = () => { store.nego = null; reply.res = null; store.notify(); };

export function NegoWords() {
  useStore();
  const s = store.state, n = store.nego, page = useFit<HTMLDivElement>(3);
  if (!s || !n || talksNow(s) !== 'open') return null;
  const T = s.countries[n.them], st = stanceOf(s, store.geo, n.them, { goal: n.goal, give: reply.give }), rel = getRelation(s, n.them, s.player), res = said();
  const rx = n.goal !== 'aid' && n.goal !== 'relief' ? previewReactions(s, s.player, n.them, n.goal as Proposal).filter((r) => r.id !== s.player && r.id !== n.them && Math.abs(r.delta) >= 0.5).sort((a, b) => Math.abs(b.delta) - Math.abs(a.delta)).slice(0, 4) : [];
  return (
    <div className={`moment talks ${res?.ok ? 'won' : 'even'}`} role="region" aria-label={`What ${T.name} says`}>
      <div className="moment-in" ref={page}>
        <h1>{res ? dot(res.message.replace(/ \(the odds were[^)]*\)/, '').replace(/ Patience left: \d+\.?/, '')) : `“${openingLine(s, T, st, rel)}”`}</h1>
        {res && res.why.length > 0 && <p>What decided it: {low(res.why[0].replace(/ \([+-]?[\d.]+\)$/, ''))}{res.why[1] ? `, and ${low(res.why[1].replace(/ \([+-]?[\d.]+\)$/, ''))}` : ''}.</p>}
        <p>{T.leader ? `${T.leader.name}, ${traitsText(T.leader).toLowerCase().replace(' & ', ' and ')}.` : `${upperFirst(inText(s, T.id))}.`} {dot(st.style.desc)} {dot(times(st.patience))}{st.detente ? ' Your two countries are making up.' : ''}</p>
        <dl>
          <div><dt>What they want</dt><dd>{st.interests.length ? st.interests.slice(0, 4).map((i) => dot(upperFirst(i.label))).join(' ') : 'Nothing in particular.'}</dd></div>
          {rx.length > 0 && <div><dt>What others would think of you</dt><dd>{rx.map((r, i) => <span key={r.id}>{i > 0 && ', '}{s.countries[r.id].name} {r.delta > 0 ? '+' : '−'}{Math.abs(r.delta).toFixed(0)}</span>)}.</dd></div>}
          {st.redLines.length > 0 && <div className="no"><dt>What they will not accept</dt><dd>{st.redLines.map((r) => dot(upperFirst(r))).join(' ')}</dd></div>}
        </dl>
        <h2>{st.blocked ? 'They refuse outright.' : inFull(st.counter, reply.give) ? 'They will sign. What weighed in the talks' : `Why the chance is ${Math.round(st.p * 100)}%`}</h2>
        <ul className="nego-why">{[...st.factors].filter((f) => f.pts).sort((a, b) => b.pts - a.pts).map((f, i) => <li key={i}><span>{why(f.label, f.pts)}</span><b className={f.pts > 0 ? 'good' : 'bad'}>{f.pts > 0 ? '+' : '−'}{Math.abs(f.pts)}</b></li>)}</ul>
      </div>
    </div>
  );
}

export function NegoPaper() {
  useStore();
  const s = store.state, n = store.nego, at = talksNow(s), show = at !== 'no', line = useRef<HTMLButtonElement>(null), page = useFit<HTMLDivElement>(3);
  const give = reply.give, setGive = (g: Term[]) => { reply.give = g; store.notify(); };
  useEffect(() => { store.hold('the negotiation', show); return () => store.hold('the negotiation', false); }, [show]);
  useEffect(() => { if (show) { reply.res = null; reply.give = []; sfx('open'); store.notify(); } }, [show, n?.them]);
  if (!s || !n || !show) return null;
  const T = s.countries[n.them], P = s.countries[s.player], goal = n.goal, st = stanceOf(s, store.geo, n.them, { goal, give }), tr = getTreaty(s, n.them, s.player), res = said(), pct = Math.round(st.p * 100), name = inText(s, n.them);
  const has = (g: Goal) => (g === 'aid' ? false : g === 'relief' ? sanctionLevel(s, n.them, s.player) === 0 : !!tr?.[g as Proposal]), war = areAtWar(s, n.them, s.player);
  const asks = GOALS.filter((g) => g === goal || !has(g)), kept = GOALS.filter((g) => g !== goal && g !== 'relief' && has(g));
  const toggle = (k: Term) => { sfx('select', 4); setGive(give.includes(k) ? give.filter((x) => x !== k) : [...give.filter((x) => !(CASH[k] && CASH[x])), k]); };
  const offer = (counter: boolean) => {
    const terms = counter && st.counter ? (st.counter as Term[]) : give;
    const r = store.act((g) => negotiate(g, store.geo, n.them, { goal, give: terms }, counter), true);
    if (r.ok) { takeAway(line.current); sfx('confirm'); store.toast(r.message, 'diplo'); leave(); return; }
    sfx('deny'); Object.assign(reply, { them: n.them, goal, res: r });
    if (r.counter) reply.give = r.counter;
    store.notify();
  };
  const cash = st.available.filter((k) => CASH[k]);
  const taste = (k: Term) => { const m = st.style.mult[CASH[k] ? 'cash' : k] ?? 1; return m >= 1.3 ? ' They like this kind of thing.' : m <= 0.7 ? ' They do not care much for this.' : ''; };
  const no = st.blocked ? dot(upperFirst(st.blocked)) : st.patience <= 0 ? 'They will not talk again for half a year.' : '';
  const asked = (st.counter ?? []) as Term[], theirs = !no && inFull(asked, give), lastOne = give[give.length - 1], bill = costOf(give, goal, P.eco.gdp, name, st.rival >= 0 ? s.countries[st.rival].name : '');
  return (
    <div className={`papers nego-paper ${at === 'aside' ? 'aside' : ''}`} role="region" aria-label={`Negotiate with ${T.name}`}>
      {at === 'aside' && <button className="paper-slip" onClick={() => talks.back()}><b>Talks with {name}</b><span>Back to the paper</span></button>}
      <div className="paper-pile" hidden={at === 'aside'} key={n.them}>
        <article className="paper">
          <div className="paper-in" ref={page}>
            <header className="paper-head"><span><b>Ministry of Foreign Affairs</b>{placeName(P.capital)}</span><span className="r">{fullDate(s.tick)}<em>A draft</em></span></header>
            <h2>{goal === 'aid' ? `Money from ${name}` : goal === 'relief' ? `An end to the sanctions of ${name}` : `${GOAL_LABEL[goal]} with ${name}`}</h2>
            <fieldset className="order-q open">
              <legend>What do you ask for?</legend>
              <div className="order-opts" role="radiogroup" aria-label="What you ask for">{asks.map((g) => <button key={g} role="radio" aria-checked={g === goal} className={g === goal ? 'on' : ''} disabled={war || has(g)} onClick={() => { sfx('select', 2); store.nego = { them: n.them, goal: g }; reply.res = null; reply.give = []; store.notify(); }}>{ASK[g]}</button>)}</div>
              <p className="ink">{GET[goal]}{kept.length > 0 && <span className="nego-kept"> You already have {and(kept.map((g) => low(ASK[g])))}.</span>}</p>
            </fieldset>
            <fieldset className="order-q open">
              <legend>What do you offer? <small>The number is what it is worth to them.</small></legend>
              <div className="terms">
                {cash.length > 0 && <div className="cash"><span>Invest</span><div className="order-opts" role="group" aria-label="An investment">{cash.map((k) => <button key={k} role="checkbox" aria-checked={give.includes(k)} aria-label={GIVE[k](P.eco.gdp)} className={give.includes(k) ? 'on' : ''} onClick={() => toggle(k)}>{fmtMoney(CASH[k]! * P.eco.gdp)} <em>+{st.termValue[k] ?? 0}</em></button>)}</div></div>}
                {st.available.filter((k) => !CASH[k]).map((k) => { const on = give.includes(k); return (
                <button key={k} role="checkbox" aria-checked={on} className={`tick ${on ? 'on' : ''}`} onClick={() => toggle(k)}>
                  <i className="tick-box" aria-hidden="true" />
                  <span>{GIVE[k](P.eco.gdp)}{k === lastOne && (MORE[k] || taste(k)) && <span className="ink">{MORE[k] ?? ''}{taste(k)}</span>}</span>
                  <em className="ink">+{st.termValue[k] ?? 0}</em>
                </button>); })}</div>
            </fieldset>
            <div className={`nego-chance ${st.blocked ? 'bad' : theirs || st.p >= 0.6 ? 'good' : st.p >= 0.35 ? '' : 'bad'}`}>
              <p><b>{st.blocked ? 'They refuse outright.' : theirs ? '100%' : `${pct}%`}</b>{!st.blocked && ` ${theirs ? 'This is what they asked for.' : odds(st.p)}`}</p>
            </div>
            {!st.blocked && bill && <p className="paper-note">{bill}</p>}
          </div>
          <div className="order-foot">
            {theirs ? ( // the terms on the paper are what they asked for: one signature, and it is certain
              <button ref={line} className="sign nego-take" onClick={() => offer(true)}>
                <span className="sign-what"><b>Accept what they ask</b><span className="ink">With these terms they sign. It is certain.</span></span>
                <span className="sign-line"><i>Sign here</i><em aria-hidden="true">Approved</em></span>
              </button>
            ) : (
              <button ref={line} className="sign nego-go" disabled={!!no} onClick={() => offer(false)}>
                <span className="sign-what"><b>Make this offer</b><span className="ink">{no || <><i className="fx-bad">A no costs relations −1 and patience.</i></>}</span></span>
                <span className="sign-line"><i>Sign here</i><em aria-hidden="true">Approved</em></span>
              </button>
            )}
            {st.counter && !theirs && <button className="linkbtn nego-back" onClick={() => { sfx('select', 2); setGive([...(st.counter as Term[])]); }}>Put in what they asked for</button>}
            <button className="linkbtn" onClick={() => { store.mutate((g) => walkAway(g, n.them)); leave(); }}>Leave the table, at no cost</button>
          </div>
        </article>
      </div>
    </div>
  );
}
