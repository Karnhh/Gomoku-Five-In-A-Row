import { useEffect, useState } from 'react';

/** Refresh displayed time and ask the game to settle expiry. The game owns the clock. */
export function useGameClock(ticking: boolean, onTick: (now: number) => void): number {
  const [now, setNow] = useState(0);
  useEffect(() => {
    if (!ticking) return;
    const interval = setInterval(() => {
      const time = performance.now();
      setNow(time);
      onTick(time);
    }, 200);
    return () => clearInterval(interval);
  }, [ticking, onTick]);
  return now;
}
