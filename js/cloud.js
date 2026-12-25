// The game as a page on Claude: progress is also kept in the player's own Claude account, in a place only they can read, so
// it follows them to another computer. Anywhere else (the Windows app, any web server) none of this runs.
let doc = null, old = null, next = null, busy = 0, last = '', far = null;
const wait = (p, s) => Promise.race([p, new Promise((_, n) => setTimeout(() => n(Error('no answer')), s * 1e3))]);
const read = (s, ok) => { try { const v = s.exists && JSON.parse(s.data().save); return v && ok(v) ? v : null; } catch { return null; } };
export const kept = { state: '', copies: [] }; // what the settings page shows
// tells the page what is in the account: a save, or null when there is none yet. No answer means nothing is known, and nothing is written.
export async function cloud(ok, on) {
  const C = globalThis.claude; if (!C?.use) return;
  try {
    const [db, user] = await wait(Promise.all([C.use('db'), C.use('user')]), 90); if (!db || !user) return; const id = await wait(user.id(), 60); if (!id) return;
    const a = db.doc(`data/users/${id}/save`), b = db.doc(`data/users/${id}/older`); let s = null; for (let i = 0; i < 4; i++) { try { s = await wait(a.get(), 15); if (!s.metadata?.fromCache) break; } catch { } s = null; await new Promise(f => setTimeout(f, 4000 * (i + 1))); } if (!s) return;
    far = read(s, ok); let o = null; try { o = read(await wait(b.get(), 15), ok); } catch { } kept.copies = [far, o].filter(Boolean); kept.state = 'on'; old = b; await on(far); doc = a; if (next) go();
  } catch (e) { console.warn('account save', e?.message || e); }
}
export function send(v) { next = v; if (doc && !busy) go(); }
async function go() {
  busy = 1; try {
    while (next) {
      const v = next, s = JSON.stringify(v); next = null; const plain = JSON.stringify({ ...v, wall: 0, hour: 0 }); if (plain === last) continue;
      const body = x => ({ save: JSON.stringify(x), wall: x.wall || 0, done: x.done.length }); if (far && far.done.length > v.done.length) { await wait(old.set(body(far)), 20); kept.copies = [far]; } // a new game never wipes the longer one
      await wait(doc.set({ save: s, wall: v.wall || 0, done: v.done.length }), 20); far = JSON.parse(s); last = plain; kept.state = 'on'; await new Promise(f => setTimeout(f, 8000));
    }
  } catch (e) { kept.state = 'late'; console.warn('account save', e?.message || e); } busy = 0;
}
