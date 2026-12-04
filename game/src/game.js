// Starfall Frontier's game core: the state machine, the survey loop, pirates,
// collisions, scanning, docking, and the win / lose conditions.

import { WORLD_SEED, SCAN, HAZARDS, creditsFor } from './config.js';
import { buildSystem, distance } from './world.js';
import { createShip, updateShip, fireBullet, damageShip } from './ship.js';
import { logDiscovery, showBanner, announce } from './hud.js';
import { sfx } from './audio.js';

export function createGame(seed = WORLD_SEED) {
  const system = buildSystem(seed);
  const game = {
    seed,
    system,
    ship: createShip(system.station.x + 90, system.station.y + 60),
    phase: 'title', // title | playing | paused | won | lost
    time: 0, // wall-clock animation time
    missionTime: 0, // mission clock, only while playing
    state: { ore: 0, data: 0, relics: [], charted: [] },
    log: [],
    bullets: [], // player + pirate bolts
    particles: [],
    camera: { x: 0, y: 0 },
    scanTarget: null,
    scanProgress: 0,
    docked: false,
    loseReason: '',
    winStats: null,
    lowFuelWarned: false,
  };
  game.camera.x = game.ship.x;
  game.camera.y = game.ship.y;
  return game;
}

export function startGame(game) {
  game.phase = 'playing';
  game.missionTime = 0;
  game.log = [];
  logDiscovery(game, 'Kestrel launched from Anchor Point. The Virelia system awaits.');
  logDiscovery(game, 'Survey brief: chart six worlds, recover five relics, come home.');
  announce('Game started. Chart six worlds, recover five relics, return to Anchor Point.');
}

export function updateGame(game, input, dt) {
  game.time += dt;
  if (game.phase !== 'playing') return;
  game.missionTime += dt;

  updateShip(game.ship, input, dt, game.system);
  updateCamera(game, dt);
  updateScan(game, input, dt);
  updatePirates(game, dt);
  updateBullets(game, dt);
  updateParticles(game, dt);
  updateCollisions(game, dt);
  updateDocking(game, dt);
  updateWarnings(game);

  // Fire toward the mouse on click, or straight ahead on Space.
  if (input.clicked) {
    input.clicked = false;
    const b = fireBullet(game.ship, input.mouseWorldX, input.mouseWorldY);
    if (b) {
      game.bullets.push(b);
      sfx.shoot();
    }
  }

  if (game.ship.hull <= 0) return endGame(game, 'lost', 'Hull destroyed — the Kestrel broke apart among the asteroids.');
  if (game.ship.fuel <= 0 && Math.hypot(game.ship.vx, game.ship.vy) < 12) {
    return endGame(game, 'lost', 'Out of fuel, adrift in the dark — the frontier keeps the Kestrel.');
  }
}

function updateCamera(game, dt) {
  const targetX = game.ship.x + game.ship.vx * 0.35;
  const targetY = game.ship.y + game.ship.vy * 0.35;
  const k = Math.min(1, dt * 4);
  game.camera.x += (targetX - game.camera.x) * k;
  game.camera.y += (targetY - game.camera.y) * k;
}

function nearestScannable(game) {
  let best = null;
  let bestD = Infinity;
  for (const p of game.system.planets) {
    if (p.charted) continue;
    const d = distance(game.ship.x, game.ship.y, p.x, p.y) - p.radius;
    if (d < SCAN.range && d < bestD) {
      best = p;
      bestD = d;
    }
  }
  return best;
}

function updateScan(game, input, dt) {
  const target = nearestScannable(game);
  if (!target || !input.scan) {
    game.scanTarget = target;
    game.scanProgress = 0;
    return;
  }
  game.scanTarget = target;
  game.scanProgress += dt / SCAN.seconds;
  if (Math.random() < dt * 4) sfx.scanTick();
  if (game.scanProgress >= 1) chartPlanet(game, target);
}

function chartPlanet(game, planet) {
  planet.charted = true;
  game.state.charted.push(planet.id);
  game.state.ore += planet.reward.ore;
  game.state.data += planet.reward.data;
  if (planet.reward.fuel) game.ship.fuel = Math.min(100, game.ship.fuel + planet.reward.fuel);
  game.scanTarget = null;
  game.scanProgress = 0;
  sfx.scanDone();
  logDiscovery(game, `Charted ${planet.name} — ${planet.blurb}. +${planet.reward.ore} ore, +${planet.reward.data} data${planet.reward.fuel ? `, +${planet.reward.fuel} fuel` : ''}.`);
  if (planet.relic) {
    game.state.relics.push(planet.relic);
    sfx.relic();
    logDiscovery(game, `RELIC RECOVERED: ${planet.relic} — ${planet.relicBlurb}.`);
    showBanner(`RELIC RECOVERED — ${planet.relic.toUpperCase()}`);
  } else {
    showBanner(`${planet.name.toUpperCase()} CHARTED`);
  }
  announce(`${planet.name} charted. ${game.state.charted.length} of 6 worlds charted.`);
  burst(game, planet.x, planet.y, '#ffd76a', 26);
}

