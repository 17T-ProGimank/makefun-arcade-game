// REEFKEEPER — bootstrap and game loop. One job: wire the canvas, the state and the
// input together, step the game on a fixed clock, and draw every frame.
import { FIELD } from './config.js';
import { createInput } from './input.js';
import { createState, update, handleKeys } from './game.js';
import { render } from './render.js';
import { stageShot, createShotState } from './shots.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
canvas.width = FIELD.width;
canvas.height = FIELD.height;

const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
const seed = Number(params.get('seed') || '7');

const state = shot ? createShotState(seed) : createState();
const input = createInput(canvas);

if (shot) {
  // Staged capture: run the real simulation to the frame, draw it once, and stop.
  // A headless screenshot then takes exactly this frame, every time.
  stageShot(state, shot);
  render(ctx, state, input, state.time);
  document.title = `REEFKEEPER — ${shot}`;
  window.__shotReady = true;
} else {
  let last = performance.now();
  let acc = 0;
  const STEP = 1 / 60;
  function frame(now) {
    const dt = Math.min(0.1, (now - last) / 1000);
    last = now;
    acc += dt;
    handleKeys(state, input);
    let guard = 0;
    while (acc >= STEP && guard < 5) {
      update(state, STEP, input);
      acc -= STEP;
      guard += 1;
    }
    render(ctx, state, input, state.time);
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
}
