// The screenshot scenes behind ?shot=start|play|dim|breathe. Each one plays the real
// rules forward from a fresh world for a fixed number of steps, steered by a simple
// autopilot that turns one ring at a time toward its next unsettled star, so the
// frame is what a slow session really looks like and the same seed always gives
// the same frame. No scene is posed by hand: every star on screen settled by
// turning a ring into its socket.
import { STEP } from './config.js';
import { SCREEN_PLAY, SCREEN_TITLE } from './render.js';
import { angleDiff } from './random.js';

const SAMPLE = STEP;
/** How long each scene's autopilot may play, in seconds: bounded, so a shot is fast. */
const PLAY_SECONDS = 150;
const DIM_SECONDS = 240;
const BREATHE_SECONDS = 200;

/**
 * Turn the named ring until one of its stars settles, or the time runs out.
 * Returns true when a star settled.
 */
function settleOneStar(world, ringIndex, maxSeconds) {
  const state = world.state;
  const settledBefore = state.settled;
  let left = maxSeconds;
  while (left > 0 && state.settled === settledBefore) {
    // Find the unsettled star on this ring nearest its socket.
    let target = null;
    let bestGap = 1e9;
    for (let i = 0; i < state.rings[ringIndex].stars.length; i += 1) {
      const star = state.rings[ringIndex].stars[i];
      if (star.settled) continue;
      const gap = Math.abs(angleDiff(star.socket, world.starAngle(ringIndex, i)));
      if (gap < bestGap) {
        bestGap = gap;
        target = star;
      }
    }
    if (target === null) return false;
    const ring = state.rings[ringIndex];
    const wantTurn = target.socket - target.base;
    const remaining = world.turnRingToward(ringIndex, wantTurn, SAMPLE);
    void ring;
    void remaining;
    world.step(SAMPLE, { turn: 0, hush: false });
    left -= SAMPLE;
  }
  return state.settled > settledBefore;
}

function settleStars(world, count, maxSeconds) {
  let left = maxSeconds;
  let settled = 0;
  while (settled < count && left > 0) {
    let moved = false;
    for (let r = 0; r < 3 && settled < count; r += 1) {
      const before = world.state.settled;
      if (settleOneStar(world, r, Math.min(left, 80))) {
        settled += world.state.settled - before;
        moved = true;
      }
      left -= 10;
    }
    if (!moved) break;
  }
  return settled;
}

/**
 * Set `world` to the named scene (start, play, dim or breathe; any other name is
 * start) and return the screen to draw over it.
 */
export function stageShot(name, world) {
  world.reset();
  if (name !== 'play' && name !== 'dim' && name !== 'breathe') {
    // Opening: the room is bright, the owl is awake, nothing settled yet.
    for (let i = 0; i < 4 / STEP; i += 1) world.step(STEP, { turn: 0, hush: false });
    world.say('Turn a ring, slowly. The night is in no hurry.', 30);
    return { screen: SCREEN_TITLE };
  }
  if (name === 'play') {
    // Mid-session: three stars home, the lamp dimming, the owl drowsy.
    settleStars(world, 3, PLAY_SECONDS);
    for (let i = 0; i < 2 / STEP; i += 1) world.step(STEP, { turn: 0, hush: true });
    return { screen: SCREEN_PLAY };
  }
  if (name === 'dim') {
    // Late session: seven stars home, the room deep-dimmed, the moon nearly down.
    settleStars(world, 7, DIM_SECONDS);
    for (let i = 0; i < 2 / STEP; i += 1) world.step(STEP, { turn: 0, hush: true });
    world.tuckAt(world.state.fireflies[0].x, world.state.fireflies[0].y);
    return { screen: SCREEN_PLAY };
  }
  // Closing: every star home, the breathing cue halfway through its first breath.
  settleStars(world, 8, BREATHE_SECONDS);
  for (let i = 0; i < 2 / STEP; i += 1) world.step(STEP, { turn: 0, hush: false });
  return { screen: SCREEN_PLAY };
}
