# ilias-the-great
a great efficient repository ,down to do all your tasks like a bro to bro

## Download the game for Windows

### [⬇ Sadovoye-Setup-1.12.1.exe](https://github.com/alshakhhassanilias-alt/ilias-the-great/actions/runs/52010843196/artifacts/17936064873) (396 MB)

1. Sign in to GitHub (a free account is enough), then click the link above.
2. Open the file. If Windows shows "Windows protected your PC", choose *More info*, then *Run anyway*: the app has no paid signature.
3. Start Sadovoye from the desktop.

Without installing: [Sadovoye-Portable-1.12.1.zip](https://github.com/alshakhhassanilias-alt/ilias-the-great/actions/runs/52010843196/artifacts/17936544394) (425 MB). For 64-bit Windows. These links work until 26 March 2027.

## Садовое (Sadovoye)

An open-world game set in central Moscow. It runs in a web browser, and as a Windows app. The map is everything inside the Garden Ring, built from OpenStreetMap: real streets, real building outlines and heights, metro entrances, bridges, the river. It has a voiced story of 75 missions, eleven side stories and a free-roam mode. You walk, drive, fly a helicopter, and the city reacts.

### Play it on Windows

The app is a normal installer: `Sadovoye-Setup-1.13.0.exe` (or `Sadovoye-Portable-1.13.0.zip`, which needs no installation: unpack it and start `Sadovoye.exe`). It works without the internet and keeps your progress in files, with older copies in case one breaks. The app is not signed, so Windows shows a blue "Windows protected your PC" window the first time: choose *More info*, then *Run anyway*.

Every push builds the app on a real Windows machine, plays the start of it, installs it, plays it again and removes it (`.github/workflows/windows-app.yml`). The newest files are under *Actions*, *Windows app*, *Artifacts*. To build it yourself, with Node.js 22 or newer:

```bash
cd desktop && npm ci && npm run win
```

### Run it in a browser

It is a static site with no build step and no dependencies to install. Serve the folder and open it:

```bash
python3 -m http.server 8000
```

Then go to `http://localhost:8000`. Opening `index.html` directly from disk does not work, because browsers block module and data loading from `file://`. The folder can also be served as is by GitHub Pages or any static host.

It needs WebGL 2 with floating-point render targets (current Chrome, Edge, Firefox or Safari). A dedicated graphics card is recommended for High and Ultra. If the frame rate drops, the game first thins out reflections, effects and distance, and lowers the resolution last.

### Story

*Play the story* on the title screen starts the campaign: five acts, three endings, all voiced. Drive to the yellow marker to start the next mission; every stage of a mission is a checkpoint, and progress saves in the browser. *Free roam* leaves the city as a sandbox. Around the story there are strangers who need something, tapes, cats, ringing payphones, numbers to dial and other secrets; *Progress* on the phone counts them. What was reviewed and what is still weak is in `docs/REVIEW.md`.

### Controls

| Key | On foot | In a vehicle |
| --- | --- | --- |
| W A S D | move | drive |
| Mouse | look | look |
| Shift | sprint | horn |
| Alt | walk slowly | |
| Space | jump, climb | handbrake (helicopter: up) |
| C | | helicopter: down |
| E | get in | get out |
| Left / right mouse button (or F / X on a touchpad) | hit, shoot or throw (hold to see where it lands) / block or aim (block + click kicks) | |
| Q | hold: weapon wheel, tap: last weapon | next radio station |
| 1–8, mouse wheel | hands, handguns, submachine guns, shotguns, rifles, long range, heavy, thrown; again for the next in the class | one-handed gun out of the window |
| R | reload; with the remote charge in hand: set it off (as does aiming) | |
| B | | put a stuck car back on the road |
| G | dance | |
| L, F | | lights, siren |
| V | camera | camera |
| Tab | phone: taxi, garage, radio, weather, camera | same |
| M, Esc, P, H | map, pause, photo mode, hide the HUD | same |

Gamepads and touch screens work too.

### How it is put together

| Path | What it does |
| --- | --- |
| `js/render.js`, `js/shaders_*.js`, `js/gl.js` | deferred WebGL 2 renderer: cascaded shadows, volumetric clouds, atmosphere, ambient occlusion, screen-space reflections, temporal anti-aliasing, clustered lamps, bloom, wet and snowy surfaces |
| `js/world.js`, `js/worker.js`, `js/citydata.js` | streams the city and builds facades, roofs and landmarks in web workers |
| `js/nav.js`, `js/traffic.js`, `js/phys.js`, `js/vehicles.js` | lane graph, routing, traffic lights, car AI and driving physics |
| `js/crowd.js`, `js/chars.js`, `js/talk.js` | pedestrians: skinning, motion-captured animation, IK, ragdolls, reactions, speech |
| `js/life.js` | everyday life: roaming squares, meeting, sitting, doors, jogging, noticing the player |
| `js/dress.js`, `js/props.js` | café tables, scooters, skips; loading of furniture, tree and landmark models |
| `js/nerve.js` | how people react to danger: run, freeze, fight back, call for help, drive off |
| `js/grass.js` | lawns of real blades around the viewer |
| `js/relief.js` | real facade geometry around the viewer (windows, sills, cornices, balconies) in place of flat walls |
| `js/moves.js` | punches, kicks, blocks, hit reactions, getting up, dragging drivers out, getting in and out |
| `js/pace.js` | steady frame timing and automatic picture quality |
| `js/player.js`, `js/police.js`, `js/game.js` | player, weapons, wanted level, explosions, day cycle, weather |
| `js/story.js`, `js/story/` | the campaign: mission engine, checkpoints, saves, and the 75 missions themselves (see `docs/STORY.md`, spoilers; plans for sequels are in `docs/FRANCHISE.md`) |
| `js/side.js`, `js/wild.js` | the city around the story: strangers, calls, tapes, secrets, awards; birds, New Year trees, snowmen, winter clothes |
| `js/cloud.js` | A private copy of the progress in the player's Claude account, when the game runs as a page on Claude |
| `js/store.js` | saves with a spare copy, and progress as text to move between browser and app |
| `js/director.js` | cutscenes: who stands where, which camera, when to cut |
| `js/armory.js`, `js/guns.js`, `js/gunsnd.js` | the 53 weapons: damage, recoil, spread, ammunition; how each is held, reloaded and swung; where each recorded sound sits |
| `js/arms.js`, `js/wheel.js` | blows, throws, rockets, fire, smoke, flash, charges; the weapon wheel |
| `js/voice.js` | recorded dialogue: loading, positional sound, phone filter |
| `js/rooms.js`, `js/interiors.js` | rooms behind the doors: layouts, furniture, lighting, people inside |
| `js/audio.js` | effects, synthesised at run time: engines, tyres, weather, sirens |
| `js/score.js`, `js/tracks.js`, `js/story/cues.js` | music: eight radio stations, the score that follows the action, and which mood each mission has |
| `js/ui.js`, `js/map.js`, `js/main.js` | HUD, phone, city map, input, settings |
| `assets/` | packed city, characters, vehicles, textures, fonts |
| `desktop/` | the Windows app: a window around the same files, saves on disk, installer, and the test that plays it |
| `tools/` | Python scripts that produced `assets/` from the source data (kept for reference; the raw downloads are not in the repository) |

### Sources and licences

The licence in `LICENSE` covers the code. The assets keep their own terms:

- **Map data**: © [OpenStreetMap contributors](https://www.openstreetmap.org/copyright), Open Database Licence. `assets/city.bin` is a derived database and is available under the same licence.
- **Terrain heights**: Terrain Tiles on AWS (Mapzen, with SRTM and other public elevation data).
- **Characters and animation**: Microsoft Rocketbox Avatar Library, MIT, see `licenses/Microsoft-Rocketbox-MIT.txt`.
- **Vehicles, weapons, street furniture, animals, hats, broadleaf trees, St Basil's, Spasskaya and Beklemishevskaya towers**: CC BY 4.0, authors and links in `licenses/VEHICLES.md`.
- **Explosions, fire and smoke**: image sequences by Unity Labs Paris, CC0.
- **Gun sounds**: real recordings, all CC0, from OpenGameArt: The Free Firearm Sound Library, Shotgun reload sound effects, gun reload sounds, and 75 CC0 breaking, falling and hit sounds.
- **Voices in the street**: 942 recordings of real people who say exactly those words: Mozilla Common Voice (CC0), Russian Emotional Speech Dialogs by Aniemore (MIT), Dialogs by Shigabeev and Latyshev (OpenRAIL, see `licenses/Dialogs-OpenRAIL.md`) and Russian Swears Voice Pack by Reactorcore (CC0).
- **Voices of the story**: computer-made with Chatterbox by Resemble AI (MIT) from voice samples that real people gave for this purpose: Kyutai's voice donation project, CC0, and the VCTK corpus by Yamagishi, Veaux and MacDonald, University of Edinburgh, CC BY 4.0. No real person said these lines.
- **Sounds of the city, rain, thunder, footsteps, bullets, old records**: real recordings, sources in `licenses/SOUNDS.md`.
- **Fighting, falling and vehicle moves**: Quaternius Universal Animation Library, CC0; CMU Graphics Lab Motion Capture Database. The data used in this project was obtained from mocap.cs.cmu.edu. The database was created with funding from NSF EIA-0196217.
- **Grass blades, firs, benches, bins, café tables, planters, some lamps, air conditioners, chalkboards, crates, boxes, bags, picnic tables, covered cars**: Poly Haven, CC0.
- **Surface textures**: Poly Haven and ambientCG, CC0.
- **Music**: real recordings under CC BY and CC0. Every musician, title, licence and source is in `js/tracks.js` and on the credits page of the game. The tracks were shortened and set to one loudness (`tools/music.py`).
- **Fonts**: Golos Text and Unbounded, SIL Open Font Licence.
- **Triangulation**: `vendor/earcut.js` by Mapbox, ISC.

All people, companies and events in the game are fictional.
