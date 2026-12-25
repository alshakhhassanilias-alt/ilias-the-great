# WORLD ORDER — a modern geopolitical strategy simulator

A playable, browser-based grand-strategy sandbox. You lead a real country from **1 January 2024**: run its
economy and budget, trade, form alliances, impose sanctions, build an army, declare war, take territory and
negotiate peace — in a living world where ~190 AI-controlled countries develop, scheme and fight on their own.

* **No waiting, ever.** There are no construction timers, energy timers or pay-to-skip. Every decision takes effect
  immediately (money moves, capacity is built, troops are raised, war is declared *now*) or at the very next
  simulation tick. The world runs on a simulated clock you control: ⏸ pause · ▶ slow (a year in 52 s) · ▶▶ normal (26 s, the default) · ▶▶▶ fast · ⏩ very fast.
* **Real map, dynamic borders.** Natural Earth borders (1:10m), subdivided into ~2,800 regions built around real towns and named after them. Conquest transfers
  provinces (with their population and output) and the national borders are re-drawn live.
* **Runs locally.** React + TypeScript + Vite, a canvas map, no backend, no API keys, no costs.

## The hosted page with the live AI (the owner's main version)
**https://claude.ai/artifact/XaSBmg4XxawyjYXcc1DktG** — private. The AI that reads your orders and speaks for the other
leaders works there for the owner only, on the owner's own AI plan. If the page is shared by link, visitors get the whole
game with its built-in leaders, but not the AI: the host switches that off for everyone else.

## Play without installing anything
Download **`play/world-order.html`** (single file, about 8 MB) and double-click it. It runs offline in any modern browser (Chrome, Edge, Firefox, Safari, phone browsers too). Saves go to that browser's storage. The music streams from this repository when you are online; offline the game plays without it.

## The desktop app (Windows, macOS, Linux) and Steam
`desktop/` wraps the game in an Electron app built for Steam: saves are files on disk (Steam Cloud ready), crash
reports go to a logs folder, the window remembers its size, and the 24 trophies unlock as Steam achievements.
* **Try it:** `npm install`, then `npm run desktop`.
* **Build it:** `npm run desktop:dist` (output in `desktop/release/`), or on GitHub: *Actions → Desktop build → Run
  workflow* builds Windows, macOS and Linux and attaches them as downloads.
* **Put it on Steam:** step-by-step in [`desktop/STEAM.md`](desktop/STEAM.md) (app id, depots, achievements with
  icons, Steam Cloud paths, overlay, crash reports).

## Quick start

```bash
npm install
npm run dev          # http://localhost:5173 (desktop and phone browsers on the same network)
```

| Script | What it does |
| --- | --- |
| `npm run dev` / `build` / `preview` | Vite dev server / production build (also type-checks) / serve the build |
| `npm test` | 240 deterministic simulation tests (Vitest) |
| `npm run desktop` / `desktop:dist` | Run the desktop app / build it for release (see `desktop/STEAM.md`) |
| `python3 tools/music/tracks.py` | Re-render the score into `public/music/` (numpy, scipy, ffmpeg) |
| `npm run e2e` | Browser smoke test (Playwright): desktop + mobile play-through; run after `npm run build` |
| `npm run build:map` | Regenerates `src/data/generated/world.json` from Natural Earth 1:10m borders and populated places (~5 min; `WO_NE_DIR` points to the Natural Earth GeoJSON folder), then rerun `scripts/build-features.ts` |
| `npx tsx scripts/headless-sim.ts 30 Germany` | Simulate 30 years headless; prints economies, wars, timing (`AGG=2`, `ALLIES=0` supported) |
| `npx tsx scripts/war-test.ts Russia Ukraine 3` | War scenario harness used to tune combat pacing |
| `npx tsx scripts/debug-country.ts 20 China,Russia` | Per-country growth-factor diagnostics |

## Two modes, and as much control as you want
* **🌍 Sandbox** — the open world: play forever, or set the start (today / world depression / new cold war / détente), random events on or off, nuclear weapons on or off, and an end year.
* **📜 Legacy** — a political career of up to 40 years. Terms of four years; at each inauguration you pick up to three promises from five **agenda cards** (about 20 kinds: economic miracle, balanced books, full employment, energy independence, rearmament, a great alliance, reclaiming lost land, lasting peace ...), each with a live progress bar and a once-per-term signature action. Eight weeks before the vote a **campaign** starts; the result depends on approval, promises kept or broken, fatigue and your campaign choices. Every term ends with a **newspaper review**. Lose and you lead the **opposition** (or go into exile in an autocracy): rallies, exposés, coalitions and foreign backing raise your support, a weak government can be forced into a snap vote, and a comeback returns you to power — two failed comebacks end the career. Retiring, losing your country or reaching the end of the era opens the **history book**: a legacy score in six parts (prosperity, power, standing, the people, promises, terms, wars), a grade from S to F, an epithet and a verdict, after which you can keep playing the world as a sandbox.
* **Control levels** — Economy, Military and Diplomacy can each be **Auto** (ministers and generals run it; pick an economic focus), **Guided** (they propose a plan, you approve) or **Hands-on**, with presets Leader / Strategist / Commander. Change it any time in Settings.
* **Army groups** — with the military on Guided or Hands-on your field forces form 3–6 armies, drawn as banners on the map with their commander. Drag a banner onto an enemy region to set its objective, or onto your own land to hold it; give orders Advance, Encircle (pincers, +25% against cut-off regions), Raid (half the losses, economic damage, slower gains), Hold (the region and its neighbours defend much harder) or Defend capital; change each army's share of the troops and its commander.

## Every country has its own road
* **National paths**: twenty major countries have hand-written trees of national projects that follow their real dilemmas: the United States (chips, the grid, tariffs or free trade, the Pacific, a missile shield), China (common prosperity, chips, Belt and Road, a blue-water navy, the Taiwan question), Russia, India, Japan, Germany, the UK, France, Brazil, Turkey, Iran (the bomb or a deal), Saudi Arabia, Israel, Poland, Ukraine, South Korea, Indonesia, Mexico, Nigeria and Egypt. Every other country gets a path that fits its situation (oil state, emerging economy, small state, developed country). You run one project at a time; it costs political capital and money, takes weeks, and changes the country for good, and branches close each other off. AI countries walk their own paths, so the world changes around you. Major countries also start with their own political landscape (a polarised America, Russia's powerful army, France's militant unions…).
* **War with a purpose**: declare a war aim (limited, total, or defend and restore) and be judged on it when the war ends. Wartime brings its own decisions (sieges of real cities, volunteers, atrocity reports, generals asking for reserves, mediators, arms offers with strings, anti-war marches, heroes, prisoner exchanges, saboteurs, a strained war economy). Eight **weapons programmes** permanently change how you fight; missile brigades unlock strikes on the enemy's economy.
* **A world that pushes back**: wars of aggression and conquered regions raise an aggression score, and when it is high the neighbours form a **coalition** that sanctions the aggressor and joins any war on its members (this applies to you too). Great powers arm the side they favour in other wars. Threatened countries look for allies, and long stalemates and lost causes end in peace.
* **Balanced by automated playtests**: `scripts/playtest.ts` plays full games with four bot styles across ten countries; see [docs/balance-report.md](docs/balance-report.md).
* **Smoother everywhere (desktop)**: map modes cross-fade, zoom and pan glide, numbers count up and down, bars slide, panels rise into place.

