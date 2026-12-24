/* On its own because the original engine queues saves from inside the
   simulation, and they land in whatever storage the next test sets up. */
import { test } from "node:test";
import assert from "node:assert/strict";
import { originalWorld, original } from "./original.mjs";
import { runFullTournament } from "../src/engine.js";
import { exportWorldFile, importWorldFile } from "../src/persistence.js";

const run = (w, n) => { for (let i=0;i<n;i++) runFullTournament(w); return w; };

test("files written by the old version load, and their broken records stop spreading NaN", () => {
  const old = originalWorld(9);
  for (let i=0;i<30;i++) original.runFullTournament(old);
  let w = original.importWorldFile(original.exportWorldFile(old));
  for (let i=0;i<5;i++) original.runFullTournament(w);
  assert.ok(Object.values(w.h2h).some(h=>Number.isNaN(h.w1)), "expected the original's bug");
  w = run(importWorldFile(original.exportWorldFile(w)), 5);
  assert.ok(Object.values(w.h2h).every(h=>["m","ko","d","w1","w2","g1","g2"].every(f=>Number.isFinite(h[f]))));
});

test("an old universe keeps its history and becomes playable again", () => {
  const old = originalWorld(5); for (let i=0;i<150;i++) original.runFullTournament(old);
  const w = importWorldFile(original.exportWorldFile(old)), N = Object.values(w.nations);
  assert.deepEqual(w.results, JSON.parse(JSON.stringify(old.results)));
  assert.equal(w.year, old.year); assert.equal(w.migrated, old.year);
  for (const n of N) {
    const o = old.nations[n.flag]; assert.deepEqual([n.titles,n.finals,n.podiums,n.manager.name],[o.titles,o.finals,o.podiums,o.manager.name]);
    assert.deepEqual(n.squad.map(p=>[p.id,p.name,p.goals]), o.squad.map(p=>[p.id,p.name,p.goals]));
  }
  const mean = N.reduce((s,n)=>s+n.rating,0)/192; assert.ok(Math.abs(mean-1325)<15);
  assert.ok(N.flatMap(n=>n.squad).filter(p=>p.talent>=96).length<35, "still stuck at the ceiling");
  const top = l => [...l].sort((a,b)=>b.rating-a.rating).slice(0,20).map(n=>n.flag), was = top(Object.values(old.nations));
  assert.ok(top(N).filter(f=>was.includes(f)).length>=18, "the powers should still be the powers");
  run(w, 40);
  assert.equal(new Set(w.results.map(r=>r.year)).size, 190);
  assert.ok(N.every(n=>Number.isFinite(n.rating)&&n.squad.length===18));
  const again = importWorldFile(exportWorldFile(w)); assert.equal(again.migrated, old.year);
  assert.deepEqual(Object.values(again.nations).map(n=>n.rating), N.map(n=>n.rating)); // not migrated twice
});