function updatePirates(game, dt) {
  for (const p of game.system.pirates) {
    if (!p.alive) continue;
    const d = distance(game.ship.x, game.ship.y, p.x, p.y);
    const home = game.system.planets.find((pl) => pl.id === p.home);
    let tx;
    let ty;
    if (d < 520) {
      tx = game.ship.x;
      ty = game.ship.y;
    } else if (home) {
      tx = home.x;
      ty = home.y;
    } else {
      tx = 0;
      ty = 0;
    }
    const ang = Math.atan2(ty - p.y, tx - p.x);
    const speed = d < 520 ? 190 : 120;
    p.vx += Math.cos(ang) * speed * dt;
    p.vy += Math.sin(ang) * speed * dt;
    const damp = Math.max(0, 1 - 0.8 * dt);
    p.vx *= damp;
    p.vy *= damp;
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    p.angle = Math.atan2(p.vy, p.vx);
    p.fireTimer -= dt;
    if (d < 460 && p.fireTimer <= 0) {
      p.fireTimer = 2.6 + Math.random() * 1.4;
      const a = Math.atan2(game.ship.y - p.y, game.ship.x - p.x);
      game.bullets.push({
        x: p.x, y: p.y,
        vx: Math.cos(a) * 300, vy: Math.sin(a) * 300,
        life: 2.2, friendly: false,
      });
      sfx.shoot();
    }
  }
}

function updateBullets(game, dt) {
  for (const b of game.bullets) {
    b.x += b.vx * dt;
    b.y += b.vy * dt;
    b.life -= dt;
  }
  game.bullets = game.bullets.filter((b) => b.life > 0);
  // Player bolts vs asteroids and pirates.
  for (const b of game.bullets) {
    if (!b.friendly || b.life <= 0) continue;
    for (const a of game.system.asteroids) {
      if (!a.alive) continue;
      if (distance(b.x, b.y, a.x, a.y) < a.radius + 4) {
        a.hp -= 1;
        b.life = 0;
        burst(game, b.x, b.y, '#cbb59a', 6);
        if (a.hp <= 0) {
          a.alive = false;
          if (a.ice) {
            game.ship.fuel = Math.min(100, game.ship.fuel + 15);
            logDiscovery(game, 'Mined an ice asteroid — +15 fuel.');
            showBanner('ICE MINED — +15 FUEL');
          } else {
            game.state.ore += a.ore;
            logDiscovery(game, `Mined a rock asteroid — +${a.ore} ore.`);
          }
          sfx.pickup();
          burst(game, a.x, a.y, a.ice ? '#9fd4ef' : '#cbb59a', 18);
        }
        break;
      }
    }
    if (b.life <= 0) continue;
    for (const p of game.system.pirates) {
      if (!p.alive) continue;
      if (distance(b.x, b.y, p.x, p.y) < 18) {
        p.hp -= 10;
        b.life = 0;
        burst(game, b.x, b.y, '#ff8a7a', 8);
        if (p.hp <= 0) {
          p.alive = false;
          game.state.ore += 12;
          logDiscovery(game, 'Void pirate destroyed — salvaged +12 ore from the wreck.');
          showBanner('PIRATE DESTROYED — +12 ORE SALVAGE');
          sfx.pickup();
          burst(game, p.x, p.y, '#ff6a5c', 30);
        }
        break;
      }
    }
  }
  game.bullets = game.bullets.filter((b) => b.life > 0);
}

function updateParticles(game, dt) {
  for (const pt of game.particles) {
    pt.x += pt.vx * dt;
    pt.y += pt.vy * dt;
    pt.life -= dt;
  }
  game.particles = game.particles.filter((pt) => pt.life > 0);
}

