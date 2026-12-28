# 1.13.2: the cat nobody could reach

Reported with a photo: "A Cat Called Tram", second search, a room with a black doorway that leads nowhere.

- **The mission could not be finished.** The second hiding place was a yard with walls on every side, 39 m from the nearest spot a person can stand on. The place was picked by how open it is, and nobody asked whether there is a way in. The test player never noticed, because it is put next to its target instead of walking there. `js/walk.js` now searches for a way on foot, and a place without one is not used. The same function chose places in three more missions.
- Played again with the player's own legs from Mama's door: the three hiding places are 11, 7 and 18 seconds of running apart, and the mission ends.
- **Every other place that has to be reached on foot was checked for the same mistake**, in all missions and side stories.
- **Free roam had the same mistake.** Of 94 fixed places (tapes, street cats, payphones, doors, meeting points), 19 stood in closed yards or inside buildings: seven of Lyosha's tapes, six of the twelve cats, six payphones, among them things a player needs for "all tapes" and "all cats". They have moved to the nearest open place, the phones onto a real wall. "Never Talk to Strangers" now starts on the path at Patriarch's Ponds, and "The Sober Driver" ends beside the road, where Lena can come to the car.
- **It says when the cat is outside** while you are in a building, and after the third shake the sound is marked on the map.
- **Doors that don't open look shut.** They were nearly black, which in a dim room looks like a way through.

# 1.13.1: the engine drowned the voices, and lines ran into each other

Reported after the first minute with 1.13.0. Both were real, and none of the tests listened for them.

- **The engine was louder than the people.** Measured at the loudspeaker: voices at -24 dB, the player's engine at -18 dB in normal driving and -15 dB at full revs. The recorded engine of 1.13.0 is much louder than the made one it replaced. It now has its own fader and sits at -28 and -25 dB. While somebody speaks, the engine, the road, the traffic and the weather go down further, also between two sentences. In traffic at 50 km/h the voices are now 11 dB above everything else together. Speech also has its own way out to the loudspeaker, so a loud bang no longer pushes it down.
- **Lines started before the last one was over.** The game's clock ran ahead of the real one whenever frames came unevenly, by 19 to 39 % in the patterns tested, and it decided when a line was finished. The recording was still talking. The same conversation, played in real time on a stuttering picture: in 1.13.0 nine of thirteen lines began up to 0.96 s too early; now the silence between them is 0.5 to 1.3 s. The recording itself now says when it is over, and the clock can't run ahead any more.
- **Two copies of one conversation.** If a mission began again while a voice was still loading, the old conversation went on next to the new one. It ends now.
- **Pauses** between two people are longer, about a third, and depend on what was said, as before.
- A side effect: everything else ran too fast in the same moments, cars and mission timers too. That is gone, and the steps between frames are about twice as even.

# Game review, round 13: set pieces, acting, real voices in the street, 1.13.0

The wish after 1.12: unforgettable missions between the old ones, real human voices, better scenes, better feel, more polish.

## What is new

- **Nine new missions**, 75 in all. Nothing was removed. A cash machine on a chain behind the taxi, a ghost story that drives backwards through Moscow's past, vans that have to explode exactly on Tchaikovsky's cannons, a mission played as a dog, a frozen river that Tamaz makes worse while he tells it, a T-34 in the night rehearsal, a parachute that leaves the helicopter first, a wall of snowploughs across the Ring, forty Santas. `STORY.md` has the list.
- **Real people in the street.** 942 recordings, each of a person who said exactly those words, instead of made voices. They react to being pushed, shot at, driven at, the weather, the hour, and talk to each other.
- **Acting.** 52 more motion-captured performances. Whoever speaks moves like somebody who is angry, sad, nervous, sure of themselves or joking. **Whoever listens now does something too:** nods, shakes their head before the "no", turns away from bad news. Before, listeners stood still. People in the street and on benches use the same performances.
- **The camera** comes down from above at the start of a scene outside, moves with the shoulder it looks over, shifts focus from one face to the other, gets closer on the lines that hurt, looks up at people who threaten, and is held by hand when it is tense.
- **Real sound**: city, rain and thunderstorms, footsteps by surface, bullets that pass by and ricochet, three old records that play in the missions.
- **Fighting**: a block at the right moment opens the other one up, Space steps aside, the last blow is slowed down.
- **Driving**: the camera has weight, tyres leave marks, shoes and wheels leave tracks in snow.
- **Winter**: a frozen river that can be driven on and breaks, hats, coats.

## Faults that players of 1.12 could meet, found this time

| Fault | Cause | Now |
| --- | --- | --- |
| **Misha was invisible in some indoor scenes** and the camera filmed a shelf | The normal camera hides him when a wall pushes it into his back, and a scene kept him hidden | A scene always shows him |
| **Misha's mouth moved while somebody else spoke** | A line that was cut off by leaving a mission never switched his mouth off | It is switched off with the line |
| **Lyosha's last tape played over a picture of a bare wall** | It was not staged as a scene | Misha sits down next to the player, and we watch him listen |
| **In a new mission, missing the parachute after landing left you waiting forever** | The mission only noticed it in the air | It starts again from the checkpoint |

