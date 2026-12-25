# World Order: notes for working on this codebase

> **New session?** Read `HANDOVER.md` first: the owner's standing rules (build, commit, push and give both play links
> after every round; don't touch the mobile layout; fictional names; no model names in the repo), how they like to
> work, the project's state and the open ideas.

A real-time grand-strategy game (React + TypeScript + Vite). The whole world simulation is plain TypeScript in
`src/sim/` with no DOM dependencies, so it runs the same in the browser, in Vitest, and headless from the command line.

## Commands

| What | Command |
|---|---|
| Type check | `npm run typecheck` |
| Unit tests (about 460, a few minutes) | `npx vitest run` |
| **Headless war test (run this after any change to the simulation)** | `npm run sim_test` |
| Build the web app and the single-file game | `npm run build && python3 scripts/make-single-file.py` (writes `play/world-order.html`) |
| Browser smoke test (needs a build) | `npm run e2e` |
| Full balance audit: 16 countries × 20 years, invariant checks every week | `npm run audit` (about 15 min; `MODE=sandbox`, `HAWK=1`, `OUT=file`) |
| Browser sweep of every tab and screen on 3 screen sizes (needs a build) | `npm run audit:ui` |

Chromium for Playwright is preinstalled at `/opt/pw-browsers/chromium`; the browser scripts use `playwright-core`.
Scratch scripts are named `scripts/_*` and must be deleted before committing.

## The headless war test: `npm run sim_test`

`scripts/sim_test.ts` loads the world, makes a far-away spectator country the player, declares war between two AI
nations, and runs the real weekly tick for 300 days (43 weeks) with no rendering. It does this for six matchups by
default (Poland–Belarus, India–Pakistan, Brazil–Argentina, Iran–Iraq, Germany–France, Nigeria–Cameroon).

```
npm run sim_test                                   # all matchups, 300 days, seed 11
npm run sim_test -- --a Poland --b Belarus         # one matchup
npm run sim_test -- --days 300 --seed 23 --json report.json --weeks   # JSON, with a week-by-week series
```

Each matchup should take about 1 s (the budget is under 5 s per 300 days). The report covers territory (start/end, number
of changes, the longest spell with no change), frozen fronts (no progress for 8+ weeks, with attack, defence and supply),
supply (weeks with pockets, and spikes when supply collapses or a pocket forms), armies, casualties, war support,
GDP, and crashes or broken invariants (NaN, negative troops, provinces owned by dead countries, `c.provinces` out of
sync with `s.owner`).

Verdicts: `OK`, `CRASH`, `BROKEN INVARIANTS`, `FREEZE` (no territory changed hands at all), `STALL` (16+ quiet weeks),
`STALEMATE` (3+ frozen fronts), `SUPPLY`, `ECONOMY` (a big GDP fall in a week with no territory lost). **The exit code is
1 on any crash, broken invariant or freeze.** A war between near-equals (Germany–France) may legitimately show a
`STALL` of 20-30 weeks between captures; a `FREEZE` is never acceptable. Run at least two seeds after touching
`war.ts`, `supply.ts`, `ai.ts`, `economy.ts` or `military.ts`.

## Architecture

### State and determinism
- `GameState` (`src/sim/types.ts`) is one plain JSON object: countries, `owner[]`/`core[]` per province, wars,
  treaties, inbox, log, `stats` (a numeric key-value map for counters and flags). Saves are `JSON.stringify` of it
  (`save.ts`), with numbers rounded to 9 digits.
- The simulation is **deterministic**: all randomness goes through `nextRand(s)` (`rng.ts`), seeded from
  `s.settings.seed`; stable per-entity draws use `hash01(...parts)` (include `s.settings.seed` in the parts if games
  should differ). Never use `Math.random` or `Date` in `src/sim/`.
- Never assign `undefined` to a state field (it changes JSON key order); use optional fields and leave them out.
- Module-level caches exist (supply networks keyed by tick and ownership version, exclave hubs per `Geo`, relation
  indexes). Anything that changes ownership must go through `transferProvince` (`war.ts`), which calls `bumpSupply()`.

### The weekly tick (`src/sim/tick.ts`)
`tick(s, geo)` runs the generator `tickSlices`; the browser runs the same slices a few milliseconds per frame. The
order (each `mark()` label): `stepEconomiesGen` → `stepWars` (then operations, campaigns, peace deals) → `stepArmies`
→ `stepPartisans`/occupation → `stepAIGen` (AI budgets, diplomacy every 4-8 weeks, war declarations every 12, peace and
reinforcements every 4) → `stepAgency` (planned moves, strained ties, arms races, stand-offs) → `stepArcs` (cabinet, domestic politics, bills, legacy) → `stepCharacter` → `stepTrade` →
`stepCoalitions` → `stepSpread` → `stepMinds` → membership, alignment, courses, stories, world events → `stepPolitics` (world) →
rivals, doctrines, `stepIndustry`, influence → trophies → `stepUnrest` → `weekEnd`.

