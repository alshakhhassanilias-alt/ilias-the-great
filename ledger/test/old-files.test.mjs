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
