// REEFKEEPER — the Coral Heart and its lives. One job: hold the thing being
// defended, track its three hearts, and say what hit it last.
import { HEART, START_LIVES } from './config.js';
import { sfxHurt } from './audio.js';

export function createHeart() {
  return { lives: START_LIVES, maxLives: START_LIVES, hitFlash: 0, pulseGlow: 0, lastHitKind: null };
}

export function heartHit(state, kind) {
  const heart = state.heart;
  heart.lives -= 1;
  heart.hitFlash = 0.6;
  heart.lastHitKind = kind;
  state.stats.hits += 1;
  state.chain = 0;
  sfxHurt();
  // Knock every nearby drifter back a little so one hit never becomes two.
  for (const d of state.drifters) {
    const dist = Math.hypot(d.x - HEART.x, d.y - HEART.y);
    if (dist < 200) {
      const push = (200 - dist) * 1.4;
      d.x += ((d.x - HEART.x) / (dist || 1)) * push;
      d.y += ((d.y - HEART.y) / (dist || 1)) * push;
    }
  }
}

export function regrowHeart(state) {
  if (state.heart.lives < state.heart.maxLives) {
    state.heart.lives += 1;
    state.floaters.push({ x: HEART.x, y: HEART.y - 90, text: '+1 HEART', color: '#ff8fb0', age: 0, life: 1.4 });
    return true;
  }
  return false;
}