export function burst(game, x, y, color, n) {
  for (let i = 0; i < n; i++) {
    const a = Math.random() * Math.PI * 2;
    const sp = 40 + Math.random() * 140;
    game.particles.push({
      x, y,
      vx: Math.cos(a) * sp, vy: Math.sin(a) * sp,
      life: 0.5 + Math.random() * 0.5, max: 1,
      size: 1.5 + Math.random() * 2.5, color,
    });
  }
}

function updateCollisions(game, dt) {
  const ship = game.ship;
  // Asteroid impacts.
  for (const a of game.system.asteroids) {
    if (!a.alive) continue;
    if (distance(ship.x, ship.y, a.x, a.y) < a.radius + 12) {
      if (damageShip(ship, HAZARDS.asteroidDamage)) {
        sfx.hit();
        burst(game, ship.x, ship.y, '#ff8a7a', 14);
        logDiscovery(game, 'Asteroid impact! Hull damaged.');
        // Bounce the ship away so it cannot grind on one rock.
        const d = Math.max(1, distance(ship.x, ship.y, a.x, a.y));
        ship.vx = ((ship.x - a.x) / d) * 160;
        ship.vy = ((ship.y - a.y) / d) * 160;
      }
    }
  }
  // Pirate bolts.
  for (const b of game.bullets) {
    if (b.friendly || b.life <= 0) continue;
    if (distance(b.x, b.y, ship.x, ship.y) < 16) {
      b.life = 0;
      if (damageShip(ship, HAZARDS.pirateDamage)) {
        sfx.hit();
        burst(game, ship.x, ship.y, '#ff8a7a', 10);
        logDiscovery(game, 'Pirate fire hit the Kestrel! Hull damaged.');
      }
    }
  }
  // Pirate ramming.
  for (const p of game.system.pirates) {
    if (!p.alive) continue;
    if (distance(ship.x, ship.y, p.x, p.y) < 26) {
      if (damageShip(ship, HAZARDS.pirateDamage)) {
        sfx.hit();
        logDiscovery(game, 'A pirate rammed the Kestrel! Hull damaged.');
      }
    }
  }
  // The star's flare ring burns, scaled by real elapsed time — but a ship
  // docked at Anchor Point is safe: home base must never melt its own crew.
  // The burn scales with depth: skimming the outer edge of the recharge ring
  // is nearly free, diving close to the star is deadly. (A flat 4/s made
  // solar recharge a trap — refilling 50 fuel cost 80 hull, more than the
  // ship has — so the outer ring is now the safe way to refuel.)
  const dStar = distance(ship.x, ship.y, 0, 0);
  if (dStar < 620 && dStar > 200 && !game.docked) {
    const depth = 1 - (dStar - 200) / 420; // 1 at the star, 0 at the ring edge
    ship.hull = Math.max(0, ship.hull - HAZARDS.flareDamage * depth * dt);
  }
  // The star itself is fatal to touch; planets are solid.
  if (dStar < 150 + 12) {
    ship.hull = 0;
  }
  for (const p of game.system.planets) {
    if (distance(ship.x, ship.y, p.x, p.y) < p.radius + 10) {
      const d = Math.max(1, distance(ship.x, ship.y, p.x, p.y));
      ship.x = p.x + ((ship.x - p.x) / d) * (p.radius + 12);
      ship.y = p.y + ((ship.y - p.y) / d) * (p.radius + 12);
      ship.vx *= -0.3;
      ship.vy *= -0.3;
    }
  }
  // World edge: turn the ship back gently, scaled by real elapsed time.
  const dCenter = Math.hypot(ship.x, ship.y);
  if (dCenter > 3180) {
    ship.vx -= (ship.x / dCenter) * 120 * dt;
    ship.vy -= (ship.y / dCenter) * 120 * dt;
  }
}

function updateDocking(game, dt) {
  const st = game.system.station;
  const d = distance(game.ship.x, game.ship.y, st.x, st.y);
  const wasDocked = game.docked;
  game.docked = d < 120;
  if (game.docked) {
    // Parked at home the crew patches the hull, slowly but surely.
    game.ship.hull = Math.min(100, game.ship.hull + 2 * dt);
  }
  if (game.docked && !wasDocked) {
    game.ship.fuel = 100;
    game.ship.hull = Math.min(100, game.ship.hull + 25);
    sfx.dock();
    logDiscovery(game, 'Docked at Anchor Point — tanks full, hull patched +25.');
    if (game.state.charted.length === 6 && game.state.relics.length === 5) {
      endGame(game, 'won', '');
    } else {
      showBanner('DOCKED — FUEL FULL, HULL PATCHED');
    }
  }
}

