// Harvest Hollow — boot and the one loop: input is read every frame, the world
// advances its animation clock, and the renderer paints what is there. The game
// moves between four screens: title, play, paused and the Harvest Festival.
//
// ?seed=N fixes the garden's random weeds and market requests. ?shot=start|
// play|market|end (with &seed=N) stages that scene instead of running the loop,
// paints it twice and sets window.__shotReady for a screenshot.
import { BEST_KEY } from './config.js';
import { createWorld } from './world.js';
import { ACTION_CONFIRM, ACTION_PAUSE, ACTION_END_DAY, ACTION_REFILL, createInput, handleClick } from './input.js';
import { createRenderer, SCREEN_FESTIVAL, SCREEN_PAUSED, SCREEN_PLAY, SCREEN_TITLE } from './render.js';
import { stageShot } from './shots.js';
import { sfx, unlockAudio } from './audio.js';

const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
const seedParam = Number.parseInt(params.get('seed') ?? '', 10);
const seed = Number.isInteger(seedParam) ? seedParam : Math.floor(Math.random() * 4294967296);

const canvas = document.getElementById('game');
const status = document.getElementById('status');
const world = createWorld(seed);
const renderer = createRenderer(canvas);

function readBest() {
  try {
    return Number.parseInt(window.localStorage.getItem(BEST_KEY) ?? '0', 10) || 0;
  } catch {
    return 0;
  }
}

function saveBest(value) {
  try {
    window.localStorage.setItem(BEST_KEY, String(value));
  } catch {
    // Storage can be off (private windows): the best score then lasts this visit only.
  }
}

function runShot(name) {
  const scene = stageShot(name, world);
  let painted = 0;
  function paint() {
    renderer.draw(world.state, scene.screen, scene.best);
    painted += 1;
    if (painted < 2) requestAnimationFrame(paint);
    else window.__shotReady = true;
  }
  requestAnimationFrame(paint);
}

function runGame() {
  const input = createInput(canvas, world, renderer);
  let screen = SCREEN_TITLE;
  let best = readBest();
  let last = performance.now();

  function announce(message) {
    status.textContent = message;
  }

  function startGame() {
    world.reset();
    screen = SCREEN_PLAY;
    unlockAudio();
    sfx.click();
    announce('Playing. Till a bed, plant a seed, water it.');
  }

  function endGame() {
    screen = SCREEN_FESTIVAL;
    const score = world.state.festival.score;
    if (score > best) {
      best = score;
      saveBest(best);
    }
    sfx.festival();
    announce(`Harvest Festival! Final score ${score}. Best ${best}.`);
  }

  function useSelectedTool() {
    const before = world.state.message;
    world.useTool(world.state.selectedPlot);
    if (world.state.message !== before) {
      const tool = world.state.selectedTool;
      if (tool === 'hoe') sfx.till();
      else if (tool === 'seeds') sfx.plant();
      else if (tool === 'water') sfx.water();
      else if (tool === 'harvest') sfx.harvest();
      else sfx.click();
    } else {
      sfx.error();
    }
  }

  function handleActions() {
    const actions = input.takeActions();
    if (actions & ACTION_REFILL && screen === SCREEN_PLAY) {
      if (world.refillWater()) sfx.water();
    }
    if (actions & ACTION_END_DAY && screen === SCREEN_PLAY) {
      const earned = world.state.coins;
      world.endDay();
      if (world.state.festival) endGame();
      else {
        if (world.state.coins > earned) sfx.coin();
        announce(`Day ${world.state.day}.`);
      }
    }
    if (actions & ACTION_CONFIRM) {
      if (screen === SCREEN_TITLE) startGame();
      else if (screen === SCREEN_FESTIVAL) startGame();
      else if (screen === SCREEN_PAUSED) { screen = SCREEN_PLAY; announce('Playing.'); }
      else if (screen === SCREEN_PLAY) useSelectedTool();
    }
    if (actions & ACTION_PAUSE) {
      if (screen === SCREEN_PLAY) { screen = SCREEN_PAUSED; announce('Paused.'); }
      else if (screen === SCREEN_PAUSED) { screen = SCREEN_PLAY; announce('Playing.'); }
    }
  }

  function handleClicks() {
    const click = input.takeClick();
    if (!click) return;
    unlockAudio();
    if (screen === SCREEN_TITLE) { startGame(); return; }
    if (screen === SCREEN_FESTIVAL) { startGame(); return; }
    if (screen === SCREEN_PAUSED) { screen = SCREEN_PLAY; announce('Playing.'); return; }
    const what = handleClick(world, click);
    if (what === 'plot') {
      const tool = world.state.selectedTool;
      if (tool === 'water') sfx.water();
      else if (tool === 'seeds') sfx.plant();
      else if (tool === 'hoe') sfx.till();
      else if (tool === 'harvest') sfx.harvest();
      else sfx.click();
    } else if (what === 'endday') {
      if (world.state.festival) endGame();
      else sfx.coin();
    } else if (what !== 'none') {
      sfx.click();
    }
  }

  function frame(now) {
    requestAnimationFrame(frame);
    const dt = Math.min((now - last) / 1000, 0.25);
    last = now;
    handleActions();
    handleClicks();
    world.advance(dt);
    renderer.draw(world.state, screen, best);
  }

  // Leaving the tab pauses a running game rather than letting a day pass unseen.
  document.addEventListener('visibilitychange', () => {
    if (document.hidden && screen === SCREEN_PLAY) {
      screen = SCREEN_PAUSED;
      announce('Paused.');
    }
  });

  announce('Harvest Hollow. Press Space or click to start.');
  requestAnimationFrame(frame);
}

if (shot) runShot(shot);
else runGame();
