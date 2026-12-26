# The Rings: franchise plan

**Spoilers for Game 1.** This is for whoever builds the next game, person or AI model. Read it first, then `STORY.md` and `REVIEW.md`.

Items marked *(proposal)* are suggestions. The owner has not decided on them yet.

## The idea

Moscow is built in rings. Each game takes one ring, one new hero and one way that the city owns people. Every game is a full story of its own, and all of them share one world.

| Game | Where | What owns people | Hero *(proposal)* |
| --- | --- | --- | --- |
| 1. **Sadovoye** | Garden Ring | debt | Misha, night taxi driver |
| 2. **Tretye** | Third Ring and the Moscow-City towers | property | Alina, tower crane operator |
| 3. **MKAD** | the outer ring and its housing blocks | the road: cargo, speed, territory | two heroes, a lorry driver and a street racer |
| Prequel. **Bulvarnoye** | Boulevard Ring, 1998 | favours | Rustam at nineteen, with a young Savin |

"The Rings" is a working title. Never use the GTA name, logo, characters or music: they belong to Rockstar. Describing the games as "GTA-style" is fine.

## What makes it this series

Keep these in every game:

- **An ordinary job is the way in.** Misha drives a taxi. The hero is good at work, not at crime.
- **The villain is polite** and believes that he is helping.
- **A number that means something.** In Game 1 it is 640.
- **Dry humour next to real loss.** After two loud missions comes a quiet one.
- **Three endings**, and choices that come back later.
- **A real map of Moscow**, with fictional people and companies.
- **The last chase happens on the ring** that the game is named after.

## What really happened in Game 1

A sequel needs one true past. *(proposal)* **The Witness is the true ending:** Misha gives the book to Captain Morozova, and Savin is caught on the Garden Ring.

It is the best choice because it leaves a problem open. The trial takes three years, and until it ends the debts still exist. A debt that exists can be sold.

| Character | After Game 1 | Use later |
| --- | --- | --- |
| Misha | alive, still drives at night | a cameo: the hero gets into his taxi. He is not the lead again |
| Vera | free, teaches Russian | the voice that somebody calls for advice |
| Savin | arrested, on trial | one prison scene in Game 2; young in the prequel |
| **Lang** | **alive, rich, never charged** | **the villain of Game 2** |
| Rustam | spared, testified, sentenced | hero of the prequel |
| Captain Morozova | alive, with a case that made her enemies | ally who cannot help officially |
| Dasha | alive, new podcast season | her show is on the radio in every game |
| Tamaz | alive, same garage | the garage, in every game |
| Zinaida Petrovna, Nina, Arkady, Pavel, Vika and her son | alive and free | small parts, taxi passengers |
| Edik | was the informer, found out and let go | works for the wrong side again |
| Viktor, Savin's brother | the first name in the book; brothers again, after a fashion | knows how the book began; Lang will want to talk to him |
| Belsky | left for his sister's goats in Petrozavodsk | one phone call |
| Kostya, Lyosha | dead | remembered. Never brought back |

The other two endings still count for the people who chose them. Game 2 opens with a passenger asking "How did it end, with that taxi driver?" The answer changes some lines and one side mission, not the main story. This also avoids moving save files between games.

## Game 2: Tretye *(proposal)*

**Premise.** Lang could not buy Savin's book, so he buys the debts themselves, legally, one bank at a time. Whoever cannot pay loses their flat. The flats are knocked down and towers go up.

**Hero.** Alina, 31, works a tower crane over Moscow-City. From up there she sees something that she should not: lorries that come into the site full at night and leave empty. Her grandmother's building is next on the list.

**Shape.** About 60 missions in five acts.

1. **The Cabin.** She sells what she sees to a stranger. The money is good.
2. **Ground Floor.** She learns who is being moved out, and that she helped.
3. **The Lift.** Lang notices her and brings her up into his world.
4. **The Courtyard.** One building refuses to leave. She defends it.
5. **The Third Ring.** The city finds out, and she decides what happens to the tower.

**Three endings:** bring the tower down empty, give it to the people who lost their homes, or take the top floor.

**New things to play:**

- cranes and building sites, with loads that swing and can be dropped
- height: roofs, lifts, window-cleaning platforms, a parachute
- one building with neighbours that you know, which changes with your choices
- the Third Ring tunnels, with fast traffic

## What each sequel must beat

A sequel is only worth making if a player sees the difference in the first five minutes. Players complained about these things in Game 1, so they come first:

| What was wrong | Target for Game 2 |
| --- | --- |
| Lag, worst while driving | 60 frames a second on the target computer, 30 at the very least, measured there **before** any story is written |
| Blurry picture | never drop below the sharpness of Game 1 to gain speed |
| People vanished a few metres away | people visible for at least 150 metres |
| People stood still or walked in one place | everybody is going somewhere, and reacts to danger |
| Buildings looked like boxes with pictures on them | real depth on every facade near the player |
| The city felt empty | something happens on every street, day and night |
| Cars were unpleasant to drive | driving tested by a person in week one |
| Synthetic voices | better voices, or actors for the ten biggest scenes |

Also: no boxes standing in for people, cars, trees, weapons or detailed buildings. Use real 3D models with a licence that allows it, and list every source.

## Browser or download

This has to be decided before Game 2 starts, because everything else depends on it.

| | Stay in the browser | Move to a downloadable game, such as Unreal |
| --- | --- | --- |
| How people play | open a link | download many gigabytes |
| Graphics | better than Game 1, but with a ceiling | far higher |
| Computer | an ordinary laptop | a gaming PC with a real graphics card |
| What we keep | almost everything | story, voices, map data, design. The code is written again |
| Building it | an AI model can do most of it | needs a person at a PC to run the editor and test |

*(proposal)* Make Game 2 in the browser, with better models and a tighter map. Try one street of it in Unreal on the side. If that street looks much better and there is a PC to run it, make Game 3 there.

**Map size.** The Third Ring is more than twice as long as the Garden Ring, and the MKAD is about seven times as long. Do not build either in full. For Game 2, build Moscow-City, the western part of the Third Ring and the road to the centre, in more detail than Game 1.

## What carries over

- **Reuse:** the mission system, checkpoints and saves, traffic, police, crowds, fighting, room interiors, the voice recording and checking tools.
- **Improve:** character and car models, faces, driving, lighting, how many buildings can be entered.
- **Replace:** the map, the story, the music, the hero.
- **Missing:** the original downloads behind the assets are not in the repository. The scripts in `tools/` show how each file was made. The test bot and the simulated driver are not there either; `REVIEW.md` describes what they did.

## How to start the next game

1. **Leave Game 1 alone.** The final version is 1.12.0, the last commit on the branch `claude/adoring-davinci-5a8n9k`. Game 2 gets its own repository and its own link.
2. **Play Game 1**, and collect a list of what was boring, broken or slow.
3. **Settle the open decisions** below.
4. **Build one street first:** one block of Moscow-City with final graphics, people, traffic and one car. Test it on the target computer. Do not go on until it looks better than Game 1 and runs smoothly.
5. **Then one mission**, start to finish, with voices.
6. **Then the rest of the map and the story**, one act at a time, playable after each act.
7. **Test every mission** with a bot and with a simulated driver, and have a person play it before calling it finished.

A new AI model is a good moment to start a game, not a reason on its own. First give the new model step 4. If its street does not clearly beat Game 1, wait.

## Open decisions

1. Is The Witness the true ending?
2. Is Alina the hero of Game 2, or somebody else?
3. Browser or download?
4. Which computer is the target?
5. The name of the series.
