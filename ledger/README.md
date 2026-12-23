# The Ledger

A football universe: 192 nations, a 64-team World Cup every year from 1900, and every player's career on the record.

- `src/engine.js`: the simulation. No React, no storage, no clock. `createWorld(seed)` always gives the same history for the same seed.
- `src/persistence.js`: auto-save, save files, repair of saves written by the old version.
- `src/App.jsx`: the interface.
- `legacy/the-ledger-original.jsx`: the original, untouched. The tests run it side by side with `src/`.

```bash
npm test
```

```bash
npm run balance
```

```bash
npm run build
```

`build` writes `dist/the-ledger.jsx`, one file to paste into a Claude artifact. `balance` plays 4 universes for 1,000 years (about 25 seconds); add `-- --years 5000` for the long run (about 2 minutes). Nothing needs installing beyond Node 22.

## Where the balance stands

Phase 1 moved the engine without changing a single result, so it still fails 10 of 13 targets. 4 universes, 5,000 years:

| | Original engine | Target |
|---|---|---|
| Average rating drift | +1,193 to +1,327 | within 40 |
| Gap between strong and weak (sd, starts near 100) | 25 to 28 | 70 to 140 |
| Champions ranked worse than 40th (last 500 years) | 50% to 53% | under 5% |
| Players at the talent ceiling | 100% | under 2% |
| Third place's average rating change | -3.1 | above 0 |
| Qualifying places given against the real table | 6% | none |
| Year the main save passes 5 MB | 4049 | never |

## Roadmap

1. **Foundations (done).** Engine separated, seeded, proven identical to the original. Saves fixed. Balance runner.
2. **Maths.** Every match moves ratings, zero-sum. No drift towards the best team, real youth randomness, honest qualifying, awards before retirements, a chosen XI and suspensions that change the match.
3. **Causes.** Youth, coaching, money and success feed each other, with costs that stop runaway dynasties.
4. **History.** Old years compact so the save stays under 5 MB forever, and past events keep affecting the present.
5. **Interface.** Show the causes, still one file that runs on a phone.
