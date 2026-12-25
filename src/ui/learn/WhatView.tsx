/**
 * "What is this?" (desktop): point at anything and it is explained; a click opens its page in the guide, Esc ends it. The words are in
 * what.ts. Also the ring that the guide's "Show me" leaves behind when its own words had to step aside.
 */
import { useEffect, useState } from 'react';
import { store, useStore } from '../../state/store';
import { whatIs, type What } from './what';
import { openGuide } from './Guide';
import { Beside, boxOf, Ring, usePlace, type Box } from './Ring';

export function WhatView() {
  useStore();
  if (store.preview || !store.state) return null;
  return <>{store.pointing && <Pointing />}{store.showing && <Showing key={store.showing.until} />}</>;
}
function Pointing() {
  const [at, setAt] = useState<{ box: Box; what: What } | null>(null);
  useEffect(() => { store.hold('a question', true); return () => store.hold('a question', false); }, []);
  const look = (x: number, y: number) => {
    const e = document.elementsFromPoint(x, y).find((k) => !k.closest('.wh')) ?? null, hit = whatIs(e), box = hit && boxOf(hit.el);
    setAt((o) => (hit && box ? (o && o.what.title === hit.what.title && o.box.top === box.top && o.box.left === box.left ? o : { box, what: hit.what }) : null));
    return hit;
  };
  const end = () => { store.pointing = false; store.notify(); };
  const whole = at && at.box.width > window.innerWidth * 0.5;
  return (
    <div className="wh">
      <div className="wh-glass" onPointerMove={(e) => look(e.clientX, e.clientY)} onClick={(e) => { const h = look(e.clientX, e.clientY); end(); if (h) openGuide(h.what.page); }}
        onWheel={(e) => { const y = e.deltaY, g = document.elementsFromPoint(e.clientX, e.clientY).find((k) => k.closest('.side-body'))?.closest('.side-body'); g?.scrollBy({ top: y }); look(e.clientX, e.clientY); }} />
      {at && !whole && <Ring box={at.box} />}
      <div className="wh-bar"><b>What is this?</b><span>Point at something. A click opens its page in the guide.</span><button className="btn" onClick={end}>Done</button></div>
      {at && <Beside box={whole ? null : at.box} className="ln-card wh-card" label={at.what.title}><h3>{at.what.title}</h3><p>{at.what.text}</p></Beside>}
    </div>
  );
}
function Showing() {
  const S = store.showing!, { box } = usePlace(S.place, String(S.until));
  useEffect(() => {
    const end = () => { store.showing = null; store.notify(); }, t = window.setTimeout(end, Math.max(500, S.until - performance.now()));
    window.addEventListener('pointerdown', end, { once: true });
    return () => { window.clearTimeout(t); window.removeEventListener('pointerdown', end); };
  }, []); // eslint-disable-line react-hooks/exhaustive-deps
  return box ? <div className="ln"><Ring box={box} dim /></div> : null;
}
