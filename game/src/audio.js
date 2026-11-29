// Soft sound, made only with the Web Audio API: a low warm pad that hums under the
// room, and a quiet chime when a star settles. Nothing is loaded from a file and
// nothing starts before the player's first gesture. The master gain follows the
// room's quiet level, so the sound hushes as the scene dims.
export function createAudio() {
  let context = null;
  let master = null;
  let padOscA = null;
  let padOscB = null;
  let started = false;

  function ensure() {
    if (started) return true;
    try {
      const AudioContext = window.AudioContext || window.webkitAudioContext;
      if (!AudioContext) return false;
      context = new AudioContext();
      master = context.createGain();
      master.gain.value = 0;
      master.connect(context.destination);
      padOscA = context.createOscillator();
      padOscA.type = 'sine';
      padOscA.frequency.value = 110;
      padOscB = context.createOscillator();
      padOscB.type = 'sine';
      padOscB.frequency.value = 164.81;
      const padGain = context.createGain();
      padGain.gain.value = 0.5;
      const filter = context.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.value = 420;
      padOscA.connect(filter);
      padOscB.connect(filter);
      filter.connect(padGain);
      padGain.connect(master);
      padOscA.start();
      padOscB.start();
      started = true;
      return true;
    } catch {
      return false;
    }
  }

  return {
    /** Start the pad after a gesture; safe to call before any gesture. */
    begin() {
      if (!ensure()) return;
      if (context.state === 'suspended') context.resume();
      master.gain.setTargetAtTime(0.05, context.currentTime, 1.5);
    },
    /** Follow the room's quiet level (0 bright and full, 1 hushed to nearly nothing). */
    setQuiet(quiet) {
      if (!started) return;
      const level = 0.05 * (1 - quiet * 0.85);
      master.gain.setTargetAtTime(level, context.currentTime, 1.2);
    },
    /** One soft chime, pitched a little higher with each star that settles. */
    chime(settled) {
      if (!started) return;
      const notes = [523.25, 587.33, 659.25, 698.46, 783.99, 880, 987.77, 1046.5];
      const osc = context.createOscillator();
      osc.type = 'sine';
      osc.frequency.value = notes[Math.min(settled, notes.length - 1)];
      const gain = context.createGain();
      const now = context.currentTime;
      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.exponentialRampToValueAtTime(0.12, now + 0.03);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + 1.8);
      osc.connect(gain);
      gain.connect(master);
      osc.start(now);
      osc.stop(now + 2);
    },
    /** A slow breath swell under the breathing cue. */
    breathSwell(inhale) {
      if (!started) return;
      const now = context.currentTime;
      master.gain.cancelScheduledValues(now);
      master.gain.setTargetAtTime(inhale ? 0.045 : 0.02, now, inhale ? 1.4 : 2.0);
    },
  };
}
