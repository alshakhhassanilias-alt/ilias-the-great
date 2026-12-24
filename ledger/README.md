# The Ledger

A football universe: 192 nations, a 64-team World Cup every year from 1900, and every player's career on the record.

## How it works

The strength of a nation is the eleven players it puts on the pitch. Everything else is a cause or a record:

- Economy pays for academies and coaches. Academies shape the players who arrive about 12 years later. Players win matches. Winning brings prize money, fans and heritage, which feed the next generation.
- Upkeep grows faster than the academy does, so no nation can buy the top spot forever.
- Ratings only record results. Every point one side wins, the other loses.
- The nation page says why a side rose or fell, measured in points of squad strength from its academies, its generation and its coach. When it was mostly luck, it says so.

The same seed always gives the same history.

## Files

| | |
|---|---|
| `src/data.js` | names, nations, confederations, places |
| `src/rng.js` | seeded randomness |
| `src/people.js` | players: talent, ageing, choosing an eleven |
| `src/match.js` | goals, odds, scouting, records |
| `src/federation.js` | money, academies, coaches, shocks, explanations |
| `src/history.js` | end of season, awards, packing old years |
| `src/tournament.js` | qualifying, cups, draw, groups, knockouts |
| `src/migrate.js` | brings saves from the original engine across |
| `src/persistence.js` | auto-save, save files, repair of damaged saves |
| `src/App.jsx` | the interface |
| `web/storage.js` | storage for the standalone page |
| `legacy/the-ledger-original.jsx` | the original, untouched |

## Commands

```bash
npm test
```

```bash
npm run balance
```

```bash
npm run build
```

`build` writes `dist/the-ledger.jsx`, one file to paste into a Claude artifact. `balance` plays 4 universes for 1,000 years (about 40 seconds on 4 cores); add `-- --years 5000` for the long run (about 4 minutes). None of these need anything beyond Node 22.

`npm run page` also writes `dist/index.html`, a page that runs on its own as a Claude artifact. It needs esbuild:

```bash
npm install --no-save esbuild
```

## Where the balance stands

4 universes, 5,000 years each. All 14 targets met:

| | Original | Now | Target |
|---|---|---|---|
| Average rating drift | +1,193 to +1,327 | 0 | within 40 |
| Gap between strong and weak (sd) | 25 to 28 | 123 to 132 | 70 to 140 |
| Champions ranked worse than 40th (last 500 years) | 50% to 53% | 1.8% to 3.2% | under 5% |
| Players at the talent ceiling | 100% | 0.1% or less | under 2% |
| Third place's average rating change | -3.1 | +19.4 to +20.0 | above 0 |
| Qualifying places given against the real table | 6% | 0% | none |
| Year the main save passes 5 MB | 4049 | not in 5,000 years (3.9 MB) | never |
| Big rises and falls led by a cause, not luck | not measured | 32.5% to 33.3% | over 30% |

The main save still grows slowly, by about 0.15 MB every 650 years. A year takes about twice as long to simulate as it did in the original.

## Saves

Saves from the original load, and their history is kept. It is one-way: the original cannot open a save made here, so keep the old file. The auto-save will not overwrite a saved universe with a different one unless you say so.