### Provinces and territory
- `s.owner[p]` and `c.provinces` must always agree; only `transferProvince` (`war.ts`) changes them (and `deserialize`
  repairs a save where they disagree). It moves the region's share of population, labour, capital and GDP, measured in
  people (`peopleW`), and leaves productivity (`tfp`) alone. It moves buildings (damaged unless the hand-over is
  peaceful) and invalidates supply caches.
- A fallen capital: the government moves to the biggest city of the largest *connected* part of what is left, and the
  historic seat is remembered in `s.stats['seat:<id>']`. Use `capitalLost(s, c)` (`relations.ts`) to ask whether a
  country has lost its capital; `c.provinces.includes(c.capital)` is always true. Retaking the seat moves the
  government back.
- When home regions change (`s.core`), bump `s.stats.coreVer` so the exclave-depot cache in `supply.ts` is rebuilt.
- `s.core[p]` is the nation a region belongs to; integration and resistance of conquered land are in `occupation.ts`.
- Map geometry is `Geo` (`geo.ts`, loaded once by `load.ts`): `adj` (attack adjacency), `dist`, terrain, weights.
  Supply uses `neighbours()` in `supply.ts`, which adds a few borders missing from `adj`.

### Economy (`economy.ts`, `industry.ts`, `military.ts`, `develop.ts`, `trade.ts`)
Weekly, per country: trade index and energy/food balances, population and labour, potential output (TFP × K^0.35 ×
L^0.65 × factors for infrastructure, energy, trade, stability, tax, war damage and mobilisation, research and industry),
real GDP moving toward it, inflation and the price level, capital, the budget, debt. The military draws its budget
share; equipment is bought with what is left after pay and upkeep. Development projects that change numbers the economy
recomputes each week (trade, energy demand, labour force) store lasting multipliers in `c.dev.k`, applied in
`economy.ts`; follow that pattern, or the effect lasts one week.

### Supply (`supply.ts`)
`supplyNet(s, geo, c)` is a Dijkstra from hubs (capital, big home cities, exclave hubs, depots, ports unless
blockaded) over the country's, its allies' and co-belligerents' land (never through the land of anyone it is fighting).
Its cache key covers the week, ownership, who fights on which side and treaties; building a depot or port calls
`bumpSupply()`. "Encircled" has one meaning everywhere: `isPocket(s, geo, p)` (cut off *and* touching the enemy). Attacks and supply use the same
neighbour lists (`neighbours(geo)`). `capacity` comes from `mil.supply` and
blockade; `landSupply` turns path cost into an attack's supply (0.15 if cut off). Pockets are own regions with no path.
Blockades are built during `stepWars` and swapped in at its end, so supply stays consistent within a week.

### Combat (`war.ts` `stepWars`)
For each war:
1. **Targets.** Each side picks targets from `attackCandidates`: land regions next to friendly land, plus landings
   only if their supply is at least 0.45 and the enemy navy is not stronger. The AI scores candidates by importance ×
   supply ÷ terrain, and penalises fronts stuck for 6+ weeks (`front.stall`), very low supply and sectors the
   defender has reinforced (`w.gar`).
2. **Defence.** Defenders keep 35% of the field army spread along the whole frontier. The other 65% moves toward the
   attacks, part of the way each week (`w.gar`), so new or shifted attacks meet a thin line at first.
3. **Battles.** Each battle compares attack power with defence power. Defence includes fortification, terrain,
   infrastructure, morale and generals. A ratio of about 0.7 breaks even. Progress per week is capped and scaled by
   province size, the nuclear brake and red lines. Casualties are Lanchester-like.
4. **Captures.** When progress reaches 1 the region changes hands, and the neighbouring regions start at a head start
   (breakthrough exploitation).
5. **Decay.** A front its attacker abandons loses 0.06 progress a week.

Offensives (`offensives.ts`, `w.offs`): `drive` decides where a country attacks. It gathers for 4-8 weeks, strikes (`offMult`,
`offTempo`), and is then weak for seven weeks (`spentMult`). `drive` returns `null` when the army is so strong it needs no
preparation: then the target choice above applies. The player's generals use it only while `generalsDecide(s)` (no plan, no
operation, no orders for an army). `sectorOdds` takes the attacker as its last argument and must match the battle formula. The
blow and the tempo follow the player's plan (`rushOf`, `noticeChance` in `warplan.ts`). Land just taken is easier to take back
(`freshMult`, `w.fell`). `w.moved` and `w.fought` are the last weeks land changed hands and armies fought; `managePeace`
ends wars that do neither. `threatsTo(s)` lists the attacks the player's scouts have seen; `PlanLayer.threats` draws them.
The nuclear brake protects only the defender's own land (`s.core`).

