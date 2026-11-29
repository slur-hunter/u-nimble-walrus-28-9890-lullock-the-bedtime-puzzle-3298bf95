// The puzzle itself: three slow rings on a wooden moon dial, eight stars that settle
// into their sockets, and the room that dims and quiets as they do. There is no
// score, no timer and no fail state: settling a star is the only progress, and the
// session ends on a short breathing cue once every star is tucked in.
import {
  BREATH,
  DIM_PER_STAR,
  FIREFLY_COUNT,
  HUSH_RATE,
  MOODS,
  MOOD_AT,
  PHASES,
  PHASE_AT,
  RINGS,
  SETTLE_PULL,
  SETTLE_WINDOW,
  SOCKETS,
  STAR_COUNT,
  TURN_SPEED,
} from './config.js';
import { angleDiff, clamp, easeToward } from './random.js';

export const EVENT_SETTLE = 1;
export const EVENT_FIREFLY = 2;
export const EVENT_GOODNIGHT = 4;
export const EVENT_PHASE = 8;

/** What the little owl perched by the window is thinking, by the moon's mood. */
export const OWL_LINES = [
  'hoot… a quiet night ahead',
  'nearly time…',
  'shhh…',
  'sleep well…',
];
/** What the moth is doing, by the moon's mood. */
export const MOTH_STATES = ['Drifting', 'Drifting', 'Resting', 'Asleep'];
/** What the owl is doing, by the moon's mood. */
export const OWL_STATES = ['Watching', 'Drowsy', 'Dreaming', 'Asleep'];

/** The evening checklist, each with the moment it is ticked. */
export const CHECKLIST = [
  { label: 'Tuck in the stars', done: (s) => s.settled >= STAR_COUNT },
  { label: 'Dim the lamp', done: (s) => s.dim >= 0.5 },
  { label: 'Hush the room', done: (s) => s.quiet >= 0.5 },
  { label: 'Breathe slow', done: (s) => s.goodnight },
];

