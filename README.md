# SLIDE RUN — animated 3D runner

A playable browser version of the SLIDE RUN lane runner: a rigged 3D character that actually
runs, jumps and slides on a stone bridge, with an Arabic RTL interface.

Open `index.html` on a phone or a desktop browser. No build step, no CDN, no network calls:
three.js and every model are served from this folder.

## Controls

- Swipe left / right (or arrow keys) — change lane
- Swipe up (or arrow up / space) — jump
- Swipe down (or arrow down) — slide under the red gates
- Tap **ابدأ** to start, **العب تاني** to restart

## What is in the build

- Three lanes, obstacles that you jump over, slide under, or dodge by changing lane
- Coins, distance counter, best score kept in `localStorage`
- Speed rises with distance; a hit ends the run

## Tech

- `three.js` r160, self-hosted (`js/three.module.js`), loaded through an import map
- One HTML file, one ES module (`src/main.js`), one stylesheet
- Rendering: WebGL, PCF soft shadows, 1024 shadow map, pixel ratio capped at 2

## Assets

| Asset | Source | License |
| --- | --- | --- |
| Character `assets/Barbarian.glb` | KayKit — Adventurers 2.0 (Kay Lousberg), https://kaylousberg.itch.io/kaykit-adventurers | CC0 1.0 |
| Animations `assets/MovementBasic.glb`, `MovementAdvanced.glb`, `General.glb` | KayKit — Character Animations 1.1 (Kay Lousberg), https://kaylousberg.itch.io/kaykit-character-animations | CC0 1.0 |
| three.js | https://threejs.org | MIT |

License texts are in `assets/LICENSE_KayKit_Adventurers.txt` and
`assets/LICENSE_KayKit_Animations.txt`.

Animation clips used: `Running_A` (run), `Jump_Full_Short` (jump), `Crouching` (slide),
`Death_A` (hit).

## Limits

One character on a plain track. It is not the full scene of the reference image: no art
assets for the world, no menus, no garage, no levels, no sound. The world is procedural
(stone bridge, floating islands, distant castles, clouds).
