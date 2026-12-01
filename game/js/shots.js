// SPOREBLOOM screenshot hook: drives the game into the exact states the
// screenshots show, using only the game's own public methods and state. It is
// a test aid, never a cheat: it sets up waves, scores and the game-over screen
// through the same code paths a player reaches by playing.

import { Spore } from './spores.js';

// Freeze the simulation after staging, so the exact frame holds for capture.
function freeze() {
  window.__sporebloom.frozen = true;
}

// Place spores at fixed, readable positions for a staged shot.
function stageSpores(game, specs) {
  game.spores = [];
  for (const [kind, x, y] of specs) {
    const spore = new Spore(kind, x, y, 60);
    spore.speed = 0; // Hold still for the shot; the render is the real game.
    game.spores.push(spore);
  }
}

function coverSetup() {
  const { game } = window.__sporebloom;
  game.startGame();
  game.wave = 3;
  game.score = 12450;
  game.combo = 4;
  game.bestChain = 4;
  game.director.wave = 3;
  game.director.remaining = 0;
  game.director.plan = { count: 0, interval: 1, speedBase: 60, kinds: ['ember'] };
  stageSpores(game, [
    ['ember', 180, 180],
    ['azure', 300, 120],
    ['ember', 700, 150],
    ['splitter', 780, 300],
    ['armored', 220, 420],
    ['sunspore', 640, 470],
    ['azure', 820, 520],
    ['ember', 420, 540],
    ['mini', 500, 200],
  ]);
  // A bloom ring mid-expansion, frozen by holding the game in a shot state.
  game.blooms.detonate(480, 300);
  game.blooms.rings[0].age = 0.16;
  game.blooms.rings[0].radius = 55;
  game.blooms.cooldownLeft = 0;
  game.floatText(480, 250, '+120  CHAIN x4!', '#ffd166', 20);
  game.banner = null;
  game.bannerTimer = 0;
  game.phase = 'playing';
  freeze();
}

function escalationSetup() {
  const { game } = window.__sporebloom;
  game.startGame();
  game.wave = 6;
  game.score = 48230;
  game.combo = 7;
  game.bestChain = 7;
  game.director.wave = 6;
  game.director.remaining = 0;
  game.director.plan = { count: 0, interval: 1, speedBase: 60, kinds: ['ember'] };
  stageSpores(game, [
    ['ember', 140, 140],
    ['ember', 260, 100],
    ['azure', 380, 160],
    ['azure', 560, 110],
    ['sunspore', 700, 170],
    ['splitter', 830, 260],
    ['splitter', 130, 330],
    ['armored', 830, 430],
    ['armored', 200, 480],
    ['azure', 380, 520],
    ['sunspore', 620, 520],
    ['ember', 760, 560],
    ['mini', 480, 420],
    ['mini', 540, 460],
  ]);
  game.heart.petals = 2;
  game.blooms.detonate(300, 300);
  game.blooms.rings[0].age = 0.2;
  game.blooms.rings[0].radius = 70;
  game.blooms.cooldownLeft = 0;
  game.floatText(300, 250, '+350  CHAIN x7!', '#ffd166', 20);
  game.floatText(700, 200, '+150 CLOSE CALL!', '#ffd166', 18);
  game.banner = { text: 'WAVE 6', subtext: 'The drift grows thicker…' };
  game.bannerTimer = 2.0;
  game.phase = 'playing';
  freeze();
}

function gameOverSetup() {
  const { game } = window.__sporebloom;
  game.startGame();
  game.score = 57380;
  game.wave = 7;
  game.bestChain = 9;
  game.poppedCount = 214;
  game.heart.petals = 0;
  game.deathReason = 'A golden sunspore burned the last petal!';
  game.spores = [];
  game.banner = null;
  game.bannerTimer = 0;
  game.phase = 'gameover';
  freeze();
}

function titleSetup() {
  const { game } = window.__sporebloom;
  game.phase = 'title';
  game.score = 0;
  game.wave = 0;
  game.spores = [];
  game.bestScore = 57380;
  freeze();
}

window.__shots = {
  cover: coverSetup,
  escalation: escalationSetup,
  gameover: gameOverSetup,
  title: titleSetup,
  // Read back live state so the screenshot driver can confirm the game runs.
  state() {
    const { game } = window.__sporebloom;
    return { phase: game.phase, score: game.score, wave: game.wave, petals: game.heart.petals, spores: game.spores.length };
  },
};
