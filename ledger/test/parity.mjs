import { test } from "node:test";
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { original, originalWorld } from "./original.mjs";
import { createWorld, runFullTournament } from "../src/engine.js";

export const hash = ({nextPlayerId, ...w}) => createHash("sha256").update(JSON.stringify(w)).digest("hex");

/* One file per seed, so the runner plays them at the same time. */
export const parity = (seed, years=200) =>
  test(`seed ${seed}: ${years} years identical to the original`, () => {
    const a = originalWorld(seed), b = createWorld(seed);
    assert.equal(hash(b), hash(a), "worlds differ at creation");
    for (let y=1; y<=years; y++) {
      original.runFullTournament(a); runFullTournament(b);
      assert.equal(JSON.stringify(b.lastTournament), JSON.stringify(a.lastTournament), "diverged in "+b.year);
    }
    assert.equal(hash(b), hash(a), "tournaments match but the worlds don't"); // everything: squads, records, archive
  });
