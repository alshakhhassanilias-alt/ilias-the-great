// Settings and progress: kept in the browser, with a second copy, and as files on the disk when the game runs as an app.
const D = globalThis.desktop, ls = f => { try { return f(localStorage); } catch { return null; } };
const parse = (s, ok) => { try { const j = JSON.parse(s || 'null'); return j && ok(j) ? j : null; } catch { return null; } };
const age = j => (j.done?.length || 0) * 1e6 + (j.time || 0);
export function load(k, ok = () => true) {
  const a = parse(ls(l => l.getItem(k)), ok); if (a) return a; // an unreadable or missing save: the copies step in, the one with the most progress first
  const L = [parse(ls(l => l.getItem(k + '-copy')), ok), parse(D?.load(k), ok)].filter(Boolean).sort((x, y) => age(y) - age(x)); return L[0] || null;
}
export function store(k, v, copy) {
  const s = JSON.stringify(v); let ok = true; D?.save(k, s); if (copy) ls(l => { const old = l.getItem(k); if (old && old !== s && parse(old, () => true)) l.setItem(k + '-copy', old); });
  try { localStorage.setItem(k, s); } catch { ok = !!D; } return ok;
}
// progress as a line of text, to carry it from the browser to the app or to another computer
export const pack = v => 'SADOVOYE1.' + btoa(unescape(encodeURIComponent(JSON.stringify(v))));
export const unpack = (t, ok) => { const m = /SADOVOYE1\.([A-Za-z0-9+/=\s]+)/.exec(t || ''); if (!m) return null; try { return parse(decodeURIComponent(escape(atob(m[1].replace(/\s+/g, '')))), ok); } catch { return null; } };
