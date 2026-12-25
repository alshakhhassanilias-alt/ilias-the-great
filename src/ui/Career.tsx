/**
 * A career in politics on the desktop: the promises you sign, election night, the verdict of history and who comes after
 * you. Words stand over the map, and beside them, where the panel is, what they are made of. The phone has its own screens
 * in Thrill.tsx, Legacy.tsx and Dynasty.tsx.
 */
import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { store, useStore } from '../state/store';
import { actChooseAgenda, actChooseSuccessor, actEndDynasty, continueAsSandbox, grade, isFree } from '../sim/legacy';
import { agendaById } from '../sim/agenda';
import { approval } from '../sim/events3';
import { buildRegions } from '../sim/campaign';
import { PERKS, houseName, ordinalWord, yearOf, type Ruler } from '../sim/dynasty';
import { SKILLS } from '../sim/persona';
import { traitById } from '../sim/leaders';
import { inText, upperFirst } from '../sim/log';
import { placeName } from '../sim/places';
import type { GameState, Look } from '../sim/types';
import { tally, type VoteRegion } from '../map/votemap';
import { BeforeAfter } from './Dynasty';
import { LookEditor, faceOf } from './LookEditor';
import { Portrait } from './art/Portrait';
import { votes } from '../map/votemap';
import { paintingOf } from './art/paintings';
import { fullDate } from './format';
import { takeAway } from './Paper';
import { careerOver, heirOpen, oath, oathNow } from './scene';
import { sfx } from '../audio';
import { useFit } from './fit';

const dot = (t: string) => (/[.!?”]$/.test(t) ? t : `${t}.`);
const low = (t: string) => t.replace(/^./, (a) => a.toLowerCase());
const AGENDA_MAX = 3;
const COUNT = ['No', 'One', 'Two', 'Three', 'Four', 'Five', 'Six'];

/** The whole screen for one moment: words on the left over the map, and a column where the panel was. */
export function Scene({ tone, label, cls = '', onClick, drawer, side, children }: { tone: 'even' | 'won' | 'lost'; label: string; cls?: string; onClick?: () => void; /** it is itself the open drawer (a bill, a summit) */ drawer?: boolean; side: ReactNode; children: ReactNode }) {
  const box = useRef<HTMLDivElement>(null);
  useEffect(() => { store.hold('the result', true); if (!drawer && store.drawer.open !== 'none') store.openDrawer('none'); box.current?.focus({ preventScroll: true }); return () => store.hold('the result', false); }, []); // eslint-disable-line react-hooks/exhaustive-deps
  return (
    <div className={`scene ${tone} ${cls}`} role="dialog" aria-modal="true" aria-label={label} ref={box} tabIndex={-1} onClick={onClick}>
      <div className="scene-in">{children}</div>
      <aside className="scene-side">{side}</aside>
    </div>
  );
}

// ------------------------------------------------------------------ election night
/** The regions of the country with what each of them voted. A vote without a campaign has no regional results: they are spread around the national one. */
export function voteRegions(s: GameState, e: { seq: number; share: number }): VoteRegion[] {
  const c = s.countries[s.player], R = buildRegions(s, c), res = s.campaignResult && s.tick - s.campaignResult.tick <= 2 ? s.campaignResult.regions : null;
  const real = R.map((r) => res?.find((x) => x.name === r.name)?.share);
  let shares: number[];
  if (real.every((x) => x !== undefined)) shares = real as number[];
  else { const raw = R.map((r) => r.lean), mean = R.reduce((t, r, i) => t + r.w * raw[i], 0); shares = raw.map((x) => Math.min(97, Math.max(3, e.share + x - mean))); }
  const order = R.map((r, i) => ({ r, i })).sort((a, b) => a.r.w - b.r.w), n = Math.max(1, order.length - 1);
  return order.map(({ r, i }, k) => ({ name: r.name, provs: r.provs, w: r.w, share: shares[i], at: order.length > 1 ? 0.1 + (0.82 * k) / n : 0.9 })); // the smallest report first
}

