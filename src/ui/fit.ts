import { useEffect, useLayoutEffect, useRef } from 'react';
import { store } from '../state/store';

/**
 * A page that should fit without scrolling. When it does not, it tightens step by step (`data-tight` 1, 2, …; the styles say how).
 * If there is still more than fits, `data-over` is set, and only then does the lower edge fade out to say so.
 */
export function useFit<T extends HTMLElement>(steps = 0) {
  const el = useRef<T>(null);
  useLayoutEffect(() => {
    const e = el.current;
    if (!e) return;
    const over = () => e.scrollHeight > e.clientHeight;
    delete e.dataset.tight;
    for (let i = 1; i <= steps && over(); i++) e.dataset.tight = String(i);
    if (over()) e.dataset.over = ''; else delete e.dataset.over;
  });
  useEffect(() => { const f = () => store.notify(); window.addEventListener('resize', f); return () => window.removeEventListener('resize', f); }, []);
  return el;
}