Allies fight as one side (`alliedwar.ts`). They send troops to hold each other's ground (`w.help`, `sender:host` → soldiers;
they arrive over weeks and take their share of the losses; the player sets how many with `setHelpLevel`). Allies attacking
the same region share one advance, and `Spread` keeps them from all choosing the same target; for display use
`battles(s, w)` (one entry per region), not `w.fronts` (one per attacker). A captured region goes to its `rightfulOwner`
when that is a friend. A country overrun while its friends fight on has a government in exile (`s.stats['exile:<id>']` =
war id × 2 + side) and returns through `restoreFromExile` (`epochs.ts`). A leader whose friends carry the war (`carried`)
does not sign its land away. Allied armies overseas are supplied through their friends' ports (`supply.ts`). AI defenders
stop after a strip of a nuclear attacker's border (`holdsBack`, `s.stats['stop:<war>']`), and talks follow; they take at
most a fifth of a country that only helped the attacker. An occupied country whose friends are strong keeps fighting
(`carried` in `evaluatePeace` and `forcePeaceAll`).

The log (`log.ts`) is the full record; the player reads `s.news`, the stories `stepNews` (`newsroom.ts`) makes of it at the
end of each week. Lines about one thing share a key (`story` on the log entry, or found by `threadOf`). `WEIGHTS` says how
much a kind of line weighs, `closeness` how near a country is to the player. For a new kind of event, pass `story` (and
`news`, a plain sentence, if the line is written for a banner) to `logEvent`, and add its weight. Show text through
`plainNews`.

A war spreads through `spread.ts` (`stepSpread`, right after `stepCoalitions`). `s.brink` lists the outsiders being drawn in:
`pullOf` gives the reason and the heat, `go` is the announced week of entry, and nobody enters that way without having been
announced. Every entry goes through `enterWar` or `openRoads` (a host whose army stays at home, `host:<war>:<id>`). The other
way in is a protector's intervention (`redlines.ts`; `mayFight` says who sends soldiers and not only weapons). `opp:<war>:<id>`
marks whoever came for land: only they may ask for some in a separate peace. `mergeWars` joins two wars; anything new kept per
war must be carried over there. `whoComes` is the forecast in the Declare-war box and must not change the state. Player:
`actSway`, and the decisions in `events16.ts`.

The words of a war live in `warwords.ts`. News that several countries make in the same week goes through `logJoint`
(`log.ts`), so it is one line, not twenty; use `inText`/`namesOf` for country names inside sentences. Captures carry
`tag: 'capture' | 'freed'` on the log entry: test that (`isCapture`), never the wording.

War support, exhaustion and peace: `warsupport.ts`, `ai.ts` `managePeace`; AI wartime recruitment: `ai.ts` `warRecruit`.
A country in several wars splits its army between them (`wr`), and war exhaustion is charged once a week, however
many wars it is in.

Peace (`makePeace`): a peace between the two side leaders ends the war for everyone. A separate peace takes out only
the signers who do not lead their side. A war that ends because a nation is destroyed is recorded in `warHistory`
too.

Red lines (`redlines.ts`) slow an advance into the defender's homeland (`advanceBrake`). A warning nobody acts on fades
within a year. While a protector is fighting and the danger lasts, the brake is renewed. An intervener may make its
own peace two years after intervening.

The AI finishes offensives already under way (the pull grows with progress) before opening new ones. It looks for thin
sectors only when opening new fronts. It drops attacks stuck for 8+ weeks at a losing ratio (below about 0.7) or with
supply under 0.2. It opens a second sector only when it clearly outnumbers the enemy's field army.

The player gets extra layers on top: army groups (`armies.ts`), named operations (`operations.ts`), campaigns
(`campaigns.ts`), war councils (`warmode.ts`). The same `stepWars` resolves everyone's battles.

The war plan the player draws is `s.warplan` (`warplan.ts`; not `plan.ts`, which is the yearly plan). `readStroke` turns a
stroke into an attack (a road of connected enemy regions) or a line to hold. In `stepWars`, `planStrikes` replaces the
army groups' and generals' targets: `null` means the generals decide, `[]` means nobody attacks (gathering, or a line
only). Its other effects are `planAttackMult` and `planTempo` (a prepared blow), `lineWeight` and `lineDefence` (a dug-in
line). `reportPlan` and `sectorOdds` give the odds on the screen: change them together with the battle formula. The
drawing is in `map/planlayer.ts`, the gestures in `MapView.tsx`, the bar in `ui/WarPlan.tsx`.