export function VoteNight({ s, p, now, foe, onSkip }: { s: GameState; p: number; now: number; foe: string; onSkip: () => void }) {
  const e = store.election!, done = p >= 1, regions = useMemo(() => voteRegions(s, e), [e.seq]); // eslint-disable-line react-hooks/exhaustive-deps
  tally.cur = { seq: e.seq, regions, p };
  useEffect(() => () => { tally.cur = null; }, []);
  const lead = now - 50, won = regions.filter((r) => r.share >= 50).length, them = /^the /i.test(foe) ? low(foe) : foe;
  const head = done ? (e.won ? (e.free ? 'You have won the election.' : 'The congress keeps you in power.') : e.free ? 'You have lost the election.' : 'The congress has removed you.')
    : Math.abs(lead) < 2.2 ? 'Too close to call.' : lead > 0 ? 'You are ahead.' : `${upperFirst(them)} ${/s$/.test(them) && /^the /.test(them) ? 'are' : 'is'} ahead.`;
  return (
    <Scene tone={done ? (e.won ? 'won' : 'lost') : 'even'} cls={`vote ${done ? 'done' : ''}`} label={e.free ? 'Election night' : 'The party congress votes'} onClick={done ? undefined : onSkip} side={
      <>
        <h2>{e.free ? 'How the regions voted' : 'How the delegations voted'}</h2>
        <ul className="vote-regions">
          {regions.map((r) => { const inn = p >= r.at; return (
            <li key={r.name} className={inn ? (r.share >= 50 ? 'up' : 'down') : ''}>
              <span><b>{r.name.replace(' & the capital', ' and the capital')}</b><small>{(r.w * 100).toFixed(0)}% of the {e.free ? 'voters' : 'delegates'}</small></span>
              <em>{inn ? <>{votes(r.share)}<i>to {votes(100 - r.share)}</i></> : <i>Still counting</i>}</em>
            </li>); })}
        </ul>
        <p className="scene-note">On the map, a region that votes for you comes back into the light.</p>
      </>
    }>
      <h1>{head}</h1>
      <div className="vote-race">
        <div><b>{now.toFixed(1)}%</b><span>You</span></div>
        <div className="them"><b>{(100 - now).toFixed(1)}%</b><span>{upperFirst(them)}</span></div>
        <div className="vote-bar"><i style={{ width: `${now}%` }} /><u /></div>
      </div>
      <p>{done ? `${won === regions.length ? 'All' : won ? COUNT[won] ?? won : 'None'} of the ${regions.length} ${e.free ? 'regions' : 'delegations'} voted for you.${e.won ? '' : e.free ? ` ${upperFirst(them)} forms the next government.` : ''}` : `${Math.round(p * 100)}% of the ${e.free ? 'vote is counted' : 'delegates have voted'}.`}</p>
      <div className="moment-do">{done ? <button className="btn primary" onClick={() => store.closeElection()}>Read the morning paper</button> : <button className="linkbtn" onClick={onSkip}>Skip the count</button>}</div>
    </Scene>
  );
}

// ------------------------------------------------------------------ the end of a career
export function CareerWords() {
  useStore();
  const s = store.state, [list, setList] = useState(false);
  if (!s || !careerOver(s)) return null;
  const L = s.legacy!, c = s.countries[s.player], d = s.dynasty, r: Ruler | undefined = d?.rulers[d.rulers.length - 1], g = r?.grade ?? grade(L.score), pend = d?.pending;
  const close = () => { store.bookSeen = true; store.notify(); };
  const say = (r?.verdict.length ? r.verdict : ['The record is too thin for history to judge.']).filter((v) => !/^\S+ governed .* for \d+ years?\.$/.test(v));
  return (
    <Scene tone={/[SAB]/.test(g) ? 'won' : 'even'} cls="finale" label="The verdict of history" side={
      <>
        <h2>{list ? 'What happened, year by year' : `${c.name}, then and now`}</h2>
        <div className="scene-scroll">
          {list ? <ul className="end-list">{L.chronicle.slice(-30).map((e, i) => <li key={i}><b>{yearOf(e.tick)}</b><span>{e.text}</span></li>)}</ul>
            : r ? <BeforeAfter a={r.before} b={r.after} labelA={String(yearOf(r.from))} labelB={String(yearOf(r.to))} /> : <p>This career began before the record was kept.</p>}
        </div>
        <button className="linkbtn" onClick={() => setList(!list)}>{list ? `${c.name}, then and now` : 'What happened, year by year'}</button>
      </>
    }>
      <h1>{L.leader}{r?.epithet ? ` ${r.epithet}` : ''}</h1>
      <p className="end-who">{L.title} of {inText(s, s.player)}{r ? ` from ${yearOf(r.from)} to ${yearOf(r.to)}` : ''}{d ? `, ${d.gen > 1 ? `the ${ordinalWord(d.gen)} of` : 'founder of'} ${houseName(d, c.gov)}` : ''}.</p>
      {L.endReason && <p>{dot(L.endReason)}</p>}
      {say.map((v) => <p key={v}>{dot(v)}</p>)}
      <p className="end-grade">History’s grade: <b>{g}</b>, with {L.score.toFixed(0)} points.{(r?.honours ?? []).length ? ` ${r!.honours.map((h) => dot(h)).join(' ')}` : ''}</p>
      {!c.alive && !pend && <p>{c.name} is gone, and the house ends with it.</p>}
      <div className="moment-do">
        {pend && <button className="btn primary" onClick={() => { close(); sfx('begin'); }}>Choose who comes after you</button>}
        <button className={pend ? 'linkbtn' : 'btn primary'} onClick={() => { close(); store.act((x) => continueAsSandbox(x)); }}>Keep playing without a career</button>
        <button className="linkbtn" onClick={() => { close(); store.quitToMenu(); }}>Main menu</button>
      </div>
    </Scene>
  );
}

