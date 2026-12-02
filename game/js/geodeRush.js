// GEODE RUSH — crack the wall, catch the fall.
// Core game: owns the world, the fixed-step simulation and the screens.
// Juice (particles, sound, shot staging) is wired in from particles.js,
// soundSynth.js and shotStaging.js — all cosmetic, never simulation.

import { mulberry32 } from './rng.js';
import { CatchTray } from './paddle.js';
import { StarBall } from './ball.js';
import {
  GeodeWall,
  MotherGeode,
  isBossWave,
  layoutIndexForWave,
  WAVE_LAYOUTS,
} from './geodes.js';
import { GemRain } from './gems.js';
import { GEODE_TYPES } from './geodes.js';
import { Renderer } from './render.js';
import {
  ParticleBurst,
  FloatingScoreText,
  screenShake,
  shakeOffset,
} from './particles.js';
import { SoundSynth } from './soundSynth.js';
import { stageShot } from './shotStaging.js';

export const FIELD_WIDTH = 1280;
export const FIELD_HEIGHT = 720;
export const STEP = 1 / 60;
export const SURGE_SLOW = 0.45;
export const SURGE_DURATION = 3;

// Juice modules (builder B): real particles, score popups and sound.
const FLASH_DURATION = 0.35;

function loadHiScore() {
  try {
    const raw = window.localStorage.getItem('geodeRushHiScore');
    const n = raw === null ? 0 : parseInt(raw, 10);
    return Number.isFinite(n) ? n : 0;
  } catch (e) {
    return 0;
  }
}

function saveHiScore(value) {
  try {
    window.localStorage.setItem('geodeRushHiScore', String(value));
  } catch (e) {
    // file:// or private mode: hi-score simply stays in memory.
  }
}

export class GeodeRushGame {
  constructor(canvas, seed) {
    this.canvas = canvas;
    this.seed = seed === undefined ? 7 : seed;
    this.rng = mulberry32(this.seed);
    this.tray = new CatchTray(FIELD_WIDTH);
    this.balls = [new StarBall()];
    this.wall = new GeodeWall(this.rng);
    this.boss = null;
    this.gemRain = new GemRain();
    // Juice: particles on their own seeded stream, floating score popups,
    // and synthesised sound. All cosmetic — none of it feeds the simulation.
    this.particles = new ParticleBurst(this.seed);
    this.scoreTexts = new FloatingScoreText();
    this.sound = new SoundSynth();
    this.flashTimer = 0;
    this.flashColour = '#ff3355';
    this.renderer = new Renderer(canvas);

    this.screen = 'title';
    this.score = 0;
    this.hiScore = loadHiScore();
    this.chain = 0;
    this.bestChain = 0;
    this.lives = 3;
    this.gemsCaught = 0;
    this.wave = 1;
    this.waveName = WAVE_LAYOUTS[0].name;
    this.surge = 0;
    this.surgeActive = 0;
    this.embersChained = 0;
    this.wavesCleared = 0;
    this.frozen = false;
    this.muted = false;
    this.banner = '';
    this.bannerSubtext = '';
    this.bannerTimer = 0;
    this.time = 0;
    this.frostTimer = 0;
    this.waveClearTimer = 0;
    this.gemsBankedThisWave = 0;
    this._pendingLaunch = false;
    this._pendingSurge = false;

    this.reset(this.seed);
  }

  // ---- state helpers -------------------------------------------------

  chainMultiplier() {
    return Math.min(1 + Math.floor(this.chain / 5), 6);
  }

  hudState() {
    return {
      score: this.score,
      hiScore: this.hiScore,
      chain: this.chain,
      lives: this.lives,
      gemsCaught: this.gemsCaught,
      wave: this.wave,
      waveName: this.waveName,
      geodesLeft: this.boss ? 0 : this.wall.breakableLeft(),
      boss: this.boss ? { hp: this.boss.hp, maxHp: this.boss.maxHp } : null,
      surge: this.surge,
      surgeReady: this.surge >= 100,
      muted: this.muted,
    };
  }

  gameOverState() {
    return {
      finalScore: this.score,
      hiScore: this.hiScore,
      gemsCaught: this.gemsCaught,
      bestChain: this.bestChain,
      wavesCleared: this.wavesCleared,
      embersChained: this.embersChained,
    };
  }

