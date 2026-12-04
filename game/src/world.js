// The Virelia system: builds the star, the six worlds, the station, the asteroid
// belts (ore and ice), and the void pirate patrols, all from one fixed seed.

import { WORLD_SEED, WORLD_RADIUS, STAR_RADIUS, PLANETS, STATION, HAZARDS } from './config.js';
import { mulberry32, range, hashString } from './random.js';

export function buildSystem(seed = WORLD_SEED) {
  const rng = mulberry32(seed);
  const star = { x: 0, y: 0, radius: STAR_RADIUS };

  const planets = PLANETS.map((def) => ({
    ...def,
    x: Math.cos(def.angle) * def.orbit,
    y: Math.sin(def.angle) * def.orbit,
    charted: false,
    // deterministic surface detail: craters / storms / ruins, seeded per world
    spots: Array.from({ length: 9 }, (_, i) => {
      const r = mulberry32(hashString(def.id) + i * 97);
      return {
        a: r() * Math.PI * 2,
        d: r() * 0.62,
        s: range(r, 0.08, 0.22),
        light: r() > 0.5,
      };
    }),
    ring: def.kind === 'derelict' || def.kind === 'anomaly',
  }));

  const station = {
    ...STATION,
    x: Math.cos(STATION.angle) * STATION.orbit,
    y: Math.sin(STATION.angle) * STATION.orbit,
  };

  // Two asteroid belts: an inner rock belt and an outer ice belt (ice refuels).
  const asteroids = [];
  for (let i = 0; i < HAZARDS.asteroidCount; i++) {
    const belt = i < 55 ? 0 : 1;
    const orbit = belt === 0 ? range(rng, 950, 1350) : range(rng, 2050, 2650);
    const angle = rng() * Math.PI * 2;
    const ice = belt === 1 && rng() < 0.45;
    asteroids.push({
      x: Math.cos(angle) * orbit,
      y: Math.sin(angle) * orbit,
      radius: range(rng, 9, 26),
      spin: range(rng, -1.2, 1.2),
      rot: rng() * Math.PI * 2,
      verts: Array.from({ length: 8 }, () => range(rng, 0.72, 1.15)),
      ice,
      ore: ice ? 0 : Math.floor(range(rng, 2, 6)),
      hp: 3,
      alive: true,
    });
  }

  // Void pirates: fast drones that patrol the outer worlds and chase the ship.
  const pirates = [];
  for (let i = 0; i < HAZARDS.pirateCount; i++) {
    const home = planets[2 + (i % 4)];
    pirates.push({
      x: home.x + range(rng, -260, 260),
      y: home.y + range(rng, -260, 260),
      vx: 0, vy: 0,
      angle: rng() * Math.PI * 2,
      hp: 30,
      fireTimer: range(rng, 1, 3),
      alive: true,
      home: home.id,
    });
  }

  // Background stars and nebula puffs, fixed so the sky never changes.
  const skyRng = mulberry32(seed + 77);
  const stars = Array.from({ length: 420 }, () => ({
    x: range(skyRng, -WORLD_RADIUS, WORLD_RADIUS),
    y: range(skyRng, -WORLD_RADIUS, WORLD_RADIUS),
    s: range(skyRng, 0.5, 2.2),
    tw: skyRng() * Math.PI * 2,
    warm: skyRng() > 0.7,
  }));
  const nebulae = Array.from({ length: 14 }, () => ({
    x: range(skyRng, -WORLD_RADIUS * 0.8, WORLD_RADIUS * 0.8),
    y: range(skyRng, -WORLD_RADIUS * 0.8, WORLD_RADIUS * 0.8),
    r: range(skyRng, 260, 620),
    hue: [265, 200, 320, 20, 150][Math.floor(skyRng() * 5)],
  }));

  return { star, planets, station, asteroids, pirates, stars, nebulae };
}

export function distance(ax, ay, bx, by) {
  return Math.hypot(ax - bx, ay - by);
}
