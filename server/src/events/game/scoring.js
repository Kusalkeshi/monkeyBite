/*
 * scoring.js - pure game rules (no I/O), which makes them easy to unit test.
 *
 * The game has two parts:
 *  1. MONKEY RUN (main game, plays in the browser): the monkey runs around a walled field
 *     and eats bananas for points. Hitting a wall costs one of 3 lives. Eating enough
 *     bananas clears the level; every level is a little more complex than the one before.
 *  2. RESCUE PUZZLE (Banana API / sanfoh "Six Equations"): when all lives are gone the player
 *     gets one puzzle. Every banana in the picture hides the SAME digit 0-9. A correct answer
 *     wins a new life and the run continues; a wrong answer ends the game.
 *
 * AI-assisted: initial version generated with Claude (Anthropic), reviewed and adapted by the student.
 */

/** Lives at the start of a game. */
export const START_LIVES = 3;

/** Lives won by solving a rescue puzzle. */
export const LIVES_PER_PUZZLE = 1;

/** The monkey never moves faster than one cell per MIN_STEP_MS (also used to cap reported scores). */
export const MIN_STEP_MS = 70;

/** Extra seconds allowed for network latency / image loading. */
export const GRACE_SECONDS = 5;

/**
 * The game starts very simple and gets a little more complex with every level:
 *
 *   level | inner walls | step (ms) | bananas to clear | points per banana | puzzle time (s)
 *     1   |      0      |    230    |        5         |        10         |       60
 *     2   |      2      |    216    |        6         |        20         |       57
 *     3   |      4      |    202    |        7         |        30         |       54
 *    ...  |   up to 18  | down to 90|    up to 10      |    10 x level     |   down to 30
 *
 *  stepMs          - milliseconds per monkey step (lower = faster)
 *  walls           - number of wall segments inside the field (level 1 has only the outer wall)
 *  bananasToClear  - bananas the monkey must eat to finish the level
 *  pointsPerBanana - points for each banana eaten on this level
 *  puzzleTime      - seconds allowed for a rescue puzzle
 */
export function levelSettings(level) {
  const n = Math.max(1, Math.floor(level));
  return {
    level: n,
    stepMs: Math.max(90, 230 - (n - 1) * 14),
    walls: Math.min(18, (n - 1) * 2),
    bananasToClear: Math.min(10, 4 + n),
    pointsPerBanana: 10 * n,
    puzzleTime: Math.max(30, 60 - (n - 1) * 3),
  };
}

/** The Banana API solution is always a single digit 0-9. */
export function isCorrect(answer, solution) {
  if (answer === null || answer === undefined) return false;
  const text = String(answer).trim();
  if (!/^\d+$/.test(text)) return false;
  return Number(text) === Number(solution);
}

export function isTimedOut(level, secondsTaken) {
  return secondsTaken > levelSettings(level).puzzleTime + GRACE_SECONDS;
}

/**
 * Most bananas a player can possibly have eaten in the given time: every banana needs
 * at least one step and a step takes at least MIN_STEP_MS.
 */
export function maxBananasIn(elapsedMs) {
  return Math.floor(Math.max(0, elapsedMs) / MIN_STEP_MS) + 1;
}

/**
 * The browser reports how many bananas were eaten since the last report. Never trust the
 * client: anything that is not a whole number >= 0 counts as 0, and the number is capped
 * at what is physically possible in the elapsed time.
 */
export function creditedBananas(reported, elapsedMs) {
  if (!Number.isInteger(reported) || reported < 0) return 0;
  return Math.min(reported, maxBananasIn(elapsedMs));
}

export function pointsForBananas(level, bananas) {
  return bananas * levelSettings(level).pointsPerBanana;
}
