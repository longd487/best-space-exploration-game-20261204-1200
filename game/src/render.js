// VOIDCHART — all drawing: the star map, the ship, the minimap, and the
// HUD. Canvas draws the world; the DOM draws the numbers and the log, so the
// figures stay crisp at any zoom.

import { WORLD } from './config.js';
import { surveyedCount } from './world.js';
import { formatSol } from './log.js';

function screenPos(view, x, y) {
  return { sx: x - view.x, sy: y - view.y };
}

function drawBackground(ctx, view, sector, now) {
  ctx.fillStyle = '#04060d';
  ctx.fillRect(0, 0, view.w, view.h);
  // Nebulae drift with the camera at a fraction of its speed: depth.
  for (const n of sector.nebulae) {
    const sx = n.x - view.x * 0.15 - view.w * 0.15;
    const sy = n.y - view.y * 0.15 - view.h * 0.15;
    if (sx < -n.r || sx > view.w + n.r || sy < -n.r || sy > view.h + n.r) continue;
    const g = ctx.createRadialGradient(sx, sy, 0, sx, sy, n.r);
    g.addColorStop(0, hexA(n.color, n.alpha));
    g.addColorStop(1, hexA(n.color, 0));
    ctx.fillStyle = g;
    ctx.fillRect(sx - n.r, sy - n.r, n.r * 2, n.r * 2);
  }
  // Stars, three parallax layers, each twinkling on its own phase.
  for (const s of sector.stars) {
    const sx = s.x - view.x * s.depth;
    const sy = s.y - view.y * s.depth;
    if (sx < -4 || sx > view.w + 4 || sy < -4 || sy > view.h + 4) continue;
    const tw = 0.75 + 0.25 * Math.sin(now / 700 + s.twinkle);
    ctx.globalAlpha = s.bright * tw;
    ctx.fillStyle = '#dfe9ff';
    ctx.beginPath();
    ctx.arc(sx, sy, s.r, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
}

function hexA(hex, alpha) {
  const r = parseInt(hex.slice(1, 3), 16);
  const g = parseInt(hex.slice(3, 5), 16);
  const b = parseInt(hex.slice(5, 7), 16);
  return `rgba(${r},${g},${b},${alpha})`;
}

function drawPlanet(ctx, view, p, now) {
  const { sx, sy } = screenPos(view, p.x, p.y);
  if (sx < -p.radius - 140 || sx > view.w + p.radius + 140 || sy < -p.radius - 140 || sy > view.h + p.radius + 140) return;
  // Atmosphere glow.
  const glow = ctx.createRadialGradient(sx, sy, p.radius * 0.7, sx, sy, p.radius * 1.7);
  glow.addColorStop(0, hexA(p.glow, 0.22));
  glow.addColorStop(1, hexA(p.glow, 0));
  ctx.fillStyle = glow;
  ctx.beginPath();
  ctx.arc(sx, sy, p.radius * 1.7, 0, Math.PI * 2);
  ctx.fill();
  // The sphere: light from the upper left, dark limb on the lower right.
  const sphere = ctx.createRadialGradient(sx - p.radius * 0.35, sy - p.radius * 0.35, p.radius * 0.1, sx, sy, p.radius);
  sphere.addColorStop(0, p.glow);
  sphere.addColorStop(0.55, p.color);
  sphere.addColorStop(1, '#0a0d18');
  ctx.fillStyle = sphere;
  ctx.beginPath();
  ctx.arc(sx, sy, p.radius, 0, Math.PI * 2);
  ctx.fill();
  // Surface bands for texture.
  ctx.strokeStyle = 'rgba(255,255,255,0.08)';
  ctx.lineWidth = 2;
  for (const [dy, w] of [[-0.35, 0.82], [0.05, 0.95], [0.42, 0.72]]) {
    ctx.beginPath();
    ctx.ellipse(sx, sy + p.radius * dy, p.radius * w, p.radius * 0.16, 0, 0, Math.PI * 2);
    ctx.stroke();
  }
  // Rings for the ringed giant.
  if (p.ring) {
    ctx.strokeStyle = 'rgba(232,193,90,0.55)';
    ctx.lineWidth = 7;
    ctx.beginPath();
    ctx.ellipse(sx, sy, p.radius * 1.65, p.radius * 0.42, -0.22, 0, Math.PI * 2);
    ctx.stroke();
    ctx.strokeStyle = 'rgba(255,217,122,0.35)';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.ellipse(sx, sy, p.radius * 1.85, p.radius * 0.5, -0.22, 0, Math.PI * 2);
    ctx.stroke();
  }
  // Faint scan-range ring.
  ctx.strokeStyle = 'rgba(160,200,255,0.14)';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.arc(sx, sy, p.radius + 165, 0, Math.PI * 2);
  ctx.stroke();
  // Name label, and a surveyed tag once scanned. Labels only draw when the
  // planet's centre is on screen: a body just off the edge should not leave
  // a stray tag floating in the viewport.
  const labelsVisible = sx > -20 && sx < view.w + 20 && sy > -20 && sy < view.h + 20;
  if (labelsVisible) {
    ctx.font = '600 13px ui-monospace, Menlo, monospace';
    ctx.textAlign = 'center';
    ctx.fillStyle = '#cfe3ff';
    ctx.fillText(p.name.toUpperCase(), sx, sy - p.radius - 14);
    ctx.font = '11px ui-monospace, Menlo, monospace';
    ctx.fillStyle = 'rgba(160,190,230,0.75)';
    ctx.fillText(p.kind, sx, sy - p.radius - 30);
    if (p.scanned) {
      ctx.fillStyle = '#7dd87d';
      ctx.font = '600 12px ui-monospace, Menlo, monospace';
      ctx.fillText('✓ SURVEYED', sx, sy + p.radius + 22);
    }
  }
}

function drawAnomaly(ctx, view, a, now) {
  const { sx, sy } = screenPos(view, a.x, a.y);
  if (sx < -120 || sx > view.w + 120 || sy < -120 || sy > view.h + 120) return;
  const pulse = 0.5 + 0.5 * Math.sin(now / 500 + a.x);
  ctx.strokeStyle = hexA(a.color, 0.5 + 0.3 * pulse);
  ctx.fillStyle = hexA(a.color, 0.16);
  ctx.lineWidth = 1.5;
  if (a.id === 'monolith') {
    ctx.save();
    ctx.translate(sx, sy);
    ctx.rotate(-0.3);
    ctx.fillStyle = '#0d0d16';
    ctx.strokeStyle = hexA(a.color, 0.8);
    ctx.fillRect(-10, -26, 20, 52);
    ctx.strokeRect(-10, -26, 20, 52);
    ctx.restore();
  } else if (a.id === 'halcyon') {
    // A broken freighter: two hull plates drifting apart, one light blinking.
    ctx.save();
    ctx.translate(sx, sy);
    ctx.rotate(0.5);
    ctx.fillStyle = '#5a6673';
    ctx.fillRect(-26, -7, 34, 14);
    ctx.fillRect(14, 4, 16, 9);
    ctx.restore();
    if (pulse > 0.7) {
      ctx.fillStyle = '#ff5a4e';
      ctx.beginPath();
      ctx.arc(sx - 18, sy - 4, 3, 0, Math.PI * 2);
      ctx.fill();
    }
  } else {
    // Comet K-9: bright head, fading tail.
    const tail = ctx.createLinearGradient(sx, sy, sx - 90, sy + 46);
    tail.addColorStop(0, hexA(a.color, 0.8));
    tail.addColorStop(1, hexA(a.color, 0));
    ctx.strokeStyle = tail;
    ctx.lineWidth = 9;
    ctx.beginPath();
    ctx.moveTo(sx, sy);
    ctx.lineTo(sx - 90, sy + 46);
    ctx.stroke();
    ctx.fillStyle = '#eafcff';
    ctx.beginPath();
    ctx.arc(sx, sy, 9, 0, Math.PI * 2);
    ctx.fill();
  }
  const labelsVisible = sx > -20 && sx < view.w + 20 && sy > -20 && sy < view.h + 20;
  if (labelsVisible) {
    ctx.font = '600 12px ui-monospace, Menlo, monospace';
    ctx.textAlign = 'center';
    ctx.fillStyle = '#cfe3ff';
    ctx.fillText(a.name.toUpperCase(), sx, sy - a.radius - 12);
    ctx.font = '11px ui-monospace, Menlo, monospace';
    ctx.fillStyle = 'rgba(160,190,230,0.75)';
    ctx.fillText(a.kind, sx, sy - a.radius - 27);
    if (a.scanned) {
      ctx.fillStyle = '#7dd87d';
      ctx.font = '600 12px ui-monospace, Menlo, monospace';
      ctx.fillText('✓ SURVEYED', sx, sy + a.radius + 20);
    }
  }
}

function drawStation(ctx, view, station, now) {
  const { sx, sy } = screenPos(view, station.x, station.y);
  if (sx < -160 || sx > view.w + 160 || sy < -160 || sy > view.h + 160) return;
  // Docking range ring.
  ctx.strokeStyle = 'rgba(125,216,125,0.20)';
  ctx.lineWidth = 1;
  ctx.setLineDash([6, 8]);
  ctx.beginPath();
  ctx.arc(sx, sy, 170, 0, Math.PI * 2);
  ctx.stroke();
  ctx.setLineDash([]);
  // The station: a ring with spokes and a hub.
  ctx.strokeStyle = '#8fa8c8';
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.arc(sx, sy, station.radius, 0, Math.PI * 2);
  ctx.stroke();
  ctx.lineWidth = 3;
  for (let i = 0; i < 4; i++) {
    const a = (i * Math.PI) / 2 + now / 9000;
    ctx.beginPath();
    ctx.moveTo(sx + Math.cos(a) * 14, sy + Math.sin(a) * 14);
    ctx.lineTo(sx + Math.cos(a) * station.radius, sy + Math.sin(a) * station.radius);
    ctx.stroke();
  }
  ctx.fillStyle = '#dfe8ff';
  ctx.beginPath();
  ctx.arc(sx, sy, 12, 0, Math.PI * 2);
  ctx.fill();
  // Beacon blinking twice a second.
  if (Math.floor(now / 500) % 2 === 0) {
    ctx.fillStyle = '#ffd97a';
    ctx.beginPath();
    ctx.arc(sx, sy - station.radius - 8, 4, 0, Math.PI * 2);
    ctx.fill();
  }
  const labelsVisible = sx > -20 && sx < view.w + 20 && sy > -20 && sy < view.h + 20;
  if (labelsVisible) {
    ctx.font = '600 13px ui-monospace, Menlo, monospace';
    ctx.textAlign = 'center';
    ctx.fillStyle = '#cfe3ff';
    ctx.fillText(station.name.toUpperCase(), sx, sy - station.radius - 26);
    ctx.font = '11px ui-monospace, Menlo, monospace';
    ctx.fillStyle = 'rgba(160,190,230,0.75)';
    ctx.fillText('HOME · REFUEL HERE', sx, sy - station.radius - 42);
  }
}

function drawShip(ctx, view, ship, now) {
  const { sx, sy } = screenPos(view, ship.x, ship.y);
  ctx.save();
  ctx.translate(sx, sy);
  ctx.rotate(ship.angle);
  // Engine flame, flickering while thrusting.
  if (ship.thrusting) {
    const flick = 16 + Math.random() * 10;
    const flame = ctx.createLinearGradient(-12, 0, -12 - flick, 0);
    flame.addColorStop(0, 'rgba(255,220,120,0.95)');
    flame.addColorStop(1, 'rgba(255,90,40,0)');
    ctx.fillStyle = flame;
    ctx.beginPath();
    ctx.moveTo(-10, 5);
    ctx.lineTo(-12 - flick, 0);
    ctx.lineTo(-10, -5);
    ctx.closePath();
    ctx.fill();
  }
  // Hull: a sleek survey dart.
  const hull = ctx.createLinearGradient(-14, 0, 18, 0);
  hull.addColorStop(0, '#7d92b5');
  hull.addColorStop(1, '#eef3ff');
  ctx.fillStyle = hull;
  ctx.beginPath();
  ctx.moveTo(19, 0);
  ctx.lineTo(-12, 10);
  ctx.lineTo(-7, 0);
  ctx.lineTo(-12, -10);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = 'rgba(220,235,255,0.8)';
  ctx.lineWidth = 1;
  ctx.stroke();
  // Cockpit.
  ctx.fillStyle = '#67e8f9';
  ctx.beginPath();
  ctx.arc(7, 0, 3.2, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
  // Docked ring while sitting at the station.
  if (ship.docked) {
    ctx.strokeStyle = 'rgba(125,216,125,0.5)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.arc(sx, sy, 26, 0, Math.PI * 2);
    ctx.stroke();
  }
}

export function drawScene(ctx, view, sector, ship, game, now) {
  drawBackground(ctx, view, sector, now);
  // Asteroids.
  for (const rock of sector.asteroids) {
    const { sx, sy } = screenPos(view, rock.x, rock.y);
    if (sx < -24 || sx > view.w + 24 || sy < -24 || sy > view.h + 24) continue;
    ctx.save();
    ctx.translate(sx, sy);
    ctx.rotate(rock.rot + now * rock.spin * 0.0004);
    ctx.fillStyle = '#4a4f5c';
    ctx.strokeStyle = '#6a7080';
    ctx.lineWidth = 1;
    ctx.beginPath();
    for (let i = 0; i < rock.verts.length; i++) {
      const a = (i / rock.verts.length) * Math.PI * 2;
      const r = rock.r * rock.verts[i];
      if (i === 0) ctx.moveTo(Math.cos(a) * r, Math.sin(a) * r);
      else ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r);
    }
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  }
  for (const p of sector.planets) drawPlanet(ctx, view, p, now);
  for (const a of sector.anomalies) drawAnomaly(ctx, view, a, now);
  drawStation(ctx, view, sector.station, now);
  // Exhaust particles.
  for (const pt of game.particles) {
    ctx.globalAlpha = Math.max(0, pt.life / pt.maxLife);
    ctx.fillStyle = pt.color;
    ctx.beginPath();
    ctx.arc(pt.x - view.x, pt.y - view.y, pt.size, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
  // Scan pulses: expanding rings on a completed scan.
  for (const pulse of game.pulses) {
    const age = (now - pulse.born) / pulse.dur;
    if (age >= 1) continue;
    ctx.strokeStyle = `rgba(103,232,249,${0.7 * (1 - age)})`;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(pulse.x - view.x, pulse.y - view.y, pulse.r0 + (pulse.r1 - pulse.r0) * age, 0, Math.PI * 2);
    ctx.stroke();
  }
  // Scan channel in progress: a progress arc around the target.
  if (game.channel) {
    const body = game.channel.body;
    const { sx, sy } = screenPos(view, body.x, body.y);
    const frac = game.channel.t / game.channel.dur;
    ctx.strokeStyle = 'rgba(103,232,249,0.9)';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(sx, sy, body.radius + 14, -Math.PI / 2, -Math.PI / 2 + frac * Math.PI * 2);
    ctx.stroke();
    ctx.strokeStyle = 'rgba(103,232,249,0.25)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.arc(sx, sy, body.radius + 14, 0, Math.PI * 2);
    ctx.stroke();
  }
  // Autopilot waypoint marker.
  if (ship.autopilot) {
    const { sx, sy } = screenPos(view, ship.autopilot.x, ship.autopilot.y);
    const pulse = 0.6 + 0.4 * Math.sin(now / 240);
    ctx.strokeStyle = `rgba(255,217,122,${pulse})`;
    ctx.lineWidth = 2;
    ctx.save();
    ctx.translate(sx, sy);
    ctx.rotate(Math.PI / 4);
    ctx.strokeRect(-8, -8, 16, 16);
    ctx.restore();
    ctx.font = '600 11px ui-monospace, Menlo, monospace';
    ctx.textAlign = 'center';
    ctx.fillStyle = `rgba(255,217,122,${pulse})`;
    ctx.fillText('NAV', sx, sy - 16);
  }
  drawShip(ctx, view, ship, now);
}

export function drawMinimap(mctx, sector, ship) {
  const W = 190;
  const H = 136;
  const sx = W / WORLD.width;
  const sy = H / WORLD.height;
  mctx.fillStyle = 'rgba(4,8,16,0.85)';
  mctx.fillRect(0, 0, W, H);
  mctx.strokeStyle = 'rgba(140,170,220,0.35)';
  mctx.lineWidth = 1;
  mctx.strokeRect(0.5, 0.5, W - 1, H - 1);
  for (const p of sector.planets) {
    mctx.fillStyle = p.scanned ? '#7dd87d' : p.color;
    mctx.beginPath();
    mctx.arc(p.x * sx, p.y * sy, p.scanned ? 3 : 4, 0, Math.PI * 2);
    mctx.fill();
  }
  for (const a of sector.anomalies) {
    mctx.fillStyle = a.scanned ? '#7dd87d' : '#c9b8ff';
    mctx.fillRect(a.x * sx - 2.5, a.y * sy - 2.5, 5, 5);
  }
  mctx.fillStyle = '#ffd97a';
  mctx.fillRect(sector.station.x * sx - 3, sector.station.y * sy - 3, 6, 6);
  // The ship, a white triangle pointing along its heading.
  mctx.save();
  mctx.translate(ship.x * sx, ship.y * sy);
  mctx.rotate(ship.angle);
  mctx.fillStyle = '#ffffff';
  mctx.beginPath();
  mctx.moveTo(6, 0);
  mctx.lineTo(-4, 3.5);
  mctx.lineTo(-4, -3.5);
  mctx.closePath();
  mctx.fill();
  mctx.restore();
}

const KIND_MARK = { survey: '◆', find: '✦', warn: '⚠', info: '·' };

export function updateHud(dom, game, ship, ledger, sector) {
  dom.fuel.textContent = String(Math.round(ship.fuel));
  dom.fuelBar.style.width = `${Math.max(0, Math.min(100, ship.fuel))}%`;
  dom.fuelBar.style.background = ship.fuel < 25 ? '#ff5a4e' : ship.fuel < 55 ? '#ffd97a' : '#7dd87d';
  dom.ore.textContent = String(ledger.ore);
  dom.data.textContent = String(ledger.data);
  dom.credits.textContent = String(ledger.credits);
  dom.objective.textContent = `SURVEYED ${surveyedCount(sector)} / 6`;
  const items = game.log.latest(6);
  dom.logList.innerHTML = items
    .map((e) => `<li><span class="sol">${formatSol(e.sol)}</span><span class="mark">${KIND_MARK[e.kind] || '·'}</span><span>${e.text}</span></li>`)
    .join('');
  // Scan prompt: what the pilot can do right now.
  if (game.channel) {
    const pct = Math.round((game.channel.t / game.channel.dur) * 100);
    dom.scanPrompt.textContent = `SCANNING ${game.channel.body.name.toUpperCase()} … ${pct}%`;
    dom.scanPrompt.classList.remove('hidden');
  } else if (game.nearTarget) {
    dom.scanPrompt.textContent = `Press E to scan ${game.nearTarget.name} — ${game.nearTarget.kind}`;
    dom.scanPrompt.classList.remove('hidden');
  } else if (ship.docked) {
    dom.scanPrompt.textContent = 'DOCKED — fuel replenishing · thrust to launch';
    dom.scanPrompt.classList.remove('hidden');
  } else {
    dom.scanPrompt.classList.add('hidden');
  }
}
