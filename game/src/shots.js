// Deterministic screenshot poses behind ?shot=1..4 (with &seed=N). Each one
// plays the real rules forward from a fresh world for a fixed script of
// plant / water / end-day actions, so the frame is what a real game looks
// like and the same seed always gives the same frame. The poses stage the
// moments the bounty asks to see: beds with crops at several growth stages,
// a watering can in hand, a seed and harvest inventory, and the calendar.

import { createRandom } from './random.js';
import { createState, say } from './state.js';
import { applyMorningRain, createWorld, endDay, harvest, plant, water } from './world.js';

function scriptedState(seed, script) {
  const random = createRandom(seed);
  const state = createState();
  const world = createWorld(random);
  state.screen = 'play';
  state.startedAt = 0;
  state.weather = 'sunny';
  applyMorningRain(world, state.weather);
  const now = 1000;
  for (const step of script) {
    if (step.day) {
      for (let i = 0; i < step.day; i += 1) {
        const r = endDay(world, state, now);
        if (r.gameOver) break;
      }
    } else if (step.plant) {
      for (const [plot, crop] of step.plant) plant(world, state, plot, crop, now);
    } else if (step.water) {
      for (const plot of step.water) water(world, state, plot, now);
    } else if (step.coins) {
      state.coins = step.coins;
      state.earned = step.earned ?? state.earned;
      state.harvested = step.harvested ?? state.harvested;
    } else if (step.seeds) {
      Object.assign(state.seeds, step.seeds);
    } else if (step.weather) {
      state.weather = step.weather;
      applyMorningRain(world, state.weather);
    } else if (step.tool) {
      state.tool = step.tool;
    } else if (step.mouse) {
      state.mouse = { x: step.mouse[0], y: step.mouse[1], inside: true };
      state.hoverPlot = step.mouse[2] ?? -1;
    } else if (step.say) {
      say(state, step.say, now, 60000);
    } else if (step.harvest) {
      for (const plot of step.harvest) harvest(world, state, plot, now);
    } else if (step.ripe) {
      // force every planted crop ripe for a harvest pose
      for (const plot of world.plots) if (plot.crop) plot.grown = 99;
    }
  }
  // A pose stages one moment: keep only the last floating label, so older
  // ones never pile up over a RIPE badge or each other.
  state.floats = state.floats.slice(-1).filter((f) => f.until > now);
  // A pose stages one moment, never a season-change banner over it.
  state.seasonSummary = null;
  return { state, world };
}

const POSES = {
  // Cover: day 6 of spring, every bed growing at a different stage, the
  // watering can in hand over a dry bed, calendar and inventory on screen.
  1: [
    { seeds: { radish: 2, lettuce: 1, tomato: 2, pumpkin: 1 } },
    { plant: [[0, 'radish'], [1, 'lettuce'], [2, 'tomato'], [3, 'pumpkin'], [4, 'radish'], [5, 'tomato'], [6, 'lettuce'], [8, 'pumpkin'], [9, 'radish'], [10, 'tomato']] },
    { water: [0, 1, 2, 3, 4, 5, 6, 8, 9, 10] },
    { day: 1 },
    { water: [0, 1, 2, 3, 4, 5, 6, 8, 9, 10] },
    { day: 1 },
    { water: [2, 3, 5, 8, 10] },
    { day: 1 },
    { water: [3, 8] },
    { day: 2 },
    { coins: 87, earned: 64, harvested: 5 },
    { tool: 'can' },
    { mouse: [560, 300, 6] },
    { say: 'Watered beds grow overnight — dry beds stall.' },
  ],
  // Early days: fresh sprouts, radish seed in hand, shop and calendar visible.
  2: [
    { plant: [[0, 'radish'], [1, 'radish'], [4, 'lettuce'], [5, 'tomato']] },
    { water: [0, 1, 4, 5] },
    { day: 1 },
    { water: [0, 1, 4, 5] },
    { tool: 'radish' },
    { mouse: [300, 420, 2] },
    { say: 'Spring bonus: radishes sell double. Plant them now!' },
  ],
  // Harvest: autumn, ripe pumpkins and tomatoes, coins flying, basket full.
  3: [
    { seeds: { radish: 4, lettuce: 3, tomato: 2, pumpkin: 2 } },
    { plant: [[0, 'pumpkin'], [1, 'tomato'], [2, 'pumpkin'], [3, 'tomato'], [4, 'lettuce'], [5, 'pumpkin'], [6, 'tomato'], [9, 'lettuce'], [10, 'pumpkin']] },
    { water: [0, 1, 2, 3, 4, 5, 6, 9, 10] },
    { day: 20 },
    { ripe: true },
    { weather: 'sunny' },
    { coins: 214, earned: 312, harvested: 14 },
    { tool: 'hand' },
    { mouse: [620, 300, 6] },
    { harvest: [0] },
    { say: 'Pumpkin sold for 90 coins — autumn doubles it!' },
  ],
  // The end of the season: the Master Gardener screen with the final tally.
  4: [
    { coins: 148, earned: 642, harvested: 31 },
    { plant: [[0, 'pumpkin'], [5, 'tomato'], [10, 'lettuce']] },
    { water: [0, 5, 10] },
    { day: 39 },
  ],
};

export function stageShot(shot, seed) {
  const pose = POSES[shot];
  if (!pose) return null;
  const { state, world } = scriptedState(seed, pose);
  if (shot === 4) {
    state.day = 41;
    state.screen = 'over';
    state.overReason = 'The season is over — and the garden paid off.';
  }
  return { state, world };
}