export function createWorld(random) {
  const world = {
    random,
    state: null,
    reset() {
      const stars = RINGS.map((ring, r) => ({
        turn: ring.startTurn,
        stars: SOCKETS[r].map((socket) => ({
          socket,
          // Each star starts a little off its socket, so the ring must be turned to meet it.
          base: socket + (random() * 120 - 60) + (r === 0 ? 140 : r === 1 ? -150 : 110),
          settled: false,
        })),
      }));
      // Nudge the starting offsets so no star begins inside its settling window.
      for (const ring of stars) {
        for (const star of ring.stars) {
          if (Math.abs(angleDiff(star.base + ring.turn, star.socket)) < SETTLE_WINDOW + 12) {
            star.base += 55;
          }
        }
      }
      const fireflies = [];
      for (let i = 0; i < FIREFLY_COUNT; i += 1) {
        fireflies.push({
          x: 120 + random() * 1040,
          y: 150 + random() * 380,
          drift: random() * Math.PI * 2,
          speed: 6 + random() * 8,
          tucked: false,
        });
      }
      world.state = {
        rings: stars,
        selected: 1,
        settled: 0,
        dim: 0,
        quiet: 0,
        time: 0,
        breath: { started: false, t: 0, breaths: 0, inhale: true },
        goodnight: false,
        fireflies,
        firefliesTucked: 0,
        banner: { text: 'Turn a ring, slowly. The night is in no hurry.', age: 0, life: 6 },
        owlLine: OWL_LINES[0],
        owlLineAge: 0,
        hushHeld: false,
      };
    },
    /** The phase the session is in, from how many stars are settled. */
    phase() {
      const s = world.state.settled;
      if (s >= PHASE_AT.Breathe) return 4;
      if (s >= PHASE_AT.Dim) return 3;
      if (s >= PHASE_AT.Settle) return 2;
      if (s >= PHASE_AT.Drift) return 1;
      return 0;
    },
    phaseName() {
      return PHASES[world.phase()];
    },
    /** The moon's mood, from how many stars are settled. */
    mood() {
      const s = world.state.settled;
      if (s >= MOOD_AT[3]) return 3;
      if (s >= MOOD_AT[2]) return 2;
      if (s >= MOOD_AT[1]) return 1;
      return 0;
    },
    moodName() {
      return MOODS[world.mood()];
    },
    /** A star's current angle on the dial, in degrees. */
    starAngle(ringIndex, starIndex) {
      const ring = world.state.rings[ringIndex];
      return ring.stars[starIndex].base + ring.turn;
    },
    selectRing(index) {
      world.state.selected = clamp(index, 0, RINGS.length - 1);
    },
    /** Turn the selected ring by a signed number of degrees, at the gentle cap. */
    turnSelected(degrees) {
      const ring = world.state.rings[world.state.selected];
      ring.turn = (ring.turn + clamp(degrees, -TURN_SPEED / 60, TURN_SPEED / 60) + 360) % 360;
    },
    /** Turn a named ring toward an angle, for the screenshot autopilot. Returns degrees left. */
    turnRingToward(ringIndex, targetDegrees, dt) {
      const ring = world.state.rings[ringIndex];
      const diff = angleDiff(targetDegrees, ring.turn);
      const step = clamp(diff, -TURN_SPEED * dt, TURN_SPEED * dt);
      ring.turn = (ring.turn + step + 360) % 360;
      return diff - step;
    },
    /** Which ring, if any, a point on the dial is over (by distance from the centre). */
    ringAt(x, y) {
      const dx = x - 640;
      const dy = y - 350;
      const d = Math.sqrt(dx * dx + dy * dy);
      let best = -1;
      let bestGap = 1e9;
      for (let i = 0; i < RINGS.length; i += 1) {
        const gap = Math.abs(d - (RINGS[i].radius + 56));
        if (gap < bestGap) {
          bestGap = gap;
          best = i;
        }
      }
      return bestGap <= 34 ? best : -1;
    },
    /** Tuck in a firefly near a point; returns true when one was tucked. */
    tuckAt(x, y) {
      const s = world.state;
      for (const fly of s.fireflies) {
        if (fly.tucked) continue;
        const dx = fly.x - x;
        const dy = fly.y - y;
        if (dx * dx + dy * dy < 26 * 26) {
          fly.tucked = true;
          s.firefliesTucked += 1;
          s.quiet = clamp(s.quiet + 0.05, 0, 1);
          world.say(`A firefly tucked in · the room hushes a little`);
          return true;
        }
      }
      return false;
    },
    say(text, life = 5) {
      world.state.banner = { text, age: 0, life };
    },
    /** One fixed step. `controls` is { turn: -1|0|1, hush: boolean }. */
    step(dt, controls) {
      const s = world.state;
      s.time += dt;
      s.banner.age += dt;
      s.owlLineAge += dt;
      const mood = world.mood();
      if (s.owlLineAge > 9) {
        s.owlLine = OWL_LINES[mood];
        s.owlLineAge = 0;
      }
      if (controls.turn !== 0 && !s.breath.started) {
        world.turnSelected(controls.turn * TURN_SPEED * dt);
      }
      s.hushHeld = !!controls.hush;
      // Fireflies drift, slowly, in lazy loops.
      for (const fly of s.fireflies) {
        if (fly.tucked) continue;
        fly.drift += dt * 0.35;
        fly.x += Math.cos(fly.drift) * fly.speed * dt;
        fly.y += Math.sin(fly.drift * 0.7) * fly.speed * dt * 0.6;
        if (fly.x < 90) fly.x = 90;
        if (fly.x > 1190) fly.x = 1190;
        if (fly.y < 130) fly.y = 130;
        if (fly.y > 560) fly.y = 560;
      }
      let events = 0;
      const phaseBefore = world.phase();
      // A star settles when its ring brings it home: it eases the last little way
      // into its socket, chimes softly, and the room dims and quiets a notch.
      for (let r = 0; r < RINGS.length; r += 1) {
        const ring = s.rings[r];
        for (const star of ring.stars) {
          if (star.settled) continue;
          const diff = angleDiff(star.socket, star.base + ring.turn);
          if (Math.abs(diff) < SETTLE_WINDOW) {
            star.base = star.socket - ring.turn;
            star.settled = true;
            s.settled += 1;
            events |= EVENT_SETTLE;
            world.say(
              s.settled >= STAR_COUNT
                ? 'The last star is home · the moon touches the horizon'
                : `A star settles · the lamp dims a little (${s.settled} of ${STAR_COUNT})`,
            );
          } else if (Math.abs(diff) < SETTLE_WINDOW + 14) {
            // Close: the star leans gently toward its socket, a visible near-miss.
            star.base += (diff * SETTLE_PULL * dt) / 60;
          }
        }
      }
      // The room dims and quiets toward where the settled stars have brought it.
      const dimTarget = s.settled * DIM_PER_STAR;
      const quietTarget = s.settled * DIM_PER_STAR;
      s.dim = easeToward(s.dim, dimTarget, 0.02);
      s.quiet = easeToward(s.quiet, quietTarget, 0.02);
      if (s.hushHeld) s.quiet = clamp(s.quiet + HUSH_RATE * dt, 0, 1);
      if (world.phase() !== phaseBefore) {
        events |= EVENT_PHASE;
        if (world.phase() === 3) world.say('The room grows darker… the lamp is low now');
        if (world.phase() === 2) world.say('Half the stars are home · the night is settling in');
      }
      // All stars home: the breathing cue begins, three slow breaths, then goodnight.
      if (s.settled >= STAR_COUNT && !s.breath.started) {
        s.breath.started = true;
        world.say('Breathe with the moon · in… and out…', 8);
      }
      if (s.breath.started && !s.goodnight) {
        s.breath.t += dt;
        const cycle = BREATH.inSeconds + BREATH.outSeconds;
        const into = s.breath.t % cycle;
        s.breath.inhale = into < BREATH.inSeconds;
        s.breath.breaths = Math.floor(s.breath.t / cycle);
        if (s.breath.breaths >= BREATH.breaths) {
          s.goodnight = true;
          events |= EVENT_GOODNIGHT;
        }
      }
      return events;
    },
  };
  world.reset();
  return world;
}
