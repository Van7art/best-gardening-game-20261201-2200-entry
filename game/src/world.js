// Harvest Hollow — world: the garden's state and rules. No drawing here, only
// decisions: tilling, planting, watering, harvest, compost, weeds, seasons,
// market day and the end-of-season festival. A fresh world is deterministic
// for a given seed, so the screenshot autopilot replays the same garden.
import {
  CROPS, CROP_ORDER, PLOT_COUNT, DAYS_PER_SEASON, TOTAL_DAYS, MAX_WATER,
  START_COINS, WEED_CHANCE_PER_DAY, ROTATION_PENALTY, MARKET_BONUS,
  COMPOST_BOOST,
} from './config.js';
import { makeRng, pick } from './random.js';

export const TOOL_HOE = 'hoe';
export const TOOL_SEEDS = 'seeds';
export const TOOL_WATER = 'water';
export const TOOL_HARVEST = 'harvest';
export const TOOL_COMPOST = 'compost';

function freshPlot() {
  return {
    tilled: false, crop: null, progress: 0, stage: 0, watered: false,
    fertility: 100, lastCrop: null, weed: false, flash: 0,
  };
}

/** Growth stage of a planted plot: 1 seedling, 2 sprout, 3 mature, 4 ready. */
export function stageOf(plot) {
  if (!plot.crop) return 0;
  const crop = CROPS[plot.crop];
  if (plot.progress >= crop.daysToGrow) return 4;
  return 1 + Math.min(2, Math.floor((plot.progress / crop.daysToGrow) * 3));
}

/** Coins one unit of `cropId` sells for today, with the season multiplier. */
export function priceOf(state, cropId) {
  const crop = CROPS[cropId];
  const season = state.season;
  let mult = 1;
  if (crop.bestSeason === season) mult = 1.5;
  else if (crop.worstSeason === season) mult = 0.5;
  return Math.max(1, Math.round(crop.price * mult));
}

/** Which week of the year it is (0-3) and whether today is a market day. */
export function isMarketDay(state) {
  return state.day % DAYS_PER_SEASON === 0;
}

