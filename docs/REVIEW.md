# Game review, round 6

A full review of Sadovoye made while building the story, with what was found, what was done, and what is still weak. "Checked" means that it was run; nothing here is taken on trust.

## How it was checked

- A bot played every mission from start to end, the 19 new ones with each of up to three answers to every question, and reached all three endings. One mission, "Cash in Transit", it cannot do, because it jumps between points and wrecks the jeep; the simulated driver below completes that chase with each choice.
- A simulated driver with ordinary controls played the chases, the convoys, the smooth ride, the bus and the race.
- Failing, being arrested, leaving a mission, a taxi shift, sleeping and shopping were each played on their own. Saves from the 38-mission version were loaded at several points and keep their place.
- All 1,777 story lines were transcribed by speech recognition and compared with the script.
- Every lane of every road was scanned at the width of a car, for obstacles, for steps, and for places with nothing to drive on.
- The simulation takes the same time per step as before the new missions (about 2 ms here).

## Found and fixed

| Problem | What was done |
| --- | --- |
| **Your own car was a wreck after three or four knocks**, which ended any chase | Small knocks cost nothing, larger ones much less, and a crash alone can no longer finish off your car |
| **Ten bridge carriageways had no road surface over the water**, including one side of the Garden Ring. Cars drove on nothing, and you fell into the river | The map was rebuilt with the missing decks |
| Chases were lost in the first half minute if you started slowly | A target slows down when it is far ahead, and you have longer to catch up |
| The police arrested you during a race for bumping a rival | Police leave set pieces alone; they still come when the story calls them |
| Traffic made chases a lottery | Drivers ahead pull aside; rivals keep to their own line; a wedged car works itself free |
| Calm cars waited for ever behind an obstacle | They lose patience and go round |
| Story rooms sometimes took the wrong shape, such as a bank scene in a lobby | Every story address now always has its own room |
| A few names were pronounced wrongly | Recorded again |
| A rare traffic error could stop the game at a lane change | Guarded |
| **31 roads were blocked** by a fence, a kiosk or a solid archway | Fences and kiosks no longer stand in driving lanes; roads that end in a wall are out of the GPS and the traffic |
| **Bumps where bridges meet the street**, some of them as high as a kerbstone and more | 159 joints now slope down to the road |
| A mission could wait for ever if a passenger died | It fails cleanly and goes back to the last checkpoint |
| A car that you had pinned against a wall counted as getting away | Boxed in, it gives up |
| Losing the police after the cash robbery sent you back to the start of the chase | There is a checkpoint once you have the bags |

## New in round 6

- 19 missions and a new act: 57 in five acts, about 1,780 voiced lines, 16 new voices.
- Less lag: smaller draw work, no stutter at doors, gentler loading, a better automatic quality setting.

## New in round 5

- The first 38 missions, three endings, about 1,000 voiced lines.
- Taxi shifts with 12 voiced passengers, a garage where you buy cars, sleeping at home, saving.
- Faces that speak, blink, smile and frown.
- Interiors that you walk into from the street without a loading screen: flats, shops, cafés, bars, a bank, a police station, a clinic, a club, offices, hostels, warehouses.

## Still weak

- **The frame rate on a real laptop is not measured.** The development machine has no graphics card. The game measures itself and lowers its settings when it has to, but only playing it can tell.
- **Voices are synthetic.** They are clear and each person has their own, but an actor would do the big scenes better.
- **Length.** The campaign is long, but how long depends on how you drive. Seven to nine hours is an estimate from line lengths and distances; nobody has played it with a clock.
- Grass is flat, and streets close to you are quieter than the centre of a real Moscow evening.
- Not every door opens. Those that do show a prompt when you stand in front of them.
