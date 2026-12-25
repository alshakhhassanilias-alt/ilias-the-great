/**
 * The guide (desktop): words over the map on the left, and the game beside them stays alive. A page answers one question, with the
 * numbers of this game; "Show me" opens the place in the panel and rings it. The clock is held while it is open. The words are in
 * pages.ts. The phone keeps its own help (ui/Help.tsx).
 */
import { useEffect, useRef, useState } from 'react';
import { store, useStore } from '../../state/store';
import { prefs, setPrefs } from '../../prefs';
import { usePrefs } from '../SystemScreens';
import { GROUPS, nowOf, pageById, PAGES, searchPages, type Page, type PageId } from './pages';
import { lessonById, LESSONS, type LessonId } from './lessons';
import { Ring, usePlace } from './Ring';
import { sfx } from '../../audio';
import { SCENARIOS, scenarioPlayer } from '../../sim/scenarios';
import { DEFAULT_SETTINGS } from '../../sim/types';

/** Begin a lesson: in the game that is open, in an easy game made for learning, or in the exercise. */
export async function startLesson(id: LessonId) {
  sfx('begin');
  if (id === 'war') { if (!store.state?.settings.drill && !(await store.startDrill())) return; }
  else {
    if (!store.preview && store.state?.settings.drill) await store.endDrill();
    if (store.preview) {
      const sc = SCENARIOS.find((x) => x.tutorial)!;
      store.newGame({ ...DEFAULT_SETTINGS, mode: 'sandbox', scenario: sc.id, startYear: sc.year, victory: 'none', endYear: null, difficulty: 'easy', liveWars: true }, scenarioPlayer(sc));
    }
  }
  setPrefs({ lesson: id, lessonAt: 0, walk: 99 });
  store.openDrawer('none');
}
export const openGuide = (page?: PageId) => { store.guidePage = page ?? ''; store.openDrawer('help'); };

