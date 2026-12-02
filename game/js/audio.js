// REEFKEEPER — synthesized sound. One job: every blip, chime and thud, made with
// WebAudio oscillators so the game ships no audio files at all.
let ctx = null;
let muted = false;

export function isMuted() { return muted; }
export function toggleMute() { muted = !muted; return muted; }

function audio() {
  if (muted) return null;
  try {
    if (!ctx) ctx = new (window.AudioContext || window.webkitAudioContext)();
    if (ctx.state === 'suspended') void ctx.resume();
    return ctx;
  } catch {
    return null;
  }
}

function tone(freq, dur, type, vol, slideTo) {
  const ac = audio();
  if (!ac) return;
  try {
    const osc = ac.createOscillator();
    const gain = ac.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, ac.currentTime);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, ac.currentTime + dur);
    gain.gain.setValueAtTime(vol, ac.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.0001, ac.currentTime + dur);
    osc.connect(gain).connect(ac.destination);
    osc.start();
    osc.stop(ac.currentTime + dur);
  } catch { /* sound is decoration; never break the game */ }
}

export function sfxPop(chain) {
  const base = 340 + Math.min(chain, 12) * 42;
  tone(base, 0.12, 'sine', 0.22, base * 1.8);
  tone(base * 2, 0.08, 'triangle', 0.08);
}
export function sfxPulse() { tone(180, 0.22, 'sine', 0.16, 520); }
export function sfxCloseCall() { tone(880, 0.14, 'triangle', 0.2, 1320); tone(1320, 0.1, 'sine', 0.12); }
export function sfxHurt() { tone(160, 0.35, 'sawtooth', 0.22, 55); }
export function sfxPearl() { tone(1046, 0.12, 'sine', 0.18); tone(1568, 0.18, 'sine', 0.14); }
export function sfxWave() { tone(523, 0.12, 'triangle', 0.16); setTimeout(() => tone(784, 0.16, 'triangle', 0.16), 110); }
export function sfxGameOver() { tone(392, 0.3, 'triangle', 0.2, 196); setTimeout(() => tone(196, 0.55, 'triangle', 0.2, 98), 260); }
export function sfxStart() { tone(262, 0.12, 'triangle', 0.16); setTimeout(() => tone(523, 0.14, 'triangle', 0.16), 100); setTimeout(() => tone(784, 0.2, 'triangle', 0.16), 210); }
