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

## Shape

| Act | Missions | Turn |
| --- | --- | --- |
| I. The Meter | 10 | good money for not asking; then he meets the man who pays it |
| II. Number Nine | 12 | he collects, he carries, he sees what the numbers are; the trip his brother never finished; a death that is his fault as well |
| III. The Dispatcher | 9 | the voice gets a face; the money comes back out; the truth about the bridge |
| IV. The Garden Ring | 5 of 7 | the city hears it, and Misha decides what happens to the book |
| Epilogue | 1 | one night shift, different for each ending |

Three endings: **Zero** (wipe every debt, and nobody will know whom to thank), **The Witness** (hand the book to the court, and wait), **The Chair** (take Savin's place). Earlier choices return in all of them: who is spared, whether Vera gets out, what Mama is told.

## How a mission is built

A mission is a list of stages, and each stage is a checkpoint. A stage is an ordinary async function, so a scene reads from top to bottom like a script: `go`, `enter`, `scene`, `ask`, `chase`, `shake`, `waves`, `drop`. Dying, being arrested or losing a target restarts the stage, not the mission, and each retry makes incoming damage a little lighter. Progress is saved after every stage.

Rules kept while writing:

- Every mission has something in it that no other mission has.
- After two loud missions there is a quiet one.
- Nobody explains the plot to somebody who already knows it.
- A choice must be remembered later, or it is not offered.

## Voices

Every line in the campaign, the taxi rides and the street is recorded. The text lives in the mission files; `tools/voices.py` collects it, records it with Kokoro-82M (Piper for Russian street lines), checks the result with speech recognition and packs it by mission. A line is found by a hash of speaker and text, so changing a line means recording it again.
