# Upfall Isles

[![Make Minecraft entry](https://make.fun/badge/make-minecraft-01.svg)](https://make.fun/bounty/make-minecraft-01)
[![Rank in Make Minecraft](https://make.fun/badge/make-minecraft-01/h05meigames/upfall-isles/rank.svg)](https://make.fun/bounty/make-minecraft-01)
[![Reward in Make Minecraft](https://make.fun/badge/make-minecraft-01/h05meigames/upfall-isles/reward.svg)](https://make.fun/bounty/make-minecraft-01)

A 2D voxel sandbox with one rule of the genre turned over: **G flips gravity.** You fall up, land on
the underside of a sky isle, and keep mining as if the ceiling were the floor. Everything loose
falls the other way with you, so a shaft full of driftdust becomes a chimney when you flip.

Eight shards end a run: four are buried in the Deep, the great landmass you spawn on, and four hang
under the sky isles above it. Cinder burns on touch, and there is nothing at all above the highest
isle or under the Deep's belly — walk or fall out of the world and the run is over.

## Play

Open `game/index.html` from any static server, or from this repository:

```sh
node serve.ts            # serves game/ on http://localhost:8080
```

| Key | Action |
| --- | --- |
| `A` / `D` | walk |
| `W` or `Space` | jump (against gravity) |
| `G` | flip gravity |
| left mouse | mine the aimed block |
| right mouse | build the selected block |
| `1` – `4` | pick loam, slatestone, cloudstone or driftdust |
| `P` / `Esc` | pause |
| `M` | mute |

Mine blocks to fill the hotbar, build with what you carry, and use `G` mid-fall to catch yourself:
flipping back is the only brake there is. The clock runs until the eighth shard; your best descent
is kept in the browser.

## What is here

- `game/` — the game as static files: `index.html` and its ES modules, no build step and no network
  request. `src/config.js` holds every tuning number and the block table; `src/world.js` generates
  the Deep and the isles and runs the falling blocks; `src/player.js` is the body and its gravity;
  `src/art.js` paints every texture, the delver and the title poster in code; `src/audio.js`
  synthesises all of the sound; `src/render.js` draws the world, the HUD and the screens.
- `screenshots/` — four renders of the game: title, the upfall, the deep, and a finished run.
- `main.ts` — hands the entry in: copies `game/` and `screenshots/` to `/output` and writes
  `dossier.json` with the vendored make.fun library.
- `shots.json` — the scene behind each screenshot (`?shot=start|upfall|deep|win&seed=7`).
- `tools/` — local development helpers that render a scene or play a short session in headless
  Chromium. Nothing in `game/` uses them.

Hand it in locally:

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

MIT licensed. Built for make.fun's [Make Minecraft](https://make.fun/bounty/make-minecraft-01)
bounty.
