// Boot and the one loop: input is read every frame, the world advances in fixed
// 1/60 s steps (several in a slow frame, none in a fast one), and the renderer
// paints what is there. The game moves between three screens: title, play and
// paused; the breathing cue and goodnight are phases inside play, not screens.
//
// ?seed=N fixes the fireflies and the starting turns. ?shot=start|play|dim|breathe
// (with &seed=N) stages that scene instead of running the loop, paints it twice
// and sets window.__shotReady for a screenshot.
import { STEP } from './config.js';
import { createRandom } from './random.js';
import { createWorld, EVENT_GOODNIGHT, EVENT_SETTLE } from './world.js';
import { ACTION_BREATHE, ACTION_CONFIRM, ACTION_HUSH, ACTION_PAUSE, createInput } from './input.js';
import { createAudio } from './audio.js';
import { createRenderer, SCREEN_PAUSED, SCREEN_PLAY, SCREEN_TITLE } from './render.js';
import { stageShot } from './shots.js';

/** The longest frame the loop catches up on; a longer stall (a hidden tab) is dropped, not replayed. */
const MAX_FRAME = 0.25;

const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
const seedParam = Number.parseInt(params.get('seed') ?? '', 10);
const seed = Number.isInteger(seedParam) ? seedParam : Math.floor(Math.random() * 4294967296);

const canvas = document.getElementById('game');
const status = document.getElementById('status');
const world = createWorld(createRandom(seed));
const renderer = createRenderer(canvas);
const audio = createAudio();

function runShot(name) {
  const scene = stageShot(name, world);
  let painted = 0;
  function paint() {
    renderer.draw(world, scene.screen);
    painted += 1;
    if (painted < 2) requestAnimationFrame(paint);
    else window.__shotReady = true;
  }
  requestAnimationFrame(paint);
}

function runGame() {
  const input = createInput(canvas, world);
  let screen = SCREEN_TITLE;
  let accumulator = 0;
  let last = performance.now();
  let lastBreathInhale = false;

  // Screen readers (and anyone watching the page's text) hear the screen changes.
  function announce(message) {
    status.textContent = message;
  }

  function startGame() {
    audio.begin();
    world.reset();
    accumulator = 0;
    screen = SCREEN_PLAY;
    announce('Playing. Turn a ring slowly; there is no hurry.');
  }

  function handleActions() {
    const actions = input.takeActions();
    if (actions & ACTION_CONFIRM) {
      if (screen === SCREEN_TITLE) startGame();
      else if (world.state.goodnight) startGame();
      else audio.begin();
    }
    if (actions & ACTION_PAUSE) {
      if (screen === SCREEN_PLAY) {
        screen = SCREEN_PAUSED;
        announce('Paused. The room waits for you.');
      } else if (screen === SCREEN_PAUSED) {
        screen = SCREEN_PLAY;
        announce('Playing.');
      }
    }
    if (actions & ACTION_BREATHE && world.state.breath.started) {
      audio.breathSwell(true);
    }
    if (actions & ACTION_HUSH) audio.begin();
  }

  function step() {
    const events = world.step(STEP, { turn: input.direction(), hush: input.hush() });
    if (events & EVENT_SETTLE) audio.chime(world.state.settled);
    if (events & EVENT_GOODNIGHT) announce('Goodnight. The stars are tucked in.');
    if (world.state.breath.started && world.state.breath.inhale !== lastBreathInhale) {
      lastBreathInhale = world.state.breath.inhale;
      audio.breathSwell(world.state.breath.inhale);
    }
    audio.setQuiet(world.state.quiet);
  }

  function frame(now) {
    requestAnimationFrame(frame);
    accumulator += Math.min((now - last) / 1000, MAX_FRAME);
    last = now;
    handleActions();
    if (screen === SCREEN_TITLE || screen === SCREEN_PLAY) {
      while (accumulator >= STEP && (screen === SCREEN_TITLE || screen === SCREEN_PLAY)) {
        step();
        accumulator -= STEP;
      }
    } else {
      accumulator = 0;
    }
    renderer.draw(world, screen);
  }

  // Leaving the tab pauses a running game rather than letting the room dim unseen.
  document.addEventListener('visibilitychange', () => {
    if (document.hidden && screen === SCREEN_PLAY) {
      screen = SCREEN_PAUSED;
      announce('Paused. The room waits for you.');
    }
  });

  announce('Lullock. Press Space or click to begin, slowly.');
  requestAnimationFrame(frame);
}

if (shot) runShot(shot);
else runGame();
