// The game's state: the calendar, the coins and seed inventory, the goal,
// and the little floating messages the HUD shows. No drawing here, no input.

import {
  CROPS, CROP_ORDER, DAYS_PER_SEASON, GOAL_COINS, RANKS, SEASONS,
  SEASON_BONUS, START, TOTAL_DAYS,
} from './config.js';

export function seasonOf(day) {
  return Math.min(SEASONS.length - 1, Math.floor((day - 1) / DAYS_PER_SEASON));
}

export function dayInSeason(day) {
  return ((day - 1) % DAYS_PER_SEASON) + 1;
}

export function rankFor(earned) {
  let rank = RANKS[0];
  for (const r of RANKS) if (earned >= r.at) rank = r;
  return rank;
}

export function createState() {
  return {
    screen: 'title', // title | play | paused | over
    day: 1,
    weather: 'sunny',
    coins: START.coins,
    earned: 0,
    harvested: 0,
    seeds: { ...START.seeds },
    tool: 'hand',
    mouse: { x: 0, y: 0, inside: false },
    hoverPlot: -1,
    message: '',
    messageUntil: 0,
    floats: [], // {x, y, text, color, until}
    seasonSummary: null, // {season, earned, harvested} shown after a season ends
    overReason: '',
    startedAt: 0,
  };
}

/** The price a harvest pays: double when the crop is in its bonus season. */
export function sellPrice(cropId, day) {
  const crop = CROPS[cropId];
  const season = SEASONS[seasonOf(day)];
  return crop.sell * (season.bonus === cropId ? SEASON_BONUS : 1);
}

export function seasonBonusCrop(day) {
  return SEASONS[seasonOf(day)].bonus;
}

export function isGameOver(state) {
  return state.day > TOTAL_DAYS;
}

export function goalProgress(state) {
  return Math.min(1, state.earned / GOAL_COINS);
}

export function buySeed(state, cropId) {
  const crop = CROPS[cropId];
  if (!crop) return { ok: false, why: 'No such seed.' };
  if (state.coins < crop.seedCost) return { ok: false, why: `Need ${crop.seedCost} coins for ${crop.name} seed.` };
  state.coins -= crop.seedCost;
  state.seeds[cropId] += 1;
  return { ok: true, why: '' };
}

export function addFloat(state, x, y, text, color, now) {
  state.floats.push({ x, y, text, color, until: now + 1400 });
  if (state.floats.length > 12) state.floats.shift();
}

export function say(state, text, now, ms = 2600) {
  state.message = text;
  state.messageUntil = now + ms;
}

export function cropNames() {
  return CROP_ORDER.map((id) => CROPS[id].name);
}
