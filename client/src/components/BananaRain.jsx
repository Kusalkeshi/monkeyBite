/*
 * BananaRain.jsx - decorative bananas slowly falling and spinning behind the page.
 * Positions/speeds are randomised once (useMemo) and animated purely with CSS.
 * AI-assisted: generated with Claude (Anthropic), reviewed by the student.
 */
import { useMemo } from 'react';

export default function BananaRain({ count = 14 }) {
  const bananas = useMemo(
    () =>
      Array.from({ length: count }, (_, i) => ({
        id: i,
        left: Math.random() * 100,
        size: 18 + Math.random() * 22,
        duration: 9 + Math.random() * 10,
        delay: -Math.random() * 18,
        spin: Math.random() > 0.5 ? 360 : -360,
      })),
    [count]
  );

  return (
    <div className="banana-rain" aria-hidden="true">
      {bananas.map((b) => (
        <span
          key={b.id}
          style={{
            left: `${b.left}%`,
            fontSize: b.size,
            animationDuration: `${b.duration}s`,
            animationDelay: `${b.delay}s`,
            '--spin': `${b.spin}deg`,
          }}
        >
          🍌
        </span>
      ))}
    </div>
  );
}