  showBanner(text, subtext, seconds) {
    this.banner = text;
    this.bannerSubtext = subtext || '';
    this.bannerTimer = seconds === undefined ? 1.2 : seconds;
  }

  addPopup(x, y, text, colour, size) {
    if (this.scoreTexts) {
      this.scoreTexts.add(x, y, text, colour, size || 18);
    }
  }

  addScore(points) {
    this.score += points;
  }

  // ---- lifecycle ------------------------------------------------------

  reset(seed) {
    if (seed !== undefined) {
      this.seed = seed;
      this.rng = mulberry32(seed);
    }
    this.tray.reset();
    this.balls = [new StarBall()];
    this.wall = new GeodeWall(this.rng);
    this.wall.loadWave(1);
    this.boss = null;
    this.gemRain.clear();
    this.particles.reseed(this.seed);
    this.scoreTexts.clear();
    this.flashTimer = 0;
    this.screen = 'title';
    this.score = 0;
    this.chain = 0;
    this.bestChain = 0;
    this.lives = 3;
    this.gemsCaught = 0;
    this.wave = 1;
    this.waveName = WAVE_LAYOUTS[layoutIndexForWave(1)].name;
    this.surge = 0;
    this.surgeActive = 0;
    this.embersChained = 0;
    this.wavesCleared = 0;
    this.frozen = false;
    this.banner = '';
    this.bannerSubtext = '';
    this.bannerTimer = 0;
    this.time = 0;
    this.frostTimer = 0;
    this.waveClearTimer = 0;
    this.gemsBankedThisWave = 0;
    this._pendingLaunch = false;
    this._pendingSurge = false;
    this.balls[0].serve(this.tray);
    this.balls[0].setWave(1);
  }

  startGame() {
    this.screen = 'playing';
    this.showBanner(`WAVE ${this.wave} — ${this.waveName}`, '', 1.2);
  }

  restart() {
    this.reset(this.seed);
    this.startGame();
  }

  togglePause() {
    if (this.screen === 'playing') this.screen = 'paused';
    else if (this.screen === 'paused') this.screen = 'playing';
  }

  gameOver() {
    this.screen = 'over';
    if (this.score > this.hiScore) {
      this.hiScore = this.score;
      saveHiScore(this.hiScore);
    }
    this.sound.gameOver();
  }

  // ---- simulation (the ONLY simulation entry) -------------------------

