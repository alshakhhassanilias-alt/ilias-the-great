// Every file the game downloads comes through here: a few at a time, checked, unpacked, and asked for again when something goes wrong.
const MAX = 8, TRIES = 6; let on = 0; const wait = [];
const slot = () => on < MAX ? (on++, null) : new Promise(f => wait.push(f)), free = () => { const f = wait.shift(); f ? f() : on--; };
// use(response) must read the whole answer, so a download that breaks off half way or arrives damaged is asked for again too
async function grab(url, use) {
  for (let i = 0; ; i++) {
    await slot(); let err; try { const r = await fetch(url, i ? { cache: 'reload' } : {}); if (!r.ok) throw new Error('answer ' + r.status); return await use(r); } catch (e) { err = e; } finally { free(); }
    if (i === TRIES - 1) { const e = new Error(`${String(url).split('?')[0].split('/').pop()} (${err?.message || err})`); e.net = true; throw e; }
    await new Promise(f => setTimeout(f, Math.min(6000, 350 * 2 ** i) * (.7 + Math.random() * .6)));
  }
}
export const gunzip = url => grab(url, r => new Response(r.body.pipeThrough(new DecompressionStream('gzip'))).arrayBuffer());
export const picture = (url, o) => grab(url, async r => createImageBitmap(await r.blob(), o));
