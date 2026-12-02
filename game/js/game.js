// REEFKEEPER — state machine, scoring and waves. One job: own the game state and
// step it forward, from title to game over, one fixed tick at a time.
import { FIELD, HEART, PULSE, createRng } from './config.js';
import { createDirector, steerDrifter, updateDirector } from './drifters.js';
import { firePulse, updatePulses } from './pulse.js';
import { createHeart, heartHit, regrowHeart } from './heart.js';
import { SCREEN_TITLE, SCREEN_PLAY, SCREEN_OVER, kindName } from './render.js';
import { sfxWave, sfxGameOver, sfxStart } from './audio.js';

export function createState(rng) {
  return {
    screen: SCREEN_TITLE,
    paused: false,
    time: 0,
    rng: rng || Math.random,
    score: 0,
    best: 0,
    wave: 1,
    chain: 0,
    bestChain: 0,
    pulseCooldown: 0,
    drifters: [],
    pulses: [],
    particles: [],
    floaters: [],
    pendingChains: [],
    bubbles: [],
    heart: createHeart(),
    director: null,
    stats: { popped: 0, pulses: 0, hits: 0 },
    waveBanner: 0,
  };
}

export function startGame(state) {
  state.screen = SCREEN_PLAY;
  state.paused = false;
  state.score = 0;
  state.wave = 1;
  state.chain = 0;
  state.bestChain = 0;
  state.pulseCooldown = 0;
  state.drifters = [];
  state.pulses = [];
  state.particles = [];
  state.floaters = [];
  state.pendingChains = [];
  state.heart = createHeart();
  state.director = createDirector(1);
  state.stats = { popped: 0, pulses: 0, hits: 0 };
  state.waveBanner = 1.6;
  sfxStart();
}

function startWave(state, wave) {
  state.wave = wave;
  state.director = createDirector(wave);
  state.waveBanner = 1.6;
  sfxWave();
}

function endGame(state) {
  state.screen = SCREEN_OVER;
  if (state.score > state.best) state.best = state.score;
  sfxGameOver();
}

// One fixed step of live play. `input` may be null for staged (screenshot) runs.
export function update(state, dt, input) {
  state.time += dt;
  // Ambient bubbles drift up regardless of screen.
  if (state.bubbles.length < 26 && state.rng() < dt * 6) {
    state.bubbles.push({ x: state.rng() * FIELD.width, y: FIELD.height + 8, r: 1.5 + state.rng() * 3.5, v: 14 + state.rng() * 26 });
  }
  for (const b of state.bubbles) { b.y -= b.v * dt; b.x += Math.sin(state.time + b.r * 7) * 6 * dt; }
  state.bubbles = state.bubbles.filter((b) => b.y > -12);
  if (state.heart.hitFlash > 0) state.heart.hitFlash -= dt;
  if (state.heart.pulseGlow > 0) state.heart.pulseGlow -= dt;
  for (const f of state.floaters) f.age += dt;
  state.floaters = state.floaters.filter((f) => f.age < f.life);
  for (const pt of state.particles) { pt.age += dt; pt.x += pt.vx * dt; pt.y += pt.vy * dt; }
  state.particles = state.particles.filter((p) => p.age < p.life);
  if (state.waveBanner > 0) state.waveBanner -= dt;

  if (state.screen === SCREEN_TITLE) {
    // A few drifters circle the heart behind the title so it feels alive.
    if (state.drifters.length < 5 && state.rng() < dt * 2) {
      const a = state.rng() * Math.PI * 2;
      state.drifters.push({
        id: 9000 + state.drifters.length, kind: 'gloom',
        x: HEART.x + Math.cos(a) * 320, y: HEART.y + Math.sin(a) * 200,
        radius: 16, hp: 1, maxHp: 1, speed: 12, score: 10,
        wobble: 0, wobbleSpeed: 0.8, phase: state.rng() * 6,
        hitFlash: 0, dead: false, splitDone: true,
      });
    }
    for (const d of state.drifters) {
      const ang = Math.atan2(d.y - HEART.y, d.x - HEART.x) + dt * 0.12;
      const r = Math.hypot(d.x - HEART.x, d.y - HEART.y);
      d.x = HEART.x + Math.cos(ang) * r;
      d.y = HEART.y + Math.sin(ang) * r;
    }
    return;
  }
  if (state.screen !== SCREEN_PLAY || state.paused) return;

  if (state.pulseCooldown > 0) state.pulseCooldown -= dt;

  // Player pulses: clicks, or SPACE at the mouse.
  if (input) {
    for (const c of input.consumeClicks()) {
      if (state.pulseCooldown <= 0) firePulse(state, c.x, c.y);
    }
    if (input.consumeKey(' ') && state.pulseCooldown <= 0) firePulse(state, input.mouseX, input.mouseY);
  }

  updateDirector(state.director, state, dt);
  const current = state.director.plan.current;
  for (const d of state.drifters) {
    if (d.kind === 'pearl') {
      d.x += d.driftX * d.speed * dt;
      d.y += Math.sin(state.time * 1.4 + d.phase) * 12 * dt;
      if (d.x < -40 || d.x > FIELD.width + 40) d.dead = true;
      continue;
    }
    steerDrifter(d, dt, state.time, current);
  }
  updatePulses(state, dt);
  state.drifters = state.drifters.filter((d) => !d.dead);

  // Drifters that reach the heart eat a life. Pearls drift past harmlessly.
  for (const d of state.drifters) {
    if (d.kind === 'pearl') continue;
    const dist = Math.hypot(d.x - HEART.x, d.y - HEART.y);
    if (dist < HEART.touchRadius + d.radius * 0.4) {
      d.dead = true;
      heartHit(state, d.kind);
      state.floaters.push({ x: HEART.x, y: HEART.y - 96, text: `${kindName(d.kind)} struck the Heart!`, color: '#ff8fb0', age: 0, life: 1.2 });
      if (state.heart.lives <= 0) { endGame(state); return; }
    }
  }
  state.drifters = state.drifters.filter((d) => !d.dead);

  // Wave cleared: bonus, maybe regrow, next wave.
  if (state.director.done) {
    const bonus = 50 * state.wave;
    state.score += bonus;
    state.floaters.push({ x: FIELD.width / 2, y: 120, text: `WAVE ${state.wave} CLEAR  +${bonus}`, color: '#7ef0d4', age: 0, life: 1.6 });
    if (state.wave % 4 === 0) regrowHeart(state);
    startWave(state, state.wave + 1);
  }
}

// Global keys, handled once per frame whatever the screen.
export function handleKeys(state, input) {
  if (input.consumeKey('m')) {
    import('./audio.js').then((m) => m.toggleMute());
  }
  if (input.consumeKey('p') && state.screen === SCREEN_PLAY) {
    state.paused = !state.paused;
    input.clearKeys();
  }
  if (input.consumeKey('r') && state.screen !== SCREEN_TITLE) {
    startGame(state);
    input.clearKeys();
    return;
  }
  if (state.screen === SCREEN_TITLE) {
    if (input.consumeKey('enter') || input.consumeClicks().length > 0) {
      startGame(state);
      input.clearKeys();
    }
  } else if (state.screen === SCREEN_OVER) {
    if (input.consumeKey('enter')) {
      startGame(state);
      input.clearKeys();
    }
  }
}

export function seedForShot(seed) { return createRng(seed); }
