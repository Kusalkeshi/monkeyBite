/*
 * Game.jsx - the game screen. It switches between the two parts of the game:
 *
 *   MONKEY RUN (components/MonkeyRun.jsx) - the main game. Eat bananas for points; hitting
 *     a wall costs one of 3 lives. The game goes level by level: level 1 is an empty field
 *     and a slow monkey, and every cleared level adds walls and speed.
 *   RESCUE PUZZLE (Banana API) - when all lives are gone. A correct answer wins a new life
 *     and the run continues; a wrong answer (or running out of time) ends the game.
 *
 * Events handled here (EVENT-DRIVEN PROGRAMMING on the client):
 *  - onEat / onCrash / onClear : custom events raised by the MonkeyRun component
 *  - click           : play button, number pad, continue, help, end game
 *  - keydown         : type a digit 0-9 to answer the puzzle; Enter / Space continues
 *  - load / error    : the puzzle <img> tells us when it has arrived from the Banana server;
 *                      the countdown only starts once the player can actually see the puzzle
 *  - timer           : useCountdown fires every 250 ms and calls handleTimeout at zero
 *  - promise         : results of async fetch() calls to our REST API
 *
 * AI-assisted: generated with Claude (Anthropic), reviewed by the student.
 */
import { useCallback, useEffect, useRef, useState } from 'react';
import { api } from '../api.js';
import { useCountdown } from '../hooks/useCountdown.js';
import Monkey from '../components/Monkey.jsx';
import MonkeyRun from '../components/MonkeyRun.jsx';
import BananaBurst from '../components/BananaBurst.jsx';
import Banana from '../components/Banana.jsx';
import HowToPlay from '../components/HowToPlay.jsx';

const SEEN_HELP_KEY = 'bananaRush.seenHowTo.v2';
const CRASH_PAUSE_MS = 900; // let the player see the crash before the monkey respawns
const LEVEL_PAUSE_MS = 1300; // let the player enjoy "Level complete!" before the next field

const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

function hasSeenHelp() {
  try {
    return localStorage.getItem(SEEN_HELP_KEY) === '1';
  } catch {
    return true; // storage blocked: don't nag on every visit
  }
}
function rememberSeenHelp() {
  try {
    localStorage.setItem(SEEN_HELP_KEY, '1');
  } catch {
    /* ignore */
  }
}

