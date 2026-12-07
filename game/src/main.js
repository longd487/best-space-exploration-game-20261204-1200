// VOIDCHART — Kestrel Survey of the Vela Reach.
// Wires the sector, the ship, the input and the renderer together: the game
// loop, the scan channel, the win/lose phases, and the ?shot= demo states
// the screenshots are taken from.

import { WORLD, SHIP, SCAN, STATION, SEED_DEFAULT } from './config.js';
import { buildSector, nearestScannable, surveyedCount } from './world.js';
import { createShip, updateShip, speedOf } from './ship.js';
import { createInput } from './input.js';
import { createLedger, createLog, solNow, formatSol } from './log.js';
import { drawScene, drawMinimap, updateHud } from './render.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const mini = document.getElementById('minimap');
const mctx = mini.getContext('2d');

const dom = {
  fuel: document.getElementById('res-fuel'),
  fuelBar: document.getElementById('fuel-bar'),
  ore: document.getElementById('res-ore'),
  data: document.getElementById('res-data'),
  credits: document.getElementById('res-credits'),
  objective: document.getElementById('objective'),
  logList: document.getElementById('log-list'),
  scanPrompt: document.getElementById('scan-prompt'),
  overlayTitle: document.getElementById('overlay-title'),
  overlayVictory: document.getElementById('overlay-victory'),
  overlayAdrift: document.getElementById('overlay-adrift'),
  victoryStats: document.getElementById('victory-stats'),
  pausedBadge: document.getElementById('paused-badge'),
};

const params = new URLSearchParams(location.search);
const seed = Number(params.get('seed')) || SEED_DEFAULT;
const shot = params.get('shot'); // start | play | survey | end | null
const DEMO = shot !== null;

let sector = buildSector(seed);
let ship = createShip();
let ledger = createLedger();
let log = createLog();
const input = createInput(canvas);

const game = {
  phase: 'title', // title | playing | victory | adrift
  elapsed: 0,
  channel: null, // { body, kind, t, dur }
  nearTarget: null,
  particles: [],
  pulses: [],
  paused: false,
  log,
};