const ORIGIN: Record<string, string> = { child: 'Your child', heir: 'Your chosen heir', protege: 'Your protégé', star: 'The rising star', kin: 'Of the royal blood' };
export function Heirs() {
  useStore();
  const s = store.state, d = s?.dynasty;
  const [idx, setIdx] = useState(0), [names, setNames] = useState<Record<number, string>>({}), [looks, setLooks] = useState<Record<number, Look>>({}), [perks, setPerks] = useState<string[]>([]), [design, setDesign] = useState(false);
  if (!s || !d?.pending || !heirOpen(s)) return null;
  const c = s.countries[s.player], P = d.pending, cand = P.candidates[idx], left = d.prestige - perks.reduce((t, id) => t + (PERKS.find((p) => p.id === id)?.cost ?? 0), 0), look = looks[idx] ?? cand.look, name = names[idx] ?? cand.name;
  const go = () => { const r = store.act((g) => actChooseSuccessor(g, idx, { name, look: { ...look, paint: paintingOf(faceOf(c, name, look, cand.age)).id }, perks }), true); if (r.ok) { store.bookSeen = false; store.termSeen = 0; sfx('victory'); } };
  return (
    <Scene tone="even" cls="heirs" label="Who comes after you" side={
      <>
        <div className="scene-scroll">
          <h2><label htmlFor="heir-name">What is the name?</label></h2>
          <input id="heir-name" type="text" value={name} maxLength={32} onChange={(e) => setNames({ ...names, [idx]: e.target.value })} />
          <button className="linkbtn" onClick={() => setDesign(!design)}>{design ? 'The face is good' : 'Change the face'}</button>
          {design && <LookEditor c={c} name={name} look={look} age={cand.age} size={92} onChange={(l) => setLooks({ ...looks, [idx]: l })} />}
          <h2>What do you leave behind? <small>{left} of {d.prestige} prestige left</small></h2>
          <div className="heir-perks">{PERKS.map((p) => { const on = perks.includes(p.id); return (
            <button key={p.id} role="checkbox" aria-checked={on} className={on ? 'on' : ''} disabled={!on && p.cost > left} onClick={() => { sfx('select', 4); setPerks(on ? perks.filter((x) => x !== p.id) : [...perks, p.id]); }}><i aria-hidden="true" /><span><b>{p.label}</b><small>{p.desc}</small></span><em>{p.cost}</em></button>); })}</div>
        </div>
        <button className="btn primary" disabled={!name.trim()} onClick={go}>Go on as {name.split(' ')[0] || '…'}</button>
      </>
    }>
      <h1>Who comes after you?</h1>
      <p>{P.office ? `Your house still holds power. Whoever you choose takes office at once and faces the next ${isFree(c.gov) ? 'election' : 'party congress'}.` : 'Your house is out of power. Whoever you choose leads the opposition and has to win it back.'}</p>
      <div className="heir-list" role="radiogroup" aria-label="Three candidates">
        {P.candidates.map((k, i) => (
          <button key={i} role="radio" aria-checked={idx === i} className={idx === i ? 'on' : ''} onClick={() => { setIdx(i); setDesign(false); sfx('select', i + 2); }}>
            <Portrait f={faceOf(c, names[i] ?? k.name, looks[i] ?? k.look, k.age)} size={72} title={names[i] ?? k.name} />
            <span><b>{names[i] ?? k.name}</b><em>{ORIGIN[k.origin]}, {k.age} years old. {upperFirst(k.traits.map((t) => (traitById(t)?.title ?? t).toLowerCase()).join(' and '))}.</em><span>{k.pitch}</span><small>{SKILLS.map((x) => `${x.name} ${k.skills[x.id]}`).join(', ')}</small></span>
          </button>
        ))}
      </div>
      <div className="moment-do"><button className="linkbtn" onClick={() => store.act((g) => actEndDynasty(g))}>Let the house end, and keep watching the world</button></div>
    </Scene>
  );
}

