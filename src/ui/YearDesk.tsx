/**
 * The first of January on the desktop (the phone has its sheet in YearPlan.tsx): what the old year was, in words over the
 * map, and on the panel the plan for the new one, a paper with two questions and one line to sign.
 */
import { useEffect, useRef, useState } from 'react';
import { store, useStore } from '../state/store';
import { FOCI, focusById, type FocusId } from '../sim/focus';
import { GRADE_WORD, PLEDGE_MISS, switchCost } from '../sim/plan';
import { PLEDGE_APPR, PLEDGE_PC, activeGoals } from '../sim/goals';
import { powerRank } from '../sim/power';
import { placeName } from '../sim/places';
import { inText } from '../sim/log';
import type { GameState } from '../sim/types';
import { GradeStrip } from './Record';
import { YearFeature, beginYear, shareYear, yearHeadlines, yearOpen } from './YearPlan';
import { orderNow } from './WarMoment';
import { rivalIds } from './tabs/Rivals';
import { takeAway } from './Paper';
import { fullDate } from './format';
import { sfx } from '../audio';
import { useFit } from './fit';

const dot = (t: string) => (/[.!?]$/.test(t) ? t : `${t}.`);
/** Where the player was looking when the paper came: on another tab or country it steps aside. */
const look = { year: -1, at: '' };
const here = () => `${store.selected}|${store.tab}`;
export function yearNow(s: GameState | null): 'no' | 'aside' | 'open' {
  if (!s || !yearOpen(s) || orderNow(s) || store.planDraft) return 'no';
  const id = s.plan!.pending ? s.plan!.year : -2;
  if (look.year !== id) { look.year = id; look.at = here(); }
  return look.at === here() ? 'open' : 'aside';
}

/** The old year: one sentence, what it is made of, and what the papers wrote. */
export function YearWords() {
  useStore();
  const s = store.state;
  if (!s || yearNow(s) !== 'open' || !s.plan!.pending) return null;
  const P = s.plan!, r = P.report, h = r && P.history.find((x) => x.year === r.year), rivals = rivalIds(s);
  const role = { chase: 'is the one to catch', hunter: 'is right behind you', nemesis: 'is your nemesis' };
  return (
    <div className="moment even year-words" role="region" aria-label={`${P.year - 1} in review`}>
      <div className="moment-in">
        <h1>{r ? r.headline : `${P.year - 1} is over.`}</h1>
        {r && <p className="year-sum">{GRADE_WORD[r.grade]}: <b>grade {r.grade}</b>, {r.score} points out of 100.{h?.growthRank ? ` Your growth was number ${h.growthRank} of ${h.growthOf} in the world.` : ''}{r.reward ? ` ${dot(r.reward)}` : ''}</p>}
        {r && <table className="year-table"><tbody>{r.lines.map((l) => <tr key={l.key}><th>{l.label}</th><td>{l.text}</td><td className={l.pts > 0.5 ? 'good' : l.pts < -0.5 ? 'bad' : ''}>{l.pts >= 0.5 ? '+' : l.pts <= -0.5 ? '−' : ''}{Math.abs(l.pts).toFixed(0)}</td></tr>)}</tbody></table>}
        {h?.records?.map((x) => <p key={x}>{dot(x)}</p>)}
        {yearHeadlines(s).filter((t) => t.split(' ').length > 3).map((t) => <p key={t} className="year-line">{dot(t)}</p>)}
        <YearFeature s={s} />
        {rivals.length > 0 && <p className="year-line">{rivals.map((x) => `${inText(s, x.id).replace(/^./, (a) => a.toUpperCase())}, number ${powerRank(s, x.id)} in the world, ${role[x.role]}.`).join(' ')}</p>}
        <div className="year-foot">{P.history.length > 1 && <GradeStrip hist={P.history} max={14} onOpen={() => store.openDrawer('record')} />}{r && <button className="linkbtn" onClick={() => shareYear(r)}>Share this year</button>}</div>
      </div>
    </div>
  );
}