Chip and mineral output belongs to the land (`producersNow` in `trade.ts`). A defence industry (`armsCostMult`) makes
equipment and its upkeep cheaper, not pay. AI governments' share of industry growth is paid for and brings the same
payoffs as the player's expansions (`industry.ts` `drift`/`payoff`). Lasting military-technology gains go
through `raiseMilTech` (`military.ts`), or they fade. A partial or general mobilisation costs output through the
workers it calls up; only total war also converts industry. Player mobilisation calls up against the army at its start,
within the manpower available.

### Countries that act, and orders in plain words
`agency.ts` keeps the strain between countries (`s.stats['str:<c>><x>']`); `standoff.ts` runs quarrels in steps; most AI
wars start there (`considerWar` in `ai.ts`). `will.ts` turns an `Act` into a real move through the same `act*` functions as
the buttons; foreign acts are checked for plausibility, and `applyFx` bounds free-form effects.
`src/ai/` is the only place that talks to a live AI, and it is outside the simulation: it returns `Act`s, never touches
state, is called only from a player's click, and is absent on most pages, so every feature needs its built-in fallback.
What the AI returns is untrusted text. A game that used it is still deterministic from the resulting state on.
A front fought over for more than five weeks with 20%+ progress wears its defence down (`front.worn`, `war.ts`).