// ------------------------------------------------------------------ the promises at the start of a term
export function OathWords() {
  useStore();
  const s = store.state;
  if (!s || oathNow(s) !== 'open') return null;
  const L = s.legacy!, c = s.countries[s.player], free = isFree(c.gov);
  return (
    <div className="moment even" role="region" aria-label="Your term begins">
      <div className="moment-in">
        <h1>{L.term === 1 ? `${L.leader} takes office.` : `Your ${ordinalWord(L.term)} term begins.`}</h1>
        <p>{L.term === 1 ? `You are the ${L.title.toLowerCase()} of ${inText(s, s.player)}.` : `${upperFirst(inText(s, s.player))} has kept you.`} The next {free ? 'election' : 'party congress'} is on {fullDate(L.nextVote)}.</p>
        <p>{approval(s, c).toFixed(0)}% of the country approves of you today.</p>
      </div>
    </div>
  );
}
export function OathPaper() {
  const page = useFit<HTMLDivElement>();
  useStore();
  const s = store.state, at = oathNow(s), show = at !== 'no', [sel, setSel] = useState<string[]>([]), line = useRef<HTMLButtonElement>(null);
  useEffect(() => { store.hold('agenda', show); return () => store.hold('agenda', false); }, [show]);
  useEffect(() => { if (show) { setSel([]); sfx('open'); } }, [show]);
  if (!s || !show) return null;
  const L = s.legacy!, c = s.countries[s.player], free = isFree(c.gov);
  const toggle = (id: string, i: number) => { sfx('select', i + 1); setSel(sel.includes(id) ? sel.filter((y) => y !== id) : [...sel, id]); };
  const sign = () => { takeAway(line.current); store.act((g) => actChooseAgenda(g, sel)); if (store.speed === 0) store.setSpeed(store.lastSpeed || 1); };
  return (
    <div className={`papers oath-paper ${at === 'aside' ? 'aside' : ''}`} role="region" aria-label="Your promises for this term">
      {at === 'aside' && <button className="paper-slip" onClick={() => oath.back()}><b>Your promises for this term</b><span>Back to the paper</span></button>}
      <div className="paper-pile" hidden={at === 'aside'} key={L.term}>
        <article className="paper">
          <div className="paper-in" ref={page}>
            <header className="paper-head"><span><b>Office of the {L.title}</b>{placeName(c.capital)}</span><span className="r">{fullDate(s.tick)}<em>For your signature</em></span></header>
            <h2>What do you promise {inText(s, s.player)}?</h2>
            <p>Choose up to three. Keep them before the next {free ? 'election' : 'party congress'}, and your name grows and people reward you. Break them, and they remember.</p>
            <div className="oaths">
              {L.hand.map((id, i) => { const a = agendaById(id), on = sel.includes(id); return (
                <button key={id} role="checkbox" aria-checked={on} className={`tick ${on ? 'on' : ''}`} disabled={!on && sel.length >= AGENDA_MAX} onClick={() => toggle(id, i)}>
                  <i className="tick-box" aria-hidden="true" />
                  <span><b>{a.title}</b><span className="ink">{dot(a.goal)}{a.atTermEnd ? ' It counts on the last day of the term.' : ''}{a.action ? ` It lets you order: ${low(a.action.label)}.` : ''}</span></span>
                  <em className="ink">+{a.points}</em>
                </button>); })}
            </div>
          </div>
          <div className="order-foot">
            <button ref={line} className="sign oath-go" disabled={!sel.length} onClick={sign}>
              <span className="sign-what"><b>{sel.length ? `I promise ${sel.length === 1 ? 'this' : `these ${COUNT[sel.length].toLowerCase()}`}` : 'I promise'}</b><span className="ink">{sel.length ? `Worth ${sel.reduce((t, id) => t + agendaById(id).points, 0)} points for your place in history.` : 'Tick at least one.'}</span></span>
              <span className="sign-line"><i>Sign here</i><em aria-hidden="true">{L.leader.split(' ').slice(-1)[0]}</em></span>
            </button>
            <button className="linkbtn" onClick={() => { store.act((g) => actChooseAgenda(g, [])); }}>Govern without promises</button>
          </div>
        </article>
      </div>
    </div>
  );
}
