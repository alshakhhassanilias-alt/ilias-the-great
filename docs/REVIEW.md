# Game review, round 7

A second full review of Sadovoye, made while turning it into a Windows app: what was found, what was done, and what is still weak. "Checked" means that it was run; nothing here is taken on trust. The findings of earlier rounds are at the end.

## How it was checked

- **On real Windows.** Every push builds the app on a Windows machine, starts it, plays the opening, pauses, quits and restarts it, checks that progress survives (also when the browser part is wiped), then does the same with the installed copy, and removes it again.
- **All 57 missions** were played from start to end by a bot. "Cash in Transit" cannot be done by jumping between points, so a simulated driver with ordinary controls played it. The same driver played the chases and getaways most affected by this round's changes.
- **The police** were measured: a simulated player ran from them by car and on foot, at one to four stars, in several parts of the city.
- **Every lane of every road** was scanned for obstacles, and for railings between it and the rest of the road.
- The car that waits at each of the 41 story places was put there and driven off.
- A long trip across the city: memory stays level, no errors. Thousands of simulated seconds of random play: no errors.
- Graphics driver resets, broken save files, arrest, leaving a mission, taxi shift, sleep, shops, phone.

## Found and fixed

| Problem | What was done |
| --- | --- |
| **You could not get away from the police.** In 23 tries nobody escaped: they always knew where you were, their own ramming counted as your crime, and they opened fire at low stars | They have to see you. When they lose you they search around the last place they saw you, a blue circle on the map; stay out of it and the stars go. One and two stars mean arrest, not bullets, unless you are armed. At three stars most escapes work; four is meant to be hard |
| **Police on foot stopped 44 metres behind you for ever**, or stayed in the car when you were in a park | They get out, run, stop to fire, tire after half a minute, and catch you if you stand still |
| **A graphics driver reset left a black screen with music** | The game says what happened, starts again by itself and keeps your progress; after repeated resets it lowers the graphics |
| **A damaged save file lost everything** | There is always a spare copy, and the app keeps six older ones on disk |
| **Traffic drove along the median and through the railings** on 30 bridge roads | Those lanes are closed; the next one keeps clear of the railing |
| **Almost no bridge had lane lines**, and their asphalt was all cracks | Every bridge has lines, and the same surface as the streets |
| **From the air, the city ended in a blue sea**, with empty fields near the edge of view | The districts beyond the map show in the haze, and the whole city is drawn when you are high up |
| Your taxi could appear inside a parked car and be stuck, for example in "Line B" | Nothing is parked where a story car stands |
| A mission you could not do blocked the story | After three failures there is "Skip this part"; each failed try also brings fewer police |
| Full screen, quitting and a frame limit were missing | In the settings, plus "Steady 30" for a weaker laptop |
| Clicking back into the game was not explained | A hint appears when the mouse is free |
| The ending spoke of the wrong number of years | Corrected |

## New in round 7

- **The Windows app**, with an installer and a portable version. Works offline, full screen, saves in files.
- Move your progress between the browser and the app: *Settings, Copy my progress* in one, *Paste progress* in the other.
- Lawns with real grass blades that move in the wind and bend under your feet. They are the first thing the automatic quality switches off.

## Still weak

- **The frame rate on your laptop is not measured.** The machines used here have no graphics card. The game measures itself and lowers its settings when it has to, but only playing it can tell.
- **The app is not signed.** A certificate costs money every year, so Windows warns about an unknown publisher the first time.
- **Voices are synthetic.** They are clear and each person has their own, but an actor would do the big scenes better.
- **Length.** Seven to nine hours is an estimate from line lengths and distances; nobody has played it with a clock.
- People do not change into winter clothes when it snows.

## Earlier rounds

- Round 6: 19 more missions and a fifth act, cars that survive knocks, 31 blocked roads cleared, 159 bridge joints smoothed, fairer chases, less lag.
- Round 5: the voiced story, interiors without loading screens, taxi shifts, garage, saving, ten missing bridge decks.
