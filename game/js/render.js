// REEFKEEPER — all canvas drawing. One job: paint the reef, the heart, the drifters,
// the pulses and every screen (title, HUD, pause, game over) so each frame reads at a glance.
import { FIELD, HEART, PALETTE, KINDS, PULSE } from './config.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_OVER = 'over';

const KIND_NAMES = {
  gloom: 'gloomfish', dart: 'dartfish', splitter: 'splitter', mote: 'mote',
  armored: 'shellback', lumenfish: 'lumenfish', pearl: 'pearl',
};

export function kindName(kind) { return KIND_NAMES[kind] || kind; }

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function drawBackground(ctx, t, state) {
  const g = ctx.createLinearGradient(0, 0, 0, FIELD.height);
  g.addColorStop(0, PALETTE.deepTop);
  g.addColorStop(0.55, PALETTE.deepMid);
  g.addColorStop(1, PALETTE.deepBottom);
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, FIELD.width, FIELD.height);
  // God rays from the surface.
  ctx.save();
  ctx.globalAlpha = 0.05;
  ctx.fillStyle = '#bfe9ff';
  for (let i = 0; i < 5; i += 1) {
    const x = 120 + i * 260 + Math.sin(t * 0.2 + i) * 18;
    ctx.beginPath();
    ctx.moveTo(x, 0); ctx.lineTo(x + 90, 0); ctx.lineTo(x + 190, FIELD.height); ctx.lineTo(x + 40, FIELD.height);
    ctx.closePath(); ctx.fill();
  }
  ctx.restore();
  // Reef silhouettes along the floor.
  ctx.fillStyle = PALETTE.sand;
  ctx.beginPath();
  ctx.moveTo(0, FIELD.height);
  for (let x = 0; x <= FIELD.width; x += 40) {
    ctx.lineTo(x, FIELD.height - 26 - Math.sin(x * 0.021 + 1.3) * 16 - Math.sin(x * 0.047) * 8);
  }
  ctx.lineTo(FIELD.width, FIELD.height);
  ctx.closePath(); ctx.fill();
  // Rising bubbles.
  ctx.fillStyle = 'rgba(190,233,255,0.35)';
  for (const b of state.bubbles) {
    ctx.beginPath(); ctx.arc(b.x, b.y, b.r, 0, Math.PI * 2); ctx.fill();
  }
  // Heart glow washing over the reef.
  const glow = ctx.createRadialGradient(HEART.x, HEART.y, 10, HEART.x, HEART.y, 260);
  glow.addColorStop(0, 'rgba(255,93,143,0.20)');
  glow.addColorStop(1, 'rgba(255,93,143,0)');
  ctx.fillStyle = glow;
  ctx.fillRect(HEART.x - 260, HEART.y - 260, 520, 520);
}

function drawHeart(ctx, state, t) {
  const heart = state.heart;
  const pulse = 1 + Math.sin(t * 2.2) * 0.05 + heart.pulseGlow * 0.15;
  const r = HEART.radius * pulse;
  ctx.save();
  ctx.translate(HEART.x, HEART.y);
  if (heart.hitFlash > 0) { ctx.globalAlpha = 0.6 + 0.4 * Math.sin(t * 30); }
  // Outer glow ring.
  const glow = ctx.createRadialGradient(0, 0, r * 0.4, 0, 0, r * 2.1);
  glow.addColorStop(0, 'rgba(255,93,143,0.45)');
  glow.addColorStop(1, 'rgba(255,93,143,0)');
  ctx.fillStyle = glow;
  ctx.beginPath(); ctx.arc(0, 0, r * 2.1, 0, Math.PI * 2); ctx.fill();
  // Coral branches.
  ctx.strokeStyle = '#ff5d8f';
  ctx.lineWidth = 7; ctx.lineCap = 'round';
  for (let i = 0; i < 8; i += 1) {
    const a = (i / 8) * Math.PI * 2 + t * 0.08;
    ctx.beginPath();
    ctx.moveTo(Math.cos(a) * r * 0.4, Math.sin(a) * r * 0.4);
    const tip = r * 1.25;
    ctx.quadraticCurveTo(Math.cos(a + 0.25) * r * 0.9, Math.sin(a + 0.25) * r * 0.9, Math.cos(a) * tip, Math.sin(a) * tip);
    ctx.stroke();
    ctx.fillStyle = '#ff8fb0';
    ctx.beginPath(); ctx.arc(Math.cos(a) * tip, Math.sin(a) * tip, 5, 0, Math.PI * 2); ctx.fill();
  }
  // Glowing core.
  const core = ctx.createRadialGradient(0, 0, 2, 0, 0, r * 0.62);
  core.addColorStop(0, '#fff3d6');
  core.addColorStop(0.5, PALETTE.heartCore);
  core.addColorStop(1, PALETTE.heartGlow);
  ctx.fillStyle = core;
  ctx.beginPath(); ctx.arc(0, 0, r * 0.62, 0, Math.PI * 2); ctx.fill();
  ctx.restore();
}

