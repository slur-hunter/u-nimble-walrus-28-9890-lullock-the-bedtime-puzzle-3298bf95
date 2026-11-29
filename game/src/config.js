// Lullock tuning: every number and colour in one place. The playfield is a fixed
// 1280x720 logical area; the renderer scales it to the window, so no rule below
// depends on the screen size. Everything here is slow on purpose: the piece turns
// at a gentle pace, the room dims a notch at a time, nothing rushes.

export const FIELD = { width: 1280, height: 720 };

/** The simulation's fixed step, in seconds: 60 updates a second whatever the display's rate. */
export const STEP = 1 / 60;

/** The slowest a ring may turn, in degrees per second, from keys or from a drag. */
export const TURN_SPEED = 32;
/** How close, in degrees, a star must be to its socket before it settles. */
export const SETTLE_WINDOW = 7;
/** How far, in degrees, a settling star drifts to its socket each second. */
export const SETTLE_PULL = 26;

/** The five phases of one session, in order. */
export const PHASES = ['Wake', 'Drift', 'Settle', 'Dim', 'Breathe'];
/** Stars settled when each phase begins (Breathe begins at 8, when all are settled). */
export const PHASE_AT = { Wake: 0, Drift: 1, Settle: 3, Dim: 6, Breathe: 8 };

/** The moon's four moods, the sleeper the whole room is winding down. */
export const MOODS = ['Awake', 'Drowsy', 'Dreaming', 'Asleep'];
/** Stars settled when each mood begins. */
export const MOOD_AT = [0, 2, 5, 8];

/** The three rings of the moon dial: radius, stars, and starting turn. */
export const RINGS = [
  { radius: 74, stars: 2, startTurn: 58 },
  { radius: 122, stars: 3, startTurn: -41 },
  { radius: 172, stars: 3, startTurn: 97 },
];
/** Where each star belongs, in degrees around its ring. */
export const SOCKETS = [
  [12, 196],
  [64, 158, 262],
  [8, 132, 244],
];
/** How many stars the puzzle holds altogether. */
export const STAR_COUNT = 8;

/** Fireflies drifting in the room; clicking one tucks it in. */
export const FIREFLY_COUNT = 6;

/** The breathing cue: seconds in, seconds out, breaths before goodnight. */
export const BREATH = { inSeconds: 4, outSeconds: 6, breaths: 3 };

/** How fast the room dims and quiets on its own, per settled star, and while hushed. */
export const DIM_PER_STAR = 1 / 8;
export const HUSH_RATE = 0.12;

export const PALETTE = {
  skyTop: '#2b3358',
  skyBottom: '#4a4a72',
  wallTop: '#5d5470',
  wallBottom: '#3e3852',
  wood: '#8a6844',
  woodDark: '#6b4e31',
  brass: '#d9b36c',
  star: '#ffe9a8',
  starSettled: '#ffd76a',
  socket: '#bfe3ff',
  panel: '#f4ead6',
  panelSoft: '#efe3c8',
  ink: '#2e2a3d',
  muted: '#6f6a80',
  lampGlow: '#ffb85c',
  moon: '#f6ead0',
  dimVeil: '#0d0a1e',
  banner: '#3a3357',
  good: '#7fae7a',
};

export const FONT = 'system-ui, -apple-system, "Segoe UI", sans-serif';
