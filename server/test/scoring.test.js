/*
 * Unit tests for the pure game rules. Run with: npm test (uses the built-in node:test runner).
 * AI-assisted: initial version generated with Claude (Anthropic), reviewed and adapted by the student.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  isCorrect, isTimedOut, pointsFor, isValidDifficulty, isRanked, losesLifeOnMistake, hintOptions, GRACE_SECONDS,
} from '../src/game/scoring.js';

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

test('isTimedOut respects the time limit plus grace period', () => {
  assert.equal(isTimedOut('normal', 60 + GRACE_SECONDS), false);
  assert.equal(isTimedOut('normal', 60 + GRACE_SECONDS + 0.1), true);
});

test('practice mode is untimed, unranked, scoreless and forgiving', () => {
  assert.equal(isTimedOut('practice', 10_000), false);
  assert.equal(isRanked('practice'), false);
  assert.equal(losesLifeOnMistake('practice'), false);
  assert.equal(pointsFor({ difficulty: 'practice', secondsTaken: 0, streak: 5 }), 0);
  assert.equal(isRanked('easy'), true);
  assert.equal(losesLifeOnMistake('hard'), true);
});

test('pointsFor rewards speed, streaks and difficulty', () => {
  const slow = pointsFor({ difficulty: 'normal', secondsTaken: 60, streak: 0 });
  const fast = pointsFor({ difficulty: 'normal', secondsTaken: 0, streak: 0 });
  assert.equal(slow, 20); // (10 + 0 + 0) * 2
  assert.equal(fast, 40); // (10 + 10 + 0) * 2
  assert.ok(pointsFor({ difficulty: 'normal', secondsTaken: 0, streak: 3 }) > fast);
  assert.ok(pointsFor({ difficulty: 'hard', secondsTaken: 0, streak: 0 }) >
            pointsFor({ difficulty: 'easy', secondsTaken: 0, streak: 0 }));
});

test('using a hint halves the points', () => {
  assert.equal(pointsFor({ difficulty: 'normal', secondsTaken: 0, streak: 0, hintUsed: true }), 20);
});

test('streak bonus is capped', () => {
  assert.equal(
    pointsFor({ difficulty: 'easy', secondsTaken: 90, streak: 5 }),
    pointsFor({ difficulty: 'easy', secondsTaken: 90, streak: 50 })
  );
});

test('hintOptions gives 3 distinct sorted digits including the answer', () => {
  for (let solution = 0; solution <= 9; solution++) {
    const options = hintOptions(solution);
    assert.equal(options.length, 3);
    assert.equal(new Set(options).size, 3);
    assert.ok(options.includes(solution));
    assert.deepEqual(options, [...options].sort((a, b) => a - b));
    assert.ok(options.every((d) => d >= 0 && d <= 9));
  }
});

test('isValidDifficulty only accepts known levels', () => {
  assert.equal(isValidDifficulty('hard'), true);
  assert.equal(isValidDifficulty('practice'), true);
  assert.equal(isValidDifficulty('toString'), false);
  assert.equal(isValidDifficulty('extreme'), false);
});
