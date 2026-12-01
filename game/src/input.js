// Keyboard and mouse: picking a tool, clicking a bed, buying a seed, ending
// the day. It reads clicks against the hit zones render.js lays out and calls
// the world's rules; it never draws anything itself.

import { CROP_ORDER, CROPS } from './config.js';
import { buySeed, say } from './state.js';
import { endDay, plotAt, useToolOnPlot } from './world.js';
import { layoutZones } from './render.js';

export const ACTION_CONFIRM = 'confirm';

function pointIn(rect, x, y) {
  return x >= rect.x && x <= rect.x + rect.w && y >= rect.y && y <= rect.y + rect.h;
}

export function createInput(canvas, state, world, audio, hooks) {
  const zones = layoutZones(state);

  function toLogical(event) {
    const rect = canvas.getBoundingClientRect();
    return {
      x: ((event.clientX - rect.left) / rect.width) * 1280,
      y: ((event.clientY - rect.top) / rect.height) * 800,
    };
  }

  function tryAction(result, sound) {
    if (result.ok) {
      if (sound === 'plant') audio.plant();
      else if (sound === 'water') audio.water();
      else if (sound === 'harvest') audio.harvest();
      else if (sound === 'weed') audio.weed();
    } else if (result.why) {
      say(state, result.why, performance.now());
      audio.error();
    }
    return result.ok;
  }

  function clickPlot(index, now) {
    const before = world.plots[index].crop;
    const result = useToolOnPlot(world, state, index, now);
    if (!result.ok) return tryAction(result);
    if (state.tool === 'can') return tryAction(result, 'water');
    if (CROPS[state.tool]) return tryAction(result, 'plant');
    if (result.price !== undefined) return tryAction(result, 'harvest');
    if (before !== world.plots[index].crop) return tryAction(result, 'plant');
    return tryAction(result, 'weed');
  }

  function clickShop(cropId, now) {
    const result = buySeed(state, cropId);
    if (result.ok) {
      audio.coin();
      state.tool = cropId;
      say(state, `Bought a ${CROPS[cropId].name} seed — click an empty bed to plant it.`, now);
    } else {
      say(state, result.why, now);
      audio.error();
    }
  }

  function doEndDay(now) {
    if (state.screen !== 'play') return;
    const result = endDay(world, state, now);
    audio.day();
    if (result.seasonChanged) audio.season();
  }

  function handleClick(x, y, now) {
    audio.unlock();
    if (state.seasonSummary) { state.seasonSummary = null; return; }
    if (state.screen === 'title') {
      if (pointIn(zones.start, x, y)) hooks.start();
      return;
    }
    if (state.screen === 'over') {
      if (pointIn(zones.restart, x, y)) hooks.restart();
      return;
    }
    if (state.screen === 'paused') return;
    if (pointIn(zones.pause, x, y)) { hooks.togglePause(); return; }
    if (pointIn(zones.mute, x, y)) { audio.toggleMute(); return; }
    if (pointIn(zones.endDay, x, y)) { doEndDay(now); return; }
    for (const tool of zones.tools) {
      if (pointIn(tool.rect, x, y)) {
        state.tool = tool.id;
        audio.plant();
        return;
      }
    }
    for (const shop of zones.shop) {
      if (pointIn(shop.rect, x, y)) { clickShop(shop.crop, now); return; }
    }
    const plot = plotAt(x, y);
    if (plot >= 0) clickPlot(plot, now);
  }

  function handleKey(event) {
    const now = performance.now();
    const key = event.key.toLowerCase();
    if (key === 'm') { audio.toggleMute(); return; }
    if (state.screen === 'title' && (key === 'enter' || key === ' ')) { hooks.start(); return; }
    if (state.screen === 'over' && (key === 'r' || key === 'enter')) { hooks.restart(); return; }
    if (key === 'p') { hooks.togglePause(); return; }
    if (state.screen !== 'play') return;
    if (key >= '1' && key <= '4') {
      state.tool = CROP_ORDER[Number(key) - 1];
      audio.plant();
      return;
    }
    if (key === '5' || key === 'w') { state.tool = 'can'; audio.plant(); return; }
    if (key === 'h' || key === '0') { state.tool = 'hand'; return; }
    if (key === 'n') { doEndDay(now); return; }
    if (key === 'b') { clickShop(state.tool && CROPS[state.tool] ? state.tool : 'radish', now); return; }
  }

  function handleMove(x, y) {
    state.mouse.x = x;
    state.mouse.y = y;
    state.mouse.inside = true;
    state.hoverPlot = state.screen === 'play' ? plotAt(x, y) : -1;
  }

  canvas.addEventListener('click', (event) => {
    const p = toLogical(event);
    handleClick(p.x, p.y, performance.now());
  });
  canvas.addEventListener('mousemove', (event) => {
    const p = toLogical(event);
    handleMove(p.x, p.y);
  });
  canvas.addEventListener('mouseleave', () => { state.mouse.inside = false; state.hoverPlot = -1; });
  window.addEventListener('keydown', (event) => {
    if ([' ', 'arrowup', 'arrowdown'].includes(event.key.toLowerCase())) event.preventDefault();
    handleKey(event);
  });

  // Test hooks: shots.js and the play-test drive the same handlers.
  return {
    clickAt(x, y) { handleClick(x, y, performance.now()); },
    pressKey(key) { handleKey({ key, preventDefault() {} }); },
    moveTo(x, y) { handleMove(x, y); },
    endDay() { doEndDay(performance.now()); },
  };
}