function drawDrifter(ctx, d, t) {
  const def = KINDS[d.kind];
  ctx.save();
  ctx.translate(d.x, d.y);
  if (d.hitFlash > 0) ctx.globalAlpha = 0.5;
  if (d.kind === 'pearl') {
    const shimmer = 0.75 + Math.sin(t * 5 + d.phase) * 0.25;
    ctx.globalAlpha = shimmer;
    ctx.fillStyle = '#fde68a';
    ctx.beginPath(); ctx.arc(0, 0, d.radius + 3, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.beginPath(); ctx.arc(0, 0, d.radius - 2, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#fbbf24';
    ctx.font = 'bold 13px system-ui, sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText('◉', 0, 1);
    ctx.restore();
    return;
  }
  // Spiky dark body.
  ctx.fillStyle = def.color;
  ctx.beginPath();
  const spikes = d.kind === 'armored' ? 6 : 9;
  for (let i = 0; i < spikes * 2; i += 1) {
    const a = (i / (spikes * 2)) * Math.PI * 2 + d.phase * 0.2;
    const rr = i % 2 === 0 ? d.radius + 5 : d.radius - 2;
    const px = Math.cos(a) * rr, py = Math.sin(a) * rr;
    if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
  }
  ctx.closePath(); ctx.fill();
  // Inner core + eye, always facing the heart.
  ctx.fillStyle = def.core;
  ctx.beginPath(); ctx.arc(0, 0, d.radius * 0.55, 0, Math.PI * 2); ctx.fill();
  const ang = Math.atan2(HEART.y - d.y, HEART.x - d.x);
  ctx.fillStyle = '#0b1526';
  ctx.beginPath(); ctx.arc(Math.cos(ang) * d.radius * 0.3, Math.sin(ang) * d.radius * 0.3, 3.4, 0, Math.PI * 2); ctx.fill();
  if (d.kind === 'armored' && d.hp < d.maxHp) {
    ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(-6, -8); ctx.lineTo(0, 0); ctx.lineTo(6, -6); ctx.stroke();
  }
  if (d.kind === 'lumenfish') {
    ctx.fillStyle = '#fef3c7';
    ctx.beginPath(); ctx.arc(-d.radius * 0.7, 0, 4, 0, Math.PI * 2); ctx.fill();
  }
  ctx.restore();
}

function drawPulses(ctx, state) {
  for (const p of state.pulses) {
    const k = p.radius / p.maxRadius;
    ctx.save();
    ctx.globalAlpha = 0.85 * (1 - k);
    ctx.strokeStyle = PALETTE.ring;
    ctx.lineWidth = 5 - k * 3;
    ctx.beginPath(); ctx.arc(p.x, p.y, p.radius, 0, Math.PI * 2); ctx.stroke();
    ctx.globalAlpha = 0.25 * (1 - k);
    ctx.fillStyle = PALETTE.ring;
    ctx.beginPath(); ctx.arc(p.x, p.y, p.radius, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
  }
}

function drawParticles(ctx, state) {
  for (const pt of state.particles) {
    ctx.save();
    ctx.globalAlpha = Math.max(0, 1 - pt.age / pt.life);
    ctx.fillStyle = pt.color;
    ctx.beginPath(); ctx.arc(pt.x, pt.y, pt.size, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
  }
}

function drawFloaters(ctx, state) {
  ctx.save();
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  for (const f of state.floaters) {
    const k = f.age / f.life;
    ctx.globalAlpha = Math.max(0, 1 - k);
    ctx.font = f.text.startsWith('CLOSE') || f.text.startsWith('+1') ? 'bold 20px system-ui, sans-serif' : 'bold 16px system-ui, sans-serif';
    ctx.fillStyle = f.color;
    ctx.fillText(f.text, f.x, f.y - k * 26);
  }
  ctx.restore();
}

function drawMiniHeart(ctx, x, y, filled, size) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(size / 16, size / 16);
  ctx.beginPath();
  ctx.moveTo(0, 5);
  ctx.bezierCurveTo(-11, -4, -6, -12, 0, -6);
  ctx.bezierCurveTo(6, -12, 11, -4, 0, 5);
  ctx.closePath();
  ctx.fillStyle = filled ? '#ff5d8f' : 'rgba(255,93,143,0.22)';
  ctx.fill();
  ctx.strokeStyle = '#ff8fb0'; ctx.lineWidth = 1.4; ctx.stroke();
  ctx.restore();
}

export function drawHud(ctx, state, input) {
  ctx.save();
  // Score, top centre.
  ctx.textAlign = 'center'; ctx.textBaseline = 'top';
  ctx.fillStyle = PALETTE.dim;
  ctx.font = 'bold 13px system-ui, sans-serif';
  ctx.fillText('S C O R E', FIELD.width / 2, 12);
  ctx.fillStyle = PALETTE.text;
  ctx.font = 'bold 34px system-ui, sans-serif';
  ctx.fillText(String(state.score).padStart(6, '0'), FIELD.width / 2, 28);
  if (state.bestChain >= 3) {
    ctx.fillStyle = PALETTE.gold;
    ctx.font = 'bold 15px system-ui, sans-serif';
    ctx.fillText(`BEST CHAIN ×${state.bestChain}`, FIELD.width / 2, 66);
  }
  // Wave, top left.
  ctx.textAlign = 'left';
  ctx.fillStyle = PALETTE.dim;
  ctx.font = 'bold 13px system-ui, sans-serif';
  ctx.fillText('W A V E', 24, 12);
  ctx.fillStyle = PALETTE.text;
  ctx.font = 'bold 30px system-ui, sans-serif';
  ctx.fillText(String(state.wave), 24, 28);
  ctx.fillStyle = PALETTE.dim;
  ctx.font = '14px system-ui, sans-serif';
  ctx.fillText(state.director.done ? 'reef clear!' : `${state.drifters.length} drifters near`, 24, 64);
  // Lives, top right.
  ctx.textAlign = 'right';
  ctx.fillStyle = PALETTE.dim;
  ctx.font = 'bold 13px system-ui, sans-serif';
  ctx.fillText('H E A R T S', FIELD.width - 24, 12);
  for (let i = 0; i < state.heart.maxLives; i += 1) {
    drawMiniHeart(ctx, FIELD.width - 40 - i * 34, 48, i < state.heart.lives, 26);
  }
  // Cursor cooldown ring.
  if (state.screen === SCREEN_PLAY) {
    const ready = state.pulseCooldown <= 0;
    ctx.strokeStyle = ready ? PALETTE.ring : 'rgba(126,240,212,0.35)';
    ctx.lineWidth = 2.5;
    ctx.beginPath(); ctx.arc(input.mouseX, input.mouseY, 16, 0, Math.PI * 2); ctx.stroke();
    if (!ready) {
      const frac = 1 - state.pulseCooldown / PULSE.cooldown;
      ctx.strokeStyle = PALETTE.ring; ctx.lineWidth = 3.5;
      ctx.beginPath(); ctx.arc(input.mouseX, input.mouseY, 16, -Math.PI / 2, -Math.PI / 2 + frac * Math.PI * 2); ctx.stroke();
    } else {
      ctx.fillStyle = PALETTE.ring;
      ctx.beginPath(); ctx.arc(input.mouseX, input.mouseY, 3, 0, Math.PI * 2); ctx.fill();
    }
  }
  // Footer hints.
  ctx.textAlign = 'left';
  ctx.fillStyle = 'rgba(143,184,204,0.8)';
  ctx.font = '13px system-ui, sans-serif';
  ctx.fillText('CLICK / SPACE — pulse    ·    P pause    ·    M mute    ·    R restart', 24, FIELD.height - 24);
  ctx.restore();
}

function drawTitle(ctx, state, t) {
  ctx.save();
  ctx.fillStyle = 'rgba(1,13,24,0.55)';
  ctx.fillRect(0, 0, FIELD.width, FIELD.height);
  ctx.textAlign = 'center';
  ctx.fillStyle = PALETTE.gold;
  ctx.font = 'bold 15px system-ui, sans-serif';
  ctx.fillText('T H E   R E E F   I S   D Y I N G   —   O N E   H E A R T   K E E P S   I T   L I V I N G', FIELD.width / 2, 86);
  ctx.fillStyle = PALETTE.text;
  ctx.font = 'bold 88px system-ui, sans-serif';
  ctx.fillText('REEFKEEPER', FIELD.width / 2, 192);
  ctx.fillStyle = PALETTE.heartGlow;
  ctx.font = 'bold 26px system-ui, sans-serif';
  ctx.fillText('— Guardian of the Coral Heart —', FIELD.width / 2, 268);
  ctx.fillStyle = PALETTE.text;
  ctx.font = '19px system-ui, sans-serif';
  ctx.fillText('Dark drifters swim in from the deep to eat the Coral Heart.', FIELD.width / 2, 330);
  ctx.fillText('Click anywhere to release a pulse. Popped drifters chain into their neighbours —', FIELD.width / 2, 360);
  ctx.fillText('chains multiply your score, and a pop close to the Heart pays a CLOSE CALL bonus.', FIELD.width / 2, 388);
  ctx.fillStyle = PALETTE.dim;
  ctx.font = '16px system-ui, sans-serif';
  ctx.fillText('Pearls refresh your pulse instantly  ·  Shellbacks take two pulses  ·  Splitters burst into motes', FIELD.width / 2, 428);
  ctx.fillText('Every 4th cleared wave regrows a heart  ·  Lose all 3 hearts and the reef falls silent', FIELD.width / 2, 452);
  const blink = 0.65 + Math.sin(t * 3.2) * 0.35;
  ctx.globalAlpha = blink;
  ctx.fillStyle = PALETTE.ring;
  ctx.font = 'bold 24px system-ui, sans-serif';
  ctx.fillText('CLICK  or  press  ENTER  to dive in', FIELD.width / 2, 530);
  ctx.globalAlpha = 1;
  if (state.best > 0) {
    ctx.fillStyle = PALETTE.gold;
    ctx.font = 'bold 17px system-ui, sans-serif';
    ctx.fillText(`BEST SCORE THIS SESSION  ${state.best}`, FIELD.width / 2, 580);
  }
  ctx.restore();
}

function drawPause(ctx) {
  ctx.save();
  ctx.fillStyle = 'rgba(1,13,24,0.6)';
  ctx.fillRect(0, 0, FIELD.width, FIELD.height);
  ctx.textAlign = 'center';
  ctx.fillStyle = PALETTE.text;
  ctx.font = 'bold 52px system-ui, sans-serif';
  ctx.fillText('PAUSED', FIELD.width / 2, 300);
  ctx.fillStyle = PALETTE.dim;
  ctx.font = '20px system-ui, sans-serif';
  ctx.fillText('Press P to keep guarding the reef', FIELD.width / 2, 356);
  ctx.restore();
}

function drawGameOver(ctx, state) {
  ctx.save();
  ctx.fillStyle = 'rgba(1,10,18,0.72)';
  ctx.fillRect(0, 0, FIELD.width, FIELD.height);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ff8fb0';
  ctx.font = 'bold 15px system-ui, sans-serif';
  ctx.fillText('T H E   R E E F   H A S   F A L L E N   S I L E N T', FIELD.width / 2, 128);
  ctx.fillStyle = PALETTE.text;
  ctx.font = 'bold 72px system-ui, sans-serif';
  ctx.fillText('GAME OVER', FIELD.width / 2, 178);
  ctx.fillStyle = PALETTE.dim;
  ctx.font = '20px system-ui, sans-serif';
  const reason = state.heart.lastHitKind
    ? `A ${kindName(state.heart.lastHitKind)} reached the Coral Heart and ate its last petal.`
    : 'The last heart of the reef went dark.';
  ctx.fillText(reason, FIELD.width / 2, 238);
  ctx.fillStyle = PALETTE.dim;
  ctx.font = 'bold 14px system-ui, sans-serif';
  ctx.fillText('F I N A L   S C O R E', FIELD.width / 2, 300);
  ctx.fillStyle = PALETTE.gold;
  ctx.font = 'bold 64px system-ui, sans-serif';
  ctx.textBaseline = 'top';
  ctx.fillText(String(state.score), FIELD.width / 2, 312);
  ctx.textBaseline = 'alphabetic';
  ctx.fillStyle = PALETTE.text;
  ctx.font = '20px system-ui, sans-serif';
  ctx.fillText(`Wave ${state.wave}   ·   Best chain ×${state.bestChain}   ·   ${state.stats.popped} drifters popped   ·   ${state.stats.pulses} pulses`, FIELD.width / 2, 420);
  if (state.score >= state.best && state.score > 0) {
    ctx.fillStyle = PALETTE.gold;
    ctx.font = 'bold 18px system-ui, sans-serif';
    ctx.fillText('★ NEW BEST SCORE ★', FIELD.width / 2, 458);
  }
  const blink = 0.65 + Math.sin(state.time * 3.2) * 0.35;
  ctx.globalAlpha = blink;
  ctx.fillStyle = PALETTE.ring;
  ctx.font = 'bold 24px system-ui, sans-serif';
  ctx.fillText('Press R to guard the reef again', FIELD.width / 2, 520);
  ctx.restore();
}

export function render(ctx, state, input, t) {
  drawBackground(ctx, t, state);
  drawHeart(ctx, state, t);
  for (const d of state.drifters) drawDrifter(ctx, d, t);
  drawPulses(ctx, state);
  drawParticles(ctx, state);
  drawFloaters(ctx, state);
  if (state.screen !== SCREEN_TITLE) drawHud(ctx, state, input);
  if (state.screen === SCREEN_TITLE) drawTitle(ctx, state, t);
  if (state.paused) drawPause(ctx);
  if (state.screen === SCREEN_OVER) drawGameOver(ctx, state);
}
