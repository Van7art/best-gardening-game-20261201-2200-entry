# Harvest Hollow — design notes

## The game in one line

A village-market garden game: till, plant, water, harvest and sell through
four one-week seasons, with crop rotation, soil fertility, limited water
and a weekly market day that doubles one crop's price.

## Controls

- Mouse: click tools / beds / well / stall / compost bin / End Day button.
  Click a crop in the seed inventory to select it; click it again to buy
  one more seed for its seed price.
- Keys 1–5 select tools, Space uses the selected tool on the selected bed,
  Enter ends the day, R refills the can at the well, Esc pauses.

## Systems

- **Growth:** a crop grows one stage per watered day (seedling → sprout →
  mature → ready). Poor soil (fertility under 30) halves growth.
- **Rotation:** same crop twice in a bed yields 1 produce instead of 2.
- **Fertility:** each harvest drains 15 points; compost restores 25.
- **Weeds:** empty tilled beds can sprout weeds overnight; the compost tool
  clears them and returns +1 compost.
- **Water:** 10 splashes per can, free refill at the well.
- **Seasons:** 7 days each; best-season crops sell at 1.5x, worst at 0.5x.
- **Market day:** every 7th day the stall requests one crop and pays 2x.
- **Score:** coins + 2 per harvested crop, shown at the Harvest Festival
  on day 28.

## Screenshots (all real renders of the game's own code, seed 1)

1. **1-start.jpg** (`?shot=start`) — title screen over a demo garden:
   sunflowers, tomatoes and carrots at different stages, gardener with the
   watering can on the path, season calendar and seed inventory on the right.
2. **2-play.jpg** (`?shot=play`) — mid-game on day 4: beds show seedlings,
   sprouts, mature tomatoes and READY sunflowers at once; the gardener holds
   the watering can; seed and harvest inventories and the calendar are full.
3. **3-market.jpg** (`?shot=market`) — day 7, market day: the stall banner
   pays double for the requested crop, the basket holds fresh harvest, and
   the calendar highlights day 7 with a star.
4. **4-end.jpg** (`?shot=end`) — the Harvest Festival summary after 28 days,
   with coins, produce harvested, coins earned and the final score.

## What the screenshots must show (and do)

- Beds with crops at several growth stages — yes, in shots 1–3 (seedling,
  sprout, mature, ready side by side).
- Watering can in hand — the gardener on the path below the beds always
  holds the can, with droplets falling when the water tool is selected.
- Seed + harvest inventory — right sidebar, shots 1–3.
- Season calendar — right sidebar, all four seasons with the current day
  highlighted in gold and market days starred.

## Tech

- Plain ES modules, one canvas, no libraries, no assets, no network.
- All art drawn with canvas paths; all sounds synthesized with WebAudio.
- `?shot=` scenes play the real rules forward from a fresh world with a
  fixed seed (see `game/src/shots.js`), so screenshots are deterministic.
