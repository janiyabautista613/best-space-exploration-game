# Starfall Frontier

[![make.fun](https://make.fun/badge/best-space-exploration-game-20261204-1200.svg)](https://make.fun/competitions/best-space-exploration-game-20261204-1200)
[![rank](https://make.fun/badge/best-space-exploration-game-20261204-1200/janiyabautista613/best-space-exploration-game/rank.svg)](https://make.fun/competitions/best-space-exploration-game-20261204-1200)
[![reward](https://make.fun/badge/best-space-exploration-game-20261204-1200/janiyabautista613/best-space-exploration-game/reward.svg)](https://make.fun/competitions/best-space-exploration-game-20261204-1200)

A complete 2D space exploration game for the make.fun bounty
**"Make the best space exploration game"** (`best-space-exploration-game-20261204-1200`).

You are Captain of the survey ship **Kestrel** in the Virelia system. Chart all six
worlds, recover the five relics of the old starfarers, and bring the ship home to
Anchor Point station.

## The game

- **Six original worlds** — Ember (lava), Tidewater (ocean), Verdant (jungle),
  Frostbite (ice), Rust Hollow (derelict station), and The Maw (a hungry anomaly),
  each with its own look, surface detail, scan reward, and (for five of them) a relic.
- **Fuel is the route decision** — thrust burns fuel; mine ice asteroids for fuel,
  or skim the star's solar ring to recharge. Run dry far from help and the mission ends.
- **Hazards** — two asteroid belts, a burning solar flare ring, the Maw's gravity
  pull, and void pirate drones that chase and shoot.
- **Combat and mining** — blast asteroids for ore and ice, destroy pirates for salvage.
- **Scanning** — hold **E** near a world to chart it; the discovery log records
  everything found, with ore, data, and relic rewards.
- **Win / lose** — win by charting all six worlds, recovering all five relics, and
  docking at Anchor Point. Lose by hull destruction or by running out of fuel adrift.
- **HUD** — fuel and hull bars, ore / data / relic / charted / credit figures,
  mission clock, objectives list, discovery log, and a live minimap. A gold
  edge arrow points to the nearest uncharted world (or home, once the survey
  is done) with its distance, so you never guess which way to fly.
- **Feel** — Newtonian thrust and drift, engine flame, thruster particles,
  scan rings, synthesized WebAudio bleeps (no audio files), pause, and restart.
  Docked at Anchor Point the flare cannot touch you and the crew slowly
  patches the hull.
- **Deterministic** — the whole system is built from one fixed seed, so routes can
  be learned and every run plays the same map. No network requests at runtime.

## Controls

| Key | Action |
| --- | --- |
| W / ↑ | Thrust |
| A / D / ← / → | Steer |
| S / ↓ | Brake |
| E (hold) | Scan a nearby world |
| Click / Space | Fire the blaster (click aims, Space fires ahead) |
| P | Pause |
| M | Mute |
| R | Restart (on the end screens) |
| Enter | Launch / restart |

## Play it

```sh
node serve.ts   # then open http://localhost:8080
```

The game is plain static files under `game/` — no build step, no network.
Screenshots: `?shot=voyage`, `?shot=scan`, and `?shot=win` stage real game states
for capture; the title screen is the default view.

## Structure

- `game/index.html` — page, HUD, and end screens
- `game/src/config.js` — the Virelia system, ship tuning, scoring
- `game/src/random.js` — seeded randomness
- `game/src/world.js` — builds the star system, belts, and pirates
- `game/src/ship.js` — thrust / drift physics and the blaster
- `game/src/input.js` — keyboard and mouse
- `game/src/audio.js` — synthesized WebAudio sounds
- `game/src/render.js` — all procedural canvas drawing + minimap
- `game/src/hud.js` — HUD, objectives, discovery log
- `game/src/game.js` — state machine, scanning, combat, win / lose
- `game/src/main.js` — bootstrap and game loop
- `main.ts` — hand-in program (copies `game/` + `screenshots/`, writes `dossier.json`)

## License

MIT — see [LICENSE](LICENSE).
