# Brake-Bank GP

[![make.fun · best-kart-racer-game-20261222-1600](https://make.fun/badge/best-kart-racer-game-20261222-1600.svg)](https://make.fun/bounty/best-kart-racer-game-20261222-1600?utm_source=github&utm_medium=readme&utm_campaign=best-kart-racer-game-20261222-1600)
[![rank](https://make.fun/badge/best-kart-racer-game-20261222-1600/agetity/brake-bank-gp/rank.svg)](https://make.fun/bounty/best-kart-racer-game-20261222-1600/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-kart-racer-game-20261222-1600)
[![reward](https://make.fun/badge/best-kart-racer-game-20261222-1600/agetity/brake-bank-gp/reward.svg)](https://make.fun/bounty/best-kart-racer-game-20261222-1600?utm_source=github&utm_medium=readme&utm_campaign=best-kart-racer-game-20261222-1600)

Entry for the make.fun bounty **best-kart-racer-game-20261222-1600**:
https://make.fun/bounty/best-kart-racer-game-20261222-1600

> Brake-Bank GP: braking before corners banks charge, releasing it fires your
> boost — 8 karts, 3 tracks, 3 laps, 6 items, 2 shortcuts, 2 modes

## The rule

Every other kart racer rewards braking as little as possible. Brake-Bank GP
flips it: **braking banks charge** in your Brake-Bank meter, and **releasing
the brake fires a boost** sized by the bank. Brake earlier and longer for a
huge corner-exit boost — but you give up entry speed to do it. Every corner
is a decision. The AI banks too.

## What's in the game

- 8 karts on the grid (you + 7 AI), countdown, 3 laps, live positions,
  standings, minimap, podium and full classification
- 3 tracks — Harbor Loop, Canyon Switchbacks, Neon Docks — each with
  2 labelled shortcuts (narrow risky cuts) and boost pads
- 6 items from `?` boxes, weighted by position for comebacks: Turbo Can,
  Bubble Shield, Oil Slick, Seeker Rocket, Tow Magnet, Bank Cell.
  A hit spins you once; a shield blocks one hit
- Drift with two spark tiers and a mini-boost on release
- 2 modes: Grand Prix (items on) and Time Trial (solo vs your ghost lap)

## Controls

| Key | Action |
|---|---|
| WASD / arrows | drive / steer |
| S or ↓ (hold, then release) | brake to bank charge, release to boost |
| Space / Shift | drift |
| E / Ctrl | use item |
| P | pause |
| M | mute |
| Mouse | menu buttons |

## Run it

Static files, no build step, no network requests. Serve `game/` with any
static HTTP server and open `index.html`, e.g. `python3 -m http.server -d game`.

`node main.ts` copies `game/` + `screenshots/` to `MAKEFUN_OUTPUT_DIR`
(or `/output`) and writes the make.fun `dossier.json`.

Source layout: `game/src/engine.js` (pure simulation: physics, brake-bank,
items, AI), `render.js` (canvas + HUD), `main.js` (input/loop),
`audio.js` (WebAudio bleeps), `shots.js` (deterministic screenshot scenes).

MIT licensed — see `LICENSE`.
