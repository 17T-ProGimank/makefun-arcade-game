// SPOREBLOOM bootstrap: sizes the canvas, wires input to the game, and runs
// the fixed-step loop. The canvas is a fixed 960x640 world scaled by CSS, so
// the game looks the same at any window size and the HUD never moves.

import { VIEW } from './config.js';
import { Game } from './game.js';
import { Input } from './input.js';
import './shots.js';

const canvas = document.getElementById('game');
canvas.width = VIEW.width;
canvas.height = VIEW.height;

const input = new Input(canvas);
const game = new Game(canvas, input);

// The screenshot hook (shots.js) drives the game through this handle.
window.__sporebloom = { game, input, VIEW };

let lastTime = performance.now();

function frame(now) {
  // Clamp the step so a tab that was hidden does not fast-forward the game.
  const dt = Math.min(0.05, (now - lastTime) / 1000);
  lastTime = now;
  // The screenshot hook may freeze the simulation so a staged frame holds
  // still for its capture; rendering continues every frame.
  if (!window.__sporebloom.frozen) game.update(dt);
  game.render();
  input.endFrame();
  requestAnimationFrame(frame);
}

requestAnimationFrame(frame);
