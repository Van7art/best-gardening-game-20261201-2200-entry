# Harvest Hollow — a village-market garden game

[![make.fun · best-gardening-game-20261201-2200](https://make.fun/badge/best-gardening-game-20261201-2200.svg)](https://make.fun/bounty/best-gardening-game-20261201-2200?utm_source=github&utm_medium=readme&utm_campaign=best-gardening-game-20261201-2200)
[![rank](https://make.fun/badge/best-gardening-game-20261201-2200/Van7art/best-gardening-game-20261201-2200-entry/rank.svg)](https://make.fun/bounty/best-gardening-game-20261201-2200/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-gardening-game-20261201-2200)
[![reward](https://make.fun/badge/best-gardening-game-20261201-2200/Van7art/best-gardening-game-20261201-2200-entry/reward.svg)](https://make.fun/bounty/best-gardening-game-20261201-2200?utm_source=github&utm_medium=readme&utm_campaign=best-gardening-game-20261201-2200)

Grow a garden through four seasons, sell at the weekly market, and finish
with a Harvest Festival. An original 2D canvas game: all art is drawn in
code, all sounds are synthesized with WebAudio, and it runs from static
files with no network requests.

## How to play

You are the gardener of a small village plot. The season lasts 28 days —
one week each of Spring, Summer, Autumn and Winter. Each day:

1. **Till** a grass bed with the hoe (tool 1).
2. **Plant** a seed (tool 2, click a crop in the seed inventory to choose it).
3. **Water** it (tool 3 — the watering can is always in your hand; the can
   holds 10 splashes, refill it at the well).
4. **Harvest** ripe crops with the basket (tool 4). Ripe beds are tagged
   READY!
5. **End the day** (Enter or the End Day button). Watered crops grow
   overnight and everything in your basket is sold at dusk.

## The choices that matter

- **Crop rotation:** planting the same crop twice in a row in one bed
  yields only 1 produce instead of 2. Rotate crops.
- **Soil fertility:** every harvest drains a bed. Feed it with compost
  (tool 5) or growth slows. Weeds creep into empty beds — clear them with
  compost and you gain compost back.
- **Seasons change prices:** each crop pays 1.5x in its best season and
  0.5x in its worst. Tomatoes love Summer, carrots love Autumn, pumpkins
  love Autumn, sunflowers love Spring.
- **Market day** (every 7th day, starred on the calendar) pays **double**
  for one requested crop — check the stall.
- **Water is limited:** 10 splashes a day, refill free at the well.

Score = coins + 2 per harvested crop. The Harvest Festival on day 28
shows your final score.

## Controls

- **Mouse:** click tools, beds, the well, the stall, the compost bin and
  the End Day button; click a crop in the seed inventory to select it,
  click it again to buy one more seed.
- **1–5:** select tool (Hoe, Seeds, Watering Can, Basket, Compost)
- **Space:** use the selected tool on the selected bed
- **Enter:** end the day
- **R:** refill the watering can at the well
- **Esc:** pause

## Crops

| Crop | Grows in | Sells for | Best season | Worst season |
|------|----------|-----------|-------------|--------------|
| Sunflower | 2 days | 8c | Spring | Autumn |
| Tomato | 3 days | 12c | Summer | Winter |
| Carrot | 4 days | 16c | Autumn | Spring |
| Pumpkin | 6 days | 30c | Autumn | Summer |

## Run it

```sh
node serve.ts
# open http://localhost:8080
```

No build step, no dependencies, no network. Node 22 or later for
`serve.ts` and `main.ts`; any desktop Chrome for the game.

## Files

- `game/index.html` — the page
- `game/src/config.js` — canvas size, layout, crops, seasons, tools
- `game/src/random.js` — seeded RNG (deterministic screenshots)
- `game/src/world.js` — garden state and rules
- `game/src/render.js` — all canvas drawing
- `game/src/input.js` — mouse + keyboard
- `game/src/audio.js` — synthesized sound effects
- `game/src/shots.js` — screenshot autopilot (plays the real rules)
- `game/src/main.js` — boot and game loop
- `main.ts` — entry program, writes the dossier
- `serve.ts` — local static server
