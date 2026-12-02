// REEFKEEPER — drifters and the wave director. One job: spawn the things that hunt
// the Coral Heart, steer them through the current, and decide what each wave holds.
import { FIELD, HEART, KINDS, wavePlan } from './config.js';

let nextId = 1;

export function makeDrifter(kind, rng) {
  const def = KINDS[kind];
  // Spawn on a random edge, outside the field, aimed at the heart.
  const edge = Math.floor(rng() * 4);
  let x, y;
  if (edge === 0) { x = -30; y = rng() * FIELD.height; }
  else if (edge === 1) { x = FIELD.width + 30; y = rng() * FIELD.height; }
  else if (edge === 2) { x = rng() * FIELD.width; y = -30; }
  else { x = rng() * FIELD.width; y = FIELD.height + 30; }
  const wobble = rng() * Math.PI * 2;
  return {
    id: nextId++, kind, x, y, radius: def.radius, hp: def.hp, maxHp: def.hp,
    speed: def.speed * (0.85 + rng() * 0.3), score: def.score,
    wobble, wobbleSpeed: 0.9 + rng() * 1.2, phase: rng() * Math.PI * 2,
    hitFlash: 0, dead: false, splitDone: false,
  };
}

export function makePearl(rng) {
  const fromLeft = rng() < 0.5;
  return {
    id: nextId++, kind: 'pearl',
    x: fromLeft ? -30 : FIELD.width + 30, y: 90 + rng() * (FIELD.height - 180),
    radius: KINDS.pearl.radius, hp: 1, maxHp: 1, speed: KINDS.pearl.speed,
    score: KINDS.pearl.score, wobble: 0, wobbleSpeed: 0, phase: rng() * Math.PI * 2,
    hitFlash: 0, dead: false, splitDone: true, driftX: fromLeft ? 1 : -1,
  };
}

export function createDirector(wave) {
  const plan = wavePlan(wave);
  return { wave, plan, spawned: 0, timer: 0.6, pearlTimer: 7, done: false };
}

// Steer one drifter: home toward the heart, pushed sideways by the current.
export function steerDrifter(d, dt, t, current) {
  const dx = HEART.x - d.x;
  const dy = HEART.y - d.y;
  const dist = Math.hypot(dx, dy) || 1;
  const wob = d.kind === 'dart' || d.kind === 'lumenfish'
    ? Math.sin(t * d.wobbleSpeed * 2 + d.wobble) * 26
    : Math.sin(t * d.wobbleSpeed + d.wobble) * 8;
  const px = -dy / dist;
  const py = dx / dist;
  const flow = Math.sin(d.y * 0.011 + t * 0.55) * current;
  d.x += (dx / dist * d.speed + px * wob + flow) * dt;
  d.y += (dy / dist * d.speed + py * wob) * dt;
  if (d.hitFlash > 0) d.hitFlash -= dt;
}

export function updateDirector(dir, state, dt) {
  if (dir.done) return;
  dir.timer -= dt;
  if (dir.spawned < dir.plan.count && dir.timer <= 0) {
    dir.timer = dir.plan.interval * (0.75 + state.rng() * 0.5);
    const kind = dir.plan.kinds[Math.floor(state.rng() * dir.plan.kinds.length)];
    state.drifters.push(makeDrifter(kind, state.rng));
    dir.spawned += 1;
  }
  dir.pearlTimer -= dt;
  if (dir.pearlTimer <= 0) {
    dir.pearlTimer = 9 + state.rng() * 6;
    state.drifters.push(makePearl(state.rng));
  }
  // The wave is clear when everything it spawned is gone; pearls drifting across
  // are pickups, not part of the wave, so they never hold the next wave back.
  const huntersLeft = state.drifters.some((d) => d.kind !== 'pearl');
  if (dir.spawned >= dir.plan.count && !huntersLeft) dir.done = true;
}