Before that, 1.12.1 had repaired choices that were not shown or ended a mission with "Failed", unfair timers and a safe that could not be opened.

## How it was checked

- **All 75 missions** played to the end by the test player with the final voices: 75 of 75, no failure, no missing voice line. The 66 old ones with each of three sets of answers, the nine new ones as well. All ten side stories, with two sets of answers.
- **Played badly on purpose:** in each new mission the test player died, wrecked the car, and walked away. 27 of 27 runs recovered and finished.
- **Old saves:** each of the 67 places where a 1.12.1 save can stand continues with the right mission. A finished save gets the New Year mission.
- **Scenes:** 117 scenes, 53 minutes. The face of the person speaking is in the picture 98% of the time.
- **Voices:** every one of the 3,595 story lines was written down again by a listening program. 96% come back close to word for word; the rest are mostly one-word answers and numbers.
- **Speed:** the same amount of drawing and processor time as 1.12.1 in three places of the city.
- **Random play:** more than an hour and a half of game time, no crash. Seen and left: people who flee can float knee-high for a moment at the river wall near -394, -1224, and a car can get stuck at a few corners until it is cleared away.

## Not checked

- Nobody has listened to it, and nobody has watched it at full speed. Recordings were chosen and compared by a program that writes down what it hears; the scenes were looked at as pictures.
- A real graphics card. The measurements are for the processor.
- The voices of the story are still computer-made. Real actors are the one thing that would lift the scenes most, and they have to be hired.

---

# Round 12: 53 weapons, 1.12.0

The verdict after 1.11.0: a GTA-style game with five guns. True. Now there are 53 weapons, and each one is its own thing.

## What there is

| Class | Weapons |
| --- | --- |
| By hand (9, and fists) | knife, police baton, crowbar, baseball bat, machete, katana, fire axe, shovel, sledgehammer |
| Handguns (8) | pistol, Tokarev, Nagant revolver, Stechkin, silenced Stechkin, Desert Eagle, taser, flare gun |
| Submachine guns (7) | Kedr, Uzi, MP5, Bizon, PPSh, P90, Vector |
| Shotguns (5) | pump, sawn-off, SPAS-12, Saiga-12, AA-12 |
| Rifles (8) | AKM, AKS-74U, SKS, silenced AS Val, AK-12, M4A1, SCAR, FAMAS |
| Long range (5) | Mosin, SVD, silenced VSS, AWP, Barrett |
| Heavy (6) | RPK, DP-27, PKM, minigun, M79 grenade launcher, RPG-7 |
| Thrown (5) | grenade, Molotov, smoke, flashbang, remote charge |

- **Real models**: 48 new ones (CC BY 4.0) on top of the five from before, every author credited in the game. No boxes. Every weapon was photographed in the hand: carried, aimed, reloaded, swung.
- **Each behaves differently**: damage, rate, recoil, spread, range, reload, sound. The minigun has to spin up, the Mosin is worked by hand, the pump is racked, shells go in one by one.
- **Weapon wheel**: hold Q, time slows down, point, let go. Tap Q for the last weapon. 1 to 8 pick a class. The mouse wheel works, and so do a gamepad and a touch screen.
- **Quiet and loud**: silenced shots are heard 9 to 12 metres away and nobody calls the police; an AK is heard at 70.
- **Fire, smoke, flash**: petrol burns where it lands and sets people and cars alight, smoke hides you from everybody, a flashbang blinds (you as well), a taser drops people without killing them.
- **Cars**: a sledgehammer or a bat dents them, big guns stop them, a rocket or a charge ends them.
- **Explosions, flames and smoke** are filmed sequences from a real fluid simulation (Unity Labs, CC0) instead of coloured discs. Burning engines and the fires in the missions use them too.
- **Where to get them**: Nina sells tools, the hunting counter sells hunting weapons, the black market has the rest. Guards, gangsters and police carry different guns and drop them. Old saves keep everything.

## No lag: measured

| | |
| --- | --- |
| Download | 3 MB for all new models, icons, sounds and effects |
| At the start of the game | 15 to 20 ms to unpack, no weapon is built until somebody holds it |
| First time a weapon is drawn | 0.2 ms on average, 1 ms at most |
| Processor time per picture | 1.4 ms with fists, 1.9 ms with a minigun firing, 1.7 ms with six fires burning |
| An explosion | 19 pieces of smoke and flame, before 56 |

## Found and fixed on the way

- An armed enemy who died would have stopped the game: a name was missing in one file. Found by the code check before it reached anybody.
- The delay of the last gun carried over to the next one.
- Grenades fell short of the crosshair; now they land on it, and a dotted line shows the way.
- A blow went where the body faced, not where you look.
- The rocket was missing from the launcher.
- The throwing line and the flame of the rocket were calculated but never drawn.
- Explosions left a flat black disc in the air.
- Beside the river the camera could sink into the embankment when looking up.

## How it was checked

- All 66 missions played to the end by the test player on the new weapons code: 66 of 66, no failure.
- About 80 minutes of careless random play with all 53 weapons, in every weather: no crash, no broken ammunition.
- The real game page with an old save: keys, wheel, shops, no errors.
- Every gun fired at people and cars at its own range, with reloads; every thrown weapon used.

