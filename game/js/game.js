// SPOREBLOOM game: the state machine that ties input, spores, blooms and the
// heart-flower together. Phases: title -> playing -> (paused) -> gameover, with
// a short banner between waves. Scoring pays for risk: chains multiply, and
// popping a spore close to the flower pays the close-call bonus.

import { COLORS, HEART, POINTS, VIEW } from './config.js';
import { BloomField, distanceToHeart } from './bloom.js';
import { HeartFlower } from './heart.js';
import { Renderer } from './render.js';
import { SoundEngine } from './audio.js';
import { Spore, WaveDirector, KINDS } from './spores.js';

const BEST_KEY = 'sporebloom-best-score';

export class Game {
  constructor(canvas, input) {
    this.canvas = canvas;
    this.input = input;
    this.renderer = new Renderer(canvas);
    this.sound = new SoundEngine();
    this.heart = new HeartFlower();
    this.blooms = new BloomField();
    this.director = new WaveDirector();
    this.phase = 'title';
    this.score = 0;
    this.wave = 0;
    this.combo = 1;
    this.bestChain = 0;
    this.poppedCount = 0;
    this.spores = [];
    this.particles = [];
    this.texts = [];
    this.banner = null;
    this.bannerTimer = 0;
    this.deathReason = '';
    this.bestScore = 0;
    this.time = 0;
    try {
      this.bestScore = Number(window.localStorage.getItem(BEST_KEY) || 0) || 0;
    } catch {
      this.bestScore = 0;
    }
  }

  // The screenshot hook reads this to draw the HUD from one object.
  hudState() {
    return {
      score: this.score,
      wave: Math.max(1, this.wave),
      petals: this.heart.petals,
      combo: this.combo,
      phase: this.phase,
      muted: this.sound.muted,
    };
  }

  startGame() {
    this.score = 0;
    this.wave = 0;
    this.combo = 1;
    this.bestChain = 0;
    this.poppedCount = 0;
    this.spores = [];
    this.particles = [];
    this.texts = [];
    this.heart.reset();
    this.blooms.clear();
    this.deathReason = '';
    this.startWave(1);
    this.phase = 'playing';
  }

  startWave(wave) {
    this.wave = wave;
    this.director.startWave(wave);
    this.showBanner(`WAVE ${wave}`, wave === 1 ? 'Protect the Heartflower!' : this.waveHint(wave));
  }

  waveHint(wave) {
    if (wave === 2) return 'Azure spores are faster — bloom early!';
    if (wave === 3) return 'Splitter spores burst into motes when popped!';
    if (wave === 4) return 'Armored spores take TWO blooms to pop!';
    if (wave === 5) return 'Golden sunspores: fast, wobbly, worth 100!';
    return 'The drift grows thicker…';
  }

  showBanner(text, subtext) {
    this.banner = { text, subtext };
    this.bannerTimer = 2.2;
  }

  saveBest() {
    if (this.score > this.bestScore) {
      this.bestScore = this.score;
      try {
        window.localStorage.setItem(BEST_KEY, String(this.score));
      } catch {
        // Best score is a nicety; a blocked store must not break the game.
      }
    }
  }

  burst(x, y, color, count) {
    for (let i = 0; i < count; i++) {
      const angle = Math.random() * Math.PI * 2;
      const speed = 40 + Math.random() * 130;
      this.particles.push({
        x,
        y,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed,
        size: 2 + Math.random() * 3.5,
        color,
        life: 0.5 + Math.random() * 0.3,
        maxLife: 0.8,
      });
    }
  }

  floatText(x, y, text, color, size) {
    this.texts.push({ x, y, text, color, size: size || 16, life: 1.1 });
  }

  // Called by the bloom field for every spore a ring catches. Returns true
  // when the pop should throw a chain ring. Armored spores absorb one hit.
  popSpore(spore, chainDepth) {
    if (spore.popped) return false;
    spore.hitsLeft--;
    if (spore.hitsLeft > 0) {
      this.burst(spore.x, spore.y, '#cfd8dc', 6);
      this.floatText(spore.x, spore.y - 18, 'CRACKED!', '#eceff1', 14);
      this.sound.tone(300, 200, 0.08, 'square', 0.08);
      return false;
    }
    spore.popped = true;
    this.poppedCount++;
    this.combo = Math.max(this.combo, chainDepth);
    this.bestChain = Math.max(this.bestChain, chainDepth);
    const close = distanceToHeart(spore.x, spore.y) <= HEART.closeCallRadius;
    const gained = spore.points * chainDepth + (close ? POINTS.closeCall : 0);
    this.score += gained;
    this.burst(spore.x, spore.y, spore.color, spore.kind === 'sunspore' ? 18 : 10);
    this.floatText(
      spore.x,
      spore.y - 16,
      close ? `+${gained} CLOSE CALL!` : `+${gained}`,
      close ? '#ffd166' : '#eaffea',
      close ? 18 : 15,
    );
    this.sound.pop(chainDepth);
    if (spore.kind === 'splitter') {
      for (let i = 0; i < 3; i++) {
        const angle = (i / 3) * Math.PI * 2 + 0.5;
        const mini = new Spore('mini', spore.x + Math.cos(angle) * 20, spore.y + Math.sin(angle) * 20, 1);
        mini.speed = KINDS.mini.speed * 60;
        this.spores.push(mini);
      }
    }
    return true;
  }

