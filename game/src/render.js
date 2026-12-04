// Rendering for Starfall Frontier: everything is drawn procedurally on canvas —
// gradient planets with craters and rings, a glowing star, nebulae, the Kestrel
// with its engine flame, and the scan ring that answers a survey.

import { WORLD_RADIUS } from './config.js';

export function drawWorld(ctx, game, view) {
  const { w, h } = view;
  ctx.clearRect(0, 0, w, h);

  // Deep space backdrop.
  const bg = ctx.createRadialGradient(w / 2, h / 2, 0, w / 2, h / 2, Math.max(w, h) * 0.7);
  bg.addColorStop(0, '#0a1026');
  bg.addColorStop(1, '#03040a');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, w, h);

  const cam = game.camera;
  const toScreen = (x, y) => [x - cam.x + w / 2, y - cam.y + h / 2];
  const inView = (x, y, r) => {
    const [sx, sy] = toScreen(x, y);
    return sx > -r && sx < w + r && sy > -r && sy < h + r;
  };

  // Nebulae, far and faint.
  for (const n of game.system.nebulae) {
    if (!inView(n.x, n.y, n.r)) continue;
    const [sx, sy] = toScreen(n.x, n.y);
    const g = ctx.createRadialGradient(sx, sy, 0, sx, sy, n.r);
    g.addColorStop(0, `hsla(${n.hue}, 70%, 45%, 0.10)`);
    g.addColorStop(1, 'hsla(0, 0%, 0%, 0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(sx, sy, n.r, 0, Math.PI * 2);
    ctx.fill();
  }

  // Stars, twinkling with time.
  for (const s of game.system.stars) {
    if (!inView(s.x, s.y, 4)) continue;
    const [sx, sy] = toScreen(s.x, s.y);
    const a = 0.45 + 0.4 * Math.sin(game.time * 1.5 + s.tw);
    ctx.fillStyle = s.warm ? `rgba(255, 230, 180, ${a})` : `rgba(210, 225, 255, ${a})`;
    ctx.fillRect(sx, sy, s.s, s.s);
  }

  drawStar(ctx, game, toScreen, inView);
  for (const p of game.system.planets) drawPlanet(ctx, game, p, toScreen, inView);
  drawStation(ctx, game, toScreen, inView);
  for (const a of game.system.asteroids) if (a.alive) drawAsteroid(ctx, a, toScreen, inView);
  for (const p of game.system.pirates) if (p.alive) drawPirate(ctx, p, toScreen, inView);
  for (const b of game.bullets) drawBullet(ctx, b, toScreen, inView);
  for (const pt of game.particles) drawParticle(ctx, pt, toScreen);
  if (game.phase === 'playing' || game.phase === 'paused') drawShip(ctx, game, toScreen);
  if (game.phase === 'playing') drawObjectiveArrow(ctx, game, view);
  if (game.scanTarget) drawScanRing(ctx, game, toScreen);

  // The edge of the known system.
  const [ex, ey] = toScreen(0, 0);
  ctx.strokeStyle = 'rgba(120, 160, 255, 0.18)';
  ctx.setLineDash([6, 10]);
  ctx.beginPath();
  ctx.arc(ex, ey, WORLD_RADIUS, 0, Math.PI * 2);
  ctx.stroke();
  ctx.setLineDash([]);
}