  step(dt, input) {
    if (this.frozen) return;
    this.time += dt;
    if (this.bannerTimer > 0) this.bannerTimer -= dt;
    // Juice runs on every step, on every screen, so popups and sparks
    // animate through wave-clear pauses too.
    this.particles.step(dt);
    this.scoreTexts.step(dt);
    if (this.flashTimer > 0) this.flashTimer -= dt;

    if (this.screen === 'title') {
      // The wave-1 wall idles behind the title; the tray sits centred.
      this.tray.reset();
      for (const ball of this.balls) {
        if (ball.served) ball.serve(this.tray);
      }
      return;
    }
    if (this.screen !== 'playing') return;

    const inp = input || {};
    const launch = Boolean(inp.launch) || this._pendingLaunch;
    const surge = Boolean(inp.surge) || this._pendingSurge;
    this._pendingLaunch = false;
    this._pendingSurge = false;

    // Wave-clear pause: hold the world for 1.2 s, then the next wave.
    if (this.waveClearTimer > 0) {
      this.waveClearTimer -= dt;
      if (this.waveClearTimer <= 0) this.nextWave();
      return;
    }

    // SURGE slow-mo: the whole world runs at 45% speed for 3 s.
    let simDt = dt;
    if (this.surgeActive > 0) {
      this.surgeActive -= dt;
      simDt = dt * SURGE_SLOW;
    }
    if (this.frostTimer > 0) this.frostTimer -= dt;

    // Tray movement: mouse takes priority, keys otherwise.
    if (inp.mouseX !== undefined && inp.mouseX !== null) {
      this.tray.moveToward(inp.mouseX, simDt);
    } else if (inp.move) {
      this.tray.moveBy(inp.move, simDt);
    }

    if (launch) this.launchBall();
    if (surge) this.fireSurge();

    // Balls.
    const frostFactor = this.frostTimer > 0 ? 0.6 : 1;
    const lost = [];
    for (const ball of this.balls) {
      if (ball.served) {
        ball.x = this.tray.centreX();
        ball.y = this.tray.y - ball.radius - 2;
        continue;
      }
      if (frostFactor !== 1) ball.matchSpeed(ball.speed * frostFactor);
      const result = ball.step(simDt, FIELD_WIDTH, FIELD_HEIGHT);
      if (result === 'lost') {
        lost.push(ball);
        continue;
      }
      this.applyGraze(ball);
      this.collideBallWithTray(ball);
      this.collideBallWithWall(ball);
      if (this.boss) this.collideBallWithBoss(ball);
    }
    for (const ball of lost) this.onBallLost(ball);
    if (this.screen !== 'playing') return;

    // Boss drift.
    if (this.boss) this.boss.step(simDt);

    // Geode wobble decay.
    this.wall.forEach((g) => {
      if (g.wobble > 0) g.wobble = Math.max(0, g.wobble - simDt * 3);
    });

    // Gems and shards.
    this.gemRain.step(simDt);
    const caught = this.gemRain.catchAt(this.tray);
    for (const gem of caught.gems) this.onGemCaught(gem);
    for (const shard of caught.shards) this.onShardCaught(shard);
    const floored = this.gemRain.floorHits(FIELD_HEIGHT);
    for (const item of floored) {
      if (item.kind === 'gem' && this.chain > 0) {
        this.chain = 0;
        this.addPopup(item.x, 700, 'CHAIN LOST', '#b8a88f', 14);
      }
    }

    // Wave clear: every breakable geode gone (or the boss dead).
    if (!this.boss && this.wall.breakableLeft() === 0) {
      this.onWaveClear();
    }
  }

  // ---- actions ---------------------------------------------------------

  launchBall() {
    if (this.screen !== 'playing') return;
    for (const ball of this.balls) {
      if (ball.served) {
        ball.launch(0);
        this.sound.blip();
        return;
      }
    }
  }

  fireSurge() {
    if (this.screen !== 'playing') return;
    if (this.surge < 100 || this.surgeActive > 0) return;
    // A served ball must launch, not surge, so a click never wastes SURGE.
    for (const ball of this.balls) {
      if (ball.served) return;
    }
    this.surge = 0;
    this.surgeActive = SURGE_DURATION;
    this.showBanner('SURGE BURST!', '', 1.2);
    this.sound.surgeFire();
    // Split the ball into three: the live one plus two angled extras.
    const live = this.balls.find((b) => b.alive && !b.served);
    if (live && this.balls.length < 3) {
      const baseAngle = Math.atan2(live.vx, -live.vy);
      for (const offset of [-0.45, 0.45]) {
        const extra = new StarBall();
        extra.speed = live.speed;
        extra.served = false;
        extra.alive = true;
        extra.x = live.x;
        extra.y = live.y;
        const a = baseAngle + offset;
        extra.vx = Math.sin(a) * extra.speed;
        extra.vy = -Math.cos(a) * extra.speed;
        this.balls.push(extra);
      }
    }
  }

  applyGraze(ball) {
    if (ball.vy <= 0) return;
    if (ball.y < this.tray.y - 80) {
      ball.grazedSide = null;
      return;
    }
    const nearTray =
      ball.y + ball.radius >= this.tray.y - 14 &&
      ball.y - ball.radius <= this.tray.y + this.tray.height;
    if (!nearTray) return;
    let side = null;
    if (ball.x + ball.radius > this.tray.x - 14 && ball.x + ball.radius <= this.tray.x) {
      side = 'left';
    } else if (
      ball.x - ball.radius < this.tray.x + this.tray.width + 14 &&
      ball.x - ball.radius >= this.tray.x + this.tray.width
    ) {
      side = 'right';
    }
    if (side && ball.grazedSide !== side) {
      ball.grazedSide = side;
      this.surge = Math.min(100, this.surge + 12);
      this.addPopup(ball.x, this.tray.y - 16, 'GRAZE +SURGE', '#2de1c2', 14);
      this.sound.blip();
    }
  }

