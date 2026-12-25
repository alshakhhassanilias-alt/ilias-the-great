/**
 * Scenarios in the interface: the picker on the start screen, the chip in the top bar, the goals panel and the
 * final result (stars, score, your best).
 */
import { store, useStore } from '../state/store';
import { SCENARIOS, dailyScenario, scenarioById, scenarioGoals, scenarioPlayer, todayKey, type Scenario } from '../sim/scenarios';
import { shareCard } from './share';
import { Scene } from './Career';
import { isDesk } from './desk';
import { Emblem } from './art/Emblem';
import { sfx } from '../audio';
import { Glyph, scenGlyph } from './art/Glyphs';
import { Section } from './widgets';

const BEST = (id: string) => `wo-scen-best:${id}`;
export function bestOf(id: string): { stars: number; score: number } | null {
  try { const v = localStorage.getItem(BEST(id)); return v ? JSON.parse(v) as { stars: number; score: number } : null; } catch { return null; }
}
function saveBest(id: string, stars: number, score: number) {
  const b = bestOf(id);
  if (b && (b.stars > stars || (b.stars === stars && b.score >= score))) return false;
  try { localStorage.setItem(BEST(id), JSON.stringify({ stars, score })); } catch { /* storage unavailable */ }
  return true;
}
const Stars = ({ n, of = 3, big }: { n: number; of?: number; big?: boolean }) => (
  <span className={`stars ${big ? 'big' : ''}`} aria-label={`${n} of ${of} stars`}>{Array.from({ length: of }, (_, i) => <i key={i} className={i < n ? 'on' : ''}>★</i>)}</span>
);

/** Start screen: the scenario cards. */
export function ScenarioPicker({ value, onPick }: { value?: string; onPick: (sc: Scenario) => void }) {
  const s = store.state!;
  return (
    <div className="scen-list" role="radiogroup" aria-label="Scenarios">
      {[dailyScenario(todayKey()), ...SCENARIOS].map((sc) => {
        const c = s.countries[scenarioPlayer(sc)];
        const b = bestOf(sc.id);
        return (
          <button key={sc.id} role="radio" aria-checked={value === sc.id} className={`scen-card ${value === sc.id ? 'on' : ''} d-${sc.difficulty} ${sc.tutorial ? 'tut' : ''} ${sc.id.startsWith('daily:') ? 'daily' : ''}`} onClick={() => onPick(sc)}>
            <span className="scen-art" aria-hidden="true">{c ? <Emblem c={c} size={44} crest={false} /> : null}<span className="scen-ic"><Glyph name={scenGlyph(sc.id)} size={20} /></span></span>
            <span className="scen-txt">
              <b>{sc.title}</b>
              <small>{sc.tutorial ? <><em>Learn to play</em> · {sc.country} · {sc.years} years</> : <>{sc.country} · {sc.year} · {sc.years} years · <em>{sc.difficulty}</em></>}</small>
              <span className="scen-pitch">{sc.pitch}</span>
            </span>
            <span className="scen-best">{b ? <><Stars n={b.stars} /><small>best {b.score}</small></> : <small className="faint">not played</small>}</span>
          </button>
        );
      })}
    </div>
  );
}
export function ScenarioBrief({ id }: { id: string }) {
  const sc = scenarioById(id);
  if (!sc) return null;
  return (
    <div className="card scen-brief">
      <div className="scen-brief-h"><Glyph name={scenGlyph(sc.id)} size={18} /> <b>{sc.title}</b></div>
      <p>{sc.brief}</p>
      <ol>{sc.goals.map((g, i) => <li key={i}><span className="stars"><i className="on">★</i></span> {g.label}{g.kind === 'end' ? ' (judged on the last day)' : g.kind === 'hold' ? '' : ''}</li>)}</ol>
      <small className="faint">The first goal decides victory; the other two are extra stars. Win all three early and the scenario ends in triumph.</small>
    </div>
  );
}

/** Top bar: time left and stars. */
export function ScenarioChip() {
  const s = store.state;
  const st = s?.scen;
  const sc = scenarioById(st?.id);
  if (!s || !st || !sc) return null;
  const left = Math.max(0, st.until - s.tick);
  const won = scenarioGoals(s).filter((g) => g.won).length;
  return (
    <button className="scen-chip" title={`${sc.title}: ${sc.goals.map((g) => g.label).join(' · ')}`} onClick={() => { if (st.done) { store.scenResultOpen = true; store.scenClosed = -1; store.notify(); } else { store.select(s.player, null, false); store.setTab('goals'); } }}>
      <span aria-hidden="true" className="scen-chip-ic"><Glyph name={scenGlyph(sc.id)} size={20} /></span>
      <span className="scen-chip-t"><b>{st.done ? (st.done.won ? 'Victory' : 'Defeat') : left >= 52 ? `${Math.floor(left / 52)}y ${Math.round((left % 52) / 4.33)}m left` : `${Math.round(left / 4.33)} months left`}</b><Stars n={st.done ? st.done.stars : won} /></span>
    </button>
  );
}

