// Keyboard and pointer input. Held keys turn the selected ring slowly; one-shot
// presses (begin, hush toggle, breathe, pause, restart) are queued as bit flags
// and taken once by the loop, so a press between two frames is never lost and
// never counted twice. Dragging a ring turns it directly, at the gentle cap.
import { TURN_SPEED } from './config.js';

export const ACTION_CONFIRM = 1;
export const ACTION_PAUSE = 2;
export const ACTION_HUSH = 4;
export const ACTION_BREATHE = 8;

const LEFT = new Set(['ArrowLeft', 'KeyA']);
const RIGHT = new Set(['ArrowRight', 'KeyD']);
const CONFIRM = new Set(['Space', 'Enter']);
const PAUSE = new Set(['KeyP', 'Escape']);
const HUSH = new Set(['KeyH']);
const BREATHE = new Set(['KeyB']);

export function createInput(canvas, world) {
  let left = false;
  let right = false;
  let hushHeld = false;
  let actions = 0;
  let dragRing = -1;
  let dragAngle = 0;
  let dragMoved = 0;

  function canvasPoint(event) {
    const rect = canvas.getBoundingClientRect();
    const scaleX = canvas.width / rect.width;
    const scaleY = canvas.height / rect.height;
    return {
      x: ((event.clientX - rect.left) * scaleX * 1280) / canvas.width,
      y: ((event.clientY - rect.top) * scaleY * 720) / canvas.height,
    };
  }

  function angleAt(point) {
    return (Math.atan2(point.y - 350, point.x - 640) * 180) / Math.PI;
  }

  window.addEventListener('keydown', (event) => {
    if (LEFT.has(event.code)) left = true;
    else if (RIGHT.has(event.code)) right = true;
    else if (CONFIRM.has(event.code)) {
      if (!event.repeat) actions |= ACTION_CONFIRM;
    } else if (PAUSE.has(event.code)) {
      if (!event.repeat) actions |= ACTION_PAUSE;
    } else if (HUSH.has(event.code)) {
      hushHeld = true;
      if (!event.repeat) actions |= ACTION_HUSH;
    } else if (BREATHE.has(event.code)) {
      if (!event.repeat) actions |= ACTION_BREATHE;
    } else if (event.code === 'Digit1') world.selectRing(0);
    else if (event.code === 'Digit2') world.selectRing(1);
    else if (event.code === 'Digit3') world.selectRing(2);
    else return;
    event.preventDefault();
  });
  window.addEventListener('keyup', (event) => {
    if (LEFT.has(event.code)) left = false;
    else if (RIGHT.has(event.code)) right = false;
    else if (HUSH.has(event.code)) hushHeld = false;
  });
  window.addEventListener('blur', () => {
    left = false;
    right = false;
    hushHeld = false;
    dragRing = -1;
  });

  canvas.addEventListener('pointerdown', (event) => {
    const point = canvasPoint(event);
    const ring = world.ringAt(point.x, point.y);
    if (ring >= 0) {
      world.selectRing(ring);
      dragRing = ring;
      dragAngle = angleAt(point);
      dragMoved = 0;
    } else if (world.tuckAt(point.x, point.y)) {
      actions |= ACTION_HUSH;
    } else {
      actions |= ACTION_CONFIRM;
    }
    event.preventDefault();
  });
  canvas.addEventListener('pointermove', (event) => {
    if (dragRing < 0) return;
    const point = canvasPoint(event);
    const angle = angleAt(point);
    let delta = angle - dragAngle;
    if (delta > 180) delta -= 360;
    if (delta < -180) delta += 360;
    // A drag turns the ring no faster than the keys do: the pace stays gentle.
    const capped = Math.max(-TURN_SPEED / 60, Math.min(TURN_SPEED / 60, delta));
    world.selectRing(dragRing);
    world.turnSelected(capped);
    dragAngle = angle;
    dragMoved += Math.abs(capped);
  });
  canvas.addEventListener('pointerup', () => {
    dragRing = -1;
  });

  return {
    /** -1 for left, 1 for right, 0 for neither or both. */
    direction() {
      return (right ? 1 : 0) - (left ? 1 : 0);
    },
    hush() {
      return hushHeld;
    },
    /** The one-shot presses since the last call, as ACTION_* flags. */
    takeActions() {
      const taken = actions;
      actions = 0;
      return taken;
    },
  };
}
