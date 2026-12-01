// The world: the garden beds, what grows in them, water and soil, weeds and
// weather, and what happens when a day ends. Pure rules — no drawing, no input.

import {
  CROPS, GARDEN, MAX_WEEDS, SEASONS, TOTAL_DAYS, WEATHER, WEED_CHANCE_PER_DAY,
} from './config.js';
import { addFloat, dayInSeason, say, seasonOf, sellPrice } from './state.js';

export const PLOT_COUNT = GARDEN.cols * GARDEN.rows;

/** A plot: empty soil, or a crop growing in it, wet or dry, maybe weedy. */
export function emptyPlot() {
  return { crop: null, grown: 0, wet: false, weed: false };
}

export function createWorld(random) {
  const plots = [];
  for (let i = 0; i < PLOT_COUNT; i += 1) plots.push(emptyPlot());
  return { plots, random };
}

export function plotRect(index) {
  const col = index % GARDEN.cols;
  const row = Math.floor(index / GARDEN.cols);
  return {
    x: GARDEN.x + col * (GARDEN.plotW + GARDEN.gapX),
    y: GARDEN.y + row * (GARDEN.plotH + GARDEN.gapY),
    w: GARDEN.plotW,
    h: GARDEN.plotH,
  };
}

export function plotAt(x, y) {
  for (let i = 0; i < PLOT_COUNT; i += 1) {
    const r = plotRect(i);
    if (x >= r.x && x <= r.x + r.w && y >= r.y && y <= r.y + r.h) return i;
  }
  return -1;
}

/** Growth stage 0..4: seeds, sprout, young, almost ripe, ripe. */
export function growthStage(plot) {
  if (!plot.crop) return -1;
  const crop = CROPS[plot.crop];
  if (plot.grown >= crop.days) return 4;
  return Math.min(3, Math.floor((plot.grown / crop.days) * 4));
}

export function isRipe(plot) {
  return !!plot.crop && plot.grown >= CROPS[plot.crop].days;
}

export function rollWeather(random) {
  const roll = random.next();
  let acc = 0;
  for (const key of Object.keys(WEATHER)) {
    acc += WEATHER[key].chance;
    if (roll < acc) return key;
  }
  return 'sunny';
}

/** Rain waters every bed for free at the start of the day. */
export function applyMorningRain(world, weather) {
  if (WEATHER[weather].rain) {
    for (const plot of world.plots) plot.wet = true;
  }
}

export function plant(world, state, index, cropId, now) {
  const plot = world.plots[index];
  const crop = CROPS[cropId];
  if (!crop) return { ok: false, why: 'Pick a seed first.' };
  if (plot.crop) return { ok: false, why: 'Something already grows here.' };
  if (plot.weed) return { ok: false, why: 'Pull the weed first.' };
  if (state.seeds[cropId] <= 0) return { ok: false, why: `No ${crop.name} seeds — buy some in the shop.` };
  state.seeds[cropId] -= 1;
  plot.crop = cropId;
  plot.grown = 0;
  const r = plotRect(index);
  addFloat(state, r.x + r.w / 2, r.y + 24, `${crop.name} planted`, '#4d8a3a', now);
  return { ok: true, why: '' };
}

export function water(world, state, index, now) {
  const plot = world.plots[index];
  if (!plot.crop) return { ok: false, why: 'Nothing planted here to water.' };
  if (plot.wet) return { ok: false, why: 'Already watered — it stays wet till tomorrow.' };
  plot.wet = true;
  const r = plotRect(index);
  addFloat(state, r.x + r.w / 2, r.y + 24, 'Watered', '#4aa8dd', now);
  return { ok: true, why: '' };
}

