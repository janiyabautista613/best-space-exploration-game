// The heads-up display for Starfall Frontier: resource figures, objectives and
// the discovery log — the three things the screenshots must show at a glance.

import { creditsFor } from './config.js';

const $ = (id) => document.getElementById(id);

export function updateHud(game) {
  const s = game.state;
  $('fuelBar').style.width = `${Math.max(0, game.ship.fuel)}%`;
  $('fuelNum').textContent = Math.round(game.ship.fuel);
  $('hullBar').style.width = `${Math.max(0, game.ship.hull)}%`;
  $('hullNum').textContent = Math.round(game.ship.hull);
  $('oreNum').textContent = s.ore;
  $('dataNum').textContent = s.data;
  $('relicNum').textContent = `${s.relics.length}/5`;
  $('chartNum').textContent = `${s.charted.length}/6`;
  $('creditNum').textContent = creditsFor({ ...s, phase: game.phase });
  $('clockNum').textContent = formatClock(game.missionTime);

  const charted = s.charted.length;
  const relics = s.relics.length;
  $('objList').innerHTML = [
    row(charted === 6, `Chart the six worlds (${charted}/6)`),
    row(relics === 5, `Recover the five relics (${relics}/5)`),
    row(game.phase === 'won', 'Return to Anchor Point'),
  ].join('');

  const ul = $('logList');
  const entries = game.log.slice(-6);
  ul.innerHTML = entries.map((e) => `<li><b>T+${formatClock(e.t)}</b> — ${e.text}</li>`).join('');
}

function row(done, text) {
  return `<div class="${done ? 'done' : ''}">${done ? '✓' : '○'} ${text}</div>`;
}

export function formatClock(seconds) {
  const m = Math.floor(seconds / 60);
  const s = Math.floor(seconds % 60);
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

export function logDiscovery(game, text) {
  game.log.push({ t: game.missionTime, text });
  if (game.log.length > 40) game.log.shift();
  updateHud(game);
}

export function showBanner(text, ms = 2600) {
  const b = $('banner');
  b.textContent = text;
  b.style.display = 'block';
  clearTimeout(showBanner._t);
  showBanner._t = setTimeout(() => {
    b.style.display = 'none';
  }, ms);
}

export function announce(text) {
  $('status').textContent = text;
}
