// Harvest Hollow — screenshot scenes behind ?shot=start|play|market|end.
// Each scene plays the real rules forward from a fresh world with a fixed seed,
// so the frame is what a real game looks like and the same seed always gives
// the same frame. No state is faked: beds are tilled, seeds planted, watered
// and harvested through the world's own methods.
import { CROP_ORDER, PLOT_COUNT } from './config.js';
import { SCREEN_TITLE, SCREEN_PLAY, SCREEN_FESTIVAL } from './render.js';

/** Till every bed that is still grass. */
function tillAll(world) {
  const state = world.state;
  state.selectedTool = 'hoe';
  for (let i = 0; i < PLOT_COUNT; i += 1) world.till(i);
}

/** Plant `cropId` on every empty tilled bed in `plots` (or all of them). */
function plantOn(world, cropId, plots) {
  const state = world.state;
  state.selectedCrop = cropId;
  state.selectedTool = 'seeds';
  const targets = plots ?? [...Array(PLOT_COUNT).keys()];
  for (const i of targets) {
    const plot = state.plots[i];
    if (plot.tilled && !plot.crop && !plot.weed && state.seeds[cropId] > 0) world.plant(i);
  }
}

/** Water every planted bed that is thirsty, refilling at the well as needed. */
function waterAll(world) {
  const state = world.state;
  state.selectedTool = 'water';
  for (let i = 0; i < PLOT_COUNT; i += 1) {
    const plot = state.plots[i];
    if (plot.crop && !plot.watered && plot.stage < 4) {
      if (state.water <= 0) world.refillWater();
      world.water(i);
    }
  }
}

/** Harvest every ripe bed. */
function harvestAll(world) {
  const state = world.state;
  state.selectedTool = 'harvest';
  for (let i = 0; i < PLOT_COUNT; i += 1) {
    if (state.plots[i].crop && state.plots[i].stage >= 4) world.harvestPlot(i);
  }
}

/** One full day of gardening: plant what's missing, water, harvest, sleep. */
function playDay(world, plan) {
  if (plan) {
    for (const [cropId, plots] of Object.entries(plan)) plantOn(world, cropId, plots);
  }
  waterAll(world);
  harvestAll(world);
  world.endDay();
}

/** The title scene: a lively demo garden behind the title panel. */
function stageStart(world) {
  tillAll(world);
  // Sunflowers grow fast, tomatoes mid, carrots slow — stages spread at once.
  playDay(world, { sunflower: [0, 1, 2], tomato: [5, 6, 7, 8] });
  playDay(world, { carrot: [10, 11, 12] });
  // A fresh seedling row, planted this morning, still tiny.
  plantOn(world, 'sunflower', [3, 4]);
  world.state.selectedTool = 'water';
  world.state.selectedPlot = 6;
  world.state.message = 'Welcome to Harvest Hollow! Till a bed, plant a seed, water it.';
  return { screen: SCREEN_TITLE, best: 0 };
}

/** The play scene: mid-game, beds at every stage, can in hand, full HUD. */
function stagePlay(world) {
  tillAll(world);
  // Day 1: sunflowers (fast) and tomatoes.
  plantOn(world, 'sunflower', [0, 1, 2]);
  plantOn(world, 'tomato', [5, 6, 7]);
  waterAll(world);
  world.endDay();
  // Day 2: more tomatoes and carrots; sunflowers are nearly ripe.
  plantOn(world, 'tomato', [8, 9]);
  plantOn(world, 'carrot', [10, 11]);
  waterAll(world);
  world.endDay();
  // Day 3: carrots and a pumpkin; do NOT harvest yet — the ripe sunflowers
  // must still be on show for the screenshot.
  plantOn(world, 'carrot', [12, 13]);
  plantOn(world, 'pumpkin', [14]);
  waterAll(world);
  world.endDay();
  // Day 4: harvest one ripe sunflower so the basket shows produce, replant
  // it as a seedling, and leave the other sunflowers ripe (READY!) on show.
  world.harvestPlot(0);
  plantOn(world, 'sunflower', [0]);
  waterAll(world);
  // Leave the gardener holding the can over a thirsty-looking bed.
  world.state.selectedTool = 'water';
  world.state.selectedPlot = 6;
  world.state.message = 'Tomatoes are nearly ripe — water the carrots and wait for dusk.';
  return { screen: SCREEN_PLAY, best: 0 };
}

/** The market scene: day 7, market day, basket full, stall paying double. */
function stageMarket(world) {
  tillAll(world);
  playDay(world, { sunflower: [0, 1, 2, 3], tomato: [5, 6, 7, 8] });
  playDay(world, { carrot: [10, 11, 12, 13], pumpkin: [14] });
  playDay(world, {});
  playDay(world, { sunflower: [0, 1] });
  playDay(world, { tomato: [5] });
  // Day 6: plant and water but do NOT harvest — the ripe sunflowers and
  // carrots must still be in their beds on market-day morning.
  plantOn(world, 'sunflower', [2, 3]);
  waterAll(world);
  world.endDay();
  // Day 7, market day: harvest two ripe beds for the basket, leave the rest
  // ripe on show, and water the young plants.
  world.harvestPlot(0);
  world.harvestPlot(10);
  waterAll(world);
  world.state.selectedTool = 'harvest';
  world.state.selectedPlot = 1;
  world.state.message = 'MARKET DAY! The stall pays double for the requested crop.';
  return { screen: SCREEN_PLAY, best: 0 };
}

/** The end scene: play all 28 days to the Harvest Festival summary. */
function stageEnd(world) {
  tillAll(world);
  const rotation = ['sunflower', 'tomato', 'carrot', 'pumpkin'];
  for (let day = 0; day < 28; day += 1) {
    // Rotate crops so no bed repeats — the festival rewards a full basket.
    const crop = rotation[day % rotation.length];
    const empty = [];
    for (let i = 0; i < PLOT_COUNT; i += 1) {
      const plot = world.state.plots[i];
      if (plot.tilled && !plot.crop && !plot.weed) empty.push(i);
    }
    plantOn(world, crop, empty);
    waterAll(world);
    harvestAll(world);
    if (world.state.festival) break;
    world.endDay();
  }
  return { screen: SCREEN_FESTIVAL, best: world.state.festival ? world.state.festival.score : 0 };
}

/**
 * Set `world` to the named scene (start, play, market or end; any other name
 * is start) and return the screen to draw over it and the best score to show.
 */
export function stageShot(name, world) {
  world.reset();
  if (name === 'play') return stagePlay(world);
  if (name === 'market') return stageMarket(world);
  if (name === 'end') return stageEnd(world);
  return stageStart(world);
}

export { CROP_ORDER };