function Lessons() {
  const p = usePrefs(), next = LESSONS.find((l) => !p.learnt.includes(l.id));
  return (
    <section className="gd-lessons">
      <h2>Learn by doing</h2>
      <p>{store.preview ? 'Short lessons. They begin in Poland, in an easy game made for learning.' : 'Short lessons in your own game. You do everything yourself, and the clock waits.'}</p>
      <ol>
        {LESSONS.map((l) => (
          <li key={l.id} className={p.learnt.includes(l.id) ? 'done' : l === next ? 'next' : ''}>
            <button onClick={() => void startLesson(l.id)}>
              <span><b>{l.title}</b><small>{l.what}</small></span>
              <em>{p.learnt.includes(l.id) ? 'Done' : `${l.minutes} min`}</em>
            </button>
          </li>
        ))}
      </ol>
    </section>
  );
}
function Contents({ go }: { go: (id: PageId) => void }) {
  const [q, setQ] = useState(''), hits = q.trim().length > 1 ? searchPages(q) : null;
  const row = (p: Page) => <li key={p.id}><button onClick={() => go(p.id)}>{p.title}</button></li>;
  return (
    <>
      <h1>How everything works</h1>
      <div className="gd-find">
        <input type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Ask with a word: tax, treaty, supply" aria-label="Search the guide" />
        {!store.preview && <button className="linkbtn" onClick={() => { store.openDrawer('none'); store.pointing = true; store.notify(); }}>Or point at something on the screen</button>}
      </div>
      {hits ? <section className="gd-group"><h2>{hits.length ? 'What fits' : 'Nothing fits'}</h2>{hits.length ? <ul>{hits.map(row)}</ul> : <p>Try another word, or a shorter one.</p>}</section>
        : <><Lessons /><div className="gd-groups">{GROUPS.map((g) => <section className="gd-group" key={g}><h2>{g}</h2><ul>{PAGES.filter((p) => p.group === g).map(row)}</ul></section>)}</div></>}
    </>
  );
}
function PageView({ p, go, show }: { p: Page; go: (id: PageId | '') => void; show: () => void }) {
  const s = store.state!, live = store.preview ? [] : nowOf(p, s, s.countries[s.player], store.geo), L = p.lesson && lessonById(p.lesson);
  return (
    <article>
      <button className="linkbtn gd-back" onClick={() => go('')}>All questions</button>
      <h1>{p.title}</h1>
      <p className="gd-short">{p.short}</p>
      {live.length > 0 && <div className="gd-now"><h2>In your game, right now</h2>{live.map((x) => <p key={x}>{x}</p>)}</div>}
      <h2>How you do it</h2>
      <ol className="gd-how">{p.how.map((x) => <li key={x}>{x}</li>)}</ol>
      {p.more && <><h2>Good to know</h2>{p.more.map((x) => <p key={x}>{x}</p>)}</>}
      {p.watch && <div className="gd-watch"><h2>Watch out</h2>{p.watch.map((x) => <p key={x}>{x}</p>)}</div>}
      <div className="gd-do">
        {p.show && !store.preview && <button className="btn primary" onClick={show}>{p.show.label}</button>}
        {L && <button className="btn" onClick={() => void startLesson(L.id)}>Do the lesson: {L.title}</button>}
      </div>
      <p className="gd-also">See also: {p.also.map((x, i) => <span key={x}>{i > 0 && ', '}<button className="linkbtn" onClick={() => go(x)}>{pageById(x)!.title}</button></span>)}</p>
    </article>
  );
}
export function Guide({ onClose }: { onClose: () => void }) {
  useStore();
  const box = useRef<HTMLDivElement>(null), page = pageById(store.guidePage);
  const [ask, setAsk] = useState(0);
  const go = (id: PageId | '') => { sfx('select', 2); store.guidePage = id; setAsk(0); store.notify(); };
  useEffect(() => { box.current?.scrollTo({ top: 0 }); box.current?.focus({ preventScroll: true }); }, [store.guidePage]);
  const { box: at, el } = usePlace(ask && page?.show ? page.show : undefined, `${store.guidePage}/${ask}`);
  // what is under these words cannot be shown beside them: the page steps aside
  useEffect(() => {
    if (!ask || !at || !box.current || !page?.show) return;
    const b = box.current.getBoundingClientRect();
    if ((at.left < b.right && at.top + at.height > b.top) || (el && getComputedStyle(el).visibility === 'hidden')) { store.showing = { place: page.show, until: performance.now() + 7000 }; onClose(); }
  }, [at, ask]); // eslint-disable-line react-hooks/exhaustive-deps
  const found = useRef(false); found.current = !!at;
  useEffect(() => {
    if (!ask) return;
    const no = window.setTimeout(() => { if (!found.current) store.toast('There is nothing of it to see at the moment.', 'info'); }, 1800), t = window.setTimeout(() => setAsk(0), 9000);
    return () => { window.clearTimeout(no); window.clearTimeout(t); };
  }, [ask]);
  return (
    <div className={`guide ${store.preview ? 'first' : ''}`}>
      <div className="gd-in" ref={box} tabIndex={-1} role="dialog" aria-label="The guide">
        {page ? <PageView p={page} go={go} show={() => setAsk((n) => n + 1)} /> : <Contents go={go} />}
      </div>
      <button className="btn gd-close" onClick={onClose}>{store.preview ? 'Close' : 'Back to the game'}</button>
      {at && <Ring box={at} />}
    </div>
  );
}
/** The way to the lessons on the home screen, until they are done or put away. */
export function LearnHome() {
  const p = usePrefs(), left = LESSONS.filter((l) => !p.learnt.includes(l.id)), next = left[0];
  if (p.learnHide || !next || p.lesson || store.state?.settings.drill) return null;
  return (
    <section className="section learn-home">
      <h3>Learn to play<small>{p.learnt.length ? `${p.learnt.length} of ${LESSONS.length} lessons done` : `${LESSONS.length} short lessons`}</small></h3>
      <div className="lh-row">
        <div><b>{next.title}</b><span>{next.what}</span></div>
        <button className="btn" onClick={() => void startLesson(next.id)}>{p.learnt.length ? 'Next lesson' : 'Begin'}</button>
      </div>
      <p><button className="linkbtn" onClick={() => openGuide()}>Look something up</button><button className="linkbtn" onClick={() => { setPrefs({ learnHide: true }); store.toast('Put away. The guide stays at the top, beside the menu.', 'info'); }}>Put this away</button></p>
    </section>
  );
}
export const learning = () => prefs.lesson !== '';
