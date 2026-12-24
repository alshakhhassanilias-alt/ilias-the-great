import { useEffect, useRef } from 'react';
import { SPEEDS, store, useStore } from '../state/store';
import { dateLabel } from '../sim/tick';
import { isDesk } from './desk';
import { crisisById, crisisLeft } from '../sim/crises';

export function TimeControls() {
  useStore();
  const s = store.state!;
  const desk = isDesk();
  // the desktop shows five buttons, not eight: keys 1 and 5 still give the slowest and the fastest speed
  const shown = (i: number) => !desk || i === 0 || (i > 1 && i < 5) || store.speed === i;
  const labels = ['⏸', '▶', '▶▶', '▶▶▶', '⏩', '⏭'];
  // the decision list stacks above the clock; it needs the clock's real height (a crisis adds a line)
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const el = ref.current;
    if (!el || typeof ResizeObserver === 'undefined') return;
    const ro = new ResizeObserver(() => { document.documentElement.style.setProperty('--timebox-h', `${el.offsetHeight}px`); document.documentElement.style.setProperty('--timebox-w', `${el.offsetWidth}px`); });
    ro.observe(el);
    return () => ro.disconnect();
  }, []);
  // the desktop's clock is only its buttons: the day itself stands under the country's name (TopBar.tsx)
  if (desk) return (
    <div ref={ref} className="timebox" role="group" aria-label="Time controls">
      <div className="speedrow">
        {SPEEDS.map((sp, i) => shown(i) && (
          <button key={sp.label} className={`${i === 0 ? 'pause' : ''} ${store.speed === i ? 'on' : ''}`} title={`${sp.label}: ${sp.hint}${i ? ` (key ${i})` : ' (space)'}`} aria-label={sp.label} aria-pressed={store.speed === i} onClick={() => store.setSpeed(i)}>
            <svg viewBox="0 0 34 20" height="20" aria-hidden="true">{i === 0 ? <path d="M10 2h5v16h-5zM19 2h5v16h-5z" /> : Array.from({ length: i === 5 ? 3 : Math.max(1, i - 1) }, (_, j, n = i === 5 ? 3 : Math.max(1, i - 1)) => <path key={j} d={`M${17 - n * 5.5 + j * 11} 2l11 8-11 8z`} />)}{(i === 1 || i === 5) && <path d={i === 1 ? 'M8 2h2v16H8z' : 'M33 2h1.6v16H33z'} />}</svg>
          </button>
        ))}
        <button className="week" title="Advance one week" aria-label="Advance one week" onClick={() => { store.setSpeed(0); store.stepOnce(); }}>+1 week</button>
      </div>
    </div>
  );
  return (
    <div ref={ref} className="timebox" role="group" aria-label="Time controls">
      <div className="date">{dateLabel(s.tick)}<small className={store.heldBy && store.speed ? 'held' : ''}>{store.speed === 0 ? 'paused' : store.heldBy ? `held: reading ${store.heldBy}` : SPEEDS[store.speed].label.toLowerCase()}</small></div>
      {s.crisis && (() => { const d = crisisById(s.crisis.id); return <div className={`crisis-chip ${d.id === 'boom' ? 'good' : ''}`} title={d.blurb}>{d.icon}<span className="t"> {d.title} ·</span> {crisisLeft(s)} wk</div>; })()}
      <div className="speedrow">
        {SPEEDS.map((sp, i) => shown(i) && (
          <button key={sp.label} className={`${i === 0 ? 'pause' : ''} ${store.speed === i ? 'on' : ''} ${i === 5 ? 'desk-only' : ''}`} title={`${sp.label}: ${sp.hint}${i ? ` (key ${i})` : ' (space)'}`} aria-label={sp.label} aria-pressed={store.speed === i}
            onClick={() => store.setSpeed(i)}>{labels[i]}</button>
        ))}
        <button title="Advance one week" aria-label="Advance one week" onClick={() => { store.setSpeed(0); store.stepOnce(); }}>+1w</button>
      </div>
    </div>
  );
}