export function createWorld(seed) {
  const rng = makeRng(seed);
  let state = null;

  function reset() {
    const seeds = {};
    const harvest = {};
    for (const id of CROP_ORDER) {
      seeds[id] = CROPS[id].startSeeds;
      harvest[id] = 0;
    }
    state = {
      day: 1,
      season: 'Spring',
      coins: START_COINS,
      water: MAX_WATER,
      compost: 3,
      seeds,
      harvest,
      plots: Array.from({ length: PLOT_COUNT }, freshPlot),
      selectedTool: TOOL_WATER,
      selectedCrop: 'tomato',
      selectedPlot: 0,
      message: 'Welcome to Harvest Hollow! Till a bed, plant a seed, water it.',
      messageAge: 0,
      soldToday: null,
      totalHarvested: 0,
      totalEarned: 0,
      marketRequest: pick(rng, CROP_ORDER),
      festival: null,
      time: 0,
      droplets: [],
      floaters: [],
    };
    return state;
  }

  function say(text) {
    state.message = text;
    state.messageAge = 0;
  }

  function floater(plotIndex, text, color) {
    state.floaters.push({ plot: plotIndex, text, color, age: 0 });
  }

  function till(index) {
    const plot = state.plots[index];
    if (plot.tilled) return false;
    if (plot.weed) { say('Weeds! Clear them with compost first.'); return false; }
    plot.tilled = true;
    plot.flash = 1;
    say('Bed tilled — rich dark soil, ready for seeds.');
    return true;
  }

  function plant(index) {
    const plot = state.plots[index];
    const cropId = state.selectedCrop;
    if (!plot.tilled) { say('Till the bed with the hoe first.'); return false; }
    if (plot.weed) { say('Weeds! Clear them with compost first.'); return false; }
    if (plot.crop) { say('Something is already growing here.'); return false; }
    if (state.seeds[cropId] <= 0) { say(`Out of ${CROPS[cropId].name} seeds — buy more at the market stall.`); return false; }
    state.seeds[cropId] -= 1;
    plot.crop = cropId;
    plot.progress = 0;
    plot.stage = 1;
    plot.watered = false;
    plot.flash = 1;
    say(`${CROPS[cropId].name} seed planted. Water it so it grows.`);
    return true;
  }

  function water(index) {
    const plot = state.plots[index];
    if (!plot.crop) { say('Nothing planted here to water.'); return false; }
    if (plot.stage >= 4) { say('Already ripe — harvest it with the basket.'); return false; }
    if (plot.watered) { say('Already watered today.'); return false; }
    if (state.water <= 0) { say('Can is empty! Refill at the well.'); return false; }
    state.water -= 1;
    plot.watered = true;
    plot.flash = 1;
    state.droplets.push({ plot: index, age: 0 });
    say('Splish! Watered. It will grow overnight.');
    return true;
  }

  function harvestPlot(index) {
    const plot = state.plots[index];
    if (!plot.crop || plot.stage < 4) { say('Not ripe yet — wait for it to turn ready.'); return false; }
    const repeat = plot.lastCrop === plot.crop;
    const yieldCount = repeat ? 1 : 2;
    state.harvest[plot.crop] += yieldCount;
    state.totalHarvested += yieldCount;
    plot.fertility = Math.max(20, plot.fertility - 15);
    plot.lastCrop = plot.crop;
    plot.crop = null;
    plot.progress = 0;
    plot.stage = 0;
    plot.watered = false;
    plot.flash = 1;
    floater(index, `+${yieldCount}`, '#ffd23f');
    if (repeat) say('Same crop twice in this bed — rotation matters, only 1 grew. Plant something else next!');
    else say(`Harvested ${yieldCount}! Sold at dusk for coins.`);
    return true;
  }

  function compostPlot(index) {
    const plot = state.plots[index];
    if (plot.weed) {
      plot.weed = false;
      state.compost += 1;
      plot.flash = 1;
      say('Weeds pulled and composted! +1 compost.');
      return true;
    }
    if (state.compost <= 0) { say('No compost left — clear weeds to make more.'); return false; }
    if (!plot.tilled) { say('Till the bed first, then feed it compost.'); return false; }
    state.compost -= 1;
    plot.fertility = Math.min(100, plot.fertility + COMPOST_BOOST);
    plot.flash = 1;
    say(`Compost fed the soil. Fertility ${plot.fertility}%.`);
    return true;
  }

  function refillWater() {
    if (state.water >= MAX_WATER) { say('The can is already full.'); return false; }
    state.water = MAX_WATER;
    say('Can refilled at the well — cold and clear.');
    return true;
  }

  function buySeeds(cropId) {
    const cost = CROPS[cropId].seedPrice;
    if (state.coins < cost) { say(`Need ${cost} coins for ${CROPS[cropId].name} seeds.`); return false; }
    state.coins -= cost;
    state.seeds[cropId] += 1;
    say(`Bought 1 ${CROPS[cropId].name} seed for ${cost} coins.`);
    return true;
  }

  /** Use the selected tool on a plot. Returns true when something happened. */
  function useTool(index) {
    state.selectedPlot = index;
    switch (state.selectedTool) {
      case TOOL_HOE: return till(index);
      case TOOL_SEEDS: return plant(index);
      case TOOL_WATER: return water(index);
      case TOOL_HARVEST: return harvestPlot(index);
      case TOOL_COMPOST: return compostPlot(index);
      default: return false;
    }
  }

  /** Sell everything in the harvest basket; market day doubles the requested crop. */
  function sellHarvest() {
    let earned = 0;
    const lines = [];
    const market = isMarketDay(state);
    for (const id of CROP_ORDER) {
      const count = state.harvest[id];
      if (count <= 0) continue;
      let unit = priceOf(state, id);
      let bonus = '';
      if (market && id === state.marketRequest) {
        unit *= MARKET_BONUS;
        bonus = ' (market day x2!)';
      }
      earned += count * unit;
      lines.push(`${count}x ${CROPS[id].name} ${count * unit}c${bonus}`);
      state.harvest[id] = 0;
    }
    state.coins += earned;
    state.totalEarned += earned;
    state.soldToday = earned > 0 ? { earned, lines, market } : null;
    return earned;
  }

  function endDay() {
    if (state.festival) return false;
    // Watered crops grow; thirsty soil keeps them waiting.
    for (const plot of state.plots) {
      if (plot.crop && plot.watered) {
        plot.progress += plot.fertility < 30 ? 0.5 : 1;
        plot.stage = stageOf(plot);
      }
      plot.watered = false;
      // Weeds creep into empty tilled beds.
      if (plot.tilled && !plot.crop && !plot.weed && rng() < WEED_CHANCE_PER_DAY) plot.weed = true;
    }
    const earned = sellHarvest();
    if (state.day >= TOTAL_DAYS) {
      const score = state.coins + state.totalHarvested * 2;
      state.festival = {
        score, coins: state.coins, harvested: state.totalHarvested, earned: state.totalEarned,
      };
      say('The Harvest Festival begins!');
      return true;
    }
    state.day += 1;
    state.season = ['Spring', 'Summer', 'Autumn', 'Winter'][Math.floor((state.day - 1) / DAYS_PER_SEASON)];
    if (isMarketDay(state)) state.marketRequest = pick(rng, CROP_ORDER);
    if (earned > 0) say(`Dusk sales: +${earned} coins. Day ${state.day} — ${state.season}.`);
    else say(`Day ${state.day} — ${state.season}. Nothing sold yet; grow something!`);
    return true;
  }

  /** Small per-frame animation clock: droplets fall, floaters rise, messages fade. */
  function advance(dt) {
    state.time += dt;
    state.messageAge += dt;
    for (const d of state.droplets) d.age += dt;
    state.droplets = state.droplets.filter((d) => d.age < 0.7);
    for (const f of state.floaters) f.age += dt;
    state.floaters = state.floaters.filter((f) => f.age < 1.2);
    for (const plot of state.plots) plot.flash = Math.max(0, plot.flash - dt * 2);
  }

  reset();
  return {
    get state() { return state; },
    reset, till, plant, water, harvestPlot, compostPlot, refillWater, buySeeds,
    useTool, endDay, sellHarvest, priceOf: (id) => priceOf(state, id),
    isMarketDay: () => isMarketDay(state),
    advance, say, stageOf,
  };
}
