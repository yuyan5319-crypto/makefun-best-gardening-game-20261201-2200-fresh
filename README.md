# Sunpatch Garden

[![make.fun · best-gardening-game-20261201-2200](https://make.fun/badge/best-gardening-game-20261201-2200.svg)](https://make.fun/bounty/best-gardening-game-20261201-2200?utm_source=github&utm_medium=readme&utm_campaign=best-gardening-game-20261201-2200)
[![rank](https://make.fun/badge/best-gardening-game-20261201-2200/yuyan5319-crypto/makefun-best-gardening-game-20261201-2200-fresh/rank.svg)](https://make.fun/bounty/best-gardening-game-20261201-2200/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-gardening-game-20261201-2200)
[![reward](https://make.fun/badge/best-gardening-game-20261201-2200/yuyan5319-crypto/makefun-best-gardening-game-20261201-2200-fresh/reward.svg)](https://make.fun/bounty/best-gardening-game-20261201-2200?utm_source=github&utm_medium=readme&utm_campaign=best-gardening-game-20261201-2200)

An original 2D gardening game for the make.fun "Make the best gardening game"
bounty. Grow a garden across four seasons — Spring, Summer, Autumn, Winter —
in 12 beds: plant seeds, water them every day, pull weeds, and harvest ripe
crops before the season turns.

## How to play

Open `game/index.html` in a desktop browser (served by any static HTTP
server, e.g. `python3 -m http.server` from `game/`) — no build step, no
network, everything the game loads is a file under `game/`.

- **Plant:** press `1`–`4` (or click a seed in the toolbar) to pick radish,
  lettuce, tomato or pumpkin seed, then click an empty bed.
- **Water:** press `5` (or `W`) for the watering can, then click a bed.
  Watered crops grow overnight; dry beds stall. Rain waters every bed free.
- **Harvest:** press `H` for the hand, then click a ripe crop to sell it.
- **Weeds:** sprout overnight and block growth — click one with the hand.
- **Shop:** click Buy (or press `B`) to buy seeds with your coins.
- **End Day:** press `N` or click "End Day" — crops grow, the calendar turns.
- **Pause:** `P` — **Mute:** `M` — **Restart:** `R` on the season-over screen.

## Rules

- **Crops** pay off on different schedules: radish is quick cash (2 days),
  lettuce steady (3), tomato richer (4), pumpkin slow and rich (6).
- **Season bonus:** each season doubles one crop — radish in Spring, lettuce
  and tomato in Summer, pumpkin in Autumn. Plant what the season rewards.
- **Goal:** earn 600 coins by the end of Winter (Day 40) to become Master
  Gardener. Ranks run Sprout → Gardener → Green Thumb → Harvest Hero →
  Master Gardener.
- **Calendar:** the sidebar shows all four seasons, 10 days each, with the
  current day highlighted and today's weather.

## Files

- `game/index.html` — the page; `game/src/` — the game's own source,
  one file per job: `config.js` (tuning, crops, seasons), `random.js`
  (seeded RNG), `audio.js` (WebAudio synth sounds), `state.js` (calendar,
  inventory, goal), `world.js` (beds, growth, weather, weeds),
  `input.js` (keyboard/mouse), `render.js` (canvas drawing, HUD, screens),
  `shots.js` (deterministic poses for the screenshots), `main.js` (loop).
- `main.ts` — the hand-in program: copies `game/` and `screenshots/` to
  `/output` and writes `dossier.json` with the vendored
  `vendor/makefun-game.ts` library.
- `screenshots/` — four real renders of the game running in a browser:
  cover (mixed beds at every growth stage, can in hand), early planting,
  autumn harvest, and the season-over screen.

## License

MIT — see `LICENSE`.
