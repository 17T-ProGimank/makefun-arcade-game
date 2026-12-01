// SPOREBLOOM sound: tiny synthesized blips from the Web Audio API, no audio
// files and no network. Every effect is an oscillator with an envelope, so the
// game stays silent until the player first interacts (browsers require that).

export class SoundEngine {
  constructor() {
    this.context = null;
    this.muted = false;
  }

  // Call from the first user gesture; creating the context earlier is blocked.
  unlock() {
    if (this.context) {
      if (this.context.state === 'suspended') void this.context.resume();
      return;
    }
    try {
      const AudioContext = window.AudioContext || window.webkitAudioContext;
      if (!AudioContext) return;
      this.context = new AudioContext();
    } catch {
      this.context = null;
    }
  }

  toggleMute() {
    this.muted = !this.muted;
    return this.muted;
  }

  // One short tone: frequency slides from `from` to `to` over `seconds`.
  tone(from, to, seconds, type, volume) {
    if (this.muted || !this.context) return;
    try {
      const now = this.context.currentTime;
      const osc = this.context.createOscillator();
      const gain = this.context.createGain();
      osc.type = type || 'sine';
      osc.frequency.setValueAtTime(from, now);
      osc.frequency.exponentialRampToValueAtTime(Math.max(1, to), now + seconds);
      gain.gain.setValueAtTime(volume || 0.12, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + seconds);
      osc.connect(gain).connect(this.context.destination);
      osc.start(now);
      osc.stop(now + seconds + 0.02);
    } catch {
      // Audio is decoration: never let it break the game loop.
    }
  }

  // A pop that climbs in pitch with the chain, so long chains sound rewarding.
  pop(chain) {
    const step = Math.min(chain, 12);
    this.tone(340 + step * 55, 680 + step * 60, 0.12, 'triangle', 0.14);
  }

  bloom() {
    this.tone(220, 90, 0.18, 'sine', 0.1);
  }

  hurt() {
    this.tone(180, 55, 0.35, 'sawtooth', 0.16);
  }

  waveClear() {
    this.tone(523, 523, 0.09, 'sine', 0.1);
    setTimeout(() => this.tone(659, 659, 0.09, 'sine', 0.1), 90);
    setTimeout(() => this.tone(784, 784, 0.16, 'sine', 0.12), 180);
  }

  gameOver() {
    this.tone(392, 392, 0.16, 'triangle', 0.12);
    setTimeout(() => this.tone(311, 311, 0.16, 'triangle', 0.12), 170);
    setTimeout(() => this.tone(233, 180, 0.4, 'triangle', 0.12), 340);
  }
}
