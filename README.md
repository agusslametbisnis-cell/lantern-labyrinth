# 🏮 Lantern Labyrinth

![make.fun](https://make.fun/badge/best-maze-game-20261212-1200.svg)
![rank](https://make.fun/badge/best-maze-game-20261212-1200/agusslametbisnis-cell/lantern-labyrinth/rank.svg)
![reward](https://make.fun/badge/best-maze-game-20261212-1200/agusslametbisnis-cell/lantern-labyrinth/reward.svg)

**🔑 3 KEYS · 🚪 1 LOCKED GATE · 👁 SENTINELS HUNT YOU**

Entry for the make.fun [bounty page](https://make.fun/bounty/best-maze-game-20261212-1200).

A bright maze game for the browser. You are the lantern keeper:
gather three brass keys scattered through five saturated labyrinths,
keep ahead of the red sentinels that hunt you from level two, and
escape through the gate.

## How it plays

- **Five themed levels** — Verdant Court, Ember Arcade, Tide Vault,
  Violet Chapel, Solar Keep. Mazes grow, sentinels multiply, and
  your lantern radius shrinks.
- **Keys before gate** — the exit stays locked until all three keys
  are held; the HUD shows key pips, a compass direction, and the
  true maze-step distance to your next objective.
- **Hunting sentinels** — from level two they pathfind toward you.
  Getting caught sends you back to the entrance with a step penalty.
- **Map that fills as you go** — a fog-of-war minimap reveals cells
  around you, plus a breadcrumb trail of where you have walked.
- **Timed and counted** — every run shows elapsed time, steps versus
  par, catches, and a one-to-three star rating at the gate.

## Controls

Arrow keys or WASD to move (hold to glide), swipe on touch screens,
or use the on-screen D-pad. Enter starts and advances levels,
R restarts the current level.

## Run it

Serve `game/` with any static HTTP server and open `index.html`.
No build step, no network requests. Screenshot states are built in:
`?shot=start`, `?shot=play`, `?shot=end` (with `&seed=7`).

`main.ts` (Node 22) hands the entry in: it copies `game/` and
`screenshots/` to the output directory and writes `dossier.json`
with the kit library in `vendor/makefun-game.ts`.

## Source layout

- `game/src/maze.js` — seeded maze generation, pathfinding, objectives
- `game/src/themes.js` — five level themes and difficulty specs
- `game/src/render.js` — canvas maze, lantern glow, fog-of-war minimap
- `game/src/input.js` — keyboard, swipe and D-pad input
- `game/src/main.js` — game state, sentinel AI, HUD, screenshot states