  update(dt) {
    this.time += dt;
    this.heart.update(dt);
    if (this.bannerTimer > 0) {
      this.bannerTimer -= dt;
      if (this.bannerTimer <= 0) this.banner = null;
    }
    for (const p of this.particles) {
      p.life -= dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.vx *= 0.96;
      p.vy *= 0.96;
    }
    this.particles = this.particles.filter((p) => p.life > 0);
    for (const t of this.texts) {
      t.life -= dt;
      t.y -= 26 * dt;
    }
    this.texts = this.texts.filter((t) => t.life > 0);

    if (this.phase === 'title') {
      if (this.input.pressed('enter') || this.input.clicked) {
        this.sound.unlock();
        this.startGame();
      }
      return;
    }
    if (this.phase === 'gameover') {
      if (this.input.pressed('r') || this.input.clicked || this.input.pressed('enter')) {
        this.startGame();
      }
      return;
    }
    if (this.input.pressed('p') || this.input.pressed('escape')) {
      this.phase = this.phase === 'paused' ? 'playing' : 'paused';
    }
    if (this.input.pressed('m')) this.sound.toggleMute();
    if (this.input.pressed('r')) {
      this.startGame();
      return;
    }
    if (this.phase === 'paused') return;

    // Bloom on click or space, at the mouse (or the flower when the mouse
    // never moved, so keyboard-only play still works).
    const wantBloom = this.input.clicked || this.input.pressed(' ');
    if (wantBloom) {
      this.sound.unlock();
      const x = this.input.mouseInside ? this.input.mouseX : HEART.x;
      const y = this.input.mouseInside ? this.input.mouseY : HEART.y - 120;
      if (this.blooms.detonate(x, y)) this.sound.bloom();
    }

    const spawn = this.director.update(dt);
    if (spawn.spore) this.spores.push(spawn.spore);
    this.blooms.update(dt, this.spores, (spore, depth) => this.popSpore(spore, depth));

    for (const spore of this.spores) spore.update(dt);

    // A spore that reached the flower eats a petal; the combo resets.
    for (const spore of this.spores) {
      if (spore.reachedHeart && !spore.popped) {
        spore.popped = true;
        this.deathReason = this.heart.bite(spore.kind);
        this.combo = 1;
        this.sound.hurt();
        this.burst(HEART.x, HEART.y, COLORS.danger, 16);
        this.floatText(HEART.x, HEART.y - 60, 'PETAL LOST!', '#ff8fa3', 20);
        if (!this.heart.alive) {
          this.phase = 'gameover';
          this.saveBest();
          this.sound.gameOver();
        }
      }
    }
    this.spores = this.spores.filter((s) => !s.popped);

    // Wave clears when nothing is left to spawn and the field is empty.
    if (this.phase === 'playing' && spawn.done && this.spores.length === 0) {
      const regrew = this.heart.waveCleared(this.wave);
      this.sound.waveClear();
      this.score += 50 * this.wave;
      this.floatText(VIEW.width / 2, VIEW.height / 2 + 40, `WAVE CLEAR  +${50 * this.wave}`, '#a5f2b6', 20);
      if (regrew) this.floatText(VIEW.width / 2, VIEW.height / 2 + 70, 'A petal grows back!', '#ff8fa3', 18);
      this.startWave(this.wave + 1);
    }
  }

  render() {
    const r = this.renderer;
    r.drawBackground(this.time);
    if (this.phase === 'title') {
      r.drawHeartFlower(this.heart, this.time);
      r.drawTitle(this.bestScore);
      return;
    }
    r.drawHeartFlower(this.heart, this.time);
    for (const spore of this.spores) r.drawSpore(spore, this.time);
    r.drawBloomRings(this.blooms.rings);
    r.drawParticles(this.particles);
    r.drawFloatingTexts(this.texts);
    r.drawHud(this.hudState());
    if (this.banner) r.drawBanner(this.banner.text, this.banner.subtext);
    if (this.phase === 'playing') r.drawCursor(this.input, this.blooms.ready, this.blooms.cooldownFraction);
    if (this.phase === 'gameover') r.drawGameOver({ ...this.hudState(), deathReason: this.deathReason, score: this.score, wave: this.wave, bestChain: this.bestChain, poppedCount: this.poppedCount, bestScore: this.bestScore });
    if (this.phase === 'paused') r.drawPaused();
  }
}
