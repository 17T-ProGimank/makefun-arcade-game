// Shot staging for GEODE RUSH screenshots (kit pattern).
// Each shot plays the real rules forward from a fresh seeded world with an
// autopilot at the fixed STEP, then freezes the frame — so the picture is
// what a short game really looks like, and the same seed always gives the
// same frame. Uses ONLY the game's public methods/state: reset(seed),
// startGame(), step(dt, input), state fields, and the frozen flag.

import { STEP } from './geodeRush.js';

const FIELD_WIDTH = 1280;
const TRAY_Y = 668;
const TRAY_HALF = 75;

// Sim-time caps (seconds). Cover/boss play until their scene is reached;
// 'over' plays until game over, capped at 600 s per the spec. The boss cap
// is generous because wave 4 (FROST LINE) is slow: every frost break slows
// the ball 40% for 4 s, so clearing waves 1-4 takes most of 10 minutes.
const COVER_CAP = 360;
const BOSS_CAP = 1200;
const OVER_CAP = 600;
// Weak autopilot: recomputes its target only every 0.12 s (7 steps).
const WEAK_DELAY_STEPS = 7;

// Mirror an x coordinate through the side walls, like a bouncing ball.
function reflectX(x, min, max) {
  const span = max - min;
  let v = (x - min) % (2 * span);
  if (v < 0) v += 2 * span;
  if (v > span) v = 2 * span - v;
  return min + v;
}

// Where a falling ball will cross the tray line, with wall bounces.
function predictLandingX(ball) {
  if (!ball || ball.served || !ball.alive || ball.vy <= 0) return null;
  const t = (TRAY_Y - ball.y) / ball.vy;
  if (t < 0) return null;
  return reflectX(ball.x + ball.vx * t, ball.radius, FIELD_WIDTH - ball.radius);
}

function liveBalls(game) {
  const out = [];
  for (const b of game.balls) {
    if (b.alive && !b.served) out.push(b);
  }
  return out;
}

// Lowest falling gem (void shards are never chased — dodging them is safe).
function lowestGem(game) {
  let best = null;
  for (const item of game.gemRain.items) {
    if (item.kind !== 'gem') continue;
    if (best === null || item.y > best.y) best = item;
  }
  return best;
}

// Strong autopilot: a ball about to land wins over everything; otherwise
// chase the lowest falling gem; otherwise track the ball. Mouse input snaps
// the tray to the target in the same step.
function strongInput(game) {
  const balls = liveBalls(game);
  let urgent = null;
  let urgentT = Infinity;
  for (const b of balls) {
    if (b.vy > 0) {
      const t = (TRAY_Y - b.y) / b.vy;
      if (t >= 0 && t < urgentT) {
        urgentT = t;
        urgent = b;
      }
    }
  }
  let target = FIELD_WIDTH / 2;
  if (urgent !== null && urgentT < 0.8) {
    const x = predictLandingX(urgent);
    if (x !== null) target = x;
  } else {
    const gem = lowestGem(game);
    if (gem !== null) {
      target = gem.x;
    } else if (urgent !== null) {
      const x = predictLandingX(urgent);
      if (x !== null) target = x;
    } else if (balls.length > 0) {
      target = balls[0].x;
    }
  }
  const served = game.balls.some((b) => b.served);
  return {
    mouseX: target,
    launch: served,
    surge: game.surge >= 100,
  };
}

// Weak autopilot: key movement only (620 px/s, no snap), a stale target
// recomputed every 0.12 s, and a 0.25 s look-ahead. It chases falling gems
// like a distracted player and only notices the ball when it is 0.25 s from
// the tray — then it aims at the ball's CURRENT x, not its landing x, so it
// genuinely loses balls. No SURGE, ever.
function weakInput(game, weak) {
  if (weak.countdown <= 0) {
    weak.countdown = WEAK_DELAY_STEPS;
    let target = FIELD_WIDTH / 2;
    const balls = liveBalls(game);
    let urgent = null;
    let urgentT = Infinity;
    for (const b of balls) {
      if (b.vy > 0) {
        const t = (TRAY_Y - b.y) / b.vy;
        if (t >= 0 && t < urgentT) {
          urgentT = t;
          urgent = b;
        }
      }
    }
    if (urgent !== null && urgentT < 0.25) {
      // Late reaction: where the ball is now, not where it will land.
      target = urgent.x;
    } else {
      const gem = lowestGem(game);
      if (gem !== null) target = gem.x;
      else if (balls.length > 0) target = balls[0].x;
    }
    weak.target = target;
  }
  weak.countdown -= 1;
  const centre = game.tray.centreX();
  let move = 0;
  if (weak.target > centre + 10) move = 1;
  else if (weak.target < centre - 10) move = -1;
  const served = game.balls.some((b) => b.served);
  return { move, launch: served, surge: false };
}

