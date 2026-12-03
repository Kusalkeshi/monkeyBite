/*
 * board.js - pure rules of the monkey-run field (no React, no DOM).
 *
 * The field is a grid of COLS x ROWS cells. The outer ring is always wall; from level 2 on,
 * more wall segments are placed at random inside (the server says how many per level).
 * The monkey starts in the middle, inside a small "safe zone" that never gets a wall or a
 * banana, so a respawn is always safe.
 * Bananas are only placed on cells the monkey can actually reach (breadth-first search).
 *
 * AI-assisted: generated with Claude (Anthropic), reviewed by the student.
 */
export const COLS = 21;
export const ROWS = 15;
export const START = Object.freeze({ x: 10, y: 7 });

export const DIRECTIONS = Object.freeze({
  up: { x: 0, y: -1 },
  down: { x: 0, y: 1 },
  left: { x: -1, y: 0 },
  right: { x: 1, y: 0 },
});

/** A cell as one number, so cells can be stored in a Set. */
export const cellKey = (x, y) => y * COLS + x;
export const keyToCell = (key) => ({ x: key % COLS, y: Math.floor(key / COLS) });

const randomInt = (min, max) => min + Math.floor(Math.random() * (max - min + 1));
const isInterior = (x, y) => x > 0 && y > 0 && x < COLS - 1 && y < ROWS - 1;
const inSafeZone = (x, y) => Math.abs(x - START.x) <= 3 && Math.abs(y - START.y) <= 1;
const distance = (a, b) => Math.abs(a.x - b.x) + Math.abs(a.y - b.y);
const INTERIOR_CELLS = (COLS - 2) * (ROWS - 2);

/** Every cell the monkey can walk to from the start (breadth-first search). */
export function reachableCells(walls) {
  const seen = new Set([cellKey(START.x, START.y)]);
  const queue = [START];
  while (queue.length > 0) {
    const cell = queue.shift();
    for (const d of Object.values(DIRECTIONS)) {
      const x = cell.x + d.x;
      const y = cell.y + d.y;
      const key = cellKey(x, y);
      if (isInterior(x, y) && !walls.has(key) && !seen.has(key)) {
        seen.add(key);
        queue.push({ x, y });
      }
    }
  }
  return seen;
}

/** Outer ring + `segments` random straight wall pieces (2-5 cells long). */
export function createWalls(segments) {
  for (let attempt = 0; ; attempt++) {
    const walls = new Set();
    for (let x = 0; x < COLS; x++) {
      walls.add(cellKey(x, 0));
      walls.add(cellKey(x, ROWS - 1));
    }
    for (let y = 0; y < ROWS; y++) {
      walls.add(cellKey(0, y));
      walls.add(cellKey(COLS - 1, y));
    }
    for (let i = 0; i < segments; i++) {
      const horizontal = Math.random() < 0.5;
      const length = randomInt(2, 5);
      const x0 = randomInt(1, COLS - 2);
      const y0 = randomInt(1, ROWS - 2);
      for (let n = 0; n < length; n++) {
        const x = horizontal ? x0 + n : x0;
        const y = horizontal ? y0 : y0 + n;
        if (isInterior(x, y) && !inSafeZone(x, y)) walls.add(cellKey(x, y));
      }
    }
    // Reject the rare layout that fences off most of the field.
    if (reachableCells(walls).size >= INTERIOR_CELLS / 2 || attempt >= 20) return walls;
  }
}

/** A random reachable cell for the next banana, not right next to the monkey. */
export function placeBanana(walls, monkey) {
  const open = [...reachableCells(walls)].map(keyToCell).filter((c) => !inSafeZone(c.x, c.y));
  const far = open.filter((c) => distance(c, monkey) >= 4);
  const choices = far.length > 0 ? far : open.filter((c) => distance(c, monkey) > 0);
  return choices[randomInt(0, choices.length - 1)];
}
