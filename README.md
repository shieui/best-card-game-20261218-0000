# Lanternfall — an open-hand card duel

[![make.fun · best-card-game-20261218-0000](https://make.fun/badge/best-card-game-20261218-0000.svg)](https://make.fun/bounty/best-card-game-20261218-0000?utm_source=github&utm_medium=readme&utm_campaign=best-card-game-20261218-0000)
[![rank](https://make.fun/badge/best-card-game-20261218-0000/shieui/best-card-game-20261218-0000/rank.svg)](https://make.fun/bounty/best-card-game-20261218-0000/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-card-game-20261218-0000)
[![reward](https://make.fun/badge/best-card-game-20261218-0000/shieui/best-card-game-20261218-0000/reward.svg)](https://make.fun/bounty/best-card-game-20261218-0000?utm_source=github&utm_medium=readme&utm_campaign=best-card-game-20261218-0000)

Dusk on Lantern Street. You and the Moth Keeper each guard a lantern of 20
light — and **both hands lie face up** on the table. No bluffing, no hidden
information: the duel is won by reading what is coming and answering it.

## How it plays

- Four suits, told apart by colour **and** shape: ▲ Ember burns, ● Tide
  mends and draws, ◆ Thorn guards, ★ Star lights lanterns and blesses.
- Play cards into the Bridge, Market and Shrine lanes with lanterns (the
  gold cost badge). Lanterns refill each round and grow by one, up to 8.
- End your turn and every standing card strikes down its lane: ⚔ power into
  the card facing it, or into the rival's light if the lane is open.
- Two standing cards of one suit **resonate** for +1 ⚔ each, so committing
  to a suit is a plan the rival can see coming — and counter.
- Discard a card for +1 lantern when the perfect answer is one light too
  dear. Her intent is announced every round: block the lane she names, or
  race her before the finisher she is saving for lands.
- Mouse (click a card, then a lane) and keyboard (1–7 pick, ←→ lane,
  Enter play, D discard, Space end turn). Sound is synthesised WebAudio;
  there are no assets and no network requests.

## Run it

```sh
node serve.ts        # then open http://localhost:8080
```

Or serve `game/` with any static file server and open `game/index.html`.
The hand-in program is `main.ts` (Node 22, standard library only):

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

Source is split one job per file under `game/src/`: `cards.js` (suits and
the card pool), `deck.js` (seeded shuffle), `rules.js` (lanes, resonance,
strikes), `ai-opponent.js` (the Moth Keeper and her announced intent),
`render-table.js`, `input.js`, `sound.js`, `main.js` (turn loop).

Entered on make.fun for the "Make the best card game" bounty:
https://make.fun/bounty/best-card-game-20261218-0000
