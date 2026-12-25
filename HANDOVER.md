# Handover: continuing World Order in a new session

This file brings a fresh Claude Code session (any model) up to speed on this project and on how its owner likes to work.
Read it first, then `CLAUDE.md` (architecture, commands, rules), then the top of `README.md` (what changed, round by
round, newest first).

## 1. The project in one paragraph

**World Order** is a real-time grand-strategy game in the browser: every country on Earth, a weekly simulation of
economies, wars, diplomacy, domestic politics and a personal political career (Legacy mode). React + TypeScript + Vite.
The whole simulation is plain TypeScript in `src/sim/` (about 110 modules, deterministic, no DOM), the interface in
`src/ui/`, the canvas map in `src/map/`. It ships as a website, a single self-contained HTML file
(`play/world-order.html`) and an Electron desktop app (`desktop/`).

- **Repository:** `alshakhhassanilias-alt/ilias-the-great`
- **Working branch:** `claude/jolly-pascal-bfgefn` (all work so far is here and pushed; there is no pull request)
- **Latest commit at handover:** `0129895` ("Last loose ends: pocket losses per war, arms discount on weapons, AI
  industry rules, honest operation odds")
- **Play it (mirror, caches a few minutes):**
  https://raw.githack.com/alshakhhassanilias-alt/ilias-the-great/claude/jolly-pascal-bfgefn/play/world-order.html
- **The file on GitHub:**
  https://github.com/alshakhhassanilias-alt/ilias-the-great/blob/claude/jolly-pascal-bfgefn/play/world-order.html

## 2. Starting the new session

1. Open the repository and check out the branch: `git fetch origin claude/jolly-pascal-bfgefn && git checkout
   claude/jolly-pascal-bfgefn` (if the new session gives you a different branch name, work there and push there, but
   start from this branch's history).
2. `npm ci` (dependencies are not in the repository).
3. Sanity check: `npm run typecheck`, `npx vitest run` (439 tests, a few minutes; one heavy story test has a 4-minute
   limit) and `npm run sim_test` (exit code 0; six AI-vs-AI wars, about 1 s each).
4. Chromium for the browser scripts: `/opt/pw-browsers/chromium` with `playwright-core` (already a dependency). Do not
   run `playwright install`.

## 3. The owner's standing rules (follow these every time)

- **After every round of work: build, commit, push** to the working branch, and **give both links** above (the mirror
  link and the GitHub file link). Rebuild with `npm run build && python3 scripts/make-single-file.py`; the single file
  `play/world-order.html` is committed. Since round 78 its code, styles and map are packed (gzip; `scripts/unpack.js` unpacks and starts them, also in browsers that
  cannot unpack by themselves) and its faces are AVIF; `dist-page/` stays plain and WebP, so that it can be reviewed. To read or search the code, look in `dist/` or `dist-page/`.
- **The main version is the hosted page with the live AI** (the owner asked for this after round 51):
  https://claude.ai/artifact/XaSBmg4XxawyjYXcc1DktG (slug `f79d39b6-c139-43a4-b1ac-b84f1855c829`). After every round,
  publish `dist-page/` to it (written by `scripts/make-single-file.py`: `index.html`, `faces/*` and `music/*.mp3`; send the faces when they changed, the music only
  if it changed) and give this link first. It declares the capabilities `sample` (the AI, on the owner's plan)
  and `downloads` (exporting saves). **The AI works for the owner only:** the host's help pages say parts that use the AI
  do not work for people who open a shared link or were invited by email; they get the built-in brains. A public AI would
  need the players' own API keys, or a server with a key the owner pays for. Only the owner can share the page; if it has
  been shared, a republish must state who it is shared with, and the owner may have to move the shared version forward.
- **Do not change the mobile layout** ("dont touch th mobile version"): new components and features are fine on phones,
  but do not rearrange the existing phone layout.
- **Commit message trailers:** end commit messages with the attribution lines the session's system reminder gives (for
  this project they have been a `Co-Authored-By: Claude …` line and a `Claude-Session: …` link). **Never put a model
  name or model ID in a repository file** (code, comments, README, CLAUDE.md, commit body text other than that trailer).
- **No pull request unless asked.**
- **Fictional names only** for people in the game (leaders, generals, ministers), never real living politicians.
- **Scratch scripts** go in `scripts/_*` (or the session scratchpad) and are deleted before committing.
- **Privacy:** the owner's email address is private; never send it to any outside service.
- Before committing, run `npm run typecheck`, `npx vitest run`, `npm run sim_test` (two seeds after touching `war.ts`,
  `supply.ts`, `ai.ts`, `economy.ts` or `military.ts`), and `npm run e2e` when the UI changed. Run browser tests when
  nothing else heavy is running: CPU contention has caused false failures before.

## 4. How the owner works, and what they want

- They write short, casual messages (often with typos) and want the work done **autonomously, without asking
  permission between steps** ("Whatever is better, go work well now"). Make sensible calls yourself and report after.
- Their north star: **depth everywhere and the feeling of being a GREAT leader**. Every system should have real
  decisions, skill and payoff (dopamine), not just a button. They have repeatedly called shallow systems "boring" and
  asked for "100% better minimum".
- They ask for **honest checking**: "check everything clearly so nothing is broken and everything is balanced". Prove
  it with tests, the headless war test, the balance audit and the browser sweep, and say plainly what is not done.
- Reply style that has worked: what changed in plain words, the numbers that show it works, the two links, and an
  honest "worth knowing / not fixed" list at the end. No jargon dumps.
- They play on a **laptop in Chrome** and on a **phone**; performance on a laptop has been a complaint before (fixed
  in rounds 40-41, keep an eye on it).

## 5. Tools built for checking the game (all in `scripts/`, see `CLAUDE.md` for details)

| Tool | What it does |
|---|---|
| `npm run sim_test` | Headless AI-vs-AI wars, 300 days each, report of territory, stalled fronts, supply, armies, economy, crashes and broken invariants; exit code 1 on crash, broken data or a frozen war. `--a X --b Y`, `--seed N`, `--json file --weeks`. |
| `npm run audit` | A busy bot plays 20-year games for 16 countries (Legacy; `MODE=sandbox` for sandbox, `HAWK=1` for aggressive), checks every country every week, saves/loads, determinism; prints a balance table (growth, debt, stability, time in office, elections, bills, operations, summits, grades). About 15-25 minutes. `TRACE=1` / `TRACE2=1` for detail. |
| `npm run audit:ui` | After a build: plays three years on desktop, laptop and phone sizes, opens every tab, view switch, drawer and map mode; reports console errors, broken text, empty panels, sideways scrolling on the phone. |
| `npm run e2e` | Browser smoke test of the main loop (after a build). |

## 6. Where things stand (end of round 62)

- 400 unit tests pass; `sim_test` passes on several seeds (no crash, no broken invariant, no freeze); the 20-year
  audit reports 0 errors in Legacy and Sandbox; the browser test and UI sweep pass.
- **The owner judged the game up to round 50 harshly** ("boring", "no life", "surface level") and asked for a living
  world: a mix of Pax Historia and Hearts of Iron, simple to play but deep, with a real AI model paid for by their own
  AI subscription. It is for their own play. They dislike sugarcoating: give blunt numbers. The agreed plan:
  1 countries that act (**done, round 51**, with the AI layer and typed orders); 2 tension that builds and long memory
  (stand-offs and rivalries with a history are in); 3 wars that spread (**allies done, round 52**: `alliedwar.ts`,
  `warwords.ts`; **drawing the front done, round 53**: `warplan.ts`; **wars between equals move, round 55**:
  `offensives.ts`; **wars that spread, round 57**: `spread.ts`; **new wars and rivalries, round 58**: `feuds.ts`; **decision cards, round 59**: `cards.ts`, `silence.ts`; **situations, round 60**: `sitkit.ts`, `sits1.ts` to `sits3.ts`; **choices that come back, round 61**: `marks.ts`, `comebacks.ts`; **others attack you, round 62**: `plots.ts`, `plotcards.ts`); 4 simple to play (**one
  main screen, at most three things that need you: done on the desktop, round 56**: `Home.tsx`, `needs.ts`); 5 feels real (leader art, no emoji icons, real-sounding news, about 50
  items a year that matter: **the news is done, round 54**, `newsroom.ts`).
- **The live AI** works only on the hosted page (section 3). The mirror link and the file have no AI and use the
  built-in brains.
- The owner asked to go **one step at a time, every detail done well**, instead of big rounds (after round 51).
- The 20-year audit and the UI sweep were last run before round 51.
- Recent rounds, newest first (details in `README.md`):
  - **65** Laws that clash: three questions with two answers each, what the country becomes, 36 clashes that arrive as cases, votes against a clashing law; three laws whose promises were empty now keep them.
  - **77** The mixed faces made into people of their own, older pictures for the very old, old saves change only the faces that several leaders shared, faces on 38 sheets (first screen 8.2 → 3.8 s), the talks never scroll.
  - **78** Hair and clothes of their own for the 252 mixed faces (same faces), the play file packed: 15.6 → 8.0 MB.
  - **79** Learning the game: seven lessons by doing with a practice war, a guide of 25 pages with the player's own numbers, "What is this?" (desktop, `src/ui/learn/`; the phone keeps its tour and help). Uniforms, scarves and 43 haircuts of their own; what the first screen does not need comes last in the page (`src/late.ts`).
  - **76** 451 faces that grow old, nobody in power shares one, 47 women in uniform; the summit's list and the treaty after a counter-offer fit.
  - **75** Painted portraits for everybody (199, desktop), and the summit, the vote in parliament and the end of a scenario in the new look.
  - **74** The great moments in the new look (election night on the map, the end of a career, the oath, the talks as a draft treaty), line icons instead of emoji, chart numbers beside the line.
  - **73** The new look, step 5 of 5: the first screen, the first of January as a paper to sign, the tabs without boxes; crowded fronts, the war order in a small window, and "who is winning" put right.
  - **72** The new look, step 4 of 5: the war. One sentence over the map, the general's pencil, orders to sign; red land, a glowing front, army marks that leave names free.
  - **71** The new look, step 3 of 5: the papers. Decisions are letters from a ministry that you sign, offers are treaties with two signatures.
  - **70** The new look, step 2 of 5: the frame. The map runs to every edge; name, numbers, tabs, clock and order line are plain text on it.
  - **69** A new look for the desktop, step 1 of 5: the map at night, your country in daylight.
  - **68** The clean-up: cards scroll, the page rests when nothing moves, unread stories first, short Research and wartime Military screens (desktop).
  - **67** Fairer ultimatums: one visible sum decides whether a threat ends in war (`reckon.ts`), demands are concrete, answers say what they change, wars stop when the attacker has what it asked for.
  - **66** Laws in other countries: every country has laws, votes on them for a reason, and becomes something; that changes its numbers, relations, treaties and wars. You can meddle, speak up, or ask a friend for a law.
  - **64** A pact against strong players: three to seven countries with a reason each, their sum, your friends worked on, closed markets or war; you take it apart one by one.
  - **63** Your people: five citizens with a face, a town and a life that follows from what you do; visits, promises with a number and a date.
  - **62** Others attack you: secret plans with signs and a test, their sum shown on your desk, attackers with a limited aim, sabotage by those who cannot win.
  - **61** Choices that come back: about fifty answers leave a mark on somebody, who returns when it matters and really does something.
  - **58** Rivalries with a cause and a history: born from the map and from what happened, they heat up, cool down, become
    claims and wars, or end in friendship; the player gets their own and can meddle in those of others.
  - **57** Wars that spread: second fronts, fearful neighbours, great powers on both sides, passage, merged wars; every entry
    is announced and the player can stop it or speed it up.
  - **56** Simpler screens on the desktop: a home screen, one list of what needs you, a clear map, folded tabs.
  - **55** Wars between equals: armies gather, strike, tire and are struck back; warnings on the map.
  - **54** The newsroom: one story per event, only what matters to the player, why it matters, plain words.
  - **53** The player draws the war plan on the map: attacks, the main attack, a line to hold, how hard, when.
  - **52** Allies fight as one side (troops for each other, freed land goes home, exile, overseas supply, defenders stop
    at a nuclear power's border), and the words of a war.
  - **51** Countries act on their own, stand-offs, typed orders, calls, jump ahead, the live AI layer, worn fronts.
  - **50** Last loose ends: pocket losses booked to the right war; defence industry cheapens weapons; AI industry
    growth paid for and paying off; operations' staff estimate recalibrated.
  - **49** Polish of everything the four code audits found: separate peace, fallen capitals (`capitalLost`, historic
    seat), captures no longer distort productivity, red lines fade, multi-war armies, mobilisation bounds, smarter AI
    offensives, supply/territory consistency, chips follow the land, economy accounting.
  - **48** The war engine stress-tested: `sim_test`, defenders no longer teleport (frontage + lagged reserves), AI
    drops failing offensives, pace and breakthroughs, CLAUDE.md, political capital overflow becomes goodwill.
  - **47 / 47b** Bills fought seat by seat (whip, deals, sunset, vote night); the first full audit and its fixes
    (party rival after comebacks, regime-aware approval, landslides, grade bands, sanctions, wars out of office).
  - **46** Named military operations. **45** Summits. **44** Election campaigns. **43** Development tracks and power
    stations. **42** Late game and opposition. **41/40** Laptop performance and the yearly record. Earlier rounds
    built the world, map, war, legacy, stories and onboarding.

## 7. Open ideas and known limitations (candidates for the next rounds)

- **Which wars start** (round 58, 12 worlds × 10 years without a player): still about three wars per world, but 24 different
  pairs instead of 14, the five most common make up 41% instead of 71%, and half come from hostility that did not exist
  at the start (6 of 38 before). Russia and China are still in most stand-offs, and the strong still pick weak neighbours.
- **The new look** (from round 69, desktop only; the owner chose it from pictures): *whatever is yours is in the light.* A night map with city lights
  and only the player's country in daylight; clean text without boxes; and every decision is a real paper from a ministry (letterhead, date, "for
  your signature", a signature in blue ink), with more papers in a pile beneath. Paper is only for things you sign. Steps, a playable version
  after each: 1 the map (done), 2 the frame (done), 3 the papers (done), 4 war (done), 5 the other tabs and the start screen (done, round 73). Text `#e9f0f7`,
  quieter `#a9bfd4`, daylight `#f6e8c4`, night `#0f1b29`, paper `#f8f3e2`, ink `#26313a`, signature `#1f4fa8`; Archivo for the interface, a book
  face for the papers. New paintings cost credits (the owner's
  are used up: ask first). Without credits, round 76 made faces from the 199 painted ones (OpenCV and MediaPipe landmarks: B's inner face warped onto A's
  head, colours matched; a head on a painted uniform; hair greyed by a mask, lines from an older donor), and round 77 changed
  their proportions and colours until they were as far apart as the painted ones (dlib's face descriptor). `like` in `faces/index.json` lists who still looks alike. In a window 810 pixels high about one paper in five scrolls a little; from 900 on none.
- **Lengths on the desktop** (round 68): Research 1,560 → 470 pixels, the Military tab in a war 2,610 → 1,680.
- **Rest** (round 68, processor slowed four times): paused home screen 74% → 1% busy, opening a card 356 → about 130 ms. While the clock runs
  the map and the simulation still use what they need.
- **Situations** (rounds 60 and 68): every theme has two stories, and a story comes back only when no unread one fits: 1% of the situation
  cards in the first 12 years (9% before), 8% in 15 (18% before), with other names and places. What you did last time is
  mentioned, and about fifty answers come back as a story of their own (round 61), but a returning theme still has the same odds. The phone still shows the emoji icons.
- **Choices that come back** (round 61): 57 comebacks in 84 simulated years, only two of them during a war; somebody who loses
  office sees none until they return. Answers to the ordinary (non-situation) cards leave no marks yet.
- **Others attack you** (round 62): 16 countries × 10 years: 14 attacks on a passive player (4 before), 5 of them from a plan, the rest from
  stand-offs, ultimatums, border crises and a war of independence; 11 on one who prepares, 3 of them from a plan. The strong or
  well-allied ones get sabotage, and since round 64 a pact. Since round 67 stand-offs go
  through a sum of their own.
- **Fairer ultimatums** (round 67): six countries × 10 years, same seeds, before → after: 196 → 121 stand-offs, 7% → 17% of them end in war, hollow
  threats 34% → 26%, Georgia destroyed → alive. 20 games of eight years: 67 → 71 wars, the same world GDP. Morocco takes most of W. Sahara and
  Venezuela half of Guyana in many games. Russia and China still win nearly every demand on a small neighbour without friends, one piece at a time.
  The third card of the border crisis (`arc_standoff_3`) uses the sum; the story `sit_ultimatum` keeps its own stated odds; breakaway wars
  (`epochs.ts`) have no aim. The phone has the cards with the sum, but not the box on a country's page.
- **Laws that clash** (round 65): Germany, the USA and India for ten years. A bot that passes everything now ends with one to eight open clashes, negative
  productivity and furious liberals or business; four bots that chose a direction got what they chose (open market: productivity +1.5% to +1.8% a
  year, unions and nationalists near zero; state, one hand, wall: stability +13 to +22, productivity −0.2% to −0.4%). A case is told once per pair; the outcomes of rewriting and of living with it are three sentences each.
  Democracies can reach "one hand" only with all three of its open laws, and lose votes on the way. The phone has no panel for the three questions.
- **Laws in other countries** (round 66): ten-year games as Germany, Turkey, Poland and Japan. 60 to 120 votes heard, about two in three pass (Japan's
  neighbours hold fewest), 4 to 15 countries around the player become something, 59 to 74 of about 199 change character. The shift in productivity
  is small (mean +0.1% a year, at most about 1.4%). 20 games of eight years against round 65: 3.4 wars instead of 2.8 (chance could do that), the
  same world GDP, 0.6 more cards a year, saves 3% bigger. AI countries choose by reasons and not by a plan, do not have clashes on a desk, and
  "one strong hand" stays the most common character (32 → 46). The page of another country's laws is on the desktop only; the phone has the cards
  and the news. The first laws of 2021 are a rough likeness, not research.
- **A pact against you** (round 64): 12 strong countries × 10 years. A player who does nothing: every one of them faced a pact, seven
  had their markets closed, three pacts ended in an attack (one on the player, who lost 12 of 32 regions, two on a friend). A bot that
  works on it: markets closed in six, two attacks, both on a friend, no land lost. Nuclear powers are still hardly ever attacked at
  home: for them the danger is the markets and their friends. The pacts look alike (Beijing leads most of those against Europe), a pact
  that loses a vote four times just goes home, and it asks for something only once a year. The phone has the whole folder, but not the map.
- **Your people** (round 63): 8 to 10 lines in a calm year, about half with a cause from the state, 55-70 different moments in ten
  years. A second long game in the same country will repeat the private ones. A player who only promises and does nothing breaks
  nearly every promise (measured: 6 of 75 kept in 6 countries, played by a bot that never works for them). The phone has no place to see them. Somebody who loses office is released from
  promises.
- **Some wars between equals still have long quiet spells** (9 of 60 measured wars had 20+ quiet weeks; the worst, a
  Germany–France game, 40).
- **Laws:** over a long career nearly every law ends up passed; there is little reason to repeal or to choose between
  laws. Trade-offs (laws that clash, upkeep, factions that tire of reform) would add depth.
- **Economy beyond Development:** the owner listed economy, legacy and domestic politics as areas to deepen; domestic
  politics (bills) and Development got rounds, the macro economy (budgets, central bank, trade policy as a game) less.
- **Diplomacy:** summits exist; alliances, blocs and trade deals could become more of a negotiation game.
- **Audit bot limits:** the audit bot plays recklessly (random sensible event choices, operations whenever at war); a
  bad country in the audit table is not automatically a game bug. Check with `TRACE=1` before changing balance.
- **Performance:** a tick costs about 20-40 ms of CPU for the whole world; the browser runs it in slices. Re-check on
  a laptop profile after big simulation changes.

## 8. A prompt to paste into the new session

> Continue my game project World Order in `alshakhhassanilias-alt/ilias-the-great`, branch
> `claude/jolly-pascal-bfgefn`. First read `HANDOVER.md`, then `CLAUDE.md`, then the top of `README.md`. Follow the
> standing rules in HANDOVER.md section 3 (build, commit and push after every round and give me both links; don't
> touch the mobile layout; no model names in the repo; fictional names only). Run the sanity checks in section 2 and
> tell me the state, then work autonomously on what I ask.
