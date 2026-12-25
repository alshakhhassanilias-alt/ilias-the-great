/**
 * Finding a thing on the screen (for the lessons, the guide's "Show me" and "What is this?"): a tab, a view inside it, a section by its
 * title, or a CSS selector. A folded section is opened, the panel scrolls to it, and a ring marks it.
 */
import { store, type Tab } from '../../state/store';

export interface Place {
  /** your own country's tab */
  tab?: Tab;
  /** the view inside the Economy tab: Industries, Megaprojects, Development */
  view?: 'Industries' | 'Megaprojects' | 'Development';
  /** a section, by the beginning of its title (the first that is there) */
  sec?: string | string[];
  /** it stands inside this folded section */
  inside?: string;
  /** or a selector (the first that is visible) */
  at?: string;
  /** or a button in the panel, by the beginning of its words */
  btn?: string;
  /** a look at another country instead of your own: the biggest neighbour or partner */
  abroad?: boolean;
}

const seen = (e: Element | null | undefined): e is HTMLElement => { if (!e) return false; const r = e.getBoundingClientRect(); return r.width > 2 && r.height > 2; };
/** the words of a section's title, without its number, its arrow and its icon */
export const titleOfSection = (sec: Element) => {
  const h = sec.querySelector('h3'); if (!h) return '';
  const b = h.querySelector('.fold-h');
  return [...(b ?? h).childNodes].filter((n) => n.nodeType === 3).map((n) => n.textContent ?? '').join('').replace(/^[^\p{L}]+/u, '').trim();
};
export function sectionNamed(names: string | string[]): HTMLElement | null {
  const want = Array.isArray(names) ? names : [names];
  for (const n of want) for (const s of document.querySelectorAll('.side .section')) if (titleOfSection(s).startsWith(n) && seen(s)) return s as HTMLElement;
  return null;
}
export function findPlace(p: Place): HTMLElement | null {
  if (p.sec) { const s = sectionNamed(p.sec); if (s) return s; }
  if (p.btn) for (const e of document.querySelectorAll('.side .side-body button')) if (e.textContent?.startsWith(p.btn) && seen(e)) return e as HTMLElement;
  if (p.at) for (const q of p.at.split(',')) for (const e of document.querySelectorAll(q.trim())) if (seen(e)) return e as HTMLElement;
  return null;
}
/** The country to look at when a page is about other countries: your biggest neighbour. */
export function someoneElse(): number {
  const s = store.state!, me = s.player, near = new Set<number>();
  for (const p of s.countries[me].provinces) for (const q of store.geo.adj[p]) if (s.owner[q] !== me && s.owner[q] >= 0) near.add(s.owner[q]);
  const list = (near.size ? [...near].map((i) => s.countries[i]) : s.countries).filter((c) => c.alive && c.id !== me);
  return list.sort((a, b) => b.eco.gdp - a.eco.gdp)[0].id;
}
/** Bring it to the front of the screen (the tab, the view, the fold); the ring follows by itself. */
export function openPlace(p: Place) {
  const s = store.state; if (!s || store.preview) return;
  if (p.abroad) { if (store.selected === null || store.selected === s.player) store.select(someoneElse(), null, true); }
  else if (p.tab && store.selected !== s.player) store.select(s.player, null, false);
  if (p.tab) store.setTab(p.tab);
  if (store.selectedProv !== null) { store.selectedProv = null; store.notify(); }
}
/** Once the tab is there: open the view and the fold. True when something was opened (look again a moment later). */
export function unfold(p: Place): boolean {
  if (p.view) { const b = [...document.querySelectorAll('.build-tabs button')].find((x) => x.textContent?.startsWith(p.view!)) as HTMLElement | undefined; if (b && !b.classList.contains('on')) { b.click(); return true; } }
  if (p.inside) { const o = sectionNamed(p.inside); if (o?.classList.contains('shut')) { (o.querySelector('.fold-h') as HTMLElement | null)?.click(); return true; } }
  const e = findPlace(p), sec = e?.classList.contains('section') ? e : e?.closest('.section');
  if (sec?.classList.contains('shut')) { (sec.querySelector('.fold-h') as HTMLElement | null)?.click(); return true; }
  return false;
}
/** Scroll the panel so that the thing stands near its top, and wait for nothing. */
export function bring(e: HTMLElement) {
  const box = e.closest('.side-body') as HTMLElement | null;
  if (!box) return;
  const r = e.getBoundingClientRect(), b = box.getBoundingClientRect();
  if (r.top >= b.top && r.bottom <= b.bottom) return;
  box.scrollTo({ top: box.scrollTop + r.top - b.top - 14, behavior: document.documentElement.classList.contains('calm') ? 'auto' : 'smooth' });
}
