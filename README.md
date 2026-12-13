# First Light Ledger

[![make.fun · best-fishing-game-20261213-1200](https://make.fun/badge/best-fishing-game-20261213-1200.svg)](https://make.fun/bounty/best-fishing-game-20261213-1200?utm_source=github&utm_medium=readme&utm_campaign=best-fishing-game-20261213-1200)
[![rank](https://make.fun/badge/best-fishing-game-20261213-1200/wuyanzu1101/best-fishing-game-20261213-1200/rank.svg)](https://make.fun/bounty/best-fishing-game-20261213-1200/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-fishing-game-20261213-1200)
[![reward](https://make.fun/badge/best-fishing-game-20261213-1200/wuyanzu1101/best-fishing-game-20261213-1200/reward.svg)](https://make.fun/bounty/best-fishing-game-20261213-1200?utm_source=github&utm_medium=readme&utm_campaign=best-fishing-game-20261213-1200)

A dawn-to-dusk lake fishing game for the desktop browser. You keep the
ledger: every fish landed is written down with its length, weight and worth,
sold from the creel at dusk, and turned into better tackle for tomorrow.

## How to play

- **1 / 2 / 3** — choose a spot: Reed Shallows, Fallen Pine, Deep Channel.
  Each holds different fish, and the hour changes who is feeding.
- **Q W E R** — choose bait: garden worm, brass spinner, dawn fly, glow jig.
  Bait and spot together decide what bites; a golden koi haunts the reeds
  at dawn and golden hour.
- **Mouse / ← →** aim, **hold and release** (mouse or Space) to charge and
  throw the cast. Better rods reach deeper water.
- **Read the bobber.** Small dips are nibbles — strike then and you spook
  the fish. When it plunges with a **!**, click or press Space to strike.
- **Fight on tension, not mashing.** Hold to reel and tire the fish; when
  it telegraphs a surge, release and let it run. Redline too long snaps
  the line; too much slack shakes the hook free.
- **L** catch log · **B** tackle shop · **H** help · **M** mute.
  At dusk the ledger settles: sell the creel, upgrade rod, reel, line and
  creel, buy bait, then sleep into a new day with new weather.

Twelve species — bluegill to muskellunge — each drawn from its own
proportions and markings, all art and sound synthesized in code. No
network, no external assets: plain static files under `game/`.

## Run it

```sh
node serve.ts          # serves game/ at http://localhost:8080
```

Or open `game/index.html` through any static file server.

## Layout

- `game/index.html` — the page and canvas
- `game/src/species.js` — fish, spots, baits, gear, the shape of a day
- `game/src/world.js` — state, catch table, economy
- `game/src/fish-art.js` — every species drawn from its markings
- `game/src/scene.js` — sky, ridges, water, dock and angler
- `game/src/hud.js` — ledger bar, catch log, shop, landed card
- `game/src/main.js` — cast, bite, fight: the state machine
- `game/src/input.js`, `game/src/audio.js`, `game/src/shots.js`
- `main.ts` — hands in `game/`, `screenshots/` and `dossier.json`
- `screenshots/` — the game itself, staged via `?shot=` modes in `shots.json`

MIT licensed. Built for the make.fun best-fishing-game bounty.
