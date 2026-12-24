/* The Ledger's simulation. No React, no storage, no clock: everything it
   changes lives on the world object, so a phone and a test run play the same. */
export { START_YEAR, CONFEDS, CONFED_OF, KO_PHASES } from "./data.js";
export { bestXI, playerCurrent, legacyScore } from "./people.js";
export { squadStrength, playMatch, pairKey, scout } from "./match.js";
export { explain, whyTrend } from "./federation.js";
export { createWorld, beginTournament, playNextRound, runFullTournament } from "./tournament.js";
export { compactYear, expandYear, FULL_YEARS } from "./history.js";
