/**
 * What comes after the game itself in the page (scripts/make-single-file.py puts it there): pictures and typefaces the first
 * screen can do without. In development nothing is late and everything is where it always was.
 */
/** Does this page put them last? (Not to be seen from the address of the picture: the build works that out beforehand, and wrongly.) */
export const isLate = () => !!(window as { WO_LATE?: boolean }).WO_LATE;
const there = (id: string) => { const e = document.getElementById(id); return e && (e.nextSibling || document.readyState !== 'loading') ? e : null; };
/** The text of a part of the page, as soon as all of it has arrived; null if the page has no such part. */
export function late(id: string): Promise<string | null> {
  return new Promise((done) => {
    const look = () => { const e = there(id); if (e) done(e.textContent); else if (document.readyState !== 'loading') done(null); else window.setTimeout(look, 60); };
    look();
  });
}
