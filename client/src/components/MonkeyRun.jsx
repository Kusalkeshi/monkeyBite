/*
 * MonkeyRun.jsx - the main game: steer the monkey around the field, eat bananas, avoid walls.
 * (EVENT-DRIVEN PROGRAMMING on the client.)
 *
 * Events handled here:
 *  - keydown            : arrow keys or W A S D steer the monkey
 *  - click              : on-screen arrow buttons (phones / tablets)
 *  - pointerdown / up   : swipe on the field to steer
 *  - timer (setTimeout) : every "step" the monkey moves one cell (the level sets the speed)
 *
 * The component raises its own events to the parent through callbacks:
 *  - onEat()   : the monkey ate a banana
 *  - onCrash() : the monkey ran into a wall (the parent tells the server, which takes a life)
 *  - onClear() : the monkey ate the last banana of the level (the parent loads the next level)
 * When the parent passes a new `game.lives` value after a crash, the monkey respawns in the middle.
 *
 * AI-assisted: generated with Claude (Anthropic), reviewed by the student.
 */
import { useCallback, useEffect, useMemo, useReducer, useRef } from 'react';
import Monkey from './Monkey.jsx';
import Banana from './Banana.jsx';
import BananaBurst from './BananaBurst.jsx';
import { playSound } from '../audio/sounds.js';
import { COLS, ROWS, START, DIRECTIONS, cellKey, keyToCell, createWalls, placeBanana } from '../game/board.js';

const KEYS = {
  ArrowUp: 'up', ArrowDown: 'down', ArrowLeft: 'left', ArrowRight: 'right',
  w: 'up', s: 'down', a: 'left', d: 'right',
};
const SWIPE_MIN_PX = 24;

function newRound(game) {
  const walls = createWalls(game.walls);
  const monkey = { ...START };
  return {
    walls,
    monkey,
    banana: placeBanana(walls, monkey),
    direction: null, // null until the player presses a key
    queued: null, // direction chosen for the next step
    status: 'ready', // 'ready' | 'moving' | 'crashed' | 'cleared'
    eaten: 0,
    goal: game.bananasToClear - game.levelProgress, // bananas still to eat on this level
    ateAt: 0,
    ateCell: null, // where the last banana was eaten (the points float up from here)
    hitWall: null,
  };
}

const cellStyle = ({ x, y }) => ({
  left: `${(x / COLS) * 100}%`,
  top: `${(y / ROWS) * 100}%`,
  width: `${100 / COLS}%`,
  height: `${100 / ROWS}%`,
});

