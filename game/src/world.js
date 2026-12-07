// VOIDCHART — the Vela Reach itself. Builds the sector from a seed: the
// starfield, the nebulae, the asteroid belt, and the planets and anomalies
// from config, each with its own scan state.

import { WORLD, PLANETS, ANOMALIES, STATION } from './config.js';
import { makeRng } from './random.js';

export function buildSector(seed) {
  const rng = makeRng(seed);
  const stars = [];
  // Three parallax layers: far dust, mid stars, near bright stars.
  const layers = [
    { count: 340, sizeMin: 0.6, sizeMax: 1.2, depth: 0.2, bright: 0.45 },
    { count: 200, sizeMin: 1.0, sizeMax: 1.9, depth: 0.45, bright: 0.7 },
    { count: 90, sizeMin: 1.6, sizeMax: 2.6, depth: 0.7, bright: 1.0 },
  ];
  for (const layer of layers) {
    for (let i = 0; i < layer.count; i++) {
      stars.push({
        x: rng.range(0, WORLD.width),
        y: rng.range(0, WORLD.height),
        r: rng.range(layer.sizeMin, layer.sizeMax),
        depth: layer.depth,
        bright: layer.bright * rng.range(0.6, 1),
        twinkle: rng.range(0, Math.PI * 2),
      });
    }
  }

  const nebulae = [];
  const nebulaColors = ['#1d3a6e', '#4a235a', '#143d33', '#5a2e1d', '#243a5e'];
  for (let i = 0; i < 6; i++) {
    nebulae.push({
      x: rng.range(300, WORLD.width - 300),
      y: rng.range(300, WORLD.height - 300),
      r: rng.range(480, 860),
      color: nebulaColors[i % nebulaColors.length],
      alpha: rng.range(0.14, 0.26),
    });
  }

  // One broad asteroid belt sweeping diagonally across the sector, plus a
  // scattering of lone rocks elsewhere.
  const asteroids = [];
  for (let i = 0; i < 110; i++) {
    const t = rng.range(0, Math.PI * 2);
    const belt = rng.chance(0.75);
    const cx = belt ? 2100 + Math.cos(t) * rng.range(500, 1150) : rng.range(150, WORLD.width - 150);
    const cy = belt ? 1500 + Math.sin(t) * rng.range(260, 620) : rng.range(150, WORLD.height - 150);
    asteroids.push({
      x: cx, y: cy,
      r: rng.range(4, 16),
      rot: rng.range(0, Math.PI * 2),
      spin: rng.range(-0.25, 0.25),
      verts: Array.from({ length: 7 }, () => rng.range(0.7, 1.15)),
    });
  }

  const planets = PLANETS.map((p) => ({ ...p, scanned: false, scanT: 0 }));
  const anomalies = ANOMALIES.map((a) => ({ ...a, scanned: false, scanT: 0 }));
  return {
    seed,
    stars,
    nebulae,
    asteroids,
    planets,
    anomalies,
    station: { ...STATION },
  };
}

// Nearest unscanned planet or anomaly within maxDist of (x, y), or null.
// Planets sort first when two bodies are equally close: the survey comes
// before sightseeing.
export function nearestScannable(sector, x, y, maxDist) {
  let best = null;
  let bestD = maxDist;
  const consider = (body, kind) => {
    if (body.scanned) return;
    const d = Math.hypot(body.x - x, body.y - y) - body.radius;
    if (d < bestD || (d === bestD && kind === 'planet' && best && best.kind !== 'planet')) {
      best = { ...body, kind, dist: d };
      bestD = d;
    }
  };
  for (const p of sector.planets) consider(p, 'planet');
  for (const a of sector.anomalies) consider(a, 'anomaly');
  return best;
}

export function surveyedCount(sector) {
  return sector.planets.filter((p) => p.scanned).length;
}
