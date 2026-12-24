/* window.storage for the standalone page, kept in the artifact's own database.
   A document there holds at most 256 KB, so a value is zipped and cut into
   parts. The head, which says which parts are current, is written last: a save
   that dies halfway leaves the previous one readable. Every viewer has their own
   private space, so sharing the page never shares or overwrites a universe. */
(() => {
  const PART = 180000;
  const timeout = (p, ms, what) => Promise.race([p, new Promise((_, no) => setTimeout(() => no(new Error(what + " took too long")), ms))]);
  const once = make => { let p; return () => p || (p = make().catch(e => { p = null; throw e; })); };
  const wait = ms => new Promise(r => setTimeout(r, ms));
  async function steady(fn) { // the store asks for one retry after a short pause
    for (let i = 0; ; i++) try { return await timeout(fn(), 20000, "storage"); }
    catch (e) { if (i >= 3 || !(e && (e.code === "unavailable" || e.code === "resource_exhausted"))) throw new Error((e && (e.message || e.code)) || String(e)); await wait(500 * 2 ** i + Math.random() * 300); }
  }
  const open = once(async () => {
    if (!(window.claude && window.claude.use)) throw new Error("no storage here");
    const [db, user] = await timeout(Promise.all([window.claude.use("db"), window.claude.use("user")]), 12000, "storage");
    const id = user && await user.id();
    if (!db || !id) throw new Error("not signed in");
    const mine = "data/users/" + id + "/ledger/";
    return { heads: db.collection(mine + "heads"), parts: db.collection(mine + "parts") };
  });
  const pipe = async (bytes, stream) => new Uint8Array(await new Response(new Blob([bytes]).stream().pipeThrough(stream)).arrayBuffer());
  const zip = async text => {
    const z = await pipe(new TextEncoder().encode(text), new CompressionStream("gzip"));
    let s = ""; for (let i = 0; i < z.length; i += 0x8000) s += String.fromCharCode.apply(null, z.subarray(i, i + 0x8000));
    return btoa(s);
  };
  const unzip = async b64 => new TextDecoder().decode(await pipe(Uint8Array.from(atob(b64), c => c.charCodeAt(0)), new DecompressionStream("gzip")));
  async function fresh(ref) { // a cached "nothing here" is not proof that nothing is saved
    for (let i = 0; i < 4; i++) { const s = await steady(() => ref.get()); if (!(s.metadata && s.metadata.fromCache)) return s; await wait(700); }
    throw new Error("storage can't be reached");
  }
  const drop = async (S, key, head) => { for (let i = 0; i < head.n; i++) await steady(() => S.parts.doc(key + "~" + head.gen + "~" + i).delete()); };

  window.storage = {
    async set(key, value) {
      const S = await open(), before = await fresh(S.heads.doc(key)), z = await zip(value), gen = Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
      const n = Math.max(1, Math.ceil(z.length / PART));
      for (let i = 0; i < n; i++) await steady(() => S.parts.doc(key + "~" + gen + "~" + i).set({ d: z.slice(i * PART, (i + 1) * PART) }));
      await steady(() => S.heads.doc(key).set({ gen, n }));
      if (before.exists) await drop(S, key, before.data()).catch(() => {}); // leftovers only cost space
      return { key, value };
    },
    async get(key) {
      const S = await open(), head = await fresh(S.heads.doc(key)); if (!head.exists) throw new Error("nothing saved under " + key);
      const { gen, n } = head.data(), got = await Promise.all(Array.from({ length: n }, (_, i) => fresh(S.parts.doc(key + "~" + gen + "~" + i))));
      if (got.some(g => !g.exists)) throw new Error("part of the save is missing");
      return { key, value: await unzip(got.map(g => g.data().d).join("")) };
    },
    async list(prefix = "") { const S = await open(), all = await fresh(S.heads.limit(1000)); return { keys: all.docs.map(d => d.id).filter(k => k.startsWith(prefix)) }; },
    async delete(key) {
      const S = await open(), head = await fresh(S.heads.doc(key)); if (!head.exists) return { key, deleted: false };
      await steady(() => S.heads.doc(key).delete()); await drop(S, key, head.data()).catch(() => {});
      return { key, deleted: true };
    },
  };

  window.ledgerSaveFile = async (filename, text) => {
    const downloads = window.claude && window.claude.use ? await window.claude.use("downloads") : null;
    if (!downloads) return "This view can't save files. Open the page in Claude and try again.";
    try { await downloads.save({ filename, data: text }); return "Saved " + filename; }
    catch (e) { return e && e.code === "declined" ? "Not saved" : "Couldn't save the file: " + ((e && e.message) || e); }
  };
})();
