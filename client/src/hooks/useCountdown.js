/*
 * useCountdown - a timer driven by setInterval (a TIMER EVENT fired every 250 ms).
 * Calls onExpire once when the time reaches zero.
 * AI-assisted: generated with Claude (Anthropic), reviewed by the student.
 */
import { useEffect, useRef, useState } from 'react';

export function useCountdown(seconds, running, onExpire) {
  const [remaining, setRemaining] = useState(seconds);
  const onExpireRef = useRef(onExpire);
  onExpireRef.current = onExpire;

  useEffect(() => {
    setRemaining(seconds);
    if (!running) return undefined;

    const endsAt = Date.now() + seconds * 1000;
    let fired = false;
    const id = setInterval(() => {
      const left = Math.max(0, (endsAt - Date.now()) / 1000);
      setRemaining(left);
      if (left <= 0 && !fired) {
        fired = true;
        clearInterval(id);
        onExpireRef.current?.();
      }
    }, 250);

    return () => clearInterval(id); // clean up when the puzzle changes or the component unmounts
  }, [seconds, running]);

  return remaining;
}