function Plan({ s }: { s: GameState }) {
  const page = useFit<HTMLDivElement>();
  const P = s.plan!, c = s.countries[s.player], pending = P.pending;
  const [focus, setFocus] = useState<FocusId | null>(c.focus ?? null), [pledge, setPledge] = useState<string | null>(P.pledge?.id ?? null), [at, setAt] = useState(0);
  const line = useRef<HTMLButtonElement>(null);
  const goals = activeGoals(s).filter((g) => s.goalsDone[g.id] === undefined), cost = pending ? 0 : switchCost(s), F = focusById(focus ?? undefined), kept = !pending && !!P.pledge;
  const promise = goals.find((g) => g.id === pledge), turns = !!focus && focus !== (c.focus ?? null) && cost > 0;
  const sign = () => { takeAway(line.current); beginYear(s, focus, pledge); };
  return (
    <>
      <div className="paper-in" ref={page}>
        <header className="paper-head">
          <span><b>Office of the Government</b>{placeName(c.capital)}</span>
          <span className="r">{fullDate(s.tick)}<em>For your signature</em></span>
        </header>
        <h2>{pending ? `What is ${P.year} for?` : `Your plan for ${P.year}`}</h2>
        <fieldset className={`order-q year-focus ${at === 0 ? 'open' : ''}`}>
          <legend>What comes first this year? <small>{pending ? 'Changing it later costs political capital.' : cost ? `Changing it now costs ${cost} political capital.` : 'Free to change in the first month.'}</small></legend>
          <div className="order-opts" role="radiogroup" aria-label="National focus">
            {FOCI.map((f, i) => <button key={f.id} role="radio" aria-checked={focus === f.id} className={focus === f.id ? 'on' : ''} onClick={() => { sfx('select', i); setAt(0); setFocus(focus === f.id ? null : f.id); }}>{f.name}</button>)}
          </div>
          <p className="ink">{F ? <><b>{F.motto}</b> {F.pros.map((p) => <i key={p} className="fx-good">{dot(p)} </i>)}{F.cons.map((p) => <i key={p} className="fx-bad">{dot(p)} </i>)}</> : 'Nothing yet. Every ministry goes on as before.'}</p>
        </fieldset>
        <fieldset className={`order-q year-pledge ${at === 1 || kept ? 'open' : ''}`}>
          <legend>What do you promise?</legend>
          {kept ? <p className="ink"><b>{dot(P.pledge!.title)}</b> {P.pledge!.done ? 'You have kept it.' : 'The year is not over yet.'}</p> : <>
            <div className="order-opts" role="radiogroup" aria-label="Your promise">
              {goals.map((g) => { const pr = g.progress(s, c); return <button key={g.id} role="radio" aria-checked={pledge === g.id} className={pledge === g.id ? 'on' : ''} onClick={() => { sfx('select', 5); setAt(1); setPledge(pledge === g.id ? null : g.id); }}><span>{g.title}</span><small>{pr.text}</small></button>; })}
              <button role="radio" aria-checked={pledge === null} className={pledge === null ? 'on' : ''} onClick={() => { setAt(1); setPledge(null); }}><span>Nothing</span></button>
            </div>
            <p className="ink">If you keep a promise: <i className="fx-good">political capital +{PLEDGE_PC}, approval +{PLEDGE_APPR}.</i> If you break it: <i className="fx-bad">approval −{PLEDGE_MISS}.</i></p>
          </>}
        </fieldset>
      </div>
      <div className="order-foot">
        <button ref={line} className="sign year-go" onClick={sign}>
          <span className="sign-what"><b>{pending ? `Begin ${P.year}` : turns ? 'Change course' : 'Keep to this plan'}</b><span className="ink">{F ? F.name : 'No focus'}{promise ? `, and one promise: ${promise.title.replace(/^./, (a) => a.toLowerCase())}` : ''}.{turns ? <i className="fx-cost"> Costs {cost} political capital.</i> : null}</span></span>
          <span className="sign-line"><i>Sign here</i><em aria-hidden="true">Approved</em></span>
        </button>
        {!pending && <button className="linkbtn" onClick={() => store.openPlan(false)}>Leave it as it is</button>}
      </div>
    </>
  );
}

/** The paper for the new year. It stays mounted while you look elsewhere, so what you circled is still circled. */
export function YearPaper() {
  useStore();
  const s = store.state, at = yearNow(s), show = at !== 'no', pending = !!s?.plan?.pending;
  useEffect(() => { store.hold('plan', show); return () => store.hold('plan', false); }, [show]);
  useEffect(() => { if (show) sfx(pending ? 'bell' : 'open'); }, [show]); // eslint-disable-line react-hooks/exhaustive-deps
  if (!s || !show) return null;
  return (
    <div className={`papers year-paper ${at === 'aside' ? 'aside' : ''}`} role="region" aria-label={`Your plan for ${s.plan!.year}`}>
      {at === 'aside' && <button className="paper-slip" onClick={() => { look.at = here(); store.notify(); }}><b>Your plan for {s.plan!.year}</b><span>Back to the paper</span></button>}
      <div className="paper-pile" hidden={at === 'aside'} key={s.plan!.year}><article className="paper"><Plan s={s} /></article></div>
    </div>
  );
}
