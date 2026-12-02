// Particles, floating score texts and screen shake for GEODE RUSH.
// Cosmetic juice only: it never changes the simulation outcome.
// Particles run on their own seeded stream (reseeded with the game seed),
// separate from the gameplay RNG, so juice can never perturb a run.

import { mulberry32 } from './rng.js';

// Own stream seed, so particle randomness never touches gameplay randomness.
const PARTICLE_SEED_XOR = 0x51ed27a9;
const MAX_PARTICLES = 400;

export class ParticleBurst {
  constructor(seed) {
    this.particles = [];
    this.rng = mulberry32((seed === undefined ? 7 : seed) ^ PARTICLE_SEED_XOR);
  }

  // Fresh stream for a new run (same seed -> same sparks).
  reseed(seed) {
    this.rng = mulberry32((seed === undefined ? 7 : seed) ^ PARTICLE_SEED_XOR);
    this.particles = [];
  }

  // A spray of coloured sparks from (x, y).
  spawn(x, y, colour, count, speed) {
    for (let i = 0; i < count; i += 1) {
      const angle = this.rng() * Math.PI * 2;
      const sp = speed * (0.4 + 0.6 * this.rng());
      const life = 0.45 + this.rng() * 0.35;
      this.particles.push({
        kind: 'spark',
        x,
        y,
        vx: Math.cos(angle) * sp,
        vy: Math.sin(angle) * sp - speed * 0.25,
        life,
        maxLife: life,
        colour,
        size: 2 + this.rng() * 3,
      });
    }
    if (this.particles.length > MAX_PARTICLES) {
      this.particles.splice(0, this.particles.length - MAX_PARTICLES);
    }
  }

  // An expanding ring, e.g. for an ember explosion.
  spawnRing(x, y, colour) {
    this.particles.push({
      kind: 'ring',
      x,
      y,
      vx: 0,
      vy: 0,
      life: 0.5,
      maxLife: 0.5,
      colour,
      size: 6,
      growth: 520,
    });
  }

  step(dt) {
    const kept = [];
    for (const p of this.particles) {
      p.life -= dt;
      if (p.life <= 0) continue;
      if (p.kind === 'ring') {
        p.size += p.growth * dt;
      } else {
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        p.vy += 260 * dt;
      }
      kept.push(p);
    }
    this.particles = kept;
  }

  draw(ctx) {
    for (const p of this.particles) {
      const alpha = Math.max(0, p.life / p.maxLife);
      ctx.globalAlpha = alpha;
      if (p.kind === 'ring') {
        ctx.strokeStyle = p.colour;
        ctx.lineWidth = 4;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
        ctx.stroke();
      } else {
        ctx.fillStyle = p.colour;
        ctx.fillRect(p.x - p.size / 2, p.y - p.size / 2, p.size, p.size);
      }
    }
    ctx.globalAlpha = 1;
  }

  clear() {
    this.particles = [];
  }
}

export class FloatingScoreText {
  constructor() {
    this.texts = [];
  }

  // A popup that rises 40 px/s and fades over 0.9 s. Popups that would land
  // on top of a live one are staggered sideways (alternating sides) so
  // concurrent scores never stack into an unreadable blob, and the live
  // count is capped at 12 (oldest dropped first).
  add(x, y, text, colour, size) {
    let neighbours = 0;
    for (const t of this.texts) {
      if (Math.abs(t.x - x) < 70 && Math.abs(t.y - y) < 30) neighbours += 1;
    }
    let nx = x;
    if (neighbours > 0) {
      const dir = neighbours % 2 === 1 ? 1 : -1;
      nx += dir * Math.ceil(neighbours / 2) * 56;
      nx = Math.max(30, Math.min(1250, nx));
    }
    if (this.texts.length >= 12) this.texts.shift();
    this.texts.push({
      x: nx,
      y,
      text,
      colour: colour || '#fff6e5',
      size: size || 18,
      life: 0.9,
      maxLife: 0.9,
    });
  }

  step(dt) {
    const kept = [];
    for (const t of this.texts) {
      t.life -= dt;
      if (t.life <= 0) continue;
      t.y -= 40 * dt;
      kept.push(t);
    }
    this.texts = kept;
  }

  draw(ctx) {
    for (const t of this.texts) {
      const alpha = Math.max(0, t.life / t.maxLife);
      ctx.globalAlpha = alpha;
      ctx.font = `bold ${t.size || 18}px system-ui, sans-serif`;
      ctx.textAlign = 'center';
      ctx.fillStyle = t.colour || '#fff6e5';
      ctx.fillText(t.text, t.x, t.y);
    }
    ctx.globalAlpha = 1;
  }

  clear() {
    this.texts = [];
  }
}

// --- Screen shake ---------------------------------------------------------
// Module-level state, tiny and self-contained. The offset is deterministic:
// a fixed-seed LCG (never Math.random), so a staged screenshot is stable.

let shakeMagnitude = 0;
let shakeSeed = 123456789;

function shakeRandom() {
  shakeSeed = (Math.imul(shakeSeed, 1103515245) + 12345) | 0;
  return ((shakeSeed >>> 0) / 4294967296) * 2 - 1;
}

export function screenShake(intensity) {
  shakeMagnitude = Math.min(8, shakeMagnitude + intensity);
}

export function shakeOffset() {
  if (shakeMagnitude < 0.2) return { x: 0, y: 0 };
  const offset = {
    x: shakeRandom() * shakeMagnitude,
    y: shakeRandom() * shakeMagnitude,
  };
  shakeMagnitude *= 0.86;
  return offset;
}
