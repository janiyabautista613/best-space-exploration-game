// Synthesized sound for Starfall Frontier: tiny WebAudio bleeps, no audio files.
// Everything is generated at runtime, so the game ships zero media assets.

let ctx = null;
let muted = false;

function audioCtx() {
  if (!ctx) ctx = new (window.AudioContext || window.webkitAudioContext)();
  if (ctx.state === 'suspended') ctx.resume();
  return ctx;
}

export function toggleMute() {
  muted = !muted;
  return muted;
}
export function isMuted() {
  return muted;
}

function tone(freq, dur, type = 'sine', vol = 0.12, slideTo = null) {
  if (muted) return;
  try {
    const ac = audioCtx();
    const osc = ac.createOscillator();
    const gain = ac.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, ac.currentTime);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, ac.currentTime + dur);
    gain.gain.setValueAtTime(vol, ac.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ac.currentTime + dur);
    osc.connect(gain).connect(ac.destination);
    osc.start();
    osc.stop(ac.currentTime + dur);
  } catch {
    // Audio is decoration; a blocked context must never break the game.
  }
}

export const sfx = {
  scanTick() { tone(880, 0.07, 'square', 0.05); },
  scanDone() { tone(523, 0.12, 'sine', 0.12); setTimeout(() => tone(784, 0.2, 'sine', 0.12), 110); },
  relic() { [523, 659, 784, 1046].forEach((f, i) => setTimeout(() => tone(f, 0.18, 'triangle', 0.12), i * 90)); },
  pickup() { tone(660, 0.09, 'sine', 0.1, 990); },
  shoot() { tone(320, 0.08, 'square', 0.06, 140); },
  hit() { tone(140, 0.18, 'sawtooth', 0.14, 60); },
  dock() { [392, 523, 659].forEach((f, i) => setTimeout(() => tone(f, 0.16, 'sine', 0.1), i * 100)); },
  win() { [523, 659, 784, 1046, 1318].forEach((f, i) => setTimeout(() => tone(f, 0.3, 'triangle', 0.12), i * 130)); },
  lose() { [392, 330, 262, 196].forEach((f, i) => setTimeout(() => tone(f, 0.3, 'sine', 0.1), i * 160)); },
};
