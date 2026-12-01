// SPOREBLOOM render: everything the player sees, drawn on one canvas. The
// HUD lives on the canvas itself so it reads in screenshots at any size:
// score at the top, wave number beside it, petals (lives) in the top-right
// corner, and the bloom cooldown as a ring around the cursor.

import { COLORS, HEART, VIEW } from './config.js';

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
    this.ctx = canvas.getContext('2d');
    this.stars = [];
    for (let i = 0; i < 90; i++) {
      this.stars.push({
        x: Math.random() * VIEW.width,
        y: Math.random() * VIEW.height,
        r: 0.6 + Math.random() * 1.6,
        twinkle: Math.random() * Math.PI * 2,
      });
    }
  }

  drawBackground(time) {
    const { ctx } = this;
    const grad = ctx.createLinearGradient(0, 0, 0, VIEW.height);
    grad.addColorStop(0, COLORS.backgroundTop);
    grad.addColorStop(1, COLORS.backgroundBottom);
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, VIEW.width, VIEW.height);
    for (const star of this.stars) {
      const alpha = 0.25 + 0.35 * Math.abs(Math.sin(time * 0.7 + star.twinkle));
      ctx.globalAlpha = alpha;
      ctx.fillStyle = '#cfe8ff';
      ctx.beginPath();
      ctx.arc(star.x, star.y, star.r, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
    // A soft glow ring marks the garden the flower guards.
    const garden = ctx.createRadialGradient(HEART.x, HEART.y, 40, HEART.x, HEART.y, 300);
    garden.addColorStop(0, 'rgba(120, 220, 150, 0.10)');
    garden.addColorStop(1, 'rgba(120, 220, 150, 0)');
    ctx.fillStyle = garden;
    ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  }

  drawHeartFlower(heart, time) {
    const { ctx } = this;
    const breathe = 1 + 0.05 * Math.sin(time * 2.2);
    const hurtGlow = heart.hurtFlash;
    if (hurtGlow > 0) {
      ctx.globalAlpha = hurtGlow * 0.55;
      ctx.fillStyle = COLORS.danger;
      ctx.beginPath();
      ctx.arc(HEART.x, HEART.y, HEART.radius + 26, 0, Math.PI * 2);
      ctx.fill();
      ctx.globalAlpha = 1;
    }
    // Petals: one per remaining life, glowing pink.
    for (let i = 0; i < heart.petals; i++) {
      const angle = (i / Math.max(1, heart.petals)) * Math.PI * 2 - Math.PI / 2 + time * 0.25;
      const px = HEART.x + Math.cos(angle) * 26;
      const py = HEART.y + Math.sin(angle) * 26;
      ctx.fillStyle = COLORS.heartPetal;
      ctx.beginPath();
      ctx.ellipse(px, py, 15 * breathe, 10 * breathe, angle, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.fillStyle = COLORS.heartCore;
    ctx.beginPath();
    ctx.arc(HEART.x, HEART.y, 13 * breathe, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#7a4a00';
    ctx.beginPath();
    ctx.arc(HEART.x - 4, HEART.y - 2, 2.2, 0, Math.PI * 2);
    ctx.arc(HEART.x + 4, HEART.y - 2, 2.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#7a4a00';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.arc(HEART.x, HEART.y + 3, 5, 0.15 * Math.PI, 0.85 * Math.PI);
    ctx.stroke();
  }

  drawSpore(spore, time) {
    const { ctx } = this;
    const pulse = 1 + 0.12 * Math.sin(time * 5 + spore.phase);
    const r = spore.radius * pulse;
    // Outer glow.
    ctx.globalAlpha = 0.3;
    ctx.fillStyle = spore.color;
    ctx.beginPath();
    ctx.arc(spore.x, spore.y, r * 1.7, 0, Math.PI * 2);
    ctx.fill();
    ctx.globalAlpha = 1;
    // Body.
    ctx.fillStyle = spore.color;
    ctx.beginPath();
    ctx.arc(spore.x, spore.y, r, 0, Math.PI * 2);
    ctx.fill();
    // Bright core.
    ctx.fillStyle = spore.core;
    ctx.beginPath();
    ctx.arc(spore.x, spore.y, r * 0.55, 0, Math.PI * 2);
    ctx.fill();
    // Armored spores wear a grey shell ring; splitters show three dots.
    if (spore.kind === 'armored') {
      ctx.strokeStyle = '#eceff1';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.arc(spore.x, spore.y, r + 3, 0, Math.PI * 2);
      ctx.stroke();
      if (spore.hitsLeft === 1) {
        ctx.strokeStyle = 'rgba(236,239,241,0.35)';
        ctx.beginPath();
        ctx.arc(spore.x, spore.y, r + 3, 0.6, 2.4);
        ctx.stroke();
      }
    }
    if (spore.kind === 'splitter') {
      ctx.fillStyle = '#4a148c';
      for (let i = 0; i < 3; i++) {
        const a = (i / 3) * Math.PI * 2 + time;
        ctx.beginPath();
        ctx.arc(spore.x + Math.cos(a) * r * 0.45, spore.y + Math.sin(a) * r * 0.45, 2.2, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    // Golden sunspores sparkle.
    if (spore.kind === 'sunspore') {
      ctx.strokeStyle = 'rgba(255, 249, 196, 0.9)';
      ctx.lineWidth = 1.6;
      const s = r + 4 + 2 * Math.sin(time * 9);
      ctx.beginPath();
      ctx.moveTo(spore.x - s, spore.y);
      ctx.lineTo(spore.x + s, spore.y);
      ctx.moveTo(spore.x, spore.y - s);
      ctx.lineTo(spore.x, spore.y + s);
      ctx.stroke();
    }
  }

  drawBloomRings(rings) {
    const { ctx } = this;
    for (const ring of rings) {
      const fade = ring.age < 0.28 ? 1 : Math.max(0, 1 - (ring.age - 0.28) / 0.22);
      ctx.globalAlpha = fade;
      ctx.strokeStyle = ring.depth === 0 ? '#d8ffd8' : COLORS.ring;
      ctx.lineWidth = ring.depth === 0 ? 5 : 3;
      ctx.beginPath();
      ctx.arc(ring.x, ring.y, ring.radius, 0, Math.PI * 2);
      ctx.stroke();
      ctx.globalAlpha = fade * 0.18;
      ctx.fillStyle = COLORS.ring;
      ctx.beginPath();
      ctx.arc(ring.x, ring.y, ring.radius, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
  }

  drawParticles(particles) {
    const { ctx } = this;
    for (const p of particles) {
      ctx.globalAlpha = Math.max(0, p.life / p.maxLife);
      ctx.fillStyle = p.color;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
  }

  drawFloatingTexts(texts) {
    const { ctx } = this;
    ctx.textAlign = 'center';
    for (const t of texts) {
      ctx.globalAlpha = Math.max(0, Math.min(1, t.life / 0.5));
      ctx.font = `bold ${t.size}px "Trebuchet MS", Verdana, sans-serif`;
      ctx.fillStyle = t.color;
      ctx.fillText(t.text, t.x, t.y);
    }
    ctx.globalAlpha = 1;
  }

  // The cursor: a small reticle with the bloom cooldown as a ring around it.
  drawCursor(input, bloomReady, cooldownFraction) {
    if (!input.mouseInside) return;
    const { ctx } = this;
    const { mouseX: x, mouseY: y } = input;
    ctx.strokeStyle = bloomReady ? '#eaffea' : 'rgba(234,255,234,0.4)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(x, y, 12, 0, Math.PI * 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(x - 18, y);
    ctx.lineTo(x - 8, y);
    ctx.moveTo(x + 8, y);
    ctx.lineTo(x + 18, y);
    ctx.moveTo(x, y - 18);
    ctx.lineTo(x, y - 8);
    ctx.moveTo(x, y + 8);
    ctx.lineTo(x, y + 18);
    ctx.stroke();
    if (!bloomReady) {
      ctx.strokeStyle = COLORS.ring;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(x, y, 16, -Math.PI / 2, -Math.PI / 2 + cooldownFraction * Math.PI * 2);
      ctx.stroke();
    }
  }

  // SCORE top-left, WAVE top-center, petals (lives) top-right, combo under score.
  drawHud(state) {
    const { ctx } = this;
    ctx.fillStyle = 'rgba(4, 12, 20, 0.55)';
    ctx.fillRect(0, 0, VIEW.width, VIEW.hudHeight);
    ctx.fillStyle = 'rgba(165, 242, 182, 0.35)';
    ctx.fillRect(0, VIEW.hudHeight, VIEW.width, 2);

    ctx.textBaseline = 'middle';
    ctx.textAlign = 'left';
    ctx.fillStyle = '#eaffea';
    ctx.font = 'bold 26px "Trebuchet MS", Verdana, sans-serif';
    ctx.fillText(`SCORE ${String(state.score).padStart(6, '0')}`, 16, 22);
    if (state.combo > 1) {
      ctx.fillStyle = '#ffd166';
      ctx.font = 'bold 16px "Trebuchet MS", Verdana, sans-serif';
      ctx.fillText(`COMBO x${state.combo}`, 16, 44);
    }

    ctx.textAlign = 'center';
    ctx.fillStyle = '#b3e5fc';
    ctx.font = 'bold 22px "Trebuchet MS", Verdana, sans-serif';
    ctx.fillText(`WAVE ${state.wave}`, VIEW.width / 2, 22);
    ctx.fillStyle = '#8fb8c9';
    ctx.font = '15px "Trebuchet MS", Verdana, sans-serif';
    ctx.fillText(state.phase === 'playing' ? 'click / SPACE to bloom' : '', VIEW.width / 2, 44);

    // Lives: petals in the top-right corner.
    ctx.textAlign = 'right';
    ctx.fillStyle = '#ffb3c8';
    ctx.font = 'bold 18px "Trebuchet MS", Verdana, sans-serif';
    ctx.fillText('PETALS', VIEW.width - 118, 22);
    for (let i = 0; i < 3; i++) {
      const cx = VIEW.width - 96 + i * 32;
      const cy = 24;
      ctx.fillStyle = i < state.petals ? COLORS.heartPetal : 'rgba(255, 93, 143, 0.18)';
      ctx.beginPath();
      ctx.ellipse(cx, cy, 11, 7, -0.5, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.fillStyle = '#8fb8c9';
    ctx.font = '13px "Trebuchet MS", Verdana, sans-serif';
    ctx.fillText(state.muted ? 'MUTED (M)' : 'M mute · P pause', VIEW.width - 16, 44);
  }

  drawBanner(text, subtext) {
    const { ctx } = this;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = 'rgba(4, 12, 20, 0.6)';
    roundRect(ctx, VIEW.width / 2 - 260, VIEW.height / 2 - 150, 520, 110, 16);
    ctx.fill();
    ctx.fillStyle = '#eaffea';
    ctx.font = 'bold 44px "Trebuchet MS", Verdana, sans-serif';
    ctx.fillText(text, VIEW.width / 2, VIEW.height / 2 - 122);
    if (subtext) {
      ctx.fillStyle = '#b3e5fc';
      ctx.font = '19px "Trebuchet MS", Verdana, sans-serif';
      ctx.fillText(subtext, VIEW.width / 2, VIEW.height / 2 - 82);
    }
  }

  drawTitle(bestScore) {
    const { ctx } = this;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = '#a5f2b6';
    ctx.font = 'bold 64px "Trebuchet MS", Verdana, sans-serif';
    ctx.fillText('SPOREBLOOM', VIEW.width / 2, 150);
    ctx.fillStyle = '#ffd166';
    ctx.font = 'bold 22px "Trebuchet MS", Verdana, sans-serif';
    ctx.fillText('Warden of the Heartflower', VIEW.width / 2, 196);
    ctx.fillStyle = '#eaffea';
    ctx.font = '20px "Trebuchet MS", Verdana, sans-serif';
    ctx.fillText('Spores drift in from the dark to eat the Heartflower.', VIEW.width / 2, 268);
    ctx.fillText('Click or press SPACE to bloom — pop spores before they arrive.', VIEW.width / 2, 298);
    ctx.fillText('Popped spores chain into nearby spores. Chains multiply your score.', VIEW.width / 2, 328);
    ctx.fillText('Let a spore get close before you pop it: CLOSE CALL +50.', VIEW.width / 2, 358);
    ctx.fillStyle = '#ff8fa3';
    ctx.fillText('A spore that touches the flower eats one petal. Lose all three and the garden falls.', VIEW.width / 2, 388);
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 26px "Trebuchet MS", Verdana, sans-serif';
    ctx.fillText('CLICK or press ENTER to start', VIEW.width / 2, 452);
    ctx.fillStyle = '#8fb8c9';
    ctx.font = '16px "Trebuchet MS", Verdana, sans-serif';
    ctx.fillText('Mouse aims · SPACE blooms · P pauses · M mutes · R restarts', VIEW.width / 2, 492);
    if (bestScore > 0) {
      ctx.fillStyle = '#ffd166';
      ctx.font = 'bold 18px "Trebuchet MS", Verdana, sans-serif';
      ctx.fillText(`BEST SCORE ${bestScore}`, VIEW.width / 2, 530);
    }
  }

  drawGameOver(state) {
    const { ctx } = this;
    ctx.fillStyle = 'rgba(4, 8, 14, 0.72)';
    ctx.fillRect(0, 0, VIEW.width, VIEW.height);
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = '#ff8fa3';
    ctx.font = 'bold 56px "Trebuchet MS", Verdana, sans-serif';
    ctx.fillText('THE GARDEN FELL', VIEW.width / 2, 170);
    ctx.fillStyle = '#eaffea';
    ctx.font = '20px "Trebuchet MS", Verdana, sans-serif';
    ctx.fillText(state.deathReason || 'The last petal is gone.', VIEW.width / 2, 226);
    ctx.fillStyle = '#ffd166';
    ctx.font = 'bold 30px "Trebuchet MS", Verdana, sans-serif';
    ctx.fillText(`FINAL SCORE  ${state.score}`, VIEW.width / 2, 292);
    ctx.fillStyle = '#b3e5fc';
    ctx.font = '20px "Trebuchet MS", Verdana, sans-serif';
    ctx.fillText(`Reached WAVE ${state.wave}  ·  Best chain x${state.bestChain}  ·  ${state.poppedCount} spores popped`, VIEW.width / 2, 336);
    if (state.score >= state.bestScore && state.score > 0) {
      ctx.fillStyle = '#a5f2b6';
      ctx.font = 'bold 20px "Trebuchet MS", Verdana, sans-serif';
      ctx.fillText('NEW BEST SCORE!', VIEW.width / 2, 372);
    }
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 24px "Trebuchet MS", Verdana, sans-serif';
    ctx.fillText('Press R or CLICK to play again', VIEW.width / 2, 436);
  }

  drawPaused() {
    const { ctx } = this;
    ctx.fillStyle = 'rgba(4, 8, 14, 0.6)';
    ctx.fillRect(0, 0, VIEW.width, VIEW.height);
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = '#eaffea';
    ctx.font = 'bold 44px "Trebuchet MS", Verdana, sans-serif';
    ctx.fillText('PAUSED', VIEW.width / 2, VIEW.height / 2 - 20);
    ctx.fillStyle = '#b3e5fc';
    ctx.font = '20px "Trebuchet MS", Verdana, sans-serif';
    ctx.fillText('Press P to resume · R to restart', VIEW.width / 2, VIEW.height / 2 + 26);
  }
}
