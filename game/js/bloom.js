// SPOREBLOOM blooms: the detonation the player triggers with a click or the
// space bar. A bloom grows a ring; every spore the ring touches pops, and each
// popped spore throws a smaller chain ring of its own, so a well-placed bloom
// in a crowd chains far. Rings only ever grow outward and fade.

import { BLOOM, HEART } from './config.js';

export class BloomRing {
  constructor(x, y, maxRadius, depth) {
    this.x = x;
    this.y = y;
    this.maxRadius = maxRadius;
    this.depth = depth;
    this.age = 0;
    this.radius = 0;
    this.done = false;
  }

  update(dt) {
    this.age += dt;
    const grow = BLOOM.growSeconds;
    this.radius = this.maxRadius * Math.min(1, this.age / grow);
    // The ring lingers a moment at full size, then fades.
    if (this.age > grow + 0.22) this.done = true;
  }

  // A spore is caught once the ring's edge has passed it.
  catches(spore) {
    return Math.hypot(spore.x - this.x, spore.y - this.y) <= this.radius + spore.radius;
  }
}

// Owns every live ring and resolves pops against the spore field. The game
// supplies `popSpore(spore, chain)` and reads back how many popped.
export class BloomField {
  constructor() {
    this.rings = [];
    this.cooldownLeft = 0;
  }

  get ready() {
    return this.cooldownLeft <= 0;
  }

  get cooldownFraction() {
    if (this.cooldownLeft <= 0) return 1;
    return 1 - this.cooldownLeft / BLOOM.cooldownSeconds;
  }

  // Returns false while the bloom is still cooling down.
  detonate(x, y) {
    if (!this.ready) return false;
    this.rings.push(new BloomRing(x, y, BLOOM.maxRadius, 0));
    this.cooldownLeft = BLOOM.cooldownSeconds;
    return true;
  }

  update(dt, spores, popSpore) {
    if (this.cooldownLeft > 0) this.cooldownLeft -= dt;
    for (const ring of this.rings) ring.update(dt);
    this.rings = this.rings.filter((ring) => !ring.done);

    // Walk rings in order; a pop inside a ring may queue a chain ring, and
    // the new ring is checked in the same frame so chains feel instant.
    let guard = 0;
    for (let i = 0; i < this.rings.length && guard < 40; i++) {
      const ring = this.rings[i];
      for (const spore of spores) {
        if (spore.popped || spore.reachedHeart) continue;
        if (!ring.catches(spore)) continue;
        const chain = popSpore(spore, ring.depth + 1);
        if (chain && ring.depth < BLOOM.chainDepth) {
          this.rings.push(new BloomRing(spore.x, spore.y, BLOOM.chainRadius, ring.depth + 1));
        }
        guard++;
      }
    }
  }

  clear() {
    this.rings = [];
    this.cooldownLeft = 0;
  }
}

// Distance from the heart-flower, used for the close-call bonus.
export function distanceToHeart(x, y) {
  return Math.hypot(x - HEART.x, y - HEART.y);
}
