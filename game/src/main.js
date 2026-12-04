// Starfall Frontier bootstrap: canvas setup, the game loop, screens, and the
// ?shot= scenes the maker uses for screenshots.

import { createGame, startGame, updateGame, applyShotScene } from './game.js';
import { createInput } from './input.js';
import { drawWorld, drawMinimap } from './render.js';
import { updateHud, formatClock } from './hud.js';
import { toggleMute } from './audio.js';
import { creditsFor } from './config.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const minimap = document.getElementById('minimap');
const screen = document.getElementById('screen');
const screenTitle = document.getElementById('screenTitle');
const screenSub = document.getElementById('screenSub');
const screenBody = document.getElementById('screenBody');
const screenScore = document.getElementById('screenScore');
const startBtn = document.getElementById('startBtn');

const game = createGame();
const input = createInput(canvas);

let view = { w: window.innerWidth, h: window.innerHeight };
function resize() {
  view.w = window.innerWidth;
  view.h = window.innerHeight;
  canvas.width = view.w;
  canvas.height = view.h;
}
window.addEventListener('resize', resize);
resize();

// Mouse position in world coordinates, for aiming the blaster.
function updateMouseWorld() {
  input.mouseWorldX = game.camera.x + (input.mouseX - view.w / 2);
  input.mouseWorldY = game.camera.y + (input.mouseY - view.h / 2);
}

function showScreen(title, sub, body, button, scoreText) {
  screenTitle.textContent = title;
  screenSub.textContent = sub;
  screenBody.textContent = body;
  startBtn.textContent = button;
  if (scoreText) {
    screenScore.textContent = scoreText;
    screenScore.classList.remove('hidden');
  } else {
    screenScore.classList.add('hidden');
  }
  screen.classList.remove('hidden');
}

function hideScreen() {
  screen.classList.add('hidden');
}

function showTitle() {
  showScreen(
    'STARFALL FRONTIER',
    'Survey ship Kestrel · the Virelia system · one crew, six worlds, five lost relics',
    'Chart all six worlds, recover the five relics of the old starfarers, and bring the Kestrel home to Anchor Point station. Thrust burns fuel — mine ice asteroids or skim the star to refuel, dodge the asteroid belts, and watch for void pirates. Lose your hull, or run dry far from help, and the frontier keeps you.',
    'LAUNCH THE KESTREL',
    null,
  );
}

startBtn.addEventListener('click', () => {
  if (game.phase === 'title' || game.phase === 'won' || game.phase === 'lost') {
    const fresh = game.phase !== 'title';
    if (fresh) {
      // Restart from a clean system.
      const next = createGame(game.seed);
      Object.keys(game).forEach((k) => delete game[k]);
      Object.assign(game, next);
      game.camera.x = game.ship.x;
      game.camera.y = game.ship.y;
    }
    // A new voyage needs a fresh end screen: without this, a second win or
    // loss never shows its screen (endShown still holds the first ending).
    endShown = '';
    hideScreen();
    startGame(game);
  } else if (game.phase === 'paused') {
    game.phase = 'playing';
    hideScreen();
  }
});

window.addEventListener('keydown', (e) => {
  if (e.code === 'Enter' && (game.phase === 'title' || game.phase === 'won' || game.phase === 'lost')) {
    startBtn.click();
  }
  if (e.code === 'KeyP' && (game.phase === 'playing' || game.phase === 'paused')) {
    if (game.phase === 'playing') {
      game.phase = 'paused';
      showScreen('PAUSED', 'The Kestrel holds position among the stars', 'Take a breath, Captain. The frontier will wait.', 'RESUME THE VOYAGE', null);
    } else {
      game.phase = 'playing';
      hideScreen();
    }
  }
  if (e.code === 'KeyR' && (game.phase === 'won' || game.phase === 'lost')) startBtn.click();
  if (e.code === 'KeyM') toggleMute();
  if (e.code === 'Space' && game.phase === 'playing') {
    // Space fires straight ahead.
    input.mouseWorldX = game.ship.x + Math.cos(game.ship.angle) * 100;
    input.mouseWorldY = game.ship.y + Math.sin(game.ship.angle) * 100;
    input.clicked = true;
    e.preventDefault();
  }
});

// Screenshot scenes: ?shot=voyage | scan | win — staged states rendered by the
// real game code, with the HUD, log and objectives filled in.
const shot = new URLSearchParams(window.location.search).get('shot');
if (shot === 'voyage' || shot === 'scan' || shot === 'win') {
  applyShotScene(game, shot);
  // The scan scene genuinely surveys Verdant: hold E for real so the progress
  // ring and percentage render from live play, not a frozen number.
  if (shot === 'scan') input.scan = true;
  hideScreen();
  if (shot === 'win') {
    showScreen(
      'MISSION COMPLETE',
      'Six worlds charted · five relics recovered · the Kestrel is home',
      'The survey is done. Every world of Virelia is on the charts, every lost relic is in the hold, and Anchor Point welcomes the Kestrel home. The frontier is mapped — and it was worth the fuel.',
      'FLY AGAIN',
      `Final score: ${game.winStats.credits} credits · mission time ${formatClock(game.winStats.time)} · ${game.winStats.ore} ore · ${game.winStats.data} data`,
    );
  }
} else {
  showTitle();
}

let last = performance.now();
let endShown = '';
function loop(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  updateMouseWorld();
  updateGame(game, input, dt);
  drawWorld(ctx, game, view);
  drawMinimap(minimap, game);
  updateHud(game);

  if (game.phase === 'won' && endShown !== 'won') {
    endShown = 'won';
    showScreen(
      'MISSION COMPLETE',
      'Six worlds charted · five relics recovered · the Kestrel is home',
      'The survey is done. Every world of Virelia is on the charts, every lost relic is in the hold, and Anchor Point welcomes the Kestrel home. The frontier is mapped — and it was worth the fuel.',
      'FLY AGAIN',
      `Final score: ${game.winStats.credits} credits · mission time ${formatClock(game.winStats.time)} · ${game.winStats.ore} ore · ${game.winStats.data} data`,
    );
  } else if (game.phase === 'lost' && endShown !== 'lost') {
    endShown = 'lost';
    showScreen(
      'THE FRONTIER KEEPS YOU',
      'Mission failed',
      game.loseReason,
      'TRY AGAIN, CAPTAIN',
      `You charted ${game.state.charted.length} of 6 worlds and recovered ${game.state.relics.length} of 5 relics · ${creditsFor(game.state)} credits earned`,
    );
  }
  requestAnimationFrame(loop);
}
requestAnimationFrame(loop);

// Test hooks: the play-test drives the real game through these.
window.__game = game;
window.__input = input;
window.__shotReady = true;
