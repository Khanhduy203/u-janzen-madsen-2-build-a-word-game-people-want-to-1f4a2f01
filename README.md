# The Letter Tax

[![make.fun](https://make.fun/badge/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01.svg)](https://make.fun/bounty/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01)
[![rank](https://make.fun/badge/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01/Khanhduy203/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01/rank.svg)](https://make.fun/bounty/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01)
[![reward](https://make.fun/badge/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01/Khanhduy203/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01/reward.svg)](https://make.fun/bounty/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01)

A word game with a twist: every word you bank, the Taxman confiscates its first
letter — every tile of that letter vanishes and is never dealt again. Build words
from a 9-tile rack, sacrifice junk letters first, protect your vowels, and reach
190 points in 10 words to beat him.

Entered in the make.fun bounty:
https://make.fun/bounty/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01

## Play

Serve `game/` with any static server and open `index.html`, or run:

```
node serve.ts
```

Click tiles or type letters, `Enter` banks the word, `Backspace` undoes,
`Esc` clears. Buttons shuffle the rack, buy a hint (−15), deal a fresh rack
(costs a turn), or restart. Add `?seed=N` to share the same dealt game.

## Layout

- `game/` — the static game (no build step, no network)
  - `game/src/words.js` — seed racks, letter values, the word bank
  - `game/src/engine.js` — rules: rack, tax, scoring, win/lose
  - `game/src/render.js` — tiles, ledger, progress, end card
  - `game/src/main.js` — input and boot
- `main.ts` — hand-in program: copies `game/` + `screenshots/` to the output
  directory and writes `dossier.json` via `vendor/makefun-game.ts`
- `screenshots/` — real renders of the game (start, mid-game, end)
