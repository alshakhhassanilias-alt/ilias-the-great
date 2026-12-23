/* Loads the untouched original's engine straight out of its .jsx, so the tests
   compare against the real thing and not against recorded numbers. */
import { readFileSync } from "node:fs";
const jsx = readFileSync(new URL("../legacy/the-ledger-original.jsx", import.meta.url), "utf8");
const engine = jsx.slice(jsx.indexOf("const START_YEAR"), jsx.indexOf("/* ============================================================ UI */"));
export const original = await import("data:text/javascript;base64," + Buffer.from(
  engine + "\nexport { createWorld, beginTournament, playNextRound, runFullTournament, exportWorldFile, importWorldFile };").toString("base64"));

/* The original can only seed itself from the clock. Hold the clock still. */
export function originalWorld(seed){
  const now = Date.now, random = Math.random;
  Date.now = () => seed; Math.random = () => 0;
  try { return original.createWorld(); } finally { Date.now = now; Math.random = random; }
}
