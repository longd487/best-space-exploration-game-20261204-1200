// VOIDCHART — the survey ship Kestrel: motion, fuel and autopilot.
// Thrust is eight-way (WASD / arrows); a mouse click sets an autopilot
// waypoint and the ship steers itself there. The ship faces its velocity so
// it always looks like it is flying where it is going.

import { SHIP, STATION } from './config.js';

export function createShip() {
  return {
    x: STATION.x,
    y: STATION.y + 96,
    vx: 0,
    vy: 0,
    angle: -Math.PI / 2,
    fuel: 100,
    docked: true,
    autopilot: null, // { x, y } in world coordinates, or null
    thrusting: false,
  };
}

function clampSpeed(ship) {
  const speed = Math.hypot(ship.vx, ship.vy);
  if (speed > SHIP.maxSpeed) {
    ship.vx = (ship.vx / speed) * SHIP.maxSpeed;
    ship.vy = (ship.vy / speed) * SHIP.maxSpeed;
  }
}

export function updateShip(ship, input, dt) {
  ship.thrusting = false;
  let ax = 0;
  let ay = 0;
  if (input.up) ay -= 1;
  if (input.down) ay += 1;
  if (input.left) ax -= 1;
  if (input.right) ax += 1;

  // Any manual thrust cancels the autopilot: the pilot is always in charge.
  if (ax !== 0 || ay !== 0) ship.autopilot = null;

  if (ship.autopilot) {
    const dx = ship.autopilot.x - ship.x;
    const dy = ship.autopilot.y - ship.y;
    const dist = Math.hypot(dx, dy);
    if (dist < 26) {
      ship.autopilot = null;
    } else {
      // Ease off as the waypoint gets close so the ship settles on it.
      const power = Math.min(1, dist / 220);
      ax = (dx / dist) * power;
      ay = (dy / dist) * power;
    }
  }

  if (ax !== 0 || ay !== 0) {
    const len = Math.hypot(ax, ay);
    ship.vx += (ax / len) * SHIP.accel * dt;
    ship.vy += (ay / len) * SHIP.accel * dt;
    ship.thrusting = true;
    ship.docked = false;
    ship.fuel = Math.max(0, ship.fuel - (ship.autopilot ? SHIP.autoDrain : SHIP.thrustDrain) * dt);
  }

  // Exponential damping: the ship glides, it never stops dead.
  const damp = Math.exp(-SHIP.drag * dt);
  ship.vx *= damp;
  ship.vy *= damp;
  clampSpeed(ship);
  ship.x += ship.vx * dt;
  ship.y += ship.vy * dt;

  // The sector has edges. Bounce off them gently instead of leaving the map.
  if (ship.x < 40) { ship.x = 40; ship.vx = Math.abs(ship.vx) * 0.5; }
  if (ship.x > 4160) { ship.x = 4160; ship.vx = -Math.abs(ship.vx) * 0.5; }
  if (ship.y < 40) { ship.y = 40; ship.vy = Math.abs(ship.vy) * 0.5; }
  if (ship.y > 2960) { ship.y = 2960; ship.vy = -Math.abs(ship.vy) * 0.5; }

  // Face the direction of travel, easing the nose around.
  const speed = Math.hypot(ship.vx, ship.vy);
  if (speed > 12) {
    const target = Math.atan2(ship.vy, ship.vx);
    let diff = target - ship.angle;
    while (diff > Math.PI) diff -= Math.PI * 2;
    while (diff < -Math.PI) diff += Math.PI * 2;
    ship.angle += diff * Math.min(1, dt * 10);
  }

  // Docked range of the station refuels the ship and counts as docked while
  // the ship is slow; leaving under thrust undocks it (handled above).
  const stationDist = Math.hypot(ship.x - STATION.x, ship.y - STATION.y);
  if (stationDist < SHIP.refuelRadius) {
    ship.fuel = Math.min(100, ship.fuel + SHIP.refuelRate * dt);
    if (speed < 30) ship.docked = true;
  }
}

export function speedOf(ship) {
  return Math.hypot(ship.vx, ship.vy);
}
