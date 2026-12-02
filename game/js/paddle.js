// The catch-tray: the player's paddle at the bottom of the mine.
// It catches falling gems and void shards, and the star-ball bounces off it.

export class CatchTray {
  constructor(fieldWidth) {
    this.fieldWidth = fieldWidth;
    this.width = 150;
    this.height = 18;
    this.y = 668;
    this.speed = 620;
    this.x = (fieldWidth - this.width) / 2;
  }

  clampX(x) {
    const min = 8;
    const max = this.fieldWidth - 8 - this.width;
    if (x < min) return min;
    if (x > max) return max;
    return x;
  }

  // Mouse control: snap the tray so its centre follows the cursor x, same frame.
  moveToward(targetX, dt) {
    void dt;
    this.x = this.clampX(targetX - this.width / 2);
  }

  // Keyboard control: direction is -1, 0 or 1.
  moveBy(direction, dt) {
    this.x = this.clampX(this.x + direction * this.speed * dt);
  }

  centreX() {
    return this.x + this.width / 2;
  }

  // True when the point (px, py) lies inside the tray's catch area.
  containsPoint(px, py) {
    return (
      px >= this.x &&
      px <= this.x + this.width &&
      py >= this.y &&
      py <= this.y + this.height
    );
  }

  reset() {
    this.x = (this.fieldWidth - this.width) / 2;
  }
}