function drawStar(ctx, game, toScreen, inView) {
  const s = game.system.star;
  if (!inView(s.x, s.y, s.radius + 400)) return;
  const [sx, sy] = toScreen(s.x, s.y);
  const glow = ctx.createRadialGradient(sx, sy, s.radius * 0.4, sx, sy, s.radius * 3.2);
  glow.addColorStop(0, 'rgba(255, 210, 110, 0.55)');
  glow.addColorStop(0.4, 'rgba(255, 150, 60, 0.18)');
  glow.addColorStop(1, 'rgba(255, 120, 40, 0)');
  ctx.fillStyle = glow;
  ctx.beginPath();
  ctx.arc(sx, sy, s.radius * 3.2, 0, Math.PI * 2);
  ctx.fill();
  const body = ctx.createRadialGradient(sx - 30, sy - 30, 10, sx, sy, s.radius);
  body.addColorStop(0, '#fff6c8');
  body.addColorStop(0.55, '#ffc44d');
  body.addColorStop(1, '#ff7a1a');
  ctx.fillStyle = body;
  ctx.beginPath();
  ctx.arc(sx, sy, s.radius, 0, Math.PI * 2);
  ctx.fill();
  // Solar flare ring: the danger zone around the star. The burn is worst
  // close in and fades to nothing at the recharge ring's edge.
  ctx.strokeStyle = 'rgba(255, 120, 40, 0.25)';
  ctx.setLineDash([3, 9]);
  ctx.beginPath();
  ctx.arc(sx, sy, 620, 0, Math.PI * 2);
  ctx.stroke();
  ctx.setLineDash([]);
  ctx.strokeStyle = 'rgba(255, 90, 30, 0.5)';
  ctx.setLineDash([8, 6]);
  ctx.beginPath();
  ctx.arc(sx, sy, 420, 0, Math.PI * 2);
  ctx.stroke();
  ctx.setLineDash([]);
  ctx.fillStyle = 'rgba(255, 150, 90, 0.85)';
  ctx.font = '11px sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText('FLARE — hull burns inside this ring', sx + 432, sy + 4);
  ctx.fillStyle = 'rgba(255, 200, 120, 0.8)';
  ctx.font = '12px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('VIRELIA PRIME — solar recharge inside the dashed ring', sx, sy + s.radius + 22);
}

