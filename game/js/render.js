// Renderer: draws everything on the 1280x720 canvas. It holds no game
// logic — it only draws what the game hands it.

import { GEODE_TYPES } from './geodes.js';
import { mulberry32 } from './rng.js';

const TEXT = '#fff6e5';
const MUTED = '#b8a88f';
const GOLD = '#ffd166';
const TEAL = '#2de1c2';

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

export class Renderer {
  constructor(canvas) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.time = 0;
    // Ambient ember motes: a fixed, deterministic field of golden specks
    // across the whole playfield (y 70..690), on their own seeded stream so
    // they never touch gameplay RNG. Cosmetic only.
    const moteRng = mulberry32(0x6d6f7465);
    this.motes = [];
    for (let i = 0; i < 70; i += 1) {
      this.motes.push({
        x: moteRng() * 1280,
        y: 70 + moteRng() * 620,
        r: 1 + moteRng() * 2.2,
        dx: (moteRng() - 0.5) * 14,
        dy: 3 + moteRng() * 9,
        a: 0.12 + moteRng() * 0.28,
      });
    }
  }

  drawBackground(ctx, time) {
    this.time = time;
    const c = ctx || this.ctx;
    c.fillStyle = '#171019';
    c.fillRect(0, 0, 1280, 720);
    // Ember glow at the top of the mine.
    const glow = c.createRadialGradient(640, 40, 20, 640, 40, 620);
    glow.addColorStop(0, 'rgba(255, 120, 40, 0.28)');
    glow.addColorStop(0.5, 'rgba(255, 80, 60, 0.10)');
    glow.addColorStop(1, 'rgba(255, 80, 60, 0)');
    c.fillStyle = glow;
    c.fillRect(0, 0, 1280, 720);
    // Ambient ember motes drifting slowly across the whole playfield,
    // purely decorative — they fill the empty middle with warm atmosphere.
    for (const m of this.motes) {
      const mx = (((m.x + this.time * m.dx) % 1280) + 1280) % 1280;
      const my = 70 + ((m.y - 70 + this.time * m.dy) % 620);
      c.globalAlpha = m.a;
      c.fillStyle = '#ffb020';
      c.beginPath();
      c.arc(mx, my, m.r, 0, Math.PI * 2);
      c.fill();
    }
    c.globalAlpha = 1;
  }

  drawWall(wall, boss) {
    const c = this.ctx;
    wall.forEach((g) => {
      const type = GEODE_TYPES[g.type];
      const pulse = g.type === 'ember' ? 1 + 0.06 * Math.sin(this.time * 5 + g.col) : 1;
      const w = g.width * pulse;
      const h = g.height * pulse;
      const x = g.x + (g.width - w) / 2;
      const y = g.y + (g.height - h) / 2;
      const wob = g.wobble > 0 ? Math.sin(g.wobble * Math.PI) * 2 : 0;
      c.save();
      c.translate(x + w / 2 + wob, y + h / 2);
      c.translate(-w / 2, -h / 2);
      roundRect(c, 0, 0, w, h, 6);
      c.fillStyle = type.colour;
      c.fill();
      // Facet shine.
      c.fillStyle = 'rgba(255, 255, 255, 0.28)';
      c.beginPath();
      c.moveTo(6, 3);
      c.lineTo(w * 0.45, 3);
      c.lineTo(w * 0.3, h * 0.45);
      c.lineTo(6, h * 0.45);
      c.closePath();
      c.fill();
      if (g.type === 'obsidian') {
        c.strokeStyle = '#8b7bff';
        c.lineWidth = 2;
        roundRect(c, 1, 1, w - 2, h - 2, 6);
        c.stroke();
      }
      if (g.type === 'void') {
        // Red spikes around the black core.
        c.strokeStyle = '#ff3355';
        c.lineWidth = 2;
        c.beginPath();
        for (let s = 0; s < 5; s += 1) {
          const sx = 6 + s * ((w - 12) / 4);
          c.moveTo(sx, 0);
          c.lineTo(sx + 4, -6);
          c.moveTo(sx, h);
          c.lineTo(sx + 4, h + 6);
        }
        c.stroke();
      }
      if (g.isBreakable() && g.hitsLeft < g.maxHits) {
        // Visible crack after the first hit.
        c.strokeStyle = 'rgba(0, 0, 0, 0.55)';
        c.lineWidth = 2;
        c.beginPath();
        c.moveTo(w * 0.2, 2);
        c.lineTo(w * 0.45, h * 0.5);
        c.lineTo(w * 0.35, h - 2);
        c.moveTo(w * 0.7, 2);
        c.lineTo(w * 0.55, h * 0.55);
        c.lineTo(w * 0.8, h - 2);
        c.stroke();
      }
      c.restore();
    });
    if (boss) this.drawBoss(boss);
  }

  drawBoss(boss) {
    const c = this.ctx;
    const pulse = 1 + 0.03 * Math.sin(this.time * 3);
    const w = boss.width * pulse;
    const h = boss.height * pulse;
    const x = boss.x + (boss.width - w) / 2;
    const y = boss.y + (boss.height - h) / 2;
    c.save();
    roundRect(c, x, y, w, h, 18);
    const grad = c.createLinearGradient(x, y, x, y + h);
    grad.addColorStop(0, '#ff2e88');
    grad.addColorStop(1, '#7a1038');
    c.fillStyle = grad;
    c.fill();
    c.strokeStyle = '#ffd166';
    c.lineWidth = 3;
    roundRect(c, x + 2, y + 2, w - 4, h - 4, 16);
    c.stroke();
    // Facet lines radiating from the centre.
    c.strokeStyle = 'rgba(255, 255, 255, 0.35)';
    c.lineWidth = 2;
    c.beginPath();
    c.moveTo(x + w / 2, y + h / 2);
    c.lineTo(x + 14, y + 14);
    c.moveTo(x + w / 2, y + h / 2);
    c.lineTo(x + w - 14, y + 14);
    c.moveTo(x + w / 2, y + h / 2);
    c.lineTo(x + 14, y + h - 14);
    c.moveTo(x + w / 2, y + h / 2);
    c.lineTo(x + w - 14, y + h - 14);
    c.stroke();
    if (boss.cracked) {
      c.strokeStyle = 'rgba(0, 0, 0, 0.6)';
      c.lineWidth = 3;
      c.beginPath();
      c.moveTo(x + w * 0.3, y + 4);
      c.lineTo(x + w * 0.5, y + h * 0.5);
      c.lineTo(x + w * 0.35, y + h - 4);
      c.moveTo(x + w * 0.7, y + 4);
      c.lineTo(x + w * 0.55, y + h * 0.55);
      c.lineTo(x + w * 0.75, y + h - 4);
      c.stroke();
    }
    c.restore();
  }

  drawTray(tray) {
    const c = this.ctx;
    roundRect(c, tray.x, tray.y, tray.width, tray.height, 9);
    const grad = c.createLinearGradient(tray.x, tray.y, tray.x, tray.y + tray.height);
    grad.addColorStop(0, '#ffe08a');
    grad.addColorStop(1, '#e8a91c');
    c.fillStyle = grad;
    c.fill();
    c.strokeStyle = 'rgba(255, 246, 229, 0.7)';
    c.lineWidth = 1.5;
    roundRect(c, tray.x + 0.75, tray.y + 0.75, tray.width - 1.5, tray.height - 1.5, 8);
    c.stroke();
    // Sweet-centre glow.
    const cx = tray.centreX();
    const glow = c.createRadialGradient(cx, tray.y + 4, 2, cx, tray.y + 4, 46);
    glow.addColorStop(0, 'rgba(255, 209, 102, 0.55)');
    glow.addColorStop(1, 'rgba(255, 209, 102, 0)');
    c.fillStyle = glow;
    c.fillRect(cx - 46, tray.y - 30, 92, 60);
    c.fillStyle = '#fff6e5';
    c.beginPath();
    c.arc(cx, tray.y + 9, 3, 0, Math.PI * 2);
    c.fill();
  }

  drawBalls(balls) {
    const c = this.ctx;
    for (const b of balls) {
      if (!b.alive) continue;
      // Soft glow plus a short fading trail along the velocity, so the ball
      // reads at thumbnail size. Gameplay radius is unchanged.
      const speed = Math.hypot(b.vx, b.vy);
      if (speed > 1) {
        const nx = b.vx / speed;
        const ny = b.vy / speed;
        const glow = c.createRadialGradient(b.x, b.y, 2, b.x, b.y, 30);
        glow.addColorStop(0, 'rgba(45, 225, 194, 0.35)');
        glow.addColorStop(1, 'rgba(45, 225, 194, 0)');
        c.fillStyle = glow;
        c.beginPath();
        c.arc(b.x, b.y, 30, 0, Math.PI * 2);
        c.fill();
        for (let k = 6; k >= 1; k -= 1) {
          c.globalAlpha = 0.45 * (1 - k / 7);
          c.fillStyle = TEAL;
          c.beginPath();
          c.arc(
            b.x - nx * k * 9,
            b.y - ny * k * 9,
            Math.max(2, b.radius * (1 - k / 8)),
            0,
            Math.PI * 2,
          );
          c.fill();
        }
        c.globalAlpha = 1;
      }
      c.beginPath();
      c.arc(b.x, b.y, b.radius + 3, 0, Math.PI * 2);
      c.fillStyle = 'rgba(45, 225, 194, 0.25)';
      c.fill();
      c.beginPath();
      c.arc(b.x, b.y, b.radius, 0, Math.PI * 2);
      c.fillStyle = TEAL;
      c.fill();
      c.beginPath();
      c.arc(b.x, b.y, 4, 0, Math.PI * 2);
      c.fillStyle = '#ffffff';
      c.fill();
    }
  }

  drawGems(gemRain) {
    const c = this.ctx;
    for (const item of gemRain.items) {
      if (item.kind === 'void') {
        // Black spiked shard with a red rim.
        c.save();
        c.translate(item.x, item.y);
        c.rotate(Math.sin(this.time * 2 + item.x) * 0.2);
        c.beginPath();
        const r = item.radius;
        for (let s = 0; s < 8; s += 1) {
          const a = (s / 8) * Math.PI * 2;
          const rr = s % 2 === 0 ? r : r * 0.55;
          const px = Math.cos(a) * rr;
          const py = Math.sin(a) * rr;
          if (s === 0) c.moveTo(px, py);
          else c.lineTo(px, py);
        }
        c.closePath();
        c.fillStyle = '#0a0a0a';
        c.fill();
        c.strokeStyle = '#ff3355';
        c.lineWidth = 2;
        c.stroke();
        c.restore();
      } else {
        // Diamond gem.
        c.save();
        c.translate(item.x, item.y);
        c.rotate(Math.PI / 4);
        const r = item.radius * 0.8;
        c.fillStyle = item.colour;
        c.fillRect(-r / 1.4, -r / 1.4, r * 1.43, r * 1.43);
        c.fillStyle = 'rgba(255, 255, 255, 0.45)';
        c.fillRect(-r / 1.4, -r / 1.4, r * 0.7, r * 0.7);
        c.restore();
      }
    }
  }

  // Particles and floating texts are optional (builder B wires them in);
  // draw whatever plain objects are handed over, or nothing at all.
  drawParticles(particles, scoreTexts) {
    const c = this.ctx;
    if (particles && Array.isArray(particles.particles)) {
      for (const p of particles.particles) {
        const alpha = Math.max(0, p.life / p.maxLife);
        c.globalAlpha = alpha;
        if (p.kind === 'ring') {
          // Expanding ember ring: a stroked circle, not a square.
          c.strokeStyle = p.colour;
          c.lineWidth = 4;
          c.beginPath();
          c.arc(p.x, p.y, p.size, 0, Math.PI * 2);
          c.stroke();
        } else {
          c.fillStyle = p.colour;
          c.fillRect(p.x - p.size / 2, p.y - p.size / 2, p.size, p.size);
        }
      }
      c.globalAlpha = 1;
    }
    if (scoreTexts && Array.isArray(scoreTexts.texts)) {
      for (const t of scoreTexts.texts) {
        const alpha = Math.max(0, t.life / t.maxLife);
        c.globalAlpha = alpha;
        c.font = `bold ${t.size || 18}px system-ui, sans-serif`;
        c.textAlign = 'center';
        c.fillStyle = t.colour || TEXT;
        c.fillText(t.text, t.x, t.y);
      }
      c.globalAlpha = 1;
    }
  }

  // Gold edge glow while a SURGE burst is active.
  drawSurgeGlow() {
    const c = this.ctx;
    c.strokeStyle = 'rgba(255, 209, 102, 0.8)';
    c.lineWidth = 6;
    c.strokeRect(3, 3, 1274, 714);
  }

  drawHud(state) {
    const c = this.ctx;
    // Top bar.
    c.fillStyle = 'rgba(10, 6, 12, 0.72)';
    c.fillRect(0, 0, 1280, 64);
    c.fillStyle = 'rgba(255, 209, 102, 0.25)';
    c.fillRect(0, 64, 1280, 1);

    // Left: lives + gems.
    c.textAlign = 'left';
    c.fillStyle = MUTED;
    c.font = 'bold 11px system-ui, sans-serif';
    c.fillText('L I V E S', 16, 20);
    for (let i = 0; i < 3; i += 1) {
      const lx = 16 + i * 30;
      roundRect(c, lx, 28, 22, 7, 3);
      c.fillStyle = i < state.lives ? GOLD : 'rgba(184, 168, 143, 0.3)';
      c.fill();
    }
    c.fillStyle = TEXT;
    c.font = 'bold 15px system-ui, sans-serif';
    c.fillText(`GEMS ${state.gemsCaught}`, 16, 56);

    // Centre: score, hi-score, chain.
    c.textAlign = 'center';
    c.fillStyle = MUTED;
    c.font = 'bold 11px system-ui, sans-serif';
    c.fillText('S C O R E', 640, 18);
    c.fillStyle = TEXT;
    c.font = 'bold 34px system-ui, sans-serif';
    c.fillText(String(state.score).replace(/\B(?=(\d{3})+(?!\d))/g, ','), 640, 50);
    c.fillStyle = MUTED;
    c.font = 'bold 11px system-ui, sans-serif';
    c.fillText(`HI ${String(state.hiScore).replace(/\B(?=(\d{3})+(?!\d))/g, ',')}`, 640, 62);
    // Chain sits just under the top bar so it never collides with the score.
    c.font = 'bold 15px system-ui, sans-serif';
    c.fillStyle = state.chain >= 2 ? GOLD : MUTED;
    c.fillText(`CHAIN x${state.chain}`, 640, 84);

    // Right: wave + geodes left / boss HP.
    c.textAlign = 'right';
    c.fillStyle = TEXT;
    c.font = 'bold 16px system-ui, sans-serif';
    c.fillText(`WAVE ${state.wave} — ${state.waveName}`, 1264, 22);
    if (state.boss) {
      const bw = 180;
      const bx = 1264 - bw;
      c.fillStyle = 'rgba(255, 255, 255, 0.15)';
      c.fillRect(bx, 32, bw, 10);
      c.fillStyle = '#ff2e88';
      c.fillRect(bx, 32, bw * (state.boss.hp / state.boss.maxHp), 10);
      c.fillStyle = MUTED;
      c.font = 'bold 11px system-ui, sans-serif';
      c.fillText(`MOTHER GEODE ${state.boss.hp}/${state.boss.maxHp}`, 1264, 56);
    } else {
      c.fillStyle = MUTED;
      c.font = 'bold 13px system-ui, sans-serif';
      c.fillText(`GEODES LEFT ${state.geodesLeft}`, 1264, 44);
    }

    // Bottom centre: SURGE bar.
    const barW = 240;
    const barX = 640 - barW / 2;
    const barY = 668;
    c.textAlign = 'center';
    c.fillStyle = state.surgeReady ? GOLD : MUTED;
    c.font = 'bold 11px system-ui, sans-serif';
    c.fillText(
      state.surgeReady ? 'SURGE READY — SPACE!' : 'SURGE — SPACE WHEN FULL',
      640,
      barY - 6,
    );
    c.fillStyle = 'rgba(255, 255, 255, 0.15)';
    c.fillRect(barX, barY, barW, 12);
    if (state.surge > 0) {
      const grad = c.createLinearGradient(barX, 0, barX + barW, 0);
      grad.addColorStop(0, '#ffb020');
      grad.addColorStop(1, '#ffd166');
      c.fillStyle = grad;
      c.fillRect(barX, barY, barW * (state.surge / 100), 12);
    }
    c.strokeStyle = state.surgeReady ? GOLD : 'rgba(255, 255, 255, 0.3)';
    c.lineWidth = 1.5;
    c.strokeRect(barX, barY, barW, 12);

    // Bottom control strip.
    c.fillStyle = MUTED;
    c.font = '11px system-ui, sans-serif';
    c.fillText(
      'MOVE: MOUSE / ARROWS  ·  LAUNCH: CLICK / SPACE  ·  SURGE: SPACE  ·  PAUSE: P  ·  RESTART: R  ·  MUTE: M',
      640,
      712,
    );
    if (state.muted) {
      c.textAlign = 'left';
      c.fillStyle = MUTED;
      c.font = 'bold 11px system-ui, sans-serif';
      c.fillText('MUTED', 16, 712);
    }
  }

  drawBanner(text, subtext) {
    const c = this.ctx;
    c.save();
    c.textAlign = 'center';
    c.fillStyle = 'rgba(10, 6, 12, 0.45)';
    c.fillRect(0, 300, 1280, 110);
    c.fillStyle = GOLD;
    c.font = 'bold 52px system-ui, sans-serif';
    c.fillText(text, 640, 352);
    if (subtext) {
      c.fillStyle = TEXT;
      c.font = 'bold 20px system-ui, sans-serif';
      c.fillText(subtext, 640, 388);
    }
    c.restore();
  }

  drawTitle(best) {
    const c = this.ctx;
    c.fillStyle = 'rgba(10, 6, 12, 0.55)';
    c.fillRect(0, 0, 1280, 720);
    c.textAlign = 'center';
    c.fillStyle = GOLD;
    c.font = 'bold 84px system-ui, sans-serif';
    c.fillText('GEODE RUSH', 640, 250);
    c.fillStyle = TEXT;
    c.font = 'bold 22px system-ui, sans-serif';
    c.fillText('CRACK THE WALL · CATCH THE FALL', 640, 292);
    c.fillStyle = MUTED;
    c.font = '18px system-ui, sans-serif';
    c.fillText('Move the tray · Catch gems to chain · Don\'t let the star-ball fall', 640, 350);
    c.fillText('Graze the tray edge to charge SURGE · Ember geodes explode · Dodge void shards', 640, 380);
    if (best > 0) {
      c.fillStyle = GOLD;
      c.font = 'bold 18px system-ui, sans-serif';
      c.fillText(`BEST ${String(best).replace(/\B(?=(\d{3})+(?!\d))/g, ',')}`, 640, 430);
    }
    c.fillStyle = TEXT;
    c.font = 'bold 22px system-ui, sans-serif';
    const blink = 0.65 + 0.35 * Math.sin(this.time * 4);
    c.globalAlpha = blink;
    c.fillText('CLICK OR PRESS SPACE TO START', 640, 500);
    c.globalAlpha = 1;
  }

  drawPaused() {
    const c = this.ctx;
    c.fillStyle = 'rgba(10, 6, 12, 0.6)';
    c.fillRect(0, 0, 1280, 720);
    c.textAlign = 'center';
    c.fillStyle = TEXT;
    c.font = 'bold 48px system-ui, sans-serif';
    c.fillText('PAUSED', 640, 350);
    c.fillStyle = MUTED;
    c.font = 'bold 20px system-ui, sans-serif';
    c.fillText('P TO RESUME', 640, 392);
  }

  drawGameOver(state) {
    const c = this.ctx;
    c.fillStyle = 'rgba(10, 6, 12, 0.72)';
    c.fillRect(0, 0, 1280, 720);
    c.textAlign = 'center';
    c.fillStyle = '#ff4d6d';
    c.font = 'bold 72px system-ui, sans-serif';
    c.fillText('GAME OVER', 640, 240);
    c.fillStyle = MUTED;
    c.font = 'bold 16px system-ui, sans-serif';
    c.fillText('FINAL SCORE', 640, 300);
    c.fillStyle = TEXT;
    c.font = 'bold 64px system-ui, sans-serif';
    c.fillText(String(state.finalScore).replace(/\B(?=(\d{3})+(?!\d))/g, ','), 640, 372);
    c.fillStyle = GOLD;
    c.font = 'bold 18px system-ui, sans-serif';
    c.fillText(`BEST ${String(state.hiScore).replace(/\B(?=(\d{3})+(?!\d))/g, ',')}`, 640, 412);
    c.fillStyle = MUTED;
    c.font = '17px system-ui, sans-serif';
    c.fillText(
      `Gems caught ${state.gemsCaught}  ·  Best chain x${state.bestChain}  ·  Waves cleared ${state.wavesCleared}  ·  Embers chained ${state.embersChained}`,
      640,
      462,
    );
    c.fillStyle = TEXT;
    c.font = 'bold 22px system-ui, sans-serif';
    const blink = 0.65 + 0.35 * Math.sin(this.time * 4);
    c.globalAlpha = blink;
    c.fillText('PRESS R — INSTANT RESTART', 640, 530);
    c.globalAlpha = 1;
  }
}
