// Falling catchables: gems burst out of broken geodes and rain down,
// void shards punish greed. Both fall with gravity and a slight drift.

import { randomRange } from './rng.js';

export const GRAVITY = 340;
export const FALL_CAP = 420;

export class FallingGem {
  constructor(x, y, colour, value, rng, fallBoost) {
    this.x = x;
    this.y = y;
    this.vx = randomRange(rng, -30, 30);
    this.vy = 60 + (fallBoost || 0);
    this.radius = 14;
    this.colour = colour;
    this.value = value;
    this.kind = 'gem';
    this.fallBoost = fallBoost || 0;
  }

  step(dt) {
    this.vy = Math.min(this.vy + GRAVITY * dt, FALL_CAP + this.fallBoost);
    this.x += this.vx * dt;
    this.y += this.vy * dt;
    if (this.x < this.radius) {
      this.x = this.radius;
      this.vx = Math.abs(this.vx);
    } else if (this.x > 1280 - this.radius) {
      this.x = 1280 - this.radius;
      this.vx = -Math.abs(this.vx);
    }
  }

  isOffFloor(fieldHeight) {
    return this.y >= fieldHeight;
  }
}

export class VoidShard {
  constructor(x, y, rng, fallBoost) {
    this.x = x;
    this.y = y;
    this.vx = randomRange(rng, -30, 30);
    this.vy = 60 + (fallBoost || 0);
    this.radius = 16;
    this.colour = '#0a0a0a';
    this.value = 0;
    this.kind = 'void';
    this.fallBoost = fallBoost || 0;
  }

  step(dt) {
    this.vy = Math.min(this.vy + GRAVITY * dt, FALL_CAP + this.fallBoost);
    this.x += this.vx * dt;
    this.y += this.vy * dt;
    if (this.x < this.radius) {
      this.x = this.radius;
      this.vx = Math.abs(this.vx);
    } else if (this.x > 1280 - this.radius) {
      this.x = 1280 - this.radius;
      this.vx = -Math.abs(this.vx);
    }
  }

  isOffFloor(fieldHeight) {
    return this.y >= fieldHeight;
  }
}

export class GemRain {
  constructor() {
    this.items = [];
  }

  burst(x, y, count, colour, value, rng, fallBoost) {
    for (let i = 0; i < count; i += 1) {
      const gx = x + randomRange(rng, -24, 24);
      const gy = y + randomRange(rng, -8, 8);
      this.items.push(new FallingGem(gx, gy, colour, value, rng, fallBoost));
    }
  }

  dropShard(x, y, rng, fallBoost) {
    this.items.push(new VoidShard(x, y, rng, fallBoost));
  }

  step(dt) {
    for (const item of this.items) item.step(dt);
  }

  // Items overlapping the tray this step; caught items leave the rain.
  catchAt(tray) {
    const gems = [];
    const shards = [];
    const kept = [];
    for (const item of this.items) {
      const overlaps =
        item.y + item.radius >= tray.y &&
        item.y - item.radius <= tray.y + tray.height &&
        item.x >= tray.x - item.radius * 0.4 &&
        item.x <= tray.x + tray.width + item.radius * 0.4;
      if (overlaps) {
        if (item.kind === 'void') shards.push(item);
        else gems.push(item);
      } else {
        kept.push(item);
      }
    }
    this.items = kept;
    return { gems, shards };
  }

  // Items that hit the floor this step; they leave the rain.
  floorHits(fieldHeight) {
    const hit = [];
    const kept = [];
    for (const item of this.items) {
      if (item.isOffFloor(fieldHeight)) hit.push(item);
      else kept.push(item);
    }
    this.items = kept;
    return hit;
  }

  clear() {
    this.items = [];
  }
}
