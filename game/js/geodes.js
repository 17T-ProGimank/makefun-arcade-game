// The geode wall: the breakable mine face, the wave layouts, and the
// Mother Geode boss. Grid cells are 64x28 px with 6 px gaps, starting at y=96.

export const GEODE_WIDTH = 64;
export const GEODE_HEIGHT = 28;
export const GEODE_GAP = 6;
export const GRID_TOP = 96;
export const GRID_COLS = 10;

export const GEODE_TYPES = {
  quartz: { hits: 1, colour: '#ffb020', gemCount: 3, score: 100 },
  ruby: { hits: 2, colour: '#ff4d6d', gemCount: 4, score: 100 },
  ember: { hits: 1, colour: '#ff2e88', gemCount: 3, score: 100 },
  frost: { hits: 2, colour: '#9be7ff', gemCount: 3, score: 100 },
  obsidian: { hits: Infinity, colour: '#3a3444', gemCount: 0, score: 0 },
  void: { hits: 2, colour: '#0a0a0a', gemCount: 2, score: 100 },
};

const TYPE_FOR_CHAR = {
  Q: 'quartz',
  R: 'ruby',
  E: 'ember',
  F: 'frost',
  O: 'obsidian',
  V: 'void',
};

export const WAVE_LAYOUTS = [
  {
    name: 'FIRST VEIN',
    rows: [
      'QQQQQQQQQQ',
      'QQQQQQQQQQ',
      'QQQQQQQQQQ',
      'QQQQQQQQQQ',
    ],
  },
  {
    name: 'RUBY SEAM',
    rows: [
      'RRRRRRRRRR',
      'QQQQQQQQQQ',
      'QRQRQRQRQR',
      'QQQQQQQQQQ',
      'RRRRRRRRRR',
    ],
  },
  {
    name: 'EMBER POCKET',
    rows: [
      'QQQQQQQQQQ',
      'QQEQQQQEQQ',
      'QEQQEQQEQQ',
      'QQEQQQQEQQ',
      'QQQQQQQQQQ',
    ],
  },
  {
    name: 'FROST LINE',
    rows: [
      'FFFFFFFFFF',
      'QQQQQQQQQQ',
      'FQFQFQFQFQ',
      'QQQQQQQQQQ',
      'FFFFFFFFFF',
      'QQQQQQQQQQ',
    ],
  },
  {
    name: 'MOTHER GEODE',
    rows: [],
  },
  {
    name: 'OBSIDIAN MAZE',
    rows: [
      'OQQQQQQQQO',
      'OQOQQQQOQO',
      'OQQOQQOQQO',
      'OQQQQOQQQO',
      'OQOQQQQOQO',
      'OQQQQQQQQO',
    ],
  },
  {
    name: 'VOID DEPTHS',
    rows: [
      'VVVVVVVVVV',
      'QQQQQQQQQQ',
      'VQVQVQVQVQ',
      'QQQQQQQQQQ',
      'VVVVVVVVVV',
      'QQQQQQQQQQ',
    ],
  },
  {
    name: 'THE HEARTVEIN',
    rows: [
      'QRFEOVFEQR',
      'RQEQVQEQRQ',
      'FEQRORQREF',
      'OVFEQRFEVO',
      'QRFEOVFEQR',
      'RQEQVQEQRQ',
      'FEQRORQREF',
    ],
  },
];

// Layout index for a wave number: waves 1-8 use layouts 0-7, then loop 6-8.
export function layoutIndexForWave(wave) {
  if (wave <= 8) return wave - 1;
  return 5 + ((wave - 6) % 3);
}

export function isBossWave(wave) {
  return wave % 5 === 0;
}

function gridOriginX() {
  const gridWidth = GRID_COLS * (GEODE_WIDTH + GEODE_GAP) - GEODE_GAP;
  return (1280 - gridWidth) / 2;
}

export class Geode {
  constructor(type, col, row) {
    this.type = type;
    this.col = col;
    this.row = row;
    this.width = GEODE_WIDTH;
    this.height = GEODE_HEIGHT;
    this.x = gridOriginX() + col * (GEODE_WIDTH + GEODE_GAP);
    this.y = GRID_TOP + row * (GEODE_HEIGHT + GEODE_GAP);
    this.hitsLeft = GEODE_TYPES[type].hits;
    this.maxHits = GEODE_TYPES[type].hits;
    // 0..1 wobble pulse set on hit, decays in the game loop.
    this.wobble = 0;
  }

  isBreakable() {
    return this.type !== 'obsidian';
  }

  // Returns 'cracked' | 'broken' | 'unbreakable'.
  hit() {
    if (!this.isBreakable()) return 'unbreakable';
    this.hitsLeft -= 1;
    this.wobble = 1;
    return this.hitsLeft <= 0 ? 'broken' : 'cracked';
  }

  // Neighbour cells (up/down/left/right + diagonals) for ember chains.
  neighbours() {
    const out = [];
    for (let dr = -1; dr <= 1; dr += 1) {
      for (let dc = -1; dc <= 1; dc += 1) {
        if (dr === 0 && dc === 0) continue;
        out.push({ col: this.col + dc, row: this.row + dr });
      }
    }
    return out;
  }
}

export class GeodeWall {
  constructor(rng) {
    this.rng = rng;
    this.geodes = [];
  }

  // Build the wall for a wave number (1-based). Boss waves build nothing;
  // the game creates the Mother Geode instead.
  loadWave(wave) {
    this.geodes = [];
    if (isBossWave(wave)) return;
    const layout = WAVE_LAYOUTS[layoutIndexForWave(wave)];
    layout.rows.forEach((rowStr, row) => {
      for (let col = 0; col < rowStr.length && col < GRID_COLS; col += 1) {
        const ch = rowStr[col];
        if (ch === '.') continue;
        const type = TYPE_FOR_CHAR[ch];
        if (!type) continue;
        this.geodes.push(new Geode(type, col, row));
      }
    });
  }

  waveName(wave) {
    return WAVE_LAYOUTS[layoutIndexForWave(wave)].name;
  }

  breakableLeft() {
    let count = 0;
    for (const g of this.geodes) {
      if (g.isBreakable()) count += 1;
    }
    return count;
  }

  geodeAt(col, row) {
    return this.geodes.find((g) => g.col === col && g.row === row) || null;
  }

  remove(geode) {
    const i = this.geodes.indexOf(geode);
    if (i >= 0) this.geodes.splice(i, 1);
  }

  forEach(fn) {
    this.geodes.forEach(fn);
  }

  clear() {
    this.geodes = [];
  }
}

export class MotherGeode {
  constructor(rng) {
    this.rng = rng;
    this.width = 170;
    this.height = 96;
    this.y = 110;
    this.x = (1280 - this.width) / 2;
    this.hp = 14;
    this.maxHp = 14;
    this.direction = 1;
    this.speed = 46;
    this.cracked = false;
  }

  step(dt) {
    this.x += this.direction * this.speed * dt;
    if (this.x <= 60) {
      this.x = 60;
      this.direction = 1;
    } else if (this.x + this.width >= 1280 - 60) {
      this.x = 1280 - 60 - this.width;
      this.direction = -1;
    }
  }

  // Returns hp left after the hit.
  hit() {
    this.hp -= 1;
    if (this.hp === 7) this.cracked = true;
    return this.hp;
  }

  isDead() {
    return this.hp <= 0;
  }

  rect() {
    return { x: this.x, y: this.y, width: this.width, height: this.height };
  }
}
