// The survey ship Kestrel: Newtonian thrust and drift, fuel burn, and the blaster.
// Steering is rotation + thrust (not arcade slide), so flying feels like space.

import { SHIP } from './config.js';

export function createShip(x, y) {
  return {
    x, y, vx: 0, vy: 0, angle: -Math.PI / 2,
    fuel: 100, hull: 100,
    thrusting: false,
    fireTimer: 0,
    invuln: 0, // brief grace after taking a hit
    flame: 0, // engine flame flicker, 0..1
  };
}

export function updateShip(ship, input, dt, world) {
  ship.fireTimer = Math.max(0, ship.fireTimer - dt);
  ship.invuln = Math.max(0, ship.invuln - dt);

  if (input.left) ship.angle -= SHIP.turnSpeed * dt;
  if (input.right) ship.angle += SHIP.turnSpeed * dt;

  ship.thrusting = false;
  if (input.thrust && ship.fuel > 0) {
    ship.thrusting = true;
    ship.vx += Math.cos(ship.angle) * SHIP.thrust * dt;
    ship.vy += Math.sin(ship.angle) * SHIP.thrust * dt;
    ship.fuel = Math.max(0, ship.fuel - SHIP.fuelBurn * dt);
    ship.flame = 0.6 + Math.random() * 0.4;
  } else {
    ship.flame = Math.max(0, ship.flame - dt * 4);
  }

  // Solar recharge: skimming close to the star tops the tanks back up.
  const dStar = Math.hypot(ship.x - world.star.x, ship.y - world.star.y);
  if (dStar < 620 && dStar > world.star.radius + 30) {
    ship.fuel = Math.min(100, ship.fuel + 2.5 * dt);
  }

  // Drag and braking, then clamp speed.
  const damp = input.brake ? SHIP.brake : SHIP.drag;
  const f = Math.max(0, 1 - damp * dt);
  ship.vx *= f;
  ship.vy *= f;
  const speed = Math.hypot(ship.vx, ship.vy);
  if (speed > SHIP.maxSpeed) {
    ship.vx = (ship.vx / speed) * SHIP.maxSpeed;
    ship.vy = (ship.vy / speed) * SHIP.maxSpeed;
  }

  ship.x += ship.vx * dt;
  ship.y += ship.vy * dt;

  // The Maw pulls: the anomaly's gravity drags the ship inward.
  const maw = world.planets.find((p) => p.id === 'themaw');
  if (maw) {
    const d = Math.hypot(ship.x - maw.x, ship.y - maw.y);
    if (d < 520 && d > maw.radius + 20) {
      const pull = 90 * (1 - d / 520);
      ship.vx += ((maw.x - ship.x) / d) * pull * dt;
      ship.vy += ((maw.y - ship.y) / d) * pull * dt;
    }
  }
}

export function fireBullet(ship, targetX, targetY) {
  if (ship.fireTimer > 0) return null;
  ship.fireTimer = SHIP.fireCooldown;
  const angle = Math.atan2(targetY - ship.y, targetX - ship.x);
  return {
    x: ship.x + Math.cos(angle) * 20,
    y: ship.y + Math.sin(angle) * 20,
    vx: Math.cos(angle) * SHIP.bulletSpeed + ship.vx * 0.4,
    vy: Math.sin(angle) * SHIP.bulletSpeed + ship.vy * 0.4,
    life: SHIP.bulletLife,
    friendly: true,
  };
}

export function damageShip(ship, amount) {
  if (ship.invuln > 0) return false;
  ship.hull = Math.max(0, ship.hull - amount);
  ship.invuln = 0.8;
  return true;
}
