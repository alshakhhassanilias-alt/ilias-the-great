import { test } from "node:test";
import assert from "node:assert/strict";
import { hash } from "./parity.mjs";
import { createWorld, runFullTournament } from "../src/engine.js";

test("two universes in one process don't disturb each other", () => {
  const alone = createWorld(42); for (let i=0;i<20;i++) runFullTournament(alone);
  const a = createWorld(42), b = createWorld(43);
  for (let i=0;i<20;i++) { runFullTournament(a); runFullTournament(b); }
  assert.equal(hash(a), hash(alone));
});
