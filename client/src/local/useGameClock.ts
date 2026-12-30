// The clock of a game on this device.
import { useEffect, useState } from 'react';

/** Often enough for the seconds on a clock to change when they should. */
const TICK_MS = 200;

/** Refresh displayed time and ask the game to settle expiry. The game owns the clock. */
export function useGameClock(ticking: boolean, onTick?: (now: number) => void): number {
  const [now, setNow] = useState(0);
  useEffect(() => {
    if (!ticking) return;
    const interval = setInterval(() => {
      const time = performance.now();
      setNow(time);
      onTick?.(time);
    }, TICK_MS);
    return () => clearInterval(interval);
  }, [ticking, onTick]);
  return now;
}
