// Harvest Hollow — input: mouse (pick tools, beds, well, stall, buttons) and
// keyboard (1-5 tools, Space use tool, Enter end day, Esc pause, R refill).
import { TOOLS, CROP_ORDER, CROPS, SEEDS_PANEL } from './config.js';
import { plotIndexAt, hitAt } from './render.js';

export const ACTION_CONFIRM = 1;
export const ACTION_PAUSE = 2;
export const ACTION_END_DAY = 4;
export const ACTION_REFILL = 8;

function canvasPoint(canvas, event) {
  const rect = canvas.getBoundingClientRect();
  return {
    x: ((event.clientX - rect.left) / rect.width) * canvas.width,
    y: ((event.clientY - rect.top) / rect.height) * canvas.height,
  };
}

function seedRowAt(x, y) {
  // One row per crop inside the seeds panel; returns the crop id or null.
  if (x < SEEDS_PANEL.x || x >= SEEDS_PANEL.x + SEEDS_PANEL.w) return null;
  const rel = y - (SEEDS_PANEL.y + 28);
  if (rel < 0) return null;
  const index = Math.floor(rel / 27);
  return index >= 0 && index < CROP_ORDER.length ? CROP_ORDER[index] : null;
}

export function createInput(canvas, world, renderer) {
  let actions = 0;
  let click = null;
  const state = world.state;

  canvas.addEventListener('mousemove', (event) => {
    const p = canvasPoint(canvas, event);
    const plot = plotIndexAt(p.x, p.y);
    renderer.hover.plot = plot;
    renderer.hover.kind = hitAt(p.x, p.y).kind;
    renderer.hover.crop = seedRowAt(p.x, p.y);
    if (plot >= 0) state.selectedPlot = plot;
  });

  canvas.addEventListener('click', (event) => {
    click = canvasPoint(canvas, event);
  });

  window.addEventListener('keydown', (event) => {
    if (event.repeat) return;
    const tool = TOOLS.find((t) => t.key === event.key);
    if (tool) {
      state.selectedTool = tool.id;
      state.message = `${tool.name} — ${tool.hint}.`;
      state.messageAge = 0;
      return;
    }
    switch (event.key) {
      case ' ':
        event.preventDefault();
        actions |= ACTION_CONFIRM;
        break;
      case 'Escape':
        actions |= ACTION_PAUSE;
        break;
      case 'Enter':
        actions |= ACTION_END_DAY;
        break;
      case 'r':
      case 'R':
        actions |= ACTION_REFILL;
        break;
      default:
        break;
    }
  });

  return {
    /** Drain the queued actions (bit flags). */
    takeActions() {
      const taken = actions;
      actions = 0;
      return taken;
    },
    /** Drain a mouse click, already converted to canvas coordinates. */
    takeClick() {
      const taken = click;
      click = null;
      return taken;
    },
    /** The crop row the mouse is over in the seed panel, or null. */
    seedRowAt,
  };
}

/** What a click at canvas point `p` does in the play screen. */
export function handleClick(world, p) {
  const state = world.state;
  const crop = seedRowAt(p.x, p.y);
  if (crop) {
    if (state.selectedCrop === crop) {
      // Second click on the same crop buys one more seed.
      world.buySeeds(crop);
    } else {
      state.selectedCrop = crop;
      state.selectedTool = 'seeds';
      state.message = `${CROPS[crop].name} selected — click a tilled bed to plant.`;
      state.messageAge = 0;
    }
    return 'seed';
  }
  const hit = hitAt(p.x, p.y);
  switch (hit.kind) {
    case 'well':
      world.refillWater();
      return 'well';
    case 'stall':
      state.message = `Market: ${CROPS[state.marketRequest].name} pays double on market day (day ${Math.ceil(state.day / 7) * 7}). Click a seed row twice to buy.`;
      state.messageAge = 0;
      return 'stall';
    case 'compost':
      state.message = 'Compost bin: use the compost tool (5) on a bed to feed it, or on weeds to clear them.';
      state.messageAge = 0;
      return 'compost';
    case 'endday':
      world.endDay();
      return 'endday';
    case 'plot':
      world.useTool(hit.index);
      return 'plot';
    default:
      return 'none';
  }
}
