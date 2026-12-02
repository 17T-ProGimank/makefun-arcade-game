// SoundSynth: all game sound is synthesised with WebAudio — oscillators
// and filtered noise envelopes, no audio files, no network.
// The AudioContext is created lazily on the first user gesture (unlock()),
// so every method is safe to call before any gesture (no-op until unlocked)
// and safe when muted (no-op).

export class SoundSynth {
  constructor() {
    this.ctx = null;
    this.master = null;
    this.muted = false;
    this.unlocked = false;
  }

  // Call from a user gesture (click / key press). Never throws.
  unlock() {
    if (this.unlocked) {
      if (this.ctx && this.ctx.state === 'suspended') {
        this.ctx.resume().catch(() => {});
      }
      return;
    }
    try {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return;
      this.ctx = new AC();
      this.master = this.ctx.createGain();
      this.master.gain.value = this.muted ? 0 : 0.25;
      this.master.connect(this.ctx.destination);
      this.unlocked = true;
      if (this.ctx.state === 'suspended') {
        this.ctx.resume().catch(() => {});
      }
    } catch (e) {
      this.ctx = null;
      this.master = null;
    }
  }

  _ready() {
    return !this.muted && this.ctx !== null && this.master !== null;
  }

  // One oscillator note with a fast attack and exponential decay.
  _tone(freq, dur, type, vol, slideTo, delay) {
    if (!this._ready()) return;
    try {
      const t0 = this.ctx.currentTime + (delay || 0);
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = type || 'sine';
      osc.frequency.setValueAtTime(Math.max(1, freq), t0);
      if (slideTo) {
        osc.frequency.exponentialRampToValueAtTime(Math.max(1, slideTo), t0 + dur);
      }
      gain.gain.setValueAtTime(0, t0);
      gain.gain.linearRampToValueAtTime(vol, t0 + 0.008);
      gain.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
      osc.connect(gain);
      gain.connect(this.master);
      osc.start(t0);
      osc.stop(t0 + dur + 0.05);
    } catch (e) {
      // Audio must never break the game.
    }
  }

  // A burst of filtered noise (thuds, booms, whooshes). The buffer is
  // filled with a tiny deterministic xorshift so no Math.random is used.
  _noise(dur, vol, filterFreq, delay) {
    if (!this._ready()) return;
    try {
      const t0 = this.ctx.currentTime + (delay || 0);
      const len = Math.max(1, Math.floor(this.ctx.sampleRate * dur));
      const buffer = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
      const data = buffer.getChannelData(0);
      let s = 22222;
      for (let i = 0; i < len; i += 1) {
        s ^= s << 13;
        s ^= s >>> 17;
        s ^= s << 5;
        data[i] = ((s >>> 0) / 4294967296) * 2 - 1;
      }
      const src = this.ctx.createBufferSource();
      src.buffer = buffer;
      const filter = this.ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.value = filterFreq || 1200;
      const gain = this.ctx.createGain();
      gain.gain.setValueAtTime(vol, t0);
      gain.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
      src.connect(filter);
      filter.connect(gain);
      gain.connect(this.master);
      src.start(t0);
      src.stop(t0 + dur + 0.05);
    } catch (e) {
      // Audio must never break the game.
    }
  }

  // Short paddle / graze blip.
  blip() {
    this._tone(440, 0.07, 'square', 0.18, 660);
  }

  // Gem chime; the pitch climbs with the chain.
  gemCatch(chain) {
    const step = Math.min(chain || 1, 16);
    const f = 540 * Math.pow(2, step / 12);
    this._tone(f, 0.12, 'sine', 0.4);
    this._tone(f * 2, 0.08, 'sine', 0.15, 0, 0.02);
  }

  // Geode crack: low thud plus a noise snap.
  geodeCrack() {
    this._tone(180, 0.1, 'triangle', 0.35, 90);
    this._noise(0.08, 0.25, 900);
  }

  // Ember explosion: deep boom with a noise burst.
  emberBoom() {
    this._tone(120, 0.4, 'sawtooth', 0.3, 40);
    this._noise(0.35, 0.35, 500);
  }

  // Void shard caught: low, unhappy drone.
  voidCatch() {
    this._tone(110, 0.5, 'sawtooth', 0.3, 55);
    this._tone(165, 0.4, 'sine', 0.15, 82, 0.05);
  }

  // Wave clear: a rising four-note fanfare.
  waveClear() {
    const notes = [523, 659, 784, 1046];
    for (let i = 0; i < notes.length; i += 1) {
      this._tone(notes[i], 0.16, 'sine', 0.35, 0, i * 0.08);
    }
  }

  // SURGE fired: rising whoosh.
  surgeFire() {
    this._tone(300, 0.35, 'sawtooth', 0.22, 1200);
    this._noise(0.3, 0.2, 2400);
  }

  // Game over: a slow descending line.
  gameOver() {
    const notes = [392, 311, 262, 196];
    for (let i = 0; i < notes.length; i += 1) {
      this._tone(notes[i], 0.28, 'triangle', 0.3, 0, i * 0.22);
    }
  }

  setMuted(muted) {
    this.muted = Boolean(muted);
    if (this.master) {
      try {
        this.master.gain.value = this.muted ? 0 : 0.25;
      } catch (e) {
        // Ignore; the flag alone still silences every method.
      }
    }
  }

  toggleMuted() {
    this.setMuted(!this.muted);
    return this.muted;
  }
}