### Decision cards (`cards.ts`, `events*.ts`, `silence.ts`)
A card is an `EventDef` (`eventkit.ts`). Its words: who, where and what is at stake, in two to four short sentences, spoken to
"you"; no emoji in the text; the result tells what was seen. Names come from `folk`, `town`, `borderTown`, `land` (the
same each time the card is read). Titles and answers may contain `{a}` (a country in the card's data) or use `titled`, so show
them with `titleOf` and `answersOf`, never `def.title`. A hint lists every effect, separated by ` · ` ("Costs 0.6% of GDP ·
stability +6 · unions +6"); a gamble is "They sign (11 in 20): stability +2 · If not: stability −3". `chipsOf` cuts it up for the
desktop, `adviceOf` reads it, and the test "round 59" presses the buttons and compares. "Costs X%" is twice what is charged
(`DECISION_COST`) and halved on the screen; the situations write the true price. Every ordinary card needs a
`lapse`, or an entry in `silence.ts`. If two tables tell the same story, add them to `TOPICS`.

Situations (`sits1.ts`, `sits2.ts`, `sits3.ts`; out of power `events14.ts`) are written with `sitkit.ts`: `sit(id, icon, title,
{ pick, first, second })`. `first` and `second` are two different stories on one theme; the director opens the other one when the
theme returns (`opens`, `s.dir.times`). `o(label, fx, result, more)`: write the effects once in `fx` and the hint follows; a
gamble is `more.bet`; `more.next` counts cards within its own telling; `later` ("you closed the border") is how the next telling
remembers the answer (`s.dir.did`). `left` is what happens if nobody answers. Do not reorder answers or cards: saves and memories
hold their numbers. Vary the numbers in the words (the first draft had sixty-four "eleven"s), and scale no small sum by GDP.

### Choices that come back (`marks.ts`, `comebacks.ts`)
An answer with `back: '<kind>'` (in `o(...)`, or on one end of a gamble) leaves a mark: `s.past.marks`, with the card's data, the
week and what was done. `KINDS` says who remembers, which `salt` gives their name (the same `p(salt)` as in the first story),
and which situation's `later` words tell what you did. `forget: '<kind>'` takes it back. `stepComebacks` (weekly, before the
director) looks for a mark whose moment has come: `momentOf` says whether you are at war, losing, shaky or calm; `when` and
`fits` in `COMEBACKS` say what each story needs. A mark is told once. A new kind needs an entry in `KINDS`, an answer that
leaves it (which must have a `later`) and a story: the tests "round 61" check all three. What a story does beyond the
numbers goes in `fn`, and must be named in `note` (or `say`, on one end of a gamble). `helpedCountry` is the mark for aid and for
fighting in somebody's war. `whoRemembers` is the list on the home screen.

### Stand-offs and what a threat is worth (`standoff.ts`, `reckon.ts`, `events15.ts`)
A stand-off is a quarrel in three steps with one thing asked for (`k.ask`, made by `askFor`; `PRICE` is what giving all or half of it does).
Two sums decide, never `nextRand`: `marchSums` (would `a` attack: `NEED` 50 = war, `HALF` 35 = half, below = it goes home) and `yieldSums`
(would `b` give in; at `HALFWAY` 30 it agrees to half). `decide` reads them on the day, `wayOut` says what a number means, `threatWorth` keeps
countries from threatening for nothing. The player sees the same lists (`ui/Quarrel.tsx`), so a new reason needs a plain sentence. What somebody did
about it is in `k.did` (`Weighed`) or `k.vow` (a guarantee that ends with the stand-off). An answer on a card shows `marchAfter`; if it also
changes an army, pass `ready`/`equip`, or the number is wrong (tested in "round 67" to within one point). AI wars on others start only here
(`considerWar` → `startStandoff`), and `goToWar` gives the war its `aim` (`w.aim`, against the player `s.plots.aim`): `aimOf` regions, then
`hasItsAim` (`holdsBack`) stops the army and `stepAims` signs. 0 means all of it (`wantsAll`). An attacker with an aim makes no other
demand (`managePeace`). At most one demand on the player in 65 weeks (`leftAlone`).

### Plans against you (`plots.ts`, `plotcards.ts`)
`s.plots.cur` is the one plan being made against the player: `kind: 'war'` (an attack, perhaps `with` others) or `'shadow'`
(sabotage by a country that could not win). `suspects` lists who would and why, `startPlot` picks one, `stepPlots` runs weekly
right after `stepAgency`. `know` is what the player has found out (0 nothing, 1 a sign, 2 who, 3 where and when). `sums` is their
whole calculation and the ONLY thing that decides: at `NEED` or more on the day they attack, below it they wait once or go home.
The card shows the same list (`ui/PlotSum.tsx`), so a new reason needs a plain sentence, and `HOME` a line for when it is why they
gave up. What the player did is in `deeds`, with its weight in `DEED`; the hints are made from it. `strike` starts the war,
`aim` is what the attacker came for: when it has it, `contentWith` (called by `holdsBack`) stops its army and it offers peace once.
`considerWar` (`ai.ts`) goes through `startPlot` when the target is the player, and nobody starts a war with a player who has just
had one (`resting`). An `EventDef` may have `advice` (the minister looks at more than the hints), and an answer `says`/`tells`
(label and hint worked out for this game): always show them through `answersOf`.

### A pact against a strong player (`league.ts`, `leaguecards.ts`)
For players whom no neighbour could beat alone (`suspects` in `plots.ts` finds no war): `s.leagues.cur` is the one pact of three to
seven countries. `willOf` is why a country is in it (`JOIN`, `LEAVE`; a new reason needs a sentence and usually a way out in `wooOf`),
`leagueSums` is their whole calculation and the only thing that decides on the day they meet (`meet`): at `NEED` they attack `aim` (the
player, or a friend of the player they can reach), below it they close their markets and meet again a year later (`LAST` times).
`fighters` are those whose army can get there: once one member borders the target, great powers may march through it. `doubts` are the
player's friends they have worked on: `doubtOf` changes the chance that such a friend keeps its word (`joinsDefense`, `war.ts`). A
friend in a big alliance is a target only when one of the two strongest friends stays at home. `actWoo` (one country) and `actHold`
(one friend) keep the diplomats `busy`; `wooOf().then` must be what really happens (tested in "round 64"). The effects of the answers
are in `LEAGUE_DEED`; except `gave` and `refused` they count only until the next meeting. While a pact exists nobody else plots
(`startPlot`). Touch a member and the others fight (`declareWar`, `whoComes`). The screen is `ui/LeagueSum.tsx`, inside the card
`league_desk` (`openLeague`), and `PlanLayer.pact` on the map.

### Laws that clash (`charter.ts`, `clashes.ts`, `clashcards.ts`)
Every law belongs to one of six `WAYS`, two answers to each of three questions (`QUESTIONS`). A lead of `LEAD` laws over the other answer
makes the country that way (`waysOf`): `eff`, `mood`, `price` (what other laws cost) and `pc` are its effects, and `gives`/`takes` the words
for them (tested in "round 65"). `CLASHES` are pairs that get in each other's way: `lawWorks` is how much of its good a law then does.
**Ask `lawK(c, id)`** (0 = not in force, 1 = all of its good) and not `hasLaw` when a law helps with something outside `politicsEff`.
A new law needs a way, at least one clash, an entry in `SPOKEN_LAW`, and code behind every promise in `pros`. A clash is settled with
`settle` (one gives way through `weakenLaw`, which also corrects the budget), or by a repeal; `P.settled` and `P.told` hold the pairs as
`a/b`. `clashes.ts` holds only data and constants, because the cards read it while the modules are still loading. `defenders` are the friends of a
law in force who vote against one that would clash with it. The panel is `ui/Charter.tsx` (desktop); the phone has the list of
clashes and the warnings in the law itself.

### Your people (`people.ts`, `lives.ts`, `peoplecards.ts`)
`s.people` holds five citizens of the player's country (`ensurePeople`, a new five when the player changes country; `cast` says
who). `stepPeople` (weekly, after `stepPlots`) lets one thing happen to one of them every 4-7 weeks. The words are `BEATS` in
`lives.ts`: `when` looks at `L` (`lookAt`: the country as this person meets it), `why` is the cause shown on the screen, `sets` and
`ends` are flags of the person (`closed`, `out`, `away`, `army`, `kidarmy`, `occupied`), which `jobOf` turns into the job. A private
beat (no `why`) is told once in a country, as many times as it has tellings; one with a cause comes back after a while. Mood drifts
to `usual`. A new law or lever deserves a beat: one or two sentences about something one could see, no opinion, at most 46 words.
`WISHES` are what they tell you on a visit (`actVisit`, card `people_visit`) and what you can promise: `now`, `goal` and `ok` are
checked weekly by `stepPromise` and must hold for six weeks. `PERSON_CARDS` are told once in a life and move `s.dir.next` back, so
they replace a card. Their hints are tested against the effects ("round 63"). The screen is `ui/People.tsx`, desktop only; the
phone gets only the cards.

