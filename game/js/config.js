// SPOREBLOOM tuning: every number that shapes how the game feels lives here,
// so the wave director and the spore factory read one shared table.

export const VIEW = {
  width: 960,
  height: 640,
  hudHeight: 54,
};

export const HEART = {
  x: VIEW.width / 2,
  y: VIEW.height / 2 + 24,
  radius: 34,
  // A spore that drifts inside this ring is close enough to hurt the flower.
  biteRadius: 46,
  // Popping a spore inside this ring of the flower pays the close-call bonus.
  closeCallRadius: 130,
  maxPetals: 3,
};

export const BLOOM = {
  // How far a detonation ring grows before it fades.
  maxRadius: 96,
  // Seconds the ring takes to reach full size.
  growSeconds: 0.28,
  // Seconds before the player may bloom again.
  cooldownSeconds: 0.85,
  // A popped spore throws a smaller ring this far.
  chainRadius: 64,
  // Chain rings may jump this many times from the first bloom.
  chainDepth: 4,
};

// Points per spore kind. Golden sunspores are the risk: fast, wobbly, worth 5x.
export const POINTS = {
  ember: 10,
  azure: 25,
  sunspore: 100,
  armored: 50,
  splitter: 30,
  mini: 5,
  closeCall: 50,
};

export const COLORS = {
  backgroundTop: '#0d1b2e',
  backgroundBottom: '#071018',
  ember: '#ffb347',
  emberCore: '#ffe08a',
  azure: '#4fc3f7',
  azureCore: '#b3e5fc',
  sunspore: '#ffd700',
  sunsporeCore: '#fff9c4',
  armored: '#b0bec5',
  armoredCore: '#eceff1',
  splitter: '#ce93d8',
  splitterCore: '#f3e5f5',
  mini: '#e1bee7',
  heartPetal: '#ff5d8f',
  heartCore: '#ffd166',
  ring: '#a5f2b6',
  danger: '#ff5252',
};

// Wave director: wave n spawns this many spores, this fast, with these kinds
// unlocked. Speeds are pixels per second toward the heart-flower.
export function wavePlan(wave) {
  const count = 6 + wave * 3;
  const interval = Math.max(0.45, 1.15 - wave * 0.07);
  const speedBase = 42 + wave * 7;
  const kinds = ['ember'];
  if (wave >= 2) kinds.push('azure');
  if (wave >= 3) kinds.push('splitter');
  if (wave >= 4) kinds.push('armored');
  if (wave >= 5) kinds.push('sunspore');
  return { count, interval, speedBase, kinds };
}

// A petal grows back after every fourth cleared wave, never above the maximum.
export const PETAL_REWARD_EVERY_WAVES = 4;