function drawPlanet(ctx, game, p, toScreen, inView) {
  if (!inView(p.x, p.y, p.radius + 140)) return;
  const [sx, sy] = toScreen(p.x, p.y);
  const r = p.radius;

  if (p.ring) {
    ctx.strokeStyle = p.kind === 'anomaly' ? 'rgba(200, 140, 255, 0.55)' : 'rgba(220, 190, 120, 0.5)';
    ctx.lineWidth = p.kind === 'anomaly' ? 5 : 8;
    ctx.beginPath();
    ctx.ellipse(sx, sy, r * 1.7, r * 0.42, -0.4, 0, Math.PI * 2);
    ctx.stroke();
    ctx.lineWidth = 1;
  }

  const g = ctx.createRadialGradient(sx - r * 0.35, sy - r * 0.35, r * 0.1, sx, sy, r);
  g.addColorStop(0, p.accent);
  g.addColorStop(0.45, p.color);
  g.addColorStop(1, p.dark);
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.arc(sx, sy, r, 0, Math.PI * 2);
  ctx.fill();

  // Kind-specific surface: lava cracks, ocean storms, jungle canopy, ice caps,
  // derelict plating, or the Maw's swirling pull.
  if (p.kind === 'lava') {
    ctx.strokeStyle = 'rgba(255, 220, 80, 0.85)';
    ctx.lineWidth = 2;
    for (let i = 0; i < 4; i++) {
      ctx.beginPath();
      ctx.moveTo(sx - r * 0.6 + i * r * 0.3, sy - r * 0.4);
      ctx.bezierCurveTo(sx - r * 0.3 + i * 8, sy, sx + r * 0.2 - i * 6, sy + r * 0.2, sx + r * 0.5 - i * 10, sy + r * 0.55);
      ctx.stroke();
    }
  } else if (p.kind === 'ocean') {
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.35)';
    ctx.lineWidth = 7;
    for (const s of p.spots.slice(0, 3)) {
      ctx.beginPath();
      ctx.arc(sx + Math.cos(s.a) * s.d * r, sy + Math.sin(s.a) * s.d * r, s.s * r, 0, Math.PI * 2);
      ctx.stroke();
    }
  } else {
    ctx.fillStyle = 'rgba(0, 0, 0, 0.22)';
    for (const s of p.spots) {
      ctx.beginPath();
      ctx.arc(sx + Math.cos(s.a) * s.d * r, sy + Math.sin(s.a) * s.d * r, s.s * r, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  if (p.kind === 'ice') {
    ctx.fillStyle = 'rgba(255, 255, 255, 0.75)';
    ctx.beginPath();
    ctx.ellipse(sx, sy - r * 0.82, r * 0.55, r * 0.2, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  if (p.kind === 'anomaly') {
    ctx.strokeStyle = 'rgba(230, 190, 255, 0.8)';
    ctx.lineWidth = 2;
    for (let i = 0; i < 3; i++) {
      ctx.beginPath();
      ctx.arc(sx, sy, r * (0.35 + i * 0.22), game.time * (0.4 + i * 0.15), game.time * (0.4 + i * 0.15) + Math.PI * 1.3);
      ctx.stroke();
    }
  }

  // Atmosphere rim and label.
  ctx.strokeStyle = p.charted ? 'rgba(126, 226, 160, 0.9)' : 'rgba(160, 190, 255, 0.4)';
  ctx.lineWidth = p.charted ? 2.5 : 1.5;
  ctx.beginPath();
  ctx.arc(sx, sy, r + 2, 0, Math.PI * 2);
  ctx.stroke();
  ctx.fillStyle = '#eaf2ff';
  ctx.font = 'bold 15px sans-serif';
  ctx.textAlign = 'center';
  const tag = p.charted ? `✓ ${p.name}` : p.name;
  ctx.fillText(tag, sx, sy - r - 12);
  if (p.relic && !game.state.relics.includes(p.relic)) {
    ctx.fillStyle = '#ffd76a';
    ctx.font = '12px sans-serif';
    ctx.fillText(`relic: ${p.relic}`, sx, sy + r + 20);
  }
  if (game.scanTarget === p && game.scanProgress > 0) {
    ctx.fillStyle = '#ffd76a';
    ctx.font = 'bold 13px sans-serif';
    ctx.fillText(`SCANNING… ${Math.round(game.scanProgress * 100)}% — hold E`, sx, sy + r + 38);
  }
}

function drawStation(ctx, game, toScreen, inView) {
  const s = game.system.station;
  if (!inView(s.x, s.y, 200)) return;
  const [sx, sy] = toScreen(s.x, s.y);
  ctx.strokeStyle = '#9fd0ff';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.arc(sx, sy, s.radius, 0, Math.PI * 2);
  ctx.stroke();
  ctx.fillStyle = '#28406e';
  ctx.beginPath();
  ctx.arc(sx, sy, s.radius * 0.55, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#ffd76a';
  ctx.beginPath();
  ctx.moveTo(sx - s.radius - 14, sy);
  ctx.lineTo(sx + s.radius + 14, sy);
  ctx.moveTo(sx, sy - s.radius - 14);
  ctx.lineTo(sx, sy + s.radius + 14);
  ctx.stroke();
  ctx.fillStyle = '#eaf2ff';
  ctx.font = 'bold 13px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('ANCHOR POINT — dock here to finish', sx, sy - s.radius - 12);
}

function drawAsteroid(ctx, a, toScreen, inView) {
  if (!inView(a.x, a.y, a.radius + 10)) return;
  const [sx, sy] = toScreen(a.x, a.y);
  ctx.beginPath();
  for (let i = 0; i < a.verts.length; i++) {
    const ang = (i / a.verts.length) * Math.PI * 2 + a.rot;
    const rr = a.radius * a.verts[i];
    const px = sx + Math.cos(ang) * rr;
    const py = sy + Math.sin(ang) * rr;
    if (i === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  }
  ctx.closePath();
  ctx.fillStyle = a.ice ? '#9fd4ef' : '#8a7a66';
  ctx.fill();
  ctx.strokeStyle = a.ice ? '#dff4ff' : '#5c5044';
  ctx.lineWidth = 1.5;
  ctx.stroke();
  if (a.ice) {
    ctx.fillStyle = '#ffffff';
    ctx.font = '10px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('ICE', sx, sy + 3);
  }
}

function drawPirate(ctx, p, toScreen, inView) {
  if (!inView(p.x, p.y, 40)) return;
  const [sx, sy] = toScreen(p.x, p.y);
  ctx.save();
  ctx.translate(sx, sy);
  ctx.rotate(p.angle);
  ctx.fillStyle = '#c0392b';
  ctx.beginPath();
  ctx.moveTo(16, 0);
  ctx.lineTo(-10, 10);
  ctx.lineTo(-5, 0);
  ctx.lineTo(-10, -10);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
  ctx.fillStyle = '#ff8a7a';
  ctx.font = '11px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('VOID PIRATE', sx, sy - 20);
  ctx.fillStyle = '#40100c';
  ctx.fillRect(sx - 14, sy + 16, 28, 4);
  ctx.fillStyle = '#ff5c46';
  ctx.fillRect(sx - 14, sy + 16, 28 * (p.hp / 30), 4);
}

function drawBullet(ctx, b, toScreen, inView) {
  if (!inView(b.x, b.y, 10)) return;
  const [sx, sy] = toScreen(b.x, b.y);
  ctx.fillStyle = b.friendly ? '#ffe066' : '#ff6a5c';
  ctx.beginPath();
  ctx.arc(sx, sy, b.friendly ? 4 : 5, 0, Math.PI * 2);
  ctx.fill();
}

function drawParticle(ctx, pt, toScreen) {
  const [sx, sy] = toScreen(pt.x, pt.y);
  ctx.globalAlpha = Math.max(0, pt.life / pt.max);
  ctx.fillStyle = pt.color;
  ctx.beginPath();
  ctx.arc(sx, sy, pt.size, 0, Math.PI * 2);
  ctx.fill();
  ctx.globalAlpha = 1;
}

function drawShip(ctx, game, toScreen) {
  const ship = game.ship;
  const [sx, sy] = toScreen(ship.x, ship.y);
  ctx.save();
  ctx.translate(sx, sy);
  ctx.rotate(ship.angle);
  if (ship.thrusting && ship.flame > 0) {
    const fl = 18 + ship.flame * 14;
    const fg = ctx.createLinearGradient(-12, 0, -12 - fl, 0);
    fg.addColorStop(0, 'rgba(255, 220, 120, 0.95)');
    fg.addColorStop(1, 'rgba(255, 90, 20, 0)');
    ctx.fillStyle = fg;
    ctx.beginPath();
    ctx.moveTo(-10, 6);
    ctx.lineTo(-12 - fl, 0);
    ctx.lineTo(-10, -6);
    ctx.closePath();
    ctx.fill();
  }
  // The Kestrel: a swept survey hull, gold and white, with a blue canopy.
  ctx.fillStyle = ship.invuln > 0 && Math.floor(game.time * 12) % 2 === 0 ? 'rgba(255,255,255,0.5)' : '#e8ecf5';
  ctx.beginPath();
  ctx.moveTo(20, 0);
  ctx.lineTo(-12, 11);
  ctx.lineTo(-7, 0);
  ctx.lineTo(-12, -11);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#ffb347';
  ctx.fillRect(-12, -3, 6, 6);
  ctx.fillStyle = '#57c8ff';
  ctx.beginPath();
  ctx.arc(6, 0, 4, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawObjectiveArrow(ctx, game, view) {
  const { w, h } = view;
  // Next objective: the nearest world not yet charted — or Anchor Point once
  // the survey is done. A new captain should never have to guess which way
  // to fly: the arrow points at it, with the distance, until it is on screen.
  let target = null;
  let label = '';
  let best = Infinity;
  for (const p of game.system.planets) {
    if (p.charted) continue;
    const d = Math.hypot(game.ship.x - p.x, game.ship.y - p.y);
    if (d < best) { best = d; target = p; label = `${p.name} · ${Math.round(d)}`; }
  }
  if (!target && game.state.charted.length === 6) {
    const st = game.system.station;
    const d = Math.hypot(game.ship.x - st.x, game.ship.y - st.y);
    target = st;
    label = `Anchor Point · ${Math.round(d)}`;
  }
  if (!target) return;
  const cam = game.camera;
  const sx = target.x - cam.x + w / 2;
  const sy = target.y - cam.y + h / 2;
  // Already visible on screen: no arrow needed.
  if (sx > 70 && sx < w - 70 && sy > 100 && sy < h - 70) return;
  // Clamp the marker to the screen edge, clear of the HUD panels.
  const ex = Math.max(56, Math.min(w - 56, sx));
  const ey = Math.max(84, Math.min(h - 64, sy));
  const ang = Math.atan2(sy - h / 2, sx - w / 2);
  const pulse = 0.75 + 0.25 * Math.sin(game.time * 4);
  ctx.save();
  ctx.translate(ex, ey);
  ctx.rotate(ang);
  ctx.globalAlpha = pulse;
  ctx.fillStyle = '#ffd76a';
  ctx.strokeStyle = 'rgba(0, 0, 0, 0.6)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(16, 0);
  ctx.lineTo(-10, 10);
  ctx.lineTo(-10, -10);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.restore();
  ctx.globalAlpha = 1;
  ctx.fillStyle = '#ffd76a';
  ctx.font = 'bold 13px sans-serif';
  ctx.textAlign = 'center';
  // Near the bottom edge the label goes above the arrow so it never collides
  // with the controls hint bar.
  ctx.fillText(label, ex, ey > h - 110 ? ey - 26 : ey + 30);
}

function drawScanRing(ctx, game, toScreen) {
  const p = game.scanTarget;
  const [sx, sy] = toScreen(p.x, p.y);
  const prog = game.scanProgress;
  ctx.strokeStyle = 'rgba(255, 215, 106, 0.9)';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.arc(sx, sy, p.radius + 14, -Math.PI / 2, -Math.PI / 2 + prog * Math.PI * 2);
  ctx.stroke();
  ctx.strokeStyle = 'rgba(255, 215, 106, 0.25)';
  ctx.beginPath();
  ctx.arc(sx, sy, p.radius + 14, 0, Math.PI * 2);
  ctx.stroke();
}

export function drawMinimap(canvas, game) {
  const ctx = canvas.getContext('2d');
  const w = canvas.width;
  const h = canvas.height;
  ctx.clearRect(0, 0, w, h);
  ctx.fillStyle = 'rgba(4, 8, 20, 0.9)';
  ctx.fillRect(0, 0, w, h);
  const scale = (w / 2 - 8) / 3200;
  const cx = (x) => w / 2 + x * scale;
  const cy = (y) => h / 2 + y * scale;
  ctx.fillStyle = '#ffc44d';
  ctx.beginPath();
  ctx.arc(cx(0), cy(0), 5, 0, Math.PI * 2);
  ctx.fill();
  for (const p of game.system.planets) {
    ctx.fillStyle = p.charted ? '#7ee2a0' : p.color;
    ctx.beginPath();
    ctx.arc(cx(p.x), cy(p.y), p.charted ? 4 : 5, 0, Math.PI * 2);
    ctx.fill();
  }
  const st = game.system.station;
  ctx.strokeStyle = '#9fd0ff';
  ctx.strokeRect(cx(st.x) - 4, cy(st.y) - 4, 8, 8);
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.arc(cx(game.ship.x), cy(game.ship.y), 3, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = 'rgba(255,255,255,0.5)';
  ctx.beginPath();
  ctx.arc(w / 2, h / 2, (w / 2 - 8), 0, Math.PI * 2);
  ctx.stroke();
}
