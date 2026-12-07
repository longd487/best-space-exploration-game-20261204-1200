// VOIDCHART — Kestrel Survey of the Vela Reach.
// Sector layout and tuning. Everything the game balances on lives here, so a
// single file retunes the whole survey: ship handling, scan rules, and the
// bodies worth reaching.

export const WORLD = { width: 4200, height: 3000 };

export const SHIP = {
  accel: 360,          // world units per second^2 under thrust
  maxSpeed: 330,       // hard cap on velocity
  drag: 0.6,           // exponential damping per second
  radius: 14,          // collision / drawing radius
  thrustDrain: 1.5,    // fuel per second under manual thrust
  autoDrain: 0.9,      // fuel per second under autopilot
  refuelRate: 28,      // fuel per second while inside station range
  refuelRadius: 170,   // distance from the station that counts as docked range
  scanAssist: 150,     // autopilot stops this far from a scan target
};

export const SCAN = {
  radius: 165,         // how close the ship must be to start a scan
  channelSec: 1.4,     // seconds a scan channel takes to complete
};

export const STATION = {
  name: 'Kestrel Anchorage',
  x: 620, y: 1500, radius: 52,
};

// Six planets, each one a survey objective. `resource` + `amount` is what a
// completed scan pays into the ledger.
export const PLANETS = [
  { id: 'emberis',  name: 'Emberis',  kind: 'Lava world',   x: 1180, y: 640,  radius: 74,  color: '#e25822', glow: '#ff7a3c', ring: false, resource: 'ore',     amount: 18, blurb: 'Magma seas under a sulphur sky. The crust is thin enough to mine from orbit.' },
  { id: 'thalassa', name: 'Thalassa', kind: 'Ocean world',  x: 2920, y: 700,  radius: 88,  color: '#2f7fd0', glow: '#5fb2ff', ring: false, resource: 'data',    amount: 22, blurb: 'A world ocean with no land at all. Sonar returns show structures that should not be there.' },
  { id: 'ferrum',   name: 'Ferrum',   kind: 'Rust desert',  x: 3420, y: 1680, radius: 66,  color: '#b0653a', glow: '#d08a56', ring: false, resource: 'ore',     amount: 14, blurb: 'Iron dunes as far as the eye can see, and the wrecks of miners who came first.' },
  { id: 'viridia',  name: 'Viridia',  kind: 'Jungle world', x: 1480, y: 2260, radius: 80,  color: '#4fae4f', glow: '#7dd87d', ring: false, resource: 'data',    amount: 20, blurb: 'A greenhouse world. The canopy hides ruins that predate every known chart.' },
  { id: 'glacies',  name: 'Glacies',  kind: 'Ice world',    x: 2620, y: 2460, radius: 70,  color: '#bfe3f2', glow: '#dff2ff', ring: false, resource: 'data',    amount: 16, blurb: 'Kilometres of blue ice over a black ocean. Something moves under the floes.' },
  { id: 'aurelia',  name: 'Aurelia',  kind: 'Ringed giant', x: 3780, y: 860,  radius: 118, color: '#e8c15a', glow: '#ffd97a', ring: true,  resource: 'credits', amount: 30, blurb: 'A golden giant with rings of helium-3 ice. The richest claim in the Reach.' },
];

// Three anomaly sites: optional finds that pay data and credits but do not
// count toward the six-planet survey.
export const ANOMALIES = [
  { id: 'halcyon',  name: 'MSV Halcyon',         kind: 'Derelict freighter', x: 2120, y: 1320, radius: 40, color: '#9aa7b5', data: 15, credits: 10, blurb: 'A colony freighter, dead in space for forty years. Her logs are intact.' },
  { id: 'monolith', name: 'The Silent Monolith', kind: 'Ancient artifact',   x: 920,  y: 2720, radius: 36, color: '#c9b8ff', data: 25, credits: 0,  blurb: 'A slab of black glass older than the Reach itself. It hums when scanned.' },
  { id: 'comet',    name: 'Comet K-9',           kind: 'Comet',               x: 3320, y: 2620, radius: 34, color: '#8fd8e8', data: 10, credits: 8,  blurb: 'A dirty snowball trailing volatiles. Easy pickings for a careful pilot.' },
];

export const SEED_DEFAULT = 7;
