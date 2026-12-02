// REEFKEEPER — pulse rings and chain reactions. One job: expand a ring from the
// click point, pop what it touches, and let each pop ignite its neighbours.
import { PULSE, CLOSE_CALL_RADIUS, CLOSE_CALL_BONUS, HEART, KINDS } from './config.js';
import { sfxPop, sfxCloseCall } from './audio.js';

export function firePulse(state, x, y) {
  state.pulses.push({ x, y, radius: 12, maxRadius: PULSE.maxRadius, popped: new Set(), age: 0 });
  state.pulseCooldown = PULSE.cooldown;
  state.stats.pulses += 1;
}

// A drifter caught by a ring: score it, spark a chain, maybe pay a close-call bonus.
export function popDrifter(state, d, chain, cause) {
  if (d.dead) return;
  d.dead = true;
  const mult = Math.min(chain, 12);
  const distHeart = Math.hypot(d.x - HEART.x, d.y - HEART.y);
  let gained = d.score * mult;
  let label = `+${gained}`;
  if (d.kind !== 'pearl' && distHeart < CLOSE_CALL_RADIUS) {
    gained += CLOSE_CALL_BONUS;
    label = `CLOSE CALL +${gained}`;
    state.floaters.push({ x: d.x, y: d.y - 18, text: label, color: '#ffd166', age: 0, life: 1.1 });
    sfxCloseCall();
  } else {
    state.floaters.push({ x: d.x, y: d.y - 14, text: label, color: '#eaf6ff', age: 0, life: 0.8 });
  }
  state.score += gained;
  state.chain = Math.max(state.chain, chain);
  state.bestChain = Math.max(state.bestChain, chain);
  state.stats.popped += 1;
  if (d.kind === 'pearl') {
    state.pulseCooldown = 0; // a pearl refreshes the next pulse instantly
    state.floaters.push({ x: d.x, y: d.y + 16, text: 'PULSE READY', color: '#7ef0d4', age: 0, life: 0.9 });
  }
  if (d.kind === 'splitter' && !d.splitDone) {
    d.splitDone = true;
    for (let i = 0; i < 3; i += 1) {
      const a = (i / 3) * Math.PI * 2 + state.rng() * 0.6;
      state.drifters.push({
        id: 100000 + d.id * 10 + i, kind: 'mote',
        x: d.x + Math.cos(a) * 14, y: d.y + Math.sin(a) * 14,
        radius: KINDS.mote.radius, hp: 1, maxHp: 1,
        speed: KINDS.mote.speed * (0.9 + state.rng() * 0.2), score: KINDS.mote.score,
        wobble: state.rng() * Math.PI * 2, wobbleSpeed: 1.4, phase: state.rng() * Math.PI * 2,
        hitFlash: 0, dead: false, splitDone: true,
      });
    }
  }
  // Chain: neighbours inside the chain radius pop a beat later, one link deeper.
  for (const other of state.drifters) {
    if (other.dead || other === d) continue;
    const dist = Math.hypot(other.x - d.x, other.y - d.y);
    if (dist < PULSE.chainRadius) {
      state.pendingChains.push({ target: other, delay: 0.07, chain: chain + 1 });
    }
  }
  spawnBurst(state, d.x, d.y, d.kind === 'pearl' ? '#fde68a' : KINDS[d.kind].color);
  sfxPop(chain);
}

export function spawnBurst(state, x, y, color) {
  for (let i = 0; i < 10; i += 1) {
    const a = state.rng() * Math.PI * 2;
    const sp = 60 + state.rng() * 160;
    state.particles.push({ x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, age: 0, life: 0.5 + state.rng() * 0.3, color, size: 2 + state.rng() * 3 });
  }
}

export function updatePulses(state, dt) {
  for (const p of state.pulses) {
    p.age += dt;
    p.radius += PULSE.speed * dt;
    for (const d of state.drifters) {
      if (d.dead || p.popped.has(d.id)) continue;
      const dist = Math.hypot(d.x - p.x, d.y - p.y);
      if (dist <= p.radius + d.radius * 0.5) {
        p.popped.add(d.id);
        if (d.kind === 'armored' && d.hp > 1) {
          d.hp -= 1; d.hitFlash = 0.25; // first pulse only cracks the shell
          state.floaters.push({ x: d.x, y: d.y - 16, text: 'CRACKED!', color: '#e2e8f0', age: 0, life: 0.7 });
        } else {
          popDrifter(state, d, 1, 'pulse');
        }
      }
    }
  }
  state.pulses = state.pulses.filter((p) => p.radius < p.maxRadius && p.age < 1.2);
  // Delayed chain links.
  for (const link of state.pendingChains) link.delay -= dt;
  const due = state.pendingChains.filter((l) => l.delay <= 0);
  state.pendingChains = state.pendingChains.filter((l) => l.delay > 0);
  for (const link of due) {
    if (!link.target.dead) {
      if (link.target.kind === 'armored' && link.target.hp > 1) {
        link.target.hp -= 1; link.target.hitFlash = 0.25;
      } else {
        popDrifter(state, link.target, link.chain, 'chain');
      }
    }
  }
}
