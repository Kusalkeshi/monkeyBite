/*
 * HowToPlay.jsx - step-by-step rules with an interactive mini example.
 * The example is one real sum from a Banana API puzzle:  1🍌 × 51 = 71🍌  (answer 4).
 * The player taps digits to "try" them and immediately sees whether the sum works.
 * AI-assisted: generated with Claude (Anthropic), reviewed by the student.
 */
import { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import Monkey from './Monkey.jsx';

export default function HowToPlay({ onClose, inGame = false }) {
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

        <ol className="steps">
          <li><strong>Each picture has 6 sums</strong>: 3 going across and 3 going down.</li>
          <li><strong>Every 🍌 hides the same digit</strong> (a number from 0 to 9).</li>
          <li><strong>Find that digit</strong> and tap it on the number pad, or type it on your keyboard.</li>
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
          <li>💡 <strong>Tip:</strong> find the <em>shortest</em> sum with a 🍌 and try digits in it.</li>
          <li>🆘 <strong>Stuck?</strong> Press <em>Hint</em> to narrow it down to 3 digits (you get half the points).</li>
          <li>🍌 A wrong answer or running out of time costs one banana life.</li>
          <li>🐒 New? Start with <strong>Practice</strong>: no timer and no lives lost.</li>
        </ul>

        {inGame && <p className="muted small">Note: the timer keeps running while this window is open.</p>}
        <div className="center">
          <button className="btn btn-big" onClick={onClose} autoFocus>Got it, let's play!</button>
        </div>
      </div>
    </div>,
    document.body
  );
}