function updateWarnings(game) {
  if (game.ship.fuel < 25 && !game.lowFuelWarned) {
    game.lowFuelWarned = true;
    showBanner('LOW FUEL — mine ice asteroids or skim the star', 3500);
    announce('Warning: fuel low.');
  }
  if (game.ship.fuel > 40) game.lowFuelWarned = false;
}

function endGame(game, phase, reason) {
  game.phase = phase;
  game.loseReason = reason;
  if (phase === 'won') {
    game.winStats = {
      credits: creditsFor({ ...game.state, phase: 'won' }),
      time: game.missionTime,
      ore: game.state.ore,
      data: game.state.data,
    };
    sfx.win();
    logDiscovery(game, `MISSION COMPLETE — six worlds charted, five relics home. ${game.winStats.credits} credits.`);
    announce('Mission complete. You won.');
  } else {
    sfx.lose();
    announce(`Mission failed. ${reason}`);
  }
}

// Staged scenes for screenshots: real game states, rendered by the same code.
// ?shot=title | voyage | scan | win
export function applyShotScene(game, scene) {
  if (scene === 'voyage') {
    game.phase = 'playing';
    const ember = game.system.planets.find((p) => p.id === 'ember');
    game.ship.x = ember.x - 260;
    game.ship.y = ember.y + 180;
    game.ship.vx = 120;
    game.ship.vy = -40;
    game.ship.angle = -0.5;
    game.ship.thrusting = true;
    game.ship.flame = 0.9;
    game.ship.fuel = 74;
    game.ship.hull = 88;
    game.state.ore = 18;
    game.state.data = 12;
    game.missionTime = 245;
    game.camera.x = game.ship.x;
    game.camera.y = game.ship.y;
    logDiscovery(game, 'Charted Tidewater — an endless ocean world, storms the size of continents. +5 ore, +30 data.');
    logDiscovery(game, 'Mined a rock asteroid — +4 ore.');
    logDiscovery(game, 'Void pirate destroyed — salvaged +12 ore from the wreck.');
  } else if (scene === 'scan') {
    game.phase = 'playing';
    const verdant = game.system.planets.find((p) => p.id === 'verdant');
    game.ship.x = verdant.x - (verdant.radius + 90);
    game.ship.y = verdant.y + 60;
    game.ship.vx = 0;
    game.ship.vy = 0;
    game.ship.angle = 0.3;
    game.ship.fuel = 61;
    game.ship.hull = 92;
    game.state.ore = 35;
    game.state.data = 45;
    game.state.charted = ['ember', 'tidewater'];
    game.system.planets.find((p) => p.id === 'ember').charted = true;
    game.system.planets.find((p) => p.id === 'tidewater').charted = true;
    game.state.relics = ['Ember Core'];
    game.scanTarget = verdant;
    game.scanProgress = 0.62;
    game.missionTime = 512;
    game.camera.x = game.ship.x;
    game.camera.y = game.ship.y;
    logDiscovery(game, 'Charted Ember — a lava world, rivers of molten rock under a smoke sky. +30 ore, +5 data.');
    logDiscovery(game, 'RELIC RECOVERED: Ember Core — a reactor heart, still warm after a thousand years.');
    logDiscovery(game, 'Charted Tidewater — an endless ocean world. +5 ore, +30 data.');
  } else if (scene === 'win') {
    game.phase = 'won';
    game.state.charted = ['ember', 'tidewater', 'verdant', 'frostbite', 'rusthollow', 'themaw'];
    for (const p of game.system.planets) p.charted = true;
    game.state.relics = ['Ember Core', 'Seed Vault', 'Frozen Archive', 'Hollow Beacon', 'Horizon Shard'];
    game.state.ore = 96;
    game.state.data = 120;
    game.ship.x = game.system.station.x + 90;
    game.ship.y = game.system.station.y + 60;
    game.ship.fuel = 100;
    game.ship.hull = 100;
    game.missionTime = 1180;
    game.camera.x = game.ship.x;
    game.camera.y = game.ship.y;
    game.winStats = { credits: creditsFor({ ...game.state, phase: 'won' }), time: 1180, ore: 96, data: 120 };
    logDiscovery(game, 'Charted The Maw — a swirling anomaly at the edge of the system. +5 ore, +40 data.');
    logDiscovery(game, 'RELIC RECOVERED: Horizon Shard — a shard of frozen starlight.');
    logDiscovery(game, `MISSION COMPLETE — six worlds charted, five relics home. ${game.winStats.credits} credits.`);
  }
  return game;
}
