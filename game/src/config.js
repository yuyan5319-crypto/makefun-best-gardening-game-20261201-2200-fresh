// Tuning for Sunpatch Garden: crops, seasons, prices, layout and colours.
// One job: every number the rest of the game reads, in one place.

export const VIEW = { width: 1280, height: 800 };

// The garden: 4 beds across, 3 down. Plots are laid out by render.js from these.
export const GARDEN = {
  cols: 4,
  rows: 3,
  x: 36,
  y: 96,
  plotW: 196,
  plotH: 158,
  gapX: 18,
  gapY: 18,
};

// The sidebar on the right holds the calendar, inventory, shop and goal.
export const SIDEBAR = { x: 908, y: 84, width: 336 };

export const SEASONS = [
  { name: 'Spring', days: 10, sky: '#bfe3a8', grass: '#7cbf5e', bonus: 'radish', tint: '#8fce6e' },
  { name: 'Summer', days: 10, sky: '#ffe9a8', grass: '#69b455', bonus: 'lettuce', tint: '#f2c94c' },
  { name: 'Autumn', days: 10, sky: '#f6c98f', grass: '#a8a04e', bonus: 'pumpkin', tint: '#e07b39' },
  { name: 'Winter', days: 10, sky: '#dfe9f2', grass: '#8fae7d', bonus: 'tomato', tint: '#7fa8c9' },
];
export const DAYS_PER_SEASON = 10;
export const TOTAL_DAYS = 40;

// A crop pays off on its own schedule: radish is quick cash, pumpkin is slow
// and rich, and each season doubles the pay of one crop, so what to plant now
// is a real choice against what the season rewards.
export const CROPS = {
  radish: {
    name: 'Radish', seedCost: 3, sell: 8, days: 2,
    season: 'Spring', leaf: '#4d8a3a', fruit: '#e2543e', sprout: '#6fbf4f',
  },
  lettuce: {
    name: 'Lettuce', seedCost: 5, sell: 14, days: 3,
    season: 'Summer', leaf: '#3f7d33', fruit: '#7ec850', sprout: '#8fd06a',
  },
  tomato: {
    name: 'Tomato', seedCost: 8, sell: 24, days: 4,
    season: 'Summer', leaf: '#2f6b2a', fruit: '#e23b2e', sprout: '#5da24a',
  },
  pumpkin: {
    name: 'Pumpkin', seedCost: 12, sell: 45, days: 6,
    season: 'Autumn', leaf: '#4d8a3a', fruit: '#f08a1d', sprout: '#6fbf4f',
  },
};
export const CROP_ORDER = ['radish', 'lettuce', 'tomato', 'pumpkin'];
export const SEASON_BONUS = 2; // a crop in its bonus season sells for twice as much

export const START = { coins: 40, seeds: { radish: 3, lettuce: 2, tomato: 1, pumpkin: 0 } };
export const GOAL_COINS = 600; // total earned by the end of Winter to become Master Gardener
export const RANKS = [
  { at: 0, title: 'Sprout' },
  { at: 150, title: 'Gardener' },
  { at: 300, title: 'Green Thumb' },
  { at: 450, title: 'Harvest Hero' },
  { at: 600, title: 'Master Gardener' },
];

export const WEATHER = {
  sunny: { label: 'Sunny', rain: false, chance: 0.5, icon: '☀' },
  cloudy: { label: 'Cloudy', rain: false, chance: 0.3, icon: '☁' },
  rainy: { label: 'Rain', rain: true, chance: 0.2, icon: '☂' },
};
export const WEED_CHANCE_PER_DAY = 0.28;
export const MAX_WEEDS = 3;

export const TOOLS = {
  hand: { key: 'H', label: 'Hand', hint: 'Click a ripe crop to harvest, a weed to pull it' },
  radish: { key: '1', label: 'Radish seed' },
  lettuce: { key: '2', label: 'Lettuce seed' },
  tomato: { key: '3', label: 'Tomato seed' },
  pumpkin: { key: '4', label: 'Pumpkin seed' },
  can: { key: '5', label: 'Watering can', hint: 'Click a plot to water it' },
};

// Palette: one garden of its own — warm soil, leafy greens, a cream sidebar.
export const COLORS = {
  soilDry: '#8a5a33',
  soilDryEdge: '#6f4525',
  soilWet: '#5f3a1e',
  soilWetEdge: '#4a2c15',
  furrow: '#00000022',
  grass: '#7cbf5e',
  fence: '#a9743f',
  panel: '#fff8e7',
  panelEdge: '#d9c49a',
  ink: '#3a2a18',
  softInk: '#7a6a52',
  gold: '#e8a91c',
  water: '#4aa8dd',
  danger: '#c0392b',
};