function fmtTime(sec) {
  const m = Math.floor(sec / 60);
  const s = Math.floor(sec % 60);
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

function completeScan(body, kind) {
  body.scanned = true;
  game.pulses.push({ x: body.x, y: body.y, r0: body.radius, r1: body.radius + 260, born: performance.now(), dur: 900 });
  const sol = solNow(game.elapsed);
  if (kind === 'planet') {
    ledger[body.resource] += body.amount;
    log.add('survey', `${body.name} surveyed — ${body.kind}. +${body.amount} ${body.resource.toUpperCase()}. ${body.blurb}`, sol);
  } else {
    ledger.data += body.data;
    ledger.credits += body.credits;
    log.add('find', `${body.name} surveyed — ${body.kind}. +${body.data} DATA, +${body.credits} CR. ${body.blurb}`, sol);
  }
  if (surveyedCount(sector) === sector.planets.length) {
    game.phase = 'victory';
    log.add('info', `Sector survey complete. All six planets charted in ${fmtTime(game.elapsed)}.`, solNow(game.elapsed));
    dom.victoryStats.textContent = `ORE ${ledger.ore} · DATA ${ledger.data} · CREDITS ${ledger.credits} · TIME ${fmtTime(game.elapsed)}`;
  }
}

function resetGame() {
  sector = buildSector(seed);
  ship = createShip();
  ledger = createLedger();
  log = createLog();
  game.log = log;
  game.phase = 'playing';
  game.elapsed = 0;
  game.channel = null;
  game.nearTarget = null;
  game.particles = [];
  game.pulses = [];
  log.add('info', 'Survey restarted. Kestrel Anchorage is behind you; the Reach is ahead.', solNow(0));
}

function applyShot(name) {
  // Demo states for the screenshots: a fixed, composed scene per shot. The
  // logic loop is frozen in demo mode, so what you see is what is captured.
  const sol = (t) => solNow(t);
  if (name === 'start') {
    game.phase = 'title';
    log.add('info', 'Welcome aboard, Surveyor. The Vela Reach awaits its first chart.', sol(0));
  } else if (name === 'play') {
    game.phase = 'playing';
    game.elapsed = 312;
    ship.x = 3480;
    ship.y = 1080;
    ship.vx = 120;
    ship.vy = 40;
    ship.angle = Math.atan2(40, 120);
    ship.fuel = 76;
    ship.docked = false;
    ship.autopilot = { x: 3620, y: 980 };
    sector.planets[0].scanned = true; // Emberis
    sector.planets[1].scanned = true; // Thalassa
    ledger.ore = 18;
    ledger.data = 22;
    log.add('info', 'Launched from Kestrel Anchorage. Autopilot engaged.', sol(4));
    log.add('survey', 'Emberis surveyed — Lava world. +18 ORE. Magma seas under a sulphur sky.', sol(148.2));
    log.add('survey', 'Thalassa surveyed — Ocean world. +22 DATA. Sonar returns show structures that should not be there.', sol(290.6));
    for (let i = 0; i < 14; i++) {
      game.particles.push({
        x: ship.x - 20 - i * 9, y: ship.y + 8 - i * 2,
        vx: -30, vy: 0, life: 0.5, maxLife: 0.5, size: 2.5, color: 'rgba(255,180,90,0.8)',
      });
    }
  } else if (name === 'survey') {
    game.phase = 'playing';
    game.elapsed = 640;
    const thalassa = sector.planets[1];
    ship.x = thalassa.x;
    ship.y = thalassa.y + thalassa.radius + 130;
    ship.vx = 0;
    ship.vy = 0;
    ship.angle = -Math.PI / 2;
    ship.fuel = 61;
    ship.docked = false;
    game.channel = { body: thalassa, kind: 'planet', t: 0.8, dur: SCAN.channelSec };
    sector.planets[0].scanned = true;
    sector.planets[2].scanned = true;
    sector.planets[3].scanned = true;
    ledger.ore = 32;
    ledger.data = 20;
    log.add('survey', 'Emberis surveyed — Lava world. +18 ORE.', sol(148.2));
    log.add('survey', 'Ferrum surveyed — Rust desert. +14 ORE.', sol(320.4));
    log.add('find', 'MSV Halcyon surveyed — Derelict freighter. +15 DATA, +10 CR.', sol(410.9));
    log.add('survey', 'Viridia surveyed — Jungle world. +20 DATA.', sol(512.7));
  } else if (name === 'end') {
    game.phase = 'victory';
    game.elapsed = 872;
    for (const p of sector.planets) p.scanned = true;
    sector.anomalies[0].scanned = true;
    sector.anomalies[1].scanned = true;
    ledger.ore = 44;
    ledger.data = 83;
    ledger.credits = 48;
    ship.fuel = 42;
    ship.x = 900;
    ship.y = 1500;
    ship.vx = 0;
    ship.vy = 0;
    ship.angle = Math.PI;
    ship.docked = false;
    log.add('survey', 'Emberis surveyed — Lava world. +18 ORE.', sol(148.2));
    log.add('survey', 'Thalassa surveyed — Ocean world. +22 DATA.', sol(290.6));
    log.add('survey', 'Ferrum surveyed — Rust desert. +14 ORE.', sol(320.4));
    log.add('survey', 'Viridia surveyed — Jungle world. +20 DATA.', sol(512.7));
    log.add('survey', 'Glacies surveyed — Ice world. +16 DATA.', sol(640.1));
    log.add('survey', 'Aurelia surveyed — Ringed giant. +30 CR.', sol(790.5));
    log.add('find', 'MSV Halcyon surveyed — Derelict freighter. +15 DATA, +10 CR.', sol(410.9));
    log.add('info', 'Sector survey complete. All six planets charted in 14:32.', sol(872));
    dom.victoryStats.textContent = 'ORE 44 · DATA 83 · CREDITS 48 · TIME 14:32';
  }
}

function showOverlays() {
  dom.overlayTitle.classList.toggle('hidden', game.phase !== 'title');
  dom.overlayVictory.classList.toggle('hidden', game.phase !== 'victory');
  dom.overlayAdrift.classList.toggle('hidden', game.phase !== 'adrift');
  dom.pausedBadge.classList.toggle('hidden', !game.paused);
}

function viewFor() {
  return {
    x: Math.max(0, Math.min(WORLD.width - 1280, ship.x - 640)),
    y: Math.max(0, Math.min(WORLD.height - 720, ship.y - 360)),
    w: 1280,
    h: 720,
  };
}

function screenToWorld(sx, sy, view) {
  const rect = canvas.getBoundingClientRect();
  const scaleX = canvas.width / rect.width;
  const scaleY = canvas.height / rect.height;
  return { x: view.x + sx * scaleX, y: view.y + sy * scaleY };
}

function update(dt, now) {
  if (game.phase === 'title') {
    // Any key or click launches the survey.
    if (input.wasPressed('KeyE') || input.takeClick()) {
      game.phase = 'playing';
      log.add('info', 'Launched from Kestrel Anchorage. The Reach is ahead.', solNow(0));
    }
    return;
  }
  if (game.phase === 'victory' || game.phase === 'adrift') {
    if (input.wasPressed('KeyR')) resetGame();
    return;
  }
  if (input.wasPressed('KeyP')) game.paused = !game.paused;
  if (game.paused) return;

  game.elapsed += dt;
  updateShip(ship, input, dt);

  // Exhaust particles while thrusting.
  if (ship.thrusting && ship.fuel > 0) {
    const bx = ship.x - Math.cos(ship.angle) * 14;
    const by = ship.y - Math.sin(ship.angle) * 14;
    game.particles.push({
      x: bx, y: by,
      vx: -Math.cos(ship.angle) * 60 + (Math.random() - 0.5) * 30,
      vy: -Math.sin(ship.angle) * 60 + (Math.random() - 0.5) * 30,
      life: 0.45, maxLife: 0.45, size: 2.5, color: 'rgba(255,180,90,0.8)',
    });
  }
  for (const pt of game.particles) {
    pt.x += pt.vx * dt;
    pt.y += pt.vy * dt;
    pt.life -= dt;
  }
  game.particles = game.particles.filter((pt) => pt.life > 0);
  game.pulses = game.pulses.filter((p) => now - p.born < p.dur);

  // Clicks: autopilot, or a scan target when one is clicked directly.
  const click = input.takeClick();
  if (click) {
    const view = viewFor();
    const target = screenToWorld(click.sx, click.sy, view);
    let body = null;
    let bestD = 1e9;
    for (const b of [...sector.planets, ...sector.anomalies]) {
      const d = Math.hypot(b.x - target.x, b.y - target.y);
      if (d < b.radius + 50 && d < bestD) { body = b; bestD = d; }
    }
    if (body) {
      const dx = ship.x - body.x;
      const dy = ship.y - body.y;
      const len = Math.hypot(dx, dy) || 1;
      ship.autopilot = {
        x: body.x + (dx / len) * (body.radius + SHIP.scanAssist),
        y: body.y + (dy / len) * (body.radius + SHIP.scanAssist),
      };
    } else {
      ship.autopilot = { x: target.x, y: target.y };
    }
  }

  // Scanning: E starts a channel on the nearest scannable body in range.
  game.nearTarget = nearestScannable(sector, ship.x, ship.y, SCAN.radius);
  if (game.channel) {
    const body = game.channel.body;
    const dist = Math.hypot(body.x - ship.x, body.y - ship.y) - body.radius;
    if (dist > SCAN.radius + 40 || body.scanned) {
      game.channel = null; // Drifted out of range: the scan aborts.
    } else {
      game.channel.t += dt;
      if (game.channel.t >= game.channel.dur) {
        const done = game.channel;
        game.channel = null;
        completeScan(done.body, done.kind);
      }
    }
  } else if (input.wasPressed('KeyE') && game.nearTarget) {
    game.channel = { body: game.nearTarget, kind: game.nearTarget.kind, t: 0, dur: SCAN.channelSec };
  }

  // Out of fuel, dead in space, far from home: adrift.
  const stationDist = Math.hypot(ship.x - STATION.x, ship.y - STATION.y);
  if (ship.fuel <= 0 && speedOf(ship) < 8 && stationDist > SHIP.refuelRadius) {
    game.phase = 'adrift';
    log.add('warn', 'Fuel exhausted. Kestrel is adrift — press R to restart the survey.', solNow(game.elapsed));
  }
}

let last = performance.now();
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  if (!DEMO) update(dt, now);
  const view = viewFor();
  drawScene(ctx, view, sector, ship, game, now);
  drawMinimap(mctx, sector, ship);
  updateHud(dom, game, ship, ledger, sector);
  showOverlays();
  input.endFrame();
  requestAnimationFrame(frame);
}

if (shot) applyShot(shot);
requestAnimationFrame(frame);
