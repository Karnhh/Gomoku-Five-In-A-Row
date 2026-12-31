// A room as the page keeps it between two answers of the server.
import type { MultiRoomView } from '@gomoku/shared/multiroom';
import type { PauseView, RoomView } from '@gomoku/shared/room';
import { BLACK } from '@gomoku/shared/rules';
import { SECOND_MS, timeLeft } from '@gomoku/shared/time';

/** A room, and when the page got it by its own clock. */
export type RoomSnapshot<T> = T & { receivedAt: number };

/** Two lists with the same items in the same order. */
const isSameList = (a: unknown, b: unknown): boolean =>
  Array.isArray(a) && Array.isArray(b) && a.length === b.length && a.every((item, i) => item === b[i]);

/** Keep the lists that did not change, such as the moves when a poll only updates clocks or presence. */
function keepLists<T extends object>(previous: T | null, latest: T): T {
  const next = { ...latest };
  if (previous) for (const key in latest) if (isSameList(previous[key], latest[key])) next[key] = previous[key];
  return next;
}

/** The newer of the two: an answer can be overtaken on its way. */
export function acceptRoom<T extends { version: number }>(
  previous: RoomSnapshot<T> | null,
  latest: T,
  receivedAt: number,
): RoomSnapshot<T> {
  if (previous && previous.version > latest.version) return previous;
  return { ...keepLists<T>(previous, latest), receivedAt };
}

/** Interpolate between server polls. A running pause only spends time after it ends. */
export function onlineTwoPlayerClock(room: RoomSnapshot<RoomView>, now: number): readonly [number, number] {
  const [black, white] = room.clock;
  if (room.status !== 'playing' || room.minutes <= 0) return room.clock;
  const since = room.receivedAt + (room.pause?.state === 'on' ? room.pause.msLeft : 0);
  return room.turn === BLACK ? [timeLeft(black, since, now), white] : [black, timeLeft(white, since, now)];
}

/** What is left of a seat's time, or null in a room without a clock. */
export function onlineSeatClock(room: RoomSnapshot<MultiRoomView>, seat: number, now: number): number | null {
  if (!room.clock) return null;
  const ms = room.clock[seat] ?? 0;
  return room.status === 'playing' && room.turn === seat ? timeLeft(ms, room.receivedAt, now) : ms;
}

/** The time-out that is asked for or running right now, with the whole seconds that are left of it. */
export function currentPause(
  room: RoomSnapshot<RoomView>,
  now: number,
): (Omit<PauseView, 'msLeft'> & { secondsLeft: number }) | null {
  if (room.status !== 'playing' || !room.pause) return null;
  const { msLeft, ...pause } = room.pause;
  const left = msLeft - (now - room.receivedAt);
  return left > 0 ? { ...pause, secondsLeft: Math.ceil(left / SECOND_MS) } : null;
}