export default function MonkeyRun({ game, paused, onEat, onCrash, onClear }) {
  // The round lives in a ref (it changes many times per second); redraw() re-renders after a change.
  const roundRef = useRef(null);
  if (!roundRef.current) roundRef.current = newRound(game);
  const round = roundRef.current;
  const [, redraw] = useReducer((n) => n + 1, 0);

  const callbacks = useRef({ onEat, onCrash, onClear });
  callbacks.current = { onEat, onCrash, onClear };

  const stepMs = Math.max(game.minStepMs, game.stepMs);

  const steer = useCallback((name) => {
    const r = roundRef.current;
    if (paused || r.status === 'crashed' || r.status === 'cleared') return;
    r.queued = DIRECTIONS[name];
    if (r.status === 'ready') r.status = 'moving';
    redraw();
  }, [paused]);

  // Timer event: move one cell per step.
  useEffect(() => {
    if (paused) return undefined;
    let timer;
    function step() {
      const r = roundRef.current;
      if (r.status === 'moving') {
        r.direction = r.queued ?? r.direction;
        const next = { x: r.monkey.x + r.direction.x, y: r.monkey.y + r.direction.y };
        const nextKey = cellKey(next.x, next.y);

        if (r.walls.has(nextKey)) {
          r.status = 'crashed';
          r.hitWall = nextKey;
          redraw();
          playSound('crash');
          callbacks.current.onCrash();
        } else {
          r.monkey = next;
          if (next.x === r.banana.x && next.y === r.banana.y) {
            r.eaten += 1;
            r.ateAt = Date.now();
            r.ateCell = next;
            callbacks.current.onEat();
            if (r.eaten >= r.goal) {
              r.status = 'cleared';
              r.banana = null;
              playSound('levelUp');
              callbacks.current.onClear();
            } else {
              playSound('eat');
              r.banana = placeBanana(r.walls, r.monkey);
            }
          }
          redraw();
        }
      }
      timer = setTimeout(step, stepMs);
    }
    timer = setTimeout(step, stepMs);
    return () => clearTimeout(timer);
  }, [paused, stepMs]);

  // Keyboard events.
  useEffect(() => {
    function handleKeyDown(event) {
      const name = KEYS[event.key] ?? KEYS[event.key.toLowerCase()];
      if (!name || event.ctrlKey || event.metaKey || event.altKey) return;
      event.preventDefault(); // stop the arrow keys from scrolling the page
      steer(name);
    }
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [steer]);

  // The server confirmed the crash and the monkey still has lives: respawn in the middle.
  useEffect(() => {
    const r = roundRef.current;
    if (r.status === 'crashed' && game.lives > 0) {
      r.monkey = { ...START };
      r.direction = null;
      r.queued = null;
      r.hitWall = null;
      r.status = 'ready';
      redraw();
    }
  }, [game.lives]);

  // Swipe on the field.
  const swipeFrom = useRef(null);
  function handlePointerDown(event) {
    swipeFrom.current = { x: event.clientX, y: event.clientY };
  }
  function handlePointerUp(event) {
    if (!swipeFrom.current) return;
    const dx = event.clientX - swipeFrom.current.x;
    const dy = event.clientY - swipeFrom.current.y;
    swipeFrom.current = null;
    if (Math.max(Math.abs(dx), Math.abs(dy)) < SWIPE_MIN_PX) return;
    if (Math.abs(dx) > Math.abs(dy)) steer(dx > 0 ? 'right' : 'left');
    else steer(dy > 0 ? 'down' : 'up');
  }

  const wallCells = useMemo(() => [...round.walls], [round.walls]);

  let mood = 'idle';
  if (round.status === 'crashed') mood = 'sad';
  else if (round.status === 'cleared' || Date.now() - round.ateAt < 500) mood = 'happy';

  let overlay = null;
  if (round.status === 'crashed') overlay = <div className="board-msg board-msg--bad">💥 Ouch! You hit a wall</div>;
  else if (round.status === 'cleared') overlay = <div className="board-msg board-msg--good">🎉 Level {game.level} complete!</div>;
  else if (paused) overlay = <div className="board-msg">Paused</div>;
  else if (round.status === 'ready') {
    overlay = <div className="board-msg">Press an arrow key (or W A S D) to run!</div>;
  }

  return (
    <div className="run">
      <div className={`board board--${round.status}`} onPointerDown={handlePointerDown} onPointerUp={handlePointerUp}
           role="img" aria-label="Game field: steer the monkey to the banana and avoid the walls">
        {wallCells.map((key) => (
          <span key={key} className={key === round.hitWall ? 'wall wall--hit' : 'wall'} style={cellStyle(keyToCell(key))} />
        ))}
        {round.banana && (
          <span key={`banana-${round.eaten}`} className="cell banana-cell" style={cellStyle(round.banana)}>
            <Banana size={32} />
          </span>
        )}
        <span className="cell monkey-cell" style={{ ...cellStyle(round.monkey), transitionDuration: `${stepMs}ms` }}>
          <Monkey mood={mood} size={48} />
        </span>
        {round.ateCell && (
          <span key={`points-${round.eaten}`} className="cell points-pop" style={cellStyle(round.ateCell)} aria-hidden="true">
            +{game.pointsPerBanana}
          </span>
        )}
        {round.status === 'cleared' && <BananaBurst count={20} />}
        {overlay}
      </div>

      <div className="dpad" aria-label="Steering buttons">
        <button className="dpad-up" onClick={() => steer('up')} aria-label="Up">▲</button>
        <button className="dpad-left" onClick={() => steer('left')} aria-label="Left">◀</button>
        <button className="dpad-down" onClick={() => steer('down')} aria-label="Down">▼</button>
        <button className="dpad-right" onClick={() => steer('right')} aria-label="Right">▶</button>
      </div>
    </div>
  );
}