## Politics at home: the core loop
* **Political capital** is the scarce currency of power: about 25–45 a year (plus treaties, objectives and the capital levers), more when you are popular and your cabinet is loyal. Laws cost 14–34, doctrine reforms 10, crisis responses 6–15. Every few months you must choose what to spend it on.
* **Six factions** (Unions & Workers, Business & Finance, the Military, Nationalists, Liberals & Civil Society, Regions & Farmers), each with a named leader, a share of the population (seats in parliament), a clout that depends on the regime (the army matters most in a junta) and a mood that follows the budget, the economy, wars, the laws you pass and how you answered their demands. Favours are forgotten fast, grudges slowly, and expectations rise the longer you govern. Their mood feeds stability, approval and elections; happy factions give perks (investment, productivity, defence, reputation), furious ones go on general strike, move capital abroad, riot, protest, blockade or plot.
* **20 laws** in five areas (minimum wage, universal healthcare, retirement age, flat tax or wealth tax, privatisation or nationalisation, technology fund, farm support, green deal, conscription, police powers, war powers, border fortification, media control, anti-corruption agency, regional autonomy, labour migration, free trade, foreign aid), each with real effects and faction reactions. In a democracy they go to a **parliamentary vote**: a hemicycle shows the seats, the forecast is given faction by faction, and you can whip votes with political capital (a defeat costs half the capital). Hybrid regimes rig the vote; autocracies rule by decree at a higher price.
* **Faction demands** every few months (accept, offer a smaller deal, or refuse) and **uprisings** when a faction is furious (concede, send in the police, or wait it out while it costs you every week).
* **Crisis arcs** that unfold in stages, with named people and real places: a **banking crisis** (a guarantee, a quiet takeover or letting it fail decides whether you face moral hazard or a bank run, then the reckoning with the bank's chief), a **border standoff** with a hostile neighbour (mobilise, rally allies or talk; then shots at the border; then an ultimatum, which can end in war), a **coup plot** (arrest, buy off or wait; then tanks in the capital) and a **separatist movement** (talks, a ban or neglect; then a statute, bombs or a referendum; then a showdown).

## Round 79: learn the game inside the game

The lessons, the guide and the pointer are on the desktop. The phone keeps its own tour and help, and the rules are the same.

* **Seven short lessons, and you do everything yourself.** The first five minutes, money, power at home, growing, other countries, the army, and a
  **practice war**: you draw the attack, take a region, read why it is slow, and make peace. It never happened: your own game is saved before it and comes
  back after it. A lesson puts a ring round the thing it talks about, stops the clock, and goes on when you have done it. Start one from Home or the book at the top.
* **A guide of 25 pages** beside the running game (the book, or F1): what it is, how you do it, what to watch out for, what it looks like **in your game right
  now**, with your own numbers, and a button that shows you the place on the screen. Type a word and it finds the page. "How this works" in every tab opens the right one.
* **"What is this?"** (the question mark): point at anything on the screen and read one or two sentences about it. A click opens its page.
* **A message was the wrong way round**: whoever took an enemy capital was told "Your capital has fallen". Fixed. So is a mix-up in which two leaders could have the same face.
* **Uniforms** in eight colours, from navy and air force blue to khaki, sand and grey; **scarves and headdresses** of their own; and 43 people with hair
  combed, cut or coloured differently, among them the eight who had kept their old hair.
* **The first screen comes sooner**: on a line of 10 Mbit/s after 2.6 seconds instead of 3.5 (same test), with the game's name there at once. The relief of the land and the
  letters of the papers arrive just after it. A browser that cannot read the painted faces now shows the drawn ones.

## Round 78: a haircut of one's own, and a file of half the size

The faces are desktop only. The phone and the rules of the game are the same.

* **Far fewer people share a hairstyle or a jacket.** The 252 faces made from others had borrowed the hair of 123 paintings, one of them for eight people.
  Now 156 paintings lend their hair, each at most three times (scarves and headdresses are as they were), and there are 135 different jackets, coats and dresses,
  most of them worn by one or two of the 252. Pairs whose hair is nearly the same: 11 instead of 123. Uniforms still look alike, as uniforms do.
* **They are the same people.** Only hair and clothes changed: measured with a face-recognition model, a face is typically 0.11 and at most 0.28 from what it was
  (0.6 would be somebody else). Saved games keep who has which face.
* **The file is 8.0 MB instead of 15.6.** The code and the map are packed in it, the faces are stored as AVIF, and a font that was in it twice is there once.
  Every border of the map was written down twice; now it is once.
* **It is all there sooner**: on a line of 10 Mbit/s after 5.0 seconds instead of 6.4, the first screen after 3.2 instead of 3.4.

## Round 77: people of their own, and a faster start

Desktop only. The phone and the rules of the game are the same.

* **The new faces are people of their own.** The 252 faces made from others have other proportions now (jaw, nose, eyes, mouth), other hair colours and
  clothes, and some look the other way. Measured with a face-recognition model, a new face is as far from its nearest double (typically 0.34) as the
  painted ones are from each other (0.30); it was 0.16. Those who still look alike are kept out of one government
  (one pair in 638, in ten governments tested).
* **Everybody grows older.** People painted at seventy or more have an older picture too, and a young face takes until seventy to go grey. Beards go
  grey without a hard edge.
* **Games saved before change as little as possible.** Whoever had a face to themselves keeps it (29 of 33 leaders in a test game). But 166 of 199 leaders
  shared 50 faces before round 76: for each of those one leader keeps it, and the others change once, to a face like it where one is free.
* **The game starts sooner.** The faces are on 38 sheets at the end of the file, and the game starts while they load: on a line of 10 Mbit/s the first screen
  comes after 3.8 seconds instead of 8.2 (round 75: 5.6).
* **The talks never scroll**, whatever is ticked (measured with 50 countries, three kinds of treaty and three window sizes, down to 1000 × 700). What a
  treaty costs is added up in one or two sentences. The last line of a paper is no longer hidden under the fade at its lower edge.
* **The hosted page** has its faces as 38 files beside it instead of hundreds of pictures inside, as the rules for sharing it ask.

## Round 76: faces that grow old, and one face for each of them

Desktop only. The phone and the rules of the game are the same.

* **Faces grow old.** Each picture has a second one of the same person twenty-five years later: grey hair, deeper lines. It comes through a
  little more every year, for you, your people and every leader abroad. The age you choose for yourself on the first screen shows at once.
* **451 people instead of 199.** Nobody who governs a country, and nobody in your government, shares a face with another who does. Who has which
  face is saved with the game.
* **Women who command wear a uniform:** 47 paintings instead of 5, at least three for every country.
* **The summit's list** fits without scrolling (measured with 66 countries, down to 1000 × 700): one short line for each thing you can ask for.
* **The treaty after a counter-offer** fits too. Your ticks are set to what they asked for, and one signature makes it certain. Change the ticks, and
  you make an offer of your own again; a link puts back what they asked for.

## Round 75: painted faces, and the last old screens

Desktop only. The phone and the rules of the game are the same.

* **Everybody has a painted portrait.** 199 invented people, from every part of the world and of every age: leaders, ministers, generals and the
  citizens you follow. The same person has the same face everywhere, and people of one country share a face only when there are too few. For
  yourself you choose a painting on the first screen or in your dossier.
* **The summit** stands over the map: the two of you, what they just said, and how likely they are to agree. What you can say is on the panel.
* **The vote in parliament** says in one sentence how many votes you are short. Choose a bench, or the bill itself, to see what you can do. A law
  that passes is a paper to sign.
* **The end of a scenario** is a sentence, your goals and your points.
* **The draft treaty** fits in a small window (measured with 29 countries and three kinds of treaty, down to 1000 × 700).
* **Election night:** a region whose name has no room gets it elsewhere in the region, or beside the country with a line to it. A result just under or over
  half shows a decimal.

## Round 74: the great moments, and the icons

Desktop only. The phone and the rules of the game are the same.

* **Election night is told on the map.** Your country goes dark when the polls close, and every region that votes for you comes back into the
  light when it reports. One sentence says who is ahead; the list beside the map says how each region voted.
* **The end of a career** is a sentence, history's verdict and a table of then and now. Your heirs stand under one question, and what you leave
  them is a list with prices.
* **Taking office** is an oath to sign: up to three promises, ticked with a pen.
* **The negotiating table is a draft treaty.** What the other side says, wants and will not accept stands over the map, with why they would say
  yes or no; what you ask for and what you offer is on the paper. Look at another tab and the draft waits.
* **No more emoji.** All 249 pictures in the game are thin line drawings in the colour of the text.
* **Small charts** have their numbers beside the line, not on it.
* **Nothing shows behind the words.** Where a page of text lies over the map, the map writes no names and shows no armies.
* Repaired: the record of a career counted its years from 2024, whatever year the game had begun in.

## Round 73: a new look, step 5: the first screen, the first of January, and the small print

Desktop only, except for the sentence that says who is winning. The rules of the game are the same.

* **The first screen** has the same map as the game. The country you choose is in the light, with its name and five numbers beside it.
* **The year in review** is one sentence over the map, what it is made of below it, and a paper to sign: what the new year is for, and
  what you promise. Look at another tab and the paper waits; what you circled stays circled.
* **The tabs are one page of text.** Lines instead of boxes, no capsules, nothing smaller than 13 pixels except the years under a chart.
  Buttons in lists are quiet; the gold ones are for what waits for you.
* **A crowded front can be read.** Arrows bend round the names, flames move along the front, troops of one side that stand together are
  one mark, and the name of a town under attack is written on top of everything.
* **The war order fits a small window** (1000 by 700): the question you are answering is open, the others show your answer.
* **"You are winning" looks at the map first.** While a town of yours is about to fall, it says which one.
* Repaired: the last seats of parliament were cut off, and a long list of allies lay on its own label.

## Round 72: a new look, step 4: the war

Desktop only: the phone is unchanged, and so are the rules of the game.

* **A war begins with one sentence over the map,** not with a red card: who has declared war on whom, and who stands with you.
* **Your general draws on the map in pencil.** Red is where the enemy is expected, blue is where you could strike, with a ring round the
  capital when it is near the front. These are the places the generals of both sides really look at.
* **The war council is one paper.** The general staff says how strong both sides are; you circle what you want, whom to call up and how
  to fight, and sign. You can also sign it and draw the attack yourself.
* **Your land turns red from the front inward.** The front line glows, the enemy's land is dark red, and land you have lost goes dark.
* **Armies are small marks that make room.** They move aside instead of covering a town's name, so Warsaw is Warsaw again.
* **The war room, the battle report, the plan bar, the news and the danger warning** have the same quiet look as everything else, and the
  end of a war is told in the same way as its beginning.

## Round 71: a new look, step 3: the papers

Desktop only: the phone keeps its cards, and the rules of the game are the same.

* **A decision is a letter from a ministry.** The office and its city at the top, the date, the story, the minister's advice in his or her
  own words, and a signature in blue ink. A letter can also come from the central bank, the general staff or another government.
* **You sign.** Every answer has a line for it. Point at one and the pen is ready; click, your word is written, and the sheet leaves the desk.
* **An offer from another country is a treaty** in numbered articles, with their leader's name already under it and a line for yours. A peace
  names the regions that change hands, and what you would have to pay.
* **It lies on the panel, not on the map.** Look something up in another tab or country and the paper waits at the foot of the panel.
* **The rest of the pile lies beneath it,** one click away. On the home screen, what needs your signature is a slip of paper; the rest is not.
* **What an answer does** is written out in green and red ink, with the odds of a gamble in front.

## Round 70: a new look, step 2: the frame

The desktop's frame of brass, leather and brown boxes is gone. The phone is unchanged, and so are the rules of the game.

* **The map runs to every edge.** It used to be a picture in a frame; now the names, numbers and buttons simply stand on it.
* **Your country's name is the title,** with the day beneath it. Then the numbers that matter, each with one plain word: place in the world,
  treasury, stability, political capital, and war support in a war.
* **The tabs are seven words** at the top right, the open one underlined. Your own panel starts straight away with what needs you.
* **The clock is a few bare buttons,** and an order is one line to write on, with "Call a leader" and "Jump ahead" beside it.
* **One set of colours and one typeface** in the panel, the cards and the windows: blue night, pale text, and warm daylight for the
  button that matters. No capitals, no spaced-out letters, no corner fittings.
* **Names keep clear.** Country and town names fade before they slide under the panel or the numbers.
* **The map opens on the right spot.** The United States and the United Kingdom used to open on the whole world, because of islands an ocean away.
* **It fits every window** from 901 pixels wide; in a narrow one the numbers move under the name.

## Round 69: a new look, step 1: the map

The desktop gets a new look in five steps: the map, the frame, the papers, war, and the other tabs with the start screen. The idea is one
sentence: *whatever is yours is in the light.* The phone keeps its look and its layout, and the rules of the game do not change.

* **The world lies in the dark.** Real mountains in slate blue, the seas nearly black, and the lights of about 1,250 cities, 2,600 towns
  and the villages between them. A rich country shines more than a poor one of the same size.
* **Your country is in daylight.** Natural land instead of a flat colour, a white border, and light that spills over to the neighbours. On
  the start screen the light follows the country you look at.
* **Quieter lines and names.** Foreign borders are thin and pale, names stand level in one plain letter, and your own towns are written in ink.
  Countries at war with you glow red. The other maps (blocs, relations, wealth, power, stability) keep their colours, dimmed for the night.
* **Sharp from close up.** The terrain picture used to turn to a blur; now a fine relief takes over as you zoom in.
* **Faster than the old map**: the whole world is redrawn in 160 instead of 970 ms on a machine without a graphics card, and the worst
  hitch while dragging it fell from 260 to 45 ms.

## Round 68: the clean-up

* **Cards scroll.** On the desktop a card that was taller than the screen was cut off, and its last answers could not be reached. Now the
  title stays in place and the rest scrolls.
* **No more lag from standing still.** The page was painted sixty times a second even while the game was paused. Now it rests when nothing
  happens, and wakes when you touch the map. A card also opens about three times as fast.
* **No story twice while there are new ones.** The game used to pick stories at random, so some came back a third time while others were never
  told. Now the ones that you have not read come first. The stories of a long war, threats and the letters of a pact come back in other words.
* **Research is one question** on the desktop: what should your scientists work on next? Five lines, one button each. The rest is a click away.
* **The Military tab in a war** starts with how the war goes, then where you attack. Everything else is folded, with its number beside it.

## Round 67: fairer ultimatums

* **No more dice when somebody threatens somebody.** Whether a country attacks after a stand-off used to be luck, and so was whether you or
  anybody else gave in. Now there is one sum for each side, made of plain reasons with a number each: how much it wants it, whose army is
  stronger, who has promised to help, the bomb, its last war, its leader. On the day, 50 or more means war, 35 or more means half of it, and
  below that it goes home. You can read the sum the whole time.
* **Everybody asks for one real thing,** and giving in does exactly that: a named region changes hands, money is paid, missiles go, sanctions
  end, prisoners go home. Half of it is a real answer too.
* **Threatened yourself?** You get weeks, not a coin flip: dig in, tell the world, ask a strong friend for a promise, offer half, or wait. Each
  answer says what it does to their sum ("Brazil is 57 → 48 in 100 sure") and does that.
* **Two others close to war?** Bring them to one table, send weapons, promise to fight, or take the other side: you see what it changes.
* **Your own demands** are real stand-offs. You see how ready they are to give in before you press the button, and can call up more men, take
  half, close your markets, back down or go to war.
* **Wars have a purpose.** An attacker says what it came for (one to four regions), takes it, stops and signs. Countries are no longer eaten
  whole over a border quarrel, except by those who say openly that all of it is theirs. No war between other countries starts without warning.
* On the desktop, a stand-off is on the page of both countries, on your home screen when it is about you, and on the map while you read about it.

## Round 66: laws in other countries

* **Only you had laws.** Other countries changed leaders and regimes, but what they did at home was never decided, and your laws changed
  nothing in how they saw you. Now all of them have laws from the same 26, and start in 2021 with ones that fit them.
* **They vote, for a reason you can read:** they are afraid of Russia, prices are bad, the new leader promised it, or they watched what the
  same law did in your country. Over ten years the countries around you hold about a hundred votes, and a dozen of them become something.
* **A country that becomes something acts.** A fortress ends trade agreements, an open house signs with almost anybody, one that looks after its
  people takes a tenth from its army, one strong hand goes to war more easily. Its numbers change, and so does what it thinks of you: a fortress
  and an open house lose 8 points of relations, two open houses gain 6.
* **You can take part.** A vote you would feel reaches your desk with its odds: help it quietly, work against it quietly (one time in four it
  comes out), say in public what you think, or leave it. When a neighbour has changed for good, its story reaches you, with twelve tellings.
* **On another country's page** (desktop): how it answers the three questions, its laws, why each came or went, and what it would mean for you
  if one came or went. A friend can be asked for a law (8 capital). Your own page of laws ends with the countries around you.

## Round 65: laws that clash

* **You could pass nearly every law, and it hardly mattered.** A bot that passed whatever it could get had 8 to 16 laws after ten
  years, and its country was no better or worse off than one with hardly any. Now laws get in each other's way, and add up.
* **Three questions.** Who looks after people: the market or the state? Who decides: one hand or many? How do you meet the world:
  behind a wall or with the door open? Every law is an answer to one of them. Lead by three laws on one side, and your country
  *becomes* something: a real strength, with a real price. Answer all three, and a foreign newspaper finds a name for you
  ("the harbour", "the strict father"): there are eight.
* **36 pairs of laws clash.** You invite engineers, and they stand for nine hours at the wall you built. You pay for a chip laboratory,
  and call up the designers to peel potatoes. While two laws clash, each does half of its good and all of its harm, and it costs
  stability. A few weeks later the clash is on your desk as a case: one law gives way for good, you rewrite both (12 capital), or you
  live with it. The Politics tab lists what is open, and "Settle it" brings the case back.
* **Before you pass a law** you read what it would clash with, and whose friends will vote against it for that.
* **Three laws kept a promise only on paper.** Regional Autonomy (conquered regions integrate faster), the Federal Constitution
  (rebels and conquered regions) and Media Control (cabinet scandals) now do what they say.

## Round 64: strong countries are in danger too

* **Nobody dares to attack you alone, so they do it together.** Before, a strong or well-allied country was never in danger: the
  best sum any attacker could reach was 0 of the 50 it needs. Now countries that fear you, hate you or want something from you sign
  **a pact against you**, in the open: the Beijing Pact, the Riyadh Pact. It starts with three members and grows to seven.
* **Each of them has a reason, and you can read it**: your army, an old quarrel, your sanctions, the wars you have started. Take the
  reason away (a promise in writing, a quarrel given up, sanctions lifted, money) and its chair is empty. Your diplomats can work on
  one country at a time, and the button shows what will come of it. With fewer than three members the pact is over.
* **They work on your friends.** A cheap pipeline, an underground railway, a candidate with a good tailor: make a better offer, go
  there yourself, or let your friend decide. A friend they win over stays at home when you are attacked.
* **They meet once a year, and the date is known.** If their sum is 50 or more, they attack: you, or a friend of yours, to see whether
  you come. If it is less, they **close their markets to you**, which costs a big country about a tenth of its economy in a year,
  and try again, a little surer each time.
* **Attack one of them, and you have them all.**
* The folder on your desk shows the sum, the table and your friends; while it is open, the map shows who stands with whom and who
  would march where. Your own people notice too: a siren at the school, a customer who comes to say goodbye.

## Round 63: your people

* **Five ordinary people live in your country**: a baker, a mechanic, a nurse, a farmer, a bus driver, a student or a retired
  teacher, each with a face, a town, an age and a child. Every game has other ones.
* **What you do happens to them.** Prices rise, and the baker's rolls get smaller; they go on rising, and the shop closes. You
  pass free healthcare, and an old man brings the nurse a cough that he has had for six years. You call up the army, and
  somebody takes a son to the train. The cause stands next to the line: "Prices +14% in a year", "Your law: farm support".
* **They have lives of their own** too: a wedding, a dog, a quiz on television. They grow old, move abroad, come home and die,
  and then somebody new moves in. Click a face to read the whole life.
* **Go and see them** (desktop, once a quarter, each of them once a year). They tell you what is really worst for them. You can
  promise to change it, help only this one, or listen. A promise is a real number and a date, and the home screen shows how far
  you are. Kept: approval +3, stability +2. Broken: the opposite, and they bring it up the next time.
* **About once a year one of them needs your answer**: a nurse who said too much on television, an orchard in the way of a road,
  you as a carrot, twelve metres high. The answer stays in that life. These cards push others back: there are not more cards.
* If a town falls, they live under the other flag, and take the street sign down in the night.
* Also: when four decisions are waiting, side offers no longer pile on top, and an AI country can no longer slip into a union after
  two years by way of its national course.

## Round 62: others attack you

* **Other countries make plans against you**, in secret, one at a time, for months. Two weak ones can agree to come together.
* **You see signs**: lorries at night, a school full of soldiers, an ambassador who sends the piano home. Then they test you: men
  without badges hold a customs house for three hours. How you answer goes into their sum.
* **Their sum is on your desk.** When your spies find the plan, you read the same list of reasons that decides whether they
  come: "Their armies together are 1.7 times as strong as yours +24", "You did nothing when they tested you +10". At 50 or more
  they attack.
* **You can change it**: dig in, show the plan to the world, ask a strong friend for a promise, pay, or attack first. The
  screen shows by how much. If you know the day, the map shows where.
* **If they come unseen, it hurts more.** If your army is waiting there, the first attack runs into it.
* **They want something, not everything.** An attacker who has it stops and offers peace. Refuse, and it goes on.
* **A country that could never beat you** cuts your rails, pylons and cables instead, until you find out who it is.
* **Nobody attacks you out of nothing any more**: every war on you comes from a plan, a stand-off, an ultimatum or a crisis you
  had a card about (one plan in eight leaves no traces).
* In 16 countries played for ten years each, a player who does little was attacked 14 times: 5 from a plan, 9 from quarrels in
  the open (it was 4 in all before). Of 16 war plans, 5 ended in an attack, and in 4 the player struck first. For a player who
  answers the plans it was 3 of 13.

## Round 61: choices that come back

* **About fifty answers are now remembered by somebody**: a general, a poet, a bank, a gang, a country. The answer says so before
  you press it: "the general will remember this".
* **They come back when it matters to them.** The general you retired walks into the army's headquarters when your government is
  weak. The country you helped rings while you are losing a war. A bank you saved comes back in a quiet year, with interest.
* **What they do is real.** A country can join your war, two old enemies can end it at their table, spies you fed nonsense
  leave the enemy army unready, and the general can take your office.
* **It is the same person**, with the same name, and the card says what you did and when.
* **Not only cards**: money you send a country, and a war you fight at its side, are remembered too.
* **"Who remembers you"** on the desktop home screen lists them: who, for what, since when, grateful or bitter.
* In seven simulated 12-year games they came about twice every three years, most of them in quiet years. Each comes at most
  once, and they forget after eight years.

## Round 60: situations

* **Two stories for every theme.** The 68 situations (54 in office, 14 out of power) make up two thirds of the cards you read.
  Each now has two different stories, with their own scene, people, answers and consequences: first the wells run dry, years
  later somebody is stealing the water. Which one comes first differs from game to game.
* **They remember.** When a theme returns, the card ends with what you did the last time: "Four years ago you closed the
  border, and nobody abroad has forgotten the pictures."
* **Every word is new**: 170 cards, with named people, a real town and a result you can see.
* **A hint cannot lie any more**: it is made from the effects themselves (`sitkit.ts`). A test presses every answer.
* **Silence has 170 different endings** instead of one.
* **In 14-year games** (Egypt, Poland, Brazil), 23% of the situation cards were ones already read in that game; it was 52%.
* Fixed: landlocked countries found gas "off the coast"; space powers launched their "first satellite"; the place on a card
  about a border is now a town on that border; a stage label could show "{N}" instead of a country.

## Round 59: decision cards

* **The 73 oldest cards are rewritten**: who stands in front of you, in which town, what is at stake, and a result that
  tells what was seen. About 90 dead one-word results elsewhere ("Money talks.", "Reform passed.") are rewritten too.
* **The card tells the truth.** Every paid answer in the situations showed half its real price, and dozens of answers hid
  a loss of stability or reputation. All are corrected, and a test now presses the buttons and compares.
* **Gambles show their odds**, and what happens if they fail: "55% they sign: stability +2 / if not: stability −3".
* **Answers bite.** The factions now react to most of the old cards, and an answer that beat all the others costs something.
* **Silence is an answer** (`silence.ts`). Ignoring a bank run or a strike deadline used to cost nothing.
* **Names, not "the first" and "the second"**: "Back Iran", "Karim Radwan is in the papers".
* **No doubles**: cards from different tables that tell the same story (two strikes, two spy rings) stay a year and a half
  apart (`TOPICS` in `cards.ts`).
* **On the desktop** each effect is its own small coloured label, icons are drawn, no answer is dressed up as the right
  one, and the face is that of the person actually talking. The phone keeps its layout and gets the new words.

## Round 58: new wars and rivalries

* **Rivalries have a cause, a temperature and a history** (`feuds.ts`). The world starts with 55 old ones (Kashmir, the
  Nile dam, Essequibo). In every game about half of them are asleep, so the same wars do not break out each time.
* **New ones are born from the map and from what happened in this game**: a dam upstream (on the real river), a gas field
  under a border, fishing grounds, port fees for a landlocked country, a crackdown next door, refugees, lost land, a
  broken alliance, a humiliation.
* **They grow or die.** Every stand-off leaves a mark, hawks and sanctions heat a rivalry up, trade and treaties cool it
  down. A cold one can end in a treaty of friendship. A hot one over land becomes a claim, and a cause for war.
* **You get your own**, every two or three years, usually with somebody who can hurt you. Settle it, stand firm, or wait.
  A hot one comes to a head: demands, mobilisation, sometimes an attack. You can also calm down the rivalries of others,
  or stir them up in secret.
* **On the desktop** a country's page shows whom it is at odds with and why, the map draws a red thread to each rival,
  and *World → Wars* lists the rivalries that could become a war.

## Round 57: wars that spread

* **Outsiders are drawn in, each for a reason you can see coming** (`spread.ts`): an old rival uses the moment and opens a
  **second front**; a neighbour of a winning aggressor joins **before it is next**; friends of one side answer the
  **great powers** that came in on the other; a strong army that cannot reach its enemy **demands passage** through a
  weak neutral country, which opens its roads or may be marched through.
* **It is announced.** A country about to join moves its army to the border four to eight weeks ahead. The news gives the
  reason, the map shows from where, and the home screen puts it among the things that need you. If the reason goes
  away, it goes home.
* **You can act on it**: *Keep them out* or *Bring them in*, for 8 political capital and money. When the chance or the
  road is yours, you are asked. Before you declare war you read **by name** who would probably come.
* **Two wars against one enemy become one**, unless a peace in the small war would end the big one. A war of many
  countries gets a new name (European War, World War).
* **No more silly rescues**: a far country with no alliance sends weapons, not soldiers. An ally that came to help takes
  no land for itself. Whoever came for a piece of land goes home when it has it.
* **One war asks you once a year** to come to a friend's rescue. It used to ask again for every friend in danger (four
  times in 36 weeks), and every no cost reputation again.
* The phone's war panel is unchanged; the warnings, decisions and map markers are there too.
* **Measured** on the same 12 worlds over 10 years, before and after: wars with latecomers on both sides 1 → 10;
  latecomers for the attacker 3 → 15; the median war 54 → 24 weeks. The number of wars that draw anyone in did not rise
  (16 → 14): the AI starts few wars a year, and mostly the same ones. In 24 wars started by hand, a rival opened a
  second front in 8.

