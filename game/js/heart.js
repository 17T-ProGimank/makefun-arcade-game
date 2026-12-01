// SPOREBLOOM heart-flower: the thing the player protects. Its petals are the
// lives, counted in the top-right corner of the screen. A spore that reaches
// it eats one petal; when the last petal is gone the game is over. Clearing
// every fourth wave grows one petal back, up to the maximum.

import { HEART, PETAL_REWARD_EVERY_WAVES } from './config.js';

export class HeartFlower {
  constructor() {
    this.petals = HEART.maxPetals;
    this.pulse = 0;
    this.hurtFlash = 0;
  }

  get alive() {
    return this.petals > 0;
  }

  // A spore bit the flower. Returns the reason string the game shows.
  bite(sporeKind) {
    if (this.petals <= 0) return '';
    this.petals--;
    this.hurtFlash = 1;
    const names = {
      ember: 'An ember spore reached the Heartflower!',
      azure: 'An azure spore slipped past your bloom!',
      sunspore: 'A golden sunspore burned a petal!',
      armored: 'An armored spore crushed a petal!',
      splitter: 'A splitter spore burst on the Heartflower!',
      mini: 'A spore mote nibbled a petal!',
    };
    return names[sporeKind] || 'A spore reached the Heartflower!';
  }

  // Called when a wave clears; every fourth wave regrows one petal.
  waveCleared(wave) {
    if (wave > 0 && wave % PETAL_REWARD_EVERY_WAVES === 0 && this.petals < HEART.maxPetals) {
      this.petals++;
      return true;
    }
    return false;
  }

  reset() {
    this.petals = HEART.maxPetals;
    this.pulse = 0;
    this.hurtFlash = 0;
  }

  update(dt) {
    this.pulse += dt;
    if (this.hurtFlash > 0) this.hurtFlash = Math.max(0, this.hurtFlash - dt * 2.2);
  }
}
