/**
 * A lesson as it runs (desktop): the chief of staff stands beside the thing the step is about, and the step moves on by itself when it
 * is done. The words and the conditions are in lessons.ts. Also the line that says a practice war is only an exercise.
 */
import { useEffect, useRef, useState } from 'react';
import { store, useStore } from '../../state/store';
import { prefs, setPrefs } from '../../prefs';
import { usePrefs } from '../SystemScreens';
import { baseOf, lessonById, nextLesson, type Base, type Lesson } from './lessons';
import { tidy } from './pages';
import { openGuide, startLesson } from './Guide';
import { Beside, Ring, usePlace } from './Ring';
import { personName } from '../../sim/leaders';
import { Portrait, faceFor } from '../art/Portrait';
import { sfx } from '../../audio';

/** Screens that cover the game: the lesson waits behind them, unless its step is about one of them. */
const COVERS = '.cine, .sotn, .gazette-page, .scene, .guide, .ask-scrim, .scrim, .wr-full, .oath-paper:not(.aside), .year-paper:not(.aside), .nego-paper:not(.aside)';

export function LessonView() {
  useStore();
  const p = usePrefs(), s = store.state, L = lessonById(p.lesson);
  if (!s || store.preview) return null;
  if (!L || (L.id === 'war') !== !!s.settings.drill) return s.settings.drill && !p.lesson ? <Exercise /> : null;
  return p.lessonAt < L.steps.length ? <StepView key={L.id} L={L} /> : <End L={L} />;
}
const stop = () => { sfx('click'); setPrefs({ lesson: '', lessonAt: 0 }); };
function Exercise() {
  return <div className="ln-drill" role="status"><span>This is an exercise. It counts for nothing.</span><button className="linkbtn" onClick={() => void store.endDrill()}>{prefs.drillBack ? 'Back to your own game' : 'Back to the first screen'}</button></div>;
}
function StepView({ L }: { L: Lesson }) {
  const p = usePrefs(), i = p.lessonAt, st = L.steps[i], s = store.state!, c = s.countries[s.player];
  const base = useRef<Base>(baseOf(s)), [hid, setHid] = useState(false), [did, setDid] = useState(false);
  const { box, el } = usePlace(st.place, `${L.id}/${i}`, () => prefs.lesson === L.id && prefs.lessonAt === i);
  const go = (n: number) => setPrefs({ lessonAt: n });
  useEffect(() => {
    // leave out what does not apply here
    if (st.can && !st.can(store.state!, store.state!.countries[store.state!.player])) { go(i + 1); return; }
    base.current = baseOf(store.state!); setDid(false);
    if (!st.runs && store.speed > 0) { store.setSpeed(0); store.notify(); }
    let next = 0;
    const id = window.setInterval(() => {
      const g = store.state!;
      if (!next && st.done?.(g, g.countries[g.player], base.current)) { setDid(true); sfx('tick'); next = window.setTimeout(() => go(i + 1), 650); }
    }, 150);
    return () => { window.clearInterval(id); window.clearTimeout(next); };
  }, [i]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => {
    const look = () => setHid([...document.querySelectorAll(COVERS)].some((x) => !(el && x.contains(el)) && !(el && el.contains(x))));
    look(); const id = window.setInterval(look, 160);
    return () => window.clearInterval(id);
  }, [el]);
  if (hid) return null;
  const chief = personName(c, 'chief', 1), whole = el?.classList.contains('map-area'), busy = !!st.runs || !!store.planDraft || whole;
  return (
    <div className="ln" aria-live="polite">
      {box && !whole && <Ring box={box} dim={!busy} />}
      <Beside box={whole ? null : box} at={whole ? { left: 30, top: Math.max(150, (box?.top ?? 0) + 90) } : undefined} className="ln-card" label={st.title}>
        <header><Portrait f={faceFor(c, chief, 'minister')} size={48} title={chief} /><div><h3>{st.title}</h3><small>{L.title}, {i + 1} of {L.steps.length}</small></div></header>
        <p>{tidy(st.say(s, c))}</p>
        {st.todo && <p className={`ln-todo ${did ? 'did' : ''}`}>{did ? 'Done.' : st.todo}</p>}
        <div className="ln-act">
          <button className="linkbtn" onClick={async () => { stop(); if (s.settings.drill && prefs.drillBack) store.toast('The lesson is over. The exercise goes on until you leave it.', 'info'); }}>Stop the lesson</button>
          {i > 0 && !st.todo && <button className="btn" onClick={() => { let n = i - 1; while (n > 0 && L.steps[n].can && !L.steps[n].can!(s, c)) n--; go(n); }}>Back</button>}
          <button className={`btn ${st.todo ? '' : 'primary'}`} onClick={() => { sfx('click'); go(i + 1); }}>{st.todo ? 'Skip this' : 'Next'}</button>
        </div>
      </Beside>
    </div>
  );
}
function End({ L }: { L: Lesson }) {
  const s = store.state!, drill = !!s.settings.drill, learnt = prefs.learnt.includes(L.id) ? prefs.learnt : [...prefs.learnt, L.id], next = nextLesson(learnt);
  useEffect(() => { sfx('confirm'); if (store.speed > 0) store.setSpeed(0); setPrefs({ learnt }); }, [L.id]); // eslint-disable-line react-hooks/exhaustive-deps
  return (
    <div className="ln">
      <Beside box={null} className="ln-card end" label={`${L.title}: done`}>
        <h3>{drill ? (s.wars.length ? 'That is how a war is led' : 'You have made peace') : `${L.title}: done`}</h3>
        <p>Remember three things:</p>
        <ol>{L.end.map((x) => <li key={x}>{x}</li>)}</ol>
        <div className="ln-act">
          {drill ? <>
            <button className="linkbtn" onClick={stop}>Play on a little</button>
            <button className="btn primary" onClick={() => { stop(); void store.endDrill(); }}>{prefs.drillBack ? 'Back to your own game' : 'Back to the first screen'}</button>
          </> : <>
            <button className="linkbtn" onClick={() => { stop(); openGuide(L.page); }}>Read more</button>
            <button className="btn" onClick={stop}>{next ? 'Enough for now' : 'Play'}</button>
            {next && <button className="btn primary" onClick={() => void startLesson(next.id)}>Next: {next.title}</button>}
          </>}
        </div>
      </Beside>
    </div>
  );
}