export default function Game() {
  // phase: 'checking' | 'menu' | 'run' | 'loading' | 'puzzle' | 'feedback' | 'over'
  const [phase, setPhase] = useState('checking');
  const [game, setGame] = useState(null);
  const [pending, setPending] = useState(0); // bananas eaten but not yet sent to the server
  const [fieldId, setFieldId] = useState(0); // changes when a new field must be built (next level)
  const [unsent, setUnsent] = useState(null); // 'crash' | 'clear': that request failed, offer a retry
  const [puzzle, setPuzzle] = useState(null); // { image, seconds }
  const [imageReady, setImageReady] = useState(false);
  const [feedback, setFeedback] = useState(null);
  const [error, setError] = useState('');
  const [showHelp, setShowHelp] = useState(() => !hasSeenHelp());
  const submittingRef = useRef(false);
  const pendingRef = useRef(0);

  function resetPending() {
    pendingRef.current = 0;
    setPending(0);
  }

  const loadPuzzle = useCallback(async () => {
    setPhase('loading');
    setImageReady(false);
    setFeedback(null);
    setError('');
    try {
      const data = await api('/game/puzzle');
      const { timeLimit } = data.game;
      const elapsed = Math.max(0, (Date.now() - data.issuedAt) / 1000);
      setGame(data.game);
      setPuzzle({ image: data.image, seconds: Math.min(timeLimit, Math.max(1, timeLimit - elapsed)) });
      submittingRef.current = false;
      setPhase('puzzle');
    } catch (err) {
      setError(err.message); // stays on the loading screen, which shows a Retry button
    }
  }, []);

  // On first render: resume a game that is still running in this session.
  useEffect(() => {
    api('/game/state')
      .then((data) => {
        if (!data.game) return setPhase('menu');
        setGame(data.game);
        if (data.game.needsPuzzle) loadPuzzle();
        else setPhase('run');
        return undefined;
      })
      .catch((err) => {
        setError(err.message);
        setPhase('menu');
      });
  }, [loadPuzzle]);

  async function startGame() {
    setError('');
    try {
      const data = await api('/game/start', { method: 'POST' });
      resetPending();
      setUnsent(null);
      setGame(data.game);
      setPhase('run');
    } catch (err) {
      setError(err.message);
    }
  }

  // ---- monkey run events
  const handleEat = useCallback(() => {
    pendingRef.current += 1;
    setPending(pendingRef.current);
  }, []);

  /** The monkey hit a wall: tell the server (it takes a life and banks the bananas). */
  const handleCrash = useCallback(async () => {
    setError('');
    setUnsent(null);
    try {
      const [data] = await Promise.all([
        api('/game/crash', { method: 'POST', body: { bananas: pendingRef.current } }),
        wait(CRASH_PAUSE_MS),
      ]);
      pendingRef.current = 0;
      setPending(0);
      setGame(data.game); // MonkeyRun respawns the monkey when it sees the new number of lives
      if (data.game.needsPuzzle) loadPuzzle();
    } catch (err) {
      setError(err.message);
      setUnsent('crash');
    }
  }, [loadPuzzle]);

  /** The monkey ate the last banana of the level: the server banks them and gives the next level. */
  const handleClear = useCallback(async () => {
    setError('');
    setUnsent(null);
    try {
      const [data] = await Promise.all([
        api('/game/level-up', { method: 'POST', body: { bananas: pendingRef.current } }),
        wait(LEVEL_PAUSE_MS),
      ]);
      pendingRef.current = 0;
      setPending(0);
      setGame(data.game);
      setFieldId((n) => n + 1); // build the field of the next level
    } catch (err) {
      setError(err.message);
      setUnsent('clear');
    }
  }, []);

  // ---- rescue puzzle events
  const submitAnswer = useCallback(async (answer) => {
    if (submittingRef.current) return; // ignore double clicks / key repeats
    submittingRef.current = true;
    try {
      const result = await api('/game/answer', { method: 'POST', body: { answer } });
      setGame(result.game);
      setFeedback(result);
      setPhase('feedback'); // wait for the player to press the button
    } catch (err) {
      setError(err.message);
      submittingRef.current = false;
    }
  }, []);

  const goNext = useCallback(() => {
    setPhase(feedback?.gameOver ? 'over' : 'run');
  }, [feedback]);

  const handleTimeout = useCallback(() => submitAnswer(null), [submitAnswer]);
  const answering = phase === 'puzzle' && imageReady;
  const remaining = useCountdown(puzzle?.seconds ?? 0, answering, handleTimeout);

  // Keyboard: digits answer while a puzzle is shown; Enter/Space continues after feedback.
  useEffect(() => {
    if (showHelp) return undefined;
    function handleKeyDown(event) {
      if (phase === 'puzzle' && imageReady && /^[0-9]$/.test(event.key)) {
        submitAnswer(Number(event.key));
      } else if (phase === 'feedback' && (event.key === 'Enter' || event.key === ' ')) {
        event.preventDefault();
        goNext();
      }
    }
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [phase, imageReady, showHelp, submitAnswer, goNext]);

  async function quitGame() {
    try {
      const data = await api('/game/quit', { method: 'POST', body: { bananas: pendingRef.current } });
      resetPending();
      setGame(data.game);
      setPhase('over');
    } catch (err) {
      setError(err.message);
    }
  }

  function closeHelp() {
    rememberSeenHelp();
    setShowHelp(false);
  }

  const help = showHelp && <HowToPlay onClose={closeHelp} puzzleRunning={answering} />;

  // ---------------------------------------------------------------- rendering
  if (phase === 'checking') return <p className="muted center">Loading…</p>;

  if (phase === 'menu') {
    return (
      <div className="card menu-card">
        {help}
        <div className="menu-hero">
          <div className="monkey-spot">
            <SpeechBubble>I'm hungry! Help me grab the bananas, but mind the walls!</SpeechBubble>
            <Monkey mood="wave" size={190} />
          </div>
          <div>
            <h1 className="title">Banana Rush</h1>
            <p className="lead">
              Steer the monkey to <strong>eat bananas for points</strong>. Hitting a wall costs one of your{' '}
              <strong>3 lives</strong>. Out of lives? <strong>Solve the banana puzzle</strong> to win a new
              life and keep running.
            </p>
            <button className="btn btn-ghost" onClick={() => setShowHelp(true)}>❓ How to play</button>
          </div>
        </div>
        {error && <p className="error">{error}</p>}
        <h2 className="choose">It starts easy and grows level by level</h2>
        <div className="level-steps">
          <div><strong>Level 1</strong><span>Empty field · slow monkey · eat 5 bananas</span></div>
          <div><strong>Level 2, 3, 4…</strong><span>A few more walls and a bit more speed each level</span></div>
          <div><strong>Higher levels</strong><span>More points per banana · less time for the puzzle</span></div>
        </div>
        <div className="play-row">
          <button className="btn btn-big" onClick={() => startGame()}>▶ Play</button>
        </div>
      </div>
    );
  }

  if (phase === 'over') {
    const proud = (game?.bananas ?? 0) > 0;
    return (
      <div className="card center over-card">
        {proud && <BananaBurst count={18} />}
        <Monkey mood={proud ? 'happy' : 'sad'} size={170} />
        <h1 className="title">Game over</h1>
        <p className="big-score"><Banana size={44} /> {game?.score ?? 0} points</p>
        <p className="lead">You reached <strong>level {game?.level ?? 1}</strong></p>
        <p className="muted">
          You ate {game?.bananas ?? 0} bananas · solved {game?.solved ?? 0} of {game?.attempted ?? 0} rescue puzzles
        </p>
        <button className="btn btn-big" onClick={() => setPhase('menu')}>Play again</button>
      </div>
    );
  }

  const inRun = phase === 'run';
  const lowTime = answering && remaining <= 10;
  const hud = (
    <div className="hud">
      <span className="lives" title={`${game.lives} lives left`}>
        {Array.from({ length: Math.max(game.maxLives, game.lives) }, (_, i) => (
          <span key={i} className={i < game.lives ? 'life' : 'life lost'}>❤️</span>
        ))}
      </span>
      <span>Score <strong>{game.score + pending * game.pointsPerBanana}</strong></span>
      <span>Level <strong>{game.level}</strong></span>
      {inRun ? (
        <span className="hud-bananas" title="Bananas eaten on this level">
          <Banana size={24} />{' '}
          <strong>{Math.min(game.levelProgress + pending, game.bananasToClear)}/{game.bananasToClear}</strong>
        </span>
      ) : (
        <span className={lowTime ? 'timer low' : 'timer'}>⏱ {answering ? Math.ceil(remaining) : '–'}s</span>
      )}
      <button className="icon-btn" onClick={() => setShowHelp(true)} title="How to play" aria-label="How to play">❓</button>
    </div>
  );

  // ---- main game: the monkey run
  if (inRun) {
    return (
      <div className="card game">
        {help}
        {hud}
        <MonkeyRun key={fieldId} game={game} paused={showHelp}
                   onEat={handleEat} onCrash={handleCrash} onClear={handleClear} />
        {error && (
          <p className="error">
            {error}{' '}
            {unsent && (
              <button className="btn btn-small" onClick={unsent === 'crash' ? handleCrash : handleClear}>Retry</button>
            )}
          </p>
        )}
        <div className="actions">
          <button className="btn btn-ghost btn-small" onClick={quitGame}>End game</button>
        </div>
      </div>
    );
  }

  // ---- rescue puzzle: loading / puzzle / feedback
  let mood = 'thinking';
  let message = 'Save me! Which digit hides under every 🍌?';
  if (phase === 'loading') { mood = 'sad'; message = 'No lives left… fetching a puzzle from the banana tree!'; }
  if (lowTime) message = 'Hurry! Only a few seconds left!';
  if (phase === 'feedback' && feedback) {
    mood = feedback.correct ? 'happy' : 'sad';
    message = feedback.correct ? 'You saved me! Back to the bananas!' : 'Oh no… that was my last chance.';
  }

  return (
    <div className="card game">
      {help}
      {hud}

      <div className="rescue-banner">
        <strong>🆘 Rescue puzzle</strong>
        <span>Solve it to win a new life. A wrong answer ends the game.</span>
      </div>

      <div className="timebar">
        <div style={{ width: `${answering ? (remaining / game.timeLimit) * 100 : 100}%` }} />
      </div>

      <div className="stage">
        <div className="monkey-spot">
          <SpeechBubble>{message}</SpeechBubble>
          <Monkey mood={mood} size={160} />
        </div>

        <div className="puzzle">
          {phase === 'loading' && <div className="loader"><Banana size={64} /></div>}
          {phase !== 'loading' && puzzle && (
            <img
              src={puzzle.image}
              alt="Puzzle: six sums where every banana hides the same digit"
              onLoad={() => setImageReady(true)}
              onError={() => setError('Could not load the puzzle image')}
              style={{ opacity: imageReady ? 1 : 0.2 }}
            />
          )}
          {phase === 'feedback' && feedback?.correct && <BananaBurst key={game.attempted} />}
        </div>
      </div>

      {error && <p className="error">{error} <button className="btn btn-small" onClick={loadPuzzle}>Retry</button></p>}

      {phase === 'feedback' && feedback ? (
        <div className={`result ${feedback.correct ? 'good' : 'bad'}`}>
          <div className="result-text">
            <strong>
              {feedback.correct ? '✔ Correct!' : feedback.reason === 'wrong' ? '✘ Wrong answer' : '⏱ Time is up'}
            </strong>
            <span>
              Every 🍌 was <b className="answer-digit">{feedback.solution}</b>
              {feedback.correct ? <> · you won a new life ❤️</> : <> · no lives left</>}
            </span>
          </div>
          <button className="btn btn-big" onClick={goNext} autoFocus>
            {feedback.gameOver ? 'See results' : 'Back to the run ▶'}
          </button>
        </div>
      ) : (
        <>
          <p className="ask">Tap the digit that hides under <strong>every</strong> 🍌</p>
          <div className="numpad">
            {[1, 2, 3, 4, 5, 6, 7, 8, 9, 0].map((n) => (
              <button key={n} disabled={!answering} onClick={() => submitAnswer(n)}>{n}</button>
            ))}
          </div>
          <div className="actions">
            <button className="btn btn-ghost btn-small" onClick={quitGame}>End game</button>
          </div>
        </>
      )}
    </div>
  );
}

function SpeechBubble({ children }) {
  return <div className="bubble" key={String(children)}>{children}</div>;
}
