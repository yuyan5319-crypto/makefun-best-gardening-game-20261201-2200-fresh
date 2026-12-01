// Boot and the one loop: input is read as it happens, the renderer paints
// every animation frame, and the world only moves when the player acts or a
// day ends. The game moves between four screens: title, play, paused and
// game over.
//
// ?seed=N fixes the weather and weed pattern. ?shot=1..4 (with &seed=N)
// stages that scene instead of running the loop, paints it and sets
// window.__shotReady for a screenshot.

import { createAudio } from './audio.js';
import { createInput } from './input.js';
import { createRandom } from './random.js';
import { createRenderer, SCREEN_OVER, SCREEN_PAUSED, SCREEN_PLAY, SCREEN_TITLE } from './render.js';
import { stageShot } from './shots.js';
import { createState } from './state.js';
import { createWorld } from './world.js';

const params = new URLSearchParams(window.location.search);
const shot = Number.parseInt(params.get('shot') ?? '', 10);
const seedParam = Number.parseInt(params.get('seed') ?? '', 10);
const seed = Number.isInteger(seedParam) ? seedParam : Math.floor(Math.random() * 4294967296);

const canvas = document.getElementById('game');
const status = document.getElementById('status');
const audio = createAudio();

let state;
let world;
if (Number.isInteger(shot) && shot >= 1 && shot <= 4) {
  const posed = stageShot(shot, seed);
  state = posed.state;
  world = posed.world;
} else {
  state = createState();
  world = createWorld(createRandom(seed));
}
const renderer = createRenderer(canvas);

// Exposed for play-testing in a headless browser: the live state and world.
window.__game = { state, world };

function start() {
  if (state.screen !== SCREEN_TITLE) return;
  state.screen = SCREEN_PLAY;
  state.startedAt = performance.now();
  audio.unlock();
  audio.day();
  status.textContent = 'Gardening. Plant seeds with keys 1 to 4, water with 5, end the day with N.';
}

function restart() {
  // Mutate the same objects in place: the input handlers closed over them.
  const fresh = createState();
  const freshWorld = createWorld(createRandom(Math.floor(Math.random() * 4294967296)));
  Object.assign(state, fresh);
  world.plots = freshWorld.plots;
  world.random = freshWorld.random;
  state.screen = SCREEN_PLAY;
  state.startedAt = performance.now();
  status.textContent = 'A new season. Plant seeds with keys 1 to 4, water with 5, end the day with N.';
}

function togglePause() {
  if (state.screen === SCREEN_PLAY) state.screen = SCREEN_PAUSED;
  else if (state.screen === SCREEN_PAUSED) state.screen = SCREEN_PLAY;
}

const input = createInput(canvas, state, world, audio, { start, restart, togglePause });
void input;

function frame(now) {
  renderer.draw(state, world, audio, now);
  if (state.screen === SCREEN_OVER) {
    status.textContent = `Season over. ${state.earned} coins earned, ${state.harvested} crops harvested.`;
  }
  requestAnimationFrame(frame);
}

if (Number.isInteger(shot) && shot >= 1 && shot <= 4) {
  // A posed frame: paint it twice so every canvas write lands, then signal.
  renderer.draw(state, world, audio, 1000);
  renderer.draw(state, world, audio, 1000);
  window.__shotReady = true;
} else {
  requestAnimationFrame(frame);
}