  collideBallWithTray(ball) {
    if (ball.vy <= 0) return;
    const overlaps =
      ball.y + ball.radius >= this.tray.y &&
      ball.y - ball.radius <= this.tray.y + this.tray.height &&
      ball.x + ball.radius >= this.tray.x &&
      ball.x - ball.radius <= this.tray.x + this.tray.width;
    if (overlaps) {
      ball.bounceOffTray(this.tray);
      this.particles.spawn(ball.x, this.tray.y, '#2de1c2', 4, 140);
      this.sound.blip();
    }
  }

  collideBallWithWall(ball) {
    for (const geode of this.wall.geodes) {
      const rect = { x: geode.x, y: geode.y, width: geode.width, height: geode.height };
      const side = ball.bounceOffRect(rect);
      if (!side) continue;
      const result = geode.hit();
      if (result === 'unbreakable') {
        this.sound.geodeCrack();
        return;
      }
      this.addScore(25 * this.chainMultiplier());
      if (result === 'cracked') {
        this.sound.geodeCrack();
      } else {
        this.onGeodeBroken(geode, false, 0);
      }
      return; // one geode per ball per step
    }
  }

  collideBallWithBoss(ball) {
    const side = ball.bounceOffRect(this.boss.rect());
    if (!side) return;
    const hpLeft = this.boss.hit();
    this.addScore(150);
    this.addPopup(ball.x, ball.y - 20, '+150', '#ffd166', 16);
    this.particles.spawn(ball.x, ball.y, '#ff2e88', 8, 220);
    screenShake(3);
    this.sound.geodeCrack();
    const cx = this.boss.x + this.boss.width / 2;
    const cy = this.boss.y + this.boss.height / 2;
    const hits = this.boss.maxHp - hpLeft;
    this.gemRain.burst(cx, cy, 2, '#ff2e88', 100, this.rng, this.fallBoost());
    if (hits % 3 === 0) {
      this.gemRain.dropShard(cx, cy, this.rng, this.fallBoost());
    }
    if (hpLeft === 7) {
      this.gemRain.burst(cx, cy, 5, '#ffb020', 100, this.rng, this.fallBoost());
    }
    if (this.boss.isDead()) {
      this.onBossKilled();
    }
  }

  fallBoost() {
    return (this.wave - 1) * 8;
  }

  onGeodeBroken(geode, chained, depth) {
    const type = GEODE_TYPES[geode.type];
    const mult = this.chainMultiplier();
    this.addScore(100 * mult);
    const cx = geode.x + geode.width / 2;
    const cy = geode.y + geode.height / 2;
    // Chained geodes pay +50% per chain depth on their gems.
    const gemValue = Math.round(100 * (1 + 0.5 * depth));
    this.gemRain.burst(cx, cy, type.gemCount, type.colour, gemValue, this.rng, this.fallBoost());
    this.particles.spawn(cx, cy, type.colour, 12, 260);
    if (geode.type === 'void') {
      this.gemRain.dropShard(cx, cy, this.rng, this.fallBoost());
    }
    if (geode.type === 'frost') {
      this.frostTimer = 4;
    }
    if (geode.type === 'ember') {
      this.sound.emberBoom();
      this.particles.spawnRing(cx, cy, '#ff2e88');
      screenShake(3);
      this.addPopup(cx, cy - 20, 'EMBER CHAIN!', '#ff2e88', 20);
      this.chainEmberNeighbours(geode, depth + 1);
    } else {
      this.sound.geodeCrack();
    }
    this.wall.remove(geode);
  }

  chainEmberNeighbours(geode, depth) {
    for (const n of geode.neighbours()) {
      const neighbour = this.wall.geodeAt(n.col, n.row);
      if (!neighbour || !neighbour.isBreakable()) continue;
      this.embersChained += 1;
      // The chained geode bursts as normal, at the deeper chain value.
      const type = GEODE_TYPES[neighbour.type];
      const cx = neighbour.x + neighbour.width / 2;
      const cy = neighbour.y + neighbour.height / 2;
      const gemValue = Math.round(100 * (1 + 0.5 * depth));
      this.addScore(100 * this.chainMultiplier());
      this.gemRain.burst(cx, cy, type.gemCount, type.colour, gemValue, this.rng, this.fallBoost());
      this.particles.spawn(cx, cy, type.colour, 10, 240);
      if (neighbour.type === 'void') {
        this.gemRain.dropShard(cx, cy, this.rng, this.fallBoost());
      }
      if (neighbour.type === 'frost') {
        this.frostTimer = 4;
      }
      this.wall.remove(neighbour);
      if (neighbour.type === 'ember') {
        this.sound.emberBoom();
        this.chainEmberNeighbours(neighbour, depth + 1);
      }
    }
  }

