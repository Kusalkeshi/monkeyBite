/*
 * BananaBurst.jsx - bananas explode outwards from the centre (shown after a correct answer).
 * Give it a new `key` each time so React re-mounts it and the CSS animation replays.
 * AI-assisted: generated with Claude (Anthropic), reviewed by the student.
 */
import { useMemo } from 'react';
import Banana from './Banana.jsx';

export default function BananaBurst({ count = 12 }) {
  const pieces = useMemo(
    () =>
      Array.from({ length: count }, (_, i) => {
        const angle = (i / count) * Math.PI * 2 + Math.random() * 0.4;
        const distance = 90 + Math.random() * 70;
        return {
          id: i,
          dx: Math.cos(angle) * distance,
          dy: Math.sin(angle) * distance,
          rot: (Math.random() - 0.5) * 720,
          size: 26 + Math.random() * 14,
        };
      }),
    [count]
  );

  return (
    <div className="banana-burst" aria-hidden="true">
      {pieces.map((p) => (
        <span key={p.id} style={{ '--dx': `${p.dx}px`, '--dy': `${p.dy}px`, '--rot': `${p.rot}deg` }}>
          <Banana size={p.size} />
        </span>
      ))}
    </div>
  );
}
