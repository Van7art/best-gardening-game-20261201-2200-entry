// Harvest Hollow — renderer: every pixel is drawn on one canvas, no images.
// Warm high-contrast palette, big HUD text, crops recognisable at every stage.
import {
  CANVAS_WIDTH, CANVAS_HEIGHT, PLOT_COLS, PLOT_ROWS, PLOT_W, PLOT_H, PLOT_GAP,
  BEDS_X, BEDS_Y, WELL, STALL, COMPOST_BIN, END_DAY_BUTTON, SIDEBAR_X, SIDEBAR_W,
  CALENDAR_PANEL, SEEDS_PANEL, HARVEST_PANEL, TOOLS_PANEL, DAYS_PER_SEASON,
  SEASONS, SEASON_COLORS, CROPS, CROP_ORDER, TOOLS, MAX_WATER, TOTAL_DAYS,
  STAGE_NAMES,
} from './config.js';
import { stageOf } from './world.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_PAUSED = 'paused';
export const SCREEN_FESTIVAL = 'festival';

export function plotRect(col, row) {
  return {
    x: BEDS_X + col * (PLOT_W + PLOT_GAP),
    y: BEDS_Y + row * (PLOT_H + PLOT_GAP),
    w: PLOT_W,
    h: PLOT_H,
  };
}

export function plotIndexAt(x, y) {
  for (let row = 0; row < PLOT_ROWS; row += 1) {
    for (let col = 0; col < PLOT_COLS; col += 1) {
      const r = plotRect(col, row);
      if (x >= r.x && x < r.x + r.w && y >= r.y && y < r.y + r.h) return row * PLOT_COLS + col;
    }
  }
  return -1;
}

function inRect(x, y, r) {
  return x >= r.x && x < r.x + r.w && y >= r.y && y < r.y + r.h;
}

export function hitAt(x, y) {
  if (inRect(x, y, WELL)) return { kind: 'well' };
  if (inRect(x, y, STALL)) return { kind: 'stall' };
  if (inRect(x, y, COMPOST_BIN)) return { kind: 'compost' };
  if (inRect(x, y, END_DAY_BUTTON)) return { kind: 'endday' };
  const plot = plotIndexAt(x, y);
  if (plot >= 0) return { kind: 'plot', index: plot };
  return { kind: 'none' };
}

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function text(ctx, str, x, y, size, color, weight = 'bold', align = 'left') {
  ctx.fillStyle = color;
  ctx.font = `${weight} ${size}px Trebuchet MS, Verdana, sans-serif`;
  ctx.textAlign = align;
  ctx.textBaseline = 'middle';
  ctx.fillText(str, x, y);
}

function panel(ctx, r, fill, stroke = '#5b3a1e') {
  ctx.fillStyle = fill;
  roundRect(ctx, r.x, r.y, r.w, r.h, 12);
  ctx.fill();
  ctx.lineWidth = 3;
  ctx.strokeStyle = stroke;
  ctx.stroke();
}

