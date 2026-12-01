[![make.fun · best-arcade-game-20261201-2000](https://make.fun/badge/best-arcade-game-20261201-2000.svg)](https://make.fun/bounty/best-arcade-game-20261201-2000?utm_source=github&utm_medium=readme&utm_campaign=best-arcade-game-20261201-2000)
[![rank](https://make.fun/badge/best-arcade-game-20261201-2000/17T-ProGimank/makefun-arcade-game/rank.svg)](https://make.fun/bounty/best-arcade-game-20261201-2000/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-arcade-game-20261201-2000)
[![reward](https://make.fun/badge/best-arcade-game-20261201-2000/17T-ProGimank/makefun-arcade-game/reward.svg)](https://make.fun/bounty/best-arcade-game-20261201-2000?utm_source=github&utm_medium=readme&utm_campaign=best-arcade-game-20261201-2000)

# SPOREBLOOM — Warden of the Heartflower

An original arcade game for the [make.fun best-arcade-game bounty](https://make.fun/bounty/best-arcade-game-20261201-2000).

Referral code: `m4psg5rh` — https://make.fun/r/m4psg5rh
glowing Heartflower at the center of a dark garden. Spores drift in from the
edges to eat its petals; click (or press SPACE) to detonate a bloom where your
mouse points. Popped spores chain into nearby spores, chains multiply your
score, and popping a spore close to the flower pays a CLOSE CALL bonus. A spore
that touches the flower eats one of its three petals — lose all three and the
garden falls.

## How to play

- **Mouse** aims, **click / SPACE** blooms (0.85 s cooldown, shown as a ring
  around the cursor).
- **P** pauses, **M** mutes, **R** restarts instantly, **ENTER** starts.
- Waves escalate: faster spores, new kinds — azure (fast), splitter (bursts
  into motes), armored (takes two blooms), golden sunspore (fast, wobbly,
  worth 100). Every fourth cleared wave regrows a petal.
- Score is at the top, the wave number beside it, petals (lives) in the
  top-right corner. Game over shows the final score, best chain and wave.

## Run it

Serve `game/` with any static server and open `game/index.html` in desktop
Chrome. No build step, no network requests, no libraries — plain HTML, CSS
and vanilla JavaScript canvas, with synthesized WebAudio sound (no audio
files).

## Layout

- `main.ts` — entry program: copies `game/` + `screenshots/` to `/output`
  and writes `dossier.json` with the vendored make.fun library.
- `vendor/makefun-game.ts` — the kit's dossier library, unchanged.
- `game/index.html`, `game/css/style.css` — page and styling.
- `game/js/config.js` — tuning, wave plans, palette.
- `game/js/audio.js` — synthesized sound effects.
- `game/js/input.js` — mouse + keyboard, edge-triggered.
- `game/js/spores.js` — spore kinds and the wave director.
- `game/js/bloom.js` — detonation rings and chain reactions.
- `game/js/heart.js` — the Heartflower and its petals (lives).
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
