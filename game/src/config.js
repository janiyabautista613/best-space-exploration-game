// Starfall Frontier configuration: the Virelia system, ship tuning and scoring.
// Every number here is a design choice for the route-planning puzzle: fuel is the
// currency of distance, and the outer worlds pay the best rewards.

export const WORLD_SEED = 20261204;
export const WORLD_RADIUS = 3200; // playable space is a disc of this radius around the star
export const STAR_RADIUS = 150;
export const SOLAR_RANGE = 620; // within this of the star the ship slowly recharges fuel

export const SHIP = {
  thrust: 260, // acceleration px/s^2 while thrusting
  turnSpeed: 3.4, // radians per second
  drag: 0.35, // velocity damping per second
  maxSpeed: 420,
  fuelBurn: 4.2, // fuel per second of thrust
  solarRecharge: 2.5, // fuel per second near the star
  brake: 1.6, // extra damping while braking
  fireCooldown: 0.22,
  bulletSpeed: 560,
  bulletLife: 1.1,
  radius: 14,
};

export const SCAN = {
  range: 260, // must be this close to a world's surface edge to scan
  seconds: 2.5, // hold E this long to chart a world
};

export const HAZARDS = {
  asteroidDamage: 9,
  pirateDamage: 6,
  flareDamage: 4, // per second inside the solar flare ring
  pirateCount: 5,
  asteroidCount: 90,
};

// The six worlds of Virelia. orbit = distance from the star, angle = starting orbit
// angle in radians, kind drives the planet's look and its scan reward.
export const PLANETS = [
  {
    id: 'ember', name: 'Ember', kind: 'lava', orbit: 780, angle: 0.6, radius: 74,
    color: '#e8572a', dark: '#7a1f08', accent: '#ffb347',
    blurb: 'a lava world, rivers of molten rock under a smoke sky',
    relic: 'Ember Core', relicBlurb: 'a reactor heart, still warm after a thousand years',
    reward: { ore: 30, data: 5 },
  },
  {
    id: 'tidewater', name: 'Tidewater', kind: 'ocean', orbit: 1120, angle: 2.4, radius: 86,
    color: '#2a7fd6', dark: '#0b3a6b', accent: '#7fd4ff',
    blurb: 'an endless ocean world, storms the size of continents',
    relic: null, relicBlurb: null,
    reward: { ore: 5, data: 30 },
  },
  {
    id: 'verdant', name: 'Verdant', kind: 'jungle', orbit: 1500, angle: 4.1, radius: 92,
    color: '#3fae5a', dark: '#123f22', accent: '#b8ff9e',
    blurb: 'a jungle world, green canopy hiding old ruins',
    relic: 'Seed Vault', relicBlurb: 'a vault of seeds from a dead homeworld, still viable',
    reward: { ore: 10, data: 15 },
  },
  {
    id: 'frostbite', name: 'Frostbite', kind: 'ice', orbit: 1950, angle: 5.5, radius: 80,
    color: '#bfe8ff', dark: '#4a7ea6', accent: '#ffffff',
    blurb: 'an ice world, frozen seas that burn as fuel',
    relic: 'Frozen Archive', relicBlurb: 'a data archive frozen in a glacier, intact',
    reward: { ore: 10, data: 10, fuel: 40 },
  },
  {
    id: 'rusthollow', name: 'Rust Hollow', kind: 'derelict', orbit: 2350, angle: 1.5, radius: 66,
    color: '#b08a4f', dark: '#5c4520', accent: '#ffd98a',
    blurb: 'a derelict ring station, dark and drifting',
    relic: 'Hollow Beacon', relicBlurb: 'a beacon that still calls the old fleet home',
    reward: { ore: 25, data: 20 },
  },
  {
    id: 'themaw', name: 'The Maw', kind: 'anomaly', orbit: 2780, angle: 3.4, radius: 58,
    color: '#8a5cff', dark: '#1d0b3d', accent: '#e0aaff',
    blurb: 'a swirling anomaly at the edge of the system, beautiful and hungry',
    relic: 'Horizon Shard', relicBlurb: 'a shard of frozen starlight from beyond the event horizon',
    reward: { ore: 5, data: 40 },
  },
];

export const STATION = {
  name: 'Anchor Point', orbit: 460, angle: 3.9, radius: 34,
  dockRange: 120, // within this of the station you are docked
};

export const SCORE = {
  ore: 10,
  data: 15,
  relic: 100,
  charted: 50,
  winBonus: 500,
};

export function creditsFor(state) {
  return (
    state.ore * SCORE.ore +
    state.data * SCORE.data +
    state.relics.length * SCORE.relic +
    state.charted.length * SCORE.charted +
    (state.phase === 'won' ? SCORE.winBonus : 0)
  );
}
