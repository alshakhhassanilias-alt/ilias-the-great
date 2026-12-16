# Tests

Serve the folder first: `python3 -m http.server 8765` (from the repo root), then:

- `node tests/reg.js`: regression: a full session clicked through the UI, every screen in light and dark mode, phone-width overflow, answer checker.
- `node tests/day.js DAYS ACC MINS SECS AIM`: follows the home screen's main button like a learner (e.g. `node tests/day.js 3 0.85 60 6 70`).
- `node tests/sim.js DAYS ACC MINS SECS`: daily-session rounds only.
- `node tests/ui.js`: tap-to-translate after answering, encouragement line, break offer, no fatigue stop.
- `node tests/look.js`: how many words in course sentences the built-in lookup finds.
