// The star-ball: a teal orb that cracks geodes and bounces off the tray.
// Speed grows with the wave; the ball is lost when it falls past y = 720.

export const BASE_SPEED = 520;
export const MAX_SPEED = 860;
export const SPEED_PER_WAVE = 12;

export class StarBall {
  constructor() {
    this.radius = 9;
    this.x = 0;
    this.y = 0;
    this.vx = 0;
    this.vy = 0;
    this.speed = BASE_SPEED;
    this.served = true;
    this.alive = true;
    // Graze bookkeeping: which tray edge ('left' | 'right') this ball
    // already grazed on the current pass, so each pass pays out once.
    this.grazedSide = null;
    // Anti-stall: a dead-centre tray hit would send the ball nearly
    // vertical forever in a cleared pocket, so near-centre hits get a
    // small nudge that grows with each consecutive centre hit (capped
    // near 20 degrees) and pushes the ball along its sweep direction.
    // The sweep flips only at the side walls, so the ball steadily
    // sweeps the whole wall instead of oscillating inside one pocket.
    this.sweep = 1;
    this.centreStreak = 0;
  }

  setWave(wave) {
    this.speed = Math.min(BASE_SPEED + SPEED_PER_WAVE * (wave - 1), MAX_SPEED);
  }

  addSpeed(delta) {
    this.speed = Math.min(this.speed + delta, MAX_SPEED);
  }

  // Park the ball on the tray, ready to launch.
  serve(tray) {
    this.served = true;
    this.alive = true;
    this.vx = 0;
    this.vy = 0;
    this.x = tray.centreX();
    this.y = tray.y - this.radius - 2;
    this.grazedSide = null;
  }

  // Launch upward. angleUp is the deviation from straight up, in radians.
  launch(angleUp) {
    if (!this.served) return;
    this.served = false;
    const a = angleUp || 0;
    this.vx = Math.sin(a) * this.speed;
    this.vy = -Math.cos(a) * this.speed;
  }

  // Move and bounce off the left, right and top walls.
  // Returns 'lost' when the ball falls past the bottom of the field.
  step(dt, fieldWidth, fieldHeight) {
    if (this.served || !this.alive) return null;
    this.x += this.vx * dt;
    this.y += this.vy * dt;
    if (this.x - this.radius < 0) {
      this.x = this.radius;
      this.vx = Math.abs(this.vx);
      this.sweep = 1;
    } else if (this.x + this.radius > fieldWidth) {
      this.x = fieldWidth - this.radius;
      this.vx = -Math.abs(this.vx);
      this.sweep = -1;
    }
    if (this.y - this.radius < 0) {
      this.y = this.radius;
      this.vy = Math.abs(this.vy);
    }
    if (this.y > fieldHeight) {
      this.alive = false;
      return 'lost';
    }
    return null;
  }

  // Bounce off the tray. The rebound angle depends on where the ball hits:
  // centre = straight up, edge = up to 60 degrees off vertical. A
  // dead-centre hit gets a small nudge that grows with each consecutive
  // centre hit (capped near 20 degrees) and pushes along the ball's
  // sweep direction, so the ball can never lock into a loop inside a
  // pocket whose geodes are already gone.
  bounceOffTray(tray) {
    const offset = (this.x - tray.centreX()) / (tray.width / 2);
    const clamped = Math.max(-1, Math.min(1, offset));
    let angle = clamped * (Math.PI / 3);
    if (Math.abs(clamped) < 0.05) {
      this.centreStreak += 1;
      angle = 0.09 * Math.min(this.centreStreak, 4) * this.sweep;
    } else {
      this.centreStreak = 0;
    }
    this.vx = Math.sin(angle) * this.speed;
    this.vy = -Math.cos(angle) * this.speed;
    this.y = tray.y - this.radius - 1;
    this.grazedSide = null;
  }

  // Resolve a circle-vs-AABB collision against a geode or the boss.
  // Returns the side hit: 'top' | 'bottom' | 'left' | 'right', or null.
  bounceOffRect(rect) {
    const cx = Math.max(rect.x, Math.min(this.x, rect.x + rect.width));
    const cy = Math.max(rect.y, Math.min(this.y, rect.y + rect.height));
    const dx = this.x - cx;
    const dy = this.y - cy;
    const distSq = dx * dx + dy * dy;
    if (distSq > this.radius * this.radius) return null;
    // Pick the shallowest penetration axis to decide the bounce side.
    const overlapLeft = this.x + this.radius - rect.x;
    const overlapRight = rect.x + rect.width - (this.x - this.radius);
    const overlapTop = this.y + this.radius - rect.y;
    const overlapBottom = rect.y + rect.height - (this.y - this.radius);
    const minOverlap = Math.min(overlapLeft, overlapRight, overlapTop, overlapBottom);
    if (minOverlap === overlapTop) {
      this.vy = -Math.abs(this.vy);
      this.y = rect.y - this.radius - 0.5;
      return 'top';
    }
    if (minOverlap === overlapBottom) {
      this.vy = Math.abs(this.vy);
      this.y = rect.y + rect.height + this.radius + 0.5;
      return 'bottom';
    }
    if (minOverlap === overlapLeft) {
      this.vx = -Math.abs(this.vx);
      this.x = rect.x - this.radius - 0.5;
      return 'left';
    }
    this.vx = Math.abs(this.vx);
    this.x = rect.x + rect.width + this.radius + 0.5;
    return 'right';
  }

  // Rescale the velocity to a new speed, keeping its direction.
  // Used for the frost slow effect.
  matchSpeed(targetSpeed) {
    const mag = Math.hypot(this.vx, this.vy);
    if (mag < 0.0001) return;
    const scale = targetSpeed / mag;
    this.vx *= scale;
    this.vy *= scale;
  }

  reset() {
    this.x = 0;
    this.y = 0;
    this.vx = 0;
    this.vy = 0;
    this.speed = BASE_SPEED;
    this.served = true;
    this.alive = true;
    this.grazedSide = null;
    this.sweep = 1;
    this.centreStreak = 0;
  }
}
