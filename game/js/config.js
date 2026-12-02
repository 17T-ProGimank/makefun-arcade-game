// REEFKEEPER — tuning, wave plans and palette. One job: the numbers every other
// module reads, so balancing the game means editing this file alone.
export const FIELD = { width: 1280, height: 720 };
export const HEART = { x: 640, y: 360, radius: 46, touchRadius: 58 };
export const PULSE = { cooldown: 0.85, maxRadius: 140, speed: 460, chainRadius: 96 };
export const CLOSE_CALL_RADIUS = 170;
export const CLOSE_CALL_BONUS = 25;
export const START_LIVES = 3;

// Seeded random for the screenshot scenes; live play passes Math.random.
export function createRng(seed) {
  let a = seed >>> 0;
  return function rng() {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export const KINDS = {
  gloom:     { radius: 16, speed: 34, hp: 1, score: 10,  color: '#8b5cf6', core: '#c4b5fd', unlock: 1 },
  dart:      { radius: 12, speed: 64, hp: 1, score: 20,  color: '#38bdf8', core: '#bae6fd', unlock: 2 },
  splitter:  { radius: 21, speed: 26, hp: 1, score: 30,  color: '#f472b6', core: '#fbcfe8', unlock: 3 },
  mote:      { radius: 8,  speed: 58, hp: 1, score: 5,   color: '#f472b6', core: '#fbcfe8', unlock: 3 },
  armored:   { radius: 23, speed: 22, hp: 2, score: 40,  color: '#94a3b8', core: '#e2e8f0', unlock: 4 },
  lumenfish: { radius: 13, speed: 82, hp: 1, score: 100, color: '#fbbf24', core: '#fef3c7', unlock: 5 },
  pearl:     { radius: 11, speed: 18, hp: 1, score: 50,  color: '#fde68a', core: '#ffffff', unlock: 1 },
};

// Wave N: how many drifters, how fast they arrive, which kinds may appear.
export function wavePlan(wave) {
  const count = 6 + wave * 3;
  const interval = Math.max(0.55, 1.5 - wave * 0.09);
  const kinds = Object.keys(KINDS).filter((k) => k !== 'pearl' && k !== 'mote' && KINDS[k].unlock <= wave);
  return { count, interval, kinds, current: Math.min(26, 6 + wave * 2.2) };
}

export const PALETTE = {
  deepTop: '#04182e',
  deepMid: '#062a44',
  deepBottom: '#010d18',
  sand: '#0b3b4a',
  heartGlow: '#ff5d8f',
  heartCore: '#ffd166',
  ring: '#7ef0d4',
  text: '#eaf6ff',
  dim: '#8fb8cc',
  gold: '#ffd166',
};