export function harvest(world, state, index, now) {
  const plot = world.plots[index];
  if (!plot.crop) return { ok: false, why: 'Nothing grows here yet.' };
  if (!isRipe(plot)) return { ok: false, why: `${CROPS[plot.crop].name} is not ripe yet — water it and wait.` };
  const price = sellPrice(plot.crop, state.day);
  const name = CROPS[plot.crop].name;
  state.coins += price;
  state.earned += price;
  state.harvested += 1;
  plot.crop = null;
  plot.grown = 0;
  plot.wet = false;
  const r = plotRect(index);
  addFloat(state, r.x + r.w / 2, r.y + 24, `+${price} coins`, '#e8a91c', now);
  say(state, `${name} sold for ${price} coins.`, now);
  return { ok: true, why: '', price };
}

export function pullWeed(world, state, index, now) {
  const plot = world.plots[index];
  if (!plot.weed) return { ok: false, why: 'No weed here.' };
  plot.weed = false;
  const r = plotRect(index);
  addFloat(state, r.x + r.w / 2, r.y + 24, 'Weed pulled', '#7a6a52', now);
  return { ok: true, why: '' };
}

/** Clicking a bed does the sensible thing for the tool in hand. */
export function useToolOnPlot(world, state, index, now) {
  const plot = world.plots[index];
  if (!plot) return { ok: false, why: '' };
  if (plot.weed && state.tool === 'hand') return pullWeed(world, state, index, now);
  if (state.tool === 'can') return water(world, state, index, now);
  if (state.tool === 'hand' && isRipe(plot)) return harvest(world, state, index, now);
  if (CROPS[state.tool]) return plant(world, state, index, state.tool, now);
  if (state.tool === 'hand' && plot.weed) return pullWeed(world, state, index, now);
  if (state.tool === 'hand' && plot.crop) return { ok: false, why: 'Water it with the can (5), then wait for it to ripen.' };
  return { ok: false, why: 'Pick a seed (1–4) to plant here.' };
}

/**
 * A day ends: watered crops grow one step, wet soil dries, weeds may sprout,
 * tomorrow's weather is rolled, and the season (or the whole game) may turn.
 */
export function endDay(world, state, now) {
  const seasonBefore = seasonOf(state.day);
  for (const plot of world.plots) {
    if (plot.crop && !isRipe(plot) && plot.wet && !plot.weed) plot.grown += 1;
    plot.wet = false;
  }
  state.day += 1;
  state.seasonSummary = null;
  if (state.day > TOTAL_DAYS) {
    state.screen = 'over';
    state.overReason = state.earned >= 600
      ? 'The season is over — and the garden paid off.'
      : 'The season is over. The garden will wait for next spring.';
    return { seasonChanged: false, gameOver: true };
  }
  const seasonAfter = seasonOf(state.day);
  const seasonChanged = seasonAfter !== seasonBefore;
  if (seasonChanged) {
    state.seasonSummary = {
      season: SEASONS[seasonBefore].name,
      earned: state.earned,
      harvested: state.harvested,
    };
    say(state, `${SEASONS[seasonAfter].name} has come — ${SEASONS[seasonAfter].bonus === 'radish' ? 'radishes' : `${SEASONS[seasonAfter].bonus}s`} now sell double.`, now, 4200);
  }
  state.weather = rollWeather(world.random);
  applyMorningRain(world, state.weather);
  const weeds = world.plots.filter((p) => p.weed).length;
  if (weeds < MAX_WEEDS && world.random.next() < WEED_CHANCE_PER_DAY) {
    const empties = world.plots.map((p, i) => i).filter((i) => !world.plots[i].weed);
    const pick = empties[Math.floor(world.random.next() * empties.length)];
    world.plots[pick].weed = true;
    say(state, 'A weed sprouted overnight — click it with the hand to pull it.', now);
  }
  if (state.weather === 'rainy') say(state, 'Rain today — every bed is watered for free.', now);
  return { seasonChanged, gameOver: false };
}

export function dayLabel(state) {
  return `Day ${state.day} · ${SEASONS[seasonOf(state.day)].name} ${dayInSeason(state.day)}/10`;
}
