# The story: Forty-One Thousand

**Spoilers for the whole campaign.** This is the working document behind `js/story/`.

## In one paragraph

Misha Orlov drives a night taxi on the Garden Ring. A year ago his younger brother Lyosha went off a bridge, and everybody calls it an accident. A dispatcher with a calm voice begins to send Misha other people's errands, at a very good price. The errands belong to Koltso, a delivery company that is really a debt machine: it buys small loans, gives every debtor a number, and makes them work the debt off. Forty-one thousand people are in its book. Lyosha found the book first. Misha is number nine.

## What it is about

Debt as a way of owning people, and what a name is worth against a number. Each act takes away a layer of Misha's excuse: that he only drives, that he did not know, that he had no choice.

## People

| Who | What they want |
| --- | --- |
| Misha | to get through the night; later, to hear his brother's name said out loud |
| Mama | to be told the truth by someone who is brave enough |
| Tamaz | a garage full of friends, and nobody else's funeral |
| Vera, "The Dispatcher" | to be more than a voice that obeys |
| Gleb Savin | to be thanked for the ring he built |
| Rustam | punishment, or something that feels like it |
| Dasha | the whole story on tape, with her sister's name in it |
| Captain Morozova | one case that ends in a court, not in a drawer |
| Belsky | another week |
| Kostya | to be nineteen |
| Zinaida Petrovna, Six | one honest game, or at least a well-played one |
| Nina and Arkady | four minutes on the telephone; later, more than four |
| Vika, Eleven | a child who does not owe anybody anything |
| Pavel, Seven | to sit down |
| Edik | with respect, to be left alone |
| Stepan, the diver | to say out loud what he was told to throw back |
| Lang | to buy the book, quietly, with yoghurt |

## Shape

| Act | Missions | Turn |
| --- | --- | --- |
| Prologue. Green Light | 3 | an ordinary week: lunch with Tamaz, three fares, soup at Mama's. Nothing is wrong yet, and the people whom the story is about to hurt are met while they are happy |
| I. The Meter | 15 | good money for not asking; the numbers get faces, starting with Six and Seven; then he meets the man who pays |
| II. Number Nine | 19 | he collects, he carries, he keeps lovers apart by order, he burns down a stranger's book stall; the trip his brother never finished; a death that is his fault as well |
| III. The Dispatcher | 13 | the voice gets a face; the diver who found the car is found; the money comes back out; the truth about the bridge |
| IV. The Twelve | 15 | Savin starts to erase the numbers one by one; Misha collects them instead, and one of the people at the table is talking to Savin; Misha works Vera's switchboard himself for one night |
| V. The Garden Ring | 8 of 10 | the city hears it, the first name in the book explains how it began, Lyosha's last night is played as Lyosha, and Misha decides what happens to the book |
| Epilogue | 1 | one night shift, different for each ending |
| New Year | 1 | the last folders go back to the people they are about |

Three endings: **Zero** (wipe every debt, and nobody will know whom to thank), **The Witness** (hand the book to the court, and wait), **The Chair** (take Savin's place). Earlier choices return in all of them: who is spared, whether Vera gets out, what Mama is told, how the card game went, whether you found the right informer.

A save from an older version keeps its place. The new missions that belong to parts already played are listed in the Story menu, where they can be played at any time.

## The set pieces

Nine missions stand between the others and are built around one thing nobody has seen in this game before. They belong to the story, but each can be told in one sentence.

| Mission | Act | In one sentence |
| --- | --- | --- |
| Cash Machine | I | the cash machine comes along on a chain, and it keeps paying out |
| The Meter Runs Backwards | I | an old man asks for Red Square at three in the morning, and on the way the city goes back through his life to 1941 |
| Eighteen Twelve | II | a concert plays Tchaikovsky with real cannons, and eight vans have to blow up exactly on the beat |
| Thirteen | III | Kostya's dog is played as the dog: nine days at the door, then the scent of where he went |
| Thin Ice, as Told by Tamaz | III | a story from the winter of 1987 that Tamaz improves while Misha drives it |
| Rehearsal | IV | the night rehearsal of the parade is one tank short |
| The Long Way Down | IV | the only parachute leaves the helicopter first |
| Echelon | V | the snowploughs drive side by side across the Ring, and Savin does not get to the airport |
| Forty Grandfathers | New Year | forty Santas bring people their debts to burn, and meet the blue Santas who are selling new ones |

The game is set today. Two of them leave today on purpose: Thin Ice is a tall tale about 1987, and The Meter Runs Backwards is a ghost story that ends at the parade of 1941. Nobody in the story explains it.

## Around the story

These parts can be missed, and the story never needs them. What Misha does in them still comes back.

- **Strangers.** Eleven people with a request, each with a mission that has something no story mission has. They appear on the map as the story goes on.
- **Meetings** in the street: three short ones that start by themselves.
- **Lyosha's tapes.** Fifteen, near the sights. He recorded them for his brother's birthday, and the last one says where the present is.
- **Contacts.** People from the story answer the phone, and say something different as things happen to them.
- **Payphones, numbers and other secrets.** Listed in `js/story/phone.js` and `js/story/spots.js`; do not list them in the README.

One lasting choice was added to the main story. Viktor, the first customer, is Savin's own brother, and he has brought him an envelope for years, although both of them know that the debt was written off long ago. Misha tells him to go once without it, or to keep it; the endings remember which.

## How a mission is built

A mission is a list of stages, and each stage is a checkpoint. A stage is an ordinary async function, so a scene reads from top to bottom like a script: `go`, `enter`, `scene`, `ask`, `chase`, `shake`, `waves`, `drop`. Dying, being arrested or losing a target restarts the stage, not the mission, and each retry makes incoming damage a little lighter. Progress is saved after every stage.

Rules kept while writing:

- Every mission has something in it that no other mission has.
- After two loud missions there is a quiet one. Four of them exist only for that: a driving lesson, the sea, Dasha's school, a dinner for thirteen.
- Nobody explains the plot to somebody who already knows it.
- A choice must be remembered later, or it is not offered.

## Voices

Every line is spoken. The people in the street are real: each of their lines is a recording of somebody who said exactly that, chosen in `tools/street.json` and packed by `tools/street.py`. The characters of the story and the passengers have computer-made voices. Their text lives in the mission files; `tools/voices.py` collects and packs it, and `tools/voices_en.py` records it with Chatterbox Turbo. `tools/voices_cast.json` says who sounds like whom: every character has the voice of a different real person who gave a sample to be used in this way. A line is found by a hash of speaker and text, so changing a line means recording it again.

Passengers and street people answer what the player does (`js/story/react.js`, `js/talk.js`): crashes, speed, driving on pavements, the police, weather, time of day, and what the story or the player has done to the city. Faces and gestures follow the words: `js/acting.js` picks a motion-captured performance for whoever speaks and another for whoever listens.