## Round 56: simpler screens (desktop)

* **A home screen** instead of the long Overview (`Home.tsx`): at most **three things that need you**, most pressing first,
  each with one button; **one goal** with its next step and price; the last three headlines. Rivals, ministers and the
  numbers are in one fold below. In a war, one card on top says how it goes and what it costs.
* **One list, not four.** Decisions, offers, attacks being prepared, deadlines and emergencies used to be spread over the
  map, pop-ups, the goals card and the desk. They are ranked in one place (`needs.ts`); the rest "can wait". A pact offered
  by a dwarf state never takes one of the three places.
* **A clear map.** No stack of decision cards, no offers popping up, no news line. What you choose to read opens beside
  the list. On another tab, one button says how many things need your answer. One button holds the seven maps.
* **Every other tab opens on its main job.** The rest is folded, with the key number on the fold.
* **The phone is unchanged**, checked pixel by pixel on eight screens.
* **Measured** (Poland, 1440×900, spring 2021): the first panel 3,550 → about 800 pixels; words on the screen 358 → about
  200; buttons 44 → 32. Politics 4,054 → 1,406, Economy 3,523 → 1,505, Goals 2,773 → 1,540 pixels.

## Round 55: wars between equals move

* **Armies gather, strike and run out of breath** (`offensives.ts`). A general who faces an equal no longer pushes
  everywhere from the first week. Soldiers gather opposite one place for 4 to 8 weeks, then the blow lands harder and
  faster. When it has spent itself, that army is weak for seven weeks, and the other side strikes back.
* **Surprise matters.** An attack nobody saw coming goes faster and the reserves come late. One that was seen meets a
  full line, or is moved elsewhere.
* **You are warned.** When your scouts see an attack being prepared, a red arrow on the map says where and in how many
  weeks, the news says so, and your reserves start moving. Your own generals prepare and strike in the same way until
  you give an order or draw a plan; the attack you draw also lands faster than before.
* **Nobody storms a place it cannot take**, and enemies who cannot reach each other sign a ceasefire after about 20 weeks.
* **Fixed:** the fear of a nuclear power slowed a country that was freeing its own land; "The the United Kingdom" in the
  news; one stale line hid a whole week of a war's news; a government that replaced you could keep your war for years.
* **Measured** (60 wars between neighbours, up to 78 weeks each): the first region falls in week 8, not 15. Wars with 20
  or more quiet weeks: 9, not 22. Wars in which both sides took land: 24, not 5. The land taken per year is about the same.

## Round 54: news worth reading

* **A newsroom** (`newsroom.ts`) reads the week's events and decides what a head of government would be told. Another
  country's small pact stays in the record; a crisis over the island that makes your chips is on the front page.
* **One event, one story.** A stand-off moves on in one place (shots, a demand, an ultimatum, war or a deal), and the war
  it ends in is the same story. **How it came to this** shows the steps.
* **Why it matters to you**, from the real state of the world: "Taiwan makes 40% of the world's chips, and your industry
  buys them", "Lithuania is your ally. An attack on it is an attack on you."
* **Plain words**: no emoji, no capitals, names as people say them. Each quarrel has its own demand and answer, not
  "an apology and compensation" every time. Banners and pop-ups speak the same way.
* The line at the bottom, the News tab, the report after a jump ahead and the live AI all read the same stories. The
  **Full record** of every small event is one tap away.
* A friendly neighbour of the same size is no longer your "main rival" (Germany had Switzerland; now it has Russia).
* **Measured** (six countries, two years each): about 250 recorded lines a year become 17-30 stories and developments
  in a peaceful game, and 40 for Poland in a big war.

## Round 53: you draw the front

* **Draw your war on the map.** At war, press **Plan** under the zoom buttons (on a phone: "Draw your plan" in the war
  strip). A stroke into the enemy is an attack, and the army takes those regions in that order. A stroke along your own
  land is a line to hold. A tap works too.
* **The first arrow is the main attack** and gets 60% of the attackers; up to three more share the rest. Your army
  attacks only what you drew. Each arrow says who goes, against how many, the odds and about how long it takes.
* **How hard**: careful, balanced or all in. The more soldiers attack, the fewer hold everything else.
* **When**: now, in four weeks, in eight, or on your word. While the army gathers nobody attacks, and the first blow
  gets harder every week (up to +36%). Every week the enemy may notice, and then half of that is lost.
* **A line digs in**, up to +30% defence for up to six regions, less for a longer one. More soldiers stand on it, and
  the rest of the border gets thinner.
* **The news follows your plan**: when the attack begins and whether they saw it coming, what is next on the road, when a
  goal falls, when the line breaks, when an attack is getting nowhere.
* Army groups follow the plan, so there is one set of orders. Drop the plan, and the generals choose again.

## Round 52: allies fight as one side, and the war is told in words

* **Allies hold the line together** (`alliedwar.ts`). They send soldiers to whoever is under attack; the troops take weeks
  to arrive and share the losses. The war room shows who is holding whose land, and you choose how many of your own to send.
* **An attack on one is an attack on all.** Members of a big pact come when one of them is attacked, because they count
  who else is coming instead of each measuring itself alone against the attacker.
* **Freed is not conquered.** A town an ally wins back goes to its owner. A country that is overrun while its friends
  fight on keeps a government in exile and comes home when its land is freed.
* **Armies cross the sea** to fight from a friend's ports, instead of landing on the nearest empty coast.
* **A defensive war ends like one.** Allies throw a nuclear attacker back, take a strip of border and stop; then the two
  sides talk, and every occupied town goes home. You may push on, but without them. A country that only helped the
  attacker loses a fifth of its land at most, not everything.
* **Rescued means rescued.** Allies win back their friend's own towns before they take anything else, and an occupied
  country does not sign its land away while strong friends are still fighting for it.
* **Fewer, better words** (`warwords.ts`, `log.ts` `logJoint`). What many countries do in one week is one sentence. A town
  changing hands says why it matters: the capital is next, two regions are left, the price was too high.
* **Measured** (Russia attacks Poland or Estonia, same seeds, before → after): war messages in the first three months
  130-280 → 13-16; Estonia loses 4-5 of 6 regions for good → 0; regions allies kept from each other 1-7 → 0.

## Round 51: countries that act, and a live AI

* **Countries act on their own** (`agency.ts`). Every government keeps count of what you do to it. An ally you squeeze
  warns you, then leaves; a bloc can vote a member out; a sanctioned country hits back; rivals arm in answer to each
  other; small threatened countries look for a protector. Armies grow and shrink with their government's mind.
* **Quarrels build in steps** (`standoff.ts`): an incident, a demand, mobilisation with the world taking sides, then a
  war, a brokered deal, or somebody blinks. You can be the target, the broker, or the one who starts it.
* **Orders in your own words** (`will.ts`, `ui/Command.tsx`). Type what you want above the news line (phone: the round
  button). **Call a leader** and talk to them; they remember it. **Jump ahead** until something needs you, then read a
  short report of what changed (`digest.ts`).
* **The live AI** (`src/ai/`) runs only when the game is opened as a private page inside the owner's own AI account. There
  it reads any order, answers as the leader you called, and plans the other governments' season before a jump. It is asked
  only when you press something. Everywhere else a built-in reader and the game's own leaders do the work. Whatever the AI
  says goes through the same checked actions as the buttons, and free-form effects are small and tire quickly.
* **Fronts wear out**: a sector fought over for more than ten weeks, with a foothold in it, slowly loses strength, so two
  equal armies no longer freeze.
* Nations no longer dissolve themselves into a neighbour by treaty in the first 30 years.
* **Measured** (same seeds, before → after): Turkey embargoes its 31 allies: 31 still allied and 0 hit back after four
  years → 0 still allied and 29 hit back. Top-20 armies that never moved in six years: 13-15 → 0. News items a year:
  about 650 → 350-400.

## Round 50: the last loose ends

* **Encirclement losses** go to the war whose enemy holds the ring, split by region when a country has pockets in
  several wars (they all went to the first war it was in), and the ENCIRCLED report names the right enemy.
* **A defence industry makes weapons cheaper, as it says:** equipment and its upkeep cost 3% less per level built. It
  used to discount soldiers' pay instead, and buy no more equipment.
* **AI industry growth plays by the player's rules.** Firms' own investment grows every country's industries at the
  same pace. The extra an AI government adds is now a government programme like the player's: paid for at the same
  price per level, cut back when the treasury is short, and bringing the same payoffs (food, energy, infrastructure,
  technology, tax collection). It used to be free and bring nothing but the level.
* **Operations' staff estimate is honest again.** The faster war engine made operations by a stronger army land every
  time while the estimate said 70-90%. The odds are now steeper, and a quick spearhead no longer reads as a coin toss
  when the numbers favour you.

## Round 49: polishing the war engine and the economy

Everything left over from the four audits, plus what `sim_test` turned up along the way:

* **A separate peace no longer ends the war for everyone.** A peace between the two side leaders ends it. Any other
  peace takes out only the signers who do not lead their side, and their fronts are cleared.
* **A fallen capital is really lost.** The game remembers the historic seat. Peace willingness, the AI's decision to
  concede, red lines, the "friendly government" peace term, the Kyiv scenario goal and the danger glow all now see a
  capital in enemy hands; before, every such check was always false. Retaking the seat moves the government back
  (**THE CAPITAL IS RETAKEN**). A fallen government moves to the biggest city of the largest connected part of what is
  left, not a big city cut off behind the lines.