/** Goals tab (and Overview): the scenario's three goals, live. */
export function ScenarioPanel() {
  const s = store.state!;
  const st = s.scen;
  const sc = scenarioById(st?.id);
  if (!st || !sc) return null;
  const gs = scenarioGoals(s);
  const left = Math.max(0, st.until - s.tick);
  const frac = 1 - left / Math.max(1, st.until - st.start);
  return (
    <Section title={sc.title} hint={st.done ? (st.done.won ? 'victory' : 'defeat') : `${(left / 52).toFixed(1)} years left`}>
      <div className="scen-panel">
        <div className="scen-clock"><i style={{ width: `${Math.round(frac * 100)}%` }} /></div>
        {gs.map((g) => (
          <div key={g.i} className={`scen-goal ${g.won ? 'won' : ''}`}>
            <span className="scen-star" aria-hidden="true">{g.won ? '★' : '☆'}</span>
            <div className="grow">
              <b>{g.g.label}</b>
              <small>{g.locked ? 'won' : g.g.kind === 'hold' ? `${g.text} · held ${g.streak} of ${g.g.weeks} weeks` : g.g.kind === 'end' ? `${g.text} · judged on the last day` : g.text}</small>
              <div className="desk-bar"><i style={{ width: `${Math.round(Math.min(1, g.v) * 100)}%` }} /></div>
            </div>
          </div>
        ))}
      </div>
    </Section>
  );
}

let recorded: { id: string; tick: number; rec: boolean } | null = null;
/** The end: stars, the score, your best. */
export function ScenarioResult() {
  useStore();
  const s = store.state;
  const st = s?.scen;
  const sc = scenarioById(st?.id);
  const open = !!st?.done && (store.scenResultOpen || store.scenSeen) && !store.preview;
  if (!s || !st?.done || !sc || !open || store.scenClosed === st.done.tick) return null;
  const d = st.done;
  if (recorded?.tick !== d.tick || recorded.id !== sc.id) { recorded = { id: sc.id, tick: d.tick, rec: saveBest(sc.id, d.stars, d.score) }; sfx(d.won ? 'victory' : 'defeat'); if (d.stars) window.setTimeout(() => sfx('star'), 900); }
  const record = recorded.rec;
  const c = s.countries[s.player];
  const close = () => { store.scenClosed = d.tick; store.scenResultOpen = false; store.notify(); };
  const share = () => void shareCard({ kicker: sc.title, title: c.name, big: d.won ? 'VICTORY' : 'DEFEAT', won: d.won, stars: d.stars, lines: [d.why, `Score ${d.score.toLocaleString()}`], foot: 'WORLD ORDER' }, `world-order-${sc.id.replace(':', '-')}`, `${sc.title}: ${'★'.repeat(d.stars)}${'☆'.repeat(3 - d.stars)} · ${d.score} points in World Order`).then((r) => store.toast(r === 'failed' ? 'Could not make the card' : r === 'shared' ? 'Shared' : 'Result card saved', r === 'failed' ? 'danger' : 'info'));
  if (isDesk()) {
    const now = s.tick === d.tick ? scenarioGoals(s) : [], won = sc.goals.map((_, i) => (now.length ? now[i].won : st.stars[i] || (i < d.stars && d.won))), n = won.filter(Boolean).length;
    return (
      <Scene tone={d.won ? 'won' : 'lost'} cls="scen-end" label="The end of the scenario" side={
        <>
          <h2>What you set out to do</h2>
          <ul className="vote-regions">{sc.goals.map((g, i) => <li key={i} className={won[i] ? 'up' : 'down'}><span><b>{g.label}</b></span><em><i>{won[i] ? 'Done' : 'Not done'}</i></em></li>)}</ul>
          <p className="scen-score"><b>{d.score.toLocaleString('en')}</b> points{record ? ', your best so far' : ''}</p>
        </>
      }>
        <h1>{d.won ? 'You did it.' : 'You did not make it.'}</h1>
        <p>{d.why}</p>
        <p>That is the end of “{sc.title}”. {n === sc.goals.length ? 'You reached every goal' : n ? `You reached ${n} of the ${sc.goals.length} goals` : 'You reached none of the goals'}, and {d.stars ? `earned ${['', 'one star', 'two stars', 'three stars'][d.stars]}` : 'there are no stars this time'}. The world goes on if you want to stay.</p>
        <div className="moment-do">
          <button className="btn primary" onClick={close}>Keep playing</button>
          <button className="linkbtn" onClick={share}>Save a picture of the result</button>
          <button className="linkbtn" onClick={() => { close(); store.quitToMenu(); }}>Main menu</button>
        </div>
      </Scene>
    );
  }
  return (
    <div className="scrim sotn-scrim" role="presentation">
      <div className={`scen-result ${d.won ? 'win' : 'lose'}`} role="dialog" aria-label="Scenario result">
        <div className="sr-kicker"><Glyph name={scenGlyph(sc.id)} size={16} /> {sc.title}</div>
        <div className="sr-emb"><Emblem c={c} size={92} /></div>
        <h2>{d.won ? 'Victory' : 'Defeat'}</h2>
        <Stars n={d.stars} big />
        <p className="sr-why">{d.why}</p>
        <div className="sr-goals">{sc.goals.map((g, i) => <div key={i} className={st.stars[i] || (i < d.stars && d.won) ? 'won' : ''}>{st.stars[i] ? '★' : '☆'} {g.label}</div>)}</div>
        <div className="sr-score"><small>Score</small><b>{d.score.toLocaleString()}</b>{record && <em>new best!</em>}</div>
        <div className="sr-btns">
          <button className="btn" onClick={() => { close(); store.quitToMenu(); }}>Main menu</button>
          <button className="btn" onClick={share}>Share result</button>
          <button className="btn primary" onClick={close}>Keep playing</button>
        </div>
      </div>
    </div>
  );
}
