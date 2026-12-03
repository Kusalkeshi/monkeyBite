/*
 * Unit tests for the pure game rules. Run with: npm test (uses the built-in node:test runner).
 * AI-assisted: initial version generated with Claude (Anthropic), reviewed and adapted by the student.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  isCorrect, isTimedOut, levelSettings, maxBananasIn, creditedBananas, pointsForBananas,
  GRACE_SECONDS, MIN_STEP_MS, START_LIVES,
} from '../src/game/scoring.js';

test('a game starts with 3 lives', () => {
  assert.equal(START_LIVES, 3);
});

test('isCorrect accepts the right digit as number or string', () => {
  assert.equal(isCorrect(7, 7), true);
  assert.equal(isCorrect('7', 7), true);
  assert.equal(isCorrect(' 7 ', '7'), true);
});

test('isCorrect rejects wrong, empty and non-numeric answers', () => {
  assert.equal(isCorrect(3, 7), false);
  assert.equal(isCorrect('', 7), false);
  assert.equal(isCorrect(null, 0), false);
  assert.equal(isCorrect('7abc', 7), false);
  assert.equal(isCorrect('-7', 7), false);
});

test('isTimedOut respects the puzzle time plus grace period', () => {
  const { puzzleTime } = levelSettings(3);
  assert.equal(isTimedOut(3, puzzleTime + GRACE_SECONDS), false);
  assert.equal(isTimedOut(3, puzzleTime + GRACE_SECONDS + 0.1), true);
});

test('level 1 is as simple as possible: no inner walls, slow monkey, few bananas', () => {
  assert.deepEqual(levelSettings(1), {
    level: 1, stepMs: 230, walls: 0, bananasToClear: 5, pointsPerBanana: 10, puzzleTime: 60,
  });
});

test('every level is at least as complex as the one before, and pays more', () => {
  for (let n = 1; n < 40; n++) {
    const a = levelSettings(n);
    const b = levelSettings(n + 1);
    assert.ok(b.stepMs <= a.stepMs, `speed at level ${n + 1}`);
    assert.ok(b.walls >= a.walls, `walls at level ${n + 1}`);
    assert.ok(b.bananasToClear >= a.bananasToClear, `bananas at level ${n + 1}`);
    assert.ok(b.puzzleTime <= a.puzzleTime, `puzzle time at level ${n + 1}`);
    assert.ok(b.pointsPerBanana > a.pointsPerBanana, `points at level ${n + 1}`);
  }
  assert.ok(levelSettings(2).walls > levelSettings(1).walls);
  assert.ok(levelSettings(2).stepMs < levelSettings(1).stepMs);
});

test('levels stay playable however far the player gets', () => {
  const far = levelSettings(500);
  assert.ok(far.stepMs >= MIN_STEP_MS);
  assert.ok(far.walls <= 18);
  assert.ok(far.bananasToClear <= 10);
  assert.ok(far.puzzleTime >= 30);
  assert.equal(levelSettings(0).level, 1);
  assert.equal(levelSettings(2.7).level, 2);
});

test('pointsForBananas multiplies by the level value', () => {
  assert.equal(pointsForBananas(1, 0), 0);
  assert.equal(pointsForBananas(1, 5), 50);
  assert.equal(pointsForBananas(3, 5), 150);
});

test('maxBananasIn grows with time and is never negative', () => {
  assert.equal(maxBananasIn(-500), 1);
  assert.equal(maxBananasIn(0), 1);
  assert.equal(maxBananasIn(MIN_STEP_MS * 10), 11);
});

test('creditedBananas accepts honest reports', () => {
  assert.equal(creditedBananas(0, 10_000), 0);
  assert.equal(creditedBananas(12, 60_000), 12);
});

test('creditedBananas caps impossible reports and rejects bad input', () => {
  assert.equal(creditedBananas(1_000_000, 7_000), maxBananasIn(7_000));
  assert.equal(creditedBananas(-3, 60_000), 0);
  assert.equal(creditedBananas(2.5, 60_000), 0);
  assert.equal(creditedBananas('12', 60_000), 0);
  assert.equal(creditedBananas(undefined, 60_000), 0);
  assert.equal(creditedBananas(null, 60_000), 0);
});