* **Captures no longer distort productivity.** A region carries its share of people and output, measured in people
  (so a small country's capital changing hands twice no longer creates or destroys population). Productivity stays
  with the country. It used to be rescaled on every capture, turning the army's share of a shrunken workforce and
  passing war damage into permanent changes.
* **Red lines no longer freeze fronts for years.** A warning nobody acts on fades within a year. While a protector is
  in the fight and the danger lasts, the brake holds. An intervener can make its own peace after two years.
* **War and AI:**
  * Half the AI nations never conducted diplomacy (a scheduling bug); they do now.
  * A country in several wars no longer fields extra armies in each, or tires twice.
  * Player mobilisation now calls up reservists once, over about a year and within the manpower available. It used
    to compound for as long as the war lasted.
  * AI countries stand down mobilisation at peace.
  * The Russo-Ukrainian war can end: aid eases exhaustion but no longer erases it.
  * Operation captures count in the war score, and operation kills in the casualty count.
  * Allies in a joint push are no longer marked "stuck".
  * Your generals are no longer reshuffled once per war each week.
  * Two more random draws now vary between games.
  * A war that ends with a nation's destruction is recorded in the history books.
* **The AI fights smarter.** It finishes the offensive closest to success instead of alternating between two and
  losing both (a 9:1 Nigerian army had taken only one region in 300 days). It stops attacks that have gone nowhere for
  eight weeks while outmatched, and attacks at the end of a supply line that barely reaches. It opens a second sector
  only with a clear superiority in numbers. An overwhelming edge breaks through faster.
* **Territory and supply:**
  * A revived nation can no longer overwrite one that already came back.
  * Partisans fight the enemy, not an ally holding their land.
  * Uprisings cannot take the occupier's seat of government.
  * An army's objective taken by an ally is cleared.
  * Peaceful hand-overs keep their buildings intact.
  * Loaded saves are checked for territory consistency.
  * The exclave-depot cache is rebuilt when borders of nations change, and depots go to every landmass except the
    capital's.
  * Supply never runs through an enemy's land.
  * The supply cache notices allies joining a war and new treaties.
  * A new depot lifts an encirclement the same week.
  * "Encircled" means the same thing in combat, the AI, operations and the region panel.
  * Attacks and supply use the same map neighbours.
* **Economy:**
  * Chip and mineral output belongs to the land: conquer Taiwan's regions and you make its chips.
  * Mobilisation is no longer charged twice.
  * Total war's extra arms are paid for, and its costs are not charged twice.
  * Military-technology gains from research, industry and development now last.
  * The treasury report counts export earnings, a sphere's tribute, tariff income and the fuel bill.
  * Lost gas plants burn no fuel.
  * The long-run labour-share bias is removed.
  * Port and barracks bonuses are capped.

`sim_test` now judges a front by the best progress on that region, since allies in a joint attack split the credit.
Four seeds × six matchups: no crash, no broken invariant, no freeze. Only the war between near-equals
(Germany–France) shows long pauses between captures.

## Round 48: the war engine, stress-tested

`npm run sim_test` (`scripts/sim_test.ts`) runs 300 days of AI-vs-AI war headless in about a second per war (six
matchups by default) and reports territory, frozen fronts, supply pockets and collapses, armies, war support, the
economy and any crash or broken invariant, as text or JSON. See CLAUDE.md for how to read it. Four parallel audits
(territory, economy, supply, combat) and the telemetry found the war engine's real problems:

* **Defenders teleported.** Every week a defender's whole army was spread exactly over that week's attacks, so no
  attack ever found a weak sector: Germany and France fought for 300 days and no region changed hands. Now 35% of the
  field army holds the whole frontier (long frontiers are thin), and the rest moves toward the attacks over a few weeks
  (`w.gar`): a new or shifted attack meets a thin line at first.
* **The AI never gave up.** It kept existing fronts whatever happened there (7,800 men against 78,500 for a whole
  war), and a far coastal capital lured it into landings at 29% supply. Fronts stuck for six weeks lose their pull, thin
  sectors attract, hopeless supply lines are a last resort, landings need real supply and no stronger enemy navy, and
  an army whose offensives have all stalled digs in for a while.
* **Advances crawled, and gains evaporated.** Even clear superiority moved 4% a week, and ground was lost 15% a week
  as soon as an attack moved elsewhere. A clear edge now advances about twice as fast, abandoned ground erodes slowly,
  and a captured region gives a head start against the regions behind it (breakthroughs roll on).
* **AI armies melted.** They replaced losses only at the eight-weekly budget review; at war they now reinforce every
  four weeks.

Also fixed from the audits: three of four AI enemies could never offer the player peace; operations moved war support
by percent-sized numbers (one setback dropped it to 2%) and could seize land from a neutral; some war-support changes
counted twice; blockades were wiped in the middle of the week, so supply rebuilt after a capture ignored them; a
cut-off attacker got better supply than a connected one; a front abandoned by its attacker never decayed while someone
else attacked there; the battle loop kept running after a war ended; six development projects lasted a single week (the
economy recomputed what they changed); factory capital moved twice on capture.

Result, three seeds × six matchups: no crash, no broken invariant, no freeze; every war moves (4 to 19 regions change
hands in 300 days), wars between near-equals grind with long pauses, and some end in peace. A 12-year whole-game audit
still finds 0 errors.

**Political capital is never wasted.** It is still capped at 100, but what does not fit becomes public goodwill (up to
+4 approval) instead of disappearing.

## Round 47b: the audit, and what it found

To check that nothing is broken and the balance holds, two audits now ship with the game:

* `npm run audit` (`scripts/audit.ts`): a busy bot plays full 20-year games for sixteen countries in Legacy mode and
  eight in Sandbox, every system touched (decisions, agenda, bills, development, campaigns, summits, wars and
  operations). Every week every country is checked: no NaN, no value out of range, no province owned by a dead
  country, no war with a dead side, no event text with "undefined" in it, no broken bill or second operation. Every game
  is saved, loaded and played on; one game is played twice and must come out identical.
* `npm run audit:ui` (`scripts/ui-audit.mjs`): three years into a Legacy game on a desktop, a laptop and a phone screen,
  every tab (yours and a foreign country's), every view switch, every screen and every map mode is opened: no console
  errors, no broken text, no empty panels, no sideways scrolling on the phone.

Final result: 0 errors in 24 twenty-year games, saves round-trip exactly, the game is deterministic, and 0 problems in
the browser sweep. What the audit found on the way, and what changed:

* **An opposition poll said "you at undefined%"** when read after you were back in office. Fixed.
* **You were ousted by your own party the week you won power back.** The rival kept the strength it had built up before
  you fell. A comeback now silences the rival, and a challenge pending when you lose power is dropped.
* **Autocrats were judged by a democracy's polls.** The party rival grew whenever approval was under 45%, so a regime
  starting with high inflation faced a coup every year and a half and almost always lost it. In a regime the bar is now
  34%, and the challenge odds count the inner circle, not the polls. Leaders of Turkey, Egypt and Saudi Arabia went
  from 12-25% of the game in office to about 55%.
* **88% landslides in free elections.** A free vote now flattens out around 70% in a region (a party congress or a
  regime's loyalty count still can be lopsided).
* **Grades were too easy**: the bot earned S in 9 of 16 careers. The bands are now S 1600+, A 1050+, B 650+, C 300+;
  the same bot now earns 2 S, 10 A, 4 B.
* **Sanctions lasted for ever.** An AI only reconsiders the few countries it looks at each month, and sanctions keep
  relations down, so a war's sanctions never lifted (62% of a country's trade for fifteen years). Sanctions imposed in
  play are now reviewed: once the target is no longer an aggressor, no coalition stands against it and its record has
  faded, they lapse in about a year and a half. Sanctions the world starts with are left alone.
* **Wars outlived your government.** Out of office, nobody ran your country's wars, so a popular war went on for eight
  years and wrecked the economy. The government that replaced you now makes peace once the public tires of the war,
  and within about a year in any case.
* **Back-room deals could not be repaid late in a game** (every law a faction wanted was already in force), so every
  deal became a betrayal. A deal now needs a law they still want.

## Round 47: the bill, politics as a fight

Passing a law used to be a button and a percentage. Now a law is a bill (`src/sim/bill.ts`, `src/ui/Bill.tsx`), and a bill
is a fight:

* **A real chamber.** 400 seats split between the six factions in a democracy or a managed parliament; in an autocracy
  the sixty members of the inner circle, weighted by clout. Every faction's members lean yes or no from their mood, what
  the law does to them and whether they are in your government. You see the headcount and the number you need.
* **Moves.** Two to start and one a week (two at most in hand), so every move is a choice. Whip your own (strong with
  partners, weak with anyone else, weaker each time). A sweetener (money for one faction's people, the rest call it
  pork). A back-room deal with a faction's leader (votes that do not fade, and a favour owed: pass a law they want
  within a year or they call it a betrayal). Twisting arms (works, and the more you do it the likelier it leaks into a
  scandal). Water it down (the law does 30% less, its opponents relax, its supporters cool). A sunset clause (it
  expires in four years). Go public (worth as much as your approval, or worse than nothing). Delay the vote. Every
  button shows how many votes it would win before you press it.
* **The opposition.** A named leader (the one you will face at the next election) goes after the faction that is
  easiest to turn, harder when you are unpopular, and may filibuster once. What you won fades a little every week.
* **Vote night.** The clock stops the week before. Then the roll call, faction by faction, with a little uncertainty
  left in it, and the verdict. A law passed from behind is a landmark (capital and approval back); a defeat costs
  approval and stability, and the law cannot come back for half a year.
* **Autocrats** can still decree a law at once (dearer, and the liberals hate it), or win the inner circle first.

Balance, measured with a bot over eight countries: at the start of a game most bills begin above 55% of the seats and
mostly pass on their own; between 48% and 55% doing nothing passes 15-34% of the time and good play 86-100%; between
40% and 48% doing nothing never passes and good play passes about half to nine times in ten, depending on how
popular you are; below 40% even good play passes about one in five.

## Round 46: operations, the war planned

War had fronts, army groups, generals, supply, campaigns (bombing, blockades, offensives) and a war council, but almost
all of it ran by itself. Now you plan named operations (`src/sim/operations.ts`, `src/ui/Operations.tsx`; Military tab,
or the war strip):

* **The objective**, from your real fronts: seize a region, crush an encircled pocket, march on their capital, land
  behind their lines, or hold one of your regions under attack.
* **The plan**: a commander whose speciality fits the job or does not (an Encircler for a pocket, a Logistician for a
  landing or a long push, a Fortress general to hold, a Blitz general for a breakthrough); how much of the army to commit
  (a spearhead, a full army, everything: the rest of the front thins out); when (now, or after four or eight weeks of
  preparation, stronger but with a growing chance the enemy finds out); deception (a feint, radio deception if your
  intelligence services are good enough); support (air cover, worth it only if you own the sky; a barrage).
* **The staff estimate**, as a range: the better your intelligence, the narrower it is. Recalibrated after the war
  engine was reworked (round 50), against simulated operations with the player both stronger and weaker: a stronger
  army's operations read 89-97% and land nearly always; a weaker one's read about 20-27% and land 13-25% of the time.
* **The battle**: while it runs, the objective gets your concentrated force, the plan's bonuses and an operation's tempo
  in the real battle engine (`war.ts`), so the map moves. A couple of weeks in a crisis comes to your desk (the bridge, a
  breakout from the pocket, the gates of the capital, a storm over the beaches, the line bending) and your call changes
  the odds.
* **The end**: taken before the deadline, or a last push decided by the odds and how far the front has come. Success:
  the prize (a pocket destroyed, a beachhead, a capital), war support, a famous general, and its moment on screen.
  Failure: losses, war support, and questions about the general.

## Round 45: summits, diplomacy face to face

Diplomacy had a negotiating table (styles, interests, red lines, terms), but nothing personal: no one remembered you,
you never met anyone, and a "summit" was one button (pay, relations +9). Now (`src/sim/summit.ts`, `src/ui/Summit.tsx`):

* **Ties with every leader**: rapport (do they like you) and trust (do you keep your word), for as long as you both hold
  office. They count at the negotiating table (a factor of their own), pull relations along week by week, and fade a
  little without meetings. A new leader starts from nothing; the history of the old one is kept on the leader card.
* **The leader card** (Diplomacy tab): face, traits, how they negotiate, rapport and trust, promises you made them, and
  the history of your meetings.
* **A summit**: choose where (their capital honours them; a neutral city reassures the cautious; your capital may offend
  the proud) and one or two things to ask for, then three rounds face to face. Each round you choose how to talk:
  personal charm, shared interests, money on the table, plain talk from strength, honouring their nation (an apology
  if you wronged them), or giving your word. How it lands depends on who they are (a merchant wants a price, a proud
  nationalist cannot be bought, a strongman respects strength only from the stronger, a wounded nation needs an
  apology), and the screen tells you before you choose ("likely to land well", "likely to backfire"). The same move twice
  reads as a script. They answer you, in character, never with the same words twice; a mood bar shows the room.
* **The close**: what they sign follows the table's own odds moved by how the room felt; then the press conference
  ("a historic friendship", "frank talks", "we gave nothing away"), each with its own consequences, and the headline.
* **Your word**: promises made at a summit (never to go to war with them, no sanctions, no deals with their rival) are
  watched every week. Kept to the end: trust +20. Broken: trust −45, rapport −30, a grudge, and their allies trust you
  less too.
* **Invitations**: now and then a leader who likes you, or a great power, invites you: within three months the summit
  costs no political capital and starts in a good mood.

## Round 44: an election is a campaign

Before, an election was three pop-up decisions adding points to one number, then a dice roll; even the regions on
election night were invented. Now the last twelve weeks before a vote are fought region by region (`src/sim/campaign.ts`,
`src/ui/Campaign.tsx`).

* **Regions**: the country is split into three to six electoral regions (clusters of its own provinces, weighted by
  population; remote specks join the nearest real region). Each has a lean and cares about six issues in its own
  proportions (jobs, prices, security, corruption, services, pride): the capital about services and corruption, a border
  region about security.
* **Credibility**: your record decides how believable each message is. Promise jobs with unemployment high and the crowd
  laughs; the best message is one a region cares about and you can stand behind.
* **Campaign days**: one a week (three in hand at most), spent in Campaign HQ on a rally (strong, spills into the rest,
  the same crowd tires of you), door to door (smaller, does not wear thin), a TV address (everywhere, costs money) or an
  attack ad (2 in 3 it lands, otherwise it backfires). Each builds momentum, which fades. Every move shows what it would
  do before you commit. Rallies are speeches: your words are quoted on the campaign trail, with the size of the crowd.
* **An opponent who fights back**: every week, in the closest big region, on the issue where your record is weakest.
* **The vote**: each region decides (its lean, the national mood, your campaign there and theirs, a little luck), and
  election night shows your real regions reporting, with your opponent's name. The road back from opposition is a
  campaign too.
* **Pacing**: the game stops and opens Campaign HQ when a campaign begins, and again whenever three campaign days are in
  hand, so twelve weeks are never over in six seconds. A banner over the map shows the race.
* From identical starting points a good campaign beats sitting it out by 7-8 points (Poland 46 -> 53.5, Germany
  49 -> 57); a lazy one (always the capital, always jobs) gains about 2. Tests check the regions, the opponent, the
  count, the comeback campaign, and that a good campaign beats none by more than four points.

## Round 43: development with depth, and no dead end at 100

* **The chips and services dead end is gone.** Expanding them needed technology of 30 + 6 per level, which passes 100
  (where technology stops) at level 12: from there they could never grow again. The requirement now climbs towards 95
  and never reaches it (`workforceNeed` in `src/sim/industry.ts`); higher levels get dearer through their cost instead.
* **Quick investments became Development** (`src/sim/develop.ts`, Economy tab → Build → Development):
  * **Four ladders of named projects**: infrastructure (highways, freight rail, deep-water ports, national fibre,
    high-speed rail, smart grid, smart cities), science (universities, national laboratories, science parks, a defence
    research agency, a biotech cluster, quantum computing, fusion), farms & water (irrigation, cold chain, desalination,
    precision farming, food exporters, vertical farms) and industry (industrial parks, special economic zones,
    vocational training, automation, export credit, robotics). Each rung takes months, costs more than the last and
    does something of its own: ports open trade, fibre makes chips and services cheaper to expand, the laboratories
    speed up research and unlock nuclear power, automation raises output but costs jobs and angers the unions,
    desalination eases water stress but uses power. Some rungs need a rung of another ladder.
  * **The energy mix**: coal (cheap and quick, dirty, reputation −0.8), gas (cheap to build, burns fuel every week at
    the world gas price), nuclear (needs the laboratories; dear and slow, then nearly free; very rarely an incident),
    wind & solar (clean, 70% of rated power until the smart grid) and fusion (the end of the science ladder). A bar
    shows what you make against what you use, by kind, and the yearly fuel bill.
  * **Building capacity**: two projects at a time, a third with freight rail, a fourth with industrial parks.
  * The old instant top-ups stay at the bottom; past 95 they turn into research progress and productivity.

## Round 42: something to do, every year

A bot played 15 and 20-year games and counted the decisions that reached the desk each year. Two dry spells showed up.

* **The situations ran out after about five years.** The director never told a situation twice, so once every one that
  fitted the country had been told, it stopped: decisions fell from 10-13 a year to 4-6. Now each situation remembers
  when it was last opened and comes back about three years later (sooner if nothing else fits), with fresh people and
  places; never-told ones are still preferred. A 20-year Sandbox game as Poland now has 7-19 decisions every year;
  Germany in Legacy 9-19 every year to year 15.
* **Losing office switched the game off.** In opposition or exile almost nothing reached the desk (0-1 decisions a year,
  for up to eight years, until the career ended). Now there are fourteen situations of their own out of power
  (`src/sim/events14.ts`): a leaked envelope that could be a forgery, a minister who wants to defect, a donor whose bill
  comes later, a split in the movement, a general strike, a warrant for your arrest, a foreign power offering help, a
  by-election, shots at your motorcade, a student movement, a memoir, a poll that tempts you to strike early. They move
  your support and the points you carry into the next vote; gambles state their odds. Jordan's run now has 5-7
  decisions a year out of power, and the bot fought its way back into office in year 8 (before, never).
* Tests: every year of a ten-year game brings at least five decisions; the opposition gets at least five of its own in
  two years; every choice out of power runs and keeps support in bounds.

## Round 41: a smooth map on a laptop

Measured on a 1536x864 laptop screen (pixel ratio 1.25): dragging the map ran at 14 fps with frames up to 1.5 s,
zooming at 27 fps. Now 42 fps (worst frame 0.17 s) and 39 fps.

* **The moving map is drawn at reduced resolution** (about a third of the pixels) and redrawn sharp once it rests; mid-drag
  refills come at most every 160 ms.
* **Zooming scales the last terrain picture** instead of painting it again from the 4000-pixel texture at every step
  (each step cost 40-58 ms, now under 1 ms); it is painted sharp at rest.
* **Country shading without per-country clipping and blend modes.** The depth shading clipped each country and blended
  in multiply about 190 times per redraw, the kind of work integrated laptop graphics handle worst; it is now two plain
  soft strokes along all borders and coasts, with nearly the same look.
* **The overlay is skipped while the map moves** when nothing is on it, and the hover highlight is cleared when a drag
  starts (it was redrawn every frame of the drag).
* **Auto graphics also watches dragging and zooming** (before, only frames while the clock ran), and remembers the level
  it stepped down to, so a slow machine is not rediscovered every session. Choosing Auto again starts afresh.

## Round 40: your years, and less lag

* **Every year is kept** (`src/sim/plan.ts`, `src/ui/Record.tsx`). Before, only last year's report card survived and the
  grades showed up only on the 1 January screen. Now each year stores its grade and full report card, who governed
  (leader, term, generation of the dynasty), the numbers as it closed (income per head, growth, approval, stability,
  world rank, debt, army, population, unemployment, inflation), its biggest moments from the news, and any career
  records it set.
* **Your years** (pause menu, the grade strip on the overview, the Legacy dossier and the 1 January screen): the
  grade average, best and worst years, streaks, records, a grade distribution, charts of every number by year (a dotted
  line where the leader changed), and a card for every year with its deltas, moments and report card. With a dynasty
  you can look at one ruler's years at a time. The Legacy chip shows last year's grade.
* **The world growth table**: every year your growth is ranked against every economy on earth ("#3 of 172"); a place
  in the top ten is a record, and the best rank is kept.
* **Records and streaks pay off**: a record year gets its moment on screen; three good years (B or better) in a row
  give political capital +6 and approval +2 (+10 and +3 from five).
* **Less lag.** Measured under a 4x CPU slowdown: the monthly influence pass is cut into pieces (it was one 50-80 ms
  block), autosaves are written over several frames while the clock waits (one 110 ms freeze before), the map overlay is
  no longer redrawn every frame when nothing on it changed, each country's depth shading is cached and only rebuilt when
  its land changes (and skipped for countries a few pixels wide), the base map has a pixel budget on very large
  high-DPI screens, the jolt no longer forces a page re-layout and shakes only for real blows, and automatic graphics
  steps down sooner on a slow machine. Worst frame in peace: 200 ms before, 133 ms after; slow frames down by a quarter.

## Round 39: the game is playable again

Three bugs made most countries unplayable; all three are fixed and guarded by tests.

* **Situations charged a hundred times their price.** Every paid choice in `src/sim/events13.ts` took "0.6% of GDP" as
  0.6 of GDP times the decision factor: a single choice could add 30% of GDP to the debt. Prices in that file are now
  written in percent, as the player reads them, and a test compares what each choice charges with what its label says.
* **One flood choice wiped out infrastructure** (it set a 0-100 value to 1.5), which cut GDP by 20-35% in one step.
  Fixed; a test checks that no choice moves infrastructure by more than six points.
* **A redesigned leader kept the old face.** The portrait image was cached without the chosen look, so the editor seemed
  to do nothing. Fixed; the end-to-end suite now checks that a choice changes the face and that the saved face is used.
* **Smoother map.** While the map is dragged or zoomed it is drawn without its soft shading and coast glow, which are
  added once it rests; the shading itself takes half the passes it did.
* A new test plays four years as four countries and fails if a peaceful one loses more than 12% of its economy.

## Round 38: a pulse

The game now reacts the way a player does: it flinches, holds its breath and celebrates.

* **The screen has a body** (`src/thrill.ts`, `src/ui/Thrill.tsx`). When you are struck (war declared on you, a region
  lost, a missile strike, a coup) the map jolts and the edge of the screen flashes red; a triumph flashes gold. The
  biggest moments (a capital falling, an intervention, a red line, a world crisis, a default, a snap election) take the
  whole screen for under four seconds: black bars close in and the word lands. It never takes a click, and the same word
  is not shown twice in a minute.
* **Danger you can feel.** `dangerOf` reads the state every week: a war going against you, enemy troops on your soil,
  your capital in enemy hands, stability near collapse, a decision in its last weeks, an election too close to call.
  Above a threshold the edge of the map glows and breathes; higher still, you hear a heartbeat that quickens with the
  danger, and a line says why. A decision in its final weeks pulses on the desk.
* **Election night.** An election is no longer a line in the news. The count comes in live: early boxes mislead, the
  lead swings, regions of your own country report one by one, a drum roll under the last ten percent, and only then
  the call. The same seed gives the same night; a click skips the count. The morning paper follows.
* **War on the map.** Fronts glow like embers and breathe with the fighting. Shells fly in arcs and burst where they
  land with a flash, a shock ring, sparks, a fire that burns on and black smoke that drifts; tracers cross the line;
  missile strikes and fallen capitals get a larger blast at the place itself. Effects shrink when the camera is far
  out, so a wide view shows sparks and a close one shows the battle.
* **A map with depth.** Each country is shaded darker towards its own borders and coasts, coasts sit in a band of pale
  shallow water, borders are heavier, the world fills the window, and beyond its edge there is dark water instead of a
  black void.
* **Twenty-two more situations (54 in all)**, most of them with real stakes and real gambles: a hijacked jet on your
  runway, a seventy-two-hour ultimatum, shots at the border, a bank that will not open on Monday, a critic shot in the
  square, a mutinous garrison, a river about to top its dykes, drones over the capital, ransomware in the hospitals, a
  rocket on the pad, a find of rare earths, a televised debate. Where an option is a gamble, the hint gives the odds.
* **Your national story changes from game to game.** The first act is still the trouble of the age, but in about six
  games in ten it is a different trouble that fits the country as it stands (`openingIssue`), and the other three acts
  (the neighbour, the economy, your place in the world) come in one of six orders (`actKind`, `order`). Endings and
  history read the same whatever the order. Other countries keep the classic order.
* Tests: 268 unit tests, plus end-to-end checks for the banner, the jolt and election night.

## Round 37: no two games alike

Played as Jordan, two years brought only five to seven decisions, the same ones in the same order every game, and
nothing in the first five months. Two causes: ordinary events could come at most once every 26 weeks in Legacy (44 in
Sandbox), an over-correction from the decluttering round, and the first world crisis struck in week 70 of every game.

* **The director** (`src/sim/director.ts`) opens every game with a hook that fits the country in its first weeks, then
  starts a new situation every five to eleven weeks: sooner after a quiet spell, later while the desk is full. It never
  tells the same situation twice until the rest have been told, and the order is different with every seed.
* **Thirty-two situations** (`src/sim/events13.ts`), stories over months with two or three stages where your choice
  decides the next: refugees from a war next door, the wells running dry, a rich neighbour's money and the favour it
  buys, smugglers and a border firefight, the IMF and the price of bread, whispers at court, shells from the war next
  door, a gas field and who develops it, a minister's villa, the general strike, an earthquake, a cyber blackout, a
  startup champion, a spy ring, the angry young, a giant factory, the final, an outbreak, a run on the currency, a plot
  against you, a heatwave, trapped miners, hostages abroad, a preacher's sermon, a minority's language, doctors
  leaving, a tycoon with a television channel, whose mobile network, an embassy stormed, a reporter's story, debt for
  nature and a too-popular general. Each fits the countries it makes sense for (no IMF bread riots in Germany, no
  earthquakes in Poland) and happens in one of your own regions, by name.
* Ordinary events come every two to three months again, and the first world crisis comes at a different time in
  every game.
* As Jordan, the first two years now bring 23 to 29 decisions, from the third to sixth week on, in a different order
  in every game.

## Round 36: a legacy that lasts

Played as Legacy, the game started strong and then went flat: the goals stopped renewing, the end of a career was a
paragraph, every year looked the same, and once everything was done there was nothing left that mattered. This round
is about the long game.

* **Goals that never run out.** Objectives used to come from a fixed list, and a strong player emptied it: over a
  forty-year test game there were 186 weeks with no objective at all and 658 with fewer than three. Now, once the fixed
  and path-based objectives are spent, **endless ones** take over (`src/sim/ambitions.ts`, nineteen kinds: growth,
  living standards, the power and economy rankings, research, the army, stability, approval, reputation,
  infrastructure, debt, reserves, jobs, energy, exports, allies, client states, trade deals). Each is sized from where
  your country stands now, and each time you meet one, the next of its kind asks for more and pays more: *Economic
  Miracle*, then *The Second Miracle*, then *A Golden Age*. Over the same forty years there are now always three.
* **Promises that grow with you.** A Legacy term no longer deals the same twenty cards: once a classic promise is
  kept it only comes back as its harder, generated twin, and later terms are dealt mostly generated promises whose
  target is fixed when they are dealt ("grow the economy by 11%", "reach 84% approval", "rise 4 places").
* **Your leader, your face.** On the start screen you design your leader: man or woman, skin, hair and its colour,
  beard, glasses, expression and the age they take office. You can rename or redesign them at any time from the
  dossier (click the portrait), and name your successor yourself.
* **A career end that means something.** The history book is replaced by **the verdict of history**: the grade
  stamped on, an epithet, what history says, written from your actual record (how much richer people became, where the
  country moved in the world, the wars, the promises, the debt, the calm or the anger), the **honours** the nation
  gives you (from a statue in the capital, an airport and your face on the banknotes, down to your portrait quietly
  taken down), and **the country, then and now**: fourteen measures from the day you took office to the day you left.
* **A house, not just a career.** When a career ends and the country still stands, the house goes on. You choose who
  carries it: **your child** (your family name, half your skills, your face: they take your skin and hair), **your
  protégé** (your best minister: a safe pair of hands) or **the party's rising star** (charismatic, untested). You can
  rename them and change their face, then spend the house's **prestige**, earned by every ruler before them, on a head
  start: a famous name, the party machine, a loyal party, an education for power, the family fortune, old friends
  abroad. They take office at once if the house still holds power, or lead the opposition if it does not, and the next
  forty years are theirs. Every ruler's chapter (years, grade, epithet, verdict, the country before and after) is kept
  in the history of the house, in the dossier. Surnames follow the person (Kowalski and Kowalska, Ivanov and Ivanova).
* **Every year a little different.** The State of the Nation now opens with a line on what has changed since you
  took office, and a feature that changes each year: the race for world power (who rose, who fell), the people (every
  faction's mood), the biggest changes since you took office, and on every fifth anniversary the country then and now.
* **Something to strive for late in the game.** **Great Ambitions** open in your third year: *A World Power*, *The
  Prosperous Nation*, *A Sphere of Influence*, *The Frontier of Science*, *Master of the Region*, *A Nation at Peace*.
  Each has three stages over decades; each stage is a moment for the nation, a monument raised in the leader's name
  (the Hall of Nations, the Triumphal Arch, the Century Tower...), a real reward, legacy points and prestige for the
  house. Finish one and choose the next. The desk reminds you when one is open or a stage is close.
* **The higher you rise, the harder they push.** A top-five power is schemed against by its nemesis far more often.
* **The polls tell the truth.** Promises still open on election day are judged in the count (−2.5 each), but the
  forecast used to leave them out: a poll of 53% could become a defeat on the day. The forecast now counts open
  promises as they would be judged if the vote were today, and the result lands within three points of the last poll.
  Measured with a bot that takes its ministers' advice: re-elected in 24 of 39 elections across eight democracies.
* **Checked.** 261 unit tests; three sixty-year Legacy games with a successor chosen at every career end (six to seven
  generations each, no errors, three objectives at all times); the whole path in the browser on desktop and phone
  (design the leader, the yearly feature, a great ambition, the verdict, then and now, the succession, the successor's
  first agenda) with no errors.

## Round 35: war as the main event, rivals who scheme, a challenge every day

* **War takes over when it should, and as much as it should.** Every war of yours is measured the moment it starts,
  on five tiers from a *border clash* to a *war between great powers*: how strong the enemy is, how the strength
  compares, how many nations are in it, nuclear arms, fighting on your soil and land already lost. It is measured
  again every month, so a small war that pulls in a great power escalates on screen. From a limited war up:
  * **The war council** stops the clock. Both sides face each other with their leaders, troops and the share of
    strength on the field, with the reasons for the tier. You choose the **war aim**, **how far to mobilise** (peacetime,
    partial, general or total war: more manpower and fighting power against output, money and calm at home) and the
    **opening strategy** (balanced, lightning offensive, defence in depth, attrition). Strategy can change later for
    political capital; mobilisation can go up or down at any time.
  * **The war never leaves the screen.** A strip at the bottom shows its tier, week, score and war support with a
    button to the war room. The Overview leads with a war panel: phase (opening, grinding, turning, closing),
    casualties, land, exhaustion, mobilisation and strategy, allies and peace terms.
  * **The war tells its story** in chapters that arrive more often the bigger the war: the opening, the home front,
    heavy losses, the tide turning, peace feelers and, after a real war, the aftermath (reconstruction, a memorial,
    veterans). Each has real choices.
  * A great war slows the clock to a speed you can follow, and the score changes to *Great Powers*.
  * Starting in 2024, the wars of 2024 are on: the Russo-Ukrainian War (with Western sponsors sending aid every year)
    and the Gaza War. Nations with a cause to hold on keep fighting while they can.
* **For every action, a reaction.** No country with friends is quietly wiped off the map. Whenever a country is
  attacked, or a war turns against it, the countries that care about it climb a ladder one rung a month as the danger
  grows. **Arms and sanctions** come first. Then a **red line**: a public warning that one step further and they fight,
  which slows the attacker's advance into its homeland and makes the attacker readier for peace. If the line is
  crossed they **intervene**. How much a country cares depends on an alliance, close relations, its sphere, hostility
  to the attacker and **strategic interest**: a great power does not let its rival swallow a country of its own camp,
  so the United States answers for Taiwan and Ukraine as well as for Israel and Japan. How far it goes depends on its
  strength, its other wars and its stability at home. The danger is measured from the homeland lost, the capital, who
  has joined the other side and the balance of strength.
  * A country that started the war is protected only once the war reaches its own soil.
  * A protector does not sign a separate peace while its friend is still in danger, and comes back if it was pulled
    out.
  * Every escalation draws its own answer: when a great power steps in for one side, the other side's patrons climb
    their own ladder.
  * A nuclear power facing destruction warns that it will use every weapon it has: the advance on its homeland all
    but stops and peace becomes very likely.
  * The war panel shows **who steps in** for each side, rung by rung, and how much danger you are in; a great power
    standing behind your enemy raises the war's tier at the council.
  * As the attacker, a red line comes to you as a decision: halt at the line, call their bluff (if they don't act they
    lose face) or seek a ceasefire. As a nuclear power in danger you choose whether to give the warning, appeal to your
    friends or seek terms. As a protector you are asked whether to honour the alliance.
  * Checked: the Israel–Syria war from the last round (Israel was wiped out) now ends in a ceasefire with Israel alive,
    after Russia's red line and intervention for Syria and the American answer for Israel; Taiwan, Poland, Lithuania
    and Georgia are each protected; 15-year world runs stay calm (at most three wars at once, every one ended).
* **Rivals who scheme.** Your nemesis remembers what passed between you (who overtook whom, insults, schemes) and
  every few months works against you: a smear, turning one of your allies, funding your opposition, a border
  incident, a squeeze on your trade. Answer it from your desk. Their cables recall the past; the rival card shows the
  history of the rivalry.
* **More reasons to play again.** A **daily challenge** (a country, three goals and the same world and luck for every
  player that day), **five new scenarios** (Germany *Reinvent the Engine*, Brazil *The Green Superpower*, Indonesia
  *Archipelago Rising*, Vietnam *The Next Tiger*, Egypt *Bread and Bonds*: thirteen in all, plus First Steps), and a
  **share card**: a picture of your scenario result or your year's report card, for the share sheet on phones or a
  download on computers.
* **Feel.** Money spent and actions taken pop up where you clicked; research and industry milestones show on the map;
  the State of the Nation opens with last year's headlines; the stability figure explains itself.
* **Fewer places to look.** Industries, megaprojects and quick investments are one *Build* panel in the Economy tab;
  doctrines and the leader's character moved to the Goals tab, so the Overview is your desk, your war and your country.
* **Music.** Two new pieces (nine in all): *Hold the Line* (tension) and *Great Powers* (the main theme at its heaviest,
  first choice in a war between great powers). New icons for the new scenarios and the daily challenge.
* **Fixes.** Conquering a near-empty land no longer counts as occupying a big population (occupation is weighted by
  people, not by each region's share of its old country): Morocco's unemployment no longer jumped by three points
  after taking Western Sahara. Saves are about 11% smaller. The rival card says *neck and neck* instead of
  *0.0 points ahead*.
* **Checked.** 251 unit tests; a simulated first hour of the daily challenge on desktop and phone (picker, plan,
  decisions, desk, result, share card: no errors); every tab crawled on desktop and phone; the war flow from
  declaration to council to chapters in the browser; frame rate under a 4× slower CPU (46-59 fps once loaded).
* **Known issues.** The seeded 2024 wars still tend to end within one to two years (the larger side wins faster than
  in reality).

## Beta round: onboarding, art, audio, balance, stability

* **Onboarding.** New players are offered **First Steps** on the start screen: a short, easy scenario (Poland,
  2024) with three goals that are the core loop (declare a focus, expand an industry, pass a law). It runs the new
  walkthrough: thirteen steps presented by your **chief of staff** (portrait, progress, a ring on the thing to
  press) that open the right tab, scroll to the right control and move on by themselves once you have done it: plan the
  year, act from your desk, choose research, start an industry, your government, your rivals, start the clock,
  decisions, a neighbour. On phones the card sits on the other half of the screen from what it points at. Every tab
  explains itself once (**first-visit tips**: what it is for and the one thing to do there first).
* **Art.** The game's own engraved icon set (`src/ui/art/Glyphs.tsx`, 50 glyphs on one 24-unit grid) replaces emoji on
  the core screens: the desk, the State of the Nation foci, scenarios, mode cards, factions and coalition, the mission
  card, industries, research branches and (on desktop) the top bar.
* **Audio.** A new synthesised sound engine (`src/audio.ts`): bells by frequency modulation, plucks, thumps, filtered
  noise and detuned chords through two buses (effects and interface) with a compressor and a small room reverb. About
  twenty new sounds: tabs, folds, choices, confirm and refuse, money spent, a law passed, the January bell and the grade
  stamped on the report card, a promise kept or broken, overtaking or being overtaken, a rival's declaration, a
  scenario's victory or defeat, stars. Interface sounds have their own switch and volume. Every sound was rendered in a
  browser and measured: all audible, none clipping.
* **Balance.**
  * AI governments in a fiscal emergency (debt above 140% of GDP and still in deficit) now raise taxes and trim spending
    whatever the mood at home; a defaulter's restructured debt is carried at a capped rate for five years; a default
    comes at 320% of GDP. Over 30-year world runs no country passes 300% of debt any more (it was 565%).
  * The six foci rebalanced after measuring each for ten years (reform was dominant; rearmament now really raises
    military technology; industrial drive and the research push are worth their costs).
  * Every scenario played by a competent bot on two seeds and tuned (Poland top 14, Japan harder, Nigeria top 20,
    India 10 technologies). Argentina and Turkey turn on the inflation spiral, a national challenge, so the desk now
    offers the strongest response to your worst challenge as a one-click fix.
  * Overtakes are a moment only for a new best place in the race (no more fanfare for swapping places back and forth).
* **Stability and tech.** Sixteen countries played for 25 years each by the bot in both modes (no crash, no event
  error), old saves load and play on, save/load is deterministic across a new year, the desk is computed once a week
  (and after each action) instead of every frame. Six new tests (240 in all), new end-to-end checks for a first-time
  player (banner, walkthrough, tips).

## Round 34: a desk, a year, rivals and endings

Fewer, sharper choices and a clear thing to do every minute:

* **Your desk** (top of the Overview): one list of everything that wants you now, most pressing first:
  emergencies, coalition demands with their deadlines, your promise for the year, idle research and industry, capital
  piling up, opportunities. Every item has **one "Do it" button with the price on it** (`src/sim/fixes.ts`: the single
  action that delivers each coalition demand, from passing a law to recruiting the troops or raising a budget line).
  Objectives in the Goals tab and on the mission card get the same priced buttons at every difficulty.
* **The State of the Nation** (`src/sim/plan.ts`, `src/ui/YearPlan.tsx`): every 1 January the clock stops for last
  year's report card (graded S–F against the country's own normal: growth, order, approval, world power, debt, what
  was delivered, the promise), your rivals, and two decisions:
  * a **national focus** (`src/sim/focus.ts`): six options, each much stronger in one area and paying for it
    elsewhere (e.g. research push: research +35%, industry 15% dearer, the army sulks). It hooks into research points,
    industry costs and build times, influence gains, the doctrine effects (productivity, stability, army costs,
    offence, defence, treaty acceptance, reputation), faction moods, law costs and approval. One mid-year change costs
    15 capital;
  * a **promise**: one of your objectives. Kept within the year: +12 capital, +3 approval. Broken: −4 approval.
  Good years pay capital; a disastrous one costs approval. The record of grades builds up year by year. The pause can
  be switched off in Settings.
* **Rivals as characters** (`src/sim/rivals.ts`, `src/ui/tabs/Rivals.tsx`): the leader of the nation just above you in
  the power race (or the one hunting you at the top) and your nemesis, with portraits, their focus, their latest words
  and a head-to-head on eight measures. They declare a focus every January (often answering yours: rearm and your
  nemesis rearms), the nemesis courts your client states, and every overtake either way is big news with a reward or
  a sting and a message from the leader concerned.
* **Scenarios** (`src/sim/scenarios.ts`, `src/ui/Scenario.tsx`): a third mode on the start screen. Eight curated
  challenges (Poland: The Eagle Rises; Argentina: Never Again; Turkey: The Bridge Between Worlds; Ukraine: Survive and
  Rebuild; India: The Next Superpower; Japan: The Comeback; Saudi Arabia: Beyond Oil; Nigeria: Africa's Giant), each
  with a deadline and three goals (one star each; reached once, held for a year, or judged on the last day). A clock
  and stars in the top bar, the goals on top of the Overview and the Goals tab, a result screen with your score and a
  best kept per scenario.
* **Consolidation**: sections can fold (their title is a button, the choice is remembered). The Overview leads with
  the mission, the desk and the rivals; the detail (sectors, why stability moves, trade partners, histories,
  doctrines, national character) and the less-used parts of the Economy, Military, Diplomacy and Politics tabs start
  folded.
* **Design**: glowing desk cards by urgency with shimmering brass buttons, rival cards with portraits and VS bars, a
  cinematic State of the Nation with a stamped grade seal, focus cards with their pros and cons, popping stars on the
  scenario result; all of it in the war-room theme on desktop and laid out for one-handed use on phones.

Checked with 8 new simulation tests (234 in all), new end-to-end checks (the January plan, scenarios), a bot playing
four countries for 15 years each through every January, save/load determinism across a new year, and the UI crawler
on desktop and phone.

## QA round: what a deep check found and fixed

A bot played 15 countries for 16–25 years each (doing a bit of everything: research, industry, influence, laws,
treaties, courses, wars, random answers to every decision), a crawler opened every tab and drawer on desktop and
phone after up to 25 years, and the new code was reviewed. Fixed:

- **A crash that depended on load order**: the decision tables were assembled while modules were still loading in a
  cycle, so loading the game in another order (e.g. a save first) crashed. The list is now built on first use and the
  shared helpers are hoisted; every module was checked loading first.
- **Austerity spirals**: the automatic fiscal rule could double VAT and cut services in a poor, restless country until
  it collapsed for good (Chad sat at stability 0 for 16 years). It now waits out slumps and unrest, never raises a tax
  more than five points above its start, and does not cut services while the country is unsettled; unrest also costs
  output a little less steeply.
- **Elections decided by one bad week**: the growth figure people see (and vote on) was a week-to-week reading that
  swung from −7% to +5% inside a year. It is now smoothed over about half a year, weighs less in approval, and world
  crises come about half as often.
- **Opposition that always won**: rallies stacked without limit (support reached 78%). Campaigning now adds at most ten
  points on top of the government's record and fades; the rival government is judged from the day it took office.
- **Spheres flickering in and out every month**, and gains made by your own spending never announced: a sphere now
  holds on a smaller lead than it takes to win one, and news compares against last month.
- **Coalitions**: the demand record survives a change of government, you return to office with a fresh coalition,
  "keep it" demands (no war, low inflation, jobs) can be issued, partners only walk out once their patience is gone,
  faction demands no longer duplicate the coalition's, and uprisings are rarer.
- **Code review**: the research ministry could make your either-or choice for you; the camp-leadership course could
  vanish (with its cost) if alignment drifted; abandoning a course reset the ten-year lock; "Run on security" always
  won; resigning in a leadership challenge skipped the term's write-up; industry investment noise was shared between
  sectors; the migration law's research bonus never applied.
- **Layout**: long cost notes in buttons overflowed late-game panels; the new controls are easier to tap on phones.

## Round 33: depth that never runs out

Players said everything maxed out (economy, military), politics and diplomacy felt pointless, courses just pointed
back where you came from, and Legacy felt like Sandbox with a name and rigged polls. This round adds four open-ended
races and rebuilds Legacy:

- **Research** (new tab, `research.ts`): five ladders (industry, energy, digital, society, defence) of ten named
  technologies each, with either-or choices on rungs 3, 6 and 9, then endless frontier research. Every country
  researches; knowledge others already hold is cheaper, so leading is expensive and following cheap. What counts is
  your distance to the world's frontier: close it and output gains on the world, fall behind and it loses ground; the
  first to master a technology earns a fading innovator's premium. Defence rungs make your forces stronger than an
  enemy a rung below. Levers: the education budget, crash grants, industrial espionage.
- **Industries and world markets** (Economy tab, `industry.ts`): eight sectors, each with a world price that follows
  supply and demand (plus booms and gluts), a world ranking and a share. Investment programmes add capacity, each level
  dearer; advanced sectors need research and energy. Each level pays off in output and in its own way (food, energy,
  technology, cheaper weapons, tax collection, export earnings). Every country builds, so the yardstick is the world.
- **Influence and spheres** (Diplomacy tab, Spheres map mode, `influence.ts`): powers hold influence in every country
  through trade, alliances, size and money; investment, aid, arms deals, culture and backing a party buy more. The
  country where you clearly lead joins your sphere: it votes with you in the Assembly, accepts your treaties more
  readily, drifts toward your camp, pays you a dividend and adds to your world power. The great powers compete for
  clients all game long.
- **Coalition government** (Politics tab, `coalition.ts`): your majority rests on partners who each hold you to a
  concrete demand with a deadline (a law, a budget line, a number). Deliver for capital and loyalty; miss twice and
  they walk out. A minority government passes laws less easily, earns less capital, loses approval and faces
  confidence votes. Regimes have pillars instead, and losing two endangers the leader.
- **Legacy as its own game** (`persona.ts`, `events11.ts`): your leader ages, has health and four skills (charisma,
  administration, diplomacy, command) that grow with what you actually do and pay off; a party rival grows while you
  are unpopular and can challenge you; fourteen career deeds; a three-step campaign (theme, the televised debate, the
  final push); scandals, health scares, an attempt on your life; a successor who can carry on after you. Polls are fair
  and fully explained: growth is judged against the country's own normal, and a steady government polls about even.
  In opposition no government decisions reach you, and you have more ways to fight back.
- **Courses**: a country firmly in a camp can now *lead* it (summit, carry the load, win the neighbours, take the
  lead), and a turn just completed cannot be reversed for ten years.
- **Objectives** now also come from research, industries and influence, so they never run dry.

## Round 32: smoothness again

The detailed map from round 30 made every full redraw of the map slow (it stroked every border on Earth at full
detail, even when you were zoomed in on one country), and round 31's armies kept the map redrawing even when the
game was paused. Now:

- the map only draws the borders that are on screen, with simplified lines when zoomed out (redraws are 2 to 4 times
  faster; the long freezes while panning, zooming or when land changes hands are mostly gone);
- your army groups are drawn once into small images and copied each frame, and nothing animates while paused;
- the hovered country's outline is built once instead of every frame, and artillery effects are lighter.

## Round 31: less noise, a race to win, better-looking armies
* **The race for world power is the point of the game.** Every nation is ranked by power: its economy (45%), its
  army (35%) and its influence (20%: reputation and allies), as shares of the world's. Your rank is the first thing in
  the top bar, with the country just above you and how close you are to passing it; the mission card shows your next
  milestone (the top 50, 20, 10, 5, 3, first). Each milestone you reach is a moment with a reward (reputation,
  stability, political capital). Hold first place for five years and you win: the new default victory, and you can
  play on. The World → Rankings table opens on Power.
* **Far less noise.** In two minutes of play there used to be 77 pop-up messages, 28 notice cards and a breaking-news
  banner about the world every few seconds; now it is 14, 10 and only news about you. Toasts are only for what
  happens to you (war, land won or lost, peace, danger), two at most, never a stream. Breaking banners are only for
  you and wars next door, and go after five seconds. One notice at a time (offers, the year in review); foreign
  leaders' messages wait in their dossier instead of popping up; the world's reactions are one line ("3 back you · 2
  against you") that opens on click. Decisions come about half as often: crisis stories two and a half years apart,
  faction demands about every year and a half, cabinet quarrels every three years, and no more than one offer from
  another country waiting at a time.
* **A cleaner screen (desktop).** The top bar shows the race, political capital, treasury, GDP and stability (debt,
  inflation and GDP per head are in the Economy tab). The cabinet is a list of faces and loyalty; a minister's report
  opens when you click them. The mission card is the race and three short objectives.
* **Armies redesigned.** Every army on the map is a round medallion in its country's colour with a helmet (infantry)
  or a tank (armour), a ring that shows its strength (green, amber, red), a gold rim for yours and a red one for the
  enemy, and its size on a tab underneath (they replace the small NATO boxes). Your own army groups glide from region
  to region instead of jumping, carry a numbered pennant that flutters as they march, and their orders are drawn as a
  curved path of marching chevrons to a pulsing target.

## Round 30: a detailed map, wars that mean something, a world that answers
* **2,804 regions instead of 1,224, built around real towns and named after them.** Each country is divided around
  its real cities (Natural Earth's 7,300 populated places): Poland is Warsaw, Katowice, Łódź, Gdańsk, Wrocław,
  Poznań, Lublin and ten more, not "West Poland II"; Ukraine is Kyiv, Kharkiv, Odessa, Lviv... Crowded countries get
  small regions, empty Siberia and the Sahara big ones. A region's weight (its share of the people, the economy and
  what a war is fought over) follows its towns' population, so Moscow outweighs a Siberian district many times its
  size. Land without a town takes its name from its neighbour and its ground ("Kutaisi Highlands", "Batumi Coast").
* **Winding borders.** Borders between regions follow smooth, irregular lines like real ones instead of the straight
  edges of a Voronoi diagram, and country outlines come from Natural Earth's detailed 1:10m borders, simplified along
  shared arcs so neighbours always meet exactly.
* **Old saves still load.** A save from the old map is laid onto the new one region by region (owners, occupation,
  buildings, resistance and capitals follow the ground; fronts re-form within a week).
* **Wars that take time and end for a reason.** A country is now taken region by region (Poland against Belarus:
  four years, twelve battles, from Brest to Minsk to Mahilyow), fronts are wider, and supply comes from regional
  depots spread across a country instead of a few big cities. A war against you never just stops: if a coup or a
  collapse hits the enemy, its new rulers send you a peace offer with land and say why. If your own government is
  collapsing, you decide (sue for peace, martial law, a government of national unity) instead of a dice roll ending
  every war.
* **Nobody watches a friend be swallowed.** When a country has lost its capital or a third of its land, a strong friend
  that is not already fighting may enter the war to save it, whoever started it (an ally first; China will not fight
  Russia for Kazakhstan). If you are that friend, you are asked.
* **The world answers you.** Going to war, being attacked, taking a capital, losing ground, making peace, a crackdown at
  home, reforms, a default, a nuclear programme or a broken treaty: the leaders who matter (your rival, your allies,
  the great powers, the other side's friends and neighbours) each say what they think in their own words, in
  proportion to how they feel about you and the other side, and relations move. Your own press and public answer too
  ("Poll: 58% back the war", "Students march: not in our name"). On the desktop each round is one card with the
  leaders' portraits; on every device it is in the news.
* **Objectives that never run out and follow the way you play.** Your path is read from what you have actually done
  (the Conqueror, the Strongman, the Reformer, the Trader, the Peacemaker or the Builder) and new objectives are made
  for it from the world as it is: the next economy to overtake, the army to outgun, the big power to win over, the
  ally to sign, the market to open, the feud to end, the enemy to defeat, the land to take back, the region to
  dominate. A war puts its objective first. When the fixed objectives are done, generated ones carry on for ever.
  The mission card shows your path, why, and an ambition that follows it ("Make Russia the master of Eurasia").
* **The story notices your direction.** When your path settles (half a year as a conqueror, a strongman, a reformer, a
  trader or a peacemaker), a turning-point decision asks what kind of nation you are making, with real effects:
  proclaim a greater nation or offer a grand peace; more powers for the police or free elections; a new
  constitution; a trading bloc of your own; a permanent seat in world diplomacy.
* **Captured land changes hands visibly.** The old owner's colour holds the region while the conqueror's sweeps across
  it from the side the attack came from, behind a bright leading edge (it used to flash over a region that had
  already changed colour).
* **Rules rescaled to the finer map** so history keeps its pace: about as many breakaways as before, and two
  established nations (Italy and Switzerland, Germany and the Netherlands) no longer merge in the first century and a
  half. An AI country waits six years before attacking the same neighbour again.
* **Performance:** about the same as before on a CPU slowed to a quarter (11 fps during a war at top speed, 8 while
  panning; 60 fps paused), 41–48 ms per simulated week headless.

## Round 29: less boring, and a world that makes sense
Found by playing headless games as Poland, Brazil, the United States and Nigeria for 15 years and reading every
headline, decision, message and number the player sees.
* **The music no longer stops.** It used to play once and go silent for good: a cancelled track was taken for a
  refusal to play, and changes of mood cut tracks off mid-load. Now a watchdog keeps a track playing at all times,
  moves on when one ends or fails, waits a few seconds before following a new mood, never repeats a track twice in a
  row, and its fades work in a background tab. The 2021 pandemic no longer makes the score tense.
* **Wars need a cause.** AI countries used to attack anyone weaker ("Vietnam declares war on Laos", "Turkey on
  Jordan"). Now there has to be a claim, a feud, a grudge, a plan aimed at the target or a case made at home, and
  never against a friend. War breaks out at flashpoints (Taiwan, Georgia, Guyana, Western Sahara, Algeria and
  Morocco): 4–5 wars in 15 years instead of 20–24. Great powers arm the victim; they arm an aggressor only if it is a close friend
  fighting a declared enemy (no more Germany arming Turkey against Jordan).
* **Clubs keep their identity.** BRICS no longer fills up with France, Germany, Canada and Vanuatu: a non-aligned
  club takes countries that sit near its members, not the other camp's loyalists or micro-states, and members of a
  customs union (the EU) join no other trade bloc and do not found rival ones. **Joining takes years:** a country
  applies (it is in the news), waits (about ten years for the EU, two for a club, one for an alliance) and then the
  members vote. No more Norway and the UK joining the EU in 2021 and 2022.
* **The map is settled at the start and loosens with time.** In the first decades new nations are born and unions
  formed about a third as often (a stable, well-run state like Canada almost never loses a region; a failing one
  does); after a century or two history moves twice as fast as it did. Empires earn their titles by holding other
  peoples for fifteen years, not after one war. No more "North South Sudan".
* **Messages fit the relationship.** A strongman who likes you no longer writes "Do not test us"; offers sound as
  warm as relations really are; grievances are told in the right voice ("imposed sanctions on us", not "on it");
  "the old enmity" only where there is one; the generals name your real rival, not China for Poland.
* **Numbers that make sense.** Unemployment starts from each country's real rate (the US at 3.9%, Spain at 11.8%, South
  Africa at 32%) and moves with the business cycle instead of sitting flat for decades. Governments no longer hoard
  trillions in cash while they owe money: a surplus beyond a working buffer repays debt. Decision texts say
  "shrinking 0.9% a year", not "growing -0.9%", and "Gains 10 political capital", not "Costs -10".
* **Something to play for, always on screen (desktop).** A mission card tops your country's panel: the nation's
  ambition ("Make Poland a leading power of Europe"), the act of its story you are in and what comes next, and your
  three current objectives with progress bars, rewards and a one-click "Do it" or "Go".
* **Faster.** The clock runs twice as fast at every speed (a year in 26 seconds at Normal), and a new game starts
  at Normal instead of Slow.
* **Less to read (desktop).** Long decisions show their first lines with "More…" for the rest; ministers' briefings
  stay at two lines until you open them; the budget rule's notices are one line.
* **Tested over 500 years** (a headless game from 2021): the first decades stay close to the world we know (4% of
  the land changed hands by 2070); by 2519, 76 nations had been born and 3 restored, 41 unions formed, a third of the
  world's land had changed hands, and 234 nations stood (199 at the start). A slow leak in the birth rate that let
  the United States reach a billion people is fixed: family policy nudges births but no longer compounds for
  centuries, and the world's population levels off near 11.5 billion.

## Round 28: centuries of history, and a 2021 start
Play for decades or for a thousand years: the map changes the way it always has.
* **New nations are born.** Big countries crack along their far edges in hard times (a lost war, years of turmoil, a
  weak centre): the Russian Far East, Xinjiang or the Amazon can become a republic, named after its main city or
  region ("Republic of Hotan", "West Canada", "Free State of Santarém"). A hard-line parent may fight a war of
  independence instead of letting go.
* **Old nations rise again.** A country swallowed by a neighbour comes back under its own name when its conqueror
  weakens; an empire in deep crisis loses all its unintegrated conquests at once.
* **Empires and unions.** A country that rules many peoples takes an imperial title ("Empire of Ethiopia",
  "Commonwealth of India") and drops it when they are gone; close allies that have long been alike unite, as equals
  under a new name ("Lithuania-Latvia Union") or with the smaller joining the larger. Big old nations rarely do.
* **Assimilation.** Conquered land governed well for about fifty years comes to see itself as part of the country
  that holds it.
* **Your country too:** if one of your regions wants to leave you decide (let it go, a referendum, autonomy, or a
  crackdown that may start a war of independence); a close ally may propose a union.
* **World → History** lists every nation born, restored, united, renamed and fallen; a country's header says where
  it came from ("Founded in 2087, breaking away from Brazil").
* **The long run is sane now.** Before this round, a 300-year game ended with 2.3 trillion people and Guyana worth
  $46 quadrillion trillion. Now: booms fade into convergence (the poorest catch up fastest, the richest grow about
  1% a year), birth rates fall with the demographic transition so the population levels off, and money is shown in
  the dollars of the year you started.
* **Tested over a thousand years** (a headless game from 2021 to 3017): 121 nations were born and 15 restored, 70 unions
  formed, 31 nations were conquered; half of the world's land changed hands and 235 nations stood at the end (199 at
  the start). Population follows the UN path (about 9.3 billion by 2046, a peak near 10–11 billion, then level), each
  country starting from its real growth rate. No broken numbers; the save stays under 5 MB.
* **A "Centuries" speed** (key 5) runs as fast as your computer allows.
* **Start in 2021 (the new default) or 2024.** 2021 is the world before the wars: Ukraine at peace and at peacetime
  strength, Finland and Sweden outside NATO, BRICS still five members, the West's rivals not yet its declared
  adversaries, economies in the dollars of 2021, the pandemic's last wave fading.

## Round 27: deep QA (what was quietly breaking the world)
Found by long automated games (20 years, many countries and seeds) and by playing the opening as a new player.
* **No more debt death spirals:** 17 AI countries used to end with debts of 400–13,000% of GDP at 40% interest. A
  country that can no longer pay now defaults and restructures to a level it can carry; rates are capped at 25%.
* **No more collapsing economies:** fragile states used to shrink 40–80% a year because output followed every swing
  in stability. Output now follows stability over months, and productivity wrecked by war or turmoil recovers toward
  its normal path.
* **Inflation no longer makes countries rich:** prices are in dollars, so a high-inflation currency loses value;
  Turkey or Iran no longer grow tenfold in dollars in 15 years.
* **Every game is different:** leaders' tempers vary from game to game, and the real 2024 security guarantees exist
  (the US for Taiwan, the main NATO powers for Kosovo). Before, China invaded Taiwan in 7 of 10 games and Serbia
  attacked Kosovo in 7 of 10; now the opening crises vary from game to game.
* **Wars end sensibly:** peace treaties only hand over land next to the winner and never the loser's capital (before,
  a peace could hand Russia the capitals of Sweden and Finland at once); capitals are much harder to storm; great
  powers arm a country fighting off an invasion at real-world scale, so Kyiv does not always fall.
* **Interface:** pop-up news no longer covers an open decision; each offer quotes its own covering note and offers
  have more varied wording; war odds and troop numbers in plain words ("their defence is about 3 times your
  attack", "1.2 million troops"); the year in review disappears after a quarter; a full political capital bar says
  so and points to where to spend it.

## Round 26: what players expect from a Steam game
* **Save slots:** named saves, rotating autosaves (every 1–24 months, keep 1–10), F5 quick save / F9 quick load,
  Continue on the main menu, export and import; old saves move over by themselves.
* **Settings with tabs:** Game, Display (fullscreen, interface size, map graphics, fewer animations, autosave), Sound
  (master, music, effects, quieter while paused, mute in the background) and **Controls: every key can be rebound**.
* **A pause menu** (Esc): resume, save, load, settings, how to play, replay the walkthrough, quit.
* **A first-game walkthrough** that points at the real interface and waits for you to try things; skip or replay it.
* **Crash handling:** an error pauses the game instead of breaking it; a crash screen offers a rescue save, carry on
  or back to the menu, and a report you can copy (the desktop app also writes it to a log file).
* **An original score:** seven pieces (main theme, three for peace, one for tension, two for war) that crossfade as
  the world changes; the main theme returns in the war music. They are generated in code (`tools/music/`), so they are
  free to ship. Replace them with your own: see `public/music/README.md`.
* **Fixes:** developing economies no longer grow implausibly fast (India ~7.7% a year instead of 9%, Nigeria ~3%
  instead of 7%); the decision list no longer covers the clock; breaking news no longer covers offers; a leader's
  covering note is no longer shown twice; the war room says "too early to tell" in a war's first weeks.

## Round 25: deeper war, countries that differ, trade as a weapon
* **War campaigns** (war room): general offensive (+25% attack, +40% losses, war support rides on the result), strategic bombing of factories, power grid or cities (scaled by air superiority; bombing cities kills civilians and costs reputation and relations), naval blockade (stacks on the automatic one; the target's trading partners resent it) and defence in depth (+25% defence, −40% attack). AI countries choose campaigns by how their war goes (`campaigns.ts`).
* **Occupation and resistance** (`occupation.ts`): every conquered region has a resistance level driven by the homeland still fighting, partisans, hatred between the nations, integration and the occupier's policy. Resistance slows integration, kills garrison troops every week and can become an uprising that returns the region to its homeland. Three occupation policies: hearts and minds (costly, +50% integration), garrison and curfew, iron fist (fast suppression, but resentment builds and pushes resistance back up; reprisals cost reputation and civilian lives and leave grudges).
* **Peace conference** (`peaceterms.ts`): on top of the borders, demand reparations (2% of GDP a year for five years, paid monthly and shown in the ledger), demilitarisation (ten years: defence budget capped at 1.2% of GDP, border forts razed, no war against you), leaving alliances, a friendly government (regime change: new leader, orientation and alliance) or a formal apology. Each demand adds to what the other side needs; the conference shows willingness against what you ask. AI victors demand them too.
* **National character** (`character.ts`): 13 traits (petro-state, breadbasket, energy importer, ageing society, youth bulge, frontline state, island, landlocked, silicon shield, mineral giant, financial hub, remittance economy, tourist magnet, continental power) with real rule changes, and 14 kinds of national challenges with real-world local names (insurgencies, cartels, pension time bombs, inflation spirals, corruption, coal, water, inequality, brain drain, property bubbles, debt overhangs, climate disasters, migration pressure, life under sanctions) in about 150 country cases. Severity drifts with each country's situation; three responses per challenge, each with a cost and a side effect. Baselines are calibrated so 2024 matches real data: getting worse hurts, solving helps.
* **Trade as a weapon** (`trade.ts`): chips and critical minerals join energy and food as strategic goods, with real producer shares (Taiwan about 40% of chips, China most refined minerals). A cut-off country loses productivity and military technology; a war that hits a producer sends world prices up (a war over Taiwan is a world chip crisis) and high prices pay producers. Export bans (any of the four goods) and tariffs (trade shrinks on both sides; targets hit back) for the player and the AI. A business cycle with visible warning signs and a recession risk that can bring the next recession early.
* **Play-test and fixes:** bots played 10-year games as six countries in three styles, before and after. Passive play now differs from active play because challenges worsen when ignored. The rate of AI trade wars was tuned down (from about 19 to about 7 in five years). AI countries are less effective at their own challenges, so the world's problems persist. Small countries no longer launch offensives they cannot win, and casualty figures under 1,000 are no longer printed as "0,000". The monthly trade calculation takes about 0.9 ms and runs in its own slice of the week.

## Round 24: depth and smoothness
* **Smoother late game:** when land changes hands, only the rectangle around it is repainted (about 4 ms instead of 90 ms for a full map redraw; pixel-identical); autosave writes in idle time. Late game at the top speed: 59–60 fps with no frame over 50 ms on a normal CPU, worst frame 100 ms on a CPU slowed to half speed (it was 350–450 ms).
* **Negotiating styles:** ten in all, now with the Royal Court, the Swing State and the Wounded Nation. New terms: a cheap loan (repaid weekly over about five years), discounted energy supplies, backing their cause against their rival.
* **Reconciliation, deeper:** more gestures (scholarships, a joint memorial for the dead of an old war), their requests (do it within 12 weeks and it counts double; ignore it and trust falls), incidents you answer yourself (keep talking, retaliate, demand an apology), a summit agenda (peace pact, normal trade, settle the old quarrel), and a fifth stage: a treaty of friendship that makes the détente permanent and ends the rivalry.
* **Constitutions:** six constitutional laws (federal constitution, independent central bank, term limits, presidential system, ceremonial crown, council of guardians) and a new regime path, rule of the clerics, that makes a theocracy. Each has real effects: law costs, inflation, borrowing rates, the wear of power, capital income, how democracies see you.

## Round 23: deeper, fairer, clearer
* **Money that works:** one-off decisions cost half what their tables say (and the real price is shown in money); a **fiscal rule** (on by default) has the finance minister close up to 0.4% of GDP of the deficit gap each quarter; **levers** to raise money, each with a price and a cooldown: sell state companies (each sale yields less), a spending review, a tax enforcement drive, a cheap loan from a friendly power, an oil & gas concession.
* **Political capital you can earn:** about 25–45 a year, plus +2 per treaty (+4 alliances) and +6 per objective; levers to build it: address the nation, hand out favours, call in a favour from a happy faction, silence the opposition (not in a democracy).
* **Negotiating styles:** the Merchant, National Pride, Security First, the True Believer, the Strongman, Answers to Voters, the Pragmatist. Each values terms differently and has its own patience and opening line. New terms: a state visit, a formal apology, pulling troops back, a discounted arms sale.
* **Reconciliation:** back channel → confidence-building gestures → summit → a two-year détente. Hardliners may sabotage it; a war ends it.
* **Changing the system:** five paths (full democracy, political opening, emergency rule, restore the crown, one-party state), three paid steps each, each with a real risk.
* **The war room:** military casualties per side, civilian deaths, refugees, a chart of casualties and war score over time, every country involved, the fronts, the war's story. Past wars keep their record.
* **Concrete words:** leader messages quote real numbers and grudges; every storyline act opens with a briefing in figures; objectives name the best partner and the odds, and new objectives appear for pressing problems (a deficit, an angry faction, a bitter enemy, laws to pass).
* **Smoother:** portraits are cached images, the selection highlight moved off the base map, heavy panels are cached, the date formatter no longer uses the slow locale API.

## People, not just numbers
* **Faces for everyone:** every head of state, minister and general has a procedurally drawn portrait (skin tone and hair typical of the region, age, glasses, beards, suits, uniforms with ribbons and peaked caps) and a name that fits the country (Polish ministers are Tomasz Zieliński and Małgorzata Wiśniewska, Russian ones Volkov and Volkova). All names are fictional combinations.
* **Your cabinet:** Finance, Foreign Affairs, Defence and Interior ministers, each with a trait (Technocrat, Populist, Hardliner, Reformer, Loyalist, Ambitious, Fixer, Old Soldier, Charismatic), 1–5 stars of skill that change real numbers (productivity, treaty acceptance, combat power, stability), and loyalty that follows your popularity. They brief you every week with concrete figures ("a deficit of $24B a year; debt reaches 61% by July 2026"), present each decision and recommend an answer. Scandals, plots, Treasury-vs-generals budget fights and public resignations happen; reshuffle from three candidates or win a minister over. In Legacy, a divided cabinet costs you votes.
* **Diplomatic cables:** foreign leaders answer what you do (treaties, refusals, sanctions, war, peace) in their own voice, coloured by their traits; rivals send the occasional threat, friends a kind word. Reply warmly or firmly. Offers show the leader, their pitch, what the treaty gives you and how the world would react.

## A world that can realign
* **Camps that move:** every country has an orientation from the Eastern camp to the Western camp. It drifts with the company it keeps (allies, partners, friends), with bandwagoning when one camp is clearly winning or collapsing, and with its form of government. A dead zone and a slow rate keep it realistic: realignments take years and need a push. The West's view of its adversaries fades as they lean West and keep the peace, and hardens when they fight Western-leaning states.
* **Organisations are live:** NATO, the EU, the CSTO, the Arab League and BRICS start as in 2024. Members leave when they no longer belong; organisations dissolve when too few remain; outsiders apply and members vote (each vote and its reason is shown); great powers found new pacts and forums; defence pacts bind members with alliance treaties. An alliance whose leading power collapses loses credibility and its members hedge.
* **Regimes change:** revolutions, coups, emergency rule and free elections change a country's form of government and with it who trusts it. The player can face both choices.
* **Your foreign policy:** once a year, turn toward the West or the East or declare non-alignment (political capital, relations shift, the old guard may push back). Apply to or leave any organisation, or found your own. Russia's national path includes a Reset: the Thaw, Open for Business, Free Elections and a European Partnership.
* **Two ways to play, each its own:** in Sandbox you are the nation itself (no elections, no personal leader; your storyline can be switched off). In Legacy you are one person: you pick your style (Hawk, Dove, Reformer, Strongman ...), foreign leaders react to it, your personal record follows you out of office and back in (the country gets a partial fresh start abroad while you are out), and your storyline's chapters follow your terms. Every new game is its own world (a fresh seed; replay or share one with `?seed=12345`).
* **A world of minds, not scripts:** every foreign leader has an agenda (security, expansion, wealth, prestige, ideology), a stance on alliances and a camp they prefer, and comes to power on the public mood (war weariness, the cost of allies, the economy, fear, humiliation). Each government pursues a long-term aim for years (revenge, claims, deterrence, regional dominance, the bomb, joining or leaving a bloc, founding one, containing a troublemaker, growth) and drops it when it stalls. Alliance membership is a running cost-benefit sum: a big member that carries too much threatens to leave, partners pay more or it walks. Every leader judges your record (wars, conquests, broken promises, loyalty, crackdowns, reforms, aid, defaults, the bomb) through their own agenda, and it shows in deals, votes, sanctions, coalitions, war and what they say to you.
* **Turning points, not scripts:** any country can change sides, Russia, China and Iran included, but only through a chain of causes: crisis (defeat, economic collapse, sanctions) → the regime cracks → a leader who breaks with the old line → a thaw (the courted camp warms, the old one cools) → and a possible hardliner backlash that reverses it. Western countries can turn away the same way. Leaders' economic instincts (reform, trade, tariffs, cronyism, dogma) shape growth year by year, and over-borrowed countries can hit debt crises.
* **National storylines for every country:** all 199 countries have a storyline written from their real situation (their defining problem, their rival, what their economy lives on, their ambition). Four acts arrive as decisions when events make them urgent (the problem flares up, your rival moves, the economy turns, the world shifts): Act I sets your road (reformer, iron hand or pragmatist), Act II pits you against your rival with an option only your road has, Act III shapes the economy, Act IV can start a change of course. The ending is named by the road and the economy you chose; years later a new chapter opens, built from where you stand then (debt, inflation, war damage, sanctions, unrest). AI countries play theirs by character. The Goals tab shows your chapter, choices and the endings in reach.
* **Change course, as a story:** every country can set out to turn West, turn East, take a third way or lead its region: four or five steps written for its situation (who leads each camp, which organisation might take it, its neighbours), with national flavour for the countries where the choice is most charged (Turkey, India, Ukraine, Iran, Saudi Arabia, China, the US, Pakistan, Serbia, Kazakhstan ...). Steps cost political capital and time, move orientation and friendships, stir factions, and the camp you leave pushes back (a phone call, sanctions). The finale is a membership vote or a new organisation you name. AI countries change course too, rarely and for a reason (a new regime, a dangerous neighbour, the pull of their friends).
* **Alliances evolve:** ties deepen or fray; clubs add mutual-defence clauses when a common threat appears; regional blocs merge or absorb smaller ones; quarrelling blocs split. New blocs get realistic, varied names; you name your own and can rename it.
* **History sticks:** years of goodwill or enmity settle into a long memory that outlasts the news cycle.

## What keeps it busy
* **Choices with consequences:** pay off strikers and other unions want the same; cover up a scandal and the cover-up can unravel a year later; take the investor's money and the strings show up; admit refugees and integration becomes the issue; reinforce a border and they answer in kind. Follow-ups say which choice of yours led to them. Factions remember how you answered their last demand.
* **A treasury you can read:** annual revenue, spending (services, defence, interest) and balance kept apart from the cash in hand and the debt; how long the cash lasts; one-click ways to balance the budget with their side effects; a ledger of one-off costs and automatic borrowing; and every cost button showing how much comes from the treasury and how much is borrowed.
* **Crisis arcs** now also include an outbreak, a heatwave blackout and a leaked-files scandal.
* **Decision events** (about 5 a year, drawn from 140+ kinds): strikes, energy shocks, border incidents, research breakthroughs, disasters, scandals, investment offers, refugees, central-bank calls, coup plots, trade delegations, arms deals, harvest failures, tax demands, allies asking for help, resource discoveries and many more. Each choice has real costs and effects; each card says what happens if you let it lapse and when.
* **A living world:** AI countries have disasters, strikes, coups, booms and border clashes that show up in a live **news ticker**; they declare wars, sign peace, offer you treaties, sanction aggressors and call allies.
* **Objectives:** ten optional goals (grow GDP, open markets, build infrastructure, climb the rankings, win your first conquest ...) that pay out immediately.
* **Covert operations:** gather intelligence, influence, steal technology, sabotage, incite unrest; success depends on the intelligence gap.
* **Active war play:** per-region offensives with progress bars and troop counts, air strikes, calling allies, total mobilisation, war economy, manual or automatic targeting.
* **Supply lines and encirclement:** every army is fed from supply hubs (capital, big cities, 📦 supply-hub buildings, open ports). Pushing deep, through mountains or freshly conquered land, stretches the line; cut a region off and its defenders fight at half strength. Supply lines, convoys and ENCIRCLED pockets are drawn on the map.
* **Generals:** every army at war has named (fictional) commanders with a trait (Blitz, Fortress, Logistician, Encircler, Gunner, Inspiring) and 1–5 stars earned in battle. They lead offensives, show on the army counters and in battle reports, get promoted, and can be killed in action. Recruit, reassign or retire yours in the Military tab.
* **Special operations:** naval invasions (a new front from the sea), airborne assaults (paratroopers up to three regions behind the lines) and, when your land is occupied, partisans who wreck the occupier's supply lines and stop integration.
* **On the desktop:** a world map at night with your country in daylight and plain text on it (rounds 69 and 70), a procedurally generated **coat of arms** for every country (shield shape, heraldic division, charge and a crest that reflects its government), breaking news as a newspaper flash, and in "Beautiful" graphics: glowing shell bursts with sparks, shock rings and drifting smoke, aircraft with contrails and navigation lights, light pulses running down offensive arrows, army counters that glide with the front, and a burst of colour when a region falls. The phone layout keeps its own compact design.
* **Big moments:** a WAR card when a war involving you starts (both sides, troops, power, war support), a VICTORY / DEFEAT / PEACE card when it ends (duration, casualties, regions), a war history, a war diary, captured regions swept in the conqueror's colour with a glowing new border and a planted flag, floating callouts on the map (CAPTURED, ENCIRCLED, AIR STRIKE ...), war drums, fanfares and distant artillery.
* **War support:** the public's backing for each war rises with victories and an invaded homeland and falls with casualties, a long war and hardship. It changes army morale, stability and how soon a government wants peace; run propaganda, sell war bonds or censor the press to manage it.
* **Conquest you can see:** captured regions flash, are hatched in the original owner's colours until integrated, borders re-draw instantly, armies and battle pulses are drawn on the map, regions have names ("North-East Poland").

## How to play

1. **Pick a mode** (Sandbox or Legacy), your control level and **a country** on the start-screen map (or search 190+ countries). Set difficulty, starting economic
   conditions (historical / crisis / prosperous), AI aggression, defensive alliances on/off, and a victory condition.
2. **Read the map.** Click/tap a country to inspect it; drag to pan, wheel or pinch to zoom. Map modes: Political,
   Relations, Wealth, Power, Stability. Your territory has a gold outline; enemies are red, allies blue.
3. **Run your country** with the side panel (bottom sheet on phones):
   * **Overview** — advisor alerts, key stats, history charts.
   * **Economy** — *why* the economy is growing or shrinking (growth-contribution bars + plain-language summary),
     fiscal position, tax and spending sliders, instant projects (factories, infrastructure, power, farms, R&D),
     borrowing / repaying / printing money, trade and resource balances.
   * **Military** — forces, readiness, logistics, intelligence, exhaustion; budget and procurement mix; recruit,
     demobilise, buy equipment; offensive commitment and manual or automatic targeting; peace talks. At war it also
     shows the **home front** (war support, why it moves, propaganda / war bonds / censorship) and **supply lines**
     (supply per offensive, encircled pockets, a one-tap "build a supply hub here" suggestion).
   * **Diplomacy** — relations breakdown, the **negotiating table** (what they want, red lines, your leverage, terms
     you can add, the odds with every factor, counteroffers and patience), sanctions and embargoes, war declaration
     (with an odds estimate), pending offers from AI countries.
4. **Control time** with the clock (bottom-left on desktop, top-left on phones). Space = pause, 1–4 = speed, + / − zoom,
   Esc = menu, F5 / F9 = quick save / load (all keys can be changed in Settings → Controls).
   The game pauses automatically when someone declares war on you, and two weeks before an urgent decision would
   lapse. While a decision, a menu or the negotiating table is open, the clock holds. Each can be switched off in
   settings. Autosave runs every 6 months of game time by default (Settings → Display).

## Architecture

```
src/
  data/countryData.ts      baseline country table (REAL, approximate) + blocs, rivalries, claims
  data/generated/world.json  build-time province geometry (from scripts/build-map.ts)
  sim/                     pure, deterministic TypeScript — no React, no DOM
    types.ts  state shapes        init.ts    calibrates every country from the baseline
    economy.ts   production, fiscal, trade, prices, stability, growth explanation
    military.ts  force strength, upkeep, procurement, readiness
    war.ts       declaration, alliance calls, fronts & combat, blockade/air war, peace, province transfer
    diplomacy.ts treaties, sanctions, offers      relations.ts  relation model + treaty/war queries
    ai.ts        personalities, economic policy, diplomacy, war and peace decisions
    actions.ts   every player/AI action (immediate effect)     tick.ts   one-week step, victory, instability
    modes.ts     game modes, control levels, autopilot, world starts
    legacy.ts    Legacy career: terms, elections, opposition, score     agenda.ts  agenda cards
    armies.ts    the player's army groups: orders, objectives, hold bonus
    cabinet.ts   the player's ministers: traits, skill, loyalty, scandals, reshuffles   events4.ts  cabinet events
    cables.ts    messages from foreign leaders     names.ts  national name banks
    domestic.ts  factions, political capital, laws, parliament    arcs.ts + events5.ts  crisis arcs, demands, uprisings
    nations.ts   national paths       wargoals.ts + events6.ts  war aims, weapons programmes, war stories
    coalitions.ts  aggression, coalitions, great powers taking sides
    save.ts      JSON save/load                   rng.ts    seeded PRNG stored in the save
  map/            geometry.ts (Path2D, runtime border unions, picking)  renderer.ts (canvas)  MapView.tsx
  state/store.ts  clock/speeds, selection, toasts, autosave — the only bridge between sim and React
  ui/             TopBar, TimeControls, SidePanel + tabs, Drawers (world / menu / settings / peace), StartScreen
scripts/          map build pipeline, headless simulators, e2e smoke test
tests/sim.test.ts
```

Separation of concerns: geography (`world.json`, `map/`) knows nothing about the economy; the simulation never
touches the DOM or the map renderer; React only reads from the store. The whole game state is plain JSON, and all
randomness comes from a seeded generator whose state is saved — **the same seed and actions always give the same
world**, and a save resumes identically (both are tested).

### Map rendering (`src/map/renderer.ts`)
On the desktop the map is drawn by `src/map/night.ts` (round 69: the world at night, your country in daylight). The phone's map is in the
style of a grand-strategy atlas. All of it is Canvas 2D:
- **Painted terrain**: a 4000×2080 texture (`src/data/generated/terrain.webp`, ~480 KB) made from Natural Earth's land-cover raster with shaded relief and its sea-floor relief, reprojected into the game's projection and masked with the game's own coastlines, so mountains, deserts, forests, ice and continental shelves show through.
- **Translucent national colours** over the terrain (hand-picked for about 50 well-known countries, generated for the rest), occupied land hatched in the original owner's colour.
- **Real geography**: rivers (more appear as you zoom), lakes, about 1,250 cities and 2,600 towns, sea and ocean names; regions are named after their real capital or largest town (Warsaw, Kraków, Lviv ...).
- **Desktop interface** (`src/desktop.css`, `src/ui/art/`): all desktop styling lives in one stylesheet behind a `min-width: 901px` media query; coats of arms are SVG generated from each country's id (`Emblem.tsx`); battle effects for Beautiful graphics are in `src/map/fx.ts` (pre-rendered glow and smoke sprites, additive blending).
- **Lit coastlines, dashed region lines, heavy national borders**; curved, letter-spaced serif country names that follow each country's shape (Cinzel), italic sea names (Cormorant Garamond).
- **War**: contested regions are split (visually) into small cells that fall to the attacker one by one as the offensive progresses, so the front visibly creeps forward or is pushed back instead of whole regions flipping at once (`src/map/battlefield.ts`). A glowing red line shows where the fighting is, with artillery flashes and smoke, aircraft when one side rules the skies, broad offensive arrows, and NATO-style army counters (divisions, infantry/armour symbol, strength bar) that slide forward with the front. Garrison counters show where your and your enemies' idle troops stand. Click a ⚔ marker for the **battle report** (`src/sim/battle.ts`): forces, odds, ground taken, an ETA, losses, every modifier (terrain, fortresses, air superiority, intelligence, amphibious landing, equipment and tech, nuclear deterrence, doctrines) and actions (air strike, make it a priority, dig in, call allies, negotiate).

Performance: the simulation runs each week in small slices inside a few milliseconds per frame (`tickSlices` in `tick.ts`; the result is identical to running the week at once), so drawing never waits for the world; battles live on their own canvas moved by CSS and only small effects animate per frame; graphics adapt automatically (Settings → Graphics: Auto / Beautiful / Balanced / Fast) when frames run slow. Country and city names live on their own canvas layer (a conquest repaints colours and borders without redrawing every name; names catch up a moment later in a separate frame), outlines and frontlines are drawn into the cached layer, the terrain has its own oversized cache that is just shifted while you pan (redrawn only on zoom), unit counters are cached as sprites, the battle layer is rebuilt at most ~3 times a second at high speed, and the AI's first leaders are chosen when the game is created, battles are cached per week and only the animated bits are drawn per frame, conquests batch their redraws, panels refresh at a steady rate while the clock runs, and the backing resolution is capped at 1.5x on touch screens. `node scripts/perf-browser.mjs 4` measures frame rates with the CPU slowed 4x.

The static layer is drawn once into the visible canvas and moved with a GPU-composited CSS transform while you pan or zoom (eased zoom, inertia), then re-rendered crisply when the view settles or territory changes. National borders are precomputed shared boundary runs between provinces, stroked when their two sides have different owners. Labels, fronts and effects go on a light overlay canvas.

Rebuilding the map assets (only needed if you change the geography; outputs are committed): download the Natural Earth files listed at the top of `scripts/build-terrain.py` and `scripts/build-features.ts` into one folder, then run `npm run build:map`, `npx tsx scripts/build-features.ts <folder>` and `python3 scripts/build-terrain.py <folder>`.

### Geography pipeline (`scripts/build-map.ts`)
Natural Earth admin-0 (1:10m, via `world-atlas`, public domain), simplified along the topology's shared arcs →
Natural Earth projection → per-country seeds at the capital and the largest well-spaced real towns (Natural Earth
1:10m populated places), filled out in empty land and relaxed toward even sizes → Voronoi cells whose edges are
given a smooth, deterministic meander (bounded so borders never cross) → **clipped to the real border**
(polygon-clipping) → each region named after its town and weighted by its towns' population → province adjacency
from shared boundary segments (exact matches, then geometry for the rest). `src/data/generated/oldmap.json` maps the
old 1,224-region map onto the new one so old saves load. Overseas dependencies (Greenland, Puerto Rico, Hong Kong …) become
overseas provinces of their parent; disputed or partly recognised entities (Taiwan, Kosovo, Palestine, Western
Sahara …) are separate actors. At runtime, each owner's border is the *union* of its provinces, recomputed
when territory changes hands.

### The economy (`economy.ts`) — one tick = one week
Nothing is random. Each country has a calibrated production function:

```
Real GDP target  Y* = A · K^0.35 · L^0.65 · infraF · energyF · tradeF · stabilityF · taxF · warF
```
`K` industrial capital (private investment ∝ confidence & corporate tax, plus state industrial policy), `L`
workforce (population × participation − unemployment − soldiers), `A` productivity (country trend + education/R&D).
Output converges to `Y*` over a few months; nominal GDP = real × price level. On top of that:

* **Fiscal:** revenue = GDP × collection efficiency × (0.50·income + 0.20·corporate + 0.55·VAT rates); spending =
  services + infrastructure + industry + education + military + intelligence + interest. Deficits are borrowed;
  interest depends on debt, inflation and stability; extreme debt → default and haircut.
* **Trade-offs:** effective tax rates above efficient levels reduce output; underfunded infrastructure decays;
  low social spending erodes stability; high military spending strains the budget; printing money creates inflation.
* **Energy & food:** each country's domestic production vs demand; shortfalls are imported at world prices unless
  sanctioned or blockaded; unmet demand cuts output / population. World prices respond to global scarcity.
* **Trade:** agreements raise a country's trade index, sanctions and war cut it; exports/imports include resource flows.
* **Inflation, unemployment, stability, population, technology** are all derived from the above (no free-floating numbers).
* The **Economy tab explains itself:** annualised log-contributions of capital, labour, productivity, infrastructure,
  energy, trade, stability, taxes and war to the current growth rate, plus current "drags" on output.

### Military & war (`military.ts`, `war.ts`)
Strength = troops × equipment quality × technology × readiness (+ air and naval power), not a bare headcount.
War is resolved per contested province each week:

* attacker power = committed troops × quality × tech × readiness × **supply** × air support × intel edge × amphibious
  penalty × **morale** (war support);
* defender power = field troops reinforced where pressure is highest × fortification × **terrain** × capital bonus ×
  morale × 0.55 if the region is **encircled**;
* **supply** (`supply.ts`): each week every country at war runs a shortest-path search from its hubs (capital, its
  largest home cities, supply-hub buildings, and coasts while not blockaded) over its own, allied and co-belligerent
  land. A step costs distance × terrain, ×1.8 through land conquered recently. Front supply = 1.08 − 0.5·(path /
  reach)^1.4 (25–100%) × logistics capacity (infrastructure, tech, blockade, war economy). Own land no hub can reach
  and that touches the enemy is a **pocket**: its defenders fight at 55%, bleed troops and fall faster;
* **war support** (`warsupport.ts`, 0–100%, normal 60%): starts high for defenders (rally round the flag), lower
  for unprovoked aggressors; weekly drivers are casualties (democracies feel them most, defenders half as much),
  war length, an invaded homeland, war score, inflation/blockade/bombing and unrest, plus one-off swings from battles
  won and lost. It sets morale (×0.85–1.10), adds exhaustion and costs stability when low, and enters every peace
  evaluation;
* progress = f(ln(attack/defence)); a province changes hands at 100% and takes its population and output with it;
  conquered land has to be integrated (unrest) and is remembered as belonging to its original owner;
* air superiority bombs infrastructure; naval superiority blockades trade; nuclear powers brake invasions;
* casualties, devastation and territorial loss build **war exhaustion**, which forces peace or political upheaval.

Peace talks offer ceasefire, restoring borders, territorial demands/concessions, or total surrender; the other side
evaluates exhaustion, war score, losses and the size of the demand and explains its answer.

### Diplomacy & AI (`diplomacy.ts`, `ai.ts`)
Relations = historic/bloc baseline + treaties + dynamic memory (aggression, sanctions, broken pacts). Treaties: trade,
non-aggression, defensive alliance (can be switched off for a faster sandbox), military cooperation; plus sanctions
and embargoes. Every AI has a personality (aggression, expansion, trade, ideology, caution) and periodically weighs
its economy, threats, relations, logistics, allies, nuclear deterrence and claims. It sets taxes and budgets,
mobilises, proposes treaties (to you as offers), sanctions aggressors, declares war only when the odds and desire
justify it, and makes peace. AIs do **not** automatically target the player; difficulty only tilts the odds.

### World politics: deals ripple (`politics.ts`)
Every treaty, sanction, guarantee, war and annexation is passed through a ripple model: allies of both sides, rivals,
blocs and the World Assembly react (relations shift, AI countries may cancel treaties with an offended partner,
hostile blocs raise their threat level). Before you confirm a deal the diplomacy tab previews who will be pleased or
angry. Other systems: blocs (map mode), counter-blocs, Assembly resolutions with votes, guarantees, mediation,
ultimatums, "honour your alliance?" decisions, buildings (fortresses, bases, ports…) that change hands in conquest,
~60 situational events with cooldowns and follow-ups, and rotating objectives (3 active at a time) with an advisor.

### Action layer: things that happen *to* you and things you *do* (`projects.ts`, `crises.ts`, `unrest.ts`, `rival.ts`, `trophies.ts`, `events3.ts`)
- **Decisions never block the game.** They wait in an inbox on the map, with a countdown; ignored ones lapse with a consequence
  (an ultimatum you ignore may turn into war). Pausing for decisions is an option in Settings. At most a few decisions a year, never
  the same one twice in a row.
- **Breaking news**: world-shaking events (a capital falling, armies at the gates, a country wiped off the map, a rebirth, a crisis, a
  trophy) get a banner, a sound and an expanding ring on the map. Battles have names and casualty counts. Sound is synthesised and can be muted.
- **Megaprojects**: space programme, nuclear deterrent, fortress belt, cyber command, power grid, rail, AI initiative, carrier fleet,
  education, green revolution. Funded weekly, years to build, spectacular payoff. The AI builds them too.
- **World crises** (recession, pandemic, energy shock, harvest failure, new cold war, tech boom) hit every economy for months and give you a
  response decision.
- **Independence movements**: conquered land rises up when the occupier is unstable; a dead country can be reborn.
- **A named rival** who spies, masses troops, courts your allies and grabs headlines; a "Right now" panel compares you with them.
- **Trophies** and a **year in review** card.
- **National doctrines**: three standing choices (economy, military, foreign policy), each with plain-number upsides and downsides; reforms cost money and can be done once a year.
- **Explanations everywhere**: relations show a line-by-line "why they feel this way"; AI war declarations state their reason; front cards show odds, losses and an ETA; a "Coming up" list (elections, Assembly vote, project completions, decision deadlines).
- **Leaders, goals and memory** (`leaders.ts`): every AI country has a (fictional) named leader with two traits (Hawk, Dove, Nationalist, Mercantilist ...) that change how it behaves; they succeed one another through elections, palace coups or death. Each country has a long-term goal (win back lost land, press claims, deter a neighbour, break sanctions ...) and a memory of wrongs done to it that fades over years and feeds revenge.
- **Goals tab** (`src/ui/tabs/GoalsTab.tsx`, `src/ui/guides.ts`): 40 objectives (three active, never handed out already complete) with how-to tips, plus a country check-up (growth, budget, debt, inflation, jobs, energy, food, stability, infrastructure, army vs threats, readiness, forts, allies, trade, reputation, sanctions). Guidance depends on difficulty: Easy gives full explanations and one-tap fixes, Normal gives status lights, tips and one top priority, Hard gives none (the Overview advisor follows the same rule).
- **Political calendar**: an election (or, in a one-party state, a leadership congress) every four years.

## Data provenance — real vs generated
* **Real (approximate, rounded, ~2023–24):** population, nominal GDP, military spending share, active troops,
  government type, nuclear status, capitals, debt ratios, rivalries and bloc membership. These come from the
  author's recollection of IMF/World Bank/SIPRI/IISS-range figures and are meant as a *game baseline, not a
  citation*; rows marked `E` in `src/data/countryData.ts` are rough game estimates.
* **Game-generated:** everything derived — capital stock, productivity, tech and infrastructure levels, tax-rate
  split, equipment stocks, resource balances, terrain ruggedness, provinces and their weights, AI personalities.
* Map data: Natural Earth (public domain) — borders, the NE1 land-cover/relief and sea-floor relief rasters, rivers, lakes, populated places and marine area names. The game starts at peace in 2024 (no scripted wars or events).
* Portraits (`src/ui/art/faces/`): painted for this game with an image generator; none of the people exist. Numbers 199 and up, and everything in
  `old/`, were made from those paintings with image processing: the face of one person with the hair and clothes of another, a head on a painted
  uniform, and hair and skin aged after an older person of the same region, and the proportions changed until nobody looked like anybody else.
* Fonts: Cinzel, Cormorant Garamond, Barlow and Barlow Condensed via Fontsource (SIL Open Font License), embedded in the build.
* Leaders are fictional: names are generated, not real people.

## Status vs. the roadmap
| Stage | Status |
| --- | --- |
| 1 — vertical slice (map, stats, budget, clock, military, war, territory, responsive UI) | ✅ done and tested |
| 2 — trade, diplomacy, AI, alliances, peace talks | ✅ done |
| 3 — richer economy, logistics, population, technology | ✅ first version (resource markets, trade index, intel fog, tech/R&D; no tech tree) |
| 4 — save/load, balancing, tests, performance, mobile polish | ✅ saves/autosave/export, 120 unit tests + e2e smoke test, ~13 ms/tick for the whole world; balance is a first pass |

## Known limitations / ideas for next iterations
* Provinces are coarse (656); microstates are a single province, so one capture annexes them. Rebel/secession states,
  puppets and vassals are not modelled; unrest causes upheaval and forced ceasefires instead.
* Combat is abstract by design (no unit-level tactics); nuclear weapons act as deterrence only (never used).
* Balance needs playtesting: AI war frequency, peace-time attrition and long-run (30+ year) GDP trajectories are tuned lightly.
* Ideas: tech tree, multi-front alliance coalitions, per-province buildings, historical event packs, richer news,
  per-country flags, sound, a service worker for offline play.

## Licence
Code: see `LICENSE`. Map data: Natural Earth (public domain) via `world-atlas` (ISC).
