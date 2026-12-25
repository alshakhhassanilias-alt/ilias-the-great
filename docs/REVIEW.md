# Game review, round 8: the final version, 1.8.0

The third full review of Sadovoye. The aim this time was depth: more to find, more people to talk to, and a last look for bugs. "Checked" means that it was run. The findings of earlier rounds are at the end.

## How it was checked

- **All 59 missions** were played from start to end by a bot, three times, with different choices. "Cash in Transit" cannot be done by jumping between points, so a simulated driver with ordinary controls played it, together with the hardest parts of six other missions.
- **All eleven side stories, all 24 passengers**, every keypad code, the contacts and the last tape's reward were run as well.
- **All 3,182 spoken lines** were compared with the recordings, and none is missing. The new recordings were transcribed by speech recognition, and everything it doubted was read by eye: only Russian names and numbers.
- **On real Windows.** Every push builds the app on a Windows machine, installs it, plays the opening, restarts it and checks that progress survives.
- Old save files with and without the new missions, a save kept in a Claude account (newer, older, missing, no answer), arrest, sleep, shops, phone, pause menu, random play in snow and clear weather.
- **Speed**, against the version before, at four places: the picture costs 2 to 4 percent more, and the game's own work under half a millisecond more.

## Found and fixed

| Problem | What was done |
| --- | --- |
| **The finale could fail for nothing.** The rule "do not leave the phone" stayed on after the phone was finished, so driving off to chase Savin failed you once. The same mistake was possible after the armoured van and after towing the van | What can go wrong in one part of a mission ends with that part |
| "You left the phone behind" came without a warning | "Go back to the phone" and a marker appear well before |
| **When a save was loaded, the camera stood inside the house** and looked out through the door | It looks along the street |
| The Kremlin glowed flat red at night, and its spruces were round balls | Soft pools of light on the wall, and proper cone-shaped spruces |
| Snow lay in hard patches, and people wore T-shirts in it | Even snow, winter coats and hats, breath in the cold |
| Windows were flat pictures of light | Lit rooms with depth behind the glass |
| One character in a new mission had no voice | Recorded; a check now compares every line with the recordings |

## New in round 8

- **Two story missions**: "Subjunctive" in Act IV and "First Customer" in Act V. The second changes the epilogue.
- **Eleven side stories** with strangers, three chance meetings, and twelve new passengers with their own conversations.
- **Fifteen lost cassettes** recorded by Lyosha, with a reward for the whole set, and twelve cats.
- **A phone worth opening**: contacts you can ring, news that follows the story, a keypad with secret codes, and payphones in the street.
- **A progress page and awards**, and parts for your taxi.
- **Easter eggs.** Some hints: be on a tram line at the right minute of the night, be on Red Square at midnight, listen to the birds, and try the numbers that people mention.
- Pigeons and crows, New Year trees, snowmen, new street conversations.
- **Progress in your Claude account.** The browser version on Claude keeps a private copy there, so it follows you to another computer.

## Still weak

- **The frame rate on your laptop is not measured.** The machines used here have no graphics card. The game measures itself and lowers its settings when it has to, but only playing it can tell.
- **The app is not signed.** A certificate costs money every year, so Windows warns about an unknown publisher the first time.
- **Voices are synthetic.** They are clear and each person has their own, but an actor would do the big scenes better.
- **Nobody has played it from start to end.** Bots prove that every mission can be finished, not that it is fun or fair.
- **The Windows app does not share progress with the browser by itself.** Use *Settings, Copy my progress* in one and *Paste progress* in the other.

## Earlier rounds

- Round 7: the Windows app, police that you can escape, spare copies of every save, recovery after a graphics reset, "Skip this part", bridge lane lines, the city from the air, real grass.
- Round 6: 19 more missions and a fifth act, cars that survive knocks, 31 blocked roads cleared, 159 bridge joints smoothed, fairer chases, less lag.
- Round 5: the voiced story, interiors without loading screens, taxi shifts, garage, saving, ten missing bridge decks.
