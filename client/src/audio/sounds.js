/*
 * sounds.js - all sound effects, made in the browser with the Web Audio API.
 * Each effect is a short list of notes, so there are no audio files to download or credit.
 *
 * Browsers only allow sound after the player clicks or presses a key.
 *
 * AI-assisted: generated with Claude (Anthropic), reviewed by the student.
 */
const MUTE_KEY = 'bananaRush.muted';
const VOLUME = 0.25;

// One note: f = pitch in Hz, to = pitch to slide to, at = start (s), len = length (s), type = wave shape.
const EFFECTS = {
  start: [
    { f: 392, at: 0, len: 0.12 }, { f: 523, at: 0.12, len: 0.12 }, { f: 659, at: 0.24, len: 0.22 },
  ],
  eat: [{ f: 520, to: 1040, at: 0, len: 0.12, type: 'sine' }],
  crash: [
    { f: 180, to: 45, at: 0, len: 0.4, type: 'sawtooth' }, { f: 95, to: 40, at: 0, len: 0.3, type: 'square' },
  ],
  levelUp: [
    { f: 523, at: 0, len: 0.12 }, { f: 659, at: 0.12, len: 0.12 },
    { f: 784, at: 0.24, len: 0.12 }, { f: 1047, at: 0.36, len: 0.35 },
  ],
  pick: [{ f: 700, at: 0, len: 0.06 }],
  tick: [{ f: 950, at: 0, len: 0.05, type: 'square' }],
  correct: [{ f: 659, at: 0, len: 0.12 }, { f: 880, at: 0.12, len: 0.12 }, { f: 1319, at: 0.24, len: 0.35 }],
  wrong: [
    { f: 330, at: 0, len: 0.2 }, { f: 277, at: 0.2, len: 0.2 }, { f: 220, to: 160, at: 0.4, len: 0.5 },
  ],
};

let context = null;
let muted = readMuted();
const listeners = new Set();

function readMuted() {
  try {
    return localStorage.getItem(MUTE_KEY) === '1';
  } catch {
    return false;
  }
}

export const isMuted = () => muted;

export function setMuted(value) {
  muted = value;
  try {
    localStorage.setItem(MUTE_KEY, value ? '1' : '0');
  } catch {
    /* storage blocked: the choice lasts until the page is closed */
  }
  listeners.forEach((listener) => listener());
}

/** Calls listener whenever sound is switched on or off. Returns a function that stops this. */
export function subscribe(listener) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

function playNote(ctx, { f, to, at, len, type = 'triangle' }) {
  const start = ctx.currentTime + at;
  const end = start + len;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(f, start);
  if (to) osc.frequency.exponentialRampToValueAtTime(to, end);
  // Fade in and out quickly, otherwise the speaker clicks.
  gain.gain.setValueAtTime(0.0001, start);
  gain.gain.exponentialRampToValueAtTime(VOLUME, start + 0.01);
  gain.gain.exponentialRampToValueAtTime(0.0001, end);
  osc.connect(gain).connect(ctx.destination);
  osc.start(start);
  osc.stop(end + 0.02);
}

/** Plays one effect, for example playSound('eat'). A sound problem never stops the game. */
export function playSound(name) {
  if (muted) return;
  try {
    context ??= new AudioContext();
    if (context.state === 'suspended') context.resume().catch(() => {});
    EFFECTS[name].forEach((note) => playNote(context, note));
  } catch (err) {
    console.warn('Sound effect failed:', err.message);
  }
}