  onBossKilled() {
    const cx = this.boss.x + this.boss.width / 2;
    const cy = this.boss.y + this.boss.height / 2;
    this.gemRain.burst(cx, cy, 12, '#ffd166', 100, this.rng, this.fallBoost());
    this.particles.spawn(cx, cy, '#ffd166', 24, 320);
    this.particles.spawnRing(cx, cy, '#ffd166');
    screenShake(5);
    this.addScore(5000);
    this.boss = null;
    this.showBanner('MOTHER GEODE SHATTERED!', '+5000', 1.2);
    this.sound.waveClear();
    this.onWaveClear();
  }

  onGemCaught(gem) {
    this.chain += 1;
    if (this.chain > this.bestChain) this.bestChain = this.chain;
    const mult = this.chainMultiplier();
    const surgeMult = this.surgeActive > 0 ? 2 : 1;
    const points = gem.value * mult * surgeMult;
    this.addScore(points);
    this.gemsCaught += 1;
    this.gemsBankedThisWave += 1;
    this.particles.spawn(gem.x, gem.y, gem.colour, 6, 160);
    this.addPopup(gem.x, gem.y - 14, `+${points}`, '#ffd166', 16);
    this.sound.gemCatch(this.chain);
  }

  onShardCaught(shard) {
    this.chain = 0;
    this.surge = Math.floor(this.surge / 2);
    this.flashTimer = FLASH_DURATION;
    this.flashColour = '#ff3355';
    this.particles.spawn(shard.x, shard.y, '#ff3355', 10, 200);
    this.addPopup(shard.x, shard.y - 14, 'VOID! CHAIN BROKEN', '#ff3355', 16);
    this.sound.voidCatch();
  }

  onBallLost(ball) {
    const i = this.balls.indexOf(ball);
    if (i >= 0) this.balls.splice(i, 1);
    if (this.balls.length > 0) return; // multiball extras just go away
    this.lives -= 1;
    this.chain = 0;
    if (this.lives <= 0) {
      this.gameOver();
      return;
    }
    const fresh = new StarBall();
    fresh.setWave(this.wave);
    fresh.serve(this.tray);
    this.balls = [fresh];
  }

  onWaveClear() {
    const bonus = this.lives * 500 + this.gemsBankedThisWave * 10;
    this.addScore(bonus);
    this.wavesCleared += 1;
    this.showBanner('WAVE CLEAR', `BONUS +${bonus}`, 1.2);
    this.sound.waveClear();
    this.waveClearTimer = 1.2;
  }

  nextWave() {
    this.wave += 1;
    this.waveName = WAVE_LAYOUTS[layoutIndexForWave(this.wave)].name;
    this.gemsBankedThisWave = 0;
    this.gemRain.clear();
    this.balls = [new StarBall()];
    this.balls[0].setWave(this.wave);
    this.balls[0].serve(this.tray);
    if (isBossWave(this.wave)) {
      this.wall.clear();
      this.boss = new MotherGeode(this.rng);
    } else {
      this.boss = null;
      this.wall.loadWave(this.wave);
    }
    this.showBanner(`WAVE ${this.wave} — ${this.waveName}`, '', 1.2);
  }

  // ---- drawing ---------------------------------------------------------

