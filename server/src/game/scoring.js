/*
 * scoring.js - pure game rules (no I/O), which makes them easy to unit test.
 *
 * Puzzle rule (Banana API / sanfoh "Six Equations"): every banana in the picture hides
 * the SAME digit 0-9; the player must find the digit that makes all six sums correct.
 *
 * AI-assisted: initial version generated with Claude (Anthropic), reviewed and adapted by the student.
 */

/**
 * Settings for each difficulty level.
 *  timeLimit  - seconds per puzzle (0 = no timer)
 *  lives      - wrong answers allowed before game over
 *  multiplier - points multiplier (0 = no score)
 *  ranked     - counts for the leaderboard and statistics
 */
export const DIFFICULTIES = Object.freeze({
  practice: { timeLimit: 0, lives: 3, multiplier: 0, ranked: false },
  easy: { timeLimit: 90, lives: 5, multiplier: 1, ranked: true },
  normal: { timeLimit: 60, lives: 3, multiplier: 2, ranked: true },
  hard: { timeLimit: 30, lives: 3, multiplier: 3, ranked: true },
});

/** Extra seconds allowed for network latency / image loading. */
export const GRACE_SECONDS = 5;

export function isValidDifficulty(difficulty) {
  return Object.hasOwn(DIFFICULTIES, difficulty);
}

export function isRanked(difficulty) {
  return DIFFICULTIES[difficulty].ranked;
}

/** In practice mode wrong answers do not cost a life. */
export function losesLifeOnMistake(difficulty) {
  return difficulty !== 'practice';
}

/** The Banana API solution is always a single digit 0-9. */
export function isCorrect(answer, solution) {
  if (answer === null || answer === undefined) return false;
  const text = String(answer).trim();
  if (!/^\d+$/.test(text)) return false;
  return Number(text) === Number(solution);
}

export function isTimedOut(difficulty, secondsTaken) {
  const { timeLimit } = DIFFICULTIES[difficulty];
  if (timeLimit === 0) return false; // untimed
  return secondsTaken > timeLimit + GRACE_SECONDS;
}

/**
 * Points = (base + time bonus + streak bonus) x difficulty multiplier, halved if a hint was used.
 *  - base: 10
 *  - time bonus: up to 10, proportional to the time left
 *  - streak bonus: 2 per consecutive correct answer, capped at 10
 */
export function pointsFor({ difficulty, secondsTaken, streak, hintUsed = false }) {
  const { timeLimit, multiplier } = DIFFICULTIES[difficulty];
  if (multiplier === 0) return 0;
  const remaining = Math.max(0, timeLimit - secondsTaken);
  const timeBonus = Math.round((remaining / timeLimit) * 10);
  const streakBonus = Math.min(Math.max(streak, 0), 5) * 2;
  const points = (10 + timeBonus + streakBonus) * multiplier;
  return hintUsed ? Math.ceil(points / 2) : points;
}

/** Hint: three different digits in ascending order, one of which is the solution. */
export function hintOptions(solution, random = Math.random) {
  const answer = Number(solution);
  const others = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9].filter((d) => d !== answer);
  // Fisher-Yates shuffle, then take two decoys
  for (let i = others.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [others[i], others[j]] = [others[j], others[i]];
  }
  return [answer, others[0], others[1]].sort((a, b) => a - b);
}