### Laws in other countries (`homelaws.ts`, `homewords.ts`, `homecards.ts`)
The player's laws are in `c.politics.laws`, everybody else's in `c.law` (`HomeLaws`: `l` now, `z` at the start, `h` the last six changes, `v` the vote
announced). **Ask `lawIds(c)`** (`charter.ts`), which works for both. Everything counts from the start: a country's 2021 laws are already in its
numbers, so only the difference between `l` and `z` has an effect (`homeEff` through `mods`, `openness` on treaties, `warLean` on wars,
`waysRelation` on relations; `c.ways` holds both as bits). `stepHomeLaws` runs weekly after `stepCharter`: `wishes` gives every wanted change a
sentence for why, `count` holds the vote, `become` and `firstDeed` are what follows when an answer leads by `LEAD`. Votes are news only for
the countries in `circleOf`. What the player feels of a law (`ABROAD`) happens only if the player was told of the vote (`v.told`), because the
card promises it. A new law needs `ABROAD` and `NAMED` in `homewords.ts`, at the end of the table: cards hold its number in `ORDER`. `homewords.ts` is
data only, because the cards read it while the modules are still loading. Player: `meddle`, `speakOut` (card `their_vote`), `actAsk`. Screens:
`ui/TheirLaws.tsx`.

### Rivalries (`feuds.ts`)
`s.feuds` holds one rivalry per pair: `a` wants something, `b` holds it, with a cause, `heat` (0..1) and a history.
`initFeuds` makes the old ones (`src/data/oldfeuds.ts` for what they are about; `asleep` decides per game which are cold),
`seeds` finds new ones on the map (`src/data/rivers.ts`), `wounds` those that follow from lost land and grudges. `levelOf`
is where the heat drifts to. Ask `claimNow(s, a, b)` whether a country presses a claim *now*; `claimStrength` (`war.ts`)
is only the fixed table of old claims. Stand-offs (`standoff.ts`) are picked by `tension`, which counts the heat, and
report back through `afterStandoff`. `s.feuds` is replaced, never changed in place, when a rivalry begins or ends
(`feudBetween` keeps an index). The player: decision `feud_born` (`events17.ts`), `actFeud`, `ui/Feuds.tsx`,
`PlanLayer.rivalries`. A new cause needs `demandOf`, `feudWhy` and `SPARKS`.

### Domestic politics and legacy
Factions, laws and political capital are in `domestic.ts`; bills are fought seat by seat in `bill.ts`; coalitions are in
`coalition.ts`; the Legacy career is in `legacy.ts`, `persona.ts` and `campaign.ts`.

Political capital is capped at `PC_CAP` (100). Add it with `addPC`: what does not fit becomes public goodwill (an
approval boost of up to +4), never silently lost.

### UI
`src/state/store.ts` owns the game loop, speed, drawers and the log-driven reactions (pauses, cinematic moments). The
interface is React in `src/ui/`, and the map canvas renderer is in `src/map/`.

