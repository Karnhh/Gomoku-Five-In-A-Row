// Lengths of time in milliseconds, which is what clocks and timers count in.
export const SECOND_MS = 1000;
export const MINUTE_MS = 60 * SECOND_MS;
const HOUR_MS = 60 * MINUTE_MS;
export const DAY_MS = 24 * HOUR_MS;

/** What is left of a player's time that has been running since `since`. If that lies in the future, nothing is spent yet. */
export const timeLeft = (banked: number, since: number, now: number): number =>
  Math.max(0, banked - Math.max(0, now - since));
