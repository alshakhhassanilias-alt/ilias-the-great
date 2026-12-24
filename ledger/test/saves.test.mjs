import { test } from "node:test";
import assert from "node:assert/strict";
import { createWorld, beginTournament, playNextRound, runFullTournament, expandYear, FULL_YEARS } from "../src/engine.js";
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
  const {m, writes} = fakeStorage();
  const a = run(createWorld(8), 33); assert.equal(await saveWorld(a), true);
  run(a, 1); writes.length = 0; await saveWorld(a);
  assert.deepEqual(writes.sort(), ["ledger-arch-1930","ledger-core","ledger-past-1900"]);
  run(a, 90); await saveWorld(a);
  assert.ok([...m.values()].every(v=>Buffer.byteLength(v)<5e6), "a key is over 5 MB");
  assert.ok([...m.keys()].filter(k=>k.startsWith("ledger-arch-")).length<=4, "packed decades should be gone");
  const b = await loadWorld();
  assert.deepEqual(b.archive.map(x=>x.year), a.archive.map(x=>x.year));
  assert.deepEqual(sim(b), sim(a));
  assert.deepEqual(sim(run(b,5)), sim(run(a,5)));
});

test("a save cut off halfway leaves the last complete one intact", async () => {
  fakeStorage();
  const a = run(createWorld(12), 38); await saveWorld(a); const before = sim(a), set = window.storage.set;
  window.storage.set = async (k,v) => { if (k==="ledger-core") throw new Error("phone died"); return set(k,v); };
  run(a, 3); console.error = () => {}; assert.equal(await saveWorld(a), false);
  assert.deepEqual(sim(await loadWorld()), before);
});

test("old tournaments are packed small and still open", () => {
  const w = createWorld(14); run(w, 1); const full = JSON.parse(JSON.stringify(w.archive[0]));
  run(w, FULL_YEARS); const packed = w.archive[0], back = expandYear(packed);
  assert.ok(packed.packed && JSON.stringify(packed).length<2500, "packed size "+JSON.stringify(packed).length);
  for (const k of ["champion","runnerUp","third","host","boot","playerOfTournament","teamOfTournament","lines"]) assert.deepEqual(back[k], full[k]);
  full.rounds.forEach((r,i)=>{ assert.equal(back.rounds[i].name, r.name); r.matches.forEach((m,j)=>{ const x = back.rounds[i].matches[j]; assert.deepEqual([x.a,x.b,x.ga,x.gb,x.pens,x.winner,x.loser,x.aet],[m.a,m.b,m.ga,m.gb,m.pens,m.winner,m.loser,m.aet]); }); });
});

test("loading a shorter universe over a longer one leaves nothing behind", async () => {
  fakeStorage();
  await saveWorld(run(createWorld(1), 45));
  const short = run(createWorld(2), 12);
  assert.equal(await saveWorld(short), "occupied"); // not without being told to
  assert.equal((await loadWorld()).year, 1944);
  assert.equal(await saveWorld(short, {replace:true}), true);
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
