// REEFKEEPER — mouse and keyboard. One job: turn raw events into edge-triggered
// intents (a click fires once, a key press fires once) the game loop consumes.
import { FIELD } from './config.js';

export function createInput(canvas) {
  const input = {
    mouseX: FIELD.width / 2,
    mouseY: FIELD.height / 2 - 160,
    clicks: [],          // queued {x, y} in game coordinates, consumed once
    pressed: new Set(),  // keys pressed since last consume, edge-triggered
    down: new Set(),     // keys currently held
  };

  function toGame(clientX, clientY) {
    const rect = canvas.getBoundingClientRect();
    return {
      x: ((clientX - rect.left) / rect.width) * FIELD.width,
      y: ((clientY - rect.top) / rect.height) * FIELD.height,
    };
  }

  canvas.addEventListener('pointermove', (e) => {
    const p = toGame(e.clientX, e.clientY);
    input.mouseX = p.x; input.mouseY = p.y;
  });
  canvas.addEventListener('pointerdown', (e) => {
    const p = toGame(e.clientX, e.clientY);
    input.mouseX = p.x; input.mouseY = p.y;
    input.clicks.push({ x: p.x, y: p.y });
    e.preventDefault();
  });
  window.addEventListener('keydown', (e) => {
    const key = e.key.toLowerCase();
    if ([' ', 'arrowup', 'arrowdown', 'arrowleft', 'arrowright'].includes(key)) e.preventDefault();
    if (!e.repeat) input.pressed.add(key);
    input.down.add(key);
  });
  window.addEventListener('keyup', (e) => input.down.delete(e.key.toLowerCase()));

  input.consumeClicks = () => { const c = input.clicks; input.clicks = []; return c; };
  input.consumeKey = (key) => {
    if (input.pressed.has(key)) { input.pressed.delete(key); return true; }
    return false;
  };
  input.clearKeys = () => input.pressed.clear();
  return input;
}