The desktop's map is `src/map/night.ts` (`renderer.night`, set from `isDesk()` in `MapView`): the world at night, and `litCountry` (you, or the
country chosen on the start screen) in daylight. `nightSheet` and the city lights (`Lights`) are painted into the terrain cache, never per frame;
`paintNight` replaces the body of `paintMap`, and `drawNightLabels` the names. The phone's atlas is everything else in `paintMap` and `drawLabels`:
do not change it. In the political mode countries have no colour at night, so use `flashColor`, not `colorFor`, for effects. Anything that reaches
past the border must stay within `GLOW_REACH`, or `repaintDirty` leaves an edge. New desktop styles go into `night.css`.
The frame around it (round 70, `night.css`): on the desktop `.map-wrap` reaches up out of its grid cell (`--top`) and runs to the
window's edges and the panel (`--side`), darkening towards it; the name, numbers, clock and order line lie on it. It does not go on under the panel:
that costs a third more pixels for nothing. In the game `renderer.framed` is set, and `drawNightLabels` (`clear`) fades names near the numbers and the orders. The country's name and the date are `Who` in `TopBar.tsx`; the desktop's
clock has only buttons. No capitals, spaced-out letters, ornaments or boxes round text on the desktop; `--brass` is now the daylight colour.

Paper is only for what the player signs (round 71, desktop: `ui/Paper.tsx`, `paper.css`, typeface Literata; the phone's cards are `InboxTray` and
`Offers` in `Overlays.tsx`). `letterhead` (`ui/letterhead.ts`) says which office a card comes from, who signed it and whom it is about: a speaker who is no
official is only the subject, and nobody signs a paper about themselves. `Papers` lies on the panel (`.papers`); when the player looks at another tab or
country it becomes a slip (`.aside`) and `store.inboxOpen` stays, so the clock stays held. The answer is applied at once: what flies off (`takeAway`) is a
copy. `peaceArticles` must name what `makePeace` does (tested in "round 71"). In the home list a `DeskItem` with `from` is drawn as a slip of paper.

War on the desktop (round 72): `ui/WarMoment.tsx` is the sentence over the map (`WarWords`, also for a peace) and the general staff's order
(`WarOrder`, with `orderNow`), which replace `Splash` and `WarCouncil`; the phone keeps those. `sim/sketch.ts` (`sketchOf`) picks the attacks the general draws, from
`attackCandidates`, and must change no state (tested in "round 72"). The pencil, the embers, the army marks and the burning land are in `map/nightwar.ts`;
`PlanLayer.pencil` switches the plan to pencil. While `renderer.sketch` is set the armies are hidden. Every mark asks `spotFor` for a place that covers no name.
At night nothing changes colour when a war starts, so `sideKey` tells `sync` to repaint. Styles: `war.css`, loaded last.

The first screen, the new year and the small print on the desktop (round 73): `start.css` and `tabs.css`, loaded after `war.css`. `StartScreen.tsx` has desktop-only blocks (`desk`). On 1 January the desktop
shows `YearWords` and `YearPaper` (`ui/YearDesk.tsx`), the phone `YearPlanModal`; both ask `yearOpen` and sign with `beginYear` (`YearPlan.tsx`). In a tab: rows with a line
between them, no boxes, no text under 13 px, gold buttons only in `.needs`. A new kind of card in a tab goes into the list of rows at the top of `tabs.css`. How a war is going is said by `ui/standing.ts`
(`yourStanding`, `warVerdict`, `standingWord`; words only, also on the phone), never by `warScore` alone.

