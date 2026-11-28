/*
 * HowToPlay.jsx - the rules of both parts of the game:
 *   1. the monkey run (main game), and
 *   2. the rescue puzzle, with an interactive mini example.
 * The example is one real sum from a Banana API puzzle:  1🍌 × 51 = 71🍌  (answer 4).
 * The player taps digits to "try" them and immediately sees whether the sum works.
 * AI-assisted: generated with Claude (Anthropic), reviewed by the student.
 */
import { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import Monkey from './Monkey.jsx';

export default function HowToPlay({ onClose, puzzleRunning = false }) {
  const [tryDigit, setTryDigit] = useState(null);

  // Escape key closes the dialog.
  useEffect(() => {
    function onKey(event) {
      if (event.key === 'Escape') onClose();
    }
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  const left = tryDigit === null ? null : (10 + tryDigit) * 51; // 1? × 51
  const right = tryDigit === null ? null : 710 + tryDigit; //       71?
  const works = left !== null && left === right;
  const d = tryDigit ?? '🍌';

  // Rendered into <body> (portal) so it sits above the navigation bar.
  return createPortal(
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal card" role="dialog" aria-modal="true" aria-labelledby="howto-title"
           onClick={(e) => e.stopPropagation()}>
        <div className="howto-head">
          <Monkey mood={works ? 'happy' : 'wave'} size={90} />
          <h2 id="howto-title">How to play</h2>
        </div>

        <h3 className="howto-part">🐒 1. The monkey run</h3>
        <ol className="steps">
          <li><strong>Steer the monkey</strong> with the arrow keys or W A S D. On a phone, swipe or use the arrow buttons.</li>
          <li><strong>Eat bananas</strong> to score points. Eat them all to finish the level.</li>
          <li><strong>Level 1 is easy</strong>: an empty field and a slow monkey. Each new level adds a few walls and a little speed.</li>
          <li><strong>Don't hit a wall!</strong> Every crash costs one of your <strong>3 lives</strong> ❤️❤️❤️.</li>
        </ol>

        <h3 className="howto-part">🆘 2. The rescue puzzle</h3>
        <ol className="steps">
          <li><strong>When all lives are gone</strong> you get one picture puzzle with 6 sums.</li>
          <li><strong>Every 🍌 hides the same digit</strong> (a number from 0 to 9). Pick it, then press the green button to confirm, before the time runs out. Tap the picture to enlarge it.</li>
          <li><strong>Correct:</strong> you win a new life and the run continues. <strong>Wrong:</strong> game over.</li>
        </ol>

        <div className="example">
          <p className="example-title">Try it! Which digit makes this sum correct?</p>
          <div className="equation">
            <span>1{d}</span> × <span>51</span> = <span>71{d}</span>
          </div>
          {tryDigit !== null && (
            <p className={works ? 'check good-text' : 'check bad-text'}>
              1{tryDigit} × 51 = {left} {works ? '✔ Yes! The 🍌 is 4' : `✘ not ${right}, try another`}
            </p>
          )}
          <div className="mini-pad">
            {[0, 1, 2, 3, 4, 5, 6, 7, 8, 9].map((n) => (
              <button key={n} className={tryDigit === n ? 'picked' : ''} onClick={() => setTryDigit(n)}>{n}</button>
            ))}
          </div>
        </div>

        <ul className="tips">
          <li>💡 <strong>Tip:</strong> in the puzzle, find the <em>shortest</em> sum with a 🍌 and try digits in it.</li>
          <li>🧱 <strong>Tip:</strong> after a crash the monkey waits in the middle until you press a key.</li>
        </ul>

        {puzzleRunning
          ? <p className="muted small">Note: the puzzle timer keeps running while this window is open.</p>
          : <p className="muted small">The monkey run is paused while this window is open.</p>}
        <div className="center">
          <button className="btn btn-big" onClick={onClose} autoFocus>Got it, let's play!</button>
        </div>
      </div>
    </div>,
    document.body
  );
}