/** Draw one crop at a growth stage, centred at (cx, cy) with size s. */
function drawCrop(ctx, cropId, stage, cx, cy, s, time) {
  const crop = CROPS[cropId];
  const sway = Math.sin(time * 2 + cx * 0.05) * (stage >= 3 ? 3 : 1);
  ctx.save();
  ctx.translate(cx + sway, cy);
  if (stage === 1) {
    // Seedling: two tiny leaves poking out of the soil.
    ctx.strokeStyle = crop.leaf;
    ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(-s * 0.18, -s * 0.22); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(s * 0.18, -s * 0.22); ctx.stroke();
    ctx.fillStyle = crop.leaf;
    ctx.beginPath(); ctx.ellipse(-s * 0.2, -s * 0.26, s * 0.14, s * 0.07, -0.5, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.ellipse(s * 0.2, -s * 0.26, s * 0.14, s * 0.07, 0.5, 0, Math.PI * 2); ctx.fill();
  } else if (stage === 2) {
    // Sprout: a short stem with a few leaves.
    ctx.strokeStyle = crop.leaf;
    ctx.lineWidth = 4;
    ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(0, -s * 0.45); ctx.stroke();
    ctx.fillStyle = crop.leaf;
    for (const dir of [-1, 1]) {
      ctx.beginPath(); ctx.ellipse(dir * s * 0.2, -s * 0.3, s * 0.2, s * 0.09, dir * 0.6, 0, Math.PI * 2); ctx.fill();
    }
    ctx.beginPath(); ctx.ellipse(0, -s * 0.5, s * 0.16, s * 0.08, 0, 0, Math.PI * 2); ctx.fill();
  } else if (stage === 3) {
    // Mature: full plant, fruit just forming.
    drawMaturePlant(ctx, cropId, s, false);
  } else {
    // Ready: full plant heavy with ripe fruit, plus a sparkle.
    drawMaturePlant(ctx, cropId, s, true);
    ctx.fillStyle = '#fff7ae';
    ctx.font = `bold ${Math.round(s * 0.35)}px Trebuchet MS, sans-serif`;
    ctx.textAlign = 'center';
    ctx.fillText('✦', s * 0.42, -s * 0.85);
  }
  ctx.restore();
}

function drawMaturePlant(ctx, cropId, s, ripe) {
  const crop = CROPS[cropId];
  if (cropId === 'sunflower') {
    ctx.strokeStyle = crop.leaf;
    ctx.lineWidth = 5;
    ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(0, -s * 0.85); ctx.stroke();
    ctx.fillStyle = crop.leaf;
    ctx.beginPath(); ctx.ellipse(-s * 0.22, -s * 0.4, s * 0.22, s * 0.1, -0.5, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.ellipse(s * 0.22, -s * 0.55, s * 0.22, s * 0.1, 0.5, 0, Math.PI * 2); ctx.fill();
    // Flower head: yellow petals around a brown centre.
    ctx.fillStyle = crop.color;
    for (let i = 0; i < 8; i += 1) {
      const a = (i / 8) * Math.PI * 2;
      ctx.beginPath();
      ctx.ellipse(Math.cos(a) * s * 0.28, -s * 0.95 + Math.sin(a) * s * 0.28, s * 0.16, s * 0.09, a, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.fillStyle = '#6b4423';
    ctx.beginPath(); ctx.arc(0, -s * 0.95, s * (ripe ? 0.3 : 0.2), 0, Math.PI * 2); ctx.fill();
    return;
  }
  if (cropId === 'carrot') {
    // Leafy green tops with orange shoulders showing above the soil.
    ctx.fillStyle = crop.leaf;
    for (const dx of [-0.22, 0, 0.22]) {
      ctx.beginPath(); ctx.ellipse(dx * s, -s * 0.42, s * 0.09, s * 0.3, dx * 0.5, 0, Math.PI * 2); ctx.fill();
    }
    ctx.fillStyle = crop.color;
    ctx.beginPath(); ctx.moveTo(-s * 0.18, -s * 0.08); ctx.lineTo(s * 0.18, -s * 0.08); ctx.lineTo(0, s * 0.22); ctx.closePath(); ctx.fill();
    if (ripe) {
      ctx.fillStyle = '#ffb347';
      ctx.beginPath(); ctx.arc(-s * 0.3, -s * 0.1, s * 0.1, 0, Math.PI * 2); ctx.fill();
    }
    return;
  }
  // Tomato / pumpkin: leafy bush with round fruit.
  ctx.fillStyle = crop.leaf;
  ctx.beginPath(); ctx.ellipse(0, -s * 0.3, s * 0.5, s * 0.32, 0, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.ellipse(-s * 0.3, -s * 0.18, s * 0.3, s * 0.2, -0.4, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.ellipse(s * 0.3, -s * 0.18, s * 0.3, s * 0.2, 0.4, 0, Math.PI * 2); ctx.fill();
  const fruitR = cropId === 'pumpkin' ? s * 0.42 : s * 0.2;
  const fruitY = cropId === 'pumpkin' ? -s * 0.05 : -s * 0.28;
  const fruitCount = ripe ? (cropId === 'pumpkin' ? 1 : 3) : 1;
  ctx.fillStyle = ripe ? crop.color : '#7fae4c';
  for (let i = 0; i < fruitCount; i += 1) {
    const fx = (i - (fruitCount - 1) / 2) * s * 0.34;
    ctx.beginPath(); ctx.arc(fx, fruitY + (i % 2) * s * 0.12, fruitR * (ripe ? 1 : 0.6), 0, Math.PI * 2); ctx.fill();
    if (cropId === 'pumpkin') {
      ctx.strokeStyle = '#b25e00';
      ctx.lineWidth = 2;
      ctx.beginPath(); ctx.moveTo(fx, fruitY - fruitR); ctx.lineTo(fx, fruitY + fruitR); ctx.stroke();
    }
  }
}

/** The gardener, standing on the path below the beds, watering can in hand. */
function drawGardener(ctx, state, time) {
  const plot = state.plots[state.selectedPlot] || state.plots[0];
  const col = state.selectedPlot % 5;
  const gx = Math.max(90, Math.min(560, BEDS_X + col * (PLOT_W + PLOT_GAP) + PLOT_W / 2));
  const gy = 620;
  const bob = Math.sin(time * 3) * 1.5;
  ctx.save();
  ctx.translate(gx, gy + bob);
  // Shadow.
  ctx.fillStyle = 'rgba(0,0,0,0.18)';
  ctx.beginPath(); ctx.ellipse(0, 26, 34, 8, 0, 0, Math.PI * 2); ctx.fill();
  // Legs (overalls).
  ctx.fillStyle = '#3b5bdb';
  ctx.fillRect(-14, 0, 12, 26);
  ctx.fillRect(2, 0, 12, 26);
  // Body (shirt + overalls bib).
  ctx.fillStyle = '#e8590c';
  roundRect(ctx, -18, -34, 36, 36, 8); ctx.fill();
  ctx.fillStyle = '#3b5bdb';
  ctx.fillRect(-12, -34, 24, 18);
  // Head + straw hat.
  ctx.fillStyle = '#f2c89b';
  ctx.beginPath(); ctx.arc(0, -46, 13, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#f7c948';
  ctx.beginPath(); ctx.ellipse(0, -54, 22, 6, 0, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.arc(0, -56, 12, Math.PI, 0); ctx.fill();
  // Arm holding the watering can out to the right.
  ctx.strokeStyle = '#e8590c';
  ctx.lineWidth = 7;
  ctx.beginPath(); ctx.moveTo(14, -28); ctx.lineTo(30, -18); ctx.stroke();
  // The watering can: green body, spout tilted down, handle.
  ctx.fillStyle = '#2f9e44';
  roundRect(ctx, 28, -30, 30, 20, 6); ctx.fill();
  ctx.fillStyle = '#237032';
  ctx.fillRect(28, -30, 30, 6);
  ctx.strokeStyle = '#2f9e44';
  ctx.lineWidth = 5;
  ctx.beginPath(); ctx.moveTo(58, -24); ctx.lineTo(72, -8); ctx.stroke();
  ctx.fillStyle = '#2f9e44';
  ctx.beginPath(); ctx.arc(73, -6, 5, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = '#237032';
  ctx.lineWidth = 3;
  ctx.beginPath(); ctx.arc(43, -32, 9, Math.PI, 0); ctx.stroke();
  // Droplets falling from the spout when watering is the tool (or just watered).
  if (state.selectedTool === 'water' || plot.flash > 0.3) {
    ctx.fillStyle = '#4dabf7';
    for (let i = 0; i < 3; i += 1) {
      const dy = ((time * 60 + i * 14) % 30);
      ctx.beginPath(); ctx.arc(74 + i * 3, 2 + dy, 3, 0, Math.PI * 2); ctx.fill();
    }
  }
  ctx.restore();
  text(ctx, 'You', gx, gy + 44, 13, '#5b3a1e');
}

function drawWell(ctx, state, hover) {
  panel(ctx, WELL, '#f8f0dc', hover === 'well' ? '#e8590c' : '#5b3a1e');
  text(ctx, '💧 THE WELL', WELL.x + 14, WELL.y + 20, 16, '#5b3a1e');
  // Stone well: grey blocks, wooden roof, rope + bucket.
  ctx.fillStyle = '#868e96';
  ctx.fillRect(WELL.x + 60, WELL.y + 52, 120, 52);
  ctx.fillStyle = '#6c757d';
  for (let i = 0; i < 3; i += 1) ctx.fillRect(WELL.x + 60 + i * 42, WELL.y + 52, 3, 52);
  ctx.fillStyle = '#8d5a2b';
  ctx.beginPath(); ctx.moveTo(WELL.x + 40, WELL.y + 54); ctx.lineTo(WELL.x + 120, WELL.y + 26); ctx.lineTo(WELL.x + 200, WELL.y + 54); ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#5b3a1e';
  ctx.fillRect(WELL.x + 52, WELL.y + 52, 8, 52);
  ctx.fillRect(WELL.x + 180, WELL.y + 52, 8, 52);
  ctx.fillStyle = '#495057';
  ctx.beginPath(); ctx.arc(WELL.x + 120, WELL.y + 78, 26, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#339af0';
  ctx.beginPath(); ctx.arc(WELL.x + 120, WELL.y + 78, 19, 0, Math.PI * 2); ctx.fill();
  text(ctx, state.water >= MAX_WATER ? 'Can is full — click to refill' : 'Click to refill your can', WELL.x + 120, WELL.y + 116, 13, '#5b3a1e', 'bold', 'center');
}

function drawStall(ctx, state, hover) {
  panel(ctx, STALL, '#fff3bf', hover === 'stall' ? '#e8590c' : '#5b3a1e');
  // Striped awning.
  for (let i = 0; i < 6; i += 1) {
    ctx.fillStyle = i % 2 === 0 ? '#e03131' : '#fff5f5';
    ctx.fillRect(STALL.x + 8 + i * 37, STALL.y + 8, 37, 26);
  }
  ctx.fillStyle = '#8d5a2b';
  ctx.fillRect(STALL.x + 8, STALL.y + 34, 224, 6);
  text(ctx, 'MARKET STALL', STALL.x + 120, STALL.y + 58, 17, '#5b3a1e', 'bold', 'center');
  // Produce on the counter.
  const items = ['tomato', 'carrot', 'pumpkin', 'sunflower'];
  items.forEach((id, i) => {
    drawCrop(ctx, id, 4, STALL.x + 40 + i * 52, STALL.y + 108, 16, state.time);
  });
  ctx.fillStyle = '#8d5a2b';
  ctx.fillRect(STALL.x + 14, STALL.y + 118, 212, 8);
  const req = CROPS[state.marketRequest];
  if (state.day % DAYS_PER_SEASON === 0) {
    text(ctx, `MARKET DAY! ${req.name} pays x2`, STALL.x + 120, STALL.y + 140, 13, '#c92a2a', 'bold', 'center');
  } else {
    text(ctx, `Next market day ${DAYS_PER_SEASON - (state.day % DAYS_PER_SEASON)}d: ${req.name} x2`, STALL.x + 120, STALL.y + 140, 13, '#5b3a1e', 'bold', 'center');
  }
}

function drawCompost(ctx, state, hover) {
  panel(ctx, COMPOST_BIN, '#e9d8a6', hover === 'compost' ? '#e8590c' : '#5b3a1e');
  text(ctx, 'COMPOST BIN', COMPOST_BIN.x + 14, COMPOST_BIN.y + 20, 15, '#5b3a1e');
  ctx.fillStyle = '#6b4423';
  roundRect(ctx, COMPOST_BIN.x + 16, COMPOST_BIN.y + 34, 90, 48, 6); ctx.fill();
  ctx.fillStyle = '#8d5a2b';
  ctx.fillRect(COMPOST_BIN.x + 16, COMPOST_BIN.y + 34, 90, 10);
  ctx.fillStyle = '#2f7d32';
  ctx.beginPath(); ctx.ellipse(COMPOST_BIN.x + 50, COMPOST_BIN.y + 30, 18, 8, -0.3, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.ellipse(COMPOST_BIN.x + 78, COMPOST_BIN.y + 28, 14, 7, 0.3, 0, Math.PI * 2); ctx.fill();
  text(ctx, `Compost: ${state.compost}`, COMPOST_BIN.x + 130, COMPOST_BIN.y + 48, 18, '#5b3a1e');
  text(ctx, 'Feed a bed, clear weeds', COMPOST_BIN.x + 130, COMPOST_BIN.y + 72, 12, '#7a5a3a');
}

function drawCalendar(ctx, state) {
  panel(ctx, CALENDAR_PANEL, '#fffdf5');
  text(ctx, 'SEASON CALENDAR', CALENDAR_PANEL.x + 14, CALENDAR_PANEL.y + 20, 16, '#5b3a1e');
  const gridX = CALENDAR_PANEL.x + 84;
  const gridY = CALENDAR_PANEL.y + 34;
  const cellW = 34;
  const cellH = 36;
  SEASONS.forEach((season, s) => {
    const y = gridY + s * cellH + cellH / 2;
    ctx.fillStyle = SEASON_COLORS[s];
    roundRect(ctx, CALENDAR_PANEL.x + 12, y - 13, 62, 26, 6); ctx.fill();
    text(ctx, season, CALENDAR_PANEL.x + 43, y, 12, '#ffffff', 'bold', 'center');
    for (let d = 0; d < DAYS_PER_SEASON; d += 1) {
      const dayNum = s * DAYS_PER_SEASON + d + 1;
      const cx = gridX + d * cellW;
      const cy = gridY + s * cellH;
      const isToday = dayNum === state.day;
      const isMarket = dayNum % DAYS_PER_SEASON === 0;
      ctx.fillStyle = isToday ? '#ffd43b' : isMarket ? '#ffe8cc' : '#f1f3f5';
      roundRect(ctx, cx + 2, cy + 2, cellW - 4, cellH - 4, 5); ctx.fill();
      if (isToday) {
        ctx.lineWidth = 3; ctx.strokeStyle = '#e8590c';
        roundRect(ctx, cx + 2, cy + 2, cellW - 4, cellH - 4, 5); ctx.stroke();
      }
      text(ctx, String(dayNum), cx + cellW / 2, cy + cellH / 2 - (isMarket ? 4 : 0), 13, '#343a40', 'bold', 'center');
      if (isMarket) text(ctx, '★', cx + cellW / 2, cy + cellH - 9, 10, '#e8590c', 'bold', 'center');
    }
  });
  text(ctx, '★ = market day  •  gold = today', CALENDAR_PANEL.x + 14, CALENDAR_PANEL.y + 192, 12, '#7a5a3a');
}

function drawSeedsPanel(ctx, state, hoverCrop) {
  panel(ctx, SEEDS_PANEL, '#fffdf5');
  text(ctx, 'SEED INVENTORY  (click a crop to plant it)', SEEDS_PANEL.x + 14, SEEDS_PANEL.y + 20, 14, '#5b3a1e');
  CROP_ORDER.forEach((id, i) => {
    const crop = CROPS[id];
    const y = SEEDS_PANEL.y + 40 + i * 27;
    const selected = state.selectedCrop === id;
    if (selected) {
      ctx.fillStyle = '#fff3bf';
      roundRect(ctx, SEEDS_PANEL.x + 8, y - 12, SEEDS_PANEL.w - 16, 25, 6); ctx.fill();
      ctx.lineWidth = 2; ctx.strokeStyle = '#e8590c';
      roundRect(ctx, SEEDS_PANEL.x + 8, y - 12, SEEDS_PANEL.w - 16, 25, 6); ctx.stroke();
    }
    drawCrop(ctx, id, 4, SEEDS_PANEL.x + 28, y + 2, 11, state.time);
    text(ctx, crop.name, SEEDS_PANEL.x + 48, y, 15, '#343a40');
    text(ctx, `x${state.seeds[id]} seeds`, SEEDS_PANEL.x + 168, y, 15, state.seeds[id] > 0 ? '#2f7d32' : '#c92a2a');
    text(ctx, `${crop.seedPrice}c / seed`, SEEDS_PANEL.x + 258, y, 13, '#7a5a3a');
    if (hoverCrop === id) text(ctx, 'click: buy 1', SEEDS_PANEL.x + 258, y + 13, 10, '#e8590c');
  });
}

function drawHarvestPanel(ctx, state) {
  panel(ctx, HARVEST_PANEL, '#fffdf5');
  text(ctx, 'HARVEST BASKET  —  sold at dusk', HARVEST_PANEL.x + 14, HARVEST_PANEL.y + 20, 14, '#5b3a1e');
  CROP_ORDER.forEach((id, i) => {
    const crop = CROPS[id];
    const y = HARVEST_PANEL.y + 44 + i * 19;
    const count = state.harvest[id];
    drawCrop(ctx, id, 4, HARVEST_PANEL.x + 24, y, 9, state.time);
    text(ctx, crop.name, HARVEST_PANEL.x + 42, y, 14, '#343a40');
    text(ctx, `x${count}`, HARVEST_PANEL.x + 150, y, 14, count > 0 ? '#2f7d32' : '#868e96');
    const unit = (() => {
      const base = crop.price;
      const mult = crop.bestSeason === state.season ? 1.5 : crop.worstSeason === state.season ? 0.5 : 1;
      const market = state.day % DAYS_PER_SEASON === 0 && id === state.marketRequest ? 2 : 1;
      return Math.max(1, Math.round(base * mult)) * market;
    })();
    text(ctx, `${unit}c each${state.day % DAYS_PER_SEASON === 0 && id === state.marketRequest ? '  ★x2' : ''}`, HARVEST_PANEL.x + 200, y, 13, '#7a5a3a');
  });
  // (When the basket is empty the rows above already show x0 for every crop.)
}

function drawToolsPanel(ctx, state) {
  panel(ctx, TOOLS_PANEL, '#fffdf5');
  text(ctx, 'TOOLS  (keys 1–5, Space = use, Esc = pause)', TOOLS_PANEL.x + 14, TOOLS_PANEL.y + 20, 13, '#5b3a1e');
  const bw = 62;
  TOOLS.forEach((tool, i) => {
    const x = TOOLS_PANEL.x + 10 + i * (bw + 5);
    const y = TOOLS_PANEL.y + 36;
    const selected = state.selectedTool === tool.id;
    ctx.fillStyle = selected ? '#ffd43b' : '#f1f3f5';
    roundRect(ctx, x, y, bw, 88, 8); ctx.fill();
    ctx.lineWidth = selected ? 3 : 2;
    ctx.strokeStyle = selected ? '#e8590c' : '#adb5bd';
    roundRect(ctx, x, y, bw, 88, 8); ctx.stroke();
    text(ctx, tool.key, x + bw / 2, y + 12, 12, '#868e96', 'bold', 'center');
    // Tiny tool icons.
    ctx.save();
    ctx.translate(x + bw / 2, y + 44);
    if (tool.id === 'hoe') {
      ctx.strokeStyle = '#5b3a1e'; ctx.lineWidth = 4;
      ctx.beginPath(); ctx.moveTo(0, 12); ctx.lineTo(0, -10); ctx.stroke();
      ctx.fillStyle = '#868e96';
      ctx.beginPath(); ctx.moveTo(-10, -8); ctx.lineTo(10, -8); ctx.lineTo(6, -16); ctx.lineTo(-6, -16); ctx.closePath(); ctx.fill();
    } else if (tool.id === 'seeds') {
      ctx.fillStyle = '#2f7d32';
      for (let k = 0; k < 3; k += 1) { ctx.beginPath(); ctx.arc(-10 + k * 10, 4 - (k % 2) * 8, 5, 0, Math.PI * 2); ctx.fill(); }
    } else if (tool.id === 'water') {
      ctx.fillStyle = '#2f9e44'; roundRect(ctx, -13, -8, 26, 16, 4); ctx.fill();
      ctx.fillStyle = '#4dabf7';
      ctx.beginPath(); ctx.arc(-16, 12, 3, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.arc(-10, 16, 3, 0, Math.PI * 2); ctx.fill();
    } else if (tool.id === 'harvest') {
      ctx.fillStyle = '#e03131'; ctx.beginPath(); ctx.arc(-6, -2, 7, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#f07f13'; ctx.beginPath(); ctx.arc(7, 2, 7, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#2f7d32'; ctx.beginPath(); ctx.ellipse(0, -8, 10, 4, 0, 0, Math.PI * 2); ctx.fill();
    } else {
      ctx.fillStyle = '#6b4423'; roundRect(ctx, -12, -10, 24, 20, 3); ctx.fill();
      ctx.fillStyle = '#2f7d32'; ctx.beginPath(); ctx.ellipse(0, -12, 10, 5, 0, 0, Math.PI * 2); ctx.fill();
    }
    ctx.restore();
    text(ctx, tool.name, x + bw / 2, y + 76, 11, '#343a40', 'bold', 'center');
  });
}

function drawBeds(ctx, state, hoverPlot) {
  for (let row = 0; row < PLOT_ROWS; row += 1) {
    for (let col = 0; col < PLOT_COLS; col += 1) {
      const index = row * PLOT_COLS + col;
      const plot = state.plots[index];
      const r = plotRect(col, row);
      const stage = stageOf(plot);
      let soil = '#8d6e4a';
      if (plot.tilled) soil = plot.watered ? '#5d4126' : '#7a5230';
      if (plot.fertility < 30) soil = '#9c8a76';
      ctx.fillStyle = soil;
      roundRect(ctx, r.x, r.y, r.w, r.h, 10); ctx.fill();
      ctx.lineWidth = 3;
      ctx.strokeStyle = plot.flash > 0.4 ? '#ffd43b' : (state.selectedPlot === index ? '#e8590c' : '#5b3a1e');
      if (state.selectedPlot === index || hoverPlot === index) { ctx.lineWidth = 4; }
      roundRect(ctx, r.x, r.y, r.w, r.h, 10); ctx.stroke();
      // Furrows on tilled soil.
      if (plot.tilled) {
        ctx.strokeStyle = 'rgba(0,0,0,0.18)';
        ctx.lineWidth = 3;
        for (let f = 1; f < 4; f += 1) {
          ctx.beginPath(); ctx.moveTo(r.x + 8, r.y + (f * r.h) / 4); ctx.lineTo(r.x + r.w - 8, r.y + (f * r.h) / 4); ctx.stroke();
        }
      }
      if (plot.weed) {
        ctx.strokeStyle = '#2f7d32';
        ctx.lineWidth = 3;
        for (const dx of [-24, 0, 24]) {
          ctx.beginPath(); ctx.moveTo(r.x + r.w / 2 + dx, r.y + r.h - 18);
          ctx.lineTo(r.x + r.w / 2 + dx - 8, r.y + r.h - 44);
          ctx.moveTo(r.x + r.w / 2 + dx, r.y + r.h - 18);
          ctx.lineTo(r.x + r.w / 2 + dx + 8, r.y + r.h - 44);
          ctx.stroke();
        }
        text(ctx, 'WEEDS', r.x + r.w / 2, r.y + 16, 12, '#d9480f', 'bold', 'center');
      } else if (plot.crop) {
        drawCrop(ctx, plot.crop, stage, r.x + r.w / 2, r.y + r.h - 22, 34, state.time);
        if (stage === 4) {
          ctx.fillStyle = '#ffd43b';
          roundRect(ctx, r.x + r.w / 2 - 34, r.y + 6, 68, 20, 9); ctx.fill();
          text(ctx, 'READY!', r.x + r.w / 2, r.y + 17, 12, '#5b3a1e', 'bold', 'center');
        } else {
          text(ctx, STAGE_NAMES[stage], r.x + r.w / 2, r.y + 14, 11, 'rgba(255,255,255,0.85)', 'bold', 'center');
        }
        if (plot.watered) {
          ctx.fillStyle = '#4dabf7';
          ctx.beginPath(); ctx.arc(r.x + r.w - 14, r.y + 16, 6, 0, Math.PI * 2); ctx.fill();
          text(ctx, '💧', r.x + r.w - 14, r.y + 16, 9, '#fff', 'bold', 'center');
        }
        if (plot.fertility < 30) text(ctx, 'poor soil', r.x + r.w / 2, r.y + r.h - 6, 10, '#ffd43b', 'bold', 'center');
      } else if (plot.tilled) {
        text(ctx, 'tilled', r.x + r.w / 2, r.y + r.h / 2, 13, 'rgba(255,255,255,0.6)', 'bold', 'center');
      } else {
        text(ctx, 'grass', r.x + r.w / 2, r.y + r.h / 2, 13, 'rgba(255,255,255,0.55)', 'bold', 'center');
      }
    }
  }
  // Water droplets falling on just-watered plots.
  for (const d of state.droplets) {
    const col = d.plot % PLOT_COLS;
    const row = Math.floor(d.plot / PLOT_COLS);
    const r = plotRect(col, row);
    ctx.fillStyle = `rgba(77,171,247,${1 - d.age / 0.7})`;
    for (let i = 0; i < 4; i += 1) {
      ctx.beginPath(); ctx.arc(r.x + 20 + i * 22, r.y + 20 + d.age * 90, 4, 0, Math.PI * 2); ctx.fill();
    }
  }
  // Floating +N labels.
  for (const f of state.floaters) {
    const col = f.plot % PLOT_COLS;
    const row = Math.floor(f.plot / PLOT_COLS);
    const r = plotRect(col, row);
    ctx.globalAlpha = 1 - f.age / 1.2;
    text(ctx, f.text, r.x + r.w / 2, r.y + 30 - f.age * 30, 20, f.color, 'bold', 'center');
    ctx.globalAlpha = 1;
  }
}

function drawHeader(ctx, state) {
  ctx.fillStyle = '#2f7d32';
  ctx.fillRect(0, 0, CANVAS_WIDTH, 56);
  ctx.fillStyle = '#ffd43b';
  ctx.fillRect(0, 56, CANVAS_WIDTH, 4);
  text(ctx, 'HARVEST HOLLOW', 24, 29, 26, '#ffffff');
  text(ctx, 'a village-market garden', 306, 31, 14, '#d3f9d8');
  const seasonColor = SEASON_COLORS[SEASONS.indexOf(state.season)];
  ctx.fillStyle = seasonColor;
  roundRect(ctx, 500, 12, 150, 32, 16); ctx.fill();
  text(ctx, `${state.season}  •  Day ${state.day}/${TOTAL_DAYS}`, 575, 29, 15, '#ffffff', 'bold', 'center');
  text(ctx, `🪙 ${state.coins} coins`, 700, 29, 18, '#ffd43b');
  text(ctx, `💧 ${state.water}/${MAX_WATER}`, 850, 29, 18, '#a5d8ff');
  text(ctx, `Score ${state.coins + state.totalHarvested * 2}`, 1000, 29, 18, '#ffffff');
  if (state.day % DAYS_PER_SEASON === 0) {
    ctx.fillStyle = '#e03131';
    roundRect(ctx, 1130, 12, 130, 32, 16); ctx.fill();
    text(ctx, 'MARKET DAY!', 1195, 29, 15, '#ffffff', 'bold', 'center');
  }
}

function drawEndDayButton(ctx, state, hover) {
  const hot = hover === 'endday';
  ctx.fillStyle = hot ? '#f08c00' : '#e8590c';
  roundRect(ctx, END_DAY_BUTTON.x, END_DAY_BUTTON.y, END_DAY_BUTTON.w, END_DAY_BUTTON.h, 12); ctx.fill();
  ctx.lineWidth = 3; ctx.strokeStyle = '#7f1d1d';
  roundRect(ctx, END_DAY_BUTTON.x, END_DAY_BUTTON.y, END_DAY_BUTTON.w, END_DAY_BUTTON.h, 12); ctx.stroke();
  text(ctx, '🌙  END DAY  (Enter)', END_DAY_BUTTON.x + END_DAY_BUTTON.w / 2, END_DAY_BUTTON.y + 26, 18, '#ffffff', 'bold', 'center');
  text(ctx, 'crops grow • basket sells', END_DAY_BUTTON.x + END_DAY_BUTTON.w / 2, END_DAY_BUTTON.y + 48, 12, '#ffe8cc', 'bold', 'center');
  if (state.soldToday) {
    text(ctx, `Sold yesterday: +${state.soldToday.earned}c`, END_DAY_BUTTON.x + END_DAY_BUTTON.w / 2, END_DAY_BUTTON.y + 82, 12, '#2f7d32', 'bold', 'center');
  }
}

function drawMessageBar(ctx, state) {
  ctx.fillStyle = 'rgba(43, 24, 8, 0.85)';
  roundRect(ctx, 24, 684, CANVAS_WIDTH - 48, 28, 14); ctx.fill();
  const msg = state.messageAge > 8 ? 'Click a bed, pick a tool, grow something lovely.' : state.message;
  text(ctx, msg, CANVAS_WIDTH / 2, 699, 14, '#fff3bf', 'bold', 'center');
}

function drawTitle(ctx, state) {
  ctx.fillStyle = 'rgba(20, 40, 16, 0.55)';
  ctx.fillRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);
  panel(ctx, { x: 290, y: 130, w: 700, h: 440 }, '#fffdf5', '#2f7d32');
  text(ctx, 'HARVEST HOLLOW', 640, 190, 52, '#2f7d32', 'bold', 'center');
  text(ctx, 'Grow a village garden through four seasons', 640, 232, 19, '#5b3a1e', 'bold', 'center');
  text(ctx, 'Till beds • Plant seeds • Water • Harvest • Sell at market', 640, 268, 16, '#7a5a3a', 'bold', 'center');
  text(ctx, 'Beware: same crop twice in a bed grows half as much.', 640, 296, 15, '#c92a2a', 'bold', 'center');
  text(ctx, 'Rotate crops, feed the soil, mind the seasons.', 640, 320, 15, '#2f7d32', 'bold', 'center');
  ctx.fillStyle = '#ffd43b';
  roundRect(ctx, 440, 350, 400, 56, 12); ctx.fill();
  text(ctx, 'CLICK or press SPACE to play', 640, 379, 20, '#5b3a1e', 'bold', 'center');
  text(ctx, 'Mouse: pick tools & beds  •  1–5: tools  •  Space: use tool', 640, 440, 14, '#7a5a3a', 'bold', 'center');
  text(ctx, 'Enter: end the day  •  Esc: pause  •  R: refill at the well', 640, 466, 14, '#7a5a3a', 'bold', 'center');
  text(ctx, 'An original game — all art drawn in code, all sounds synthesized.', 640, 520, 13, '#868e96', 'bold', 'center');
}

function drawPaused(ctx) {
  ctx.fillStyle = 'rgba(20, 40, 16, 0.6)';
  ctx.fillRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);
  panel(ctx, { x: 440, y: 260, w: 400, h: 160 }, '#fffdf5');
  text(ctx, 'PAUSED', 640, 310, 36, '#2f7d32', 'bold', 'center');
  text(ctx, 'Press Esc or click to keep gardening', 640, 356, 16, '#5b3a1e', 'bold', 'center');
}

function drawFestival(ctx, state) {
  const f = state.festival;
  ctx.fillStyle = 'rgba(60, 30, 5, 0.6)';
  ctx.fillRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);
  panel(ctx, { x: 340, y: 110, w: 600, h: 480 }, '#fffdf5', '#e8590c');
  text(ctx, '🎉  HARVEST FESTIVAL!  🎉', 640, 160, 38, '#e8590c', 'bold', 'center');
  text(ctx, 'Four seasons of growing — the village feasts tonight.', 640, 200, 17, '#5b3a1e', 'bold', 'center');
  const rows = [
    ['Coins in your purse', `${f.coins}`],
    ['Produce harvested', `${f.harvested}`],
    ['Coins earned all season', `${f.earned}`],
    ['Days gardened', `${TOTAL_DAYS}`],
  ];
  rows.forEach(([label, value], i) => {
    const y = 250 + i * 40;
    text(ctx, label, 420, y, 18, '#343a40');
    text(ctx, value, 860, y, 18, '#2f7d32', 'bold', 'right');
  });
  ctx.fillStyle = '#ffd43b';
  roundRect(ctx, 440, 420, 400, 64, 12); ctx.fill();
  text(ctx, `FINAL SCORE: ${f.score}`, 640, 453, 28, '#5b3a1e', 'bold', 'center');
  text(ctx, 'Click or press Space to play again', 640, 520, 16, '#7a5a3a', 'bold', 'center');
  text(ctx, 'Score = coins + 2 per harvested crop', 640, 550, 13, '#868e96', 'bold', 'center');
}

export function createRenderer(canvas) {
  const ctx = canvas.getContext('2d');
  const hover = { plot: -1, kind: 'none', crop: null };

  function drawBackground(state) {
    // Warm sky and grass.
    const sky = ctx.createLinearGradient(0, 0, 0, CANVAS_HEIGHT);
    sky.addColorStop(0, '#ffe8a3');
    sky.addColorStop(0.35, '#f7e6b0');
    sky.addColorStop(1, '#cfe8a8');
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);
    ctx.fillStyle = '#8bc34a';
    ctx.fillRect(0, 60, CANVAS_WIDTH, CANVAS_HEIGHT - 60);
    // Garden path and dirt patch under the beds.
    ctx.fillStyle = '#d9b380';
    roundRect(ctx, 14, 84, 620, 360, 16); ctx.fill();
    ctx.fillStyle = '#e8c795';
    ctx.fillRect(640, 84, 280, 580);
    // A few flowers and pebbles for charm.
    for (let i = 0; i < 12; i += 1) {
      const fx = 30 + ((i * 97) % 600);
      const fy = 460 + ((i * 53) % 200);
      ctx.fillStyle = ['#ff6b9d', '#ffd43b', '#ffffff'][i % 3];
      ctx.beginPath(); ctx.arc(fx, fy, 5, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#2f7d32';
      ctx.beginPath(); ctx.arc(fx, fy + 8, 3, 0, Math.PI * 2); ctx.fill();
    }
    void state;
  }

  function draw(state, screen, best) {
    ctx.clearRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);
    drawBackground(state);
    drawHeader(ctx, state);
    drawBeds(ctx, state, hover.plot);
    drawGardener(ctx, state, state.time);
    drawWell(ctx, state, hover.kind);
    drawStall(ctx, state, hover.kind);
    drawCompost(ctx, state, hover.kind);
    drawEndDayButton(ctx, state, hover.kind);
    drawCalendar(ctx, state);
    drawSeedsPanel(ctx, state, hover.crop);
    drawHarvestPanel(ctx, state);
    drawToolsPanel(ctx, state);
    drawMessageBar(ctx, state);
    if (screen === SCREEN_TITLE) drawTitle(ctx, state);
    else if (screen === SCREEN_PAUSED) drawPaused(ctx);
    else if (screen === SCREEN_FESTIVAL) drawFestival(ctx, state);
    if (best > 0 && screen === SCREEN_PLAY) {
      text(ctx, `Best score: ${best}`, CANVAS_WIDTH - 24, 700, 12, '#ffffff', 'bold', 'right');
    }
  }

  return { draw, hover };
}
