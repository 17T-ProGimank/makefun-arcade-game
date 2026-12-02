[![make.fun · best-arcade-game-20261201-2000](https://make.fun/badge/best-arcade-game-20261201-2000.svg)](https://make.fun/bounty/best-arcade-game-20261201-2000?utm_source=github&utm_medium=readme&utm_campaign=best-arcade-game-20261201-2000)
[![rank](https://make.fun/badge/best-arcade-game-20261201-2000/17T-ProGimank/makefun-arcade-game/rank.svg)](https://make.fun/bounty/best-arcade-game-20261201-2000/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-arcade-game-20261201-2000)
[![reward](https://make.fun/badge/best-arcade-game-20261201-2000/17T-ProGimank/makefun-arcade-game/reward.svg)](https://make.fun/bounty/best-arcade-game-20261201-2000?utm_source=github&utm_medium=readme&utm_campaign=best-arcade-game-20261201-2000)

# REEFKEEPER — Guardian of the Coral Heart

An original arcade game for the [make.fun best-arcade-game bounty](https://make.fun/bounty/best-arcade-game-20261201-2000).

Referral code: `m4psg5rh` — https://make.fun/r/m4psg5rh

A glowing Coral Heart keeps a deep reef alive, and dark drifters swim in from
the edges to eat it. Click anywhere to release a pulse ring that pops them.
Popped drifters chain into their neighbours, chains multiply your score, and
popping one close to the Heart pays a CLOSE CALL bonus. A drifter that touches
the Heart eats one of its three hearts — lose all three and the reef falls
silent.

## How to play

- **Mouse** aims, **click / SPACE** releases a pulse (0.85 s cooldown, shown
  as a ring around the cursor).
- **P** pauses, **M** mutes, **R** restarts instantly, **ENTER** starts.
- Waves escalate: faster drifters, stronger currents, new kinds — dartfish
  (fast, wobbly), splitters (burst into motes), shellbacks (take two pulses),
  golden lumenfish (fast, worth 100). Pearls drift across the reef: pop one
  for 50 points and your next pulse is instantly ready. Every fourth cleared
  wave regrows a heart.
- Score is at the top, the wave number top-left, hearts (lives) top-right.
  Game over shows the final score, best chain, wave reached and why you lost.

## Run it

Serve `game/` with any static server and open `game/index.html` in desktop
Chrome. No build step, no network requests, no libraries — plain HTML, CSS
and vanilla JavaScript canvas, with synthesized WebAudio sound (no audio
files).

## Layout

- `main.ts` — entry program: copies `game/` + `screenshots/` to `/output`
  and writes `dossier.json` with the vendored make.fun library.
- `vendor/makefun-game.ts` — the kit's dossier library, unchanged.
- `game/index.html`, `game/css/reef.css` — page and styling.
- `game/js/config.js` — tuning, wave plans, palette, seeded RNG.
- `game/js/audio.js` — synthesized sound effects.
- `game/js/input.js` — mouse + keyboard, edge-triggered.
- `game/js/drifters.js` — drifter kinds and the wave director.
- `game/js/pulse.js` — pulse rings and chain reactions.
- `game/js/heart.js` — the Coral Heart and its lives.
- `game/js/render.js` — all canvas drawing, including the HUD.
- `game/js/game.js` — state machine, scoring, waves, game over.
- `game/js/shots.js` — screenshot hook that stages game states for captures.
- `game/js/main.js` — bootstrap and game loop.
- `screenshots/` — 4 real renders of the game in a headless browser.

## Hand in

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

`main.ts` runs twice in grading and both runs must write identical bytes;
the game and dossier are pure functions of the files in this repository.
