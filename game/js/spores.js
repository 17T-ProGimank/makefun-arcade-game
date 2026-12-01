// SPOREBLOOM spores: the drifting things the player pops. Each kind has its
// own look, speed and behaviour, and the wave director picks which kinds a
// wave may spawn. Spores drift toward the heart-flower and wobble as they go.

import { COLORS, HEART, POINTS, VIEW, wavePlan } from './config.js';

let nextId = 1;

// Shape and motion of one kind. `hits` is how many blooms it takes to pop.
export const KINDS = {
  ember: { radius: 13, speed: 1.0, wobble: 0.4, hits: 1, color: COLORS.ember, core: COLORS.emberCore },
  azure: { radius: 11, speed: 1.45, wobble: 0.9, hits: 1, color: COLORS.azure, core: COLORS.azureCore },
  sunspore: { radius: 15, speed: 1.9, wobble: 2.2, hits: 1, color: COLORS.sunspore, core: COLORS.sunsporeCore },
  armored: { radius: 16, speed: 0.8, wobble: 0.15, hits: 2, color: COLORS.armored, core: COLORS.armoredCore },
  splitter: { radius: 14, speed: 1.1, wobble: 0.6, hits: 1, color: COLORS.splitter, core: COLORS.splitterCore },
  mini: { radius: 7, speed: 2.1, wobble: 1.4, hits: 1, color: COLORS.mini, core: COLORS.splitterCore },
};

export class Spore {
  constructor(kind, x, y, speedScale) {
    const def = KINDS[kind];
    this.id = nextId++;
    this.kind = kind;
    this.x = x;
    this.y = y;
    this.radius = def.radius;
    this.hitsLeft = def.hits;
    this.color = def.color;
    this.core = def.core;
    this.wobble = def.wobble;
    this.speed = def.speed * speedScale;
    this.phase = Math.random() * Math.PI * 2;
    this.age = 0;
    this.popped = false;
    this.reachedHeart = false;
    this.points = POINTS[kind] || 10;
  }

  // Steer toward the heart-flower with a sideways sine wobble, so paths curve.
  update(dt) {
    this.age += dt;
    const dx = HEART.x - this.x;
    const dy = HEART.y - this.y;
    const dist = Math.hypot(dx, dy) || 1;
    const step = this.speed * dt;
    const wobbleX = Math.cos(this.age * 2.1 + this.phase) * this.wobble * 26 * dt;
    const wobbleY = Math.sin(this.age * 1.7 + this.phase) * this.wobble * 26 * dt;
    this.x += (dx / dist) * step + wobbleY * (dy / dist) + wobbleX * (dx / dist) * 0.4;
    this.y += (dy / dist) * step + wobbleX * (dy / dist) * 0.4;
    if (dist <= HEART.biteRadius) this.reachedHeart = true;
  }
}

// Pick a spawn point just outside a random edge of the play field.
function edgeSpawnPoint() {
  const margin = 30;
  const side = Math.floor(Math.random() * 4);
  if (side === 0) return { x: Math.random() * VIEW.width, y: -margin };
  if (side === 1) return { x: VIEW.width + margin, y: Math.random() * VIEW.height };
  if (side === 2) return { x: Math.random() * VIEW.width, y: VIEW.height + margin };
  return { x: -margin, y: Math.random() * VIEW.height };
}

// Weight the kinds so common spores dominate and golden sunspores stay rare.
function pickKind(kinds) {
  const bag = [];
  for (const kind of kinds) {
    const weight = kind === 'sunspore' ? 1 : kind === 'armored' ? 2 : kind === 'splitter' ? 2 : 4;
    for (let i = 0; i < weight; i++) bag.push(kind);
  }
  return bag[Math.floor(Math.random() * bag.length)];
}

// The wave director: hands the game one spore at a time until the wave's
// quota is spent, then reports the wave clear.
export class WaveDirector {
  constructor() {
    this.wave = 0;
    this.remaining = 0;
    this.timer = 0;
    this.plan = null;
  }

  startWave(wave) {
    this.wave = wave;
    this.plan = wavePlan(wave);
    this.remaining = this.plan.count;
    this.timer = 0.6;
  }

  // Returns a fresh Spore when one is due, else null. `done` is true once
  // the whole wave has spawned (the game still waits for the field to clear).
  update(dt) {
    if (this.remaining <= 0) return { spore: null, done: true };
    this.timer -= dt;
    if (this.timer > 0) return { spore: null, done: false };
    this.timer = this.plan.interval * (0.75 + Math.random() * 0.5);
    this.remaining--;
    const at = edgeSpawnPoint();
    const kind = pickKind(this.plan.kinds);
    return { spore: new Spore(kind, at.x, at.y, this.plan.speedBase), done: this.remaining <= 0 };
  }
}
