# PEARL CURRENT — Reef Courier

[![make.fun](https://make.fun/badge/best-arcade-game-20261201-2000.svg)](https://make.fun/c/best-arcade-game-20261201-2000)
[![rank](https://make.fun/badge/best-arcade-game-20261201-2000/phothan26/makefun-arcade-game/rank.svg)](https://make.fun/c/best-arcade-game-20261201-2000)
[![reward](https://make.fun/badge/best-arcade-game-20261201-2000/phothan26/makefun-arcade-game/reward.svg)](https://make.fun/c/best-arcade-game-20261201-2000)

You are the courier of a reef at dusk, piloting a small glass-domed
submersible called the *Lanternfish* through a living coral canyon. Collect
the glowing pearls the reef sheds each evening and deliver them before the
current sweeps them away — and mind the coral spires, the drifting urchin
mines, and the moray eels that lunge from the dark.

## How to play

Serve the game and open it in a desktop browser:

```sh
node serve.ts
# open http://localhost:8080
```

Steer the sub through the canyon and collect pearls. Each pearl is worth
100 points; pickups within a few seconds of each other build a combo
multiplier up to ×5. A rare golden pearl is worth 500. Hitting a coral
spire, an urchin mine or a lunging eel costs one of your three hull lights;
lose all three and the run ends. Each wave lasts about 45 seconds and the
next one is faster, with denser spires, more urchins and quicker eels.

## Controls

- **Arrow keys / WASD** — steer the sub
- **Mouse** — the sub glides toward the pointer
- **Space / Shift** — dash (spends boost meter)
- **P** — pause
- **M** — mute
- **R / Enter** — dive again from the game-over screen

## Notes

- Original game: its own idea, art, sounds and names. Everything is drawn
  procedurally on a 2D canvas and all sound is synthesised with WebAudio —
  no image or audio assets, no network request at runtime, no build step.
- Static files under `game/` only: `game/index.html` plus ES modules under
  `game/src/`. Screenshots in `screenshots/` are real renders of this
  game's own code, staged deterministically with `?shot=<name>&seed=1`.
- Run `MAKEFUN_OUTPUT_DIR=out node main.ts` to produce the hand-in bundle
  (`game/`, `screenshots/`, `dossier.json`) in `out/`.
