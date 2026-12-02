// REEFKEEPER — screenshot staging. One job: given ?shot=title|cover|escalation|
// gameover, play the real rules forward from a fixed seed with a scripted autopilot
// so the frame a screenshot takes is what a real game looks like, every time.
import { createState, startGame, update } from './game.js';
import { firePulse } from './pulse.js';
import { SCREEN_OVER } from './render.js';

const STEP = 1 / 60;
const NO_INPUT = { consumeClicks: () => [], consumeKey: () => false, mouseX: 640, mouseY: 200 };

// The autopilot: pulse at the drifter nearest the heart whenever the pulse is ready.
function autopilotPulse(state) {
  if (state.pulseCooldown > 0 || state.drifters.length === 0) return;
  let best = null;
  let bestDist = Infinity;
  for (const d of state.drifters) {
    const dist = Math.hypot(d.x - 640, d.y - 360);
    if (dist < bestDist) { bestDist = dist; best = d; }
  }
  if (best) firePulse(state, best.x, best.y);
}

// A patient keeper: let drifters close in and cluster before pulsing, so the frame
// is crowded and the pulse catches a whole cluster at once.
function patientPulse(state, range) {
  if (state.pulseCooldown > 0 || state.drifters.length === 0) return;
  let best = null;
  let bestDist = Infinity;
  for (const d of state.drifters) {
    const dist = Math.hypot(d.x - 640, d.y - 360);
    if (dist < bestDist) { bestDist = dist; best = d; }
  }
  if (best && bestDist < range) firePulse(state, best.x, best.y);
}

function stepFor(state, seconds, autopilot) {
  const steps = Math.round(seconds / STEP);
  for (let i = 0; i < steps; i += 1) {
    if (autopilot) autopilotPulse(state);
    update(state, STEP, NO_INPUT);
    if (state.screen === SCREEN_OVER) break;
  }
}

export function stageShot(state, shot) {
  if (shot === 'title') {
    stepFor(state, 5, false);
    return;
  }
  startGame(state);
  if (shot === 'cover') {
    // Patient play until the reef is crowded and a pulse is mid-burst.
    const steps = Math.round(90 / STEP);
    for (let i = 0; i < steps; i += 1) {
      patientPulse(state, 300);
      update(state, STEP, NO_INPUT);
      if (state.screen === SCREEN_OVER) break;
      if (state.wave >= 2 && state.drifters.length >= 6 && state.pulses.length > 0) break;
    }
    return;
  }
  if (shot === 'escalation') {
    // Even more patient: let wave 4+ fill up before the pulse lands.
    const steps = Math.round(150 / STEP);
    for (let i = 0; i < steps; i += 1) {
      patientPulse(state, 230);
      update(state, STEP, NO_INPUT);
      if (state.screen === SCREEN_OVER) break;
      if (state.wave >= 3 && state.drifters.length >= 10 && state.pulses.length > 0) break;
    }
    return;
  }
  if (shot === 'gameover') {
    // Play well for a while to earn a score, then stop guarding: the reef falls.
    stepFor(state, 25, true);
    if (state.screen !== SCREEN_OVER) {
      const steps = Math.round(300 / STEP);
      for (let i = 0; i < steps; i += 1) {
        update(state, STEP, NO_INPUT);
        if (state.screen === SCREEN_OVER) break;
      }
    }
    return;
  }
}

export function createShotState(seed) {
  return createState((() => {
    let a = seed >>> 0;
    return function rng() {
      a |= 0; a = (a + 0x6d2b79f5) | 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  })());
}