## Not checked

- A real graphics card. The numbers above are for the processor; no test machine here has a graphics card.
- Nobody has listened to the new sounds.

---

# Round 11: scenes, guns, bugs, 1.11.0

The verdict after 1.10.0: better, but the scenes are terrible. No natural flow, people cut each other off, everything cramped, not cinematic, buggy. The guns untested. The game still buggy. All of that was true.

## How it was checked

- **Every mission from start to finish**, all 66, several times, on the final code, with a program that watches each of the 116 staged conversations: who speaks, who is in the picture, what stands in the way, how long each shot lasts, who moves.
- **Pictures of the scenes**, line by line, looked at one by one. Many of the worst faults were found only this way; the numbers had called some of those scenes perfect.
- **Every gun fired** at 5 to 50 metres, standing, walking and aiming: hits, damage, rate, reload time, ammunition, sound. The same for the people who shoot back.
- **A careless player** for several hours of game time in the whole city, at all hours and in all weathers: driving, walking, shooting, swimming, running from the police. Anything that freezes, floats, sinks, jumps or gets stuck is written down.
- **The real game page** with an old save, the way it runs in the app.

## Scenes

| Problem | Cause | Now |
| --- | --- | --- |
| **People cut each other off** | The next line started on a timer, and a new conversation could push out the one still running | Every line is heard to the end. Pauses follow the words: short after a quick answer, longer before a hard one |
| **Cramped** | Everybody spoke where they happened to stand, sometimes 40 cm apart, sometimes with a shelf between them | People are placed at a talking distance, in a spot with room for them and for a camera, and turn to whoever speaks |
| **Not cinematic** | One camera angle after another, chosen without looking | A director: a wide shot first, then over the shoulder, close when it matters, a look at whoever is listening, and no cut on every line. No shot through a wall, a pillar, a shelf or somebody's head |
| **Talking through a windscreen** | Misha stayed in the car while the other person stood outside; his face was lost behind dark glass | He gets out. The passengers get out too |
| **Passengers climb back in** | Whoever had once been told to get in still wanted to | An order is over once it is carried out |
| **Story people run off, film with a phone or call for help in the middle of a scene** | They reacted like passers-by to anything nearby | They stay in the scene. Cars stop for them instead of driving through |
| **Faces black or burnt white** | Nobody lit them; headlights shone straight at them | A soft lamp follows the speaker, as strong as the picture needs, and headlights are dimmed towards people who talk |
| **Long subtitles** | The whole speech at once | One sentence at a time, changing in a pause of the voice |

Across all scenes whoever speaks is now clearly in the picture for about 98.7 percent of the time.

## Guns

There were two, and they were thin. Now five: pistol, submachine gun, pump shotgun, assault rifle, sniper rifle with a scope. Real models, both hands on the weapon, recorded shots, recoil, cartridge cases, separate reloads. You can shoot from the car. F fires and X aims from the keyboard, for a touchpad.

| Gun | Hits to stop somebody, aimed | Shots per minute | Reload |
| --- | --- | --- | --- |
| Pistol | 3 | 360 | 1.8 s |
| Submachine gun | 4 to 5 | 720 | 2.0 s |
| Shotgun | 1 up to 15 m | 72 | 4.8 s, shell by shell |
| Assault rifle | 3 | 514 | 2.3 s |
| Sniper rifle | 1 | 138 | 2.9 s |

## Bugs found and fixed

| Problem | Cause |
| --- | --- |
| Falling into the river threw you eight metres up onto the street, cars up to eleven | The embankment was not solid from the water. It is now, and you can climb out anywhere over the railing |
| You could stand on the air beside the quay | The ground reached further than the stone |
| A car pushed half through a wall was stuck for ever | The wall pushed it from both sides. It now moves to the nearest free place |
| Orange dots of cars that no longer exist stayed on the map | 16 chases left them behind |
| The last chase could begin with the other car across the city | He waited where he had been put. He now comes past you |
| Some chases never ended | The other driver never got tired |
| Cars piled up after shoot-outs | Abandoned cars were never cleared away |
| Volume settings stopped working after a scream | One bad sound broke the mixer |
| Cars jumped back several metres in junctions | They joined in the middle and started again from the stop line |
| The scope stayed on the screen when you were knocked over or fell into the water | Only the gun could switch it off |
| People ran off the side of bridges | Nobody told them where the bridge ends |

## Still weak

- **I cannot hear.** Timing, length, loudness and cut-offs are measured. Whether a line sounds alive, only a listener can tell. The voices are still synthetic.
- **The frame rate on your laptop is not measured.** The machines used here have no graphics card.
- **Crowded scenes** can still have a second or so in which somebody stands in front of the speaker. The camera then looks for another angle.
- **The faces and gestures** come from a library. They follow the words, but this is not motion capture with actors.
- **The lettering on the town bus** is mirrored on one side. That is how the model was made.
- **Zero bugs cannot be promised.** What these checks look for is fixed. What they do not look for may still be there.

# Earlier: round 10: music, 1.10.0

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
