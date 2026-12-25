/** The ring round a thing on the screen and the place of a card beside it (lessons, "Show me", "What is this?"). Desktop only. */
import { useEffect, useLayoutEffect, useRef, useState, type CSSProperties, type ReactNode } from 'react';
import { bring, findPlace, openPlace, unfold, type Place } from './find';

export interface Box { left: number; top: number; width: number; height: number }
/** The part of a thing that can be seen: inside the window, and inside the panel when it stands in it. */
export function boxOf(e: Element): Box | null {
  const r = e.getBoundingClientRect(), p = e.closest('.side-body')?.getBoundingClientRect();
  const l = Math.max(r.left, 0), t = Math.max(r.top, p ? p.top : 0), x = Math.min(r.right, window.innerWidth), y = Math.min(r.bottom, p ? p.bottom : window.innerHeight);
  return x - l > 4 && y - t > 4 ? { left: l, top: t, width: x - l, height: y - t } : null;
}
const same = (a: Box | null, b: Box | null) => a === b || (!!a && !!b && Math.abs(a.left - b.left) + Math.abs(a.top - b.top) + Math.abs(a.width - b.width) + Math.abs(a.height - b.height) < 1.5);

/** Opens the place, brings it into view once, and follows it while it moves. `key` starts it again. */
export function usePlace(place: Place | undefined, key: string, alive: () => boolean = () => true): { box: Box | null; el: HTMLElement | null } {
  const [now, setNow] = useState<{ box: Box | null; el: HTMLElement | null }>({ box: null, el: null });
  useEffect(() => {
    if (!place) { setNow({ box: null, el: null }); return; }
    openPlace(place);
    let tries = 0, last: HTMLElement | null = null;
    const look = () => {
      if (!alive()) return;
      // the tab, then its view, then its fold: each needs a moment to be drawn
      if (tries < 8) { tries++; if (unfold(place)) return; }
      const el = findPlace(place);
      if (el && el !== last) { last = el; bring(el); }
      setNow((o) => { const box = el ? boxOf(el) : null; return o.el === el && same(o.box, box) ? o : { box, el }; });
    };
    const first = window.setTimeout(look, 40), id = window.setInterval(look, 160);
    return () => { window.clearTimeout(first); window.clearInterval(id); };
  }, [key]); // eslint-disable-line react-hooks/exhaustive-deps
  return now;
}
export function Ring({ box, dim }: { box: Box; dim?: boolean }) {
  const p = 6, l = Math.max(3, box.left - p), t = Math.max(3, box.top - p);
  return <div className={`ln-ring ${dim ? 'dim' : ''}`} style={{ left: l, top: t, width: Math.min(box.width + 2 * p, window.innerWidth - l - 3), height: Math.min(box.height + 2 * p, window.innerHeight - t - 3) }} />;
}
/** Where a card of this size fits beside the box: left of it, below, above, right; else over the map. */
export function beside(box: Box | null, w: number, h: number): { left: number; top: number } {
  const W = window.innerWidth, H = window.innerHeight, g = 18, m = 14, fit = (v: number, hi: number) => Math.max(m, Math.min(hi - m, v));
  if (box) {
    const midX = fit(box.left + box.width / 2 - w / 2, W - w), midY = fit(box.top, H - h);
    const low = box.top + box.height + g + h < H - m;
    if (low && box.top < 90 && box.height < 120) return { left: midX, top: box.top + box.height + g }; // the numbers at the top
    if (box.left - w - g > m) return { left: box.left - w - g, top: midY };
    if (low) return { left: midX, top: box.top + box.height + g };
    if (box.top - g - h > m) return { left: midX, top: box.top - g - h };
    if (box.left + box.width + g + w < W - m) return { left: box.left + box.width + g, top: midY };
  }
  // beside or below what is already written over the map
  const words = document.querySelector('.moment-in')?.getBoundingClientRect();
  if (words && words.height > 0) return { left: Math.max(m, words.left), top: Math.min(H - h - m, words.bottom + 20) };
  const side = document.querySelector('.side')?.getBoundingClientRect().left ?? W;
  return { left: Math.max(m, side / 2 - w / 2), top: Math.max(m, H * 0.36) };
}
/** A card that puts itself beside the box once it knows its own size. */
export function Beside({ box, at, className, label, children }: { box: Box | null; at?: { left: number; top: number }; className: string; label: string; children: ReactNode }) {
  const ref = useRef<HTMLDivElement>(null), [pos, setPos] = useState<CSSProperties>({ visibility: 'hidden' });
  useLayoutEffect(() => {
    const e = ref.current; if (!e) return;
    const p = at ?? beside(box, e.offsetWidth, e.offsetHeight);
    setPos((o) => (o.left === p.left && o.top === p.top && !o.visibility ? o : p));
  });
  return <div ref={ref} className={className} role="dialog" aria-label={label} style={pos}>{children}</div>;
}