// How busy the frame is right now: falling gems/shards + active balls +
// visible popups, with a bonus while SURGE is live or ready. Moments when
// the rain is spread through the middle of the field score higher than
// moments when everything is still clustered at the wall: +1 per item in
// y 250..650 and +3 per occupied 100 px vertical band. Sparks/rings in
// flight add a little too. For the boss shot, extra weight when the boss is
// near centre-x and when a real rain (>= 6 gems/shards) is falling. For the
// cover, a small term keeps some wall on screen.
function density(game, name) {
  const items = game.gemRain.items;
  let d = items.length;
  d += liveBalls(game).length;
  d += game.scoreTexts.texts.length;
  if (game.surgeActive > 0) d += 6;
  else if (game.surge >= 100) d += 3;
  const bands = new Set();
  for (const it of items) {
    if (it.y >= 250 && it.y <= 650) d += 1;
    bands.add(Math.floor(it.y / 100));
  }
  d += bands.size * 3;
  d += Math.min(game.particles.particles.length, 24) * 0.25;
  if (name === 'cover') {
    d += game.wall.breakableLeft() * 0.15;
  }
  if (name === 'boss' && game.boss) {
    const cx = game.boss.x + game.boss.width / 2;
    d += 4 * (1 - Math.abs(cx - 640) / 640);
    if (items.length >= 6) d += 4;
  }
  return d;
}

// Play forward through the window, remember the step with the highest
// density while eligible(game) holds, then replay from the same seed to
// that exact step and freeze there. Deterministic: same seed, same inputs,
// same frame. If no eligible moment occurs, freeze wherever the scan ends.
function stagePeak(game, name, capSteps, eligible, stopWhen) {
  let bestStep = -1;
  let bestDensity = -1;
  for (let i = 0; i < capSteps; i += 1) {
    game.step(STEP, strongInput(game));
    if (game.screen !== 'playing') break;
    if (eligible(game)) {
      const d = density(game, name);
      if (d > bestDensity) {
        bestDensity = d;
        bestStep = i + 1;
      }
    }
    if (stopWhen(game)) break;
  }
  if (bestStep < 0) return;
  game.reset(game.seed);
  game.startGame();
  for (let i = 0; i < bestStep; i += 1) {
    game.step(STEP, strongInput(game));
  }
}

// Stage the named shot and freeze the game. Returns { screen, best }.
export function stageShot(name, game) {
  game.reset(game.seed);

  if (name === 'title' || !name) {
    game.frozen = true;
    return { screen: 'title', best: 0 };
  }

  game.startGame();

  if (name === 'cover') {
    // Wave 3 (EMBER POCKET): freeze at the densest mid ember-chain moment —
    // gems raining, popups in frame, chain built up — not a fixed time.
    stagePeak(
      game,
      'cover',
      Math.floor(COVER_CAP / STEP),
      (g) => g.wave === 3 && g.embersChained > 0 && g.chain >= 4,
      (g) => g.wave > 3,
    );
  } else if (name === 'boss') {
    // Wave 5 (MOTHER GEODE): freeze at the densest moment with the boss
    // near half HP — busy field, boss near centre, rain falling.
    stagePeak(
      game,
      'boss',
      Math.floor(BOSS_CAP / STEP),
      (g) => g.wave === 5 && g.boss && g.boss.hp <= 10,
      (g) => g.wave > 5 || (g.wave === 5 && !g.boss),
    );
  } else if (name === 'over') {
    // Weak autopilot until game over (cap 600 s of sim time).
    const capSteps = Math.floor(OVER_CAP / STEP);
    const weak = { target: FIELD_WIDTH / 2, countdown: 0 };
    for (let i = 0; i < capSteps; i += 1) {
      game.step(STEP, weakInput(game, weak));
      if (game.screen === 'over') break;
    }
  } else {
    game.frozen = true;
    return { screen: 'title', best: 0 };
  }

  // A staged mid-game shot must never show "HI 0": the run in progress
  // is the session best so far.
  game.hiScore = Math.max(game.hiScore, game.score);
  game.frozen = true;
  return { screen: game.screen, best: game.score };
}
