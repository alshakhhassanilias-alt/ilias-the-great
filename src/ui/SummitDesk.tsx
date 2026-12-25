/**
 * A summit on the desktop (the phone keeps Summit.tsx): the two of you over the map and what was said last, and on the panel
 * what you can do next: where to meet and what to ask for, then three times what to say, then what to tell the press.
 */
import { useState, type ReactNode } from 'react';
import { store, useStore } from '../state/store';
import { traitsText } from '../sim/leaders';
import { inText } from '../sim/log';
import { GOAL_DESC, stanceOf, styleOf, type Goal } from '../sim/negotiate';
import { getTreaty, sanctionLevel } from '../sim/relations';
import { APPROACHES, PLEDGE_TEXT, PRESS, SUMMIT_PC, actSummitApproach, actSummitBegin, actSummitClose, agendaOdds, approachValue, rapportWord, summitWhy, tieOf, trustWord, type Approach, type PledgeKind, type Press, type SummitResult, type Venue } from '../sim/summit';
import { leaderFace } from './LookEditor';
import { Portrait, faceFor } from './art/Portrait';
import { Scene } from './Career';
import { sfx } from '../audio';

const GOALS: Goal[] = ['trade', 'nap', 'coop', 'alliance', 'aid', 'relief'];
const ASK: Record<Goal, string> = { trade: 'A trade agreement', nap: 'A non-aggression pact', coop: 'Military cooperation', alliance: 'A defensive alliance', aid: 'Money', relief: 'An end to their sanctions' };
const WHERE: [Venue, string, string][] = [
  ['theirs', 'In their capital', 'It honours them. Proud nations, royal courts and strongmen notice it. Costs 2 more political capital.'],
  ['neutral', 'In a neutral city', 'It reassures the cautious, and those who stand between the camps.'],
  ['yours', 'In your capital', 'It shows your standing at home. A proud nation may take offence.'],
];
const dot = (t: string) => (/[.!?”"]$/.test(t) ? t : `${t}.`), low = (t: string) => t.replace(/^[A-Z](?=[a-z ])/, (a) => a.toLowerCase());
const and = (x: string[]) => (x.length < 2 ? x[0] ?? '' : `${x.slice(0, -1).join(', ')} and ${x[x.length - 1]}`);
const close = (v: number) => ({ 'close friends': 'You are close friends', warm: 'You get on warmly', cordial: 'You get on well', strangers: 'You hardly know each other', cool: 'Things are cool between you', hostile: 'You do not like each other', enemies: 'You are enemies' })[rapportWord(v)]!;
const mood = (w: number) => (w >= 6 ? 'The room is warm.' : w >= 3 ? 'The mood is good.' : w >= 1 ? 'The mood is friendly enough.' : w > -1 ? 'Nobody has made up their mind.' : w > -3 ? 'It is getting cold in the room.' : 'The room is icy.');
const lands = (v: number): [string, string] => (v >= 2.5 ? ['Likely to land well', 'up'] : v >= 1.2 ? ['It could work', ''] : v >= 0.3 ? ['A long shot', ''] : ['Likely to backfire', 'down']);

const Row = ({ b, small, on, no, end, cls = '', radio, go }: { b: ReactNode; small?: ReactNode; on?: boolean; no?: boolean; end?: ReactNode; cls?: string; radio?: 'radio' | 'checkbox'; go: () => void }) => (
  <button className={`desk-row ${on ? 'on' : ''} ${cls}`} disabled={no} role={radio} aria-checked={radio ? !!on : undefined} onClick={go}><span><b>{b}</b>{small && <small>{small}</small>}</span>{end}</button>
);

export function SummitDesk({ onClose }: { onClose: () => void }) {
  useStore();
  const s = store.state!, geo = store.geo, S = s.summit, id = store.summitWith ?? S?.them ?? -1, T = s.countries[id], P = s.countries[s.player];
  const [venue, setVenue] = useState<Venue>('theirs'), [agenda, setAgenda] = useState<Goal[]>([]), [word, setWord] = useState(false), [res, setRes] = useState<{ r: SummitResult; city: string; said: string } | null>(null);
  if (!T?.leader) return null;
  const t = tieOf(s, id)!, st = styleOf(T, s), them = T.leader.name, me = s.legacy?.leader ?? P.leader?.name ?? 'You';
  const both = (
    <div className="two-faces">
      <figure><Portrait f={faceFor(T, them, 'leader')} size={176} title={them} /><figcaption><b>{them}</b>{T.name}</figcaption></figure>
      <figure><Portrait f={s.legacy ? leaderFace(s) : faceFor(P, me, 'leader')} size={112} title={me} /><figcaption><b>{me}</b>You</figcaption></figure>
    </div>
  );
  // ---- it is over
  if (res) {
    const { r, city, said } = res, good = r.signed.length > 0, end = () => { setRes(null); onClose(); };
    return (
      <Scene tone={good ? 'won' : r.warmth >= 3 ? 'even' : 'lost'} drawer cls="summit" label="The end of the summit" side={
        <>
          <h2>What came of it</h2>
          <ul className="vote-regions">
            {r.signed.map((g) => <li key={g} className="up"><span><b>{ASK[g]}</b><small>{GOAL_DESC[g]}</small></span><em><i>Signed</i></em></li>)}
            {r.failed.map((g) => <li key={g} className="down"><span><b>{ASK[g]}</b><small>They did not agree to it.</small></span><em><i>Refused</i></em></li>)}
          </ul>
          <p className="scene-note">{close(r.rapport)}, and {them} {trustWord(t.trust)}. This meeting will be remembered.</p>
        </>
      }>
        {both}
        <h1 className="sm-quote sm-over">{good ? `You and ${them} sign ${and(r.signed.map((g) => low(ASK[g])))}.` : r.warmth >= 3 ? 'Warm words, and no agreement yet.' : 'You part without an agreement.'}</h1>
        <p>That was the summit in {city}. {good ? (r.warmth >= 6 ? 'People who were in the room speak of a real friendship.' : 'You shake hands for the cameras.') : r.warmth >= 3 ? 'You will find it easier next time.' : 'The handshake is short.'} To the press you said: “{said}”</p>
        <div className="moment-do"><button className="btn primary sm-home" onClick={end}>Fly home</button></div>
      </Scene>
    );
  }
  // ---- before it
  if (!S) {
    const why = summitWhy(s, id), tr = getTreaty(s, s.player, id), free = !!(t.invited && t.invited >= s.tick);
    const open = GOALS.filter((g) => !(g !== 'aid' && g !== 'relief' && tr?.[g]) && !(g === 'relief' && sanctionLevel(s, id, s.player) === 0));
    return (
      <Scene tone="even" drawer cls="summit" label="Prepare a summit" side={
        <>
          <div className="scene-scroll">
            <h2>Where do you meet?</h2>
            <div role="radiogroup" aria-label="Where you meet">{WHERE.map(([v, b, d]) => <Row key={v} radio="radio" b={b} small={d} on={venue === v} go={() => { setVenue(v); sfx('select'); }} />)}</div>
            <h2>What do you ask for? <small>One or two things</small></h2>
            {open.map((g) => { const o = stanceOf(s, geo, id, { goal: g, give: [] }), on = agenda.includes(g); return (
              <Row key={g} radio="checkbox" cls="sm-ask" b={ASK[g]} small={o.blocked ? dot(o.blocked) : GOAL_DESC[g]} on={on} no={!!o.blocked || (!on && agenda.length >= 2)} end={!o.blocked && <em>{Math.round(o.p * 100)}%</em>} go={() => { setAgenda(on ? agenda.filter((x) => x !== g) : [...agenda, g]); sfx('select', 4); }} />); })}
          </div>
          <p className="scene-note">The number is the chance that they agree today. Good talks can move it a long way.</p>
        </>
      }>
        {both}
        <h1>You want to meet {them}.</h1>
        <p>{them} leads {inText(s, id)} and is {traitsText(T.leader).toLowerCase().replace(' & ', ' and ')}. {dot(st.desc)}</p>
        <p>{close(t.rapport)}{t.met ? `, and you have met ${t.met === 1 ? 'once' : `${t.met} times`}` : ', and you have never met'}. {them} {trustWord(t.trust)}.</p>
        <p>{free ? 'They invited you, so it costs you no political capital.' : `It costs ${SUMMIT_PC} political capital${venue === 'theirs' ? ', and 2 more for their capital' : ''}.`} You will talk three times, and then you face the press.</p>
        {why && <p className="down">{dot(why)}</p>}
        <div className="moment-do">
          <button className="btn primary sm-go" disabled={!!why || !agenda.length} onClick={() => { const r = store.act((g) => actSummitBegin(g, id, venue, agenda)); if (r.ok) sfx('begin'); }}>{agenda.length || why ? 'Begin the summit' : 'First choose what to ask for'}</button>
          <button className="linkbtn" onClick={onClose}>Not now</button>
        </div>
      </Scene>
    );
  }
  // ---- the talks
  const odds = agendaOdds(s, geo), done = S.round >= 3, theirs = S.lines.map((l, i) => ({ l, i })).filter((x) => x.l.who === 'them').pop();
  const say = (a: Approach, k?: PledgeKind) => { setWord(false); const r = store.act((g) => actSummitApproach(g, a, k), true); if (r.ok) sfx(r.message.includes('warms') ? 'confirm' : 'deny'); };
  const press = (p: (typeof PRESS)[number]) => { const city = S.city, r = actSummitClose(store.state!, geo, p.id as Press); store.act(() => ({ ok: r.ok, message: '' }), true); if (r.result) { setRes({ r: r.result, city, said: p.say }); sfx(r.result.signed.length ? 'fanfare' : 'stamp'); store.closeCine(); } };
  const words = (x: string) => x.replace(/"([^"]*)"/g, '“$1”');
  const last = theirs ? words(theirs.l.text) : '', quote = theirs && !/“/.test(last) ? `“${last}”` : last;
  return (
    <Scene tone="even" drawer cls="summit" label={`The summit in ${S.city}`} side={
      <>
        <h2>{done ? 'What do you tell the press?' : word ? 'What do you promise?' : 'What do you say? '}{!done && !word && <small>{['First', 'Second', 'Last'][S.round]} of three</small>}</h2>
        <div className="scene-scroll">
          {!done && !word && APPROACHES.map((a) => { const v = approachValue(s, a.id), used = S.used.includes(a.id), [l, c] = lands(v.v); return (
            <Row key={a.id} cls="sm-say" b={a.name} small={<>{a.desc}{v.cost ? ` Costs ${v.cost.replace(' · ', ', and ')}.` : ''} <i className={c}>{used ? 'You have tried it already, and it would sound rehearsed.' : `${l}.`}</i></>} go={() => (a.id === 'pledge' ? setWord(true) : say(a.id))} />); })}
          {!done && word && (Object.keys(PLEDGE_TEXT) as PledgeKind[]).map((k) => <Row key={k} b={`“${PLEDGE_TEXT[k].say}”`} small={dot(PLEDGE_TEXT[k].desc)} no={S.pledges.includes(k)} go={() => say('pledge', k)} />)}
          {done && PRESS.map((p) => <Row key={p.id} cls="sm-press-row" b={`“${p.say}”`} small={p.desc} go={() => press(p)} />)}
        </div>
        {word && !done && <><p className="scene-note">Your word is checked every week. Keep it and their trust grows. Break it, and they and their friends remember.</p><button className="linkbtn" onClick={() => setWord(false)}>Say something else</button></>}
      </>
    }>
      {both}
      <h1 className="sm-quote">{quote}</h1>
      <ul className="sm-said">{S.lines.filter((_, i) => i !== theirs?.i).slice(-3).map((l, i) => <li key={i} className={`by-${l.who}`}>{l.who === 'me' ? <><b>You: </b>{words(l.text)}</> : l.who === 'them' ? <><b>{them}: </b>{words(l.text)}</> : l.text}</li>)}</ul>
      <p className="sm-feel">{mood(S.warmth)} The chance that they agree {odds.map((o, i) => <span key={o.goal}>{i ? ', and ' : ''}to {low(ASK[o.goal])} is <b className={o.p >= 0.6 ? 'up' : o.p < 0.35 ? 'down' : ''}>{o.blocked ? 'zero' : `${Math.round(o.p * 100)}%`}</b></span>)}.</p>
      <div className="moment-do"><button className="linkbtn" onClick={onClose}>Take a break, and look at the map</button></div>
    </Scene>
  );
}
