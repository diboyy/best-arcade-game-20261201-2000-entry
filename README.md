# Starforge Salvage

[![Competition](https://make.fun/badge/best-arcade-game-20261201-2000.svg)](https://make.fun/bounty/best-arcade-game-20261201-2000)
[![Rank](https://make.fun/badge/best-arcade-game-20261201-2000/diboyy/best-arcade-game-20261201-2000-entry/rank.svg)](https://make.fun/bounty/best-arcade-game-20261201-2000)
[![Reward](https://make.fun/badge/best-arcade-game-20261201-2000/diboyy/best-arcade-game-20261201-2000-entry/reward.svg)](https://make.fun/bounty/best-arcade-game-20261201-2000)

An original arcade game for the [best arcade game bounty](https://make.fun/bounty/best-arcade-game-20261201-2000): pilot a salvage skiff along the floor of a star-forge, catch falling star-shards in your tractor beam, and dodge void-mines and bursting flares. One rule in ten seconds — catch shards, dodge mines — with chains, near-miss bonuses and escalating waves to master over a hundred rounds.

## How to play

Open `game/index.html` in desktop Chrome — no build step, no network, everything is static files under `game/`.

- **Move:** ← → / A D, or steer with the mouse
- **Catch:** fly under a falling star-shard so it enters your tractor beam
- **Dodge:** void-mines (spiked red) breach your hull; flares (orange) burst mid-air — keep clear of the blast
- **Risk pays:** consecutive catches build a combo multiplier (up to x4); a mine sliding past your hull scores a near-miss bonus; shield cells grant one free hit
- **ENTER:** launch · **P:** pause · **M:** mute · **R:** instant restart

## What's in the game

- Score at the top centre, hull (lives) as counted icons in the top-left corner, wave number top-right, and a game-over screen showing the final score and the exact cause of death.
- Waves that escalate every 28 seconds: faster falls, denser spawns, shard streams, and mine walls with a single safe gap.
- A shield power-up, a wave-clear bonus, a best-score record kept locally, and synthesised WebAudio effects (no audio files).
- Title, pause and game-over screens; instant restarts; same-frame controls.

## Layout

- `game/index.html` — the page; `game/src/main.js` — boot, state machine, 60fps loop
- `game/src/config.js` — all tuning in one place; `game/src/random.js` — seeded RNG
- `game/src/input.js` — keyboard + pointer; `game/src/audio.js` — synthesised sound effects
- `game/src/player.js` — the salvage skiff, tractor beam, shield; `game/src/entities.js` — shards, mines, flares, shield cells
- `game/src/waves.js` — wave clock, banners, clear bonus; `game/src/hud.js` — HUD and screens
- `game/src/render.js` — the star-forge background, particles; `game/src/shots.js` — deterministic screenshot scenes (`?shot=title|play|wave|over`)
- `main.ts` — the entry program: copies `game/` and `screenshots/` to `/output` and writes `dossier.json`
- `vendor/makefun-game.ts` — the kit's dossier library, unchanged

## License

MIT — see `LICENSE`.
