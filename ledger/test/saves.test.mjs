import { test } from "node:test";
import assert from "node:assert/strict";
import { createWorld, beginTournament, playNextRound, runFullTournament } from "../src/engine.js";
import { exportWorldFile, importWorldFile, saveWorld, loadWorld } from "../src/persistence.js";

const run = (w, n) => { for (let i=0;i<n;i++) runFullTournament(w); return w; };
const sim = ({archive, lastTournament, ...w}) => JSON.parse(JSON.stringify(w)); // everything the future depends on
function fakeStorage(){
  const m = new Map(), writes = [];
  globalThis.window = { storage: {
    set: async (k,v) => { m.set(k,v); writes.push(k); return {key:k}; },
    get: async k => { if(!m.has(k)) throw new Error("no such key"); return {key:k, value:m.get(k)}; },
    list: async p => ({keys:[...m.keys()].filter(k=>k.startsWith(p))}),
    delete: async k => { m.delete(k); return {key:k}; },
  }};
  return {m, writes};
}

test("export and import: the future doesn't change", () => {
  const a = run(createWorld(5), 40), b = importWorldFile(exportWorldFile(a));
  run(a, 15); run(b, 15);
  assert.deepEqual(sim(b), sim(a));
});

test("export in the middle of a tournament: carries on, doesn't replay the year", () => {
  const a = run(createWorld(6), 3);
  beginTournament(a); playNextRound(a);
  const b = importWorldFile(exportWorldFile(a));
  for (const w of [a,b]) { let r; do r = playNextRound(w); while (!r.done); run(w, 5); }
  assert.deepEqual(sim(b), sim(a));
  assert.equal(new Set(b.hostHistory.map(h=>h.year)).size, b.hostHistory.length);
});

test("auto-save round trip, and finished decades aren't rewritten", async () => {
  const {writes} = fakeStorage();
  const a = run(createWorld(8), 33); assert.equal(await saveWorld(a), true);
  run(a, 1); writes.length = 0; await saveWorld(a);
  assert.deepEqual(writes.sort(), ["ledger-arch-1930","ledger-core"]);
  run(a, 25); await saveWorld(a);
  const b = await loadWorld();
  assert.deepEqual(b.archive.map(x=>x.year), a.archive.map(x=>x.year));
  assert.deepEqual(sim(run(b,5)), sim(run(a,5)));
});

test("loading a shorter universe over a longer one leaves nothing behind", async () => {
  fakeStorage();
  await saveWorld(run(createWorld(1), 45));
  const short = run(createWorld(2), 12); await saveWorld(short);
  const b = await loadWorld();
  assert.deepEqual(b.archive.map(x=>x.champion), short.archive.map(x=>x.champion));
});

test("a damaged save raises an error instead of passing for a new game", async () => {
  const {m} = fakeStorage();
  assert.equal(await loadWorld(), null);
  await saveWorld(run(createWorld(3), 2));
  m.set("ledger-core", m.get("ledger-core").slice(0, 500));
  await assert.rejects(loadWorld());
});