The great moments on the desktop (round 74, `career.css`, loaded last): `ui/Career.tsx` has election night (`VoteNight`), the end of a career, the heirs and the oath; `ui/NegoPaper.tsx` the
talks. The phone keeps `ElectionNight`, `Dynasty.tsx`, `AgendaDraft` and `Negotiation.tsx`. `ui/scene.ts` says which of them is open (`sceneAt`); the map asks it to bring that country beside the words.
`renderer.wordsTo` is how far words reach from the left: no names, armies or callouts are drawn there, so set it for every new page of text over the map (`MapView`). The count is drawn by
`map/votemap.ts` from `tally`; `voteRegions` splits the result over the regions (they must add up to it: tested in "round 74").
The summit, a bill and the end of a scenario on the desktop (round 75): `ui/SummitDesk.tsx`, `ui/BillDesk.tsx` and the `isDesk()` part of `Scenario.tsx`; the phone keeps `Summit.tsx`, `BillRoom` and the old
result. Faces: on the desktop `Portrait` shows a painting (`ui/art/paintings.ts`, files `faces/<group>-<m|f|n|w>-<age>-<number>.webp`, n and w in uniform), on the phone the drawn face. `paint` picks one from the name, the country (`COUNTRY`,
`REGION`) and the age; `ui/cast.ts` lists who chooses first, so that nobody around the player shares a face. A chosen painting is `look.paint`. Never renumber the files: saves hold the number.
`faces/old/<number>.webp` is the same person when old (every painting has one: tested); `Face` lays it over the first with the opacity `greyOf`. The page never loads these files: `python3 scripts/make-face-sheets.py`
puts them on sheets of 25 (`public/faces`, with `faces.css` and the order in `faces/index.json`); run it after any change to them. In the single file the sheets stand last, so that the game starts before they arrive; the hosted
page has them as files (it must not have hundreds of pictures inside, and no AVIF, or nobody outside may open it). `like` in `index.json` is who looks like whom: `choose` keeps them apart. Who has which face is `s.faces` (written only by
`paintings.ts` on the desktop, never read by the simulation): `sitDown` gives the player's people and then all leaders a face nobody else in power has, once a week; `remember` gives a game without that list the faces of round 75. A new screen needs only `Portrait`; new paintings get new numbers.
The map goes into the build in a short form (`vite.config.ts`, `sim/worldpack.ts`: steps instead of points, borders as runs of an outline); `load.ts` unpacks it. `world.json` itself stays as it is.
Icons: write an emoji in the code as always. The desktop draws it from `fonts/icons.woff2` (`WOIcons`, second in every font stack), as a line drawing in the colour of the text; the phone shows
the emoji. An emoji that is not in `fonts/icons.txt` fails the test: run `scripts/make-icon-font.py`. On a canvas, name the font: `13px WOIcons, sans-serif`.
A page or paper that should fit without scrolling uses `useFit(steps)` (`ui/fit.ts`): it sets `data-tight` 1, 2, … until everything fits, and `data-over` (the fade at the lower edge) only if it does not. What a treaty costs is `costOf` (`ui/asks.ts`): a new term needs its words there.

Desktop (from 901 px, `isDesk()` in `ui/desk.ts`) and phone differ on purpose; the phone layout must not change. On the
desktop your own Overview is the home screen (`tabs/Home.tsx`): `needsOf` (`ui/needs.ts`) ranks everything that needs the
player and shows `NEEDS_SHOWN` (3); a new kind of thing to do goes into `deskItems` (`tabs/Desk.tsx`) and gets its rank in
`needsOf`, never a pop-up of its own. Decisions and offers open only when the player reads them (`store.inboxOpen`,
`store.offerOpen`). `Section quiet="key"` starts folded on the desktop only: use it for whatever is not a tab's main job,
with the key number in `hint`. The styles are in `home.css`. Research and the attacks have desktop components of their own (`ResearchDesk.tsx`, `Attacks.tsx`). A page on
which nothing moves must ask for no frames: `MapView` and the store loop rest on a timer, and no animation may run for ever (e2e checks it).
Out of power, only what is inside `.opp-wrap` can be clicked.

### Learning the game (`ui/learn/`, `sim/drill.ts`; round 79, desktop; the phone keeps `Walkthrough` and `HelpModal`)
`pages.ts` is the guide (`PAGES`: `short`, `how`, `more`, `watch`, and `now`, sentences about this very game; `show` is the place on the screen), `lessons.ts` the seven lessons
(a step has a `place`, `say`, and `todo` with `done`; `can` leaves it out where it does not apply), `what.ts` what "What is this?" says about sections (by title), numbers and buttons
(by selector). `find.ts` opens a `Place` and finds it. **A new section in a tab needs a line in `SECTIONS`, and a new rule or changed number its page**: the test "round 79" reads every
`<Section title>` in the sources and every `now` line in every country. Numbers in the texts were checked against the code; take constants from it where you can.
The practice war is an ordinary game with `settings.drill` (never saved by itself): `startDrill` makes it easy and calls the war council, `quietDrill` (end of `tick`) keeps everybody else out.
`store.startDrill` saves the player's own game as "Before the practice war", `endDrill` brings it back. The lesson card waits while something covers the map (`COVERS` in `LessonView.tsx`).

### What comes last in the page (`late.ts`)
In the built pages (`window.WO_LATE`) the picture of the land and the typefaces of papers and rare letters stand after the game (`#wo-land`, `#wo-late`, put there by `make-single-file.py`), so the
first screen does not wait for them. Whatever draws with them must draw again when `late(id)` answers. Ask `isLate()`, not the address of the picture: the build works that out in advance.
The play file's faces are AVIF; `art/canpaint.ts` tries one, and a browser that cannot read it gets the drawn faces.

## Rules for changes
- Keep the sim deterministic and free of DOM access. Test new mechanics in `tests/sim.test.ts` and check them with
  `npm run sim_test`.
- Before committing, run `npm run typecheck`, `npx vitest run` and `npm run sim_test`. If the UI changed, also build and
  run `npm run e2e`.
- Do not put model identifiers in repository files.
