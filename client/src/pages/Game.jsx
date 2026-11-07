/*
 * Game.jsx - the main game screen (EVENT-DRIVEN PROGRAMMING on the client).
 *
 * Events handled here:
 *  - click        : difficulty buttons, number pad, hint, next puzzle, help, quit
 *  - keydown      : type a digit 0-9 to answer; Enter / Space goes to the next puzzle
 *  - load / error : the puzzle <img> tells us when it has arrived from the Banana server;
 *                   the countdown only starts once the player can actually see the puzzle
 *  - timer        : useCountdown fires every 250 ms and calls handleTimeout at zero
 *  - promise      : results of async fetch() calls to our REST API
 *
 * AI-assisted: generated with Claude (Anthropic), reviewed by the student.
 */
import { useCallback, useEffect, useRef, useState } from 'react';
import { api } from '../api.js';
import { useCountdown } from '../hooks/useCountdown.js';
import Monkey from '../components/Monkey.jsx';
import BananaBurst from '../components/BananaBurst.jsx';
import HowToPlay from '../components/HowToPlay.jsx';

const DIFFICULTIES = [
  { id: 'practice', label: 'Practice', info: 'No timer · no lives lost · learn the rules', badge: 'Start here!' },
  { id: 'easy', label: 'Easy', info: '90 s per puzzle · 5 lives · ×1 points' },
  { id: 'normal', label: 'Normal', info: '60 s per puzzle · 3 lives · ×2 points' },
  { id: 'hard', label: 'Hard', info: '30 s per puzzle · 3 lives · ×3 points' },
];
const SEEN_HELP_KEY = 'bananaRush.seenHowTo';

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
  // phase: 'checking' | 'menu' | 'loading' | 'playing' | 'feedback' | 'over'
  const [phase, setPhase] = useState('checking');
  const [game, setGame] = useState(null);
  const [puzzle, setPuzzle] = useState(null); // { image, seconds }
  const [imageReady, setImageReady] = useState(false);
  const [hint, setHint] = useState(null); // e.g. [2, 4, 7]
  const [feedback, setFeedback] = useState(null);
  const [error, setError] = useState('');
  const [showHelp, setShowHelp] = useState(() => !hasSeenHelp());
  const submittingRef = useRef(false);

  const timed = (game?.timeLimit ?? 0) > 0;

  const loadPuzzle = useCallback(async () => {
    setPhase('loading');
    setImageReady(false);
    setHint(null);
    setFeedback(null);
    setError('');
    try {
      const data = await api('/game/puzzle');
      const { timeLimit } = data.game;
      const elapsed = Math.max(0, (Date.now() - data.issuedAt) / 1000);
      const seconds = timeLimit > 0 ? Math.min(timeLimit, Math.max(1, timeLimit - elapsed)) : 0;
      setGame(data.game);
      setPuzzle({ image: data.image, seconds });
      setHint(data.hint);
      submittingRef.current = false;
      setPhase('playing');
    } catch (err) {
      setError(err.message);
      setPhase('menu');
    }
  }, []);

  // On first render: resume a game that is still running in this session.
  useEffect(() => {
    api('/game/state')
      .then((data) => {
        if (data.game) {
          setGame(data.game);
          loadPuzzle();
        } else {
          setPhase('menu');
        }
      })
      .catch((err) => {
        setError(err.message);
        setPhase('menu');
      });
  }, [loadPuzzle]);

  async function startGame(difficulty) {
    setError('');
    try {
      const data = await api('/game/start', { method: 'POST', body: { difficulty } });
      setGame(data.game);
      await loadPuzzle();
    } catch (err) {
      setError(err.message);
    }
  }

  const submitAnswer = useCallback(async (answer) => {
    if (submittingRef.current) return; // ignore double clicks / key repeats
    submittingRef.current = true;
    try {
      const result = await api('/game/answer', { method: 'POST', body: { answer } });
      setGame(result.game);
      setFeedback(result);
      setPhase('feedback'); // wait for the player to press "Next puzzle"
    } catch (err) {
      setError(err.message);
      submittingRef.current = false;
    }
  }, []);

  const goNext = useCallback(() => {
    if (feedback?.gameOver) setPhase('over');
    else loadPuzzle();
  }, [feedback, loadPuzzle]);

  async function askHint() {
    try {
      const data = await api('/game/hint', { method: 'POST' });
      setHint(data.hint);
    } catch (err) {
      setError(err.message);
    }
  }

  const handleTimeout = useCallback(() => submitAnswer(null), [submitAnswer]);
  const remaining = useCountdown(puzzle?.seconds ?? 0, timed && phase === 'playing' && imageReady, handleTimeout);

  // Keyboard: digits answer while a puzzle is shown; Enter/Space continues after feedback.
  useEffect(() => {
    if (showHelp) return undefined;
    function handleKeyDown(event) {
      if (phase === 'playing' && imageReady && /^[0-9]$/.test(event.key)) {
        const digit = Number(event.key);
        if (!hint || hint.includes(digit)) submitAnswer(digit);
      } else if (phase === 'feedback' && (event.key === 'Enter' || event.key === ' ')) {
        event.preventDefault();
        goNext();
      }
    }
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [phase, imageReady, hint, showHelp, submitAnswer, goNext]);

  async function quitGame() {
    try {
      const data = await api('/game/quit', { method: 'POST' });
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

  const help = showHelp && <HowToPlay onClose={closeHelp} inGame={phase === 'playing' && timed} />;

  // ---------------------------------------------------------------- rendering
  if (phase === 'checking') return <p className="muted center">Loading…</p>;

  if (phase === 'menu') {
    return (
      <div className="card menu-card">
        {help}
        <div className="menu-hero">
          <div className="monkey-spot">
            <SpeechBubble>Every 🍌 hides the same number. Can you find it?</SpeechBubble>
            <Monkey mood="wave" size={190} />
          </div>
          <div>
            <h1 className="title">Banana Rush</h1>
            <p className="lead">
              Look at the sums in the picture. <strong>Every 🍌 hides the same digit (0–9).</strong>{' '}
              Find the digit that makes the sums correct, then tap it.
            </p>
            <button className="btn btn-ghost" onClick={() => setShowHelp(true)}>❓ How to play</button>
          </div>
        </div>
        {error && <p className="error">{error}</p>}
        <h2 className="choose">Choose a mode</h2>
        <div className="difficulty-grid">
          {DIFFICULTIES.map((d) => (
            <button key={d.id} className={`difficulty difficulty--${d.id}`} onClick={() => startGame(d.id)}>
              {d.badge && <em className="badge">{d.badge}</em>}
              <strong>{d.label}</strong>
              <span>{d.info}</span>
            </button>
          ))}
        </div>
      </div>
    );
  }

  if (phase === 'over') {
    const practice = game && !game.ranked;
    const proud = (game?.solved ?? 0) > 0;
    return (
      <div className="card center over-card">
        {proud && <BananaBurst count={18} />}
        <Monkey mood={proud ? 'happy' : 'sad'} size={170} />
        <h1 className="title">{practice ? 'Practice finished' : 'Game over'}</h1>
        {!practice && <p className="big-score">🍌 {game?.score ?? 0} points</p>}
        <p className="muted">
          You solved {game?.solved ?? 0} of {game?.attempted ?? 0} puzzles · best streak {game?.bestStreak ?? 0}
        </p>
        {practice && proud && <p>Nice work! Ready to try <strong>Easy</strong> mode for points?</p>}
        <button className="btn btn-big" onClick={() => setPhase('menu')}>Play again</button>
      </div>
    );
  }

  // ---- playing / loading / feedback
  const lowTime = timed && phase === 'playing' && imageReady && remaining <= 10;
  let mood = 'thinking';
  let message = timed ? 'Which digit hides under every 🍌?' : 'No rush! Which digit hides under every 🍌?';
  if (phase === 'loading') { mood = 'idle'; message = 'Picking a new puzzle from the banana tree…'; }
  if (hint) message = `Psst… it's ${hint[0]}, ${hint[1]} or ${hint[2]}!`;
  if (lowTime) message = 'Hurry! Only a few seconds left!';
  if (phase === 'feedback' && feedback) {
    mood = feedback.correct ? 'happy' : 'sad';
    message = feedback.correct
      ? `Yummy! You got it!${game.streak > 1 ? ` ${game.streak} in a row!` : ''}`
      : feedback.reason === 'wrong' ? 'Not quite… next one!' : "Time's up! Next one!";
  }

  const answering = phase === 'playing' && imageReady;

  return (
    <div className="card game">
      {help}
      <div className="hud">
        {game.ranked ? (
          <span className="lives" title={`${game.lives} lives left`}>
            {Array.from({ length: game.maxLives }, (_, i) => (
              <span key={i} className={i < game.lives ? 'life' : 'life lost'}>🍌</span>
            ))}
          </span>
        ) : (
          <span className="mode-tag">🐒 Practice</span>
        )}
        {game.ranked && <span>Score <strong>{game.score}</strong></span>}
        <span>Solved <strong>{game.solved}</strong></span>
        <span className={lowTime ? 'timer low' : 'timer'}>
          {timed ? `⏱ ${answering ? Math.ceil(remaining) : '–'}s` : '⏱ no timer'}
        </span>
        <button className="icon-btn" onClick={() => setShowHelp(true)} title="How to play" aria-label="How to play">❓</button>
      </div>

      {timed && (
        <div className="timebar">
          <div style={{ width: `${answering ? (remaining / game.timeLimit) * 100 : 100}%` }} />
        </div>
      )}

      <div className="stage">
        <div className="monkey-spot">
          <SpeechBubble>{message}</SpeechBubble>
          <Monkey mood={mood} size={160} />
        </div>

        <div className="puzzle">
          {phase === 'loading' && <div className="loader">🍌</div>}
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
              {feedback.correct && game.ranked && <> · +{feedback.points} points</>}
              {!feedback.correct && game.ranked && <> · you lost a banana life</>}
            </span>
          </div>
          <button className="btn btn-big" onClick={goNext} autoFocus>
            {feedback.gameOver ? 'See results' : 'Next puzzle ▶'}
          </button>
        </div>
      ) : (
        <>
          <p className="ask">Tap the digit that hides under <strong>every</strong> 🍌</p>
          <div className="numpad">
            {[1, 2, 3, 4, 5, 6, 7, 8, 9, 0].map((n) => {
              const ruledOut = hint && !hint.includes(n);
              return (
                <button key={n} disabled={!answering || ruledOut} className={hint && !ruledOut ? 'hinted' : ''}
                        onClick={() => submitAnswer(n)}>
                  {n}
                </button>
              );
            })}
          </div>
          <div className="actions">
            <button className="btn btn-ghost btn-small" onClick={askHint} disabled={!answering || Boolean(hint)}>
              💡 {hint ? 'Hint used' : game.ranked ? 'Hint (half points)' : 'Hint'}
            </button>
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