  draw() {
    const r = this.renderer;
    const c = r.ctx;
    r.drawBackground(r.ctx, this.time);
    // Screen shake moves the world, not the background or the HUD.
    const shake = shakeOffset();
    c.save();
    c.translate(shake.x, shake.y);
    r.drawWall(this.wall, this.boss);
    r.drawGems(this.gemRain);
    r.drawTray(this.tray);
    r.drawBalls(this.balls);
    r.drawParticles(this.particles, this.scoreTexts);
    c.restore();
    if (this.screen === 'playing' || this.screen === 'paused') {
      r.drawHud(this.hudState());
    }
    if (this.surgeActive > 0) {
      r.drawSurgeGlow();
    }
    if (this.flashTimer > 0) {
      // Red flash on a void-shard catch; fades with the timer.
      c.fillStyle = this.flashColour;
      c.globalAlpha = 0.22 * (this.flashTimer / FLASH_DURATION);
      c.fillRect(0, 0, 1280, 720);
      c.globalAlpha = 1;
    }
    if (this.bannerTimer > 0 && this.banner) {
      r.drawBanner(this.banner, this.bannerSubtext);
    }
    if (this.screen === 'title') r.drawTitle(this.hiScore);
    else if (this.screen === 'paused') r.drawPaused();
    else if (this.screen === 'over') r.drawGameOver(this.gameOverState());
  }
}

window.__geodeRush = { game: null };

// ---- boot ---------------------------------------------------------------

function boot() {
  const canvas = document.getElementById('geode-rush-canvas');
  const params = new URLSearchParams(window.location.search);
  const seedParam = parseInt(params.get('seed') || '7', 10);
  const seed = Number.isFinite(seedParam) ? seedParam : 7;
  const game = new GeodeRushGame(canvas, seed);
  window.__geodeRush.game = game;

  // Staged screenshots (?shot=...): play the real rules forward from a
  // fresh seeded world with the autopilot in shotStaging.js, freeze the
  // frame, and draw it once — no animation loop. The document title carries
  // a compact state summary so a headless capture can report the shot.
  if (params.has('shot')) {
    const shotName = params.get('shot') || 'title';
    const result = stageShot(shotName, game);
    game.draw();
    document.title =
      `GEODE RUSH shot=${shotName} screen=${result.screen} ` +
      `score=${result.best} wave=${game.wave} chain=${game.chain} ` +
      `lives=${game.lives} gems=${game.gemsCaught} ` +
      `embers=${game.embersChained} surge=${game.surge} ` +
      `bossHp=${game.boss ? game.boss.hp : -1}`;
    return;
  }

  const keys = new Set();
  let mouseX = null;

  function canvasX(clientX) {
    const rect = canvas.getBoundingClientRect();
    return ((clientX - rect.left) / rect.width) * FIELD_WIDTH;
  }

  function pressAction() {
    game.sound.unlock();
    if (game.screen === 'title') {
      game.startGame();
      return;
    }
    if (game.screen === 'over') return; // R restarts from game over
    if (game.screen !== 'playing') return;
    const served = game.balls.some((b) => b.served);
    if (served) game._pendingLaunch = true;
    else if (game.surge >= 100) game._pendingSurge = true;
    else game._pendingLaunch = true;
  }

  window.addEventListener('keydown', (e) => {
    game.sound.unlock();
    if (e.code === 'Space') {
      e.preventDefault();
      if (!e.repeat) pressAction();
      return;
    }
    if (e.repeat) return;
    keys.add(e.code);
    if (e.code === 'KeyP') game.togglePause();
    else if (e.code === 'KeyR') game.restart();
    else if (e.code === 'KeyM') {
      game.muted = !game.muted;
      game.sound.setMuted(game.muted);
    }
  });
  window.addEventListener('keyup', (e) => keys.delete(e.code));

  canvas.addEventListener('mousemove', (e) => {
    mouseX = canvasX(e.clientX);
  });
  canvas.addEventListener('click', (e) => {
    mouseX = canvasX(e.clientX);
    pressAction();
  });
  window.addEventListener('blur', () => {
    if (game.screen === 'playing') game.togglePause();
  });

  let last = performance.now();
  let acc = 0;
  function frame(now) {
    const dt = Math.min((now - last) / 1000, 0.05);
    last = now;
    acc += dt;
    const move =
      (keys.has('ArrowRight') || keys.has('KeyD') ? 1 : 0) -
      (keys.has('ArrowLeft') || keys.has('KeyA') ? 1 : 0);
    while (acc >= STEP) {
      game.step(STEP, { move, mouseX });
      acc -= STEP;
    }
    game.draw();
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
}

boot();
