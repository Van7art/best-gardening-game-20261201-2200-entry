// Harvest Hollow — static configuration: canvas size, layout, crops, seasons, tools.
// Everything the world and the renderer agree on lives here, so tuning the game means
// editing this one file.
export const CANVAS_WIDTH = 1280;
export const CANVAS_HEIGHT = 720;

export const DAYS_PER_SEASON = 7;
export const SEASONS = ['Spring', 'Summer', 'Autumn', 'Winter'];
export const SEASON_COLORS = ['#7ec850', '#f2b705', '#e07b39', '#7fb3d5'];
export const TOTAL_DAYS = DAYS_PER_SEASON * SEASONS.length; // 28 days, one week per season

export const PLOT_COLS = 5;
export const PLOT_ROWS = 3;
export const PLOT_COUNT = PLOT_COLS * PLOT_ROWS;
export const PLOT_W = 110;
export const PLOT_H = 104;
export const PLOT_GAP = 10;
export const BEDS_X = 30;
export const BEDS_Y = 100;

// Garden landmarks (right side of the garden area).
export const WELL = { x: 660, y: 96, w: 240, h: 128 };
export const STALL = { x: 660, y: 244, w: 240, h: 150 };
export const COMPOST_BIN = { x: 660, y: 414, w: 240, h: 96 };
export const END_DAY_BUTTON = { x: 660, y: 530, w: 240, h: 64 };

// Sidebar (right of the garden).
export const SIDEBAR_X = 924;
export const SIDEBAR_W = 344;
export const CALENDAR_PANEL = { x: SIDEBAR_X, y: 64, w: SIDEBAR_W, h: 208 };
export const SEEDS_PANEL = { x: SIDEBAR_X, y: 282, w: SIDEBAR_W, h: 148 };
export const HARVEST_PANEL = { x: SIDEBAR_X, y: 440, w: SIDEBAR_W, h: 118 };
export const TOOLS_PANEL = { x: SIDEBAR_X, y: 568, w: SIDEBAR_W, h: 144 };

export const MAX_WATER = 10;
export const START_COINS = 20;
export const BEST_KEY = 'harvest-hollow-best';

// Growth stages shown on a plot: 0 bare soil, 1 seedling, 2 sprout, 3 mature, 4 ready.
export const STAGE_NAMES = ['Bare', 'Seedling', 'Sprout', 'Mature', 'Ready!'];

// Crops: daysToGrow counts watered days; price is the base market price in coins.
export const CROPS = {
  tomato: {
    id: 'tomato', name: 'Tomato', color: '#e23b2e', leaf: '#2f7d32',
    daysToGrow: 3, price: 12, seedPrice: 3, startSeeds: 6,
    bestSeason: 'Summer', worstSeason: 'Winter',
    draw: 'tomato',
  },
  carrot: {
    id: 'carrot', name: 'Carrot', color: '#f07f13', leaf: '#3d8b40',
    daysToGrow: 4, price: 16, seedPrice: 4, startSeeds: 6,
    bestSeason: 'Autumn', worstSeason: 'Spring',
    draw: 'carrot',
  },
  pumpkin: {
    id: 'pumpkin', name: 'Pumpkin', color: '#ef8f1a', leaf: '#2e7d32',
    daysToGrow: 6, price: 30, seedPrice: 6, startSeeds: 4,
    bestSeason: 'Autumn', worstSeason: 'Summer',
    draw: 'pumpkin',
  },
  sunflower: {
    id: 'sunflower', name: 'Sunflower', color: '#f7c948', leaf: '#4a7c2f',
    daysToGrow: 2, price: 8, seedPrice: 2, startSeeds: 8,
    bestSeason: 'Spring', worstSeason: 'Autumn',
    draw: 'sunflower',
  },
};
export const CROP_ORDER = ['tomato', 'carrot', 'pumpkin', 'sunflower'];

// Tools: keys 1-5. The watering can is tool 3 and is always drawn in the gardener's hand.
export const TOOLS = [
  { id: 'hoe', key: '1', name: 'Hoe', hint: 'Till soil' },
  { id: 'seeds', key: '2', name: 'Seeds', hint: 'Plant selected crop' },
  { id: 'water', key: '3', name: 'Water Can', hint: 'Water a plot' },
  { id: 'harvest', key: '4', name: 'Basket', hint: 'Harvest ripe crops' },
  { id: 'compost', key: '5', name: 'Compost', hint: 'Feed a plot / clear weeds' },
];

export const SEED_COST = { tomato: 3, carrot: 4, pumpkin: 6, sunflower: 2 };
export const COMPOST_BOOST = 25; // fertility points a scoop of compost restores
export const ROTATION_PENALTY = 0.5; // yield multiplier when the same crop repeats in a bed
export const MARKET_BONUS = 2; // market-day multiplier for the requested crop
export const WEED_CHANCE_PER_DAY = 0.12;
