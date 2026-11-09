/*
 * BananaRain.jsx - a few bananas drifting down behind the page.
 * Smaller bananas are "further away": blurrier and more transparent, which gives depth.
 * Positions/speeds are randomised once (useMemo) and animated purely with CSS.
 * AI-assisted: generated with Claude (Anthropic), reviewed by the student.
 */
import { useMemo } from 'react';
import Banana from './Banana.jsx';

export default function BananaRain({ count = 9 }) {
  const bananas = useMemo(
    () =>
      Array.from({ length: count }, (_, i) => {
        const depth = Math.random(); // 0 = far, 1 = near
        return {
          id: i,
          left: Math.random() * 100,
          size: 18 + depth * 30,
          blur: (1 - depth) * 2.2,
          opacity: 0.35 + depth * 0.45,
          duration: 22 - depth * 10 + Math.random() * 4,
          delay: -Math.random() * 22,
          spin: Math.random() > 0.5 ? 300 : -300,
        };
      }),
    [count]
  );

  return (
    <div className="banana-rain" aria-hidden="true">
      {bananas.map((b) => (
        <span
          key={b.id}
          style={{
            left: `${b.left}%`,
            opacity: b.opacity,
            filter: `blur(${b.blur}px) drop-shadow(0 6px 6px rgba(0,0,0,.25))`,
            animationDuration: `${b.duration}s`,
            animationDelay: `${b.delay}s`,
            '--spin': `${b.spin}deg`,
          }}
        >
          <Banana size={b.size} />
        </span>
      ))}
    </div>
  );
}
