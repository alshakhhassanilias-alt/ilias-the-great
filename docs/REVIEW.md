# Game review, round 10: music, 1.10.0

The verdict after 1.9.0: six tracks, nothing in the missions, silent and boring. It was true: the radio was four little tunes played by a synthesiser, and everything else was wind and engines.

| Problem | Now |
| --- | --- |
| **Synthetic radio** | Eight stations with real recordings by real musicians: phonk and trap, drum and bass and techno, rock and metal, Russian rap, synthwave, Russian pop, folk and classics, lo-fi and jazz. The stations are always on the air, so you come back into the middle of a song. The name of the song and the musician is shown |
| **Everybody has the same radio** | A lorry driver, a pensioner's Zhiguli and a sports car are tuned to different stations when you take them |
| **No music in missions** | The score follows what happens: chases, races, fights, sneaking, running clocks, flying, the police. It starts where the track kicks in, not with its intro, and big missions have a track of their own |
| **Silent scenes** | Every mission has its own mood under the talk, and the music makes room for voices |
| **Silent city** | On foot, after a while, something quiet plays, then leaves again. Clubs, bars, cafes and garages have their own music, and the club can be heard from the street |
| **Dancing to a metronome** | The dance floor plays a real record, and the arrows keep to its beat |
| **A plain chord at the end** | Passed and failed have their own short pieces, and the title screen has a theme |

Every track was chosen by measuring loudness, tempo and character, and by reading a rough transcript of songs with words; songs about drugs, violence or suicide were left out. Nobody has listened to all of it from beginning to end, so something may still not fit. The radio and the mission music have separate volume sliders in the settings.

# Earlier: round 9: fix the base, 1.9.0

Version 1.8.0 was played by a person for the first time, and the verdict was hard: cars that jump, cars like bricks, traffic that queues behind a parked car and hoots, the same lines from everybody, scenes that are cut off, a story that starts at full volume, no idea where to go. Round 8 had proved that every mission can be finished. It had not asked how the game feels. This round adds almost nothing. It repairs what was there, and it was tested the way that person plays.

"Checked" means that it was run, not that it was read.

## How it was checked

- **A bad player.** A bot plays every mission and, in every stage, wrecks its car, walks away, or dies. Another one plays without skipping anything while strangers attack during the scenes, and listens for lines that are cut short.
- **A careless driver** at five places in the city: full gas, random steering, late braking.
- **A parked car** in the middle of four kinds of road, for a minute each, with and without a driver.
- **Wide nets.** Every car and every person within sight is followed for more than a minute at five or six places, and anything that freezes, jumps, floats, slides or overlaps is written down with the reason.
- **Every spoken line** is compared with its recording by speech recognition, and recorded again up to five times if the words are not clear. The browser then decodes all 5,008 recordings and looks for silence, damage and length.
- On real Windows, as before: install, play the opening, restart, check the save.

## What was wrong, and what was done

| Problem | Cause | Now |
| --- | --- | --- |
| **The car jumps while driving** | It was lifted over seams between road pieces and by the bodies of other cars | The careless driver covers 1.8 km with crashes and never leaves the ground |
| **Cars are bricks** | A moving car in traffic could not be pushed, and stopped the player dead | A hit car is shoved 20 to 60 metres, may spin, and crumples where it was hit; you lose speed and drive on. A lorry or a bus still stops you |
| **Traffic queues behind a parked car and hoots** | Cars only knew their own lane | They look for a way round, over the middle line if nobody is coming. One or two short horns instead of a concert |
| **Traffic freezes for no reason** | At junctions without lights, car A waited for B, and B for A. At the worst place 15 cars in a hundred stood still | Whoever joins behind you is no longer waited for, and a circle is broken by letting one car go. 2 in a hundred at that place, less than 1 elsewhere |
| **Cars drive through each other** | The same junctions. 30 overlaps per hundred cars at the worst place | 0.5 |
| **People walk on the spot** | They pushed against lamp posts | They step round them |
| **People jump when they are knocked down** | They fell from where they had last been drawn, not from where they stood | They fall where they are. 520 throws, no jump |
| **Scenes are cut off, and story characters are hurt by strangers** | A scene was an ordinary part of the street | Nobody can hurt anybody during a scene, passers-by turn round, and a mission ends when its last line has been said |
| **Everybody says the same** | One list of lines, drawn at random | Lines are remembered and not repeated. They depend on the weather, the hour, the story and what you have done |
| **No emotion** | Faces were never told what was being said, and their shapes were too weak to see | Smile, anger and sadness follow the words, and so do the hands; the listener reacts too |
| **The voices** | One synthetic set, several characters shared a voice | All 3,311 story lines and 456 street lines are recorded again. 87 characters, each with a different real person's voice as its model, and 21 more people in the street |
| **The story starts too fast** | Mission one was a threat | Three ordinary days first, and four quiet evenings later |
| **No idea where to go** | The next place was shown only when a mission asked for driving | The next place is always on the map, on the small map and as a line on the road, also between missions |
| **Dead ends** | A wrecked or abandoned car or helicopter left some missions without a way on | Another taxi turns up, the passengers move over, and the marker leads back to the car, the helicopter or whoever is waiting |
| **Chases in a traffic jam** | The car you had to follow crawled at walking pace | The streets are emptier during chases, and it waits when you fall behind |
| **"Out of sight" was trivial** | A few metres were enough | They look for you, and the first chase has a second jeep |
| **Some houses were blocks** | Side walls and low houses had no windows | They have |
| **The city did not notice you** | Story, news, street and passengers were separate | Crashes, chases, arrests and good rides come back: in the paper, on the phone, in what people say to each other |

## Still weak

- **The frame rate on your laptop is not measured.** The machines used here have no graphics card. The picture costs 2 to 4 percent more draw calls than in 1.8.0.
- **I cannot hear.** The recordings are checked by a program that compares words. Whether a line is *played* well, only a listener can tell. After the retakes about 17 English and 14 Russian recordings still score low; most are names and numbers that the program spells differently, a few are slurred.
- **The voices are still synthetic**, although each is modelled on a real person. Actors would do the big scenes better.
- **The armoured car** (`armored`) was finished by a driver bot only in its two driving parts; the simple bot is not good enough for it.
- **Zero bugs cannot be promised.** What the nets above can catch is caught. What they do not look for may still be there.
- **The app is not signed**, so Windows warns about an unknown publisher the first time.

## Earlier rounds

- Round 8: two story missions, eleven side stories, tapes, cats, contacts, news, awards, New Year trees, a copy of the progress in the Claude account.
- Round 7: the Windows app, police that you can escape, spare copies of every save, recovery after a graphics reset, "Skip this part", bridge lane lines, the city from the air, real grass.
- Round 6: 19 more missions and a fifth act, cars that survive knocks, 31 blocked roads cleared, 159 bridge joints smoothed, fairer chases, less lag.
- Round 5: the voiced story, interiors without loading screens, taxi shifts, garage, saving, ten missing bridge decks.
