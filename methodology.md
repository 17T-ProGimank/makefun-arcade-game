# REEFKEEPER — Guardian of the Coral Heart — methodology

## How to play

One rule, learned in ten seconds: **click anywhere to release a pulse ring
that pops the dark drifters swimming at the Coral Heart.** The mouse aims;
SPACE pulses at the cursor. A pulse takes 0.85 s to recharge, shown as a ring
filling around the cursor. P pauses, M mutes, R restarts instantly, ENTER
starts. The score sits at the top, the wave number top-left, the Heart's
three lives top-right; game over shows the final score, best chain, wave
reached and the exact reason the reef fell.

## Mechanics

- **The Heart.** A glowing coral heart sits at screen centre. Drifters spawn
  at the edges and steer toward it, pushed sideways by a sinusoidal current
  that grows stronger each wave. A drifter that touches the Heart eats one
  of its three hearts and knocks nearby drifters back, so one hit never
  becomes two.
- **Pulses and chains.** A pulse ring expands from the click point and pops
  every drifter it sweeps over. Each popped drifter ignites neighbours within
  a chain radius a beat later, one link deeper; the chain multiplier (up to
  ×12) applies to every pop in the chain. A pop within 170 px of the Heart
  pays a +25 CLOSE CALL bonus on top.
- **Drifter kinds.** Gloomfish (basic), dartfish (fast, wobbly, wave 2),
  splitters (burst into three motes, wave 3), shellbacks (two pulses to pop,
  the first only cracks the shell, wave 4), golden lumenfish (fast, worth
  100, wave 5). Pearls drift across the reef: popping one pays 50 and makes
  the next pulse instantly ready.
- **Waves.** Each wave spawns 6 + 3×wave drifters at a shrinking interval.
  Clearing a wave pays 50×wave and starts the next; every fourth cleared
  wave regrows one heart. The wave banner and a "reef clear!" line keep the
  escalation readable.

## Scoring (risk pays)

Base pop 5–100 by kind, × chain multiplier, +25 close-call bonus, +50×wave
clear bonus, pearls +50 with a pulse refresh. The best play is to let
drifters cluster near the Heart and pop the whole cluster in one chained
pulse — the highest scores with the highest risk of losing a heart.

## Verified checks

- `node main.ts` run twice with `MAKEFUN_OUTPUT_DIR` set to two directories:
  both runs succeed and the outputs are byte-for-byte identical.
- Kit check from the kit directory (`node cli/makefun.mjs check --repo <entry>`):
  see the build report for the exact pass/fail counts; every failure except
  `transcripts_present` was fixed before hand-in.
- Play test: `game/` served with a static server, `index.html` loads in a
  headless Chromium with no console errors and no network requests; all
  referenced assets live under `game/`.
- Screenshots are real renders of this game's own code in a headless browser:
  `?shot=` stages (title / cover / escalation / gameover) play the real
  rules forward from fixed seeds with a scripted autopilot, so each frame is
  reproducible.
